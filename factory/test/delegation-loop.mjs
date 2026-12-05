// Beweis fuer die Delegationsschleife: Ein Manager gibt seinen Worker frei,
// steht idle, wird vom Heartbeat bei Aktivitaet geweckt und bekommt die
// Kind-Ergebnisse. Der zweite Teil faehrt eine echte vierstufige Kette ueber
// die HTTP-API und einen OpenAI-kompatiblen Stub.
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

// ── Teil 1: Heartbeat weckt einen idle Manager, ohne Worker zu blockieren ────
const unitDir = mkdtempSync(path.join(os.tmpdir(), 'factory-loop-unit-'))
process.env.FACTORY_DB = path.join(unitDir, 'loop.db')
process.env.FACTORY_WORKERS = '0'
process.env.FACTORY_HEARTBEAT_MS = '60000'
process.env.FACTORY_DELEGATION_WAIT_TIMEOUT_MS = '1000'

try {
  const { init, shutdown, heartbeatNow } = await import('../lib/orchestrator.mjs')
  const { createSession } = await import('../lib/session-repo.mjs')
  const { ensureAgent } = await import('../lib/agent-repo.mjs')
  const { saveAgentStatus } = await import('../lib/agent-state.mjs')
  const { get, run } = await import('../lib/db.mjs')

  await init()
  await heartbeatNow() // Cursor auf den aktuellen Stand setzen
  const session = createSession({ name: 'Heartbeat-Wake', project: 'factory' })
  const manager = ensureAgent('department-manager', 'main', true)
  saveAgentStatus(manager, {
    state: 'idle',
    summary: 'Wartet auf Aktivitaet der Kind-Jobs (Runde 1).',
    openTasks: '[]',
    knownIssues: '[]',
    checked: '[]',
    handoff: 'Testzustand.',
  })

  const parentId = 'job-heartbeat-parent'
  const childId = 'job-heartbeat-child'
  const now = new Date().toISOString()
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, started_at, session_id, agent_id)
     VALUES (?, 'department-manager', 'Heartbeat-Wake-Test', 'waiting', ?, ?, ?, ?)`,
    parentId, now, now, session.id, manager.id,
  )
  run(`INSERT INTO job_waits(job_id, rounds, waiting_at, updated_at) VALUES (?, 1, ?, ?)`, parentId, now, now)
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, started_at, parent_id, session_id)
     VALUES (?, 'team-lead', 'noch aktives Kind', 'running', ?, ?, ?, ?)`,
    childId, now, now, parentId, session.id,
  )
  run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', now, 'job.queued', JSON.stringify({ jobId: childId, role: 'team-lead', parentId }))

  const firstBeat = await heartbeatNow()
  ok('loop.heartbeat_wait', get('SELECT state FROM jobs WHERE id = ?', parentId)?.state === 'waiting' && firstBeat.woken === 0, `woken=${firstBeat.woken}`)
  ok('loop.idle_kept_alive', get('SELECT state FROM agent_status WHERE agent_id = ?', manager.id)?.state === 'idle', get('SELECT summary FROM agent_status WHERE agent_id = ?', manager.id)?.summary)

  run(`UPDATE jobs SET state = 'complete', status = 'complete', exit = 0, finished_at = ?, result_preview = 'LEAF-ERGEBNIS' WHERE id = ?`, new Date().toISOString(), childId)
  run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', new Date().toISOString(), 'job.end', JSON.stringify({ jobId: childId, role: 'team-lead', status: 'complete', exit: 0 }))
  const secondBeat = await heartbeatNow()
  const wakeEvent = get(
    `SELECT data FROM events WHERE type = 'manager.wake' AND json_extract(data, '$.jobId') = ? ORDER BY seq DESC LIMIT 1`,
    parentId,
  )
  const wakeData = wakeEvent ? JSON.parse(wakeEvent.data) : {}
  ok('loop.heartbeat_wake', get('SELECT state FROM jobs WHERE id = ?', parentId)?.state === 'queued' && secondBeat.woken >= 1, `state=${get('SELECT state FROM jobs WHERE id = ?', parentId)?.state} woken=${secondBeat.woken}`)
  ok('loop.wake_reason', wakeData.quelle === 'heartbeat' && wakeData.agentId === manager.id, JSON.stringify(wakeData))
  ok('loop.agent_awake', get('SELECT state FROM agent_status WHERE agent_id = ?', manager.id)?.state === 'working', get('SELECT summary FROM agent_status WHERE agent_id = ?', manager.id)?.summary)
  ok('loop.wait_row_kept', Boolean(get('SELECT 1 AS x FROM job_waits WHERE job_id = ?', parentId)), 'Resume-Kontext bleibt bis zum finalen Contract')

  // Ein haengendes Kind darf den Manager nicht unendlich idle lassen.
  const timeoutParent = 'job-heartbeat-timeout'
  const timeoutChild = 'job-heartbeat-timeout-child'
  const old = new Date(Date.now() - 31 * 60 * 1000).toISOString()
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, started_at, session_id, agent_id)
     VALUES (?, 'department-manager', 'Timeout-Test', 'waiting', ?, ?, ?, ?)`,
    timeoutParent, old, old, session.id, manager.id,
  )
  run(`INSERT INTO job_waits(job_id, rounds, waiting_at, updated_at) VALUES (?, 1, ?, ?)`, timeoutParent, old, old)
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, started_at, parent_id, session_id)
     VALUES (?, 'team-lead', 'haengendes Kind', 'running', ?, ?, ?, ?)`,
    timeoutChild, old, old, timeoutParent, session.id,
  )
  run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', old, 'job.queued', JSON.stringify({ jobId: timeoutChild, role: 'team-lead', parentId: timeoutParent }))
  const timeoutBeat = await heartbeatNow()
  const timeoutJob = get('SELECT state, status, exit, contract_error FROM jobs WHERE id = ?', timeoutParent)
  ok('loop.wait_timeout', timeoutJob?.state === 'blocked' && timeoutJob?.status === 'blocked' && timeoutJob?.exit === 96 && timeoutBeat.timedOut >= 1, JSON.stringify(timeoutJob))
  ok('loop.wait_timeout_cleanup', !get('SELECT 1 AS x FROM job_waits WHERE job_id = ?', timeoutParent) && Boolean(get(`SELECT 1 AS x FROM events WHERE type = 'manager.wait_timeout' AND json_extract(data, '$.jobId') = ?`, timeoutParent)), 'Wait-Row weg, Timeout-Spur da')

  // Board-Aktivitaet an den Orchestrator weckt einen komplett idle Manager.
  const boardSession = createSession({ name: 'Heartbeat-Board', project: 'factory' })
  const boardAgent = ensureAgent('orchestrator')
  const activeLeadId = 'job-board-active-lead'
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, started_at, session_id, agent_id)
     VALUES (?, 'orchestrator', 'Board-Ping waehrend aktiv', 'running', ?, ?, ?, ?)`,
    activeLeadId, now, now, boardSession.id, boardAgent.id,
  )
  run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', now, 'job.queued', JSON.stringify({ jobId: activeLeadId, role: 'orchestrator' }))
  run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', new Date().toISOString(), 'board.delivered', JSON.stringify({ threadId: 'thread-heartbeat', role: 'orchestrator', von: 'nutzer' }))
  const pendingBeat = await heartbeatNow()
  const pending = get(`SELECT value FROM meta WHERE key = 'manager_pending_board_wake'`)
  ok('loop.board_ping_not_lost', Boolean(pending?.value) && pendingBeat.boardPending && !get(`SELECT id FROM jobs WHERE task LIKE 'HEARTBEAT-WAKE:%'`), JSON.stringify({ pending: pending?.value || null, beat: pendingBeat.boardPending }))

  run(`UPDATE jobs SET state = 'complete', status = 'complete', exit = 0, finished_at = ? WHERE id = ?`, new Date().toISOString(), activeLeadId)
  run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', new Date().toISOString(), 'job.end', JSON.stringify({ jobId: activeLeadId, role: 'orchestrator', status: 'complete', exit: 0 }))
  const boardBeat = await heartbeatNow()
  const boardWakeJob = get(`SELECT id, state, role, session_id FROM jobs WHERE task LIKE 'HEARTBEAT-WAKE:%' ORDER BY created_at DESC LIMIT 1`)
  ok('loop.board_activity_wake', boardWakeJob?.state === 'queued' && boardWakeJob?.role === 'orchestrator' && boardWakeJob?.session_id === boardSession.id && boardBeat.activityWake === boardWakeJob.id, JSON.stringify({ job: boardWakeJob, beat: boardBeat.activityWake }))
  ok('loop.board_pending_cleared', !get(`SELECT value FROM meta WHERE key = 'manager_pending_board_wake'`), 'Pending nach dem Wake entfernt')
  ok('loop.board_agent_awake', get('SELECT state FROM agent_status WHERE agent_id = ?', boardAgent.id)?.state === 'working', get('SELECT summary FROM agent_status WHERE agent_id = ?', boardAgent.id)?.summary)

  await shutdown()
} catch (error) {
  failed += 1
  console.error(`FAIL  loop.unit — ${error.stack || error.message}`)
}
rmSync(unitDir, { recursive: true, force: true })

// ── Teil 2: echte vierstufige Delegationskette ueber HTTP ────────────────────
const E2E_DIR = mkdtempSync(path.join(os.tmpdir(), 'factory-loop-e2e-'))
const PORT = 7814
const BASE = `http://127.0.0.1:${PORT}`

