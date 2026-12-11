// Anker-Check fuer docs/ARCHITEKTUR.md. Das Dokument ist eine Landkarte mit
// Zeilenankern und Zahlen; jede Umsortierung im Code macht sie still falsch,
// und niemand liest 190 Zeilen gegen den Baum. Dieser Lauf misst beides: die
// Behauptungen im Dokument (Modulzahl, UI-Module, Einstiege, Zyklen, Groessen,
// Zeilenanker, Trace-Dichte) gegen den echten Baum. Rot heisst: Doku und Code
// widersprechen sich — nicht: Code kaputt.
//
// Laeuft als vorgeschalteter Doku-Check in `factory/test/verify.mjs`, zaehlt
// aber nicht in EXPECTED/SELF_EXPECTED; die feste Summe bleibt unberuehrt.
// Die kanonischen Doku-Regeln (Pflichtdokumente, Todo/Changelog-Trennung,
// README-Budget, Versionsmuster) prueft `factory/test/docs-kanon.mjs`.
// Eigenstaendig: `npm run test:docs`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const DOC = 'docs/ARCHITEKTUR.md'

let failed = 0
// Eine Pruefung, zwei Ausgaenge. Bei Rot werden ALLE Verletzungen gelistet:
// eine abgeschnittene Liste zwingt zum Blindflug beim Reparieren.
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
// Zeilen wie im Editor gezaehlt: ein abschliessender Zeilenumbruch macht keine
// zusaetzliche Zeile. Genau diese Zahl steht im Dokument.
const lineCount = (rel) => {
  const text = source(rel)
  const parts = text.split('\n').length
  return text.endsWith('\n') ? parts - 1 : parts
}
const lineAt = (rel, line) => (source(rel).split('\n')[line - 1] ?? '').trim()
const claim = (pattern) => {
  const match = doc.match(pattern)
  return match ? match.slice(1) : null
}

if (!fs.existsSync(abs(DOC))) {
  console.error(`FAIL  docs.exists — ${DOC} fehlt`)
  process.exit(1)
}
const doc = source(DOC)

// Pfade im Dokument sind relativ: mal ab Repo-Wurzel, mal ab `factory/`, mal
// ab `factory/lib/`. Diese Auflösung ist die einzige Stelle, die das rät — und
// sie rät nur gegen existierende Dateien, nie gegen Wunschdenken.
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

