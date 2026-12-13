// Ein Tiefenlauf, der seine Messquelle selbst schreibt.
//
// Vorher war die Kette zweigeteilt: `verify.mjs` schrieb den Log, und die
// Zeitmarke in `docs/audits/testkette/metrics.json` wurde danach von Hand auf
// den Log-Stand gesetzt. Wer den Log neu erzeugte und die Marke vergass, hatte
// eine Datei, die log (mtime) und Messung (Inhalt) widersprachen — auf einem
// frischen Klon rot.
//
// Dieser Weg nimmt das Handwerk heraus: er faehrt `verify.mjs --docs-checked
// --deep`, schreibt Ausgabe und gemessene Wandzeit nach
// `docs/metrics/testrun-<datum>.log/.time` und laesst danach `docs:metrics`
// laufen. Die Marke kommt damit aus dem Lauf, nicht aus einer Eingabe.
//
// Aufruf: `npm run metrics:record`. Exit-Code ist der des Laufs.

import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseRunStatus } from '../lib/run-summary.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const abs = (rel) => path.join(ROOT, rel)
const date = new Date()
const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const LOG = `docs/metrics/testrun-${stamp}.log`
const TIME = `docs/metrics/testrun-${stamp}.time`
// Ein Lauf mit Skips oder Fehlern ist keine Messung. Er bekommt seinen Bericht
// daneben, mit Datum und Skip-Liste; `metrics.json` bleibt unberuehrt. Genau
// diese Trennung verhindert, dass ein halber Lauf als Messstand in die Doku
// wandert.
const REPORT = `docs/metrics/testrun-${stamp}-incomplete.md`

function run(args, { capture = null } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, args, { cwd: ROOT, stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit' })
    const out = capture ? fs.createWriteStream(abs(capture)) : null
    if (out) {
      child.stdout.pipe(out)
      child.stderr.pipe(out)
    }
    const started = Date.now()
    child.on('close', (code) => {
      const wallMs = Date.now() - started
      if (out) out.end()
      resolve({ code, wallMs })
    })
  })
}

const measured = await run(['factory/test/verify.mjs', '--docs-checked', '--deep'], { capture: LOG })
const wallMs = measured.wallMs

// Auch ein roter Lauf wird festgehalten: die Zeitmarke nennt dann einen
// Fehllauf. `docs:metrics` prueft GATE und schreibt nur einen gruenen Stand.
// Der Commit gehoert zur Messung: die Doku nennt "letzter voller Lauf" mit
// Datum und Hash, sonst ist die Zahl an keinen Baum gebunden.
const commit = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim()
fs.writeFileSync(abs(TIME), `# Datum: ${stamp}\n# Commit: ${commit}\nwall_ms=${wallMs}\n`)

const logText = fs.existsSync(abs(LOG)) ? fs.readFileSync(abs(LOG), 'utf8') : ''
const status = parseRunStatus(logText)

// Die Statuszeile ist Pflicht. Ein Log ohne sie ist nicht einordenbar, und ein
// nicht einordenbarer Lauf darf keine Messung ersetzen.
function writeReport(reason) {
  const lines = [
    `# Tiefenlauf ${stamp} — nicht adoptiert`,
    '',
    `Grund: ${reason}`,
    '',
    `- Exit: ${measured.code}`,
    `- Wandzeit: ${wallMs} ms`,
    `- pass: ${status.pass === null ? 'unbekannt' : status.pass}`,
    `- fail: ${status.fail === null ? 'unbekannt' : status.fail}`,
    `- skip: ${status.skip === null ? 'unbekannt' : status.skip}`,
    `- not_run: ${status.notRun === null ? 'unbekannt' : status.notRun}`,
    `- vollstaendig: ${status.complete === null ? 'unbekannt' : status.complete ? 'ja' : 'nein'}`,
    '',
    '## Skips',
    '',
    ...(status.skips.length
      ? status.skips.map((entry) => `- \`${entry.key}\`: ${entry.reason || 'ohne Grund'}`)
      : ['- keine (der Lauf ist aus einem anderen Grund unvollstaendig)']),
    '',
    '## Was das bedeutet',
    '',
    '`docs/audits/testkette/metrics.json` bleibt auf dem letzten vollstaendigen',
    'Stand. Dieser Bericht ist der Beleg fuer den Lauf, nicht die Messung.',
    'Roh-Log: `' + LOG + '`, Zeitmarke: `' + TIME + '`.',
    '',
  ]
  fs.writeFileSync(abs(REPORT), `${lines.join('\n')}\n`)
  console.error(`[metrics:record] ${reason} — Bericht: ${REPORT}; metrics.json unveraendert.`)
}

if (status.pass === null) {
  writeReport('Der Lauf hat keine STATUS-Zeile geschrieben')
  process.exit(measured.code || 1)
}
if (status.fail > 0) {
  writeReport(`${status.fail} FAIL — ein roter Lauf ist keine Messung`)
  process.exit(measured.code || 1)
}
if (!status.complete) {
  writeReport(`${status.skip} Skip / ${status.notRun} nicht gelaufen — ein unvollstaendiger Lauf ist keine Messung`)
  process.exit(measured.code || 1)
}
if (measured.code !== 0) {
  writeReport(`Exit ${measured.code} ohne FAIL — unerwartet`)
  process.exit(measured.code)
}

// Ein Messblock, eine Quelle. `doc-numbers.mjs` ist entfallen: es schrieb
// dieselben Zahlen in CHANGELOG und README — zwei Wahrheiten fuer einen Lauf.
const metrics = await run(['factory/test/docs-metrics.mjs', '--from-log'])
if (metrics.code !== 0) process.exit(metrics.code)

// Ein alter Bericht von heute wuerde sonst neben einer gueltigen Messung
// stehenbleiben und wie ein aktueller Befund aussehen.
if (fs.existsSync(abs(REPORT))) fs.rmSync(abs(REPORT))
console.log(`[metrics:record] Quelle ${LOG} (${wallMs} ms) -> docs/audits/testkette/metrics.json und Messblock.`)
