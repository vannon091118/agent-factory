// Free-Tier-Quoten und ENV-Provider: Der Router darf ein Limit nie erst beim
// Anbieter merken. Geprueft wird gegen einen Stub, nicht gegen echte Keys:
//   - Provider aus FACTORY_PROVIDERS_JSON (neu und als Template-Override)
//   - Embedding/STT sind keine Chat-Ziele, auch mit pool=1
//   - freeTier wird feldweise gemerged (Stundenlimit am Modell, Tag am Provider)
//   - Stundenlimit, Tageslimit, Tages-Token und providerweite Parallelitaet
//     blocken VOR dem Call (Exit 3 mit Grund, Stub-Zaehler bleibt stehen)
import http from 'node:http'
import path from 'node:path'
import net from 'node:net'
import { spawn, spawnSync } from 'node:child_process'
import { rm, mkdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.routing-quota')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const contract = (summary) => JSON.stringify({
  role: 'thinker',
  status: 'complete',
  summary,
  evidence: ['factory/config.json:1'],
  scope: 'Free-Tier-Quote pruefen.',
  acceptance: 'Job endet mit gueltigem Contract oder mit Exit 3 und Grund.',
  board: { state: 'idle', summary, openTasks: [], knownIssues: [], checked: ['orchestrator'], handoff: 'keine' },
})

let delayMs = 0
let active = 0
let peak = 0
const calls = []
const stub = http.createServer((req, res) => {
  let body = ''
  req.on('data', (chunk) => { body += chunk })
  req.on('end', async () => {
    let payload = {}
    try { payload = JSON.parse(body || '{}') } catch {}
    calls.push(String(payload.model || ''))
    active += 1
    peak = Math.max(peak, active)
    if (delayMs) await sleep(delayMs)
    active -= 1
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      id: 'stub-routing-quota',
      object: 'chat.completion',
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: `Bericht.\n\nCONTRACT:\n\`\`\`json\n${contract('Quote belegt.')}\n\`\`\``,
        },
        finish_reason: 'stop',
      }],
      usage: { prompt_tokens: 10, completion_tokens: 20 },
    }))
  })
})
await new Promise((resolve) => stub.listen(0, '127.0.0.1', resolve))
const stubUrl = `http://127.0.0.1:${stub.address().port}/v1`

async function freePort() {
  const probe = net.createServer()
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return port
}

