// Budget-Overrides sind ein Betriebsvertrag, kein UI-Detail:
//   - GET/POST /api/config/budgets, same-origin und tokenpflichtig beim Lesen
//   - ein gespeicherter Tagesdeckel blockt VOR dem Call
//   - Reset stellt das Template wieder her
//   - null ist unbegrenzt (nicht: 0, nicht: fehlend)
//   - unbekannter Provider, 0 und fremder Origin werden abgewiesen
import http from 'node:http'
import path from 'node:path'
import net from 'node:net'
import { spawn, spawnSync } from 'node:child_process'
import { rm, mkdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.provider-budgets')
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
  scope: 'Budget-Override pruefen.',
  acceptance: 'Job endet mit gueltigem Contract oder mit Exit 3 und Grund.',
  board: { state: 'idle', summary, openTasks: [], knownIssues: [], checked: ['orchestrator'], handoff: 'keine' },
})

const calls = []
const stub = http.createServer((req, res) => {
  let body = ''
  req.on('data', (chunk) => { body += chunk })
  req.on('end', () => {
    let payload = {}
    try { payload = JSON.parse(body || '{}') } catch {}
    calls.push(String(payload.model || ''))
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({
      id: 'stub-provider-budgets',
      object: 'chat.completion',
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: `Bericht.\n\nCONTRACT:\n\`\`\`json\n${contract('Budget belegt.')}\n\`\`\``,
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

const postJob = (base, task, model = '') => json(base, '/api/jobs', {
  method: 'POST',
  body: JSON.stringify({ role: 'thinker', task, ...(model ? { model } : {}) }),
})
const postBudget = (base, body, headers = {}) => json(base, '/api/config/budgets', {
  method: 'POST',
  headers,
  body: JSON.stringify(body),
})

const provider = {
  id: 'budget',
  name: 'Budget Stub',
  baseUrl: stubUrl,
  defaultModel: 'budget-chat',
  models: [{
    id: 'budget-chat',
    type: 'chat',
    contextWindow: 8000,
    free: true,
    capabilities: {
      maxInputTokens: 4096,
      maxOutputTokens: 200,
      outputReservation: 200,
      freeTier: { requestsPerHour: 100, requestsPerDay: null, tokensPerDay: null },
    },
  }, {
    // Nicht Default: genau dieses Modell deckt den Fehler auf, dass pickKey()
    // frueher die Capability des Provider-Defaults statt der Route las.
    id: 'budget-other',
    type: 'chat',
    contextWindow: 8000,
    free: true,
    capabilities: {
      maxInputTokens: 4096,
      maxOutputTokens: 200,
      outputReservation: 200,
    },
  }],
  rpmLimit: 60,
  keyEnv: ['BUDGET_API_KEY'],
  auth: 'bearer',
  supportsTools: true,
  maxTokens: 200,
  free: true,
  notes: 'Budget-Testprovider.',
  capabilities: {
    profileVersion: 2,
    updatedAt: '2026-12-07T00:00:00.000Z',
    expiresAt: '2027-01-06T00:00:00.000Z',
    source: 'factory/test/provider-budgets.mjs',
    trust: 'local-policy',
    maxOutputTokens: 200,
    outputReservation: 200,
    tokenizer: 'unknown',
    tokenCountMethod: 'utf8-bytes/3',
    bytesPerToken: 3,
    rpmLimit: 60,
    tpmLimit: null,
    inflightLimit: null,
    freeTier: { requestsPerHour: 100, requestsPerDay: null, tokensPerDay: null, note: 'Testzahlen, kein Tagesdeckel.' },
  },
}

let log = ''
try {
  await rm(TMP, { recursive: true, force: true })
  await mkdir(TMP, { recursive: true })
  const port = await freePort()
  const base = `http://127.0.0.1:${port}`
  const env = {
    ...process.env,
    FACTORY_PORT: String(port),
    FACTORY_HOST: '127.0.0.1',
    FACTORY_DATA_DIR: TMP,
    FACTORY_DB: path.join(TMP, 'factory.db'),
    FACTORY_PROVIDER: 'budget',
    BUDGET_API_KEY: 'budget-stub-fixture',
    FACTORY_PROVIDERS_JSON: JSON.stringify([provider]),
    FACTORY_WORKERS: '1',
    FACTORY_KEY_WAIT_MS: '250',
    FACTORY_HEARTBEAT_MS: '5000',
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
      body: JSON.stringify({ provider: 'budget', model: 'budget-chat', pool: true, weight: 1 }),
    })
    if (seeded.data?.saved !== true) throw new Error(`Pool-Seed fehlgeschlagen: ${JSON.stringify(seeded.data)}`)

    const empty = await json(base, '/api/config/budgets')
    ok('budget.api_default', empty.status === 200 && empty.data?.budgets && Object.keys(empty.data.budgets).length === 0, JSON.stringify(empty.data?.budgets))

    const saved = await postBudget(base, { provider: 'budget', model: 'budget-chat', requestsPerDay: 1 })
    ok('budget.api_save', saved.status === 200 && saved.data?.saved === true && saved.data?.budget?.requestsPerDay === 1, `${saved.status} · ${JSON.stringify(saved.data?.budget)}`)

    const config = await json(base, '/api/config')
    const cap = config.data?.providers?.find((entry) => entry.id === 'budget')?.capability
    ok('budget.effective', cap?.freeTier?.requestsPerDay === 1 && cap?.budgetOverride === true, JSON.stringify(cap?.freeTier))

    const first = await postJob(base, 'budget: erster Call verbraucht den Tagesdeckel.')
    const firstDone = await waitJob(base, first.data.id)
    const second = await postJob(base, 'budget: zweiter Call muss am Override scheitern.')
    const secondDone = await waitJob(base, second.data.id)
    ok('budget.block_second', firstDone?.exit === 0 && secondDone?.state === 'failed' && secondDone?.exit === 3 &&
      /Tageslimit/i.test(String(secondDone?.error || '')), `${firstDone?.exit}/${secondDone?.exit} · ${String(secondDone?.error || '').slice(0, 120)}`)
    ok('budget.no_extra_call', calls.length === 1, `Stub-Aufrufe=${calls.length}`)

    const reset = await postBudget(base, { provider: 'budget', model: 'budget-chat', reset: true })
    ok('budget.api_reset', reset.status === 200 && reset.data?.removed === true, JSON.stringify({ removed: reset.data?.removed }))
    const third = await postJob(base, 'budget: nach Reset ist der Tagesdeckel weg.')
    const thirdDone = await waitJob(base, third.data.id)
    ok('budget.reset_allows', thirdDone?.exit === 0 && calls.length === 2, `${thirdDone?.exit} · Stub-Aufrufe=${calls.length}`)

    const unlimited = await postBudget(base, {
      provider: 'budget',
      model: '*',
      requestsPerHour: null,
      requestsPerDay: null,
      tokensPerDay: null,
      inflightLimit: null,
    })
    ok('budget.api_null', unlimited.status === 200 && unlimited.data?.budget?.requestsPerDay === null, JSON.stringify(unlimited.data?.budget))
    const fourth = await postJob(base, 'budget: unbegrenzt, vierter Call.')
    const fourthDone = await waitJob(base, fourth.data.id)
    const fifth = await postJob(base, 'budget: unbegrenzt, fuenfter Call.')
    const fifthDone = await waitJob(base, fifth.data.id)
    ok('budget.null_unlimited', fourthDone?.exit === 0 && fifthDone?.exit === 0, `${fourthDone?.exit}/${fifthDone?.exit}`)

    // Modellspezifisches Stundenlimit gegen ein NICHT-Default-Modell. Der
    // Default bleibt unberuehrt; genau diese Trennung war vorher kaputt.
    const seededOther = await json(base, '/api/config/models', {
      method: 'POST',
      body: JSON.stringify({ provider: 'budget', model: 'budget-other', pool: true, weight: 1 }),
    })
    const otherBudget = await postBudget(base, { provider: 'budget', model: 'budget-other', requestsPerHour: 1 })
    const otherFirst = await postJob(base, 'budget-other: erster Call verbraucht den Modell-Slot.', 'budget-other')
    const otherFirstDone = await waitJob(base, otherFirst.data.id)
    // Direkt gegen pickKey pruefen: ein Job-Pin darf laut Router auf einen
    // anderen Pool-Provider ausweichen, deshalb bewiese ein erfolgreicher
    // Fallback-Job nicht, dass das Modellbudget greift.
    const probe = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import { pickKey } from ${JSON.stringify(pathToFileURL(path.join(ROOT, 'factory', 'lib', 'router.mjs')).href)}
      const out = {}
      try { out.other = { ok: true, index: await pickKey(60, 'budget', 'budget-other') } }
      catch (error) { out.other = { ok: false, error: error.message } }
      try { out.chat = { ok: true, index: await pickKey(60, 'budget', 'budget-chat') } }
      catch (error) { out.chat = { ok: false, error: error.message } }
      console.log(JSON.stringify(out))
    `], { cwd: ROOT, encoding: 'utf8', env: { ...env, BUDGET_API_KEY: 'budget-stub-fixture' } })
    let probeState = null
    try { probeState = JSON.parse(String(probe.stdout || '').trim().split('\n').filter(Boolean).pop()) } catch {}
    const defaultAfter = await postJob(base, 'budget-chat: Default-Modell bleibt unberuehrt.')
    const defaultAfterDone = await waitJob(base, defaultAfter.data.id)
    ok('budget.per_model_first', seededOther.data?.saved === true && otherBudget.data?.saved === true && otherFirstDone?.exit === 0 &&
      otherFirstDone?.model === 'budget-other',
      `${seededOther.status}/${otherBudget.status}/${otherFirstDone?.exit} · model=${otherFirstDone?.model}`)
    ok('budget.per_model_block', probeState?.other?.ok === false && /Stundenlimit/i.test(String(probeState?.other?.error || '')) &&
      probeState?.chat?.ok === true,
      JSON.stringify(probeState).slice(0, 220))
    ok('budget.per_model_isolated', defaultAfterDone?.exit === 0, String(defaultAfterDone?.exit))

    const unknown = await postBudget(base, { provider: 'gibtsnicht', model: '*', requestsPerDay: 5 })
    const zero = await postBudget(base, { provider: 'budget', model: '*', requestsPerDay: 0 })
    const foreign = await postBudget(base, { provider: 'budget', model: '*', requestsPerDay: 5 }, { Origin: 'http://evil.example' })
    ok('budget.reject_invalid', unknown.status === 400 && zero.status === 400 && foreign.status === 403,
      `${unknown.status}/${zero.status}/${foreign.status}`)
    const after = await json(base, '/api/config/budgets')
    ok('budget.reject_no_write', after.data?.budgets?.budget?.['*']?.requestsPerDay === null, JSON.stringify(after.data?.budgets))
  } finally {
    daemon.kill('SIGKILL')
    await sleep(150)
  }
} catch (error) {
  failed += 1
  console.log(`FAIL  budget.lauf — ${error.message}`)
} finally {
  await new Promise((resolve) => stub.close(resolve))
  await rm(TMP, { recursive: true, force: true })
}

if (failed) {
  console.log(`${failed} Pruefung(en) rot`)
  process.exit(1)
}
console.log('Budget-Pruefungen gruen (API, Persistenz, Blockade, Reset, null=unbegrenzt, Validierung)')
