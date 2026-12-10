// Standard-Verifikation (nativ): die Kette steht in `suites.mjs`, dieser Treiber
// faehrt sie mit einem begrenzten Worker-Pool. Jeder Teil behaelt seine eigene
// Erwartung; eine globale Summe besitzt die Teile nicht.
//
// Testzeit-Regel: `npm test` ist das **Gate**. Der schnelle Pool mit
// `gate: true` bleibt im Gesamtbudget (`GATE_SUITE_LIMIT_MS`/`GATE_BUDGET_MS`
// in `suites.mjs`); das Budget ist gemessen, nicht geraten — 240 s gegen 81 s
// schlechtesten Messwert auf dieser Maschine. Reisst es, ist das ein Befund
// und kein Grund fuer `--no-verify`. Ein gerissenes Budget ist ein namentlicher FAIL
// (`GATE fail: testzeit`), kein stilles Kuerzen. Danach laufen die als
// `separated` markierten Kerntests **seriell und ohne Wanduhr** (Mission,
// lokales Release, Progression): sie brauchen echte Daemons, Git-Baeume und
// HTTP, und ihre Dauer haengt am Host, nicht an der Assertion. Ihre
// Ergebnisse zaehlen in dasselbe Gate; `npm test` ist nur gruen, wenn beide
// Bloecke gruen sind. `npm run test:separated` faehrt genau diesen Block
// allein. Alles, was Chromium oder Docker braucht, bleibt manuelle Abnahme.
//
// Die Docker-Nutzerfaelle laufen ueber den eigenen Befehl
// (`npm run test:docker:all`, hier `--docker`; `--docker-only` faehrt nur die
// Containerfaelle). GitHub Actions laufen auf diesem Account nicht; das
// Pflichtgate ist der Pre-Push-Hook (`.githooks/pre-push`, aktiviert mit
// `npm run hooks:install`).
//
// Parallelitaet ist kein Selbstzweck: Suiten mit gemeinsamem Zustand tragen in
// `suites.mjs` eine Sperre und laufen nie gleichzeitig. `--jobs 1` faehrt exakt
// die alte Reihenfolge; `--jobs N` startet lange Teile zuerst.
import { spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { decideGate, excusedGapExit, gapCleanSkip, gapPassFloor, gapReason, isCleanUnit, isExcusedGapFail } from './runner-gate.mjs'
import { applyBrowserLibs, missingLibs } from '../tools/browser-libs.mjs'
import { applyGhPath } from '../tools/gh-bin.mjs'
import {
  EXPECTED,
  SELF_EXPECTED,
  REGISTRY_MIN,
  ROTATION_CASES,
  ROTATION_EST_MS,
  ROTATION_SUITE,
  DOCKER_CASES,
  DOCKER_SUITE,
  DOCKER_EMPTY_SUITE,
  NATIVE_SUITES,
  SELF_SUITES,
  SEPARATED_KEYS,
  SEPARATED_SUITES,
  GATE_BUDGET_MS,
  GATE_SUITE_LIMIT_MS,
  selectSuites,
} from './suites.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)

// Der direkte Node-Pfad umgeht den npm-Lifecycle. Die npm-Skripte setzen
// `--docs-checked`, nachdem `pretest` den vollen Doku-Check gefahren hat.
// Ausserhalb des Lifecycle und bei `--ignore-scripts` laeuft der Check trotzdem.
const docsChecked = argv.includes('--docs-checked') && process.env.npm_lifecycle_event && process.env.npm_config_ignore_scripts !== 'true'
const allowEmptyLog = process.env.npm_lifecycle_event ? [] : ['--allow-empty-log']
if (!docsChecked) {
  for (const [script, args] of [['docs-architektur.mjs', []], ['docs-metrics.mjs', ['--check', ...allowEmptyLog]], ['docs-kanon.mjs', []]]) {
    const result = spawnSync(process.execPath, [path.join(here, script), ...args], { stdio: 'inherit' })
    if (result.status !== 0) {
      console.error(`Doku-Check ${script} rot — Lauf abgebrochen.`)
      process.exit(result.status ?? 1)
    }
  }
}

function argValue(name, fallback) {
  const inline = argv.find((arg) => arg.startsWith(`${name}=`))
  if (inline) return inline.slice(name.length + 1)
  const at = argv.indexOf(name)
  if (at !== -1 && argv[at + 1] && !argv[at + 1].startsWith('--')) return argv[at + 1]
  return fallback
}

function intInRange(value, fallback, min, max) {
  const parsed = Number.parseInt(value, 10)
  if (!Number.isFinite(parsed) || parsed < min) return fallback
  return Math.min(max, parsed)
}

// 4 ist der gemessene Kompromiss auf einem freien Rechner: die Daemon-Gruppe
// war mit 4 Startern 2,27x schneller und in drei von drei Laeufen identisch
// gruen (`docs/audits/testkette/parallelsicherheit.md`). Auf Windows ist der
// Prozessstart der Flaschenhals: vier Node-Kinder gleichzeitig brachen auf
// einem FX-6300 mit 0xC0000142 (STATUS_DLL_INIT_FAILED) ab, bevor eine Zeile
// Testcode lief. Default dort 2; `--jobs`/`FACTORY_TEST_JOBS` bleibt die
// ausdrueckliche Uebersteuerung.
const defaultJobs = process.platform === 'win32' ? 2 : 4
const jobs = intInRange(argValue('--jobs', process.env.FACTORY_TEST_JOBS || String(defaultJobs)), defaultJobs, 1, 16)

// Das Gate haengt an einer Pro-Klon-Konfiguration. Ein Hinweis ist billiger
// als ein stiller Ausfall: wer den Hook nicht installiert, erfaehrt es hier.
const hookPath = spawnSync('git', ['config', 'core.hooksPath'], { encoding: 'utf8' }).stdout.trim()
if (hookPath !== '.githooks') {
  console.error('Hinweis: Pre-Push-Gate nicht aktiv — `npm run hooks:install` setzt es.')
}

let failed = false
// Tiefenabnahme: ausdruecklich angefordert, nie Teil des 60-s-Gates.
const deep = argv.includes('--deep') || process.env.FACTORY_TEST_DEEP === '1'
const separatedFlag = argv.includes('--separated')
const wantsDocker = argv.includes('--docker') || process.env.FACTORY_DOCKER_E2E === '1'
const dockerOnly = argv.includes('--docker-only')
if (separatedFlag && (deep || wantsDocker || dockerOnly)) {
  console.error('`--separated` laesst sich nicht mit `--deep`, `--docker` oder `--docker-only` kombinieren.')
  process.exit(1)
}
// Nur der separierte Block: `npm run test:separated`. Seriell, ohne Pool und
// ohne Gesamtbudget; die Teile behalten ihre eigenen Timeouts.
const separatedOnly = separatedFlag
// Ein Lauf, der ohne SUMMARY endet, ist ein Befund. Die Marke liegt im
// System-Temp (nicht im Baum) und wird nur bei normalem Ende entfernt; der
// naechste Lauf nennt einen abgebrochenen Vorgaenger beim Namen, statt ihn als
// frischen Start zu verkaufen. SIGKILL kann sie nicht aufraeumen — genau dann
// ist die Warnung noetig.
const runMode = separatedOnly ? 'separated' : deep ? 'deep' : 'gate'
const markerPath = path.join(os.tmpdir(), `factory-test-${runMode}-${crypto.createHash('sha1').update(process.cwd()).digest('hex').slice(0, 12)}.json`)
function claimRunMarker() {
  try {
    const previous = JSON.parse(fs.readFileSync(markerPath, 'utf8'))
    let alive = false
    if (Number.isInteger(previous.pid)) {
      try { process.kill(previous.pid, 0); alive = true } catch {}
    }
    if (!alive) {
      console.error(`Hinweis: voriger ${runMode}-Lauf (Start ${previous.startedAt || '?'}, PID ${previous.pid || '?'}) endete ohne SUMMARY — abgebrochen oder vom Host beendet.`)
    }
  } catch {}
  try {
    fs.writeFileSync(markerPath, JSON.stringify({ pid: process.pid, mode: runMode, startedAt: new Date().toISOString() }))
  } catch {}
}
function releaseRunMarker() {
  try { fs.unlinkSync(markerPath) } catch {}
}
claimRunMarker()
process.on('exit', releaseRunMarker)
// E2E ist eigene Abnahme: kontrollierter Benchmark (`npm run test:e2e`) oder
// ein manueller Test-Turn, dessen Mitlesen das Log ist. In der Tiefenabnahme
// laeuft er nur auf ausdruecklichen Wunsch.
const e2eIncluded = argv.includes('--e2e') || process.env.FACTORY_TEST_E2E === '1'
if (e2eIncluded && !deep) {
  console.error('Hinweis: `--e2e` gilt nur mit `--deep`; das Gate faehrt nie den Browserlauf.')
}
// Startzeit des Gates fuer das Gesamtbudget. Nur der Gate-Lauf wird gemessen.
const START_MS = Date.now()
const budgetBreaches = []
// Fuer die Zusammenfassung zaehlt jeder Docker-Modus, auch der reine.
const ranDocker = wantsDocker || dockerOnly
// Was in diesem Lauf absichtlich nicht dran war, heisst `skip` und nicht `0`:
// eine Null waere eine Behauptung ueber einen Test, der nie lief.
let ranKeys = new Set()
const part = (key, value, expected) => (dockerOnly || !ranKeys.has(key) ? 'skip' : `${value}/${expected}`)

// Zaehler je Teil. `hooks` hat keine Summary-Spalte, braucht aber trotzdem einen
// Key: ohne ihn wuerde ein PASS-Defizit in `shortfalls` uebersprungen und ein
// Exit != 0 koennte als Umgebungsluecke durchgehen.
const counts = {
  hooks: 0, domain: 0, release: 0, releaseApi: 0, responsive: 0, e2e: 0, models: 0, weights: 0,
  fallback: 0, keyless: 0, cooldown: 0, ledger: 0, contractAdvance: 0, gate: 0,
  exhausted: 0, missionOrphan: 0, cancelLedger: 0, routeProvenance: 0, releaseLock: 0,
  auth: 0, routingMetrics: 0, rpmWindow: 0, missionMarkers: 0, jobInput: 0,
  releaseApprove: 0, sessionApi: 0, idleChannel: 0, mission: 0, preflight: 0, delegation: 0,
  jobContract: 0, outbox: 0, transitions: 0, plan: 0,
  schema: 0, contextLifecycle: 0, recovery: 0, scheduler: 0, pumpGuard: 0, inbox: 0,
  controlPlaneE2e: 0, events: 0, uiScheduler: 0, progression: 0,
  workspaceRegistry: 0,
  patches: 0, graph: 0, patchesApi: 0, rotation: 0, docker: 0, empty: 0, pass: 0, fail: 0,
}
// Ein Teil ist nur sauber, wenn Exit 0, kein FAIL, die erwartete PASS-Zahl und
// kein harter bzw. Shortfall-Verdacht zusammenkommen. `separated=3/3` darf
// nicht aus einer PASS-Zahl allein entstehen.
const unitClean = new Map()

// Umgebungsluecken sind keine Testfehler und Testfehler keine Umgebungsluecke.
// Beides wird beim Namen genannt, statt die Zahl schoen zu rechnen: `gh` und
// Chromium werden vor dem Lauf geprobt, nicht aus einem Fehlschlag geraten.
// Die Chromium-Probe unten erbt die Umgebung dieses Prozesses. Ohne diesen
// Aufruf startet der Kopf dort ohne die entpackten Bibliotheken und die Suite
// bleibt "Umgebungsluecke", obwohl `npm run test:ui:libs` sie geschlossen hat.
applyBrowserLibs()
// `gh` liegt nach `npm run test:ui:libs` in `~/.local/bin`. Ohne diesen Pfad
// waere die Sonde falsch-negativ und `release` bliebe "Umgebungsluecke".
applyGhPath()
// Chromium wird gestartet, nicht befragt. `chromium --version` antwortet auch
// dann noch, wenn der Browser wegen fehlender Shared Libraries keinen Kontext
// aufmacht — die alte Sonde log deshalb und liess den Tiefenlauf hart rot werden.
//
// Drei Ausgaenge, drei Bedeutungen:
//   0 gestartet, leerer Kontext, geschlossen
//   3 Binary fehlt                                 -> Fehler, keine Ausrede
//   4 Start scheitert, aber nur Libs fehlen        -> Umgebungsfall mit Hinweis
//   5 Start scheitert aus einem anderen Grund      -> Fehler
function probeChromium() {
  const script = [
    "import fs from 'node:fs'",
    "import { chromium } from '@playwright/test'",
    "let exe = ''",
    "try { exe = chromium.executablePath() } catch { process.exit(3) }",
    "if (!exe || !fs.existsSync(exe)) process.exit(3)",
    'try {',
    '  const browser = await chromium.launch()',
    '  const page = await browser.newPage()',
    "  await page.setContent('<!doctype html><title>probe</title>')",
    '  await browser.close()',
    '  process.exit(0)',
    '} catch (error) {',
    '  console.log(exe)',
    "  console.error(String((error && error.message) || error).slice(0, 300))",
    '  process.exit(4)',
    '}',
  ].join('\n')
  const probe = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', timeout: 60000 })
  if (probe.status === 0) return { ok: true, libs: false, missing: [] }
  if (probe.status !== 4) return { ok: false, libs: false, missing: [] }
  // Der Start ist gescheitert. Jetzt zaehlt `ldd`, welche Sonames der Loader
  // nicht aufloest — nicht die Existenz des Binary und nicht die Fehlermeldung
  // von Playwright, die nur "browser has been closed" sagt.
  const exe = String(probe.stdout || '').trim().split('\n').filter(Boolean).pop()
  const missing = exe && fs.existsSync(exe) ? missingLibs([exe]) : []
  // `ok` bleibt falsch: ein Browser, der keinen Kontext aufmacht, ist nicht
  // lauffaehig. `libs` sagt, warum — und nur dieser Fall ist eine Umgebungsluecke.
  return { ok: false, libs: missing.length > 0, missing }
}
const chromiumProbe = probeChromium()
const external = {
  gh: spawnSync('gh', ['--version'], { encoding: 'utf8' }).status === 0,
  // Plattform als Umgebungsfakt: SIGKILL gibt es auf Windows nicht, und eine
  // Suite, die das ehrlich als SKIP meldet, ist keine rote Pruefung.
  posix: process.platform !== 'win32',
  // Lauffaehigkeit statt Existenz. `chromium` ist nur wahr, wenn ein echter
  // leerer Kontext aufging; `chromiumLibs` trennt die fehlenden
  // Systembibliotheken von einem kaputten Browser (der bleibt ein Fehler).
  chromium: chromiumProbe.ok,
  chromiumLibs: chromiumProbe.libs,
}
// Die Gap-Wahrheit steht in `runner-gate.mjs` (`GAPS`); hier wird nur
// abgefragt. Neue Luecken brauchen genau einen Tabelleneintrag.
const gapFor = (key) => gapReason(key, external)
const failNames = new Set()
// Ausfuehrungsfehler ohne belegte Umgebungsluecke. Getrennt von `failed`, weil
// nur diese Menge darueber entscheidet, ob heruntergestuft werden darf.
const hardExit = new Set()
// Erwartungsverstoss ohne belegte Umgebungsluecke (z. B. eine Self-Suite, die
// 4/5 PASS schreibt und sauber mit 0 endet). Ebenfalls ein harter Grund.
const expectedMisses = new Set()

// Laufende Kinder fuer einen sauberen SIGINT-Abbruch. Ohne das bleiben
// Daemon-Stubs und Testserver nach Strg+C als Zombies stehen.
//
// Suiten starten eigene Daemons und Stubs; ein `SIGKILL` nur an das direkte
// Kind laesst die Enkel weiterlaufen und im Parallelmodus einen Lock
// (Port 7814, gemeinsame Temp-Wurzel) besetzen. Auf POSIX laeuft deshalb jede
// Suite als Leiter einer eigenen Prozessgruppe (`detached`), die als Ganzes
// beendet wird. Windows kennt keine negativen PIDs; dort beendet `taskkill /T`
// den Baum, sonst bleiben Daemon und Stub nach einem Timeout auf ihren Ports.
const POSIX = process.platform !== 'win32'
const children = new Set()
function killTree(child) {
  if (!child.pid) return
  if (POSIX) {
    try {
      process.kill(-child.pid, 'SIGKILL')
      return
    } catch {}
  } else {
    const killed = spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    if (killed.status === 0) return
  }
  child.kill('SIGKILL')
}
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
  process.on(signal, () => {
    for (const child of children) killTree(child)
    process.exit(code)
  })
}

