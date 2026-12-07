// Die Ueberbrung als schwebende Ereigniskarten.
//
// Zwei Sorten, strikt getrennt:
//
//   1. EREIGNISKARTEN entstehen aus einer echten Aenderung: ein neuer
//      Auftrag, eine Delegation, ein fertiger Lauf, ein gescheiterter Lauf,
//      ein Forumbeitrag, eine Missionsstufe. Sie erscheinen, stehen eine
//      Weile und gehen wieder.
//
//   2. WANDKARTEN bleiben stehen, solange etwas wartet. Sie nennen die
//      Rolle und den belegten Grund und gehen, wenn die Wartezeit endet.
//
// Keine Karte behauptet etwas, das nicht aus dem Status belegt ist. Die
// Atmosphaere — eine erfundene Handlung, damit der Raum lebt — steht in der
// Ueberbrungsleiste (ambient.js) und ist dort ausdruecklich markiert. Hier
// steht nur Belegtes.
//
// Die Ableitung ist eine reine Funktion: gleicher Vorzustand und gleiche
// Eingaben ergeben dieselben Karten. Der Zustand (welche Karte steht schon
// da, wann sie ausgeblendet ist) liegt beim Feed darueber.
import { nameFor } from '/ui/cast.js'
import { waitingReason } from '/ui/phases.js'

// Wie lange eine Ereigniskarte steht und wie lange sie ausblendet.
export const BRIDGE_TTL_MS = 9000
export const BRIDGE_OUT_MS = 1400
// So viele Karten stehen gleichzeitig.
export const BRIDGE_MAX = 4
// Die Reihe oben rechts: dort ist die Buehne frei, und die Karten stoeren
// weder Figuren noch Daemon, Provider und Schluesselspur.
export const BRIDGE_ROW = { right: 1044, y: 8, w: 196, h: 52, gap: 12 }

// Die Rechtecke, die die Kartenreihe belegt. Kollisionspruefungen der
// Sprechblasen muessen sie kennen, sonst landet eine Blase in der Karte.
export const BRIDGE_STRIP = { x: 220, y: 0, w: 824, h: 68 }

// Kuerzen: eine Karte traegt zwei Zeilen, keine dritte.
function short(text, max) {
  const s = String(text || '').replace(/\s+/g, ' ').trim()
  return s.length > max ? s.slice(0, max - 1) + '…' : s
}

// Der Zustandswechsel eines Vorgangs: was daraus folgt.
function changeCard(job) {
  const state = String(job.state || '')
  const who = nameFor(job.role) || job.role
  if (state === 'complete') {
    return { id: 'done:' + job.id + ':' + (job.finishedAt || ''), kind: 'done', tone: 'live', icon: '✓', prio: 1, title: 'Auftrag fertig', detail: who + ' · ' + job.id, role: job.role }
  }
  if (state === 'failed' || state === 'blocked' || state === 'invalid_contract') {
    return { id: 'fail:' + job.id + ':' + (job.finishedAt || ''), kind: 'fail', tone: 'bad', icon: '✕', prio: 2, title: 'Auftrag gescheitert', detail: who + ' · ' + short(job.error || state, 34), role: job.role }
  }
  return null
}

