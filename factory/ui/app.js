import { $, esc, toast, api, showError, wireRetry } from '/ui/core.js'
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
import { createStudio } from '/ui/studio.js'
import { createAmbient } from '/ui/ambient.js'
import { swarmScene } from '/ui/scene.js'
import { createBridgeFeed } from '/ui/bridges.js'
import { teamView, teamHeadline, teamGrowth, teamRow, teamDetail } from '/ui/team.js'
import { createJobTable } from '/ui/jobtable.js'
import { createRuntimeProjection } from '/ui/projection.js'
import { createPerformanceController } from '/ui/performance.js'

const view = { paused: false, filter: 'all', rpmHist: [], graphSig: '', lastSpark: 0, focusAgent: null, focusKey: null }
const statusCache = { jobs: [], status: null, routing: null, board: null }
const projection = createRuntimeProjection()
const performanceController = createPerformanceController()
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
// Die Werkstatt: eine Ebene ueber dem Graphen, die nicht bei jeder
// Aenderung neu gezeichnet wird. Sie traegt Aura, Wartepfeil, Paketlauf und
// das Fluestern — alles, was atmen soll, waehrend der Graph statisch bleibt.
const studio = createStudio()
// Die Ueberbrung: echte Wartemeldungen, sonst — klar markiert — Atmosphaere.
const ambient = createAmbient()
// Die Ereigniskarten: dieselben Belegstuecke, aber schwebend ueber der
// Buehne. Der Feed haelt, welche Karte schon stand.
const bridges = createBridgeFeed()
// Die Vollansicht: alle Vorgaenge in einer Tabelle, wenn das Panel
// zu klein ist, um sie zu zeigen.
const jobtable = createJobTable({ openJob: openJobDelegated })
// Signaturen: der Strom der UI laeuft im Sekundentakt. Nur neu zeichnen, was
// sich geaendert hat, sonst flackern Bilder und Text.
let ambientSig = ''
let teamSig = ''
let teamOpen = false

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
    const runtime = projection.update({
      status,
      routing,
      board,
      roles: roleData.roles,
      sessions: sessionData.sessions,
      workspaces: workspaceData.workspaces,
    })
    entryMode = runtime.status.entryMode || 'orchestrator'
    jobform.syncRoles(runtime.roles)
    setSessions(runtime.sessions)
    chats.syncSessions(runtime.sessions)
    chats.syncProjects(runtime.sessions)
    chats.syncWorkspaces(runtime.workspaces)
    chats.syncWorkspaceForSession(runtime.sessions)
    $('m-queue').textContent = runtime.status.queue
    const liveJobs = activeJobsFrom(runtime.status)
    $('dot').className = 'dot ' + (liveJobs.all.length ? 'live' : '')
    $('m-running').textContent = liveJobs.all.length
      ? liveJobs.all.map((j) => j.role + ' · ' + String(j.id || '—').slice(-6)).join(' · ')
      : '—'
    $('m-pings').textContent = runtime.status.board.pings
    $('m-model').textContent = runtime.status.modell || '—'
    statusCache.jobs = runtime.status.jobs
    chats.renderChats(runtime.sessions)
    statusCache.status = runtime.status
    statusCache.routing = runtime.routing
    statusCache.board = runtime.board
    void syncRelease(runtime.status.release)
    $('lg-delivered').textContent = runtime.status.board.delivered || 0
    $('lg-fetched').textContent = runtime.status.board.fetched || 0
    $('lg-seen').textContent = runtime.status.board.seen || 0
    $('lg-done').textContent = runtime.status.board.done || 0
    renderGraph(runtime.status, runtime.routing, runtime.board, view)
    // Die lebende Ebene liest dieselbe Szene, die der Graph gerade gezeichnet
    // hat — nicht die gerenderte SVG, sondern die Rechnung dahinter.
    const scene = view.scene || swarmScene(runtime.status, runtime.board)
    ambient.update({ status: runtime.status, routing: runtime.routing, board: runtime.board })
    if (runtime.events.length) studio.pulseDecor(runtime.events, { storm: !!runtime.storm })
    // Die Karten kommen aus derselben Rechnung wie die Buehne: der Feed
    // sieht denselben Status und leitet daraus ab, was sich geaendert
    // hat. Erfunden wird hier nichts.
    const bridgeCards = bridges.update(runtime.status, runtime.routing, runtime.board)
    studio.render(scene, ambient.whisper(), bridgeCards)
    paintAmbient()
    paintTeam(runtime.status, runtime.board)
    renderJobs(runtime.status, runtime.routing)
    jobtable.update(runtime.status, runtime.routing)
    renderMission(runtime.status.missions, runtime.status)
    renderBoard(runtime.board)
    renderRouting(runtime.routing, view)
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
  wireRetry($('dot'), () => { refreshFailures = 0; refresh() })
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