const contractFor = (role, summary) => JSON.stringify({
  role,
  status: 'complete',
  summary,
  evidence: [{ path: 'factory/config.json', line: 1, note: 'Delegationsloop-Test' }],
  scope: 'Delegationsloop bis zum Editor.',
  acceptance: 'Alle Ebenen terminal, Manager wurde resumed.',
  board: {
    state: 'done',
    summary,
    openTasks: [],
    knownIssues: [],
    checked: role === 'orchestrator' ? ['department-manager']
      : role === 'department-manager' ? ['team-lead']
        : role === 'team-lead' ? ['editor'] : ['team-lead'],
    handoff: 'Keine offenen Punkte.',
  },
})

const blockedContractFor = (role, summary) => JSON.stringify({
  role,
  status: 'blocked',
  summary,
  evidence: [],
  scope: 'Delegationsloop-Negativfall.',
  acceptance: 'Blockiert ist blockiert, kein stiller Erfolg.',
  board: {
    state: 'blocked',
    summary,
    openTasks: ['Kind konnte nicht abgenommen werden.'],
    knownIssues: [summary],
    checked: ['orchestrator'],
    handoff: 'Manager meldet blocked.',
  },
})

const stubRequests = []
let resumeSawChild = false
let repairResumes = 0
const stub = http.createServer(async (req, res) => {
  let raw = ''
  for await (const chunk of req) raw += chunk
  let parsed = {}
  try { parsed = JSON.parse(raw) } catch {}
  const messages = parsed.messages || []
  const system = String(messages.find((message) => message.role === 'system')?.content || '')
  const text = messages.map((message) => typeof message.content === 'string' ? message.content : '').join('\n')
  const role = /Du bist der Orchestrator/.test(system) ? 'orchestrator'
    : /Du bist der Abteilungsmanager/.test(system) ? 'department-manager'
      : /Du bist der Teamlead/.test(system) ? 'team-lead'
        : /Du bist der Editor/.test(system) ? 'editor' : 'thinker'
  const resumed = text.includes('DELEGATIONS-RUNDE')
  const corrected = text.includes('Delegiere jetzt per dispatch_job')
  const afterTool = messages.some((message) => message.role === 'tool')
  // Genau der Fall, der frueher als invalid_contract endete: ein Manager
  // liefert erst einen Contract ohne Kind. Der Runtime-Fehler muss ihn im
  // selben Loop zur Delegation zwingen, nicht nach dem letzten Versuch.
  const missingChildFirst = text.includes('LOOP-NOCHILD') && !resumed && !corrected && !afterTool
  const failedChild = role === 'department-manager' && text.includes('LOOP-FAILED-CHILD') && !resumed && !afterTool
  const repairBad = role === 'department-manager' && text.includes('STUB-MODE=REPAIR-BAD') && !text.includes('STUB-MODE=REPAIR-GOOD') && !resumed && !afterTool
  const maskBad = role === 'department-manager' && text.includes('STUB-MODE=MASK-A') && !text.includes('STUB-MODE=MASK-B') && !resumed && !afterTool
  if (role === 'orchestrator' && resumed && text.includes('LOOP-REPAIR')) repairResumes += 1
  if (role === 'orchestrator' && resumed) resumeSawChild ||= text.includes('LOOP-RESULT') || text.includes('LOOP-CHILD-BLOCKED')
  stubRequests.push({ role, resumed, corrected, afterTool })

  let message
  if (role === 'orchestrator' && !resumed && !afterTool && text.includes('LOOP-MASK')) {
    message = {
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `loop-mask-${Date.now()}`,
        type: 'function',
        function: {
          name: 'dispatch_jobs',
          arguments: JSON.stringify({
            jobs: [
              { role: 'department-manager', task: 'LOOP-MASK-A: unabhaengiger Slice A.', context: 'STUB-MODE=MASK-A' },
              { role: 'department-manager', task: 'LOOP-MASK-B: unabhaengiger Slice B.', context: 'STUB-MODE=MASK-B' },
            ],
            context: 'Zwei unabhaengige Slices; keine Reparaturbindung.',
          }),
        },
      }],
    }
  } else if (role === 'orchestrator' && resumed && text.includes('LOOP-REPAIR') && repairResumes === 1) {
    const failedChildId = /\[department-manager\] (job-[a-z0-9-]+) · blocked/.exec(text)?.[1] || null
    message = {
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `loop-repair-${Date.now()}`,
        type: 'function',
        function: {
          name: 'dispatch_job',
          arguments: JSON.stringify({
            role: 'department-manager',
            task: 'LOOP-REPAIR-GOOD: repariere den negativen Pfad.',
            context: 'STUB-MODE=REPAIR-GOOD; der erste Versuch ist blockiert.',
            replaces_job_id: failedChildId,
          }),
        },
      }],
    }
  } else if (repairBad || failedChild || maskBad) {
    message = {
      role: 'assistant',
      content: `Negativfall: Kind blockiert.\n\nCONTRACT:\n\`\`\`json\n${blockedContractFor(role, maskBad ? 'LOOP-MASK-A-BLOCKED' : repairBad ? 'LOOP-REPAIR-BAD-BLOCKED' : 'LOOP-CHILD-BLOCKED')}\n\`\`\``,
    }
  } else if (role === 'editor' || resumed || afterTool || missingChildFirst) {
    const summary = resumed && role === 'orchestrator' && text.includes('LOOP-REPAIR') && repairResumes >= 2
      ? 'LOOP-REPAIR-OK'
      : resumed ? `LOOP-RESUME-OK ${role}` : `LOOP-RESULT ${role}`
    message = {
      role: 'assistant',
      content: `Delegationsloop-Bericht ${role}.\n\nCONTRACT:\n\`\`\`json\n${contractFor(role, summary)}\n\`\`\``,
    }
  } else {
    const nextRole = role === 'orchestrator' ? 'department-manager'
      : role === 'department-manager' ? 'team-lead'
        : role === 'team-lead' ? 'editor' : null
    if (!nextRole) throw new Error(`Kein Kind fuer ${role}`)
    const marker = nextRole === 'department-manager' ? (text.includes('LOOP-REPAIR') ? 'LOOP-REPAIR-BAD: pruefe den negativen Pfad.' : text.includes('LOOP-FAILED') ? 'LOOP-FAILED-CHILD: pruefe den negativen Pfad.' : 'LOOP-CHILD: pruefe die Abteilung.')
      : nextRole === 'team-lead' ? 'LOOP-GRAND: pruefe das Team.'
        : 'LOOP-LEAF: pruefe die Datei.'
    message = {
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `loop-${role}-${Date.now()}`,
        type: 'function',
        function: {
          name: 'dispatch_job',
          arguments: JSON.stringify({
            role: nextRole,
            task: marker,
            context: nextRole === 'department-manager' && text.includes('LOOP-REPAIR')
              ? 'STUB-MODE=REPAIR-BAD; Elternrolle orchestrator.'
              : `Elternrolle ${role}; Delegationsloop.`,
          }),
        },
      }],
    }
  }

  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({
    id: `loop-stub-${Date.now()}`,
    object: 'chat.completion',
    choices: [{ index: 0, message, finish_reason: message.tool_calls ? 'tool_calls' : 'stop' }],
    usage: { prompt_tokens: 12, completion_tokens: 12 },
  }))
})

