// Standard-Verifikation (nativ): E2E, Modell-Pool inkl. Drawer-Code, alle
// Rotationsfaelle, Rotations-State und der run-all-Fehlerpfad. Jeder Teil hat seine eigene Erwartung; eine globale
// Summe besitzt die Teile nicht mehr. Die Docker-Nutzerfaelle laufen ueber den
// eigenen Befehl (`npm run test:docker:all`, hier `--docker`; `--docker-only`
// faehrt nur die Containerfaelle). GitHub Actions laufen auf diesem Account
// nicht; das Pflichtgate ist der Pre-Push-Hook (`.githooks/pre-push`, aktiviert
// mit `npm run hooks:install`). Ohne Docker ist der native Lauf gruen.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
// Das Gate haengt an einer Pro-Klon-Konfiguration. Ein Hinweis ist billiger
// als ein stiller Ausfall: wer den Hook nicht installiert, erfaehrt es hier.
const hookPath = spawnSync('git', ['config', 'core.hooksPath'], { encoding: 'utf8' }).stdout.trim()
if (hookPath !== '.githooks') {
  console.error('Hinweis: Pre-Push-Gate nicht aktiv — `npm run hooks:install` setzt es.')
}
const ROTATION_CASES = [
  'routing-hot-peak-pinned',
  'routing-provider-model-candidates',
  'hierarchy-dedupe-second-level',
  'mission-stage-handoff-and-gate',
  'daemon-http-session-mission',
  'session-budget-rebudget',
  'compression-rebudget',
  '429-fallback-persisted',
  'mission-blocked-child',
]
const DOCKER_CASES = [
  'docker-user-session-job-routing',
  'docker-user-swarm-batch',
  'docker-user-orchestrator-batch-tool',
  'docker-user-ui-router',
  'docker-user-workspace-selection',
  'docker-user-mission-start',
  'docker-user-contract-v1-v2-routing',
  'docker-user-multiturn-routing-fallback',
]

// Erwartungen pro Teil. Kein gemeinsamer Deckel: ein Teil darf nicht rot
// werden, weil ein anderer mehr oder weniger Pruefungen schreibt.
const EXPECTED = {
  hooks: 49,
  domain: 14,
  release: 20,
  releaseApi: 18,
  responsive: 8,
  e2e: 80,
  models: 62,
  modelsUi: 35,
  weights: 41,
  fallback: 6,
  keyless: 7,
  cooldown: 4,
  ledger: 11,
  contractAdvance: 8,
  gate: 26,
  exhausted: 8,
  missionOrphan: 10,
  cancelLedger: 8,
  routeProvenance: 8,
  releaseLock: 10,
  auth: 17,
  routingMetrics: 12,
  rpmWindow: 12,
  missionMarkers: 16,
  jobInput: 18,
  pumpGuard: 6,
  jobContract: 17,
  outbox: 15,
  transitions: 15,
  plan: 32,
  uiDrawer: 18,
  schema: 8,
  releaseApprove: 13,
  sessionApi: 32,
  idleChannel: 44,
  mission: 29,
  inbox: 14,
  uiErrors: 5,
  contextLifecycle: 18,
  recovery: 18,
  scheduler: 25,
  delegation: 39,
  patches: 67,
  graph: 22,
  patchesApi: 22,
  rotation: ROTATION_CASES.length,
  docker: DOCKER_CASES.length,
  empty: 1,
}

const counts = { domain: 0, release: 0, releaseApi: 0, responsive: 0, e2e: 0, models: 0, modelsUi: 0, weights: 0, fallback: 0, keyless: 0, cooldown: 0, ledger: 0, contractAdvance: 0, gate: 0, exhausted: 0, missionOrphan: 0, cancelLedger: 0, routeProvenance: 0, releaseLock: 0, auth: 0, routingMetrics: 0, rpmWindow: 0, missionMarkers: 0, jobInput: 0, pumpGuard: 0, jobContract: 0, outbox: 0, transitions: 0, plan: 0, uiDrawer: 0, schema: 0, uiErrors: 0, contextLifecycle: 0, recovery: 0, scheduler: 0, releaseApprove: 0, sessionApi: 0, idleChannel: 0, mission: 0, inbox: 0, delegation: 0, patches: 0, graph: 0, patchesApi: 0, rotation: 0, docker: 0, empty: 0, pass: 0, fail: 0 }
// Eigene Erwartungen der beiden Selbsttests. Stehen hier, damit die native
// Gesamtsumme an einer Stelle berechnet wird und nicht in Prosa vier Zahlen hat.
const SELF_EXPECTED = { 'rotation-state': 5, 'run-all-self': 2 }
let failed = false
const wantsDocker = process.argv.includes('--docker') || process.env.FACTORY_DOCKER_E2E === '1'
// Nur die Containerabnahme fahren, ohne den nativen Block zu wiederholen.
const dockerOnly = process.argv.includes('--docker-only')
// Fuer die Zusammenfassung zaehlt jeder Docker-Modus, auch der reine.
const ranDocker = wantsDocker || dockerOnly
const part = (value, expected) => (dockerOnly ? 'skip' : `${value}/${expected}`)

