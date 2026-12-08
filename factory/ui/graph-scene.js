// Szene der Graph-Ansicht: baut die SVG-Teile als reine Funktionen. Kein
// Zustand, kein DOM — die Komposition in graph.js entscheidet, was gezeichnet
// wird, und reicht Daten hinein. Markup, Klassen und Texte sind unveraendert.
import { glyphFor, identity } from '/ui/characters.js'
import { assignPortraits, portraitById } from '/ui/cast.js'
import { nodeStatus } from '/ui/scene.js'
import { esc } from '/ui/core.js'
import { fmtNum } from '/ui/format.js'
import { W, H, SLOTS, bubbleLines, edgeWidth, providerLabel, shortTask } from '/ui/graph-geometry.js'
import { BRIDGE_STRIP } from '/ui/bridges.js'
import { deriveNodeSkillBadge, normalizeAnimSpec, progressionForNode, renderCustomSkillFxMarkup, resolveActiveSkillActivations } from '/ui/progression.js'

export function tierGuides({ hierarchyActive = false } = {}) {
  if (!hierarchyActive) return ''
  const lanes = [
    { x: 266, label: 'STEUERUNG' },
    { x: 458, label: 'AUSFÜHRUNG' },
    { x: 644, label: 'PRÜFUNG' },
  ]
  const dividers = [362, 551]
  return '<g class="tier-guides" aria-hidden="true">' +
    dividers.map((x) =>
      '<line x1="' + x + '" y1="30" x2="' + x + '" y2="' + (H - 40) + '"/>',
    ).join('') +
    lanes.map((lane) =>
      '<text class="tier-label" x="' + lane.x + '" y="24" text-anchor="middle">' + lane.label + '</text>',
    ).join('') +
  '</g>'
}

export function ownerPlate({ dy, mainPosts, currentJob }) {
  return '<g>' +
    '<circle cx="86" cy="' + dy + '" r="34" fill="hsl(74 55% 12%)" stroke="hsl(74 70% 42%)" stroke-width="1.2"/>' +
    '<circle class="ring" cx="86" cy="' + dy + '" r="44" stroke="hsl(74 70% 55%)"/>' +
    '<text class="glyph" x="86" y="' + (dy + 4) + '" text-anchor="middle" fill="hsl(74 70% 80%)">OWN</text>' +
    '<defs><clipPath id="clip-owner"><circle cx="86" cy="' + dy + '" r="34"/></clipPath></defs>' +
    '<image class="portrait" href="' + portraitById('vannon') + '" x="52" y="' + (dy - 34) + '" width="68" height="68" preserveAspectRatio="xMidYMid slice" clip-path="url(#clip-owner)"/>' +
    '<rect class="plate" x="10" y="' + (dy + 44) + '" width="152" height="52" rx="10"/>' +
    '<text class="plate-name" x="86" y="' + (dy + 62) + '" text-anchor="middle">orchestrator</text>' +
    '<text class="plate-role" x="86" y="' + (dy + 76) + '" text-anchor="middle">main · ' + mainPosts + ' beiträge</text>' +
    '<text class="plate-status" x="86" y="' + (dy + 89) + '" text-anchor="middle" fill="var(--dim)">' + (currentJob ? 'arbeitet' : 'bereit') + '</text>' +
    '</g>'
}

