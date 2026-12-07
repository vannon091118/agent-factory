// Graph-/Netzansicht: Komposition der SVG-Domaene der UI. Die Geometrie liegt
// in graph-geometry.js, die Szene (Platten, Kanten, Blase, Spuren) in
// graph-scene.js, die Rechnung (welche Agenten, welche Pings, welche Paare)
// in scene.js. Der Aufrufer reicht Status, Routing, Board und den fokussierten
// View-Zustand hinein; hier wird nur entschieden, WAS gezeichnet wird, und
// zwar aus denselben Daten wie vorher.
//
// Die SVG hat drei Ebenen: #bg-layer (Werkstatt), #graph-layer (dieser
// Inhalt), #fx-layer (das Leben). Nur die mittlere wird hier geschrieben —
// die anderen bleiben stehen, damit ihre Animationen nicht jedes Mal neu
// beginnen.
import { $ } from '/ui/core.js'
import { swarmScene } from '/ui/scene.js'
import { buildProgressionIndex, progressionForNode } from '/ui/progression.js'
import { W, H, DAEMON, PROVIDER, edgeWidth, loadState, shortTask } from '/ui/graph-geometry.js'
import {
  agentNodes,
  daemonNode,
  delegationEdges,
  forumEdges,
  keyTrack,
  lanes,
  ownerPlate,
  providerNode,
  speechBubble,
  tierGuides,
} from '/ui/graph-scene.js'

