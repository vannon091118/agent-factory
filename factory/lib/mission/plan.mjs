// Der Erwartungsplan einer Mission: Schritte, Abhaengigkeiten, pruefbares
// Ergebnis. Persistiert in mission_steps, versioniert in mission_revisions.
// Kein Modellaufruf, kein Lock — der Aufrufer haelt den Missions-Lock oder ist
// der Heartbeat.
//
// Zuordnung Schritt -> Stufe: Die Schritt-ID traegt die Stufe als Praefix
// (`implement:api`, `harden:doku`). Ohne Praefix gehoert der Schritt zur
// Implementierung. Damit braucht die Plantabelle keine zweite Stufenspalte,
// und ein unbekanntes Praefix faellt in der Validierung auf.
import { all, get, run, tx } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { planProblem } from '../domain/contract.mjs'
import { MISSION_STAGES } from './stages.mjs'

const STAGE_IDS = MISSION_STAGES.map((stage) => stage.id)
export const DEFAULT_STEP_STAGE = 'implement'

// Endabnahme und Push sind der Vertrag der Mission, keine Arbeitspakete:
// sie laufen auch dann, wenn der Plan fuer sie keinen Schritt nennt.
const MANDATORY_STAGES = new Set(['final-gate', 'push'])

export function stepStage(id) {
  const text = String(id || '')
  const cut = text.indexOf(':')
  if (cut <= 0) return DEFAULT_STEP_STAGE
  const prefix = text.slice(0, cut)
  return STAGE_IDS.includes(prefix) ? prefix : DEFAULT_STEP_STAGE
}

export function validatePlan(plan) {
  return planProblem(plan, STAGE_IDS)
}

export function normalizePlan(plan) {
  return {
    steps: plan.steps.map((step, index) => ({
      id: String(step.id).trim(),
      ordinal: index,
      title: String(step.title).trim(),
      purpose: String(step.purpose || '').trim(),
      depends_on: [...new Set(step.depends_on.map((dep) => String(dep).trim()))],
      expected_result: String(step.expected_result).trim(),
      acceptance: String(step.acceptance).trim(),
    })),
  }
}

// mission_steps.id ist ein globaler PK. Schritt-IDs sind es nicht — zwei
// Missionen und zwei Revisionen duerfen beide `implement:api` planen. Deshalb
// wird der Zeilen-PK mit Mission UND Revision namespaced und beim Lesen wieder
// abgeschnitten.
const rowId = (missionId, revision, stepId) => `${missionId}:${revision}:${stepId}`
const stepIdFromRow = (missionId, revision, id) => {
  const prefix = `${missionId}:${revision}:`
  return String(id).startsWith(prefix) ? String(id).slice(prefix.length) : String(id)
}

function parseDependencies(missionId, revision, raw) {
  try {
    const parsed = JSON.parse(String(raw || '[]'))
    return Array.isArray(parsed)
      ? parsed.map((dep) => stepIdFromRow(missionId, revision, dep))
      : []
  } catch {
    return []
  }
}

export function loadPlan(missionId, revision) {
  const rev = Number(revision) || 1
  const rows = all(
    'SELECT * FROM mission_steps WHERE mission_id = ? AND revision = ? ORDER BY ordinal ASC',
    missionId,
    rev,
  )
  if (!rows.length) return null
  return {
    mission_id: missionId,
    revision: rev,
    steps: rows.map((row) => ({
      id: stepIdFromRow(missionId, rev, row.id),
      ordinal: row.ordinal,
      title: row.title,
      purpose: row.purpose,
      depends_on: parseDependencies(missionId, rev, row.depends_on),
      expected_result: row.expected_result,
      acceptance: row.acceptance,
      state: row.state,
      job_id: row.job_id,
    })),
  }
}

export function planSteps(mission) {
  if (!mission?.id) return null
  return loadPlan(mission.id, mission.revision)
}