// Umgebungsluecken sind keine Testfehler und Testfehler keine Umgebungsluecke.
// Beides wird beim Namen genannt, statt die Zahl schoen zu rechnen: `gh` und
// Chromium werden vor dem Lauf geprobt, nicht aus einem Fehlschlag geraten.
const external = {
  gh: spawnSync('gh', ['--version'], { encoding: 'utf8' }).status === 0,
  chromium: spawnSync(process.execPath, ['--input-type=module', '-e',
    "import { chromium } from '@playwright/test';import fs from 'node:fs';process.exit(fs.existsSync(chromium.executablePath()) ? 0 : 1)"],
  { encoding: 'utf8', timeout: 30000 }).status === 0,
}
// Nur diese Teile duerfen bei nachweislich fehlender Voraussetzung als
// Umgebungsluecke durchgehen. Alles andere ist ein echter Fehlschlag.
const gapFor = (key) => (key === 'release' && !external.gh) ? 'gh fehlt'
  : ((key === 'releaseApi' || key === 'responsive') && !external.chromium) ? 'Chromium/Playwright fehlt' : null
const failNames = new Set()

function run(name, script, env = process.env, timeout = 300000) {
  const result = spawnSync(process.execPath, [path.join(here, script)], {
    encoding: 'utf8',
    env,
    timeout,
  })
  const stdout = result.stdout || ''
  const stderr = result.stderr || ''
  if (stdout) process.stdout.write(stdout)
  if (stderr) process.stderr.write(stderr)
  const pass = (stdout.match(/^PASS  /gm) || []).length
  const fail = (stdout.match(/^FAIL  /gm) || []).length
  for (const match of stdout.matchAll(/^FAIL {2}(\S+)/gm)) failNames.add(match[1])
  counts.pass += pass
  counts.fail += fail
  // Ein rotes Kind schreibt seinen FAIL oft nach stderr. Ein Exit-Code ohne
  // PASS/FAIL-Zeile ist trotzdem ein Fehler, keine stille Null.
  if (result.status !== 0 && fail === 0) counts.fail += 1
  if (result.error) {
    console.error(`Verifikation ${name} konnte nicht starten: ${result.error.message}`)
    failed = true
  } else if (result.status !== 0) {
    failed = true
  }
  return { result, stdout, pass, fail }
}

