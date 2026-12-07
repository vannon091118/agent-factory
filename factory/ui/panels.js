// Stabile Listen-/Board-/Routing-Panels. Sie lesen nur Statusdaten und das
// explizit uebergebene View-Objekt; Klicks und Polling bleiben in app.js.
import { $, esc } from '/ui/core.js'
import { avatar, duration } from '/ui/format.js'
import { jobState } from '/ui/domain.js'
import { phaseTrack, waitingReason } from '/ui/phases.js'

function badge(job) {
  const state = jobState(job)
  return '<span class="badge ' + esc(state) + '">' + esc(state) + (job.exit === null || job.exit === undefined ? '' : ' ' + job.exit) + '</span>'
}

// Die Ledger-Zeile zeigt den ganzen Weg eines Vorgangs: von der Annahme bis
// zum Ergebnis. Vorher stand dort ein Statuswort — "running" sagt, dass
// etwas laeuft, aber nicht, wie weit der Weg ist. Die Spur macht den
// Fortschritt sichtbar, und der Warteschluessel sagt, woran es haengt.
export function renderJobs(status, routing) {
  const rows = status.jobs || []
  const roleOf = new Map(rows.map((j) => [j.id, j.role]))
  // Die Zahl steht am Panelkopf: das Panel zeigt nur wenige Zeilen, die
  // Liste aber mehr. Wer weiss, wie viele es sind, scrollt gezielt.
  const count = $('job-count')
  if (count) {
    const live = rows.filter((j) => j.state === 'running' || j.state === 'waiting').length
    count.textContent = rows.length + (rows.length === 1 ? ' Vorgang' : ' Vorgaenge') + (live ? ' · ' + live + ' aktiv' : '')
    count.className = 'count' + (live ? ' live' : '')
  }
  $('jobs').innerHTML = rows.length ? rows.map((j) => {
    const reason = waitingReason(j, { status, routing })
    // Die Delegation wird als Kette sichtbar: wer hat diesen Vorgang
    // weitergegeben? Das ist der Teil, der im Graphen nur als Linie lesbar
    // war — hier steht er als Wort.
    const from = j.parentId && roleOf.has(j.parentId) ? roleOf.get(j.parentId) : null
    const detail = '<span class="id"><b>' + esc(j.id) + '</b>' +
      (from ? '<em class="from"> von ' + esc(from) + '</em>' : '') +
      '</span>'
    // Der Grund steht in eigener Spalte. In der Zeile laeuft er kurz; der
    // volle Text steht im Tooltip — eine Zeile, die sich nicht lesen laesst,
    // ist schlechter als keine.
    const why = reason
      ? '<span class="why" title="' + esc(reason) + '">' + esc(reason.length > 42 ? reason.slice(0, 41) + '…' : reason) + '</span>'
      : '<span class="why none">—</span>'
    return '<div class="row job-row" role="button" tabindex="0" data-job="' + esc(j.id) + '" title="' +
        esc(j.role + ' · ' + j.id + (j.error ? ' · ' + j.error : '')) + '">' +
      '<span class="who">' + avatar(j.role, 20) + '<span class="role">' + esc(j.role) + '</span></span>' +
      phaseTrack(j) +
      detail +
      why +
      '<span class="time">' + esc(duration(j)) + '</span>' +
      badge(j) +
    '</div>'
  }).join('') : '<div class="row"><span class="id">noch keine Vorgaenge</span></div>'
}

export function renderBoard(board) {
  const threads = (board.threads || []).slice().reverse()
  const statuses = board.statuses || []
  $('board-count').textContent = threads.length + ' threads · ' + threads.filter((t) => t.status === 'open').length + ' offen'
  const statusHtml = statuses.length
    ? statuses.slice(0, 8).map((s) =>
      '<div class="statusline">' + avatar(s.role, 18) + ' <b>' + esc(s.role) + '</b> · ' + esc(s.state) +
      ' · ' + esc(s.summary) + (s.openTasks?.length ? ' · offen: ' + esc(s.openTasks.join(' | ')) : '') + '</div>').join('')
    : '<div class="statusline">Board-Status leer. Beim nächsten Lauf schreibt der Agent ihn.</div>'
  // Taxonomie wie im Zielbild: eine Frage ist eine Frage, eine Antwort eine
  // Antwort, ein geschlossener Thread ein Ergebnis. Kein erfundener Zustand.
  const threadsHtml = threads.length ? threads.map((t) => {
    const kind = t.status === 'closed' ? 'ergebnis' : t.comments.length ? 'antwort' : 'frage'
    const answers = t.comments.length
    return '<div class="thread" role="button" tabindex="0" data-thread="' + esc(t.id) + '">' +
      '<div class="who">' + avatar(t.author) +
        '<span class="meta">' + esc(t.author) + ' · ' + esc(t.createdAt.slice(11, 16)) + '</span>' +
        '<span class="thread-tag ' + kind + '">' + kind + '</span>' +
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
      '<div class="thread-foot"><span>' + answers + (answers === 1 ? ' antwort' : ' antworten') + '</span>' +
        (t.pings.length ? '<span>· ' + t.pings.map((p) => '@' + esc(p.role)).join(' ') + '</span>' : '') +
        '<span class="open' + (t.status === 'closed' ? ' closed' : '') + '">' + esc(t.status === 'closed' ? 'ergebnis' : 'offen') + '</span></div>' +
    '</div>'
  }).join('') : '<div class="thread"><div class="meta">Forum leer. Offene Punkte gehören hierher.</div></div>'
  $('threads').innerHTML = statusHtml + threadsHtml
}

