// Orchestrator: Queue (bis zu config.workers parallel), Vertragspruefung,
// Rollen-Anpassung, Board und Heartbeat. Eine Datenbank, kein Fremdprojekt.
import path from 'node:path'
import {
  config,
  ROOT,
  WAREHOUSE,
  nowIso,
  newId,
  readJson,
} from './store.mjs'
import { all, get, run, tx, DB_FILE, startRun, endRun, closeDb, integrity } from './db.mjs'
import { trace } from './trace.mjs'
import { loadRole, contractReminder, listRoles, roleTemplate } from './roles.mjs'
import { chat } from './llm.mjs'
import { modelConfig } from './router.mjs'
import { activeProvider, activeProviderId } from './providers.mjs'
import { capabilityInputBytes } from './model-capabilities.mjs'
import { chooseRoute, recordModelOutcome, releaseRoute, modelScores } from './model-router.mjs'
import { jobFromRow, agentFromRow, agentStatusFromRow, threadFromRow } from './records.mjs'
import { agentStatuses, saveAgentStatus, statusForContract, statusForJobError } from './agent-state.mjs'
import { boardDigest, routeUserPrompt, freshBoardNotes, freshApprovalNote } from './board-context.mjs'
import { ensureAgent, agentsList as agentsListIn, retireAgentIn, spawnAgentIn } from './agent-repo.mjs'
import { boardPostIn, commentOnThread, fetchThread, readThread, closeThread, threads } from './board-repo.mjs'
import { boundWorkspace, sessionDigest, recordSessionNote, getSession } from './session-repo.mjs'
import { getWorkspace } from './workspaces.mjs'
import { advanceMissions, missionSummary } from './mission.mjs'
export { commentOnThread, fetchThread, readThread, closeThread, threads } from './board-repo.mjs'

const CONTRACT_FILE = path.join(WAREHOUSE, 'contracts', 'output.json')

const state = {
  contractSchema: null,
  startedAt: nowIso(),
  dynamicRoles: {},
  roleModes: {},
  roleStats: {},
  runId: null,
  heartbeatAt: null,
  heartbeatTimer: null,
  shuttingDown: false,
}

const work = { active: 0 }

function statusToExit(status) {
  if (status === 'complete' || status === 'complete_with_warnings') return 0
  return 96
}

export function extractContract(text) {
  const idx = String(text || '').lastIndexOf('CONTRACT:')
  if (idx < 0) {
    // Manche Modelle lassen die Markerzeile weg, liefern aber einen sauberen
    // JSON-Block. Nur Objekte mit role+status+board gelten als Contract.
    const blocks = [...String(text || '').matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].reverse()
    for (const block of blocks) {
      try {
        const parsed = JSON.parse(block[1].trim())
        if (parsed && typeof parsed === 'object' && parsed.role && parsed.status && parsed.board) return parsed
      } catch {}
    }
    return null
  }
  const tail = String(text).slice(idx + 'CONTRACT:'.length)
  const fenced = tail.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidates = [fenced?.[1], tail].filter(Boolean)
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate.trim())
    } catch {}
    // Modelle liefern den Contract oft als blankes JSON ohne Codefence.
    const start = candidate.indexOf('{')
    if (start < 0) continue
    let depth = 0
    let inString = false
    let escaped = false
    for (let i = start; i < candidate.length; i++) {
      const char = candidate[i]
      if (inString) {
        if (escaped) escaped = false
        else if (char === '\\') escaped = true
        else if (char === '"') inString = false
        continue
      }
      if (char === '"') inString = true
      else if (char === '{') depth += 1
      else if (char === '}') {
        depth -= 1
        if (depth === 0) {
          try {
            return JSON.parse(candidate.slice(start, i + 1))
          } catch {
            break
          }
        }
      }
    }
  }
  return null
}

function validateContract(schema, role, contract) {
  if (!contract || typeof contract !== 'object') return 'CONTRACT-Block fehlt oder ist kein JSON'
  if (Number(schema?.version) !== 1) return `Contract-Schema-Version ${schema?.version ?? 'fehlt'}, erwartet 1`
  const contractVersion = contract.version ?? schema?.version
  if (Number(contractVersion) !== 1) return `Contract-Version ${contractVersion ?? 'fehlt'}, erwartet 1`
  // Der Schema-Anker ist global v1; ein Job-Contract darf dieselbe Version
  // explizit tragen. Fehlt das Feld, bleibt der bestehende v1-Vertrag gueltig.
  if (contract.role !== role) return `role im Contract ist "${contract.role}", erwartet "${role}"`
  if (!schema.allowedStatus?.includes(contract.status)) return 'status ungueltig'
  if (!contract.summary) return 'summary fehlt'
  if (!Array.isArray(contract.evidence)) return 'evidence fehlt'
  if (schema.rolesWithFindings?.includes(role)) {
    if (!schema.verdicts?.includes(contract.verdict)) return 'verdict fehlt'
    if (!Array.isArray(contract.findings)) return 'findings fehlt'
  }
  const board = contract.board
  if (!board || typeof board !== 'object' || Array.isArray(board)) return 'board fehlt'
  if (!schema.boardStates?.includes(board.state)) return 'board.state ungueltig'
  if (!board.summary || typeof board.summary !== 'string') return 'board.summary fehlt'
  for (const key of ['openTasks', 'knownIssues', 'checked']) {
    if (!Array.isArray(board[key])) return `board.${key} fehlt (Array)`
  }
  // Modelle schreiben gelegentlich den Dateinamen statt der Rolle. Der
  // Orchestrator ist eine echte, persistierbare Rolle und wird kanonisiert.
  board.checked = normalizeCheckedRoles(board.checked)
  const statuses = agentStatuses()
  const knownRoles = new Set(['orchestrator', ...statuses.map((s) => s.role)])
  knownRoles.add(role)
  const unknownCheck = board.checked.find((entry) => typeof entry !== 'string' || !knownRoles.has(entry))
  if (unknownCheck !== undefined) return `board.checked nennt unbekannte Rolle: ${unknownCheck}`
  const otherStatuses = statuses.filter((s) => s.role !== role)
  if (otherStatuses.length && !board.checked.some((entry) => entry !== role)) {
    return 'board.checked muss mindestens eine andere Rolle nennen, wenn Board-Status existieren'
  }
  if (typeof board.handoff !== 'string') return 'board.handoff fehlt'
  const required = schema.requiredByRole?.[role] || {}
  for (const key of Object.keys(required)) {
    if (typeof contract[key] !== 'string' || !contract[key].trim()) return `${key} fehlt`
  }
  return null
}

// Modelle verwechseln gelegentlich Contract-Status mit dem Reviewer-Verdict
// oder schreiben board.state=complete. Das ist ein Formatfehler, kein Inhalt:
// eindeutige Synonyme werden vor der Validierung kanonisiert und getract.
function normalizeContract(contract, schema) {
  if (!contract || typeof contract !== 'object') return []
  const changed = []
  const statusMap = {
    pass: 'complete',
    passed: 'complete',
    pass_with_notes: 'complete_with_warnings',
    passed_with_notes: 'complete_with_warnings',
    fail: 'blocked',
    failed: 'blocked',
    block: 'blocked',
  }
  if (!schema.allowedStatus?.includes(contract.status) && statusMap[String(contract.status)]) {
    changed.push(`status:${contract.status}->${statusMap[String(contract.status)]}`)
    contract.status = statusMap[String(contract.status)]
  }
  if (contract.board && contract.board.state === 'complete') {
    changed.push('board.state:complete->done')
    contract.board.state = 'done'
  }
  return changed
}

