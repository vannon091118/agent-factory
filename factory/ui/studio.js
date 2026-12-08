// Die lebende Schicht ueber der Buehne.
//
// Die Graph-SVG bekommt drei Ebenen, die denselben viewBox teilen:
//
//   #bg-layer    die Werkstatt: Fensterlicht, Lampe, Staub. Einmal geschrieben,
//                danach bewegt sie CSS allein.
//   #graph-layer der technische Schwarm: Kanten, Knoten, Platten (graph.js).
//   #fx-layer    das Leben: Aura, Wartepfeil, Paketlauf, Fluestern.
//
// Warum eine eigene Ebene und nicht mehr Markup im Graphen: der Graph wird
// bei jeder Aenderung neu geschrieben (`innerHTML`). Alles, was darin steht,
// beginnt von vorn — jede Animation setzt aus, jede Transition startet neu.
// Wer sich bewegt, muss deshalb ausserhalb des Graphen wohnen.
//
// Die Ebene wird nicht neu geschrieben, sondern gepflegt: ein Knoten, der
// bleibt, bleibt im DOM und sein Licht weiter atmet. Das ist der ganze
// Unterschied zwischen einem Diagramm und einem Raum, in dem jemand arbeitet.
//
// Der Raum selbst liegt als HTML unter der SVG (`.studio-room`): Knoten und
// Kanten stehen darueber, das Bild darunter. Ein PNG, kein CSS-Verlauf — und
// wenn das Bild fehlt, bleibt die gezeichnete Werkstatt stehen.
import { slotOf, nodeStatus } from '/ui/scene.js'
import { DAEMON, PROVIDER, W, H } from '/ui/graph-geometry.js'
import { accentFor, nameFor } from '/ui/cast.js'
import { BRIDGE_ROW, BRIDGE_STRIP } from '/ui/bridges.js'

const SVGNS = 'http://www.w3.org/2000/svg'

// Ein Buero, sechs Lichter. Die Kamera ist in allen sechs dieselbe, deshalb
// funktioniert der gefederte Maskenwechsel; die Bilddateien liegen neben dem
// UI und gehen durch dieselbe Allowlist wie die Module.
export const ROOM_IDS = Object.freeze(['morning', 'midday', 'dusk', 'night', 'storm', 'deepnight'])

// Die Situation folgt der Uhr und dem Lauf: nachts ist es Nacht, und eine
// gescheiterte Arbeit innerhalb der letzten 90 Sekunden zieht das Wetter auf.
// Kein Zufall — dieselbe Uhr und derselbe Lauf ergeben dieselbe Buehne.
export function situationFor(now = new Date(), jobs = []) {
  const at = now instanceof Date ? now.getTime() : Number(now) || Date.now()
  const failedRecently = (jobs || []).some((job) => {
    if (!job || !job.finishedAt) return false
    const finished = new Date(job.finishedAt).getTime()
    if (!Number.isFinite(finished)) return false
    return at - finished < 90000 && job.exit !== undefined && job.exit !== null && Number(job.exit) !== 0
  })
  if (failedRecently) return 'storm'
  const hour = new Date(at).getHours()
  if (hour < 5) return 'deepnight'
  if (hour < 10) return 'morning'
  if (hour < 16) return 'midday'
  if (hour < 20) return 'dusk'
  return 'night'
}

function el(name, attrs) {
  const node = document.createElementNS(SVGNS, name)
  for (const key in attrs) node.setAttribute(key, attrs[key])
  return node
}

// Gepflegte Kinder: was bleibt, bleibt im DOM (und damit in der Animation),
// was neu ist, kommt dazu, was weg ist, geht.
function syncChildren(group, items, key, create, update) {
  if (!group) return
  const existing = new Map()
  for (const child of Array.from(group.children)) {
    const id = child.dataset ? child.dataset[key] : null
    if (id) existing.set(id, child)
  }
  const keep = new Set()
  for (const item of items) {
    keep.add(item.id)
    let node = existing.get(item.id)
    if (!node) {
      node = create(item)
      node.dataset[key] = item.id
      group.appendChild(node)
    }
    update(node, item)
  }
  for (const [id, node] of existing) if (!keep.has(id)) node.remove()
}