// Schreibt den Plan einer Revision. Dieselbe Revision wird ersetzt (Replanning
// ist ein Update, keine zweite Wahrheit); aeltere Revisionen bleiben lesbar.
export function writePlan(missionId, revision, plan, meta = {}) {
  const issue = validatePlan(plan)
  if (issue) throw Object.assign(new Error(issue), { code: 'invalid_plan' })
  const normalized = normalizePlan(plan)
  const rev = Number(revision) || 1
  const at = nowIso()
  tx(() => {
    run('DELETE FROM mission_steps WHERE mission_id = ? AND revision = ?', missionId, rev)
    for (const step of normalized.steps) {
      run(
        `INSERT INTO mission_steps(id, mission_id, revision, ordinal, title, purpose, depends_on,
           expected_result, acceptance, state, job_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, ?)`,
        rowId(missionId, rev, step.id),
        missionId,
        rev,
        step.ordinal,
        step.title,
        step.purpose,
        JSON.stringify(step.depends_on.map((dep) => rowId(missionId, rev, dep))),
        step.expected_result,
        step.acceptance,
        at,
      )
    }
    run(
      `INSERT INTO mission_revisions(mission_id, revision, scope, acceptance, plan_json, author, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(mission_id, revision) DO UPDATE SET
         scope = excluded.scope,
         acceptance = excluded.acceptance,
         plan_json = excluded.plan_json,
         author = excluded.author`,
      missionId,
      rev,
      String(meta.scope || ''),
      String(meta.acceptance || ''),
      JSON.stringify(normalized.steps),
      String(meta.author || 'orchestrator'),
      at,
    )
  })
  return loadPlan(missionId, rev)
}

// Historie ohne Plan: eine Scope-Revision ist auch dann eine Revision, wenn
// (noch) kein Plan dazu existiert. Alte Planstaende werden nicht ueberschrieben.
export function recordRevision(missionId, { revision, scope = '', acceptance = '', author = 'user' } = {}) {
  const rev = Number(revision) || 1
  run(
    `INSERT INTO mission_revisions(mission_id, revision, scope, acceptance, plan_json, author, created_at)
     VALUES (?, ?, ?, ?, '[]', ?, ?)
     ON CONFLICT(mission_id, revision) DO UPDATE SET
       scope = excluded.scope,
       acceptance = excluded.acceptance,
       author = excluded.author`,
    missionId,
    rev,
    String(scope || ''),
    String(acceptance || ''),
    String(author || 'user'),
    nowIso(),
  )
  return get('SELECT * FROM mission_revisions WHERE mission_id = ? AND revision = ?', missionId, rev)
}

export function revisionHistory(missionId) {
  return all(
    'SELECT revision, scope, acceptance, plan_json, author, created_at FROM mission_revisions WHERE mission_id = ? ORDER BY revision ASC',
    missionId,
  )
}

function dependenciesComplete(step, byId) {
  return (step.depends_on || []).every((dep) => byId.get(dep)?.state === 'complete')
}

// Naechste ausfuehrbare Stufe. null heisst: es gibt Arbeit fuer eine Stufe,
// aber ihre Abhaengigkeiten sind nicht erfuellt — der Aufrufer blockt sichtbar,
// statt blind weiterzuziehen.
export function nextStageIndex(missionId, revision, currentIndex, { completedStage = null } = {}) {
  const plan = loadPlan(missionId, revision)
  const start = Number(currentIndex) + 1
  if (!plan) return start
  // Die Stufe, die gerade abgenommen wird, zaehlt fuer die Abhaengigkeiten
  // schon als complete — sonst blockt eine Kette, die nur von dieser Stufe
  // abhaengt, im selben Uebergang, in dem sie erfuellt wurde.
  const steps = plan.steps.map((step) =>
    completedStage && stepStage(step.id) === completedStage ? { ...step, state: 'complete' } : step,
  )
  const byId = new Map(steps.map((step) => [step.id, step]))
  const byStage = new Map()
  for (const step of steps) {
    const stage = stepStage(step.id)
    if (!byStage.has(stage)) byStage.set(stage, [])
    byStage.get(stage).push(step)
  }
  for (let index = start; index < MISSION_STAGES.length; index += 1) {
    const stage = MISSION_STAGES[index]
    const own = byStage.get(stage.id) || []
    if (!own.length) {
      if (MANDATORY_STAGES.has(stage.id)) return index
      continue
    }
    if (own.every((step) => step.state === 'complete')) continue
    if (own.some((step) => dependenciesComplete(step, byId))) return index
    return null
  }
  return MISSION_STAGES.length
}

// Eine abgenommene Stufe schliesst ihre Schritte ab — nur so werden
// Abhaengigkeiten spaeterer Schritte ueberhaupt erfuellbar.
export function completeStepsForStage(missionId, revision, stageId, jobId = null) {
  const steps = (loadPlan(missionId, revision)?.steps || []).filter((step) => stepStage(step.id) === stageId)
  if (!steps.length) return 0
  let changed = 0
  for (const step of steps) {
    if (step.state === 'complete') continue
    const result = run(
      `UPDATE mission_steps SET state = 'complete', job_id = COALESCE(job_id, ?)
       WHERE id = ? AND mission_id = ? AND revision = ?`,
      jobId,
      rowId(missionId, Number(revision) || 1, step.id),
      missionId,
      Number(revision) || 1,
    )
    changed += Number(result.changes || 0)
  }
  return changed
}
