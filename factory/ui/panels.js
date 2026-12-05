// Stabile Listen-/Board-/Routing-Panels. Sie lesen nur Statusdaten und das
// explizit uebergebene View-Objekt; Klicks und Polling bleiben in app.js.
import { $, esc } from '/ui/core.js'
import { avatar, duration } from '/ui/format.js'
import { jobState } from '/ui/domain.js'

function badge(job) {
  const state = jobState(job)
  return '<span class="badge ' + esc(state) + '">' + esc(state) + (job.exit === null || job.exit === undefined ? '' : ' ' + job.exit) + '</span>'
}

export function renderJobs(status) {
  const rows = status.jobs || []
  $('jobs').innerHTML = rows.length ? rows.map((j) =>
    '<div class="row" role="button" tabindex="0" data-job="' + esc(j.id) + '">' +
      '<span class="role">' + esc(j.role) + '</span>' +
      '<span class="id">' + esc(j.id) + '</span>' +
      '<span class="time">' + esc(duration(j)) + '</span>' +
      badge(j) +
    '</div>').join('') : '<div class="row"><span class="id">noch keine Vorgänge</span></div>'
}

export function renderBoard(board) {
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

export function renderRouting(routing, view) {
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
