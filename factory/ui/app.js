import { $, esc, toast, api, showError } from '/ui/core.js'
import { openConfig } from '/ui/config.js'
import { renderGraph } from '/ui/graph.js'
import { renderBoard, renderJobs, renderMission, renderRouting } from '/ui/panels.js'
import { eventKind } from '/ui/domain.js'
import { syncRelease } from '/ui/release.js'
import { openHistory } from '/ui/history.js'
import { createChats, setSessions, getSessions } from '/ui/chats.js'
import { createDrawer } from '/ui/drawer.js'
import { createJobForm } from '/ui/jobform.js'
import { createBoot } from '/ui/boot.js'

const view = { paused: false, filter: 'all', rpmHist: [], graphSig: '', lastSpark: 0, focusAgent: null, focusKey: null }
const statusCache = { jobs: [], status: null, routing: null, board: null }
let entryMode = 'orchestrator'

let refreshFailures = 0
let lastEventId = 0

// Eine Definition dafuer, was gerade laeuft und was wartet. Kopf-Dot und
// m-running lesen dieselbe Liste; zwei getrennte Ableitungen im selben File
// waren genau die Sorte zweite Wahrheit, die die Buehne hinter sich hat.
// Wartende Manager belegen keinen Worker, leben aber — ohne sie wirkt der
// Heartbeat wie ein toter Prozess.
function activeJobsFrom(status = {}) {
  const running = (status.runningJobs || (status.running ? [{ id: status.running, role: status.runningRole }] : []))
    .map((job) => ({ ...job, role: job.role || 'job', waiting: false }))
  const waiting = (status.waitingJobs || [])
    .map((job) => ({ ...job, role: (job.role || 'job') + ' (wartet)', waiting: true }))
  return { running, waiting, all: [...running, ...waiting] }
}

// Die Module brauchen einander nur ueber diese duennen Delegationen; der Zustand
// bleibt hier, damit es genau eine Quelle fuer view/statusCache/entryMode gibt.
function openJobDelegated(id) { return drawer.openJob(id) }
function openThreadDelegated(id) { return drawer.openThread(id) }
function closeDrawerDelegated() { return drawer.closeDrawer() }

const chats = createChats({ statusCache, refresh, openJob: openJobDelegated })
const drawer = createDrawer({ view, statusCache, renderGraph, refresh })
const jobform = createJobForm({
  refresh,
  ensureSession: (options) => chats.ensureSession(options),
  getSessions,
  isOrchestratorEntry: () => entryMode === 'orchestrator',
})
const boot = createBoot({
  view, refresh, refreshTrace, addEvent,
  openJob: openJobDelegated, openThread: openThreadDelegated, closeDrawer: closeDrawerDelegated,
  setLastEventId: (value) => { lastEventId = value },
})

async function refresh() {
  try {
    const [status, routing, board, roleData, sessionData, workspaceData] = await Promise.all([
      api('/api/status'), api('/api/routing'), api('/api/board'), api('/api/roles'), api('/api/sessions'), api('/api/workspaces'),
    ])
    entryMode = status.entryMode || 'orchestrator'
    jobform.syncRoles(roleData.roles || [])
    setSessions(sessionData.sessions || [])
    chats.syncSessions(sessionData.sessions || [])
    chats.syncProjects(sessionData.sessions || [])
    chats.syncWorkspaces(workspaceData.workspaces || [])
    chats.syncWorkspaceForSession(sessionData.sessions || [])
    $('m-queue').textContent = status.queue
    const liveJobs = activeJobsFrom(status)
    $('dot').className = 'dot ' + (liveJobs.all.length ? 'live' : '')
    $('m-running').textContent = liveJobs.all.length
      ? liveJobs.all.map((j) => j.role + ' · ' + String(j.id || '—').slice(-6)).join(' · ')
      : '—'
    $('m-pings').textContent = status.board.pings
    $('m-model').textContent = status.modell || '—'
    statusCache.jobs = status.jobs || []
    chats.renderChats(sessionData.sessions || [])
    statusCache.status = status
    statusCache.routing = routing
    statusCache.board = board
    void syncRelease(status.release)
    $('lg-delivered').textContent = status.board.delivered || 0
    $('lg-fetched').textContent = status.board.fetched || 0
    $('lg-seen').textContent = status.board.seen || 0
    $('lg-done').textContent = status.board.done || 0
    renderGraph(status, routing, board, view)
    renderJobs(status)
    renderMission(status.missions, status)
    renderBoard(board)
    renderRouting(routing, view)
    refreshFailures = 0
    // Nach dem ersten echten Render steht die Dock-Hoehe fest; der Cache in
    // syncDockHeight() macht den Aufruf danach kostenlos.
    boot.syncDockHeight()
  } catch (error) {
    // Ein Daemon, der einmal 500 sagt, ist nicht tot. Nach drei Fehlschlaegen
    // still zu verstummen hiess: die UI zeigt fuer immer "offline", ohne dass
    // jemand erfaehrt warum. Also weiter pollen, aber mit sichtbarem Grund und
    // wachsendem Abstand statt Endlosschleife im Sekundentakt.
    refreshFailures += 1
    $('dot').className = 'dot dead'
    $('m-running').textContent = 'offline'
    if (refreshFailures === 1 || refreshFailures % 30 === 0) showError(error, 'Verbindung')
    setTimeout(refresh, Math.min(750 * refreshFailures, 5000))
  }
}

