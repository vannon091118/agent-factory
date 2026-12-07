// Standard-Verifikation (nativ) mit harter Testzeit-Regel:
//
//   `npm test` faehrt nur die schnellen, deterministischen Teile und bleibt
//   unter 60 Sekunden. Alles, was einen Daemon, echtes HTTP, Git-Remotes oder
//   Chromium braucht, ist die manuelle Tiefenabnahme (`npm run test:deep`,
//   hier `--deep`). Die Containerabnahme (`npm run test:docker:all`, hier
//   `--docker`; `--docker-only` faehrt nur die Containerfaelle) und der
//   Gewichts-Benchmark (`npm run benchmark:weights -- --yes`) sind ebenfalls
//   manuell — das sind die einzigen Laeufe, die laenger als 60 Sekunden dauern
//   duerfen.
//
// Warum die Trennung: ein Gate, das 16 Minuten braucht, wird umgangen oder
// ignoriert. Ein Gate unter einer Minute laeuft wirklich, und die Teile, die
// Zeit kosten, werden bewusst angefordert statt still mitgeschleppt. Jeder
// Teil hat seine eigene Erwartung; eine globale Summe besitzt die Teile nicht.
// GitHub Actions laufen auf diesem Account nicht, das Pflichtgate ist der
// Pre-Push-Hook (`.githooks/pre-push`, aktiviert mit `npm run hooks:install`).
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

// Ein Teil = ein Skript mit eigener Erwartung. `gate: true` heisst: rein und
// schnell genug fuer `npm test`. Alles ohne `gate` ist Tiefenabnahme.
const SUITES = [
  // Gate — rein, ohne Netz, ohne Daemon, ohne Browser. Gemessen auf dem
  // Entwickler-Rechner (OneDrive-Ablage, Windows): zusammen rund 25–45 s. Was
  // einzeln regelmäßig über ~5 s braucht, bleibt draußen; ein Gate, das die
  // 60 s reißt, wird umgangen und ist damit wertlos.
  { key: 'domain', script: 'domain.mjs', expected: 14, gate: true },
  { key: 'weights', script: 'weights.mjs', expected: 40, gate: true },
  { key: 'patches', script: 'patches.mjs', expected: 67, gate: true },
  { key: 'graph', script: 'graph.mjs', expected: 22, gate: true },
  { key: 'gate', script: 'contract-gate.mjs', expected: 26, gate: true },
  { key: 'missionOrphan', script: 'mission-orphan-stage.mjs', expected: 7, gate: true },
  { key: 'context', script: 'context-route.mjs', expected: 3, gate: true },

  // Tiefenabnahme — echter Daemon, echtes HTTP, Chromium, Git-Remotes oder
  // langes Warten. `releases` legt je Prüfung ein Temp-Repo mit Bare-Remote an
  // (gemessen 44 s), `rotation-state` fährt echte Rotationsläufe (gemessen über
  // 60 s), `hooks` und die Missions-/Idle-Suiten je 15–20 s. Das ist nichts für
  // ein Gate, das unter einer Minute bleiben soll.
  { key: 'hooks', script: 'hooks.mjs', expected: 49 },
  { key: 'release', script: 'releases.mjs', expected: 20 },
  { key: 'fallback', script: 'routing-fallback.mjs', expected: 6 },
  { key: 'keyless', script: 'routing-keyless.mjs', expected: 7 },
  { key: 'cooldown', script: 'routing-cooldown.mjs', expected: 4 },
  { key: 'ledger', script: 'job-ledger.mjs', expected: 11 },
  { key: 'missionMarkers', script: 'mission-markers.mjs', expected: 16 },
  { key: 'idleChannel', script: 'idle-channel.mjs', expected: 44 },
  { key: 'mission', script: 'mission.mjs', expected: 20 },
  { key: 'patchesApi', script: 'patch-api.mjs', expected: 22 },
  { key: 'releaseApi', script: 'release-api.mjs', expected: 18 },
  { key: 'responsive', script: 'responsive-ui.mjs', expected: 8 },
  { key: 'e2e', script: 'e2e.mjs', expected: 80 },
  { key: 'models', script: 'model-pool.mjs', expected: 62 },
  { key: 'modelsUi', script: 'model-pool-ui.mjs', expected: 35 },
  { key: 'contractAdvance', script: 'contract-advance.mjs', expected: 8 },
  { key: 'exhausted', script: 'routing-exhausted.mjs', expected: 8 },
  { key: 'cancelLedger', script: 'cancel-ledger.mjs', expected: 8 },
  { key: 'routeProvenance', script: 'route-provenance.mjs', expected: 8 },
  { key: 'releaseLock', script: 'release-lock.mjs', expected: 10 },
  { key: 'auth', script: 'auth-routes.mjs', expected: 17 },
  { key: 'keyAudit', script: 'key-audit.mjs', expected: 17 },
  { key: 'quota', script: 'routing-quota.mjs', expected: 15 },
  { key: 'budgets', script: 'provider-budgets.mjs', expected: 11 },
  { key: 'routingMetrics', script: 'routing-metrics.mjs', expected: 12 },
  { key: 'rpmWindow', script: 'rpm-window.mjs', expected: 12 },
  { key: 'jobInput', script: 'job-input.mjs', expected: 18 },
  { key: 'releaseApprove', script: 'release-approve.mjs', expected: 13 },
  { key: 'sessionApi', script: 'session-api.mjs', expected: 32 },
  { key: 'delegation', script: 'delegation-loop.mjs', expected: 39 },
]
const EXPECTED = Object.fromEntries(SUITES.map((suite) => [suite.key, suite.expected]))
EXPECTED.rotation = ROTATION_CASES.length
EXPECTED.docker = DOCKER_CASES.length
EXPECTED.empty = 1
// Eigene Erwartungen der beiden Selbsttests. Stehen hier, damit die Summe an
// einer Stelle berechnet wird und nicht in Prosa vier Zahlen hat.
// `run-all-self` fährt Stub-Skripte und bleibt im Gate; `rotation-state`
// startet echte Rotationsläufe und gehört deshalb in die Tiefenabnahme.
const SELF_GATE = { 'run-all-self': 2 }
const SELF_DEEP = { 'rotation-state': 5 }
const SELF_EXPECTED = { ...SELF_GATE, ...SELF_DEEP }

