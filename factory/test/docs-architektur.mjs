// Anker-Check fuer docs/ARCHITEKTUR.md. Das Dokument ist eine Landkarte mit
// Zeilenankern; jede Umsortierung im Code macht sie still falsch, und niemand
// liest 183 Zeilen gegen den Baum. Dieser Lauf misst beides: die Behauptungen
// im Dokument (Modulzahl, Zyklen, Groessen, Zeilenanker) gegen den echten
// Baum. Rot heisst: Doku und Code widersprechen sich — nicht: Code kaputt.
//
// Bewusst NICHT im Gate (factory/test/verify.mjs): dort haengen die
// Erwartungszahlen EXPECTED/SELF_EXPECTED an einer festen Summe, und ein
// zusaetzlicher Teil wuerde sie verschieben. Eigenstaendig:
// `npm run test:docs`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const DOC = 'docs/ARCHITEKTUR.md'

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const abs = (rel) => path.join(root, rel)
const source = (rel) => fs.readFileSync(abs(rel), 'utf8')
// Zeilen wie im Editor gezaehlt: ein abschliessender Zeilenumbruch macht keine
// zusaetzliche Zeile. Genau diese Zahl steht im Dokument.
const lineCount = (rel) => {
  const text = source(rel)
  const parts = text.split('\n').length
  return text.endsWith('\n') ? parts - 1 : parts
}
const lineAt = (rel, line) => (source(rel).split('\n')[line - 1] ?? '').trim()

if (!fs.existsSync(abs(DOC))) {
  console.error(`FAIL  docs.exists — ${DOC} fehlt`)
  process.exit(1)
}
const doc = source(DOC)