// Die Ueberbrungs-Leiste. Echte Meldung und Atmosphaere stehen in
// unterschiedlichen Farben und tragen unterschiedliche Schilder — eine
// erfundene Handlung darf nie wie ein Betriebsereignis aussehen.
function paintAmbient() {
  const led = $('ambient-led')
  const text = $('ambient-text')
  const tag = $('ambient-tag')
  if (!led || !text || !tag) return
  const notices = ambient.notices
  const air = ambient.air
  const sig = notices.length ? 'r:' + notices[0].text + ':' + notices.length : (air ? 'a:' + air.text : 'i')
  if (sig === ambientSig) return
  ambientSig = sig
  if (notices.length) {
    const notice = notices[0]
    led.className = 'amb-led ' + notice.kind
    text.textContent = notice.text
    tag.textContent = notices.length > 1
      ? notices.length + ' Meldungen'
      : notice.kind === 'bad' ? 'blockiert' : notice.kind === 'warn' ? 'wartet' : 'laeuft'
    tag.className = 'amb-tag real ' + notice.kind
  } else if (air) {
    led.className = 'amb-led air'
    text.textContent = air.text
    tag.textContent = 'Atmosphaere'
    tag.className = 'amb-tag air'
  } else {
    led.className = 'amb-led idle'
    text.textContent = 'Werkstatt bereit'
    tag.textContent = ''
    tag.className = 'amb-tag'
  }
}

// Das Team: neun Arbeitsplaetze. Der Kopf traegt die Zahlen, die Leiste die
// Besetzung, die Tiefe den Wachstumsstreifen.
function paintTeam(status, board) {
  const nums = $('team-nums')
  const growth = $('team-growth')
  const row = $('team-row')
  const detail = $('team-detail')
  if (!nums || !row) return
  const view = teamView(status, board)
  const sig = view.members.map((m) => m.role + m.tone + m.jobs + m.tokens).join('|') + '#' + view.joined.length + '#' + view.total + '#' + view.active
  if (sig === teamSig) return
  teamSig = sig
  nums.textContent = teamHeadline(view)
  growth.textContent = teamGrowth(view)
  row.innerHTML = teamRow(view)
  if (detail && !detail.hidden) detail.innerHTML = teamDetail(view)
}

// Die Teamleiste klappt auf: eine Zeile im Normalfall, die ganze Besetzung
// mit Wachstumsstreifen auf Wunsch.
$('team-toggle').addEventListener('click', () => {
  teamOpen = !teamOpen
  const detail = $('team-detail')
  const toggle = $('team-toggle')
  if (detail) detail.hidden = !teamOpen
  if (toggle) toggle.setAttribute('aria-expanded', teamOpen ? 'true' : 'false')
  const caret = $('team-caret')
  if (caret) caret.textContent = teamOpen ? '▴' : '▾'
})

chats.wire()
jobform.wire()
wireStatusRetry()
jobtable.wire()
studio.mount()
performanceController.subscribe((profile) => studio.setPerformance(profile))
performanceController.mount()
performanceController.mountPanel(document.getElementById('p-perf'))

api('/api/roles').then((d) => jobform.syncRoles(d.roles || [])).catch((error) => toast('Rollen nicht geladen: ' + error.message))

// Default B: der persistente Orchestrator ist der Einstieg. Der Schwarm-Knopf
// schickt die gewaehlte Rolle mit; `orchestrator` startet den Wurzel-Run, alle
// anderen Rollen bleiben der flache API-Batch fuer externe A-Agenten.
$('hierarchy').textContent = 'orchestrator'
$('hierarchy').title = 'Projektauftrag an den persistenten Orchestrator'

boot.wire()
