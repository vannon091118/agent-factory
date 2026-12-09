// Job-Vertrag (B2.3/B2.5): Missionsbindung, Stale-Stop und die Null-Kind-Regel.
//
// Der Test faehrt eine echte temporaere SQLite-Datei und ruft dieselben
// Funktionen, die der Daemon benutzt: `enqueue` (Tuer + Hintertuer),
// `jobRunnableProblem` (Pump) und `treeState` (Gate). Kein Netz, kein Provider.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const dir = mkdtempSync(path.join(tmpdir(), 'factory-jobcontract-'))
process.env.FACTORY_DATA_DIR = dir
process.env.FACTORY_DB = path.join(dir, 'test.db')
process.env.FACTORY_WORKERS = '0'

const { run, get, closeDb } = await import('../lib/db.mjs')
const { enqueue } = await import('../lib/job-queue.mjs')
const { jobRunnableProblem } = await import('../lib/orchestrator.mjs')
const { treeState } = await import('../lib/mission/gate.mjs')

const results = []
const check = (name, faults, detail = '') => results.push({ name, ok: faults.length === 0, faults, detail })
const at = '2026-12-06T00:00:00Z'

function addMission(id, revision = 1, acceptance = 'abnahme-der-mission') {
  run(
    `INSERT INTO missions(id, session_id, goal, state, stage, stage_index, scope, acceptance, revision, created_at, updated_at)
     VALUES (?, 'session-jc', 'Ziel', 'running', 'plan', 0, 'scope-der-mission', ?, ?, ?, ?)`,
    id, acceptance, revision, at, at,
  )
}

