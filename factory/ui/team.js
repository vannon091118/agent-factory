// Das wachsende Team.
//
// Die Buehne zeigt, wer gerade arbeitet. Sie sagt nichts darueber, wie das
// Team geworden ist, was es kann und wer neu dazugekommen ist. Fuer einen
// Leitstand ist genau das die interessantere Haelfte: ein Team, das man
// beim Wachsen beobachtet.
//
// Alles hier ist gemessen, nicht erzaehlt:
//   - wer arbeitet        aus status.runningJobs / waitingJobs
//   - wer gearbeitet hat  aus den Vorgaengen (Rolle -> Anzahl)
//   - wer neu dazugekommen ist  aus dem fruehesten Auftrag dieser Rolle
//   - wie gross das Team ist  aus status.agentTotal
//
// Die Besetzung selbst (neun Gesichter, feste Rollen) steht in cast.js. Hier
// geht es um den Zustand, nicht um die Identitaet.
import { esc } from '/ui/core.js'
import { CAST, accentFor, portraitSrc, nameFor } from '/ui/cast.js'

const DAY = 86400000

// Der Zustand einer Rollenmitgliedschaft. Die Reihenfolge ist eine
// Rangfolge: die traegende Aussage gewinnt.
export function memberState(role, ctx = {}) {
  const { jobs = [], runningRoles = new Set(), waitingRoles = new Set(), pingState = new Map(), now = Date.now() } = ctx
  const mine = jobs.filter((j) => j.role === role)
  const last = mine
    .filter((j) => j.finishedAt)
    .sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0]
  const justDone = last && now - new Date(last.finishedAt).getTime() < 4000
  const working = runningRoles.has(role)
  const waiting = waitingRoles.has(role) || pingState.get(role) === 'open'
  const word = working ? 'arbeitet'
    : waiting ? 'wartet'
    : justDone ? (last.exit === 0 ? 'fertig' : 'gescheitert')
    : mine.length ? 'bereit'
    : 'schlaeft'
  const tone = working ? 'work'
    : waiting ? 'wait'
    : justDone ? (last.exit === 0 ? 'done' : 'bad')
    : mine.length ? 'idle'
    : 'sleep'
  return {
    role,
    word,
    tone,
    jobs: mine.length,
    tokens: mine.reduce((sum, j) => sum + (Number(j.tokens) || 0), 0),
    last: last ? last.finishedAt : null,
    busy: working,
  }
}

// Das ganze Team in einer Rechnung.
export function teamView(status = {}, board = { threads: [] }, progression = null) {
  const jobs = status.jobs || []
  const now = Date.now()
  const runningRoles = new Set((status.runningJobs || []).map((j) => j.role))
  const waitingRoles = new Set((status.waitingJobs || []).map((j) => j.role))
  const pingState = new Map()
  for (const t of board.threads || []) {
    for (const p of t.pings || []) {
      const known = pingState.get(p.role)
      if (p.state === 'open' && known !== 'open') pingState.set(p.role, 'open')
    }
  }

  const members = CAST.map((entry) => {
    const state = memberState(entry.role, { jobs, runningRoles, waitingRoles, pingState, now })
    const profile = progression?.roles?.[entry.role] || null
    return {
      ...state,
      xp: profile ? Number(profile.xp || 0) : null,
      level: profile ? Number(profile.level || 1) : null,
      progressPct: profile ? Number(profile.progressPct || 0) : null,
      name: entry.name,
      accent: entry.accent,
      portrait: portraitSrc(entry.role),
    }
  })

  // Wann kam jede Rolle dazu? Der frueheste Auftrag der Rolle ist der
  // frueheste Beleg, dass sie gearbeitet hat.
  const firstSeen = new Map()
  for (const job of jobs) {
    if (!job.role || !job.createdAt) continue
    const seen = firstSeen.get(job.role)
    const at = new Date(job.createdAt).getTime()
    if (seen === undefined || at < seen) firstSeen.set(job.role, at)
  }
  const joined = [...firstSeen.entries()]
    .map(([role, at]) => ({ role, name: nameFor(role) || role, at }))
    .sort((a, b) => a.at - b.at)

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const newToday = joined.filter((j) => j.at >= today.getTime()).length

  // Das Team, so gross wie es gerade ist: aktive Instanzen plus der
  // geschaetzte Bestand aus der Registry.
  const active = (status.agents || []).filter((a) => a.state === 'active').length
  const total = Number(status.agentTotal) || active

  return {
    members,
    progression: progression?.swarm || null,
    joined,
    newToday,
    active,
    total,
    roles: joined.length,
    jobs: jobs.length,
    busy: members.filter((m) => m.busy).length,
  }
}

