// guild.mjs — DDL-Block aus db/schema.mjs gezogen (Basis 4776aa5).
// Der SQL-Text ist zeilengleich; ausgefuehrt wird er in db/schema.mjs, in
// derselben Transaktion wie vorher.

export const GUILD_SQL = `
  -- Identitaeten: Name, Ton und Idle-Satz sind Zustand, kein Prompt-Text.
  -- Der Pool (identity_lines) ist auf POOL_CAP gedeckelt; die Kompression
  -- entdoppelt deterministisch, der Outjob formuliert danach.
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
      -- Gilden-Identitaeten: eine Zeile pro Modell/Provider-Kombination. XP und
  -- Router-Score werden NICHT hier dupliziert; sie bleiben aus
  -- progression_ledger/model_scores ableitbar. active archiviert entfernte
  -- Pool-Modelle, statt ihre Linien zu loeschen. Die Spalte agent_id verbindet den
  -- Modellsitz mit der stabilen Runtime-Identitaet; das Modell bleibt Binding.
  CREATE TABLE IF NOT EXISTS guild_identities (
    id TEXT PRIMARY KEY,
    identity_key TEXT NOT NULL UNIQUE,
    agent_id TEXT,
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    role TEXT NOT NULL,
    tone TEXT NOT NULL DEFAULT 'trocken',
    idle_line TEXT NOT NULL DEFAULT '',
    stage_text TEXT NOT NULL DEFAULT '',
    skills TEXT NOT NULL DEFAULT '[]',
    -- Mehrere Personen je Modell: Sitz 1 bleibt der alte Key, Sitze >1 haengen
    -- #n an. Kontext und Fokus liegen in agent_context_state, nicht hier —
    -- zwei Zustandsspalten fuer dieselbe Persona waeren eine zweite Wahrheit.
    seat INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS guild_identities_active ON guild_identities(active, provider, model);
  CREATE TABLE IF NOT EXISTS guild_lines (
    id TEXT PRIMARY KEY,
    identity_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'seed',
    job_id TEXT,
    dedupe_key TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS guild_lines_dedupe ON guild_lines(dedupe_key);
  CREATE INDEX IF NOT EXISTS guild_lines_identity ON guild_lines(identity_id, kind, created_at);
  CREATE TABLE IF NOT EXISTS guild_team (
    slot INTEGER PRIMARY KEY,
    identity_id TEXT NOT NULL,
    identity_key TEXT NOT NULL,
    score REAL NOT NULL DEFAULT 0,
    xp INTEGER NOT NULL DEFAULT 0,
    router_score REAL NOT NULL DEFAULT 0,
    router_attempts INTEGER NOT NULL DEFAULT 0,
    reason TEXT NOT NULL DEFAULT '',
    selected_at TEXT NOT NULL
  );
  -- Manuelle Rollenwahl schlaegt die Automatik, ohne den Pool zu verkleinern.
  CREATE TABLE IF NOT EXISTS guild_pins (
    role TEXT PRIMARY KEY,
    identity_id TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  -- Belegte Agent-zu-Agent-Erfahrung: wer hat was bei wem gefunden, und war
  -- der Befund belegbar? Append-only, die Aggregate sind abgeleitet.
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
  CREATE INDEX IF NOT EXISTS relation_evidence_reviewer ON relation_evidence(reviewer_id, created_at);
  CREATE INDEX IF NOT EXISTS relation_evidence_maker ON relation_evidence(maker_id, created_at);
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
  CREATE INDEX IF NOT EXISTS agent_relation_stats_observer ON agent_relation_stats(observer_id, confirmed DESC);
  CREATE INDEX IF NOT EXISTS agent_relation_stats_target ON agent_relation_stats(target_id, confirmed DESC);
  -- Persistenter Kontext je Persona plus Maker/Ticker/Marker und Fokus-Schwelle.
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
  -- Eine Rivalitaet je Rolle; die Paarung wird bei jedem Snapshot gegen die
  -- Messwerte geprueft und nur bei echtem Vorsprung getauscht.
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
  -- Bias-Puffer je Rolle und Frage. agent_rivalry traegt die Paarung,
  -- diese Tabelle nur die gelernte Neigung. Der Schluessel * markiert den
  -- Zustand der Rolle: open = 1 heisst, es gibt (noch) keine Paarung.
  CREATE TABLE IF NOT EXISTS agent_rivalry_bias (
    role TEXT NOT NULL,
    question_key TEXT NOT NULL,
    rival_id TEXT NOT NULL DEFAULT '',
    bias REAL NOT NULL DEFAULT 0,
    decay REAL NOT NULL DEFAULT 0.5,
    open INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (role, question_key)
  );
  CREATE INDEX IF NOT EXISTS agent_rivalry_bias_role ON agent_rivalry_bias(role, open);
`