// Agenten sind untereinander über das Forum verbunden: offen, gelesen, geantwortet.
export function forumEdges({ pairs, nodeOfRole, posOf }) {
  const parts = []
  for (const [key, edge] of pairs) {
    const [a, b] = edge.from && edge.to ? [edge.from, edge.to] : key.split('|')
    const idA = nodeOfRole.get(a)
    const idB = nodeOfRole.get(b)
    if (!idA || !idB) continue
    if (edge.state === 'done' && edge.count < 3) continue
    const p1 = posOf.get(idA)
    const p2 = posOf.get(idB)
    if (!p1 || !p2) continue
    const col = edge.state === 'open' ? 'var(--warn)' : edge.state === 'fetched' ? '#9fd4ff' : edge.state === 'seen' ? 'var(--paper)' : 'var(--signal)'
    const w = 0.9 + Math.min(1.2, edge.count * 0.25)
    const mx = (p1.x + p2.x) / 2 + 70
    const my = (p1.y + p2.y) / 2
    const arc = 'M ' + p1.x + ' ' + p1.y + ' Q ' + mx + ' ' + my + ' ' + p2.x + ' ' + p2.y
    const messageMark = edge.state === 'open'
      ? (() => {
          const x = p1.x * 0.25 + mx * 0.5 + p2.x * 0.25
          const y = p1.y * 0.25 + my * 0.5 + p2.y * 0.25
          const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI
          return '<g class="forum-envelope" transform="translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + angle.toFixed(1) + ')">' +
            '<title>Ungelesene Nachricht: ' + esc(a + ' ↔ ' + b) + '</title>' +
            '<rect x="-7" y="-4.5" width="14" height="9" rx="1.2"/>' +
            '<path d="M -6 -3.5 L 0 1.4 L 6 -3.5"/>' +
          '</g>'
        })()
      : ''
    parts.push('<path class="edge ' + (edge.state === 'open' ? 'flow live' : edge.state === 'done' ? '' : 'flow') + '" style="--dur:2.4s;color:' + col + ';opacity:' + (edge.state === 'done' ? '.16' : '.55') + '" stroke-width="' + w.toFixed(2) + '" d="' + arc + '"><title>' + esc(a + ' ↔ ' + b + ' · ' + edge.count + '× · ' + edge.state) + '</title></path>' + messageMark)
  }
  return parts
}

// Delegation ist keine Forum-Kante: eigener Strich, eigene Farbe, direkt
// aus parentId. Ein Parent ausserhalb der 50er-Statusliste fehlt ehrlich,
// statt als erfundene Kante zu erscheinen.
export function delegationEdges({ jobs, roleOfJob, nodeOfRole, posOf }) {
  const parts = []
  const seenDeleg = new Set()
  for (const job of jobs) {
    if (!job.parentId) continue
    const parentRole = roleOfJob.get(job.parentId)
    if (!parentRole) continue
    const idA = nodeOfRole.get(parentRole)
    const idB = nodeOfRole.get(job.role)
    if (!idA || !idB || idA === idB) continue
    const dkey = parentRole + '>' + job.role
    if (seenDeleg.has(dkey)) continue
    seenDeleg.add(dkey)
    const p1 = posOf.get(idA)
    const p2 = posOf.get(idB)
    if (!p1 || !p2) continue
    const mx = (p1.x + p2.x) / 2 - 36
    const my = (p1.y + p2.y) / 2 - 28
    const task = shortTask(job.task || job.goal || job.title || '', 22)
    const title = 'Delegation ' + parentRole + ' → ' + job.role + (task ? ' · ' + task : '')
    parts.push('<path class="edge flow" stroke-dasharray="5 4" style="--dur:1.8s;color:#c9b8ff;opacity:.62" stroke-width="1.25" d="M ' + p1.x + ' ' + p1.y + ' Q ' + mx + ' ' + my + ' ' + p2.x + ' ' + p2.y + '"><title>' + esc(title) + '</title></path>')
    if (task) {
      parts.push('<text class="edge-tag deleg-task" x="' + Math.round((p1.x + p2.x) / 2) + '" y="' + Math.round((p1.y + p2.y) / 2 - 16) + '" text-anchor="middle">' + esc(task) + '</text>')
    }
  }
  return parts
}

