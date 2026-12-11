// Uebergabe an den Parent: der Envelope traegt die Daten, der Text ist
// Darstellung. Beides entsteht hier aus derselben Zeile — ein zweiter
// Renderer waere eine zweite Wahrheit.
import { blockingFindings } from '../../domain/contract.mjs'
import { directChildren } from '../prompt.mjs'

// Nur terminale Kinder duerfen in den Resume-Prompt. Ein laufendes Kind ist
// kein Ergebnis; der Manager bleibt dann weiter im Wartezustand.
// Version des Uebergabe-Envelopes. Der Envelope ist Runtime-Sache und
// projektunabhaengig; was in `result` steht, bleibt Sache von Contract und
// Kind-Job. Aenderungen an Feldern hier ziehen eine neue Version nach sich.
export const HANDOFF_VERSION = 2

const MAX_HANDOFF_FINDINGS = 8

// Ein Urteil ist ein Ergebnis, keine Fussnote. Vorher fielen `verdict` und
// `findings` genau hier heraus, und ein `block` erreichte den Parent nur als
// abgeschnittene Prosa. Die Felder kommen aus `contracts/output.json`; die
// Leseregel fuer `block` steht in `domain/contract.mjs`.
function entryVerdict(contract) {
  const verdict = String(contract?.verdict || '').toLowerCase()
  return verdict || null
}

function entryFindings(contract) {
  const list = Array.isArray(contract?.findings) ? contract.findings : []
  return list.slice(0, MAX_HANDOFF_FINDINGS).map((finding) => ({
    id: String(finding?.id ?? ''),
    severity: String(finding?.severity ?? ''),
    problem: String(finding?.problem ?? '').slice(0, 240),
    required_correction: String(finding?.required_correction ?? '').slice(0, 240),
  }))
}

function verdictLine(entry) {
  if (!entry?.verdict) return ''
  if (!entry.blocking) return `\nVERDICT: ${entry.verdict}`
  const fixes = (entry.findings || [])
    .map((finding) => finding.required_correction || finding.problem)
    .filter(Boolean)
  const text = fixes.length ? fixes.join(' | ') : 'kein Befundtext'
  return `\nVERDICT: block · ${fixes.length} offene(r) Punkt(e): ${text.slice(0, 400)}`
}

export function buildHandoff(jobId, rows = [], budget = 8000) {
  const entries = []
  const omitted = []
  let total = 0
  for (const row of rows) {
    let contract = null
    // Bestand: ein kaputter Contract faellt auf null; der Handoff wertet ihn danach als fehlend.
    try { contract = JSON.parse(row.contract || 'null') } catch {}
    const summary = String(contract?.summary || '').trim()
    const body = String(row.result_preview || summary || '').trim()
    // Der Envelope traegt die Daten, aus denen der Text entsteht: Referenz,
    // Status, Contract-Version, Evidenz. `clipped` sagt ehrlich, dass der
    // Volltext nur per read_job_result kommt.
    const entry = {
      jobId: row.id,
      role: row.role,
      state: row.state,
      status: row.status ?? null,
      exit: row.exit ?? null,
      contractVersion: contract?.version ?? null,
      resultRef: `job:${row.id}`,
      evidence: Array.isArray(contract?.evidence) ? contract.evidence : [],
      result: body.slice(0, 1600),
      clipped: body.length > 1600,
      verdict: entryVerdict(contract),
      findings: entryFindings(contract),
      blocking: blockingFindings(contract).length > 0,
    }
    const text = `[${row.role}] ${row.id} · ${row.state}/${row.status || '-'} · exit ${row.exit ?? '-'}\n${entry.result}${verdictLine(entry)}`
    if (total + text.length > budget) {
      omitted.push(`${row.role}:${row.id}/${row.state}`)
      continue
    }
    entry.inPrompt = true
    entries.push(entry)
    total += text.length
  }
  return { version: HANDOFF_VERSION, parentId: jobId, entries, omitted }
}

export function renderHandoff(bundle) {
  if (!bundle?.entries?.length && !bundle?.omitted?.length) return '- keine terminalen Kind-Jobs'
  const parts = bundle.entries.map((entry) => `[${entry.role}] ${entry.jobId} · ${entry.state}/${entry.status || '-'} · exit ${entry.exit ?? '-'}\n${entry.result}${verdictLine(entry)}`)
  if (bundle.omitted?.length) {
    parts.push(`[${bundle.omitted.length} WEITERE ERGEBNISSE NICHT IM PROMPT: ${bundle.omitted.join(', ')} — vollstaendig per read_job_result abrufbar. Als offen behandeln, nicht als erledigt.]`)
  }
  return parts.join('\n\n')
}

export function delegationHandoff(jobId, budget = 8000) {
  const rows = directChildren(jobId).filter((row) => !['queued', 'running', 'waiting'].includes(row.state))
  return buildHandoff(jobId, rows, budget)
}

export function resumeNote(round, report, context = null) {
  // Auftrag, Scope und Abnahme stehen VOR dem Bericht. Vorher standen sie
  // dahinter und flogen bei einem 8000-Zeichen-Bericht zuerst raus — genau die
  // drei Zeilen, ohne die das Modell nicht mehr weiss, was es abnehmen soll.
  const lines = [`DELEGATIONS-RUNDE ${round}: Deine direkt delegierten Jobs sind terminal.`]
  if (context?.goal) lines.push(`DEIN AUFTRAG (unveraendert gueltig): ${String(context.goal).slice(0, 1500)}`)
  if (context?.scope) lines.push(`SCOPE (Revision ${context.revision || 1}): ${String(context.scope).slice(0, 1500)}`)
  if (context?.acceptance) lines.push(`ABNAHME: ${String(context.acceptance).slice(0, 800)}`)
  lines.push('Ergebnisse:', report, '')
  lines.push('Pruefe den urspruenglichen Auftrag gegen diese Ergebnisse. Ist er noch nicht erfuellt, delegiere gezielte Reparaturen per dispatch_job/dispatch_jobs. Ist er erfuellt, liefere den finalen Contract.')
  lines.push('Erfinde keine Ergebnisse. Offene oder fehlgeschlagene Punkte bleiben offen und gehoeren in den Contract.')
  return lines.join('\n')
}