export function normalizeCheckedRoles(entries = []) {
  return entries.map((entry) => String(entry).trim().replaceAll('\\', '/').split('/').pop().replace(/\.mjs$/i, ''))
}

function setJob(id, fields) {
  const keys = Object.keys(fields)
  if (!keys.length) return
  run(`UPDATE jobs SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...keys.map((k) => fields[k]), id)
}

const MANAGER_ROLES = new Set(['orchestrator', 'department-manager', 'team-lead'])
const ACTIVE_CHILD_STATES = `('queued', 'running', 'waiting')`

function waitRowFor(jobId) {
  return get('SELECT * FROM job_waits WHERE job_id = ?', jobId) || null
}

function directChildren(jobId) {
  return all(
    `SELECT rowid, id, role, state, status, exit, contract, result_preview, replaces_job_id
       FROM jobs WHERE parent_id = ? ORDER BY rowid ASC`,
    jobId,
  )
}

function activeChildren(jobId) {
  return all(
    `SELECT id, role, state FROM jobs WHERE parent_id = ? AND state IN ${ACTIVE_CHILD_STATES} ORDER BY rowid ASC`,
    jobId,
  )
}

function hasAnyChild(jobId) {
  return Boolean(get('SELECT 1 AS x FROM jobs WHERE parent_id = ? LIMIT 1', jobId))
}

// Nur terminale Kinder duerfen in den Resume-Prompt. Ein laufendes Kind ist
// kein Ergebnis; der Manager bleibt dann weiter im Wartezustand.
function delegationReport(jobId) {
  const rows = directChildren(jobId).filter((row) => !['queued', 'running', 'waiting'].includes(row.state))
  if (!rows.length) return '- keine terminalen Kind-Jobs'
  const parts = []
  let total = 0
  for (const row of rows) {
    let contract = null
    try { contract = JSON.parse(row.contract || 'null') } catch {}
    const summary = String(contract?.summary || '').trim()
    const body = String(row.result_preview || summary || '(kein Ergebnis)').trim()
    const text = `[${row.role}] ${row.id} · ${row.state}/${row.status || '-'} · exit ${row.exit ?? '-'}\n${body.slice(0, 1600)}`
    if (total + text.length > 8000) break
    parts.push(text)
    total += text.length
  }
  return parts.join('\n\n')
}

function resumeNote(round, report) {
  return [
    `DELEGATIONS-RUNDE ${round}: Deine direkt delegierten Jobs sind terminal.`,
    'Ergebnisse:',
    report,
    '',
    'Pruefe den urspruenglichen Auftrag gegen diese Ergebnisse. Ist er noch nicht erfuellt, delegiere gezielte Reparaturen per dispatch_job/dispatch_jobs. Ist er erfuellt, liefere den finalen Contract.',
    'Erfinde keine Ergebnisse. Offene oder fehlgeschlagene Punkte bleiben offen und gehoeren in den Contract.',
  ].join('\n')
}

// Ein wartender Manager belegt keinen Worker. Sobald kein direktes Kind mehr
// aktiv ist, wird er wieder queued und im selben Prozess vom Pump aufgenommen.
async function wakeParent(parentId, source = 'child_end') {
  if (!parentId) return false
  const parent = get('SELECT id, role, state, agent_id FROM jobs WHERE id = ?', parentId)
  if (!parent || parent.state !== 'waiting') return false
  if (activeChildren(parentId).length) return false
  const claimed = run(
    `UPDATE jobs SET state = 'queued', status = NULL, error = NULL WHERE id = ? AND state = 'waiting'`,
    parentId,
  )
  if (!claimed.changes) return false
  const agent = parent.agent_id ? get('SELECT * FROM agents WHERE id = ?', parent.agent_id) : null
  if (agent) {
    saveAgentStatus(agent, {
      state: 'working',
      summary: `Manager aus idle geweckt (${source}); Delegationsergebnisse werden geprueft.`,
      openTasks: '[]',
      knownIssues: '[]',
      checked: '[]',
      handoff: 'Kinder sind terminal; Resume laeuft.',
    }, parentId)
  }
  await trace('manager.wake', {
    jobId: parentId,
    role: parent.role,
    agentId: parent.agent_id || null,
    quelle: source,
    kinder: directChildren(parentId).length,
    runde: Number(waitRowFor(parentId)?.rounds) || 0,
  })
  setImmediate(pump)
  return true
}

function maxDelegationRounds() {
  return Math.max(0, Math.min(10, Number(config.maxDelegationRounds ?? 3)))
}

function delegationWaitTimeoutMs() {
  // 0 ist die bewusste Default-Einstellung: "bis erfuellt" heisst nicht
  // "nach 30 Minuten aufgeben". Ein konfigurierter Wert > 0 setzt eine
  // ausdrueckliche Obergrenze fuer haengende Kind-Baeume.
  const value = Number(config.delegationWaitTimeoutMs ?? 0)
  return value > 0 ? Math.max(1000, value) : 0
}

function markManagerIdle(agent, jobId, round, active = activeChildren(jobId)) {
  if (!agent || agent.state !== 'active') return
  saveAgentStatus(agent, {
    state: 'idle',
    summary: `Wartet auf Aktivitaet der Kind-Jobs (Runde ${Number(round) || 0}).`,
    openTasks: JSON.stringify(active.map((child) => `${child.role}:${child.id}`)),
    knownIssues: '[]',
    checked: '[]',
    handoff: 'Heartbeat haelt den Manager am Leben; Kind-Ende weckt ihn.',
  }, jobId)
}

function clearWait(jobId) {
  run('DELETE FROM job_waits WHERE job_id = ?', jobId)
}

function isFailedJob(row) {
  return ['failed', 'blocked', 'retired', 'complete_with_errors'].includes(row.state) ||
    (row.exit !== null && Number(row.exit) !== 0)
}

// Eine Reparatur ist ein spaeterer erfolgreicher Job derselben Rolle unter
// demselben Parent. Der alte Fehlversuch bleibt im Trace sichtbar, zaehlt aber
// nicht mehr als aktueller Abnahmegrund. Ohne diesen Schritt koennte ein
// Manager nach einem fehlgeschlagenen Kind nie wieder "complete" erreichen.
function effectiveFailures(rows) {
  const failed = rows.filter(isFailedJob)
  return failed.filter((row) => !rows.some((later) =>
    Number(later.rowid) > Number(row.rowid) &&
    later.role === row.role &&
    later.replaces_job_id === row.id &&
    later.state === 'complete' &&
    (later.exit === null || Number(later.exit) === 0),
  ))
}

function childFailureReason(jobId) {
  const rows = directChildren(jobId)
  const failed = effectiveFailures(rows)
  if (!failed.length) return null
  return `${failed.length} Kind-Job(s) nicht erfolgreich: ${failed.map((row) => `${row.role}:${row.id}/${row.state || row.exit}`).join(', ')}`
}

// Der Heartbeat ist der Keepalive des Managers, kein zweiter LLM-Loop. Er
// haelt den persistenten Orchestrator aktiv, setzt wartende Manager auf idle
// und weckt sie, sobald seit dem letzten Beat eine relevante Aktivitaet
// stattgefunden hat. Der schnelle Pfad ruft wakeParent direkt nach dem letzten
// Kind-Ende; dieser Beat ist das Sicherheitsnetz und die Zustandsanzeige.
const MANAGER_ACTIVITY_TYPES = [
  'job.queued', 'job.end', 'job.waiting', 'manager.wake',
  'mission.stage', 'mission.complete', 'mission.blocked',
  'board.post', 'board.comment', 'board.delivered', 'board.answered',
]

function recentManagerActivity() {
  const cursor = Number(get(`SELECT value FROM meta WHERE key = 'manager_activity_cursor'`)?.value) || 0
  const rows = all(
    `SELECT seq, at, type, data FROM events WHERE seq > ? AND type IN (${MANAGER_ACTIVITY_TYPES.map(() => '?').join(',')}) ORDER BY seq ASC LIMIT 80`,
    cursor,
    ...MANAGER_ACTIVITY_TYPES,
  )
  return { cursor, rows, newest: rows.at(-1)?.seq || cursor }
}

const PENDING_BOARD_KEY = 'manager_pending_board_wake'

function pendingBoardWake() {
  try {
    const pending = JSON.parse(get(`SELECT value FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)?.value || 'null')
    if (!pending?.at) return null
    // Ein uralter Ping ist keine Aktivitaet mehr, sondern Ballast.
    if (Date.now() - new Date(pending.at).getTime() > 7 * 24 * 60 * 60 * 1000) {
      run(`DELETE FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)
      return null
    }
    return pending
  } catch { return null }
}

function setPendingBoardWake(value) {
  if (!value) {
    run(`DELETE FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)
    return
  }
  run(
    `INSERT INTO meta(key, value) VALUES ('${PENDING_BOARD_KEY}', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(value),
  )
}

async function managerHeartbeat(lead) {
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
      clearWait(job.id)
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
  let boardWake = activity.rows.find((row) => {
    // Kommentare und Antworten sind ebenfalls Board-Aktivitaet; der Manager
    // soll nicht nur auf neue Posts reagieren.
    if (['board.comment', 'board.answered'].includes(row.type)) return true
    if (!['board.post', 'board.delivered'].includes(row.type)) return false
    try {
      const data = JSON.parse(row.data || '{}')
      if (row.type === 'board.delivered') return data.role === 'orchestrator'
      const mentions = Array.isArray(data.mentions) ? data.mentions : String(data.mentions || '').split(',')
      return mentions.map((entry) => String(entry).trim()).includes('orchestrator')
    } catch { return false }
  })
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
    const activeLead = get(`SELECT id FROM jobs WHERE role = 'orchestrator' AND state IN ('queued', 'running', 'waiting') LIMIT 1`)
    const session = get(`SELECT id FROM sessions WHERE state = 'active' ORDER BY updated_at DESC LIMIT 1`)
    if (!activeLead && session) {
      try {
        activityWake = await enqueue({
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
    at: state.heartbeatAt,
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

// Ein Versuch = ein Score. Ein 429 auf Provider A und ein Erfolg auf B duerfen
// nicht als ein einziger Turn fuer B verbucht werden. Der Aufrufer entscheidet,
// ob der Versuch als waiting, complete oder route_failed zaehlt.
function recordScores({ job, attemptOutcomes, contractError, status, result, providerId, model, tokens, startedMs }) {
  const outcomes = attemptOutcomes.length
    ? attemptOutcomes
    : [{
        provider: result?.provider || providerId,
        model: result?.model || model.id,
        ok: !contractError,
        ms: Date.now() - startedMs,
        tokens,
        rotations: result?.rotations || 0,
      }]
  for (const outcome of outcomes) {
    recordModelOutcome({
      role: job.role,
      task: job.task,
      provider: outcome.provider,
      model: outcome.model,
      valid: Boolean(outcome.ok) && !contractError,
      status: outcome.ok ? status : 'route_failed',
      ms: outcome.ms || 0,
      tokens: outcome.tokens || 0,
      rotations: outcome.rotations || 0,
    })
  }
}


export async function init() {
  const broken = integrity()
  if (broken) throw new Error(`Datenbank beschaedigt (${DB_FILE}): ${broken}`)
  state.contractSchema = await readJson(CONTRACT_FILE, {
    allowedStatus: [],
    rolesWithFindings: [],
    verdicts: [],
  })
  state.startedAt = nowIso()
  state.roleModes = Object.fromEntries(all('SELECT role, mode FROM role_modes').map((r) => [r.role, r.mode]))
  state.dynamicRoles = Object.fromEntries(all('SELECT role, prompt FROM role_extra').map((r) => [r.role, r.prompt]))
  if (config.workerRoles !== undefined && !Array.isArray(config.workerRoles)) {
    throw new Error('config.workerRoles muss ein Array sein')
  }
  const knownRoles = await listRoles(state.dynamicRoles)
  const unknownWorkerRoles = (config.workerRoles || []).filter((role) => !knownRoles.includes(role))
  if (unknownWorkerRoles.length) throw new Error(`config.workerRoles nennt unbekannte Rollen: ${unknownWorkerRoles.join(', ')}`)

  // Was beim letzten Absturz lief, laeuft nicht mehr. Wartende Jobs bleiben wartend
  // und werden vom Worker wieder aufgenommen — nur der halb gelaufene Job ist verloren.
  tx(() => {
    // Ein Lauf, der nie beendet wurde, ist beim naechsten Start kein laufender mehr.
    run(`UPDATE runs SET ended_at = ?, outcome = 'crash' WHERE ended_at IS NULL`, nowIso())
    const stale = run(
      `UPDATE jobs SET state = 'failed', exit = 99, error = ?, finished_at = ?
       WHERE state = 'running'`,
      'Daemon abgebrochen',
      nowIso(),
    )
    // Ein abgebrochener Lauf darf keine "working"-Zeile auf dem Board hinterlassen.
    const staleStatuses = run(
      `UPDATE agent_status SET state = 'idle', summary = ?, updated_at = ?
       WHERE state = 'working'`,
      'Daemon neu gestartet; vorheriger Lauf abgebrochen.',
      nowIso(),
    )
    state.runId = startRun(process.env.FACTORY_RUN_SOURCE || 'host')
    if (stale.changes) {
      run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', nowIso(), 'daemon.recover', JSON.stringify({ jobs: stale.changes }))
    }
    if (staleStatuses.changes) {
      run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', nowIso(), 'daemon.recover_status', JSON.stringify({ statuses: staleStatuses.changes }))
    }
  })

  // Wartende Manager aus einem harten Abbruch wieder aufnehmen. Der Worker
  // hat sie nie terminal gemacht; laufen ihre Kinder nicht mehr, muessen sie
  // erneut in die Queue, sonst haengt die Delegationskette fuer immer.
  for (const wait of all('SELECT * FROM job_waits')) {
    const parent = get('SELECT id, state FROM jobs WHERE id = ?', wait.job_id)
    if (!parent || parent.state !== 'waiting') {
      clearWait(wait.job_id)
      continue
    }
    if (!activeChildren(wait.job_id).length) {
      await wakeParent(wait.job_id, 'restart')
    }
  }

  const lead = ensureAgent('orchestrator')
  await trace('orchestrator.persistent', { agentId: lead.id, role: lead.role, entry: 'B' })

  await trace('daemon.start', {
    pid: process.pid,
    root: ROOT,
    db: path.relative(ROOT, DB_FILE),
    run: state.runId,
  })
  startHeartbeat()
  pump()
  return state
}

// Der Orchestrator ist der einzige Dauerlaeufer. Der Heartbeat ist bewusst
// kein LLM-Call: er haelt den Management-Zustand sichtbar und prueft die Queue.
// Denker/Atomizer bleiben optionale Rollen mit eigenem Modell.
function heartbeat() {
  state.heartbeatAt = nowIso()
  // Default B: Der Orchestrator ist die persistente Instanz und wird auch nach
  // einem manuellen Retirement vom Heartbeat wieder als aktive Rolle gesichert.
  const lead = ensureAgent('orchestrator')
  const queued = get(`SELECT COUNT(*) AS n FROM jobs WHERE state = 'queued'`).n
  const running = get(`SELECT id FROM jobs WHERE state = 'running' LIMIT 1`)?.id || null
  // Management, nicht nur Monitoring: ein haengender/leerer Worker wird angestossen.
  if (queued && work.active === 0) pump()
  // Keepalive + Wake: der persistente Manager bleibt aktiv, wartende Manager
  // stehen idle und werden bei Aktivitaet aus idle geholt.
  void managerHeartbeat(lead).catch((error) => trace('manager.heartbeat_error', { error: error.message }).catch(() => {}))
  // Der Heartbeat ist der Taktgeber der autonomen Mission, nicht nur ein Ping.
  void advanceMissions().catch((error) => trace('mission.advance_error', { error: error.message }).catch(() => {}))
  tx(() => {
    run(
      `INSERT INTO meta(key, value) VALUES ('heartbeat', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      JSON.stringify({ at: state.heartbeatAt, queued, running, orchestrator: lead.id }),
    )
  })
}

