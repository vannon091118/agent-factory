// Intake: die Entscheidung, welche Line laeuft, und ihre Ausfuehrung.
//
// Der Kern ist reine Klassifikation (kein Netz, keine DB) plus drei duenne
// Verzweigungen. Der Chat-Pfad laeuft zusaetzlich durch den echten Daemon
// gegen einen lokalen Provider-Stub: geprueft wird, dass die Direktantwort
// ohne Werkzeuge, ohne Job und ohne Mission zurueckkommt.
import http from 'node:http'
import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(os.tmpdir(), `factory-intake-${process.pid}`)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
process.env.FACTORY_DB = path.join(TMP, 'intake.db')
process.env.FACTORY_DATA_DIR = TMP

const { classifyLane, classifyMissionShape, LANES, CHAT_MAX, runIntake } = await import('../lib/intake.mjs')

// --- 1. Klassifikation -------------------------------------------------------
const lane = (input) => classifyLane(input).lane
const reason = (input) => classifyLane(input).reason

let empty = ''
try { classifyLane({ task: '   ' }) } catch (error) { empty = error.code }
ok('lane.rejects_empty', empty === 'bad_request' && LANES.length === 3, `code=${empty}`)

ok('lane.explicit_chat', lane({ task: 'irgendwas', mode: 'chat' }) === 'chat')
ok('lane.explicit_quick', lane({ task: 'irgendwas', mode: 'quick' }) === 'quick')
ok('lane.explicit_mission', lane({ task: 'irgendwas', mode: 'mission' }) === 'mission')

let badMode = ''
try { classifyLane({ task: 'x', mode: 'turbo' }) } catch (error) { badMode = error.code }
ok('lane.rejects_unknown_mode', badMode === 'bad_request', `code=${badMode}`)

ok('lane.question_is_chat',
  lane({ task: 'Was ist die Hauptstadt von Frankreich?' }) === 'chat',
  reason({ task: 'Was ist die Hauptstadt von Frankreich?' }))

ok('lane.small_task_is_quick',
  lane({ task: 'fix typo in README' }) === 'quick',
  reason({ task: 'fix typo in README' }))

// Eine Frage bleibt eine Frage, bis der Umfang sie zur Recherche macht.
ok('lane.question_326_is_chat',
  lane({ task: `Warum ist der Job rot? ${'Er lief gegen eine Wand. '.repeat(14)}` }) === 'chat',
  `len=${`Warum ist der Job rot? ${'Er lief gegen eine Wand. '.repeat(14)}`.length}`)

// Der Kontext ist Rahmen, kein Umfang.
ok('lane.context_does_not_flip_question',
  lane({ task: 'Was ist 2+2?', context: 'x'.repeat(700) }) === 'chat',
  reason({ task: 'Was ist 2+2?', context: 'x'.repeat(700) }))

// Hoeflichkeit ist kein Auftrag: kein editor-Job fuer "Danke".
ok('lane.greeting_is_chat',
  lane({ task: 'Hi' }) === 'chat' && lane({ task: 'Danke!' }) === 'chat' && lane({ task: 'ok' }) === 'chat')

// Die Verb-Liste darf Nomen nicht als Handlung lesen und Imperative nicht
// verpassen. Beides ist gemessen, nicht geraten.
ok('lane.imperative_is_quick',
  lane({ task: 'Mach das Fenster zu' }) === 'quick' && lane({ task: 'behebe den Fehler' }) === 'quick',
  `mach=${lane({ task: 'Mach das Fenster zu' })}, behebe=${lane({ task: 'behebe den Fehler' })}`)
ok('lane.noun_is_not_action', lane({ task: 'Der Baum ist gross.' }) === 'chat', reason({ task: 'Der Baum ist gross.' }))
ok('lane.weak_mission_word_in_question_is_chat',
  lane({ task: 'Was ist der Plan fuer morgen?' }) === 'chat' && lane({ task: 'Refactor die Auth-Schicht?' }) === 'mission',
  `plan=${lane({ task: 'Was ist der Plan fuer morgen?' })}, refactor=${lane({ task: 'Refactor die Auth-Schicht?' })}`)

let chatCap = ''
try { classifyLane({ task: 'x'.repeat(700), mode: 'chat' }) } catch (error) { chatCap = error.code }
ok('lane.explicit_chat_has_cap', chatCap === 'bad_request', `code=${chatCap}`)

