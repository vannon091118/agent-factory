// Graph-/Netzansicht: isolierte SVG-Domaene der UI. Der Aufrufer reicht
// Status, Routing, Board und den fokussierten View-Zustand hinein.
import { glyphFor, identity } from '/ui/characters.js'
import { $, esc } from '/ui/core.js'
import { fmtNum } from '/ui/format.js'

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

// Zwei Zeilen Sprechblase ohne Textmetrics: an Wortgrenzen, mit Ellipse.
function bubbleLines(text, max = 30) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (!line) line = w
    else if ((line + ' ' + w).length <= max) line += ' ' + w
    else {
      lines.push(line)
      line = w
      if (lines.length === 2) break
    }
  }
  if (line && lines.length < 2) lines.push(line)
  if (lines.length === 2 && words.join(' ').length > lines.join(' ').length) {
    lines[1] = lines[1].slice(0, max - 1).trimEnd() + '…'
  }
  return lines.length ? lines : ['—']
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
  const W = 1060, H = 560
  if (typeof svg.setAttribute === 'function') svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H)
  const dx = 800, dy = 280
  const px = 975, py = 280
  const stroke = color === 'bad' ? 'var(--bad)' : color === 'warm' ? 'var(--warn)' : 'var(--signal)'
  const upW = edgeWidth(upTok)
  const downW = edgeWidth(downTok)
  const dur = (ratio > 0.75 ? 0.9 : 1.6) + 's'
  const parts = []

  parts.push('<defs><radialGradient id="aura"><stop offset="0%" stop-color="' + (color === 'signal' ? '#d7ff3f' : color === 'warm' ? '#ffb84d' : '#ff5d5d') + '" stop-opacity=".35"/><stop offset="100%" stop-color="#000" stop-opacity="0"/></radialGradient></defs>')
  parts.push('<ellipse cx="' + dx + '" cy="' + dy + '" rx="250" ry="200" fill="url(#aura)" opacity="' + (live ? 0.5 : 0.16) + '"/>')

  // Feste Anker: der Besitzer links, der Schwarm als Traube, Router rechts.
  // Die Zwoelf-Uhr-Position bleibt frei fuer die Sprechblase.
  const slots = [
    { x: 300, y: 130 }, { x: 470, y: 120 }, { x: 640, y: 168 },
    { x: 330, y: 390 }, { x: 500, y: 420 }, { x: 660, y: 380 },
  ]
  const posOf = new Map(nodes.map((a, i) => [a.id, slots[i % slots.length]]))
  const nodeOfRole = new Map()
  for (const a of nodes) if (!nodeOfRole.has(a.role)) nodeOfRole.set(a.role, a.id)
  const mainPosts = threads.filter((t) => t.author === 'main').length +
    threads.reduce((n, t) => n + (t.comments || []).filter((c) => c.author === 'main').length, 0)

  // Der Eigentuemer steht als Erstes — mit einer Kante zu jedem Agenten.
  parts.push('<g>' +
    '<circle cx="86" cy="' + dy + '" r="34" fill="hsl(74 55% 12%)" stroke="hsl(74 70% 42%)" stroke-width="1.2"/>' +
    '<circle class="ring" cx="86" cy="' + dy + '" r="44" stroke="hsl(74 70% 55%)"/>' +
    '<text class="glyph" x="86" y="' + (dy + 4) + '" text-anchor="middle" fill="hsl(74 70% 80%)">OWN</text>' +
    '<rect class="plate" x="10" y="' + (dy + 44) + '" width="152" height="52" rx="10"/>' +
    '<text class="plate-name" x="86" y="' + (dy + 62) + '" text-anchor="middle">orchestrator</text>' +
    '<text class="plate-role" x="86" y="' + (dy + 76) + '" text-anchor="middle">main · ' + mainPosts + ' beiträge</text>' +
    '<text class="plate-status" x="86" y="' + (dy + 89) + '" text-anchor="middle" fill="var(--dim)">' + (currentJob ? 'arbeitet' : 'bereit') + '</text>' +
    '</g>')

  // Agenten sind untereinander über das Forum verbunden: offen, gelesen, geantwortet.
  for (const [key, edge] of pairs) {
    const [a, b] = key.split('|')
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
    parts.push('<path class="edge ' + (edge.state === 'open' ? 'flow live' : edge.state === 'done' ? '' : 'flow') + '" style="--dur:2.4s;color:' + col + ';opacity:' + (edge.state === 'done' ? '.16' : '.55') + '" stroke-width="' + w.toFixed(2) + '" d="' + arc + '"><title>' + esc(a + ' ↔ ' + b + ' · ' + edge.count + '× · ' + edge.state) + '</title></path>')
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
    const p1 = posOf.get(idA)
    const p2 = posOf.get(idB)
    if (!p1 || !p2) continue
    const mx = (p1.x + p2.x) / 2 - 50
    const my = (p1.y + p2.y) / 2
    parts.push('<path class="edge flow" stroke-dasharray="5 4" style="--dur:1.8s;color:#c9b8ff;opacity:.5" stroke-width="1" d="M ' + p1.x + ' ' + p1.y + ' Q ' + mx + ' ' + my + ' ' + p2.x + ' ' + p2.y + '"><title>' + esc('Delegation ' + parentRole + ' → ' + job.role) + '</title></path>')
  }

  nodes.forEach((agent) => {
    const role = agent.role
    // Kuro/Aoi sind Namen, keine zweite Knotenfarbe: der Tooltip nennt sie,
    // das sichtbare Label bleibt die Rolle. Zwei Instanzen teilen den Namen.
    const person = identity(role)
    const p = posOf.get(agent.id)
    const x = p.x, y = p.y
    const doppelt = nodes.filter((n) => n.role === role).length > 1
    const onDuty = !!currentJob && (
      (!!currentJob.agentId && currentJob.agentId === agent.id) ||
      (!currentJob.agentId && currentJob.role === role) ||
      agent.id === 'role-' + role
    )
    const handoff = currentJob && onDuty
      ? '<text class="edge-tag" x="' + x + '" y="' + (y - 46) + '" text-anchor="middle">' + upEst + fmtNum(upTok) + ' tok · ' +
        Math.max(1, Math.round((currentJob.contextBytes || 0) / 1024)) + 'k ctx</text>'
      : ''
    const runningHere = !!onDuty
    // Ein gerade beendeter Job ist Arbeit, aber keine laufende: exit 0 heisst
    // fertig, alles andere gescheitert. "arbeitet" bleibt dem Laufenden.
    const done = jobs.filter((j) => j.role === role && j.finishedAt && now - new Date(j.finishedAt).getTime() < 4000)
      .sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0]
    // `active` heisst: in dieser Rolle laeuft JETZT Arbeit. Ein vor <4 s
    // beendeter Job ist Arbeit, aber keine laufende — er bekommt `just-done`
    // und ein Statuswort, nicht die Lauf-Klasse. Vorher konnte ein nur
    // deklarierter Knoten `agent active` tragen, weil `done` mitzaehlte.
    const active = runningHere || runningRoles.has(role)
    const justDone = !active && !!done
    const tokens = jobs.find((j) => j.role === role)?.tokens || 0
    const w = edgeWidth(tokens)
    const st = pingState.get(role)
    const jobCount = jobs.filter((j) => j.role === role).length
    const mainCol = st === 'open' ? 'var(--warn)' : st === 'seen' ? 'var(--paper)' : 'var(--signal)'
    const mainW = (1 + Math.min(4, jobCount * 0.55)).toFixed(2)
    // Statuswort wie im Zielbild: eine Zeile, die den Zustand erzaehlt.
    const word = st === 'open' ? 'wartet'
      : active ? 'arbeitet'
      : done ? (done.exit === 0 ? 'fertig' : 'gescheitert')
      : 'bereit'
    const wordCol = st === 'open' ? 'var(--warn)'
      : active ? 'var(--signal)'
      : done ? (done.exit === 0 ? 'var(--signal)' : 'var(--bad)')
      : 'var(--dim)'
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
      '</g>')
  })

  // Neue Forumspost als Sprechblase an der Figur, die sie geschrieben hat.
  // Unter der oberen Reihe, ueber der unteren — nie in die Nachbarreihe.
  const newest = threads.length ? threads[threads.length - 1] : null
  const speaker = newest && newest.author && newest.author !== 'main' ? nodeOfRole.get(newest.author) : null
  const sp = speaker ? posOf.get(speaker) : null
  if (sp && newest) {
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
    parts.push('<g class="bubble">' +
      '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="12"/>' + tail +
      '<text class="bubble-who" x="' + (bx + 14) + '" y="' + (by + 18) + '">' + esc((identity(newest.author).name || newest.author) + ' · ' + String(newest.status || 'offen')) + '</text>' +
      lines.map((l, i) => '<text class="bubble-title" x="' + (bx + 14) + '" y="' + (by + 38 + i * 18) + '">' + esc(l) + '</text>').join('') +
      '</g>')
  }

  // Daemon
  parts.push('<g>' +
    '<polygon class="core' + (live ? ' on' : '') + '" points="' + dx + ',' + (dy - 44) + ' ' + (dx + 44) + ',' + dy + ' ' + dx + ',' + (dy + 44) + ' ' + (dx - 44) + ',' + dy + '"/>' +
    '<text class="node-label on" x="' + dx + '" y="' + (dy + 3) + '" text-anchor="middle">FACTORY</text>' +
    '<text class="node-label" x="' + dx + '" y="' + (dy + 62) + '" text-anchor="middle">' + (currentJob ? 'arbeitet' : recentJob ? 'nachlauf' : 'bereit') + '</text>' +
    '</g>')

  // Provider rechts
  const name = providerLabel(status.provider)
  parts.push('<g>' +
    '<rect class="provider" x="' + (px - 60) + '" y="' + (py - 31) + '" width="120" height="62" rx="6" fill="#0f1115" stroke="' + (live ? stroke : 'var(--hair)') + '"/>' +
    '<text class="node-label on" x="' + px + '" y="' + (py - 4) + '" text-anchor="middle">' + esc(name) + '</text>' +
    '<text class="edge-tag" x="' + px + '" y="' + (py + 12) + '" text-anchor="middle">' + esc((status.provider?.model || '').split('/').pop().slice(0, 13) + '…') + '</text>' +
    '</g>')

  // Upstream / Downstream
  // Die Daemon-Provider-Schleife bleibt eine Linse, kein Halo: zwei ruhige
  // Boegen ueber und unter der Schluesselspur.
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

  // Schlüssel als Routing-Hops zwischen Daemon und Provider. Die Details
  // stehen im Tooltip und im Schlüssel-Panel; hier zaehlt nur der Weg.
  const hopN = Math.min(keys.length, 4)
  keys.slice(0, 4).forEach((k, i) => {
    const kr = k.rpm / Math.max(1, k.learnedLimit)
    const col = k.cooldownMs || kr > 0.9 ? 'var(--bad)' : kr > 0.6 ? 'var(--warn)' : 'var(--signal)'
    const kx = 878
    const ky = dy + (i - (hopN - 1) / 2) * 32
    const gerade = (runningJob && runningJob.key === k.key) || view.focusKey === k.key
    parts.push('<circle class="keydot' + (k.inflight || gerade ? ' hot' : '') + '" cx="' + kx + '" cy="' + ky + '" r="' + (gerade ? 8 : 5.8) + '" stroke="' + col + '" stroke-width="' + (gerade ? 2.2 : 1.5) + '"><title>' +
      esc(k.key + ' · ' + k.rpm + '/' + k.learnedLimit + ' rpm · ' + fmtNum(k.tpm || 0) + ' tpm · ' + k.latency + ' ms · ' + (k.inflight || 0) + ' live') + '</title></circle>')
  })
  if (keys.length) {
    parts.push('<text class="edge-tag" x="878" y="' + (dy + 98) + '" text-anchor="middle">' +
      keys.length + ' schlüssel · ' + keys.filter((k) => k.inflight).length + ' live</text>')
  }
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
