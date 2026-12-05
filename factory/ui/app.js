import { $, esc, toast, api } from '/ui/core.js'
import { openConfig } from '/ui/config.js'
const pad = (n) => String(n).padStart(2, '0')
const clock = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) }
const fmtTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
}
const fmtNum = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n || 0))

const view = { paused: false, filter: 'all', rpmHist: [], graphSig: '', lastSpark: 0, focusAgent: null, focusKey: null }
const statusCache = { jobs: [], status: null, routing: null, board: null }
let entryMode = 'orchestrator'
let sessionCache = []
let sessionTouched = false
let initialSessionPicked = false

function kindOf(type) {
  if (type.startsWith('tool.')) return 'tool'
  if (type.startsWith('routing.')) return 'routing'
  if (type.startsWith('board.')) return 'board'
  if (type.startsWith('orchestrator.')) return 'adjust'
  if (type.startsWith('job.') || type.startsWith('llm.')) return 'job'
  return 'system'
}

function elapsed(iso) {
  if (!iso) return ''
  const ms = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(ms) || ms < 0) return ''
  const s = Math.floor(ms / 1000)
  if (s < 60) return s + 's'
  const m = Math.floor(s / 60)
  if (m < 60) return m + 'm'
  return Math.floor(m / 60) + 'h'
}

function duration(job) {
  if (!job.finishedAt) return elapsed(job.createdAt)
  const ms = new Date(job.finishedAt).getTime() - new Date(job.createdAt).getTime()
  if (!Number.isFinite(ms) || ms < 0) return ''
  return ms < 1000 ? Math.round(ms) + 'ms' : Math.round(ms / 1000) + 's'
}

function badge(job) {
  const state = job.status || job.state
  return '<span class="badge ' + esc(state) + '">' + esc(state) + (job.exit === null || job.exit === undefined ? '' : ' ' + job.exit) + '</span>'
}

function hue(name) {
  let h = 0
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 360
}

function avatar(name, size = 22) {
  const initials = String(name).replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '??'
  return '<span class="avatar' + (size < 22 ? ' sm' : '') + '" style="--h:' + hue(name) + ';width:' + size + 'px;height:' + size + 'px">' + esc(initials) + '</span>'
}

function renderJobs(status) {
  const rows = status.jobs || []
  $('jobs').innerHTML = rows.length ? rows.map((j) =>
    '<div class="row" role="button" tabindex="0" data-job="' + esc(j.id) + '">' +
      '<span class="role">' + esc(j.role) + '</span>' +
      '<span class="id">' + esc(j.id) + '</span>' +
      '<span class="time">' + esc(duration(j)) + '</span>' +
      badge(j) +
    '</div>').join('') : '<div class="row"><span class="id">noch keine Vorgänge</span></div>'
}

function renderBoard(board) {
  const threads = (board.threads || []).slice().reverse()
  const statuses = board.statuses || []
  $('board-count').textContent = threads.length + ' threads · ' + threads.filter((t) => t.status === 'open').length + ' offen'
  const statusHtml = statuses.length
    ? statuses.slice(0, 8).map((s) =>
      '<div class="statusline">' + avatar(s.role, 18) + ' <b>' + esc(s.role) + '</b> · ' + esc(s.state) +
      ' · ' + esc(s.summary) + (s.openTasks?.length ? ' · offen: ' + esc(s.openTasks.join(' | ')) : '') + '</div>').join('')
    : '<div class="statusline">Board-Status leer. Beim naechsten Lauf schreibt der Agent ihn.</div>'
  const threadsHtml = threads.length ? threads.map((t) =>
    '<div class="thread" role="button" tabindex="0" data-thread="' + esc(t.id) + '">' +
      '<div class="who">' + avatar(t.author) +
        '<span class="meta">' + esc(t.author) + ' · ' + esc(t.createdAt.slice(11, 16)) + ' · ' + esc(t.status) + '</span>' +
      '</div>' +
      '<h3>' + esc(t.title) + '</h3>' +
      t.comments.slice(-2).map((c) =>
        '<div class="comment">' + avatar(c.author, 18) + '<span class="txt"><b>' + esc(c.author) + '</b>' + esc(c.body) + '</span></div>').join('') +
      t.pings.map((p) => {
        const r = (t.receipts || {})[p.role] || {}
        const state = r.answeredAt ? 'done' : r.seenAt ? 'seen' : r.fetchedAt ? 'fetched' : 'open'
        const label = { open: 'zugestellt', fetched: 'abgerufen', seen: 'gelesen', done: 'geantwortet' }[state]
        return '<span class="ping ' + state + '">' + esc(p.role) + ' · ' + label + '</span>'
      }).join('') +
    '</div>').join('') : '<div class="thread"><div class="meta">Forum leer. Offene Punkte gehören hierher.</div></div>'
  $('threads').innerHTML = statusHtml + threadsHtml
}

// ---------- Netz ----------
function providerLabel(provider) {
  // Registry-Name, nicht Host-Raten. Den Klammerzusatz nur fuer die enge
  // SVG-Zeile kuerzen; die Identitaet bleibt der Eintrag aus /api/providers.
  const raw = String(provider?.name || provider?.id || '').replace(/\s*\([^)]*\)\s*$/, '').trim()
  if (raw) return raw.toUpperCase()
  return String(provider?.model || 'PROVIDER').split('/')[0].toUpperCase()
}

function loadState(ratio, cooling) {
  if (cooling || ratio > 0.9) return 'bad'
  if (ratio > 0.6) return 'warm'
  return 'signal'
}

function edgeWidth(tokens) {
  return 1.4 + Math.min(6, Math.max(0, Math.log10((tokens || 0) + 10) - 0.6))
}

