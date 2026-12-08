// Autonome Mission: Der Orchestrator ist Lead Developer, der Nutzer ist CEO.
// Die Phasen sind deterministisch; jede Phase ist ein eigener Orchestrator-Job,
// der wiederum nur delegiert. Der Heartbeat schiebt die Mission weiter, sobald
// der komplette Job-Baum einer Phase terminal ist.
//
// Dieses Modul besitzt nur den Lebenszyklus (starten, umsteuern, fortsetzen).
// Die Bausteine liegen daneben und werden hier re-exportiert, damit jeder
// bestehende Import unveraendert weiterlaeuft:
//   mission/stages.mjs    Stufendefinitionen, Prompt, Stufenzeilen, Auszuege
//   mission/gate.mjs      Baumzustand, Stufen-Gate, Evidenz-Wurzel
//   mission/report.mjs    Berichte, Leser, Stall-Watchdog
//   mission/schedule.mjs  eine Stufe einordnen
//   mission/markers.mjs   CAS-Marker (complete, blocked)
//   mission/advance.mjs   Heartbeat, Neuplanung, Release-Intents
//   mission/lock.mjs      das gemeinsame Lock-Singleton
import { get, run, tx } from './db.mjs'
import { nowIso, newId } from './store.mjs'
import { getSession } from './session-repo.mjs'
import { trace } from './trace.mjs'
import { armSessionRelease } from './release-service.mjs'
import { isTerminalState } from './domain/hierarchy.mjs'
import { MISSION_STAGES } from './mission/stages.mjs'
import { getMission, reportStage } from './mission/report.mjs'
import { enqueueStage } from './mission/schedule.mjs'
import { blockMission } from './mission/markers.mjs'
import { withMissionLock } from './mission/lock.mjs'
import { recordRevision } from './mission/plan.mjs'
import { impactFor } from './inbox.mjs'
import { classifyMissionShape } from './intake/classify.mjs'

export { MISSION_STAGES } from './mission/stages.mjs'
export { stageGate, treeState, evidenceRoot } from './mission/gate.mjs'
export {
  missionFromRows,
  missionsList,
  getMission,
  missionContextForJob,
  reportStage,
  reportProgress,
  reportStall,
  missionSummary,
} from './mission/report.mjs'
export { completeMission, blockMission } from './mission/markers.mjs'
export { advanceMissions } from './mission/advance.mjs'

// Scope-Neuausrichtung: Revision erhoehen, Arbeit unter der alten Revision
// verwerfen, Stufe unter der neuen Revision neu einordnen. Eine Nachricht an
// den Manager waere keine Umsteuerung.
export function updateMissionScope(id, input = {}) {
  return withMissionLock(() => updateMissionScopeInner(id, input))
}

async function updateMissionScopeInner(id, input = {}) {
  const mission = getMission(id)
  if (!mission) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
  const scopeSession = getSession(mission.sessionId)
  if (!scopeSession || scopeSession.state !== 'active') {
    throw Object.assign(new Error('Session ist nicht aktiv; Scope bleibt unveraendert'), { code: 'session_closed' })
  }
  if (!['running', 'blocked'].includes(mission.state)) {
    throw Object.assign(new Error(`Mission ist ${mission.state}; Scope nur waehrend running oder blocked aenderbar`), { code: 'bad_request' })
  }
  const scope = input.scope === undefined ? mission.scope : String(input.scope || '').trim().slice(0, 8000)
  const acceptance = input.acceptance === undefined ? mission.acceptance : String(input.acceptance || '').trim().slice(0, 8000)
  const note = String(input.note || '').trim()
  const at = nowIso()
  // Revision in der Datenbank zaehlen, nicht im Speicher: zwei PATCHes duerfen
  // nicht dieselbe Revision schreiben.
  // Eine neue Revision ist ein neuer Auftrag: die alte Arbeitsform darf nicht
  // als Etikett auf einem groesseren Scope weiterleben.
  run(
    'UPDATE missions SET scope = ?, acceptance = ?, work_shape = ?, revision = revision + 1, updated_at = ? WHERE id = ?',
    scope, acceptance, classifyMissionShape(scope), at, id,
  )
  const revision = Number(get('SELECT revision FROM missions WHERE id = ?', id)?.revision) || 1
  // Eine Revision ist eine Zeile in der Historie, nicht nur ein Zaehler: der
  // alte Plan bleibt unter seiner Revision lesbar.
  recordRevision(id, { revision, scope, acceptance, author: 'user' })
  // Impact vor dem Umbau festhalten: betroffen ist, was unter der alten
  // Revision arbeitet. Die Liste bleibt sichtbar, auch wenn der aktive Job
  // gleich abgebrochen wird — veraltete Ergebnisse werden markiert, nicht
  // geloescht.
  const impact = impactFor({ missionId: id, revision, kind: 'scope' })
  // Die Stufe wird ueber die persistierte ID adressiert, nicht ueber den Index:
  // nach einem Replan mit anderer Zeilenzahl zeigt der Index auf einen fremden
  // Job, die Stage-ID nicht.
  const raw = get('SELECT * FROM missions WHERE id = ?', id)
  const currentStageId = raw?.stage || mission.stage
  const current = get('SELECT * FROM mission_stages WHERE mission_id = ? AND stage = ?', id, currentStageId)
  const activeJob = current?.job_id ? get('SELECT id, state FROM jobs WHERE id = ?', current.job_id) : null
  await reportStage(id, current?.stage || currentStageId, note || `Scope auf Revision ${revision} gesetzt.`, 'user', current?.job_id || null)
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
    // Nach einer Revision ist die alte Schritt-ID keine gueltige Adresse mehr;
    // null heisst "Stufe ohne Schrittbezug", nicht "alter Schritt unter neuer
    // Revision".
    await enqueueStage(raw, currentStageId, null)
  }
  await trace('mission.revised', {
    missionId: id,
    revision,
    scopeBytes: scope.length,
    acceptanceBytes: acceptance.length,
    replan,
    verworfen: activeJob?.id || null,
    betroffen: impact.affected,
    kriterium: impact.criterion,
  })
  return getMission(id)
}