if (!dockerOnly) {
// 1. Interne Guards und Rollenrechte: keine Datei-, Job- oder Git-Aktion
//    kommt an dieser Schicht vorbei.
const hooks = run('hooks', 'hooks.mjs', process.env, 60000)
if (hooks.pass !== EXPECTED.hooks || hooks.fail !== 0) {
  console.error(`Verifikation hooks: erwartet ${EXPECTED.hooks} PASS, war ${hooks.pass} PASS/${hooks.fail} FAIL`)
  failed = true
}

// 1b. Atomare Patch-Engine: Plan, Apply, Rollback, Pfadgrenzen. Reine
//     Dateisystemarbeit in Temp-Roots, kein Netz, kein Docker.
const patches = run('patches', 'patches.mjs', process.env, 120000)
if (patches.pass !== EXPECTED.patches || patches.fail !== 0) {
  console.error(`Verifikation patches: erwartet ${EXPECTED.patches} PASS, war ${patches.pass} PASS/${patches.fail} FAIL`)
  failed = true
} else {
  counts.patches = patches.pass
}

// 1bb. Der Graph laeuft gegen den echten UI-Quelltext (DOM-Shim, kein Browser):
//      Delegationskanten, Rollen-Identitaet, fetched-Zustand und escaping.
const graph = run('graph', 'graph.mjs', process.env, 120000)
if (graph.pass !== EXPECTED.graph || graph.fail !== 0) {
  console.error(`Verifikation graph: erwartet ${EXPECTED.graph} PASS, war ${graph.pass} PASS/${graph.fail} FAIL`)
  failed = true
} else {
  counts.graph = graph.pass
}

// 1c. Dieselbe Schnittstelle durch den echten Daemon: Plan-Fingerabdruck,
//     stale-Plan, Apply, Idempotenz und fremder Origin.
const patchesApi = run('patch-api', 'patch-api.mjs', process.env, 120000)
if (patchesApi.pass !== EXPECTED.patchesApi || patchesApi.fail !== 0) {
  console.error(`Verifikation patch-api: erwartet ${EXPECTED.patchesApi} PASS, war ${patchesApi.pass} PASS/${patchesApi.fail} FAIL`)
  failed = true
} else {
  counts.patchesApi = patchesApi.pass
}

// 2. Die reine Domaenenschicht vor allen Prozess-/Docker-Faellen.
const domain = run('domain', 'domain.mjs', process.env, 60000)
if (domain.pass !== EXPECTED.domain || domain.fail !== 0) {
  console.error(`Verifikation domain: erwartet ${EXPECTED.domain} PASS, war ${domain.pass} PASS/${domain.fail} FAIL`)
  failed = true
} else {
  counts.domain = domain.pass
}

// 2. Release-Gate mit temporaerem Repo/Bare-Remote.
const release = run('release', 'releases.mjs', process.env, 120000)
if (release.pass !== EXPECTED.release || release.fail !== 0) {
  console.error(`Verifikation release: erwartet ${EXPECTED.release} PASS, war ${release.pass} PASS/${release.fail} FAIL`)
  failed = true
} else {
  counts.release = release.pass
}

const releaseApi = run('release-api', 'release-api.mjs', process.env, 60000)
if (releaseApi.pass !== EXPECTED.releaseApi || releaseApi.fail !== 0) {
  console.error(`Verifikation release-api: erwartet ${EXPECTED.releaseApi} PASS, war ${releaseApi.pass} PASS/${releaseApi.fail} FAIL`)
  failed = true
} else {
  counts.releaseApi = releaseApi.pass
}

// 2b. Kopfleiste im echten Browser: Die Serif-Signatur darf auf 390 px nicht
//     verschwinden und ab dem Desktop-Breakpoint nicht umbrechen.
const responsive = run('responsive', 'responsive-ui.mjs', process.env, 60000)
if (responsive.pass !== EXPECTED.responsive || responsive.fail !== 0) {
  console.error(`Verifikation responsive: erwartet ${EXPECTED.responsive} PASS, war ${responsive.pass} PASS/${responsive.fail} FAIL`)
  failed = true
} else {
  counts.responsive = responsive.pass
}

// 3. Der vollstaendige lokale E2E-Lauf gegen den echten lokalen Daemon.
const e2e = run('e2e', 'e2e.mjs', process.env, 120000)
const e2eSummary = e2e.stdout.match(/(\d+)\/(\d+) Prüfungen grün/)
if (!e2eSummary || e2eSummary[1] !== String(EXPECTED.e2e) || e2eSummary[1] !== e2eSummary[2]) {
  console.error(`Verifikation e2e: erwartet ${EXPECTED.e2e}/${EXPECTED.e2e}, war ${e2eSummary ? `${e2eSummary[1]}/${e2eSummary[2]}` : 'keine Summe'}`)
  failed = true
}
counts.e2e = e2eSummary ? Number(e2eSummary[1]) : 0

// 3b. Modell-Pool: Server/Domaene und der echte Drawer-Code (DOM-Shim)
//     laufen im Pflichtgate, damit ein gebrochener Selektor nicht nur in einem
//     optionalen Script rot wird.
const models = run('models', 'model-pool.mjs', process.env, 120000)
if (models.pass !== EXPECTED.models || models.fail !== 0) {
  console.error(`Verifikation models: erwartet ${EXPECTED.models} PASS, war ${models.pass} PASS/${models.fail} FAIL`)
  failed = true
} else {
  counts.models = models.pass
}
const modelsUi = run('models-ui', 'model-pool-ui.mjs', process.env, 120000)
if (modelsUi.pass !== EXPECTED.modelsUi || modelsUi.fail !== 0) {
  console.error(`Verifikation models-ui: erwartet ${EXPECTED.modelsUi} PASS, war ${modelsUi.pass} PASS/${modelsUi.fail} FAIL`)
  failed = true
} else {
  counts.modelsUi = modelsUi.pass
}

// 3c. Gewichtsskalen, Prompt-Budget, Eskalation und Kennzahlen: rein und
//     deterministisch, damit die Abnahme nicht von einem Provider abhaengt.
const weights = run('weights', 'weights.mjs', process.env, 60000)
if (weights.pass !== EXPECTED.weights || weights.fail !== 0) {
  console.error(`Verifikation weights: erwartet ${EXPECTED.weights} PASS, war ${weights.pass} PASS/${weights.fail} FAIL`)
  failed = true
} else {
  counts.weights = weights.pass
}

// 3d. S1: Eine Rangfolge. Der Fallback ist der zweitgerankte Kandidat, nicht
//     das hoechste Rohgewicht und nicht die naechste statische Providerliste.
const fallback = run('fallback', 'routing-fallback.mjs', process.env, 60000)
if (fallback.pass !== EXPECTED.fallback || fallback.fail !== 0) {
  console.error(`Verifikation fallback: erwartet ${EXPECTED.fallback} PASS, war ${fallback.pass} PASS/${fallback.fail} FAIL`)
  failed = true
} else {
  counts.fallback = fallback.pass
}

// 3e. S2: keylose Provider sind Kandidaten; A2: ein Cooldown beendet den
//     Versuch nicht, sondern fuehrt zur naechsten Route oder zu einem Warten.
const keyless = run('keyless', 'routing-keyless.mjs', process.env, 60000)
if (keyless.pass !== EXPECTED.keyless || keyless.fail !== 0) {
  console.error(`Verifikation keyless: erwartet ${EXPECTED.keyless} PASS, war ${keyless.pass} PASS/${keyless.fail} FAIL`)
  failed = true
} else {
  counts.keyless = keyless.pass
}
const cooldown = run('cooldown', 'routing-cooldown.mjs', process.env, 90000)
if (cooldown.pass !== EXPECTED.cooldown || cooldown.fail !== 0) {
  console.error(`Verifikation cooldown: erwartet ${EXPECTED.cooldown} PASS, war ${cooldown.pass} PASS/${cooldown.fail} FAIL`)
  failed = true
} else {
  counts.cooldown = cooldown.pass
}

// 3f. S4: Scores kommen aus dem Job-Ledger, contractRejectRate ist eine Dimension.
const ledger = run('ledger', 'job-ledger.mjs', process.env, 60000)
if (ledger.pass !== EXPECTED.ledger || ledger.fail !== 0) {
  console.error(`Verifikation ledger: erwartet ${EXPECTED.ledger} PASS, war ${ledger.pass} PASS/${ledger.fail} FAIL`)
  failed = true
} else {
  counts.ledger = ledger.pass
}

// 3g. Contract-Advance: die erste ungueltige Route verlaesst die Kette.
const contractAdvance = run('contractAdvance', 'contract-advance.mjs', process.env, 180000)
if (contractAdvance.pass !== EXPECTED.contractAdvance || contractAdvance.fail !== 0) {
  console.error(`Verifikation contractAdvance: erwartet ${EXPECTED.contractAdvance} PASS, war ${contractAdvance.pass} PASS/${contractAdvance.fail} FAIL`)
  failed = true
} else {
  counts.contractAdvance = contractAdvance.pass
}

// 3g2. Gate: Evidenz ist auflösbar, Warnungen schlagen durch, Blatt-Regel bleibt.
const gate = run('gate', 'contract-gate.mjs', process.env, 120000)
if (gate.pass !== EXPECTED.gate || gate.fail !== 0) {
  console.error(`Verifikation gate: erwartet ${EXPECTED.gate} PASS, war ${gate.pass} PASS/${gate.fail} FAIL`)
  failed = true
} else {
  counts.gate = gate.pass
}

// 3h. Erschoepfte Route: kein Schluessel ist Exit 3, kein Codefehler.
const exhausted = run('exhausted', 'routing-exhausted.mjs', process.env, 180000)
if (exhausted.pass !== EXPECTED.exhausted || exhausted.fail !== 0) {
  console.error(`Verifikation exhausted: erwartet ${EXPECTED.exhausted} PASS, war ${exhausted.pass} PASS/${exhausted.fail} FAIL`)
  failed = true
} else {
  counts.exhausted = exhausted.pass
}

// 3i. Verwaiste Stufe: Mission+Stufen geschrieben, Einordnung nie passiert.
const missionOrphan = run('missionOrphan', 'mission-orphan-stage.mjs', process.env, 180000)
if (missionOrphan.pass !== EXPECTED.missionOrphan || missionOrphan.fail !== 0) {
  console.error(`Verifikation missionOrphan: erwartet ${EXPECTED.missionOrphan} PASS, war ${missionOrphan.pass} PASS/${missionOrphan.fail} FAIL`)
  failed = true
} else {
  counts.missionOrphan = missionOrphan.pass
}

// 3j. Cancel landet im Ledger: terminal heisst sichtbar, aber kein Contract-Urteil.
const cancelLedger = run('cancelLedger', 'cancel-ledger.mjs', process.env, 180000)
if (cancelLedger.pass !== EXPECTED.cancelLedger || cancelLedger.fail !== 0) {
  console.error(`Verifikation cancelLedger: erwartet ${EXPECTED.cancelLedger} PASS, war ${cancelLedger.pass} PASS/${cancelLedger.fail} FAIL`)
  failed = true
} else {
  counts.cancelLedger = cancelLedger.pass
}

// 3k. Provenienz: der Trace nennt den echten Grund, auch wenn nicht gewechselt wird.
const routeProvenance = run('routeProvenance', 'route-provenance.mjs', process.env, 180000)
if (routeProvenance.pass !== EXPECTED.routeProvenance || routeProvenance.fail !== 0) {
  console.error(`Verifikation routeProvenance: erwartet ${EXPECTED.routeProvenance} PASS, war ${routeProvenance.pass} PASS/${routeProvenance.fail} FAIL`)
  failed = true
} else {
  counts.routeProvenance = routeProvenance.pass
}

// 3l. Release-Snapshot ohne spawnSync: Health antwortet, Budget bricht mit Grund ab.
const releaseLock = run('releaseLock', 'release-lock.mjs', process.env, 240000)
if (releaseLock.pass !== EXPECTED.releaseLock || releaseLock.fail !== 0) {
  console.error(`Verifikation releaseLock: erwartet ${EXPECTED.releaseLock} PASS, war ${releaseLock.pass} PASS/${releaseLock.fail} FAIL`)
  failed = true
} else {
  counts.releaseLock = releaseLock.pass
}

// 3m. Auth-Pflicht: exponierte Bindung ohne Token startet nicht, mit Token 403/201.
const auth = run('auth', 'auth-routes.mjs', process.env, 180000)
if (auth.pass !== EXPECTED.auth || auth.fail !== 0) {
  console.error(`Verifikation auth: erwartet ${EXPECTED.auth} PASS, war ${auth.pass} PASS/${auth.fail} FAIL`)
  failed = true
} else {
  counts.auth = auth.pass
}

// 3n. Kennzahlen in /api/routing: null ohne Daten, echte Werte mit Daten.
const routingMetrics = run('routingMetrics', 'routing-metrics.mjs', process.env, 180000)
if (routingMetrics.pass !== EXPECTED.routingMetrics || routingMetrics.fail !== 0) {
  console.error(`Verifikation routingMetrics: erwartet ${EXPECTED.routingMetrics} PASS, war ${routingMetrics.pass} PASS/${routingMetrics.fail} FAIL`)
  failed = true
} else {
  counts.routingMetrics = routingMetrics.pass
}

// 3o. RPM-Fenster: die Wartezeit kommt aus dem gleitenden Fenster, nicht aus 5 s.
const rpmWindow = run('rpmWindow', 'rpm-window.mjs', process.env, 240000)
if (rpmWindow.pass !== EXPECTED.rpmWindow || rpmWindow.fail !== 0) {
  console.error(`Verifikation rpmWindow: erwartet ${EXPECTED.rpmWindow} PASS, war ${rpmWindow.pass} PASS/${rpmWindow.fail} FAIL`)
  failed = true
} else {
  counts.rpmWindow = rpmWindow.pass
}

// 3p. Missions-Marker: bedingtes Schreiben statt Zustand ueberschreiben.
const missionMarkers = run('missionMarkers', 'mission-markers.mjs', process.env, 180000)
if (missionMarkers.pass !== EXPECTED.missionMarkers || missionMarkers.fail !== 0) {
  console.error(`Verifikation missionMarkers: erwartet ${EXPECTED.missionMarkers} PASS, war ${missionMarkers.pass} PASS/${missionMarkers.fail} FAIL`)
  failed = true
} else {
  counts.missionMarkers = missionMarkers.pass
}

// 3q. Job-Eingabe: die Tuer validiert, statt spaeter im Router zu sterben.
const jobInput = run('jobInput', 'job-input.mjs', process.env, 180000)
if (jobInput.pass !== EXPECTED.jobInput || jobInput.fail !== 0) {
  console.error(`Verifikation jobInput: erwartet ${EXPECTED.jobInput} PASS, war ${jobInput.pass} PASS/${jobInput.fail} FAIL`)
  failed = true
} else {
  counts.jobInput = jobInput.pass
}

// 3q1. Pump-Guard: der echte Pump blockt veraltete Arbeit (blocked/92 +
//      `queue.blocked_unsafe`), ein gueltiger Job wird geclaimt statt geblockt.
//      Der Test steht hier, weil B2.3 sonst nur in einem Sonderskript belegt waere.
const pumpGuard = run('pump-guard', 'pump-guard.mjs', process.env, 60000)
if (pumpGuard.pass !== EXPECTED.pumpGuard || pumpGuard.fail !== 0) {
  console.error(`Verifikation pump-guard: erwartet ${EXPECTED.pumpGuard} PASS, war ${pumpGuard.pass} PASS/${pumpGuard.fail} FAIL`)
  failed = true
} else {
  counts.pumpGuard = pumpGuard.pass
}

// 3q1a. Die Slices aus B2/B3/B8 laufen im Pflichtgate, nicht als Sonderskripte:
//       Job-Vertrag (Missionsbindung, Stale-Regel, Null-Kind), Outbox mit
//       Lease/Cursor, Transition-Guard, Plan-Revision, Drawer-Akte und Schema.
const jobContract = run('job-contract', 'job-contract.mjs', process.env, 120000)
if (jobContract.pass !== EXPECTED.jobContract || jobContract.fail !== 0) {
  console.error(`Verifikation job-contract: erwartet ${EXPECTED.jobContract} PASS, war ${jobContract.pass} PASS/${jobContract.fail} FAIL`)
  failed = true
} else {
  counts.jobContract = jobContract.pass
}
const outbox = run('outbox', 'outbox.mjs', process.env, 120000)
if (outbox.pass !== EXPECTED.outbox || outbox.fail !== 0) {
  console.error(`Verifikation outbox: erwartet ${EXPECTED.outbox} PASS, war ${outbox.pass} PASS/${outbox.fail} FAIL`)
  failed = true
} else {
  counts.outbox = outbox.pass
}
const transitions = run('transitions', 'transitions.mjs', process.env, 120000)
if (transitions.pass !== EXPECTED.transitions || transitions.fail !== 0) {
  console.error(`Verifikation transitions: erwartet ${EXPECTED.transitions} PASS, war ${transitions.pass} PASS/${transitions.fail} FAIL`)
  failed = true
} else {
  counts.transitions = transitions.pass
}
const plan = run('plan', 'plan-lifecycle.mjs', process.env, 180000)
if (plan.pass !== EXPECTED.plan || plan.fail !== 0) {
  console.error(`Verifikation plan: erwartet ${EXPECTED.plan} PASS, war ${plan.pass} PASS/${plan.fail} FAIL`)
  failed = true
} else {
  counts.plan = plan.pass
}
const uiDrawer = run('ui-drawer', 'ui-drawer.mjs', process.env, 120000)
if (uiDrawer.pass !== EXPECTED.uiDrawer || uiDrawer.fail !== 0) {
  console.error(`Verifikation ui-drawer: erwartet ${EXPECTED.uiDrawer} PASS, war ${uiDrawer.pass} PASS/${uiDrawer.fail} FAIL`)
  failed = true
} else {
  counts.uiDrawer = uiDrawer.pass
}
const uiErrors = run('ui-errors', 'ui-errors.mjs', process.env, 120000)
if (uiErrors.pass !== EXPECTED.uiErrors || uiErrors.fail !== 0) {
  console.error(`Verifikation ui-errors: erwartet ${EXPECTED.uiErrors} PASS, war ${uiErrors.pass} PASS/${uiErrors.fail} FAIL`)
  failed = true
} else {
  counts.uiErrors = uiErrors.pass
}
const contextLifecycle = run('context-lifecycle', 'context-lifecycle.mjs', process.env, 180000)
if (contextLifecycle.pass !== EXPECTED.contextLifecycle || contextLifecycle.fail !== 0) {
  console.error(`Verifikation context-lifecycle: erwartet ${EXPECTED.contextLifecycle} PASS, war ${contextLifecycle.pass} PASS/${contextLifecycle.fail} FAIL`)
  failed = true
} else {
  counts.contextLifecycle = contextLifecycle.pass
}
const recovery = run('recovery', 'recovery.mjs', process.env, 180000)
if (recovery.pass !== EXPECTED.recovery || recovery.fail !== 0) {
  console.error(`Verifikation recovery: erwartet ${EXPECTED.recovery} PASS, war ${recovery.pass} PASS/${recovery.fail} FAIL`)
  failed = true
} else {
  counts.recovery = recovery.pass
}
const scheduler = run('scheduler', 'scheduler.mjs', process.env, 120000)
if (scheduler.pass !== EXPECTED.scheduler || scheduler.fail !== 0) {
  console.error(`Verifikation scheduler: erwartet ${EXPECTED.scheduler} PASS, war ${scheduler.pass} PASS/${scheduler.fail} FAIL`)
  failed = true
} else {
  counts.scheduler = scheduler.pass
}
const schema = run('schema', 'schema-freeze.mjs', process.env, 120000)
if (schema.pass !== EXPECTED.schema || schema.fail !== 0) {
  console.error(`Verifikation schema: erwartet ${EXPECTED.schema} PASS, war ${schema.pass} PASS/${schema.fail} FAIL`)
  failed = true
} else {
  counts.schema = schema.pass
}

// 3q2. Release-Freigabe: der Handler selbst, ueber echtes HTTP (nicht gemockt).
const releaseApprove = run('releaseApprove', 'release-approve.mjs', process.env, 180000)
if (releaseApprove.pass !== EXPECTED.releaseApprove || releaseApprove.fail !== 0) {
  console.error(`Verifikation releaseApprove: erwartet ${EXPECTED.releaseApprove} PASS, war ${releaseApprove.pass} PASS/${releaseApprove.fail} FAIL`)
  failed = true
} else {
  counts.releaseApprove = releaseApprove.pass
}

// 3r. Session-API: Budget, Gewichtung und HTTP-Grenzen der Session.
const sessionApi = run('sessionApi', 'session-api.mjs', process.env, 180000)
if (sessionApi.pass !== EXPECTED.sessionApi || sessionApi.fail !== 0) {
  console.error(`Verifikation sessionApi: erwartet ${EXPECTED.sessionApi} PASS, war ${sessionApi.pass} PASS/${sessionApi.fail} FAIL`)
  failed = true
} else {
  counts.sessionApi = sessionApi.pass
}

// 3s. Idle-Kanal: Wecken, Replan, Resume und der geschlossene Kanal.
const idleChannel = run('idleChannel', 'idle-channel.mjs', process.env, 120000)
if (idleChannel.pass !== EXPECTED.idleChannel || idleChannel.fail !== 0) {
  console.error(`Verifikation idleChannel: erwartet ${EXPECTED.idleChannel} PASS, war ${idleChannel.pass} PASS/${idleChannel.fail} FAIL`)
  failed = true
} else {
  counts.idleChannel = idleChannel.pass
}

// 3t. Missionsstufen: Evidenz, Rollen-Gate und Abbruch.
const mission = run('mission', 'mission.mjs', process.env, 120000)
if (mission.pass !== EXPECTED.mission || mission.fail !== 0) {
  console.error(`Verifikation mission: erwartet ${EXPECTED.mission} PASS, war ${mission.pass} PASS/${mission.fail} FAIL`)
  failed = true
} else {
  counts.mission = mission.pass
}

// 3t2. Eingabeklassifikation: sechs Klassen persistiert, nur Entscheidung/
//      Freigabe parkt, Scope/Korrektur markiert betroffene Arbeit als veraltet.
const inbox = run('inbox', 'inbox.mjs', process.env, 180000)
if (inbox.pass !== EXPECTED.inbox || inbox.fail !== 0) {
  console.error(`Verifikation inbox: erwartet ${EXPECTED.inbox} PASS, war ${inbox.pass} PASS/${inbox.fail} FAIL`)
  failed = true
} else {
  counts.inbox = inbox.pass
}

// 3u. Delegationskette: Limit, Restart-Blocker, Idle-Wake.
const delegation = run('delegation', 'delegation-loop.mjs', process.env, 300000)
if (delegation.pass !== EXPECTED.delegation || delegation.fail !== 0) {
  console.error(`Verifikation delegation: erwartet ${EXPECTED.delegation} PASS, war ${delegation.pass} PASS/${delegation.fail} FAIL`)
  failed = true
} else {
  counts.delegation = delegation.pass
}

// 4. Jeder Rotationsfall einmal, ohne den persistenten Zeiger zu verschieben.
for (const [index, caseId] of ROTATION_CASES.entries()) {
  const env = { ...process.env, FACTORY_TEST_CASE: String(index) }
  delete env.FACTORY_TEST_CASE_ID
  const result = run(`rotation ${caseId}`, 'rotation.mjs', env, 180000)
  if (result.pass !== 1 || result.fail !== 0 || !new RegExp(`^PASS  rotation\\.${caseId} `, 'm').test(result.stdout)) {
    console.error(`Verifikation rotation ${caseId}: kein gruener, ausgeführter Fall`)
    failed = true
  } else {
    counts.rotation += 1
  }
}

// 5. State-/Runner-Selbsttest und der absichtlich rote run-all-Pfad —
// auch dieser Teil hat seine eigene Erwartung, keine globale Summe.
for (const [name, expected] of Object.entries(SELF_EXPECTED)) {
  const result = run(name, `${name}.mjs`, process.env, 300000)
  if (result.pass !== expected || result.fail !== 0) {
    console.error(`Verifikation ${name}: erwartet ${expected} PASS, war ${result.pass} PASS/${result.fail} FAIL`)
    failed = true
  }
}

}

