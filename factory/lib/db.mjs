// Persistenz: eine SQLite-Datei (node:sqlite), WAL, transaktional.
// Verbindung, Schema und Migration liegen in db/, hier bleibt die API.
import { db, dbExisted, DATA_DIR, DB_FILE } from './db/connection.mjs'
import { applySchema } from './db/schema.mjs'
import { migrate } from './db/migrate.mjs'
import { nowIso, newId } from './store.mjs'

export { DATA_DIR, DB_FILE }

applySchema(db)
migrate(db, dbExisted)

let depth = 0

// Alles oder nichts. Verschachtelte Aufrufe laufen in der aeusseren Transaktion.
export function tx(fn) {
  if (depth > 0) return fn()
  db.exec('BEGIN IMMEDIATE')
  depth = 1
  try {
    const out = fn()
    db.exec('COMMIT')
    return out
  } catch (error) {
    try {
      db.exec('ROLLBACK')
    // Aufraeumen: ein Rollback im Fehlerpfad darf den Originalfehler nicht ersetzen.
    } catch {}
    throw error
  } finally {
    depth = 0
  }
}

export const all = (sql, ...params) => db.prepare(sql).all(...params)
export const get = (sql, ...params) => db.prepare(sql).get(...params) || null
export const run = (sql, ...params) => db.prepare(sql).run(...params)

export function integrity() {
  const row = get('PRAGMA integrity_check')
  const value = row?.integrity_check ?? 'unbekannt'
  return value === 'ok' ? null : String(value)
}

export function startRun(source = 'host') {
  const id = newId('run')
  run(
    'INSERT INTO runs(id, source, pid, started_at) VALUES (?, ?, ?, ?)',
    id,
    source,
    process.pid,
    nowIso(),
  )
  return id
}

export function endRun(id, outcome = 'ok') {
  if (!id) return
  run('UPDATE runs SET ended_at = ?, outcome = ? WHERE id = ?', nowIso(), outcome, id)
}

// WAL beim Herunterfahren in die Hauptdatei spuelen: danach ist es wieder genau eine Datei.
export function closeDb() {
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
  // Aufraeumen beim Schliessen: ein Checkpoint-Fehler aendert den Zustand nicht mehr.
  } catch {}
  try {
    db.close()
  // Aufraeumen beim Schliessen: der Handle ist danach wertlos, der Fehler aendert nichts.
  } catch {}
}

export function dbInfo() {
  return { file: DB_FILE }
}