// Die Trunk-Kurve von der Figur zum Daemon. Sie ist die Antwortstrasse:
// dort laeuft das Paket zurueck. Die Formel steht in graph-geometry.js, damit
// Kante und Paket dieselbe Strasse nehmen.
function trunkPath(x, y) {
  return 'M ' + (x + 34) + ' ' + y + ' C ' + (x + 140) + ' ' + y + ', ' + (DAEMON.dx - 170) + ' ' + DAEMON.dy + ', ' + (DAEMON.dx - 44) + ' ' + DAEMON.dy
}

// Die Wege zwischen Daemon und Figur: Anfrage hin, Antwort zurueck.
function requestPath(x, y) {
  return 'M ' + (DAEMON.dx - 44) + ' ' + DAEMON.dy + ' C ' + (DAEMON.dx - 170) + ' ' + DAEMON.dy + ', ' + (x + 140) + ' ' + y + ', ' + (x + 34) + ' ' + y
}

// Zwei Zeilen Text in einer Blase, ohne Textmetrics: an Wortgrenzen, mit
// Ellipse. Zweimal eine Zeile, damit die Blase schmal bleibt.
function wrap(text, max = 34) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const word of words) {
    if (!line) line = word
    else if ((line + ' ' + word).length <= max) line += ' ' + word
    else { lines.push(line); line = word }
    if (lines.length === 2) break
  }
  if (line && lines.length < 2) lines.push(line)
  if (lines.length === 2 && words.join(' ').length > lines.join(' ').length) {
    lines[1] = lines[1].slice(0, max - 1).trimEnd() + '…'
  }
  return lines.length ? lines : ['—']
}

// Die Lebensschicht ist Deko: im verborgenen Tab und bei abgeschalteten
// Effekten (tier `not`) darf sie nicht pro Status-Update Kinder nachziehen.
// Der naechste sichtbare Refresh holt den Zustand ohnehin nach.
export function shouldPaintScene({ effects = 'on', visibility = 'visible' } = {}) {
  return effects !== 'off' && visibility !== 'hidden'
}