// --- 1. Modulzahl, UI-Module, Einstiege -----------------------------------
const modules = []
const walk = (dir) => {
  for (const entry of fs.readdirSync(abs(dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`
    if (entry.isDirectory()) walk(rel)
    else if (entry.name.endsWith('.mjs')) modules.push(rel)
  }
}
walk('factory/lib')

const uiModules = fs.readdirSync(abs('factory/ui'), { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
  .map((entry) => `factory/ui/${entry.name}`)
  .sort()

const entries = fs.readdirSync(abs('factory'), { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith('.mjs'))
  .map((entry) => `factory/${entry.name}`)
  .sort()

const moduleClaim = claim(/(\d+)\s+Module unter `factory\/lib\/\*\*`/)
report('docs.module_count',
  !moduleClaim || Number(moduleClaim[0]) !== modules.length
    ? [`Dokument ${moduleClaim ? moduleClaim[0] : 'ohne Angabe'}, Baum ${modules.length} Module`]
    : [],
  `${modules.length} Module`)

const uiClaim = claim(/(\d+)\s+UI-Module unter `factory\/ui\/\*\.js`/)
report('docs.ui_modules',
  !uiClaim || Number(uiClaim[0]) !== uiModules.length
    ? [`Dokument ${uiClaim ? uiClaim[0] : 'ohne Angabe'}, Baum ${uiModules.length} UI-Module`]
    : [],
  `${uiModules.length} UI-Module`)

const entryClaim = claim(/(\d+)\s+ausf(?:ü|ue)hrbare\s+Einstiege unter `factory\/\*\.mjs`/)
report('docs.entries',
  !entryClaim || Number(entryClaim[0]) !== entries.length
    ? [`Dokument ${entryClaim ? entryClaim[0] : 'ohne Angabe'}, Baum ${entries.length} Einstiege (${entries.join(', ')})`]
    : [],
  `${entries.length} Einstiege: ${entries.map((rel) => path.basename(rel)).join(', ')}`)

// --- 2. Importgraph: tote Kanten, Zyklen, Lazy-Kanten --------------------
// Zwei Sorten Kante, zwei Sorten Aussage. STATISCH wird beim Laden gezogen:
// `from './…'` (auch `export … from`), `import './…'`. DYNAMISCH ist
// `import('./…')` im Funktionsrumpf — der bewusste Lazy-Bruch gegen den
// statischen Zyklus. Der erste Anlauf las nur `from '…'` und war damit blind
// für die Nebenwirkungs-Importe, mit denen man einen Zyklus am unauffälligsten
// baut.
const isComment = (text, index) => /^(\/\/|\*|\/\*)/.test(text.slice(0, index).split('\n').pop().trim())
const edges = new Map()
const dangling = []
const dynamicEdges = []
for (const rel of modules) {
  const text = source(rel)
  const targets = []
  for (const match of text.matchAll(/\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]/g)) {
    const spec = match[1] || match[2]
    if (!spec.startsWith('.') || isComment(text, match.index)) continue
    const target = path.resolve(path.dirname(abs(rel)), spec)
    if (fs.existsSync(target)) targets.push(target)
    else dangling.push(`${rel} → ${spec}`)
  }
  edges.set(abs(rel), targets)
  for (const match of text.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    if (!match[1].startsWith('.')) continue
    dynamicEdges.push(`${rel} → ${match[1]}`)
  }
}
report('docs.imports_resolve', dangling, `${modules.length} Module, keine toten Importe`)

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
const cycleClaim = claim(/(\d+)\s+\*{0,2}Zyklen\*{0,2}\s+über\s+(\d+)\s+Knoten/)
const cycleFaults = [...cycles]
if (!cycleClaim) cycleFaults.push('Dokument nennt keine Zykluszahl ("N Zyklen über M Knoten")')
else if (Number(cycleClaim[0]) !== cycles.length || Number(cycleClaim[1]) !== modules.length) {
  cycleFaults.push(`Dokument ${cycleClaim[0]} Zyklen / ${cycleClaim[1]} Knoten, Baum ${cycles.length} Zyklen / ${modules.length} Knoten`)
}
report('docs.import_cycles', cycleFaults, `${modules.length} Knoten, 0 statische Zyklen`)

// Lazy-Kanten werden gezaehlt, nicht weggeredet. Waechst ihre Zahl, muss das
// Dokument nachziehen — sonst behauptet es wieder eine rein statische Welt.
const dynamicClaim = claim(/(\d+)\s+dynamische\s+`import/)
report('docs.dynamic_imports',
  !dynamicClaim || Number(dynamicClaim[0]) !== dynamicEdges.length
    ? [`Dokument ${dynamicClaim ? dynamicClaim[0] : 'ohne Angabe'}, Baum ${dynamicEdges.length} dynamische Kanten`, ...dynamicEdges]
    : [],
  `${dynamicEdges.length} dynamische Lazy-Kanten`)

// Kantenzahl der schwersten Knoten: die Prosa nennt Zielzahlen, und ohne
// Assertion ist das ein Gedaechtnisprotokoll. Gezaehlt werden eindeutige
// relative Ziele, die im Baum existieren — dieselbe Regel wie im Graph oben.
const staticTargets = (rel) => new Set(
  [...source(rel).matchAll(/\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]/g)]
    .map((match) => match[1] || match[2])
    .filter((spec) => spec.startsWith('.'))
    .map((spec) => path.resolve(path.dirname(abs(rel)), spec))
    .filter((target) => fs.existsSync(target)),
).size
const edgeClaim = claim(/`orchestrator\.mjs`\s*→\s*(\d+)\s*Ziele/)
const edgeActual = staticTargets('factory/lib/orchestrator.mjs')
report('docs.orchestrator_edges',
  !edgeClaim || Number(edgeClaim[0]) !== edgeActual
    ? [`Dokument ${edgeClaim ? edgeClaim[0] : 'ohne Angabe'}, Baum ${edgeActual} Ziele`]
    : [],
  `${edgeActual} statische Ziele in orchestrator.mjs`)

// --- 3. Groessenangaben ---------------------------------------------------
// (a) Einstiegstabelle: die einzige Tabellenform | `pfad` | zahl | ...
const sizeClaims = [...doc.matchAll(/^\|\s*`([^`|]+\.(?:mjs|js))`\s*\|\s*(\d+)\s*\|/gm)]
  .map((match) => ({ rel: match[1], want: Number(match[2]) }))
const sizeFaults = sizeClaims
  .filter((entry) => !fs.existsSync(abs(entry.rel)) || lineCount(entry.rel) !== entry.want)
  .map((entry) => `${entry.rel}: Dokument ${entry.want}, Baum ${fs.existsSync(abs(entry.rel)) ? lineCount(entry.rel) : 'Datei fehlt'}`)
report('docs.sizes', sizeClaims.length >= 3 ? sizeFaults : ['Einstiegstabelle nicht gefunden'], `${sizeClaims.length} Groessenangaben`)

// (b) Release-Zeile: `pfad` + `pfad/{a,b,c,d,e}.mjs` + "345 + 296/173/90/101/31 Zeilen".
// Die Zahlen haengen an der Reihenfolge des Dokumenttexts; wer sie umsortiert,
// bekommt hier Rot, nicht eine still falsche Landkarte.
const releaseFaults = []
const releaseRow = doc.split('\n').find((row) => /\d+\s*\+\s*[\d/]+\s+Zeilen/.test(row) && /\{/.test(row))
if (!releaseRow) {
  releaseFaults.push('Release-Zeile mit "N + a/b/c Zeilen" fehlt im Dokument')
} else {
  const plain = [...releaseRow.matchAll(/`([^`{}]+\.mjs)`/g)].map((match) => match[1])
  const braced = /`([^`{]+)\{([^}]+)\}\.mjs`/.exec(releaseRow)
  const counts = /(\d+)\s*\+\s*([\d/]+)\s+Zeilen/.exec(releaseRow)
  const names = braced ? braced[2].split(',').map((name) => `${braced[1]}${name.trim()}.mjs`) : []
  const paths = [...plain.slice(0, plain.length ? 1 : 0), ...names]
  const nums = counts ? [Number(counts[1]), ...counts[2].split('/').map(Number)] : []
  if (paths.length !== nums.length) {
    releaseFaults.push(`Dokument nennt ${paths.length} Pfade (${paths.join(', ')}) zu ${nums.length} Zahlen`)
  } else {
    for (let i = 0; i < paths.length; i += 1) {
      const rel = resolveRef(paths[i])
      if (!rel) { releaseFaults.push(`${paths[i]}: Datei fehlt`); continue }
      const actual = lineCount(rel)
      if (actual !== nums[i]) releaseFaults.push(`${paths[i]}: Dokument ${nums[i]}, Baum ${actual}`)
    }
  }
}
report('docs.release_sizes', releaseFaults, 'Release-Groessen stimmen (394 + 337/173/100/138/31)')

// (c) Prosa-Groessen: Zeilen mit genau einem Pfad und genau einer
// "N Zeilen"-Angabe. Mehrdeutige Zeilen (mehrere Pfade oder Zahlen) bleiben
// draussen — geraten wird nicht; die Release-Zeile hat ihre eigene Pruefung.
const proseFaults = []
let proseChecked = 0
for (const row of doc.split('\n')) {
  if (row === releaseRow) continue
  const paths = [...row.matchAll(/`([^`{}]+\.(?:mjs|js))`/g)].map((match) => match[1])
  const sizes = [...row.matchAll(/(\d+)\s+Zeilen/g)].map((match) => Number(match[1]))
  if (paths.length !== 1 || sizes.length !== 1) continue
  const rel = resolveRef(paths[0])
  if (!rel) { proseFaults.push(`${paths[0]}: Datei fehlt`); continue }
  proseChecked += 1
  const actual = lineCount(rel)
  if (actual !== sizes[0]) proseFaults.push(`${paths[0]}: Dokument ${sizes[0]} Zeilen, Baum ${actual}`)
}
report('docs.size_prose', proseFaults, `${proseChecked} Prosa-Groessenangaben`)

