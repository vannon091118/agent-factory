// Orchestrator: Queue (bis zu config.workers parallel), Vertragspruefung,
// Rollen-Anpassung, Board und Heartbeat. Eine Datenbank, kein Fremdprojekt.
import path from 'node:path'
import { readdirSync } from 'node:fs'
import {
  config,
  ROOT,
  nowIso,
  newId, autonomyPolicy,
} from './store.mjs'
import { all, get, run, tx, DB_FILE, startRun, endRun, closeDb, integrity } from './db.mjs'
import { trace } from './trace.mjs'
import { emitEvent, emitStage } from './events/emit.mjs'
import { escalate } from './escalations.mjs'
import { loadRole, contractReminder, listRoles, roleTemplate } from './roles.mjs'
import { chat } from './llm.mjs'
import { flushRouting, modelConfig, providerCapacity, rpmLimitFor } from './router.mjs'
import os from 'node:os'
import {
  acquireWorkspaceLock, candidateProblem, capacityWorkers, nextCandidate, releaseWorkspaceLock,
} from './orchestrator/scheduler.mjs'
import { activeProvider, activeProviderId } from './providers.mjs'
import { capabilityInputBytes } from './model-capabilities.mjs'
import { chooseRoute, recordJobOutcome, releaseRoute, modelScores } from './model-router.mjs'
import { jobFromRow, agentFromRow, agentStatusFromRow, threadFromRow } from './records.mjs'
import { agentStatuses, saveAgentStatus, statusForContract, statusForJobError } from './agent-state.mjs'
import { ensureIdentity, recordTurnIdentity, syncCastIdentities } from './identities.mjs'
import { bindJobIdentity, guildRivalryDirective, recordGuildTurn, selectGuildIdentityForRole } from './guild.mjs'
import { contextDirective, finalizeTurn } from './relation.mjs'
import { boardDigest, routeUserPrompt, routeUserPromptParts, freshBoardNotes, freshApprovalNote } from './board-context.mjs'
import {
  ensureAgent, ensureLegacyTeam, ensureGitQaTeam, legacyAgentByKey, agentsList as agentsListIn, retireAgentIn, spawnAgentIn, LEGACY_TEAM,
} from './agent-repo.mjs'
import { boardPostIn, commentOnThread, fetchThread, readThread, closeThread, threads } from './board-repo.mjs'
import { boundWorkspace, sessionDigest, digestTracePayload, recordSessionNote, getSession } from './session-repo.mjs'
import { appendSessionReport, maybeCompressOnModelSwitch } from './context-compression.mjs'
import { getWorkspace } from './workspaces.mjs'
import { advanceMissions, missionSummary, missionContextForJob } from './mission.mjs'
import { advanceReleases, recoverInterruptedReleases, releaseSummary, resumeReleaseBackground } from './release-service.mjs'
import { extractContract, extractContractResult, normalizeContract, validateContract, normalizeCheckedRoles, statusToExit } from './domain/contract.mjs'
import { contractFailureContext, loadContractCatalog } from './domain/project-contract.mjs'
import { enqueueBatch, enqueue, configureJobQueue } from './job-queue.mjs'
import { HIERARCHY, MANAGER_ROLES, isFailedJob, isTerminalState } from './domain/hierarchy.mjs'
import { transition } from './domain/transitions.mjs'
import { statusFor } from './orchestrator/status.mjs'
import { applyOutjobSkillResult, buildSkillOutjobMessages, classifyWorkDomain, collectAgentSkillOutjobContext, matchAndInjectSkillsForJob, recordAgentWorkTelemetry } from './skills.mjs'
import { syncProgression } from './progression.mjs'
import { decideStep } from './loop.mjs'
import { createJobCore } from './orchestrator/job-core.mjs'
import { state, work } from './orchestrator/state.mjs'
export { extractContract, normalizeCheckedRoles } from './domain/contract.mjs'
export { commentOnThread, fetchThread, readThread, closeThread, threads } from './board-repo.mjs'
export { enqueueBatch, enqueue } from './job-queue.mjs'

// Der Job-Kern bekommt den einen Zustand und den Worker-Zaehler. Die
// Lifecycle-Seite bleibt hier; der Kern importiert den Orchestrator nicht.
const jobCore = createJobCore({ state, work })
export const runTeamMeetingJob = jobCore.runTeamMeetingJob
export const jobRunnableProblem = jobCore.jobRunnableProblem
const { pump } = jobCore

