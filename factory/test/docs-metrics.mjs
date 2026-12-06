// Eine Quelle fuer die aktuellen Messzahlen der Testkette.
//
// Die Zahlen stehen nicht mehr in den verlinkenden Dokumenten (README, todo,
// Handover, weights, factory/README), sondern in
// `docs/audits/testkette/metrics.json` und in genau einem generierten Block
// in `runner-messung.md`. `--check` vergleicht beides mit den Rohlogs und
// schlaegt an, sobald irgendwo wieder eine aktuelle Zahl von Hand steht.
//
// Aufruf:
//   node factory/test/docs-metrics.mjs --write   # Quelle + Block schreiben
//   node factory/test/docs-metrics.mjs --check   # Drift pruefen (test:docs)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const abs = (rel) => path.join(root, rel)
const read = (rel) => fs.readFileSync(abs(rel), 'utf8')
const exists = (rel) => fs.existsSync(abs(rel))

const METRICS = 'docs/audits/testkette/metrics.json'
const TIME = 'docs/audits/testkette/runner-final.time'
const LOG = 'docs/audits/testkette/runner-final.log'
const PROBE = 'docs/audits/testkette/experimente/gate-probe.mjs'
const MESSUNG = 'docs/audits/testkette/runner-messung.md'
const START = '<!-- testmetrics:start -->'
const END = '<!-- testmetrics:end -->'
const BASELINE_DEFAULT_MS = 214000

