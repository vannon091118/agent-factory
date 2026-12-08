// Vorschau-Labor. Reine Anzeige: liest das Manifest und die PNGs, schreibt
// nichts, sendet nichts, kennt keinen Daemon. Kein SVG — dieselbe Regel, die
// im Leitstand die gezeichneten Rollensiegel ersetzt hat.
import {
  AGENT_ASSETS,
  AGENT_STATES,
  AGENT_ANIMATIONS,
  stateById,
  stateSrc,
  sheetSrc,
  frameRect,
} from './manifest.js'
import {
  POOL, ROLE_PORTRAIT, CORE, PORTRAIT_MARKS, assignPortraits, accentFor,
} from '../../factory/ui/cast.js'

const CORE_BY_ID = new Map(CORE.map((entry) => [entry.id, entry]))
const ROLE_BY_ID = new Map(Object.entries(ROLE_PORTRAIT).map(([role, id]) => [id, role]))
const poolLabel = (id) => CORE_BY_ID.get(id)?.perspective
  || (id === 'runner' ? 'Reserve' : ROLE_BY_ID.get(id) || id)
const poolRole = (id) => CORE_BY_ID.get(id)?.role || ROLE_BY_ID.get(id) || ''
const poolFace = (id) => '../../factory/ui/agent-' + id + '-cut.png'
const roomSrc = (id) => '../../factory/ui/room-' + id + '.png'
const cutSrc = (agentId, state) => '../../factory/ui/state-' + agentId + '-' + state + '-cut.png'

// Ein Büro, sechs Situationen. Die Geometrie ist über alle sechs gleich; nur
// Licht, Wetter und Requisiten ändern sich. Deshalb funktioniert die gefederte
// Maske als Übergang und nicht als Kachelwechsel.
const ROOMS = Object.freeze([
  { id: 'morning', label: 'Morgen' },
  { id: 'midday', label: 'Mittag' },
  { id: 'dusk', label: 'Dämmerung' },
  { id: 'night', label: 'Nacht' },
  { id: 'storm', label: 'Sturm' },
  { id: 'deepnight', label: 'Nachtschicht' },
])

// Requisiten liegen als eigene PNG mit Alpha vor der Raumebene und werden
// einzeln bewegt. Keine Requisite ist in den Hintergrund eingebacken, wenn sie
// sich bewegen soll.
const PROPS = Object.freeze([
  { id: 'pendant', cls: 'is-pendant', alt: 'Hängelampe' },
  { id: 'fern', cls: 'is-fern', alt: 'Farn im Topf' },
  { id: 'papers', cls: 'is-papers', alt: 'Papierstapel' },
  { id: 'mug', cls: 'is-mug', alt: 'Becher' },
  { id: 'toolbox', cls: 'is-toolbox', alt: 'Werkzeugkasten' },
])

// Fünf Kernfiguren auf der Bühne. x in Prozent, h als Anteil der Bühnenhöhe,
// y negativ heißt: der Beschnitt liegt unter dem Bildrand, damit keine
// Brustkante im Raum schwebt.
const ROOM_CAST = Object.freeze([
  { id: 'shinon', x: '14%', h: '46%', y: '-7%' },
  { id: 'vannon', x: '33%', h: '50%', y: '-9%' },
  { id: 'lhytaria', x: '51%', h: '45%', y: '-6%' },
  { id: 'lillith', x: '69%', h: '47%', y: '-8%' },
  { id: 'jenova', x: '87%', h: '44%', y: '-5%' },
])

const NO_MOTION = false
const SVG_NS = null