// Chat hat keine Werkzeuge: ein Dateibezug braucht einen Job.
ok('lane.code_is_not_chat',
  lane({ task: 'was steht in factory/config.json?' }) === 'quick',
  reason({ task: 'was steht in factory/config.json?' }))

ok('lane.keyword_is_mission',
  lane({ task: 'Refactor die Auth-Schicht' }) === 'mission',
  reason({ task: 'Refactor die Auth-Schicht' }))

ok('lane.long_is_mission',
  lane({ task: `Bitte pruefe ${'sehr '.repeat(140)}genau.` }) === 'mission',
  reason({ task: 'langer Text' }))

ok('lane.codeblock_is_mission',
  lane({ task: 'Nimm das:\n```js\nconst a = 1\n```' }) === 'mission',
  reason({ task: 'Codeblock' }))

ok('lane.orchestrator_is_mission',
  lane({ task: 'kleine Frage?', role: 'orchestrator' }) === 'mission')

// Die Lane waehlt die Struktur, die Rolle den ersten Bearbeiter.
ok('lane.role_tester',
  classifyLane({ task: 'teste die API' }).role === 'test-agent',
  classifyLane({ task: 'teste die API' }).role)
ok('lane.role_code_searcher',
  classifyLane({ task: 'was steht in config.json?' }).role === 'code-searcher',
  classifyLane({ task: 'was steht in config.json?' }).role)
ok('lane.research_has_registered_role',
  classifyLane({ task: 'recherchiere die GitHub API' }).role === 'code-searcher',
  classifyLane({ task: 'recherchiere die GitHub API' }).role)
ok('lane.explicit_research_is_quick',
  classifyLane({ task: 'recherchiere die GitHub API' }).lane === 'quick',
  classifyLane({ task: 'recherchiere die GitHub API' }).lane)
ok('lane.role_editor_for_edit',
  classifyLane({ task: 'fix typo in README' }).role === 'editor',
  classifyLane({ task: 'fix typo in README' }).role)
ok('shape.refactor_deep', classifyMissionShape('Refactor die Auth-Schicht') === 'deep')
ok('shape.rename_small', classifyMissionShape('Benenne die Variable um') === 'small')
ok('shape.plain_standard', classifyMissionShape('x'.repeat(300)) === 'standard')
ok('shape.long_with_kleine_is_not_small',
  classifyMissionShape(('x kleine Entscheidung '.repeat(50))) === 'standard',
  classifyMissionShape(('x kleine Entscheidung '.repeat(50))))

// Kein Verb, keine Frage: eine Nachricht, kein Auftrag. Bis 600 Zeichen.
ok('lane.description_is_chat',
  lane({ task: 'Ich habe heute einen ziemlich langen Tag hinter mir und wollte nur kurz wissen, wie es dem Projekt geht und ob irgendwas auffaellig ist.' }) === 'chat',
  reason({ task: 'Plauderei' }))

// Die Grenze ist die Umfangsgrenze, nicht die Laenge eines kurzen Auftrags:
// ein 284-Zeichen-Auftrag mit Verb ist genau die Abkuerzung, die gemeint war.
ok('lane.action_284_is_quick',
  lane({ task: 'Benenne die Variable in der Sitzungsliste um, passe alle Verwendungen an und pruefe anschliessend mit dem Testlauf, dass nichts anderes kaputtgegangen ist und die Ausgabe weiterhin stimmt.' }) === 'quick',
  reason({ task: '284 Zeichen mit Verb' }))

const atLimit = 'a'.repeat(CHAT_MAX)
ok('lane.limit_600_is_chat', lane({ task: atLimit }) === 'chat' && lane({ task: `${atLimit}a` }) === 'mission',
  `600=${lane({ task: atLimit })}, 601=${lane({ task: `${atLimit}a` })}`)

ok('lane.context_keyword_does_not_flip',
  lane({ task: 'Was ist 2+2?', context: 'Der Plan ist wichtig.' }) === 'chat',
  reason({ task: 'Was ist 2+2?', context: 'Der Plan ist wichtig.' }))

// --- 2. Verzweigung ohne Modell, Queue und Mission ---------------------------
const seen = { answer: 0, enqueue: 0, mission: 0 }