// (d) Der Monolith: "920 Zeilen, aufgeteilt in vier Bloecke" — die Zeile
// nennt keinen Pfad, also braucht sie ihre eigene Behauptung.
const monolithClaim = claim(/(\d+) Zeilen, aufgeteilt in/)
report('docs.orchestrator_size',
  !monolithClaim || Number(monolithClaim[0]) !== lineCount('factory/lib/orchestrator.mjs')
    ? [`Dokument ${monolithClaim ? monolithClaim[0] : 'ohne Angabe'}, Baum ${lineCount('factory/lib/orchestrator.mjs')} Zeilen`]
    : [],
  `${lineCount('factory/lib/orchestrator.mjs')} Zeilen orchestrator.mjs`)

// (e) Blocktabelle: "init() | 77–152" ist eine Behauptung ueber Code, kein
// Gedaechtnisprotokoll. Geprueft wird die Startzeile (Deklaration), die
// Endzeile (schliessende Klammer) und die Zeilenzahl der Blocktabelle gegen die
// Anzahl, die der Satz darueber nennt.
const blockFaults = []
let blocksChecked = 0
for (const row of doc.split('\n')) {
  const match = /^\|\s*`([A-Za-z]+)\([^)]*\)`\s*\|\s*(\d+)[–-](\d+)\s*\|/.exec(row)
  if (!match) continue
  const [, name, startRaw, endRaw] = match
  const start = Number(startRaw)
  const end = Number(endRaw)
  const rel = 'factory/lib/orchestrator.mjs'
  const startLine = lineAt(rel, start)
  const endLine = lineAt(rel, end)
  if (!new RegExp(`function ${name}\\s*\\(`).test(startLine)) {
    blockFaults.push(`${rel}:${start}: erwartet Deklaration von ${name}(), dort steht "${startLine.slice(0, 50)}"`)
  }
  if (endLine !== '}') {
    blockFaults.push(`${rel}:${end}: Blockende erwartet "}", dort steht "${endLine.slice(0, 50)}"`)
  }
  // Ein "}" irgendwo reicht nicht: die Endzeile muss die erste schliessende
  // Klammer nach der Deklaration sein. Vorher landete die Tabelle auf dem
  // Ende einer spaeteren Funktion und war trotzdem gruen.
  // Unbeschnitten vergleichen: eingerueckte "}" schliessen innere Bloecke und
  // sind kein Funktionsende.
  // CRLF abschneiden, aber nicht einruecken: ein `\r` am Zeilenende ist kein
  // Inhalt. Ohne das meldet jeder Block auf einem Windows-Checkout
  // (`core.autocrlf=true`) "kein `}`", obwohl das Dokument stimmt.
  const rawLines = source(rel).split('\n')
  let firstClose = null
  for (let probe = start; probe <= rawLines.length; probe += 1) {
    if (rawLines[probe - 1].replace(/\r$/, '') === '}') { firstClose = probe; break }
  }
  if (firstClose !== end) {
    blockFaults.push(`${rel}:${end}: erstes "}" nach ${start} ist Zeile ${firstClose}, nicht ${end}`)
  }
  blocksChecked += 1
}
const blockCountClaim = claim(/(\d+)\s+Blöcke/)
if (!blockCountClaim || Number(blockCountClaim[0]) !== blocksChecked) {
  blockFaults.push(`Dokument ${blockCountClaim ? blockCountClaim[0] : 'ohne Angabe'} Bloecke, Tabelle hat ${blocksChecked}`)
}
report('docs.orchestrator_blocks', blocksChecked >= 4 ? blockFaults : [...blockFaults, 'Blocktabelle nicht gefunden'], `${blocksChecked} Bloecke mit Start, Ende und Anzahl`)