function renderGraph(status, routing, board = { threads: [] }) {
  const host = status.baseUrlHost || status.provider?.host || ''
  const svg = $('graph')
  const jobs = status.jobs || []
  const keys = routing.keys || []
  const totalRpm = keys.reduce((s, k) => s + k.rpm, 0)
  const limit = Math.max(1, keys.reduce((s, k) => s + k.learnedLimit, 0))
  const ratio = totalRpm / limit
  const cooling = keys.some((k) => k.cooldownMs)
  const runningJob = jobs.find((j) => j.id === status.running)
  const last = jobs.find((j) => j.tokens > 0) || jobs[0]
  // Laufende Anfrage: Schaetzung aus der Prompt-Groesse, sichtbar als "~" markiert.
  const upTok = runningJob ? Math.round((runningJob.promptChars || 0) / 4) : last?.tokens || 0
  const upEst = runningJob ? '~' : ''
  const downTok = last?.completion || 0
  const now = Date.now()
  const live = jobs.some((j) => j.status === 'running' || (j.finishedAt && now - new Date(j.finishedAt).getTime() < 8000))

  // Schwarm: Agenten aus Jobs, Forum und dynamisch eingewechselten Rollen.
  const rank = { open: 3, seen: 2, done: 1 }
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
      const st = p.state === 'open' ? 'open' : p.state === 'seen' ? 'seen' : 'done'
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
          const st = p.state === 'open' ? 'open' : p.state === 'seen' ? 'seen' : 'done'
          if (rank[st] > rank[edge.state]) edge.state = st
        }
        pairs.set(key, edge)
      }
    }
  }
  const roles = [...new Set([...jobs.slice(0, 12).map((j) => j.role), ...boardRoles, ...(status.dynamic || [])])].slice(0, 5)
  // Knoten sind Agenteninstanzen, nicht Rollen: mehrere Agenten duerfen dieselbe Rolle tragen.
  const nodes = (status.agents || []).filter((a) => a.state === 'active').slice(0, 7)
  if (!nodes.length) {
    for (const role of roles) nodes.push({ id: 'role-' + role, role, owner: 'main', jobs: 0, tokens: 0, state: 'active' })
  }
  const color = loadState(ratio, cooling)
  const sig = JSON.stringify([
    view.focusAgent, view.focusKey,
    nodes.map((a) => [a.id, a.role, a.owner, a.jobs, a.tokens, pingState.get(a.role) || null]),
    [...pairs].map(([k, v]) => [k, v.count, v.state]),
    live, totalRpm, limit, cooling, upTok, downTok, status.provider, status.running, status.dynamic,
    keys.map((k) => [k.key, k.rpm, k.learnedLimit, k.cooldownMs, k.tpm, k.inflight]),
  ])
  if (sig === view.graphSig) return
  view.graphSig = sig

  const W = 1200, H = 320
  const dx = 610, dy = 160
  const px = 1080, py = 160
  const stroke = color === 'bad' ? 'var(--bad)' : color === 'warm' ? 'var(--warn)' : 'var(--signal)'
  const upW = edgeWidth(upTok)
  const downW = edgeWidth(downTok)
  const dur = (ratio > 0.75 ? 0.9 : 1.6) + 's'
  const parts = []

  parts.push('<defs><radialGradient id="aura"><stop offset="0%" stop-color="' + (color === 'signal' ? '#d7ff3f' : color === 'warm' ? '#ffb84d' : '#ff5d5d') + '" stop-opacity=".35"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient></defs>')
  parts.push('<ellipse cx="' + dx + '" cy="' + dy + '" rx="190" ry="140" fill="url(#aura)" opacity="' + (live ? 0.5 : 0.16) + '"/>')

  // Positionen: Orchestrator links, Agenten in der Spalte, Router rechts.
  const yOf = new Map(nodes.map((a, i) => [a.id, nodes.length === 1 ? dy : 44 + i * ((H - 96) / (nodes.length - 1))]))
  const nodeOfRole = new Map()
  for (const a of nodes) if (!nodeOfRole.has(a.role)) nodeOfRole.set(a.role, a.id)
  const mainPosts = threads.filter((t) => t.author === 'main').length +
    threads.reduce((n, t) => n + (t.comments || []).filter((c) => c.author === 'main').length, 0)

  // Der Eigentümer steht als Erstes — mit einer Kante zu jedem Agenten.
  parts.push('<g>' +
    '<circle cx="92" cy="' + dy + '" r="31" fill="hsl(74 55% 12%)" stroke="hsl(74 70% 42%)" stroke-width="1.2"/>' +
    '<circle class="ring" cx="92" cy="' + dy + '" r="40" stroke="hsl(74 70% 55%)"/>' +
    '<text class="glyph" x="92" y="' + (dy + 3) + '" text-anchor="middle" fill="hsl(74 70% 80%)">OWN</text>' +
    '<text class="node-label on" x="92" y="' + (dy + 52) + '" text-anchor="middle">orchestrator</text>' +
    '<text class="edge-tag" x="92" y="' + (dy + 66) + '" text-anchor="middle">main · ' + mainPosts + ' beiträge</text>' +
    '</g>')

  // Agenten sind untereinander über das Forum verbunden: offen, gelesen, geantwortet.
  for (const [key, edge] of pairs) {
    const [a, b] = key.split('|')
    const idA = nodeOfRole.get(a)
    const idB = nodeOfRole.get(b)
    if (!idA || !idB) continue
    if (edge.state === 'done' && edge.count < 3) continue
    const y1 = yOf.get(idA)
    const y2 = yOf.get(idB)
    const col = edge.state === 'open' ? 'var(--warn)' : edge.state === 'seen' ? 'var(--paper)' : 'var(--signal)'
    const w = 1 + Math.min(3, edge.count * 0.5)
    const arc = 'M 330 ' + y1 + ' C 462 ' + y1 + ', 462 ' + y2 + ', 330 ' + y2
    parts.push('<path class="edge ' + (edge.state === 'open' ? 'flow live' : edge.state === 'done' ? '' : 'flow') + '" style="--dur:2.4s;color:' + col + ';opacity:' + (edge.state === 'done' ? '.2' : '.85') + '" stroke-width="' + w.toFixed(2) + '" d="' + arc + '"><title>' + esc(a + ' ↔ ' + b + ' · ' + edge.count + '× · ' + edge.state) + '</title></path>')
  }

  nodes.forEach((agent) => {
    const role = agent.role
    const y = yOf.get(agent.id)
    const x = 300
    const doppelt = nodes.filter((n) => n.role === role).length > 1
    const handoff = runningJob && runningJob.agentId === agent.id
      ? '<text class="edge-tag" x="' + (x - 78) + '" y="' + (y - 12) + '">' + upEst + fmtNum(upTok) + ' tok · ' +
        Math.max(1, Math.round((runningJob.contextBytes || 0) / 1024)) + 'k ctx</text>'
      : ''
    const runningHere = status.running && jobs.find((j) => j.id === status.running)?.role === role
    const active = runningHere || jobs.some((j) => j.role === role && j.finishedAt && now - new Date(j.finishedAt).getTime() < 4000)
    const tokens = jobs.find((j) => j.role === role)?.tokens || 0
    const w = edgeWidth(tokens)
    const st = pingState.get(role)
    const jobCount = jobs.filter((j) => j.role === role).length
    const mainCol = st === 'open' ? 'var(--warn)' : st === 'seen' ? 'var(--paper)' : 'var(--signal)'
    const mainW = (1 + Math.min(4, jobCount * 0.55)).toFixed(2)
    parts.push('<path class="edge ' + (active || st === 'open' ? 'flow live' : 'faint') + '" style="--dur:' + dur + ';color:' + (jobCount || st ? mainCol : 'var(--paper)') + '" stroke-width="' + mainW + '" d="M 124 ' + dy + ' C 186 ' + dy + ', 226 ' + y + ', 272 ' + y + '"/>')
    const trunk = 'M ' + (x + 26) + ' ' + y + ' C ' + (x + 120) + ' ' + y + ', ' + (dx - 190) + ' ' + dy + ', ' + (dx - 34) + ' ' + dy
    parts.push('<path class="edge ' + (active ? 'flow live' : 'faint') + '" style="--dur:' + dur + ';color:' + (active ? stroke : 'var(--paper)') + '" stroke-width="' + w.toFixed(2) + '" d="' + trunk + '"/>')
    parts.push('<g class="agent' + (active ? ' active' : '') + (agent.id === view.focusAgent ? ' focus' : '') + '" data-agent="' + esc(agent.id) + '" style="cursor:pointer">' +
      '<title>' + esc(agent.role + ' · ' + agent.owner + ' · ' + (agent.jobs || 0) + ' jobs · ' + fmtNum(agent.tokens || 0) + ' tok') + '</title>' +
      handoff +
      '<circle cx="' + x + '" cy="' + y + '" r="17" fill="hsl(' + hue(role) + ' 55% 13%)" stroke="hsl(' + hue(role) + ' 55% 38%)" stroke-width="1"/>' +
      '<circle class="ring" cx="' + x + '" cy="' + y + '" r="23" stroke="hsl(' + hue(role) + ' 70% 60%)"/>' +
      '<text class="glyph" x="' + x + '" y="' + (y + 3) + '" text-anchor="middle" fill="hsl(' + hue(role) + ' 62% 78%)">' + esc(role.slice(0, 2).toUpperCase()) + '</text>' +
      '<text class="node-label' + (active ? ' on' : '') + '" x="' + x + '" y="' + (y + 28) + '" text-anchor="middle">' + esc((doppelt ? role + ' · ' + agent.id.slice(-3) : role) + (agent.owner && agent.owner !== 'main' ? ' · ' + agent.owner : '')) + '</text>' +
      (st === 'open' ? '<circle cx="' + (x + 14) + '" cy="' + (y - 14) + '" r="4" fill="var(--warn)"/>' : '') +
      (st === 'done' ? '<circle cx="' + (x + 14) + '" cy="' + (y - 14) + '" r="3.2" fill="var(--signal)" opacity=".75"/>' : '') +
      '</g>')
  })

  // Daemon
  parts.push('<g>' +
    '<polygon class="core' + (live ? ' on' : '') + '" points="' + dx + ',' + (dy - 34) + ' ' + (dx + 40) + ',' + dy + ' ' + dx + ',' + (dy + 34) + ' ' + (dx - 40) + ',' + dy + '"/>' +
    '<text class="node-label on" x="' + dx + '" y="' + (dy + 3) + '" text-anchor="middle">FACTORY</text>' +
    '<text class="node-label" x="' + dx + '" y="' + (dy + 52) + '" text-anchor="middle">' + (status.running ? 'arbeitet' : 'bereit') + '</text>' +
    '</g>')

  // Provider rechts
  const name = providerLabel(status.provider)
  parts.push('<g>' +
    '<rect x="' + (px - 58) + '" y="' + (py - 26) + '" width="116" height="52" rx="4" fill="#0f1115" stroke="' + (live ? stroke : 'var(--hair)') + '"/>' +
    '<text class="node-label on" x="' + px + '" y="' + (py - 2) + '" text-anchor="middle">' + esc(name) + '</text>' +
    '<text class="edge-tag" x="' + px + '" y="' + (py + 13) + '" text-anchor="middle">' + esc((status.provider?.model || '').split('/').pop().slice(0, 13) + '…') + '</text>' +
    '</g>')

  // Upstream / Downstream
  const upPath = 'M ' + (dx + 40) + ' ' + (dy - 10) + ' C ' + (dx + 170) + ' ' + (dy - 95) + ', ' + (px - 170) + ' ' + (py - 95) + ', ' + (px - 60) + ' ' + (py - 12)
  const downPath = 'M ' + (px - 60) + ' ' + (py + 12) + ' C ' + (px - 170) + ' ' + (py + 95) + ', ' + (dx + 170) + ' ' + (dy + 95) + ', ' + (dx + 40) + ' ' + (dy + 10)
  const active = live ? 'flow live' : 'faint'
  parts.push('<path class="edge ' + active + '" style="--dur:' + dur + ';color:' + stroke + '" stroke-width="' + upW.toFixed(2) + '" d="' + upPath + '"/>')
  parts.push('<path class="edge ' + active + '" style="--dur:' + dur + ';color:' + stroke + '" stroke-width="' + downW.toFixed(2) + '" d="' + downPath + '"/>')
  parts.push('<text class="edge-tag" x="' + (dx + 190) + '" y="' + (dy - 84) + '">anfrage <tspan fill="#e8e4dc">' + upEst + fmtNum(upTok) + '</tspan> tok</text>')
  parts.push('<text class="edge-tag" x="' + (px - 240) + '" y="' + (py + 84) + '">zuletzt <tspan fill="#e8e4dc">' + fmtNum(downTok) + '</tspan> tok</text>')
  parts.push('<text class="edge-tag" x="' + px + '" y="' + (py + 62) + '" text-anchor="middle">' +
    (keys.length ? totalRpm + '/' + limit + ' rpm' + (cooling ? ' · cooldown' : '') : 'keine schlüssel') + '</text>')
  if (/^(127\.|localhost|0\.0\.0\.0|::1)/.test(host)) {
    parts.push('<text class="edge-tag" x="' + px + '" y="' + (py + 100) + '" text-anchor="middle">über lokalen stub</text>')
  }

  // Schlüssel als Routing-Hops zwischen Daemon und Provider
  const hopN = Math.min(keys.length, 4)
  keys.slice(0, 4).forEach((k, i) => {
    const ratio = k.rpm / Math.max(1, k.learnedLimit)
    const col = k.cooldownMs || ratio > 0.9 ? 'var(--bad)' : ratio > 0.6 ? 'var(--warn)' : 'var(--signal)'
    const kx = 830
    const ky = dy + (i - (hopN - 1) / 2) * 30
    const gerade = (runningJob && runningJob.key === k.key) || view.focusKey === k.key
    parts.push('<circle class="keydot' + (k.inflight || gerade ? ' hot' : '') + '" cx="' + kx + '" cy="' + ky + '" r="' + (gerade ? 7.5 : 5.5) + '" stroke="' + col + '" stroke-width="' + (gerade ? 2.2 : 1.5) + '"><title>' +
      esc(k.key + ' · ' + k.rpm + '/' + k.learnedLimit + ' rpm · ' + fmtNum(k.tpm || 0) + ' tpm · ' + k.latency + ' ms · ' + (k.inflight || 0) + ' live') + '</title></circle>')
    parts.push('<text class="edge-tag" x="' + (kx + 12) + '" y="' + (ky + 3) + '">' + esc(k.key) + ' · ' + k.rpm + '/' + k.learnedLimit + ' rpm' +
      (k.inflight ? ' · ' + k.inflight + ' live' : '') + '</text>')
  })
  parts.push('<text class="edge-tag" x="' + (W / 2) + '" y="' + (H - 6) + '" text-anchor="middle">dicke = payload · farbe = auslastung · richtung = fluss</text>')

  svg.innerHTML = parts.join('')
  $('net-hint').textContent = live
    ? (status.running ? 'arbeitet · ' + status.running.slice(-10) : 'nachlauf') + ' · ' + totalRpm + ' rpm'
    : 'kein Verkehr · ' + totalRpm + ' rpm'
}