function startHeartbeat() {
  if (state.heartbeatTimer) return
  heartbeat()
  const every = Math.max(5000, Number(config.heartbeatMs || 30000))
  state.heartbeatTimer = setInterval(heartbeat, every)
  state.heartbeatTimer.unref?.()
}

// Testbarer Einzelbeat ohne Timer. Der Heartbeat selbst bleibt bewusst ein
// duenner Taktgeber; diese Funktion macht nur den Keepalive/Wake-Schritt
// wiederholbar und ohne auf 30 Sekunden zu warten.
export async function heartbeatNow() {
  state.heartbeatAt = nowIso()
  const lead = ensureAgent('orchestrator')
  return managerHeartbeat(lead)
}

function trimContext(job, limitBytes) {
  const taskBytes = Buffer.byteLength(job.task || '', 'utf8')
  const contextBytes = Buffer.byteLength(job.context || '', 'utf8')
  if (taskBytes + contextBytes <= limitBytes) return { trimmed: false }
  const keep = Math.max(0, limitBytes - taskBytes - 500)
  job.context = (job.context || '').slice(-keep)
  job.trimmed = true
  return { trimmed: true, before: contextBytes, after: Buffer.byteLength(job.context, 'utf8') }
}

export function fitPromptText(text, limitBytes) {
  let bytes = Buffer.byteLength(text, 'utf8')
  if (bytes <= limitBytes) return { text, bytes, trimmed: false }
  const marker = `\n[KONTEXT GEKUERZT: ${bytes} B > ${limitBytes} B]`
  const room = Math.max(0, limitBytes - Buffer.byteLength(marker, 'utf8') - 4)
  let cut = Buffer.from(text, 'utf8').subarray(0, room).toString('utf8')
  if (Buffer.byteLength(cut, 'utf8') > room) cut = cut.slice(0, -1)
  const fitted = `${cut}${marker}`
  bytes = Buffer.byteLength(fitted, 'utf8')
  return { text: fitted, bytes, trimmed: true }
}