const chatRun = await runIntake({ task: 'Was ist 2+2?' }, {
  answer: async ({ task }) => { seen.answer += 1; return { reply: `antwort auf ${task}`, ms: 1, model: 'stub' } },
  enqueue: async () => { seen.enqueue += 1; return null },
  startMission: async () => { seen.mission += 1; return null },
})
ok('run.chat_answers',
  chatRun.lane === 'chat' && chatRun.reply === 'antwort auf Was ist 2+2?' && seen.answer === 1,
  `lane=${chatRun.lane}`)
ok('run.chat_has_no_job', seen.enqueue === 0 && seen.mission === 0 && !('job' in chatRun))

let quickInput = null
const quickRun = await runIntake({ task: 'fix typo in README' }, {
  enqueue: async (input) => { quickInput = input; return { id: 'job-1' } },
  createSession: () => ({ id: 'session-auto' }),
  closeSession: () => { throw new Error('close haette nicht laufen duerfen') },
  answer: async () => { throw new Error('chat haette nicht laufen duerfen') },
  startMission: async () => { throw new Error('mission haette nicht laufen duerfen') },
})
ok('run.quick_enqueues_editor',
  quickRun.lane === 'quick' && quickInput.role === 'editor' && quickInput.task === 'fix typo in README'
    && quickInput.sessionId === 'session-auto' && quickRun.job.id === 'job-1',
  `role=${quickInput.role}, session=${quickInput.sessionId}`)

let metaSession = null
let metaInput = null
const metaRun = await runIntake({ task: 'fix typo', project: 'factory', workspace: 'W' }, {
  createSession: (input) => { metaSession = input; return { id: 'session-meta' } },
  enqueue: async (input) => { metaInput = input; return { id: 'job-meta', sessionId: input.sessionId } },
})
ok('run.quick_keeps_project_workspace',
  metaRun.lane === 'quick' && metaSession?.project === 'factory' && metaSession?.workspace === 'W'
    && metaInput?.workspace === 'W',
  `project=${metaSession?.project}, workspace=${metaSession?.workspace}`)

let inferredRole = null
await runIntake({ task: 'teste die API' }, {
  enqueue: async (input) => { inferredRole = input.role; return { id: 'job-role' } },
  createSession: () => ({ id: 'session-role' }),
})
ok('run.quick_infers_test_role', inferredRole === 'test-agent', String(inferredRole))

// Scheitert das Einreihen, bleibt keine leere aktive Session liegen.
let closed = ''
let failedEnqueue = ''
try {
  await runIntake({ task: 'fix typo' }, {
    enqueue: async () => { throw Object.assign(new Error('Queue voll'), { code: 'conflict' }) },
    createSession: () => ({ id: 'session-muell' }),
    closeSession: (id) => { closed = id },
  })
} catch (error) { failedEnqueue = error.code }
ok('run.quick_failure_closes_session', failedEnqueue === 'conflict' && closed === 'session-muell', `closed=${closed}`)

let roleInput = null
await runIntake({ task: 'fix typo', role: 'test-agent' }, {
  enqueue: async (input) => { roleInput = input; return { id: 'job-2' } },
})
ok('run.quick_keeps_role', roleInput.role === 'test-agent', `role=${roleInput.role}`)

let missionInput = null
const missionRun = await runIntake({ task: 'Refactor die Auth-Schicht', context: 'Zusatz' }, {
  startMission: async (input) => { missionInput = input; return { mission: { id: 'm-1' }, job: { id: 'j-1' } } },
  createSession: () => ({ id: 'session-mission' }),
  enqueue: async () => { throw new Error('quick haette nicht laufen duerfen') },
  answer: async () => { throw new Error('chat haette nicht laufen duerfen') },
})
ok('run.mission_goal_joins_context',
  missionRun.lane === 'mission' && missionInput.goal === 'Refactor die Auth-Schicht\n\nZusatz' && missionRun.mission.id === 'm-1',
  missionRun.reason)

// --- 3. End-to-End: Preview und Ausfuehrung ueber den echten Daemon ----------
let lastChatBody = null
const stub = http.createServer(async (req, res) => {
  let raw = ''
  for await (const chunk of req) raw += chunk
  try { lastChatBody = JSON.parse(raw) } catch { lastChatBody = {} }
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({
    id: 'intake-stub',
    choices: [{ index: 0, message: { role: 'assistant', content: 'Paris.' }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 4, completion_tokens: 1 },
  }))
})
await new Promise((resolve) => stub.listen(0, '127.0.0.1', resolve))
const stubBase = `http://127.0.0.1:${stub.address().port}/v1`
const port = await freePort()
const base = `http://127.0.0.1:${port}`

