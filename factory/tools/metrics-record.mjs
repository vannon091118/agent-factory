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

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const abs = (rel) => path.join(ROOT, rel)
const date = new Date()
const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const LOG = `docs/metrics/testrun-${stamp}.log`
const TIME = `docs/metrics/testrun-${stamp}.time`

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
fs.writeFileSync(abs(TIME), `# Datum: ${stamp}\nwall_ms=${wallMs}\n`)

if (measured.code !== 0) {
  console.error(`[metrics:record] Lauf rot (Exit ${measured.code}); ${LOG} und ${TIME} bleiben als Beleg stehen, metrics.json wird nicht angefasst.`)
  process.exit(measured.code)
}

const metrics = await run(['factory/test/docs-metrics.mjs', '--from-log'])
if (metrics.code !== 0) process.exit(metrics.code)
const numbers = await run(['factory/metrics/doc-numbers.mjs', '--write'])
if (numbers.code !== 0) process.exit(numbers.code)

console.log(`[metrics:record] Quelle ${LOG} (${wallMs} ms) -> docs/audits/testkette/metrics.json und Doku-Zahlen.`)
