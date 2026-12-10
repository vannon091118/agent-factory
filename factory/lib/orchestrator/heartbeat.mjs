// Heartbeat des Managers: Keepalive, Outbox-Zustellung und Warte-Timeout. Er
// ist kein zweiter Wecker; der einzige Kind-End-Wake liegt in der Outbox.
import { all, get, run } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { trace } from '../trace.mjs'
import { saveAgentStatus } from '../agent-state.mjs'
import { purgeExpiredSessions } from '../session-repo.mjs'
import { activeChildren, setJob } from './prompt.mjs'
import { transition } from '../domain/transitions.mjs'
import { dispatchPending } from '../events/dispatcher.mjs'
// Registriert die Handler (job.end, daemon.recover). Import mit Nebenwirkung,
// weil der Dispatcher keine zweite Registry-Datei braucht.
import '../events/handlers.mjs'
import {
  boardWakeText, delegationWaitTimeoutMs, drainBoardWakes, markManagerIdle, pendingBoardWake,
  recentManagerActivity, wakeParent,
} from './manager.mjs'

// Ein begrenzter Outbox-Lauf fuer Aufrufer, die den Weckruf nicht bis zum
// naechsten Heartbeat liegen lassen wollen (Manager-Wait, Init-Recovery).
export async function dispatchOutbox(ctx = {}) {
  return dispatchPending({ limit: 200, ctx })
}

