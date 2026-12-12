// Eine Stufe einordnen: der einzige Ort, der Missionsstatus und Stufenzeile
// gemeinsam schreibt und danach den Job einreiht. Kein Lock — der Aufrufer
// haelt ihn (mission.mjs) oder ist selbst der Heartbeat (advance.mjs).
import { run, tx } from '../db.mjs'
import { nowIso, newId } from '../store.mjs'
import { trace } from '../trace.mjs'
import { MISSION_STAGES, promptFor, stageRows, stageOutputs } from './stages.mjs'
import { planFromContract, planStageJob, planSteps } from './plan.mjs'
import { getMission } from './report.mjs'
import { assertSessionActive } from '../session-repo.mjs'

// Die Stufe ist eine ID, kein Array-Index. Der Index wird nur noch fuer die
// Anzeige und den Prompt-Text abgeleitet; ein Replan mit anderer Zeilenzahl
// kann damit nicht mehr auf den falschen Job zeigen.
export function stageIndexOf(stage) {
  return MISSION_STAGES.findIndex((entry) => entry.id === stage)
}

export async function enqueueStage(mission, stageId, stepId = null) {
  // Letzte gemeinsame Sperre vor dem Job-Insert. Start, Resume, Scope-Patch
  // und Heartbeat laufen alle hier durch; ein archivierter Zustand darf in
  // keinem dieser Wege neue Arbeit erzeugen.
  assertSessionActive(mission?.session_id, {
    missingCode: 'session_closed',
    missingMessage: 'Session ist nicht aktiv; Stufe nicht eingeordnet',
    closedMessage: 'Session ist nicht aktiv; Stufe nicht eingeordnet',
    archivedMessage: 'Session ist nicht aktiv; Stufe nicht eingeordnet',
  })
  const index = stageIndexOf(stageId)
  if (index < 0) throw Object.assign(new Error(`Stufe unbekannt: ${stageId}`), { code: 'bad_request' })
  const stage = MISSION_STAGES[index]
  const previous = stageRows(mission.id)
    .filter((s) => s.state === 'complete' && s.job_id)
    .map((s) => ({ stage: s.stage, result: stageOutputs(s.job_id) }))
  // Der Plandatensatz dieser Stufe. Die ID liegt schon seit dem Plan in
  // `missions.stage_step_id`; gelesen wurde sie bis Phase 2 nie. Ohne Treffer
  // verhaelt sich der Prompt wie vorher — kein erfundener Schritt.
  const step = stepId
    ? (planSteps(mission)?.steps || []).find((entry) => entry.id === stepId) || null
    : null
  // Die Pruefstufe bekommt ihre Quelle vor ihrem Urteil: den Plan aus dem
  // Contract der Planstufe, nicht den gekuerzten Verlaufstext. Fehlt er, steht
  // das als Befund im Prompt und nicht als Stufenfehler im Gate.
  const planSource = stage.id === 'plan-review' ? planStageJob(mission) : null
  const at = nowIso()
  // Die Job-ID entsteht VOR dem Insert. Damit steht sie im selben Commit wie
  // state='starting'; ein Crash zwischen beiden Schritten hinterlaesst eine
  // Zeile, die auf einen Job zeigt, statt einen Job, den niemand zuordnen kann.
  const jobId = newId('job')
  tx(() => {
    // Ein Besitzer fuer replan_pending: wer eine Stufe einordnet, loescht das
    // Flag in derselben Transaktion. Sonst bleibt es nach resume stehen und
    // der naechste Advance plant doppelt.
    run(`UPDATE missions SET state = 'running', stage = ?, stage_index = ?, stage_step_id = ?, replan_pending = 0, updated_at = ? WHERE id = ?`,
      stage.id, index, stepId, at, mission.id)
    run(`UPDATE mission_stages SET state = 'starting', job_id = ?, step_id = ?, error = NULL, report = '', started_at = ?, updated_at = ? WHERE mission_id = ? AND stage = ?`,
      jobId, stepId, at, at, mission.id, stage.id)
  })
  const { enqueue } = await import('../orchestrator.mjs')
  const job = await enqueue({
    id: jobId,
    role: 'orchestrator',
    task: promptFor(mission, index, previous, step,
      stage.id === 'plan-review' ? { plan: planFromContract(planSource) } : {}),
    context: `Mission ${mission.id}; Stufe ${index + 1}/${MISSION_STAGES.length}.`,
    sessionId: mission.session_id,
    // Die Stufe traegt die Revision, unter der sie abgenommen wird. Ohne diese
    // Bindung kann ein Scope-Wechsel alte Arbeit nicht als alt erkennen.
    missionId: mission.id,
    revision: Number(mission.revision) || 1,
    // Dieselbe Rangfolge wie im Prompt: der Schritt ist die konkrete Abnahme
    // dieser Stufe, die Mission der Fallback. Der Worker-Prompt rendert diesen
    // Wert (`board-context.mjs`), statt ihn nur zu speichern.
    acceptance: String(step?.acceptance || mission.acceptance || ''),
  })
  run(`UPDATE mission_stages SET state = 'running', error = NULL, updated_at = ? WHERE mission_id = ? AND stage = ?`,
    nowIso(), mission.id, stage.id)
  await trace('mission.stage', { missionId: mission.id, stage: stage.id, index, stepId, jobId: job.id })
  return { mission: getMission(mission.id), job }
}