function spawnOnce(unit) {
  return new Promise((resolve) => {
    const started = performance.now()
    const child = spawn(process.execPath, [path.join(here, unit.script)], {
      env: unit.env || process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: POSIX,
    })
    children.add(child)
    let stdout = ''
    let stderr = ''
    let error = null
    let timedOut = false
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    const timer = setTimeout(() => {
      timedOut = true
      killTree(child)
    }, unit.timeoutMs)
    child.on('error', (err) => { error = err })
    child.on('close', (status, signal) => {
      clearTimeout(timer)
      children.delete(child)
      resolve({ status, signal, stdout, stderr, error, timedOut, ms: performance.now() - started })
    })
  })
}

// Ein Prozessstart ist kein Testergebnis. Windows bricht unter Ressourcenlast
// mit 0xC0000142 (STATUS_DLL_INIT_FAILED) ab, bevor das Kind eine Zeile Code
// sieht. Genau dieser Fall — und nur er, mit leerer Ausgabe — bekommt einen
// zweiten Versuch; ein roter Test oder ein Timeout wird nie wiederholt.
// Windows liefert den Code je nach Node-Version vorzeichenbehaftet oder als
// unsigned DWORD; beide Formen sind derselbe Prozessstart-Fehler.
const RETRYABLE_SPAWN_STATUSES = new Set([3221225794, -1073741502])

