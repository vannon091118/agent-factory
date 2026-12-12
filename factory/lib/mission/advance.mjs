// Der Heartbeat der Missionen: Stufen weiterschieben, verwaiste Jobs
// einsammeln, nach einer Scope-Aenderung neu einordnen, Push-Intents abgeben.
import { all, get, run, tx } from '../db.mjs'
import { config, nowIso } from '../store.mjs'
import { trace } from '../trace.mjs'
import { isTerminalState } from '../domain/hierarchy.mjs'
import { blockingFindings } from '../domain/contract.mjs'
import { evidenceRoot, stageGate, treeState } from './gate.mjs'
import { reportStall } from './report.mjs'
import { enqueueStage, stageIndexOf } from './schedule.mjs'
import { blockMission, completeMission } from './markers.mjs'
import { applyBaselineBeforeStage } from './baseline.mjs'
import { withMissionLock } from './lock.mjs'
import { completeStepsForStage, loadPlan, nextStage, writePlan } from './plan.mjs'
// Eine Stufe wird nur weitergegeben, wenn ihr kompletter Delegationsbaum
// terminal und fehlerfrei ist — kein "complete" des Managers darf eine noch
// laufende Kinderkette überholen.
let advancing = false
// Ein fehlgeschlagener Release-Versuch darf nicht endlos wiederholen: der
// Snapshot kostet Sekunden, und ein Heartbeat, der ihn ewig neu startet,
// blockiert nichts, aber er kommt nie an. Nach drei Fehlversuchen blockt die
// Mission sichtbar. Der Zaehler liegt in `missions.release_attempts`, damit ein
// Neustart nicht wieder bei null beginnt.
const RELEASE_MAX_ATTEMPTS = 3

// Fuer den Test sichtbar: derselbe Schreibpfad wie runPendingRelease.
export function noteReleaseAttempt(missionId) {
  run('UPDATE missions SET release_attempts = release_attempts + 1, updated_at = ? WHERE id = ?', nowIso(), missionId)
  return Number(get('SELECT release_attempts FROM missions WHERE id = ?', missionId)?.release_attempts || 0)
}

