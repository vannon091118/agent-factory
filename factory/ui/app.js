import { $, esc, toast, api } from '/ui/core.js'
import { openConfig } from '/ui/config.js'
import { avatar, clock, fmtNum, fmtTime } from '/ui/format.js'
import { nameFor } from '/ui/cast.js'
import { renderGraph } from '/ui/graph.js'
import { renderBoard, renderJobs, renderMission, renderRouting } from '/ui/panels.js'
import { eventKind, sessionTurnState } from '/ui/domain.js'
import { syncRelease } from '/ui/release.js'

const view = { paused: false, filter: 'all', rpmHist: [], graphSig: '', lastSpark: 0, focusAgent: null, focusKey: null }
const statusCache = { jobs: [], status: null, routing: null, board: null }
let entryMode = 'orchestrator'
let sessionCache = []
let sessionTouched = false
let initialSessionPicked = false

let refreshFailures = 0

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
    const liveJobs = activeJobsFrom(status)
    $('dot').className = 'dot ' + (liveJobs.all.length ? 'live' : '')
    $('m-running').textContent = liveJobs.all.length
      ? liveJobs.all.map((j) => j.role + ' · ' + String(j.id || '—').slice(-6)).join(' · ')
      : '—'
    $('m-pings').textContent = status.board.pings
    $('m-model').textContent = status.modell || '—'
    statusCache.jobs = status.jobs || []
    renderChats(sessionData.sessions || [])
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
    syncDockHeight()
  } catch {
    $('dot').className = 'dot dead'
    $('m-running').textContent = 'offline'
    if (refreshFailures++ < 3) setTimeout(refresh, 750)
  }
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

// Akte und Vorgang tragen denselben Kopf: Gesicht, Name, Rolle, Owner, Status.
// Zwei Stellen, eine Funktion — sonst laufen die zwei Ansichten auseinander.
function agentHead(role, owner, state) {
  return '<div class="dossier">' + avatar(role, 46) +
    '<div><span class="dossier-name">' + esc(nameFor(role)) + '</span>' +
    '<span class="dossier-role">' + esc(role) +
    (owner ? ' · ' + esc(owner) : '') + (state ? ' · ' + esc(state) : '') + '</span></div></div>'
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
      // Ohne diese Zeile steht in der Akte "blocked · exit 96" und der Grund
      // (Timeout, Contract-Fehler, Abbruch) ist nirgends lesbar.
      ...(job.error ? [['Fehler', job.error]] : []),
      ['Contract', job.contractError ? 'ungültig: ' + job.contractError : job.contract ? 'ok' : '—'],
      ['Agent', job.agentId || '—'],
      ['Session', job.sessionId || '—'],
      ['Workspace', job.workspace || '— (Standard /project)'],
      ['Key', job.key || '—'],
      ['Kontext', (job.contextBytes || 0) + ' B von ' + (job.contextWindow || 0) + ' tok'],
      ['Thread', job.threadId || '—'],
    ]
    $('drawer-body').innerHTML =
      agentHead(job.role, '', (job.status || job.state) + '') +
      '<div class="kv">' + rows.map((r) => '<span>' + esc(r[0]) + '</span><span' + (r[0] === 'Fehler' ? ' class="bad"' : '') + '>' + esc(r[1]) + '</span>').join('') + '</div>' +
      '<h2>Auftrag</h2><pre>' + esc(job.task || '') + '</pre>' +
      (job.context ? '<h2>Kontext</h2><pre>' + esc(job.context.slice(0, 4000)) + '</pre>' : '') +
      '<h2>Contract</h2><pre>' + esc(JSON.stringify(job.contract, null, 2) || 'null') + '</pre>' +
      '<h2>Ergebnis</h2><pre>' + esc(job.resultPreview || '(kein Ergebnis)') + '</pre>'
    view.focusAgent = job.agentId || null
    view.focusKey = job.key || null
    if (statusCache.status) renderGraph(statusCache.status, statusCache.routing, statusCache.board, view)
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
      agentHead(agent.role, agent.owner, agent.state) +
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
  if (statusCache.status) renderGraph(statusCache.status, statusCache.routing, statusCache.board, view)
}