// --- 4. Anker mit Sollinhalt --------------------------------------------
// Die tragenden Anker des Dokuments. Der Sollinhalt ist die halbe Miete: eine
// Zeile, die es noch gibt, aber inzwischen etwas anderes enthaelt, ist keine
// gueltige Referenz.
const ORCH = 'factory/lib/orchestrator.mjs'
const SERVER = 'factory/server.mjs'
// Seit der Modularisierung (07.12.2026) liegen die Routen nicht mehr in
// `server.mjs` (152 Zeilen Einstieg), sondern in `factory/server/routes/*`.
const SRV_STATIC = 'factory/server/static.mjs'
const SRV_SYSTEM = 'factory/server/routes/system.mjs'
const SRV_AGENTS = 'factory/server/routes/agents.mjs'
const SRV_FLOW = 'factory/server/routes/flow.mjs'
const ROUTER = 'factory/lib/router.mjs'
// Seit dem 10.12. liegt die Fensterrechnung in einem eigenen Modul: Freigabe,
// Wartezeit und Deckel bekommen den Zeitpunkt uebergeben und lesen keine Uhr.
const WINDOW = 'factory/lib/routing/window.mjs'
const ANKER = [
  // Seit dem 09.12. eine Regel statt einer Leseliste: jede /api/*-Route
  // verlangt den Token, frei sind nur Health und der OAuth-Callback.
  [SERVER, 62, 'requireToken'],
  [SRV_STATIC, 52, '/^([a-z0-9-]+)\\.(js|css|html|jpg|jpeg|png|webp|svg|woff2)$/'],
  [SRV_SYSTEM, 27, "route === '/api/health'"],
  [SRV_SYSTEM, 38, "route === '/api/runs'"],
  [SRV_SYSTEM, 43, "route === '/api/status'"],
  [SRV_SYSTEM, 52, "route === '/api/workspaces'"],
  [SRV_AGENTS, 21, "route === '/api/agents' && req.method === 'GET'"],
  [SRV_AGENTS, 26, "route === '/api/agents' && req.method === 'POST'"],
  // 460 statt 426: die Eskalations-Routen (GET/Schliessen) stehen davor.
  [SRV_FLOW, 460, "route === '/api/patches'"],
  [SRV_SYSTEM, 65, "route === '/api/routing'"],
  [SRV_SYSTEM, 70, "route === '/api/model-scores'"],
  // +19 Zeilen: die Capability-Route uebersetzt typisierte Fehler (502/409/400)
  // statt 500, der Zustandsblock wuchs entsprechend.
  [SRV_SYSTEM, 104, "route === '/api/capabilities'"],
  [SRV_SYSTEM, 117, "route === '/api/sessions'"],
  // Zeilennummern nach dem 09.12.2026 (+1 durch den `config`-Import,
  // +401-Sperre). Die Nummern sind der Sollinhalt, nicht die Wahrheit selbst:
  // wer router.mjs umsortiert, zieht diese Tabelle mit.
  [WINDOW, 6, 'export const DEFAULT_WINDOW_MS'],
  [WINDOW, 19, 'export function resolveWindowMs'],
  [WINDOW, 41, 'export function keyFreeAt'],
  [WINDOW, 56, 'export function waitFrom'],
  [WINDOW, 65, 'export function rpmPlan'],
  [ROUTER, 29, 'const WINDOW_MS = resolveWindowMs()'],
  [ROUTER, 38, 'function tpmFreeAt'],
  [ROUTER, 77, 'export function rpmLimitFor'],
  [ROUTER, 99, 'export function providerCapacity'],
  [ROUTER, 153, 'export async function pickKey'],
  [ROUTER, 230, 'export async function observe'],
  [ORCH, 55, 'configureJobQueue({'],
  [ORCH, 57, 'const state = {'],
  [ORCH, 58, 'contractSchema:'],
  [ORCH, 60, 'dynamicRoles:'],
  [ORCH, 61, 'roleModes:'],
  [ORCH, 89, 'configureManager({'],
  [ORCH, 92, 'configureRoleMode(state)'],
  [ORCH, 93, 'configureApi(state)'],
  [ORCH, 95, 'export async function init()'],
  [ORCH, 100, 'state.contractSchema'],
  [ORCH, 102, 'state.roleModes'],
  [ORCH, 103, 'state.dynamicRoles'],
  [ORCH, 216, 'Denker/Atomizer'],
  [ORCH, 217, 'function heartbeat()'],
  [ORCH, 54, 'Zyklus'],
  [ORCH, 267, 'async function runJob(job)'],
  [ORCH, 102, 'state.roleModes'],
  [ORCH, 103, 'state.dynamicRoles'],
  [ORCH, 9, '} from \'./store.mjs\''],
  // +9 Zeilen: der Contract prueft seit dem 10.12. blockierte Schreibaufrufe
  // (`blockedWritesOf`), damit ein Job nicht "complete" meldet, was nie
  // geschrieben wurde.
  [ORCH, 1538, 'async function pump()'],
  [ORCH, 1729, '// Die Lese-Fassade liegt in orchestrator/status.mjs'],
  [ORCH, 1731, "export function status(sessionId = '')"],
  [ORCH, 1735, 'export async function shutdown()'],
  ['factory/lib/orchestrator/status.mjs', 15, 'Nichts hier umsortieren'],
  ['factory/lib/orchestrator/status.mjs', 16, "export function statusFor(state, sessionId = '')"],
  ['factory/lib/orchestrator/status.mjs', 17, 'modelConfig()'],
  ['factory/lib/trace.mjs', 31, 'export async function trace('],
  ['factory/lib/job-queue.mjs', 24, 'export function configureJobQueue('],
  ['factory/lib/orchestrator/api.mjs', 27, 'export function configureApi('],
  ['factory/lib/patcher/apply.mjs', 14, 'export function applyBundle('],
  ['factory/lib/patcher/apply.mjs', 160, 'export function verifyBundle('],
  // suites.mjs wird ueber Inhaltsmarker verankert, nicht ueber Zeilennummern:
  // ein Marker muss genau einmal vorkommen. Umsortieren, Einruecken oder ein
  // mehrzeiliger Eintrag darf die Doku damit nicht mehr rot machen; ein
  // umbenannter oder entfernter Marker muss es.
  ['factory/test/suites.mjs', null, 'export const EXPECTED = {'],
  ['factory/test/suites.mjs', null, 'docker: 8,'],
  ['factory/test/suites.mjs', null, 'export const SELF_EXPECTED'],
  ['factory/test/suites.mjs', null, "{ key: 'e2e', script: 'e2e.mjs'"],
]
const isIdent = (ch) => ch !== undefined && /[A-Za-z0-9_$]/.test(ch)
// Ein Marker zaehlt nur an einer Bezeichnergrenze. Sonst ueberlebt er als
// Praefix einer Umbenennung: `SELF_EXPECTED` steckt auch in
// `SELF_EXPECTED_RENAMED`, und die Doku bliebe gruen, obwohl der Anker weg ist.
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
const anchorFaults = []
let markerCount = 0
for (const [rel, line, needle] of ANKER) {
  if (!fs.existsSync(abs(rel))) { anchorFaults.push(`${rel}:${line ?? '?'}: Datei fehlt`); continue }
  if (line === null) {
    // Inhaltsmarker: kein Zeilenbezug, genau eine Fundstelle an einer
    // Bezeichnergrenze im ganzen File.
    let hits = 0
    for (const text of fs.readFileSync(abs(rel), 'utf8').split('\n')) hits += markerHits(text, needle)
    if (hits !== 1) {
      anchorFaults.push(`${rel} (Marker "${needle}"): erwartet genau 1 Treffer an einer Bezeichnergrenze, gefunden ${hits}`)
      continue
    }
    markerCount += 1
    continue
  }
  const ref = `${rel}:${line}`
  const text = lineAt(rel, line)
  if (!text) { anchorFaults.push(`${ref}: leer oder ausserhalb (${lineCount(rel)} Zeilen)`); continue }
  if (!text.includes(needle)) anchorFaults.push(`${ref}: erwartet "${needle}", dort steht "${text.slice(0, 60)}"`)
}
report('docs.anchors', ANKER.length >= 30 ? anchorFaults : ['Ankertabelle zu klein'], `${ANKER.length} Anker mit Sollinhalt (${markerCount} davon Inhaltsmarker ohne Zeilenbezug)`)