// Die Ableitung. `prev` ist der Zustand des letzten Aufrufs; `next` ist der
// Zustand fuer den naechsten.
export function deriveBridges(prev = {}, status = {}, routing = {}, board = {}) {
  const jobs = status.jobs || []
  const seen = prev.jobs || {}
  const events = []
  const persistent = []
  const nextJobs = {}
  const delegated = []

  for (const job of jobs) {
    const before = seen[job.id]
    nextJobs[job.id] = { state: job.state, role: job.role }
    // Die Wartung endet hier: sie ist eine Karte, kein Ereignis.
    if (String(job.state) === 'waiting') {
      const reason = waitingReason(job, { status, routing })
      if (reason) {
        persistent.push({
          id: 'wait:' + job.id,
          kind: 'wait',
          tone: 'warn',
          icon: '…',
          title: (nameFor(job.role) || job.role) + ' wartet',
          detail: short(reason, 38),
          role: job.role,
        })
      }
      continue
    }
    // Ein neuer Vorgang: der Auftrag kam an. Ist er gleich ein Kind, ist
    // er auch eine Delegation — beides wird gemeldet.
    if (!before) {
      if (prev.primed) {
        events.push({
          id: 'order:' + job.id,
          kind: 'order',
          tone: 'live',
          icon: '★',
          title: 'Neuer Auftrag!',
          detail: job.id + ' · ' + (nameFor(job.role) || job.role),
          role: job.role,
        })
      }
      if (job.parentId) delegated.push(job)
      continue
    }
    if (before.state === job.state) continue
    // Eine Delegation: der Vorgang haengt an einem Elternvorgang.
    if (job.parentId) delegated.push(job)
    const change = changeCard(job)
    if (change) events.push(change)
  }

  // Die Delegationen eines Durchgangs stehen in einer Karte: so viele
  // Auftraege sind gerade weitergegeben worden, und wer hat sie bekommen.
  if (delegated.length) {
    const who = [...new Set(delegated.map((job) => nameFor(job.role) || job.role))]
    events.push({
      id: 'deleg:' + delegated.map((job) => job.id).join(','),
      kind: 'delegate',
      tone: 'live',
      icon: '⇢',
      title: delegated.length + (delegated.length === 1 ? ' Auftrag delegiert' : ' Auftraege delegiert'),
      detail: who.join(' & '),
    })
  }

  // Die Mission: eine neue Stufe ist ein Ereignis.
  const mission = (status.missions && status.missions.current) || null
  const stage = mission ? Number(mission.stageIndex || 0) : -1
  if (mission && prev.primed && prev.missionStage !== undefined && stage !== prev.missionStage) {
    const total = (mission.stages || []).length || 1
    const pct = Math.max(0, Math.min(100, Math.round((stage / total) * 100)))
    events.push({
      id: 'mission:' + mission.id + ':' + stage,
      kind: 'mission',
      tone: 'paper',
      icon: '✦',
      title: stage === 0 ? 'Mission wird geplant!' : 'Mission Fortschritt ' + pct + ' %',
      detail: short(mission.goal || '', 40),
    })
  }

  // Das Forum: ein neuer Beitrag.
  const threads = board.threads || []
  const lastThread = threads.length ? threads[threads.length - 1].id : ''
  if (lastThread && prev.primed && lastThread !== prev.threadId) {
    const thread = threads[threads.length - 1]
    events.push({
      id: 'forum:' + lastThread,
      kind: 'forum',
      tone: 'paper',
      icon: '✉',
      title: 'Neue Frage im Forum',
      detail: short(thread.title || '', 40),
    })
  }

  return {
    events,
    persistent,
    next: {
      jobs: nextJobs,
      threadId: lastThread,
      missionStage: stage,
      // Der erste Durchgang ist eine Bestandsaufnahme, kein Ereignis:
      // ein Reload darf keine Auftragskarten erfinden.
      primed: true,
    },
  }
}

// Der Feed haelt den Zustand: welche Karte steht schon, wann sie
// ausgeblendet ist und welche als naechste kommt.
export function createBridgeFeed() {
  const store = new Map()
  let prev = { jobs: {}, threadId: undefined, missionStage: undefined, primed: false }

  function update(status = {}, routing = {}, board = {}) {
    const now = Date.now()
    const derived = deriveBridges(prev, status, routing, board)
    prev = derived.next

    for (const card of derived.events) {
      if (store.has(card.id)) continue
      store.set(card.id, { ...card, born: now, transient: true, phase: 'in' })
    }
    const live = new Set()
    for (const card of derived.persistent) {
      live.add(card.id)
      const known = store.get(card.id)
      if (known) {
        known.phase = 'in'
        known.title = card.title
        known.detail = card.detail
      } else {
        store.set(card.id, { ...card, born: now, transient: false, phase: 'in' })
      }
    }

    for (const [id, card] of store) {
      if (card.transient) {
        if (now - card.born > BRIDGE_TTL_MS) card.phase = 'out'
      } else if (!live.has(id)) {
        card.phase = 'out'
      }
      if (card.phase === 'out') {
        if (!card.outAt) card.outAt = now
        if (now - card.outAt > BRIDGE_OUT_MS) store.delete(id)
      }
    }

    // Die Wartung steht vor den Ereignissen, ein Abbruch vor den
    // Erfolgsmeldungen: eine wichtigere Meldung darf nicht von einer
    // juengeren Erfolgsmeldung verdraengt werden.
    const waiting = [...store.values()].filter((card) => !card.transient)
    const passing = [...store.values()].filter((card) => card.transient)
    const byAge = (a, b) => b.born - a.born
    const byWeight = (a, b) => (b.prio || 0) - (a.prio || 0) || byAge(a, b)
    return [...waiting.sort(byAge), ...passing.sort(byWeight)].slice(0, BRIDGE_MAX)
  }

  return { update }
}