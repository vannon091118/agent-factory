// P3-Abnahme: Laufzeit-Projektion. Die Projektion uebersetzt zwei
// Status-Snapshots in Ereignisse; sie darf weder Ereignisse erfinden noch
// verschlucken. Geprueft wird gegen echte /api/status-Formen (jobs, missions,
// board, routing), nicht gegen erfundene Zwischenstaende.
import { createRuntimeProjection, diffRuntime, normalizeRuntime } from '../ui/projection.js'

let failed = 0
const ok = (name, cond, detail = '') => {
  if (cond) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const job = (id, over = {}) => ({ id, role: 'editor', state: 'running', parentId: null, ...over })
const snapshot = ({ jobs = [], mission = null, threads = [], routing = { keys: [] } } = {}) => ({
  status: {
    jobs,
    missions: { running: mission ? 1 : 0, blocked: 0, complete: 0, current: mission },
    board: { threads },
  },
  board: { threads },
  routing,
})

// --- 1. Erster Snapshot ist eine Basis, kein Ereignisregen ------------------
const projection = createRuntimeProjection()
const first = projection.update(snapshot({ jobs: [job('j1')], mission: { id: 'm1', stage: 'plan', stageIndex: 0 } }))
ok('projection.first_snapshot_is_quiet', Array.isArray(first.events) && first.events.length === 0,
  `${first.events.length} Events`)

// --- 2. created -> delegated -> state -> finished --------------------------
const created = projection.update(snapshot({ jobs: [job('j1'), job('j2', { state: 'waiting' })] }))
ok('projection.job_created',
  created.events.length === 1 && created.events[0].type === 'job.created' && created.events[0].jobId === 'j2',
  JSON.stringify(created.events.map((e) => e.type)))

const delegated = projection.update(snapshot({
  jobs: [job('j1'), job('j2', { parentId: 'j1', state: 'waiting' })],
}))
ok('projection.created_to_delegated',
  delegated.events.length === 1 && delegated.events[0].type === 'job.delegated' &&
  delegated.events[0].parentId === 'j1' && delegated.events[0].priority === 1,
  JSON.stringify(delegated.events))

const stateChange = projection.update(snapshot({
  jobs: [job('j1'), job('j2', { parentId: 'j1', state: 'running' })],
}))
ok('projection.job_state',
  stateChange.events.length === 1 && stateChange.events[0].type === 'job.state' &&
  stateChange.events[0].from === 'waiting' && stateChange.events[0].to === 'running',
  JSON.stringify(stateChange.events))

const finished = projection.update(snapshot({
  jobs: [job('j1'), job('j2', { parentId: 'j1', state: 'complete' })],
}))
ok('projection.job_finished_complete_not_critical',
  finished.events.length === 1 && finished.events[0].type === 'job.finished' &&
  finished.events[0].priority === 2,
  JSON.stringify(finished.events))

const failedJob = projection.update(snapshot({
  jobs: [job('j1'), job('j2', { parentId: 'j1', state: 'failed' })],
}))
ok('projection.job_finished_failed_is_critical',
  failedJob.events.length === 1 && failedJob.events[0].type === 'job.finished' &&
  failedJob.events[0].priority === 1,
  JSON.stringify(failedJob.events))

// --- 3. Mission: genau ein Ereignis pro Stufenwechsel ---------------------
projection.reset()
projection.update(snapshot({ mission: { id: 'm1', stage: 'plan', stageIndex: 0 } }))
const stage1 = projection.update(snapshot({ mission: { id: 'm1', stage: 'plan-review', stageIndex: 1 } }))
const stageSame = projection.update(snapshot({ mission: { id: 'm1', stage: 'plan-review', stageIndex: 1 } }))
ok('projection.mission_stage_once_per_index',
  stage1.events.filter((e) => e.type === 'mission.stage').length === 1 &&
  stage1.events[0].stageIndex === 1 && stageSame.events.length === 0,
  `stage1=${stage1.events.length}, same=${stageSame.events.length}`)

// Fehlt der Index in beiden Snapshots, normalisiert die Projektion beide auf
// 0 — kein erfundener Wechsel. (Ein echter Wechsel 1 -> ohne Index ist 1 -> 0
// und bleibt ein Ereignis.)
projection.reset()
projection.update(snapshot({ mission: { id: 'm9', stage: 'plan' } }))
const stageMissingIndex = projection.update(snapshot({ mission: { id: 'm9', stage: 'plan' } }))
ok('projection.mission_missing_index_does_not_invent_events',
  stageMissingIndex.events.length === 0,
  JSON.stringify(stageMissingIndex.events.map((e) => e.type)))

const otherMission = projection.update(snapshot({ mission: { id: 'm2', stage: 'plan', stageIndex: 0 } }))
ok('projection.mission_id_change_is_a_stage_event',
  otherMission.events.filter((e) => e.type === 'mission.stage').length === 1 &&
  otherMission.events[0].missionId === 'm2',
  JSON.stringify(otherMission.events))

const ended = projection.update(snapshot({ mission: null }))
ok('projection.mission_end_is_quiet', ended.events.length === 0,
  JSON.stringify(ended.events.map((e) => e.type)))

// --- 4. Board: Thread, Kommentar, Receipt-Signatur ------------------------
projection.reset()
projection.update(snapshot({ threads: [] }))
const thread = projection.update(snapshot({
  threads: [{ id: 't1', author: 'editor', comments: [], receipts: {} }],
}))
const comment = projection.update(snapshot({
  threads: [{ id: 't1', author: 'editor', comments: [{ author: 'thinker' }], receipts: {} }],
}))
const receipt = projection.update(snapshot({
  threads: [{ id: 't1', author: 'editor', comments: [{ author: 'thinker' }], receipts: { editor: { state: 'seen', seenAt: '2026-12-07T10:00:00Z' } } }],
}))
const receiptSame = projection.update(snapshot({
  threads: [{ id: 't1', author: 'editor', comments: [{ author: 'thinker' }], receipts: { editor: { state: 'seen', seenAt: '2026-12-07T10:00:00Z' } } }],
}))
ok('projection.board_events',
  thread.events.some((e) => e.type === 'board.thread') &&
  comment.events.some((e) => e.type === 'board.comment') &&
  receipt.events.some((e) => e.type === 'board.receipt') &&
  receiptSame.events.length === 0,
  `thread=${thread.events.length}, comment=${comment.events.length}, receipt=${receipt.events.length}, same=${receiptSame.events.length}`)

// --- 5. Storm: ab fuenf Ereignissen Sortierung und Flag -------------------
const before = normalizeRuntime({ status: { jobs: [job('a'), job('b'), job('c'), job('d'), job('e'), job('f')], missions: { current: null }, board: { threads: [] } }, board: { threads: [] } })
const after = normalizeRuntime({
  status: {
    jobs: [
      job('a', { state: 'complete' }), job('b', { state: 'failed' }), job('c', { state: 'complete' }),
      job('d', { state: 'failed' }), job('e', { state: 'complete' }), job('f', { state: 'failed' }),
    ],
    missions: { current: null }, board: { threads: [] },
  },
  board: { threads: [] },
})
const storm = diffRuntime(before, after)
ok('projection.storm_sorted',
  !Array.isArray(storm) && storm.storm === true && storm.events.length === 6 &&
  storm.events[0].priority === 1 && storm.events.at(-1).priority === 2,
  Array.isArray(storm) ? 'kein storm' : `events=${storm.events.length}, first=${storm.events[0].priority}`)

// --- 6. reset startet sauber ---------------------------------------------
projection.reset()
const afterReset = projection.update(snapshot({ jobs: [job('x')] }))
ok('projection.reset_is_clean', afterReset.events.length === 0, `${afterReset.events.length} Events`)

if (failed) {
  console.log(`Projektions-Pruefungen rot: ${failed} FAIL`)
  process.exitCode = 1
} else {
  console.log('Projektions-Pruefungen gruen')
}