// --- 1. Modulzahl ---------------------------------------------------------
const modules = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(abs(dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`
    if (entry.isDirectory()) walk(rel)
    else if (entry.name.endsWith('.mjs')) modules.push(rel)
  }
}
walk('factory/lib')
const claimModules = doc.match(/(\d+)\s+Module unter `factory\/lib\/\*\*`/)
ok('docs.module_count',
  Boolean(claimModules) && Number(claimModules[1]) === modules.length,
  `Dokument ${claimModules ? claimModules[1] : 'ohne Angabe'}, Baum ${modules.length}`)

// --- 2. Importgraph: tote Kanten und Zyklen -------------------------------
const edges = new Map()
const dangling = []
for (const rel of modules) {
  const targets = []
  for (const match of source(rel).matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
    if (!match[1].startsWith('.')) continue
    const target = path.resolve(path.dirname(abs(rel)), match[1])
    if (fs.existsSync(target)) targets.push(target)
    else dangling.push(`${rel} → ${match[1]}`)
  }
  edges.set(abs(rel), targets)
}
ok('docs.imports_resolve', dangling.length === 0,
  dangling.slice(0, 3).join(' | ') || `${modules.length} Module, keine toten Importe`)

const colour = new Map()
const cycles = []
const visit = (node, trail) => {
  colour.set(node, 1)
  for (const next of edges.get(node) || []) {
    if (!edges.has(next)) continue
    const state = colour.get(next) || 0
    if (state === 1) cycles.push([...trail, node, next].map((p) => path.relative(root, p)).join(' → '))
    else if (state === 0) visit(next, [...trail, node])
  }
  colour.set(node, 2)
}
for (const node of edges.keys()) if (!colour.get(node)) visit(node, [])
const claimCycles = doc.match(/(\d+)\s+\*{0,2}Zyklen\*{0,2}\s+über\s+(\d+)\s+Knoten/)
ok('docs.import_cycles',
  cycles.length === 0 && Boolean(claimCycles) && Number(claimCycles[1]) === 0 && Number(claimCycles[2]) === modules.length,
  cycles.length
    ? cycles.slice(0, 2).join(' | ')
    : `${modules.length} Knoten, Dokument ${claimCycles ? `${claimCycles[1]} Zyklen / ${claimCycles[2]} Knoten` : 'ohne Angabe'}`)

// --- 3. Groessenangaben der Einstiegstabelle ------------------------------
// Nur die Tabelle aus Abschnitt 1 hat die Form | `pfad` | zahl | ... und ist
// damit eindeutig lesbar. Andere Groessenangaben stehen als Prosa daneben.
const sizeClaims = [...doc.matchAll(/^\|\s*`([^`|]+\.(?:mjs|js))`\s*\|\s*(\d+)\s*\|/gm)]
  .map((match) => ({ rel: match[1], want: Number(match[2]) }))
const sizeFaults = sizeClaims
  .filter((claim) => !fs.existsSync(abs(claim.rel)) || lineCount(claim.rel) !== claim.want)
  .map((claim) => `${claim.rel}: Dokument ${claim.want}, Baum ${fs.existsSync(abs(claim.rel)) ? lineCount(claim.rel) : 'Datei fehlt'}`)
ok('docs.sizes', sizeClaims.length >= 3 && sizeFaults.length === 0,
  sizeFaults.slice(0, 4).join(' | ') || `${sizeClaims.length} Groessenangaben stimmen`)

// --- 4. Anker mit Sollinhalt --------------------------------------------
// Die tragenden Anker des Dokuments. Der Sollinhalt ist die halbe Miete: eine
// Zeile, die es noch gibt, aber inzwischen etwas anderes enthaelt, ist keine
// gueltige Referenz.
const ORCH = 'factory/lib/orchestrator.mjs'
const SERVER = 'factory/server.mjs'
const ROUTER = 'factory/lib/router.mjs'
const ANKER = [
  [SERVER, 218, 'protectedRead'],
  [SERVER, 259, '/^([a-z0-9-]+)\\.(js|jpg|jpeg|png|webp|svg|woff2)$/'],
  [SERVER, 282, "route === '/api/health'"],
  [SERVER, 292, "route === '/api/runs'"],
  [SERVER, 296, "route === '/api/status'"],
  [SERVER, 300, "route === '/api/workspaces'"],
  [SERVER, 312, "route === '/api/agents' && req.method === 'GET'"],
  [SERVER, 316, "route === '/api/agents' && req.method === 'POST'"],
  [SERVER, 329, "route === '/api/patches'"],
  [SERVER, 390, "route === '/api/routing'"],
  [SERVER, 394, "route === '/api/model-scores'"],
  [SERVER, 407, "route === '/api/capabilities'"],
  [SERVER, 419, "route === '/api/sessions'"],
  [ROUTER, 24, 'DEFAULT_WINDOW_MS'],
  [ROUTER, 40, 'WINDOW_MS'],
  [ROUTER, 51, 'function keyFreeAt'],
  [ROUTER, 65, 'function tpmFreeAt'],
  [ROUTER, 80, 'function waitFrom'],
  [ROUTER, 107, 'export function rpmLimitFor'],
  [ROUTER, 127, 'export function providerCapacity'],
  [ROUTER, 179, 'export async function pickKey'],
  [ROUTER, 236, 'export async function observe'],
  [ORCH, 40, 'configureJobQueue({'],
  [ORCH, 44, 'const state = {'],
  [ORCH, 45, 'contractSchema:'],
  [ORCH, 47, 'dynamicRoles:'],
  [ORCH, 48, 'roleModes:'],
  [ORCH, 71, 'configureManager({'],
  [ORCH, 74, 'configureRoleMode(state)'],
  [ORCH, 75, 'configureApi(state)'],
  [ORCH, 77, 'export async function init()'],
  [ORCH, 80, 'state.contractSchema'],
  [ORCH, 86, 'state.roleModes'],
  [ORCH, 87, 'state.dynamicRoles'],
  [ORCH, 156, 'Denker/Atomizer'],
  [ORCH, 157, 'function heartbeat()'],
  [ORCH, 199, 'Zyklus'],
  [ORCH, 204, 'async function runJob(job)'],
  [ORCH, 209, 'state.roleModes'],
  [ORCH, 219, 'state.dynamicRoles'],
  [ORCH, 827, '}'],
  [ORCH, 830, 'async function pump()'],
  [ORCH, 901, '// Die Lese-Fassade liegt in orchestrator/status.mjs'],
  [ORCH, 903, 'export function status()'],
  [ORCH, 907, 'export async function shutdown()'],
  ['factory/lib/orchestrator/status.mjs', 15, 'Nichts hier umsortieren'],
  ['factory/lib/orchestrator/status.mjs', 16, 'export function statusFor(state)'],
  ['factory/lib/orchestrator/status.mjs', 17, 'modelConfig()'],
  ['factory/lib/trace.mjs', 13, 'export async function trace('],
  ['factory/lib/job-queue.mjs', 23, 'export function configureJobQueue('],
  ['factory/lib/orchestrator/api.mjs', 21, 'export function configureApi('],
  ['factory/lib/patcher/apply.mjs', 157, 'export function verifyBundle('],
  ['factory/test/verify.mjs', 43, 'const EXPECTED = {'],
  ['factory/test/verify.mjs', 77, 'docker:'],
  ['factory/test/verify.mjs', 84, 'const SELF_EXPECTED'],
  ['factory/test/verify.mjs', 201, "'e2e'"],
]
const anchorFaults = []
for (const [rel, line, needle] of ANKER) {
  const ref = `${rel}:${line}`
  if (!fs.existsSync(abs(rel))) { anchorFaults.push(`${ref}: Datei fehlt`); continue }
  const text = lineAt(rel, line)
  if (!text) { anchorFaults.push(`${ref}: leer oder ausserhalb (${lineCount(rel)} Zeilen)`); continue }
  if (!text.includes(needle)) anchorFaults.push(`${ref}: erwartet "${needle}", dort steht "${text.slice(0, 60)}"`)
}
ok('docs.anchors', ANKER.length >= 30 && anchorFaults.length === 0,
  anchorFaults.slice(0, 4).join(' | ') || `${ANKER.length} Anker mit Sollinhalt`)

// --- 5. Jeder Anker im Dokument loest auf --------------------------------
// Zweiter Durchgang ohne Tabelle: jeder `pfad:zeile`-Anker im Text muss auf
// eine existierende Datei und eine existierende Zeile zeigen. Kurzformen
// (`:292`, `:80/:86/:87`) erben die Datei aus derselben Zeile.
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
const sweepFaults = []
let swept = 0
for (const row of doc.split('\n')) {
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
    if (!rel) { sweepFaults.push(`${text}: Datei "${current}" fehlt`); continue }
    const lines = numbers.split(/[/–-]/).map((part) => Number(part.replace(':', ''))).filter((n) => Number.isFinite(n))
    const total = lineCount(rel)
    if (!lines.length || lines.some((n) => n < 1 || n > total)) {
      sweepFaults.push(`${text}: Zeile ausserhalb von ${rel} (${total})`)
      continue
    }
    swept += 1
  }
}
ok('docs.anchor_sweep', swept >= 20 && sweepFaults.length === 0,
  sweepFaults.slice(0, 4).join(' | ') || `${swept} Anker im Text loesen auf`)

// --- 6. Trace-Dichte im runJob-Block ------------------------------------
// Die Zahl 25 haengt an den Grenzen 204–827. Aendert sich der Block, faellt
// hier auf, dass das Dokument die alte Grenze behauptet.
const runJob = source(ORCH).split('\n').slice(203, 827)
const traceCalls = runJob.filter((line) => /await trace\(/.test(line)).length
const claimTraces = doc.match(/(\d+)\s+`await trace/)
ok('docs.runjob_traces', Boolean(claimTraces) && Number(claimTraces[1]) === traceCalls,
  `Dokument ${claimTraces ? claimTraces[1] : 'ohne Angabe'}, runJob 204–827 ${traceCalls}`)

if (failed) {
  console.error(`Doku-Anker rot: ${failed} Pruefung(en). ${DOC} passt nicht mehr zum Baum.`)
  process.exit(1)
}
console.log(`Doku-Anker gruen: ${DOC} passt zum Baum (${modules.length} Module).`)