export function renderAgentSkillStrip({ x, y, skillPool, activationMap = new Map() }) {
  const capacity = Math.max(4, Math.min(6, Number(skillPool?.capacity || 4)))
  const skills = Array.isArray(skillPool?.skills) ? skillPool.skills : []
  const candidates = Array.isArray(skillPool?.fusionCandidates) ? skillPool.fusionCandidates : []
  const isFull = typeof skillPool?.isFull === 'boolean' ? skillPool.isFull : skills.length >= capacity
  const eligible = candidates.find((c) => Array.isArray(c?.skillIds) && c.skillIds.length >= 2) || null
  const fuseIds = new Set(eligible?.skillIds || [])
  const fusionReady = Boolean(isFull && skills.length >= capacity && eligible)

  const totalW = capacity >= 6 ? 174 : capacity === 5 ? 166 : 156
  const gap = 3
  const boxW = Number(((totalW - gap * (capacity - 1)) / capacity).toFixed(2))
  const startX = Number((x - totalW / 2).toFixed(2))
  const boxY = y + 98
  const boxH = 22

  const fusionTitle = fusionReady && eligible?.targetName
    ? '<title>' + esc('Pool voll · ⚡ Secret Power Fusion bereit: ' + eligible.targetName) + '</title>'
    : ''

  const fusionHalo = fusionReady
    ? '<rect class="skill-fusion-signal" x="' + (startX - 3) + '" y="' + (boxY - 3) + '" width="' + (totalW + 6) + '" height="' + (boxH + 6) + '" rx="6"/>' +
      '<g class="skill-fusion-pill" transform="translate(' + (startX + totalW - 2) + ',' + (boxY - 4) + ')">' +
        '<rect x="-22" y="-7" width="44" height="13" rx="6.5"/>' +
        '<text x="0" y="2.5" text-anchor="middle">⚡ FUSION</text>' +
      '</g>'
    : ''

  const slotsMarkup = Array.from({ length: capacity }, (_, idx) => {
    const bx = Number((startX + idx * (boxW + gap)).toFixed(2))
    const sk = skills[idx]
    if (!sk) {
      return '<g class="skill-slot is-empty">' +
        '<title>Freier Skill-Slot ' + (idx + 1) + ' / ' + capacity + '</title>' +
        '<rect class="skill-slot-box is-empty" x="' + bx + '" y="' + boxY + '" width="' + boxW + '" height="' + boxH + '" rx="4"/>' +
        '<text class="skill-slot-empty" x="' + (bx + boxW / 2).toFixed(2) + '" y="' + (boxY + 14) + '" text-anchor="middle">·</text>' +
      '</g>'
    }
    const isCand = fusionReady && fuseIds.has(sk.id)
    const activeAct = activationMap.get(sk.skillKey) || activationMap.get(sk.name) || null
    const actAnim = activeAct ? normalizeAnimSpec(activeAct.animationSpec || sk.animationSpec) : null
    const cls = (sk.isSecretPower ? ' is-secret' : '') + (isCand ? ' is-fuse' : '') + (activeAct ? ' is-activated' : '')
    const slotStyle = actAnim
      ? ' style="--fx-c1:' + esc(actAnim.primaryColor) + ';--fx-c2:' + esc(actAnim.secondaryColor) + ';--fx-dur:' + actAnim.durationMs + 'ms"'
      : ''
    const shortName = shortTask(sk.shortLabel || sk.name, capacity >= 6 ? 4 : 6)
    const tooltip = sk.name + ' · Lv.' + sk.level + ' · ' + sk.originWork + ' (' + sk.xp + '/' + sk.nextXp + ' XP)' + (activeAct ? ' · ⚡ Fähigkeit aktiviert' : '')
    return '<g class="skill-slot' + cls + '" data-skill-key="' + esc(sk.skillKey) + '"' + (activeAct ? ' data-activated="1"' : '') + slotStyle + '>' +
      '<title>' + esc(tooltip) + '</title>' +
      '<rect class="skill-slot-box' + cls + '" x="' + bx + '" y="' + boxY + '" width="' + boxW + '" height="' + boxH + '" rx="4"/>' +
      '<text class="skill-slot-head" x="' + (bx + boxW / 2).toFixed(2) + '" y="' + (boxY + 9.2) + '" text-anchor="middle">' + esc(sk.icon || '◆') + ' Lv.' + esc(String(sk.level)) + '</text>' +
      '<text class="skill-slot-label" x="' + (bx + boxW / 2).toFixed(2) + '" y="' + (boxY + 18.5) + '" text-anchor="middle">' + esc(shortName) + '</text>' +
    '</g>'
  }).join('')

  return '<g class="skill-slot-bar' + (fusionReady ? ' fusion-ready' : '') + (activationMap.size ? ' has-activated' : '') + '" data-fusion-ready="' + (fusionReady ? '1' : '0') + '" data-slots-used="' + skills.length + '" data-slots-cap="' + capacity + '">' +
    fusionTitle +
    fusionHalo +
    slotsMarkup +
  '</g>'
}