export function clearReleaseAttempts(missionId) {
  run('UPDATE missions SET release_attempts = 0 WHERE id = ?', missionId)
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

// Ein Intent ist eine Mission, die die Push-Stufe erreicht hat. Der Aufruf ist
// idempotent: prepareMissionRelease findet ein bestehendes Release und gibt es
// zurueck, statt ein zweites anzulegen.
async function runPendingRelease({ missionId }) {
  const current = get('SELECT * FROM missions WHERE id = ?', missionId)
  // Nur der Zustand entscheidet: die Push-Stufe ist kein Modelljob, also bleibt
  // stage_index auf der final-gate-Stufe stehen. Doppelte Vorbereitung faengt
  // prepareMissionRelease selbst ab (bestehendes Release wird zurueckgegeben).
  if (!current || current.state !== 'running') return
  // Nach einer Blockade und einem manuellen resume bekommt die Mission einen
  // frischen Versuchsrahmen; sonst waere der naechste Lauf sofort wieder
  // blockiert, ohne den Snapshot ueberhaupt zu versuchen.
  if (Number(current.release_attempts || 0) >= RELEASE_MAX_ATTEMPTS) clearReleaseAttempts(missionId)
  const attempt = noteReleaseAttempt(missionId)
  try {
    const { prepareMissionRelease } = await import('../release-service.mjs')
    await prepareMissionRelease(current)
    clearReleaseAttempts(missionId)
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
    // Zaehler bleibt stehen: der Block ist der Beweis, nicht der Wunsch.
    await blockMission(fresh, 'push', `Release-Vorbereitung ${RELEASE_MAX_ATTEMPTS}× fehlgeschlagen: ${error.message}`)
  }
}

// Der Plan ist ein Vertrag, kein Versprechen: er wird erst uebernommen, wenn
// die Planstufe ihn in ihrem Contract liefert, die Validierung ihn traegt und
// der Plan-Review ihn nicht falsifiziert hat. Ein ungueltiger Plan blockt nicht
// die Mission — er wird verworfen und im Trace benannt; dann laeuft der alte
// Pfad weiter (kein stiller Fallback).
//
// Phase 3: Die Uebernahme wandert hinter die Falsifizierung. Der Aufrufer
// entscheidet, wann; die Stufe steht nicht mehr im Funktionsnamen. Vorher wurde
// der Plan am Ende von `plan` angenommen, `plan-review` lief danach, und sein
// Urteil las niemand.
async function adoptPlanFromJob(mission, job) {
  if (!job?.contract) return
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

// Falsifizierung vor der Abnahme. `evil-twin` (Lillith) liefert `verdict` und
// `findings` im Contract; `blockingFindings` ist die eine Stelle, die "block"
// als Sperre liest. Ohne Schalter laeuft alles wie vor Phase 3 — ein Gate, das
// die Produktion lahmlegt, waere kein Fortschritt.
const MAX_FALSIFICATION_ROUNDS = 2

function falsificationEnabled() {
  return config.planFalsification !== false
}

function contractOf(job) {
  if (!job?.contract) return null
  try {
    return typeof job.contract === 'string' ? JSON.parse(job.contract) : job.contract
  } catch {
    return null
  }
}

// Runden zaehlen ohne Schemawechsel: jede Falsifizierung schreibt genau einen
// Trace-Eintrag. Der Deckel verhindert eine endlose Plan-Review-Schleife.
function falsificationRounds(missionId) {
  const row = get(
    "SELECT COUNT(*) AS n FROM events WHERE type = 'mission.falsification_block' AND data LIKE ?",
    `%${missionId}%`,
  )
  return Number(row?.n || 0)
}

function planStageJob(mission) {
  const row = get("SELECT job_id FROM mission_stages WHERE mission_id = ? AND stage = 'plan'", mission.id)
  return row?.job_id ? get('SELECT * FROM jobs WHERE id = ?', row.job_id) : null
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
      const replanStage = mission.stage
      const replanIndex = stageIndexOf(replanStage)
      if (replanIndex < 0) {
        await blockMission(mission, String(replanStage || ''), 'Stufe ausserhalb des Plans')
        continue
      }
      const replanCurrent = get(
        'SELECT * FROM mission_stages WHERE mission_id = ? AND stage = ?',
        mission.id,
        replanStage,
      )
      const previous = replanCurrent?.job_id
        ? get('SELECT id, state FROM jobs WHERE id = ?', replanCurrent.job_id)
        : null
      if (previous && !isTerminalState(previous.state)) {
        // Ein Nutzer, der gerade eingegriffen hat, darf nicht wieder ins
        // Schweigen laufen: derselbe Watchdog wie fuer laufende Stufen.
        await reportStall(mission, replanCurrent, previous)
        continue
      }
      if (!(await applyBaselineBeforeStage(mission))) continue
      try {
        const { job } = await enqueueStage(mission, replanStage, mission.stage_step_id || null)
        await trace('mission.replanned', {
          missionId: mission.id,
          revision: Number(mission.revision) || 1,
          stage: replanStage,
          stepId: mission.stage_step_id || null,
          jobId: job.id,
        })
        advanced.push(mission.id)
      } catch (error) {
        // enqueueStage hat den Stand bereits gebumpt, bevor es scheiterte:
        // der CAS-Marker braucht den aktuellen Stand, nicht den vom Loop-Start.
        const fresh = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
        await blockMission(fresh, replanStage, `Neuordnung nach Scope-Aenderung fehlgeschlagen: ${error.message}`)
      }
      continue
    }
    // Die aktuelle Stufe ist die persistierte ID, nicht der Index. Alle
    // Leser benutzen dieselbe Adresse: (mission_id, stage).
    const current = get(
      'SELECT * FROM mission_stages WHERE mission_id = ? AND stage = ?',
      mission.id,
      mission.stage,
    )
    if (!current) {
      await blockMission(mission, String(mission.stage || ''), 'Aktuelle Stufe hat keine Zeile')
      continue
    }
    if (!current.job_id) {
      // Der Zustand 'starting' ohne Job-ID existiert nur als Altbestand aus der
      // Zeit vor der vorab geschriebenen Job-ID. Eine frische Zeile hat sie
      // immer. Ein Upgrade darf keine laufende Mission blocken: genau ein
      // passender Auftrag wird adoptiert, mehrere sind mehrdeutig, keiner wird
      // neu eingeordnet — jeweils mit Trace.
      if (current.state === 'starting') {
        const legacy = all(
          `SELECT id FROM jobs_active WHERE role = 'orchestrator' AND mission_id = ?
             AND state IN ('queued', 'running') AND task LIKE ? ORDER BY created_at DESC LIMIT 2`,
          mission.id,
          `%AUTONOME MISSION ${mission.id}%`,
        )
        if (legacy.length === 1) {
          run(
            `UPDATE mission_stages SET job_id = ?, state = 'running', updated_at = ? WHERE mission_id = ? AND stage = ?`,
            legacy[0].id, nowIso(), mission.id, current.stage,
          )
          await trace('mission.legacy_adopted', {
            missionId: mission.id, stage: current.stage, jobId: legacy[0].id,
          })
          current.job_id = legacy[0].id
          current.state = 'running'
        } else if (legacy.length > 1) {
          await blockMission(mission, current.stage, 'Altbestand: mehrere Kandidaten fuer die Stufe, Adoption mehrdeutig')
          continue
        } else {
          await trace('mission.stage_recovered', {
            missionId: mission.id, stage: current.stage, grund: 'Altbestand ohne Job-ID, kein Kandidat',
          })
          try {
            await enqueueStage(mission, current.stage, current.step_id || null)
          } catch (error) {
            const fresh = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
            await blockMission(fresh, current.stage, `Altbestand ohne Job-ID konnte nicht neu starten: ${error.message}`)
          }
          continue
        }
      } else if (current.state === 'pending') {
        // Stufe wurde nie eingeordnet: Mission und Stufen entstehen in einer
        // Transaktion, und enqueueStage setzt 'starting' noch im selben Tick
        // (kein await davor). Ein 'pending' auf der aktuellen Stufe heisst
        // also: der Prozess ist zwischen INSERT und Einordnung gestorben.
        // Ohne diesen Zweig liefe die Mission fuer immer — der Stall-Report
        // steigt ohne started_at aus, das Gate hat ohne Job nichts zu pruefen.
        await blockMission(mission, current.stage, 'Stufe wurde nie eingeordnet (kein Job, kein Startzeitpunkt)')
      }
      continue
    }
    const job = get('SELECT * FROM jobs WHERE id = ?', current.job_id)
    if (!job) {
      // Adoption ueber job_id: die Zeile nennt den Job, er existiert aber nicht
      // (Crash vor dem Insert). Kein task-LIKE-Raten — die Stufe wird mit
      // derselben Adresse neu eingeordnet, sichtbar im Trace.
      await trace('mission.stage_recovered', {
        missionId: mission.id,
        stage: current.stage,
        stepId: current.step_id || null,
        verloreneJobId: current.job_id,
        grund: 'job_id zeigt auf keinen Job',
      })
      try {
        await enqueueStage(mission, current.stage, current.step_id || null)
        advanced.push(mission.id)
        continue
      } catch (error) {
        const freshMission = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
        await blockMission(
          freshMission,
          current.stage,
          `Stufe ${current.stage} konnte nach verlorener Job-ID nicht neu starten: ${error.message}`,
        )
      }
      continue
    }
    // Stillstand ist ein Zustand, kein Schweigen. Eine Stufe, die laenger als
    // missionStageStallMs laeuft, schreibt einen Bericht mit dem, was sie weiss.
    await reportStall(mission, current, job)
    if (job.state === 'queued' || job.state === 'running' || job.state === 'waiting') continue
    const tree = treeState(job.id, current.stage, evidenceRoot(mission))
    if (tree.active > 0) continue
    // Phase 3: Der Plan wird erst nach bestandener Falsifizierung angenommen.
    // Vorher lief `plan-review` nach der Uebernahme, und ein `verdict: block`
    // war Prosa. Jetzt gilt: block -> offene Punkte zurueck in die Planung,
    // pass -> Plan annehmen und weiter.
    //
    // Der Block steht VOR dem Gate: `stageGate` liest ein blockierendes Urteil
    // als Stufenfehler und wuerde die Mission beenden. Ein Falsifizierer ist
    // aber kein Fehlschlag, sondern eine Rueckmeldung — sie braucht eine neue
    // Runde, keinen Grabstein.
    if (current.stage === 'plan-review' && falsificationEnabled()) {
      const findings = blockingFindings(contractOf(job))
      if (findings.length) {
        const punkte = findings
          .map((finding) => finding.required_correction || finding.problem)
          .filter(Boolean)
        const runde = falsificationRounds(mission.id) + 1
        const abbrechen = runde >= MAX_FALSIFICATION_ROUNDS
        await trace('mission.falsification_block', {
          missionId: mission.id,
          stage: current.stage,
          jobId: job.id,
          befunde: findings.length,
          runde,
          max: MAX_FALSIFICATION_ROUNDS,
          weiter: abbrechen ? 'block' : 'replan',
        })
        if (abbrechen) {
          await blockMission(
            mission,
            current.stage,
            `Falsifizierung nach ${runde} Runden offen: ${punkte.join(' | ')}`.slice(0, 900),
          )
          continue
        }
        // Die offenen Punkte gehen als neue Planungsrunde zurueck. Der
        // Review-Text steht bereits in `previous` und damit im naechsten
        // Plan-Prompt; ein zweiter Uebergabekanal waere eine zweite Wahrheit.
        run(
          "UPDATE mission_stages SET state = 'pending', job_id = NULL, updated_at = ? WHERE mission_id = ? AND stage = 'plan'",
          nowIso(), mission.id,
        )
        run(
          "UPDATE missions SET stage = 'plan', replan_pending = 1, stall_at = NULL, updated_at = ? WHERE id = ? AND state = 'running'",
          nowIso(), mission.id,
        )
        advanced.push(mission.id)
        continue
      }
      await adoptPlanFromJob(mission, planStageJob(mission))
    }
    const gate = stageGate(job, current.stage, evidenceRoot(mission))
    if (Number(job.exit) !== 0 || tree.failed > 0 || tree.gateFailed > 0 || gate) {
      const error = `Stufe ${current.stage} fehlgeschlagen (Job exit ${job.exit}, Baumfehler ${tree.failed}, Gatefehler ${tree.gateFailed}, ${gate || 'ok'})`
      await blockMission(mission, current.stage, error)
      continue
    }
    // Der Plan ersetzt die starre index+1-Folge, ohne die Stufenmechanik
    // (Gate, Prompt, Job) zu verdoppeln. Ohne Plan bleibt der alte Pfad.
    if (current.stage === 'plan' && !falsificationEnabled()) {
      await adoptPlanFromJob(mission, job)
    }
    const next = nextStage(mission.id, mission.revision, current.stage, { completedStage: current.stage })
    if (next === null) {
      await blockMission(
        mission,
        current.stage,
        'Plan-Abhaengigkeit nicht aufloesbar: kein Schritt der naechsten Stufe ist bereit',
      )
      continue
    }
    if (next.done) {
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
    if (next.stage === 'push') {
      // Die Push-Stufe ist kein Modelljob mehr: Sie wird ein persistentes
      // Release-Gate. Ohne Repo/Remote bleibt der ehrliche Blocked-Pfad.
      // Der Snapshot selbst laeuft ausserhalb des Locks (runPendingRelease).
      releases.push({ missionId: mission.id })
      advanced.push(mission.id)
      continue
    }
    if (!(await applyBaselineBeforeStage(mission))) continue
    try {
      await enqueueStage(mission, next.stage, next.stepId || null)
      advanced.push(mission.id)
    } catch (error) {
      const fresh = get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
      await blockMission(fresh, next.stage, `Stufe ${next.stage} konnte nicht starten: ${error.message}`)
    }
  }
  return { advanced, releases }
}
