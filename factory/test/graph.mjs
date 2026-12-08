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
  'smart-router-graph': { innerHTML: '', dataset: {} },
}
globalThis.document = { getElementById: (id) => elements[id] || null }
globalThis.window = { document: globalThis.document }

register(new URL('./ui-app-loader.mjs', import.meta.url))
const { renderGraph } = await import('../ui/graph.js')
const { buildSmartRouterScene } = await import('../ui/smart-router-scene.js')
const { renderSmartRouterGraph } = await import('../ui/panels.js')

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
// Das Portraet kommt aus dem Pool, der Name weiter aus der Seed-Identitaet.
ok('graph.glyph_orchestrator', svg().includes('>KR</text>') && !svg().includes('>OR</text>'), 'KR')
ok('graph.tooltip_name', svg().includes('orchestrator · Kuro'), 'Kuro im Tooltip, Rolle bleibt Label')
// Zwei Editor-Instanzen und ein Orchestrator: drei verschiedene Pool-Gesichter,
// und die Rollen tragen ihr eigenes (Editor -> Lhytaria, Orchestrator -> Shinon).
const portraitHrefs = [...svg().matchAll(/\/ui\/agent-([a-z0-9-]+)\.png/g)].map((match) => match[1])
// Drei Agenten plus Eigentuemerplatte: vier Bilder, vier verschiedene Gesichter.
ok('graph.portrait_pool', portraitHrefs.length === 4 && new Set(portraitHrefs).size === 4,
  `${portraitHrefs.length} Bilder, ${new Set(portraitHrefs).size} unique`)
ok('graph.portrait_role', portraitHrefs.includes('lhytaria') && portraitHrefs.includes('shinon'),
  'Rolle traegt ihr Gesicht')
ok('graph.owner_face', portraitHrefs.includes('vannon'), 'Eigentuemerplatte mit Vannon statt OWN-Glyphe')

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

renderGraph({
  jobs: [job('j1', 'orchestrator'), job('j2', 'editor')],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor')],
}, routing, emptyBoard, {})
ok('graph.no_role_badges',
  count(svg(), 'role-badge-icon') === 0 &&
  !svg().includes('points="0,-5 1.4,-1.4 5,0') &&
  !svg().includes('M -3.5 3.5 L 3 -3'),
  'keine gezeichneten Rollensiegel — Identität trägt der Ring, Zustand das Statuswort')

const openBoard = {
  threads: [{
    id: 't-open',
    author: 'main',
    comments: [],
    pings: [{ role: 'orchestrator', state: 'open' }, { role: 'editor', state: 'open' }],
  }],
}
renderGraph({
  jobs: [job('j1', 'orchestrator'), job('j2', 'editor')],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor')],
}, routing, openBoard, {})
ok('graph.open_message_envelope',
  count(svg(), 'class="forum-envelope"') === 1 &&
  svg().includes('Ungelesene Nachricht: orchestrator ↔ editor'),
  'offener Nachrichtenweg mit Briefsymbol')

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

// (k) Die Buehne zeigt zuerst, wer arbeitet — nicht, wer in der Registry
// zufaellig vorn steht.
renderGraph({
  running: 'j9',
  jobs: [job('j9', 'test-agent', { agentId: 'a9' }), job('j1', 'orchestrator')],
  agents: [agent('a1', 'orchestrator'), agent('a2', 'editor'), agent('a9', 'test-agent')],
}, routing, emptyBoard, {})
const order = [...svg().matchAll(/data-agent="([^"]+)"/g)].map((m) => m[1])
ok('graph.running_first', order[0] === 'a9', order.join(','))

// (l) Sprechblase: platziert gegen Platten, Daemon, Provider und die
// Schluesselspur, nicht gegen zwei x-Grenzen. Geprueft fuer alle sechs Slots.
const bubbleOf = (html) => {
  const group = String(html).match(/<g class="bubble">([\s\S]*?)<\/g>/)
  if (!group) return null
  const rect = group[1].match(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)"/)
  const path = group[1].match(/<path d="([^"]+)"/)
  if (!rect) return null
  const nums = path ? path[1].match(/-?\d+(?:\.\d+)?/g).map(Number) : []
  return { x: Number(rect[1]), y: Number(rect[2]), w: Number(rect[3]), h: Number(rect[4]), apex: [nums[4], nums[5]] }
}
const rectsOf = (html, cls) => [...String(html).matchAll(new RegExp('<rect class="' + cls + '"[^>]*x="([-\\d.]+)"[^>]*y="([-\\d.]+)"[^>]*width="([-\\d.]+)"[^>]*height="([-\\d.]+)"', 'g'))]
  .map((m) => ({ x: Number(m[1]), y: Number(m[2]), w: Number(m[3]), h: Number(m[4]) }))