export function renderGraph(status, routing, board = { threads: [] }, view = {}) {
  const host = status.baseUrlHost || status.provider?.host || ''
  const svg = $('graph')
  const keys = routing.keys || []
  const totalRpm = keys.reduce((s, k) => s + k.rpm, 0)
  const limit = Math.max(1, keys.reduce((s, k) => s + k.learnedLimit, 0))
  const ratio = totalRpm / limit
  const cooling = keys.some((k) => k.cooldownMs)

  // Die Schwarm-Rechnung steht in scene.js: Buehne und Effektebene lesen
  // dieselben Knoten, dieselben Pings und dieselben Paare. Vorher stand die
  // Rechnung hier, und die lebende Ebene haette sie ein zweites Mal gebraucht.
  const scene = swarmScene(status, board)
  const { jobs, threads, nodes, pingState, pairs, currentJob, recentJob } = scene
  const activeCount = scene.activeCount
  const progressionIndex = buildProgressionIndex(view.progression)
  // Die Szene bleibt fuer die lebende Ebene liegen: sie rechnet dieselbe
  // Wahrheit, ohne sie ein zweites Mal zu bauen.
  view.scene = scene
  const live = !!currentJob || !!recentJob
  const last = jobs.find((j) => j.tokens > 0) || jobs[0]
  // Laufende Anfrage: Schaetzung aus der Prompt-Groesse, sichtbar als "~" markiert.
  const upTok = currentJob ? Math.round((currentJob.promptChars || 0) / 4) : last?.tokens || 0
  const upEst = currentJob ? '~' : ''
  const downTok = last?.completion || 0

  const color = loadState(ratio, cooling)
  const sig = JSON.stringify([
    view.focusAgent, view.focusKey,
    jobs.map((j) => [j.id, j.parentId || null, j.provider || null, j.state, j.finishedAt || null, shortTask(j.task || j.goal || '', 24)]),
    activeCount,
    nodes.map((agent) => {
      const pool = progressionForNode(agent, progressionIndex)?.skillPool
      return [agent.id, pool?.capacity || 0, pool?.used || 0, (pool?.skills || []).map((skill) => [skill.id, skill.level, skill.xp, skill.isSecretPower, skill.animationSpec?.preset || '', skill.animationSpec?.primaryColor || '', skill.activationCount || 0])]
    }),
    (progressionIndex.recentActivations || []).map((activation) => [activation.id, activation.jobId, activation.skillKey, activation.createdAt]),
    (view.recentEvents || []).filter((event) => String(event.type || '').startsWith('skill.')).slice(-16).map((event) => [event.id, event.type, event.t]),
    nodes.map((a) => {
      const p = scene.posOf.get(a.id)
      return [a.id, a.role, a.owner, a.jobs, a.tokens, pingState.get(a.role) || null, p?.x || 0, p?.y || 0, scene.nodeTiers.get(a.id) || 0]
    }),
    [...pairs].map(([k, v]) => [k, v.count, v.state, v.from || null, v.to || null]),
    scene.hierarchyActive,
    live, totalRpm, limit, cooling, upTok, downTok, status.provider, status.running, status.dynamic,
    keys.map((k) => [k.key, k.rpm, k.learnedLimit, k.cooldownMs, k.tpm, k.inflight]),
    threads.length ? [threads[threads.length - 1].id, threads[threads.length - 1].title] : null,
  ])
  if (sig === view.graphSig) return
  view.graphSig = sig

  // 1060x560: die Buehne ist drei Rasterzeilen hoch, also darf der Schwarm
  // stehen statt zu kleben. Sechs Gesichter bekommen hier 60 Einheiten
  // Durchmesser, rund 50 Pixel im Desktop-Raster.
  if (typeof svg.setAttribute === 'function') svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H)
  const { dx, dy } = DAEMON
  const { px, py } = PROVIDER
  const stroke = color === 'bad' ? 'var(--bad)' : color === 'warm' ? 'var(--warn)' : 'var(--signal)'
  const upW = edgeWidth(upTok)
  const downW = edgeWidth(downTok)
  const dur = (ratio > 0.75 ? 0.9 : 1.6) + 's'
  const parts = []

  parts.push('<defs><radialGradient id="aura"><stop offset="0%" stop-color="' + (color === 'signal' ? '#d7ff3f' : color === 'warm' ? '#ffb84d' : '#ff5d5d') + '" stop-opacity=".35"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient></defs>')
  parts.push('<ellipse cx="' + dx + '" cy="' + dy + '" rx="250" ry="200" fill="url(#aura)" opacity="' + (live ? 0.5 : 0.16) + '"/>')
  const { posOf, nodeOfRole, roleOfJob, hierarchyActive } = scene
  const guideMarkup = tierGuides({ hierarchyActive })
  const mainPosts = threads.filter((t) => t.author === 'main').length +
    threads.reduce((n, t) => n + (t.comments || []).filter((c) => c.author === 'main').length, 0)

  // Der Eigentuemer steht als Erstes — mit einer Kante zu jedem Agenten.
  if (guideMarkup) parts.push(guideMarkup)
  parts.push(ownerPlate({ dy, mainPosts, currentJob }))
  parts.push(...forumEdges({ pairs, nodeOfRole, posOf }))
  parts.push(...delegationEdges({ jobs, roleOfJob, nodeOfRole, posOf }))
  parts.push(...agentNodes({ nodes, posOf, view, currentJob, jobs, now: Date.now(), runningRoles: scene.runningRoles, pingState, upEst, upTok, stroke, dur, dx, dy, progression: progressionIndex, recentEvents: view.recentEvents || [] }))
  const bubble = speechBubble({ threads, nodeOfRole, posOf, nodes, dx, dy, px, py })
  if (bubble) parts.push(bubble)
  parts.push(daemonNode({ dx, dy, live, currentJob, recentJob }))
  parts.push(providerNode({ px, py, live, stroke, status }))
  parts.push(...lanes({ dx, dy, px, py, stroke, live, dur, upW, downW, upEst, upTok, downTok, keys, totalRpm, limit, cooling, host }))
  parts.push(...keyTrack({ keys, dy, currentJob, view }))
  if (activeCount > nodes.length) {
    parts.push('<text class="edge-tag" x="16" y="' + (H - 14) + '">+' + (activeCount - nodes.length) + ' weitere in der Akte</text>')
  }
  parts.push('<text class="edge-tag" x="' + (W / 2 + 140) + '" y="' + (H - 14) + '" text-anchor="middle">dicke = payload · farbe = auslastung · tasktext = delegation</text>')

  // Nur die mittlere Ebene wird geschrieben. Im Test-Shim (Mini-DOM ohne
  // querySelector) gibt es keine Ebenen — dann wandert alles in die SVG
  // selbst, damit die Abnahme denselben Inhalt sieht.
  const layer = svg && svg.querySelector ? svg.querySelector('#graph-layer') : null
  if (layer) layer.innerHTML = parts.join('')
  else svg.innerHTML = parts.join('')

  $('net-hint').textContent = currentJob
    ? 'arbeitet · ' + String(currentJob.id).slice(-10) + ' · ' + totalRpm + ' rpm'
    : recentJob ? 'nachlauf · ' + totalRpm + ' rpm'
    : 'kein Verkehr · ' + totalRpm + ' rpm'
}