function renderRouting(routing) {
  const keys = routing.keys || []
  const total = keys.reduce((sum, k) => sum + k.rpm, 0)
  $('m-rpm').textContent = total
  $('m-bars').innerHTML = keys.length ? keys.map((k) => {
    const ratio = Math.max(0, Math.min(1, k.rpm / Math.max(1, k.learnedLimit)))
    const h = Math.max(3, Math.round(ratio * 26))
    const cls = k.cooldownMs ? 'cool' : ratio > 0.7 ? 'warm' : 'hot'
    return '<span class="bar ' + cls + '" style="height:' + h + 'px" title="' + esc(k.key) + '"></span>'
  }).join('') : '<span class="k">keine Schlüssel</span>'

  if (Date.now() - view.lastSpark > 5000 || view.rpmHist.length === 0) {
    view.rpmHist.push(total)
    view.lastSpark = Date.now()
    if (view.rpmHist.length > 40) view.rpmHist.shift()
  }
  const max = Math.max(1, ...view.rpmHist)
  const points = view.rpmHist.map((v, i) =>
    (i * (128 / Math.max(1, view.rpmHist.length - 1))).toFixed(1) + ',' + (26 - (v / max) * 22).toFixed(1)).join(' ')
  document.querySelector('#spark polyline').setAttribute('points', points)

  $('keys').innerHTML = keys.length ? keys.map((k) => {
    const ratio = Math.max(0, Math.min(1, k.rpm / Math.max(1, k.learnedLimit)))
    return '<div class="row">' +
      '<span>' + esc(k.key) + '<span class="meter"><i class="' + (k.cooldownMs ? 'cool' : ratio > 0.7 ? 'warm' : '') + '" style="width:' + Math.round(ratio * 100) + '%"></i></span></span>' +
      '<span class="id">' + k.rpm + '/' + k.learnedLimit + ' rpm · ' + k.latency + ' ms · ok ' + k.ok + ' · err ' + k.err +
      (k.cooldownMs ? ' · cooldown ' + k.cooldownMs + ' ms' : '') + '</span></div>'
  }).join('') : '<div class="row"><span class="id">keine Schlüssel in Primär- und Fallback-Pools — Jobs enden mit exit 3.</span></div>'
}