// 6. Docker-Nutzerfaelle: nur auf ausdruecklichen Wunsch (`--docker` bzw.
//    FACTORY_DOCKER_E2E=1). Ohne Docker ist der native Lauf gruen und sagt
//    ehrlich, dass die Containerabnahme nicht lief.
if (!wantsDocker && !dockerOnly) {
  console.log('SKIP  docker_e2e — eigene Abnahme: `npm run test:docker:all` (lokal, nichts erzwingt sie)')
} else {
  for (const caseId of DOCKER_CASES) {
    const env = { ...process.env, FACTORY_DOCKER_E2E_CASE: caseId }
    const result = run(`docker ${caseId}`, 'docker-user-e2e.mjs', env, 600000)
    if (result.pass !== 1 || result.fail !== 0 || !new RegExp(`^PASS  docker_e2e\\.${caseId} `, 'm').test(result.stdout)) {
      console.error(`Verifikation docker ${caseId}: kein gruener, ausgeführter Fall`)
      failed = true
    } else {
      counts.docker += 1
    }
  }

  // 7. Eigener Stack ohne Workspace-Konfiguration.
  const empty = run('docker empty workspace', 'docker-empty-workspace-e2e.mjs', process.env, 600000)
  if (empty.pass !== EXPECTED.empty || empty.fail !== 0 || !/^PASS  docker_e2e\.docker-user-workspace-empty /m.test(empty.stdout)) {
    console.error('Verifikation docker empty: Leer-Katalog nicht grün')
    failed = true
  } else {
    counts.empty = 1
  }

  if (counts.docker !== EXPECTED.docker) failed = true
}

