// Den gemessenen Registry-Stand schreiben, statt Zahlen von Hand zu tippen.
//
// `REGISTRY_MIN` in `factory/test/suites.mjs` ist der Sollwert des Waechters in
// `verify.mjs`. Bis zum 10.12.2026 war er Handarbeit: wer eine Pruefung
// hinzufuegte, musste die Summe im Kopf nachziehen — und wenn er es vergass,
// meldete das Gate `registry.shrunk` ("verschwunden"), obwohl nur etwas
// dazugekommen war. Der Fehler stand auf `main`: 2460 gemessen gegen 2438.
//
// Derselbe Weg wie `npm run prompt:baseline`: ein Werkzeug rechnet aus dem
// Baum, ein Mensch tippt nichts. Die Rechnung ist `measureRegistry` aus
// `runner-gate.mjs` — genau die Formel, die der Waechter vergleicht.
//
// Geschrieben wird nur, wenn sich etwas geaendert hat; sonst bleibt die Datei
// unberuehrt. Die Kommentarhistorie in `suites.mjs` bleibt stehen und bekommt
// eine Zeile dazu (Datum, alte Zahl, neue Zahl).
//
// Aufruf: `npm run registry:record`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { measureRegistry } from '../test/runner-gate.mjs'
import { EXPECTED, NATIVE_SUITES, REGISTRY_MIN, ROTATION_CASES } from '../test/suites.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const FILE = path.join(ROOT, 'factory', 'test', 'suites.mjs')
const MEASURED = measureRegistry({ EXPECTED, NATIVE_SUITES, ROTATION_CASES })
const KEYS = ['gate', 'deep', 'nativeSum']

const now = new Date()
const day = String(now.getDate()).padStart(2, '0')
const month = String(now.getMonth() + 1).padStart(2, '0')
const stamp = `${day}.${month}.${now.getFullYear()}`

const changed = KEYS.filter((key) => MEASURED[key] !== REGISTRY_MIN[key])
if (!changed.length) {
  console.log(`registry:record — kein Unterschied. Sollwert steht richtig: ${KEYS.map((key) => `${key}=${REGISTRY_MIN[key]}`).join(' · ')}.`)
  process.exit(0)
}

const text = fs.readFileSync(FILE, 'utf8')
const lineRe = /^export const REGISTRY_MIN = \{ gate: \d+, deep: \d+, nativeSum: \d+ \}$/m
if (!lineRe.test(text)) {
  console.error('registry:record — die Zeile `export const REGISTRY_MIN = { gate: N, deep: N, nativeSum: N }` fehlt oder hat eine andere Form. Nichts geschrieben.')
  process.exit(1)
}

const note = `// ${stamp}, registry:record: ${changed.map((key) => `${key} ${REGISTRY_MIN[key]} -> ${MEASURED[key]}`).join(', ')} (gemessen, nicht geschaetzt).`
const next = text.replace(lineRe, (line) => `${note}\n${line.replace(
  /gate: \d+, deep: \d+, nativeSum: \d+/,
  `gate: ${MEASURED.gate}, deep: ${MEASURED.deep}, nativeSum: ${MEASURED.nativeSum}`,
)}`)
fs.writeFileSync(FILE, next)
console.log(`WRITE factory/test/suites.mjs — ${note.replace(/^\/\/ /, '')}`)
