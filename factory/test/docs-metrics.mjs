// Eine Quelle fuer die aktuellen Messzahlen der Testkette.
//
// `metrics.json` ist die Quelle; `runner-messung.md` enthaelt genau einen
// generierten Block. `--check` prueft Quelle, Block, Frische und doppelte
// Zahlen in den aktuellen Markdown-Dateien. `--from-log` parst die Rohlogs
// und schreibt Quelle + Block. Evidenz (`docs/audits/**`, `docs/evidence/**`)
// und das Archiv (`MILESTONES.md`) sind ausgenommen.
//
// Die Quelle muss versioniert sein: ein Log, das nur im Arbeitsbaum liegt, ist
// fuer jeden anderen Klon keine Messung, sondern eine Behauptung.
// `metrics.source_tracked` prueft `metrics.json`, `sourceLog` und `sourceTime`
// gegen `git ls-files`.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const abs = (rel) => path.join(root, rel)
const read = (rel) => fs.readFileSync(abs(rel), 'utf8')
const exists = (rel) => fs.existsSync(abs(rel))

const METRICS = 'docs/audits/testkette/metrics.json'
const MESSUNG = 'docs/audits/testkette/runner-messung.md'
const TIME = 'docs/audits/testkette/runner-final.time'
const LOG = 'docs/audits/testkette/runner-final.log'
const START = '<!-- testmetrics:start -->'
const END = '<!-- testmetrics:end -->'
const BASELINE_DEFAULT_MS = 214000
const nf = new Intl.NumberFormat('de-DE')

const report = (name, faults, detail) => {
  if (!faults.length) return console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  process.exitCode = 1
  console.log(`FAIL  ${name} — ${faults.length} Verletzung(en)`)
  faults.forEach((fault) => console.log(`        · ${fault}`))
}

function loadMetrics() {
  if (!exists(METRICS)) throw new Error(`${METRICS} fehlt; npm run docs:metrics`)
  let m
  try {
    m = JSON.parse(read(METRICS))
  } catch (error) {
    throw new Error(`${METRICS}: kein gueltiges JSON (${error.message})`)
  }
  for (const key of ['measuredAt', 'gate', 'rotation', 'sourceLog', 'sourceTime']) if (typeof m[key] !== 'string' || !m[key]) throw new Error(`${METRICS}: ${key} fehlt`)
  for (const key of ['wallMs', 'nativeExpected', 'pass', 'fail', 'notRun', 'baselineMs']) if (!Number.isFinite(m[key])) throw new Error(`${METRICS}: ${key} ist keine Zahl`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.measuredAt) || !/^\d+\/\d+$/.test(m.rotation) || m.wallMs <= 0 || m.baselineMs <= 0) throw new Error(`${METRICS}: Datum/Rotation/Groesse ungueltig`)
  if (m.pass + m.fail + m.notRun !== m.nativeExpected) throw new Error(`${METRICS}: PASS+FAIL+not_run != native_expected`)
  return m
}

const speedup = (m) => (m.baselineMs / m.wallMs).toFixed(2).replace('.', ',')

function render(m) {
  return [
    START,
    `**Aktueller Messstand (${m.measuredAt}):** ${nf.format(m.wallMs)} ms · native_expected=${m.nativeExpected} PASS=${m.pass} FAIL=${m.fail} not_run=${m.notRun} · rotation=${m.rotation} · GATE ${m.gate} · ${nf.format(m.baselineMs)} ms → ${nf.format(m.wallMs)} ms (${speedup(m)}×).`,
    END,
  ].join('\n')
}

function readBlock(doc) {
  const start = doc.indexOf(START)
  const end = doc.indexOf(END, start + START.length)
  return start < 0 || end < 0 ? null : doc.slice(start, end + END.length)
}

function replaceBlock(doc, block) {
  const old = readBlock(doc)
  if (!old) throw new Error(`${MESSUNG}: Marker ${START} / ${END} fehlen`)
  const start = doc.indexOf(old)
  return doc.slice(0, start) + block + doc.slice(start + old.length)
}

function needles(m) {
  const one = (m.wallMs / 1000).toFixed(1).replace('.', ',')
  return [
    String(m.wallMs), nf.format(m.wallMs), `PASS=${m.pass}`,
    `${m.pass}/${m.fail}/${m.notRun}`, `${m.pass} PASS`, one,
    `${speedup(m)}×`, `rotation=${m.rotation}`, m.rotation,
  ]
}