console.log(`SUMMARY  domain=${part(counts.domain, EXPECTED.domain)} release=${part(counts.release, EXPECTED.release)} releaseApi=${part(counts.releaseApi, EXPECTED.releaseApi)} e2e=${part(counts.e2e, EXPECTED.e2e)} models=${part(counts.models, EXPECTED.models)} modelsUi=${part(counts.modelsUi, EXPECTED.modelsUi)} weights=${part(counts.weights, EXPECTED.weights)} fallback=${part(counts.fallback, EXPECTED.fallback)} keyless=${part(counts.keyless, EXPECTED.keyless)} cooldown=${part(counts.cooldown, EXPECTED.cooldown)} ledger=${part(counts.ledger, EXPECTED.ledger)} advance=${part(counts.contractAdvance, EXPECTED.contractAdvance)} gate=${part(counts.gate, EXPECTED.gate)} exhausted=${part(counts.exhausted, EXPECTED.exhausted)} orphan=${part(counts.missionOrphan, EXPECTED.missionOrphan)} cancel=${part(counts.cancelLedger, EXPECTED.cancelLedger)} provenance=${part(counts.routeProvenance, EXPECTED.routeProvenance)} releaseLock=${part(counts.releaseLock, EXPECTED.releaseLock)} auth=${part(counts.auth, EXPECTED.auth)} metrics=${part(counts.routingMetrics, EXPECTED.routingMetrics)} rpm=${part(counts.rpmWindow, EXPECTED.rpmWindow)} markers=${part(counts.missionMarkers, EXPECTED.missionMarkers)} jobInput=${part(counts.jobInput, EXPECTED.jobInput)} releaseApprove=${part(counts.releaseApprove, EXPECTED.releaseApprove)} patches=${part(counts.patches, EXPECTED.patches)} graph=${part(counts.graph, EXPECTED.graph)} patchesApi=${part(counts.patchesApi, EXPECTED.patchesApi)} rotation=${part(counts.rotation, EXPECTED.rotation)} responsive=${part(counts.responsive, EXPECTED.responsive)}`)
console.log(`SUMMARY  jobContract=${part(counts.jobContract, EXPECTED.jobContract)} outbox=${part(counts.outbox, EXPECTED.outbox)} transitions=${part(counts.transitions, EXPECTED.transitions)} plan=${part(counts.plan, EXPECTED.plan)} uiDrawer=${part(counts.uiDrawer, EXPECTED.uiDrawer)} uiErrors=${part(counts.uiErrors, EXPECTED.uiErrors)} context=${part(counts.contextLifecycle, EXPECTED.contextLifecycle)} recovery=${part(counts.recovery, EXPECTED.recovery)} scheduler=${part(counts.scheduler, EXPECTED.scheduler)} schema=${part(counts.schema, EXPECTED.schema)}`)
console.log(`SUMMARY  sessionApi=${part(counts.sessionApi, EXPECTED.sessionApi)} pumpGuard=${part(counts.pumpGuard, EXPECTED.pumpGuard)} idle=${part(counts.idleChannel, EXPECTED.idleChannel)} mission=${part(counts.mission, EXPECTED.mission)} inbox=${part(counts.inbox, EXPECTED.inbox)} delegation=${part(counts.delegation, EXPECTED.delegation)}`)
console.log(`SUMMARY  docker=${ranDocker ? `${counts.docker}/${EXPECTED.docker}` : 'skip'} empty=${ranDocker ? `${counts.empty}/${EXPECTED.empty}` : 'skip'} · Containerabnahme ${ranDocker ? 'gelaufen' : 'nicht gelaufen'}`)
// Erwartete native Summe = alle Teile, die ohne Docker laufen, plus die zwei
// Selbsttests. Docker und Leer-Katalog sind ein eigener Block (SKIP ohne
// `--docker`) und gehoeren deshalb NICHT in diese Summe.
const nativeExpected = Object.entries(EXPECTED)
  .filter(([key]) => key !== 'docker' && key !== 'empty')
  .reduce((sum, [, value]) => sum + value, 0) + Object.values(SELF_EXPECTED).reduce((sum, value) => sum + value, 0)