async function runOne(unit) {
  const first = await spawnOnce(unit)
  if (RETRYABLE_SPAWN_STATUSES.has(first.status) && !first.error && !first.stdout && !first.stderr) {
    console.error(`Prozessstart ${unit.label} fehlgeschlagen (0xC0000142 STATUS_DLL_INIT_FAILED) — zweiter Versuch seriell`)
    await new Promise((resolve) => setTimeout(resolve, 1000))
    return { ...(await spawnOnce(unit)), retried: true }
  }
  return first
}

// Ausgabe je Kind wird gepuffert und als Block gedruckt: sonst schreiben vier
// Prozesse gleichzeitig mitten in eine PASS-Zeile und das Gate parst Muell.
function emit(unit, result) {
  const exit = result.timedOut ? 'timeout' : String(result.status)
  const retry = result.retried ? ' retry=1' : ''
  process.stdout.write(`\n### ${unit.label} ${Math.round(result.ms)}ms exit=${exit}${retry}\n`)
  if (result.stdout) process.stdout.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
}

// Ein Erwartungsvergleich pro Teil, exakt die Semantik des alten Runners.
function account(unit, result) {
  // FAIL Zeilen stehen je nach Suite auf stdout oder stderr. Beide zaehlen —
  // sonst meldet eine Suite "0 FAIL", obwohl direkt darueber einer steht, und
  // ein FAIL nur auf stderr bliebe sogar ganz unsichtbar.
  const output = `${result.stdout}\n${result.stderr}`
  const pass = (result.stdout.match(/^PASS  /gm) || []).length
  const fail = (output.match(/^FAIL  /gm) || []).length
  const unitFails = [...output.matchAll(/^FAIL {2}(\S+)/gm)].map((match) => match[1])
  for (const name of unitFails) failNames.add(name)
  counts.pass += pass
  counts.fail += fail
  // Ein rotes Kind schreibt seinen FAIL oft nach stderr. Ein Exit-Code ohne
  // PASS/FAIL-Zeile ist trotzdem ein Fehler, keine stille Null.
  if (result.status !== 0 && fail === 0) counts.fail += 1
  if (result.error) {
    console.error(`Verifikation ${unit.label} konnte nicht starten: ${result.error.message}`)
    failed = true
  } else if (result.status !== 0) {
    failed = true
  }
  if (result.timedOut) {
    console.error(`Verifikation ${unit.label}: Zeitlimit ${unit.timeoutMs} ms ueberschritten`)
  }
  // Ein Exit != 0 ist nur dann eine Umgebungsluecke, wenn die Gap-Tabelle sie
  // fuer genau diesen Key belegt UND jeder FAIL zu dieser Luecke gehoert. Ein
  // Abbruch ohne FAIL-Zeile oder ein zusaetzlicher Fehlschlag ist hart — auch
  // wenn alle PASS-Zahlen zufaellig stimmen.
  const excused = excusedGapExit(unit.key, unitFails, external)
  if (result.error || result.timedOut || (!excused && (unitFails.length > 0 || result.status !== 0))) {
    hardExit.add(unit.label)
    // `decideGate` kehrt bei `failed=false` sofort zurueck. Ein harter Exit
    // muss deshalb auch dann `failed` setzen, wenn die Suite mit 0 endet.
    failed = true
  }

  if (unit.kind === 'rotation') {
    const seen = new RegExp(`^PASS  rotation\\.${unit.caseId} `, 'm').test(result.stdout)
    if (pass !== 1 || fail !== 0 || !seen) {
      console.error(`Verifikation rotation ${unit.caseId}: kein gruener, ausgeführter Fall`)
      failed = true
      expectedMisses.add(unit.key)
    } else {
      counts.rotation += 1
    }
    return
  }

  if (unit.kind === 'self') {
    if (pass !== unit.expected || fail !== 0) {
      console.error(`Verifikation ${unit.label}: erwartet ${unit.expected} PASS, war ${pass} PASS/${fail} FAIL`)
      failed = true
      if (!gapFor(unit.key)) expectedMisses.add(unit.key)
    }
    return
  }

  if (unit.kind === 'docker') {
    const seen = new RegExp(`^PASS  docker_e2e\\.${unit.caseId} `, 'm').test(result.stdout)
    if (pass !== 1 || fail !== 0 || !seen) {
      console.error(`Verifikation docker ${unit.caseId}: kein gruener, ausgeführter Fall`)
      failed = true
      if (!gapFor(unit.key)) expectedMisses.add(unit.key)
    } else {
      counts.docker += 1
    }
    return
  }

  if (unit.kind === 'docker-empty') {
    if (pass !== unit.expected || fail !== 0 || !unit.passLine.test(result.stdout)) {
      console.error('Verifikation docker empty: Leer-Katalog nicht grün')
      failed = true
      if (!gapFor(unit.key)) expectedMisses.add(unit.key)
    } else {
      counts.empty = 1
    }
    return
  }

  // e2e schreibt seine Summe als `80/80 Prüfungen grün`, nicht als PASS-Zeilen-
  // Deckel. Der Wert zaehlt fuer die Summary, die Einzelpruefung bleibt daneben.
  if (unit.summary) {
    const summary = result.stdout.match(unit.summary)
    if (fail !== 0 || !summary || summary[1] !== String(unit.expected) || summary[1] !== summary[2]) {
      console.error(`Verifikation ${unit.label}: erwartet ${unit.expected}/${unit.expected}, war ${summary ? `${summary[1]}/${summary[2]}` : 'keine Summe'}${fail ? `, ${fail} FAIL` : ''}`)
      failed = true
      if (!gapFor(unit.key)) expectedMisses.add(unit.key)
    }
    counts[unit.key] = summary ? Number(summary[1]) : 0
    return
  }

  if (pass !== unit.expected || fail !== 0) {
    console.error(`Verifikation ${unit.key}: erwartet ${unit.expected} PASS, war ${pass} PASS/${fail} FAIL`)
    failed = true
    // Eine Gap-Suite ohne jede FAIL-Zeile ist nicht entschuldigt: dann fehlt
    // eine Pruefung still, statt an der belegten Umgebungsluecke zu scheitern.
    // Dasselbe gilt, wenn neben dem belegten FAIL eine weitere Pruefung fehlt
    // (`release` 18/20 mit branch_binding): die Untergrenze ist 19.
    const floor = gapPassFloor(unit.key, unit.expected, external)
    // Belegte Umgebungsluecke mit sauberem Ausfall: die Suite schreibt SKIP und
    // keine PASS-Zeile. Ein FAIL oder ein Ausfall ohne SKIP bleibt hart.
    const skipPattern = gapCleanSkip(unit.key, external)
    const cleanSkip = Boolean(skipPattern) && fail === 0 && skipPattern.test(output)
    if (!cleanSkip && (!gapFor(unit.key) || fail === 0 || (floor !== null && pass < floor))) expectedMisses.add(unit.key)
  }
  // Auch rot bleibt die tatsaechliche Zahl sichtbar: 18/20 ist eine Aussage,
  // 0/20 waere eine Luege ueber den Lauf.
  counts[unit.key] = pass
  if (unit.kind === 'suite') {
    unitClean.set(unit.key, isCleanUnit({
      status: result.status, error: result.error, timedOut: result.timedOut,
      fail, pass, expected: unit.expected,
      hard: hardExit.has(unit.label), shortfall: expectedMisses.has(unit.key),
    }))
  }
}