const json = async (base, route, options = {}) => {
  const response = await fetch(`${base}${route}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  })
  const text = await response.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: response.status, data }
}

const waitHealth = async (base, tries = 150) => {
  for (let i = 0; i < tries; i += 1) {
    try {
      const health = await fetch(`${base}/api/health`)
      if (health.ok) return true
    } catch {}
    await sleep(120)
  }
  return false
}

const waitJob = async (base, id) => {
  let done = null
  for (let i = 0; i < 220; i += 1) {
    done = await json(base, `/api/jobs/${id}`)
    if (done.data?.state && !['running', 'queued', 'waiting'].includes(done.data.state)) break
    await sleep(120)
  }
  return done.data
}

// Provider-Definition fuer den Stub. Die Stundenlimits stehen am Modell, das
// Tageslimit am Provider — genau die Konstellation, die der Deep-Merge
// zusammensetzen muss. Ein Embedding-Modell mit pool=1 beweist den Typfilter.
function providerJson({ perHour, perDay, tokensPerDay }) {
  return JSON.stringify([{
    id: 'quota',
    name: 'Quota Stub',
    baseUrl: stubUrl,
    defaultModel: 'test-chat',
    models: [
      {
        id: 'test-chat',
        type: 'chat',
        contextWindow: 8000,
        free: true,
        capabilities: {
          maxInputTokens: 4096,
          maxOutputTokens: 200,
          outputReservation: 200,
          freeTier: { requestsPerHour: perHour },
        },
      },
      {
        id: 'test-embed',
        type: 'embedding',
        contextWindow: 4096,
        capabilities: {
          maxInputTokens: 4000,
          maxOutputTokens: 1,
          outputReservation: 1,
          freeTier: { requestsPerHour: 50 },
        },
      },
      {
        id: 'test-stt',
        type: 'stt',
        contextWindow: 4096,
        capabilities: {
          maxInputTokens: 4000,
          maxOutputTokens: 1,
          outputReservation: 1,
          freeTier: { requestsPerHour: 15 },
        },
      },
    ],
    rpmLimit: 60,
    keyEnv: ['QUOTA_API_KEY'],
    auth: 'bearer',
    supportsTools: true,
    maxTokens: 200,
    free: true,
    notes: 'Test-Provider aus der Umgebung.',
    capabilities: {
      profileVersion: 2,
      updatedAt: '2026-12-07T00:00:00.000Z',
      expiresAt: '2027-01-06T00:00:00.000Z',
      source: 'factory/test/routing-quota.mjs',
      trust: 'local-policy',
      maxOutputTokens: 200,
      outputReservation: 200,
      tokenizer: 'unknown',
      tokenCountMethod: 'utf8-bytes/3',
      bytesPerToken: 3,
      rpmLimit: 60,
      tpmLimit: null,
      inflightLimit: 1,
      freeTier: { requestsPerDay: perDay, tokensPerDay, note: 'Testzahlen.' },
    },
  }])
}

async function phase({ name, perHour, perDay, tokensPerDay, workers = 1, run }) {
  const dir = path.join(TMP, name)
  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  const port = await freePort()
  const base = `http://127.0.0.1:${port}`
  const env = {
    ...process.env,
    FACTORY_PORT: String(port),
    FACTORY_HOST: '127.0.0.1',
    FACTORY_DATA_DIR: dir,
    FACTORY_DB: path.join(dir, 'factory.db'),
    FACTORY_PROVIDER: 'quota',
    QUOTA_API_KEY: 'quota-stub-fixture',
    FACTORY_PROVIDERS_JSON: providerJson({ perHour, perDay, tokensPerDay }),
    FACTORY_WORKERS: String(workers),
    FACTORY_KEY_WAIT_MS: '250',
    FACTORY_HEARTBEAT_MS: '5000',
    // Entwicklungsschluessel draussen halten: sonst liegen weitere Provider im
    // Pool und der Test misst ein Routing, das er nicht bestellt hat.
    AGNES_API_KEY: '',
    AGNES_API_KEY_2: '',
    OPENROUTER_API_KEY: '',
    NVIDIA_API_KEY: '',
    NVIDIA_NIM_API_KEY: '',
    ZAI_API_KEY: '',
    MISTRAL_API_KEY: '',
    GROQ_API_KEY: '',
    GEMINI_API_KEY: '',
    TOGETHER_API_KEY: '',
  }
  delete env.FACTORY_MODEL
  delete env.FACTORY_BASE_URL
  delete env.FACTORY_ROUTE_STRATEGY
  delete env.FACTORY_RPM_LIMIT

  let log = ''
  const daemon = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
    cwd: ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  daemon.stdout.on('data', (chunk) => { log += chunk })
  daemon.stderr.on('data', (chunk) => { log += chunk })
  try {
    if (!(await waitHealth(base))) throw new Error(`Daemon startet nicht:\n${log.slice(-1500)}`)
    const seeded = await json(base, '/api/config/models', {
      method: 'POST',
      body: JSON.stringify({ provider: 'quota', model: 'test-chat', pool: true, weight: 1 }),
    })
    if (seeded.data?.saved !== true) throw new Error(`Pool-Seed fehlgeschlagen: ${JSON.stringify(seeded.data)}`)
    return await run(base)
  } finally {
    daemon.kill('SIGKILL')
    await sleep(150)
  }
}

const postJob = (base, task) => json(base, '/api/jobs', { method: 'POST', body: JSON.stringify({ role: 'thinker', task }) })

try {
  await rm(TMP, { recursive: true, force: true })
  await mkdir(TMP, { recursive: true })

  // 1. ENV-Provider und Deep-Merge, ohne Daemon: die Registry ist die Quelle,
  //    aus der der Router liest. Wenn sie hier luegt, hilft kein Job-Test.
  const probeDir = path.join(TMP, 'probe')
  await mkdir(probeDir, { recursive: true })
  const PROBE = pathToFileURL(path.join(ROOT, 'factory', 'lib', 'providers.mjs')).href
  const probeEnv = {
    ...process.env,
    FACTORY_DATA_DIR: probeDir,
    FACTORY_DB: path.join(probeDir, 'probe.db'),
    FACTORY_PROVIDERS_JSON: JSON.stringify([
      JSON.parse(providerJson({ perHour: 1, perDay: 3, tokensPerDay: 5 }))[0],
      { id: 'zai', name: 'Z.ai ENV Override' },
    ]),
  }
  const probe = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { providers, isRoutableModel, providerModel } from ${JSON.stringify(PROBE)}
    const list = providers()
    const quota = list.find((p) => p.id === 'quota')
    const zai = list.find((p) => p.id === 'zai')
    const cap = providerModel(quota, 'test-chat').capability
    console.log(JSON.stringify({
      ids: list.map((p) => p.id),
      quotaOrigin: quota?.origin,
      quotaModels: quota?.models.map((m) => ({ id: m.id, type: m.type })),
      zaiName: zai?.name,
      zaiOrigin: zai?.origin,
      freeTier: cap.freeTier,
      embedRoutable: isRoutableModel({ id: 'e', type: 'embedding', pool: true, weight: 1 }),
      sttRoutable: isRoutableModel({ id: 's', type: 'stt', pool: true, weight: 1 }),
      chatRoutable: isRoutableModel({ id: 'c', type: 'chat', pool: true, weight: 1 }),
    }))
  `], { cwd: ROOT, encoding: 'utf8', env: probeEnv })
  let state = null
  try { state = JSON.parse(String(probe.stdout || '').trim().split('\n').filter(Boolean).pop()) } catch {}
  ok('quota.env_provider', state?.quotaOrigin === 'FACTORY_PROVIDERS_JSON' && state?.quotaModels?.length === 3, JSON.stringify({ origin: state?.quotaOrigin, models: state?.quotaModels }))
  ok('quota.env_override', state?.zaiName === 'Z.ai ENV Override' && state?.zaiOrigin === 'FACTORY_PROVIDERS_JSON', `${state?.zaiName} · ${state?.zaiOrigin}`)
  ok('quota.type_filter', state?.embedRoutable === false && state?.sttRoutable === false && state?.chatRoutable === true, JSON.stringify({ embed: state?.embedRoutable, stt: state?.sttRoutable, chat: state?.chatRoutable }))
  ok(
    'quota.deep_merge',
    state?.freeTier?.requestsPerHour === 1 && state?.freeTier?.requestsPerDay === 3 && state?.freeTier?.tokensPerDay === 5,
    JSON.stringify(state?.freeTier),
  )

  // 2. Stundenlimit: ein Modell, ein Aufruf pro Stunde. Der zweite Job darf
  //    nicht beim Anbieter landen, sondern mit Exit 3 und Grund sterben.
  calls.length = 0
  peak = 0
  delayMs = 0
  await phase({
    name: 'hour',
    perHour: 1,
    perDay: 100,
    tokensPerDay: 0,
    async run(base) {
      const first = await postJob(base, 'quota-hour: erster Job verbraucht den Stunden-Slot.')
      const firstDone = await waitJob(base, first.data.id)
      ok('quota.hour_first_ok', firstDone?.state === 'complete' && firstDone?.exit === 0, `${firstDone?.state}/${firstDone?.exit}`)
      const second = await postJob(base, 'quota-hour: zweiter Job muss am Stundenlimit scheitern.')
      const secondDone = await waitJob(base, second.data.id)
      ok('quota.hour_block', secondDone?.state === 'failed' && secondDone?.exit === 3 && /Stundenlimit/i.test(String(secondDone?.error || '')), `${secondDone?.state}/${secondDone?.exit} · ${String(secondDone?.error || '').slice(0, 120)}`)
      ok('quota.hour_no_extra_call', calls.length === 1, `Stub-Aufrufe=${calls.length}`)
    },
  })

  // 3. Tageslimit: zwei Calls erlaubt, der dritte wird vor dem Netz geblockt.
  calls.length = 0
  await phase({
    name: 'day',
    perHour: 100,
    perDay: 2,
    tokensPerDay: 0,
    async run(base) {
      const first = await postJob(base, 'quota-day: erster Call.')
      const firstDone = await waitJob(base, first.data.id)
      const second = await postJob(base, 'quota-day: zweiter Call.')
      const secondDone = await waitJob(base, second.data.id)
      ok('quota.day_two_ok', firstDone?.exit === 0 && secondDone?.exit === 0, `${firstDone?.exit}/${secondDone?.exit}`)
      const third = await postJob(base, 'quota-day: dritter Call muss am Tageslimit scheitern.')
      const thirdDone = await waitJob(base, third.data.id)
      ok('quota.day_block', thirdDone?.state === 'failed' && thirdDone?.exit === 3 && /Tageslimit/i.test(String(thirdDone?.error || '')), `${thirdDone?.state}/${thirdDone?.exit} · ${String(thirdDone?.error || '').slice(0, 120)}`)
      ok('quota.day_no_extra_call', calls.length === 2, `Stub-Aufrufe=${calls.length}`)
    },
  })

  // 4. Tages-Token: 30 Tokens pro Call, Limit 1. Der erste Call ist erlaubt,
  //    danach blockt der Token-Zaehler, nicht der Call-Zaehler.
  calls.length = 0
  await phase({
    name: 'tokens',
    perHour: 100,
    perDay: 100,
    tokensPerDay: 1,
    async run(base) {
      const first = await postJob(base, 'quota-tokens: erster Call verbraucht das Tokenbudget.')
      await waitJob(base, first.data.id)
      const second = await postJob(base, 'quota-tokens: zweiter Call muss am Tokenlimit scheitern.')
      const secondDone = await waitJob(base, second.data.id)
      ok('quota.tokens_block', secondDone?.state === 'failed' && secondDone?.exit === 3 && /Tokenlimit/i.test(String(secondDone?.error || '')), `${secondDone?.state}/${secondDone?.exit} · ${String(secondDone?.error || '').slice(0, 120)}`)
      ok('quota.tokens_no_extra_call', calls.length === 1, `Stub-Aufrufe=${calls.length}`)
    },
  })

  // 5. Parallelitaet: das Limit haengt am Konto, nicht am Key. Ein zweiter
  //    Job waehrend des ersten darf nicht gleichzeitig beim Anbieter landen.
  //    3 s statt 1,2 s: der Key-Wait-Fenster sind 250 ms; bei zu kurzem Delay
  //    war der erste Call fertig, bevor der zweite Retry griff, und der Test
  //    bewies nur noch, dass Warten funktioniert.
  calls.length = 0
  peak = 0
  delayMs = 3000
  await phase({
    name: 'inflight',
    perHour: 100,
    perDay: 100,
    tokensPerDay: 0,
    workers: 2,
    async run(base) {
      const first = await postJob(base, 'quota-inflight: erster Job laeuft 3 s.')
      await sleep(400)
      const second = await postJob(base, 'quota-inflight: zweiter Job darf nicht parallel laufen.')
      const secondDone = await waitJob(base, second.data.id)
      ok('quota.inflight_block', secondDone?.state === 'failed' && secondDone?.exit === 3 && /Parallelitaetslimit/i.test(String(secondDone?.error || '')), `${secondDone?.state}/${secondDone?.exit} · ${String(secondDone?.error || '').slice(0, 140)}`)
      const firstDone = await waitJob(base, first.data.id)
      ok('quota.inflight_first_ok', firstDone?.state === 'complete' && firstDone?.exit === 0, `${firstDone?.state}/${firstDone?.exit}`)
      ok('quota.inflight_peak', peak === 1, `max. gleichzeitig=${peak}`)
    },
  })
} catch (error) {
  failed += 1
  console.log(`FAIL  quota.lauf — ${error.message}`)
} finally {
  await new Promise((resolve) => stub.close(resolve))
  await rm(TMP, { recursive: true, force: true })
}

if (failed) {
  console.log(`${failed} Pruefung(en) rot`)
  process.exit(1)
}
console.log('Quota-Pruefungen gruen (ENV-Provider, Typfilter, Deep-Merge, Stunden/Tag/Tokens/Parallelitaet)')