// Die drei P0-Kennzahlen standen bisher nur im CLI-Report. Hier stehen sie da,
// wo die Routing-Entscheidung passiert: Zahl, Level, Stichprobe. Ohne
// Stichprobe steht `n/a`, nicht 0 — eine Messung ohne Daten ist keine Null.
const METRIC_LABELS = [
  { key: 'routeRegret', label: 'Regret', hint: '1 − gewählter Score / bester Score' },
  { key: 'contractRejectRate', label: 'Contract-Rejects', hint: 'Anteil Versuche ohne gültigen Contract (rejected / attempts)' },
  { key: 'contextLossRate', label: 'Kontextverlust', hint: 'verworfene / alle Notizen im Digest' },
]

// Ohne Stichprobe gibt es keine Prozentzahl. Ein Wert ohne `samples` ist
// keine Messung, sondern ein Rest aus einem alten Cache.
function pct(value, samples) {
  if (!samples || value === null || value === undefined) return 'n/a'
  return (Number(value) * 100).toFixed(1) + ' %'
}

export function renderMetrics(metrics) {
  const box = $('metrics')
  if (!box) return
  if (!metrics) {
    box.innerHTML = '<div class="row"><span class="id">Kennzahlen nicht geliefert</span></div>'
    return
  }
  box.innerHTML = METRIC_LABELS.map(({ key, label, hint }) => {
    const metric = metrics[key] || {}
    const samples = Number(metric.samples || 0)
    const level = metric.level || 'unknown'
    return '<div class="row metric" title="' + esc(hint) + '">' +
      '<span>' + esc(label) + '<span class="lvl ' + esc(level) + '">' + esc(level) + '</span></span>' +
      '<span class="id">' + pct(metric.value, samples) + ' · ' + (samples ? 'n ' + samples : 'keine Daten') + '</span></div>'
  }).join('')
}

export function renderRouting(routing, view) {
  const keys = routing.keys || []
  renderMetrics(routing.metrics)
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
    // In der schmalen Spalte zaehlt der Zustand, nicht das Kleingedruckte:
    // ok/err/cooldown stehen im Tooltip, statt rechts aus dem Panel zu laufen.
    const detail = k.rpm + '/' + k.learnedLimit + ' rpm · ' + k.latency + ' ms · ok ' + k.ok + ' · err ' + k.err +
      (k.cooldownMs ? ' · cooldown ' + k.cooldownMs + ' ms' : '')
    return '<div class="row" title="' + esc(detail) + '">' +
      '<span>' + esc(k.key) + '<span class="meter"><i class="' + (k.cooldownMs ? 'cool' : ratio > 0.7 ? 'warm' : '') + '" style="width:' + Math.round(ratio * 100) + '%"></i></span></span>' +
      '<span class="id">' + k.rpm + '/' + k.learnedLimit + ' · ' + k.latency + ' ms</span></div>'
  }).join('') : '<div class="row"><span class="id">keine Schlüssel in Primär- und Fallback-Pools — Jobs enden mit exit 3.</span></div>'
}

// Missionszustand ist ein eigener Vertrag, kein Nebenprodukt der Jobliste:
// Stufe, Dauer, Fehlergrund und Zwischenbericht gehoeren sichtbar zusammen.
const LIVE_STATES = ['queued', 'running', 'waiting']
const BADGE_STATES = new Set(['complete', 'blocked', 'failed', 'invalid_contract', 'running', 'waiting'])

function fmtSpan(ms) {
  const n = Number(ms)
  if (!Number.isFinite(n) || n <= 0) return '—'
  if (n < 1000) return n + ' ms'
  const s = Math.round(n / 1000)
  if (s < 60) return s + ' s'
  const m = Math.floor(s / 60)
  if (m < 60) return m + ' m ' + (s % 60) + ' s'
  return Math.floor(m / 60) + ' h ' + (m % 60) + ' m'
}

// Die Steuerung braucht genau einen Adressaten. Erst der Job der aktuellen
// Stufe, sonst der aktive Orchestrator aus dem Status. Kein Raten, kein
// "irgendein Job".
function missionJobId(mission, status) {
  const jobs = status?.jobs || []
  const live = (job) => job && LIVE_STATES.includes(job.state)
  const stage = mission?.stages?.[Math.max(0, Number(mission.stageIndex) || 0)]
  const fromStage = stage?.jobId ? jobs.find((job) => job.id === stage.jobId) : null
  if (live(fromStage)) return fromStage.id
  const lead = jobs.find((job) => job.role === 'orchestrator' && live(job))
  return lead?.id || ''
}