// Begrenzter Pool. Eine benannte Sperre ist ein Mutex mit Kapazitaet 1: die
// Suite wartet, ohne einen Worker zu blockieren.
function runPool(units, limit) {
  const queue = [...units]
  const locks = new Set()
  let activeCount = 0
  let finish
  const finished = new Promise((resolve) => { finish = resolve })

  const pump = () => {
    if (queue.length === 0 && activeCount === 0) return finish()
    for (let i = 0; i < queue.length && activeCount < limit; i += 1) {
      const unit = queue[i]
      if (unit.lock && locks.has(unit.lock)) continue
      queue.splice(i, 1)
      i -= 1
      if (unit.lock) locks.add(unit.lock)
      activeCount += 1
      runOne(unit).then((result) => {
        activeCount -= 1
        if (unit.lock) locks.delete(unit.lock)
        emit(unit, result)
        account(unit, result)
        pump()
      })
    }
  }
  pump()
  return finished
}

// Lange Teile zuerst: sonst startet `delegation` (37 s) als letztes und der
// Pool steht die halbe Zeit vor einem einzigen Kind. `--jobs 1` behaelt die
// historische Reihenfolge, damit ein Vergleich mit dem alten Lauf moeglich ist.
function schedule(units, limit) {
  if (limit === 1) return units
  return [...units].sort((a, b) => (b.estMs || 0) - (a.estMs || 0) || a.index - b.index)
}

