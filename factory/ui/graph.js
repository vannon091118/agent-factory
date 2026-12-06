// Graph-/Netzansicht: Komposition der SVG-Domaene der UI. Die Geometrie liegt
// in graph-geometry.js, die Szene (Platten, Kanten, Blase, Spuren) in
// graph-scene.js. Der Aufrufer reicht Status, Routing, Board und den
// fokussierten View-Zustand hinein; hier wird nur entschieden, WAS gezeichnet
// wird, und zwar aus denselben Daten wie vorher.
import { $ } from '/ui/core.js'
import { W, H, SLOTS, DAEMON, PROVIDER, edgeWidth, loadState } from '/ui/graph-geometry.js'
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
} from '/ui/graph-scene.js'

export function renderGraph(status, routing, board = { threads: [] }, view = {}) {
  const host = status.baseUrlHost || status.provider?.host || ''
  const svg = $('graph')
  const jobs = status.jobs || []
  const keys = routing.keys || []
  const totalRpm = keys.reduce((s, k) => s + k.rpm, 0)
  const limit = Math.max(1, keys.reduce((s, k) => s + k.learnedLimit, 0))
  const ratio = totalRpm / limit
  const cooling = keys.some((k) => k.cooldownMs)
  const now = Date.now()
  // Ein Praedikat fuer "laeuft": der Lifecycle (`state`) entscheidet, die
  // laufende ID aus dem Status ist nur der zweite Beleg fuer Altantworten ohne
  // `state`. `status` selbst ist der Contract-Ausgang (complete,
  // invalid_contract) und taugt dafuer nicht. Platte, Daemon, Handoff, Kante
  // und Buehne lesen denselben Begriff, statt jeweils neu zu raten.
  const isRunningJob = (j) => !!j && (j.state === 'running' || (!!status.running && j.id === status.running))
  const currentJob = jobs.find((j) => isRunningJob(j) && j.id === status.running) || jobs.find(isRunningJob) || null
  const recentJob = jobs.find((j) => j.finishedAt && now - new Date(j.finishedAt).getTime() < 8000)
  const live = !!currentJob || !!recentJob
  const last = jobs.find((j) => j.tokens > 0) || jobs[0]
  // Laufende Anfrage: Schaetzung aus der Prompt-Groesse, sichtbar als "~" markiert.
  const upTok = currentJob ? Math.round((currentJob.promptChars || 0) / 4) : last?.tokens || 0
  const upEst = currentJob ? '~' : ''
  const downTok = last?.completion || 0

  // Schwarm: Agenten aus Jobs, Forum und dynamisch eingewechselten Rollen.
  const rank = { open: 4, fetched: 3, seen: 2, done: 1 }
  const boardRoles = new Set()
  const pairs = new Map()
  const pingState = new Map()
  const threads = board.threads || []
  for (const t of threads) {
    const parts = new Set([t.author, ...(t.comments || []).map((c) => c.author), ...(t.pings || []).map((p) => p.role)])
    parts.delete('main')
    parts.delete(null)
    parts.delete(undefined)
    for (const r of parts) boardRoles.add(r)
    for (const p of t.pings || []) {
      const st = rank[p.state] ? p.state : 'done'
      if ((rank[st] || 0) > (rank[pingState.get(p.role)] || 0)) pingState.set(p.role, st)
    }
    const arr = [...parts]
    for (let i = 0; i < arr.length; i++) {
      for (let k = i + 1; k < arr.length; k++) {
        const key = [arr[i], arr[k]].sort().join('|')
        const edge = pairs.get(key) || { count: 0, state: 'done' }
        edge.count += 1
        for (const p of t.pings || []) {
          if (p.role !== arr[i] && p.role !== arr[k]) continue
          const st = rank[p.state] ? p.state : 'done'
          if (rank[st] > rank[edge.state]) edge.state = st
        }
        pairs.set(key, edge)
      }
    }
  }
  const roles = [...new Set([...jobs.slice(0, 12).map((j) => j.role), ...boardRoles, ...(status.dynamic || [])])].slice(0, 6)
  // Knoten sind Agenteninstanzen, nicht Rollen: mehrere Agenten duerfen dieselbe Rolle tragen.
  const activeAgents = (status.agents || []).filter((a) => a.state === 'active')
  // Die Buehne zeigt zuerst, wer arbeitet. Vorher standen dort sechs Instanzen
  // in Registry-Reihenfolge, waehrend der laufende Job einer ganz anderen
  // Rolle gehoerte — die Anzeige log ueber den eigenen Kopf. Rang: laufender
  // Agent, laufende Rolle, offener Ping, letzte Jobs, Token; Gleichstand
  // entscheidet die id, damit die Buehne nicht bei jedem Poll umsortiert.
  const runningIds = new Set()
  const runningRoles = new Set()
  for (const j of jobs) {
    if (!isRunningJob(j)) continue
    if (j.agentId) runningIds.add(j.agentId)
    if (j.role) runningRoles.add(j.role)
  }
  const workOf = (a) => runningIds.has(a.id) ? 4
    : runningRoles.has(a.role) ? 3
    : pingState.get(a.role) === 'open' ? 2
    : (a.jobs || 0) > 0 ? 1 : 0
  const nodes = activeAgents.slice()
    .sort((a, b) => workOf(b) - workOf(a) || (b.jobs || 0) - (a.jobs || 0) || (b.tokens || 0) - (a.tokens || 0) || String(a.id).localeCompare(String(b.id)))
    .slice(0, 6)
  // Ein laufender Job ohne aktive Instanz darf nicht von der Buehne fallen:
  // die Rolle bekommt einen synthetischen Knoten, ehrlich als role-<name>.
  const covered = new Set(nodes.map((a) => a.role))
  for (const role of runningRoles) {
    if (covered.has(role)) continue
    nodes.unshift({ id: 'role-' + role, role, owner: 'main', jobs: 0, tokens: 0, state: 'active' })
    covered.add(role)
  }
  if (nodes.length > 6) nodes.length = 6
  if (!nodes.length) {
    // Eine Rolle ohne Agent ist deklariert, nicht aktiv: sie sieht aus wie ein
    // Knoten, verrichtet aber keine Arbeit. Der Zustand sagt das jetzt auch.
    for (const role of roles) nodes.push({ id: 'role-' + role, role, owner: 'main', jobs: 0, tokens: 0, state: 'declared' })
  }
  const color = loadState(ratio, cooling)
  const sig = JSON.stringify([
    view.focusAgent, view.focusKey,
    jobs.map((j) => [j.id, j.parentId || null, j.provider || null, j.state, j.finishedAt || null]),
    activeAgents.length,
    nodes.map((a) => [a.id, a.role, a.owner, a.jobs, a.tokens, pingState.get(a.role) || null]),
    [...pairs].map(([k, v]) => [k, v.count, v.state]),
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

  const posOf = new Map(nodes.map((a, i) => [a.id, SLOTS[i % SLOTS.length]]))
  const nodeOfRole = new Map()
  for (const a of nodes) if (!nodeOfRole.has(a.role)) nodeOfRole.set(a.role, a.id)
  const mainPosts = threads.filter((t) => t.author === 'main').length +
    threads.reduce((n, t) => n + (t.comments || []).filter((c) => c.author === 'main').length, 0)

  // Der Eigentuemer steht als Erstes — mit einer Kante zu jedem Agenten.
  parts.push(ownerPlate({ dy, mainPosts, currentJob }))
  parts.push(...forumEdges({ pairs, nodeOfRole, posOf }))
  const roleOfJob = new Map(jobs.map((j) => [j.id, j.role]))
  parts.push(...delegationEdges({ jobs, roleOfJob, nodeOfRole, posOf }))
  parts.push(...agentNodes({ nodes, posOf, view, currentJob, jobs, now, runningRoles, pingState, upEst, upTok, stroke, dur, dx, dy }))
  const bubble = speechBubble({ threads, nodeOfRole, posOf, nodes, dx, dy, px, py })
  if (bubble) parts.push(bubble)
  parts.push(daemonNode({ dx, dy, live, currentJob, recentJob }))
  parts.push(providerNode({ px, py, live, stroke, status }))
  parts.push(...lanes({ dx, dy, px, py, stroke, live, dur, upW, downW, upEst, upTok, downTok, keys, totalRpm, limit, cooling, host }))
  parts.push(...keyTrack({ keys, dy, currentJob, view }))
  if (activeAgents.length > nodes.length) {
    parts.push('<text class="edge-tag" x="16" y="' + (H - 14) + '">+' + (activeAgents.length - nodes.length) + ' weitere in der Akte</text>')
  }
  parts.push('<text class="edge-tag" x="' + (W / 2 + 140) + '" y="' + (H - 14) + '" text-anchor="middle">dicke = payload · farbe = auslastung · richtung = fluss</text>')

  svg.innerHTML = parts.join('')
  $('net-hint').textContent = currentJob
    ? 'arbeitet · ' + String(currentJob.id).slice(-10) + ' · ' + totalRpm + ' rpm'
    : recentJob ? 'nachlauf · ' + totalRpm + ' rpm'
    : 'kein Verkehr · ' + totalRpm + ' rpm'
}