export async function managerHeartbeat(lead, hooks = {}) {
  // Die Archivfrist ist eine Lebenszyklus-Aufgabe, kein UI-Aufraeumen. Der
  // Heartbeat laeuft auch dann, wenn niemand die Session-Liste oeffnet.
  try { purgeExpiredSessions() } catch {}
  // Outbox zuerst: ein liegengelassenes job.end oder ein Neustart-Report wird
  // zugestellt, bevor der Tick den Zustand liest. Der Dispatcher ist bounded,
  // damit der Heartbeat nicht selbst zur Warteschlange wird.
  const wakeCounter = { count: 0 }
  await dispatchPending({ limit: 20, ctx: { messageJob: hooks.messageJob, enqueue: hooks.enqueue, lead, wakeCounter } })

  const activity = recentManagerActivity()
  const waiting = all(
    `SELECT j.id, j.role, j.agent_id, j.parent_id, w.rounds, w.waiting_at FROM jobs j
       JOIN job_waits w ON w.job_id = j.id
      WHERE j.state = 'waiting' ORDER BY j.created_at ASC`,
  )
  let woken = wakeCounter.count
  let timedOut = 0
  for (const job of waiting) {
    const active = activeChildren(job.id)
    const waitAge = job.waiting_at ? Date.now() - new Date(job.waiting_at).getTime() : 0
    const waitTimeout = delegationWaitTimeoutMs()
    if (active.length && waitTimeout > 0 && waitAge > waitTimeout) {
      const at = nowIso()
      const reason = `Delegations-Wartezeit von ${Math.round(waitTimeout / 1000)}s ueberschritten; ${active.length} Kind-Job(s) noch aktiv`
      const blockedNow = transition(job.id, 'block', {
        status: 'blocked', exit: 96, error: reason,
        contract_error: reason, finished_at: at,
      }, { expectState: 'waiting' })
      // Zwischen Snapshot und Write kann der Manager geweckt worden sein.
      // Dann ist der Timeout gegenstandslos und darf weder Wait noch Status
      // ueberschreiben.
      if (!blockedNow.changed) continue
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
  }

  // Board-Wakes: ALLE adressierten Pings des Batches, nicht nur der erste.
  // Vorher wurde pro Tick genau eine Zeile verarbeitet und der Cursor danach
  // auf die neueste gelesene seq gesetzt — zwei Pings in einem Tick hiessen:
  // der zweite war dauerhaft weg. Jetzt laeuft die Liste durch, und was nicht
  // zugestellt werden konnte, bleibt als Pending-Liste erhalten.
  let activityWake = null
  const drained = await drainBoardWakes(activity, async (item) => {
    let payload = {}
    try { payload = JSON.parse(item.data || '{}') } catch {}
    // Ein *laufender* Manager bekommt die Nachricht ueber den stepHook. Ein
    // *wartender* hat keinen Loop: er braucht sie in der Inbox plus Wake.
    const activeLead = get(`SELECT id FROM jobs WHERE role = 'orchestrator' AND state IN ('queued', 'running') LIMIT 1`)
    const waitingLead = get(`SELECT id FROM jobs WHERE role = 'orchestrator' AND state = 'waiting' ORDER BY created_at ASC LIMIT 1`)
    const session = get(`SELECT id FROM sessions WHERE state = 'active' ORDER BY updated_at DESC LIMIT 1`)

    if (!activeLead && waitingLead && session) {
      try {
        const delivered = await (hooks.messageJob || (async () => { throw new Error('heartbeat: messageJob fehlt') }))(waitingLead.id, {
          body: boardWakeText({ type: item.type }, payload),
          source: 'board',
        })
        activityWake = { id: waitingLead.id, woken: delivered.woken }
        await trace('manager.activity_delivered', {
          jobId: waitingLead.id,
          quelle: item.type,
          threadId: payload.threadId || null,
          woken: delivered.woken,
          eventSeq: item.seq,
        })
        return true
      } catch (error) {
        await trace('manager.activity_wake_error', { type: item.type, fehler: error.message, eventSeq: item.seq })
        return false
      }
    }
    if (!activeLead && session) {
      try {
        const wakeJob = await (hooks.enqueue || (async () => { throw new Error('heartbeat: enqueue fehlt') }))({
          role: 'orchestrator',
          sessionId: session.id,
          task: `HEARTBEAT-WAKE: Board-Aktivitaet (${item.type}). Pruefe Thread ${payload.threadId || 'unbekannt'} und den offenen Punkt. Delegiere die Arbeit oder melde blocked mit Grund; kein blosser Statusbericht.`,
          context: 'Heartbeat hat eine an den Orchestrator adressierte Board-Aktivitaet erkannt und keine aktive Manager-Kette gefunden.',
        })
        activityWake = wakeJob
        if (lead) saveAgentStatus(lead, {
          state: 'working',
          summary: `Heartbeat-Wake aus Board-Aktivitaet (${item.type}).`,
          openTasks: JSON.stringify([`board:${payload.threadId || 'unbekannt'}`]),
          knownIssues: '[]',
          checked: '[]',
          handoff: 'Wake-Job wurde aus dem Heartbeat enqueued.',
        }, wakeJob.id)
        await trace('manager.activity_wake', { jobId: wakeJob.id, quelle: item.type, threadId: payload.threadId || null, sessionId: session.id, eventSeq: item.seq })
        return true
      } catch (error) {
        await trace('manager.activity_wake_error', { type: item.type, fehler: error.message, eventSeq: item.seq })
        return false
      }
    }
    // Parken: aktive Kette oder keine Session. Nur einmal pro Ping tracen,
    // sonst schreibt jeder Tick dieselbe Zeile erneut.
    if (!item.pending) {
      await trace('manager.activity_pending', {
        type: item.type,
        grund: activeLead ? 'aktive Manager-Kette' : 'keine aktive Session',
        eventSeq: item.seq,
      })
    }
    return false
  })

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
    boardDelivered: drained.delivered,
    boardParked: drained.remaining,
    activeManagers,
  }
  run(
    `INSERT INTO meta(key, value) VALUES ('manager_heartbeat', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(info),
  )
  // Den Cursor schreibt drainBoardWakes: es weiss, was zugestellt wurde und
  // was parkt. Ein zweiter Schreiber hier waere eine zweite Wahrheit.
  if (woken || activity.rows.length) {
    await trace('manager.heartbeat', info)
  }
  return info
}