async function openHistory() {
  try {
    const data = await api('/api/agents')
    // Nur wirklich pensionierte Instanzen. `idle` ist ein lebender Agent ohne
    // Job, kein Ruhestaendler — sonst behauptet der Drawer einen Austritt,
    // den es nie gab (retiredAt ist dann leer).
    const retired = (data.agents || []).filter((a) => a.state === 'retired')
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

// Steuerkanal aus dem Leitstand in den laufenden Manager. Die Ziel-Job-ID setzt
// renderMission() auf das Panel; ohne aktiven Orchestrator bleiben die Knoepfe
// aus, statt ins Leere zu schreiben.
$('mission-control').addEventListener('submit', async (e) => {
  e.preventDefault()
  const jobId = $('p-mission')?.dataset?.job
  const input = $('mission-message')
  const body = input.value.trim()
  if (!jobId) { toast('Kein aktiver Orchestrator'); return }
  if (!body) { input.focus(); return }
  try {
    const sent = await api('/api/jobs/' + encodeURIComponent(jobId) + '/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    })
    input.value = ''
    toast(sent.woken ? 'zugestellt · Manager geweckt' : 'zugestellt · wird beim Aufwachen gelesen')
    refresh()
  } catch (error) { toast('Fehler: ' + error.message) }
})

$('mission-cancel').addEventListener('click', async () => {
  const jobId = $('p-mission')?.dataset?.job
  if (!jobId) { toast('Kein aktiver Orchestrator'); return }
  if (!confirm('Laufenden Orchestrator abbrechen? Die Kind-Jobs bleiben sichtbar.')) return
  try {
    await api('/api/jobs/' + encodeURIComponent(jobId) + '/cancel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Abbruch im Leitstand' }),
    })
    toast('abgebrochen')
    refresh()
  } catch (error) { toast('Fehler: ' + error.message) }
})

$('filters').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-f]')
  if (!chip) return
  view.filter = chip.dataset.f
  document.querySelectorAll('#filters .chip').forEach((c) => c.classList.toggle('on', c === chip))
  $('events').innerHTML = ''
  api('/api/trace?limit=120').then((d) => d.events.forEach((ev) => addEvent(ev, false))).catch((error) => {
    // Ein leerer Strom ist nicht dasselbe wie ein nicht gelesener. Ohne diese
    // Zeile sieht ein 403/500 im Trace wie "nichts passiert" aus.
    $('events').innerHTML = '<div class="row"><span class="meta">Trace nicht lesbar: ' + esc(error.message) + '</span></div>'
  })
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
      turnsOf(s.id).map((j) => [j.id, sessionTurnState(j), j.exit, j.task])]),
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
            '<span class="state">' + esc(sessionTurnState(job) + (job.exit === null || job.exit === undefined ? '' : ' ' + job.exit)) + '</span></div>').join('') + '</div>'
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

api('/api/roles').then((d) => syncRoles(d.roles || [])).catch((error) => toast('Rollen nicht geladen: ' + error.message))

// Default B: der persistente Orchestrator ist der Einstieg. Der Schwarm-Knopf
// schickt die gewaehlte Rolle mit; `orchestrator` startet den Wurzel-Run, alle
// anderen Rollen bleiben der flache API-Batch fuer externe A-Agenten.
$('hierarchy').textContent = 'orchestrator'
$('hierarchy').title = 'Projektauftrag an den persistenten Orchestrator'

// Die Dock-Hoehe ist nicht konstant: sie haengt an der Breite (der Composer
// bricht um) und am aufgeklappten „mehr". Toast und Drawer-Padding lesen
// --dock-h, also wird sie gemessen statt geraten.
let dockHeightSeen = 0
function syncDockHeight() {
  const dock = document.querySelector('.dock')
  const root = document.documentElement
  if (!dock || !root || !root.style || !root.style.setProperty) return
  const rect = dock.getBoundingClientRect ? dock.getBoundingClientRect() : null
  const h = Math.round(Number(dock.offsetHeight) || (rect ? Number(rect.height) : 0) || 0)
  if (!h || h === dockHeightSeen) return
  dockHeightSeen = h
  root.style.setProperty('--dock-h', h + 'px')
}
syncDockHeight()
// Der DOM-Shim der UI-Tests kennt weder window noch ResizeObserver; im Browser
// melden beide, wenn der Composer die Dock-Hoehe veraendert.
if (typeof addEventListener === 'function') addEventListener('resize', syncDockHeight)
if (typeof ResizeObserver === 'function') {
  const dockBox = document.querySelector('.dock')
  if (dockBox) new ResizeObserver(syncDockHeight).observe(dockBox)
}

// Mobil zeigt der Composer zuerst nur Auftrag und Einreihen. Der Rest klappt
// auf Wunsch auf; auf Desktop ist der Schalter unsichtbar und der Block offen.
$('composer-more').addEventListener('click', () => {
  const open = $('jobform').classList.toggle('expanded')
  document.querySelector('.composer').classList.toggle('expanded')
  $('composer-more').setAttribute('aria-expanded', open ? 'true' : 'false')
  $('composer-more').textContent = open ? 'weniger' : 'mehr'
  syncDockHeight()
})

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