// Die Einreihung liegt in job-queue.mjs; der Worker-Pool liegt im Job-Kern.
// Diese Hooks sind die einzige Verbindung zurueck, deshalb kein Zyklus.
configureJobQueue({ pump, runId: () => state.runId, dynamicRoles: () => state.dynamicRoles })

import { setJob, waitRowFor, clearWait, directChildren, activeChildren, trimContext, fitPromptText } from './orchestrator/prompt.mjs'
import { planSystemPrompt } from './weighting.mjs'
import { JOB_EXIT, exitForError } from './job-exit.mjs'
import { planContextRecovery } from './context-recovery.mjs'
import {
  delegationHandoff, renderHandoff, resumeNote, maxDelegationRounds, markManagerIdle,
  inboxRows, inboxNote, inboxTextFrom, consumeInbox, childFailureReason,
  wakesManager, configureManager,
} from './orchestrator/manager.mjs'
import { dispatchOutbox, managerHeartbeat } from './orchestrator/heartbeat.mjs'
import { LEASE_MS, claimLease, reconcile, releaseLease, renewLease } from './orchestrator/recovery.mjs'
import { adjustRole, configureRoleMode } from './orchestrator/role-mode.mjs'
export { inboxRows, inboxNote, wakesManager } from './orchestrator/manager.mjs'
export { fitPromptText } from './orchestrator/prompt.mjs'

// Der Manager-Pfad liegt in orchestrator/manager.mjs. Er bekommt Zustand und
// Ausgaenge als Hooks; ein Rueckimport waere ein Zyklus.
configureManager({ pump, messageJob, enqueue, heartbeatAt: () => state.heartbeatAt, dynamicRoles: () => state.dynamicRoles })
import { configureApi, releaseJob, messageJob, cancelJob, boardPost, rolesList, registerRole, agentsList, retireAgent, spawnAgent, removeRole, setRoleMode, runsList, job, boardState, scheduleSkillOutjob } from './orchestrator/api.mjs'
export { releaseJob, messageJob, cancelJob, boardPost, rolesList, registerRole, agentsList, retireAgent, spawnAgent, removeRole, setRoleMode, runsList, job, boardState, scheduleSkillOutjob } from './orchestrator/api.mjs'
configureRoleMode(state)
configureApi(state)

