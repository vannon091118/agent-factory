// Autonome Mission: Der Orchestrator ist Lead Developer, der Nutzer ist CEO.
// Die Phasen sind deterministisch; jede Phase ist ein eigener Orchestrator-Job,
// der wiederum nur delegiert. Der Heartbeat schiebt die Mission weiter, sobald
// der komplette Job-Baum einer Phase terminal ist.
import { all, get, run, tx } from './db.mjs'
import { config, nowIso, newId } from './store.mjs'
import { getSession } from './session-repo.mjs'
import { getWorkspace } from './workspaces.mjs'
import { evidenceProblem } from './domain/contract.mjs'
import { trace } from './trace.mjs'
import { armSessionRelease } from './release-service.mjs'
import { isTerminalState } from './domain/hierarchy.mjs'

const SCOPE_ROLES = new Set(['orchestrator', 'department-manager', 'team-lead', 'thinker', 'atomizer'])
// Ab diesen Stufen ist eine Kind-Warnung keine Abnahme mehr: sie schlaegt nach
// oben durch, statt eine Ebene tiefer zu verschwinden.
const WARNING_STRICT_STAGES = new Set(['harden', 'final-gate'])
const EVIDENCE_STAGES = new Set(['implement', 'adversarial-review', 'harden', 'final-gate'])

// Belege werden gegen den Arbeitsbaum der Session geprueft. Ohne gebundenen
// Workspace gibt es keinen Root — dann bleibt es beim Formatcheck.
function evidenceRoot(mission) {
  try {
    const session = mission?.session_id ? getSession(mission.session_id) : null
    const workspace = session?.workspace ? getWorkspace(session.workspace) : null
    return workspace?.root || null
  } catch {
    return null
  }
}

export const MISSION_STAGES = [
  {
    id: 'plan',
    title: 'Planung',
    instruction: 'Zerlege das Ziel in prüfbare Arbeitspakete. Delegiere die Planung an einen Abteilungsmanager. Kein Code, kein Edit.',
  },
  {
    id: 'plan-review',
    title: 'Adversarialer Plan-Review',
    instruction: 'Lass den Plan adversarial prüfen: Annahmen, Risiken, fehlende Abnahme. Delegiere an einen Abteilungsmanager; kein Code.',
  },
  {
    id: 'implement',
    title: 'Implementierung',
    instruction: 'Lass die Arbeitspakete implementieren. Delegiere an einen Abteilungsmanager; Teamleads führen Entwickler/QA. Du editierst nicht selbst.',
  },
  {
    id: 'adversarial-review',
    title: 'Adversarialer Review',
    instruction: 'Lass Implementierung und Tests adversarial prüfen. Delegiere an einen Abteilungsmanager; kein eigener Edit.',
  },
  {
    id: 'harden',
    title: 'Härtung',
    instruction: 'Lass die gefundenen Schwachstellen und offenen Risiken härten und erneut prüfen. Delegiere an einen Abteilungsmanager.',
  },
  {
    id: 'final-gate',
    title: 'Endabnahme',
    instruction: 'Lass die Endabnahme mit Evidenz, Tests und offenen Grenzen durchführen. Delegiere an einen Abteilungsmanager. Melde complete nur mit belegter Abnahme.',
  },
  {
    id: 'push',
    title: 'Push',
    instruction: 'Veröffentliche nur nach ausdrücklicher Freigabe und nur mit konfiguriertem Git-Remote. In diesem Workspace ist kein Push freigegeben.',
  },
]

// Welche Spezialisten eine Stufe tatsaechlich braucht. Vorher war das nur ein
// Satz Prosa ("adversarial pruefen") bei identischer Rollenmenge fuer alle
// Stufen; jetzt steht die Rollenabsicht im Prompt und der Graph kann sie tragen.
const STAGE_ROLES = {
  plan: ['thinker', 'atomizer'],
  'plan-review': ['red-team', 'static-analyst'],
  implement: ['code-researcher', 'code-searcher', 'editor', 'crosscheck', 'test-agent'],
  'adversarial-review': ['red-team', 'static-analyst', 'crosscheck'],
  harden: ['editor', 'test-agent', 'static-analyst'],
  'final-gate': ['crosscheck', 'static-analyst'],
  push: [],
}

// Jede Kuerzung traegt ihren Grund und ihre Groesse. Ein Auszug ohne Marker
// ist eine Luege ueber die Vollstaendigkeit.
function cutMarked(text, limit) {
  if (text.length <= limit) return text
  return `${text.slice(0, limit)}\n[… ${text.length - limit} Zeichen gekuerzt; vollstaendig in jobs.result]`
}

