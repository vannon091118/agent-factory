// Anker-Check fuer docs/ARCHITEKTUR.md. Das Dokument ist eine Landkarte, kein
// Messprotokoll.
//
// Bis 13.12.2026 prueften hier Module-, UI-Modul- und Einstiegszahlen, 84
// Zeilengroessen, Zyklen, dynamische Kanten und 62 Zeilenanker den Baum gegen
// das Dokument. Das Ergebnis war eine Pflegekette: jede Umsortierung im Code
// machte die Doku rot, jede Zahl musste nachgezogen werden, und keine dieser
// Zahlen trug eine Aussage ueber Verhalten. Sie sind entfallen — nicht
// nachgezogen.
//
// Was bleibt, ist pruefbar und traegt eine Aussage:
//   - das Dokument existiert und ist nicht leer,
//   - jeder genannte Modulpfad existiert,
//   - jeder `pfad:zeile`-Anker loest auf eine existierende Zeile auf,
//   - die Fassade `orchestrator.mjs` enthaelt keinen Koerper,
//   - die tragenden Marker stehen genau einmal an einer Bezeichnergrenze,
//   - das Dokument fuehrt keinen zweiten Messstand (Zahlen gehoeren in den
//     Messblock `docs/audits/testkette/runner-messung.md`).
//
// Eigenstaendig: `npm run test:docs`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const DOC = 'docs/ARCHITEKTUR.md'
const ORCH = 'factory/lib/orchestrator.mjs'

let failed = 0
const report = (name, faults, passDetail) => {
  if (!faults.length) {
    console.log(`PASS  ${name}${passDetail ? ` — ${passDetail}` : ''}`)
    return
  }
  failed += 1
  console.log(`FAIL  ${name} — ${faults.length} Verletzung(en)`)
  for (const fault of faults) console.log(`        · ${fault}`)
}

const abs = (rel) => path.join(root, rel)
const source = (rel) => fs.readFileSync(abs(rel), 'utf8')
const lineCount = (rel) => {
  const text = source(rel)
  const parts = text.split('\n').length
  return text.endsWith('\n') ? parts - 1 : parts
}

if (!fs.existsSync(abs(DOC))) {
  console.error(`FAIL  docs.exists — ${DOC} fehlt`)
  process.exit(1)
}
const doc = source(DOC)
// Der Sweep gilt fuer beide Landkarten: ARCHITEKTUR (Module) und
// SYSTEMBESCHREIBUNG (Betrieb). Eine Datei ohne Sweep waere eine Behauptung
// ohne Pruefung (Audit: Anker-Gate existierte nur teilweise).
const DOCS = [DOC, 'docs/SYSTEMBESCHREIBUNG.md']
const docTexts = DOCS.map((rel) => ({ rel, text: source(rel) }))
report('docs.exists', doc.trim() ? [] : ['Dokument ist leer'], `${lineCount(DOC)} Zeilen`)

// Pfade im Dokument sind relativ: mal ab Repo-Wurzel, mal ab `factory/`, mal
// ab `factory/lib/`. Diese Auflösung ist die einzige Stelle, die das rät — und
// sie rät nur gegen existierende Dateien.
const CANDIDATES = [
  '', 'factory', 'factory/lib', 'factory/ui', 'factory/test',
  'factory/lib/patcher', 'factory/lib/orchestrator', 'factory/lib/db',
  'factory/lib/routing', 'factory/lib/tools', 'factory/lib/scoring',
  'factory/lib/mission', 'factory/lib/release',
]
const resolveRef = (ref) => {
  for (const dir of CANDIDATES) {
    const rel = dir ? `${dir}/${ref}` : ref
    if (fs.existsSync(abs(rel)) && fs.statSync(abs(rel)).isFile()) return rel
  }
  return null
}

// --- 1. Jeder Modulpfad im Dokument existiert ----------------------------
const mentioned = new Set()
for (const { text } of docTexts) {
  for (const match of text.matchAll(/`((?:[\w.-]+\/)+[\w.-]+\.(?:mjs|js|jsx))`/g)) mentioned.add(match[1])
}
const missing = [...mentioned].filter((rel) => !resolveRef(rel) && !fs.existsSync(abs(rel)))
report('docs.modules_exist', missing.map((rel) => `${rel}: Datei fehlt`), `${mentioned.size} genannte Dateien loesen auf`)