const counts = Object.fromEntries(Object.keys(EXPECTED).map((key) => [key, 0]))
Object.assign(counts, { pass: 0, fail: 0, rotation: 0, docker: 0, empty: 0 })

const wantsDocker = process.argv.includes('--docker') || process.env.FACTORY_DOCKER_E2E === '1'
// Nur die Containerabnahme fahren, ohne den nativen Block zu wiederholen.
const dockerOnly = process.argv.includes('--docker-only')
// Tiefenabnahme: ausdruecklich angefordert, nie Teil von `npm test`.
const deep = process.argv.includes('--deep') || process.env.FACTORY_TEST_DEEP === '1'
const ranDocker = wantsDocker || dockerOnly

let failed = false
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

// Testzeit-Regel, erzwungen statt dokumentiert: ein Gate-Teil hat 60 Sekunden,
// das ganze Gate ebenfalls 60. Laenger darf nur ein manueller Lauf werden
// (Tiefenabnahme, Containerabnahme, Benchmark). Der Deckel steht hier einmal;
// kein Aufruf kann ihn per Argument aushebeln. Wer mehr Zeit braucht, baut
// keinen 300-s-Timeout, sondern einen eigenen manuellen Befehl.
const SUITE_LIMIT_MS = 60000
const GATE_BUDGET_MS = 60000
const DEEP_SUITE_LIMIT_MS = 300000
const START_MS = Date.now()
const timings = []
const budgetBreaches = []
const skipped = []

