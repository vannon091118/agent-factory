// Die Abnahme-Regeln einer Mission: Baumzustand, Stufen-Gate und der
// Arbeitsbaum, gegen den Evidenz geprueft wird. Reine Leser, kein Lock.
import { all } from '../db.mjs'
import { getSession } from '../session-repo.mjs'
import { getWorkspace } from '../workspaces.mjs'
import { blockingFindings, evidenceProblem } from '../domain/contract.mjs'

const SCOPE_ROLES = new Set(['orchestrator', 'department-manager', 'team-lead', 'thinker', 'atomizer'])
// Ab diesen Stufen ist eine Kind-Warnung keine Abnahme mehr: sie schlaegt nach
// oben durch, statt eine Ebene tiefer zu verschwinden.
const WARNING_STRICT_STAGES = new Set(['harden', 'final-gate'])
// Offene Befunde sind Arbeit, keine Notiz. Ab `harden` ist ein Contract mit
// `findings` keine Abnahme mehr, auch wenn das Urteil nicht `block` lautet:
// `pass_with_notes` heisst "Hinweise", nicht "erledigt". `block` wirkt schon
// vorher ueber `blockingFindings`; diese Regel deckt den Rest ab.
const FINDINGS_STRICT_STAGES = new Set(['harden', 'final-gate'])

function openFindings(contract) {
  return (Array.isArray(contract?.findings) ? contract.findings : [])
    .filter((finding) => finding && typeof finding === 'object')
    .map((finding) => ({
      problem: String(finding.problem ?? ''),
      required_correction: String(finding.required_correction ?? ''),
    }))
    .filter((finding) => finding.problem || finding.required_correction)
}
const EVIDENCE_STAGES = new Set(['implement', 'adversarial-review', 'harden', 'final-gate'])
// Wer delegiert, muss delegieren. Der Stufenjob (orchestrator) plant und
// prueft selbst und ist ausgenommen; Abteilungs- und Teamleitung ohne ein
// einziges Kind haben ihren Auftrag nicht erfuellt — der Satz "der Manager
// muss echte Kindjobs anlegen" war vorher nur Prompt.
const DELEGATING_ROLES = new Set(['department-manager', 'team-lead'])

// Belege werden gegen den Arbeitsbaum der Session geprueft. Ohne gebundenen
// Workspace gibt es keinen Root; evidenceProblem lehnt dann ab, statt zu winken.
export function evidenceRoot(mission) {
  try {
    const session = mission?.session_id ? getSession(mission.session_id) : null
    const workspace = session?.workspace ? getWorkspace(session.workspace) : null
    return workspace?.root || null
  } catch {
    return null
  }
}