// Gate: nur Suiten mit `gate: true`, kein Rotationsblock. Tiefenabnahme: alles
// ausser E2E (eigene Abnahme, `--e2e` holt ihn dazu). Der 60-s-Deckel gilt pro
// Teil nur im Gate; die Tiefenabnahme behaelt die grosszuegigeren Timeouts aus
// `suites.mjs`, weil sie manuell gestartet wird.
function nativeUnits() {
  if (separatedOnly) {
    return SEPARATED_SUITES.map((suite, index) => ({
      ...suite, kind: 'suite', index, label: suite.key,
    }))
  }
  const picked = selectSuites({ deep, e2e: e2eIncluded })
  const suites = picked.map((suite, index) => ({
    ...suite,
    timeoutMs: deep ? suite.timeoutMs : Math.min(suite.timeoutMs, GATE_SUITE_LIMIT_MS),
    kind: 'suite', index, label: suite.key,
  }))
  const rotation = (deep ? ROTATION_CASES : []).map((caseId, index) => {
    const env = { ...process.env, FACTORY_TEST_CASE: String(index) }
    delete env.FACTORY_TEST_CASE_ID
    return {
      key: 'rotation', kind: 'rotation', caseId, label: `rotation ${caseId}`,
      script: ROTATION_SUITE.script, expected: ROTATION_SUITE.expected,
      timeoutMs: ROTATION_SUITE.timeoutMs, lock: ROTATION_SUITE.lock,
      estMs: ROTATION_EST_MS[caseId] || 5000, env,
      index: suites.length + index,
    }
  })
  const self = (deep ? SELF_SUITES : SELF_SUITES.filter((suite) => suite.gate)).map((suite, index) => ({
    ...suite,
    timeoutMs: deep ? suite.timeoutMs : Math.min(suite.timeoutMs, GATE_SUITE_LIMIT_MS),
    kind: 'self', label: suite.key, index: suites.length + rotation.length + index,
  }))
  return [...suites, ...rotation, ...self]
}

