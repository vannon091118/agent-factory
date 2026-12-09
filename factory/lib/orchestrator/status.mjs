// Der Status-Payload ist eine reine Lese-Fassade ueber DB, Zustand und
// Konfiguration. Er gehoert nicht in den Worker-Pool, sondern hierher:
// der Orchestrator reicht nur seinen `state` hinein.
import { config } from '../store.mjs'
import { all, get } from '../db.mjs'
import { modelConfig } from '../router.mjs'
import { modelScores } from '../model-router.mjs'
import { activeProvider } from '../providers.mjs'
import { jobFromRow, agentFromRow } from '../records.mjs'
import { agentStatuses } from '../agent-state.mjs'
import { missionSummary } from '../mission.mjs'
import { releaseSummary } from '../release-service.mjs'

// Feldnamen und Reihenfolge sind HTTP-Vertrag (server.mjs /api/status, UI).
// Nichts hier umsortieren, nichts umbenennen, nichts weglassen.
export function statusFor(state, sessionId = '') {
  const model = modelConfig()
  let host = ''
  try {
    host = new URL(model.baseUrl).host
  } catch {
    host = model.baseUrl
  }
  // Eine Session-Sicht muss auch die Jobs dieser Session liefern. Vorher wurde
  // global auf 50 geschnitten und erst in der UI gefiltert: bei vielen Sessions
  // war das Buero leer, obwohl die gewaehlte Session Arbeit hatte.
  const jobRows = sessionId
    ? all('SELECT * FROM jobs WHERE session_id = ? ORDER BY created_at DESC LIMIT 50', sessionId)
    : all('SELECT * FROM jobs ORDER BY created_at DESC LIMIT 50')
  const jobs = jobRows.map(jobFromRow)
  const rawJob = new Map(jobRows.map((row) => [row.id, row]))
  // Veraltet ist abgeleitet: Job-Revision < Mission-Revision. Keine Spalte,
  // kein Loeschen — die Akte zeigt den Unterschied nur an.
  const missionRevisions = new Map(
    all('SELECT id, revision FROM missions').map((row) => [row.id, Number(row.revision) || 1]),
  )
  // Kinderzahl je Job: die Akte und der Graph sollen nicht raten muessen.
  const childCounts = new Map(
    all('SELECT parent_id, COUNT(*) AS n FROM jobs WHERE parent_id IS NOT NULL GROUP BY parent_id')
      .map((row) => [row.parent_id, row.n]),
  )
  // Ein Block ohne Owner ist eine Anzeige, keine Eskalation. Solange B4 keinen
  // Schreiber hat, bleibt das Feld `null` und die UI sagt "nicht erfasst".
  const missions = missionSummary(sessionId)
  if (missions?.current?.id) {
    const esc = get(
      `SELECT id, cause, severity, owner, next_action, state FROM escalations
       WHERE mission_id = ? AND state != 'resolved' ORDER BY created_at DESC LIMIT 1`,
      missions.current.id,
    )
    missions.current.escalation = esc
      ? { id: esc.id, cause: esc.cause, severity: esc.severity, owner: esc.owner, nextAction: esc.next_action, state: esc.state }
      : null
  }
  const threads = get('SELECT COUNT(*) AS n FROM threads').n
  const open = get(`SELECT COUNT(*) AS n FROM threads WHERE status = 'open'`).n
  const receipts = get(
    `SELECT
       SUM(CASE WHEN delivered_at IS NOT NULL THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN fetched_at IS NOT NULL THEN 1 ELSE 0 END) AS fetched,
       SUM(CASE WHEN seen_at IS NOT NULL THEN 1 ELSE 0 END) AS seen,
       SUM(CASE WHEN answered_at IS NOT NULL THEN 1 ELSE 0 END) AS done,
       SUM(CASE WHEN delivered_at IS NOT NULL AND fetched_at IS NULL THEN 1 ELSE 0 END) AS pings
     FROM receipts`,
  )
  const agents = all('SELECT * FROM agents ORDER BY created_at ASC, rowid ASC').map(agentFromRow)
  // Blockierte Arbeit ist kein Queue-Eintrag. Sie braucht eigene Zahlen, sonst
  // meldet die Oberflaeche Ruhe, waehrend Missionen auf eine Entscheidung warten.
  const blockedMissions = get(`SELECT COUNT(*) AS n FROM missions WHERE state = 'blocked'`).n
  const blockedJobs = get(`SELECT COUNT(*) AS n FROM jobs WHERE state = 'blocked'`).n
  const openEscalations = get(`SELECT COUNT(*) AS n FROM escalations WHERE state != 'resolved'`).n
  // parentId wird fuer den Delegationsgraphen gebraucht: laufende und wartende
  // Manager sind sonst als Kante unsichtbar, obwohl der Baum sie kennt.
  const runningJobs = all(
    `SELECT id, role, parent_id, started_at FROM jobs WHERE state = 'running'${sessionId ? ' AND session_id = ?' : ''} ORDER BY started_at ASC`,
    ...(sessionId ? [sessionId] : []),
  ).map((row) => ({ id: row.id, role: row.role, parentId: row.parent_id || null, startedAt: row.started_at }))
  const waitingJobs = all(
    `SELECT id, role, parent_id, started_at FROM jobs WHERE state = 'waiting'${sessionId ? ' AND session_id = ?' : ''} ORDER BY started_at ASC`,
    ...(sessionId ? [sessionId] : []),
  ).map((row) => ({ id: row.id, role: row.role, parentId: row.parent_id || null, startedAt: row.started_at }))
  let managerHeartbeatInfo = null
  try { managerHeartbeatInfo = JSON.parse(get(`SELECT value FROM meta WHERE key = 'manager_heartbeat'`)?.value || 'null') } catch {}

  return {
    ok: true,
    heartbeatAt: state.heartbeatAt,
    heartbeatAgeMs: state.heartbeatAt ? Date.now() - new Date(state.heartbeatAt).getTime() : null,
    gestartet: state.startedAt,
    run: state.runId,
    runSource: process.env.FACTORY_RUN_SOURCE || 'host',
    entryMode: config.entryMode || 'orchestrator',
    orchestratorOnly: (config.entryMode || 'orchestrator') === 'orchestrator',
    missions,
    release: releaseSummary(),
    modell: model.id,
    provider: {
      id: activeProvider().id,
      name: activeProvider().name,
      free: activeProvider().free,
      retired: activeProvider().retired,
      auth: activeProvider().auth,
      model: model.id,
      host,
    },
    running: runningJobs[0]?.id || null,
    runningJobs,
    waitingJobs,
    managerHeartbeat: managerHeartbeatInfo,
    queue: get(`SELECT COUNT(*) AS n FROM jobs WHERE state = 'queued'`).n,
    blockedMissions,
    blockedJobs,
    openEscalations,
    jobs: jobs.map((j) => ({
      id: j.id,
      role: j.role,
      parentId: j.parentId || null,
      missionId: rawJob.get(j.id)?.mission_id || null,
      revision: rawJob.get(j.id)?.revision ?? null,
      stale: Boolean(rawJob.get(j.id)?.mission_id &&
        Number(rawJob.get(j.id)?.revision ?? 0) < (missionRevisions.get(rawJob.get(j.id)?.mission_id) || 0)),
      superseded: rawJob.get(j.id)?.superseded_by !== null && rawJob.get(j.id)?.superseded_by !== undefined,
      supersededBy: rawJob.get(j.id)?.superseded_by ?? null,
      acceptance: String(rawJob.get(j.id)?.acceptance || '').slice(0, 200),
      childCount: childCounts.get(j.id) || 0,
      provider: j.provider || null,
      replacesJobId: j.replacesJobId || null,
      sessionId: j.sessionId || null,
      workspace: j.workspace || null,
      state: j.state,
      status: j.status || null,
      exit: j.exit ?? null,
      // Ohne error im Status-Payload kann die UI einen blockierten Job nicht
      // erklaeren; sie zeigte nur "blocked · exit 96" ohne Grund.
      error: j.error || null,
      cancelRequested: Boolean(j.cancelRequested),
      createdAt: j.createdAt,
      finishedAt: j.finishedAt || null,
      threadId: j.threadId || null,
      agentId: j.agentId || null,
      targetAgentKey: j.targetAgentKey || null,
      guildIdentityId: j.guildIdentityId || null,
      key: j.key || null,
      tokens: j.usage?.prompt_tokens || 0,
      completion: j.usage?.completion_tokens || 0,
      promptChars: (j.task || '').length + (j.context || '').length,
      contextBytes: j.contextBytes || 0,
      model: j.model || model.id,
      task: (j.task || '').slice(0, 90),
      contextWindow: modelConfig(j.model, j.provider).contextWindow,
      startedAt: j.startedAt || null,
    })),
    board: {
      threads,
      open,
      pings: receipts.pings || 0,
      delivered: receipts.delivered || 0,
      fetched: receipts.fetched || 0,
      seen: receipts.seen || 0,
      done: receipts.done || 0,
    },
    roles: state.roleModes,
    dynamic: Object.keys(state.dynamicRoles),
    models: modelScores().slice(0, 12),
    agents: agents.filter((a) => a.state === 'active'),
    statuses: agentStatuses(),
    agentTotal: agents.length,
  }
}