function driftFaults(m) {
  const patterns = needles(m)
  const faults = []
  let files = 0
  const walk = (dir, rel = '') => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const next = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || entry.name === 'node_modules' || next === 'docs/audits' || next === 'docs/evidence') continue
        // Laufzeit-Klone und Worktrees gehoeren nicht zum Dokumentenbaum.
        // Sonst macht ein verbundenes Repository die Doku-Messung rot, obwohl
        // dort nur fremde Markdown-Dateien liegen.
        if (next === 'factory/data' || next.startsWith('factory/data/')) continue
        walk(path.join(dir, entry.name), next)
      } else if (entry.name.endsWith('.md') && next !== 'MILESTONES.md') {
        files += 1
        // Generierte Bloecke tragen die Messzahlen absichtlich. Sie sind die
        // Quelle des Blocks, kein handgeschriebener Drift.
        const body = read(next).replace(/<!-- test(?:numbers|metrics):start -->[\s\S]*?<!-- test(?:numbers|metrics):end -->/g, '')
        body.split('\n').forEach((line, index) => {
          for (const pattern of patterns) {
            if (line.includes(pattern)) faults.push(`${next}:${index + 1} enthaelt "${pattern}" — aktuelle Zahl gehoert in den Messblock`)
          }
        })
      }
    }
  }
  walk(root)
  return { faults, files }
}

// Frische heisst: die Quelle nennt dieselben Zahlen wie die Quelle der Wahrheit.
// Ein mtime-Vergleich war hier falsch: jeder `git clone` und jeder Checkout
// schreibt die Dateien in Baum-Reihenfolge, `docs/metrics/*` landet damit
// zwangslaeufig nach `docs/audits/testkette/metrics.json` — der Lauf war auf
// einem frischen Klon rot, obwohl Quelle und Messung uebereinstimmten. Der
// Inhaltsvergleich ist strenger: er faellt auch dann auf, wenn jemand die
// Messdatei anfasst, ohne die Quelle zu erneuern.
function freshnessFaults(m, allowEmptyLog) {
  const faults = []
  for (const rel of [m.sourceLog, m.sourceTime]) if (!exists(rel)) faults.push(`${rel} fehlt`)
  if (faults.length) return faults
  const text = read(m.sourceLog)
  // `node verify.mjs > runner-final.log` leert die Datei vor dem Lauf.
  if (!text.trim()) {
    if (!allowEmptyLog) faults.push(`${m.sourceLog} ist leer; npm run docs:metrics`)
    return faults
  }
  const log = parseLog(text)
  const time = parseTime(read(m.sourceTime))
  const shown = (value) => (value === null || value === undefined ? '—' : value)
  if (log.nativeExpected !== m.nativeExpected || log.pass !== m.pass || log.fail !== m.fail || log.notRun !== m.notRun) {
    faults.push(`${m.sourceLog} nennt ${shown(log.nativeExpected)}/${shown(log.pass)}/${shown(log.fail)}/${shown(log.notRun)}, ${METRICS} fuehrt ${m.nativeExpected}/${m.pass}/${m.fail}/${m.notRun}; npm run docs:metrics`)
  }
  if (time.wallMs !== m.wallMs || time.measuredAt !== m.measuredAt) {
    faults.push(`${m.sourceTime} nennt wall_ms=${shown(time.wallMs)} am ${shown(time.measuredAt)}, ${METRICS} fuehrt ${m.wallMs} am ${m.measuredAt}; npm run docs:metrics`)
  }
  if (log.rotation && log.rotation !== m.rotation) {
    faults.push(`${m.sourceLog} nennt rotation=${log.rotation}, ${METRICS} fuehrt rotation=${m.rotation}; npm run docs:metrics`)
  }
  if (log.gate && log.gate !== m.gate) {
    faults.push(`${m.sourceLog} nennt GATE ${log.gate}, ${METRICS} fuehrt GATE ${m.gate}; npm run docs:metrics`)
  }
  return faults
}

// Messzahlen brauchen eine Quelle, die im Baum steht. `.git` fehlt in einem
// Export ohne Historie; dort entfaellt die Pruefung, statt falsch rot zu werden.
function trackedFaults(m) {
  if (!exists('.git')) return { faults: [], detail: 'kein .git — Pruefung entfaellt' }
  const faults = []
  for (const rel of [METRICS, m.sourceLog, m.sourceTime]) {
    try {
      execFileSync('git', ['ls-files', '--error-unmatch', '--', rel], { cwd: root, stdio: 'pipe' })
    } catch {
      faults.push(`${rel} ist nicht versioniert — eine Messquelle muss im Baum stehen`)
    }
  }
  return { faults }
}

function checkMode(allowEmptyLog) {
  let m
  try {
    m = loadMetrics()
  } catch (error) {
    return report('metrics.source', [error.message])
  }
  report('metrics.source', [], `${nf.format(m.wallMs)} ms, PASS=${m.pass} FAIL=${m.fail} not_run=${m.notRun}, rotation=${m.rotation}`)
  // CRLF normalisieren: der Block wird mit `\n` erzeugt, ein Windows-Checkout
  // (`core.autocrlf=true`) liest `\r\n`. Sonst ist der Block "veraltet",
  // obwohl er Zeichen fuer Zeichen stimmt.
  const block = (readBlock(read(MESSUNG)) || '').replace(/\r\n/g, '\n')
  report('metrics.block', block === render(m) ? [] : [`${MESSUNG}: Messblock ist veraltet; npm run docs:metrics`])
  report('metrics.freshness', freshnessFaults(m, allowEmptyLog))
  const tracked = trackedFaults(m)
  report('metrics.source_tracked', tracked.faults, tracked.detail || `${m.sourceLog}, ${m.sourceTime}, ${METRICS} versioniert`)
  const { faults, files } = driftFaults(m)
  report('metrics.no_drift', faults, `${files} Markdown-Dateien ohne die geprueften aktuellen Messzahlen`)
}

