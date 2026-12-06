// Modell-Pool: Live-Payload-Normalisierung, Overlay-Persistenz, Allowlist,
// Gewicht im Router und die echte HTTP-Oberflaeche. Kein Netz, keine echten
// Provider-Keys; der HTTP-Teil laeuft gegen einen lokalen Stub.
import http from 'node:http'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.model-pool-test')
const API_TMP = path.join(ROOT, 'factory', 'test', '.model-pool-api-test')
await rm(TMP, { recursive: true, force: true })
await rm(API_TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
await mkdir(API_TMP, { recursive: true })
process.env.FACTORY_DATA_DIR = path.relative(ROOT, TMP)
process.env.FACTORY_DB = path.relative(ROOT, path.join(TMP, 'factory.db'))
process.env.AGNES_API_KEY = 'agnes-model-pool-test-1234'
delete process.env.FACTORY_MODEL
delete process.env.FACTORY_FALLBACK_PROVIDERS

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitFor(url, timeout = 20000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const response = await fetch(url)
      if (response.ok) return true
    } catch {}
    await sleep(150)
  }
  return false
}

async function stop(child) {
  if (!child || child.exitCode !== null) return
  const exited = new Promise((resolve) => child.once('exit', resolve))
  child.kill('SIGKILL')
  await exited
  await sleep(200)
}