const daemonRect = (html) => {
  const m = String(html).match(/<polygon class="core[^"]*" points="([^"]+)"/)
  if (!m) return null
  const nums = m[1].match(/-?\d+(?:\.\d+)?/g).map(Number)
  const xs = nums.filter((_, i) => i % 2 === 0)
  const ys = nums.filter((_, i) => i % 2 === 1)
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}
const hitsRect = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
const sixRoles = ['orchestrator', 'editor', 'thinker', 'atomizer', 'crosscheck', 'static-analyst']
const sixAgents = sixRoles.map((r, i) => agent('a' + i, r))
const bubbleFaults = []
for (const role of sixRoles) {
  renderGraph({ jobs: [job('j1', 'orchestrator')], agents: sixAgents }, routing,
    { threads: [{ id: 't-' + role, author: role, title: 'Kurze Frage zur Buehne', status: 'open', comments: [], pings: [] }] }, {})
  const b = bubbleOf(svg())
  if (!b) { bubbleFaults.push(role + ': keine Blase'); continue }
  for (const r of [...rectsOf(svg(), 'plate'), rectsOf(svg(), 'provider'), daemonRect(svg())].filter(Boolean)) {
    if (hitsRect(b, r)) bubbleFaults.push(role + ': Kollision ' + Math.round(b.x) + '/' + Math.round(b.y) + ' mit ' + Math.round(r.x) + '/' + Math.round(r.y))
  }
  const apex = b.apex
  const outside = apex[1] < b.y || apex[1] > b.y + b.h || apex[0] < b.x || apex[0] > b.x + b.w
  if (!outside) bubbleFaults.push(role + ': Schwanz in der Blase')
}
ok('graph.bubble_clear', bubbleFaults.length === 0, bubbleFaults.join(' | ') || '6 Slots kollisionsfrei')
renderGraph({ jobs: [job('j1', 'orchestrator')], agents: [agent('a1', 'orchestrator')] }, routing,
  { threads: [{ id: 't-main', author: 'main', title: 'Ich schreibe selbst', status: 'open', comments: [], pings: [] }] }, {})
ok('graph.bubble_not_for_main', !svg().includes('class="bubble"'), 'keine Blase fuer den Eigentuemer')

// (m) Live kommt aus state, nicht aus dem Contract-Ausgang in status.
renderGraph({ jobs: [{ ...job('j1', 'orchestrator'), status: 'invalid_contract' }], agents: [agent('a1', 'orchestrator')] }, routing, emptyBoard, {})
ok('graph.live_from_state', !hint().startsWith('kein Verkehr'), hint())

// (n) Ein laufender Job ohne aktive Instanz bekommt einen ehrlichen Knoten.
renderGraph({ running: 'j9', jobs: [job('j9', 'ghost-role', { agentId: 'ghost' })], agents: [agent('a1', 'orchestrator')] }, routing, emptyBoard, {})
ok('graph.running_without_instance', svg().includes('data-agent="role-ghost-role"'), 'synthetischer Knoten fuer die laufende Rolle')

// (o) Auch ohne status.running zeigt die Buehne die laufende Arbeit: ein
// Eigentuemer fuer Platte, Daemon, Handoff und Hinweis.
renderGraph({ jobs: [{ ...job('j1', 'orchestrator'), state: 'running' }], agents: [agent('a1', 'orchestrator')] }, routing, emptyBoard, {})
const arbeitet = (svg().match(/>arbeitet<\/text>/g) || []).length
ok('graph.word_from_state', arbeitet >= 2 && hint().startsWith('arbeitet'), 'arbeitet=' + arbeitet + ', hint=' + hint())

// (p) Ein gescheiterter Job ist Arbeit, aber keine laufende: exit 3 heisst
// gescheitert, nicht arbeitet.
renderGraph({ jobs: [{ ...job('j1', 'editor'), state: 'complete', exit: 3, finishedAt: new Date().toISOString() }], agents: [agent('a1', 'editor')] }, routing, emptyBoard, {})
ok('graph.failed_not_working', svg().includes('>gescheitert</text>') && !svg().includes('>arbeitet</text>'), 'exit 3 zeigt gescheitert, nicht arbeitet')

// (q) Eine ruhige Szene behaelt die bisherigen festen Slots.
const baselineView = {}
renderGraph({
  jobs: [job('j-single', 'orchestrator')],
  agents: [agent('a-base-1', 'orchestrator'), agent('a-base-2', 'editor')],
}, routing, emptyBoard, baselineView)
ok('graph.single_job_baseline_kept',
  baselineView.scene.posOf.get('a-base-1')?.x === 300 &&
  baselineView.scene.posOf.get('a-base-2')?.x === 470,
  'ruhige Ein-Auftrags-Szene bleibt im bekannten Raster')

// (r) Ketten werden in Steuerung, Ausfuehrung und Pruefung eingeordnet.
const hierarchyStatus = {
  jobs: [
    job('j-root', 'orchestrator', { state: 'complete', task: 'Koordination' }),
    job('j-child', 'editor', { state: 'running', parentId: 'j-root', task: 'Review UI Architektur' }),
  ],
  agents: [
    agent('h-orch', 'orchestrator'),
    agent('h-manager', 'department-manager'),
    agent('h-editor', 'editor'),
    agent('h-thinker', 'thinker'),
    agent('h-crosscheck', 'crosscheck'),
    agent('h-test', 'test-agent'),
  ],
}
const hierarchyView = {}
renderGraph(hierarchyStatus, routing, emptyBoard, hierarchyView)
const hierarchyPositions = hierarchyStatus.agents.map((node) => hierarchyView.scene.posOf.get(node.id))
ok('graph.dynamic_layout_tiers',
  hierarchyView.scene.nodeTiers.get('h-orch') === 1 &&
  hierarchyView.scene.nodeTiers.get('h-editor') === 2 &&
  hierarchyView.scene.nodeTiers.get('h-crosscheck') === 3 &&
  hierarchyPositions[0].x < hierarchyPositions[2].x &&
  hierarchyPositions[2].x < hierarchyPositions[4].x,
  'parentId-Kette ordnet die Rollenebenen')

// (s) Keine Namensschild- oder Portraetkollisionen bei sechs Agenten.
const overlaps = []
for (let i = 0; i < hierarchyPositions.length; i += 1) {
  for (let k = i + 1; k < hierarchyPositions.length; k += 1) {
    const a = hierarchyPositions[i], b = hierarchyPositions[k]
    if (Math.abs(a.x - b.x) < 158 && Math.abs(a.y - b.y) < 132) overlaps.push(i + '/' + k)
  }
}
ok('graph.dynamic_layout_no_collisions', overlaps.length === 0, overlaps.join(',') || '6 Knoten kollisionsfrei')

// (t) Hierarchiefuehrer und Delegations-Kurztext sind sichtbar, nicht nur berechnet.
ok('graph.tier_guides_visible',
  svg().includes('class="tier-guides"') &&
  svg().includes('STEUERUNG') && svg().includes('AUSFÜHRUNG') && svg().includes('PRÜFUNG'),
  'drei beschriftete Ebenen')
ok('graph.delegation_task_label',
  svg().includes('class="edge-tag deleg-task"') && svg().includes('Review UI Architektur'),
  'Aufgaben-Kurztext auf der Delegationskante')

// (u) Derselbe Status liefert dieselben Koordinaten — keine Poll-bedingten Spruenge.
const repeatView = {}
renderGraph(hierarchyStatus, routing, emptyBoard, repeatView)
const stablePositions = hierarchyStatus.agents.map((node) => repeatView.scene.posOf.get(node.id))
ok('graph.dynamic_layout_deterministic',
  hierarchyPositions.every((p, index) => p.x === stablePositions[index].x && p.y === stablePositions[index].y),
  'gleiche Eingabe, gleiche Positionen')


const smartRouting = {
  provider: 'nvidia', activeModel: 'nvidia/test-model', strategy: 'spread',
  keys: [{ key: 'nvidia#key#1', rpm: 31, tpm: 1200, inflight: 1, learnedLimit: 40, cooldownMs: 0, latency: 340, ok: 18, err: 1 }],
  providers: [{ id: 'nvidia', name: 'NVIDIA NIM', active: true, defaultModel: 'nvidia/test-model', models: [{ id: 'nvidia/test-model', weight: 1.5, free: false }] }],
  metrics: {
    routeRegret: { value: 0.08, samples: 12, level: 'ok' },
    contractRejectRate: { value: 0.02, samples: 12, level: 'ok' },
    contextLossRate: { value: 0.04, samples: 12, level: 'ok' },
  },
}
const smartScene = buildSmartRouterScene(
  smartRouting,
  { jobs: [job('route-job', 'editor', { task: 'Router Stage Integration' })], missions: { current: { goal: 'UI ergänzen' } } },
  [{ id: 12, type: 'routing.fallback', t: '2026-12-07T06:00:00.000Z', payload: { reason: 'rpm_limit', provider: 'nvidia' } }],
  { now: Date.parse('2026-12-07T06:00:01.000Z') },
)
ok('graph.smart_router_topology',
  smartScene.width === 980 && smartScene.height === 390 && smartScene.classifierNode?.id === 'classifier' &&
  smartScene.gateNode?.id === 'gate' && smartScene.providerNodes.length === 1 && smartScene.keyNodes.length === 1,
  'Classifier → Policy-Gate → Provider → Key')
ok('graph.smart_router_live_capacity',
  smartScene.totalRpm === 31 && smartScene.totalInflight === 1 && smartScene.providerNodes[0].active &&
  smartScene.keyNodes[0].rpm === 31, 'RPM- und Inflight-Werte')
ok('graph.smart_router_trace_event',
  smartScene.events.length === 1 && smartScene.events[0].type === 'routing.fallback' &&
  smartScene.events[0].msg.includes('rpm_limit'), 'Routing-Fallback aus dem Live-Event-Puffer')
const smartFallback = buildSmartRouterScene({}, {}, [], { now: 0 })
ok('graph.smart_router_empty_fallback',
  smartFallback.providerNodes.length === 1 && smartFallback.keyNodes.length === 0 &&
  smartFallback.gateNode.title === 'Policy-Gate', 'fehlende Strategy wird nicht erfunden')


elements['smart-router-graph'].dataset = {}
elements['smart-router-graph'].innerHTML = ''
renderSmartRouterGraph(
  smartRouting,
  { jobs: [job('route-job', 'editor', { task: 'Router Stage Integration' })], missions: { current: { goal: 'UI ergänzen' } } },
  {
    active: 'nvidia',
    providers: [{
      id: 'nvidia',
      name: '<NVIDIA>',
      defaultModel: 'nvidia/test-model',
      keyCount: 1,
      models: [{ id: 'nvidia/test-model', weight: 1.5, free: false }],
    }],
  },
  [{ id: 12, type: 'routing.fallback', t: '2026-12-07T06:00:00.000Z', payload: { reason: 'rpm_limit', provider: 'nvidia' } }],
)
const routerSvgMarkup = elements['smart-router-graph'].innerHTML
ok('graph.smart_router_svg_nodes',
  routerSvgMarkup.includes('AKTIVER PROVIDER') && (routerSvgMarkup.includes('KEY-SLOT') || routerSvgMarkup.includes('IN BENUTZUNG')) &&
  routerSvgMarkup.includes('31/40 rpm') && routerSvgMarkup.includes('POLICY-GATE'),
  'Provider, Key, Kapazität und Policy sichtbar')
ok('graph.smart_router_trace_strip',
  routerSvgMarkup.includes('LETZTES SIGNAL') && routerSvgMarkup.includes('routing.fallback') &&
  routerSvgMarkup.includes('rpm_limit'),
  'neuestes Routing-Ereignis sichtbar')
ok('graph.smart_router_dynamic_text_escaped',
  routerSvgMarkup.includes('&lt;NVIDIA&gt;') && !routerSvgMarkup.includes('<NVIDIA>'),
  'Provider-Metadaten bleiben HTML-sicher')

if (failed) {
  console.log(`Graph-Pruefungen rot: ${failed} FAIL`)
  process.exitCode = 1
} else {
  console.log('Graph-Pruefungen gruen')
}