const units = dockerOnly ? [] : nativeUnits()
if (separatedOnly && units.length === 0) {
  console.error('Keine separierten Suiten markiert — `--separated` haette nichts zu fahren.')
  process.exit(1)
}
// Der separierte Block laeuft nur im normalen Gate. In der Tiefenabnahme
// stecken dieselben Suiten bereits im Pool; `--separated` faehrt sie allein.
const separatedUnits = !dockerOnly && !deep && !separatedOnly
  ? SEPARATED_SUITES.map((suite, index) => ({
      ...suite, kind: 'suite', label: suite.key,
      timeoutMs: suite.timeoutMs, index: units.length + index,
    }))
  : []
ranKeys = new Set([...units, ...separatedUnits].map((unit) => unit.key))
if (!dockerOnly) {
  if (separatedOnly) {
    console.log(`SEPARAT  ${SEPARATED_KEYS.join(', ')} — seriell, ohne 60-s-Budget`)
    await runPool(units, 1)
  } else {
    await runPool(schedule(units, jobs), jobs)
    const gateMs = Date.now() - START_MS
    if (!deep && gateMs > GATE_BUDGET_MS) {
      // Kein Testfehler und keine Umgebungsluecke: der schnelle Pool ist zu
      // langsam. Genau dieser Riss soll sichtbar werden, statt sich in
      // Timeouts zu verstecken, die niemand mehr liest.
      budgetBreaches.push(`testzeit (${Math.round(gateMs / 1000)} s > ${GATE_BUDGET_MS / 1000} s)`)
      failed = true
      console.error(`Gate-Budget ${GATE_BUDGET_MS / 1000} s gerissen (${Math.round(gateMs / 1000)} s) — zu langsame Teile gehoeren in den separierten Block oder in die Tiefenabnahme (npm run test:deep)`)
    }
    if (separatedUnits.length > 0) {
      console.log(`\nSEPARAT  ${SEPARATED_KEYS.join(', ')} — eigener Block, seriell, ohne 60-s-Budget`)
      const separatedStart = Date.now()
      await runPool(separatedUnits, 1)
      console.log(`SEPARAT  ${SEPARATED_KEYS.length} Teile in ${((Date.now() - separatedStart) / 1000).toFixed(1)}s · Ergebnisse zaehlen ins Gate`)
    }
  }
}