function record(name, raw, timeoutMs) {
  const started = Date.now()
  const stdout = raw.stdout || ''
  const stderr = raw.stderr || ''
  timings.push({ name, ms: raw.ms ?? (Date.now() - started) })
  if (stdout) process.stdout.write(stdout)
  if (stderr) process.stderr.write(stderr)
  const pass = (stdout.match(/^PASS  /gm) || []).length
  const fail = (stdout.match(/^FAIL  /gm) || []).length
  for (const match of stdout.matchAll(/^FAIL {2}(\S+)/gm)) failNames.add(match[1])
  counts.pass += pass
  counts.fail += fail
  // Ein rotes Kind schreibt seinen FAIL oft nach stderr. Ein Exit-Code ohne
  // PASS/FAIL-Zeile ist trotzdem ein Fehler, keine stille Null.
  if (raw.status !== 0 && fail === 0) counts.fail += 1
  if (raw.timedOut) {
    // Kein Umgebungsfehler und kein Testfehler: der Teil ist zu langsam fuer
    // seinen Lauf. Das wird beim Namen genannt und rot, nicht still gekuerzt.
    budgetBreaches.push(`${name} (>${timeoutMs / 1000} s)`)
    console.error(`Verifikation ${name}: Zeitdeckel ${timeoutMs / 1000} s gerissen — so etwas gehoert nicht in diesen Lauf`)
    failed = true
  } else if (raw.error) {
    console.error(`Verifikation ${name} konnte nicht starten: ${raw.error.message}`)
    failed = true
  } else if (raw.status !== 0) {
    failed = true
  }
  return { stdout, pass, fail }
}

function spawnSuite(name, script, env, timeoutMs) {
  const started = Date.now()
  const result = spawnSync(process.execPath, [path.join(here, script)], {
    encoding: 'utf8',
    env,
    timeout: timeoutMs,
  })
  return record(name, {
    stdout: result.stdout,
    stderr: result.stderr,
    status: result.status,
    error: result.error,
    timedOut: Boolean(result.error && result.error.code === 'ETIMEDOUT'),
    ms: Date.now() - started,
  }, timeoutMs)
}

// `npm test`: jeder Gate-Teil bekommt den 60-s-Deckel, ohne Ausnahme.
const run = (name, script, env = process.env) => spawnSuite(name, script, env, SUITE_LIMIT_MS)
// Tiefenabnahme: manuell angefordert, deshalb ein eigener, groesserer Deckel.
const runDeepSuite = (name, script, env = process.env) => spawnSuite(name, script, env, DEEP_SUITE_LIMIT_MS)
// Nur fuer die manuelle Containerabnahme. `npm test` erreicht diese Funktion nie.
const runManual = (name, script, env = process.env, timeoutMs = 600000) => spawnSuite(name, script, env, timeoutMs)

const check = (key, { pass, fail }, expected) => {
  if (pass !== expected || fail !== 0) {
    console.error(`Verifikation ${key}: erwartet ${expected} PASS, war ${pass} PASS/${fail} FAIL`)
    failed = true
    return
  }
  counts[key] = pass
}

const checkSuite = (suite, result) => {
  if (suite.key === 'e2e') {
    // E2E schreibt seine eigene Summe; die Zeilen zaehlen hier nicht.
    const summary = result.stdout.match(/(\d+)\/(\d+) Prüfungen grün/)
    if (!summary || summary[1] !== String(suite.expected) || summary[1] !== summary[2]) {
      console.error(`Verifikation e2e: erwartet ${suite.expected}/${suite.expected}, war ${summary ? `${summary[1]}/${summary[2]}` : 'keine Summe'}`)
      failed = true
      return
    }
    counts.e2e = Number(summary[1])
    return
  }
  check(suite.key, result, suite.expected)
}

