// Additive Migration: Bestandsdateien bekommen fehlende Spalten, statt beim
// Start an "no such column" zu sterben. Idempotent, keine Versionskette.


export function migrate(db, dbExisted) {
function hasColumn(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column)
}
function ensureColumn(table, definition) {
  const column = definition.split(' ')[0]
  if (!hasColumn(table, column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`)
}
// Der Rechte-Preflight eines Laufs. Bestands-Missionen haben keinen; der
// Prompt bleibt dann wie vorher, statt eine Erlaubnis zu erfinden.
ensureColumn('missions', "rights TEXT NOT NULL DEFAULT ''")
// Rechte-Ablage: auch fuer Bestands-Datenbanken, deren Schema aelter ist als
// diese Tabelle. Idempotent wie alle Migrationen hier.
db.exec(`
  CREATE TABLE IF NOT EXISTS mission_rights (
    id TEXT PRIMARY KEY,
    mission_id TEXT,
    session_id TEXT NOT NULL,
    tool TEXT NOT NULL,
    paths TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'preflight',
    reason TEXT NOT NULL DEFAULT '',
    decided_by TEXT,
    decided_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS mission_rights_mission ON mission_rights(mission_id, status);
  CREATE INDEX IF NOT EXISTS mission_rights_session ON mission_rights(session_id, status);
`)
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
// B4.3: Invalidierung ist Zustand, nicht Ableitung. Bestands-DBs bekommen die
// Spalten hier, frische ueber schema.mjs.
ensureColumn('jobs', 'superseded_by INTEGER')
ensureColumn('jobs', 'superseded_at TEXT')
ensureColumn('jobs', 'job_kind TEXT NOT NULL DEFAULT \'work\'')
ensureColumn('jobs', 'source_job_id TEXT')
ensureColumn('jobs', 'activated_skills TEXT NOT NULL DEFAULT \'[]\'')
ensureColumn('jobs', 'skill_outjob INTEGER NOT NULL DEFAULT 0')
// Gemessene Reasoning-Stufe je Job; leer = unbekannt/nicht unterstuetzt.
ensureColumn('jobs', 'reasoning_effort TEXT')
// Archiv statt Loeschen (Entscheid des Eigentuemers, 12.12.2026). Bestands-DBs
// bekommen die Spalte additiv; kein Bestand wird nachtraeglich als archiviert
// erfunden — nur `deleteSession` setzt den Zeitstempel.
ensureColumn('jobs', 'archived_at TEXT')
// Die aktive Lesemenge ist eine Sicht, keine handgeschriebene WHERE-Klausel je
// Datei. Sie wird bei jedem Start neu gebaut, damit `SELECT *` nach spaeteren
// Spalten nicht veraltet und die Definition genau eine Stelle bleibt.
db.exec('DROP VIEW IF EXISTS jobs_active')
// `row_id` traegt die Einfuegereihenfolge weiter: eine Sicht hat kein
// implizites `rowid`, und Scheduler/Queue sortieren danach.
db.exec('CREATE VIEW jobs_active AS SELECT rowid AS row_id, * FROM jobs WHERE archived_at IS NULL')
ensureColumn('sessions', 'skill_outjob INTEGER NOT NULL DEFAULT 0')
// Kontextkompression ist ein Session-Schalter (0/1) mit eigenem Budget.
// Bestands-Sessions sind standardmaessig an; 0 bleibt eine bewusste Ausnahme.
ensureColumn('sessions', 'compress_enabled INTEGER NOT NULL DEFAULT 1')
ensureColumn('sessions', 'compress_budget_bytes INTEGER NOT NULL DEFAULT 0')
// GitHub: Vertrauen ist ein Opt-in je Repository, keine Eigenschaft der
// Verbindung. Bestandsrepos starten ohne Automatik.
ensureColumn('github_repos', 'factory_trusted INTEGER NOT NULL DEFAULT 0')
db.exec(`
  CREATE TABLE IF NOT EXISTS github_integration_runs (
    id TEXT PRIMARY KEY,
    repo_id TEXT NOT NULL,
    base_branch TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'planned',
    max_parallel INTEGER NOT NULL DEFAULT 3,
    plan TEXT NOT NULL DEFAULT '{}',
    review TEXT NOT NULL DEFAULT '{}',
    reviewed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS github_integration_runs_repo ON github_integration_runs(repo_id, created_at);
  CREATE TABLE IF NOT EXISTS github_integration_branches (
    run_id TEXT NOT NULL,
    branch TEXT NOT NULL,
    head TEXT NOT NULL DEFAULT '',
    ahead INTEGER NOT NULL DEFAULT 0,
    behind INTEGER NOT NULL DEFAULT 0,
    changed_files INTEGER NOT NULL DEFAULT 0,
    deleted_files INTEGER NOT NULL DEFAULT 0,
    conflict INTEGER NOT NULL DEFAULT 0,
    risk_level INTEGER NOT NULL DEFAULT 0,
    action TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT 'pending',
    pr_number INTEGER,
    error TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL,
    PRIMARY KEY (run_id, branch)
  );
`)
ensureColumn('tool_grants', 'command_exact TEXT')
// Der Index darf erst nach der Spalte entstehen: Bestands-DBs ohne
// command_exact wuerden sonst schon beim Schema-Import mit "no such column"
// sterben, bevor die additive Migration ueberhaupt laufen kann.
db.exec('CREATE INDEX IF NOT EXISTS tool_grants_exact ON tool_grants(session_id, tool, command_exact, scope)')
ensureColumn('agent_skills', 'triggers TEXT NOT NULL DEFAULT \'[]\'')
ensureColumn('agent_skills', 'directive TEXT NOT NULL DEFAULT \'\'')
ensureColumn('agent_skills', 'animation_spec TEXT NOT NULL DEFAULT \'{}\'')
ensureColumn('agent_skills', 'crafted_by TEXT NOT NULL DEFAULT \'system\'')
ensureColumn('agent_skills', 'source_outjob_id TEXT')
ensureColumn('agent_skills', 'last_activated_at TEXT')
ensureColumn('agent_skills', 'activation_count INTEGER NOT NULL DEFAULT 0')
// Empirische Skillwerte sind additive Spalten; alte Skills starten neutral und
// sammeln erst nach echten terminalen Jobs belastbare Stichproben.
ensureColumn('agent_skills', 'impact_weight REAL NOT NULL DEFAULT 1.0')
ensureColumn('agent_skills', 'utility_score REAL NOT NULL DEFAULT 0.5')
ensureColumn('agent_skills', 'avg_quality REAL NOT NULL DEFAULT 0.5')
ensureColumn('agent_skills', 'avg_efficiency REAL NOT NULL DEFAULT 0.5')
ensureColumn('agent_skills', 'eval_samples INTEGER NOT NULL DEFAULT 0')
// Scope ist ein Objekt mit Revision, nicht ein eingefrorener Satz im Prompt.
ensureColumn('missions', 'scope TEXT NOT NULL DEFAULT \'\'')
ensureColumn('missions', 'acceptance TEXT NOT NULL DEFAULT \'\'')
ensureColumn('missions', 'work_shape TEXT NOT NULL DEFAULT \'standard\'')
// Die erste Shape-Heuristik machte aus jedem "klein" eine kleine Mission, auch
// aus einer 14.000-Zeichen-Spezifikation. Die Ableitung ist korrigierbar;
// eine lange Mission mit small ist nach der aktuellen Regel unmoeglich.
db.exec("UPDATE missions SET work_shape = 'standard' WHERE work_shape = 'small' AND LENGTH(scope) > 600")
ensureColumn('missions', 'revision INTEGER NOT NULL DEFAULT 1')
ensureColumn('missions', 'stall_at TEXT')
// Eine Scope-Aenderung verwirft die Arbeit unter der alten Revision. Das Flag
// haelt fest, dass die Neuplanung noch aussteht, damit sie nicht verloren geht,
// wenn der abgebrochene Stufenjob erst am naechsten Schritt endet.
ensureColumn('missions', 'replan_pending INTEGER NOT NULL DEFAULT 0')
// B6.3: Release-Versuche sind Zustand, kein Prozessgedaechtnis.
ensureColumn('missions', 'release_attempts INTEGER NOT NULL DEFAULT 0')
// Eingabeklassifikation: Bestandszeilen sind Information, nicht Entscheidung.
ensureColumn('job_inbox', 'kind TEXT NOT NULL DEFAULT \'info\'')
ensureColumn('job_inbox', 'dedupe_key TEXT')
// Der Index darf erst nach der Spalte entstehen: `schema.mjs` laeuft auf einer
// Bestandsdatei, in der `dedupe_key` noch fehlt.
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS job_inbox_dedupe ON job_inbox(dedupe_key) WHERE dedupe_key IS NOT NULL')
// Identitaeten: Bestands-DBs bekommen die Tabellen beim Start; frische
// Datenbanken legt schema.mjs an. Der Aufruf ist idempotent.
db.exec(`
  CREATE TABLE IF NOT EXISTS guild_pins (
    role TEXT PRIMARY KEY,
    identity_id TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS relation_evidence (
    id TEXT PRIMARY KEY,
    dedupe_key TEXT NOT NULL UNIQUE,
    job_id TEXT NOT NULL,
    reviewer_id TEXT NOT NULL,
    reviewer_role TEXT NOT NULL,
    maker_id TEXT,
    maker_role TEXT,
    error_class TEXT NOT NULL,
    severity INTEGER NOT NULL DEFAULT 1,
    confirmed INTEGER NOT NULL DEFAULT 0,
    rejected INTEGER NOT NULL DEFAULT 0,
    file TEXT NOT NULL DEFAULT '',
    evidence TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS agent_relation_stats (
    observer_id TEXT NOT NULL,
    target_id TEXT NOT NULL,
    error_class TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT '',
    reported INTEGER NOT NULL DEFAULT 0,
    confirmed INTEGER NOT NULL DEFAULT 0,
    false_alarms INTEGER NOT NULL DEFAULT 0,
    severity_sum INTEGER NOT NULL DEFAULT 0,
    last_job_id TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (observer_id, target_id, error_class)
  );
  CREATE TABLE IF NOT EXISTS agent_context_state (
    actor_id TEXT PRIMARY KEY,
    role TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT '',
    lessons TEXT NOT NULL DEFAULT '[]',
    context_state TEXT NOT NULL DEFAULT '{}',
    focus REAL NOT NULL DEFAULT 0,
    threshold REAL NOT NULL DEFAULT 0.15,
    markers INTEGER NOT NULL DEFAULT 0,
    maker_ticks INTEGER NOT NULL DEFAULT 0,
    ticker_ticks INTEGER NOT NULL DEFAULT 0,
    turns INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS agent_rivalry (
    role TEXT PRIMARY KEY,
    a_id TEXT NOT NULL,
    b_id TEXT NOT NULL,
    rounds INTEGER NOT NULL DEFAULT 0,
    a_wins INTEGER NOT NULL DEFAULT 0,
    b_wins INTEGER NOT NULL DEFAULT 0,
    a_score REAL NOT NULL DEFAULT 0,
    b_score REAL NOT NULL DEFAULT 0,
    last_job_id TEXT,
    updated_at TEXT NOT NULL
  );
`)

// Der Anker der Fokus-Schwelle ist ein eigener Wert. Vorher war `threshold`
// zugleich gelernte Schwelle und Vorlage fuer den naechsten Lauf — die Schwelle
// hoerte damit ihr eigenes Echo, und jeder Aufruf ohne neue Daten drehte sie
// weiter in Richtung Pool. Bestandszeilen bekommen den Anker einmalig aus dem
// gespeicherten Wert (`threshold`). Die Spalte ist nullable, damit ein zweiter
// Start nichts mehr setzt: das UPDATE greift nur bei NULL.
ensureColumn('agent_context_state', 'threshold_base REAL')
db.exec('UPDATE agent_context_state SET threshold_base = threshold WHERE threshold_base IS NULL')

db.exec(`
  CREATE TABLE IF NOT EXISTS agent_identities (
    role TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    tone TEXT NOT NULL DEFAULT 'trocken',
    idle_line TEXT NOT NULL DEFAULT '',
    stage_text TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS identity_lines (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    tone TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'runtime',
    job_id TEXT,
    dedupe_key TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS identity_lines_dedupe ON identity_lines(dedupe_key);
  CREATE INDEX IF NOT EXISTS identity_lines_role ON identity_lines(role, kind, created_at);
`)
ensureColumn('github_integration_runs', 'review TEXT NOT NULL DEFAULT \'{}\'')
ensureColumn('github_integration_runs', 'reviewed_at TEXT')
ensureColumn('mission_stages', 'report TEXT NOT NULL DEFAULT \'\'')
ensureColumn('mission_stages', 'started_at TEXT')
// B1b: Die Stufe eines Planschritts ist Zustand, keine Ableitung aus dem
// ID-Praefix. Bestandszeilen bekommen sie einmalig nachgetragen; danach
// schreibt sie nur noch writePlan().
ensureColumn('mission_steps', 'stage_kind TEXT')
ensureColumn('missions', 'stage_step_id TEXT')
ensureColumn('mission_stages', 'step_id TEXT')
ensureColumn('sessions', 'workspace TEXT NOT NULL DEFAULT \'\'')
ensureColumn('sessions', 'release_armed INTEGER NOT NULL DEFAULT 0')
ensureColumn('sessions', 'archived_at TEXT')
ensureColumn('sessions', 'purge_after TEXT')
ensureColumn('jobs', 'reasoning_effort TEXT')
// Adaptive Gilde: Persona-Bindung je Job, Sitzreihen je Modell und der
// persistente Kontext. Bestandszeilen bleiben auf Sitz 1 und leerem Kontext.
ensureColumn('jobs', 'guild_identity_id TEXT')
ensureColumn('relation_evidence', 'rejected INTEGER NOT NULL DEFAULT 0')
ensureColumn('guild_identities', 'seat INTEGER NOT NULL DEFAULT 1')
db.exec('CREATE INDEX IF NOT EXISTS jobs_guild_identity ON jobs(guild_identity_id)')
// Der Index darf erst nach der Spalte entstehen: schema.mjs laeuft auf einer
// Bestandsdatei, in der purge_after noch fehlt.
db.exec('CREATE INDEX IF NOT EXISTS sessions_purge ON sessions(purge_after)')
// Skill-Telemetrie traegt die fachliche Spezialisierung getrennt von der
// breiten task_domain. Bestandszeilen bleiben leer und werden beim naechsten
// Lauf nachgezogen, statt rueckwirkend geraten zu werden.
ensureColumn('agent_work_telemetry', 'specialization TEXT NOT NULL DEFAULT \'\'')
// Abgestufte Qualitaet und messbarer Kontext. Bestandszeilen behalten ihren
// alten Wert und bekommen die Signale NICHT rueckwirkend: was nicht gebucht
// wurde, wird nicht erfunden. Neue Zeilen tragen ihre Signale selbst.
ensureColumn('agent_work_telemetry', "quality_signals TEXT NOT NULL DEFAULT '{}'")
ensureColumn('agent_work_telemetry', "context_atoms TEXT NOT NULL DEFAULT '[]'")
ensureColumn('agent_work_telemetry', 'context_gamma REAL')
ensureColumn('agent_work_telemetry', "context_gamma_reason TEXT NOT NULL DEFAULT ''")
// Altbestand: geschlossene Sessions waren faktisch ein Archiv ohne Frist.
// Sie bekommen ab jetzt dieselben 30 Tage, statt beim ersten Start lautlos zu
// verschwinden. Die Frist beginnt bei der Migration, nicht rueckdatiert.
if (dbExisted) {
  const now = new Date()
  const at = now.toISOString()
  const purge = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
  db.prepare(`UPDATE sessions SET archived_at = COALESCE(archived_at, updated_at), purge_after = ?
    WHERE state IN ('closed', 'archived') AND purge_after IS NULL`).run(purge)
  // archived_at bleibt die historische Schliesszeit; nur die Frist ist neu.
  db.prepare(`UPDATE sessions SET archived_at = COALESCE(archived_at, ?) WHERE state IN ('closed', 'archived')`).run(at)
}
ensureColumn('releases', 'head_sha TEXT')
ensureColumn('releases', 'snapshot_hash TEXT')
ensureColumn('releases', 'diff_truncated INTEGER NOT NULL DEFAULT 0')
ensureColumn('agents', 'model TEXT')
ensureColumn('agents', 'provider TEXT')
// Identitaet, Team und Modell sind getrennte Konzepte. Bestandszeilen bleiben
// Projektagenten ohne stabilen Key; die Migration erfindet keine Identitaet.
ensureColumn('agents', 'agent_key TEXT')
ensureColumn("agents", "team TEXT NOT NULL DEFAULT 'project'")
ensureColumn('agents', 'updated_at TEXT')
ensureColumn('jobs', 'target_agent_key TEXT')
ensureColumn('guild_identities', 'agent_id TEXT')
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS agents_agent_key ON agents(agent_key) WHERE agent_key IS NOT NULL;
  CREATE INDEX IF NOT EXISTS agents_team ON agents(team, state);
  CREATE INDEX IF NOT EXISTS jobs_target_agent ON jobs(target_agent_key);
  CREATE INDEX IF NOT EXISTS guild_identities_agent ON guild_identities(agent_id);
`)
ensureColumn('runs', 'outcome TEXT')
ensureColumn('model_scores', 'peak_tokens INTEGER NOT NULL DEFAULT 0')
// S4: Anzahl Jobs ohne gueltigen Contract je (Scope, Provider, Modell). Die
// Rate selbst wird abgeleitet, der Zaehler ist die Rohwahrheit aus dem Ledger.
ensureColumn('model_scores', 'contract_rejects INTEGER NOT NULL DEFAULT 0')
// Reparatur markiert, statt zu loeschen: ein Rebuild ohne Ledger-Basis setzt
// `stale = 1`, der Wert bleibt lesbar. Bestandszeilen sind nicht veraltet.
ensureColumn('model_scores', 'stale INTEGER NOT NULL DEFAULT 0')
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
    // Aufraeumen: ein Rollback im Fehlerpfad darf den Originalfehler nicht ersetzen.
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

// Control-Plane-Spalten: dieselbe Liste wie im DDL. Das DDL ist die Wahrheit
// fuer frische Datenbanken; Bestands-DBs bekommen die Spalten hier additiv.
for (const [table, defs] of [
  ['jobs', [
    'mission_id TEXT', 'revision INTEGER', 'trigger TEXT', 'acceptance TEXT',
    'expected_result TEXT', 'priority INTEGER NOT NULL DEFAULT 0',
    "depends_on TEXT NOT NULL DEFAULT '[]'", 'batch_id TEXT',
    'lease_until INTEGER', 'state_version INTEGER NOT NULL DEFAULT 1',
    'dedupe_key TEXT',
  ]],
  ['events', [
    "status TEXT NOT NULL DEFAULT 'new'", 'attempts INTEGER NOT NULL DEFAULT 0',
    'next_at INTEGER', 'handler TEXT', 'dedupe_key TEXT', 'correlation_id TEXT',
  ]],
  ['session_notes', ['source TEXT', 'trust REAL', 'revision INTEGER', 'archived_at TEXT']],
]) {
  for (const def of defs) ensureColumn(table, def)
}
// Indizes erst nach den Spalten: auf einer Bestands-DB existiert mission_id
// vorher nicht, und CREATE INDEX wuerde den Start mit "no such column" toeten.
db.exec(`
  CREATE INDEX IF NOT EXISTS jobs_mission_rev ON jobs(mission_id, revision);
  CREATE INDEX IF NOT EXISTS jobs_queue ON jobs(state, priority, created_at);
  CREATE UNIQUE INDEX IF NOT EXISTS jobs_dedupe ON jobs(dedupe_key) WHERE dedupe_key IS NOT NULL;
  CREATE INDEX IF NOT EXISTS events_outbox ON events(status, next_at);
`)

// agent_work_telemetry.job_id war `TEXT NOT NULL UNIQUE`. Eine geloeschte
// Session nimmt ihre Jobs, aber nicht die Messung: die Zeile bleibt, job_id
// wird NULL. SQLite kann eine Spalte nicht per ALTER entschaerfen, deshalb ein
// Rebuild mit denselben Spalten und Indizes — idempotent, nur wenn die Spalte
// noch NOT NULL ist. Mehrere NULL traegt der UNIQUE-Index in SQLite.
if (hasColumn('agent_work_telemetry', 'job_id')) {
  const jobIdColumn = db.prepare('PRAGMA table_info(agent_work_telemetry)').all()
    .find((column) => column.name === 'job_id')
  if (Number(jobIdColumn?.notnull) === 1) {
    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec(`
        CREATE TABLE agent_work_telemetry_rebuild (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          job_id TEXT UNIQUE,
          agent_id TEXT NOT NULL,
          role TEXT NOT NULL,
          specialization TEXT NOT NULL DEFAULT '',
          task_domain TEXT NOT NULL DEFAULT '',
          skillset_key TEXT NOT NULL DEFAULT '',
          skill_ids TEXT NOT NULL DEFAULT '[]',
          quality_score REAL NOT NULL DEFAULT 0.5,
          efficiency_score REAL NOT NULL DEFAULT 0.5,
          composite_score REAL NOT NULL DEFAULT 0.5,
          quality_signals TEXT NOT NULL DEFAULT '{}',
          xp_delta INTEGER NOT NULL DEFAULT 0,
          tokens INTEGER NOT NULL DEFAULT 0,
          duration_ms INTEGER NOT NULL DEFAULT 0,
          context_atoms TEXT NOT NULL DEFAULT '[]',
          context_gamma REAL,
          context_gamma_reason TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        );
        INSERT INTO agent_work_telemetry_rebuild (
          id, job_id, agent_id, role, specialization, task_domain, skillset_key,
          skill_ids, quality_score, efficiency_score, composite_score,
          quality_signals, xp_delta, tokens, duration_ms, context_atoms,
          context_gamma, context_gamma_reason, created_at
        )
        SELECT id, job_id, agent_id, role, specialization, task_domain, skillset_key,
          skill_ids, quality_score, efficiency_score, composite_score,
          quality_signals, xp_delta, tokens, duration_ms, context_atoms,
          context_gamma, context_gamma_reason, created_at
        FROM agent_work_telemetry;
        DROP TABLE agent_work_telemetry;
        ALTER TABLE agent_work_telemetry_rebuild RENAME TO agent_work_telemetry;
        CREATE INDEX IF NOT EXISTS agent_work_telemetry_agent ON agent_work_telemetry(agent_id, created_at);
        CREATE INDEX IF NOT EXISTS agent_work_telemetry_role ON agent_work_telemetry(role, created_at);
      `)
      db.exec('COMMIT')
    } catch (error) {
      // Aufraeumen: ein Rollback im Fehlerpfad darf den Originalfehler nicht ersetzen.
      try { db.exec('ROLLBACK') } catch {}
      throw error
    }
  }
}

// Globaler Schema-Anker: v1. Es gibt absichtlich keine versionierte Migrationskette;
// fehlende Spalten/Tabellen werden additiv und idempotent ergaenzt.
db.prepare(`INSERT INTO meta(key, value) VALUES ('schema', '1') ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run()
}