export function agentNodes({ nodes, posOf, view, currentJob, jobs, now, runningRoles, pingState, upEst, upTok, stroke, dur, dx, dy, progression = null, recentEvents = [] }) {
  const parts = []
  // Ein Gesicht pro Instanz, nicht pro Rolle. Die Zuweisung laeuft ueber alle
  // sichtbaren Knoten und ist bei gleicher Menge stabil; bei Kollision rueckt
  // die ID auf den naechsten freien Poolplatz.
  const portraits = assignPortraits(nodes.map((node) => ({ id: node.id, role: node.role })))
  nodes.forEach((agent) => {
    const role = agent.role
    // Kuro/Aoi sind Namen, keine zweite Knotenfarbe: der Tooltip nennt sie,
    // das sichtbare Label bleibt die Rolle. Zwei Instanzen teilen den Namen.
    const person = identity(role, portraits.get(String(agent.id)))
    const p = posOf.get(agent.id)
    const x = p.x, y = p.y
    // Der Zustand kommt aus scene.js: Buehne, Effektebene und Teamleiste
    // muessen dasselbe ueber diese Figur sagen. Vorher stand die Rechnung
    // hier im Zeichner — und die lebende Ebene haette sie ein zweites Mal
    // gebraucht.
    const state = nodeStatus(agent, { nodes, currentJob, jobs, now, runningRoles, pingState })
    const { onDuty, runningHere, active, justDone, done, tokens, st, jobCount, doppelt } = state
    const handoff = currentJob && onDuty
      ? '<text class="edge-tag" x="' + x + '" y="' + (y - 46) + '" text-anchor="middle">' + upEst + fmtNum(upTok) + ' tok · ' +
        Math.max(1, Math.round((currentJob.contextBytes || 0) / 1024)) + 'k ctx</text>'
      : ''
    const w = edgeWidth(tokens)
    const mainCol = st === 'open' ? 'var(--warn)' : st === 'seen' ? 'var(--paper)' : 'var(--signal)'
    const mainW = (1 + Math.min(4, jobCount * 0.55)).toFixed(2)
    // Statuswort wie im Zielbild: eine Zeile, die den Zustand erzaehlt.
    const { word, wordCol } = state
    const nodeProgress = progressionForNode(agent, progression)
    const skillPool = nodeProgress?.skillPool || null
    const activeActivations = resolveActiveSkillActivations(agent, jobs, progression, recentEvents, now)
    const activationMap = new Map()
    for (const activation of activeActivations) {
      if (activation.skillKey) activationMap.set(activation.skillKey, activation)
      if (activation.skillName) activationMap.set(activation.skillName, activation)
    }
    const skillStrip = renderAgentSkillStrip({ x, y, skillPool, activationMap })
    const customFxMarkup = renderCustomSkillFxMarkup({ x, y, activations: activeActivations })
    const skillBadge = deriveNodeSkillBadge(agent, skillPool, recentEvents, now, activeActivations)
    const skillPop = skillBadge
      ? (() => {
          const popY = handoff ? y - 68 : y - 54
          const width = Math.max(96, Math.min(206, Math.round(skillBadge.text.length * 6.1 + 22)))
          const fx = skillBadge.animationSpec || null
          const popStyle = fx
            ? ' style="--fx-c1:' + esc(fx.primaryColor) + ';--fx-c2:' + esc(fx.secondaryColor) + ';--fx-dur:' + fx.durationMs + 'ms"'
            : ''
          return '<g class="skill-pop-badge is-' + esc(skillBadge.kind) + (skillBadge.kind === 'activated' ? ' skill-activated-banner' : '') + '" data-skill-pop="' + esc(skillBadge.key) + '"' + popStyle + '>' +
            '<rect x="' + (x - width / 2) + '" y="' + (popY - 13) + '" width="' + width + '" height="18" rx="9"/>' +
            '<text x="' + x + '" y="' + (popY - 1) + '" text-anchor="middle">' + esc(skillBadge.text) + '</text>' +
          '</g>'
        })()
      : ''
    // Kanten sind Naehte, keine Leuchtraehen: nur die gerade laufende
    // Verbindung traegt Farbe und Licht, der Rest bleibt Haarstrich.
    parts.push('<path class="edge ' + (runningHere ? 'flow live' : 'faint') + '" style="--dur:' + dur + ';color:' + (runningHere ? mainCol : 'var(--paper)') + ';opacity:' + (runningHere ? '.8' : '.45') + '" stroke-width="' + (runningHere ? mainW : '1.1') + '" d="M 120 ' + dy + ' C ' + (150 + (x - 86) * 0.3) + ' ' + dy + ', ' + (x - 120) + ' ' + y + ', ' + (x - 34) + ' ' + y + '"/>')
    const trunk = 'M ' + (x + 34) + ' ' + y + ' C ' + (x + 140) + ' ' + y + ', ' + (dx - 170) + ' ' + dy + ', ' + (dx - 44) + ' ' + dy
    parts.push('<path class="edge ' + (runningHere ? 'flow live' : 'faint') + '" style="--dur:' + dur + ';color:' + (runningHere ? stroke : 'var(--paper)') + ';opacity:' + (runningHere ? '.85' : '.26') + '" stroke-width="' + (runningHere ? Math.min(2.6, w).toFixed(2) : '0.9') + '" d="' + trunk + '"/>')
    // Das Gesicht ist die Figur, der Ring ihre Identitaetsfarbe. Der Glyph
    // bleibt darunter liegen: faellt das Bild aus, steht der Monogramm-Rest da
    // statt eines leeren Kreises.
    const ring = person.accent
    const clip = 'clip-' + String(agent.id).replace(/[^a-z0-9-]/gi, '')
    parts.push('<g class="agent' + (active ? ' active' : '') + (justDone ? ' just-done' : '') + (agent.id === view.focusAgent ? ' focus' : '') + '" data-agent="' + esc(agent.id) + '" style="cursor:pointer">' +
      '<title>' + esc(agent.role + (person.name !== agent.role ? ' · ' + person.name : '') + ' · ' + agent.owner + ' · ' + (agent.jobs || 0) + ' jobs · ' + fmtNum(agent.tokens || 0) + ' tok' + (agent.state === 'declared' ? ' · deklariert' : '')) + '</title>' +
      handoff +
      skillPop +
      customFxMarkup +
      '<defs><clipPath id="' + clip + '"><circle cx="' + x + '" cy="' + y + '" r="30"/></clipPath></defs>' +
      '<circle cx="' + x + '" cy="' + y + '" r="30" fill="#171009" stroke="' + ring + '" stroke-opacity=".5" stroke-width="1"/>' +
      '<text class="glyph" aria-hidden="true" x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" fill="' + ring + '">' + esc(glyphFor(role)) + '</text>' +
      '<image class="portrait" href="' + person.portrait + '" x="' + (x - 30) + '" y="' + (y - 30) + '" width="60" height="60" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + clip + ')"/>' +
      '<circle class="ring" cx="' + x + '" cy="' + y + '" r="38" stroke="' + ring + '"/>' +
      '<rect class="plate" x="' + (x - 76) + '" y="' + (y + 44) + '" width="152" height="52" rx="10"/>' +
      '<text class="plate-name" x="' + x + '" y="' + (y + 62) + '" text-anchor="middle">' + esc(doppelt ? person.name + ' · ' + agent.id.slice(-3) : person.name) + '</text>' +
      '<text class="plate-role" x="' + x + '" y="' + (y + 76) + '" text-anchor="middle">' + esc(role + (agent.owner && agent.owner !== 'main' ? ' · ' + agent.owner : '') + (agent.state === 'declared' ? ' · deklariert' : '')) + '</text>' +
      '<text class="plate-status" x="' + x + '" y="' + (y + 89) + '" text-anchor="middle" fill="' + wordCol + '">' + word + '</text>' +
      (st === 'open' ? '<circle cx="' + (x + 24) + '" cy="' + (y - 24) + '" r="5" fill="var(--warn)"/>' : '') +
      (st === 'done' ? '<circle cx="' + (x + 24) + '" cy="' + (y - 24) + '" r="3.2" fill="var(--signal)" opacity=".75"/>' : '') +
      skillStrip +
      '</g>')
  })
  return parts
}