// 6. Docker-Nutzerfaelle: nur auf ausdruecklichen Wunsch (`--docker` bzw.
//    FACTORY_DOCKER_E2E=1). Ohne Docker ist der native Lauf gruen und sagt
//    ehrlich, dass die Containerabnahme nicht lief.
if (!wantsDocker && !dockerOnly) {
  console.log('SKIP  docker_e2e — eigene Abnahme: `npm run test:docker:all` (lokal, nichts erzwingt sie)')
} else {
  const units = DOCKER_CASES.map((caseId, index) => ({
    key: 'docker', kind: 'docker', caseId, label: `docker ${caseId}`,
    script: DOCKER_SUITE.script, expected: DOCKER_SUITE.expected,
    timeoutMs: DOCKER_SUITE.timeoutMs, estMs: 0, index,
    env: { ...process.env, FACTORY_DOCKER_E2E_CASE: caseId },
  }))
  units.push({
    key: 'empty', kind: 'docker-empty', label: 'docker empty workspace',
    script: DOCKER_EMPTY_SUITE.script, expected: DOCKER_EMPTY_SUITE.expected,
    timeoutMs: DOCKER_EMPTY_SUITE.timeoutMs, passLine: DOCKER_EMPTY_SUITE.passLine,
    estMs: 0, index: units.length,
  })
  // Container sind der teuerste Teil und teilen sich Docker-Ressourcen: strikt
  // nacheinander, wie im alten Runner.
  await runPool(units, 1)

  if (counts.docker !== EXPECTED.docker) failed = true
}

// Spaltenlabels bleiben wie im alten Runner; nur die Werte wissen jetzt, ob ein
// Teil in diesem Modus ueberhaupt laufen sollte (dann `skip` statt `0`).
const SUMMARY_COLUMNS = [
  ['domain', 'domain'], ['release', 'release'], ['releaseApi', 'releaseApi'], ['e2e', 'e2e'],
  ['models', 'models'], ['weights', 'weights'], ['fallback', 'fallback'],
  ['keyless', 'keyless'], ['cooldown', 'cooldown'], ['ledger', 'ledger'], ['advance', 'contractAdvance'],
  ['gate', 'gate'], ['exhausted', 'exhausted'], ['orphan', 'missionOrphan'], ['cancel', 'cancelLedger'],
  ['provenance', 'routeProvenance'], ['releaseLock', 'releaseLock'], ['auth', 'auth'],
  ['metrics', 'routingMetrics'], ['rpm', 'rpmWindow'], ['markers', 'missionMarkers'],
  ['jobInput', 'jobInput'], ['releaseApprove', 'releaseApprove'], ['patches', 'patches'],
  ['graph', 'graph'], ['events', 'events'], ['patchesApi', 'patchesApi'], ['rotation', 'rotation'],
]
const SUMMARY_TAIL = [
  ['sessionApi', 'sessionApi'], ['idle', 'idleChannel'], ['mission', 'mission'], ['loopChar', 'loopChar'], ['delegation', 'delegation'],
  ['jobContract', 'jobContract'], ['outbox', 'outbox'], ['transitions', 'transitions'], ['plan', 'plan'],
  ['inbox', 'inbox'], ['context', 'contextLifecycle'], ['recovery', 'recovery'], ['scheduler', 'scheduler'],
  ['pumpGuard', 'pumpGuard'], ['battlePath', 'battlePath'], ['schema', 'schema'],
  ['controlE2e', 'controlPlaneE2e'], ['uiScheduler', 'uiScheduler'], ['progression', 'progression'],
]
const column = ([label, key]) => `${label}=${part(key, counts[key], EXPECTED[key])}`
console.log(`SUMMARY  ${SUMMARY_COLUMNS.map(column).join(' ')}`)
console.log(`SUMMARY  ${SUMMARY_TAIL.map(column).join(' ')}`)
// Eine Formel, zwei Leser (SUMMARY und Registry-Waechter). Zwei Kopien laufen
// auseinander, sobald jemand eine Suite umhaengt.
const deepParts = NATIVE_SUITES.filter((suite) => !suite.gate).length + ROTATION_CASES.length + 1
if (!deep && !dockerOnly) {
  const separatedGreen = SEPARATED_SUITES.filter((suite) => unitClean.get(suite.key) === true).length
  if (separatedOnly) {
    console.log(`SUMMARY  separated=${separatedGreen}/${SEPARATED_SUITES.length} (${SEPARATED_KEYS.join(', ')}) · seriell, eigenes Timeout, kein 60-s-Deckel`)
  } else {
    const skipped = NATIVE_SUITES.filter((suite) => !suite.gate && !suite.separated).length + ROTATION_CASES.length + 1
    console.log(`SUMMARY  deep=skip (${skipped} Teile nur mit \`npm run test:deep\`) · Pool ${GATE_SUITE_LIMIT_MS / 1000}s/Teil, ${GATE_BUDGET_MS / 1000}s gesamt · separiert ohne Deckel`)
    console.log(`SUMMARY  separated=${separatedGreen}/${SEPARATED_SUITES.length} (${SEPARATED_KEYS.join(', ')}) · seriell, eigenes Timeout, zaehlen ins Gate`)
  }
}
if (deep && !e2eIncluded) {
  console.log('SUMMARY  e2e nicht gefahren — eigene Abnahme: `npm run test:e2e` (kontrollierter Benchmark) oder ein manueller Test-Turn, dessen Log gelesen wird; `--e2e` nimmt ihn in den Tiefenlauf')
}
console.log(`SUMMARY  time=${((Date.now() - START_MS) / 1000).toFixed(1)}s mode=${runMode}${separatedUnits.length ? '+separated' : ''}${ranDocker ? '+docker' : ''}`)
console.log(`SUMMARY  docker=${ranDocker ? `${counts.docker}/${EXPECTED.docker}` : 'skip'} empty=${ranDocker ? `${counts.empty}/${EXPECTED.empty}` : 'skip'} · Containerabnahme ${ranDocker ? 'gelaufen' : 'nicht gelaufen'}`)
// Erwartete native Summe = alle Teile, die ohne Docker laufen, plus die zwei
// Selbsttests. Docker und Leer-Katalog sind ein eigener Block (SKIP ohne
// `--docker`) und gehoeren deshalb NICHT in diese Summe.
// Erwartete Summe = genau die Teile, die in diesem Lauf dran waren. Docker und
// Leer-Katalog sind ein eigener Block (SKIP ohne `--docker`) und gehoeren nie
// in diese Summe. Im Docker-only-Modus bleibt die native Erwartung stehen,
// damit `not_run` die absichtlich uebersprungenen Teile zeigt.
const allNativeExpected = Object.entries(EXPECTED)
  .filter(([key]) => key !== 'docker' && key !== 'empty')
  .reduce((sum, [, value]) => sum + value, 0) + Object.values(SELF_EXPECTED).reduce((sum, value) => sum + value, 0)