export function createStudio() {
  const svg = typeof document !== 'undefined' ? document.getElementById('graph') : null
  const fx = svg && svg.querySelector ? svg.querySelector('#fx-layer') : null
  const actors = fx && fx.querySelector ? fx.querySelector('#fx-actors') : null
  const parcels = fx && fx.querySelector ? fx.querySelector('#fx-parcels') : null
  const whispers = fx && fx.querySelector ? fx.querySelector('#fx-whispers') : null
  const bridgeLayer = svg && svg.querySelector ? svg.querySelector('#bridge-layer') : null
  const ready = !!(actors && parcels && whispers)

  // Die Raumbuehne: ein Stapel unter der SVG. Sie wird beim Start einmal
  // angelegt und danach nur noch umgehaengt — wie die Figuren stirbt sie
  // nicht mit dem naechsten Graph-Render.
  const netwrap = svg && svg.closest ? svg.closest('.netwrap') : null
  let roomHost = null
  let roomId = null
  let roomRetryAt = 0
  let roomWipe = null

  function mountRoom() {
    if (!netwrap || roomHost) return
    roomHost = document.createElement('div')
    roomHost.className = 'studio-room'
    roomHost.setAttribute('aria-hidden', 'true')
    netwrap.insertBefore(roomHost, netwrap.firstChild)
  }

  // Wechsel als gefederte Maske, nicht als Vollflaechen-Blende: das neue Bild
  // laeuft von rechts herein, die alte Situation bleibt bis zum Ende darunter.
  // Fehlt das PNG (404, kaputter Download), bleibt der gemalte Raum stehen.
  function applyRoom(id, { instant = false } = {}) {
    if (!roomHost || !id || roomId === id) return
    // Nach einem Fehlschlag bleibt der gemalte Raum stehen und der naechste
    // Versuch wartet eine Minute: ein einzelner Netzfehler darf die Buehne
    // nicht fuer die ganze Sitzung auf den Rueckfall festnageln.
    if (roomRetryAt && Date.now() < roomRetryAt) return
    // Ein noch nicht geladenes Bild aus einem frueheren Wechsel verwerfen:
    // sonst ueberholt ein spaeter fertiger Download den aktuellen Raum.
    for (const layer of Array.from(roomHost.children)) {
      if (!layer.classList.contains('on')) layer.remove()
    }
    clearTimeout(roomWipe)
    const next = document.createElement('img')
    next.className = 'studio-room-layer'
    next.alt = ''
    next.decoding = 'async'
    const fail = () => {
      if (next.parentNode !== roomHost) return
      next.remove()
      roomHost.replaceChildren()
      roomHost.dataset.room = 'fallback'
      if (svg.dataset) svg.dataset.room = 'fallback'
      svg.classList.remove('studio-room-live')
      roomId = null
      roomRetryAt = Date.now() + 60000
    }
    next.addEventListener('load', () => {
      if (next.parentNode !== roomHost) return
      // Eine 200-Antwort mit HTML ist kein Bild: ohne Masse gilt sie als Fehler.
      if (!next.naturalWidth) { fail(); return }
      for (const layer of Array.from(roomHost.children)) if (layer !== next) layer.remove()
      next.classList.add('on')
      if (!instant) next.classList.add('wipe')
      roomId = id
      roomRetryAt = 0
      roomHost.dataset.room = id
      if (svg.dataset) svg.dataset.room = id
      svg.classList.add('studio-room-live')
      roomWipe = setTimeout(() => next.classList.remove('wipe'), 1150)
    }, { once: true })
    next.addEventListener('error', fail, { once: true })
    next.src = '/ui/room-' + id + '.png'
    roomHost.appendChild(next)
  }

  // Der Fluester sucht sich einen Platz, der weder eine Figur noch deren
  // Namensschild, den Daemon, den Provider oder die Schluesselspur ueberdeckt.
  // Reihenfolge: unter der Figur, ueber der Figur, seitlich, dann die
  // Nachbarflaechen. Am Ende wird in den Rahmen geklemmt.
  function whisperSpot(x, y, w, h, taken) {
    const spots = [
      { x: x - w / 2, y: y + 44 },
      { x: x - w / 2, y: y - 30 - h },
      { x: x + 46, y: y - h / 2 },
      { x: x - 46 - w, y: y - h / 2 },
      { x: x + 56, y: y + 54 },
      { x: x - 56 - w, y: y + 54 },
    ]
    const hits = (r) => taken.some((t) => r.x < t.x + t.w + 8 && r.x + r.w + 8 > t.x && r.y < t.y + t.h + 8 && r.y + r.h + 8 > t.y)
    for (const spot of spots) {
      const r = {
        x: Math.max(8, Math.min(W - w - 8, spot.x)),
        y: Math.max(8, Math.min(H - h - 8, spot.y)),
        w,
        h,
      }
      if (!hits(r)) return r
    }
    return { x: Math.max(8, Math.min(W - w - 8, spots[0].x)), y: Math.max(8, Math.min(H - h - 8, spots[0].y)), w, h }
  }

  // Die Werkstatt-Szene. Sie wird einmal geschrieben und danach von CSS
  // bewegt: Lampe atmet, Staub zieht, Licht pulst.
  //
  // Der Raum ist abstrakt und bleibt hinter dem Graphen: Fensterlicht, eine
  // Lampe, ein Boden, ein Teppich, eine schlafende Katze. Er muss sagen:
  // hier arbeitet jemand, und es ist warm — ohne die Figuren zu ueberstimmen.
  // Kein Diorama. Der Graph bleibt das Subjekt, der Raum ist der Rahmen.
  function paintBackground() {
    const bg = svg && svg.querySelector ? svg.querySelector('#bg-layer') : null
    if (!bg) return
    const motes = []
    // Feste Staubpunkte: der Zufall waere bei jedem Render eine andere
    // Werkstatt. Ein Muster, das sich wiederholt, ist ein Muster.
    const seeds = [
      [186, 96, 1.7, 0], [232, 168, 1.2, 2.4], [148, 244, 2.0, 1.1], [268, 62, 1.4, 3.6],
      [352, 128, 1.6, 5.2], [398, 232, 1.3, 2.9], [318, 286, 1.8, 4.4], [446, 84, 1.5, 6.1],
      [520, 196, 1.2, 3.2], [566, 118, 1.7, 7.4], [614, 268, 1.4, 1.8], [488, 330, 1.3, 5.6],
      [252, 356, 1.6, 8.2], [124, 398, 1.9, 2.1], [356, 452, 1.2, 6.8], [604, 420, 1.5, 4.9],
      [700, 148, 1.3, 9.3], [742, 356, 1.7, 3.8], [880, 152, 1.4, 7.9], [916, 402, 1.6, 5.1],
      [206, 452, 1.5, 6.2], [290, 486, 1.2, 2.6], [392, 502, 1.4, 7.1], [498, 478, 1.2, 4.2],
      [600, 512, 1.5, 8.8], [812, 466, 1.3, 3.5], [962, 486, 1.6, 6.6], [104, 300, 1.2, 9.8],
    ]
    for (const [x, y, r, delay] of seeds) {
      motes.push('<circle class="mote" cx="' + x + '" cy="' + y + '" r="' + r + '" style="animation-delay:' + delay + 's"/>')
    }
    bg.innerHTML =
      '<defs>' +
        '<radialGradient id="studio-window" cx="50%" cy="45%" r="62%">' +
          '<stop offset="0%" stop-color="#ffe0b0" stop-opacity=".50"/>' +
          '<stop offset="55%" stop-color="#ffb057" stop-opacity=".17"/>' +
          '<stop offset="100%" stop-color="#ffb057" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="studio-lamp" cx="50%" cy="50%" r="55%">' +
          '<stop offset="0%" stop-color="#ffd79a" stop-opacity=".38"/>' +
          '<stop offset="55%" stop-color="#ffb057" stop-opacity=".13"/>' +
          '<stop offset="100%" stop-color="#ffb057" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="studio-machine" cx="50%" cy="50%" r="55%">' +
          '<stop offset="0%" stop-color="#9ad7ff" stop-opacity=".17"/>' +
          '<stop offset="100%" stop-color="#9ad7ff" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="studio-floor" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#5a3c27" stop-opacity="0"/>' +
          '<stop offset="40%" stop-color="#4a3122" stop-opacity=".34"/>' +
          '<stop offset="100%" stop-color="#2c1d13" stop-opacity=".60"/>' +
        '</linearGradient>' +
        // Der Lichtkeil aus dem Fenster: warm, weich, ohne Kante.
        '<linearGradient id="studio-shaft" x1="0" y1="0" x2="0.4" y2="1">' +
          '<stop offset="0%" stop-color="#ffcf8f" stop-opacity=".30"/>' +
          '<stop offset="100%" stop-color="#ffcf8f" stop-opacity="0"/>' +
        '</linearGradient>' +
        // Die Vignette: die Mitte bleibt warm, die Raender sinken ins Dunkel.
        '<radialGradient id="studio-vignette" cx="54%" cy="44%" r="80%">' +
          '<stop offset="52%" stop-color="#0b0705" stop-opacity="0"/>' +
          '<stop offset="100%" stop-color="#0b0705" stop-opacity=".44"/>' +
        '</radialGradient>' +
        '<linearGradient id="studio-cone-grad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#ffd79a" stop-opacity=".22"/>' +
          '<stop offset="100%" stop-color="#ffd79a" stop-opacity="0"/>' +
        '</linearGradient>' +
        '<linearGradient id="studio-glass" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#ffe7bd" stop-opacity=".58"/>' +
          '<stop offset="100%" stop-color="#ff9e3d" stop-opacity=".26"/>' +
        '</linearGradient>' +
      '</defs>' +
      // Der gemalte Raum: Fallback, wenn kein Raum-PNG geladen ist. Sobald
      // `#graph.studio-room-live` steht, blendet CSS diese Gruppe aus und das
      // Foto traegt den Raum; Vignette und Staub bleiben darueber.
      '<g class="studio-fallback">' +
      // Fensterlicht von links oben, Lampenschein ueber der Traube, kaltes
      // Maschinenlicht rechts. Drei Waesche, kein Bild.
      '<ellipse class="studio-wash window" cx="150" cy="120" rx="330" ry="260" fill="url(#studio-window)"/>' +
      '<ellipse class="studio-wash lamp" cx="470" cy="170" rx="300" ry="250" fill="url(#studio-lamp)"/>' +
      '<ellipse class="studio-wash machine" cx="960" cy="280" rx="190" ry="200" fill="url(#studio-machine)"/>' +
      // Der Boden: der Raum hat eine Kante, nicht nur eine Flaeche.
      '<rect class="studio-floor" x="0" y="470" width="1060" height="90" fill="url(#studio-floor)"/>' +
      '<path class="studio-floor-line" d="M 0 470 H 1060" stroke="#8a5c37" stroke-opacity=".18"/>' +
      // Der Teppich unter der Traube: der Raum hat einen Boden, nicht nur
      // eine Flaeche.
      '<ellipse class="studio-rug" cx="470" cy="330" rx="300" ry="140" fill="url(#studio-floor)"/>' +
      // Das Fenster: Rahmen, Glas, Sprossen.
      '<g class="studio-window-frame">' +
        '<rect x="34" y="30" width="176" height="196" rx="8" fill="url(#studio-glass)"/>' +
        '<rect x="34" y="30" width="176" height="196" rx="8" fill="none" stroke="#ffb057" stroke-opacity=".26"/>' +
        '<path d="M 122 30 V 226 M 34 128 H 210" stroke="#ffb057" stroke-opacity=".17"/>' +
        '<rect x="26" y="22" width="192" height="212" rx="10" fill="none" stroke="#ffb057" stroke-opacity=".13"/>' +
      '</g>' +
      // Und der Keil, der auf den Boden faellt.
      '<polygon class="studio-shaft" points="42,226 202,226 322,560 118,560" fill="url(#studio-shaft)"/>' +
      // Die Lampe ueber der Traube, mit ihrem Kegel.
      '<g class="studio-lantern">' +
        '<path d="M 470 0 V 46" stroke="#ffb057" stroke-opacity=".35"/>' +
        '<path d="M 444 70 L 470 44 L 496 70 Z" fill="#ffd79a" opacity=".24"/>' +
        '<circle class="lantern-bulb" cx="470" cy="70" r="7" fill="#ffe6bb" opacity=".62"/>' +
        '<circle class="lantern-bulb halo" cx="470" cy="70" r="26" fill="#ffd79a" opacity=".16"/>' +
        '<polygon class="studio-cone" points="452,72 488,72 578,306 362,306" fill="url(#studio-cone-grad)"/>' +
      '</g>' +
      // Die schlafende Katze in der Ecke: der ruhigste Beweis, dass hier
      // jemand arbeitet. Sie atmet, und ihre drei Z steigen.
      '<g transform="translate(146 516)"><g class="studio-cat">' +
        '<ellipse class="cat-body" cx="0" cy="0" rx="41" ry="22"/>' +
        '<circle class="cat-head" cx="-33" cy="-13" r="15"/>' +
        '<path class="cat-ear" d="M -43 -21 L -39 -35 L -30 -24 Z"/>' +
        '<path class="cat-ear" d="M -30 -24 L -25 -35 L -18 -22 Z"/>' +
        '<path class="cat-tail" d="M 34 6 C 53 6 60 -9 53 -19"/>' +
        '<path class="cat-rim" d="M -38 -8 A 40 24 0 0 1 30 -15"/>' +
        '<text class="cat-z" x="-50" y="-32">z</text>' +
        '<text class="cat-z b" x="-61" y="-45">z</text>' +
        '<text class="cat-z c" x="-74" y="-58">z</text>' +
      '</g></g>' +
      '</g>' +
      // Die Vignette liegt ueber allem Raum, aber unter dem Schwarm.
      '<rect class="studio-vignette" x="0" y="0" width="1060" height="560" fill="url(#studio-vignette)"/>' +
      motes.join('')
  }
  // Die lebenden Teile: Aura, Wartepfeil, Paketlauf.
  function paintActors(scene) {
    if (!ready) return
    const items = scene.nodes.map((node, index) => {
      const p = scene.posOf?.get(node.id) || slotOf(index)
      const state = nodeStatus(node, {
        nodes: scene.nodes,
        currentJob: scene.currentJob,
        jobs: scene.jobs,
        now: Date.now(),
        runningRoles: scene.runningRoles,
        pingState: scene.pingState,
      })
      return { id: node.id, x: p.x, y: p.y, state }
    })
    syncChildren(actors, items, 'fx', () => {
      const group = el('g', { class: 'fx-actor' })
      group.appendChild(el('circle', { class: 'fx-halo', cx: 0, cy: 0, r: 30 }))
      group.appendChild(el('circle', { class: 'fx-aura', cx: 0, cy: 0, r: 37 }))
      group.appendChild(el('circle', { class: 'fx-queue', cx: 0, cy: 0, r: 43 }))
      return group
    }, (node, item) => {
      node.setAttribute('transform', 'translate(' + item.x + ' ' + item.y + ')')
      const cls = 'fx-actor'
        + (item.state.active ? ' work' : '')
        + (item.state.st === 'open' ? ' wait' : '')
        + (item.state.justDone ? ' done' : '')
      if (node.getAttribute('class') !== cls) node.setAttribute('class', cls)
      node.style.setProperty('--accent', accentFor(item.state.role))
    })
  }

  // Das Paket: ein Licht, das den Weg zwischen Daemon und Figur nimmt. Es
  // ist die sichtbarste Form von "es fliesst gerade etwas".
  function paintParcels(scene) {
    if (!ready) return
    // Ohne Effekte (Not-Stufe, versteckter Tab, redukte Bewegung) faehrt kein
    // Paket: SMIL kennt kein CSS-Pause, also bleibt die Liste leer.
    if (svg.dataset && (svg.dataset.effects === 'off' || svg.dataset.motion === 'reduced')) {
      syncChildren(parcels, [], 'fx', () => el('g', {}), () => {})
      return
    }
    const working = scene.nodes
      .map((node, index) => ({ node, index }))
      .filter(({ node }) => {
        const state = nodeStatus(node, {
          nodes: scene.nodes,
          currentJob: scene.currentJob,
          jobs: scene.jobs,
          now: Date.now(),
          runningRoles: scene.runningRoles,
          pingState: scene.pingState,
        })
        return state.active
      })
      .slice(0, 2)
    const items = working.map(({ node, index }) => {
      const p = scene.posOf?.get(node.id) || slotOf(index)
      return {
        id: node.id,
        x: p.x,
        y: p.y,
        out: trunkPath(p.x, p.y),
        back: requestPath(p.x, p.y),
      }
    })
    syncChildren(parcels, items, 'fx', (item) => {
      const group = el('g', { class: 'fx-parcel' })
      const dot = el('circle', { class: 'fx-parcel-dot', cx: 0, cy: 0, r: 3.6 })
      group.appendChild(dot)
      const trail = el('circle', { class: 'fx-parcel-trail', cx: 0, cy: 0, r: 7 })
      group.appendChild(trail)
      const motion = el('animateMotion', { dur: '3.1s', repeatCount: 'indefinite', rotate: 'auto' })
      motion.setAttribute('path', item.out)
      group.appendChild(motion)
      const back = el('g', { class: 'fx-parcel back' })
      const backDot = el('circle', { class: 'fx-parcel-dot', cx: 0, cy: 0, r: 3.2 })
      back.appendChild(backDot)
      const backMotion = el('animateMotion', { dur: '3.1s', begin: '1.5s', repeatCount: 'indefinite', rotate: 'auto' })
      backMotion.setAttribute('path', item.back)
      back.appendChild(backMotion)
      group.appendChild(back)
      return group
    }, (node, item) => {
      const motion = node.querySelector('animateMotion')
      if (motion && motion.getAttribute('path') !== item.out) motion.setAttribute('path', item.out)
      const backMotion = node.querySelector('.back animateMotion')
      if (backMotion && backMotion.getAttribute('path') !== item.back) backMotion.setAttribute('path', item.back)
    })
  }

  // Das Fluestern: eine Atmosphaere-Zeile an der Figur, die sie erlebt.
  function paintWhisper(whisper, scene) {
    if (!ready) return
    if (!whisper) {
      syncChildren(whispers, [], 'fx', () => el('g', {}), () => {})
      return
    }
    const anchor = scene.nodes.find((n) => n.role === whisper.role)
    const index = anchor ? scene.nodes.indexOf(anchor) : -1
    const p = index >= 0 ? (scene.posOf?.get(anchor.id) || slotOf(index)) : { x: DAEMON.dx - 120, y: DAEMON.dy - 30 }
    const lines = wrap(whisper.text, 30)
    const w = 240
    const h = 16 + lines.length * 15
    // Die Figuren selbst und ihre Namensschilder: die Blase darf keinen
    // Namen verdecken, sonst weiss niemand, wer spricht.
    const taken = scene.nodes.map((node, i) => {
      const s = scene.posOf?.get(node.id) || slotOf(i)
      return { x: s.x - 44, y: s.y - 44, w: 88, h: 88 }
    })
    for (let i = 0; i < scene.nodes.length; i++) {
      const s = scene.posOf?.get(scene.nodes[i].id) || slotOf(i)
      taken.push({ x: s.x - 80, y: s.y + 40, w: 160, h: 58 })
    }
    taken.push({ x: DAEMON.dx - 48, y: DAEMON.dy - 48, w: 96, h: 96 })
    taken.push({ x: 8, y: DAEMON.dy + 40, w: 158, h: 58 })
    taken.push({ x: PROVIDER.px - 64, y: PROVIDER.py - 34, w: 128, h: 68 })
    taken.push({ x: 786, y: DAEMON.dy + 44, w: 208, h: 80 })
    // Die Kartenreihe oben rechts: dort darf keine Blase landen.
    taken.push({ x: BRIDGE_STRIP.x, y: BRIDGE_STRIP.y, w: BRIDGE_STRIP.w, h: BRIDGE_STRIP.h })
    // Die Sprechblase des Graphen ist auch Text auf der Buehne: sie zaehlt
    // mit, sonst legt sich das Fluestern ueber sie.
    const drawn = svg && svg.querySelector ? svg.querySelector('#graph-layer .bubble rect') : null
    if (drawn) {
      taken.push({
        x: Number(drawn.getAttribute('x')) || 0,
        y: Number(drawn.getAttribute('y')) || 0,
        w: Number(drawn.getAttribute('width')) || 0,
        h: Number(drawn.getAttribute('height')) || 0,
      })
    }
    const spot = whisperSpot(p.x, p.y, w, h, taken)
    const item = { id: 'whisper', lines, w, h, x: spot.x, y: spot.y, anchorX: p.x, anchorY: p.y, name: whisper.name }
    syncChildren(whispers, [item], 'fx', () => {
      const group = el('g', { class: 'fx-whisper' })
      group.appendChild(el('rect', { class: 'whisper-paper', x: 0, y: 0, rx: 8, width: 240, height: 40 }))
      group.appendChild(el('path', { class: 'whisper-tail' }))
      group.appendChild(el('text', { class: 'whisper-who', x: 10, y: 13 }))
      const body = el('text', { class: 'whisper-text', x: 10, y: 28 })
      group.appendChild(body)
      return group
    }, (node, item) => {
      node.setAttribute('transform', 'translate(' + item.x + ' ' + item.y + ')')
      const paper = node.querySelector('.whisper-paper')
      paper.setAttribute('width', item.w)
      paper.setAttribute('height', item.h)
      const who = node.querySelector('.whisper-who')
      who.textContent = item.name
      const body = node.querySelector('.whisper-text')
      while (body.childNodes.length) body.removeChild(body.firstChild)
      item.lines.forEach((line, i) => {
        const tspan = el('tspan', { x: 10, y: 28 + i * 15 })
        tspan.textContent = line
        body.appendChild(tspan)
      })
      // Der Schweif zeigt zur Figur.
      const tail = node.querySelector('.whisper-tail')
      const tx = Math.max(14, Math.min(item.w - 14, item.anchorX - item.x))
      const ty = Math.max(10, Math.min(item.h - 6, item.anchorY - item.y))
      if (ty <= 2) tail.setAttribute('d', 'M ' + (tx - 7) + ' ' + item.h + ' L ' + (tx + 7) + ' ' + item.h + ' L ' + tx + ' ' + (item.h + 9) + ' Z')
      else if (ty >= item.h - 2) tail.setAttribute('d', 'M ' + (tx - 7) + ' 0 L ' + (tx + 7) + ' 0 L ' + tx + ' -9 Z')
      else tail.setAttribute('d', 'M 0 ' + (ty - 7) + ' L 0 ' + (ty + 7) + ' L -9 ' + ty + ' Z')
    })
  }

  // Die Ereigniskarten. Sie stehen in einer Reihe oben rechts und werden
  // gepflegt, nicht neu geschrieben: eine Karte, die bleibt, behaelt ihren
  // Eintritt und ihre Lage.
  function paintBridges(cards) {
    if (!bridgeLayer) return
    const list = cards || []
    const items = list.map((card, index) => ({
      id: card.id,
      x: BRIDGE_ROW.right - BRIDGE_ROW.w - index * (BRIDGE_ROW.w + BRIDGE_ROW.gap),
      y: BRIDGE_ROW.y,
      tone: card.tone,
      phase: card.phase,
      icon: card.icon,
      title: card.title,
      detail: card.detail,
    }))
    syncChildren(bridgeLayer, items, 'bridge', () => {
      const anchor = el('g', { class: 'bridge-anchor' })
      const inner = el('g', { class: 'bridge' })
      inner.appendChild(el('rect', { class: 'bridge-paper', x: 0, y: 0, rx: 10, width: BRIDGE_ROW.w, height: BRIDGE_ROW.h }))
      inner.appendChild(el('rect', { class: 'bridge-edge', x: 0, y: 0, rx: 2, width: 3, height: BRIDGE_ROW.h }))
      inner.appendChild(el('text', { class: 'bridge-icon', x: 15, y: 26 }))
      inner.appendChild(el('text', { class: 'bridge-title', x: 36, y: 22 }))
      inner.appendChild(el('text', { class: 'bridge-detail', x: 36, y: 39 }))
      anchor.appendChild(inner)
      return anchor
    }, (node, item) => {
      // Die Lage ueber CSS, damit ein neuer Eintrag die Reihe verschiebt,
      // statt zu springen.
      node.style.transform = 'translate(' + item.x + 'px,' + item.y + 'px)'
      const inner = node.firstChild
      if (!inner) return
      const cls = 'bridge tone-' + item.tone + (item.phase === 'out' ? ' out' : '')
      if (inner.getAttribute('class') !== cls) inner.setAttribute('class', cls)
      const icon = inner.querySelector('.bridge-icon')
      if (icon.textContent !== item.icon) icon.textContent = item.icon
      const title = inner.querySelector('.bridge-title')
      if (title.textContent !== item.title) title.textContent = item.title
      const detail = inner.querySelector('.bridge-detail')
      if (detail.textContent !== item.detail) detail.textContent = item.detail
    })
  }

  // Der Ereignispuls: Dekor leuchtet nur nach einem echten Ereignis auf und
  // nur fuer eine begrenzte Zeit — kein Dauerzustand, kein Zufallsfortschritt.
  let decorTimer = null
  function pulseDecor(events, opts = {}) {
    if (!ready || !svg || !svg.classList) return
    // Im Stoerm (viele Ereignisse in kurzer Zeit) pulsept nur noch
    // hoechstpriorisierte Bewegung, und die nur kurz — unwichtigere wird
    // zusammengefasst und reste.
    const storm = !!opts.storm
    const floor = storm ? 1 : 2
    const important = (events || []).filter((e) => Number(e.priority || 9) <= floor)
    if (!important.length) return
    if (svg.dataset.effects === 'off' || svg.dataset.motion === 'reduced') return
    svg.classList.add('studio-pulse')
    if (decorTimer) clearTimeout(decorTimer)
    decorTimer = setTimeout(() => svg.classList.remove('studio-pulse'), storm ? 900 : 2600)
  }

  // Die Leistungsstufe kommt aus performance.js und wird als Merkmal auf die
  // SVG-Ebenen geschrieben; CSS entscheidet, was laufen darf.
  function setPerformance(profile) {
    if (!svg || !svg.dataset) return
    svg.dataset.performance = profile.tier
    svg.dataset.motion = profile.motion ? 'full' : 'reduced'
    svg.dataset.effects = profile.effects ? 'on' : 'off'
    svg.dataset.decorative = profile.decorative ? 'on' : 'off'
  }

  return {
    // Einmal beim Start: die Werkstatt steht, danach raeumt CSS auf.
    mount() {
      if (!ready) return
      paintBackground()
      mountRoom()
      applyRoom(situationFor(), { instant: true })
    },
    // Bei jeder Abfrage: die lebenden Teile nachfuehren, nicht neu bauen.
    render(scene, whisper, bridges) {
      if (!ready) return
      // Die Situation ist Inhalt, keine Dekoration: sie wechselt auch dann,
      // wenn die Effekte aus sind oder der Tab verborgen war.
      applyRoom(situationFor(new Date(), scene && scene.jobs))
      const visibility = typeof document === 'undefined' ? 'visible' : document.visibilityState
      if (!shouldPaintScene({ effects: svg?.dataset?.effects, visibility })) return
      paintActors(scene)
      paintParcels(scene)
      paintWhisper(whisper, scene)
      paintBridges(bridges)
    },
    pulseDecor,
    setPerformance,
    ready,
  }
}