// --- 5. Jeder Anker im Dokument loest auf --------------------------------
// Zweiter Durchgang ohne Tabelle: jeder `pfad:zeile`-Anker im Text muss auf
// eine existierende Datei und eine existierende Zeile zeigen. Kurzformen
// (`:292`, `:80/:86/:87`) erben die Datei aus derselben Zeile.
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
report('docs.anchor_sweep', swept >= 20 ? sweepFaults : [...sweepFaults, 'zu wenige Anker gefunden'], `${swept} Anker im Text loesen auf`)

// --- 6. Trace-Dichte im runJob-Block ------------------------------------
// Die Grenzen kommen aus der Blocktabelle im Dokument, nicht aus einer
// zweiten Konstanten im Check. Eine Grenze an zwei Stellen ist genau der
// Fehler, den dieses Skript verhindern soll.
const runJobRow = /^\|\s*`runJob\([^)]*\)`\s*\|\s*(\d+)[–-](\d+)\s*\|/m.exec(doc)
const runJobStart = runJobRow ? Number(runJobRow[1]) : 0
const runJobEnd = runJobRow ? Number(runJobRow[2]) : 0
const runJob = runJobRow ? source(ORCH).split('\n').slice(runJobStart - 1, runJobEnd) : []
const traceCalls = runJob.filter((line) => /await trace\(/.test(line)).length
const traceClaim = claim(/(\d+)\s+`await trace/)
report('docs.runjob_traces',
  !runJobRow
    ? ['Blocktabelle ohne runJob-Zeile']
    : !traceClaim || Number(traceClaim[0]) !== traceCalls
      ? [`Dokument ${traceClaim ? traceClaim[0] : 'ohne Angabe'}, runJob ${runJobStart}–${runJobEnd}: ${traceCalls}`]
      : [],
  `${traceCalls} Trace-Aufrufe in runJob ${runJobStart}–${runJobEnd}`)

if (failed) {
  console.error(`Doku-Anker rot: ${failed} Pruefung(en). ${DOC} passt nicht mehr zum Baum.`)
  process.exit(1)
}
console.log(`Doku-Anker gruen: ${DOC} passt zum Baum (${modules.length} Module, ${uiModules.length} UI-Module, ${entries.length} Einstiege).`)
