// Ereignisstrom: Events liegen in SQLite, Live-Broadcast fuer SSE bleibt im Prozess.
// Die Schreibnaht ist `events/emit.mjs` — hier bleibt der Bus und die
// Fehlertoleranz, damit ein kaputter DB-Pfad keinen Job oder Daemon reisst.
import { EventEmitter } from 'node:events'
import { all } from './db.mjs'
import { emitEvent, pruneEvents } from './events/emit.mjs'

export const bus = new EventEmitter()
bus.setMaxListeners(0)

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
  const out = { id: ev.id, t: ev.at, type, ...data }
  bus.emit('event', out)
  return out
}

export { pruneEvents }

export async function tail(limit = 100) {
  const n = Math.max(1, Math.min(Number(limit) || 100, 2000))
  const rows = all('SELECT seq, at, type, data FROM events ORDER BY seq DESC LIMIT ?', n).reverse()
  return rows.map((row) => {
    let data = {}
    try {
      data = JSON.parse(row.data)
    } catch {}
    return { id: Number(row.seq), t: row.at, type: row.type, ...data }
  })
}

export function stream(res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  })
  res.write(`event: ready\ndata: ${JSON.stringify({ ok: true })}\n\n`)
  const onEvent = (ev) => res.write(`data: ${JSON.stringify(ev)}\n\n`)
  bus.on('event', onEvent)
  const beat = setInterval(() => res.write(': ping\n\n'), 15000)
  res.on('close', () => {
    clearInterval(beat)
    bus.off('event', onEvent)
  })
}
