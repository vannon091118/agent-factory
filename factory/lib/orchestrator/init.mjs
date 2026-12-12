// Start des Daemons: Datenbankintegritaet, Vertragskatalog, Rollen, Rollen-
// Whitelist und die Wiederaufnahme dessen, was ein Absturz hinterlassen hat.
// Alles, was der Start anfasst, steht hier; der Pump und der Heartbeat werden
// erst danach angestossen.
import path from 'node:path'
import { config, ROOT, nowIso } from '../store.mjs'
import { all, get, run, tx, DB_FILE, startRun, integrity } from '../db.mjs'
import { trace } from '../trace.mjs'
import { emitEvent } from '../events/emit.mjs'
import { listRoles } from '../roles.mjs'
import { ensureIdentity, syncCastIdentities } from '../identities.mjs'
import { ensureAgent, ensureLegacyTeam, ensureGitQaTeam, LEGACY_TEAM } from '../agent-repo.mjs'
import { loadContractCatalog } from '../domain/project-contract.mjs'
import { transition } from '../domain/transitions.mjs'
import { activeChildren, clearWait } from './prompt.mjs'
import { dispatchOutbox } from './heartbeat.mjs'
import { recoverInterruptedReleases, resumeReleaseBackground } from '../release-service.mjs'
import { state } from './state.mjs'
import { pump } from './pool.mjs'
import { startHeartbeat } from './tick.mjs'

export async function init() {
  assertIntegrity()
  // Der Factory-Katalog ist der Fallback des Adapters, kein eigener zweiter
  // Ladepfad. Projekt-Contracts werden pro Workspace erkannt und validiert.
  state.contractSchema = loadContractCatalog(ROOT).catalog
  state.startedAt = nowIso()
  state.roleModes = Object.fromEntries(all('SELECT role, mode FROM role_modes').map((r) => [r.role, r.mode]))
  state.dynamicRoles = Object.fromEntries(all('SELECT role, prompt FROM role_extra').map((r) => [r.role, r.prompt]))
  await assertWorkerRoles()
  // Was beim letzten Absturz lief, laeuft nicht mehr. Wartende Jobs bleiben wartend
  // und werden vom Worker wieder aufgenommen — nur der halb gelaufene Job ist verloren.
  tx(recoverCrashedRun)
  await resumeWaitingManagers()
  await dispatchOutbox()
  await installBootstrapAgents()
  await resumeReleases()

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

function assertIntegrity() {
  const broken = integrity()
  if (broken) throw new Error(`Datenbank beschaedigt (${DB_FILE}): ${broken}`)
}

async function assertWorkerRoles() {
  if (config.workerRoles !== undefined && !Array.isArray(config.workerRoles)) {
    throw new Error('config.workerRoles muss ein Array sein')
  }
  const knownRoles = await listRoles(state.dynamicRoles)
  const unknownWorkerRoles = (config.workerRoles || []).filter((role) => !knownRoles.includes(role))
  if (unknownWorkerRoles.length) throw new Error(`config.workerRoles nennt unbekannte Rollen: ${unknownWorkerRoles.join(', ')}`)
}

// Der Lauf, der nie beendet wurde, ist beim naechsten Start kein laufender
// mehr. Der Exit-Code 99 ist hier Absicht und bleibt: er ist derselbe wie bei
// einem unbehandelten Fehler (`lib/job-exit.mjs`), damit "abgebrochen" nicht
// als stiller Erfolg durchgeht.
function recoverCrashedRun() {
  run(`UPDATE runs SET ended_at = ?, outcome = 'crash' WHERE ended_at IS NULL`, nowIso())
  // Auch der Crash-Sweep laeuft durch den Guard: kein zweiter Schreiber fuer
  // jobs.state, und ein parallel geclaimter Job kann nicht ueberschrieben
  // werden (CAS auf state + state_version).
  const stale = { changes: 0 }
  for (const row of all(`SELECT id FROM jobs_active WHERE state = 'running'`)) {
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
}

// Wartende Manager aus einem harten Abbruch wieder aufnehmen. Der Worker hat
// sie nie terminal gemacht; laufen ihre Kinder nicht mehr, muessen sie erneut
// in die Queue, sonst haengt die Delegationskette fuer immer.
async function resumeWaitingManagers() {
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
}

async function installBootstrapAgents() {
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
}

async function resumeReleases() {
  const resumedReleases = await resumeReleaseBackground()
  if (resumedReleases) await trace('release.background_resume', { releases: resumedReleases })
  const interrupted = recoverInterruptedReleases()
  if (interrupted) await trace('release.interrupted', { releases: interrupted })
}
