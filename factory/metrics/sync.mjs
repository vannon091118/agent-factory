#!/usr/bin/env node
// Zahlenstand als datierte CSV. Eine Spalte pro Synchronisation, Zeilen sind
// Kennzahlen. Kein Commit-Hash, keine PR-Nummer: die Spalte gilt fuer den
// Zeitpunkt, an dem sie geschrieben wurde, nicht fuer einen Ref.
//
// Quellen sind der Baum selbst (Modul-, Zeilen-, Dateizahlen), die
// Suiten-Registry (`factory/test/suites.mjs`), der letzte Messstand
// (`docs/audits/testkette/metrics.json`) und `package.json`. Die Zaehlregeln
// sind absichtlich dieselben wie in `factory/test/docs-architektur.mjs`
// (Modulzahl, UI-Module, Einstiege, Zeilen): sonst haette das Repo eine dritte
// Wahrheit.
//
// Zwei Betriebsarten:
//   node factory/metrics/sync.mjs            Sync + neue Spalte (manuell)
//   node factory/metrics/sync.mjs --hook     Sync fuer den Pre-Commit; blockt nie
//   node factory/metrics/sync.mjs --resolve  Merge-Konflikt zusammenfuehren und
//                                            eine neue Spalte eintragen
//
// Die Datei ist append-only gedacht: bestehende Spalten werden nie
// umgeschrieben, ausser es ist dieselbe Minute. Damit ist ein Merge mit `main`
// kein Zellenpuzzle, sondern ein Befehl.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { measureRegistry } from '../test/runner-gate.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const REL = 'docs/metrics/factory-metrics.csv'
const FILE = process.env.FACTORY_METRICS_FILE
  ? path.resolve(process.env.FACTORY_METRICS_FILE)
  : path.join(ROOT, REL)

const argv = new Set(process.argv.slice(2))
const HOOK = argv.has('--hook')
const RESOLVE = argv.has('--resolve')
const QUIET = argv.has('--quiet') || HOOK
const NO_STAGE = argv.has('--no-stage')

const abs = (rel) => path.join(ROOT, rel)
const exists = (rel) => fs.existsSync(abs(rel))
const read = (rel) => fs.readFileSync(abs(rel), 'utf8')
const say = (message) => { if (!QUIET) console.log(message) }
const warn = (message) => console.error(message)

// Zeilen wie im Editor: ein abschliessender Umbruch macht keine Zeile. Genau
// diese Zahl steht in der ARCHITEKTUR und in der Release-Tabelle.
function lineCount(rel) {
  const source = read(rel)
  const parts = source.split('\n').length
  return source.endsWith('\n') ? parts - 1 : parts
}

