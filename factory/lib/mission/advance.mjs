// Der Heartbeat der Missionen: Stufen weiterschieben, verwaiste Jobs
// einsammeln, nach einer Scope-Aenderung neu einordnen, Push-Intents abgeben.
import { all, get, run, tx } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { trace } from '../trace.mjs'
import { isTerminalState } from '../domain/hierarchy.mjs'
import { MISSION_STAGES, stageRows } from './stages.mjs'
import { evidenceRoot, stageGate, treeState } from './gate.mjs'
import { reportStall } from './report.mjs'
import { enqueueStage } from './schedule.mjs'
import { blockMission, completeMission } from './markers.mjs'
import { withMissionLock } from './lock.mjs'
import { completeStepsForStage, loadPlan, nextStageIndex, writePlan } from './plan.mjs'

// Eine Stufe wird nur weitergegeben, wenn ihr kompletter Delegationsbaum
// terminal und fehlerfrei ist — kein "complete" des Managers darf eine noch
// laufende Kinderkette überholen.
let advancing = false

// Ein fehlgeschlagener Release-Versuch darf nicht endlos wiederholen: der
// Snapshot kostet Sekunden, und ein Heartbeat, der ihn ewig neu startet,
// blockiert nichts, aber er kommt nie an. Nach drei Fehlversuchen blockt die
// Mission sichtbar. Der Zaehler lebt im Prozess; ein Neustart beginnt neu.
const RELEASE_MAX_ATTEMPTS = 3
const releaseAttempts = new Map()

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
    const { prepareMissionRelease } = await import('../release-service.mjs')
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

// Der Plan ist ein Vertrag, kein Versprechen: er wird erst uebernommen, wenn
// die Planstufe ihn in ihrem Contract liefert und die Validierung ihn traegt.
// Ein ungueltiger Plan blockt nicht die Mission — er wird verworfen und im
// Trace benannt; dann laeuft der alte Pfad weiter (kein stiller Fallback).
async function adoptPlanFromJob(mission, current, job) {
  if (current.stage !== 'plan' || !job?.contract) return
  const revision = Number(mission.revision) || 1
  if (loadPlan(mission.id, revision)) return
  let contract = null
  try {
    contract = typeof job.contract === 'string' ? JSON.parse(job.contract) : job.contract
  } catch {
    return
  }
  if (!contract?.plan) return
  try {
    const plan = writePlan(mission.id, revision, contract.plan, {
      scope: mission.scope,
      acceptance: mission.acceptance,
      author: job.role || 'orchestrator',
    })
    await trace('mission.plan', {
      missionId: mission.id,
      revision,
      steps: plan?.steps?.length || 0,
    })
  } catch (error) {
    await trace('mission.plan_rejected', {
      missionId: mission.id,
      revision,
      error: String(error?.message || '').slice(0, 200),
    })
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
    // Der Plan ersetzt die starre index+1-Folge, ohne die Stufenmechanik
    // (Gate, Prompt, Job) zu verdoppeln. Ohne Plan bleibt der alte Pfad.
    await adoptPlanFromJob(mission, current, job)
    const nextIndex = nextStageIndex(mission.id, mission.revision, index, { completedStage: current.stage })
    if (nextIndex === null) {
      await blockMission(
        mission,
        current.stage,
        'Plan-Abhaengigkeit nicht aufloesbar: kein Schritt der naechsten Stufe ist bereit',
        index,
      )
      continue
    }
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
      completeStepsForStage(mission.id, Number(mission.revision) || 1, current.stage, job.id)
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
