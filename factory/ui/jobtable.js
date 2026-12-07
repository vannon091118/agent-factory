// Die Vollansicht aller Vorgaenge.
//
// Das Vorgänge-Panel zeigt so viele Zeilen, wie es hoch ist; der Rest liegt
// im Scrollbereich, und man laeuft an ihm vorbei. Diese Tabelle ist die
// andere Haelfte: ein Vorgang pro Zeile, mit Phase, Delegation,
// Wartegrund, Dauer und Tokenzahl.
//
// Die Tabelle erfindet nichts. Sie zeigt genau die Vorgaenge, die
// /api/status liefert — der Daemon gibt dort die 50 zuletzt bekannten
// heraus — und rechnet ausser der Reihenfolge. Das Fenster sagt das im
// Kopf, damit niemand eine vollstaendige Historie vermutet.
import { $, esc } from '/ui/core.js'
import { avatar, duration } from '/ui/format.js'
import { jobState } from '/ui/domain.js'
import { phaseTrack, waitingReason } from '/ui/phases.js'

// Die Reihenfolge: was lebt zuerst, dann was wartet, dann die Arbeit in der
// Queue, zuletzt das Fertige und das Gescheiterte — je juengste zuerst.
const ORDER = { running: 0, waiting: 1, queued: 2 }

function rank(job) {
  const state = String(job.state || job.status || '')
  return ORDER[state] !== undefined ? ORDER[state] : 3
}

// Der Zeitpunkt, an dem der Vorgang seine letzte Bewegung gesehen hat.
function stamp(job) {
  const raw = job.finishedAt || job.startedAt || job.createdAt
  const ms = raw ? new Date(raw).getTime() : 0
  return Number.isFinite(ms) ? ms : 0
}

function compare(a, b) {
  const ra = rank(a)
  const rb = rank(b)
  if (ra !== rb) return ra - rb
  return stamp(b) - stamp(a)
}

// Der Grund steht in eigener Spalte. Ein Vorgang, der wartet, nennt den
// belegten Grund; ein gescheiterter nennt seinen Fehler. Beides kommt aus
// derselben Ableitung wie in der Ledger-Zeile — zwei Regeln, nicht zwei
// Wahrheiten.
function reasonOf(job, ctx) {
  const reason = waitingReason(job, ctx)
  if (reason) return reason
  if (job.error) return String(job.error).slice(0, 120)
  return ''
}

function row(job, ctx) {
  const state = jobState(job)
  const from = job.parentId && ctx.roleOf.has(job.parentId) ? ctx.roleOf.get(job.parentId) : null
  const reason = reasonOf(job, ctx)
  const tokens = Number(job.tokens) || 0
  return '<tr class="jrow" role="button" tabindex="0" data-job="' + esc(job.id) + '"' +
    ' title="' + esc(job.role + ' · ' + job.id + (job.error ? ' · ' + job.error : '')) + '">' +
    '<td class="jwho">' + avatar(job.role, 22) + '<span class="jrole">' + esc(job.role) + '</span></td>' +
    '<td class="jid"><b>' + esc(job.id) + '</b>' + (from ? '<em class="from"> von ' + esc(from) + '</em>' : '') + '</td>' +
    '<td class="jphase">' + phaseTrack(job) + '</td>' +
    '<td><span class="badge ' + esc(state) + '">' + esc(state) +
      (job.exit === null || job.exit === undefined ? '' : ' ' + job.exit) + '</span></td>' +
    '<td class="jwhy' + (reason ? '' : ' none') + '" title="' + esc(reason) + '">' +
      esc(reason ? (reason.length > 46 ? reason.slice(0, 45) + '…' : reason) : '—') + '</td>' +
    '<td class="jnum">' + esc(duration(job) || '—') + '</td>' +
    '<td class="jnum">' + (tokens ? esc(tokens >= 1000 ? Math.round(tokens / 1000) + 'k' : String(tokens)) : '—') + '</td>' +
    '</tr>'
}

