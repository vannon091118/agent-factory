// Graph-Abnahme ohne Browser: der echte factory/ui/graph.js laeuft gegen einen
// Mini-DOM. Kein Nachbau der Logik, kein kopierter Quelltext: der bestehende
// Test-Loader mappt die Browser-Specifier /ui/*.js auf die echten Dateien.
//
// Warum das noetig ist: der Delegationsgraph haengt an status.jobs.parentId und
// an characters.js. Ohne diesen Lauf war die Aenderung nur durch einen
// Wegwerf-Shim belegt; ein gebrochener Import oder ein fehlendes Feld waere
// erst im Browser aufgefallen.
import { register } from 'node:module'

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

// --- Mini-DOM -------------------------------------------------------------
// graph.js nutzt genau zwei Elemente: die SVG-Flaeche und den Hinweistext.
const elements = {
  graph: { innerHTML: '', textContent: '' },
  'net-hint': { innerHTML: '', textContent: '' },
}
globalThis.document = { getElementById: (id) => elements[id] || null }
globalThis.window = { document: globalThis.document }

register(new URL('./ui-app-loader.mjs', import.meta.url))
const { renderGraph } = await import('../ui/graph.js')

const count = (text, needle) => String(text).split(needle).length - 1
const svg = () => elements.graph.innerHTML
const hint = () => elements['net-hint'].textContent
const agent = (id, role, extra = {}) => ({ id, role, owner: 'main', state: 'active', jobs: 1, tokens: 0, ...extra })
const job = (id, role, extra = {}) => ({ id, role, state: 'running', tokens: 0, ...extra })
const routing = { keys: [] }
const emptyBoard = { threads: [] }

// (a) Alte Statusantwort ohne parentId/provider darf den Graphen nicht toeten.
const legacy = {
  jobs: [job('j1', 'orchestrator'), job('j2', 'editor')],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor')],
}
const legacyView = {}
renderGraph(legacy, routing, emptyBoard, legacyView)
ok('graph.legacy_render', svg().length > 1000 && count(svg(), 'Delegation') === 0, `${svg().length} B`)
ok('graph.net_hint', hint().includes('rpm'), hint())

// (b) Delegation aus parentId: genau eine Kante fuer genau ein Paar.
const parented = {
  jobs: [job('j1', 'orchestrator'), job('j2', 'editor', { parentId: 'j1' })],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor')],
}
const viewB = {}
renderGraph(parented, routing, emptyBoard, viewB)
ok('graph.delegation_once', count(svg(), '<title>Delegation orchestrator → editor</title>') === 1,
  `${count(svg(), '<title>Delegation ')} Delegationskanten`)
ok('graph.delegation_dashed', svg().includes('stroke-dasharray="5 4"') && svg().includes('#c9b8ff'), 'eigene Strichart und Farbe')

// (c) Selbst-Delegation (gleiche Rolle) erzeugt keine Kante.
renderGraph({
  jobs: [job('j1', 'orchestrator'), job('j2', 'orchestrator', { parentId: 'j1' })],
  agents: [agent('a1', 'orchestrator')],
}, routing, emptyBoard, {})
ok('graph.self_delegation_skipped', count(svg(), 'Delegation') === 0)

// (d) Parent ausserhalb der Statusliste bleibt unsichtbar, statt geraten zu werden.
renderGraph({
  jobs: [job('j2', 'editor', { parentId: 'j-ausserhalb' })],
  agents: [agent('a2', 'editor')],
}, routing, emptyBoard, {})
ok('graph.unknown_parent_skipped', count(svg(), 'Delegation') === 0)

// (e) Zwei Instanzen derselben Rolle: getrennte Knoten, eine Rollen-Kante.
const doubled = {
  jobs: [job('j1', 'editor'), job('j2', 'editor'), job('j3', 'orchestrator', { parentId: 'j1' })],
  agents: [agent('a1', 'editor'), agent('a2', 'editor'), agent('a3', 'orchestrator')],
}
renderGraph(doubled, routing, emptyBoard, {})
ok('graph.instances_separate_nodes', count(svg(), 'data-agent="') === 3, `${count(svg(), 'data-agent="')} Knoten`)
ok('graph.instances_one_edge', count(svg(), '<title>Delegation editor → orchestrator</title>') === 1)

// (f) Rollen-Identitaet: orchestrator traegt KR (Kuro), nicht die ersten zwei Buchstaben.
ok('graph.glyph_orchestrator', svg().includes('>KR</text>') && !svg().includes('>OR</text>'), 'KR')
ok('graph.tooltip_name', svg().includes('orchestrator · Kuro'), 'Kuro im Tooltip, Rolle bleibt Label')

// (g) fetched ist ein eigener Ping-Zustand und faerbt die Forum-Kante.
const fetchedBoard = {
  threads: [{
    id: 't1',
    author: 'main',
    comments: [],
    pings: [{ role: 'orchestrator', state: 'fetched' }, { role: 'editor', state: 'fetched' }],
  }],
}
renderGraph({
  jobs: [job('j1', 'orchestrator'), job('j2', 'editor')],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor')],
}, routing, fetchedBoard, {})
ok('graph.fetched_color', svg().includes('color:#9fd4ff'), 'fetched-Kante #9fd4ff')

// (h) Unbekannter Ping-Zustand faellt auf done, nicht auf "offen".
renderGraph({
  jobs: [job('j1', 'orchestrator'), job('j2', 'editor')],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor')],
}, routing, {
  threads: [{ id: 't2', author: 'main', comments: [], pings: [{ role: 'editor', state: 'bogus' }] }],
}, {})
ok('graph.unknown_ping_done', svg().includes('r="3.2"') && !svg().includes('color:var(--warn)'), 'done-Punkt')

// (i) Signatur-Cache: gleicher Stand rendert nicht neu, geaenderte parentId schon.
const cacheView = {}
renderGraph(parented, routing, emptyBoard, cacheView)
elements.graph.innerHTML = 'SENTINEL'
renderGraph(parented, routing, emptyBoard, cacheView)
ok('graph.sig_cache_holds', svg() === 'SENTINEL', 'kein zweiter Render')
renderGraph({
  jobs: [job('j1', 'orchestrator'), job('j2', 'editor')],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor')],
}, routing, emptyBoard, cacheView)
ok('graph.sig_cache_invalidates', svg() !== 'SENTINEL' && count(svg(), 'Delegation') === 0, 'parentId-Aenderung rendert neu')

// (j) Rollennamen sind fremde Daten und werden escaped.
renderGraph({
  jobs: [job('j1', 'evil<script>')],
  agents: [agent('a1', 'evil<script>')],
}, routing, emptyBoard, {})
ok('graph.role_escaped', svg().includes('&lt;script&gt;') && !svg().includes('<script>'), 'kein rohes SVG')

if (failed) {
  console.log(`Graph-Pruefungen rot: ${failed} FAIL`)
  process.exitCode = 1
} else {
  console.log('Graph-Pruefungen gruen')
}