async function runJob(job) {
  const startedMs = Date.now()
  const previousWait = waitRowFor(job.id)
  const resumed = Boolean(previousWait)
  job.startedAt = nowIso()
  const mode = state.roleModes[job.role] || 'normal'
  let roleDef
  let agent = null
  let workspace = null
  try {
    // Die Session-Bindung wurde beim Enqueue validiert; hier wird sie erneut
    // aufgeloest, damit ein entfernter Mount nicht still auf /project faellt.
    workspace = job.workspace ? getWorkspace(job.workspace) : null
    job.workspaceRoot = workspace?.root || ROOT
    job.workspaceReadOnly = workspace?.readOnly === true
    roleDef = await loadRole(job.role, mode, state.dynamicRoles)
    // Ein Resume gehoert zu derselben Manager-Instanz. Nicht irgendeinen
    // anderen idle Agenten der Rolle greifen, sonst wechselt der Manager
    // mitten in der Delegationskette und der Heartbeat pflegt die falsche Row.
    const previousAgent = resumed && job.agentId
      ? get(`SELECT * FROM agents WHERE id = ? AND state = 'active'`, job.agentId)
      : null
    agent = previousAgent ? agentFromRow(previousAgent) : ensureAgent(job.role, 'main', true)
    job.agentId = agent.id
    run('UPDATE jobs SET agent_id = ? WHERE id = ?', agent.id, job.id)
    // Ein Resume ist derselbe Job, kein zweiter Auftrag.
    if (!resumed) run('UPDATE agents SET jobs = jobs + 1 WHERE id = ?', agent.id)
    saveAgentStatus(agent, {
      state: 'working',
      summary: `Job ${job.id} gestartet`,
      openTasks: '[]',
      knownIssues: '[]',
      checked: '[]',
      handoff: 'Laufend; vor dem naechsten Zugriff erneut lesen.',
    }, job.id)
    await trace('agent.run', { agentId: agent.id, role: job.role, jobId: job.id })
  } catch (error) {
    const finished = nowIso()
    setJob(job.id, { state: 'failed', exit: 97, error: error.message, finished_at: finished })
    clearWait(job.id)
    await trace('job.end', { jobId: job.id, role: job.role, status: 'failed', exit: 97, fehler: error.message })
    await wakeParent(job.parentId, 'child_end')
    job.state = 'failed'
    job.exit = 97
    job.error = error.message
    job.finishedAt = finished
    return job
  }

  // Der Agent traegt sein beim Spawn gewaehltes Modell. Ein explizites Job-
  // Modell bleibt hart; sonst darf der Router unter den freien APIs verteilen.
  const selection = chooseRoute({
    role: job.role,
    task: job.task,
    model: job.model || '',
    preferredModel: agent?.model || '',
    preferredProvider: agent?.provider || '',
    config,
    contextBytes: Buffer.byteLength(`${job.task || ''}${job.context || ''}`, 'utf8'),
  })
  const providerId = selection?.providerId || agent?.provider || activeProviderId()
  const model = selection?.model || modelConfig(job.model, providerId)
  const allowGlobalBase = providerId === activeProviderId()
  if (!job.model && agent && !agent.model) {
    run('UPDATE agents SET model = ?, provider = ? WHERE id = ?', model.id, providerId, agent.id)
    agent.model = model.id
    agent.provider = providerId
  }
  job.provider = providerId
  job.model = model.id
  setJob(job.id, { state: 'running', started_at: job.startedAt, provider: providerId, model: model.id })
  await trace('routing.model', {
    jobId: job.id,
    role: job.role,
    scope: selection?.scope || null,
    provider: providerId,
    model: model.id,
    score: selection?.score ?? null,
    keys: selection?.keyCount ?? null,
    freeSlots: selection?.freeSlots ?? null,
    alternatives: selection?.alternatives || [],
  })
  await trace('job.workspace', {
    jobId: job.id,
    role: job.role,
    workspace: job.workspace || null,
    root: job.workspaceRoot,
    readOnly: job.workspaceReadOnly === true,
  })
  await trace('job.start', {
    jobId: job.id,
    role: job.role,
    provider: providerId,
    model: model.id,
    mode,
    workspace: job.workspace || null,
  })

  // Der harte Deckel kommt aus derselben Capability-Registry wie Routing und
  // max_tokens: Kontextfenster minus Output-Reservierung, umgerechnet mit der
  // konservativen Byte-Schaetzung. Kein 24-KB-Mindestdeckel fuer kleine
  // Modelle, der Prompt und Output zusammen ueber das echte Fenster schiebt.
  const configuredLimit = Number(config.contextMaxBytes || 0)
  const inputBytes = model.capability
    ? capabilityInputBytes(model.capability)
    : Math.max(512, model.contextWindow * 3)
  const hardLimit = Math.min(
    configuredLimit > 0 ? configuredLimit : Number.MAX_SAFE_INTEGER,
    Math.max(512, inputBytes),
  )
  const trim = trimContext(job, hardLimit)
  if (trim.trimmed) {
    setJob(job.id, { context: job.context, trimmed: 1 })
    await trace('orchestrator.adjust', {
      jobId: job.id,
      role: job.role,
      art: 'context_trim',
      vorherBytes: trim.before,
      nachherBytes: trim.after,
    })
  }

  // Rollen-Templates enthalten Platzhalter wie {{frage}} oder {{auftrag}}.
  // Ohne Ersetzung sieht ein echtes Modell nur den Platzhalter und erklaert den
  // Auftrag fuer unvollstaendig; der Stub hat das jahrelang kaschiert.
  const taskText = [job.task, job.context].filter(Boolean).join('\n\n')
  const roleText = roleDef.text
    .replaceAll('{{frage}}', taskText)
    .replaceAll('{{auftrag}}', taskText)
    .replaceAll('{{aufgabe}}', taskText)
    .replaceAll('{{befehl}}', taskText)
    .replaceAll('{{muster}}', taskText)
    .replaceAll('{{gate}}', taskText)
    .replaceAll('{{verzeichnis}}', job.workspaceRoot || '.')
    .replaceAll('{{hinweis}}', job.workspace ? `Workspace ${job.workspace} ist read-only; Pfade relativ zu ${job.workspaceRoot}.` : '')
  const systemContent = `${roleText}\n${contractReminder(job.role)}`
  const systemBytes = Buffer.byteLength(systemContent, 'utf8')
  const promptLimit = Math.max(512, hardLimit - systemBytes)
  const basePrompt = routeUserPrompt(job, '')
  const available = Math.max(0, promptLimit - Buffer.byteLength(basePrompt, 'utf8') - 64)
  // Der Digest wird pro Turn gegen das Modell-Input-Budget gekappt, ohne das
  // persistente Session-Budget zu zerkleinern. Ein kurzer Fallback auf ein
  // kleines lokales Modell darf spaetere Notizen nicht dauerhaft loeschen; die
  // Notizen bleiben in SQLite, nur dieser Prompt-Digest wird kleiner.
  const capabilityDigestLimit = model.capability
    ? Math.floor(capabilityInputBytes(model.capability) * 0.2)
    : Number.MAX_SAFE_INTEGER
  const sessionLimit = Math.max(0, Math.min(
    Number(config.sessionContextBytes) || 16000,
    Math.floor(promptLimit * 0.2),
    capabilityDigestLimit,
    available,
  ))
  const session = job.sessionId && sessionLimit >= 256
    ? sessionDigest(job.sessionId, sessionLimit)
    : null
  if (session && !session.missing) {
    await trace('session.context', {
      jobId: job.id,
      sessionId: job.sessionId,
      bytes: session.bytes,
      budget: session.budget,
      notes: session.notes,
      dropped: session.dropped,
    })
  }
  const prompt = fitPromptText(routeUserPrompt(job, session?.text || ''), promptLimit)
  if (systemBytes + prompt.bytes > hardLimit) {
    await trace('context.overflow', { jobId: job.id, systemBytes, promptBytes: prompt.bytes, limit: hardLimit })
    releaseRoute(selection)
    throw Object.assign(new Error('Kontextbudget kann nicht eingehalten werden'), { code: 'context_overflow' })
  }
  await trace('context.prompt', {
    jobId: job.id,
    sessionId: job.sessionId || null,
    bytes: prompt.bytes,
    systemBytes,
    totalBytes: systemBytes + prompt.bytes,
    limit: hardLimit,
    trimmed: prompt.trimmed,
    overflow: systemBytes + prompt.bytes > hardLimit,
    sessionBytes: session?.bytes || 0,
  })
  const messages = [
    { role: 'system', content: systemContent },
    { role: 'user', content: prompt.text },
  ]
  if (previousWait) {
    const report = delegationReport(job.id)
    const note = resumeNote(Number(previousWait.rounds) || 0, report)
    messages.push({ role: 'user', content: note })
    await trace('job.resume_context', {
      jobId: job.id,
      role: job.role,
      runde: Number(previousWait.rounds) || 0,
      kinder: directChildren(job.id).length,
      zeichen: note.length,
    })
  }
  const seenNotes = new Set()
  const seenApprovals = new Set(job.approvals || [])

  let contract = null
  let contractError = null
  let result = null
  const attemptOutcomes = []

  for (let attempt = 0; attempt <= Number(config.contractRetries || 1); attempt++) {
    let response
    try {
      response = await chat({
      config,
      messages: [...messages],
      model: job.model,
      providerId,
      allowGlobalBase,
      maxSteps: config.maxSteps,
      limitRpm: Number(config.rpmLimit || 40),
      role: job.role,
      jobId: job.id,
      sessionId: job.sessionId || null,
      workspaceRoot: job.workspaceRoot || ROOT,
      workspaceName: job.workspace || null,
      workspaceReadOnly: job.workspaceReadOnly === true,
      stepHook: async () => {
        const note = [freshBoardNotes(job, seenNotes), freshApprovalNote(job, seenApprovals)].filter(Boolean).join('\n') || null
        // Auch in die aeussere Retry-Historie, nicht nur in die Kopie dieses Chats.
        if (note) messages.push({ role: 'user', content: note })
        return note
      },
      })
    } catch (error) {
      releaseRoute(selection)
      // Bereits abgeschlossene, aber contract-invalide Versuche duerfen nicht
      // verschwinden, nur weil ein spaeterer Retry hart scheitert.
      for (const outcome of attemptOutcomes) {
        recordModelOutcome({
          role: job.role,
          task: job.task,
          provider: outcome.provider,
          model: outcome.model,
          valid: false,
          status: 'route_failed',
          ms: outcome.ms || 0,
          tokens: outcome.tokens || 0,
          rotations: outcome.rotations || 0,
        })
      }
      await trace('routing.retry_abort', {
        jobId: job.id,
        role: job.role,
        versuch: attempt + 1,
        fehler: error.message,
        outcomes: attemptOutcomes.length,
      })
      throw error
    }
    result = response
    contract = extractContract(response.content)
    const normalized = normalizeContract(contract, state.contractSchema)
    if (normalized.length) {
      await trace('job.contract_normalized', { jobId: job.id, role: job.role, felder: normalized })
    }
    contractError = validateContract(state.contractSchema, job.role, contract)
    // Ein Manager, der ohne jeden Kind-Job "complete" meldet, hat nicht
    // orchestriert. Das ist ein Contract-Fehler und wird im selben Loop
    // korrigiert, nicht erst nach dem letzten Versuch entdeckt.
    if (!contractError && MANAGER_ROLES.has(job.role) && ['complete', 'complete_with_warnings'].includes(contract?.status) && !hasAnyChild(job.id)) {
      contractError = `${job.role} hat keinen Kind-Job delegiert`
    }
    for (const outcome of response.outcomes || []) {
      attemptOutcomes.push({ ...outcome, ok: Boolean(outcome.ok) && !contractError })
    }
    if (!contractError) break
    await trace('job.contract', {
      jobId: job.id,
      role: job.role,
      ok: false,
      versuch: attempt + 1,
      grund: contractError,
    })
    if (attempt < Number(config.contractRetries || 1)) {
      messages.push({ role: 'assistant', content: response.content || '' })
      messages.push({
        role: 'user',
        content: /keinen Kind-Job/.test(contractError)
          ? `Dein CONTRACT ist ungueltig: ${contractError}. Delegiere jetzt per dispatch_job oder dispatch_jobs mindestens einen Kind-Job und liefere erst danach einen Contract. Ein Report ohne Delegation zaehlt nicht.`
          : `Dein CONTRACT-Block ist ungueltig: ${contractError}. Liefere denselben Report erneut, nur mit korrigiertem CONTRACT-Block.`,
      })
    }
  }

  // Die Route wird nur fuer die Modellschleife reserviert; danach darf der
  // naechste Job den freien Platz sofort bekommen.
  releaseRoute(selection)

  // Ein Manager ist erst fertig, wenn sein direkter Kind-Baum terminal ist.
  // Er gibt den Worker frei, geht auf idle und wird vom Heartbeat (oder direkt
  // nach dem letzten Kind-Ende) mit den Ergebnissen wieder geweckt.
  const active = MANAGER_ROLES.has(job.role) ? activeChildren(job.id) : []
  if (active.length) {
    const round = Number(previousWait?.rounds) || 0
    const limit = maxDelegationRounds()
    if (round >= limit) {
      contractError = `${job.role} hat das Delegationslimit von ${limit} Runden erreicht; ${active.length} Kind-Job(s) sind noch aktiv`
      await trace('manager.delegation_limit', { jobId: job.id, role: job.role, runde: round, limit, aktiv: active.map((child) => child.id) })
    } else {
      const nextRound = round + 1
      const at = nowIso()
      const waitUsage = result?.usage || null
      const waitTokens = (waitUsage?.prompt_tokens || 0) + (waitUsage?.completion_tokens || 0)
      run(
        `INSERT INTO job_waits(job_id, rounds, waiting_at, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(job_id) DO UPDATE SET rounds = excluded.rounds, updated_at = excluded.updated_at`,
        job.id, nextRound, at, at,
      )
      setJob(job.id, {
        state: 'waiting',
        status: 'waiting',
        exit: null,
        error: null,
        finished_at: null,
        contract: contract ? JSON.stringify(contract) : null,
        contract_error: contractError,
        result: result?.content || '',
        result_preview: (result?.content || '').slice(0, 4000),
        model: result?.model || model.id,
        provider: result?.provider || providerId,
        usage: waitUsage ? JSON.stringify(waitUsage) : null,
        key_id: result?.key || null,
      })
      if (agent) {
        run('UPDATE agents SET tokens = tokens + ? WHERE id = ?', waitTokens, agent.id)
        markManagerIdle(agent, job.id, nextRound, active)
      }
      try {
        recordScores({ job, attemptOutcomes, contractError, status: 'waiting', result, providerId, model, tokens: waitTokens, startedMs })
      } catch (error) {
        await trace('routing.score_error', { jobId: job.id, role: job.role, fehler: error.message })
      }
      await trace('job.waiting', {
        jobId: job.id,
        role: job.role,
        agentId: agent?.id || null,
        runde: nextRound,
        limit,
        kinder: active.map((child) => `${child.role}:${child.id}`),
      })
      // Race: Das letzte Kind kann zwischen Contract und Wartezustand fertig
      // geworden sein. Dann sofort wecken statt auf den Heartbeat zu warten.
      await wakeParent(job.id, 'child_end')
      return { ...job, state: 'waiting', status: 'waiting', contract, contractError, usage: waitUsage, finishedAt: null }
    }
  }

  // "Complete" ueber einem fehlgeschlagenen direkten Kind ist keine Abnahme.
  // Der Manager hatte im Resume die Ergebnisse; wenn er sie ignoriert, wird
  // der Contract abgelehnt. Blockierte/teilweise Manager duerfen das melden.
  if (!contractError && MANAGER_ROLES.has(job.role) && ['complete', 'complete_with_warnings'].includes(contract?.status)) {
    const failure = childFailureReason(job.id)
    if (failure) contractError = failure
  }

  const finishedAt = nowIso()
  const limitReached = /Delegationslimit/.test(contractError || '')
  const status = limitReached ? 'blocked' : contractError ? 'invalid_contract' : contract?.status || 'blocked'
  const exit = limitReached ? 96 : contractError ? 95 : statusToExit(contract?.status)
  const jobState = exit === 0 ? 'complete' : status === 'blocked' ? 'blocked' : 'complete_with_errors'
  const usage = result?.usage || null
  const tokens = (usage?.prompt_tokens || 0) + (usage?.completion_tokens || 0)

  if (agent) {
    saveAgentStatus(agent, statusForContract(
      // Bei einem Contract-Fehler darf board.state nicht den Fehler uebermalen.
      // Sonst steht der Agent auf "done", waehrend der Job invalid ist.
      contractError ? null : contract,
      contractError ? 'blocked' : jobState === 'complete' ? 'idle' : 'blocked',
      contractError || contract?.summary || status,
    ), job.id)
  }

  setJob(job.id, {
    state: jobState,
    status,
    exit,
    finished_at: finishedAt,
    contract: contract ? JSON.stringify(contract) : null,
    contract_error: contractError,
    result: result?.content || '',
    result_preview: (result?.content || '').slice(0, 4000),
    model: result?.model || model.id,
    provider: result?.provider || providerId,
    usage: usage ? JSON.stringify(usage) : null,
    key_id: result?.key || null,
    context_bytes: Buffer.byteLength(job.context || '', 'utf8'),
    context_window: modelConfig(result?.model || job.model, result?.provider || providerId).contextWindow,
  })
  clearWait(job.id)

  if (agent) {
    run('UPDATE agents SET tokens = tokens + ? WHERE id = ?', tokens, agent.id)
  }

  await trace('job.end', {
    jobId: job.id,
    role: job.role,
    status,
    exit,
    contractOk: !contractError,
  })

  try {
    recordScores({ job, attemptOutcomes, contractError, status, result, providerId, model, tokens, startedMs })
  } catch (error) {
    await trace('routing.score_error', { jobId: job.id, role: job.role, fehler: error.message })
  }

  await adjustRole(job.role, !contractError)

  if (job.sessionId) {
    try {
      recordSessionNote({
        sessionId: job.sessionId,
        jobId: job.id,
        role: job.role,
        contract,
        status,
      })
    } catch (error) {
      await trace('session.note_error', { jobId: job.id, sessionId: job.sessionId, fehler: error.message })
    }
  }

  if (job.threadId) {
    await commentOnThread(job.threadId, job.role, (result?.content || '').slice(0, 4000) || '(leer)')
  }

  // Der Eltern-Manager wartet ohne Worker. Erst jetzt ist sein direktes Kind
  // terminal; der Heartbeat ist der Fallback, wenn dieser Event verloren geht.
  await wakeParent(job.parentId, 'child_end')

  return {
    ...job,
    provider: result?.provider || providerId,
    state: jobState,
    status,
    exit,
    contract,
    contractError,
    usage,
    key: result?.key || null,
    finishedAt,
  }
}