// Neue Forumspost als Sprechblase an der Figur, die sie geschrieben hat.
// Unter der oberen Reihe, ueber der unteren — nie in die Nachbarreihe.
export function speechBubble({ threads, nodeOfRole, posOf, nodes, dx, dy, px, py }) {
  const newest = threads.length ? threads[threads.length - 1] : null
  const speaker = newest && newest.author && newest.author !== 'main' ? nodeOfRole.get(newest.author) : null
  const sp = speaker ? posOf.get(speaker) : null
  if (!sp || !newest) return ''
  const lines = bubbleLines(newest.title, 30)
  const bw = 264
  const bh = 30 + lines.length * 18
  // Die Blase wird gegen belegte Rechtecke platziert, nicht gegen zwei
  // x-Grenzen: sonst schneidet sie in Slot 3 die Daemon-Raute und in Slot 2
  // die Nachbarplatte. Reihenfolge: unten, oben, rechts, links.
  const overlaps = (a, b) => a.x < b.x + b.w + 8 && a.x + a.w + 8 > b.x && a.y < b.y + b.h + 8 && a.y + a.h + 8 > b.y
  const blockers = nodes.map((a) => {
    const p = posOf.get(a.id)
    return { x: p.x - 76, y: p.y + 44, w: 152, h: 52 }
  })
  blockers.push(
    { x: 10, y: dy + 44, w: 152, h: 52 },
    { x: dx - 44, y: dy - 44, w: 88, h: 88 },
    { x: px - 60, y: py - 31, w: 120, h: 62 },
    // Schluesselspur samt Zaehlerzeile: dort steht Text, keine Blase.
    { x: 790, y: dy + 50, w: 200, h: 70 },
    // Die Kartenreihe oben rechts: dort stehen die Ereigniskarten.
    { x: BRIDGE_STRIP.x, y: BRIDGE_STRIP.y, w: BRIDGE_STRIP.w, h: BRIDGE_STRIP.h },
  )
  const clampSpot = (r) => ({
    x: Math.max(10, Math.min(W - bw - 10, r.x)),
    y: Math.max(10, Math.min(H - 14 - bh, r.y)),
    w: bw,
    h: bh,
  })
  const spots = [
    { x: sp.x - bw / 2, y: sp.y + 96 + 12 },
    { x: sp.x - bw / 2, y: sp.y - 30 - 12 - bh },
    { x: sp.x + 46, y: sp.y - bh / 2 },
    { x: sp.x - 46 - bw, y: sp.y - bh / 2 },
  ].map(clampSpot)
  const spot = spots.find((r) => !blockers.some((b) => overlaps(r, b))) || spots[0]
  const bx = spot.x
  const by = spot.y
  // Der Schwanz zeigt zum Gesicht: unten -> nach oben, oben -> nach unten,
  // seitlich -> zur Seite. Er sitzt immer auf der Kante zur Figur.
  const tail = (() => {
    const tx = Math.max(bx + 18, Math.min(bx + bw - 18, sp.x))
    const ty = Math.max(by + 14, Math.min(by + bh - 14, sp.y))
    if (by + bh <= sp.y) return '<path d="M ' + (tx - 9) + ' ' + (by + bh) + ' L ' + (tx + 9) + ' ' + (by + bh) + ' L ' + tx + ' ' + (by + bh + 11) + ' Z"/>'
    if (by >= sp.y) return '<path d="M ' + (tx - 9) + ' ' + by + ' L ' + (tx + 9) + ' ' + by + ' L ' + tx + ' ' + (by - 11) + ' Z"/>'
    if (bx >= sp.x) return '<path d="M ' + bx + ' ' + (ty - 9) + ' L ' + bx + ' ' + (ty + 9) + ' L ' + (bx - 11) + ' ' + ty + ' Z"/>'
    return '<path d="M ' + (bx + bw) + ' ' + (ty - 9) + ' L ' + (bx + bw) + ' ' + (ty + 9) + ' L ' + (bx + bw + 11) + ' ' + ty + ' Z"/>'
  })()
  return '<g class="bubble">' +
    '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="12"/>' + tail +
    '<text class="bubble-who" x="' + (bx + 14) + '" y="' + (by + 18) + '">' + esc((identity(newest.author).name || newest.author) + ' · ' + String(newest.status || 'offen')) + '</text>' +
    lines.map((l, i) => '<text class="bubble-title" x="' + (bx + 14) + '" y="' + (by + 38 + i * 18) + '">' + esc(l) + '</text>').join('') +
    '</g>'
}

