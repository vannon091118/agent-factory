// Release-Gate: Wenn Mission/Schwarm fertig sind, wird ein diffbarer,
// persistenter Freigabevorschlag erzeugt. Erst ein expliziter Approve-Aufruf
// fuehrt Git aus. Danach laufen Destillation, gewichtetes Self-Improvement und
// Cleanup/Tree-Validierung parallel im Hintergrund — ohne Tests zu starten.
import path from 'node:path'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { all, get, run, tx } from './db.mjs'
import { config, ROOT, newId, nowIso } from './store.mjs'
import { trace } from './trace.mjs'
import { getSession, recordSessionNote } from './session-repo.mjs'
import {
  DEFAULT_RELEASE_CONFIG, RELEASE_TONES, commitMessageGuard, evidenceLine,
  assertCleanAttribution, isForbiddenReleasePath, normalizeReleaseActions, normalizeTone,
} from './domain/release.mjs'

const CONFIG_KEY = 'release_config'
const DIFF_LIMIT = 120000
// Obergrenze fuer den kompletten Snapshot (alle git-Aufrufe zusammen). Einzelne
// Timeouts pro Aufruf waren der Fehler: acht Aufrufe à 30 s blockieren den
// Event-Loop bis zu vier Minuten. Das Budget gilt fuer den ganzen Vorgang.
const SNAPSHOT_BUDGET_MS = 20000
const execFileAsync = promisify(execFile)
const TERMINAL = new Set(['complete', 'failed', 'blocked', 'retired', 'complete_with_errors'])

const bad = (message) => Object.assign(new Error(message), { code: 'bad_request' })
const blocked = (message) => Object.assign(new Error(message), { code: 'release_blocked' })

