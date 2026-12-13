// Persistenz: eine SQLite-Datei (node:sqlite), WAL, transaktional.
// Verbindung, Schema und Migration liegen in db/, hier bleibt die API.
import { db, dbExisted, DATA_DIR, DB_FILE } from './db/connection.mjs'
import { applySchema } from './db/schema.mjs'
import { migrate } from './db/migrate.mjs'
import {
  activeConnection, closeAllStores, closeStore, currentWorkspaceId, enterWorkspaceStore, findRowStoreId, mapStores, registerStoreIds,
  storeConnection, storeIdList, withGlobal, withWorkspace, GLOBAL_STORE,
} from './db/stores.mjs'
import { nowIso, newId } from './store.mjs'

export { DATA_DIR, DB_FILE }
export {
  withWorkspace, withGlobal, enterWorkspaceStore, currentWorkspaceId, registerStoreIds, storeIdList, storeConnection, closeStore,
  findRowStoreId, mapStores, GLOBAL_STORE,
}

applySchema(db)
migrate(db, dbExisted)

// Transaktionstiefe je Verbindung: ein verschachtelter Aufruf in einem
// anderen Store (z. B. globale Zeile im Workspace-Kontext) darf die aeussere
// Transaktion des anderen Stores nicht mitreissen.
const txDepth = new WeakMap()

// Alles oder nichts. Verschachtelte Aufrufe laufen in der aeusseren Transaktion.
export function tx(fn) {
  const conn = activeConnection()
  const depth = txDepth.get(conn) || 0
  if (depth > 0) return fn()
  conn.exec('BEGIN IMMEDIATE')
  txDepth.set(conn, 1)
  try {
    const out = fn()
    conn.exec('COMMIT')
    return out
  } catch (error) {
    try {
      conn.exec('ROLLBACK')
    // Aufraeumen: ein Rollback im Fehlerpfad darf den Originalfehler nicht ersetzen.
    } catch {}
    throw error
  } finally {
    txDepth.set(conn, 0)
  }
}

// Die Helfer folgen dem aktiven Store (db/stores.mjs): ohne Kontext ist das
// der globale Store — der Bestandspfad bleibt unveraendert.
export const all = (sql, ...params) => activeConnection().prepare(sql).all(...params)
export const get = (sql, ...params) => activeConnection().prepare(sql).get(...params) || null
export const run = (sql, ...params) => activeConnection().prepare(sql).run(...params)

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
  closeAllStores()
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