// Neue Mission: Planen, nicht selbst implementieren. Der erste Job gehört dem
// persistenten Orchestrator; die weiteren Stufen startet der Heartbeat.
export async function startMission({ goal, sessionId } = {}) {
  const text = String(goal || '').trim()
  if (!text) throw Object.assign(new Error('Ziel fehlt'), { code: 'invalid_mission' })
  const session = getSession(String(sessionId || '').trim())
  if (!session) throw Object.assign(new Error('Mission braucht eine aktive Session'), { code: 'session_required' })
  // 'archived' ist keine Arbeitsfreigabe. Frueher wurde nur 'closed' geprueft;
  // dadurch konnte eine archivierte Session eine neue Mission anlegen und
  // erst beim Job scheitern — als blockierte Mission ohne Job.
  if (session.state !== 'active') {
    throw Object.assign(
      new Error(session.state === 'closed' ? 'Session ist geschlossen' : 'Session ist archiviert'),
      { code: 'session_closed' },
    )
  }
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
    // Der Auftrag bestimmt die Form. Der Plan entscheidet weiterhin, welche
    // Stufen wirklich Arbeit haben; diese Marke macht die Proportionalitaet
    // sichtbar und geht in jeden Stufenprompt.
    work_shape: classifyMissionShape(text),
    revision: 1,
    state: 'running',
    stage: MISSION_STAGES[0].id,
    stage_index: 0,
    created_at: at,
    updated_at: at,
  }
  tx(() => {
    run(`INSERT INTO missions(id, session_id, goal, scope, acceptance, work_shape, revision, state, stage, stage_index, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      mission.id, mission.session_id, mission.goal, mission.scope, mission.acceptance, mission.work_shape, mission.revision,
      mission.state, mission.stage, mission.stage_index, mission.created_at, mission.updated_at)
    for (const stage of MISSION_STAGES) {
      run(`INSERT INTO mission_stages(mission_id, stage, state, updated_at) VALUES (?, ?, 'pending', ?)`,
        mission.id, stage.id, at)
    }
  })
  try {
    return await enqueueStage(mission, MISSION_STAGES[0].id)
  } catch (error) {
    // enqueueStage bumpt den Stand, bevor es einreiht. Der Marker braucht den
    // aktuellen Stand, sonst greift sein CAS nicht und die Mission bleibt
    // 'starting' ohne Job bis zum naechsten Heartbeat.
    const fresh = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
    await blockMission(fresh, MISSION_STAGES[0].id, `Start fehlgeschlagen: ${error.message}`)
    throw error
  }
}

// Ein blockierter Lauf ist kein Endzustand. Resume reiht dieselbe Stufe mit
// dem aktuell gueltigen Scope erneut ein, statt eine neue Mission zu verlangen.
export function resumeMission(id, input = {}) {
  return withMissionLock(() => resumeMissionInner(id, input))
}

async function resumeMissionInner(id, input = {}) {
  const row = get('SELECT * FROM missions WHERE id = ?', String(id || ''))
  if (!row) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
  const resumeSession = getSession(row.session_id)
  if (!resumeSession || resumeSession.state !== 'active') {
    throw Object.assign(new Error('Session ist nicht aktiv; Mission bleibt blockiert'), { code: 'session_closed' })
  }
  if (row.state !== 'blocked') {
    throw Object.assign(new Error(`Mission ist ${row.state}; resume nur aus blocked`), { code: 'bad_request' })
  }
  const stage = MISSION_STAGES.find((entry) => entry.id === row.stage)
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
  const { mission, job } = await enqueueStage(row, stage.id, row.stage_step_id || null)
  await trace('mission.resumed', { missionId: row.id, stage: stage.id, jobId: job.id, note: note ? note.slice(0, 200) : null })
  return { mission, job }
}