await new Promise((resolve, reject) => {
  stub.once('error', reject)
  stub.listen(0, '127.0.0.1', resolve)
})
const stubBase = `http://127.0.0.1:${stub.address().port}/v1`

const json = async (url, options) => {
  const response = await fetch(url, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`${url} -> ${response.status} ${data.error || ''}`)
  return data
}
const post = (url, body) => json(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})
const waitFor = async (url) => {
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(url)).ok) return true } catch {}
    await sleep(100)
  }
  return false
}
const waitJob = async (id) => {
  let last = null
  for (let i = 0; i < 350; i++) {
    last = await json(`${BASE}/api/jobs/${id}`)
    if (!['running', 'queued', 'waiting'].includes(last.state)) return last
    await sleep(100)
  }
  return last
}

const env = {
  ...process.env,
  FACTORY_PORT: String(PORT),
  FACTORY_HOST: '127.0.0.1',
  FACTORY_DATA_DIR: path.relative(ROOT, E2E_DIR),
  FACTORY_DB: path.relative(ROOT, path.join(E2E_DIR, 'factory.db')),
  FACTORY_RUN_SOURCE: 'delegation-loop',
  FACTORY_PROVIDER: 'nvidia',
  FACTORY_MODEL: 'nvidia/nemotron-3.5-lightning-30b-a3b',
  FACTORY_FALLBACK_PROVIDERS: '',
  FACTORY_ROUTE_ALL_PROVIDERS: '0',
  FACTORY_WORKERS: '3',
  FACTORY_DELEGATION_WAIT_TIMEOUT_MS: '0',
  FACTORY_RPM_LIMIT: '100',
  FACTORY_BASE_URL: stubBase,
  NVIDIA_API_KEY: 'nvapi-delegation-loop-123456',
  NVIDIA_NIM_API_KEY: '',
  NVIDIA_API_KEYS: '',
  FACTORY_API_KEY: '',
  AGENT_KEYS: '',
  AGENT_KEYS_FILE: '',
  AGNES_API_KEY: '',
  OPENROUTER_API_KEY: '',
  GROQ_API_KEY: '',
}
const daemon = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
})
let daemonLog = ''
daemon.stdout.on('data', (data) => (daemonLog += data))
daemon.stderr.on('data', (data) => (daemonLog += data))