try {
  const {
    catalogModel, mergeFetchedModels, parseModelPayload, payloadLooksComplete, removeCatalogModel, upsertCatalogModel,
  } = await import('../lib/model-catalog.mjs')
  const { getProvider, modelIsValid, providerModel, reloadProviders } = await import('../lib/providers.mjs')
  const { reloadKeys } = await import('../lib/router.mjs')
  const { chooseRoute } = await import('../lib/model-router.mjs')

  const parsed = parseModelPayload({
    data: [
      { id: 'acme/free-chat', context_length: 131072, pricing: { prompt: '0', completion: '0' } },
      { id: 'acme/paid-chat', context_length: 65536, pricing: { prompt: '0.0000005', completion: '0.0000015' } },
      { id: 'acme/plain-chat' },
      { id: 'invalid id with spaces' },
    ],
  })
  const freeModel = parsed.find((entry) => entry.model === 'acme/free-chat')
  const paidModel = parsed.find((entry) => entry.model === 'acme/paid-chat')
  ok('pool.payload_count', parsed.length === 3, String(parsed.length))
  ok('pool.parse_free', freeModel?.free === true && freeModel.priceIn === 0 && freeModel.priceOut === 0 && freeModel.contextWindow === 131072, JSON.stringify(freeModel))
  ok('pool.parse_price_per_million', paidModel?.priceIn === 0.5 && paidModel.priceOut === 1.5 && paidModel.free === false, JSON.stringify(paidModel))
  ok('pool.parse_unknown_price', parsed.find((entry) => entry.model === 'acme/plain-chat')?.priceIn === null)
  ok('pool.payload_complete', payloadLooksComplete({ data: [] }) === true && payloadLooksComplete({ data: [], has_more: true }) === false && payloadLooksComplete({ next_page_token: 'x' }) === false)

  // Template-Modelle ohne Pool-Zeile behalten ihre Free-Kategorie (:free).
  const openrouter = getProvider('openrouter')
  const templateFree = openrouter.models.find((model) => model.id.endsWith(':free'))
  ok('pool.template_free', Boolean(templateFree) && templateFree.free === true, templateFree?.id || 'kein :free-Modell')

  // Free ist keine Einbahnstrasse: gemeldete Preise stufen zurueck.
  mergeFetchedModels('agnes', parseModelPayload({ data: [{ id: 'acme/price-change', pricing: { prompt: '0', completion: '0' } }] }))
  const freeRow = catalogModel('agnes', 'acme/price-change')
  mergeFetchedModels('agnes', parseModelPayload({ data: [{ id: 'acme/price-change', pricing: { prompt: '0.0000005', completion: '0.000001' } }] }))
  const paidRow = catalogModel('agnes', 'acme/price-change')
  ok('pool.free_downgrade', freeRow?.free === 1 && paidRow?.free === 0 && paidRow.price_in === 0.5, JSON.stringify({ before: freeRow?.free, after: paidRow?.free, priceIn: paidRow?.price_in }))

  // Eine paginierte Antwort darf nichts als stale abschalten.
  mergeFetchedModels('agnes', parseModelPayload({ data: [{ id: 'acme/page-chat' }] }))
  mergeFetchedModels('agnes', [], { markStale: false })
  const pageRow = catalogModel('agnes', 'acme/page-chat')
  mergeFetchedModels('agnes', [], { markStale: true })
  const pageStale = catalogModel('agnes', 'acme/page-chat')
  ok('pool.pagination_no_stale', pageRow?.stale === 0 && pageRow.enabled === 1)
  ok('pool.mark_stale', pageStale?.stale === 1 && pageStale.enabled === 0)

  upsertCatalogModel('agnes', { model: 'acme/free-chat', contextWindow: 262144, weight: 10, free: true })
  upsertCatalogModel('agnes', { model: 'acme/disabled-chat', weight: 0 })
  reloadProviders()
  const agnes = getProvider('agnes')
  ok('pool.provider_merge', agnes.models.some((model) => model.id === 'acme/free-chat' && model.weight === 10), String(agnes.models.length))
  ok('pool.allowlist_extended', modelIsValid(agnes, 'acme/free-chat') && modelIsValid(agnes, 'acme/disabled-chat'))
  ok('pool.unknown_still_rejected', !modelIsValid(agnes, 'not/in-the-pool'))
  const configured = providerModel(agnes, 'acme/free-chat', {}, false)
  ok('pool.model_fields', configured.id === 'acme/free-chat' && configured.weight === 10 && configured.modelFree === true && configured.contextWindow === 262144, JSON.stringify({ weight: configured.weight, free: configured.modelFree, ctx: configured.contextWindow }))
  ok('pool.catalog_capability_provenance', configured.capability.source === 'catalog:manual' && configured.capability.trust === 'local-policy', `${configured.capability.source}/${configured.capability.trust}`)
  const unknownCatalog = upsertCatalogModel('agnes', { model: 'acme/unknown-ctx' })
  reloadProviders()
  const unknownCfg = providerModel(getProvider('agnes'), unknownCatalog.model, {}, false)
  ok('pool.catalog_no_provider_context_inheritance', unknownCfg.capability.contextWindow === 32768 && unknownCfg.capability.unknownFields.includes('contextWindow') && unknownCfg.capability.trust === 'local-policy', JSON.stringify({ ctx: unknownCfg.capability.contextWindow, trust: unknownCfg.capability.trust }))

  reloadKeys('agnes')
  const winner = chooseRoute({ role: 'editor', providerId: 'agnes', contextBytes: 0, config: {} })
  ok('pool.router_weight_wins', winner?.model?.id === 'acme/free-chat', winner?.model?.id || 'kein Sieger')
  ok('pool.router_skips_zero_weight', winner?.model?.id !== 'acme/disabled-chat' && !winner?.alternatives?.some((entry) => entry.model === 'acme/disabled-chat'))

  process.env.FACTORY_MODEL = 'agnes-2.5-flash'
  const preferred = chooseRoute({ role: 'editor', providerId: 'agnes', contextBytes: 0, config: {} })
  delete process.env.FACTORY_MODEL
  ok('pool.env_model_is_preference', preferred?.model?.id === 'acme/free-chat', preferred?.model?.id || 'kein Sieger')

  upsertCatalogModel('agnes', { model: 'acme/free-chat', weight: 0 })
  reloadProviders()
  const zero = chooseRoute({ role: 'editor', providerId: 'agnes', contextBytes: 0, config: {} })
  ok('pool.router_zero_excluded', zero?.model?.id !== 'acme/free-chat', zero?.model?.id || 'kein Sieger')

  const removed = removeCatalogModel('agnes', 'acme/free-chat')
  reloadProviders()
  ok('pool.remove', removed.removed === true && !getProvider('agnes').models.some((model) => model.id === 'acme/free-chat'))

  const { closeDb } = await import('../lib/db.mjs')
  closeDb()
  await rm(TMP, { recursive: true, force: true })

  // --- echte HTTP-Oberflaeche gegen Daemon + /models-Stub -------------------
  const TEMPLATE_MODEL = 'nvidia/nemotron-3.5-super-vl-120b-a12b'
  const stubModels = [
    { id: 'pool/free-chat', context_length: 131072, pricing: { prompt: '0', completion: '0' } },
    { id: 'pool/paid-chat', context_length: 65536, pricing: { prompt: '0.0000005', completion: '0.0000015' } },
    // Ein Template-Modell in der Live-Liste darf vom Stale-Lauf nie abgeschaltet werden.
    { id: TEMPLATE_MODEL, context_length: 131072 },
  ]
  const stub = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url.startsWith('/v1/models')) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ data: stubModels }))
      return
    }
    res.writeHead(404)
    res.end()
  })
  await new Promise((resolve) => stub.listen(0, '127.0.0.1', resolve))
  const stubPort = stub.address().port

  const portProbe = http.createServer()
  await new Promise((resolve) => portProbe.listen(0, '127.0.0.1', resolve))
  const daemonPort = portProbe.address().port
  await new Promise((resolve) => portProbe.close(resolve))
  const apiBase = `http://127.0.0.1:${daemonPort}`

  const daemonEnv = {
    ...process.env,
    FACTORY_PORT: String(daemonPort),
    FACTORY_HOST: '127.0.0.1',
    FACTORY_DATA_DIR: path.relative(ROOT, API_TMP),
    FACTORY_DB: path.relative(ROOT, path.join(API_TMP, 'factory.db')),
    FACTORY_BASE_URL: `http://127.0.0.1:${stubPort}/v1`,
    // Provider-Aktivierung entfernt den globalen Override; der scoped Name
    // haelt den Stub auch nach "aktivieren" und ueber den Neustart stabil.
    NVIDIA_BASE_URL: `http://127.0.0.1:${stubPort}/v1`,
    FACTORY_PROVIDER: 'nvidia',
    FACTORY_ROUTE_STRATEGY: 'spread',
    FACTORY_ROUTE_ALL_PROVIDERS: '0',
    FACTORY_FALLBACK_PROVIDERS: '',
    FACTORY_RPM_LIMIT: '100',
    FACTORY_WORKERS: '1',
    FACTORY_API_KEY: '',
    AGENT_KEYS: '',
    AGENT_KEYS_FILE: '',
    NVIDIA_API_KEY: '',
    NVIDIA_API_KEYS: '',
    NVIDIA_NIM_API_KEY: '',
  }
  // Ein gesetztes (auch leeres) FACTORY_MODEL in der Prozessumgebung blockiert
  // das Overlay. Der Test will die UI-Semantik pruefen, also muss die Variable
  // wirklich fehlen, nicht leer sein.
  delete daemonEnv.FACTORY_MODEL
  const startDaemon = () => {
    const child = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
      cwd: ROOT,
      env: daemonEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    child.stdout.on('data', () => {})
    child.stderr.on('data', () => {})
    return child
  }
  let daemon = startDaemon()
  const json = async (url, options) => {
    const response = await fetch(apiBase + url, options)
    const data = await response.json().catch(() => ({}))
    return { status: response.status, data }
  }
  const post = (url, body) => json(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  try {
    ok('pool.http_daemon', await waitFor(`${apiBase}/api/health`), String(daemonPort))

    // Oeffentliche /models ohne Key: der leere Key darf keinen Bearer-Header erzwingen.
    const fetched = await post('/api/config/models/fetch', { provider: 'nvidia' })
    ok('pool.http_fetch', fetched.status === 200 && fetched.data.fetched?.total === 3 && fetched.data.fetched?.added === 3, JSON.stringify(fetched.data.fetched || fetched.data))
    const httpFree = fetched.data.provider?.models?.find((model) => model.id === 'pool/free-chat')
    const httpPaid = fetched.data.provider?.models?.find((model) => model.id === 'pool/paid-chat')
    ok('pool.http_fetch_free', httpFree?.free === true && httpFree.priceIn === 0 && httpFree.weight === 1, JSON.stringify(httpFree))
    ok('pool.http_fetch_price', httpPaid?.priceIn === 0.5 && httpPaid?.priceOut === 1.5 && httpPaid?.contextWindow === 65536, JSON.stringify(httpPaid))
    ok('pool.http_route_strategy', fetched.data.routeStrategy === 'spread', String(fetched.data.routeStrategy))

    const weighted = await post('/api/config/models', { provider: 'nvidia', model: 'pool/free-chat', weight: 4 })
    ok('pool.http_weight_saved', weighted.status === 200 && weighted.data.provider?.models?.find((model) => model.id === 'pool/free-chat')?.weight === 4)

    const refetched = await post('/api/config/models/fetch', { provider: 'nvidia' })
    ok('pool.http_fetch_keeps_weight', refetched.data.provider?.models?.find((model) => model.id === 'pool/free-chat')?.weight === 4, JSON.stringify(refetched.data.fetched))

    const manual = await post('/api/config/models', { provider: 'nvidia', model: 'pool/manual-chat', contextWindow: 32768, weight: 7 })
    ok('pool.http_manual_add', manual.status === 200 && manual.data.provider?.models?.find((model) => model.id === 'pool/manual-chat')?.weight === 7)

    const activated = await post('/api/config/provider', { provider: 'nvidia', model: 'pool/free-chat' })
    ok('pool.http_activate', activated.status === 200 && activated.data.model === 'pool/free-chat' && activated.data.modelValid !== false)

    const removedManual = await post('/api/config/models/remove', { provider: 'nvidia', model: 'pool/manual-chat' })
    ok('pool.http_remove', removedManual.status === 200 && !removedManual.data.provider?.models?.some((model) => model.id === 'pool/manual-chat'))
    const templateRemove = await post('/api/config/models/remove', { provider: 'nvidia', model: TEMPLATE_MODEL })
    const templateAfterRemove = templateRemove.data.provider?.models?.find((model) => model.id === TEMPLATE_MODEL)
    ok('pool.http_template_protected', templateRemove.status === 200 && templateRemove.data.template === true && Boolean(templateAfterRemove) && templateAfterRemove.catalogSource === undefined, JSON.stringify({ status: templateRemove.status, template: templateRemove.data.template, after: templateAfterRemove }))

    // Neustart: Pool, Preis und Gewicht muessen aus SQLite zurueckkommen.
    await stop(daemon)
    daemon = startDaemon()
    ok('pool.http_restart', await waitFor(`${apiBase}/api/health`), String(daemonPort))
    const restarted = await json('/api/config')
    const persisted = restarted.data.provider?.models?.find((model) => model.id === 'pool/free-chat')
    ok('pool.http_persists', persisted?.weight === 4 && persisted?.free === true && restarted.data.model === 'pool/free-chat', JSON.stringify({ weight: persisted?.weight, free: persisted?.free, model: restarted.data.model }))

    // /models ist die aktuelle Wahrheit: ein nicht mehr gemeldetes Katalogmodell
    // wird stale+aus, ein Template-Modell bleibt aktiv.
    stubModels.splice(stubModels.findIndex((model) => model.id === 'pool/paid-chat'), 1)
    stubModels.splice(stubModels.findIndex((model) => model.id === TEMPLATE_MODEL), 1)
    const staleFetch = await post('/api/config/models/fetch', { provider: 'nvidia' })
    const stalePaid = staleFetch.data.provider?.models?.find((model) => model.id === 'pool/paid-chat')
    const templateAfter = staleFetch.data.provider?.models?.find((model) => model.id === TEMPLATE_MODEL)
    ok('pool.http_stale_disabled', staleFetch.data.fetched?.stale === 1 && staleFetch.data.fetched?.total === 1 && stalePaid?.enabled === false && stalePaid?.stale === true, JSON.stringify({ fetched: staleFetch.data.fetched, enabled: stalePaid?.enabled, stale: stalePaid?.stale }))
    ok('pool.http_stale_template_protected', Boolean(templateAfter) && templateAfter.enabled !== false && templateAfter.stale !== true, JSON.stringify({ found: Boolean(templateAfter), enabled: templateAfter?.enabled, stale: templateAfter?.stale, ids: staleFetch.data.provider?.models?.map((model) => model.id).slice(0, 8) }))

    // Gewicht > 0 ist der bewusste Re-Enable und adoptiert das Modell als manual;
    // ein weiterer Fetch ohne das Modell schaltet es nicht wieder ab.
    const revived = await post('/api/config/models', { provider: 'nvidia', model: 'pool/paid-chat', weight: 5 })
    const revivedPaid = revived.data.provider?.models?.find((model) => model.id === 'pool/paid-chat')
    const afterRevive = await post('/api/config/models/fetch', { provider: 'nvidia' })
    const stillPaid = afterRevive.data.provider?.models?.find((model) => model.id === 'pool/paid-chat')
    ok('pool.http_stale_revive', revivedPaid?.enabled === true && revivedPaid?.stale === false && stillPaid?.enabled === true && stillPaid?.stale === false && stillPaid?.weight === 5, JSON.stringify({ revived: { enabled: revivedPaid?.enabled, stale: revivedPaid?.stale }, after: { enabled: stillPaid?.enabled, stale: stillPaid?.stale, weight: stillPaid?.weight } }))

    // Gemeldete Preise stufen ein zuvor freies Modell zurueck.
    const freeEntry = stubModels.find((model) => model.id === 'pool/free-chat')
    freeEntry.pricing = { prompt: '0.0000005', completion: '0.000001' }
    const downgraded = await post('/api/config/models/fetch', { provider: 'nvidia' })
    const nowPaid = downgraded.data.provider?.models?.find((model) => model.id === 'pool/free-chat')
    ok('pool.http_free_downgrade', nowPaid?.free === false && nowPaid?.priceIn === 0.5 && nowPaid?.priceOut === 1, JSON.stringify({ free: nowPaid?.free, priceIn: nowPaid?.priceIn, priceOut: nowPaid?.priceOut }))
  } finally {
    await stop(daemon)
    stub.close()
    await rm(API_TMP, { recursive: true, force: true })
  }
} catch (error) {
  failed += 1
  console.error('FAIL  pool.exception — ' + (error.stack || error.message))
}

process.exit(failed ? 1 : 0)
