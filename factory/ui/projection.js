const arrayOf = (value) => Array.isArray(value) ? value : []
const objectOf = (value) => value && typeof value === 'object' ? value : {}

// Der Status liefert `missions` als Zusammenfassung mit `current` (siehe
// /api/status -> missionSummary). Die Projektion darf sich darauf nicht
// verlassen: fehlt `stageIndex`, ist `NaN === NaN` falsch und jedes Update
// feuert ein Stufen-Event. Deshalb wird die Form hier einmal festgelegt.
function normalizeMission(value) {
  const mission = objectOf(value)
  if (!mission.id) return null
  const index = Number(mission.stageIndex)
  return {
    ...mission,
    id: String(mission.id),
    stageIndex: Number.isFinite(index) ? Math.max(0, Math.trunc(index)) : 0,
  }
}

function normalizeMissions(value) {
  const missions = objectOf(value)
  return {
    running: Number(missions.running) || 0,
    blocked: Number(missions.blocked) || 0,
    complete: Number(missions.complete) || 0,
    current: normalizeMission(missions.current),
  }
}

function normalizeStatus(value) {
  const status = objectOf(value)
  const board = objectOf(status.board)
  return {
    ...status,
    jobs: arrayOf(status.jobs),
    agents: arrayOf(status.agents),
    dynamic: arrayOf(status.dynamic),
    runningJobs: arrayOf(status.runningJobs),
    waitingJobs: arrayOf(status.waitingJobs),
    missions: normalizeMissions(status.missions),
    board: { ...board },
  }
}

function normalizeRouting(value) {
  const routing = objectOf(value)
  return { ...routing, keys: arrayOf(routing.keys) }
}

function normalizeBoard(value) {
  const board = objectOf(value)
  return {
    ...board,
    threads: arrayOf(board.threads).map((thread) => ({
      ...objectOf(thread),
      comments: arrayOf(thread.comments),
      pings: arrayOf(thread.pings),
      receipts: objectOf(thread.receipts),
    })),
  }
}

function normalizeList(value) {
  return arrayOf(value)
}

function jobEvent(previous, next) {
  if (!previous) {
    return {
      type: next.parentId ? 'job.delegated' : 'job.created',
      id: (next.parentId ? 'delegated:' : 'created:') + next.id,
      jobId: next.id,
      parentId: next.parentId || null,
      role: next.role || null,
      priority: next.parentId ? 1 : 2,
    }
  }
  if (previous.state !== next.state) {
    const terminal = ['complete', 'failed', 'blocked', 'invalid_contract'].includes(String(next.state))
    return {
      type: 'job.' + (terminal ? 'finished' : 'state'),
      id: 'state:' + next.id + ':' + String(next.state),
      jobId: next.id,
      role: next.role || null,
      from: previous.state || null,
      to: next.state || null,
      priority: terminal && next.state !== 'complete' ? 1 : 2,
    }
  }
  if (!previous.parentId && next.parentId) {
    return {
      type: 'job.delegated',
      id: 'delegated:' + next.id,
      jobId: next.id,
      parentId: next.parentId,
      role: next.role || null,
      priority: 1,
    }
  }
  return null
}

function receiptSignature(receipts) {
  return Object.entries(objectOf(receipts))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([role, receipt]) => role + ':' + [receipt?.state, receipt?.fetchedAt, receipt?.seenAt, receipt?.answeredAt].join(','))
    .join('|')
}

function boardEvents(previous, next) {
  const before = new Map(arrayOf(previous?.threads).map((thread) => [thread.id, thread]))
  const events = []
  for (const thread of arrayOf(next?.threads)) {
    const old = before.get(thread.id)
    if (!old) {
      events.push({
        type: 'board.thread',
        id: 'thread:' + thread.id,
        threadId: thread.id,
        author: thread.author || null,
        priority: 2,
      })
      continue
    }
    if (arrayOf(old.comments).length !== arrayOf(thread.comments).length) {
      events.push({
        type: 'board.comment',
        id: 'comment:' + thread.id + ':' + arrayOf(thread.comments).length,
        threadId: thread.id,
        author: arrayOf(thread.comments).at(-1)?.author || null,
        priority: 2,
      })
    }
    if (receiptSignature(old.receipts) !== receiptSignature(thread.receipts)) {
      events.push({
        type: 'board.receipt',
        id: 'receipt:' + thread.id + ':' + receiptSignature(thread.receipts),
        threadId: thread.id,
        priority: 2,
      })
    }
  }
  return events
}

function missionEvent(previous, next) {
  const before = previous?.current
  const after = next?.current
  // Ohne laufende Mission gibt es nichts zu melden; eine beendete Mission ist
  // kein Stufenwechsel. Wechselt die ID, ist es dieselbe Stufe einer neuen
  // Mission und damit ein neues Ereignis.
  if (!after?.id) return null
  if (before?.id === after.id && Number(before.stageIndex) === Number(after.stageIndex)) return null
  return {
    type: 'mission.stage',
    id: 'mission:' + after.id + ':' + after.stageIndex,
    missionId: after.id,
    stageIndex: Number(after.stageIndex),
    priority: 1,
  }
}

function routingEvent(previous, next) {
  const before = arrayOf(previous?.keys)
    .map((key) => [key.key, key.rpm, key.cooldownMs, key.inflight, key.learnedLimit].join(':'))
    .join('|')
  const after = arrayOf(next?.keys)
    .map((key) => [key.key, key.rpm, key.cooldownMs, key.inflight, key.learnedLimit].join(':'))
    .join('|')
  if (before === after) return null
  return { type: 'routing.changed', id: 'routing:' + after, priority: 3 }
}

export function normalizeRuntime(input = {}) {
  return {
    status: normalizeStatus(input.status),
    routing: normalizeRouting(input.routing),
    board: normalizeBoard(input.board),
    roles: normalizeList(input.roles),
    sessions: normalizeList(input.sessions),
    workspaces: normalizeList(input.workspaces),
  }
}

export function diffRuntime(previous, next) {
  if (!previous) return []
  const events = []
  const beforeJobs = new Map(previous.status.jobs.map((job) => [job.id, job]))
  for (const job of next.status.jobs) {
    const event = jobEvent(beforeJobs.get(job.id), job)
    if (event) events.push(event)
  }
  events.push(...boardEvents(previous.board, next.board))
  const mission = missionEvent(previous.status.missions, next.status.missions)
  if (mission) events.push(mission)
  const routing = routingEvent(previous.routing, next.routing)
  if (routing) events.push(routing)
  // Stoerm-Erkennung: ab fuenf Ereignissen in einer Aktualisierung pulsiert
  // nur noch Prioritaet 1, und das kurz. Der Rueckgabewert traegt das Flag,
  // damit die Buehne nicht raten muss.
  const storm = events.length >= 5
  if (storm) events.sort((a, b) => (a.priority || 9) - (b.priority || 9))
  return storm ? { events, storm } : events
}

export function createRuntimeProjection() {
  let previous = null
  return {
    update(input) {
      const next = normalizeRuntime(input)
      const diff = diffRuntime(previous, next)
      previous = next
      return { ...next, ...(Array.isArray(diff) ? { events: diff } : diff) }
    },
    reset() {
      previous = null
    },
  }
}
