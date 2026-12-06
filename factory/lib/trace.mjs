// Ereignisstrom: Events liegen in SQLite, Live-Broadcast fuer SSE bleibt im Prozess.
import { EventEmitter } from 'node:events'
import { all, run } from './db.mjs'
import { nowIso } from './store.mjs'

export const bus = new EventEmitter()
bus.setMaxListeners(0)

const KEEP = 50000
let written = 0
let writeFailed = false

export async function trace(type, data = {}) {
  const at = nowIso()
  // Der Trace ist ein Log, kein Zustand. Ein Schreibfehler darf keinen Job und
  // keinen Daemon reissen: mehrere Aufrufer awaiten nicht einmal. Einmal laut
  // auf stderr, danach still weiter — sonst spammt ein kaputter DB-Pfad das Log.
  let info
  try {
    info = run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', at, type, JSON.stringify(data))
  } catch (error) {
    if (!writeFailed) {
      writeFailed = true
      console.error(`factory: Trace nicht schreibbar (${error.message}) — Events gehen verloren, der Betrieb laeuft weiter`)
    }
    return null
  }
  const id = Number(info.lastInsertRowid)
  const ev = { id, t: at, type, ...data }
  written += 1
  // Der Trace ist ein Log, kein Archiv: alte Eintraege fliegen raus, damit die Datei nicht waechst.
  if (written % 200 === 0) {
    try {
      run('DELETE FROM events WHERE seq <= ?', id - KEEP)
    } catch {}
  }
  bus.emit('event', ev)
  return ev
}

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