async function adjustRole(role, valid) {
  const prev = state.roleModes[role] || 'normal'
  const s = (state.roleStats[role] ||= { valid: 0, invalid: 0, streakValid: 0, streakInvalid: 0 })
  let next = prev
  if (valid) {
    s.valid += 1
    s.streakValid += 1
    s.streakInvalid = 0
    if (prev === 'strict' && s.streakValid >= 3) next = 'normal'
    else if (prev === 'normal' && s.streakValid >= 5) next = 'loose'
  } else {
    s.invalid += 1
    s.streakInvalid += 1
    s.streakValid = 0
    if (s.streakInvalid >= 2 && prev !== 'strict') next = 'strict'
  }
  if (next !== prev) {
    state.roleModes[role] = next
    tx(() => {
      run(
        `INSERT INTO role_modes(role, mode) VALUES (?, ?)
         ON CONFLICT(role) DO UPDATE SET mode = excluded.mode`,
        role,
        next,
      )
    })
    await trace('orchestrator.adjust', {
      role,
      art: 'role_mode',
      von: prev,
      nach: next,
      grund: valid ? `${s.streakValid} gueltige Contracts in Folge` : `${s.streakInvalid} ungueltige Contracts in Folge`,
    })
  }
}

async function pump() {
  if (state.shuttingDown) return
  // 0 ist ein gueltiger Pausenwert (Tests/Queue-Stopp); Default bleibt 3.
  const maxWorkers = Math.max(0, Math.min(8, Number(config.workers ?? 3)))
  const whitelist = Array.isArray(config.workerRoles) && config.workerRoles.length ? config.workerRoles : null
  while (work.active < maxWorkers) {
    const row = whitelist
      ? get(
          `SELECT * FROM jobs WHERE state = 'queued' AND role IN (${whitelist.map(() => '?').join(',')}) ORDER BY created_at ASC LIMIT 1`,
          ...whitelist,
        )
      : get(`SELECT * FROM jobs WHERE state = 'queued' ORDER BY created_at ASC LIMIT 1`)
    if (!row) {
      if (whitelist) {
        const blocked = all(
          `SELECT id, role, parent_id FROM jobs WHERE state = 'queued' AND role NOT IN (${whitelist.map(() => '?').join(',')})`,
          ...whitelist,
        )
        for (const job of blocked) {
          setJob(job.id, { state: 'blocked', exit: 98, error: `Rolle ${job.role} ist nicht in config.workerRoles`, finished_at: nowIso() })
          trace('queue.whitelist_blocked', { jobId: job.id, role: job.role })
          void wakeParent(job.parent_id, 'child_end')
        }
      }
      break
    }
    // Zwei pump()-Aufrufe duerfen denselben Job nicht doppelt starten.
    const claimed = run(
      `UPDATE jobs SET state = 'running', started_at = ? WHERE id = ? AND state = 'queued'`,
      nowIso(),
      row.id,
    )
    if (!claimed.changes) continue
    const job = jobFromRow(row)
    job.state = 'running'
    work.active += 1
    ;(async () => {
      try {
        await runJob(job)
      } catch (error) {
        const finished = nowIso()
        const exit = error.code === 'no_key' ? 3 : 99
        setJob(job.id, { state: 'failed', exit, error: error.message, finished_at: finished })
        clearWait(job.id)
        statusForJobError(job, error)
        try {
          recordModelOutcome({
            role: job.role,
            task: job.task,
            provider: job.provider,
            model: job.model,
            valid: false,
            status: 'failed',
            ms: job.startedAt ? Date.now() - new Date(job.startedAt).getTime() : 0,
          })
        } catch {}
        await trace('job.end', {
          jobId: job.id,
          role: job.role,
          status: 'failed',
          exit,
          fehler: error.message,
        })
        await wakeParent(job.parentId, 'child_end')
      } finally {
        work.active -= 1
        if (!state.shuttingDown && get(`SELECT 1 AS x FROM jobs WHERE state = 'queued' LIMIT 1`)) setImmediate(pump)
      }
    })()
  }
}