// `not_run` macht die Luecke sichtbar, die vorher nur als Zahlenungleichheit
// existierte (eine Suite, die abbricht, schreibt weniger PASS-Zeilen).
const notRun = Math.max(0, nativeExpected - (counts.pass + counts.fail))
console.log(`SUMMARY  native_expected=${nativeExpected} PASS=${counts.pass} FAIL=${counts.fail} not_run=${notRun}`)

const shortfalls = Object.keys(EXPECTED).filter((key) => key !== 'docker' && key !== 'empty' &&
  Object.hasOwn(counts, key) && counts[key] !== EXPECTED[key])
const envGaps = shortfalls.filter((key) => gapFor(key)).map((key) => `${key} (${gapFor(key)})`)
const hardShortfalls = shortfalls.filter((key) => !gapFor(key))
const unexcused = [...failNames].filter((name) => {
  if (name === 'release.branch_binding' && !external.gh) return false
  if (name.startsWith('release.api.') && !external.chromium) return false
  return true
})
if (failed && !ranDocker && hardShortfalls.length === 0 && unexcused.length === 0) {
  failed = false
  console.log(`GATE    pass_with_environment_gaps: ${envGaps.join(', ') || 'nur externe Voraussetzungen fehlen'}`)
} else if (failed) {
  console.log(`GATE    fail: ${[...hardShortfalls, ...unexcused].join(', ') || 'siehe FAIL-Zeilen oben'}`)
}
process.exitCode = failed ? 1 : 0