if (!dockerOnly) {
  const gateSuites = SUITES.filter((suite) => suite.gate)
  const deepSuites = SUITES.filter((suite) => !suite.gate)
  if (deep) {
    // Tiefenabnahme: seriell, weil die Teile Daemons und Ports teilen.
    for (const suite of SUITES) checkSuite(suite, runDeepSuite(suite.key, suite.script))
  } else {
    for (const suite of deepSuites) skipped.push(suite.key)
    // Seriell, nicht parallel: auf dieser Ablage kippen parallele SQLite-Cleanups
    // mit EBUSY (OneDrive/Windows sperrt frisch angelegte Dateien). Ein flakiges
    // Gate waere schlimmer als ein langsames, also kleiner schneiden statt
    // gleichzeitig fahren.
    for (const suite of gateSuites) checkSuite(suite, run(suite.key, suite.script))
    if (Date.now() - START_MS > GATE_BUDGET_MS) {
      budgetBreaches.push(`gate (>${GATE_BUDGET_MS / 1000} s)`)
      console.error(`Gate-Budget ${GATE_BUDGET_MS / 1000} s gerissen — ein zu langsamer Teil gehoert in die Tiefenabnahme (npm run test:deep)`)
      failed = true
    }
  }

  // Rotation: jeder Fall einmal, ohne den persistenten Zeiger zu verschieben.
  // Neun echte Daemon-Laeufe sind Tiefenabnahme, kein Gate.
  if (deep) {
    for (const [index, caseId] of ROTATION_CASES.entries()) {
      const env = { ...process.env, FACTORY_TEST_CASE: String(index) }
      delete env.FACTORY_TEST_CASE_ID
      const result = runDeepSuite(`rotation ${caseId}`, 'rotation.mjs', env)
      if (result.pass !== 1 || result.fail !== 0 || !new RegExp(`^PASS  rotation\\.${caseId} `, 'm').test(result.stdout)) {
        console.error(`Verifikation rotation ${caseId}: kein gruener, ausgeführter Fall`)
        failed = true
      } else {
        counts.rotation += 1
      }
    }
  } else {
    skipped.push('rotation')
  }

  // State-/Runner-Selbsttest: `run-all-self` fährt Stub-Skripte (Gate),
  // `rotation-state` echte Rotationsläufe (Tiefenabnahme).
  for (const [name, expected] of Object.entries(deep ? SELF_EXPECTED : SELF_GATE)) {
    const result = deep ? runDeepSuite(name, `${name}.mjs`) : run(name, `${name}.mjs`)
    if (result.pass !== expected || result.fail !== 0) {
      console.error(`Verifikation ${name}: erwartet ${expected} PASS, war ${result.pass} PASS/${result.fail} FAIL`)
      failed = true
    }
  }
}

// Docker-Nutzerfaelle: nur auf ausdruecklichen Wunsch (`--docker` bzw.
// FACTORY_DOCKER_E2E=1). Ohne Docker ist der native Lauf gruen und sagt
// ehrlich, dass die Containerabnahme nicht lief.
if (!wantsDocker && !dockerOnly) {
  console.log('SKIP  docker_e2e — eigene Abnahme: `npm run test:docker:all` (lokal, nichts erzwingt sie)')
} else {
  for (const caseId of DOCKER_CASES) {
    const env = { ...process.env, FACTORY_DOCKER_E2E_CASE: caseId }
    const result = runManual(`docker ${caseId}`, 'docker-user-e2e.mjs', env)
    if (result.pass !== 1 || result.fail !== 0 || !new RegExp(`^PASS  docker_e2e\\.${caseId} `, 'm').test(result.stdout)) {
      console.error(`Verifikation docker ${caseId}: kein gruener, ausgeführter Fall`)
      failed = true
    } else {
      counts.docker += 1
    }
  }

  // Eigener Stack ohne Workspace-Konfiguration.
  const empty = runManual('docker empty workspace', 'docker-empty-workspace-e2e.mjs')
  if (empty.pass !== EXPECTED.empty || empty.fail !== 0 || !/^PASS  docker_e2e\.docker-user-workspace-empty /m.test(empty.stdout)) {
    console.error('Verifikation docker empty: Leer-Katalog nicht grün')
    failed = true
  } else {
    counts.empty = 1
  }

  if (counts.docker !== EXPECTED.docker) failed = true
}