export function daemonNode({ dx, dy, live, currentJob, recentJob }) {
  return '<g>' +
    '<polygon class="core' + (live ? ' on' : '') + '" points="' + dx + ',' + (dy - 44) + ' ' + (dx + 44) + ',' + dy + ' ' + dx + ',' + (dy + 44) + ' ' + (dx - 44) + ',' + dy + '"/>' +
    '<text class="node-label on" x="' + dx + '" y="' + (dy + 3) + '" text-anchor="middle">FACTORY</text>' +
    '<text class="node-label" x="' + dx + '" y="' + (dy + 62) + '" text-anchor="middle">' + (currentJob ? 'arbeitet' : recentJob ? 'nachlauf' : 'bereit') + '</text>' +
    '</g>'
}

export function providerNode({ px, py, live, stroke, status }) {
  const name = providerLabel(status.provider)
  return '<g>' +
    '<rect class="provider" x="' + (px - 60) + '" y="' + (py - 31) + '" width="120" height="62" rx="6" fill="#0f1115" stroke="' + (live ? stroke : 'var(--hair)') + '"/>' +
    '<text class="node-label on" x="' + px + '" y="' + (py - 4) + '" text-anchor="middle">' + esc(name) + '</text>' +
    '<text class="edge-tag" x="' + px + '" y="' + (py + 12) + '" text-anchor="middle">' + esc((status.provider?.model || '').split('/').pop().slice(0, 13) + '…') + '</text>' +
    '</g>'
}