function table(rows, ctx) {
  if (!rows.length) {
    return '<div class="jempty">Keine Vorgaenge geliefert. Der Daemon hat noch keine aufgenommen.</div>'
  }
  return '<table class="jtab">' +
    '<thead><tr>' +
    '<th>Rolle</th><th>Vorgang</th><th>Phase</th><th>Zustand</th><th>Grund</th><th>Dauer</th><th>Token</th>' +
    '</tr></thead><tbody>' +
    rows.map((job) => row(job, ctx)).join('') +
    '</tbody></table>'
}

// Das Fenster: offen, zu, mit Rueckweg fuer den Fokus.
// Eine Instanz gibt es zur Zeit; der Escape-Handler braucht sie, ohne den
// Zustand doppelt zu halten.
let active = null

export function createJobTable({ openJob } = {}) {
  let status = {}
  let routing = {}
  let returnFocus = null

  function render() {
    const body = $('jobtable-body')
    const meta = $('jobtable-meta')
    if (!body) return
    const jobs = (status.jobs || []).slice().sort(compare)
    const ctx = {
      status,
      routing,
      roleOf: new Map((status.jobs || []).map((j) => [j.id, j.role])),
    }
    body.innerHTML = table(jobs, ctx)
    if (meta) {
      const live = jobs.filter((j) => j.state === 'running' || j.state === 'waiting').length
      meta.textContent = jobs.length + (jobs.length === 1 ? ' Vorgang' : ' Vorgaenge') +
        (live ? ' · ' + live + ' aktiv' : '') + ' · Quelle: /api/status'
    }
  }

  function open() {
    const modal = $('jobtable-modal')
    if (!modal) return
    const wasOpen = modal.classList.contains('open')
    if (!wasOpen) {
      const trigger = document.activeElement
      returnFocus = trigger && trigger !== document.body && typeof trigger.focus === 'function' ? trigger : null
    }
    render()
    modal.classList.add('open')
    modal.setAttribute('aria-hidden', 'false')
    const closer = $('jobtable-close')
    if (closer && typeof closer.focus === 'function') closer.focus()
  }

  function close() {
    const modal = $('jobtable-modal')
    if (!modal || !modal.classList.contains('open')) return false
    modal.classList.remove('open')
    modal.setAttribute('aria-hidden', 'true')
    const reachable = returnFocus && returnFocus !== document.body &&
      (typeof document.contains !== 'function' || document.contains(returnFocus))
    const back = reachable ? returnFocus : $('jobs-all')
    returnFocus = null
    if (back && typeof back.focus === 'function') back.focus()
    else if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur()
    return true
  }

  // Einmal binden: der Klick und die Taste duerfen nicht bei jedem
  // Neuzeichnen neu gebunden werden.
  function wire() {
    const button = $('jobs-all')
    if (button) button.addEventListener('click', open)
    const closer = $('jobtable-close')
    if (closer) closer.addEventListener('click', close)
    const body = $('jobtable-body')
    if (!body) return
    const openRow = (e) => {
      const row = e.target.closest('[data-job]')
      if (!row) return
      if (typeof openJob === 'function') openJob(row.dataset.job)
    }
    body.addEventListener('click', openRow)
    body.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      const row = e.target.closest('[data-job]')
      if (!row) return
      e.preventDefault()
      openRow(e)
    })
  }

  active = {
    wire,
    open,
    close,
    update(nextStatus, nextRouting) {
      status = nextStatus || {}
      routing = nextRouting || {}
      // Nur zeichnen, wenn das Fenster offen ist: die Tabelle ist eine
      // Ansicht auf Abruf, kein zweiter Dauerstrom.
      const modal = $('jobtable-modal')
      if (modal && modal.classList.contains('open')) render()
    },
  }
  return active
}

// Escape schliesst auch die Vollansicht, nicht nur die Akte.
export function closeJobTable() {
  if (!active) return false
  return active.close()
}
