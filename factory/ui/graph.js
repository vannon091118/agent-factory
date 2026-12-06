// Graph-/Netzansicht: isolierte SVG-Domaene der UI. Der Aufrufer reicht
// Status, Routing, Board und den fokussierten View-Zustand hinein.
import { identity } from '/ui/characters.js'
import { $, esc } from '/ui/core.js'
import { fmtNum, hue } from '/ui/format.js'
import { glyphFor } from '/ui/characters.js'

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

export function renderGraph(status, routing, board = { threads: [] }, view = {}) {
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
  const roles = [...new Set([...jobs.slice(0, 12).map((j) => j.role), ...boardRoles, ...(status.dynamic || [])])].slice(0, 5)
  // Knoten sind Agenteninstanzen, nicht Rollen: mehrere Agenten duerfen dieselbe Rolle tragen.
  const nodes = (status.agents || []).filter((a) => a.state === 'active').slice(0, 7)
  if (!nodes.length) {
    for (const role of roles) nodes.push({ id: 'role-' + role, role, owner: 'main', jobs: 0, tokens: 0, state: 'active' })
  }
  const color = loadState(ratio, cooling)
  const sig = JSON.stringify([
    view.focusAgent, view.focusKey,
    jobs.map((j) => [j.id, j.parentId || null, j.provider || null, j.state]),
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
    const col = edge.state === 'open' ? 'var(--warn)' : edge.state === 'fetched' ? '#9fd4ff' : edge.state === 'seen' ? 'var(--paper)' : 'var(--signal)'
    const w = 1 + Math.min(3, edge.count * 0.5)
    const arc = 'M 330 ' + y1 + ' C 462 ' + y1 + ', 462 ' + y2 + ', 330 ' + y2
    parts.push('<path class="edge ' + (edge.state === 'open' ? 'flow live' : edge.state === 'done' ? '' : 'flow') + '" style="--dur:2.4s;color:' + col + ';opacity:' + (edge.state === 'done' ? '.2' : '.85') + '" stroke-width="' + w.toFixed(2) + '" d="' + arc + '"><title>' + esc(a + ' ↔ ' + b + ' · ' + edge.count + '× · ' + edge.state) + '</title></path>')
  }

  // Delegation ist keine Forum-Kante: eigener Strich, eigene Farbe, direkt
  // aus parentId. Ein Parent ausserhalb der 50er-Statusliste fehlt ehrlich,
  // statt als erfundene Kante zu erscheinen.
  const roleOfJob = new Map(jobs.map((j) => [j.id, j.role]))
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
    const y1 = yOf.get(idA)
    const y2 = yOf.get(idB)
    if (y1 === undefined || y2 === undefined) continue
    parts.push('<path class="edge flow" stroke-dasharray="5 4" style="--dur:1.8s;color:#c9b8ff;opacity:.9" stroke-width="1.35" d="M 326 ' + y1 + ' C 390 ' + y1 + ', 390 ' + y2 + ', 326 ' + y2 + '"><title>' + esc('Delegation ' + parentRole + ' → ' + job.role) + '</title></path>')
  }

  nodes.forEach((agent) => {
    const role = agent.role
    // Kuro/Aoi sind Namen, keine zweite Knotenfarbe: der Tooltip nennt sie,
    // das sichtbare Label bleibt die Rolle. Zwei Instanzen teilen den Namen.
    const person = identity(role)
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
      '<title>' + esc(agent.role + (person.name !== agent.role ? ' · ' + person.name : '') + ' · ' + agent.owner + ' · ' + (agent.jobs || 0) + ' jobs · ' + fmtNum(agent.tokens || 0) + ' tok') + '</title>' +
      handoff +
      '<circle cx="' + x + '" cy="' + y + '" r="17" fill="hsl(' + hue(role) + ' 55% 13%)" stroke="hsl(' + hue(role) + ' 55% 38%)" stroke-width="1"/>' +
      '<circle class="ring" cx="' + x + '" cy="' + y + '" r="23" stroke="hsl(' + hue(role) + ' 70% 60%)"/>' +
      '<text class="glyph" x="' + x + '" y="' + (y + 3) + '" text-anchor="middle" fill="hsl(' + hue(role) + ' 62% 78%)">' + esc(glyphFor(role)) + '</text>' +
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