try {
  if (!(await waitFor(`${BASE}/api/health`))) throw new Error(`Daemon nicht erreichbar:\n${daemonLog.slice(-3000)}`)
  const session = await post(`${BASE}/api/sessions`, { name: 'Delegationsloop', project: 'factory' })
  const started = await post(`${BASE}/api/sessions/${session.id}/swarm`, {
    goal: 'LOOP-ROOT: Delegiere die Kette bis zum Editor und pruefe das Ergebnis.',
    hierarchical: true,
  })
  ok('loop.api_start', started.jobs?.length === 1 && started.jobs[0]?.role === 'orchestrator', JSON.stringify(started.jobs?.map((job) => job.role)))

  const root = await waitJob(started.jobs[0].id)
  ok('loop.root_terminal', root.state === 'complete' && root.exit === 0, `${root.state}/${root.exit} ${root.contractError || ''}`)
  ok('loop.root_resumed', String(root.result || '').includes('LOOP-RESUME-OK'), String(root.result || '').slice(-120).replace(/\n/g, ' '))

  const trace = await json(`${BASE}/api/trace?limit=1000`)
  const events = trace.events || []
  const waitingEvents = events.filter((event) => event.type === 'job.waiting' && event.jobId === root.id)
  const wakeEvents = events.filter((event) => event.type === 'manager.wake' && event.jobId === root.id)
  const resumeEvents = events.filter((event) => event.type === 'job.resume_context' && event.jobId === root.id)
  ok('loop.root_waited_idle', waitingEvents.length === 1 && resumeEvents.length === 1, `waiting=${waitingEvents.length} resume=${resumeEvents.length}`)
  ok('loop.root_woken', wakeEvents.length === 1 && wakeEvents[0].agentId === root.agentId, JSON.stringify(wakeEvents[0] || null))

  const childEvent = events.find((event) => event.type === 'job.queued' && event.parentId === root.id)
  const child = childEvent ? await waitJob(childEvent.jobId) : null
  const grandEvent = events.find((event) => event.type === 'job.queued' && event.parentId === child?.id)
  const grand = grandEvent ? await waitJob(grandEvent.jobId) : null
  const leafEvent = events.find((event) => event.type === 'job.queued' && event.parentId === grand?.id)
  const leaf = leafEvent ? await waitJob(leafEvent.jobId) : null
  ok('loop.chain_roles', child?.role === 'department-manager' && grand?.role === 'team-lead' && leaf?.role === 'editor', JSON.stringify([child?.role, grand?.role, leaf?.role]))
  ok('loop.chain_complete', [child, grand, leaf].every((job) => job?.state === 'complete' && job?.exit === 0), [child, grand, leaf].map((job) => `${job?.role}:${job?.state}/${job?.exit}`).join(' · '))

  const status = await json(`${BASE}/api/status`)
  ok('loop.no_waiting_left', (status.waitingJobs || []).length === 0, String((status.waitingJobs || []).length))
  ok('loop.manager_heartbeat', Boolean(status.managerHeartbeat?.orchestrator), JSON.stringify(status.managerHeartbeat || null))
  ok('loop.no_invalid_contract', ![root, child, grand, leaf].some((job) => job?.status === 'invalid_contract'), 'kein invalid_contract in der Kette')
  ok('loop.resume_content', resumeSawChild, 'Kind-Ergebnis stand im Resume-Prompt')

  // Ohne Delegation darf der Manager nicht sofort als invalid_contract enden:
  // der Contract-Fehler wird im selben Loop korrigiert.
  const noChild = await post(`${BASE}/api/jobs`, {
    role: 'orchestrator',
    task: 'LOOP-NOCHILD: Liefere einen Contract, aber delegiere zuerst einen Kind-Job.',
    sessionId: session.id,
  })
  const noChildDone = await waitJob(noChild.id)
  const noChildTrace = await json(`${BASE}/api/trace?limit=1000`)
  const noChildEvents = noChildTrace.events || []
  const contractRejected = noChildEvents.some((event) => event.type === 'job.contract' && event.jobId === noChild.id && /keinen Kind-Job/.test(event.grund || ''))
  const noChildDispatched = noChildEvents.some((event) => event.type === 'job.queued' && event.parentId === noChild.id)
  ok('loop.manager_corrects_missing_child', noChildDone.state === 'complete' && noChildDone.exit === 0 && contractRejected && noChildDispatched, `${noChildDone.state}/${noChildDone.exit} rejected=${contractRejected} dispatched=${noChildDispatched}`)
  ok('loop.stub_used', stubRequests.length >= 8, `${stubRequests.length} Modellaufrufe`)

  // Negativfall: Ein blockiertes Kind darf nicht als complete durchgehen.
  const failed = await post(`${BASE}/api/jobs`, {
    role: 'orchestrator',
    task: 'LOOP-FAILED: Delegiere einen Job, dessen Kind blockiert endet.',
    sessionId: session.id,
  })
  const failedDone = await waitJob(failed.id)
  ok('loop.failed_child_rejected', failedDone.state === 'complete_with_errors' && failedDone.status === 'invalid_contract' && failedDone.exit === 95 && /nicht erfolgreich/.test(failedDone.contractError || ''), `${failedDone.state}/${failedDone.status}/${failedDone.exit} ${failedDone.contractError || ''}`)
  const failedAgents = await json(`${BASE}/api/agents`)
  const failedAgent = (failedAgents.agents || []).find((agent) => agent.id === failedDone.agentId)
  ok('loop.failed_child_agent_blocked', failedAgent?.status?.state === 'blocked', JSON.stringify({ state: failedAgent?.status?.state || null, summary: failedAgent?.status?.summary || null }))

  // Ohne explizite Reparaturbindung darf ein erfolgreicher gleicher Rollen-Job
  // einen unabhaengigen Fehlversuch nicht verdecken.
  const masked = await post(`${BASE}/api/jobs`, {
    role: 'orchestrator',
    task: 'LOOP-MASK: Zwei unabhaengige Slices, einer scheitert.',
    sessionId: session.id,
  })
  const maskedDone = await waitJob(masked.id)
  ok('loop.no_silent_supersede', maskedDone.state === 'complete_with_errors' && maskedDone.status === 'invalid_contract' && maskedDone.exit === 95, `${maskedDone.state}/${maskedDone.status}/${maskedDone.exit} ${maskedDone.contractError || ''}`)

  // Ein spaeterer erfolgreicher Job derselben Rolle ist die Reparatur des
  // Fehlversuchs. Der Manager muss danach wieder complete erreichen koennen.
  const repair = await post(`${BASE}/api/jobs`, {
    role: 'orchestrator',
    task: 'LOOP-REPAIR: Repariere den blockierten Pfad mit einem zweiten Kind.',
    sessionId: session.id,
  })
  const repairDone = await waitJob(repair.id)
  ok('loop.repair_complete', repairDone.state === 'complete' && repairDone.exit === 0 && String(repairDone.result || '').includes('LOOP-REPAIR-OK'), `${repairDone.state}/${repairDone.exit} ${repairDone.error || repairDone.contractError || repairDone.status}`)
} catch (error) {
  failed += 1
  console.error(`FAIL  loop.e2e — ${error.stack || error.message}`)
  if (daemonLog) console.error(daemonLog.slice(-4000))
} finally {
  const exited = new Promise((resolve) => daemon.once('exit', resolve))
  daemon.kill('SIGKILL')
  await Promise.race([exited, sleep(3000)])
  await new Promise((resolve) => stub.close(resolve))
  for (let i = 0; i < 10; i++) {
    try { rmSync(E2E_DIR, { recursive: true, force: true }); break } catch { await sleep(150) }
  }
}

if (failed) {
  console.error(`${failed} Delegationsloop-Pruefung(en) rot`)
  process.exit(1)
}
console.log('Delegationsloop-Pruefungen gruen')