// Upstream / Downstream
// Die Daemon-Provider-Schleife bleibt eine Linse, kein Halo: zwei ruhige
// Boegen ueber und unter der Schluesselspur.
export function lanes({ dx, dy, px, py, stroke, live, dur, upW, downW, upEst, upTok, downTok, keys, totalRpm, limit, cooling, host }) {
  const parts = []
  const upPath = 'M ' + (dx + 24) + ' ' + (dy - 30) + ' C ' + (dx + 50) + ' ' + (dy - 96) + ', ' + (px - 96) + ' ' + (py - 96) + ', ' + (px - 78) + ' ' + (py - 31)
  const downPath = 'M ' + (px - 78) + ' ' + (py + 31) + ' C ' + (px - 96) + ' ' + (py + 96) + ', ' + (dx + 50) + ' ' + (dy + 96) + ', ' + (dx + 24) + ' ' + (dy + 30)
  const laneLive = live ? 'flow live' : 'faint'
  parts.push('<path class="edge ' + laneLive + '" style="--dur:' + dur + ';color:' + stroke + '" stroke-width="' + upW.toFixed(2) + '" d="' + upPath + '"/>')
  parts.push('<path class="edge ' + laneLive + '" style="--dur:' + dur + ';color:' + stroke + '" stroke-width="' + downW.toFixed(2) + '" d="' + downPath + '"/>')
  parts.push('<text class="edge-tag" x="' + (dx + 90) + '" y="' + (dy - 128) + '">anfrage <tspan fill="#e8e4dc">' + upEst + fmtNum(upTok) + '</tspan> tok</text>')
  parts.push('<text class="edge-tag" x="' + (dx + 90) + '" y="' + (dy + 136) + '">zuletzt <tspan fill="#e8e4dc">' + fmtNum(downTok) + '</tspan> tok</text>')
  parts.push('<text class="edge-tag" x="' + px + '" y="' + (py + 68) + '" text-anchor="middle">' +
    (keys.length ? totalRpm + '/' + limit + ' rpm' + (cooling ? ' · cooldown' : '') : 'keine schlüssel') + '</text>')
  if (/^(127\.|localhost|0\.0\.0\.0|::1)/.test(host)) {
    parts.push('<text class="edge-tag" x="' + px + '" y="' + (py + 104) + '" text-anchor="middle">über lokalen stub</text>')
  }
  return parts
}