let refreshFailures = 0
async function refresh() {
  try {
    const [status, routing, board, roleData, sessionData, workspaceData] = await Promise.all([
      api('/api/status'), api('/api/routing'), api('/api/board'), api('/api/roles'), api('/api/sessions'), api('/api/workspaces'),
    ])
    entryMode = status.entryMode || 'orchestrator'
    syncRoles(roleData.roles || [])
    sessionCache = sessionData.sessions || []
    syncSessions(sessionData.sessions || [])
    syncProjects(sessionData.sessions || [])
    syncWorkspaces(workspaceData.workspaces || [])
    syncWorkspaceForSession(sessionData.sessions || [])
    $('m-queue').textContent = status.queue
    const runningJobs = status.runningJobs || (status.running ? [{ id: status.running }] : [])
    const waitingJobs = status.waitingJobs || []
    $('dot').className = 'dot ' + ((status.running || runningJobs.length || waitingJobs.length) ? 'live' : '')
    // Wartende Manager belegen keinen Worker, leben aber. Ohne diesen Zusatz
    // wirkt der Heartbeat wie ein toter Prozess.
    const activeJobs = [...runningJobs, ...waitingJobs.map((j) => ({ ...j, role: (j.role || 'job') + ' (wartet)' }))]
    $('m-running').textContent = activeJobs.length
      ? activeJobs.map((j) => j.role + ' · ' + j.id.slice(-6)).join(' · ')
      : '—'
    $('m-pings').textContent = status.board.pings
    $('m-model').textContent = status.modell || '—'
    statusCache.jobs = status.jobs || []
    renderChats(sessionData.sessions || [])
    statusCache.status = status
    statusCache.routing = routing
    statusCache.board = board
    $('lg-delivered').textContent = status.board.delivered || 0
    $('lg-fetched').textContent = status.board.fetched || 0
    $('lg-seen').textContent = status.board.seen || 0
    $('lg-done').textContent = status.board.done || 0
    renderGraph(status, routing, board)
    renderJobs(status)
    renderBoard(board)
    renderRouting(routing)
    refreshFailures = 0
  } catch {
    $('dot').className = 'dot dead'
    $('m-running').textContent = 'offline'
    if (refreshFailures++ < 3) setTimeout(refresh, 750)
  }
}

function visible(ev) {
  return view.filter === 'all' || kindOf(ev.type) === view.filter
}