function queuedJob({ role, task, context = '', model, threadId = null, approvals = [], sessionId = null, parentId = null, workspace = '', replacesJobId = null }) {
  if (!role || !task) throw Object.assign(new Error('role und task sind Pflicht'), { code: 'bad_request' })
  let cleanWorkspace = ''
  if (sessionId) {
    const session = getSession(sessionId)
    if (!session) throw Object.assign(new Error('Session unbekannt'), { code: 'bad_request' })
    if (session.state !== 'active') {
      throw Object.assign(new Error('Session ist geschlossen'), { code: 'bad_request' })
    }
    // Eine Session ist die Bindung. Ein Job darf sie nicht nachtraeglich auf
    // einen anderen Workspace umbiegen; auch ein leerer Session-Workspace ist
    // /project und kein Freibrief fuer einen stillen Fallback.
    cleanWorkspace = boundWorkspace(session, workspace)
  } else if (workspace) {
    cleanWorkspace = getWorkspace(workspace).id
  }
  const freigaben = [...new Set((Array.isArray(approvals) ? approvals : [approvals]).map((item) => String(item || '').trim()).filter(Boolean))]
  const job = {
    id: newId('job'),
    role,
    task,
    context,
    model: model || null,
    approvals: freigaben,
    sessionId: sessionId || null,
    workspace: cleanWorkspace || null,
    parentId: parentId || null,
    replacesJobId: replacesJobId || null,
    threadId,
    state: 'queued',
    createdAt: nowIso(),
  }
  return job
}

