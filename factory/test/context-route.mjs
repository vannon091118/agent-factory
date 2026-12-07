// Kontext-Routing im echten chooseRoute()-Pfad, nicht nur in der Ranking-Formel:
//   - ein zu kleines Fenster wird auch beim AKTIVEN Provider aussortiert,
//   - bei einem kleinen Auftrag gewinnt das kleinste ausreichende Fenster,
//   - passt gar kein Fenster, gibt es keinen Kandidaten statt eines blinden Calls.
import path from 'node:path'
import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.context-route')
let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
process.env.FACTORY_DATA_DIR = TMP
process.env.FACTORY_DB = path.join(TMP, 'factory.db')
process.env.FACTORY_PROVIDER = 'ctx'
process.env.FACTORY_MODEL = ''
process.env.FACTORY_ROUTE_STRATEGY = 'spread'
process.env.CTX_API_KEY = 'ctx-test-fixture'
process.env.FACTORY_PROVIDERS_JSON = JSON.stringify([{
  id: 'ctx',
  name: 'Context Stub',
  baseUrl: 'http://127.0.0.1:9/v1',
  defaultModel: 'ctx-small',
  models: [{
    id: 'ctx-small',
    type: 'chat',
    contextWindow: 4000,
    free: true,
    capabilities: {
      maxInputTokens: 2000,
      maxOutputTokens: 100,
      outputReservation: 100,
      bytesPerToken: 1,
      freeTier: { requestsPerHour: 100, requestsPerDay: null, tokensPerDay: null },
    },
  }, {
    id: 'ctx-big',
    type: 'chat',
    contextWindow: 30000,
    free: true,
    capabilities: {
      maxInputTokens: 20000,
      maxOutputTokens: 100,
      outputReservation: 100,
      bytesPerToken: 1,
      freeTier: { requestsPerHour: 100, requestsPerDay: null, tokensPerDay: null },
    },
  }],
  rpmLimit: 60,
  keyEnv: ['CTX_API_KEY'],
  auth: 'bearer',
  supportsTools: true,
  maxTokens: 100,
  free: true,
  capabilities: {
    profileVersion: 2,
    updatedAt: '2026-12-07T00:00:00.000Z',
    expiresAt: '2027-01-06T00:00:00.000Z',
    source: 'factory/test/context-route.mjs',
    trust: 'local-policy',
    maxOutputTokens: 100,
    outputReservation: 100,
    tokenizer: 'unknown',
    tokenCountMethod: 'utf8-bytes/1',
    bytesPerToken: 1,
    rpmLimit: 60,
    tpmLimit: null,
    inflightLimit: null,
    freeTier: { requestsPerHour: 100, requestsPerDay: null, tokensPerDay: null, note: 'Testzahlen.' },
  },
}])
delete process.env.FACTORY_BASE_URL

try {
  const { upsertCatalogModel } = await import('../lib/model-catalog.mjs')
  const { chooseRoute } = await import('../lib/model-router.mjs')
  upsertCatalogModel('ctx', { model: 'ctx-small', pool: true, weight: 1 })
  upsertCatalogModel('ctx', { model: 'ctx-big', pool: true, weight: 1 })

  const big = chooseRoute({ role: 'coding', task: 'grosser Kontext', providerId: 'ctx', contextBytes: 12000 })
  ok('context.active_filtered', big?.model?.id === 'ctx-big', big?.model?.id || 'null')

  const small = chooseRoute({ role: 'coding', task: 'kleiner Kontext', providerId: 'ctx', contextBytes: 1000 })
  ok('context.smallest_fits', small?.model?.id === 'ctx-small', small?.model?.id || 'null')

  const none = chooseRoute({ role: 'coding', task: 'zu gross', providerId: 'ctx', contextBytes: 40000 })
  ok('context.no_blind_call', none === null, none?.model?.id || 'null')
} catch (error) {
  failed += 1
  console.log(`FAIL  context.lauf — ${error.message}`)
} finally {
  // SQLite haelt die Datei offen; ohne closeDb() scheitert das Aufraeumen auf
  // Windows mit EBUSY und der Test waere gruen, aber Exit 1.
  const { closeDb } = await import('../lib/db.mjs')
  closeDb()
  await rm(TMP, { recursive: true, force: true })
}

if (failed) {
  console.log(`${failed} Pruefung(en) rot`)
  process.exit(1)
}
console.log('Kontext-Routing gruen (aktiver Provider gefiltert, kleinster Fit, kein Blind-Call)')
