// Persistenz und Ausfuehrung des optionalen Team-Meetings. Das Battle selbst
// bleibt das validierte JSON aus `battle.mjs`; hier liegen nur Adresse, Job,
// Status und der Missionsbezug. Ein Neustart darf eine Freigabe nicht verlieren.
import { get, run } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { badRequest } from '../domain/errors.mjs'
import { parseBattle, runBattle, validateBattle } from './battle.mjs'
import { reportStage } from './report.mjs'
import { withMissionLock } from './lock.mjs'

function invalid(battle) {
  const check = validateBattle(battle)
  return Object.assign(
    new Error(`Battle ungueltig: ${check.errors[0] || 'unbekannt'}`),
    { code: 'battle_invalid', feld: 'battle' },
  )
}

export function saveBattle(battle, { jobId = null, sessionId = null } = {}) {
  const check = validateBattle(battle)
  if (!check.ok) throw invalid(battle)
  const at = nowIso()
  run(
    `INSERT INTO battles(id, mission_id, session_id, catalog_id, job_id, status, battle_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       mission_id = excluded.mission_id,
       session_id = COALESCE(excluded.session_id, battles.session_id),
       catalog_id = excluded.catalog_id,
       job_id = COALESCE(excluded.job_id, battles.job_id),
       status = excluded.status,
       battle_json = excluded.battle_json,
       updated_at = excluded.updated_at`,
    battle.id,
    battle.missionId || null,
    sessionId || null,
    battle.catalogId,
    jobId || null,
    battle.status,
    JSON.stringify(battle),
    at,
    at,
  )
  return battle
}

export function getBattle(id) {
  const row = get('SELECT * FROM battles WHERE id = ?', String(id || ''))
  if (!row) return null
  return parseBattle(row.battle_json)
}

export function battleForMission(missionId) {
  const row = get(
    'SELECT battle_json FROM battles WHERE mission_id = ? ORDER BY created_at DESC LIMIT 1',
    String(missionId || ''),
  )
  if (!row) return null
  return parseBattle(row.battle_json)
}

function missionIdOf(job) {
  return job?.missionId || job?.mission_id || null
}

function sessionIdOf(job) {
  return job?.sessionId || job?.session_id || null
}

async function markAwaiting(battle, job) {
  const missionId = battle.missionId
  if (!missionId) return
  // Der Missionszustand hat einen Besitzer. Battle-Update und Stufenbericht
  // laufen durch denselben Lock wie Start, Resume und Advance.
  await withMissionLock(async () => {
    const at = nowIso()
    const stage = 'team-meeting'
    run(
      `UPDATE missions SET state = 'blocked', stage = ?, stage_index = 0, stall_at = NULL, updated_at = ? WHERE id = ?`,
      stage, at, missionId,
    )
    run(
      `UPDATE mission_stages SET state = 'awaiting_approval', job_id = COALESCE(job_id, ?), error = NULL, updated_at = ?
       WHERE mission_id = ? AND stage = ?`,
      job.id, at, missionId, stage,
    )
    await reportStage(
      missionId,
      stage,
      `Battle ${battle.id} gespeichert. ${battle.answers.length} Antworten, ${battle.vote.ballots.length} Stimmen, Ergebnis ${battle.vote.outcome}. Wartet auf Nutzer-Freigabe.`,
      'runtime',
      job.id,
    )
  })
}

async function markFailed(missionId, job, error) {
  if (!missionId) return
  await withMissionLock(async () => {
    const at = nowIso()
    const text = String(error?.message || error || 'unbekannter Fehler').slice(0, 500)
    run(
      `UPDATE missions SET state = 'blocked', stage = 'team-meeting', stage_index = 0, stall_at = NULL, updated_at = ? WHERE id = ?`,
      at, missionId,
    )
    run(
      `UPDATE mission_stages SET state = 'failed', job_id = COALESCE(job_id, ?), error = ?, updated_at = ?
       WHERE mission_id = ? AND stage = 'team-meeting'`,
      job?.id || null, text, at, missionId,
    )
    await reportStage(missionId, 'team-meeting', `Team-Meeting fehlgeschlagen: ${text}`, 'runtime', job?.id || null)
  })
}

/**
 * Fuehrt den Job `team_meeting` aus: Kontext lesen, fuenf Antworten und fuenf
 * Stimmen holen, Battle validieren und persistieren. Der Job endet danach;
 * die Mission bleibt bis zur Nutzer-Freigabe blockiert. Kein normaler
 * Denker-Prompt, kein Agent-Contract.
 */
export async function executeTeamMeetingJob(job, deps = {}) {
  const missionId = missionIdOf(job)
  try {
    let payload = null
    try {
      payload = JSON.parse(String(job?.context || '{}'))?.battle || null
    } catch {
      throw badRequest('Team-Meeting-Kontext ist kein gueltiges JSON')
    }
    if (!payload?.catalog) throw badRequest('Team-Meeting ohne Fragenkatalog')
    if (!Array.isArray(payload.pins) || payload.pins.length !== 5) {
      throw badRequest('Team-Meeting braucht genau fuenf Pins')
    }
    const battleFn = deps.runBattle || runBattle
    const result = await battleFn({
      catalog: payload.catalog,
      pins: payload.pins,
      missionId,
      deps: {
        ...deps,
        jobId: job.id,
        sessionId: sessionIdOf(job),
      },
    })
    saveBattle(result.battle, { jobId: job.id, sessionId: sessionIdOf(job) })
    await markAwaiting(result.battle, job)
    return result
  } catch (error) {
    await markFailed(missionId, job, error)
    throw error
  }
}

// Test- und Betriebsnaht fuer den Worker. Der Standard ist die echte
// Ausfuehrung; ein Test kann nur den Battle-Aufruf ersetzen, nicht die
// Persistenz- und Missionsschritte ueberspringen.
let battleExecutor = executeTeamMeetingJob

export function configureBattleExecutor(fn) {
  battleExecutor = typeof fn === 'function' ? fn : executeTeamMeetingJob
}

export function executeConfiguredBattleJob(job, deps = {}) {
  return battleExecutor(job, deps)
}