export async function init() {
  const broken = integrity()
  if (broken) throw new Error(`Datenbank beschaedigt (${DB_FILE}): ${broken}`)
  // Der Factory-Katalog ist der Fallback des Adapters, kein eigener zweiter
  // Ladepfad. Projekt-Contracts werden pro Workspace erkannt und validiert.
  state.contractSchema = loadContractCatalog(ROOT).catalog
  state.startedAt = nowIso()
  state.roleModes = Object.fromEntries(all('SELECT role, mode FROM role_modes').map((r) => [r.role, r.mode]))
  state.dynamicRoles = Object.fromEntries(all('SELECT role, prompt FROM role_extra').map((r) => [r.role, r.prompt]))
  if (config.workerRoles !== undefined && !Array.isArray(config.workerRoles)) {
    throw new Error('config.workerRoles muss ein Array sein')
  }
  const knownRoles = await listRoles(state.dynamicRoles)
  const unknownWorkerRoles = (config.workerRoles || []).filter((role) => !knownRoles.includes(role))
  if (unknownWorkerRoles.length) throw new Error(`config.workerRoles nennt unbekannte Rollen: ${unknownWorkerRoles.join(', ')}`)

  // Was beim letzten Absturz lief, laeuft nicht mehr. Wartende Jobs bleiben wartend
  // und werden vom Worker wieder aufgenommen — nur der halb gelaufene Job ist verloren.
  tx(() => {
    // Ein Lauf, der nie beendet wurde, ist beim naechsten Start kein laufender mehr.
    // Der Exit-Code 99 ist hier Absicht und bleibt: er ist derselbe wie bei einem
    // unbehandelten Fehler (`lib/job-exit.mjs`), damit "abgebrochen" nicht als
    // stiller Erfolg durchgeht.
    run(`UPDATE runs SET ended_at = ?, outcome = 'crash' WHERE ended_at IS NULL`, nowIso())
    // Auch der Crash-Sweep laeuft durch den Guard: kein zweiter Schreiber fuer
    // jobs.state, und ein parallel geclaimter Job kann nicht ueberschrieben
    // werden (CAS auf state + state_version).
    const stale = { changes: 0 }
    for (const row of all(`SELECT id FROM jobs WHERE state = 'running'`)) {
      const crashed = transition(row.id, 'crash', {
        exit: 99,
        error: 'Daemon abgebrochen',
        finished_at: nowIso(),
      })
      if (crashed.changed) stale.changes += 1
    }
    // Ein abgebrochener Lauf darf keine "working"-Zeile auf dem Board hinterlassen.
    const staleStatuses = run(
      `UPDATE agent_status SET state = 'idle', summary = ?, updated_at = ?
       WHERE state = 'working'`,
      'Daemon neu gestartet; vorheriger Lauf abgebrochen.',
      nowIso(),
    )
    state.runId = startRun(process.env.FACTORY_RUN_SOURCE || 'host')
    // Systemereignisse ohne Entitaet: jeder Abbruch ist ein eigener Vorgang,
    // deshalb expliziter Schluessel mit Zeitstempel statt Daten-Hash. Sonst
    // wuerde die Outbox den zweiten Recovery-Lauf als Duplikat schlucken.
    if (stale.changes) {
      emitEvent('daemon.recover', { jobs: stale.changes }, {
        dedupeKey: `evt:daemon.recover:${nowIso()}`,
        correlationId: 'system',
      })
    }
    if (staleStatuses.changes) {
      emitEvent('daemon.recover_status', { statuses: staleStatuses.changes }, {
        dedupeKey: `evt:daemon.recover_status:${nowIso()}`,
        correlationId: 'system',
      })
    }
  })

  // Wartende Manager aus einem harten Abbruch wieder aufnehmen. Der Worker
  // hat sie nie terminal gemacht; laufen ihre Kinder nicht mehr, muessen sie
  // erneut in die Queue, sonst haengt die Delegationskette fuer immer.
  for (const wait of all('SELECT * FROM job_waits')) {
    const parent = get('SELECT id, state FROM jobs WHERE id = ?', wait.job_id)
    if (!parent || parent.state !== 'waiting') {
      clearWait(wait.job_id)
      continue
    }
    if (!activeChildren(wait.job_id).length) {
      // Recovery ueber die Outbox, kein zweiter direkter Weckpfad. Der
      // Zeitstempel macht den Neustart zu einem eigenen Vorgang.
      await trace('manager.wait', { jobId: wait.job_id, step: `restart:${nowIso()}` })
    }
  }
  await dispatchOutbox()

  const lead = ensureAgent('orchestrator')
  await trace('orchestrator.persistent', { agentId: lead.id, role: lead.role, entry: 'B' })
  // Ein bestehender Datenbestand traegt noch den alten Namen (Kuro, Yui, Nao).
  // Die Reparatur zieht ihn auf die Cast-Quelle, bevor die Buehne liest.
  syncCastIdentities()
  // Die Vision-Rolle steht ab dem Start auf der Buehne. Ohne Vision-Modell im
  // Pool bleibt `model` null; die UI zeigt dann eine sichtbare Luecke statt
  // eines stillen Textmodells.
  ensureIdentity('art-director')
  const director = ensureAgent('art-director')
  await trace('art_director.persistent', { agentId: director.id, model: director.model || null, vision: Boolean(director.model) })
  // Die fuenf Legacy-Identitaeten stehen ab dem Start in derselben
  // Agentenregistrierung. Sie werden nie pensioniert; das Modell bleibt eine
  // austauschbare Ausfuehrungsbindung.
  for (const spec of LEGACY_TEAM) ensureIdentity(spec.role)
  const legacyTeam = ensureLegacyTeam()
  await trace('legacy.team', {
    agents: legacyTeam.map((row) => ({ id: row.id, key: row.agent_key, role: row.role, model: row.model || null })),
  })
  // Die vier Git-QA-Spezialisten existieren nur fuer die optionale Pipeline.
  // Sie sind trotzdem echte Agenten mit stabilem Key und eigenem Skillset.
  const gitQaTeam = ensureGitQaTeam()
  await trace('gitqa.team', {
    agents: gitQaTeam.map((row) => ({ id: row.id, key: row.agent_key, role: row.role, model: row.model || null })),
  })
  const resumedReleases = await resumeReleaseBackground()
  if (resumedReleases) await trace('release.background_resume', { releases: resumedReleases })
  const interrupted = recoverInterruptedReleases()
  if (interrupted) await trace('release.interrupted', { releases: interrupted })

  await trace('daemon.start', {
    pid: process.pid,
    root: ROOT,
    db: path.relative(ROOT, DB_FILE),
    run: state.runId,
  })
  startHeartbeat()
  pump()
  return state
}

