// Persistenz: eine SQLite-Datei (node:sqlite), WAL, transaktional.
// Ein Schreiber (der Daemon), kein JSON-Dateizoo, keine halben Zustände.
import path from 'node:path'
import { existsSync, mkdirSync } from 'node:fs'
import { ROOT, nowIso, newId } from './store.mjs'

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
const dbExisted = existsSync(DB_FILE)
const db = new DatabaseSync(DB_FILE)

// FULL statt NORMAL: ein Commit ist erst durable, wenn er auf der Platte liegt.
// WAL haelt Leser und Schreiber auseinander, busy_timeout verhindert harte Fehler.
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = FULL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;
  PRAGMA wal_autocheckpoint = 512;
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS runs (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    pid INTEGER,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    outcome TEXT
  );
  CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    owner TEXT NOT NULL,
    state TEXT NOT NULL,
    created_at TEXT NOT NULL,
    retired_at TEXT,
    jobs INTEGER NOT NULL DEFAULT 0,
    tokens INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS agents_role ON agents(role, state);
  CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    run_id TEXT REFERENCES runs(id),
    role TEXT NOT NULL,
    task TEXT NOT NULL,
    context TEXT NOT NULL DEFAULT '',
    model TEXT,
    provider TEXT,
    thread_id TEXT,
    state TEXT NOT NULL,
    status TEXT,
    exit INTEGER,
    error TEXT,
    agent_id TEXT,
    key_id TEXT,
    usage TEXT,
    contract TEXT,
    contract_error TEXT,
    result TEXT,
    result_preview TEXT,
    trimmed INTEGER NOT NULL DEFAULT 0,
    context_bytes INTEGER NOT NULL DEFAULT 0,
    context_window INTEGER NOT NULL DEFAULT 0,
    replaces_job_id TEXT,
    created_at TEXT NOT NULL,
    started_at TEXT,
    finished_at TEXT
  );
  CREATE INDEX IF NOT EXISTS jobs_created ON jobs(created_at);
  CREATE INDEX IF NOT EXISTS jobs_state ON jobs(state);
  -- Ein Manager, der auf seinen kompletten Kind-Baum wartet, gibt seinen
  -- Worker frei. Die Runde und der Wartezeitpunkt bleiben in SQLite, damit
  -- ein Neustart die Delegationsschleife fortsetzen kann statt sie zu verlieren.
  CREATE TABLE IF NOT EXISTS job_waits (
    job_id TEXT PRIMARY KEY,
    rounds INTEGER NOT NULL DEFAULT 0,
    waiting_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  -- Der Nutzerkanal in einen Job hinein. Ein wartender Manager hat keinen
  -- LLM-Loop; ohne persistente Inbox erreicht ihn weder Korrektur noch
  -- Zwischenfrage. Eintraege bleiben liegen, bis ein Resume sie zustellt.
  CREATE TABLE IF NOT EXISTS job_inbox (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL,
    source TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    consumed_at TEXT
  );
  CREATE INDEX IF NOT EXISTS job_inbox_pending ON job_inbox(job_id, consumed_at);
  CREATE TABLE IF NOT EXISTS threads (
    id TEXT PRIMARY KEY,
    title TEXT,
    author TEXT NOT NULL,
    role TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    mentions TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    closed_at TEXT
  );
  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
    author TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS comments_thread ON comments(thread_id, created_at);
  CREATE TABLE IF NOT EXISTS receipts (
    thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    delivered_at TEXT,
    fetched_at TEXT,
    seen_at TEXT,
    answered_at TEXT,
    PRIMARY KEY (thread_id, role)
  );
  CREATE TABLE IF NOT EXISTS role_modes (
    role TEXT PRIMARY KEY,
    mode TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS role_extra (
    role TEXT PRIMARY KEY,
    prompt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS model_scores (
    scope TEXT NOT NULL,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    valid INTEGER NOT NULL DEFAULT 0,
    failures INTEGER NOT NULL DEFAULT 0,
    total_ms INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    peak_tokens INTEGER NOT NULL DEFAULT 0,
    vector TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL,
    PRIMARY KEY (scope, provider, model)
  );
  -- Modell-Pool: per /models entdeckte und manuell gepflegte Modelle je
  -- Provider. Die statische Registry bleibt Default; diese Tabelle ist das
  -- Overlay fuer Allowlist, Preis, Free-Status und Routing-Gewicht.
  CREATE TABLE IF NOT EXISTS provider_models (
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'manual',
    context_window INTEGER,
    max_output_tokens INTEGER,
    price_in REAL,
    price_out REAL,
    free INTEGER NOT NULL DEFAULT 0,
    weight REAL NOT NULL DEFAULT 1,
    -- pool = Nutzerauswahl. Ein /models-Fetch fuellt nur den Katalog;
    -- geroutet wird, was der Nutzer hier bewusst auswaehlt.
    pool INTEGER NOT NULL DEFAULT 0,
    -- enabled ist daraus abgeleitet (pool && !stale && weight > 0) und bleibt
    -- als kompatibler Lesewert in der Zeile.
    enabled INTEGER NOT NULL DEFAULT 0,
    stale INTEGER NOT NULL DEFAULT 0,
    fetched_at TEXT NOT NULL,
    PRIMARY KEY (provider, model)
  );
  -- Gewichts-Historie: jede echte Praeferenzaenderung mit Zeitpunkt. Ohne
  -- diese Zeitreihe gibt es kein Vorher/Nachher und damit keinen Beleg, ob
  -- ein Gewicht geholfen hat. Append-only, keine Updates.
  CREATE TABLE IF NOT EXISTS weight_history (
    id TEXT PRIMARY KEY,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    weight REAL NOT NULL,
    source TEXT NOT NULL DEFAULT 'api',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS weight_history_model ON weight_history(provider, model, created_at);
  -- Capability facts (context, tokenizer, output reserve, rate limits,
  -- embedding/rerank, source/trust) are deliberately separate from learned
  -- model_scores quality/efficiency vectors.
  CREATE TABLE IF NOT EXISTS model_capabilities (
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    context_window INTEGER NOT NULL,
    max_input_tokens INTEGER NOT NULL,
    max_output_tokens INTEGER NOT NULL,
    output_reservation INTEGER NOT NULL,
    tokenizer TEXT NOT NULL DEFAULT 'unknown',
    token_count_method TEXT NOT NULL DEFAULT 'utf8-bytes/3',
    bytes_per_token REAL NOT NULL DEFAULT 3,
    supports_thinking INTEGER,
    embedding_dimensions INTEGER,
    supports_rerank INTEGER,
    max_batch_size INTEGER,
    rpm_limit INTEGER,
    tpm_limit INTEGER,
    inflight_limit INTEGER,
    free_tier TEXT NOT NULL DEFAULT '{}',
    source TEXT NOT NULL DEFAULT 'unknown',
    profile_updated_at TEXT,
    expires_at TEXT,
    trust TEXT NOT NULL DEFAULT 'unknown',
    profile_version INTEGER NOT NULL DEFAULT 0,
    expired INTEGER NOT NULL DEFAULT 0,
    stale INTEGER NOT NULL DEFAULT 1,
    unknown_fields TEXT NOT NULL DEFAULT '[]',
    checked_at TEXT NOT NULL,
    PRIMARY KEY (provider, model)
  );
  CREATE INDEX IF NOT EXISTS model_capabilities_trust ON model_capabilities(trust, expires_at);
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    project TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT 'active',
    budget_bytes INTEGER NOT NULL DEFAULT 64000,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessions_updated ON sessions(updated_at);
  CREATE TABLE IF NOT EXISTS session_notes (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    job_id TEXT,
    role TEXT NOT NULL,
    body TEXT NOT NULL,
    weight REAL NOT NULL DEFAULT 0.5,
    bytes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS session_notes_session ON session_notes(session_id, weight, created_at);
  CREATE TABLE IF NOT EXISTS routing (
    key_id TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT NOT NULL,
    type TEXT NOT NULL,
    data TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS agent_status (
    agent_id TEXT PRIMARY KEY REFERENCES agents(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    state TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    open_tasks TEXT NOT NULL DEFAULT '[]',
    known_issues TEXT NOT NULL DEFAULT '[]',
    checked_roles TEXT NOT NULL DEFAULT '[]',
    handoff TEXT NOT NULL DEFAULT '',
    job_id TEXT,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS agent_status_role ON agent_status(role, updated_at);
  CREATE TABLE IF NOT EXISTS missions (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    goal TEXT NOT NULL,
    state TEXT NOT NULL,
    stage TEXT NOT NULL,
    stage_index INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS mission_stages (
    mission_id TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    state TEXT NOT NULL,
    job_id TEXT,
    error TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (mission_id, stage)
  );
  CREATE INDEX IF NOT EXISTS missions_state ON missions(state, updated_at);
  -- Zwischenberichte sind ein eigener Strom, keine Contract-Beigabe. Sie
  -- bleiben abrufbar, auch wenn die Stage laengst terminal ist.
  CREATE TABLE IF NOT EXISTS mission_reports (
    id TEXT PRIMARY KEY,
    mission_id TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    job_id TEXT,
    source TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS mission_reports_mission ON mission_reports(mission_id, created_at);
  -- Ein Release ist die persistente Freigabe zwischen fertigem Loop und Git.
  -- Diff/Evidenz werden beim Vorbereiten eingefroren; der Approve-Pfad ist
  -- danach eine idempotente, explizit freigegebene Operation.
  CREATE TABLE IF NOT EXISTS releases (
    id TEXT PRIMARY KEY,
    scope_type TEXT NOT NULL,
    scope_id TEXT NOT NULL,
    session_id TEXT,
    mission_id TEXT,
    state TEXT NOT NULL,
    mode TEXT NOT NULL,
    tone TEXT NOT NULL,
    evidence TEXT NOT NULL DEFAULT '',
    diff TEXT NOT NULL DEFAULT '',
    diff_stat TEXT NOT NULL DEFAULT '',
    job_count INTEGER NOT NULL DEFAULT 0,
    file_count INTEGER NOT NULL DEFAULT 0,
    branch TEXT,
    remote TEXT,
    base TEXT,
    head_sha TEXT,
    snapshot_hash TEXT,
    diff_truncated INTEGER NOT NULL DEFAULT 0,
    commit_message TEXT,
    commit_sha TEXT,
    pr_url TEXT,
    operations TEXT NOT NULL DEFAULT '[]',
    background TEXT NOT NULL DEFAULT '{}',
    error TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    completed_at TEXT,
    UNIQUE(scope_type, scope_id)
  );
  CREATE INDEX IF NOT EXISTS releases_state ON releases(state, updated_at);
  CREATE INDEX IF NOT EXISTS releases_session ON releases(session_id, created_at);
`)

// Ein Release ist pro Scope eindeutig. Neue Datenbanken haben das UNIQUE schon in
// der Tabelle; Bestands-DBs von vorher bekommen es hier als Index. Gibt es dort
// bereits Duplikate, darf der Start nicht sterben: dann wird der Index nicht
// angelegt und laut gemeldet, damit jemand die Zeilen bereinigt. Der Konfliktpfad
// im Release-Service liest in dem Fall den vorhandenen Datensatz statt zu werfen.
try {
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS releases_scope_unique ON releases(scope_type, scope_id)')
} catch (error) {
  console.error(
    `releases: eindeutiger Index (scope_type, scope_id) nicht anlegbar: ${error?.message || error}. ` +
    'Bitte Duplikate je Scope entfernen, sonst koennen zwei Laeufe denselben Scope beanspruchen.',
  )
}

// Bestehende Dateien bekommen neue Spalten, statt beim Start an "no such column" zu sterben.
function hasColumn(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column)
}
function ensureColumn(table, definition) {
  const column = definition.split(' ')[0]
  if (!hasColumn(table, column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`)
}
ensureColumn('jobs', 'result_preview TEXT')
ensureColumn('jobs', 'provider TEXT')
ensureColumn('jobs', 'approvals TEXT NOT NULL DEFAULT \'[]\'')
ensureColumn('jobs', 'session_id TEXT')
ensureColumn('jobs', 'parent_id TEXT')
ensureColumn('jobs', 'workspace TEXT')
ensureColumn('jobs', 'replaces_job_id TEXT')
// Ein Abbruch eines laufenden Jobs ist ein Wunsch, kein Prozesssignal: der
// Schritt-Hook liest das Flag und der Job endet als cancelled.
ensureColumn('jobs', 'cancel_requested INTEGER NOT NULL DEFAULT 0')
// Scope ist ein Objekt mit Revision, nicht ein eingefrorener Satz im Prompt.
ensureColumn('missions', 'scope TEXT NOT NULL DEFAULT \'\'')
ensureColumn('missions', 'acceptance TEXT NOT NULL DEFAULT \'\'')
ensureColumn('missions', 'revision INTEGER NOT NULL DEFAULT 1')
ensureColumn('missions', 'stall_at TEXT')
// Eine Scope-Aenderung verwirft die Arbeit unter der alten Revision. Das Flag
// haelt fest, dass die Neuplanung noch aussteht, damit sie nicht verloren geht,
// wenn der abgebrochene Stufenjob erst am naechsten Schritt endet.
ensureColumn('missions', 'replan_pending INTEGER NOT NULL DEFAULT 0')
ensureColumn('mission_stages', 'report TEXT NOT NULL DEFAULT \'\'')
ensureColumn('mission_stages', 'started_at TEXT')
ensureColumn('sessions', 'workspace TEXT NOT NULL DEFAULT \'\'')
ensureColumn('sessions', 'release_armed INTEGER NOT NULL DEFAULT 0')
ensureColumn('releases', 'head_sha TEXT')
ensureColumn('releases', 'snapshot_hash TEXT')
ensureColumn('releases', 'diff_truncated INTEGER NOT NULL DEFAULT 0')
ensureColumn('agents', 'model TEXT')
ensureColumn('agents', 'provider TEXT')
ensureColumn('runs', 'outcome TEXT')
ensureColumn('model_scores', 'peak_tokens INTEGER NOT NULL DEFAULT 0')
// S4: Anzahl Jobs ohne gueltigen Contract je (Scope, Provider, Modell). Die
// Rate selbst wird abgeleitet, der Zaehler ist die Rohwahrheit aus dem Ledger.
ensureColumn('model_scores', 'contract_rejects INTEGER NOT NULL DEFAULT 0')
ensureColumn('provider_models', 'stale INTEGER NOT NULL DEFAULT 0')
// Vor dieser Spalte war das Gewicht die einzige Auswahl des Nutzers. Deshalb
// bleiben alle manuellen Eintraege (auch pausierte) und alle per Fetch
// gefundenen Modelle mit einem vom Default abweichenden Gewicht im Pool;
// unveraenderte Fetch-Massenware beginnt als Kandidat statt still
// weiterzurouten. stale/manual bleibt stale, aber die Mitgliedschaft geht
// nicht verloren.
if (!hasColumn('provider_models', 'pool')) {
  // Spalte und Backfill in einer Transaktion: ein Abbruch dazwischen darf
  // nicht eine pool-Spalte mit lauter Nullen hinterlassen, die beim naechsten
  // Start als bereits migriert gilt.
  db.exec('BEGIN IMMEDIATE')
  try {
    db.exec('ALTER TABLE provider_models ADD COLUMN pool INTEGER NOT NULL DEFAULT 0')
    db.exec("UPDATE provider_models SET pool = 1 WHERE source = 'manual' OR (source = 'fetch' AND weight <> 1)")
    db.exec('UPDATE provider_models SET enabled = CASE WHEN pool = 1 AND stale = 0 AND weight > 0 THEN 1 ELSE 0 END')
    db.exec('COMMIT')
  } catch (error) {
    try { db.exec('ROLLBACK') } catch {}
    throw error
  }
}
// Bestehende Installationen haben bisher implizit ueber Template-Modelle
// geroutet. Damit sie nach dem Upgrade nicht ohne Auswahl dastehen, bekommen
// sie einmalig eine Startauswahl; frische DBs bleiben bewusst leer.
if (!db.prepare("SELECT value FROM meta WHERE key = 'template_pool_seed'").get()) {
  db.prepare("INSERT INTO meta(key, value) VALUES ('template_pool_seed', ?)").run(dbExisted ? 'pending' : 'done')
}

// Globaler Schema-Anker: v1. Es gibt absichtlich keine versionierte Migrationskette;
// fehlende Spalten/Tabellen werden additiv und idempotent ergaenzt.
db.prepare(`INSERT INTO meta(key, value) VALUES ('schema', '1') ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run()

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
  } catch {}
  try {
    db.close()
  } catch {}
}

export function dbInfo() {
  return { file: DB_FILE }
}
