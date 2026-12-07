// Eine Stufe einordnen: der einzige Ort, der Missionsstatus und Stufenzeile
// gemeinsam schreibt und danach den Job einreiht. Kein Lock — der Aufrufer
// haelt ihn (mission.mjs) oder ist selbst der Heartbeat (advance.mjs).
import { run, tx } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { trace } from '../trace.mjs'
import { MISSION_STAGES, promptFor, stageRows, stageOutputs } from './stages.mjs'
import { getMission } from './report.mjs'

export async function enqueueStage(mission, index) {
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
  const { enqueue } = await import('../orchestrator.mjs')
  const job = await enqueue({
    role: 'orchestrator',
    task: promptFor(mission, index, previous),
    context: `Mission ${mission.id}; Stufe ${index + 1}/${MISSION_STAGES.length}.`,
    sessionId: mission.session_id,
    // Die Stufe traegt die Revision, unter der sie abgenommen wird. Ohne diese
    // Bindung kann ein Scope-Wechsel alte Arbeit nicht als alt erkennen.
    missionId: mission.id,
    revision: Number(mission.revision) || 1,
    acceptance: String(mission.acceptance || ''),
  })
  run(`UPDATE mission_stages SET state = 'running', job_id = ?, error = NULL, updated_at = ? WHERE mission_id = ? AND stage = ?`,
    job.id, nowIso(), mission.id, stage.id)
  await trace('mission.stage', { missionId: mission.id, stage: stage.id, index, jobId: job.id })
  return { mission: getMission(mission.id), job }
}