const $ = (selector) => document.querySelector(selector)
const el = (tag, className, text) => {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

const sheetAnimations = AGENT_ANIMATIONS.filter((animation) => animation.kind === 'sheet')
const cssAnimations = AGENT_ANIMATIONS.filter((animation) => animation.kind === 'css')
const cyclingOrder = AGENT_STATES.map((state) => state.id)

const nodeState = new Map(AGENT_ASSETS.agents.map((agent) => [agent.id, 'idle']))
let globalState = 'idle'
let nodeSize = 60
let cycleTimer = null

// --- Kopf ---------------------------------------------------------------
function renderFacts() {
  const facts = [
    `${AGENT_ASSETS.agents.length} Perspektiven`,
    `${POOL.length} Porträts im Pool`,
    `${POOL.length * 3} Merkmale, drei je Gesicht`,
    `${AGENT_STATES.length} Zustände`,
    `${AGENT_ASSETS.agents.length * AGENT_STATES.length} Zustandsbilder`,
    `${AGENT_ASSETS.agents.length} Zustandstafeln`,
    `${AGENT_ASSETS.agents.length} Animations-Sheets`,
    `${AGENT_ANIMATIONS.length} Bewegungspläne`,
    `Stand ${AGENT_ASSETS.generated}`,
  ]
  const host = $('#facts')
  host.replaceChildren(...facts.map((text) => el('li', '', text)))
  $('#footmeta').textContent = `Version ${AGENT_ASSETS.version} · ${AGENT_ASSETS.statePx} px · Quelle: ${AGENT_ASSETS.source}`
}

// --- 1 · Zustände -------------------------------------------------------
function renderStateBar() {
  const host = $('#state-bar')
  const buttons = AGENT_STATES.map((state) => {
    const button = el('button', 'state-chip' + (state.id === globalState ? ' on' : ''))
    button.type = 'button'
    button.style.color = state.hex
    button.setAttribute('aria-pressed', String(state.id === globalState))
    button.append(el('i'), el('span', '', `${state.label} · ${state.health}`))
    button.addEventListener('click', () => applyGlobalState(state.id))
    return button
  })
  host.replaceChildren(...buttons)
}

function renderMatrix() {
  const host = $('#matrix')
  const parts = []
  for (const agent of AGENT_ASSETS.agents) {
    const who = el('div', 'mx-who')
    who.style.setProperty('--who', agent.accent)
    who.append(el('b', '', agent.name), el('span', '', agent.perspective))
    parts.push(who)
    for (const state of AGENT_STATES) {
      const cell = el('button', 'mx-cell' + (state.id === globalState ? ' on' : ''))
      cell.type = 'button'
      cell.style.setProperty('--state', state.hex)
      cell.setAttribute('aria-pressed', String(state.id === globalState))
      cell.title = `${agent.name} · ${state.label} · ${state.note}`
      const img = el('img')
      img.src = stateSrc(agent.id, state.id)
      img.alt = `${agent.name}, Zustand ${state.label}`
      img.width = 256
      img.height = 256
      img.loading = 'lazy'
      img.decoding = 'async'
      const meta = el('div', 'mx-meta')
      meta.append(el('b', '', state.label), el('span', '', state.health))
      cell.append(img, meta)
      cell.addEventListener('click', () => applyGlobalState(state.id))
      parts.push(cell)
    }
  }
  host.replaceChildren(...parts)
}

// --- 2 · Bühne ----------------------------------------------------------
function renderStage() {
  const host = $('#stage')
  const nodes = AGENT_ASSETS.agents.map((agent) => {
    const state = stateById(nodeState.get(agent.id))
    const node = el('button', `node w${nodeSize} is-${state.id} is-anim`)
    node.type = 'button'
    node.dataset.agent = agent.id
    node.style.setProperty('--accent', agent.accent)
    node.style.setProperty('--state', state.hex)
    node.title = `${agent.name} · ${state.label} (${state.health}) — Klick wechselt den Zustand`
    node.setAttribute('aria-label', `${agent.name}, ${state.label}. Klick wechselt den Zustand.`)

    const face = el('span', 'node-face')
    const img = el('img')
    img.src = stateSrc(agent.id, state.id)
    img.alt = ''
    img.width = 160
    img.height = 160
    face.append(img, el('span', 'node-dot'))

    const plate = el('span', 'node-plate')
    plate.append(
      el('span', 'node-name', agent.name),
      el('span', 'node-role', agent.perspective),
      el('span', 'node-state', state.label),
    )
    node.append(face, plate)
    node.addEventListener('click', () => {
      const next = cyclingOrder[(cyclingOrder.indexOf(nodeState.get(agent.id)) + 1) % cyclingOrder.length]
      nodeState.set(agent.id, next)
      renderStage()
    })
    return node
  })
  host.replaceChildren(...nodes)
  const state = stateById(globalState)
  $('#plate-note').textContent =
    `Auswahl: ${state.label} · Runtime ${state.health} · ${state.note} — Ring = Identität, Punkt = Zustand.`
}

function applyGlobalState(id) {
  globalState = id
  for (const agent of AGENT_ASSETS.agents) nodeState.set(agent.id, id)
  renderStateBar()
  renderMatrix()
  renderStage()
  renderRoomCast()
  for (const button of document.querySelectorAll('#emotion-switch button')) {
    const active = button.dataset.state === id
    button.classList.toggle('on', active)
    button.setAttribute('aria-pressed', String(active))
  }
}

function setNodeSize(size) {
  nodeSize = size
  for (const button of document.querySelectorAll('#size-switch button')) {
    button.classList.toggle('on', Number(button.dataset.size) === size)
  }
  renderStage()
}

// --- 3 · Sheets ---------------------------------------------------------
function renderAnimGrid() {
  const host = $('#anim-grid')
  const cards = AGENT_ASSETS.agents.map((agent) => buildAgentAnimCard(agent))
  host.replaceChildren(...cards)
}

function buildAgentAnimCard(agent) {
  const card = el('article', 'anim-card')
  card.style.setProperty('--accent', agent.accent)
  const head = el('div', 'anim-head')
  head.append(el('b', '', agent.name), el('span', '', agent.perspective))

  const row = el('div', 'anim-live-row')
  const sprite = el('div', 'sprite ring')
  sprite.dataset.agent = agent.id
  sprite.style.backgroundImage = `url("${sheetSrc(agent.id, 'anim')}")`
  sprite.setAttribute('role', 'img')
  sprite.setAttribute('aria-label', `Animations-Sheet ${agent.name}`)

  const body = el('div', 'anim-body')
  const list = el('dl')
  const fpsCell = el('dd', '', '—')
  list.append(
    el('dt', '', 'Frames'),
    el('dd', '', '4'),
    el('dt', '', 'Frames/s'),
    fpsCell,
    el('dt', '', 'Loop'),
    el('dd', '', 'ja'),
  )
  body.append(list)

  const tabs = el('div', 'seg')
  const buttons = sheetAnimations.map((animation, index) => {
    const button = el('button', '', animation.label)
    button.type = 'button'
    button.dataset.anim = animation.id
    button.classList.toggle('on', index === 0)
    button.addEventListener('click', () => {
      sprite.dataset.anim = animation.id
      for (const other of buttons) other.classList.toggle('on', other === button)
      fpsCell.textContent = String(animation.fps)
      marker.dataset.anim = animation.id
    })
    return button
  })
  tabs.append(...buttons)
  body.append(tabs)

  row.append(sprite, body)

  const atlas = el('details', 'atlas')
  atlas.append(el('summary', '', 'Sheet als Atlas zeigen'))
  const frame = el('div', 'atlas-frame')
  const sheet = el('img')
  sheet.src = sheetSrc(agent.id, 'anim')
  sheet.alt = `Animations-Sheet ${agent.name}, zwei Zeilen mit je vier Frames`
  sheet.loading = 'lazy'
  const marker = el('div', 'atlas-marker')
  marker.dataset.agent = agent.id
  marker.dataset.anim = sheetAnimations[0].id
  frame.append(sheet, marker)
  atlas.append(frame)
  atlas.addEventListener('toggle', () => {
    if (atlas.open) positionMarker(marker)
  })

  sprite.dataset.anim = sheetAnimations[0].id
  fpsCell.textContent = String(sheetAnimations[0].fps)
  card.append(head, row, atlas)
  return card
}

const sheetSpec = AGENT_ASSETS.sheets.anim

function positionMarker(marker, column) {
  const animation = sheetAnimations.find((item) => item.id === marker.dataset.anim) || sheetAnimations[0]
  const col = column ?? 0
  const rect = frameRect('anim', col, animation.row)
  marker.style.left = `${(rect.x / sheetSpec.width) * 100}%`
  marker.style.top = `${(rect.y / sheetSpec.height) * 100}%`
  marker.style.width = `${(sheetSpec.cell / sheetSpec.width) * 100}%`
  marker.style.height = `${(sheetSpec.cell / sheetSpec.height) * 100}%`
}

// Ein Takt fuer alle Karten: kein Timer je Karte, keine driftenden Loops.
function startSheetLoop() {
  const start = performance.now()
  const paint = (now) => {
    const seconds = (now - start) / 1000
    for (const sprite of document.querySelectorAll('.sprite')) {
      const agent = sprite.dataset.agent
      const animation = sheetAnimations.find((item) => item.id === sprite.dataset.anim) || sheetAnimations[0]
      const frame = Math.floor(seconds * animation.fps) % animation.frames.length
      const rect = frameRect('anim', frame, animation.row)
      sprite.style.backgroundPosition = `-${rect.x}px -${rect.y}px`
      const marker = document.querySelector(`.atlas-marker[data-agent="${agent}"]`)
      if (marker) positionMarker(marker, frame)
    }
    requestAnimationFrame(paint)
  }
  requestAnimationFrame(paint)
}

// --- 2b · Raum -----------------------------------------------------------
let roomId = 'morning'
let roomWipe = null
let dayCycle = null

function renderRoomLayers() {
  const host = $('#room-layers')
  host.replaceChildren(...ROOMS.map((room) => {
    const layer = el('div', 'room-layer' + (room.id === roomId ? ' on' : ''))
    layer.dataset.room = room.id
    layer.style.backgroundImage = `url("${roomSrc(room.id)}")`
    layer.setAttribute('role', 'img')
    layer.setAttribute('aria-label', `Büro, Situation ${room.label}`)
    return layer
  }))
}

function renderRoomProps() {
  const host = $('#room-props')
  host.replaceChildren(...PROPS.map((prop) => {
    const image = el('img', prop.cls)
    image.src = `../../factory/ui/prop-${prop.id}.png`
    image.alt = prop.alt
    image.loading = 'lazy'
    image.decoding = 'async'
    return image
  }))
}

function renderRoomCast() {
  const host = $('#room-cast')
  const actors = ROOM_CAST.map((slot, index) => {
    const entry = CORE_BY_ID.get(slot.id)
    const state = stateById(nodeState.get(slot.id) || 'idle')
    const marks = PORTRAIT_MARKS[slot.id]
    const actor = el('figure', 'room-actor')
    actor.style.setProperty('--x', slot.x)
    actor.style.setProperty('--h', slot.h)
    actor.style.setProperty('--y', slot.y)
    actor.style.setProperty('--accent', entry.accent)
    actor.style.zIndex = String(index + 1)
    const image = el('img')
    image.src = cutSrc(slot.id, state.id)
    image.alt = `${entry.perspective}, ${marks.archetype}: ${marks.marks.join(', ')}. Zustand ${state.label}.`
    image.width = 384
    image.height = 384
    image.decoding = 'async'
    actor.append(image)
    return actor
  })
  host.replaceChildren(...actors)

  // Namen liegen in einer eigenen Ebene am unteren Rand: am Beschnitt der
  // Figur wuerden sie unter dem Rahmen verschwinden.
  const tags = ROOM_CAST.map((slot) => {
    const entry = CORE_BY_ID.get(slot.id)
    const state = stateById(nodeState.get(slot.id) || 'idle')
    const tag = el('span', 'room-tag')
    tag.style.setProperty('--x', slot.x)
    tag.style.setProperty('--accent', entry.accent)
    tag.append(el('b', '', entry.name), document.createTextNode(` · ${state.label}`))
    return tag
  })
  $('#room-tags').replaceChildren(...tags)
}

function renderRoomControls() {
  const roomButtons = ROOMS.map((room) => {
    const button = el('button', room.id === roomId ? 'on' : '', room.label)
    button.type = 'button'
    button.dataset.room = room.id
    button.setAttribute('aria-pressed', String(room.id === roomId))
    button.addEventListener('click', () => setRoom(room.id))
    return button
  })
  $('#room-switch').replaceChildren(...roomButtons)

  const stateButtons = AGENT_STATES.map((state) => {
    const button = el('button', state.id === globalState ? 'on' : '', state.label)
    button.type = 'button'
    button.dataset.state = state.id
    button.style.color = state.hex
    button.setAttribute('aria-pressed', String(state.id === globalState))
    button.addEventListener('click', () => applyGlobalState(state.id))
    return button
  })
  $('#emotion-switch').replaceChildren(...stateButtons)

  $('#room-facts').textContent = `${ROOMS.length} Räume · ${PROPS.length} Requisiten als eigene PNG · `
    + `${POOL.length} Rollen-Freisteller + ${CORE.length * AGENT_STATES.length} Zustands-Freisteller · 384 px, Alpha`
}

function setRoom(id) {
  if (id === roomId) return
  const host = $('#room-layers')
  $('#room').dataset.room = id
  const next = host.querySelector(`[data-room="${id}"]`)
  const previous = host.querySelector(`[data-room="${roomId}"]`)
  roomId = id
  clearTimeout(roomWipe)
  // Die neue Ebene nach hinten haengen, damit sie ueber der alten liegt.
  host.appendChild(next)
  next.classList.add('on', 'wipe')
  for (const button of document.querySelectorAll('#room-switch button')) {
    const active = button.dataset.room === id
    button.classList.toggle('on', active)
    button.setAttribute('aria-pressed', String(active))
  }
  roomWipe = setTimeout(() => {
    next.classList.remove('wipe')
    for (const layer of host.children) if (layer !== next) layer.classList.remove('on')
  }, 1200)
  void previous
}

function renderRoom() {
  $('#room').dataset.room = roomId
  renderRoomLayers()
  renderRoomProps()
  renderRoomCast()
  renderRoomControls()
}

// --- 4 · CSS-Plan -------------------------------------------------------
function renderCssGrid() {
  const host = $('#css-grid')
  const demoAgent = AGENT_ASSETS.agents.find((agent) => agent.id === 'shinon')
  const cards = cssAnimations.map((animation) => {
    const state = stateById(animation.from)
    const card = el('article', 'css-card')
    card.style.setProperty('--accent', demoAgent.accent)
    card.style.setProperty('--state', state.hex)
    const demo = el('div', 'css-demo')
    demo.dataset.anim = animation.id
    const img = el('img')
    img.src = stateSrc(demoAgent.id, animation.from)
    img.alt = `Demo ${animation.label}`
    img.loading = 'lazy'
    demo.append(img)
    const copy = el('div', 'css-copy')
    copy.append(
      el('b', '', animation.label),
      el('span', 'tag', `${state.label} · ${animation.loop ? 'Loop' : 'einmalig'} · ${animation.durationMs} ms`),
      el('p', '', animation.production),
      el('p', '', `Auslöser: ${animation.trigger}`),
    )
    card.append(demo, copy)
    return card
  })
  host.replaceChildren(...cards)
}

// --- 3 · Casting --------------------------------------------------------
function renderPool() {
  const cards = POOL.map((id) => {
    const card = el('figure', 'pool-card')
    card.style.setProperty('--accent', CORE_BY_ID.get(id)?.accent || accentFor(poolRole(id) || id))
    const image = el('img', 'pool-face')
    image.src = poolFace(id)
    image.alt = poolLabel(id)
    image.loading = 'lazy'
    image.decoding = 'async'
    const entry = PORTRAIT_MARKS[id]
    const caption = el('figcaption', 'pool-copy')
    caption.append(
      el('b', '', poolLabel(id)),
      el('small', '', entry?.archetype || poolRole(id) || id),
      el('small', 'pool-marks', entry ? entry.marks.join(' · ') : ''),
    )
    card.title = entry ? `${entry.archetype}: ${entry.marks.join(', ')}` : poolLabel(id)
    card.append(image, caption)
    return card
  })
  $('#pool-grid').replaceChildren(...cards)
}

function simNode(poolId, role) {
  const node = el('div', 'sim-node')
  node.style.setProperty('--accent', accentFor(role))
  const image = el('img')
  image.src = poolFace(poolId)
  image.alt = poolLabel(poolId)
  image.loading = 'lazy'
  const copy = el('span', 'sim-copy')
  copy.append(el('b', '', role), el('small', '', poolLabel(poolId)))
  node.append(image, copy)
  return node
}

function renderCasting() {
  // Zwoelf Agenten, zwei davon mit derselben Rolle: genau der Fall, in dem die
  // alte Zuordnung zweimal dasselbe Gesicht gezeichnet haette.
  const board = [
    ['agent-101', 'orchestrator'], ['agent-102', 'code-searcher'],
    ['agent-103', 'editor'], ['agent-104', 'basher'],
    ['agent-105', 'code-searcher'], ['agent-106', 'gate'],
    ['agent-107', 'static-analyst'], ['agent-108', 'test-agent'],
    ['agent-109', 'harvest'], ['agent-110', 'synthesize'],
    ['agent-111', 'team-lead'], ['agent-112', 'atomizer'],
  ]
  const boardFaces = assignPortraits(board.map(([id, role]) => ({ id, role })))
  $('#board-sim').replaceChildren(...board.map(([id, role]) => simNode(boardFaces.get(id), role)))
  $('#board-badge').textContent = `${new Set(boardFaces.values()).size} / ${board.length} eigene Gesichter`

  const roles = Object.keys(ROLE_PORTRAIT)
  const guild = Array.from({ length: POOL.length }, (_, index) => [
    `guild-${String(index + 1).padStart(2, '0')}`,
    roles[index % roles.length],
  ])
  const guildFaces = assignPortraits(guild.map(([id, role]) => ({ id, role })))
  $('#guild-sim').replaceChildren(...guild.map(([id, role]) => simNode(guildFaces.get(id), role)))
  $('#guild-badge').textContent = `${new Set(guildFaces.values()).size} / ${guild.length} eigene Gesichter`

  renderPool()
}

// --- 6 · Plan -----------------------------------------------------------
function renderPlan() {
  const rows = AGENT_STATES.map((state) => {
    const animation = AGENT_ANIMATIONS.find((item) => item.from === state.id)
    const row = document.createElement('tr')
    row.style.setProperty('--state', state.hex)
    const cells = [
      state.label,
      state.health,
      `${state.id}.png · ${AGENT_ASSETS.statePx}px`,
      animation ? `${animation.label} (${animation.kind === 'sheet' ? 'Sheet' : 'CSS'})` : '—',
      state.note,
    ]
    for (const text of cells) row.append(el('td', '', text))
    return row
  })
  $('#plan-body').replaceChildren(...rows)
}

// --- Steuerung ----------------------------------------------------------
function wireControls() {
  for (const button of document.querySelectorAll('#size-switch button')) {
    button.addEventListener('click', () => setNodeSize(Number(button.dataset.size)))
  }
  const motion = $('#motion')
  motion.checked = !NO_MOTION
  motion.addEventListener('change', () => {
    document.body.classList.toggle('no-motion', !motion.checked)
  })
  const day = $('#daycycle')
  day.addEventListener('change', () => {
    clearInterval(dayCycle)
    dayCycle = null
    if (!day.checked) return
    dayCycle = setInterval(() => {
      const index = ROOMS.findIndex((room) => room.id === roomId)
      setRoom(ROOMS[(index + 1) % ROOMS.length].id)
    }, 4200)
  })
  const cycle = $('#cycle')
  cycle.addEventListener('change', () => {
    clearInterval(cycleTimer)
    cycleTimer = null
    if (!cycle.checked) return
    cycleTimer = setInterval(() => {
      const next = cyclingOrder[(cyclingOrder.indexOf(globalState) + 1) % cyclingOrder.length]
      applyGlobalState(next)
    }, 2200)
  })
}

renderFacts()
renderStateBar()
renderMatrix()
renderStage()
renderRoom()
renderCasting()
renderAnimGrid()
renderCssGrid()
renderPlan()
wireControls()
startSheetLoop()

// Der leere SVG-Namensraum ist Absicht: dieses Labor zeichnet kein einziges
// Vektorobjekt. Wenn hier jemand ein <svg> einbaut, ist die Abnahme hin.
void SVG_NS