const env = {
  ...process.env,
  FACTORY_PORT: String(port),
  FACTORY_HOST: '127.0.0.1',
  FACTORY_DATA_DIR: TMP,
  FACTORY_DB: path.join(TMP, 'server.db'),
  FACTORY_RUN_SOURCE: 'intake-test',
  FACTORY_PROVIDER: 'nvidia',
  FACTORY_MODEL: '',
  NVIDIA_MODEL: '',
  AGNES_MODEL: '',
  OPENROUTER_MODEL: '',
  // Keine Worker: Jobs bleiben queued. Der Intake-Pfad wird geprueft, nicht
  // die Ausfuehrung der Queue (die hat ihre eigenen Suiten).
  FACTORY_WORKERS: '0',
  FACTORY_RPM_LIMIT: '100',
  FACTORY_BASE_URL: stubBase,
  AGNES_BASE_URL: stubBase,
  OPENROUTER_BASE_URL: stubBase,
  NVIDIA_API_KEY: 'nvapi-intake-test-123456',
  AGNES_API_KEY: '',
  OPENROUTER_API_KEY: '',
  NVIDIA_NIM_API_KEY: '',
  NVIDIA_API_KEYS: '',
  FACTORY_API_KEY: '',
  AGENT_KEYS: '',
  AGENT_KEYS_FILE: '',
  GROQ_API_KEY: '',
}
const daemon = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
})
let log = ''
daemon.stdout.on('data', (chunk) => (log += chunk))
daemon.stderr.on('data', (chunk) => (log += chunk))

const call = async (route, options = {}) => {
  const response = await fetch(base + route, options)
  const text = await response.text()
  let body = {}
  try { body = JSON.parse(text) } catch {}
  return { status: response.status, body, text }
}
const post = (route, body) => call(route, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: base },
  body: JSON.stringify(body),
})
const waitUp = async () => {
  for (let i = 0; i < 600; i += 1) {
    try { if ((await fetch(base + '/api/health')).ok) return true } catch {}
    await sleep(100)
  }
  return false
}