function promptFor(mission, index, previous = []) {
  const stage = MISSION_STAGES[index]
  const roles = STAGE_ROLES[stage.id] || []
  const history = previous.length
    ? previous.map((p) => `- ${p.stage}: ${cutMarked(String(p.result || ''), 4000)}`).join('\n')
    : '- keine Vorphase'
  return [
    `AUTONOME MISSION ${mission.id} · STUFE ${index + 1}/${MISSION_STAGES.length}: ${stage.title}`,
    '',
    `CEO-ZIEL: ${mission.goal}`,
    '',
    ...(mission.scope ? [`SCOPE (Revision ${mission.revision || 1}): ${mission.scope}`] : []),
    ...(mission.acceptance ? [`ABNAHME: ${mission.acceptance}`] : []),
    '',
    `AUFTRAG DIESER STUFE: ${stage.instruction}`,
    '',
    'Du bist der Lead Developer und Projektmanager. Du löst nichts selbst: du delegierst per dispatch_job (einzeln) oder dispatch_jobs (1–12 Jobs atomar) an einen Abteilungsmanager; dieser delegiert an Teamleads; Teamleads an Entwickler/QA.',
    `Rollen fuer diese Stufe (ueber die Ebenen): ${roles.length ? roles.join(', ') : 'keine (Gate-Stufe)'}.`,
    'Pflicht: scope und acceptance im Contract. Die Stufe ist erst fertig, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist.',
    'Pflicht: mindestens EIN Zwischenbericht pro Stufe per report_progress — sobald der erste Kind-Job terminal ist oder ein Blocker auftaucht. Ein Bericht ohne Delegation zaehlt nicht.',
    'Der Nutzer kann dir jederzeit eine NACHRICHT schicken; sie kommt als User-Message. Behandle sie als verbindliche Scope-Korrektur: passe die Delegation an, statt den alten Auftrag zu wiederholen. Aenderst du den Scope dadurch, gehoert das in den Contract.',
    'Was nicht in dein Prompt-Budget passt, wird als ausgelassen markiert. Lies es per read_job_result (Jobs deines Auftragsbaums), statt es zu erfinden.',
    'Kein Push in dieser Stufe. Keine erfundenen Testergebnisse.',
    '',
    'BISHERIGE STUFEN:',
    history,
  ].join('\n')
}

function stageRows(missionId) {
  return all('SELECT * FROM mission_stages WHERE mission_id = ? ORDER BY rowid ASC', missionId)
}