function addJob(id, role, { parent = null, state = 'queued', exit = 0, contract = null, missionId = null, revision = null } = {}) {
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, exit, parent_id, contract, mission_id, revision)
     VALUES (?, ?, 'task', ?, ?, ?, ?, ?, ?, ?)`,
    id, role, state, at, exit, parent, contract, missionId, revision,
  )
}

const contractFor = (role, extra = {}) => JSON.stringify({
  role,
  status: 'complete',
  summary: 'fertig',
  evidence: [],
  board: { state: 'done', summary: 'ok', openTasks: [], knownIssues: [], checked: [], handoff: '' },
  scope: 'scope',
  acceptance: 'abnahme',
  ...extra,
})

async function rejected(promise) {
  try {
    await promise
    return null
  } catch (error) {
    return error
  }
}

// --- 1. Missionsjob ohne Revision wird abgewiesen -------------------------
addMission('mission-1', 1)
{
  const error = await rejected(enqueue({ role: 'orchestrator', task: 'Stufe ohne Revision', missionId: 'mission-1' }))
  check('mission.revision_missing', [
    ...(error ? [] : ['Job ohne Revision wurde eingereiht']),
    ...(error?.code === 'bad_request' ? [] : [`code=${error?.code}`]),
    ...(error?.feld === 'revision' ? [] : [`feld=${error?.feld}`]),
    ...(Number(get('SELECT COUNT(*) AS n FROM jobs').n) === 0 ? [] : ['trotz Ablehnung wurde eine Zeile geschrieben']),
  ])
}

// --- 2. Veraltete Revision wird abgewiesen (nicht erst im Worker) ---------
addMission('mission-2', 2)
{
  const error = await rejected(enqueue({ role: 'orchestrator', task: 'alte Revision', missionId: 'mission-2', revision: 1, acceptance: 'abnahme-der-mission' }))
  check('mission.stale_rejected', [
    ...(error ? [] : ['veralteter Job wurde eingereiht']),
    ...(error?.code === 'stale_revision' ? [] : [`code=${error?.code}`]),
    ...(Number(get('SELECT COUNT(*) AS n FROM jobs WHERE mission_id = ?', 'mission-2').n) === 0 ? [] : ['veralteter Job liegt in der DB']),
  ])
}

// --- 3. Aktuelle Revision bindet Mission, Revision und Abnahme -------------
{
  const job = await enqueue({
    role: 'orchestrator',
    task: 'Stufe 1 unter Revision 2',
    missionId: 'mission-2',
    revision: 2,
    acceptance: 'abnahme-der-mission',
  })
  const row = get('SELECT mission_id, revision, acceptance, state FROM jobs WHERE id = ?', job.id)
  check('mission.bound', [
    ...(row?.mission_id === 'mission-2' ? [] : [`mission_id=${row?.mission_id}`]),
    ...(Number(row?.revision) === 2 ? [] : [`revision=${row?.revision}`]),
    ...(row?.acceptance === 'abnahme-der-mission' ? [] : [`acceptance=${row?.acceptance}`]),
    ...(row?.state === 'queued' ? [] : [`state=${row?.state}`]),
  ])
}

// --- 4. Delegierender Stufenjob ohne Abnahme wird abgewiesen --------------
{
  const error = await rejected(enqueue({ role: 'orchestrator', task: 'ohne Abnahme', missionId: 'mission-2', revision: 2 }))
  check('mission.acceptance_required', [
    ...(error ? [] : ['Manager-Job ohne acceptance wurde eingereiht']),
    ...(error?.feld === 'acceptance' ? [] : [`feld=${error?.feld}`]),
  ])
}

// --- 5. Jobs ohne Mission bleiben unberuehrt ------------------------------
{
  const job = await enqueue({ role: 'editor', task: 'normaler Job ohne Mission' })
  const row = get('SELECT mission_id FROM jobs WHERE id = ?', job.id)
  check('mission.absent_ok', row?.mission_id === null ? [] : [`mission_id=${row?.mission_id}`])
}

// --- 6. Pump-Regel: veraltete Mission und toter Parent --------------------
{
  addMission('mission-3', 3)
  addJob('job-stale', 'orchestrator', { missionId: 'mission-3', revision: 2 })
  check('pump.stale_revision', jobRunnableProblem(get('SELECT * FROM jobs WHERE id = ?', 'job-stale')) === 'stale_revision'
    ? [] : [`problem=${jobRunnableProblem(get('SELECT * FROM jobs WHERE id = ?', 'job-stale'))}`])

  addJob('job-parent-failed', 'department-manager', { state: 'failed', exit: 1 })
  addJob('job-orphan', 'editor', { parent: 'job-parent-failed' })
  check('pump.parent_terminal', jobRunnableProblem(get('SELECT * FROM jobs WHERE id = ?', 'job-orphan')) === 'parent_terminal'
    ? [] : [`problem=${jobRunnableProblem(get('SELECT * FROM jobs WHERE id = ?', 'job-orphan'))}`])

  addMission('mission-4', 1)
  addJob('job-fresh', 'orchestrator', { missionId: 'mission-4', revision: 1 })
  check('pump.healthy', jobRunnableProblem(get('SELECT * FROM jobs WHERE id = ?', 'job-fresh')) === null
    ? [] : [`problem=${jobRunnableProblem(get('SELECT * FROM jobs WHERE id = ?', 'job-fresh'))}`])
}

// --- 6. Dispatch-Handoffs sind idempotent (B2.4) ---------------------------
run(
  `INSERT INTO sessions(id, name, project, state, budget_bytes, created_at, updated_at)
   VALUES ('session-dispatch', 'Dispatch', '', 'active', 64000, ?, ?)`,
  at, at,
)
run(
  `INSERT INTO jobs(id, role, task, state, created_at, session_id)
   VALUES ('job-dispatch-parent', 'department-manager', 'Eltern', 'running', ?, 'session-dispatch')`,
  at,
)
{
  const { dispatchJobs } = await import('../lib/dispatch.mjs')
  const context = { jobId: 'job-dispatch-parent', sessionId: 'session-dispatch', role: 'department-manager' }
  const first = await dispatchJobs(context, { role: 'team-lead', task: 'Datei A anpassen', acceptance: 'Datei A ist angepasst, wenn der Test gruen ist.' })
  const replay = await dispatchJobs(context, { role: 'team-lead', task: 'Datei A anpassen', acceptance: 'Datei A ist angepasst, wenn der Test gruen ist.' })
  const childCount = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE parent_id = 'job-dispatch-parent'").n)
  const row = get('SELECT dedupe_key FROM jobs WHERE id = ?', first.id)
  check('dispatch.replay_same_child', [
    ...(first.id && replay.id === first.id ? [] : [`ids ${first.id} / ${replay.id}`]),
    ...(replay.deduped === true ? [] : ['Replay nicht als deduped markiert']),
    ...(childCount === 1 ? [] : [`Kinder=${childCount}`]),
    ...(String(row?.dedupe_key || '').startsWith('dispatch:') ? [] : [`dedupe_key=${row?.dedupe_key}`]),
  ])

  const other = await dispatchJobs(context, { role: 'team-lead', task: 'Datei B anpassen', acceptance: 'Datei B ist angepasst, wenn der Test gruen ist.' })
  const after = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE parent_id = 'job-dispatch-parent'").n)
  check('dispatch.different_task_new_child', [
    ...(other.id !== first.id ? [] : ['neue Aufgabe lieferte dasselbe Kind']),
    ...(after === 2 ? [] : [`Kinder=${after}`]),
  ])

  // Gleicher Task-Text, anderer Kontext ⇒ anderes Kind. Der Kontext ist
  // Teil der Handoff-Identitaet, nicht Dekoration.
  const otherContext = await dispatchJobs(context, {
    role: 'team-lead',
    task: 'Datei A anpassen',
    acceptance: 'Zweiter Abschnitt ist abgenommen, wenn der Test gruen ist.',
    context: 'Datei A, zweiter Abschnitt',
  })
  const withContext = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE parent_id = 'job-dispatch-parent'").n)
  check('dispatch.context_is_identity', [
    ...(otherContext.id !== first.id ? [] : ['anderer Kontext lieferte dasselbe Kind']),
    ...(withContext === 3 ? [] : [`Kinder=${withContext}`]),
  ])

  // Reparatur: gleiche Aufgabe, aber `replaces_job_id` ⇒ neues Kind, kein Dedupe.
  run("UPDATE jobs SET state = 'failed', exit = 1 WHERE id = ?", first.id)
  const repair = await dispatchJobs(context, {
    role: 'team-lead',
    task: 'Datei A anpassen',
    acceptance: 'Reparatur ist abgenommen, wenn der Job terminal gruen ist.',
    replaces_job_id: first.id,
  })
  const withRepair = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE parent_id = 'job-dispatch-parent'").n)
  check('dispatch.repair_new_child', [
    ...(repair.id !== first.id ? [] : ['Reparatur lieferte das alte Kind']),
    ...(repair.deduped === true ? ['Reparatur wurde als deduped markiert'] : []),
    ...(withRepair === 4 ? [] : [`Kinder=${withRepair}`]),
  ])

  // Ein Batch, zwei Eintraege, gleicher Task-Text, verschiedener Kontext: der
  // lokale Dedupe-Schluessel legte sie frueher zusammen, obwohl der persistente
  // Schluessel den Kontext kennt. Zwei Dateien sind zwei Handoffs.
  const beforeBatch = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE parent_id = 'job-dispatch-parent'").n)
  const batch = await dispatchJobs(context, {
    jobs: [
      { role: 'team-lead', task: 'Datei C anpassen', acceptance: 'Oberer Abschnitt ist abgenommen.', context: 'Datei C, oben' },
      { role: 'team-lead', task: 'Datei C anpassen', acceptance: 'Unterer Abschnitt ist abgenommen.', context: 'Datei C, unten' },
    ],
  })
  const afterBatch = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE parent_id = 'job-dispatch-parent'").n)
  check('dispatch.batch_context_is_identity', [
    ...(batch.jobs?.length === 2 ? [] : [`jobs=${batch.jobs?.length}`]),
    ...(new Set((batch.jobs || []).map((job) => job.id)).size === 2 ? [] : ['Batch lieferte dieselbe ID zweimal']),
    ...(afterBatch === beforeBatch + 2 ? [] : [`Kinder ${beforeBatch} → ${afterBatch}`]),
  ])

  let unique = null
  try {
    run(
      `INSERT INTO jobs(id, role, task, state, created_at, dedupe_key)
       VALUES ('job-dupe-probe', 'editor', 'x', 'queued', ?, ?)`,
      at, row.dedupe_key,
    )
  } catch (error) {
    unique = error
  }
  check('dispatch.unique_index', unique ? [] : ['zweiter Job mit gleichem dedupe_key wurde akzeptiert'])
}

// --- 7. Null-Kind-Regel im Gate (nur echte Missionsbaeume) ----------------
addMission('mission-5', 1)
addJob('job-stage', 'orchestrator', { state: 'complete', missionId: 'mission-5', revision: 1, contract: contractFor('orchestrator') })
addJob('job-manager-empty', 'department-manager', { parent: 'job-stage', state: 'complete', missionId: 'mission-5', revision: 1, contract: contractFor('department-manager') })
{
  const tree = treeState('job-stage', 'plan')
  check('gate.manager_without_children', tree.gateFailed === 1 ? [] : [`gateFailed=${tree.gateFailed}`])
}

addJob('job-manager-with-team', 'department-manager', { parent: 'job-stage', state: 'complete', missionId: 'mission-5', revision: 1, contract: contractFor('department-manager') })
addJob('job-editor-leaf', 'editor', { parent: 'job-manager-with-team', state: 'complete', missionId: 'mission-5', revision: 1, contract: contractFor('editor') })
{
  // job-manager-empty bleibt im Baum und bleibt rot; der neue Zweig ist gruen.
  const tree = treeState('job-stage', 'plan')
  check('gate.manager_with_children', tree.gateFailed === 1 ? [] : [`gateFailed=${tree.gateFailed}`])
}

addMission('mission-6', 1)
addJob('job-stage-2', 'orchestrator', { state: 'complete', missionId: 'mission-6', revision: 1, contract: contractFor('orchestrator') })
addJob('job-editor-only', 'editor', { parent: 'job-stage-2', state: 'complete', missionId: 'mission-6', revision: 1, contract: contractFor('editor') })
{
  const tree = treeState('job-stage-2', 'plan')
  check('gate.leaf_without_children', tree.gateFailed === 0 ? [] : [`gateFailed=${tree.gateFailed}`])
}

addJob('job-stage-3', 'orchestrator', { state: 'complete', contract: contractFor('orchestrator') })
addJob('job-synthetic-manager', 'department-manager', { parent: 'job-stage-3', state: 'complete', contract: contractFor('department-manager') })
{
  const tree = treeState('job-stage-3', 'plan')
  check('gate.synthetic_fixture_unaffected', tree.gateFailed === 0 ? [] : [`gateFailed=${tree.gateFailed}`])
}

let failed = 0
for (const result of results) {
  if (result.ok) console.log(`PASS  ${result.name}${result.detail ? ` — ${result.detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${result.name}`)
    for (const fault of result.faults) console.log(`      ${fault}`)
  }
}
console.log(`\nJob-Vertrag: ${results.length - failed}/${results.length} PASS`)
closeDb()
try { rmSync(dir, { recursive: true, force: true }) } catch {}
process.exit(failed === 0 ? 0 : 1)