function addEvent(ev, fresh) {
  const box = $('events')
  if (!visible(ev)) return
  const line = document.createElement('div')
  line.className = 'ev' + (fresh ? ' fresh' : '')
  line.dataset.kind = kindOf(ev.type)
  // Routing-Entscheidungen sollen nicht nur als nackter Event-Name erscheinen:
  // Providerwechsel und Grund (z. B. rpm_limit) sind fuer den Nutzer sichtbar.
  const routingDetail = ev.type.startsWith('routing.')
    ? [ev.von && ev.nach ? `${ev.von}->${ev.nach}` : ev.provider, ev.modell, ev.grund].filter(Boolean).join(' · ')
    : ''
  // Status und Routing-Kontext kombinieren: `routing.done` soll nicht nur
  // "200" zeigen, sondern auch den Provider, bei dem der Turn gelandet ist.
  const detail = ev.werkzeug || ev.art ||
    (routingDetail ? [routingDetail, ev.status].filter(Boolean).join(' · ') : ev.status) ||
    ev.role || ev.author || ev.hinweis || ''
  const who = ev.jobId || ev.threadId || ''
  line.innerHTML = '<span class="t">' + esc(String(ev.t || '').slice(11, 19)) + '</span>' +
    '<span class="type">' + esc(ev.type) + '</span>' +
    '<span class="msg">' + esc((who ? who + '  ' : '') + detail) + '</span>'
  box.prepend(line)
  while (box.children.length > 260) box.lastChild.remove()
}

async function openJob(id) {
  try {
    const job = await api('/api/jobs/' + encodeURIComponent(id))
    $('drawer-title').textContent = job.role + ' · ' + job.id.slice(-10)
    const rows = [
      ['Status', (job.status || job.state) + (job.exit === undefined ? '' : ' · exit ' + job.exit)],
      ['Modell', job.model || '—'],
      ['Erstellt', fmtTime(job.createdAt)],
      ['Beendet', fmtTime(job.finishedAt)],
      ['Contract', job.contractError ? 'ungültig: ' + job.contractError : job.contract ? 'ok' : '—'],
      ['Agent', job.agentId || '—'],
      ['Session', job.sessionId || '—'],
      ['Workspace', job.workspace || '— (Standard /project)'],
      ['Key', job.key || '—'],
      ['Kontext', (job.contextBytes || 0) + ' B von ' + (job.contextWindow || 0) + ' tok'],
      ['Thread', job.threadId || '—'],
    ]
    $('drawer-body').innerHTML =
      '<div class="kv">' + rows.map((r) => '<span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span>').join('') + '</div>' +
      '<h2>Auftrag</h2><pre>' + esc(job.task || '') + '</pre>' +
      (job.context ? '<h2>Kontext</h2><pre>' + esc(job.context.slice(0, 4000)) + '</pre>' : '') +
      '<h2>Contract</h2><pre>' + esc(JSON.stringify(job.contract, null, 2) || 'null') + '</pre>' +
      '<h2>Ergebnis</h2><pre>' + esc(job.resultPreview || '(kein Ergebnis)') + '</pre>'
    view.focusAgent = job.agentId || null
    view.focusKey = job.key || null
    if (statusCache.status) renderGraph(statusCache.status, statusCache.routing, statusCache.board)
    $('drawer').classList.add('open')
    $('drawer').setAttribute('aria-hidden', 'false')
  } catch (error) {
    toast('Akte nicht lesbar: ' + error.message)
  }
}

async function openAgent(id) {
  try {
    const data = await api('/api/agents')
    const agent = (data.agents || []).find((a) => a.id === id)
    if (!agent) { toast('Agent unbekannt'); return }
    const history = (data.agents || []).filter((a) => a.role === agent.role)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    const rows = [
      ['Rolle', agent.role],
      ['Owner', agent.owner],
      ['Status', agent.state],
      ['Instanz', agent.id],
      ['Seit', fmtTime(agent.createdAt)],
      ['Ruhe seit', fmtTime(agent.retiredAt)],
      ['Aufträge', String(agent.jobs || 0)],
      ['Tokens', fmtNum(agent.tokens || 0)],
    ]
    $('drawer-title').textContent = agent.role + ' · ' + agent.id.slice(-6)
    $('drawer-body').innerHTML =
      '<div class="kv">' + rows.map((r) => '<span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span>').join('') + '</div>' +
      '<h2>Übergaben</h2><div class="meta" style="margin-bottom:4px">main → ' + esc(agent.role) + ' · letzte Aufträge</div>' +
      '<div class="hist">' + (statusCache.jobs || []).filter((j) => j.agentId === agent.id).slice(0, 6).map((j) =>
        '<div class="hist-row"><b title="' + esc(j.task || '') + '">' + esc((j.task || '').slice(0, 22) || '—') + '</b><span>' + esc((j.status || j.state) + '') + '</span><span>' +
        fmtNum(j.tokens || 0) + ' tok</span><span>' + Math.round((j.contextWindow || 0) / 1024) + 'k · ' +
        Math.round((j.contextBytes || 0) / 1024) + 'k ctx</span></div>').join('') + '</div>' +
      '<h2>Owner-History</h2>' +
      '<div class="hist">' + history.map((h) =>
        '<div class="hist-row"><b>' + esc(h.owner) + '</b><span>' + fmtTime(h.createdAt) + '</span><span>' +
        (h.retiredAt ? 'bis ' + fmtTime(h.retiredAt) : 'aktiv') + '</span><span>' + (h.jobs || 0) + ' jobs</span></div>').join('') + '</div>' +
      '<h2>Instanz</h2><pre>' + esc(agent.id) + '</pre>'
    $('drawer').classList.add('open')
    $('drawer').setAttribute('aria-hidden', 'false')
  } catch (error) {
    toast('Agent nicht lesbar: ' + error.message)
  }
}

function closeDrawer() {
  // Fokus vor dem Verstecken loesen; sonst blockiert der Browser aria-hidden.
  if (document.activeElement && $('drawer').contains(document.activeElement)) document.activeElement.blur()
  $('drawer').classList.remove('open')
  $('drawer').setAttribute('aria-hidden', 'true')
  view.focusAgent = null
  view.focusKey = null
  if (statusCache.status) renderGraph(statusCache.status, statusCache.routing, statusCache.board)
}

async function openHistory() {
  try {
    const data = await api('/api/agents')
    const retired = (data.agents || []).filter((a) => a.state !== 'active')
    $('drawer-title').textContent = 'Ruhestand · ' + retired.length
    $('drawer-body').innerHTML = retired.length
      ? '<div class="hist">' + retired.map((a) =>
          '<div class="hist-row" data-retired="' + esc(a.id) + '" style="cursor:pointer"><b>' + esc(a.role) + '</b><span>' + esc(a.owner) + '</span><span>' +
          fmtTime(a.createdAt) + ' – ' + fmtTime(a.retiredAt) + '</span><span>' + (a.jobs || 0) + ' jobs</span></div>').join('') + '</div>'
      : '<div class="meta">Noch kein Agent im Ruhestand.</div>'
    $('drawer').classList.add('open')
    $('drawer').setAttribute('aria-hidden', 'false')
    $('drawer-body').querySelectorAll('[data-retired]').forEach((row) => {
      row.addEventListener('click', () => openAgent(row.dataset.retired))
    })
  } catch (error) {
    toast('Historie nicht lesbar: ' + error.message)
  }
}

