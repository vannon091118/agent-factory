// Tabellen, Indizes und der eindeutige Release-Index. Wortgleich aus db.mjs
// verschoben: Reihenfolge und Spalten sind Vertrag, hier wird nichts sortiert.

export function applySchema(db) {
// Eine Transaktion statt eines Commits pro DDL: auf Windows kostet jeder
// FULL-Sync spuerbar Zeit, und ein halb angelegtes Schema ist kein gueltiger
// Zwischenzustand. CREATE INDEX IF NOT EXISTS bleibt idempotent.
db.exec('BEGIN')
try {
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
    -- Stabile Runtime-Identitaet. Die Rolle ist ein Profil, das Modell nur
    -- die aktuelle Ausfuehrungsbindung. Ein Modellwechsel darf diese Zeile
    -- nicht ersetzen.
    agent_key TEXT,
    team TEXT NOT NULL DEFAULT 'project',
    role TEXT NOT NULL,
    owner TEXT NOT NULL,
    state TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT,
    retired_at TEXT,
    jobs INTEGER NOT NULL DEFAULT 0,
    tokens INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS agents_role ON agents(role, state);
  -- agent_key/team indices werden in migrate.mjs nach den additiven Spalten
  -- angelegt. Auf einer Bestands-DB existieren sie hier noch nicht.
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
    -- Control-Plane: Auftrag, Revision und Scheduler-Zustand gehoeren an den
    -- Job, nicht in den Prompt. Diese Spalten lagen vorher nur als
    -- ensureColumn in migrate.mjs — zwei Schemawahrheiten, jetzt eine.
    parent_id TEXT,
    session_id TEXT,
    workspace TEXT,
    approvals TEXT NOT NULL DEFAULT '[]',
    cancel_requested INTEGER NOT NULL DEFAULT 0,
    mission_id TEXT,
    revision INTEGER,
    trigger TEXT,
    acceptance TEXT,
    expected_result TEXT,
    priority INTEGER NOT NULL DEFAULT 0,
    depends_on TEXT NOT NULL DEFAULT '[]',
    batch_id TEXT,
    lease_until INTEGER,
    state_version INTEGER NOT NULL DEFAULT 1,
    dedupe_key TEXT,
    -- Persistierte Invalidierung: wurde diese Arbeit durch eine Scope-Revision
    -- ersetzt? Abgeleitetes stale reicht dafuer nicht, es verschwindet, wenn
    -- die Mission-Revision zurueckfaellt oder der Prozess neu startet.
    superseded_by INTEGER,
    superseded_at TEXT,
    job_kind TEXT NOT NULL DEFAULT 'work',
    -- Harte Bindung fuer Systemauftraege der Legacy-Agenten. Nur die Runtime
    -- darf solche Jobs erzeugen; der Zielkey wird vor dem Lauf validiert.
    target_agent_key TEXT,
    source_job_id TEXT,
    -- Gebundene Gilden-Identitaet (Persona). Leer = Altbestand; die Gilde
    -- ordnet solche Jobs der ersten Sitzreihe des Modells zu.
    guild_identity_id TEXT,
    activated_skills TEXT NOT NULL DEFAULT '[]',
    skill_outjob INTEGER NOT NULL DEFAULT 0,
    -- Gemessene Reasoning-Stufe des tatsaechlichen Modellaufrufs. Leer heisst
    -- unbekannt/nicht unterstuetzt, nicht "kein Denken".
    reasoning_effort TEXT,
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
    -- Die Klasse entscheidet, ob der Nutzer gefragt wird. Sie ist Zustand,
    -- kein Prompt-Hinweis, und muss einen Neustart ueberleben.
    kind TEXT NOT NULL DEFAULT 'info',
    dedupe_key TEXT,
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
    skill_outjob INTEGER NOT NULL DEFAULT 0,
    -- 0 = Kontextkompression aus, 1 = an. Der Status wird vor jedem
    -- Modellwechsel gelesen; ein Job darf die Entscheidung nicht raten.
    compress_enabled INTEGER NOT NULL DEFAULT 1,
    compress_budget_bytes INTEGER NOT NULL DEFAULT 0,
    -- Archiv ist ein zeitlich begrenzter Zustand, kein zweiter Projektordner.
    -- purge_after ist die einzige Loeschfrist; sie wird beim Archivieren aus
    -- ARCHIVE_RETENTION_DAYS berechnet und ueberlebt jeden Neustart.
    archived_at TEXT,
    purge_after TEXT,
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
    source TEXT,
    trust REAL,
    revision INTEGER,
    -- Verdraengung ist ein Zustand, kein Loeschen: die Notiz bleibt lesbar,
    -- zaehlt aber nicht mehr ins Budget und nicht in den Digest.
    archived_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS session_notes_session ON session_notes(session_id, weight, created_at);
  -- Der Direktkanal ist Gespraechsverlauf, nicht Session-Notiz. Er gehoert
  -- genau einer Session und wird beim Loeschen mit ihr entfernt.
  CREATE TABLE IF NOT EXISTS session_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    body TEXT NOT NULL,
    meta TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS session_messages_session ON session_messages(session_id, created_at);
  -- Jede Verdichtung ist Buchhaltung, kein fluechtiger Log: Level, Methode,
  -- Budget, Vorher/Nachher und das verdichtete Ergebnis bleiben an der Session.
  CREATE TABLE IF NOT EXISTS context_compressions (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    job_id TEXT,
    agent_id TEXT,
    level TEXT NOT NULL,
    method TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT '',
    status INTEGER NOT NULL DEFAULT 1,
    before_bytes INTEGER NOT NULL DEFAULT 0,
    after_bytes INTEGER NOT NULL DEFAULT 0,
    saved_bytes INTEGER NOT NULL DEFAULT 0,
    detail TEXT NOT NULL DEFAULT '{}',
    result TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS context_compressions_session ON context_compressions(session_id, level, created_at);
  CREATE INDEX IF NOT EXISTS context_compressions_job ON context_compressions(job_id, created_at);
  -- Ein abgeschlossener oder abgebrochener Lauf erweitert den Projektbericht.
  -- Die HTML-Sektion liegt in SQLite und wird mit der Session geloescht.
  CREATE TABLE IF NOT EXISTS session_reports (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    job_id TEXT,
    seq INTEGER NOT NULL DEFAULT 1,
    title TEXT NOT NULL,
    html TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS session_reports_session ON session_reports(session_id, seq);
  -- Freigaben sind persistiert, weil eine Zustimmung den Prozess und den Job
  -- ueberleben muss. command_key ist der sichtbare Geltungsbereich, nicht
  -- eine Behauptung des Modells.
  CREATE TABLE IF NOT EXISTS permission_requests (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    job_id TEXT,
    workspace TEXT NOT NULL DEFAULT '',
    tool TEXT NOT NULL,
    action TEXT NOT NULL,
    command TEXT NOT NULL DEFAULT '',
    command_key TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    decision TEXT,
    decided_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS permission_requests_status ON permission_requests(status, created_at);
  CREATE TABLE IF NOT EXISTS tool_grants (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    workspace TEXT NOT NULL DEFAULT '',
    tool TEXT NOT NULL,
    command_key TEXT NOT NULL DEFAULT '',
    command_exact TEXT,
    scope TEXT NOT NULL,
    uses INTEGER NOT NULL DEFAULT 0,
    max_uses INTEGER,
    created_at TEXT NOT NULL,
    expires_at TEXT
  );
  CREATE INDEX IF NOT EXISTS tool_grants_lookup ON tool_grants(session_id, tool, command_key, scope);
  -- Eine Contract-Anpassung ist ein Antrag mit Impact, keine stille Mutation.
  CREATE TABLE IF NOT EXISTS contract_requests (
    id TEXT PRIMARY KEY,
    mission_id TEXT,
    session_id TEXT,
    job_id TEXT,
    reason TEXT NOT NULL,
    scope TEXT NOT NULL DEFAULT '',
    acceptance TEXT NOT NULL DEFAULT '',
    impact TEXT NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending',
    decision TEXT,
    decided_at TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS contract_requests_status ON contract_requests(status, created_at);
  CREATE TABLE IF NOT EXISTS routing (
    key_id TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS events (
    seq INTEGER PRIMARY KEY AUTOINCREMENT,
    at TEXT NOT NULL,
    type TEXT NOT NULL,
    data TEXT NOT NULL,
    -- Outbox-Zustand: ohne diese Spalten ist events ein Audit-Log, keine
    -- zustellbare Queue. status='new' ist die einzige Startwahrheit.
    status TEXT NOT NULL DEFAULT 'new',
    attempts INTEGER NOT NULL DEFAULT 0,
    next_at INTEGER,
    handler TEXT,
    dedupe_key TEXT,
    correlation_id TEXT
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
    -- Der Plan-Schritt, der diese Stufe ausgeloest hat. advance adressiert
    -- die Stufe ueber stage + diesen Schritt, nicht ueber den Array-Index:
    -- ein Replan mit anderer Zeilenzahl darf nicht auf den falschen Job zeigen.
    stage_step_id TEXT,
    scope TEXT NOT NULL DEFAULT '',
    acceptance TEXT NOT NULL DEFAULT '',
    -- Proportionalitaet des Auftrags: small/standard/deep. Die Runtime nutzt
    -- sie als Prompt-Hinweis; die Stufenwahrheit bleibt der Plan.
    work_shape TEXT NOT NULL DEFAULT 'standard',
    -- Rechte-Preflight des Laufs als JSON (erlaubt/gesperrt/offen). Der Wert
    -- entsteht vor Stufe 1 und ist danach ein Fakt des Auftrags, keine Frage.
    rights TEXT NOT NULL DEFAULT '',
    revision INTEGER NOT NULL DEFAULT 1,
    stall_at TEXT,
    replan_pending INTEGER NOT NULL DEFAULT 0,
    -- Release-Versuche ueberleben den Prozess. Ein Neustart darf denselben
    -- fehlschlagenden Snapshot nicht wieder bei null beginnen lassen.
    release_attempts INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  -- Rechte je Werkzeug und Pfadbereich. Eine Freigabe wird hier zur
  -- Erlaubnis, eine Ablehnung zur Sperre; beides ist widerrufbar. Die Zeilen
  -- sind die Wahrheit, missions.rights ist der daraus gerenderte Prompt.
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
  CREATE TABLE IF NOT EXISTS mission_stages (
    mission_id TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    state TEXT NOT NULL,
    job_id TEXT,
    step_id TEXT,
    error TEXT,
    report TEXT NOT NULL DEFAULT '',
    started_at TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (mission_id, stage)
  );
  CREATE INDEX IF NOT EXISTS missions_state ON missions(state, updated_at);
  -- Der Fragenkatalog ist ein Entwurf, bis der Nutzer ihn freigibt. Die
  -- JSON-Zeile bleibt die Wahrheit; die Spalten sind nur Adresse und Status.
  CREATE TABLE IF NOT EXISTS question_catalogs (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    goal TEXT NOT NULL,
    context TEXT NOT NULL DEFAULT '',
    workspace TEXT NOT NULL DEFAULT '',
    catalog_json TEXT NOT NULL,
    status TEXT NOT NULL,
    mission_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS question_catalogs_session ON question_catalogs(session_id, created_at);
  -- Ein Battle ist ein persistierter Entwurf, kein Job-Ergebnis. Ohne
  -- Freigabe bleibt der Folgejob zu; die Zeile ueberlebt einen Neustart.
  CREATE TABLE IF NOT EXISTS battles (
    id TEXT PRIMARY KEY,
    mission_id TEXT,
    session_id TEXT,
    catalog_id TEXT NOT NULL,
    job_id TEXT,
    status TEXT NOT NULL,
    battle_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS battles_mission ON battles(mission_id, created_at);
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

  -- Erwartungsplan: Schritte sind Daten, kein Prosa-Job-Result. Eine Revision
  -- ist unveraenderlich; eine Aenderung erzeugt eine neue Zeile, keine
  -- Ueberschreibung.
  CREATE TABLE IF NOT EXISTS mission_steps (
    id TEXT PRIMARY KEY,
    mission_id TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL,
    ordinal INTEGER NOT NULL,
    title TEXT NOT NULL,
    purpose TEXT NOT NULL DEFAULT '',
    depends_on TEXT NOT NULL DEFAULT '[]',
    expected_result TEXT NOT NULL DEFAULT '',
    acceptance TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT 'pending',
    job_id TEXT,
    -- Persistierte Stufe des Schritts. Vorher wurde sie aus dem ID-Praefix
    -- geraten; nach einem Replan mit anderer Zeilenzahl war das die falsche
    -- Wahrheit. Die Spalte ist die Wahrheit, das Praefix nur die Herkunft.
    stage_kind TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS mission_steps_order ON mission_steps(mission_id, revision, ordinal);
  CREATE TABLE IF NOT EXISTS mission_revisions (
    mission_id TEXT NOT NULL REFERENCES missions(id) ON DELETE CASCADE,
    revision INTEGER NOT NULL,
    scope TEXT NOT NULL DEFAULT '',
    acceptance TEXT NOT NULL DEFAULT '',
    plan_json TEXT NOT NULL DEFAULT '[]',
    author TEXT NOT NULL DEFAULT 'user',
    created_at TEXT NOT NULL,
    PRIMARY KEY (mission_id, revision)
  );
  -- Eskalation ist ein Fall, kein Kommentar. Ohne Owner und naechste Aktion
  -- ist eine Blockade nur ein Zustand, den niemand bearbeitet.
  CREATE TABLE IF NOT EXISTS escalations (
    id TEXT PRIMARY KEY,
    mission_id TEXT,
    job_id TEXT,
    cause TEXT NOT NULL,
    evidence TEXT NOT NULL DEFAULT '',
    severity TEXT NOT NULL DEFAULT 'normal',
    owner TEXT NOT NULL,
    next_action TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL,
    resolved_at TEXT
  );
  CREATE INDEX IF NOT EXISTS escalations_open ON escalations(state, created_at);
  -- Ein Batch ist eine adressierbare Einheit, damit "laufenden Batch
  -- ergaenzen" kein Wunsch bleibt. Gruppen sind keine zweite Queue.
  CREATE TABLE IF NOT EXISTS batches (
    id TEXT PRIMARY KEY,
    mission_id TEXT,
    revision INTEGER,
    state TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL
  );
  -- Genau ein Schreiber pro Workspace. Der Lock ist eine Lease, kein
  -- Prozessmutex: ein toter Halter laeuft ab, statt den Workspace zu sperren.
  CREATE TABLE IF NOT EXISTS workspace_locks (
    workspace TEXT PRIMARY KEY,
    job_id TEXT NOT NULL,
    lease_until INTEGER NOT NULL
  );
  -- Jede Reparatur mit Ursache, Aktion und Ergebnis. Ein Recovery-Lauf ohne
  -- Protokoll ist ein Neustart mit Selbstvertrauen.
  CREATE TABLE IF NOT EXISTS recoveries (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    ref_id TEXT,
    cause TEXT NOT NULL,
    action TEXT NOT NULL,
    result TEXT NOT NULL,
    at TEXT NOT NULL
  );
  -- Append-only Progressions-Ledger. source_key macht den Replay-Sync idempotent.
  CREATE TABLE IF NOT EXISTS progression_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_key TEXT NOT NULL UNIQUE,
    event_id INTEGER,
    agent_id TEXT,
    role TEXT NOT NULL,
    category TEXT NOT NULL,
    xp_delta INTEGER NOT NULL DEFAULT 0,
    outcome TEXT NOT NULL,
    reason TEXT NOT NULL,
    ref_id TEXT,
    meta TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS progression_role ON progression_ledger(role, created_at);
  CREATE INDEX IF NOT EXISTS progression_agent ON progression_ledger(agent_id, created_at);
  CREATE INDEX IF NOT EXISTS progression_event ON progression_ledger(event_id);
  -- Skill-Pools, Lernimpulse & Secret-Power-Fusionen je Agenten-Instanz.
  CREATE TABLE IF NOT EXISTS agent_skills (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL,
    role TEXT NOT NULL,
    skill_key TEXT NOT NULL,
    name TEXT NOT NULL,
    short_label TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT '◆',
    domain TEXT NOT NULL,
    origin_work TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    xp INTEGER NOT NULL DEFAULT 0,
    next_xp INTEGER NOT NULL DEFAULT 30,
    is_secret_power INTEGER NOT NULL DEFAULT 0,
    power_value INTEGER NOT NULL DEFAULT 10,
    fused_from TEXT NOT NULL DEFAULT '[]',
    slot_index INTEGER NOT NULL DEFAULT 0,
    triggers TEXT NOT NULL DEFAULT '[]',
    directive TEXT NOT NULL DEFAULT '',
    animation_spec TEXT NOT NULL DEFAULT '{}',
    crafted_by TEXT NOT NULL DEFAULT 'system',
    source_outjob_id TEXT,
    last_activated_at TEXT,
    activation_count INTEGER NOT NULL DEFAULT 0,
    impact_weight REAL NOT NULL DEFAULT 1.0,
    utility_score REAL NOT NULL DEFAULT 0.5,
    avg_quality REAL NOT NULL DEFAULT 0.5,
    avg_efficiency REAL NOT NULL DEFAULT 0.5,
    eval_samples INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(agent_id, skill_key)
  );
  CREATE INDEX IF NOT EXISTS agent_skills_agent ON agent_skills(agent_id, slot_index);
  CREATE INDEX IF NOT EXISTS agent_skills_role ON agent_skills(role, updated_at);

  CREATE TABLE IF NOT EXISTS skill_activations (
    id TEXT PRIMARY KEY,
    job_id TEXT NOT NULL,
    agent_id TEXT NOT NULL,
    role TEXT NOT NULL,
    skill_id TEXT NOT NULL,
    skill_key TEXT NOT NULL,
    skill_name TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    is_secret_power INTEGER NOT NULL DEFAULT 0,
    animation_spec TEXT NOT NULL DEFAULT '{}',
    match_reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    UNIQUE(job_id, skill_id)
  );
  CREATE INDEX IF NOT EXISTS skill_activations_job ON skill_activations(job_id);
  CREATE INDEX IF NOT EXISTS skill_activations_agent ON skill_activations(agent_id, created_at);
  CREATE INDEX IF NOT EXISTS skill_activations_created ON skill_activations(created_at);

  CREATE TABLE IF NOT EXISTS agent_skill_prefs (
    agent_id TEXT PRIMARY KEY,
    auto_fuse INTEGER NOT NULL DEFAULT 0,
    max_slots INTEGER NOT NULL DEFAULT 4,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS skill_impulses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_key TEXT NOT NULL UNIQUE,
    event_id INTEGER,
    job_id TEXT,
    mission_id TEXT,
    agent_id TEXT,
    role TEXT NOT NULL,
    domain TEXT NOT NULL,
    difficulty INTEGER NOT NULL DEFAULT 1,
    xp_gain INTEGER NOT NULL DEFAULT 0,
    skill_key TEXT NOT NULL,
    skill_name TEXT NOT NULL,
    action TEXT NOT NULL,
    prev_level INTEGER NOT NULL DEFAULT 1,
    new_level INTEGER NOT NULL DEFAULT 1,
    is_secret_power INTEGER NOT NULL DEFAULT 0,
    summary TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS skill_impulses_agent ON skill_impulses(agent_id, created_at);
  CREATE INDEX IF NOT EXISTS skill_impulses_job ON skill_impulses(job_id);
  CREATE INDEX IF NOT EXISTS skill_impulses_role ON skill_impulses(role, created_at);

  -- Terminale Arbeit wird getrennt von XP bewertet. job_id ist der Replay-Schluessel.
  CREATE TABLE IF NOT EXISTS agent_work_telemetry (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id TEXT NOT NULL UNIQUE,
    agent_id TEXT NOT NULL,
    role TEXT NOT NULL,
    -- Spezialisierung ist die fachliche Achse (Design/Engine/QA/...), nicht
    -- die breite task_domain. Sie wird aus Auftrag und Rolle abgeleitet und
    -- bleibt fuer die UI und die spaetere Skill-Auswahl lesbar.
    specialization TEXT NOT NULL DEFAULT '',
    task_domain TEXT NOT NULL DEFAULT '',
    skillset_key TEXT NOT NULL DEFAULT '',
    skill_ids TEXT NOT NULL DEFAULT '[]',
    quality_score REAL NOT NULL DEFAULT 0.5,
    efficiency_score REAL NOT NULL DEFAULT 0.5,
    composite_score REAL NOT NULL DEFAULT 0.5,
    xp_delta INTEGER NOT NULL DEFAULT 0,
    tokens INTEGER NOT NULL DEFAULT 0,
    duration_ms INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS agent_work_telemetry_agent ON agent_work_telemetry(agent_id, created_at);
  CREATE INDEX IF NOT EXISTS agent_work_telemetry_role ON agent_work_telemetry(role, created_at);

  -- Historische Skill-Sets: nur Kombinationen mit realen Aktivierungen werden bewertet.
  CREATE TABLE IF NOT EXISTS skill_combo_stats (
    agent_id TEXT NOT NULL,
    role TEXT NOT NULL,
    combo_key TEXT NOT NULL,
    skill_names TEXT NOT NULL DEFAULT '[]',
    samples INTEGER NOT NULL DEFAULT 0,
    avg_quality REAL NOT NULL DEFAULT 0.5,
    avg_efficiency REAL NOT NULL DEFAULT 0.5,
    avg_composite REAL NOT NULL DEFAULT 0.5,
    avg_xp_delta REAL NOT NULL DEFAULT 0,
    combo_weight REAL NOT NULL DEFAULT 1.0,
    last_job_id TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (agent_id, combo_key)
  );
  CREATE INDEX IF NOT EXISTS skill_combo_stats_weight ON skill_combo_stats(agent_id, combo_weight DESC);

  -- GitHub-Konnektor: genau eine Verbindung, kurzlebige OAuth-States und die
  -- verbundenen Repositories. Der Token liegt nur hier, nie im Trace.
  CREATE TABLE IF NOT EXISTS github_connection (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    login TEXT NOT NULL,
    token TEXT NOT NULL,
    scopes TEXT NOT NULL DEFAULT '',
    connected_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS github_oauth_states (
    state TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS github_repos (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL UNIQUE,
    default_branch TEXT NOT NULL,
    local_path TEXT NOT NULL,
    -- Opt-in: nur dieses Repository darf die Git-QA-Pipeline automatisch
    -- ausfuehren. Die Verbindung allein ist keine Erlaubnis fuer Pushes.
    factory_trusted INTEGER NOT NULL DEFAULT 0,
    connected_at TEXT NOT NULL
  );
  -- Eine QA-Runde ist ein Plan plus Ausfuehrungszustand. Der Plan wird vor
  -- jedem Push gespeichert; ein Neustart verliert keine Branch-Reihenfolge.
  CREATE TABLE IF NOT EXISTS github_integration_runs (
    id TEXT PRIMARY KEY,
    repo_id TEXT NOT NULL,
    base_branch TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'planned',
    max_parallel INTEGER NOT NULL DEFAULT 3,
    plan TEXT NOT NULL DEFAULT '{}',
    -- Modellgestuetzte Pruefung vor Stufe 3. Leer = noch nicht geprueft;
    -- ein Plan ohne diese Zeile darf nicht automatisch pushen.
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
  -- Persona-Schicht ueber Projektrollen. Die Persona ist die erzaehlte
  -- Identitaet; die Rolle bleibt das Rollenprofil. Die blosse Existenz einer
  -- Persona vergibt keine Arbeit: Arbeit braucht eine Zeile in
  -- persona_work_permits und eine Agentenbindung.
  CREATE TABLE IF NOT EXISTS personas (
    id TEXT PRIMARY KEY,
    role TEXT NOT NULL,
    name TEXT NOT NULL,
    asset_id TEXT NOT NULL,
    accent TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    agent_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS personas_asset ON personas(asset_id);
  CREATE INDEX IF NOT EXISTS personas_role ON personas(role, active);
  CREATE UNIQUE INDEX IF NOT EXISTS personas_agent ON personas(agent_id) WHERE agent_id IS NOT NULL;
  -- Die Arbeitserlaubnis ist ein eigener, widerrufbarer Datensatz. Ein Cast-
  -- Eintrag oder ein Asset ist keine Erlaubnis; ohne diese Zeile bleibt die
  -- Persona auf der Bank.
  CREATE TABLE IF NOT EXISTS persona_work_permits (
    persona_id TEXT NOT NULL,
    role TEXT NOT NULL,
    granted_by TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT '',
    granted_at TEXT NOT NULL,
    revoked_at TEXT,
    expires_at TEXT,
    PRIMARY KEY (persona_id, role)
  );
  CREATE INDEX IF NOT EXISTS persona_work_permits_live ON persona_work_permits(revoked_at, expires_at);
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
  -- Forum-Chronik: jeder Post haengt an genau einem Ereignis. event_seq ist
  -- unique, damit ein Ereignis hoechstens einen Post ergibt; fact_key ist
  -- unique, damit derselbe Fakt aus einem zweiten Ereignis keinen zweiten Post
  -- ergibt. Kein Post ohne Ereignisbezug.
  CREATE TABLE IF NOT EXISTS forum_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_key TEXT NOT NULL UNIQUE,
    event_seq INTEGER NOT NULL UNIQUE,
    fact_key TEXT NOT NULL UNIQUE,
    event_type TEXT NOT NULL,
    kind TEXT NOT NULL,
    actor_id TEXT NOT NULL,
    actor_kind TEXT NOT NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    tone TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL,
    job_id TEXT,
    mission_id TEXT,
    stage TEXT,
    rival_id TEXT,
    occurred_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    meta TEXT NOT NULL DEFAULT '{}'
  );
  CREATE INDEX IF NOT EXISTS forum_posts_order ON forum_posts(occurred_at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS forum_posts_actor ON forum_posts(actor_id, occurred_at DESC);

  -- Kein Orphan-Skill: ein Skill ohne Agent ist kein Lernen, sondern eine
  -- Zeile ohne Besitzer. Der Guard sitzt in der DB, damit auch ein direkter
  -- Insert ihn nicht umgehen kann. Beim Entfernen eines Agenten gehen seine
  -- Lernartefakte mit; die Persona bleibt, verliert aber die Bindung.
  CREATE TRIGGER IF NOT EXISTS agent_skills_require_agent
  BEFORE INSERT ON agent_skills
  FOR EACH ROW
  WHEN NOT EXISTS (SELECT 1 FROM agents WHERE id = NEW.agent_id)
  BEGIN
    SELECT RAISE(ABORT, 'agent_skills: agent_id unbekannt');
  END;
  CREATE TRIGGER IF NOT EXISTS agents_delete_skills
  AFTER DELETE ON agents
  FOR EACH ROW
  BEGIN
    DELETE FROM agent_skills WHERE agent_id = OLD.id;
    DELETE FROM skill_impulses WHERE agent_id = OLD.id;
    UPDATE personas SET agent_id = NULL, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE agent_id = OLD.id;
  END;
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
db.exec('COMMIT')
} catch (error) {
  try { db.exec('ROLLBACK') } catch {}
  throw error
}
}
