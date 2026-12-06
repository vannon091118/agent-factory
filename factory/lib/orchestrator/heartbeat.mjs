// Heartbeat des Managers: Keepalive, Wake und Warte-Timeout. Er bekommt seine
// Ausgaenge explizit, damit manager.mjs nicht zurueckimportieren muss.
import { all, get, run } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { trace } from '../trace.mjs'
import { saveAgentStatus } from '../agent-state.mjs'
import { activeChildren, setJob } from './prompt.mjs'
import {
  WAKE_TYPES, boardWakeText, delegationWaitTimeoutMs, markManagerIdle, pendingBoardWake,
  recentManagerActivity, setPendingBoardWake, wakeParent, wakesManager,
} from './manager.mjs'
export async function managerHeartbeat(lead, hooks = {}) {
  const activity = recentManagerActivity()
  const previousPending = pendingBoardWake()
  const waiting = all(
    `SELECT j.id, j.role, j.agent_id, j.parent_id, w.rounds, w.waiting_at FROM jobs j
       JOIN job_waits w ON w.job_id = j.id
      WHERE j.state = 'waiting' ORDER BY j.created_at ASC`,
  )
  let woken = 0
  let timedOut = 0
  for (const job of waiting) {
    const active = activeChildren(job.id)
    const waitAge = job.waiting_at ? Date.now() - new Date(job.waiting_at).getTime() : 0
    const waitTimeout = delegationWaitTimeoutMs()
    if (active.length && waitTimeout > 0 && waitAge > waitTimeout) {
      const at = nowIso()
      const reason = `Delegations-Wartezeit von ${Math.round(waitTimeout / 1000)}s ueberschritten; ${active.length} Kind-Job(s) noch aktiv`
      setJob(job.id, {
        state: 'blocked', status: 'blocked', exit: 96, error: reason,
        contract_error: reason, finished_at: at,
      })
      run('DELETE FROM job_waits WHERE job_id = ?', job.id)
      const agent = job.agent_id ? get('SELECT * FROM agents WHERE id = ?', job.agent_id) : null
      if (agent && agent.state === 'active') {
        saveAgentStatus(agent, {
          state: 'blocked',
          summary: reason,
          openTasks: JSON.stringify(active.map((child) => `${child.role}:${child.id}`)),
          knownIssues: JSON.stringify([reason]),
          checked: '[]',
          handoff: 'Manager wurde nach Warte-Timeout blockiert; Kinder laufen weiter, der Baum bleibt sichtbar.',
        }, job.id)
      }
      await trace('manager.wait_timeout', { jobId: job.id, role: job.role, aktiv: active.map((child) => child.id), waitAgeMs: waitAge })
      await wakeParent(job.parent_id, 'timeout')
      timedOut += 1
      continue
    }
    const agent = job.agent_id ? get('SELECT * FROM agents WHERE id = ?', job.agent_id) : null
    const status = job.agent_id ? get('SELECT state, summary FROM agent_status WHERE agent_id = ?', job.agent_id) : null
    if (agent && agent.state === 'active' && (status?.state !== 'idle' || !/wartet/i.test(status?.summary || ''))) {
      // Zwischen Snapshot und Write kann der Job bereits geweckt worden sein.
      if (get('SELECT state FROM jobs WHERE id = ?', job.id)?.state === 'waiting') {
        markManagerIdle(agent, job.id, job.rounds)
      }
    }
    // Der Wake haengt nicht am Event-Cursor: ein bereits konsumiertes
    // job.end darf einen terminalen Kind-Baum nicht fuer immer schlafen
    // lassen. Der Cursor dient der Anzeige, nicht der Korrektheit.
    if (await wakeParent(job.id, 'heartbeat')) woken += 1
  }
  // Ein komplett idle Orchestrator wird nicht durch jeden Queue-Job geweckt:
  // die Worker erledigen ihn. Wohl aber durch einen Board-Ping, der an ihn
  // adressiert ist. Genau dafuer gibt es einen expliziten Wake-Job; ohne
  // Session koennte dieser Manager nicht delegieren und wird nur getract.
  let boardWake = activity.rows.find((row) => WAKE_TYPES.has(row.type) && wakesManager(row))
  // Ein Ping, der waehrend einer aktiven Manager-Kette ankam, wird nicht durch
  // den Cursor verschluckt: er bleibt als Pending liegen und wird nach dem
  // Ende der Kette erneut versucht.
  if (!boardWake && previousPending) {
    boardWake = { type: previousPending.type, data: previousPending.data, seq: previousPending.seq }
  }
  let activityWake = null
  if (boardWake) {
    let payload = {}
    try { payload = JSON.parse(boardWake.data || '{}') } catch {}
    // Ein *laufender* Manager bekommt die Nachricht ueber den stepHook. Ein
    // *wartender* hat keinen Loop: er braucht sie in der Inbox plus Wake.
    // Frueher zaehlte 'waiting' als aktiv, also lag der Ping bis zum
    // Missionsende im Parkplatz und der Nutzer hoerte nichts.
    const activeLead = get(`SELECT id FROM jobs WHERE role = 'orchestrator' AND state IN ('queued', 'running') LIMIT 1`)
    const waitingLead = get(`SELECT id FROM jobs WHERE role = 'orchestrator' AND state = 'waiting' ORDER BY created_at ASC LIMIT 1`)
    const session = get(`SELECT id FROM sessions WHERE state = 'active' ORDER BY updated_at DESC LIMIT 1`)

    if (!activeLead && waitingLead && session) {
      try {
        const delivered = await (hooks.messageJob || (async () => { throw new Error('heartbeat: messageJob fehlt') }))(waitingLead.id, {
          body: boardWakeText(boardWake, payload),
          source: 'board',
        })
        setPendingBoardWake(null)
        activityWake = { id: waitingLead.id, woken: delivered.woken }
        await trace('manager.activity_delivered', {
          jobId: waitingLead.id,
          quelle: boardWake.type,
          threadId: payload.threadId || null,
          woken: delivered.woken,
          eventSeq: boardWake.seq,
        })
      } catch (error) {
        await trace('manager.activity_wake_error', { type: boardWake.type, fehler: error.message })
      }
    } else if (!activeLead && session) {
      try {
        activityWake = await (hooks.enqueue || (async () => { throw new Error('heartbeat: enqueue fehlt') }))({
          role: 'orchestrator',
          sessionId: session.id,
          task: `HEARTBEAT-WAKE: Board-Aktivitaet (${boardWake.type}). Pruefe Thread ${payload.threadId || 'unbekannt'} und den offenen Punkt. Delegiere die Arbeit oder melde blocked mit Grund; kein blosser Statusbericht.`,
          context: 'Heartbeat hat eine an den Orchestrator adressierte Board-Aktivitaet erkannt und keine aktive Manager-Kette gefunden.',
        })
        setPendingBoardWake(null)
        if (lead) saveAgentStatus(lead, {
          state: 'working',
          summary: `Heartbeat-Wake aus Board-Aktivitaet (${boardWake.type}).`,
          openTasks: JSON.stringify([`board:${payload.threadId || 'unbekannt'}`]),
          knownIssues: '[]',
          checked: '[]',
          handoff: 'Wake-Job wurde aus dem Heartbeat enqueued.',
        }, activityWake.id)
        await trace('manager.activity_wake', { jobId: activityWake.id, quelle: boardWake.type, threadId: payload.threadId || null, sessionId: session.id, eventSeq: boardWake.seq })
      } catch (error) {
        await trace('manager.activity_wake_error', { type: boardWake.type, fehler: error.message })
      }
    } else {
      setPendingBoardWake({
        type: boardWake.type,
        data: JSON.stringify(payload),
        seq: boardWake.seq,
        at: previousPending?.seq === boardWake.seq ? previousPending.at : nowIso(),
      })
      if (!previousPending || previousPending.seq !== boardWake.seq) {
        await trace('manager.activity_pending', {
          type: boardWake.type,
          grund: activeLead ? 'aktive Manager-Kette' : 'keine aktive Session',
          eventSeq: boardWake.seq,
        })
      }
    }
  }
  const activeManagers = Number(get(
    `SELECT COUNT(*) AS n FROM jobs WHERE role IN ('orchestrator', 'department-manager', 'team-lead') AND state IN ('queued', 'running')`,
  )?.n || 0)
  const info = {
    at: hooks.heartbeatAt ? hooks.heartbeatAt() : null,
    orchestrator: lead?.id || null,
    orchestratorState: lead?.state || null,
    activity: activity.rows.length,
    lastActivityAt: activity.rows.at(-1)?.at || null,
    waiting: waiting.length,
    woken,
    timedOut,
    activityWake: activityWake?.id || null,
    boardPending: pendingBoardWake()?.seq || null,
    activeManagers,
  }
  run(
    `INSERT INTO meta(key, value) VALUES ('manager_heartbeat', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(info),
  )
  run(`INSERT INTO meta(key, value) VALUES ('manager_activity_cursor', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`, String(activity.newest))
  if (woken || activity.rows.length) {
    await trace('manager.heartbeat', info)
  }
  return info
}