$('config').addEventListener('click', () => openConfig())
$('hist').addEventListener('click', openHistory)

$('jobs').addEventListener('click', (e) => {
  const row = e.target.closest('[data-job]')
  if (row) openJob(row.dataset.job)
})

$('graph').addEventListener('click', (e) => {
  const node = e.target.closest('[data-agent]')
  if (node) openAgent(node.dataset.agent)
})

async function openThread(id) {
  try {
    const board = await api('/api/board')
    const thread = (board.threads || []).find((t) => t.id === id)
    if (!thread) { toast('Thread unbekannt'); return }
    $('drawer-title').textContent = 'Thread · ' + id.slice(-6)
    $('drawer-body').innerHTML =
      '<h2>' + esc(thread.title) + '</h2>' +
      '<div class="meta" style="margin-bottom:10px">' + esc(thread.author) + ' · ' + fmtTime(thread.createdAt) + ' · ' + esc(thread.status) + '</div>' +
      thread.comments.map((c) => '<div class="comment">' + avatar(c.author, 18) +
        '<span class="txt"><b>' + esc(c.author) + '</b>' + esc(c.body) + '</span></div>').join('') +
      '<h2 style="margin-top:14px">Belege</h2>' +
      '<div class="hist">' + Object.entries(thread.receipts || {}).map(([role, r]) =>
        '<div class="hist-row"><b>' + esc(role) + '</b><span>' + (r.fetchedAt ? 'abgerufen' : 'zugestellt') +
        '</span><span>' + (r.seenAt ? 'gelesen' : '—') + '</span><span>' + (r.answeredAt ? 'geantwortet' : '—') + '</span></div>').join('') + '</div>' +
      '<h2>Antwort als main</h2><textarea id="reply" rows="4" placeholder="Antwort schreiben" style="width:100%"></textarea>' +
      '<div style="margin-top:8px"><button class="primary" id="reply-send">senden</button></div>'
    $('drawer').classList.add('open')
    $('drawer').setAttribute('aria-hidden', 'false')
    const send = async () => {
      const body = $('reply').value.trim()
      if (!body) return
      try {
        await api('/api/board/' + encodeURIComponent(id) + '/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ author: 'main', body }),
        })
        toast('Antwort geschrieben')
        closeDrawer()
        refresh()
      } catch (error) { toast('Fehler: ' + error.message) }
    }
    $('reply-send').addEventListener('click', send)
  } catch (error) {
    toast('Thread nicht lesbar: ' + error.message)
  }
}

$('threads').addEventListener('click', (e) => {
  const card = e.target.closest('[data-thread]')
  if (card) openThread(card.dataset.thread)
})

$('jobform').addEventListener('submit', async (e) => {
  e.preventDefault()
  try {
    const role = $('role').value
    const workspace = $('workspace').value || ''
    const task = $('task').value.trim()
    if (!task) { toast('Auftrag fehlt'); $('task').focus(); return }
    // Jeder Turn gehoert zu einer Session. Fehlt die Auswahl, entsteht sie aus
    // dem Auftrag — kein Pflichtdialog, kein "erst Session anlegen".
    let sessionId
    try {
      sessionId = await ensureSession({ task })
    } catch (error) {
      toast(error.message)
      return
    }
    // Default B: Der Composer ist kein Job-Dispenser. Mit Session startet der
    // Orchestrator eine Mission; im externen Modus geht ein direkter Job raus.
    const mission = role === 'orchestrator' && entryMode === 'orchestrator'
    const created = mission
      ? await api('/api/missions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goal: [task, $('context').value].filter(Boolean).join('\n\n'), sessionId }),
        })
      : await api('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, task, context: $('context').value, sessionId, workspace }),
        })
    $('task').value = ''
    $('context').value = ''
    toast((mission ? 'Mission gestartet · ' : 'eingereiht · ') + (mission ? created.job.id.slice(-10) : created.id.slice(-10)))
    refresh()
  } catch (error) { toast('Fehler: ' + error.message) }
})

$('boardform').addEventListener('submit', async (e) => {
  e.preventDefault()
  try {
    await api('/api/board', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        author: 'main',
        body: $('body').value,
        mentions: $('mentions').value.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    })
    $('body').value = ''
    $('mentions').value = ''
    toast('ins Forum geschrieben')
    refresh()
  } catch (error) { toast('Fehler: ' + error.message) }
})

$('filters').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-f]')
  if (!chip) return
  view.filter = chip.dataset.f
  document.querySelectorAll('#filters .chip').forEach((c) => c.classList.toggle('on', c === chip))
  $('events').innerHTML = ''
  api('/api/trace?limit=120').then((d) => d.events.forEach((ev) => addEvent(ev, false))).catch(() => {})
})

$('pause').addEventListener('click', () => {
  view.paused = !view.paused
  $('pause').classList.toggle('on', view.paused)
  $('pause').textContent = view.paused ? 'läuft weiter' : 'pausieren'
})

$('drawer-close').addEventListener('click', closeDrawer)

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) {
    if (e.key === 'Escape') e.target.blur()
    return
  }
  if (e.key === 'Enter' && e.target.dataset?.job) { openJob(e.target.dataset.job); return }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.thread) {
    e.preventDefault()
    openThread(e.target.dataset.thread)
    return
  }
  if (e.key === '/') { e.preventDefault(); $('task').focus() }
  if (e.key === 'Escape') closeDrawer()
  if (e.key === 'r') refresh()
  if (e.key === 'p') $('pause').click()
  if (e.key === '1') $('p-net').scrollIntoView({ block: 'start' })
  if (e.key === '2') $('p-ledger').scrollIntoView({ block: 'start' })
  if (e.key === '3') $('p-board').scrollIntoView({ block: 'start' })
  if (e.key === '4') $('p-trace').scrollIntoView({ block: 'start' })
  if (e.key === '5') $('p-routes').scrollIntoView({ block: 'start' })
})

let lastEventId = 0
async function refreshTrace() {
  if (view.paused) return
  try {
    const data = await api('/api/trace?limit=200')
    const events = (data.events || [])
      .filter((ev) => Number(ev.id) > lastEventId)
      .sort((a, b) => Number(a.id) - Number(b.id))
    for (const ev of events) addEvent(ev, true)
    if (events.length) lastEventId = Number(events[events.length - 1].id)
  } catch {
    $('dot').className = 'dot dead'
  }
}

