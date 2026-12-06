// Prueft die gelernte Modellbewertung mit einer isolierten DB. Keine Secrets,
// keine Modellaufrufe; der temporaere Baum wird im finally entfernt.
import path from 'node:path'
import { rm, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.routing-check')
await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
process.env.FACTORY_DATA_DIR = path.relative(ROOT, TMP)
process.env.FACTORY_DB = path.relative(ROOT, path.join(TMP, 'factory.db'))
process.env.FACTORY_RPM_LIMIT = '10'

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

try {
  const { recordModelOutcome, modelScores, chooseRoute } = await import('../lib/model-router.mjs')
  recordModelOutcome({ role: 'thinker', task: 'Plan', provider: 'stub', model: 'stub-model', valid: false, status: 'invalid_contract', ms: 1000, tokens: 100 })
  const first = modelScores('planning')[0]
  const second = recordModelOutcome({ role: 'thinker', task: 'Plan', provider: 'stub', model: 'stub-model', valid: true, status: 'complete', ms: 500, tokens: 1000, rotations: 0 })
  const third = recordModelOutcome({ role: 'thinker', task: 'Plan', provider: 'stub', model: 'stub-model', valid: true, status: 'complete', ms: 500, tokens: 1000, rotations: 0 })
  const scores = modelScores('planning')
  const row = scores[0]
  ok('scores.persist', scores.length === 1 && row.attempts === 3, JSON.stringify({ attempts: row?.attempts }))
  ok('scores.valid', row.valid === 2 && row.failures === 1, JSON.stringify({ valid: row?.valid, failures: row?.failures }))
  ok('scores.vector', row.vector.quality > first.vector.quality && row.vector.quality > 0.5, JSON.stringify(row.vector))
  ok('scores.ewma', third.vector.quality > second.vector.quality && third.vector.availability > 0.6, JSON.stringify(third.vector))
  ok('scores.scope', row.scope === 'planning', row.scope)

  // Ein Provider ohne Key bleibt als explizit aktives Ziel sichtbar, damit der
  // Fallback-Trace nicht verschluckt wird; ein fremder Provider ohne Key nicht.
  process.env.FACTORY_FALLBACK_PROVIDERS = ''
  // Ohne explizite Pool-Auswahl gibt es keine Route mehr; die Fixture waehlt
  // die beiden Mistral-Modelle bewusst aus, statt Template-Routing anzunehmen.
  const { upsertCatalogModel } = await import('../lib/model-catalog.mjs')
  upsertCatalogModel('mistral', { model: 'mistral-large-latest', pool: true })
  upsertCatalogModel('mistral', { model: 'mistral-small-latest', pool: true })
  const route = chooseRoute({ role: 'test-agent', task: 'test', providerId: 'mistral', config: { fallbackProviders: ['agnes'], routeStrategy: 'spread' } })
  ok('route.pinned_no_key', route?.providerId === 'mistral', route?.providerId || 'keine Route')
  const multi = chooseRoute({ role: 'test-agent', task: 'test', providerId: 'mistral', config: { fallbackProviders: [], routeStrategy: 'spread' } })
  ok('route.all_models', multi?.alternatives?.some((candidate) => candidate.providerId === 'mistral'), JSON.stringify(multi?.alternatives || []))
} finally {
  const { closeDb } = await import('../lib/db.mjs')
  closeDb()
  await rm(TMP, { recursive: true, force: true })
}

if (failed) process.exit(1)
console.log('Routing-DB-Prüfungen grün')