export async function enqueueBatch(inputs = [], options = {}) {
  const list = Array.isArray(inputs) ? inputs : [inputs]
  if (!list.length && !options.guard) return []
  // Der optionale guard laeuft INNERHALB derselben BEGIN-IMMEDIATE-Transaktion
  // wie die Inserts. So bleiben Dedupe, Max-12-Pruefung und Schreiben atomar,
  // auch wenn zwei Manager-Tool-Calls gleichzeitig planen. Der guard validiert
  // und liefert die tatsaechlich einzufuegenden Eingaben; ein Fehler rollt
  // alles zurueck, auch bereits geplante Jobs.
  const jobs = tx(() => {
    const finalInputs = options.guard ? options.guard() : list
    return enqueueBatchInTx(finalInputs)
  })
  for (const job of jobs) await trace('job.queued', { jobId: job.id, role: job.role, threadId: job.threadId, parentId: job.parentId, workspace: job.workspace || null })
  pump()
  return jobs
}

// Nur fuer Aufrufer, die ihre eigene Transaktion bereits halten. Diese Funktion
// validiert und schreibt synchron; sie darf nicht ausserhalb von tx() laufen.
function enqueueBatchInTx(inputs = []) {
  const list = Array.isArray(inputs) ? inputs : [inputs]
  const jobs = list.map((input) => queuedJob(input || {}))
  for (const job of jobs) {
    run(
      `INSERT INTO jobs(id, run_id, role, task, context, model, thread_id, state, created_at, approvals, session_id, parent_id, workspace, replaces_job_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?, ?, ?)`,
      job.id,
      state.runId,
      job.role,
      job.task,
      job.context,
      job.model,
      job.threadId,
      job.createdAt,
      JSON.stringify(job.approvals),
      job.sessionId,
      job.parentId,
      job.workspace,
      job.replacesJobId,
    )
  }
  return jobs
}