function storedMetrics() {
  if (!exists(METRICS)) return null
  try {
    return JSON.parse(read(METRICS))
  } catch {
    return null
  }
}

function parseTime(text) {
  const wall = text.match(/^wall_ms=(\d+)\s*$/m)
  const date = text.match(/^# Datum:\s*(\d{4}-\d{2}-\d{2})\s*$/m)
  return { wallMs: wall ? Number(wall[1]) : null, measuredAt: date ? date[1] : null }
}

function parseLog(text) {
  const summary = text.match(/^SUMMARY\s+native_expected=(\d+)\s+PASS=(\d+)\s+FAIL=(\d+)\s+not_run=(\d+)\s*$/m)
  const gate = text.match(/^GATE\s+(.+?)\s*$/m)
  const rotation = text.match(/rotation=(\d+\/\d+)/)
  // Ein Lauf mit Skips ist keine Messung. Die Zeile stammt aus
  // `lib/run-summary.mjs`; alte Logs haben sie nicht und bleiben unvollstaendig.
  const status = text.match(/^SUMMARY {2}status pass=(\d+) fail=(\d+) skip=(\d+) not_run=(\d+) run=(complete|incomplete)\s*$/m)
  return {
    nativeExpected: summary ? Number(summary[1]) : null,
    pass: summary ? Number(summary[2]) : null,
    fail: summary ? Number(summary[3]) : null,
    notRun: summary ? Number(summary[4]) : null,
    gate: gate ? gate[1].replace(/\s+/g, ' ').trim() : null,
    rotation: rotation ? rotation[1] : null,
    skip: status ? Number(status[3]) : null,
    complete: status ? status[5] === 'complete' : null,
  }
}

function fromLogMode() {
  try {
    const old = storedMetrics() || {}
    const sourceLog = old.sourceLog || LOG
    const sourceTime = old.sourceTime || TIME
    if (!exists(sourceLog) || !exists(sourceTime)) throw new Error(`${sourceLog} oder ${sourceTime} fehlt`)
    const time = parseTime(read(sourceTime))
    const log = parseLog(read(sourceLog))
    if (!time.wallMs || !time.measuredAt) throw new Error(`${sourceTime}: wall_ms/Datum fehlt`)
    if (log.pass === null || log.fail === null || log.notRun === null || !log.nativeExpected) throw new Error(`${sourceLog}: SUMMARY unlesbar`)
    if (!log.gate || !log.rotation) throw new Error(`${sourceLog}: GATE/rotation fehlt`)
    // Nur ein vollstaendiger Lauf ohne Skip ist eine Messung. Ein Log mit Skips
    // haette sonst eine PASS-Zahl, die vier nie gelaufene Teile nicht enthaelt,
    // und die Doku wuerde sie als Messstand uebernehmen.
    if (log.skip === null) throw new Error(`${sourceLog}: keine STATUS-Zeile (pass/fail/skip/not_run) — Lauf nicht einordenbar`)
    if (!log.complete || log.skip > 0) throw new Error(`${sourceLog}: Lauf unvollstaendig (skip=${log.skip}) — keine Messung`)
    const failLines = (read(sourceLog).match(/^FAIL  /gm) || []).length
    if (failLines !== log.fail) throw new Error(`${sourceLog}: SUMMARY FAIL=${log.fail}, aber ${failLines} FAIL-Zeilen`)
    const m = {
      measuredAt: time.measuredAt,
      wallMs: time.wallMs,
      nativeExpected: log.nativeExpected,
      pass: log.pass,
      fail: log.fail,
      notRun: log.notRun,
      gate: log.gate,
      rotation: log.rotation,
      baselineMs: Number.isFinite(old.baselineMs) ? old.baselineMs : BASELINE_DEFAULT_MS,
      sourceLog,
      sourceTime,
    }
    const doc = read(MESSUNG)
    const next = replaceBlock(doc, render(m))
    fs.writeFileSync(abs(METRICS), `${JSON.stringify(m, null, 2)}\n`)
    if (next !== doc) fs.writeFileSync(abs(MESSUNG), next)
    console.log(`WRITE  ${METRICS} + Messblock — ${nf.format(m.wallMs)} ms, PASS=${m.pass} FAIL=${m.fail}`)
  } catch (error) {
    console.error(`FAIL  ${error.message}`)
    process.exit(1)
  }
}

const arg = process.argv[2]
const allowEmptyLog = process.argv.includes('--allow-empty-log')
if (arg === '--from-log') fromLogMode()
else if (!arg || arg === '--check') checkMode(allowEmptyLog)
else {
  console.error('Aufruf: node factory/test/docs-metrics.mjs [--from-log|--check [--allow-empty-log]]')
  process.exit(1)
}