try {
  const up = await waitUp()
  ok('route.server_up', up, up ? `port ${port}` : log.slice(-500))
  // Ohne Pool-Auswahl hat der Router keine Kandidaten: Template-Modelle sind
  // Kandidaten, keine stille Routing-Entscheidung (gleiche Regel wie live).
  await post('/api/config/models', { provider: 'nvidia', model: 'nvidia/nemotron-3.5-lightning-30b-a3b', pool: true })

  const preview = await post('/api/intake/preview', { task: 'Was ist die Hauptstadt von Frankreich?' })
  ok('route.preview_chat',
    preview.status === 200 && preview.body.lane === 'chat' && preview.body.reason === 'Frage',
    `status=${preview.status}, lane=${preview.body.lane}`)

  const previewBad = await post('/api/intake/preview', { task: '' })
  ok('route.preview_rejects_empty', previewBad.status === 400, `status=${previewBad.status}`)

  // Badge und Submit muessen bei derselben Eingabe dieselbe Lane nennen. Der
  // UI-Default schickt im Select `orchestrator`, im Submit aber role: ''.
  const question = 'Was ist die Hauptstadt von Frankreich?'
  const previewDefault = await post('/api/intake/preview', { task: question, role: '', mode: '' })
  const submitDefault = await post('/api/intake', { task: question, role: '', mode: '' })
  ok('route.preview_matches_submit',
    previewDefault.body.lane === submitDefault.body.lane && previewDefault.body.lane === 'chat',
    `preview=${previewDefault.body.lane}, submit=${submitDefault.body.lane}`)

  const quick = await post('/api/intake', { task: 'fix typo in README', mode: 'quick' })
  const quickJob = quick.body.job?.id ? await call(`/api/jobs/${quick.body.job.id}`) : { body: {} }
  ok('route.intake_quick',
    quick.status === 202 && quick.body.lane === 'quick' && quickJob.body.state === 'queued' && quickJob.body.role === 'editor'
      && !quickJob.body.missionId,
    `status=${quick.status}, role=${quickJob.body.role}, mission=${quickJob.body.missionId}`)

  const mission = await post('/api/intake', { task: 'Refactor die Auth-Schicht', mode: 'mission' })
  const missionGet = mission.body.mission?.id ? await call(`/api/missions/${mission.body.mission.id}`) : { body: {} }
  const missionStage = missionGet.body?.stage || missionGet.body?.mission?.stage
  ok('route.intake_mission',
    mission.status === 202 && mission.body.lane === 'mission' && missionStage === 'plan',
    `status=${mission.status}, stage=${missionStage}, body=${missionGet.text.slice(0, 160)}`)

  // Status ist eine Session-Sicht, kein globaler Eimer.
  const missionSession = mission.body.mission?.sessionId
  const scopedStatus = missionSession ? await call('/api/status?sessionId=' + encodeURIComponent(missionSession)) : { body: {} }
  ok('route.status_scoped_mission',
    scopedStatus.status === 200 && scopedStatus.body.missions?.current?.id === mission.body.mission?.id,
    `session=${missionSession}, current=${scopedStatus.body.missions?.current?.id}`)
  const scopedJobs = scopedStatus.body.jobs || []
  ok('route.status_scoped_jobs',
    scopedJobs.length > 0 && scopedJobs.every((job) => job.sessionId === missionSession),
    `${scopedJobs.length} Jobs, fremde=${scopedJobs.filter((job) => job.sessionId !== missionSession).length}`)
  const badStatus = await call('/api/status?sessionId=gibt-es-nicht')
  ok('route.status_rejects_unknown_session', badStatus.status === 404, `status=${badStatus.status}`)

  // Der HTTP-Vertrag akzeptiert session_id; die Ausfuehrung darf es nicht
  // wegwerfen und eine neue Session anlegen.
  const snakeSession = await post('/api/sessions', { name: 'Snake-Intake', project: 'test' })
  const snake = await post('/api/intake', { task: 'fix typo in README', mode: 'quick', session_id: snakeSession.body.id })
  const snakeJob = snake.body.job?.id ? await call(`/api/jobs/${snake.body.job.id}`) : { body: {} }
  ok('route.intake_accepts_snake_session',
    snake.status === 202 && snakeJob.body.sessionId === snakeSession.body.id,
    `session=${snakeSession.body.id}, jobSession=${snakeJob.body.sessionId}`)

  // Die Direktantwort: ein Modellcall, keine Werkzeuge, kein Job, keine Mission.
  const before = (await call('/api/status')).body?.jobs?.length ?? null
  const chat = await post('/api/intake', { task: 'Was ist die Hauptstadt von Frankreich?' })
  const after = (await call('/api/status')).body?.jobs?.length ?? null
  ok('route.intake_chat',
    chat.status === 200 && chat.body.lane === 'chat' && chat.body.reply === 'Paris.',
    `status=${chat.status}, reply=${chat.body.reply}, body=${chat.text.slice(0, 200)}, log=${log.slice(-300)}`)
  ok('route.intake_chat_no_job',
    before !== null && after === before && !('job' in chat.body) && !('mission' in chat.body),
    `jobs ${before} -> ${after}`)
  ok('route.intake_chat_no_tools',
    Array.isArray(lastChatBody?.tools) === false && !JSON.stringify(lastChatBody?.messages || []).includes('Werkzeugbudget'),
    `tools=${Array.isArray(lastChatBody?.tools)}, finalPrompt=${JSON.stringify(lastChatBody?.messages || []).includes('Werkzeugbudget')}`)

  const badSession = await post('/api/intake', { task: 'Was ist 2+2?', sessionId: 'gibt-es-nicht' })
  ok('route.intake_bad_session', badSession.status === 404, `status=${badSession.status}`)
} finally {
  daemon.kill()
  stub.close()
}

// SQLite haelt die Datei; unter Windows scheitert das Loeschen dann. Der
// Testlauf ist auch mit liegengebliebenem TMP gueltig.
try { await rm(TMP, { recursive: true, force: true }) } catch {}
if (failed) {
  console.log(`\n${failed} Intake-Pruefung(en) rot`)
  process.exit(1)
}
console.log('\nIntake-Pruefungen gruen')

async function freePort() {
  return await new Promise((resolve, reject) => {
    const probe = http.createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const port = probe.address().port
      probe.close(() => resolve(port))
    })
  })
}