const nativeExpected = dockerOnly ? allNativeExpected : [...units, ...separatedUnits].reduce((sum, unit) => sum + unit.expected, 0)
// `not_run` macht die Luecke sichtbar, die vorher nur als Zahlenungleichheit
// existierte (eine Suite, die abbricht, schreibt weniger PASS-Zeilen).
const notRun = Math.max(0, nativeExpected - (counts.pass + counts.fail))
console.log(`SUMMARY  native_expected=${nativeExpected} PASS=${counts.pass} FAIL=${counts.fail} not_run=${notRun}`)
// Rotationsstand als eigene Zeile: der Wert existiert nur im Tiefenlauf und
// gehoert in denselben Messblock wie die native Summe. Im Gate ist er `skip`
// und keine Zahl — eine erfundene 0 waere schlimmer als kein Wert.
if (deep) console.log(`SUMMARY  rotation=${counts.rotation}/${ROTATION_CASES.length}`)

// Registry-Waechter: Eine Suite darf nicht dadurch verschwinden, dass sie aus
// `suites.mjs` entfernt wird. PR #60 hat 21 Tiefen-Suiten gestrichen und blieb
// gruen, weil das Gate nur `gate: true`-Teile faehrt. Der Sollwert ist der
// gemessene Ist-Stand (10.12.2026: 95 native Suiten, davon 22 mit `gate: true`,
// 73 Nicht-Gate-Teile + 9 Rotationsfaelle + 1), keine Schaetzung. Er sinkt nur mit
// Absicht und dann in derselben Aenderung wie diese Zahl.
const REGISTRY_FLOOR = REGISTRY_MIN
// Eine Suite kann auch bestehen bleiben und nur weniger pruefen (`reasoning: 12`
// auf `1` gesenkt waere sonst gruen). Deshalb der Sollwert der Summe, ohne Docker
// und Leer-Katalog.
const nativeSum = Object.entries(EXPECTED)
  .filter(([key]) => key !== 'docker' && key !== 'empty')
  .reduce((sum, [, value]) => sum + value, 0)
const gateSuites = NATIVE_SUITES.filter((suite) => suite.gate).length
if (gateSuites < REGISTRY_FLOOR.gate || deepParts < REGISTRY_FLOOR.deep || nativeSum !== REGISTRY_FLOOR.nativeSum) {
  console.error(`FAIL  registry.shrunk — gate=${gateSuites}/${REGISTRY_FLOOR.gate} deep=${deepParts}/${REGISTRY_FLOOR.deep} erwartet=${nativeSum}/${REGISTRY_FLOOR.nativeSum}: eine Suite oder ihre Pruefungen sind verschwunden`)
  failed = true
}

// Nur Teile, die in diesem Lauf dran waren, koennen zu kurz sein. Ein im Gate
// absichtlich uebersprungener Tiefen-Teil ist kein Shortfall, sondern `skip`.
const shortfalls = Object.keys(EXPECTED).filter((key) => key !== 'docker' && key !== 'empty' &&
  ranKeys.has(key) && Object.hasOwn(counts, key) && counts[key] !== EXPECTED[key])
const envGaps = shortfalls.filter((key) => gapFor(key)).map((key) => `${key} (${gapFor(key)})`)
const hardShortfalls = shortfalls.filter((key) => !gapFor(key))
const unexcused = [...failNames].filter((name) => !isExcusedGapFail(name, external))
const decision = decideGate({
  failed, ranDocker, hardShortfalls, unexcused,
  hardExit: [...hardExit], expectedMisses: [...expectedMisses], budgetBreaches,
  envGaps,
})
// Jeder Lauf endet mit genau einer GATE-Zeile, auch der gruene. Ohne sie kann
// `docs-metrics.mjs --from-log` keinen Lauf einlesen und die Messkette bricht
// still: die Quelle stand dann in keinem Log, das ein Werkzeug liest.
console.log(decision.line || 'GATE    pass')
process.exitCode = decision.failed ? 1 : 0