export async function enqueue(input = {}) {
  const [job] = await enqueueBatch([input])
  return job
}

// Der Main-Agent ist die Freigabeinstanz zwischen Nutzer und Schwarm. Eine
// Freigabe muss auch einen bereits laufenden Job erreichen; stepHook liest sie
// beim naechsten Modellschritt aus der DB.
export async function releaseJob(id, input = {}) {
  const row = get('SELECT * FROM jobs WHERE id = ?', id)
  if (!row) throw Object.assign(new Error('Job unbekannt'), { code: 'not_found' })
  const current = jobFromRow(row)
  const incoming = Array.isArray(input.approvals) ? input.approvals : input.scope ? [input.scope] : ['test']
  const merged = [...new Set([...(current.approvals || []), ...incoming.map((item) => String(item || '').trim()).filter(Boolean)])]
  run('UPDATE jobs SET approvals = ? WHERE id = ?', JSON.stringify(merged), id)
  await trace('job.release', { jobId: id, role: current.role, approvals: merged, note: String(input.note || '').slice(0, 300) })
  return jobFromRow(get('SELECT * FROM jobs WHERE id = ?', id))
}

export async function boardPost(input) {
  return boardPostIn(input, enqueue)
}

export async function rolesList() {
  return { roles: await listRoles(state.dynamicRoles), dynamic: Object.keys(state.dynamicRoles) }
}

// Rollen-Swap zur Laufzeit: kein Eingriff in .agents_factory/roles, nur Overlay in der Datenbank.
export async function registerRole({ role, prompt, from } = {}) {
  const name = String(role || '').trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9-]{1,31}$/.test(name)) {
    throw Object.assign(new Error('Rollenname: 2-32 Zeichen, a-z, 0-9, Bindestrich'), { code: 'bad_request' })
  }
  const existing = await listRoles(state.dynamicRoles)
  if (existing.includes(name)) {
    throw Object.assign(new Error(`Rolle existiert bereits: ${name}`), { code: 'conflict' })
  }

  const kopf = `Du bist die Rolle "${name}". Der CONTRACT-Block MUSS role: "${name}" tragen.`
  let text = String(prompt || '').trim()
  if (!text && from) {
    const base = await loadRole(from, 'normal', state.dynamicRoles)
    // Beispiele der Vorlage tragen deren Rollennamen — sonst liefert der Agent den falschen Contract.
    const umgeschrieben = base.text.replaceAll(`role="${from}"`, `role="${name}"`)
    text = `${kopf}\nAbgeleitet aus der Rolle "${from}".\n\n${umgeschrieben}`
  }
  if (!text) text = `${kopf}\n\n${roleTemplate(name)}`

  state.dynamicRoles[name] = text
  tx(() => {
    run('INSERT INTO role_extra(role, prompt, created_at) VALUES (?, ?, ?)', name, text, nowIso())
  })
  await trace('role.added', { role: name, von: from || null, zeichen: text.length })
  return { role: name, dynamic: true, zeichen: text.length }
}

export const agentsList = agentsListIn
export const retireAgent = retireAgentIn
export async function spawnAgent(input = {}) {
  return spawnAgentIn(input, state.dynamicRoles)
}

export async function removeRole(role) {
  if (!state.dynamicRoles[role]) {
    throw Object.assign(new Error('Nur dynamisch eingewechselte Rollen sind entfernbar'), { code: 'bad_request' })
  }
  delete state.dynamicRoles[role]
  tx(() => {
    run('DELETE FROM role_extra WHERE role = ?', role)
    // Zugehoerige Agenten nicht verwaisen lassen: sie bleiben als Historie, aber inaktiv.
    for (const agent of all('SELECT * FROM agents WHERE role = ? AND state = ?', role, 'active')) {
      run('UPDATE agents SET state = ?, retired_at = ? WHERE id = ?', 'retired', nowIso(), agent.id)
      saveAgentStatus(agentFromRow(agent), {
        state: 'retired',
        summary: 'Rolle entfernt',
        openTasks: '[]',
        knownIssues: '[]',
        checked: '[]',
        handoff: 'Rolle existiert nicht mehr.',
      })
      run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', nowIso(), 'agent.retired', JSON.stringify({ agentId: agent.id, role, grund: 'role_removed' }))
    }
    run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', nowIso(), 'role.removed', JSON.stringify({ role }))
  })
  return { role, entfernt: true }
}

export async function setRoleMode(role, mode) {
  if (!['normal', 'strict', 'loose'].includes(mode)) {
    throw Object.assign(new Error('Modus muss normal, strict oder loose sein'), { code: 'bad_request' })
  }
  state.roleModes[role] = mode
  tx(() => {
    run(
      `INSERT INTO role_modes(role, mode) VALUES (?, ?)
       ON CONFLICT(role) DO UPDATE SET mode = excluded.mode`,
      role,
      mode,
    )
  })
  await trace('orchestrator.adjust', { role, art: 'role_mode', nach: mode, grund: 'manuell' })
  return { role, mode }
}

export const runsList = (limit = 20) =>
  all(
    `SELECT r.id, r.source, r.pid, r.started_at, r.ended_at, r.outcome,
       (SELECT COUNT(*) FROM jobs j WHERE j.run_id = r.id) AS jobs
     FROM runs r ORDER BY r.started_at DESC LIMIT ?`,
    Math.max(1, Math.min(Number(limit) || 20, 100)),
  ).map((r) => ({
    id: r.id,
    source: r.source,
    pid: r.pid,
    startedAt: r.started_at,
    endedAt: r.ended_at,
    outcome: r.outcome,
    jobs: r.jobs,
  }))

export function status() {
  const model = modelConfig()
  let host = ''
  try {
    host = new URL(model.baseUrl).host
  } catch {
    host = model.baseUrl
  }
  const jobs = all('SELECT * FROM jobs ORDER BY created_at DESC LIMIT 50').map(jobFromRow)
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
  const runningJobs = all(`SELECT id, role, started_at FROM jobs WHERE state = 'running' ORDER BY started_at ASC`)
    .map((row) => ({ id: row.id, role: row.role, startedAt: row.started_at }))
  const waitingJobs = all(`SELECT id, role, started_at FROM jobs WHERE state = 'waiting' ORDER BY started_at ASC`)
    .map((row) => ({ id: row.id, role: row.role, startedAt: row.started_at }))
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
    missions: missionSummary(),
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
    jobs: jobs.map((j) => ({
      id: j.id,
      role: j.role,
      sessionId: j.sessionId || null,
      workspace: j.workspace || null,
      state: j.state,
      status: j.status || null,
      exit: j.exit ?? null,
      createdAt: j.createdAt,
      finishedAt: j.finishedAt || null,
      threadId: j.threadId || null,
      agentId: j.agentId || null,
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

export function job(id) {
  return jobFromRow(get('SELECT * FROM jobs WHERE id = ?', id))
}

export function boardState() {
  return { threads: threads(), statuses: agentStatuses(), digest: boardDigest() }
}

export async function shutdown() {
  state.shuttingDown = true
  if (state.heartbeatTimer) clearInterval(state.heartbeatTimer)
  state.heartbeatTimer = null
  // Laufende Jobs duerfen die DB noch benutzen; erst danach schliessen.
  for (let i = 0; i < 600 && work.active > 0; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  await trace('daemon.stop', { run: state.runId })
  endRun(state.runId, 'ok')
  closeDb()
}