// Alle aktuellen Markdown-Dateien ausser der Evidenz (`docs/audits/**`,
// `docs/evidence/**`) und dem historischen Archiv (`MILESTONES.md`). Neue
// Dokumente sind damit ohne Listeneintrag erfasst.
function markdownFiles(dir = root, rel = '') {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const next = rel ? `${rel}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || next === 'docs/audits' || next === 'docs/evidence') continue
      out.push(...markdownFiles(path.join(dir, entry.name), next))
    } else if (entry.name.endsWith('.md') && next !== 'MILESTONES.md') {
      out.push(next)
    }
  }
  return out
}
const FORBIDDEN = markdownFiles().sort()

function configuredSources() {
  let sourceLog = LOG
  let sourceTime = TIME
  if (exists(METRICS)) {
    try {
      const stored = JSON.parse(read(METRICS))
      if (typeof stored.sourceLog === 'string' && stored.sourceLog) sourceLog = stored.sourceLog
      if (typeof stored.sourceTime === 'string' && stored.sourceTime) sourceTime = stored.sourceTime
    } catch {
      // Fallback auf die bisherigen Pfade; der Check meldet das kaputte JSON.
    }
  }
  return { sourceLog, sourceTime }
}

function storedBaseline() {
  if (!exists(METRICS)) return BASELINE_DEFAULT_MS
  try {
    const stored = JSON.parse(read(METRICS))
    return Number.isFinite(stored.baselineMs) ? stored.baselineMs : BASELINE_DEFAULT_MS
  } catch {
    return BASELINE_DEFAULT_MS
  }
}

const nf = new Intl.NumberFormat('de-DE')
let failed = 0
const report = (name, faults, detail) => {
  if (!faults.length) {
    console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
    return
  }
  failed += 1
  console.log(`FAIL  ${name} — ${faults.length} Verletzung(en)`)
  for (const fault of faults) console.log(`        · ${fault}`)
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
  const failLines = (text.match(/^FAIL  /gm) || []).length
  return {
    nativeExpected: summary ? Number(summary[1]) : null,
    pass: summary ? Number(summary[2]) : null,
    fail: summary ? Number(summary[3]) : null,
    notRun: summary ? Number(summary[4]) : null,
    gate: gate ? gate[1].replace(/\s+/g, ' ').trim() : null,
    rotation: rotation ? rotation[1] : null,
    failLines,
  }
}

function currentMetrics() {
  const { sourceLog, sourceTime } = configuredSources()
  if (!exists(sourceTime)) throw new Error(`${sourceTime} fehlt`)
  if (!exists(sourceLog)) throw new Error(`${sourceLog} fehlt`)
  const time = parseTime(read(sourceTime))
  const log = parseLog(read(sourceLog))
  if (!time.wallMs) throw new Error(`${sourceTime}: wall_ms fehlt`)
  if (!time.measuredAt) throw new Error(`${sourceTime}: Datum fehlt`)
  if (!log.nativeExpected || log.pass === null || log.fail === null || log.notRun === null) {
    throw new Error(`${sourceLog}: SUMMARY-Zeile fehlt oder ist unlesbar`)
  }
  if (!log.gate) throw new Error(`${sourceLog}: GATE-Zeile fehlt`)
  if (!log.rotation) throw new Error(`${sourceLog}: rotation=… fehlt`)
  if (log.fail !== log.failLines) {
    throw new Error(`${sourceLog}: SUMMARY FAIL=${log.fail}, aber ${log.failLines} FAIL-Zeilen`)
  }
  const probeChecks = (read(PROBE).match(/^check\('/gm) || []).length
  if (!probeChecks) throw new Error(`${PROBE}: keine check('-Faelle gefunden`)
  return {
    measuredAt: time.measuredAt,
    wallMs: time.wallMs,
    nativeExpected: log.nativeExpected,
    pass: log.pass,
    fail: log.fail,
    notRun: log.notRun,
    gate: log.gate,
    rotation: log.rotation,
    probeChecks,
    baselineMs: storedBaseline(),
    sourceLog,
    sourceTime,
  }
}

function render(metrics) {
  const speedup = (metrics.baselineMs / metrics.wallMs).toFixed(2).replace('.', ',')
  return [
    START,
    `**Aktueller Messstand (${metrics.measuredAt}):** ${nf.format(metrics.wallMs)} ms · native_expected=${metrics.nativeExpected} PASS=${metrics.pass} FAIL=${metrics.fail} not_run=${metrics.notRun} · rotation=${metrics.rotation} · Gate-Probe ${metrics.probeChecks} Fälle · GATE ${metrics.gate} · ${nf.format(metrics.baselineMs)} ms → ${nf.format(metrics.wallMs)} ms (${speedup}×).`,
    END,
  ].join('\n')
}

function writeMode() {
  const metrics = currentMetrics()
  fs.writeFileSync(abs(METRICS), `${JSON.stringify(metrics, null, 2)}\n`)
  console.log(`WRITE  ${METRICS} — ${nf.format(metrics.wallMs)} ms, PASS=${metrics.pass} FAIL=${metrics.fail}`)

  const doc = read(MESSUNG)
  const start = doc.indexOf(START)
  const end = doc.indexOf(END, start + START.length)
  if (start < 0 || end < 0) {
    console.error(`FAIL  ${MESSUNG}: Marker ${START} / ${END} fehlen`)
    process.exit(1)
  }
  const next = doc.slice(0, start) + render(metrics) + doc.slice(end + END.length)
  if (next !== doc) fs.writeFileSync(abs(MESSUNG), next)
  console.log(`WRITE  ${MESSUNG} — Messblock aktualisiert`)
}

function checkMode() {
  let metrics
  try {
    metrics = currentMetrics()
  } catch (error) {
    report('metrics.source', [error.message])
    process.exitCode = 1
    return
  }

  if (!exists(METRICS)) {
    report('metrics.source', [`${METRICS} fehlt; npm run docs:metrics`])
  } else {
    let stored = null
    try {
      stored = JSON.parse(read(METRICS))
    } catch (error) {
      report('metrics.source', [`${METRICS}: kein gueltiges JSON (${error.message})`])
    }
    if (stored) {
      const keys = ['measuredAt', 'wallMs', 'nativeExpected', 'pass', 'fail', 'notRun', 'gate', 'rotation', 'probeChecks', 'baselineMs', 'sourceLog', 'sourceTime']
      const faults = keys
        .filter((key) => stored[key] !== metrics[key])
        .map((key) => `${METRICS}: ${key}=${JSON.stringify(stored[key])}, Log=${JSON.stringify(metrics[key])}`)
      report('metrics.source', faults, `${nf.format(metrics.wallMs)} ms, PASS=${metrics.pass} FAIL=${metrics.fail} not_run=${metrics.notRun}, rotation=${metrics.rotation}, Gate-Probe ${metrics.probeChecks} Fälle`)
    }
  }

  const doc = read(MESSUNG)
  const start = doc.indexOf(START)
  const end = doc.indexOf(END, start + START.length)
  if (start < 0 || end < 0) {
    report('metrics.block', [`${MESSUNG}: Marker fehlen`])
  } else {
    const block = doc.slice(start, end + END.length)
    report('metrics.block', block === render(metrics) ? [] : [`${MESSUNG}: Messblock ist veraltet; npm run docs:metrics`])
  }

  const oneDecimal = (metrics.wallMs / 1000).toFixed(1).replace('.', ',')
  const speedup = (metrics.baselineMs / metrics.wallMs).toFixed(2).replace('.', ',')
  const needles = [
    String(metrics.wallMs),
    nf.format(metrics.wallMs),
    `PASS=${metrics.pass}`,
    `${metrics.pass}/${metrics.fail}/${metrics.notRun}`,
    `${metrics.probeChecks}/${metrics.probeChecks}`,
    `${metrics.pass} PASS`,
    oneDecimal,
    `${speedup}×`,
    `rotation=${metrics.rotation}`,
    `${metrics.rotation}`,
  ]
  const forbiddenFaults = []
  for (const rel of FORBIDDEN) {
    const lines = read(rel).split('\n')
    lines.forEach((line, index) => {
      for (const needle of needles) {
        if (line.includes(needle)) {
          forbiddenFaults.push(`${rel}:${index + 1} enthaelt "${needle}" — aktuelle Zahl gehoert in den Messblock`)
        }
      }
    })
  }
  report('metrics.no_drift', forbiddenFaults, `${FORBIDDEN.length} Markdown-Dateien ohne die geprueften aktuellen Messzahlen`)

  process.exitCode = failed ? 1 : 0
}

const arg = process.argv[2]
if (arg === '--write') writeMode()
else if (!arg || arg === '--check') checkMode()
else {
  console.error('Aufruf: node factory/test/docs-metrics.mjs [--write|--check]')
  process.exit(1)
}