// Der Kopf-Punkt ist der manuelle Retry: ein Klick fragt sofort neu, statt auf
// den naechsten Poll zu warten. Kein neues Panel fuer einen Zustand.
function wireStatusRetry() {
  const dot = $('dot')
  dot.style.cursor = 'pointer'
  dot.title = 'Status neu laden'
  dot.setAttribute('role', 'button')
  dot.setAttribute('tabindex', '0')
  const again = () => { refreshFailures = 0; refresh() }
  dot.addEventListener('click', again)
  dot.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); again() }
  })
}

function visible(ev) {
  if (view.filter === 'all') return true
  // Missionen haben eine eigene Spur: eventKind() mappt sie auf 'system', und
  // ohne diesen Zweig waeren Stufenwechsel und Zwischenberichte im Strom
  // nicht auffindbar.
  if (view.filter === 'mission') return String(ev.type || '').startsWith('mission.')
  return eventKind(ev.type) === view.filter
}

function addEvent(ev, fresh) {
  const box = $('events')
  if (!visible(ev)) return
  const line = document.createElement('div')
  line.className = 'ev' + (fresh ? ' fresh' : '')
  line.dataset.kind = eventKind(ev.type)
  // Routing-Entscheidungen sollen nicht nur als nackter Event-Name erscheinen:
  // Providerwechsel und Grund (z. B. rpm_limit) sind fuer den Nutzer sichtbar.
  const routingDetail = String(ev.type || '').startsWith('routing.')
    ? [ev.von && ev.nach ? `${ev.von}->${ev.nach}` : ev.provider, ev.modell, ev.grund].filter(Boolean).join(' · ')
    : ''
  // Missions-Events tragen Stufe, Bericht und Quelle im Payload. Ohne diesen
  // Zweig steht in der Strom-Zeile nur der Event-Name und der Grund fehlt.
  const missionDetail = String(ev.type || '').startsWith('mission.')
    ? [ev.stage, ev.bericht, ev.hinweis, ev.source].filter(Boolean).join(' · ')
    : ''
  // Status und Routing-Kontext kombinieren: `routing.done` soll nicht nur
  // "200" zeigen, sondern auch den Provider, bei dem der Turn gelandet ist.
  const detail = ev.werkzeug || ev.art || missionDetail ||
    (routingDetail ? [routingDetail, ev.status].filter(Boolean).join(' · ') : ev.status) ||
    ev.role || ev.author || ev.hinweis || ''
  const who = ev.jobId || ev.threadId || ''
  line.innerHTML = '<span class="t">' + esc(String(ev.t || '').slice(11, 19)) + '</span>' +
    '<span class="type">' + esc(ev.type) + '</span>' +
    '<span class="msg">' + esc((who ? who + '  ' : '') + detail) + '</span>'
  box.prepend(line)
  while (box.children.length > 260) box.lastChild.remove()
}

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

// Navigation im Kopf: Drawer, Akte, Graph-Knoten, Thread-Liste.
$('config').addEventListener('click', () => openConfig())
$('hist').addEventListener('click', () => openHistory({ openAgent: (id) => drawer.openAgent(id) }))
$('jobs').addEventListener('click', (e) => {
  const row = e.target.closest('[data-job]')
  if (row) openJobDelegated(row.dataset.job)
})
$('graph').addEventListener('click', (e) => {
  const node = e.target.closest('[data-agent]')
  if (node) drawer.openAgent(node.dataset.agent)
})
$('threads').addEventListener('click', (e) => {
  const card = e.target.closest('[data-thread]')
  if (card) openThreadDelegated(card.dataset.thread)
})

chats.wire()
jobform.wire()
wireStatusRetry()

api('/api/roles').then((d) => jobform.syncRoles(d.roles || [])).catch((error) => toast('Rollen nicht geladen: ' + error.message))

// Default B: der persistente Orchestrator ist der Einstieg. Der Schwarm-Knopf
// schickt die gewaehlte Rolle mit; `orchestrator` startet den Wurzel-Run, alle
// anderen Rollen bleiben der flache API-Batch fuer externe A-Agenten.
$('hierarchy').textContent = 'orchestrator'
$('hierarchy').title = 'Projektauftrag an den persistenten Orchestrator'

boot.wire()
