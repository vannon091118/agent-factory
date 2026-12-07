// Ereignisstrom: Events liegen in SQLite, Live-Broadcast fuer SSE bleibt im Prozess.
// Die Schreibnaht ist `events/emit.mjs` — hier bleibt der Bus und die
// Fehlertoleranz, damit ein kaputter DB-Pfad keinen Job oder Daemon reisst.
//
// Replay ist Teil des Vertrags: `tail(limit, sinceId)` und `stream(res, {since})`
// holen verpasste Ereignisse in Reihenfolge nach. Der Client dedupliziert ueber
// `id` — eine Nachlieferung darf nie doppelt angezeigt werden.
import { EventEmitter } from 'node:events'
import { all, get } from './db.mjs'
import { emitEvent, pruneEvents } from './events/emit.mjs'

export const bus = new EventEmitter()
bus.setMaxListeners(0)

// Vertrag des Stroms: der Client darf sich auf diese Zahl verlassen, wenn er
// Feldformen prueft. Sie steigt nur bei einer inkompatiblen Aenderung.
export const EVENT_SCHEMA_VERSION = 1

// Referenzen sind das, was ein Client zum Nachladen braucht; sie stehen doppelt
// im Envelope, damit eine Anzeige nicht jedes Mal `payload` durchsuchen muss.
export function extractEventRefs(data = {}) {
  const refs = {}
  if (data.jobId) refs.jobId = String(data.jobId)
  if (data.parentId) refs.parentId = String(data.parentId)
  if (data.agentId) refs.agentId = String(data.agentId)
  if (data.threadId) refs.threadId = String(data.threadId)
  if (data.missionId) refs.missionId = String(data.missionId)
  if (data.sessionId) refs.sessionId = String(data.sessionId)
  if (data.role) refs.role = String(data.role)
  return refs
}

// Ein Ereignis hat genau eine Form — live, aus `tail` und aus dem SSE-Replay.
// Die Nutzfelder bleiben oben flach (`...payload`), damit bestehende Aufrufer
// unveraendert lesen; `payload`, `refs`, `source` und `schemaVersion` kommen
// additiv dazu.
export function eventEnvelope({ id, t, type, data = {} }) {
  const payload = data && typeof data === 'object' ? data : {}
  const kind = String(type || 'unknown')
  const source = String(payload.source || kind.split('.')[0] || 'daemon')
  return {
    ...payload,
    schemaVersion: EVENT_SCHEMA_VERSION,
    id: Number(id),
    t: String(t || ''),
    type: kind,
    source,
    refs: extractEventRefs(payload),
    payload,
  }
}

let writeFailed = false

export async function trace(type, data = {}) {
  let ev
  try {
    ev = emitEvent(type, data)
  } catch (error) {
    // Der Trace ist ein Log, kein Zustand. Ein Schreibfehler darf keinen Job und
    // keinen Daemon reissen: mehrere Aufrufer awaiten nicht einmal. Einmal laut
    // auf stderr, danach still weiter — sonst spammt ein kaputter DB-Pfad das Log.
    if (!writeFailed) {
      writeFailed = true
      console.error(`factory: Trace nicht schreibbar (${error.message}) — Events gehen verloren, der Betrieb laeuft weiter`)
    }
    return null
  }
  const out = eventEnvelope({ id: ev.id, t: ev.at, type, data })
  bus.emit('event', out)
  return out
}

export { pruneEvents }

function parseRowData(text) {
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}

const eventFromRow = (row) => eventEnvelope({ id: row.seq, t: row.at, type: row.type, data: parseRowData(row.data) })

export async function tail(limit = 100, sinceId = 0) {
  const n = Math.max(1, Math.min(Number(limit) || 100, 2000))
  const since = Math.max(0, Number(sinceId) || 0)
  const rows = since > 0
    ? all('SELECT seq, at, type, data FROM events WHERE seq > ? ORDER BY seq ASC LIMIT ?', since, n)
    : all('SELECT seq, at, type, data FROM events ORDER BY seq DESC LIMIT ?', n).reverse()
  return rows.map(eventFromRow)
}

export function stream(res, { since = 0 } = {}) {
  const startSince = Math.max(0, Number(since) || 0)
  let lastSentId = startSince
  let replaying = true
  let closed = false
  const pendingLive = []
  const writeEvent = (ev) => {
    const id = Number(ev?.id || 0)
    if (id > 0 && id <= lastSentId) return
    if (id > 0) lastSentId = id
    if (!closed) res.write(`${id > 0 ? `id: ${id}\n` : ''}data: ${JSON.stringify(ev)}\n\n`)
  }
  // Listener zuerst registrieren. Ereignisse waehrend des DB-Replays werden
  // gepuffert und anschliessend dedupliziert ausgespielt.
  const onEvent = (ev) => {
    if (replaying) pendingLive.push(ev)
    else writeEvent(ev)
  }
  bus.on('event', onEvent)
  let latestId = 0
  try {
    latestId = Number(get('SELECT MAX(seq) AS id FROM events')?.id || 0)
  } catch {}
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  res.write(`retry: 3000\nevent: ready\ndata: ${JSON.stringify({ ok: true, schemaVersion: EVENT_SCHEMA_VERSION, since: startSince, latestId })}\n\n`)
  if (startSince > 0) {
    try {
      const missed = all('SELECT seq, at, type, data FROM events WHERE seq > ? ORDER BY seq ASC LIMIT 500', startSince)
      for (const row of missed) writeEvent(eventFromRow(row))
    } catch {}
  }
  replaying = false
  pendingLive.sort((a, b) => Number(a?.id || 0) - Number(b?.id || 0))
  for (const ev of pendingLive) writeEvent(ev)
  pendingLive.length = 0
  const beat = setInterval(() => {
    if (!closed) res.write(': ping\n\n')
  }, 15000)
  res.on('close', () => {
    closed = true
    clearInterval(beat)
    bus.off('event', onEvent)
  })
}