const skippedKeys = new Set(skipped)
const part = (key) => {
  if (dockerOnly) return 'skip'
  return skippedKeys.has(key) ? 'skip' : `${counts[key]}/${EXPECTED[key]}`
}
console.log(`SUMMARY  gate ${SUITES.filter((suite) => suite.gate).map((suite) => `${suite.key}=${part(suite.key)}`).join(' ')}`)
console.log(`SUMMARY  deep ${deep
  ? SUITES.filter((suite) => !suite.gate).map((suite) => `${suite.key}=${part(suite.key)}`).join(' ') + ` rotation=${part('rotation')}`
  : `skip (${SUITES.filter((suite) => !suite.gate).length + 1} Teile, \`npm run test:deep\`)`}`)
console.log(`SUMMARY  docker=${ranDocker ? `${counts.docker}/${EXPECTED.docker}` : 'skip'} empty=${ranDocker ? `${counts.empty}/${EXPECTED.empty}` : 'skip'} · Containerabnahme ${ranDocker ? 'gelaufen' : 'nicht gelaufen'}`)

// Erwartete Summe = genau die Teile, die in diesem Lauf dran waren. Was
// absichtlich nicht lief, wird als `skip` benannt und nicht mitgezaehlt;
// was laufen sollte und fehlt, bleibt als `not_run` sichtbar.
const ranKeys = SUITES.filter((suite) => deep || suite.gate).map((suite) => suite.key)
const ranExpected = ranKeys.reduce((sum, key) => sum + EXPECTED[key], 0)
  + Object.values(deep ? SELF_EXPECTED : SELF_GATE).reduce((sum, value) => sum + value, 0)
  + (deep ? EXPECTED.rotation : 0)
  + (ranDocker ? EXPECTED.docker + EXPECTED.empty : 0)
const notRun = Math.max(0, ranExpected - (counts.pass + counts.fail))
console.log(`SUMMARY  mode=${deep ? 'deep' : 'gate'}${ranDocker ? '+docker' : ''} native_expected=${ranExpected} PASS=${counts.pass} FAIL=${counts.fail} not_run=${notRun}`)

// Zeit ist Teil des Ergebnisses, nicht Kosmetik: nur so ist belegt, dass kein
// Testteil heimlich zum Benchmark geworden ist.
const elapsedS = ((Date.now() - START_MS) / 1000).toFixed(1)
const slow = timings.filter((entry) => entry.ms >= 2000).sort((a, b) => b.ms - a.ms).slice(0, 10)
console.log(`SUMMARY  time=${elapsedS}s limit=${(deep ? DEEP_SUITE_LIMIT_MS : SUITE_LIMIT_MS) / 1000}s/Teil gate_budget=${GATE_BUDGET_MS / 1000}s${slow.length ? ` slow=${slow.map((entry) => `${entry.name}:${(entry.ms / 1000).toFixed(1)}s`).join(',')}` : ''}`)
if (budgetBreaches.length) console.log(`GATE    testzeit: ${budgetBreaches.join(', ')}`)

const shortfalls = [...ranKeys, ...(deep ? ['rotation'] : [])].filter((key) => counts[key] !== EXPECTED[key])
const envGaps = shortfalls.filter((key) => gapFor(key)).map((key) => `${key} (${gapFor(key)})`)
const hardShortfalls = shortfalls.filter((key) => !gapFor(key))
const unexcused = [...failNames].filter((name) => {
  if (name === 'release.branch_binding' && !external.gh) return false
  if (name.startsWith('release.api.') && !external.chromium) return false
  return true
})
if (failed && !ranDocker && hardShortfalls.length === 0 && unexcused.length === 0 && budgetBreaches.length === 0) {
  failed = false
  console.log(`GATE    pass_with_environment_gaps: ${envGaps.join(', ') || 'nur externe Voraussetzungen fehlen'}`)
} else if (failed) {
  console.log(`GATE    fail: ${[...hardShortfalls, ...unexcused, ...budgetBreaches].join(', ') || 'siehe FAIL-Zeilen oben'}`)
}
process.exitCode = failed ? 1 : 0