// --- 2. Jeder `pfad:zeile`-Anker loest auf ------------------------------
// Kurzformen (`:292`, `:80/86`) erben die Datei aus derselben Zeile.
const sweepFaults = []
let swept = 0
for (const { rel: docRel, text: docText } of docTexts) for (const row of docText.split('\n')) {
  let current = null
  for (const token of row.matchAll(/`([^`]+)`/g)) {
    const text = token[1].trim()
    const withFile = /^([A-Za-z0-9_./-]+\.(?:mjs|js|md|json)):(.+)$/.exec(text)
    const bareNumbers = /^:?[:\d/–-]+$/.test(text) && /\d/.test(text)
    if (!withFile && !bareNumbers) continue
    if (withFile) current = withFile[1]
    const numbers = withFile ? withFile[2] : text
    if (!current) continue
    const rel = resolveRef(current)
    if (!rel) { sweepFaults.push(`${docRel} ${text}: Datei "${current}" fehlt`); continue }
    const lines = numbers.split(/[/–-]/).map((part) => Number(part.replace(':', ''))).filter((n) => Number.isFinite(n))
    const total = lineCount(rel)
    if (!lines.length || lines.some((n) => n < 1 || n > total)) {
      sweepFaults.push(`${docRel} ${text}: Zeile ausserhalb von ${rel} (${total})`)
      continue
    }
    swept += 1
  }
}
report('docs.anchor_sweep', sweepFaults, `${swept} Anker im Text loesen auf`)

// --- 3. Die Fassade bleibt eine Fassade ----------------------------------
report('docs.orchestrator_facade',
  /^(?:export\s+)?(?:async\s+)?function\s/m.test(source(ORCH))
    ? ['orchestrator.mjs enthaelt wieder eine Funktionsdeklaration — der Schnitt ist rueckgaengig']
    : [],
  `${lineCount(ORCH)} Zeilen, keine Funktionsdeklaration`)

// --- 4. Tragende Marker stehen genau einmal ------------------------------
// Ein Marker ist eine Aussage ueber Inhalt, kein Zeilenbezug: Umsortieren darf
// die Doku nicht rot machen, ein entfernter oder umbenannter Marker muss es.
const MARKER = [
  // Die Lesegrenze selbst, nicht ihr Aufrufer: `requireToken` steht dreimal in
  // `server.mjs` und waere als Marker mehrdeutig.
  ['factory/lib/paths.mjs', 'export const PROTECTED_PATHS = Object.freeze(['],
  [ORCH, 'export { extractContract, normalizeCheckedRoles }'],
  ['factory/lib/orchestrator/turn/finish.mjs', 'export async function finishTurn(turn)'],
  ['factory/lib/orchestrator/queue-guard.mjs', 'export function jobRunnableProblem(job = {})'],
  ['factory/lib/orchestrator/status.mjs', "export function statusFor(state, sessionId = '')"],
  ['factory/lib/patcher/apply.mjs', 'export function applyBundle(root, bundleInput, opts = {})'],
  ['factory/lib/job-queue.mjs', 'export function configureJobQueue(hooks = {})'],
  ['factory/test/suites.mjs', 'export const NATIVE_SUITES = ['],
  ['factory/test/checks.mjs', 'export const REQUIRED = {'],
  ['factory/test/runner-gate.mjs', 'export function checkNames('],
]
const isIdent = (ch) => ch !== undefined && /[A-Za-z0-9_$]/.test(ch)
const markerHits = (text, needle) => {
  let from = 0
  let hits = 0
  for (;;) {
    const at = text.indexOf(needle, from)
    if (at === -1) return hits
    const before = at === 0 ? undefined : text[at - 1]
    const after = text[at + needle.length]
    if (!isIdent(before) && !isIdent(after)) hits += 1
    from = at + 1
  }
}
const markerFaults = []
for (const [rel, needle] of MARKER) {
  if (!fs.existsSync(abs(rel))) { markerFaults.push(`${rel}: Datei fehlt`); continue }
  const hits = fs.readFileSync(abs(rel), 'utf8').split('\n').reduce((sum, line) => sum + markerHits(line, needle), 0)
  if (hits !== 1) markerFaults.push(`${rel}: Marker "${needle}" ${hits}× statt genau 1×`)
}
report('docs.anchors', markerFaults, `${MARKER.length} Marker mit Sollinhalt`)

// --- 5. Kein zweiter Messstand im Dokument -------------------------------
// Eine Zahl, die hier steht, ist eine zweite Wahrheit. Der Messstand hat genau
// einen Ort; das Dokument verweist dorthin.
const MEASUREMENT = /PASS=|native_expected|wall_ms|GATE pass|GATE fail/
const measureFaults = []
for (const { rel, text } of docTexts) text.split('\n').forEach((line, index) => {
  if (MEASUREMENT.test(line)) measureFaults.push(`${rel}:${index + 1} fuehrt einen Messstand (${line.trim().slice(0, 70)})`)
})
report('docs.no_measurement', measureFaults, 'kein zweiter Messstand im Dokument')

if (failed) {
  console.error(`Doku-Anker rot: ${failed} Pruefung(en). ${DOC} passt nicht mehr zum Baum.`)
  process.exit(1)
}
console.log(`Doku-Anker gruen: ${DOC} passt zum Baum (${mentioned.size} Dateien, ${swept} Anker).`)
