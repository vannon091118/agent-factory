// Sessions sind der persistente Rahmen fuer einen Schwarmlauf: Projekt, Name,
// gewichtete Notizen und ein hartes Byte-Budget. Der Prompt bekommt nur den
// Digest innerhalb dieses Budgets; die Notizen selbst bleiben in SQLite.
import { all, get, run, tx } from './db.mjs'
import { config, newId, nowIso } from './store.mjs'
import { getWorkspace } from './workspaces.mjs'
import { capabilityInputBytes } from './model-capabilities.mjs'
import { noteScore } from './weighting.mjs'

const DEFAULT_BUDGET = 64000
const MAX_NOTE_BYTES = 1600
const MAX_DIGEST_BYTES = 32000

const statusWeight = (status) => {
  if (status === 'complete') return 1
  if (status === 'complete_with_warnings') return 0.8
  if (status === 'partial') return 0.55
  if (status === 'blocked') return 0.4
  return 0.2
}

function normalizeBudget(value) {
  const requested = Number(value ?? config.sessionBudgetBytes ?? DEFAULT_BUDGET)
  return Math.max(512, Math.min(256000, Number.isFinite(requested) ? requested : DEFAULT_BUDGET))
}

function sessionFromRow(row) {
  if (!row) return null
  const notes = get(
    'SELECT COUNT(*) AS n, COALESCE(SUM(bytes), 0) AS bytes FROM session_notes WHERE session_id = ? AND archived_at IS NULL',
    row.id,
  )
  const jobs = get("SELECT COUNT(*) AS n FROM jobs WHERE session_id = ? AND COALESCE(job_kind, 'work') != 'skill_outjob'", row.id)
  return {
    id: row.id,
    name: row.name,
    project: row.project,
    workspace: row.workspace || '',
    state: row.state,
    budgetBytes: Number(row.budget_bytes),
    skillOutjob: Number(row.skill_outjob || 0) === 1,
    bytes: Number(notes?.bytes || 0),
    notes: Number(notes?.n || 0),
    jobs: Number(jobs?.n || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// Eine Session ist die einzige Bindung. Job-API und Orchestrator benutzen
// dieselbe Regel; ein leerer Session-Workspace ist /project und darf nicht
// nachtraeglich per Job-Request auf einen anderen Workspace zeigen.
export function boundWorkspace(session, requested = '') {
  const bound = session?.workspace || ''
  const wanted = String(requested || '').trim()
  if (wanted && wanted !== bound) {
    throw Object.assign(
      new Error(`Workspace ${wanted} widerspricht der Session-Bindung ${bound || '/project'}`),
      { code: 'bad_request' },
    )
  }
  return bound
}

export function createSession({ name, project = '', workspace = '', budgetBytes = null, skillOutjob = false } = {}) {
  const cleanName = String(name || '').trim()
  if (!cleanName || cleanName.length > 80) {
    throw Object.assign(new Error('Session-Name: 1-80 Zeichen'), { code: 'bad_request' })
  }
  const cleanProject = String(project || '').trim().slice(0, 240)
  // Der Request liefert nur einen Namen. Der Pfad kommt aus der Registry,
  // nicht aus dem Body; damit ist ein Pfad-Escape hier strukturell unmoeglich.
  const bound = workspace ? getWorkspace(workspace) : null
  const cleanWorkspace = bound?.id || ''
  const id = newId('session')
  const at = nowIso()
  run(
    'INSERT INTO sessions(id, name, project, workspace, state, budget_bytes, skill_outjob, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    cleanName,
    cleanProject,
    cleanWorkspace,
    'active',
    normalizeBudget(budgetBytes),
    skillOutjob ? 1 : 0,
    at,
    at,
  )
  return sessionFromRow(get('SELECT * FROM sessions WHERE id = ?', id))
}

export function listSessions() {
  return all('SELECT * FROM sessions ORDER BY updated_at DESC, rowid DESC').map(sessionFromRow)
}

export function getSession(id) {
  return sessionFromRow(get('SELECT * FROM sessions WHERE id = ?', id))
}

export function closeSession(id) {
  const row = get('SELECT * FROM sessions WHERE id = ?', id)
  if (!row) throw Object.assign(new Error('Session unbekannt'), { code: 'not_found' })
  run('UPDATE sessions SET state = ?, updated_at = ? WHERE id = ?', 'closed', nowIso(), id)
  return getSession(id)
}

// Ein Digest ist absichtlich kleiner als das Session-Budget: er wird bei jedem
// Job in den Prompt gelegt, waehrend die Notizen persistent weiterwachsen.
export function sessionDigest(id, limitBytes = MAX_DIGEST_BYTES) {
  const row = get('SELECT * FROM sessions WHERE id = ?', id)
  if (!row) return { text: '', bytes: 0, budget: 0, dropped: 0, notes: 0, missing: true }
  const limit = Math.max(256, Math.min(
    Number(row.budget_bytes) || DEFAULT_BUDGET,
    Number(limitBytes) || MAX_DIGEST_BYTES,
    MAX_DIGEST_BYTES,
  ))
  let header = `SESSION ${row.name}${row.project ? ` · ${row.project}` : ''}${row.workspace ? ` · WORKSPACE ${row.workspace}` : ''} · Budget ${limit} B`
  // Reserve fuer den Drop-Marker: ein Header, der das Budget allein fuellt,
  // wuerde den Marker still verdraengen — dann fehlt die Zahl, die den
  // Verlust erklaert. Lieber ein kuerzerer Header als ein unsichtbarer Verlust.
  const markerReserve = 140
  if (Buffer.byteLength(header, 'utf8') > limit - markerReserve) {
    header = Buffer.from(header, 'utf8')
      .subarray(0, Math.max(0, limit - markerReserve - 1))
      .toString('utf8')
  }
  const parts = [header]
  let used = Buffer.byteLength(header, 'utf8')
  let dropped = 0
  let droppedHigh = 0
  let notes = 0
  // Der Status allein reicht nicht: eine alte, tragende Entscheidung darf
  // nicht gegen eine neue Notiz mit gleichem Gewicht verlieren, und ein
  // belegter Befund schlaegt eine unbelegte Behauptung. noteScore() ist die
  // eine Definition fuer diesen Rang (weighting.mjs).
  const now = Date.now()
  const ranked = all(
    `SELECT id, role, body, weight, created_at FROM session_notes
      WHERE session_id = ? AND archived_at IS NULL`,
    id,
  ).map((note) => {
    const created = Date.parse(note.created_at)
    return {
      ...note,
      score: noteScore({
        weight: note.weight,
        ageMs: Number.isFinite(created) ? now - created : 0,
        hasEvidence: / \| \S/.test(String(note.body || '')),
      }),
    }
  }).sort((a, b) => b.score - a.score || Number(b.weight) - Number(a.weight) || String(a.created_at).localeCompare(String(b.created_at)))
  const droppedNotes = []
  for (const note of ranked) {
    const line = `- [${note.role} w=${Number(note.weight).toFixed(2)}] ${note.body}`
    const bytes = Buffer.byteLength(line, 'utf8') + 1
    if (used + bytes > limit) {
      dropped += 1
      if (Number(note.weight) >= 0.8) droppedHigh += 1
      droppedNotes.push({ id: note.id, role: note.role, weight: Number(note.weight) })
      continue
    }
    parts.push(line)
    used += bytes
    notes += 1
  }
  // Ein verworfener Block ohne Kennung ist ein stiller Verlust. Der Marker
  // nennt Zahl und IDs und passt sich dem Budget an — die Zahl bleibt immer.
  if (dropped > 0) {
    const ids = droppedNotes.map((note) => note.id)
    const build = (list) => {
      const more = list.length < dropped ? `, +${dropped - list.length} weitere` : ''
      const suffix = list.length ? ` (ids: ${list.join(', ')}${more})` : ''
      return `[ausgelassen: ${dropped} Notiz(en)${suffix} — per read_session_note nachlesbar]`
    }
    let marker = build(ids)
    while (used + Buffer.byteLength(marker, 'utf8') + 1 > limit && ids.length > 0) {
      ids.pop()
      marker = build(ids)
    }
    parts.push(marker)
    used += Buffer.byteLength(marker, 'utf8') + 1
  }
  return {
    text: parts.join('\n'),
    bytes: used,
    budget: limit,
    dropped,
    droppedHigh,
    droppedIds: droppedNotes.map((note) => note.id),
    notes,
    missing: false,
  }
}

// Der Digest entsteht bei jedem Job, aber sein Verlust wurde nie
// protokolliert — contextLossRate hatte deshalb keine Datenquelle. Diese zwei
// Funktionen sind die eine Definition des Payloads, damit Aufrufer und Report
// nicht auseinanderlaufen.
export function digestTracePayload(digest = {}, { sessionId = null, jobId = null } = {}) {
  return {
    sessionId: sessionId || null,
    jobId: jobId || null,
    notes: Math.max(0, Number(digest.notes) || 0),
    dropped: Math.max(0, Number(digest.dropped) || 0),
    droppedHigh: Math.max(0, Number(digest.droppedHigh) || 0),
    droppedIds: Array.isArray(digest.droppedIds) ? digest.droppedIds.slice(0, 50) : [],
    bytes: Math.max(0, Number(digest.bytes) || 0),
    budget: Math.max(0, Number(digest.budget) || 0),
    missing: digest.missing === true,
  }
}

// Liest `events`-Zeilen (type = 'session.digest') und liefert nur die
// brauchbaren Digests. Kaputtes JSON oder fremde Payloads fliegen raus, statt
// die Kennzahl still zu verfaelschen.
export function parseDigestEvents(rows = []) {
  return (rows || []).map((row) => {
    const data = typeof row === 'string' ? row : row?.data
    if (typeof data !== 'string') return null
    try { return JSON.parse(data) } catch { return null }
  }).filter((entry) => entry
    && Number.isFinite(Number(entry.notes))
    && Number.isFinite(Number(entry.dropped)))
}

// Rebudgetierung ist ein echter Pfad, kein Test-Helfer: das Session-Budget
// wird auf das kleinere Modell-/Session-Limit gesetzt und die Notizen werden
// sofort verdraengt. Damit kann ein Fallback auf ein kleineres Modell den
// Digest nicht mit einem alten Riesenbudget weiterlaufen lassen.
export function rebudgetSession(id, { budgetBytes = null, modelContextWindow = null, modelCapability = null } = {}) {
  const row = get('SELECT * FROM sessions WHERE id = ?', id)
  if (!row) throw Object.assign(new Error('Session unbekannt'), { code: 'not_found' })
  const requested = Number(budgetBytes ?? row.budget_bytes)
  let budget = normalizeBudget(requested)
  // Der Registry-Pfad ist die regulaere Compression-Anbindung. Das alte
  // modelContextWindow bleibt fuer bestehende Aufrufer und Tests erhalten.
  const capabilityBytes = modelCapability ? capabilityInputBytes(modelCapability) : null
  if (capabilityBytes !== null) {
    budget = Math.min(budget, Math.max(512, capabilityBytes))
  } else if (modelContextWindow !== null && Number(modelContextWindow) > 0) {
    // Drei Bytes pro Token sind konservativ; der Session-Digest ist Text, keine
    // echte Tokenisierung. Das Modelllimit darf das Sessionlimit nur senken.
    budget = Math.min(budget, Math.max(512, Math.floor(Number(modelContextWindow) * 3)))
  }
  // Budget and pruning are one unit: a crash between the UPDATE and the
  // DELETE loop would otherwise leave a small budget with unpruned notes.
  tx(() => {
    run('UPDATE sessions SET budget_bytes = ?, updated_at = ? WHERE id = ?', budget, nowIso(), id)
    pruneSession(id)
  })
  return {
    session: getSession(id),
    digest: sessionDigest(id, budget),
    budget,
    requested,
    modelContextWindow: modelContextWindow === null ? null : Number(modelContextWindow),
    maxInputBytes: capabilityBytes,
  }
}

function pruneSession(id) {
  const row = get('SELECT budget_bytes FROM sessions WHERE id = ?', id)
  if (!row) return { archived: 0 }
  const budget = Number(row.budget_bytes) || DEFAULT_BUDGET
  const now = Date.now()
  const rows = all(
    `SELECT id, bytes, weight, created_at, body FROM session_notes
      WHERE session_id = ? AND archived_at IS NULL`,
    id,
  )
  let total = rows.reduce((sum, note) => sum + Number(note.bytes || 0), 0)
  // Verdraengt wird, wer den geringsten noteScore hat — nicht, wer zufaellig
  // das kleinste Gewicht traegt. Archiviert, nicht geloescht: die Notiz bleibt
  // per read_session_note nachlesbar, sonst waere der Drop-Marker eine Lüge.
  const ranked = rows.map((note) => {
    const created = Date.parse(note.created_at)
    return {
      ...note,
      score: noteScore({
        weight: note.weight,
        ageMs: Number.isFinite(created) ? now - created : 0,
        hasEvidence: / \| \S/.test(String(note.body || '')),
      }),
    }
  }).sort((a, b) => a.score - b.score || Number(a.weight) - Number(b.weight) || String(a.created_at).localeCompare(String(b.created_at)))
  let archived = 0
  for (const victim of ranked) {
    if (total <= budget) break
    run('UPDATE session_notes SET archived_at = ? WHERE id = ? AND archived_at IS NULL', nowIso(), victim.id)
    total -= Number(victim.bytes || 0)
    archived += 1
  }
  return { archived }
}

export function recordSessionNote({
  sessionId,
  jobId = null,
  role,
  contract = null,
  status = '',
  weight = null,
  source = null,
  trust = null,
  revision = null,
} = {}) {
  if (!sessionId || !get('SELECT 1 AS x FROM sessions WHERE id = ?', sessionId)) return null
  const evidence = Array.isArray(contract?.evidence)
    ? contract.evidence.slice(0, 3).map((entry) => {
        if (typeof entry === 'string') return entry
        if (entry?.path) return `${entry.path}${entry.line ? `:${entry.line}` : ''}`
        return ''
      }).filter(Boolean).join(', ')
    : ''
  const summary = String(contract?.summary || status || 'Lauf ohne Contract').slice(0, 900)
  const body = `${summary}${evidence ? ` | ${evidence}` : ''}`.slice(0, MAX_NOTE_BYTES)
  const hasExplicitWeight = weight !== null && weight !== undefined && weight !== ''
  const noteWeight = hasExplicitWeight && Number.isFinite(Number(weight))
    ? Math.max(0, Math.min(1, Number(weight)))
    : statusWeight(status)
  const id = newId('note')
  const at = nowIso()
  // Herkunft ist Zustand: eine Notiz ohne Quelle ist spaeter nicht mehr von
  // einer Behauptung zu unterscheiden. `revision` bindet sie an den Auftrag.
  const noteSource = String(source ?? role ?? 'agent').slice(0, 120)
  // `null` ist keine 0: Number(null) ist 0, und eine fehlende Angabe haette
  // jede Notiz als maximal unserioes gespeichert. Fehlt der Wert, gilt das
  // berechnete Notizgewicht.
  const noteTrust = trust === null || trust === undefined || trust === '' || !Number.isFinite(Number(trust))
    ? noteWeight
    : Math.max(0, Math.min(1, Number(trust)))
  const noteRevision = Number.isFinite(Number(revision ?? contract?.revision))
    ? Number(revision ?? contract?.revision)
    : null
  tx(() => {
    run(
      `INSERT INTO session_notes(id, session_id, job_id, role, body, weight, bytes,
         source, trust, revision, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      sessionId,
      jobId,
      String(role || 'agent'),
      body,
      noteWeight,
      Buffer.byteLength(body, 'utf8'),
      noteSource,
      noteTrust,
      noteRevision,
      at,
    )
    pruneSession(sessionId)
    run('UPDATE sessions SET updated_at = ? WHERE id = ?', at, sessionId)
  })
  return get('SELECT * FROM session_notes WHERE id = ?', id)
}

// Lesen nach dem Drop: die Notiz bleibt in SQLite, auch wenn sie aus dem
// Digest verdraengt wurde. Die Session-Pruefung ist Pflicht, sonst waere die
// ID ein Zugang zu fremdem Kontext.
export function readSessionNote(id, { sessionId = null } = {}) {
  const noteId = String(id || '')
  const row = noteId ? get('SELECT * FROM session_notes WHERE id = ?', noteId) : null
  if (!row || !sessionId || row.session_id !== String(sessionId)) {
    throw Object.assign(new Error('Notiz unbekannt oder fremde Session'), { code: 'not_found' })
  }
  return row
}

export function sessionCount() {
  return Number(get('SELECT COUNT(*) AS n FROM sessions')?.n || 0)
}