function jsonArray(value) {
  try {
    const parsed = JSON.parse(value || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

function jsonObject(value) {
  try {
    const parsed = JSON.parse(value || '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch { return {} }
}

function releaseFromRow(row) {
  if (!row) return null
  return {
    id: row.id,
    scopeType: row.scope_type,
    scopeId: row.scope_id,
    sessionId: row.session_id || null,
    missionId: row.mission_id || null,
    state: row.state,
    mode: row.mode,
    tone: row.tone,
    evidence: row.evidence || '',
    diff: row.diff || '',
    diffStat: row.diff_stat || '',
    jobCount: Number(row.job_count) || 0,
    fileCount: Number(row.file_count) || 0,
    branch: row.branch || null,
    remote: row.remote || null,
    base: row.base || null,
    headSha: row.head_sha || null,
    snapshotHash: row.snapshot_hash || null,
    diffTruncated: Boolean(row.diff_truncated),
    commitMessage: row.commit_message || null,
    commitSha: row.commit_sha || null,
    prUrl: row.pr_url || null,
    operations: jsonArray(row.operations).flat(),
    background: jsonObject(row.background),
    error: row.error || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at || null,
  }
}

export function releaseConfig() {
  let saved = {}
  try { saved = JSON.parse(get(`SELECT value FROM meta WHERE key = ?`, CONFIG_KEY)?.value || '{}') } catch {}
  const fileDefaults = config.release && typeof config.release === 'object' ? config.release : {}
  const merged = { ...DEFAULT_RELEASE_CONFIG, ...fileDefaults, ...saved }
  return {
    mode: merged.mode === 'autonomous' ? 'autonomous' : 'manual',
    tone: normalizeTone(merged.tone),
    remote: String(merged.remote || 'origin'),
    base: String(merged.base || 'main'),
    identityName: String(merged.identityName || DEFAULT_RELEASE_CONFIG.identityName),
    identityEmail: String(merged.identityEmail || DEFAULT_RELEASE_CONFIG.identityEmail),
    cleanupTmp: Boolean(merged.cleanupTmp),
    snapshotMs: Number(merged.snapshotMs) > 0 ? Number(merged.snapshotMs) : SNAPSHOT_BUDGET_MS,
  }
}

// Ein Budget statt eines Timeouts pro Aufruf: `left()` sagt, wie viel Zeit fuer
// den gesamten Snapshot noch da ist, `timeout()` bricht mit Grund ab, sobald
// nichts mehr uebrig ist. Kein stiller Kurz-Timeout, keine stumme Kuerzung.
function snapshotBudget(ms = snapshotBudgetMs()) {
  const deadline = Date.now() + ms
  return {
    ms,
    left: () => Math.max(0, deadline - Date.now()),
    timeout: (fallback = 30000) => {
      const left = Math.max(0, deadline - Date.now())
      if (left <= 0) throw blocked(`Release-Snapshot ueberschreitet das Budget von ${ms} ms`)
      return Math.max(1, Math.min(left, fallback))
    },
  }
}

function snapshotBudgetMs() {
  const fromEnv = Number(process.env.FACTORY_RELEASE_SNAPSHOT_MS)
  if (Number.isFinite(fromEnv) && fromEnv > 0) return Math.min(fromEnv, 120000)
  return releaseConfig().snapshotMs || SNAPSHOT_BUDGET_MS
}

export async function saveReleaseConfig(input = {}) {
  const current = releaseConfig()
  const next = {
    ...current,
    mode: input.mode === undefined ? current.mode : input.mode === 'autonomous' ? 'autonomous' : 'manual',
    tone: input.tone === undefined ? current.tone : normalizeTone(input.tone),
    remote: input.remote === undefined ? current.remote : String(input.remote || '').trim() || current.remote,
    base: input.base === undefined ? current.base : String(input.base || '').trim() || current.base,
    cleanupTmp: input.cleanupTmp === undefined ? current.cleanupTmp : Boolean(input.cleanupTmp),
  }
  run(
    `INSERT INTO meta(key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    CONFIG_KEY,
    JSON.stringify(next),
  )
  await trace('release.config', next)
  return next
}

function repositoryRoot() {
  return path.resolve(process.env.FACTORY_RELEASE_ROOT || ROOT)
}

// `git` ist absichtlich asynchron: `spawnSync` blockierte den Event-Loop, und
// damit HTTP, UI und Heartbeat, solange ein Snapshot lief. `execFile` gibt die
// Kontrolle zwischen den Aufrufen zurueck; das Zeitbudget kommt von aussen.
async function git(args, { allowFailure = false, timeoutMs = 30000 } = {}) {
  const root = repositoryRoot()
  if (!existsSync(root)) throw blocked(`Release-Repo existiert nicht: ${root}`)
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat' }
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd: root,
      env,
      encoding: 'utf8',
      timeout: Math.max(1, timeoutMs),
      windowsHide: true,
      maxBuffer: 32 * 1024 * 1024,
    })
    return {
      ok: true,
      status: 0,
      stdout: String(stdout || '').trim(),
      stderr: String(stderr || '').trim(),
      signal: null,
      timedOut: false,
    }
  } catch (error) {
    const timedOut = Boolean(error.killed) || error.code === 'ETIMEDOUT'
    const output = {
      ok: false,
      status: typeof error.code === 'number' ? error.code : null,
      stdout: String(error.stdout || '').trim(),
      stderr: String(error.stderr || '').trim(),
      signal: error.signal || null,
      timedOut,
    }
    if (timedOut) throw blocked(`git ${args.join(' ')}: Zeitbudget ueberschritten (${timeoutMs} ms)`)
    if (!output.ok && !allowFailure) {
      throw blocked(`git ${args.join(' ')}: ${output.stderr || output.stdout || error.message || 'Fehler'}`)
    }
    return output
  }
}

function parseStatus(text) {
  return String(text || '')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      // `git()` trimmt stdout; damit fehlt der ersten Zeile das fuehrende
      // Leerzeichen und ein festes `slice(3)` schneidet den Dateinamen ab
      // (` M app.txt` -> `pp.txt`). Die Regex trifft beide Formen.
      const match = line.match(/^(.{1,2})\s+(.+)$/)
      if (!match) return null
      const code = match[1]
      let file = match[2].trim()
      let from = null
      if (file.includes(' -> ')) {
        const parts = file.split(' -> ')
        from = parts.shift().trim().replace(/^"|"$/g, '')
        file = parts.pop().trim()
      }
      return { code, file: file.replace(/^"|"$/g, ''), from }
    })
    .filter(Boolean)
}

async function snapshot(budget = snapshotBudget()) {
  const root = await git(['rev-parse', '--show-toplevel'], { allowFailure: true, timeoutMs: budget.timeout() })
  if (!root.ok) return { repo: false, error: 'Kein Git-Repository' }
  const branchResult = await git(['rev-parse', '--abbrev-ref', 'HEAD'], { allowFailure: true, timeoutMs: budget.timeout() })
  const branch = branchResult.stdout || 'HEAD'
  const remote = releaseConfig().remote
  const remoteResult = await git(['remote', 'get-url', remote], { allowFailure: true, timeoutMs: budget.timeout() })
  if (!remoteResult.ok || !remoteResult.stdout) {
    return { repo: true, branch, remote, remoteUrl: null, error: `Remote ${remote} fehlt` }
  }
  const statusText = (await git(['status', '--porcelain=v1', '-uall'], { allowFailure: true, timeoutMs: budget.timeout() })).stdout
  const files = parseStatus(statusText)
  const unsafe = files.filter((entry) => isForbiddenReleasePath(entry.file))
  const untracked = files.filter((entry) => entry.code.includes('??'))
  const diff = (await git(['diff', '--no-color', '--unified=3', 'HEAD'], { allowFailure: true, timeoutMs: budget.timeout() })).stdout
  const stat = (await git(['diff', '--stat', 'HEAD'], { allowFailure: true, timeoutMs: budget.timeout() })).stdout
  // Neue Dateien sind oft der eigentliche Agentenbeitrag. Ihr Inhalt wird
  // begrenzt in den Diff aufgenommen, statt nur den Dateinamen zu zeigen.
  // Sequenziell statt Promise.all: das Budget soll den ganzen Vorgang deckeln,
  // nicht 20 parallele git-Prozesse auf einmal starten.
  const untrackedDiffs = []
  for (const entry of untracked.filter((item) => !isForbiddenReleasePath(item.file)).slice(0, 20)) {
    const shown = await git(['diff', '--no-color', '--no-index', '--', '/dev/null', entry.file], { allowFailure: true, timeoutMs: budget.timeout() })
    untrackedDiffs.push(shown.stdout || `?? ${entry.file}`)
  }
  const untrackedText = untrackedDiffs.length ? `\n\n${untrackedDiffs.join('\n')}` : ''
  const moreUntracked = untracked.length > 20
    ? `\n\nWeitere nicht angezeigte untracked Dateien (${untracked.length - 20}): ${untracked.slice(20).map((entry) => entry.file).join(', ')}`
    : ''
  // Geschuetzte Dateien (z. B. .env) duerfen nie im Freigabefenster landen.
  const fullDiff = unsafe.length ? '' : `${diff}${untrackedText}`.trim()
  const head = (await git(['rev-parse', 'HEAD'], { allowFailure: true, timeoutMs: budget.timeout() })).stdout || ''
  const clipped = fullDiff.length > DIFF_LIMIT
    ? `${fullDiff.slice(0, DIFF_LIMIT)}\n\n[... Diff gekuerzt, ${fullDiff.length} Zeichen]${moreUntracked}`
    : `${fullDiff}${moreUntracked}`
  return {
    repo: true,
    root: root.stdout,
    branch,
    remote,
    remoteUrl: remoteResult.stdout,
    head,
    snapshotHash: createHash('sha256')
      .update([head, branch, remote, remoteResult.stdout, statusText, fullDiff].join('\0'))
      .digest('hex'),
    base: releaseConfig().base,
    dirty: files.length > 0,
    files: files.length,
    paths: [...new Set(files.flatMap((entry) => [entry.from, entry.file]).filter(Boolean))],
    unsafe,
    diff: clipped,
    diffTruncated: fullDiff.length > DIFF_LIMIT || untracked.length > 20,
    diffStat: stat || (files.length ? `${files.length} Datei(en), keine Zeilenstatistik` : ''),
    untracked: untracked.map((entry) => entry.file),
    statusText,
    error: unsafe.length ? `Geschuetzte Pfade im Arbeitsbaum: ${unsafe.map((entry) => entry.file).join(', ')}` : null,
  }
}

function evidenceFromJobs(jobs, tone, fileCount = 0) {
  const done = jobs.filter((job) => job.state === 'complete' && (job.exit === null || Number(job.exit) === 0)).length
  const failed = jobs.filter((job) => ['failed', 'blocked', 'retired', 'complete_with_errors'].includes(job.state) || (job.exit !== null && Number(job.exit) !== 0)).length
  const proof = []
  for (const job of jobs) {
    let contract = null
    try { contract = JSON.parse(job.contract || 'null') } catch {}
    const evidence = Array.isArray(contract?.evidence) ? contract.evidence : []
    for (const entry of evidence) {
      if (typeof entry === 'string') proof.push(entry)
      else if (entry?.path) proof.push(`${entry.path}${entry.line ? `:${entry.line}` : ''}`)
      if (proof.length >= 2) break
    }
    if (proof.length >= 2) break
  }
  const summary = evidenceLine({
    jobCount: jobs.length,
    fileCount,
    evidence: proof.join(', ') || `${done} complete, ${failed} failed`,
    tone,
  })
  return { done, failed, proof, summary }
}

function releasePayload({ scopeType, scopeId, sessionId, missionId, snap, tone, mode, jobs }) {
  const evidence = evidenceFromJobs(jobs, tone, snap.files)
  return {
    id: newId('release'),
    scope_type: scopeType,
    scope_id: scopeId,
    session_id: sessionId || null,
    mission_id: missionId || null,
    state: 'ready',
    mode,
    tone,
    evidence: evidence.summary,
    diff: snap.diff || '',
    diff_stat: snap.diffStat || '',
    job_count: evidence.done,
    file_count: snap.files || 0,
    branch: snap.branch || null,
    remote: snap.remote || null,
    base: snap.base || null,
    head_sha: snap.head || null,
    snapshot_hash: snap.snapshotHash || null,
    diff_truncated: snap.diffTruncated ? 1 : 0,
    operations: JSON.stringify([]),
    background: JSON.stringify({ state: 'idle', trigger: null, distill: null, selfImprovement: null, cleanup: null }),
    error: snap.error || null,
    created_at: nowIso(),
    updated_at: nowIso(),
  }
}

function insertRelease(payload) {
  try {
    const result = run(
      `INSERT INTO releases(id, scope_type, scope_id, session_id, mission_id, state, mode, tone, evidence, diff, diff_stat,
         job_count, file_count, branch, remote, base, head_sha, snapshot_hash, diff_truncated, operations, background, error, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      payload.id, payload.scope_type, payload.scope_id, payload.session_id, payload.mission_id, payload.state, payload.mode,
      payload.tone, payload.evidence, payload.diff, payload.diff_stat, payload.job_count, payload.file_count, payload.branch,
      payload.remote, payload.base, payload.head_sha, payload.snapshot_hash, payload.diff_truncated, payload.operations, payload.background, payload.error, payload.created_at, payload.updated_at,
    )
    return Number(result?.changes || 0) > 0
  } catch (error) {
    // Der Snapshot laeuft ausserhalb der Transaktion und dauert Sekunden. Zwei
    // Heartbeats koennen deshalb beide "kein Release" gesehen haben; nur einer
    // gewinnt den Insert (UNIQUE(scope_type, scope_id)). Der Verlierer wirft
    // nicht, er liest den Gewinner.
    if (/UNIQUE constraint failed/i.test(String(error?.message || ''))) return false
    throw error
  }
}

function claimRelease(payload) {
  const inserted = insertRelease(payload)
  const release = inserted ? getRelease(payload.id) : releaseForScope(payload.scope_type, payload.scope_id)
  return { inserted, release }
}

function refreshRelease(existing, payload) {
  setRelease(existing.id, {
    state: payload.state,
    mode: payload.mode,
    tone: payload.tone,
    evidence: payload.evidence,
    diff: payload.diff,
    diff_stat: payload.diff_stat,
    job_count: payload.job_count,
    file_count: payload.file_count,
    branch: payload.branch,
    remote: payload.remote,
    base: payload.base,
    head_sha: payload.head_sha,
    snapshot_hash: payload.snapshot_hash,
    diff_truncated: payload.diff_truncated,
    error: payload.error,
    operations: JSON.stringify([]),
    background: payload.background,
    commit_sha: null,
    commit_message: null,
    pr_url: null,
    completed_at: null,
  })
  return getRelease(existing.id)
}

// Der Index der Push-Stufe wird aus der Stufenliste abgeleitet, nicht als 6
// geraten. Der Import ist dynamisch, weil mission.mjs dieses Modul statisch
// importiert; ein statischer Rueckimport waere ein Zyklus beim Laden.
async function pushStageIndex() {
  const { MISSION_STAGES } = await import('./mission.mjs')
  const index = MISSION_STAGES.findIndex((stage) => stage.id === 'push')
  return index >= 0 ? index : MISSION_STAGES.length - 1
}

// Nur ein laufender oder wartender Lauf darf in einen Release-Zustand wechseln.
// Alles andere (complete, blocked, failed) ist eine Entscheidung, die ein
// spaeter Marker nicht ueberschreiben darf.
const MARKER_SOURCE_STATES = new Set(['running', 'awaiting_release'])

// Marker im Release-Pfad laufen ausserhalb des missionLock. Zwischen Lesen des
// Stands und dem Schreiben kann ein resume oder eine Scope-Aenderung liegen;
// ein blindes UPDATE wuerde diesen Eingriff verschlucken. Deshalb derselbe
// Compare-and-Set wie in blockMission()/completeMission(): (state, updated_at)
// des gelesenen Stands oder gar nichts plus Trace.
async function casMissionMarker(mission, nextState, stageWrites) {
  const expectedAt = mission?.updated_at || null
  const expectedState = mission?.state || null
  const skip = async (grund) => {
    const current = mission?.id
      ? get('SELECT state, updated_at FROM missions WHERE id = ?', mission.id)
      : null
    await trace('mission.marker_skipped', {
      missionId: mission?.id || null,
      stage: 'push',
      grund,
      erwartet: { state: expectedState, updatedAt: expectedAt },
      gefunden: current ? { state: current.state, updatedAt: current.updated_at } : null,
    })
    return false
  }
  if (!mission?.id) return skip('mission_fehlt')
  // Ohne verwertbaren Stand gibt es keinen CAS — dann wird nicht geschrieben.
  if (!expectedAt || !MARKER_SOURCE_STATES.has(expectedState)) return skip('kein_verwertbarer_stand')
  const index = await pushStageIndex()
  const at = nowIso()
  let applied = false
  tx(() => {
    const result = run(
      `UPDATE missions SET state = ?, stage = 'push', stage_index = ?, updated_at = ? WHERE id = ? AND state = ? AND updated_at = ?`,
      nextState, index, at, mission.id, expectedState, expectedAt,
    )
    if (Number(result.changes) !== 1) return
    stageWrites(at)
    applied = true
  })
  if (!applied) return skip('Zustand oder Stand hat sich seit der Entscheidung geaendert')
  await trace('mission.release_marker', { missionId: mission.id, state: nextState, stageIndex: index })
  return true
}

// Exportiert wie blockMission: der Release-Pfad blockt ausserhalb des Locks,
// und ohne direkten Aufruf ist der CAS nicht pruefbar.
export async function markMissionWaiting(mission, releaseId) {
  return casMissionMarker(mission, 'awaiting_release', (at) => {
    run(`UPDATE mission_stages SET state = 'complete', error = NULL, updated_at = ? WHERE mission_id = ? AND stage = 'final-gate'`, at, mission.id)
    run(`UPDATE mission_stages SET state = 'awaiting_release', error = NULL, updated_at = ? WHERE mission_id = ? AND stage = 'push'`, at, mission.id)
  })
}

export async function markMissionBlocked(mission, message) {
  return casMissionMarker(mission, 'blocked', (at) => {
    run(`UPDATE mission_stages SET state = 'blocked', error = ?, updated_at = ? WHERE mission_id = ? AND stage = 'push'`, message, at, mission.id)
  })
}

export function armSessionRelease(sessionId) {
  if (!sessionId) return
  run('UPDATE sessions SET release_armed = 1, updated_at = ? WHERE id = ?', nowIso(), sessionId)
}

export function getRelease(id) {
  return releaseFromRow(get('SELECT * FROM releases WHERE id = ?', id))
}

export function releaseForScope(scopeType, scopeId) {
  return releaseFromRow(get('SELECT * FROM releases WHERE scope_type = ? AND scope_id = ?', scopeType, scopeId))
}

export function listReleases(limit = 20, state = '') {
  const n = Math.max(1, Math.min(100, Number(limit) || 20))
  const rows = state
    ? all('SELECT * FROM releases WHERE state = ? ORDER BY created_at DESC LIMIT ?', state, n)
    : all('SELECT * FROM releases ORDER BY created_at DESC LIMIT ?', n)
  // Listenansicht ohne 120k-Diff pro Eintrag; Details kommen ueber GET /:id.
  return rows.map((row) => ({ ...releaseFromRow(row), diff: '' }))
}

export function releaseSummary() {
  const row = get(
    `SELECT id, scope_type, scope_id, session_id, mission_id, state, mode, tone, evidence, diff_stat,
       job_count, file_count, branch, remote, base, head_sha, snapshot_hash, diff_truncated, commit_message, commit_sha, pr_url,
       operations, background, error, created_at, updated_at, completed_at
     FROM releases WHERE state IN ('ready', 'awaiting_pr', 'running', 'blocked', 'failed')
     ORDER BY created_at DESC LIMIT 1`,
  )
  if (!row) return null
  // Status wird jede Sekunde gepollt; der Diff wird erst beim Oeffnen geladen.
  return { ...releaseFromRow(row), diff: '' }
}

export async function prepareMissionRelease(mission) {
  if (!mission?.id) throw bad('Mission fehlt')
  const existing = releaseForScope('mission', mission.id)
  const session = getSession(mission.session_id)
  // Snapshot ausserhalb des Lock-Aufrufers: er darf hier Sekunden kosten,
  // ohne Heartbeat, HTTP oder einen zweiten Advance zu blockieren.
  const snap = await snapshot()
  // Nach dem Snapshot (Sekunden) ist der uebergebene Missionsstand veraltet.
  // Marker entscheiden ueber den JETZT gelesenen Stand, nicht ueber den, der
  // vor dem Snapshot gueltig war — sonst blockt ein CAS gegen sich selbst.
  const freshMission = () => get('SELECT * FROM missions WHERE id = ?', mission.id) || mission
  const cfg = releaseConfig()
  const jobs = session ? all('SELECT * FROM jobs WHERE session_id = ? ORDER BY rowid ASC', session.id) : []
  const blockedReason = !snap.repo || !snap.remoteUrl || snap.error ? (snap.error || 'Kein Git-Repo/Remote') : ''
  const payload = releasePayload({
    scopeType: 'mission', scopeId: mission.id, sessionId: session?.id, missionId: mission.id,
    snap: blockedReason ? { ...snap, diff: '', diffStat: '', files: 0, error: blockedReason } : snap,
    tone: cfg.tone, mode: cfg.mode, jobs,
  })
  if (existing) {
    if (['complete', 'awaiting_pr', 'running'].includes(existing.state) || hasSuccessfulPush(existing)) return existing
    payload.state = blockedReason ? 'blocked' : 'ready'
    const refreshed = refreshRelease(existing, payload)
    if (blockedReason) await markMissionBlocked(freshMission(), `Push blockiert: ${blockedReason}`)
    else await markMissionWaiting(freshMission(), refreshed.id)
    await trace('release.refresh', { releaseId: refreshed.id, missionId: mission.id, state: refreshed.state })
    return refreshed
  }
  if (blockedReason) {
    payload.state = 'blocked'
    const claim = claimRelease(payload)
    if (!claim.inserted) return claim.release
    await markMissionBlocked(freshMission(), `Push blockiert: ${blockedReason}`)
    await trace('release.blocked', { releaseId: payload.id, missionId: mission.id, reason: payload.error })
    return claim.release
  }
  const claim = claimRelease(payload)
  // Ein paralleler Heartbeat war schneller: der Gewinner fuehrt, der Verlierer
  // meldet nur den Konflikt. Kein zweiter Stufenwechsel, kein zweites Release.
  if (!claim.inserted) {
    await trace('release.conflict', { releaseId: claim.release?.id, missionId: mission.id, state: claim.release?.state })
    return claim.release
  }
  await markMissionWaiting(freshMission(), payload.id)
  await trace('release.ready', { releaseId: payload.id, missionId: mission.id, sessionId: session?.id, mode: cfg.mode, tone: cfg.tone, files: payload.file_count })
  // Nie autonom direkt auf den Basisbranch pushen: der PR-Button soll die
  // letzte Freigabe bleiben. Auf main bleibt das Release deshalb stehen.
  if (cfg.mode === 'autonomous' && !snap.dirty && snap.branch !== snap.base) {
    return runRelease(getRelease(payload.id), ['push'], { trigger: 'auto' })
  }
  return claim.release
}

export async function prepareSessionRelease(sessionId) {
  const id = String(sessionId || '').trim()
  if (!id) throw bad('Session fehlt')
  const session = getSession(id)
  if (!session) throw Object.assign(new Error('Session unbekannt'), { code: 'not_found' })
  if (session.state !== 'active') throw Object.assign(new Error('Session ist geschlossen'), { code: 'session_closed' })
  const existing = releaseForScope('session', id)
  const jobs = all('SELECT * FROM jobs WHERE session_id = ? ORDER BY rowid ASC', id)
  if (!jobs.length) throw blocked('Keine Jobs in dieser Session')
  const active = jobs.filter((job) => !TERMINAL.has(job.state))
  if (active.length) throw blocked(`Session noch nicht fertig: ${active.length} aktive Jobs`)
  const snap = await snapshot()
  const cfg = releaseConfig()
  const blockedReason = !snap.repo || !snap.remoteUrl || snap.error ? (snap.error || 'Kein Git-Repo/Remote') : ''
  const payload = releasePayload({
    scopeType: 'session', scopeId: id, sessionId: id, missionId: null,
    snap: blockedReason ? { ...snap, diff: '', diffStat: '', files: 0, error: blockedReason } : snap,
    tone: cfg.tone, mode: cfg.mode, jobs,
  })
  if (existing) {
    // Zweiter Schwarm in derselben Session: ein abgeschlossenes Release wird
    // fuer den neuen terminalen Lauf wiederverwendet, aber nicht waehrend
    // eines laufenden/awaiting Releases.
    const newerJob = existing.state === 'complete' && existing.completedAt
      ? get('SELECT 1 AS x FROM jobs WHERE session_id = ? AND created_at > ? LIMIT 1', id, existing.completedAt)
      : null
    if (['awaiting_pr', 'running'].includes(existing.state)) return existing
    if (existing.state === 'complete' && !newerJob) return existing
    if (existing.state !== 'complete' && hasSuccessfulPush(existing)) return existing
    payload.state = blockedReason ? 'blocked' : 'ready'
    const refreshed = refreshRelease(existing, payload)
    await trace('release.refresh', { releaseId: refreshed.id, sessionId: id, state: refreshed.state })
    return refreshed
  }
  if (blockedReason) {
    payload.state = 'blocked'
    const claim = claimRelease(payload)
    if (!claim.inserted) return claim.release
    await trace('release.blocked', { releaseId: payload.id, sessionId: id, reason: payload.error })
    return claim.release
  }
  const claim = claimRelease(payload)
  if (!claim.inserted) {
    await trace('release.conflict', { releaseId: claim.release?.id, sessionId: id, state: claim.release?.state })
    return claim.release
  }
  run('UPDATE sessions SET release_armed = 1, updated_at = ? WHERE id = ?', nowIso(), id)
  await trace('release.ready', { releaseId: payload.id, sessionId: id, mode: cfg.mode, tone: cfg.tone, files: payload.file_count })
  if (cfg.mode === 'autonomous' && !snap.dirty && snap.branch !== snap.base) return runRelease(getRelease(payload.id), ['push'], { trigger: 'auto' })
  return claim.release
}

export async function advanceReleases() {
  const sessions = all('SELECT id FROM sessions WHERE release_armed = 1 AND state = ?', 'active')
  const prepared = []
  for (const session of sessions) {
    // Missions haben ihren eigenen Release-Pfad am final-gate. Sonst wuerde
    // der letzte Job parallel einen zweiten Session-Release anlegen.
    // Eine laufende/auf Freigabe wartende Mission besitzt den Gate-Pfad. Nach
    // ihrem Abschluss darf ein spaeterer flacher Schwarm wieder ein Gate bekommen.
    if (get(`SELECT 1 AS x FROM missions WHERE session_id = ? AND state IN ('running', 'awaiting_release', 'blocked') LIMIT 1`, session.id)) continue
    const existing = get(`SELECT state, completed_at FROM releases WHERE session_id = ? AND scope_type = 'session' LIMIT 1`, session.id)
    if (existing) {
      if (existing.state !== 'complete' || !existing.completed_at) continue
      const newer = get('SELECT 1 AS x FROM jobs WHERE session_id = ? AND created_at > ? LIMIT 1', session.id, existing.completed_at)
      if (!newer) continue
    }
    // Eine bereits abgeschlossene Mission darf nicht im naechsten Heartbeat
    // als scheinbar neuer flacher Lauf ein zweites Session-Gate bekommen.
    const missionRelease = get(
      `SELECT completed_at FROM releases
       WHERE session_id = ? AND scope_type = 'mission' AND state = 'complete' AND completed_at IS NOT NULL
       ORDER BY completed_at DESC LIMIT 1`,
      session.id,
    )
    if (missionRelease?.completed_at && !get(
      'SELECT 1 AS x FROM jobs WHERE session_id = ? AND created_at > ? LIMIT 1',
      session.id, missionRelease.completed_at,
    )) continue
    const jobs = all('SELECT state FROM jobs WHERE session_id = ?', session.id)
    if (!jobs.length || jobs.some((job) => !TERMINAL.has(job.state))) continue
    try {
      const release = await prepareSessionRelease(session.id)
      if (release) prepared.push(release.id)
    } catch (error) {
      await trace('release.prepare_error', { sessionId: session.id, error: error.message })
    }
  }
  return prepared
}

function setRelease(id, fields) {
  const keys = Object.keys(fields)
  if (!keys.length) return
  run(`UPDATE releases SET ${keys.map((key) => `${key} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, ...keys.map((key) => fields[key]), nowIso(), id)
}

function operationEntry(action, status, detail = {}) {
  return { action, status, at: nowIso(), ...detail }
}

async function runGitCommit(release, message, snapshotOverride = null) {
  const snap = snapshotOverride || await snapshot()
  if (!snap.repo) throw blocked('Kein Git-Repository')
  if (snap.unsafe.length) throw blocked(`Commit verweigert: geschuetzte Pfade im Baum (${snap.unsafe.map((entry) => entry.file).join(', ')})`)
  if (snap.diffTruncated) throw blocked('Diff ist gekuerzt; ungesehene Aenderungen werden nicht committed. Bitte Aenderungen aufteilen.')
  const subject = commitMessageGuard(String(message || release.evidence || `Release ${release.id}`).slice(0, 180))
  if (!snap.dirty) return { commitSha: null, skipped: true }
  await git(['add', '-A'])
  // Zwischen Snapshot und add kann eine Datei entstehen. Nur Pfade stagen,
  // die im eingefrorenen Diff standen; alles andere wird zurueckgerollt.
  const allowed = new Set((snap.paths || []).map((entry) => String(entry)))
  if (!allowed.size) throw blocked('Snapshot ohne Dateiliste; bitte Release neu vorbereiten')
  const staged = (await git(['diff', '--cached', '--name-only', '-z'])).stdout.split('\0').filter(Boolean)
  const unexpected = staged.filter((entry) => !allowed.has(entry) || isForbiddenReleasePath(entry))
  if (unexpected.length) {
    await git(['reset', '--', ...unexpected], { allowFailure: true })
    throw blocked(`Commit verweigert: Dateien ausserhalb des freigegebenen Snapshots (${unexpected.join(', ')})`)
  }
  const body = [
    `Release: ${release.evidence}`,
    `Scope: ${release.scope_type}:${release.scope_id}`,
    `Dateien: ${snap.files}`,
    `Diff: ${release.diffStat || 'siehe Release'}`,
    `Release-ID: ${release.id}`,
  ].join('\n')
  assertCleanAttribution(body, 'Commit-Body')
  const identity = releaseConfig()
  const committed = await git([
    '-c', `user.name=${identity.identityName}`,
    '-c', `user.email=${identity.identityEmail}`,
    'commit', '-m', subject, '-m', body,
  ])
  const sha = (await git(['rev-parse', 'HEAD'])).stdout
  return { commitSha: sha, skipped: false, output: committed.stdout }
}

async function runGitPush(release) {
  const snap = await snapshot()
  if (!snap.repo || !snap.remoteUrl) throw blocked('Kein Git-Remote konfiguriert')
  if (snap.branch === 'HEAD') throw blocked('Detached HEAD: kein Push ohne Branch')
  if (!release.branch || snap.branch !== release.branch) throw blocked(`Branch hat sich seit der Freigabe geaendert (${release.branch || '?'} -> ${snap.branch}); bitte neu vorbereiten`)
  if (release.remote && snap.remote !== release.remote) throw blocked('Remote hat sich seit der Freigabe geaendert; bitte neu vorbereiten')
  const upstream = await git(['rev-parse', '--abbrev-ref', '@{u}'], { allowFailure: true })
  const args = upstream.ok
    ? ['push', '--porcelain', snap.remote, release.branch]
    : ['push', '--porcelain', '--set-upstream', snap.remote, release.branch]
  const pushed = await git(args)
  return { branch: release.branch, remote: snap.remote, output: pushed.stdout, upstream: upstream.ok }
}

async function ghAvailable() {
  try {
    await execFileAsync('gh', ['--version'], { encoding: 'utf8', timeout: 10000, windowsHide: true })
    return true
  } catch { return false }
}

async function runGhPr(release) {
  if (!await ghAvailable()) throw blocked('GitHub CLI (gh) ist nicht installiert; PR nicht ausgefuehrt')
  const snap = await snapshot()
  if (!snap.repo || !snap.remoteUrl) throw blocked('Kein Git-Remote fuer PR')
  if (!release.branch || snap.branch !== release.branch) throw blocked(`Branch hat sich seit der Freigabe geaendert (${release.branch || '?'} -> ${snap.branch}); bitte neu vorbereiten`)
  if (release.remote && snap.remote !== release.remote) throw blocked('Remote hat sich seit der Freigabe geaendert; bitte neu vorbereiten')
  if (release.branch === release.base) throw blocked(`PR braucht einen Arbeitsbranch, nicht ${release.branch}`)
  const title = `Release ${release.id.slice(-8)}: ${release.evidence}`.slice(0, 120)
  const body = [
    `## Release \`${release.id}\``,
    '',
    release.evidence,
    '',
    '## Aenderungen',
    `- Scope: \`${release.scope_type}:${release.scope_id}\``,
    `- Schritte: ${release.jobCount}`,
    `- Dateien: ${release.fileCount}`,
    `- Branch: \`${release.branch}\` → \`${release.base}\``,
    '',
    '## Diffstat',
    '```',
    release.diffStat || '—',
    '```',
    '',
    '## Freigabe',
    'Ueber den Agent-Factory-Leitstand menschlich freigegeben. Kein automatischer Merge ohne explizite Freigabe.',
  ].join('\n')
  assertCleanAttribution(body, 'PR-Body')
  assertCleanAttribution(title, 'PR-Titel')
  const result = await git(['--version'], { allowFailure: true })
  if (!result.ok) throw blocked('git nicht verfuegbar')
  let text = ''
  try {
    const created = await execFileAsync('gh', ['pr', 'create', '--base', release.base, '--head', release.branch, '--title', title, '--body', body], {
      cwd: repositoryRoot(), encoding: 'utf8', timeout: 60000, windowsHide: true,
      env: { ...process.env, GH_PROMPT_DISABLED: '1' },
    })
    text = `${created.stdout || ''}\n${created.stderr || ''}`.trim()
  } catch (error) {
    text = `${error.stdout || ''}\n${error.stderr || ''}`.trim()
    throw blocked(`gh pr create: ${text || error.message || 'Fehler'}`)
  }
  const url = text.match(/https:\/\/github\.com\/\S+\/pull\/\d+/)?.[0] || text.split(/\s+/).find((part) => /^https?:\/\//.test(part)) || null
  if (!url) throw blocked(`gh pr create lieferte keine PR-URL: ${text.slice(0, 500)}`)
  return { prUrl: url, output: text }
}

async function runGhMerge(release) {
  if (!await ghAvailable()) throw blocked('GitHub CLI (gh) ist nicht installiert; Merge nicht ausgefuehrt')
  if (!release.pr_url) throw blocked('Merge braucht einen PR')
  let text = ''
  try {
    const merged = await execFileAsync('gh', ['pr', 'merge', release.pr_url, '--merge'], {
      cwd: repositoryRoot(), encoding: 'utf8', timeout: 60000, windowsHide: true,
      env: { ...process.env, GH_PROMPT_DISABLED: '1' },
    })
    text = `${merged.stdout || ''}\n${merged.stderr || ''}`.trim()
  } catch (error) {
    text = `${error.stdout || ''}\n${error.stderr || ''}`.trim()
    throw blocked(`gh pr merge: ${text || error.message || 'Fehler'}`)
  }
  return { output: text }
}

function markMissionComplete(release) {
  if (!release.mission_id) return
  const at = nowIso()
  tx(() => {
    run(`UPDATE mission_stages SET state = 'complete', error = NULL, updated_at = ? WHERE mission_id = ? AND stage = 'push'`, at, release.mission_id)
    run(`UPDATE missions SET state = 'complete', updated_at = ? WHERE id = ?`, at, release.mission_id)
  })
}

function hasSuccessfulPush(release) {
  const yes = (release.operations || []).some((entry) => entry.action === 'push' && entry.status === 'ok')
  return yes
}

// Der Diff im Popup muss der Stand sein, der spaeter committed wird. Ein
// zwischenzeitlicher HEAD-/Arbeitsbaum-Wechsel blockiert die Freigabe, statt
// unbemerkt fremde Aenderungen mitzupushen. Nach einem Push ist der Snapshot
// bewusst nicht mehr massgeblich (Retry fuer PR/Merge).
async function verifyReleaseSnapshot(release) {
  if (release.state === 'awaiting_pr' || hasSuccessfulPush(release)) return null
  const snap = await snapshot()
  if (!snap.repo || !snap.remoteUrl || snap.error) throw blocked(snap.error || 'Git-Repo/Remote nicht bereit')
  if (!release.headSha || !release.snapshotHash) throw blocked('Release hat keinen eingefrorenen Snapshot; bitte neu vorbereiten')
  if (snap.head !== release.headSha) throw blocked('HEAD hat sich seit der Freigabe geaendert; bitte Release neu vorbereiten')
  if (snap.branch !== release.branch || snap.remote !== release.remote) throw blocked('Branch/Remote hat sich seit der Freigabe geaendert; bitte neu vorbereiten')
  if (snap.snapshotHash !== release.snapshotHash) throw blocked('Arbeitsbaum hat sich seit der Freigabe geaendert; bitte Diff neu pruefen')
  return snap
}

async function runRelease(release, requestedActions, { trigger = 'human', commitMessage = '' } = {}) {
  const requested = normalizeReleaseActions(requestedActions)
  // Nach einem erfolgreichen Push ist der Commit unveraenderlich. Ein PR-/Merge-
  // Retry darf niemals nachtraeglich neue Arbeitsbaum-Aenderungen committen.
  const alreadyPushed = hasSuccessfulPush(release)
  const actions = alreadyPushed ? requested.filter((action) => ['pr', 'merge'].includes(action)) : requested
  if (!actions.length) throw blocked('Push ist bereits erfolgt; nur PR oder Merge sind moeglich')
  const ops = [...release.operations]
  let current = release
  const claim = run(
    `UPDATE releases SET state = 'running', error = NULL, operations = ?, updated_at = ?
     WHERE id = ? AND state IN ('ready', 'blocked', 'failed', 'awaiting_pr')`,
    JSON.stringify(ops), nowIso(), current.id,
  )
  if (!claim.changes) throw Object.assign(new Error('Release ist bereits in Bearbeitung oder abgeschlossen'), { code: 'conflict' })
  try {
    const verified = await verifyReleaseSnapshot(current)
    if (actions.includes('commit')) {
      const result = await runGitCommit(current, commitMessage || current.evidence, verified || null)
      ops.push(operationEntry('commit', 'ok', result))
      if (result.commitSha) current = { ...current, commitSha: result.commitSha }
      const after = await snapshot()
      current = { ...current, headSha: after.head || current.headSha, snapshotHash: after.snapshotHash || current.snapshotHash }
      setRelease(current.id, {
        commit_sha: result.commitSha, commit_message: commitMessage || current.evidence,
        head_sha: current.headSha, snapshot_hash: current.snapshotHash, operations: JSON.stringify(ops),
      })
    } else if (actions.includes('push') && (await snapshot()).dirty) {
      throw blocked('Arbeitsbaum ist nicht sauber; Commit-Aktion oder sauberer Stand noetig')
    }
    if (actions.includes('push')) {
      const result = await runGitPush(current)
      ops.push(operationEntry('push', 'ok', result))
      current = { ...current, branch: result.branch, remote: result.remote }
      setRelease(current.id, { branch: result.branch, remote: result.remote, operations: JSON.stringify(ops) })
    }
    // Bei einem Retry nach fehlgeschlagenem Merge existiert der PR schon;
    // nicht ein zweites Mal anlegen, sondern direkt weiterarbeiten.
    if (actions.includes('pr') && !current.prUrl) {
      const result = await runGhPr(current)
      ops.push(operationEntry('pr', 'ok', result))
      current = { ...current, prUrl: result.prUrl }
      setRelease(current.id, { pr_url: result.prUrl, operations: JSON.stringify(ops) })
    }
    if (actions.includes('merge')) {
      const result = await runGhMerge(current)
      ops.push(operationEntry('merge', 'ok', result))
      setRelease(current.id, { operations: JSON.stringify(ops) })
    }
    const complete = actions.includes('merge') || actions.includes('pr') || actions.includes('push')
    // Im autonomen Modus darf die Runtime pushen, aber der PR-Button bleibt
    // die letzte menschliche Freigabe. Die Mission ist dann noch nicht fertig.
    const awaitPr = trigger === 'auto' && actions.includes('push') && !actions.includes('pr') && !actions.includes('merge')
    const state = awaitPr ? 'awaiting_pr' : complete ? 'complete' : actions.length ? 'ready' : current.state
    run('UPDATE releases SET state = ?, completed_at = ?, operations = ?, error = NULL, updated_at = ? WHERE id = ?',
      state, state === 'complete' ? nowIso() : null, JSON.stringify(ops), nowIso(), current.id)
    if (state === 'complete') markMissionComplete(current)
    const saved = getRelease(current.id)
    await trace('release.complete', { releaseId: current.id, trigger, actions, state })
    if (trigger === 'human' && actions.some((action) => ['push', 'pr', 'merge'].includes(action))) {
      startBackgroundWork(saved.id, trigger)
    }
    return saved
  } catch (error) {
    const state = error.code === 'release_blocked' ? 'blocked' : 'failed'
    run('UPDATE releases SET state = ?, error = ?, operations = ?, updated_at = ? WHERE id = ?', state, error.message, JSON.stringify(ops), nowIso(), current.id)
    await trace('release.error', { releaseId: current.id, trigger, actions, state, error: error.message })
    throw error
  }
}

export async function approveRelease(id, input = {}) {
  const release = getRelease(id)
  if (!release) throw Object.assign(new Error('Release unbekannt'), { code: 'not_found' })
  if (release.state === 'complete') return release
  if (release.state === 'running') throw Object.assign(new Error('Release laeuft bereits'), { code: 'conflict' })
  const actions = normalizeReleaseActions(input.actions || (release.state === 'awaiting_pr' ? ['pr'] : ['push']))
  if (release.state === 'awaiting_pr' && !actions.includes('pr')) {
    throw bad('Dieses Release wartet auf den PR-Button; Push ist bereits erfolgt')
  }
  return runRelease(release, actions, { trigger: 'human', commitMessage: input.commitMessage || '' })
}

export async function setReleaseTone(id, tone) {
  const release = getRelease(id)
  if (!release) throw Object.assign(new Error('Release unbekannt'), { code: 'not_found' })
  if (release.state === 'complete') throw bad('Abgeschlossenes Release kann nicht umgestellt werden')
  const nextTone = normalizeTone(tone)
  const jobs = release.sessionId ? all('SELECT * FROM jobs WHERE session_id = ? ORDER BY rowid ASC', release.sessionId) : []
  const evidence = evidenceFromJobs(jobs, nextTone, release.fileCount)
  setRelease(id, { tone: nextTone, evidence: evidence.summary })
  await trace('release.tone', { releaseId: id, tone: nextTone })
  return getRelease(id)
}

async function backgroundDistill(release) {
  if (!release.sessionId) return { skipped: true, reason: 'keine Session' }
  const note = recordSessionNote({
    sessionId: release.sessionId,
    role: 'distill',
    status: 'complete',
    weight: 1,
    contract: { summary: `Release-Evidenz: ${release.evidence}`, evidence: release.diffStat ? [release.diffStat] : [] },
  })
  return { skipped: false, noteId: note?.id || null, weight: Number(note?.weight || 1) }
}

async function backgroundSelfImprovement(release) {
  if (!release.sessionId) return { skipped: true, reason: 'keine Session' }
  const jobs = release.sessionId ? all('SELECT role, state, exit, contract FROM jobs WHERE session_id = ?', release.sessionId) : []
  const failed = jobs.filter((job) => ['failed', 'blocked', 'retired', 'complete_with_errors'].includes(job.state) || (job.exit !== null && Number(job.exit) !== 0))
  const roles = [...new Set(failed.map((job) => job.role))].slice(0, 5)
  const summary = failed.length
    ? `Self-Improvement: ${failed.length} fehlgeschlagene Schritte (${roles.join(', ') || 'unbekannt'}); naechster Lauf soll diese Pfade frueher pruefen.`
    : `Self-Improvement: ${jobs.length} Schritte ohne Fehler; Ablauf und Evidenzpfad beibehalten.`
  const note = recordSessionNote({
    sessionId: release.sessionId,
    role: 'self-improvement',
    status: failed.length ? 'partial' : 'complete',
    weight: 0.9,
    contract: { summary, evidence: release.diffStat ? [release.diffStat] : [] },
  })
  return { skipped: false, noteId: note?.id || null, weight: 0.9, failed: failed.length, roles }
}

async function backgroundCleanup(release) {
  const result = { worktreePruned: false, treeStatus: '', clean: false, removed: [], testsRun: false }
  try {
    const prune = await git(['worktree', 'prune'], { allowFailure: true })
    result.worktreePruned = prune.ok
    const snap = await snapshot()
    result.treeStatus = snap.statusText || ''
    result.clean = Boolean(snap.repo && !snap.dirty)
    if (snap.unsafe?.length) result.removed.push('protected-paths-not-removed')
    const tmp = path.join(repositoryRoot(), '.factory-release-tmp')
    if (existsSync(tmp)) {
      await rm(tmp, { recursive: true, force: true })
      result.removed.push('.factory-release-tmp')
    }
    if (releaseConfig().cleanupTmp) {
      const testTmp = path.join(repositoryRoot(), 'factory', 'test', '.tmp')
      if (existsSync(testTmp)) {
        await rm(testTmp, { recursive: true, force: true })
        result.removed.push('factory/test/.tmp')
      }
    }
  } catch (error) {
    result.error = error.message
  }
  return result
}

async function runBackgroundWork(id, trigger, release) {
  const results = await Promise.allSettled([
    backgroundDistill(release),
    backgroundSelfImprovement(release),
    backgroundCleanup(release),
  ])
  const value = (index) => results[index].status === 'fulfilled' ? results[index].value : { error: results[index].reason?.message || 'Fehler' }
  const payload = {
    state: 'complete',
    trigger,
    startedAt: getRelease(id)?.background?.startedAt || nowIso(),
    finishedAt: nowIso(),
    distill: value(0),
    selfImprovement: value(1),
    cleanup: value(2),
  }
  setRelease(id, { background: JSON.stringify(payload) })
  await trace('release.background', { releaseId: id, trigger, ...payload }).catch(() => {})
}

function startBackgroundWork(id, trigger) {
  const release = getRelease(id)
  if (!release) return
  setRelease(id, { background: JSON.stringify({ state: 'running', trigger, startedAt: nowIso() }) })
  void runBackgroundWork(id, trigger, release)
}

export async function resumeReleaseBackground() {
  const rows = all(`SELECT * FROM releases WHERE state = 'complete' AND background LIKE '%"state":"running"%'`)
  for (const row of rows) startBackgroundWork(row.id, 'resume')
  return rows.length
}

// Ein Prozessabbruch mitten in Commit/Push hinterlaesst keinen ewig laufenden
// Zustand. Die Operation wird sichtbar blockiert; der Retry-Pfad kann sie
// anhand der gespeicherten Operations erneut aufnehmen.
export function recoverInterruptedReleases() {
  const rows = all(`SELECT id FROM releases WHERE state = 'running'`)
  for (const row of rows) {
    setRelease(row.id, {
      state: 'blocked',
      error: 'Daemon-Neustart waehrend der Git-Operation; Stand pruefen und erneut freigeben',
    })
  }
  return rows.length
}

export function releaseApiConfig() {
  return { ...releaseConfig(), tones: RELEASE_TONES }
}