// Ein blockierter Lauf ohne Owner ist eine Anzeige, keine Eskalation. Die
// Zeile sagt genau das, statt eine leere Stelle zu lassen — und sie nennt den
// Grund, nicht nur den Zustand. Der betroffene Job kommt aus der aktuellen
// Stufe; ohne Stufen-Job bleibt es ein Verweis auf die Mission, keine luecke.
export function blockedLine(mission, status = null) {
  if (!mission || mission.state !== 'blocked') return ''
  const escalation = mission.escalation || null
  const index = Math.min(
    Math.max(0, Number(mission.stageIndex) || 0),
    Math.max(0, (mission.stages || []).length - 1),
  )
  const stage = (mission.stages || [])[index] || null
  const reason = escalation?.cause
    ? String(escalation.cause)
    : stage?.error ? String(stage.error) : 'kein Block-Grund erfasst'
  const owner = escalation?.owner ? String(escalation.owner) : 'kein Owner erfasst'
  const action = escalation?.nextAction ? String(escalation.nextAction) : 'keine nächste Aktion erfasst'
  const jobId = stage?.jobId || ''
  const job = jobId
    ? '<a class="job-link" href="#" data-job="' + esc(jobId) + '">' + esc(jobId) + '</a>'
    : 'kein Job erfasst'
  void status
  return '<div class="mission-report mission-blocked" data-job="' + esc(jobId) + '">' +
    '<div><b>Blockiert</b> · Grund: ' + esc(reason) + '</div>' +
    '<div>Owner: ' + esc(owner) + ' · Nächste Aktion: ' + esc(action) + '</div>' +
    '<div>Betroffener Job: ' + job + '</div></div>'
}

export function renderMission(missions, status) {
  const stagesBox = $('mission-stages')
  if (!stagesBox) return
  const current = missions?.current || null
  const meta = $('mission-meta')
  const goal = $('mission-goal')
  const reportsBox = $('mission-reports')
  const send = $('mission-send')
  const cancel = $('mission-cancel')
  const input = $('mission-message')
  const activeId = current ? missionJobId(current, status) : ''
  const panel = $('p-mission')
  if (panel) panel.dataset.job = activeId
  for (const control of [send, cancel, input]) if (control) control.disabled = !activeId

  if (!current) {
    if (meta) meta.textContent = missions
      ? (missions.running || 0) + ' laufen · ' + (missions.blocked || 0) + ' blockiert'
      : 'keine Daten'
    if (goal) {
      goal.textContent = 'Keine Mission. Ein Orchestrator-Auftrag startet eine.'
      goal.title = ''
      goal.className = 'mission-goal'
    }
    stagesBox.innerHTML = ''
    if (reportsBox) reportsBox.innerHTML = ''
    return
  }

  const stages = current.stages || []
  const total = stages.length
  const index = Math.min(Math.max(0, Number(current.stageIndex) || 0), Math.max(0, total - 1))
  if (meta) meta.textContent = (current.state || '—') + ' · Revision ' + (current.revision || 1) + ' · Stufe ' + (index + 1) + '/' + total + (current.replanPending ? ' · Neuplanung läuft' : '')
  if (goal) {
    const target = String(current.goal || '').replace(/\s+/g, ' ').trim()
    goal.textContent = current.scope ? current.scope + ' — ' + target : target
    goal.title = target
    goal.className = 'mission-goal' + (current.state === 'blocked' ? ' bad' : '')
  }

  stagesBox.innerHTML = stages.length ? stages.map((stage) => {
    const state = String(stage.state || 'pending')
    const badgeCls = BADGE_STATES.has(state) ? state : state === 'complete_with_errors' ? 'failed' : ''
    return '<div class="mission-stage">' +
        '<span class="name">' + esc(stage.stage || '—') + '</span>' +
        '<span class="dur">' + esc(fmtSpan(stage.durationMs)) + '</span>' +
        '<span class="badge ' + esc(badgeCls) + '">' + esc(state) + '</span>' +
      '</div>' +
      (stage.error ? '<div class="mission-error">' + esc(stage.error) + '</div>' : '') +
      (stage.report ? '<div class="mission-report">' + esc(String(stage.report).slice(0, 300)) + '</div>' : '')
  }).join('') + blockedLine(current) : '<div class="mission-empty">keine Stufen erfasst</div>'

  if (reportsBox) {
    const reports = (current.reports || []).slice(-10).reverse()
    reportsBox.innerHTML = reports.length
      ? reports.map((report) => '<div class="mission-report">' +
          '<span class="who">' + esc(String(report.createdAt || '').slice(11, 19)) + ' · ' + esc(report.stage || '—') + '</span> ' +
          esc(report.body || '') + '</div>').join('')
      : '<div class="mission-empty">noch kein Zwischenbericht</div>'
    // Glossar steht dort, wo die Begriffe benutzt werden, nicht in einem
    // Hilfefenster, das niemand oeffnet. Drei Paare, mehr braucht es nicht.
    reportsBox.innerHTML += '<div class="mission-glossary"><b>Glossar</b> · ' +
      'Auftrag = Job · Stufe = Phase · Freigabe = Release</div>'
  }
}
