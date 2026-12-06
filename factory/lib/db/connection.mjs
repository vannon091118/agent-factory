// Verbindung und Prozessvoraussetzungen der SQLite-Datei. Eine Datei, ein
// Schreiber; die PRAGMAs gehoeren zur Verbindung, nicht zum Schema.
// Persistenz: eine SQLite-Datei (node:sqlite), WAL, transaktional.
// Ein Schreiber (der Daemon), kein JSON-Dateizoo, keine halben Zustände.
import path from 'node:path'
import { existsSync, mkdirSync } from 'node:fs'
import { ROOT, nowIso, newId } from '../store.mjs'

// Node 24 bringt node:sqlite. Die Pruefung steht vor dem Import, nicht danach:
// sonst stirbt der Prozess auf Node 22 mit einer kryptischen Import-Meldung,
// statt zu sagen, welche Version fehlt und wie man sie nachzieht.
const nodeMajor = Number(String(process.versions.node || '0').split('.')[0])
if (!Number.isInteger(nodeMajor) || nodeMajor < 24) {
  throw new Error(
    `Node 24 oder neuer erforderlich (gefunden ${process.version}). ` +
    'Installiere Node 24: https://nodejs.org oder `nvm install 24` (Bun: `bun --version`).',
  )
}
const { DatabaseSync } = await import('node:sqlite')

export const DATA_DIR = process.env.FACTORY_DATA_DIR
  ? path.resolve(ROOT, process.env.FACTORY_DATA_DIR)
  : path.join(ROOT, 'factory', 'data')

export const DB_FILE = process.env.FACTORY_DB
  ? path.resolve(ROOT, process.env.FACTORY_DB)
  : path.join(DATA_DIR, 'factory.db')

mkdirSync(path.dirname(DB_FILE), { recursive: true })

// Vor dem Oeffnen festhalten, ob die Datei schon existierte. Jede Bestands-DB
// bekommt die einmalige Template-Startauswahl; eine frische DB startet frei.
export const dbExisted = existsSync(DB_FILE)
export const db = new DatabaseSync(DB_FILE)

// FULL statt NORMAL: ein Commit ist erst durable, wenn er auf der Platte liegt.
// WAL haelt Leser und Schreiber auseinander, busy_timeout verhindert harte Fehler.
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = FULL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  PRAGMA wal_autocheckpoint = 512;
`)