export function missionFromRows(row, stages = stageRows(row.id)) {
  if (!row) return null
  const reports = all(
    'SELECT * FROM mission_reports WHERE mission_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 20',
    row.id,
  )
  return {
    id: row.id,
    sessionId: row.session_id,
    goal: row.goal,
    // Scope und Abnahme sind jetzt versionierte Felder der Mission, nicht nur
    // ein Satz im Contract eines Jobs.
    scope: row.scope || '',
    acceptance: row.acceptance || '',
    revision: Number(row.revision) || 1,
    replanPending: Number(row.replan_pending) === 1,
    state: row.state,
    stage: row.stage,
    stageIndex: Number(row.stage_index) || 0,
    stages: stages.map((s) => {
      const started = s.started_at ? new Date(s.started_at).getTime() : 0
      const ended = s.updated_at ? new Date(s.updated_at).getTime() : 0
      const terminal = ['complete', 'blocked', 'failed'].includes(s.state)
      const durationMs = started && ended && (terminal || ended > started) ? Math.max(0, ended - started) : 0
      return {
        stage: s.stage,
        state: s.state,
        jobId: s.job_id,
        error: s.error,
        report: s.report || '',
        startedAt: s.started_at,
        updatedAt: s.updated_at,
        durationMs,
      }
    }),
    reports: reports.map((r) => ({
      id: r.id,
      stage: r.stage,
      jobId: r.job_id,
      source: r.source,
      body: r.body,
      createdAt: r.created_at,
    })).reverse(),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// Zwischenbericht: eigener Strom, nicht Contract-Beigabe. Ein Bericht ist
// jederzeit moeglich, auch mitten in der Delegation.
export async function reportStage(missionId, stage, body, source = 'runtime', jobId = null) {
  const text = String(body || '').trim()
  if (!text) return null
  const at = nowIso()
  const id = newId('report')
  const capped = text.slice(0, 4000)
  tx(() => {
    run(
      'INSERT INTO mission_reports(id, mission_id, stage, job_id, source, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      id, missionId, stage, jobId, String(source).slice(0, 40), capped, at,
    )
    // Der Watchdog ergaenzt den Bericht, er ersetzt ihn nicht: sonst
    // ueberschreibt ein Stillstandshinweis die Nutzerkorrektur im Stufenpanel.
    if (String(source) !== 'watchdog') {
      run(
        'UPDATE mission_stages SET report = ?, updated_at = ? WHERE mission_id = ? AND stage = ?',
        capped, at, missionId, stage,
      )
    }
  })
  await trace('mission.report', { missionId, stage, source, jobId, zeichen: text.length })
  return id
}

// Welche Mission (und Stufe) haengt an diesem Job? Der Weg geht ueber die
// Elternkette zu mission_stages.job_id — dafuer braucht jobs keine neue Spalte,
// und ein Kind erbt den Missionsbezug ohne Zusatzplumbing.
export function missionContextForJob(jobId) {
  let current = jobId
  for (let depth = 0; depth < 8 && current; depth += 1) {
    const stage = get('SELECT mission_id, stage FROM mission_stages WHERE job_id = ? LIMIT 1', current)
    if (stage) {
      const mission = getMission(stage.mission_id)
      if (mission) {
        return {
          missionId: mission.id,
          stage: mission.stage,
          goal: mission.goal,
          scope: mission.scope,
          acceptance: mission.acceptance,
          revision: mission.revision,
        }
      }
    }
    current = get('SELECT parent_id FROM jobs WHERE id = ?', current)?.parent_id || null
  }
  return null
}

// Werkzeugkoerper fuer report_progress. Ohne Mission landet der Bericht im
// Forum, damit er nicht in einem Job-Resultat verschwindet.
export async function reportProgress(context = {}, args = {}) {
  const body = String(args.body || '').trim()
  if (!body) throw Object.assign(new Error('body fehlt'), { code: 'bad_request' })
  const kind = String(args.kind || 'status')
  const ctx = context.jobId ? missionContextForJob(context.jobId) : null
  if (ctx) {
    await reportStage(ctx.missionId, ctx.stage, body, kind, context.jobId)
    return { missionId: ctx.missionId, stage: ctx.stage, threadId: null, recorded: true }
  }
  const { boardPostIn } = await import('./board-repo.mjs')
  const role = String(context.role || 'agent')
  // mentions:[role] laesst boardPostIn den offenen Thread dieser Rolle
  // wiederverwenden. Mit [] entstand pro Bericht ein neuer Thread.
  const thread = await boardPostIn({
    author: role,
    role,
    title: `Zwischenbericht ${role}`,
    body,
    mentions: [role],
  }, async () => { null })
  return { missionId: null, stage: null, threadId: thread?.id || null, recorded: true }
}

// Eine Mission ist ein Zustandsobjekt, kein Nebenlaeufigkeitswunder. Jede
// Mutation, die eine Stufe einordnet oder verwirft, laeuft durch diese Kette;
// sonst koennen PATCH und Heartbeat gleichzeitig zwei Stufenjobs einreihen.
let missionLock = Promise.resolve()
function withMissionLock(fn) {
  const next = missionLock.then(fn, fn)
  missionLock = next.then(() => {}, () => {})
  return next
}

// Scope-Neuausrichtung: Revision erhoehen, Arbeit unter der alten Revision
// verwerfen, Stufe unter der neuen Revision neu einordnen. Eine Nachricht an
// den Manager waere keine Umsteuerung.
export function updateMissionScope(id, input = {}) {
  return withMissionLock(() => updateMissionScopeInner(id, input))
}

async function updateMissionScopeInner(id, input = {}) {
  const mission = getMission(id)
  if (!mission) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
  if (!['running', 'blocked'].includes(mission.state)) {
    throw Object.assign(new Error(`Mission ist ${mission.state}; Scope nur waehrend running oder blocked aenderbar`), { code: 'bad_request' })
  }
  const scope = input.scope === undefined ? mission.scope : String(input.scope || '').trim().slice(0, 8000)
  const acceptance = input.acceptance === undefined ? mission.acceptance : String(input.acceptance || '').trim().slice(0, 8000)
  const note = String(input.note || '').trim()
  const at = nowIso()
  // Revision in der Datenbank zaehlen, nicht im Speicher: zwei PATCHes duerfen
  // nicht dieselbe Revision schreiben.
  run(
    'UPDATE missions SET scope = ?, acceptance = ?, revision = revision + 1, updated_at = ? WHERE id = ?',
    scope, acceptance, at, id,
  )
  const revision = Number(get('SELECT revision FROM missions WHERE id = ?', id)?.revision) || 1
  const stages = stageRows(id)
  const index = Number(get('SELECT stage_index FROM missions WHERE id = ?', id)?.stage_index) || 0
  const current = stages[index]
  const raw = get('SELECT * FROM missions WHERE id = ?', id)
  const activeJob = current?.job_id ? get('SELECT id, state FROM jobs WHERE id = ?', current.job_id) : null
  await reportStage(id, current?.stage || mission.stage, note || `Scope auf Revision ${revision} gesetzt.`, 'user', current?.job_id || null)
  let replan = 'enqueued'
  if (activeJob && !isTerminalState(activeJob.state)) {
    const { cancelJob } = await import('./orchestrator.mjs')
    await cancelJob(activeJob.id, { reason: `Scope-Revision ${revision}: Arbeit unter alter Revision verworfen` })
    // Auch aus blocked: der Abbruch laeuft asynchron (ein laufender
    // Provider-Call wird nicht abgeschnitten), die Neuplanung muss aber von
    // advanceMissions eingesammelt werden — und das liest nur running.
    run(`UPDATE missions SET replan_pending = 1, state = 'running', stall_at = NULL, updated_at = ? WHERE id = ?`, at, id)
    replan = 'pending'
  } else {
    // Kein aktiver Job (blockiert, terminal oder noch gar nicht gestartet):
    // sofort neu einordnen. enqueueStage loescht replan_pending mit.
    await enqueueStage(raw, index)
  }
  await trace('mission.revised', {
    missionId: id,
    revision,
    scopeBytes: scope.length,
    acceptanceBytes: acceptance.length,
    replan,
    verworfen: activeJob?.id || null,
  })
  return getMission(id)
}

export function missionsList(limit = 30) {
  return all('SELECT * FROM missions ORDER BY created_at DESC LIMIT ?', Math.max(1, Math.min(100, Number(limit) || 30)))
    .map((row) => missionFromRows(row))
}

export function getMission(id) {
  return missionFromRows(get('SELECT * FROM missions WHERE id = ?', id))
}

async function enqueueStage(mission, index) {
  const stage = MISSION_STAGES[index]
  const previous = stageRows(mission.id)
    .filter((s) => s.state === 'complete' && s.job_id)
    .map((s) => ({ stage: s.stage, result: stageOutputs(s.job_id) }))
  const at = nowIso()
  tx(() => {
    // Ein Besitzer fuer replan_pending: wer eine Stufe einordnet, loescht das
    // Flag in derselben Transaktion. Sonst bleibt es nach resume stehen und
    // der naechste Advance plant doppelt.
    run(`UPDATE missions SET state = 'running', stage = ?, stage_index = ?, replan_pending = 0, updated_at = ? WHERE id = ?`,
      stage.id, index, at, mission.id)
    run(`UPDATE mission_stages SET state = 'starting', job_id = NULL, error = NULL, report = '', started_at = ?, updated_at = ? WHERE mission_id = ? AND stage = ?`,
      at, at, mission.id, stage.id)
  })
  const { enqueue } = await import('./orchestrator.mjs')
  const job = await enqueue({
    role: 'orchestrator',
    task: promptFor(mission, index, previous),
    context: `Mission ${mission.id}; Stufe ${index + 1}/${MISSION_STAGES.length}.`,
    sessionId: mission.session_id,
  })
  run(`UPDATE mission_stages SET state = 'running', job_id = ?, error = NULL, updated_at = ? WHERE mission_id = ? AND stage = ?`,
    job.id, nowIso(), mission.id, stage.id)
  await trace('mission.stage', { missionId: mission.id, stage: stage.id, index, jobId: job.id })
  return { mission: getMission(mission.id), job }
}

function stageOutputs(jobId) {
  const rows = all(
    `WITH RECURSIVE tree(id) AS (
       SELECT id FROM jobs WHERE id = ?
       UNION ALL
       SELECT j.id FROM jobs j JOIN tree t ON j.parent_id = t.id
     )
     SELECT id, role, state, result_preview FROM jobs WHERE id IN (SELECT id FROM tree) AND result_preview <> ''
     ORDER BY rowid ASC`,
    jobId,
  )
  const budget = 8000
  const markerReserve = 700
  let total = 0
  const parts = []
  const omitted = []
  for (const row of rows) {
    const text = cutMarked(String(row.result_preview || ''), 1600)
    if (!text) continue
    const line = `[${row.role}] ${text}`
    // Frueher: break. Ab dem sechsten Ergebnis fiel der Rest still raus, und
    // die naechste Stufe hielt den Auszug fuer den ganzen Baum.
    if (total + line.length > budget - markerReserve) {
      omitted.push(`${row.role}:${row.id}/${row.state}`)
      continue
    }
    parts.push(line)
    total += line.length
  }
  if (omitted.length) {
    parts.push(`[${omitted.length} ERGEBNISSE AUSGELASSEN: ${omitted.join(', ')} — vollstaendig in jobs.result des jeweiligen Jobs. Als offen behandeln, nicht als erledigt.]`)
  }
  return parts.join('\n')
}

// Neue Mission: Planen, nicht selbst implementieren. Der erste Job gehört dem
// persistenten Orchestrator; die weiteren Stufen startet der Heartbeat.
export async function startMission({ goal, sessionId } = {}) {
  const text = String(goal || '').trim()
  if (!text) throw Object.assign(new Error('Ziel fehlt'), { code: 'invalid_mission' })
  const session = getSession(String(sessionId || '').trim())
  if (!session) throw Object.assign(new Error('Mission braucht eine aktive Session'), { code: 'session_required' })
  if (session.state === 'closed') throw Object.assign(new Error('Session ist geschlossen'), { code: 'session_closed' })
  armSessionRelease(session.id)
  const at = nowIso()
  const mission = {
    id: newId('mission'),
    session_id: session.id,
    goal: text.slice(0, 12000),
    // Der Scope ist ein eigenes, versioniertes Feld. Ein eingefrorener
    // Goal-String liess sich weder anzeigen noch umsteuern.
    scope: String(goal || text).slice(0, 8000),
    acceptance: '',
    revision: 1,
    state: 'running',
    stage: MISSION_STAGES[0].id,
    stage_index: 0,
    created_at: at,
    updated_at: at,
  }
  tx(() => {
    run(`INSERT INTO missions(id, session_id, goal, scope, acceptance, revision, state, stage, stage_index, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      mission.id, mission.session_id, mission.goal, mission.scope, mission.acceptance, mission.revision,
      mission.state, mission.stage, mission.stage_index, mission.created_at, mission.updated_at)
    for (const stage of MISSION_STAGES) {
      run(`INSERT INTO mission_stages(mission_id, stage, state, updated_at) VALUES (?, ?, 'pending', ?)`,
        mission.id, stage.id, at)
    }
  })
  try {
    return await enqueueStage(mission, 0)
  } catch (error) {
    // enqueueStage bumpt den Stand, bevor es einreiht. Der Marker braucht den
    // aktuellen Stand, sonst greift sein CAS nicht und die Mission bleibt
    // 'starting' ohne Job bis zum naechsten Heartbeat.
    const fresh = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
    await blockMission(fresh, MISSION_STAGES[0].id, `Start fehlgeschlagen: ${error.message}`, 0)
    throw error
  }
}

export function treeState(jobId, stage = null, root = null) {
  const rows = all(
    `WITH RECURSIVE tree(id) AS (
       SELECT id FROM jobs WHERE parent_id = ?
       UNION ALL
       SELECT j.id FROM jobs j JOIN tree t ON j.parent_id = t.id
     )
     SELECT rowid, id, parent_id, role, state, exit, contract, replaces_job_id FROM jobs WHERE id IN (SELECT id FROM tree)`,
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
  const supersededBranch = (row) => {
    let current = row
    while (current) {
      if (superseded.has(current.id)) return true
      current = rowById.get(current.parent_id)
    }
    return false
  }
  const failed = failedRows.filter((row) => !supersededBranch(row)).length
  // Wer delegiert, muss Scope und Abnahme definieren — nicht nur die
  // SCOPE_ROLES. Ein Blatt (developer, qa) braucht beides laut Schema nicht;
  // das ist Absicht und in mission.child_role_gate festgehalten.
  const delegating = new Set(rows.map((row) => row.parent_id))
  const gateFailed = rows.filter((r) => {
    if (supersededBranch(r)) return false
    if (r.state !== 'complete' || (r.exit !== null && Number(r.exit) !== 0)) return false
    let contract = null
    try { contract = JSON.parse(r.contract || 'null') } catch {}
    if (!contract || !['complete', 'complete_with_warnings'].includes(contract.status)) return true
    if (contract.role !== r.role) return true
    if (WARNING_STRICT_STAGES.has(stage) && contract.status === 'complete_with_warnings') return true
    // Kinder belegen ihre Arbeit genauso: eine Phantasie-Evidenz im Kind ist
    // kein gruener Baum. Ab denselben Stufen wie beim Stufenjob.
    if (EVIDENCE_STAGES.has(stage)) {
      const problem = evidenceProblem(contract, root)
      if (problem) return true
    }
    if (!SCOPE_ROLES.has(r.role) && !delegating.has(r.id)) return false
    return !String(contract.scope || '').trim() || !String(contract.acceptance || '').trim()
  }).length
  return { active, failed, gateFailed, total: rows.length }
}

export function stageGate(job, stage, root = null) {
  let contract = null
  try { contract = JSON.parse(job.contract || 'null') } catch {}
  if (!contract) return 'Contract fehlt'
  if (!['complete', 'complete_with_warnings'].includes(contract.status)) return `Contract-Status ${contract.status} ist keine Abnahme`
  if (contract.role !== job.role) return `Contract-Rolle ${contract.role} passt nicht zu ${job.role}`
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

// Der Heartbeat ruft das auf. Eine Stufe wird nur weitergegeben, wenn ihr
// kompletter Delegationsbaum terminal und fehlerfrei ist — kein "complete"
// des Managers darf eine noch laufende Kinderkette überholen.
let advancing = false

// Abschluss ist ein Marker, kein Fakt. Ein Job, der spaet fertig wird, darf eine
// Mission nicht abschliessen, die inzwischen resumed oder blockiert wurde —
// sonst steht `complete` ueber einem Lauf, den ein Mensch gerade weiterfuehrt.
// Deshalb derselbe Compare-and-Set wie beim Blockieren, in einer Transaktion mit
// der Stufe: entweder beides oder nichts.
export async function completeMission(mission, stage) {
  const at = nowIso()
  const expectedAt = mission.updated_at || null
  let applied = false
  if (expectedAt) {
    tx(() => {
      const cas = run(
        `UPDATE missions SET state = 'complete', stall_at = NULL, updated_at = ? WHERE id = ? AND state = ? AND updated_at = ?`,
        at, mission.id, 'running', expectedAt,
      )
      if (Number(cas.changes) !== 1) return
      run(`UPDATE mission_stages SET state = 'complete', updated_at = ? WHERE mission_id = ? AND stage = ?`,
        at, mission.id, stage)
      applied = true
    })
  }
  if (!applied) {
    const current = get('SELECT state, updated_at FROM missions WHERE id = ?', mission.id)
    await trace('mission.complete_skipped', {
      missionId: mission.id,
      stage,
      grund: expectedAt ? 'Zustand oder Stand hat sich seit der Entscheidung geaendert' : 'kein_zeitstempel',
      erwartet: { state: 'running', updatedAt: expectedAt },
      gefunden: current ? { state: current.state, updatedAt: current.updated_at } : null,
    })
    return false
  }
  await trace('mission.complete', { missionId: mission.id })
  return true
}

// Ein Marker ist eine Entscheidung ueber einen Zustand, den der Aufrufer
// gelesen hat. Bis er schreibt, kann ein Mensch resumed oder den Scope
// umgesteuert haben — dann ist der Marker veraltet und darf `running` nicht
// mit `blocked` ueberschreiben. Deshalb Compare-and-Set auf (state, updated_at)
// des gelesenen Stands statt eines blinden UPDATE.
// Exportiert, weil der Release-Pfad ausserhalb des Locks blockt und weil der
// CAS ohne direkten Aufruf nicht pruefbar waere (siehe mission-markers.mjs).
export async function blockMission(mission, stage, error, index = null) {
  const at = nowIso()
  // Nur ein laufender Lauf kann blockieren. `state = 'running'` ist die
  // Bedingung, nicht der gelesene Zustand: sonst wuerde ein zweiter Marker auf
  // einer bereits blockierten Mission sie erneut "blockieren" und ein zweites
  // Event schreiben.
  const expectedState = 'running'
  const expectedAt = mission.updated_at || null
  // Ohne Zeitstempel gibt es keinen Stand, gegen den man schreiben koennte.
  // Ein Fallback auf `state` allein wuerde den CAS still aushebeln: eine frisch
  // resumed Mission ist auch 'running' und wuerde den alten Marker schlucken.
  if (!expectedAt) {
    await trace('mission.marker_skipped', {
      missionId: mission.id,
      stage,
      grund: 'kein_zeitstempel',
      erwartet: { state: expectedState, updatedAt: null },
      gefunden: (() => {
        const current = get('SELECT state, updated_at FROM missions WHERE id = ?', mission.id)
        return current ? { state: current.state, updatedAt: current.updated_at } : null
      })(),
      error: String(error || '').slice(0, 200),
    })
    return false
  }
  let applied = false
  tx(() => {
    const cas = `state = ? AND updated_at = ?`
    const casArgs = [expectedState, expectedAt]
    const base = index === null
      ? run(`UPDATE missions SET state = 'blocked', replan_pending = 0, updated_at = ? WHERE id = ? AND ${cas}`, at, mission.id, ...casArgs)
      : run(`UPDATE missions SET state = 'blocked', replan_pending = 0, stage = ?, stage_index = ?, updated_at = ? WHERE id = ? AND ${cas}`, stage, index, at, mission.id, ...casArgs)
    if (Number(base.changes) !== 1) return
    run(`UPDATE mission_stages SET state = 'blocked', error = ?, updated_at = ? WHERE mission_id = ? AND stage = ?`,
      error, at, mission.id, stage)
    // Ein blockierter Lauf plant nichts. Das Flag muss mit weg, sonst liegt die
    // Mission mit "Neuplanung ausstehend" und "blockiert" gleichzeitig da.
    applied = true
  })
  if (!applied) {
    const current = get('SELECT state, updated_at FROM missions WHERE id = ?', mission.id)
    await trace('mission.marker_skipped', {
      missionId: mission.id,
      stage,
      grund: 'Zustand oder Stand hat sich seit der Entscheidung geaendert',
      erwartet: { state: expectedState, updatedAt: expectedAt },
      gefunden: current ? { state: current.state, updatedAt: current.updated_at } : null,
      error: String(error || '').slice(0, 200),
    })
    return false
  }
  await trace('mission.blocked', { missionId: mission.id, stage, error })
  return true
}

// Ein haengender Baum ohne Zwischenstand ist der Grund, warum ein 1h-Run
// stumm wirkt. Der Watchdog schreibt einen Bericht, er toetet nichts: die
// Entscheidung bleibt beim Nutzer.
async function reportStall(mission, stage, job) {
  if (!stage?.started_at) return
  const stallMs = Math.max(60000, Number(config.missionStageStallMs || 20 * 60 * 1000))
  const started = new Date(stage.started_at).getTime()
  if (!Number.isFinite(started)) return
  const age = Date.now() - started
  if (age < stallMs) return
  const last = mission.stall_at ? new Date(mission.stall_at).getTime() : 0
  if (Number.isFinite(last) && last && Date.now() - last < stallMs) return
  const aktive = job
    ? Number(all(`SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ? AND state IN ('queued','running','waiting')`, job.id)[0]?.n || 0)
    : 0
  const body = `Stufe ${stage.stage} laeuft seit ${Math.round(age / 60000)} Minuten. Job ${stage.job_id} im Zustand ${job?.state || 'unbekannt'}, ${aktive} aktive Kind-Jobs.`
  run('UPDATE missions SET stall_at = ? WHERE id = ?', nowIso(), mission.id)
  await reportStage(mission.id, stage.stage, body, 'watchdog', stage.job_id)
  await trace('mission.stall', {
    missionId: mission.id,
    stage: stage.stage,
    minutes: Math.round(age / 60000),
    jobState: job?.state || null,
    aktive,
  })
}

// Ein blockierter Lauf ist kein Endzustand. Resume reiht dieselbe Stufe mit
// dem aktuell gueltigen Scope erneut ein, statt eine neue Mission zu verlangen.
export function resumeMission(id, input = {}) {
  return withMissionLock(() => resumeMissionInner(id, input))
}

async function resumeMissionInner(id, input = {}) {
  const row = get('SELECT * FROM missions WHERE id = ?', String(id || ''))
  if (!row) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
  if (row.state !== 'blocked') {
    throw Object.assign(new Error(`Mission ist ${row.state}; resume nur aus blocked`), { code: 'bad_request' })
  }
  const index = Number(row.stage_index) || 0
  const stage = MISSION_STAGES[index]
  if (!stage) throw Object.assign(new Error('Stufe unbekannt'), { code: 'bad_request' })
  // Sonst laufen zwei Stufenjobs mit demselben Scope um die Wette.
  const stageRow = get('SELECT job_id FROM mission_stages WHERE mission_id = ? AND stage = ?', row.id, stage.id)
  if (stageRow?.job_id) {
    const previousJob = get('SELECT state FROM jobs WHERE id = ?', stageRow.job_id)
    if (previousJob && !isTerminalState(previousJob.state)) {
      throw Object.assign(
        new Error(`Stufenjob ${stageRow.job_id} ist ${previousJob.state}; erst abbrechen, dann resume`),
        { code: 'job_terminal' },
      )
    }
  }
  const at = nowIso()
  tx(() => {
    run(
      `UPDATE mission_stages SET state = 'pending', job_id = NULL, error = NULL, report = '', started_at = NULL, updated_at = ? WHERE mission_id = ? AND stage = ?`,
      at, row.id, stage.id,
    )
    run(`UPDATE missions SET state = 'running', stall_at = NULL, updated_at = ? WHERE id = ?`, at, row.id)
  })
  const note = String(input.note || '').trim()
  if (note) await reportStage(row.id, stage.id, note, 'user', null)
  const { mission, job } = await enqueueStage(row, index)
  await trace('mission.resumed', { missionId: row.id, stage: stage.id, jobId: job.id, note: note ? note.slice(0, 200) : null })
  return { mission, job }
}

export function advanceMissions() {
  return withMissionLock(async () => {
    if (advancing) return { advanced: [], releases: [] }
    advancing = true
    try {
      return await advanceMissionsInner()
    } finally {
      advancing = false
    }
  }).then(async (result) => {
    // Release-Vorbereitung laeuft NACH der Lock-Freigabe. Der Snapshot macht
    // git-Aufrufe; unter dem Lock blockierte er Heartbeat, HTTP, resume und
    // jeden zweiten Advance. Vor dem Schreiben wird der Zustand erneut gelesen,
    // damit ein zwischenzeitlicher Advance kein zweites Release baut.
    for (const intent of result.releases) await runPendingRelease(intent)
    return result.advanced
  })
}

// Ein fehlgeschlagener Release-Versuch darf nicht endlos wiederholen: der
// Snapshot kostet Sekunden, und ein Heartbeat, der ihn ewig neu startet,
// blockiert nichts, aber er kommt nie an. Nach drei Fehlversuchen blockt die
// Mission sichtbar. Der Zaehler lebt im Prozess; ein Neustart beginnt neu.
const RELEASE_MAX_ATTEMPTS = 3
const releaseAttempts = new Map()

// Ein Intent ist eine Mission, die die Push-Stufe erreicht hat. Der Aufruf ist
// idempotent: prepareMissionRelease findet ein bestehendes Release und gibt es
// zurueck, statt ein zweites anzulegen.
async function runPendingRelease({ missionId, index }) {
  const current = get('SELECT * FROM missions WHERE id = ?', missionId)
  // Nur der Zustand entscheidet: die Push-Stufe ist kein Modelljob, also bleibt
  // stage_index auf der final-gate-Stufe stehen. Doppelte Vorbereitung faengt
  // prepareMissionRelease selbst ab (bestehendes Release wird zurueckgegeben).
  if (!current || current.state !== 'running') return
  const attempt = Number(releaseAttempts.get(missionId) || 0) + 1
  releaseAttempts.set(missionId, attempt)
  try {
    const { prepareMissionRelease } = await import('./release-service.mjs')
    await prepareMissionRelease(current)
    releaseAttempts.delete(missionId)
  } catch (error) {
    // Der Versuch kann Sekunden gedauert haben; der Stand von vorhin ist
    // veraltet. Ein CAS gegen den alten Stand wuerde nie greifen und die
    // Mission still auf `running` stehen lassen.
    const fresh = get('SELECT * FROM missions WHERE id = ?', missionId) || current
    const giveUp = attempt >= RELEASE_MAX_ATTEMPTS
    await trace('release.retry', {
      missionId,
      attempt,
      max: RELEASE_MAX_ATTEMPTS,
      blockiert: giveUp,
      error: String(error?.message || '').slice(0, 200),
    })
    if (!giveUp) return
    releaseAttempts.delete(missionId)
    await blockMission(fresh, 'push', `Release-Vorbereitung ${RELEASE_MAX_ATTEMPTS}× fehlgeschlagen: ${error.message}`, index)
  }
}

async function advanceMissionsInner() {
  const missions = all(`SELECT * FROM missions WHERE state = 'running' ORDER BY created_at ASC`)
  const advanced = []
  const releases = []
  for (const mission of missions) {
    // Eine Scope-Aenderung hat die alte Arbeit verworfen; sobald der
    // abgebrochene Stufenjob terminal ist, wird die Stufe unter der aktuellen
    // Revision neu eingeordnet. Das ist die deterministische Haelfte: der
    // Nutzer muss nicht hoffen, dass das Modell von selbst neu delegiert.
    if (Number(mission.replan_pending) === 1) {
      const replanIndex = Number(mission.stage_index) || 0
      const replanStage = MISSION_STAGES[replanIndex]
      if (!replanStage) {
        await blockMission(mission, String(replanIndex), 'Stufenindex ausserhalb des Plans', replanIndex)
        continue
      }
      const replanCurrent = stageRows(mission.id)[replanIndex]
      const previous = replanCurrent?.job_id
        ? get('SELECT id, state FROM jobs WHERE id = ?', replanCurrent.job_id)
        : null
      if (previous && !isTerminalState(previous.state)) {
        // Ein Nutzer, der gerade eingegriffen hat, darf nicht wieder ins
        // Schweigen laufen: derselbe Watchdog wie fuer laufende Stufen.
        await reportStall(mission, replanCurrent, previous)
        continue
      }
      try {
        const { job } = await enqueueStage(mission, replanIndex)
        await trace('mission.replanned', {
          missionId: mission.id,
          revision: Number(mission.revision) || 1,
          stage: replanStage.id,
          jobId: job.id,
        })
        advanced.push(mission.id)
      } catch (error) {
        // enqueueStage hat den Stand bereits gebumpt, bevor es scheiterte:
        // der CAS-Marker braucht den aktuellen Stand, nicht den vom Loop-Start.
        const fresh = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
        await blockMission(
          fresh,
          replanStage.id,
          `Neuordnung nach Scope-Aenderung fehlgeschlagen: ${error.message}`,
          replanIndex,
        )
      }
      continue
    }
    const stages = stageRows(mission.id)
    const index = Number(mission.stage_index) || 0
    const current = stages[index]
    if (!current?.job_id) {
      // Crash zwischen "starting" und Job-Insert: verwaisten Missionsjob einsammeln.
      if (current?.state === 'starting') {
        const orphan = get(
          `SELECT id FROM jobs WHERE role = 'orchestrator' AND state IN ('queued', 'running') AND task LIKE ? ORDER BY created_at DESC LIMIT 1`,
          `%AUTONOME MISSION ${mission.id}%`,
        )
        if (orphan) {
          run(`UPDATE mission_stages SET job_id = ?, state = 'running', updated_at = ? WHERE mission_id = ? AND stage = ?`, orphan.id, nowIso(), mission.id, current.stage)
          current.job_id = orphan.id
          current.state = 'running'
        } else {
          await blockMission(mission, current.stage, 'Stufe wurde als starting markiert, aber kein Job gefunden', index)
          continue
        }
      } else if (current?.state === 'pending') {
        // Stufe wurde nie eingeordnet: Mission und Stufen entstehen in einer
        // Transaktion, und enqueueStage setzt 'starting' noch im selben Tick
        // (kein await davor). Ein 'pending' auf der aktuellen Stufe heisst
        // also: der Prozess ist zwischen INSERT und Einordnung gestorben.
        // Ohne diesen Zweig liefe die Mission fuer immer — der Stall-Report
        // steigt ohne started_at aus, das Gate hat ohne Job nichts zu pruefen.
        await blockMission(mission, current.stage, 'Stufe wurde nie eingeordnet (kein Job, kein Startzeitpunkt)', index)
        continue
      } else continue
    }
    const job = get('SELECT * FROM jobs WHERE id = ?', current.job_id)
    // Stillstand ist ein Zustand, kein Schweigen. Eine Stufe, die laenger als
    // missionStageStallMs laeuft, schreibt einen Bericht mit dem, was sie weiss.
    await reportStall(mission, current, job)
    if (!job || job.state === 'queued' || job.state === 'running' || job.state === 'waiting') continue
    const tree = treeState(job.id, current.stage, evidenceRoot(mission))
    if (tree.active > 0) continue
    const gate = stageGate(job, current.stage, evidenceRoot(mission))
    if (Number(job.exit) !== 0 || tree.failed > 0 || tree.gateFailed > 0 || gate) {
      const error = `Stufe ${current.stage} fehlgeschlagen (Job exit ${job.exit}, Baumfehler ${tree.failed}, Gatefehler ${tree.gateFailed}, ${gate || 'ok'})`
      await blockMission(mission, current.stage, error, index)
      continue
    }
    const nextIndex = index + 1
    if (nextIndex >= MISSION_STAGES.length) {
      // Abschluss ist ein Marker wie jeder andere. Ohne CAS wuerde ein spaet
      // fertig werdender Job eine zwischenzeitlich resumed Mission abschliessen.
      const finished = await completeMission(mission, current.stage)
      if (finished) advanced.push(mission.id)
      continue
    }
    tx(() => {
      run(`UPDATE mission_stages SET state = 'complete', updated_at = ? WHERE mission_id = ? AND stage = ?`,
        nowIso(), mission.id, current.stage)
      run('UPDATE missions SET stall_at = NULL WHERE id = ?', mission.id)
    })
    if (MISSION_STAGES[nextIndex].id === 'push') {
      // Die Push-Stufe ist kein Modelljob mehr: Sie wird ein persistentes
      // Release-Gate. Ohne Repo/Remote bleibt der ehrliche Blocked-Pfad.
      // Der Snapshot selbst laeuft ausserhalb des Locks (runPendingRelease).
      releases.push({ missionId: mission.id, index: nextIndex })
      advanced.push(mission.id)
      continue
    }
    try {
      await enqueueStage(mission, nextIndex)
      advanced.push(mission.id)
    } catch (error) {
      const fresh = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
      await blockMission(fresh, MISSION_STAGES[nextIndex].id, `Stufe ${nextIndex + 1} konnte nicht starten: ${error.message}`, nextIndex)
    }
  }
  return { advanced, releases }
}

export function missionSummary() {
  const running = Number(get(`SELECT COUNT(*) AS n FROM missions WHERE state = 'running'`)?.n || 0)
  const blocked = Number(get(`SELECT COUNT(*) AS n FROM missions WHERE state = 'blocked'`)?.n || 0)
  const complete = Number(get(`SELECT COUNT(*) AS n FROM missions WHERE state = 'complete'`)?.n || 0)
  const current = get(`SELECT * FROM missions ORDER BY updated_at DESC LIMIT 1`)
  return { running, blocked, complete, current: current ? missionFromRows(current) : null }
}