// Der Orchestrator ist der einzige Dauerlaeufer. Der Heartbeat ist bewusst
// kein LLM-Call: er haelt den Management-Zustand sichtbar und prueft die Queue.
// Denker/Atomizer bleiben optionale Rollen mit eigenem Modell.
function heartbeat() {
  state.heartbeatAt = nowIso()
  // Default B: Der Orchestrator ist die persistente Instanz und wird auch nach
  // einem manuellen Retirement vom Heartbeat wieder als aktive Rolle gesichert.
  const lead = ensureAgent('orchestrator')
  const queued = get(`SELECT COUNT(*) AS n FROM jobs WHERE state = 'queued'`).n
  const running = get(`SELECT id FROM jobs WHERE state = 'running' LIMIT 1`)?.id || null
  // Management, nicht nur Monitoring: ein haengender/leerer Worker wird angestossen.
  if (queued && work.active === 0) pump()
  // Keepalive + Wake: der persistente Manager bleibt aktiv, wartende Manager
  // stehen idle und werden bei Aktivitaet aus idle geholt.
  void managerHeartbeat(lead, heartbeatHooks()).catch((error) => trace('manager.heartbeat_error', { error: error.message }).catch(() => {}))
  // Der Heartbeat ist der Taktgeber der autonomen Mission, nicht nur ein Ping.
  void advanceMissions().catch((error) => trace('mission.advance_error', { error: error.message }).catch(() => {}))
  // Der Reconciler laeuft im selben Takt wie die Mission, bounded und ohne
  // await: ein haengender Sweep darf den Heartbeat nicht blockieren.
  void reconcile().catch((error) => trace('recovery.error', { error: error.message }).catch(() => {}))
  void advanceReleases().catch((error) => trace('release.advance_error', { error: error.message }).catch(() => {}))
  tx(() => {
    run(
      `INSERT INTO meta(key, value) VALUES ('heartbeat', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      JSON.stringify({ at: state.heartbeatAt, queued, running, orchestrator: lead.id }),
    )
  })
}

function startHeartbeat() {
  if (state.heartbeatTimer) return
  heartbeat()
  const every = Math.max(5000, Number(config.heartbeatMs || 30000))
  state.heartbeatTimer = setInterval(heartbeat, every)
  state.heartbeatTimer.unref?.()
}

// Testbarer Einzelbeat ohne Timer. Der Heartbeat selbst bleibt bewusst ein
// duenner Taktgeber; diese Funktion macht nur den Keepalive/Wake-Schritt
// wiederholbar und ohne auf 30 Sekunden zu warten.
export async function heartbeatNow() {
  state.heartbeatAt = nowIso()
  const lead = ensureAgent('orchestrator')
  return managerHeartbeat(lead, heartbeatHooks())
}

// Der Manager-Heartbeat bekommt seine Ausgaenge explizit; manager/ und
// heartbeat.mjs duerfen den Orchestrator nicht importieren (Zyklus).
function heartbeatHooks() {
  return { messageJob, enqueue, heartbeatAt: () => state.heartbeatAt }
}



// Die Lese-Fassade liegt in orchestrator/status.mjs; hier bleibt nur der
// Einstiegspunkt, damit der Export-Name und die Aufrufstelle unveraendert sind.
export function status(sessionId = '') {
  return statusFor(state, sessionId)
}

export async function shutdown() {
  state.shuttingDown = true
  if (state.heartbeatTimer) clearInterval(state.heartbeatTimer)
  state.heartbeatTimer = null
  // Laufende Jobs duerfen die DB noch benutzen; erst danach schliessen.
  for (let i = 0; i < 600 && work.active > 0; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  await trace('daemon.stop', { run: state.runId })
  endRun(state.runId, 'ok')
  // Gebuendelte Routing-Zustaende vor dem Close schreiben; danach ist die DB weg.
  flushRouting()
  closeDb()
}