function walk(rel, matches, out = []) {
  if (!exists(rel)) return out
  const entries = fs.readdirSync(abs(rel), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
  for (const entry of entries) {
    const next = `${rel}/${entry.name}`
    if (entry.isDirectory()) walk(next, matches, out)
    else if (matches(entry.name)) out.push(next)
  }
  return out
}

function collect() {
  const metrics = new Map()
  const set = (key, value) => {
    if (typeof value === 'number' && !Number.isFinite(value)) return
    if (value === null || value === undefined || value === '') return
    metrics.set(key, String(typeof value === 'number' ? Math.round(value) : value))
  }

  // --- Struktur -----------------------------------------------------------
  set('structure_modules_lib', walk('factory/lib', (name) => name.endsWith('.mjs')).length)
  // Fuer die UI-Module zaehlt nur die oberste Ebene — dieselbe Regel wie im
  // Doku-Check, dort ebenfalls `readdirSync` ohne Rekursion.
  set('structure_ui_modules', fs.readdirSync(abs('factory/ui'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.js')).length)
  set('structure_entries', fs.readdirSync(abs('factory'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.mjs')).length)
  set('structure_web_files', walk('factory/web', () => true).length)
  set('structure_route_modules', walk('factory/server/routes', (name) => name.endsWith('.mjs')).length)
  set('structure_test_modules', walk('factory/test', (name) => name.endsWith('.mjs')).length)
  set('structure_docs_md', walk('docs', (name) => name.endsWith('.md')).length)

  // --- Groessen, die in der Doku als Zahl stehen --------------------------
  const sizes = {
    loc_orchestrator: 'factory/lib/orchestrator.mjs',
    loc_release_service: 'factory/lib/release-service.mjs',
    loc_release_background: 'factory/lib/release/background.mjs',
    loc_release_common: 'factory/lib/release/common.mjs',
    loc_release_git: 'factory/lib/release/git.mjs',
    loc_release_markers: 'factory/lib/release/markers.mjs',
    loc_release_store: 'factory/lib/release/store.mjs',
    loc_schema: 'factory/lib/db/schema.mjs',
    loc_migrate: 'factory/lib/db/migrate.mjs',
    loc_llm: 'factory/lib/llm.mjs',
    loc_factory_tool: 'factory/lib/factory-tool.mjs',
    loc_server_entry: 'factory/server.mjs',
    loc_ui_store: 'factory/ui/store.js',
  }
  for (const [key, rel] of Object.entries(sizes)) if (exists(rel)) set(key, lineCount(rel))
  if (exists('factory/ui-dist/l4-app.js')) set('bytes_ui_bundle', fs.statSync(abs('factory/ui-dist/l4-app.js')).size)

  // --- Suiten-Registry ----------------------------------------------------
  // Direkt aus der Registry, nicht aus dem Doku-Text. Die Differenz zwischen
  // Floor und Ist ist Absicht: sie ist die Zahl, die man beim Integrieren sehen
  // will, wenn eine Suite verschwindet.
  // Eine Formel, zwei Leser: hier wird nichts nachgezaehlt. `measureRegistry`
  // ist dieselbe Ableitung, die `verify.mjs` prueft und `registry:record`
  // schreibt. Vorher standen hier 112 (alle Tiefen-Suiten) gegen 86 (Nicht-Gate
  // + Rotation + 1) — zwei Einheiten fuer eine Frage.
  return import(pathToFileURL(abs('factory/test/suites.mjs')).href).then((suites) => {
    const expected = suites.EXPECTED || {}
    const gateSuites = suites.selectSuites ? suites.selectSuites({ deep: false }) : []
    const sum = (values) => values.reduce((total, value) => total + (Number(value) || 0), 0)
    set('registry_gate_floor', suites.REGISTRY_MIN?.gate)
    set('registry_gate_actual', gateSuites.length)
    set('registry_deep_floor', suites.REGISTRY_MIN?.deep)
    const registry = measureRegistry({ EXPECTED: expected, NATIVE_SUITES: suites.NATIVE_SUITES, ROTATION_CASES: suites.ROTATION_CASES })
    set('registry_deep_actual', registry.deep)
    set('registry_native_sum', suites.REGISTRY_MIN?.nativeSum)
    set('registry_expected_keys', Object.keys(expected).length)
    set('registry_expected_checks', sum(Object.values(expected)))
    set('registry_gate_checks', sum(gateSuites.map((suite) => suite.expected)))
    set('registry_self_checks', sum(Object.values(suites.SELF_EXPECTED || {})))
    set('registry_rotation_cases', (suites.ROTATION_CASES || []).length)
    for (const [key, value] of Object.entries(expected)) set(`suite_${key.toLowerCase()}`, value)

    // --- Letzter Messstand (Quelle: metrics.json) -------------------------
    if (exists('docs/audits/testkette/metrics.json')) {
      try {
        const m = JSON.parse(read('docs/audits/testkette/metrics.json'))
        // Der Messstand ist nicht "jetzt": das Datum steht als eigene Zeile,
        // damit eine Spalte nicht so tut, als waere sie neu gemessen worden.
        set('testrun_measured_at', m.measuredAt)
        set('testrun_wall_ms', m.wallMs)
        set('testrun_pass', m.pass)
        set('testrun_fail', m.fail)
        set('testrun_not_run', m.notRun)
        set('testrun_native_expected', m.nativeExpected)
        set('testrun_baseline_ms', m.baselineMs)
        if (m.baselineMs > 0 && m.wallMs > 0) set('testrun_speedup_x100', (m.baselineMs / m.wallMs) * 100)
        const [rotationPass, rotationTotal] = String(m.rotation || '').split('/').map(Number)
        set('testrun_rotation_pass', rotationPass)
        set('testrun_rotation_total', rotationTotal)
      } catch (error) {
        warn(`metrics: metrics.json unlesbar (${error.message})`)
      }
    }

    // --- Paket --------------------------------------------------------------
    const pkg = JSON.parse(read('package.json'))
    set('pkg_scripts', Object.keys(pkg.scripts || {}).length)
    set('pkg_test_scripts', Object.keys(pkg.scripts || {}).filter((key) => key.startsWith('test')).length)
    return metrics
  })
}

// --- CSV lesen, zusammenfuehren, schreiben --------------------------------
// Werte sind Ganzzahlen oder kurze Strings ohne Komma; deshalb reicht split.
// Konfliktmarker werden ignoriert: jede Seite bringt ihre eigene Kopfzeile mit,
// und die Spalten werden ueber den Zeitstempel vereinigt, nicht ueber Position.
function parseCsv(source) {
  const state = new Map()
  let columns = []
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (/^(<{7}|={7}|>{7}|\|{7})/.test(line)) continue
    if (/^metric(,|$)/.test(line)) {
      columns = line.split(',').slice(1).map((cell) => cell.trim()).filter(Boolean)
      for (const column of columns) if (!state.has(column)) state.set(column, new Map())
      continue
    }
    const cells = line.split(',')
    const key = cells[0].trim()
    if (!key) continue
    const values = cells.slice(1).map((cell) => cell.trim())
    for (let i = 0; i < values.length && i < columns.length; i += 1) {
      if (values[i] === '') continue
      state.get(columns[i]).set(key, values[i])
    }
  }
  return state
}

function render(state) {
  const columns = [...state.keys()].sort()
  const keys = [...new Set(columns.flatMap((column) => [...state.get(column).keys()]))]
    .sort((a, b) => a.localeCompare(b, 'en'))
  const lines = [`metric,${columns.join(',')}`]
  for (const key of keys) {
    lines.push([key, ...columns.map((column) => state.get(column).get(key) ?? '')].join(','))
  }
  return `${lines.join('\n')}\n`
}

const isConflicted = (source) => /^(<{7}|>{7}|\|{7}|={7}\s*$)/m.test(source)

function latestColumn(state) {
  const columns = [...state.keys()].sort()
  return columns.length ? columns[columns.length - 1] : null
}

function sameValues(state, column, metrics) {
  const existing = state.get(column)
  if (!existing) return false
  const keys = new Set([...existing.keys(), ...metrics.keys()])
  for (const key of keys) {
    if ((existing.get(key) ?? '') !== (metrics.get(key) ?? '')) return false
  }
  return true
}

function putSnapshot(state, column, metrics) {
  if (!state.has(column)) state.set(column, new Map())
  const target = state.get(column)
  for (const [key, value] of metrics) target.set(key, value)
}

function writeCsv(state) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  const temp = `${FILE}.tmp-${process.pid}`
  fs.writeFileSync(temp, render(state))
  fs.renameSync(temp, FILE)
}

function stageFile() {
  if (NO_STAGE) return
  const rel = path.relative(ROOT, FILE).split(path.sep).join('/')
  if (rel.startsWith('..') || path.isAbsolute(rel)) return
  // Kein Warten auf fremde Git-Prozesse: eigener Timeout, Fehler nur Warnung.
  const result = spawnSync('git', ['add', '--', rel], { cwd: ROOT, timeout: 5000, stdio: 'ignore' })
  if (result.error || result.status !== 0) warn(`metrics: git add ${rel} fehlgeschlagen (weiter ohne Staging)`)
}

function stamp() {
  // Minute reicht: mehrere Commits in derselben Minute aktualisieren dieselbe
  // Spalte, statt eine Historie zu erfinden, die keine ist.
  return `${new Date().toISOString().slice(0, 16)}Z`
}

async function main() {
  const previous = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : ''
  const conflicted = previous !== '' && isConflicted(previous)

  if (conflicted && !RESOLVE) {
    const message = `metrics: ${path.relative(ROOT, FILE)} ist im Merge-Konflikt. ` +
      'Aufloesen mit `npm run metrics:resolve` (fuegt eine neue Spalte ein).'
    if (HOOK) {
      warn(`${message} Commit laeuft weiter.`)
      return
    }
    warn(message)
    process.exitCode = 1
    return
  }

  const state = previous ? parseCsv(previous) : new Map()
  const metrics = await collect()
  const column = stamp()
  const latest = latestColumn(state)

  if (conflicted) {
    // Beide Seiten sind bereits in `state` vereinigt. Nur eintragen, wenn die
    // Zahlen wirklich abweichen; sonst ist die Zusammenfuehrung schon fertig.
    if (latest && sameValues(state, latest, metrics)) {
      writeCsv(state)
      say(`metrics: Konflikt zusammengefuehrt, keine neue Spalte (Werte wie ${latest})`)
    } else {
      putSnapshot(state, column, metrics)
      writeCsv(state)
      say(`metrics: Konflikt zusammengefuehrt, neue Spalte ${column}`)
    }
    stageFile()
    return
  }

  if (latest && latest === column) {
    if (sameValues(state, column, metrics)) {
      say(`metrics: unveraendert (${column})`)
      stageFile()
      return
    }
    putSnapshot(state, column, metrics)
    writeCsv(state)
    say(`metrics: Spalte ${column} aktualisiert`)
    stageFile()
    return
  }

  if (latest && sameValues(state, latest, metrics)) {
    say(`metrics: unveraendert (Werte wie ${latest})`)
    // Auch ohne neue Spalte stagen: beim ersten Lauf ist die Datei noch
    // untracked, und der Hook soll sie in den Commit bringen.
    stageFile()
    return
  }

  putSnapshot(state, column, metrics)
  writeCsv(state)
  say(`metrics: Spalte ${column} angelegt (${metrics.size} Kennzahlen)`)
  stageFile()
}

main().catch((error) => {
  warn(`metrics: ${error.message}`)
  // Der Hook darf einen Commit niemals verhindern.
  if (!HOOK) process.exitCode = 1
})