function syncRoles(roles) {
  const sel = $('role')
  // Default B: Der Nutzer waehlt nur den Orchestrator. Alle anderen Rollen
  // entstehen als Kinder-Jobs aus seiner Delegation, nicht aus der UI.
  const selectable = entryMode === 'orchestrator' && roles.includes('orchestrator') ? ['orchestrator'] : roles
  const current = sel.value
  const same = sel.options.length === selectable.length && selectable.every((r, i) => sel.options[i]?.value === r)
  if (!same) {
    sel.innerHTML = selectable.map((r) => '<option>' + esc(r) + '</option>').join('')
    if (selectable.includes(current)) sel.value = current
    else if (selectable.includes('orchestrator')) sel.value = 'orchestrator'
  }
  const swarm = $('swarm')
  // Der Schwarm-Knopf bleibt sichtbar: Unter Default B ist der Orchestrator
  // die gewaehlte Rolle und wird als persistenter Wurzel-Run gestartet; im
  // externen Modus kann die Auswahl auch einen flachen Batch starten.
  if (swarm) swarm.hidden = false
  const hierarchy = $('hierarchy')
  if (hierarchy) hierarchy.textContent = entryMode === 'orchestrator' ? 'orchestrator' : 'mission'
}

function selectedSwarmRole() {
  // Vor dem ersten /api/roles-Refresh kann das Select leer sein. Unter Default B
  // ist der Orchestrator der sichere Wurzelpfad; im externen Modus bleibt die
  // leere Rolle ein flacher Batch.
  return $('role').value || (entryMode === 'orchestrator' ? 'orchestrator' : '')
}

function syncProjects(sessions) {
  const list = $('project-list')
  if (!list) return
  const values = [...new Set(sessions.map((s) => String(s.project || '').trim()).filter(Boolean))]
  const signature = values.join('|')
  if (list.dataset.signature !== signature) {
    list.dataset.signature = signature
    list.innerHTML = values.map((value) => '<option value="' + esc(value) + '"></option>').join('')
  }
  const input = $('project')
  if (input && !input.value && values.length) input.value = values[0]
}

function syncWorkspaces(workspaces) {
  const sel = $('workspace')
  if (!sel) return
  const usable = workspaces.filter((item) => item.available)
  const options = workspaces.length
    ? [{ id: '', label: '— Standard /project —' }, ...workspaces.map((item) => ({
        id: item.id,
        label: `${item.label}${item.readOnly ? ' · read-only' : ' · schreibbar'}${item.available ? '' : ' · nicht verfügbar'}`,
        disabled: !item.available,
      }))]
    : [{ id: '', label: 'kein zusätzlicher Workspace konfiguriert', disabled: true }]
  const signature = options.map((o) => `${o.id}|${o.label}|${o.disabled ? 1 : 0}`).join('~')
  if (sel.dataset.signature !== signature) {
    sel.dataset.signature = signature
    const current = sel.value
    sel.innerHTML = options.map((o) => '<option value="' + esc(o.id) + '"' + (o.disabled ? ' disabled' : '') + '>' + esc(o.label) + '</option>').join('')
    if (options.some((o) => o.id === current && !o.disabled)) sel.value = current
    else sel.value = ''
  }
  sel.dataset.noWorkspace = usable.length ? '0' : '1'
  sel.title = usable.length
    ? 'Workspace fuer neue Sessions; read-only oder explizit schreibbar je Eintrag. Bestehende Sessions behalten ihre Bindung.'
    : 'Kein zusaetzlicher Workspace konfiguriert; neue Sessions laufen gegen /project.'
}

function syncWorkspaceForSession(sessions = sessionCache) {
  const sessionId = $('session').value
  const session = sessions.find((item) => item.id === sessionId)
  const sel = $('workspace')
  if (!sel) return
  if (session) {
    // Eine bestehende Session ist bereits gebunden. Die Auswahl darf nicht
    // suggerieren, dass ein Wechsel den laufenden Vertrag umbiegt.
    sel.value = session.workspace || ''
    sel.disabled = true
    sel.title = session.workspace
      ? `Session ist an Workspace ${session.workspace} gebunden.`
      : 'Session hat keinen zusaetzlichen Workspace; Bindung bleibt /project.'
  } else {
    sel.disabled = false
    sel.title = sel.dataset.noWorkspace === '1'
      ? 'Kein zusaetzlicher read-only Workspace konfiguriert; neue Sessions laufen gegen /project.'
      : 'Read-only Workspace fuer neue Sessions; bestehende Sessions behalten ihre Bindung.'
  }
}

function syncSessions(sessions) {
  const sel = $('session')
  const current = sel.value
  const options = [{ id: '', label: 'ohne Session' }, ...sessions.map((s) => ({
    id: s.id,
    label: `${s.name}${s.project ? ' · ' + s.project : ''}${s.workspace ? ' · ' + s.workspace : ''} (${s.bytes}/${s.budgetBytes} B)${s.state === 'closed' ? ' · geschlossen' : ''}`,
  }))]
  const signature = options.map((o) => o.id + o.label).join('|')
  if (sel.dataset.signature !== signature) {
    sel.dataset.signature = signature
    sel.innerHTML = options.map((o) => '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>').join('')
    if (options.some((o) => o.id === current)) sel.value = current
  }
  // Chat-Einstieg: ohne explizite Auswahl die letzte aktive Session oeffnen,
  // damit ein Turn nicht in einer neuen Wegwerf-Session landet.
  if (!sessionTouched && !initialSessionPicked && !sel.value && sessions.length) {
    const active = sessions.find((s) => s.state === 'active')
    if (active) sel.value = active.id
    initialSessionPicked = true
  }
}

function turnState(job) {
  return job.status || job.state || 'queued'
}

function selectSession(id) {
  const sel = $('session')
  if (sel.value !== id) sel.value = id
  sessionTouched = true
  syncWorkspaceForSession()
  renderChats()
}

async function ensureSession({ task = '' } = {}) {
  const current = $('session').value
  if (current) {
    const selected = sessionCache.find((s) => s.id === current)
    if (selected?.state === 'closed') throw new Error('Session ist geschlossen')
    return current
  }
  const cleaned = String(task || '').replace(/\s+/g, ' ').trim()
  const name = cleaned.slice(0, 60) || `Chat ${new Date().toLocaleTimeString('de-DE')}`
  const created = await api('/api/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, project: $('project').value.trim(), workspace: $('workspace').value || '' }),
  })
  await refresh()
  selectSession(created.id)
  toast('Session angelegt · ' + created.name)
  return created.id
}

