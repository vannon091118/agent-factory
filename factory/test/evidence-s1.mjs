// S1-Beleg ueber die echte HTTP-API: Daemon, zwei Provider, ein gepinnter Job.
// Route 1 (NVIDIA) antwortet absichtlich 500, ausgefuehrt wird der naechste
// Kandidat der Router-Kette (Agnes). Kein Netz, keine echten Keys; jede
// API-Antwort wird unveraendert in docs/evidence/S1/api abgelegt.
import http from 'node:http'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.evidence-s1')
const OUT = path.join(ROOT, 'docs', 'evidence', 'S1', 'api')
const READY = path.join(OUT, '00-ready.json')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function freePort() {
  const probe = http.createServer()
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return port
}

const contract = JSON.stringify({
  version: 1,
  role: 'thinker',
  status: 'complete',
  summary: 'S1-Beleg: der Stub hat den gerankten Fallback-Pfad beantwortet.',
  evidence: ['factory/lib/model-router.mjs:1', 'factory/lib/llm.mjs:1'],
  scope: 'Nur der Routing-Beleg; keine Repository-Aenderung durch den Job.',
  acceptance: 'Der Job beendet auf der zweiten Route der Router-Kette.',
  board: {
    state: 'idle',
    summary: 'S1-Fallback belegt.',
    openTasks: [],
    knownIssues: [],
    checked: ['orchestrator'],
    handoff: 'Keine offenen Punkte.',
  },
}, null, 2)

const hits = []
const stub = http.createServer((req, res) => {
  const url = String(req.url || '')
  hits.push({ at: new Date().toISOString(), method: req.method, url, status: url.startsWith('/nvidia/') ? 500 : 200 })
  if (url.startsWith('/nvidia/')) {
    res.writeHead(500, { 'Content-Type': 'text/plain' })
    res.end('provider kaputt')
    return
  }
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({
    id: 'stub-s1',
    object: 'chat.completion',
    choices: [{ index: 0, message: { role: 'assistant', content: ['S1-Stub.', '', 'CONTRACT:', '```json', contract, '```'].join('\n') }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 10, completion_tokens: 20 },
  }))
})

await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
await mkdir(OUT, { recursive: true })
await new Promise((resolve) => stub.listen(0, '127.0.0.1', resolve))
const stubBase = `http://127.0.0.1:${stub.address().port}`
const port = await freePort()
const base = `http://127.0.0.1:${port}`

const daemonEnv = {
  ...process.env,
  FACTORY_PORT: String(port),
  FACTORY_HOST: '127.0.0.1',
  FACTORY_DATA_DIR: path.relative(ROOT, TMP),
  FACTORY_DB: path.relative(ROOT, path.join(TMP, 'factory.db')),
  FACTORY_PROVIDER: 'nvidia',
  FACTORY_BASE_URL: `${stubBase}/nvidia/v1`,
  AGNES_BASE_URL: `${stubBase}/agnes/v1`,
  NVIDIA_API_KEY: 'nvapi-s1-evidence-fixture',
  AGNES_API_KEY: 'agnes-s1-evidence-fixture',
  // Ein Provider ohne Key ist kein Kandidat der Rangfolge: alle fremden Keys
  // explizit leeren, damit die Kette reproduzierbar bleibt.
  AGNES_API_KEY_2: '',
  OPENROUTER_API_KEY: '',
  GROQ_API_KEY: '',
  MISTRAL_API_KEY: '',
  GEMINI_API_KEY: '',
  GOOGLE_API_KEY: '',
  CEREBRAS_API_KEY: '',
  GITHUB_TOKEN: '',
  GH_TOKEN: '',
  TOGETHER_API_KEY: '',
  OPENAI_API_KEY: '',
  FACTORY_API_KEY: '',
  AGENT_KEYS: '',
  AGENT_KEYS_FILE: '',
  FACTORY_MODEL: '',
  FACTORY_RPM_LIMIT: '100',
  FACTORY_WORKERS: '1',
}
delete daemonEnv.FACTORY_ROUTE_STRATEGY
delete daemonEnv.FACTORY_FALLBACK_PROVIDERS
delete daemonEnv.FACTORY_ROUTE_ALL_PROVIDERS

const assertions = []
const check = (name, condition, detail = '') => {
  assertions.push({ name, ok: Boolean(condition), detail })
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

const daemon = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env: daemonEnv,
  stdio: ['ignore', 'pipe', 'pipe'],
})
let daemonLog = ''
daemon.stdout.on('data', (chunk) => { daemonLog += chunk })
daemon.stderr.on('data', (chunk) => { daemonLog += chunk })