// Der Kopf: wie gross, wie aktiv, wie viel gewachsen.
export function teamHeadline(view) {
  const parts = [
    view.total + (view.total === 1 ? ' Agent' : ' Agenten'),
    view.active + ' aktiv',
    view.busy + (view.busy === 1 ? ' am Werk' : ' am Werk'),
  ]
  return parts.join(' · ')
}

// Das Wachstum in einer Zeile: heute dazugekommen, ueberhaupt dazugekommen.
export function teamGrowth(view) {
  let base = 'noch kein Auftrag — das Team wartet auf den ersten'
  if (view.joined.length) {
    const last = view.joined[view.joined.length - 1]
    const age = Math.max(0, Date.now() - last.at)
    const ageText = age < 60000 ? 'gerade eben' : age < 3600000 ? Math.round(age / 60000) + ' min her' : Math.round(age / 3600000) + ' h her'
    base = '+' + view.newToday + ' heute · ' + view.roles + ' Rollen · zuletzt ' + last.name + ' (' + ageText + ')'
  }
  const prog = view.progression
  if (!prog) return base
  const xp = Math.max(0, Number(prog.totalXp) || 0).toLocaleString('de-DE')
  const level = Number(prog.avgLevel || 1).toLocaleString('de-DE', { maximumFractionDigits: 2 })
  return base + ' · Schwarm ' + xp + ' XP · Ø Level ' + level
}

// Die Leiste: neun Arbeitsplaetze. Ein Platz leuchtet, wenn dort jemand
// gearbeitet hat; er atmet, wenn dort gerade jemand arbeitet.
export function teamRow(view) {
  return view.members.map((m) =>
    '<span class="member ' + m.tone + '" data-role="' + esc(m.role) + '" title="' +
      esc(m.name + ' · ' + m.role + ' · ' + m.word + ' · ' + m.jobs + ' Vorgaenge' + (m.xp === null ? '' : ' · Level ' + m.level + ' · ' + m.xp + ' XP')) + '">' +
      '<span class="member-lamp"></span>' +
      '<img class="member-face" src="' + m.portrait + '" alt="" width="26" height="26" loading="lazy" decoding="async">' +
      '<span class="member-name">' + esc(m.name) + '</span>' +
      (m.tone === 'idle' ? '' : '<span class="member-word">' + esc(m.word) + '</span>') +
    '</span>').join('')
}

// Die aufklappbare Tiefe: wer arbeitet, was er getan hat, und wer wann
// dazugekommen ist. Der Wachstumsstreifen ist die eigentliche Geschichte —
// jeder Abschnitt ist eine Rolle, die zum ersten Mal eine Aufgabe bekommen hat.
export function teamDetail(view) {
  const rows = view.members.map((m) =>
    '<div class="trow">' +
      '<span class="tname">' + esc(m.name) + '</span>' +
      '<span class="trole">' + esc(m.role) + '</span>' +
      '<span class="tstate ' + m.tone + '">' + esc(m.word) + '</span>' +
      '<span class="tnum">' + m.jobs + ' Vorgaenge' + (m.xp === null ? '' : '<small>Level ' + m.level + ' · ' + m.xp + ' XP</small>') + '</span>' +
      '<span class="tnum">' + (m.tokens ? (m.tokens >= 1000 ? Math.round(m.tokens / 1000) + 'k tok' : m.tokens + ' tok') : '—') + '</span>' +
      '<span class="tnum">' + esc(m.last ? new Date(m.last).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '—') + '</span>' +
    '</div>').join('')

  const track = view.joined.length
    ? view.joined.map((j) => {
      const age = Math.max(0, Date.now() - j.at)
      const when = age < 60000 ? 'gerade' : age < 3600000 ? Math.round(age / 60000) + ' min' : Math.round(age / 3600000) + ' h'
      return '<span class="grow" title="' + esc(j.name + ' · ' + new Date(j.at).toLocaleString('de-DE')) + '">' +
        '<i style="background:' + esc(accentFor(j.role)) + '"></i>' + esc(j.name) + ' <b>' + esc(when) + '</b></span>'
    }).join('')
    : '<span class="grow empty">Das Team hat noch keinen Auftrag gesehen — es wartet auf den ersten.</span>'

  return '<div class="thead"><span>Wer arbeitet</span></div>' + rows +
    '<div class="thead"><span>Wachstum — jeder Abschnitt ist eine Rolle, die zum ersten Mal eine Aufgabe bekam</span></div>' +
    '<div class="growtrack">' + track + '</div>'
}