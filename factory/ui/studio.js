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
import { slotOf, nodeStatus } from '/ui/scene.js'
import { DAEMON, PROVIDER, W, H } from '/ui/graph-geometry.js'
import { accentFor, nameFor } from '/ui/cast.js'

const SVGNS = 'http://www.w3.org/2000/svg'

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

export function createStudio() {
  const svg = typeof document !== 'undefined' ? document.getElementById('graph') : null
  const fx = svg && svg.querySelector ? svg.querySelector('#fx-layer') : null
  const actors = fx && fx.querySelector ? fx.querySelector('#fx-actors') : null
  const parcels = fx && fx.querySelector ? fx.querySelector('#fx-parcels') : null
  const whispers = fx && fx.querySelector ? fx.querySelector('#fx-whispers') : null
  const ready = !!(actors && parcels && whispers)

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
  function paintBackground() {
    const bg = svg && svg.querySelector ? svg.querySelector('#bg-layer') : null
    if (!bg) return
    const motes = []
    // Feste Staubpunkte: der Zufall waere bei jedem Render eine andere
    // Werkstatt. Ein Muster, das sich wiederholt, ist ein Muster.
    const seeds = [
      [186, 96, 1.6, 0], [232, 168, 1.1, 2.4], [148, 244, 1.9, 1.1], [268, 62, 1.3, 3.6],
      [352, 128, 1.5, 5.2], [398, 232, 1.2, 2.9], [318, 286, 1.7, 4.4], [446, 84, 1.4, 6.1],
      [520, 196, 1.1, 3.2], [566, 118, 1.6, 7.4], [614, 268, 1.3, 1.8], [488, 330, 1.2, 5.6],
      [252, 356, 1.5, 8.2], [124, 398, 1.8, 2.1], [356, 452, 1.1, 6.8], [604, 420, 1.4, 4.9],
      [700, 148, 1.2, 9.3], [742, 356, 1.6, 3.8], [880, 152, 1.3, 7.9], [916, 402, 1.5, 5.1],
    ]
    for (const [x, y, r, delay] of seeds) {
      motes.push('<circle class="mote" cx="' + x + '" cy="' + y + '" r="' + r + '" style="animation-delay:' + delay + 's"/>')
    }
    bg.innerHTML =
      '<defs>' +
        '<radialGradient id="studio-window" cx="50%" cy="45%" r="60%">' +
          '<stop offset="0%" stop-color="#ffcf8f" stop-opacity=".30"/>' +
          '<stop offset="60%" stop-color="#ffb057" stop-opacity=".10"/>' +
          '<stop offset="100%" stop-color="#ffb057" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="studio-lamp" cx="50%" cy="50%" r="55%">' +
          '<stop offset="0%" stop-color="#ffd79a" stop-opacity=".34"/>' +
          '<stop offset="55%" stop-color="#ffb057" stop-opacity=".12"/>' +
          '<stop offset="100%" stop-color="#ffb057" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="studio-machine" cx="50%" cy="50%" r="55%">' +
          '<stop offset="0%" stop-color="#9ad7ff" stop-opacity=".16"/>' +
          '<stop offset="100%" stop-color="#9ad7ff" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="studio-floor" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#3a281c" stop-opacity="0"/>' +
          '<stop offset="100%" stop-color="#4a3122" stop-opacity=".55"/>' +
        '</linearGradient>' +
      '</defs>' +
      // Fensterlicht von links oben, Lampenschein ueber der Traube, kaltes
      // Maschinenlicht rechts. Drei Washes, kein Bild.
      '<ellipse class="studio-wash window" cx="150" cy="120" rx="330" ry="260" fill="url(#studio-window)"/>' +
      '<ellipse class="studio-wash lamp" cx="470" cy="170" rx="300" ry="250" fill="url(#studio-lamp)"/>' +
      '<ellipse class="studio-wash machine" cx="960" cy="280" rx="190" ry="200" fill="url(#studio-machine)"/>' +
      // Der Teppich unter der Traube: der Raum hat einen Boden, nicht nur
      // eine Flaeche.
      '<ellipse class="studio-rug" cx="470" cy="300" rx="285" ry="165" fill="url(#studio-floor)"/>' +
      // Fenster mit Sprossen.
      '<g class="studio-window">' +
        '<rect x="34" y="34" width="150" height="176" rx="6" fill="#ffcf8f" opacity=".10"/>' +
        '<rect x="34" y="34" width="150" height="176" rx="6" fill="none" stroke="#ffb057" stroke-opacity=".22"/>' +
        '<path d="M 109 34 V 210 M 34 122 H 184" stroke="#ffb057" stroke-opacity=".16"/>' +
      '</g>' +
      // Die Lampe ueber der Traube.
      '<g class="studio-lantern">' +
        '<path d="M 470 0 V 46" stroke="#ffb057" stroke-opacity=".35"/>' +
        '<path d="M 444 70 L 470 44 L 496 70 Z" fill="#ffd79a" opacity=".22"/>' +
        '<circle class="lantern-bulb" cx="470" cy="70" r="7" fill="#ffe6bb" opacity=".55"/>' +
        '<circle class="lantern-bulb halo" cx="470" cy="70" r="26" fill="#ffd79a" opacity=".14"/>' +
      '</g>' +
      motes.join('')
  }

  // Die lebenden Teile: Aura, Wartepfeil, Paketlauf.
  function paintActors(scene) {
    if (!ready) return
    const items = scene.nodes.map((node, index) => {
      const p = slotOf(index)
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
      const p = slotOf(index)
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
    const p = index >= 0 ? slotOf(index) : { x: DAEMON.dx - 120, y: DAEMON.dy - 30 }
    const lines = wrap(whisper.text, 30)
    const w = 240
    const h = 16 + lines.length * 15
    // Die Figuren selbst und ihre Namensschilder: die Blase darf keinen
    // Namen verdecken, sonst weiss niemand, wer spricht.
    const taken = scene.nodes.map((node, i) => {
      const s = slotOf(i)
      return { x: s.x - 44, y: s.y - 44, w: 88, h: 88 }
    })
    for (let i = 0; i < scene.nodes.length; i++) {
      const s = slotOf(i)
      taken.push({ x: s.x - 80, y: s.y + 40, w: 160, h: 58 })
    }
    taken.push({ x: DAEMON.dx - 48, y: DAEMON.dy - 48, w: 96, h: 96 })
    taken.push({ x: 8, y: DAEMON.dy + 40, w: 158, h: 58 })
    taken.push({ x: PROVIDER.px - 64, y: PROVIDER.py - 34, w: 128, h: 68 })
    taken.push({ x: 786, y: DAEMON.dy + 44, w: 208, h: 80 })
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

  return {
    // Einmal beim Start: die Werkstatt steht, danach raeumt CSS auf.
    mount() {
      if (!ready) return
      paintBackground()
    },
    // Bei jeder Abfrage: die lebenden Teile nachfuehren, nicht neu bauen.
    render(scene, whisper) {
      if (!ready) return
      paintActors(scene)
      paintParcels(scene)
      paintWhisper(whisper, scene)
    },
    ready,
  }
}