// Schlüssel als Routing-Hops zwischen Daemon und Provider. Die Details
// stehen im Tooltip und im Schlüssel-Panel; hier zaehlt nur der Weg.
export function keyTrack({ keys, dy, currentJob, view }) {
  const parts = []
  const hopN = Math.min(keys.length, 4)
  keys.slice(0, 4).forEach((k, i) => {
    const kr = k.rpm / Math.max(1, k.learnedLimit)
    const col = k.cooldownMs || kr > 0.9 ? 'var(--bad)' : kr > 0.6 ? 'var(--warn)' : 'var(--signal)'
    const kx = 878
    const ky = dy + (i - (hopN - 1) / 2) * 32
    // Vorher stand hier `runningJob` — seit der Umbenennung auf `currentJob`
    // ein ReferenceError, sobald ein Schluessel existiert. Kein Test sah es,
    // weil die Graph-Suite ohne Schluessel laeuft.
    const gerade = (currentJob && currentJob.key === k.key) || view.focusKey === k.key
    parts.push('<circle class="keydot' + (k.inflight || gerade ? ' hot' : '') + '" cx="' + kx + '" cy="' + ky + '" r="' + (gerade ? 8 : 5.8) + '" stroke="' + col + '" stroke-width="' + (gerade ? 2.2 : 1.5) + '"><title>' +
      esc(k.key + ' · ' + k.rpm + '/' + k.learnedLimit + ' rpm · ' + fmtNum(k.tpm || 0) + ' tpm · ' + k.latency + ' ms · ' + (k.inflight || 0) + ' live') + '</title></circle>')
  })
  if (keys.length) {
    parts.push('<text class="edge-tag" x="878" y="' + (dy + 98) + '" text-anchor="middle">' +
      keys.length + ' schlüssel · ' + keys.filter((k) => k.inflight).length + ' live</text>')
  }
  return parts
}
