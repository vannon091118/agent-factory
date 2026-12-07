// Ereignisstrom: Events liegen in SQLite, Live-Broadcast fuer SSE bleibt im Prozess.
// Die Schreibnaht ist `events/emit.mjs` — hier bleibt der Bus und die
// Fehlertoleranz, damit ein kaputter DB-Pfad keinen Job oder Daemon reisst.
//
// Ein Ereignis hat genau eine Form, egal ob live, aus `tail` oder aus dem
// SSE-Replay: `{ id, t, type, ...data }`. Keine Kopie in `payload`, keine
// abgeleiteten `refs`, kein pro Ereignis wiederholtes `schemaVersion` — der
// Producer schreibt die Felder, der Client liest sie. Replay ist Teil des
// Vertrags (`sinceId`/`since`); Replay und Live duerfen sich ueberschneiden,
// deshalb dedupliziert der Client ueber `id`.
import { EventEmitter } from 'node:events'
import { all } from './db.mjs'
import { emitEvent, pruneEvents } from './events/emit.mjs'

export const bus = new EventEmitter()
bus.setMaxListeners(0)

// Steht im `ready`-Frame des Streams, nicht in jedem Ereignis: der Client
// erfaehrt beim Verbindungsaufbau, welchen Vertrag der Server spricht.
export const EVENT_SCHEMA_VERSION = 1

// Rueckstand beim Replay: in 500er-Bloecken bis zum Ende. Ein einzelnes
// LIMIT 500 liesse einen groesseren Rueckstand still abgeschnitten zurueck.
const REPLAY_BATCH = 500
const REPLAY_MAX = 5000

let writeFailed = false

// Die eine Form, die `trace`, `tail` und `stream` teilen.
export function eventEnvelope({ id, t, type, data = {} }) {
  return { ...(data && typeof data === 'object' ? data : {}), id: Number(id), t: String(t || ''), type: String(type || 'unknown') }
}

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

// Eine Stelle fuer "Zeilen lesen": `tail` (Abfrage) und `stream` (Replay)
// teilen Query und Mapping. Zwei Kopien waeren zwei Formen, die auseinanderlaufen.
function readEvents(limit, sinceId = 0) {
  const n = Math.max(1, Math.min(Number(limit) || 100, 2000))
  const since = Math.max(0, Number(sinceId) || 0)
  const rows = since > 0
    ? all('SELECT seq, at, type, data FROM events WHERE seq > ? ORDER BY seq ASC LIMIT ?', since, n)
    : all('SELECT seq, at, type, data FROM events ORDER BY seq DESC LIMIT ?', n).reverse()
  return rows.map(eventFromRow)
}

export async function tail(limit = 100, sinceId = 0) {
  return readEvents(limit, sinceId)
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
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  // Der `ready`-Frame traegt nur den Vertrag. `latestId`/`since` waeren eine
  // zweite Zustellwahrheit neben dem Replay weiter unten; der Client holt
  // Luecken selbst ueber `/api/trace?since=` nach.
  res.write(`retry: 3000\nevent: ready\ndata: ${JSON.stringify({ ok: true, schemaVersion: EVENT_SCHEMA_VERSION })}\n\n`)
  let truncated = null
  if (startSince > 0) {
    try {
      let cursor = startSince
      let sent = 0
      while (sent < REPLAY_MAX) {
        const batch = readEvents(REPLAY_BATCH, cursor)
        if (!batch.length) break
        for (const ev of batch) writeEvent(ev)
        cursor = Number(batch[batch.length - 1].id)
        sent += batch.length
        if (batch.length < REPLAY_BATCH) break
      }
      // Deckel erreicht und noch Rest in der Datenbank: das gehoert gesagt,
      // nicht still abgeschnitten. Eigener Frame statt Feld pro Ereignis.
      // Was bereits als Live-Ereignis im Puffer liegt, schliesst die Luecke
      // selbst — dann waere der Alarm falsch.
      const bufferedNext = pendingLive.some((ev) => Number(ev?.id) === cursor + 1)
      if (sent >= REPLAY_MAX && !bufferedNext && readEvents(1, cursor).length > 0) {
        truncated = { limit: REPLAY_MAX, lastId: cursor }
      }
    } catch {}
  }
  if (truncated && !closed) {
    res.write(`event: truncated\ndata: ${JSON.stringify(truncated)}\n\n`)
  }
  replaying = false
  // Kein Sortieren: `bus` emittiert synchron mit steigenden IDs. Was waehrend
  // des Replays ankommt, ist bereits in Reihenfolge.
  for (const ev of pendingLive) writeEvent(ev)
  pendingLive.length = 0
  // Herzschlag als benannter Frame, nicht als SSE-Kommentar: `: ping` sieht
  // EventSource nie, ein offener, aber ruhiger Stream wuerde im Client
  // faelschlich "veraltet" — und ohne neues Ereignis nie wieder "live".
  const beat = setInterval(() => {
    if (!closed) res.write('event: heartbeat\ndata: {}\n\n')
  }, 15000)
  res.on('close', () => {
    closed = true
    clearInterval(beat)
    bus.off('event', onEvent)
  })
}