async function request(label, method, route, body, save = true) {
  const response = await fetch(base + route, {
    method,
    headers: { 'Content-Type': 'application/json', ...(method === 'GET' ? {} : { origin: base }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
  const text = await response.text()
  let parsed = text
  // Testaufbau: Fehler absichtlich ignoriert
  try { parsed = JSON.parse(text) } catch {}
  if (save) {
    await writeFile(
      path.join(OUT, `${label}.json`),
      `${JSON.stringify({ request: { method, path: route, body: body ?? null }, status: response.status, at: new Date().toISOString(), response: parsed }, null, 2)}\n`,
    )
  }
  return { status: response.status, data: parsed }
}

function pick(config, providerId, modelId) {
  return config?.providers?.find((entry) => entry.id === providerId)?.models?.find((entry) => entry.id === modelId) || null
}

let failed = 0
try {
  let up = false
  for (let i = 0; i < 80 && !up; i += 1) {
    try {
      up = (await fetch(`${base}/api/health`)).ok
    // Testaufbau: Fehler absichtlich ignoriert
    } catch {}
    if (!up) await sleep(200)
  }
  check('api.health', up, base)
  if (!up) throw new Error('Daemon nicht erreichbar')

  await request('01-health', 'GET', '/api/health')
  const config = await request('02-config', 'GET', '/api/config')
  // S1: Die API kennt weder Fallback-Liste noch Sammelschalter.
  const configKeys = Object.keys(config.data || {})
  check('api.no_fallback_list', !configKeys.includes('fallbackProviders') && !configKeys.includes('routeAllProviders'), configKeys.join(','))
  check('api.pool_empty_at_start', config.data?.provider?.models?.every((model) => model.enabled === false) === true, 'frische DB = leerer Pool')

  const nvidiaModel = 'nvidia/nemotron-3.5-lightning-30b-a3b'
  const agnesModel = 'agnes-2.5-flash'
  const poolNvidia = await request('03-pool-nvidia', 'POST', '/api/config/models', { provider: 'nvidia', model: nvidiaModel, pool: true, weight: 1 })
  const poolAgnes = await request('04-pool-agnes', 'POST', '/api/config/models', { provider: 'agnes', model: agnesModel, pool: true, weight: 1 })
  check('api.pool_selected', poolNvidia.status === 200 && poolAgnes.status === 200 && pick(poolNvidia.data, 'nvidia', nvidiaModel)?.pool === true && pick(poolAgnes.data, 'agnes', agnesModel)?.pool === true, `${nvidiaModel} + ${agnesModel}`)

  const created = await request('05-job-created', 'POST', '/api/jobs', {
    role: 'thinker',
    task: 'S1-Beleg: gepinnter Provider faellt auf die naechste Route der Router-Kette.',
    model: nvidiaModel,
  })
  check('api.job_accepted', created.status === 202 && Boolean(created.data?.id), JSON.stringify(created.data).slice(0, 120))

  let done = null
  for (let i = 0; i < 120; i += 1) {
    done = await request('06-job-final', 'GET', `/api/jobs/${created.data.id}`, undefined, i === 119)
    if (done.data?.state && !['running', 'queued', 'waiting'].includes(done.data.state)) break
    await sleep(150)
  }
  // Letzten Stand immer ablegen, auch wenn die Schleife frueher abbricht.
  await writeFile(
    path.join(OUT, '06-job-final.json'),
    `${JSON.stringify({ request: { method: 'GET', path: `/api/jobs/${created.data.id}` }, status: done.status, at: new Date().toISOString(), response: done.data }, null, 2)}\n`,
  )
  check('api.job_complete_on_second_route', done.data?.state === 'complete' && done.data?.exit === 0 && done.data?.provider === 'agnes' && done.data?.model === agnesModel, `${done.data?.state}/${done.data?.exit} · ${done.data?.provider}/${done.data?.model}`)

  const trace = await request('07-trace', 'GET', '/api/trace?limit=200')
  const events = (trace.data?.events || []).filter((event) => event.jobId === done.data?.id)
  await writeFile(path.join(OUT, '08-job-events.json'), `${JSON.stringify({ jobId: done.data?.id, events }, null, 2)}\n`)
  const routeEvent = events.find((event) => event.type === 'routing.model')
  const fallbackEvent = events.find((event) => event.type === 'routing.fallback')
  const picks = events.filter((event) => event.type === 'routing.pick')
  check('api.route_decided_by_router', routeEvent?.provider === 'nvidia' && routeEvent?.model === nvidiaModel && Number.isFinite(routeEvent?.score), JSON.stringify(routeEvent && { provider: routeEvent.provider, model: routeEvent.model, score: routeEvent.score }))
  check('api.fallback_is_next_route', fallbackEvent?.von === 'nvidia' && fallbackEvent?.nach === 'agnes' && fallbackEvent?.grund === 'server_error', JSON.stringify(fallbackEvent || null))
  check('api.provider_order_observed', hits.length >= 2 && hits[0].url.startsWith('/nvidia/') && hits.some((hit) => hit.url.startsWith('/agnes/')) && hits.findIndex((hit) => hit.url.startsWith('/agnes/')) > 0, hits.map((hit) => `${hit.status} ${hit.url}`).join(' -> '))
  check('api.picks_recorded', picks.every((event) => event.provider) && picks.some((event) => event.provider === 'agnes'), picks.map((event) => `${event.provider}/${event.modell}`).join(' · '))

  await writeFile(path.join(OUT, '09-stub-requests.json'), `${JSON.stringify({ note: 'Reihenfolge der Provider-Aufrufe am lokalen Stub (Authorization nicht protokolliert)', requests: hits }, null, 2)}\n`)
  await writeFile(READY, `${JSON.stringify({
    generatedAt: new Date().toISOString(),
    node: process.version,
    commit: process.env.FACTORY_EVIDENCE_COMMIT || null,
    base,
    assertions,
    passed: assertions.filter((entry) => entry.ok).length,
    failed: assertions.filter((entry) => !entry.ok).length,
  }, null, 2)}\n`)
  failed = assertions.filter((entry) => !entry.ok).length
} catch (error) {
  failed += 1
  console.error(`FAIL  evidence.exception — ${(error.stack || error.message).split('\n')[0]}`)
  await writeFile(path.join(OUT, '00-error.log'), `${error.stack || error.message}\nDaemon-Log:\n${daemonLog.slice(-4000)}\n`)
} finally {
  // Testaufbau: Fehler absichtlich ignoriert
  try { daemon.kill('SIGKILL') } catch {}
  await new Promise((resolve) => stub.close(resolve))
  await rm(TMP, { recursive: true, force: true })
}

if (failed) process.exit(1)
console.log(`S1-API-Beleg gruen: ${assertions.length} Pruefungen, Belege in docs/evidence/S1/api`)
