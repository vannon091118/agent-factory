// Guard fuer den Orchestrator-Schnitt (11.12.2026). Drei Aussagen, die ein
// Refactoring sonst still kaputt macht: die Fassade haelt jeden Exportnamen,
// im Modulbaum gibt es keinen statischen Zyklus, und keine Datei und keine
// Funktion waechst ueber die vereinbarte Grenze.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const FACADE = 'factory/lib/orchestrator.mjs'
const DIR = 'factory/lib/orchestrator'
const FILE_LIMIT = 300
const FACADE_LIMIT = 120
const FUNCTION_LIMIT = 60

// Vor dem Schnitt gemessen, danach unveraendert: die Fassade exportiert genau
// diese 34 Namen. Kein Name darf verschwinden; ein neuer Name braucht eine
// bewusste Aenderung an dieser Liste.
const FROZEN_EXPORTS = [
  'agentsList', 'boardPost', 'boardState', 'cancelJob', 'closeThread', 'commentOnThread',
  'enqueue', 'enqueueBatch', 'extractContract', 'fetchThread', 'fitPromptText', 'heartbeatNow',
  'inboxNote', 'inboxRows', 'init', 'job', 'jobRunnableProblem', 'messageJob',
  'normalizeCheckedRoles', 'readThread', 'registerRole', 'releaseJob', 'removeRole',
  'retireAgent', 'rolesList', 'runTeamMeetingJob', 'runsList', 'scheduleSkillOutjob',
  'setRoleMode', 'shutdown', 'spawnAgent', 'status', 'threads', 'wakesManager',
]

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}
const abs = (rel) => path.join(root, rel)
const source = (rel) => fs.readFileSync(abs(rel), 'utf8')
const lineCount = (text) => (text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length)

const moduleFiles = []
const walk = (rel) => {
  for (const entry of fs.readdirSync(abs(rel), { withFileTypes: true })) {
    const next = `${rel}/${entry.name}`
    if (entry.isDirectory()) walk(next)
    else if (entry.name.endsWith('.mjs')) moduleFiles.push(next)
  }
}
walk(DIR)
moduleFiles.sort()

// (a) Die Fassade haelt ihre Namen. Geprueft wird das Modul selbst, nicht der
// Quelltext: nur so faellt ein geloeschter Export auf, auch wenn die Datei
// syntaktisch gruen ist.
const facade = await import(pathToFileURL(abs(FACADE)).href)
const actual = Object.keys(facade).sort()
const missing = FROZEN_EXPORTS.filter((name) => !actual.includes(name))
const extra = actual.filter((name) => !FROZEN_EXPORTS.includes(name))
ok('orchestrator.facade_exports',
  !missing.length && !extra.length,
  missing.length || extra.length
    ? `fehlt: ${missing.join(',') || 'keine'} · neu: ${extra.join(',') || 'keine'}`
    : `${actual.length} Namen`)

// (b) Kein Zyklus und keine tote Kante im Modulbaum. Dynamische Importe sind
// der ausdrueckliche Lazy-Bruch und zaehlen hier nicht als Kante.
const edges = new Map()
const dangling = []
for (const rel of [FACADE, ...moduleFiles]) {
  const text = source(rel)
  const targets = new Set()
  for (const match of text.matchAll(/\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]/g)) {
    const spec = match[1] || match[2]
    if (!spec.startsWith('.')) continue
    const target = path.resolve(path.dirname(abs(rel)), spec)
    if (fs.existsSync(target)) targets.add(path.relative(root, target))
    else dangling.push(`${rel} → ${spec}`)
  }
  edges.set(rel, [...targets])
}
const colour = new Map()
const cycles = []
const visit = (node, trail) => {
  colour.set(node, 1)
  for (const next of edges.get(node) || []) {
    if (!edges.has(next)) continue
    const state = colour.get(next) || 0
    if (state === 1) cycles.push([...trail, node, next].join(' → '))
    else if (state === 0) visit(next, [...trail, node])
  }
  colour.set(node, 2)
}
for (const node of edges.keys()) if (!colour.get(node)) visit(node, [])
ok('orchestrator.imports_resolve', !dangling.length, dangling.join(' · ') || `${edges.size} Knoten`)
ok('orchestrator.no_cycles', !cycles.length, cycles.join(' · ') || '0 statische Zyklen')

// (c) Die Grenze je Datei haelt das Modul klein. Die Fassade hat einen
// eigenen Deckel, weil sie sonst wieder zum Monolithen wird.
const overFile = [FACADE, ...moduleFiles]
  .map((rel) => ({ rel, lines: lineCount(source(rel)) }))
  .filter((entry) => entry.lines > (entry.rel === FACADE ? FACADE_LIMIT : FILE_LIMIT))
ok('orchestrator.file_limit', !overFile.length,
  overFile.map((entry) => `${entry.rel}=${entry.lines}`).join(' · ') || `${moduleFiles.length + 1} Dateien ≤ ${FILE_LIMIT} (Fassade ≤ ${FACADE_LIMIT})`)

// (d) Keine Funktion ueber 60 Zeilen. Gemessen wird von der Deklaration am
// Zeilenanfang bis zur ersten schliessenden Klammer ohne Einrueckung — das ist
// in diesen Dateien das Funktionsende, und es ist dieselbe Regel wie in der
// Architektur-Doku.
const longFunctions = []
for (const rel of [FACADE, ...moduleFiles]) {
  const lines = source(rel).split('\n')
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/.exec(lines[index])
    if (!match) continue
    let end = -1
    for (let probe = index + 1; probe < lines.length; probe += 1) {
      if (lines[probe].replace(/\r$/, '') === '}') { end = probe; break }
    }
    if (end === -1) { longFunctions.push(`${rel}:${index + 1} ${match[1]} ohne Blockende`); continue }
    const size = end - index + 1
    if (size > FUNCTION_LIMIT) longFunctions.push(`${rel}:${index + 1} ${match[1]}=${size}`)
  }
}
ok('orchestrator.function_limit', !longFunctions.length,
  longFunctions.join(' · ') || `keine Funktion > ${FUNCTION_LIMIT} Zeilen`)

// (e) Kein `export *` quer durch den Baum: die Fassade listet ihre Namen
// explizit, sonst waere (a) nur eine Momentaufnahme.
const stars = [FACADE, ...moduleFiles].filter((rel) => /^\s*export\s+\*/m.test(source(rel)))
ok('orchestrator.no_export_star', !stars.length, stars.join(' · ') || 'nur explizite Exporte')

// (f) Die Fassade enthaelt keinen Koerper. Ein `function` in ihr ist der
// Anfang des naechsten Monolithen.
const facadeBody = source(FACADE).split('\n').filter((line) => /^(?:export\s+)?(?:async\s+)?function\s/.test(line))
ok('orchestrator.facade_thin', !facadeBody.length, facadeBody.join(' · ') || `${lineCount(source(FACADE))} Zeilen`)

console.log(`PASS  orchestratorModule (${failed === 0 ? 'guards green' : `${failed} rot`})`)
if (failed) process.exit(1)