function renderChats(sessions = sessionCache) {
  const box = $('chats')
  if (!box) return
  const selected = $('session').value
  const turnsOf = (id) => (statusCache.jobs || []).filter((job) => job.sessionId === id).slice(0, 4)
  const signature = JSON.stringify([
    selected,
    sessions.map((s) => [s.id, s.name, s.project, s.state, s.jobs, s.bytes, s.budgetBytes, s.updatedAt,
      turnsOf(s.id).map((j) => [j.id, turnState(j), j.exit, j.task])]),
  ])
  if (box.dataset.signature === signature) return
  box.dataset.signature = signature
  $('chat-count').textContent = sessions.length + ' · ' + sessions.filter((s) => s.state === 'active').length + ' aktiv'
  if (!sessions.length) {
    box.innerHTML = '<div class="chat-empty">Noch keine Session. Unten eine anlegen oder einfach einen Auftrag senden — die Session entsteht automatisch.</div>'
    return
  }
  box.innerHTML = sessions.map((s) => {
    const turns = turnsOf(s.id)
    const hidden = Math.max(0, Number(s.jobs || 0) - turns.length)
    return '<div class="chat' + (s.id === selected ? ' on' : '') + '" data-session="' + esc(s.id) + '" role="button" tabindex="0">' +
      '<div class="chat-top"><span class="chat-name">' + esc(s.name) + '</span><span class="chat-meta">' + esc(s.state === 'closed' ? 'zu' : 'aktiv') + '</span></div>' +
      '<div class="chat-meta">' + esc(s.project || 'ohne Projekt') + ' · ' + Number(s.jobs || 0) + ' Turns · ' + fmtTime(s.updatedAt) + '</div>' +
      (turns.length
        ? '<div class="chat-turns">' + turns.map((job) => '<div class="chat-turn" data-turn="' + esc(job.id) + '" role="button" tabindex="0">' +
            '<span class="role">' + esc(job.role) + '</span>' +
            '<span class="task">' + esc(String(job.task || '').replace(/\s+/g, ' ').slice(0, 64) || '—') + '</span>' +
            '<span class="state">' + esc(turnState(job) + (job.exit === null || job.exit === undefined ? '' : ' ' + job.exit)) + '</span></div>').join('') + '</div>'
        : '') +
      (hidden ? '<div class="chat-meta">+' + hidden + ' ältere Turns</div>' : '') +
      '</div>'
  }).join('')
}

$('chats').addEventListener('click', (e) => {
  const turn = e.target.closest('[data-turn]')
  if (turn) { e.stopPropagation(); openJob(turn.dataset.turn); return }
  const card = e.target.closest('[data-session]')
  if (card) selectSession(card.dataset.session)
})

$('chats').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return
  const turn = e.target.closest('[data-turn]')
  if (turn) { e.preventDefault(); openJob(turn.dataset.turn); return }
  const card = e.target.closest('[data-session]')
  if (card) { e.preventDefault(); selectSession(card.dataset.session) }
})

$('chat-new').addEventListener('submit', async (e) => {
  e.preventDefault()
  const name = $('chat-name').value.trim()
  if (!name) { $('chat-name').focus(); return }
  try {
    const created = await api('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, project: $('project').value.trim(), workspace: $('workspace').value || '' }),
    })
    $('chat-name').value = ''
    await refresh()
    selectSession(created.id)
    toast('Session angelegt · ' + created.name)
  } catch (error) { toast('Fehler: ' + error.message) }
})

$('session').addEventListener('change', () => {
  sessionTouched = true
  syncWorkspaceForSession()
  renderChats()
})

$('new-session').addEventListener('click', () => {
  $('chat-name').focus()
  $('chat-name').scrollIntoView({ block: 'nearest' })
})

$('swarm').addEventListener('click', async () => {
  const goal = $('task').value.trim()
  if (!goal) { toast('Ziel in das Auftragsfeld schreiben'); $('task').focus(); return }
  let sessionId
  try {
    sessionId = await ensureSession({ task: goal })
  } catch (error) {
    toast(error.message)
    return
  }
  const selected = sessionCache.find((s) => s.id === sessionId)
  if (selected?.state === 'closed') { toast('Session ist geschlossen'); return }
  try {
    const role = selectedSwarmRole()
    const started = await api('/api/sessions/' + encodeURIComponent(sessionId) + '/swarm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal, role }),
    })
    $('task').value = ''
    toast((started.policy?.orchestrator ? 'Orchestrator-Run gestartet · ' : 'Schwarm gestartet · ') + started.jobs.length + ' Jobs')
    refresh()
  } catch (error) { toast('Fehler: ' + error.message) }
})

$('close-session').addEventListener('click', async () => {
  const sessionId = $('session').value
  if (!sessionId) { toast('Keine Session ausgewaehlt'); return }
  if (!confirm('Session schliessen? Die Notizen bleiben erhalten.')) return
  try {
    await api('/api/sessions/' + encodeURIComponent(sessionId) + '/close', { method: 'POST' })
    toast('Session geschlossen')
    refresh()
  } catch (error) { toast('Fehler: ' + error.message) }
})

$('hierarchy').addEventListener('click', async () => {
  const goal = $('task').value.trim()
  if (!goal) { toast('Projektauftrag in das Auftragsfeld schreiben'); $('task').focus(); return }
  let sessionId
  try {
    sessionId = await ensureSession({ task: goal })
  } catch (error) {
    toast(error.message)
    return
  }
  const selected = sessionCache.find((s) => s.id === sessionId)
  if (selected?.state === 'closed') { toast('Session ist geschlossen'); return }
  try {
    const started = await api('/api/missions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal, sessionId }),
    })
    $('task').value = ''
    toast('Mission gestartet · ' + started.job.id)
    refresh()
  } catch (error) { toast('Fehler: ' + error.message) }
})

api('/api/roles').then((d) => syncRoles(d.roles || [])).catch(() => {})

// Default B: der persistente Orchestrator ist der Einstieg. Der Schwarm-Knopf
// schickt die gewaehlte Rolle mit; `orchestrator` startet den Wurzel-Run, alle
// anderen Rollen bleiben der flache API-Batch fuer externe A-Agenten.
$('hierarchy').textContent = 'orchestrator'
$('hierarchy').title = 'Projektauftrag an den persistenten Orchestrator'

api('/api/trace?limit=120').then((d) => {
  const events = d.events || []
  events.forEach((ev) => addEvent(ev, false))
  lastEventId = Math.max(0, ...events.map((ev) => Number(ev.id) || 0))
}).catch(() => {})
setInterval(() => { $('clock').textContent = clock() }, 1000)
$('clock').textContent = clock()
refresh()
// Bewusst Polling statt EventSource: ein Reload bricht keinen offenen Stream ab.
setInterval(refresh, 1000)
setInterval(refreshTrace, 1000)