export function treeState(jobId, stage = null, root = null) {
  const rows = all(
    `WITH RECURSIVE tree(id) AS (
       SELECT id FROM jobs WHERE parent_id = ?
       UNION ALL
       SELECT j.id FROM jobs j JOIN tree t ON j.parent_id = t.id
     )
     SELECT rowid, id, parent_id, role, state, exit, contract, replaces_job_id, mission_id FROM jobs WHERE id IN (SELECT id FROM tree)`,
    jobId,
  )
  // waiting ist kein terminaler Zustand: der Manager lebt, hat aber seinen
  // Worker freigegeben. Die Stufe darf erst weiterziehen, wenn er nach dem
  // Kind-Ende wieder aufgenommen und final abgenommen wurde.
  const active = rows.filter((r) => r.state === 'queued' || r.state === 'running' || r.state === 'waiting').length
  const failedRows = rows.filter((r) => ['failed', 'blocked', 'retired', 'complete_with_errors', 'cancelled'].includes(r.state) || (r.exit !== null && Number(r.exit) !== 0))
  // Ein spaeterer erfolgreicher Job derselben Rolle unter demselben Parent ist
  // die Reparatur des Fehlversuchs. Der alte Job bleibt sichtbar, blockiert
  // die Mission aber nicht mehr. Sonst waere "bis erfuellt" nach einem Fehler
  // unerreichbar.
  const superseded = new Set(failedRows.filter((row) => rows.some((later) =>
    later.parent_id === row.parent_id &&
    Number(later.rowid) > Number(row.rowid) &&
    later.role === row.role &&
    later.replaces_job_id === row.id &&
    later.state === 'complete' &&
    (later.exit === null || Number(later.exit) === 0),
  )).map((row) => row.id))
  const rowById = new Map(rows.map((row) => [row.id, row]))
  const childCount = new Map()
  for (const row of rows) {
    if (!row.parent_id) continue
    childCount.set(row.parent_id, (childCount.get(row.parent_id) || 0) + 1)
  }
  const supersededBranch = (row) => {
    let current = row
    while (current) {
      if (superseded.has(current.id)) return true
      current = rowById.get(current.parent_id)
    }
    return false
  }
  const failed = failedRows.filter((row) => !supersededBranch(row)).length
  // Ein `block` ist ein Urteil, kein Status: der Job ist `complete`, die
  // Abnahme nicht. Vorher zaehlte nur Zustand und Exit, und 16 blockierende
  // Crosschecks von 32 waren folgenlos.
  const verdictOf = (row) => {
    let contract = null
    try { contract = JSON.parse(row.contract || 'null') } catch { contract = null }
    return String(contract?.verdict || '').toLowerCase()
  }
  // `pass_with_notes` ist kein Pass ohne Notiz. Es blockt nicht (dafuer gibt es
  // `block`), ist aber gezaehlt und damit sichtbar statt still.
  const warned = rows.filter((row) => !supersededBranch(row) &&
    row.state === 'complete' && verdictOf(row) === 'pass_with_notes').length
  // Wer delegiert, muss Scope und Abnahme definieren — nicht nur die
  // SCOPE_ROLES. Ein Blatt (developer, qa) braucht beides laut Schema nicht;
  // das ist Absicht und in mission.child_role_gate festgehalten.
  const delegating = new Set(rows.map((row) => row.parent_id))
  const gateFailed = rows.filter((r) => {
    if (supersededBranch(r)) return false
    if (r.state !== 'complete' || (r.exit !== null && Number(r.exit) !== 0)) return false
    let contract = null
    // Bestand: ein kaputter Contract faellt auf null; das Gate wertet ihn danach als fehlend.
    try { contract = JSON.parse(r.contract || 'null') } catch {}
    if (!contract || !['complete', 'complete_with_warnings'].includes(contract.status)) return true
    if (contract.role !== r.role) return true
    if (blockingFindings(contract).length) return true
    if (FINDINGS_STRICT_STAGES.has(stage) && openFindings(contract).length) return true
    if (WARNING_STRICT_STAGES.has(stage) && contract.status === 'complete_with_warnings') return true
    // Kinder belegen ihre Arbeit genauso: eine Phantasie-Evidenz im Kind ist
    // kein gruener Baum. Ab denselben Stufen wie beim Stufenjob.
    if (EVIDENCE_STAGES.has(stage)) {
      const problem = evidenceProblem(contract, root)
      if (problem) return true
    }
    // Nur echte Missionsbaeume: synthetische Gate-Fixtures ohne mission_id
    // bleiben unberuehrt, Missionen werden streng geprueft.
    if (r.mission_id && DELEGATING_ROLES.has(String(r.role || '').toLowerCase()) && !childCount.get(r.id)) {
      return true
    }
    if (!SCOPE_ROLES.has(r.role) && !delegating.has(r.id)) return false
    return !String(contract.scope || '').trim() || !String(contract.acceptance || '').trim()
  }).length
  return { active, failed, gateFailed, warned, total: rows.length }
}

export function stageGate(job, stage, root = null) {
  let contract = null
  // Bestand: ein kaputter Contract faellt auf null; das Gate wertet ihn danach als fehlend.
  try { contract = JSON.parse(job.contract || 'null') } catch {}
  if (!contract) return 'Contract fehlt'
  if (!['complete', 'complete_with_warnings'].includes(contract.status)) return `Contract-Status ${contract.status} ist keine Abnahme`
  if (contract.role !== job.role) return `Contract-Rolle ${contract.role} passt nicht zu ${job.role}`
  // Falsifizierung vor der Abnahme: ein blockierender Befund ist der Grund,
  // warum die Stufe stehen bleibt — nicht Prosa im Ergebnis.
  const blocking = blockingFindings(contract)
  if (blocking.length) {
    const first = blocking[0].required_correction || blocking[0].problem
    return `Verdict block: ${blocking.length} offener Befund — ${first}`
  }
  // Ab `harden` ist auch ein einzelner offener Befund keine Abnahme. Davor
  // bleibt er sichtbar, ohne die Stufe anzuhalten.
  if (FINDINGS_STRICT_STAGES.has(stage)) {
    const open = openFindings(contract)
    if (open.length) {
      const first = open[0].required_correction || open[0].problem
      return `${open.length} offener Befund ab ${stage} — ${first}`
    }
  }
  if (EVIDENCE_STAGES.has(stage)) {
    const problem = evidenceProblem(contract, root)
    if (problem) return problem
  }
  // Dieselbe Warnungssperre wie im Baum (`treeState`): ab `harden` ist eine
  // Warnung keine Abnahme mehr, egal ob Stufenjob oder Kind.
  if (WARNING_STRICT_STAGES.has(stage) && contract.status === 'complete_with_warnings') {
    return stage === 'final-gate'
      ? 'Endabnahme darf keine Warnungen als Pass verkaufen'
      : `Warnungen sind ab ${stage} keine Abnahme`
  }
  if (!String(contract.scope || '').trim() || !String(contract.acceptance || '').trim()) return 'scope/acceptance fehlt'
  return null
}
