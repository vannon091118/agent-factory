import assert from 'node:assert/strict'
import {
  DEFAULT_WEIGHTS, SCOPE_WEIGHTS, VECTOR_DIMENSIONS, rankCandidates, resolveWeights, vectorScore,
} from '../lib/routing-policy.mjs'

const base = {
  providerId: 'nvidia',
  providerName: 'NVIDIA',
  freeSlots: 1,
  keyCount: 1,
  contextBytes: 0,
  limit: 40,
  model: { id: 'model-a', contextWindow: 131072, free: false },
}
const scores = (extra = {}) => ({
  'planning|nvidia|model-a': {
    provider: 'nvidia',
    model: 'model-a',
    attempts: 10,
    valid: 8,
    failures: 2,
    totalTokens: 240000,
    vector: { quality: 0.9, reliability: 0.8, speed: 0.8, efficiency: 0.6, availability: 0.9 },
    ...extra,
  },
})

const healthy = rankCandidates([{ ...base }], { scope: 'planning', scores: scores() })[0]
assert.ok(healthy, 'Kandidat fehlt')
assert.ok(healthy.reasons.hotPeak > 0.9, `hotPeak ${healthy.reasons.hotPeak}`)
assert.ok(healthy.reasons.errorPressure === 0.2, `errorPressure ${healthy.reasons.errorPressure}`)

const peak = rankCandidates([{ ...base }], {
  scope: 'planning',
  scores: scores({ totalTokens: 2400, peakTokens: 24000 }),
})[0]
assert.equal(peak.reasons.hotPeak, 1, `peak hotPeak ${peak.reasons.hotPeak}`)
console.log(`PASS  routing.peak_hot — ${peak.reasons.hotPeak}`)

const two = rankCandidates([
  { ...base, model: { id: 'model-a', contextWindow: 131072, free: false } },
  { ...base, model: { id: 'model-b', contextWindow: 131072, free: false } },
], {
  scope: 'planning',
  scores: scores(),
  assigned: { 'nvidia:model-a': 4 },
})
assert.equal(two.length, 2, 'beide Modelle muessen Kandidaten sein')
assert.equal(two[0].model.id, 'model-b', 'lastfreies Modell gewinnt')

const failed = rankCandidates([{ ...base }], {
  scope: 'planning',
  scores: scores({
    failures: 9,
    attempts: 10,
    vector: { quality: 0.9, reliability: 0.1, speed: 0.8, efficiency: 0.6, availability: 0.1 },
  }),
})[0]
assert.ok(failed.reasons.errorPressure > 0.8, `errorPressure ${failed.reasons.errorPressure}`)
assert.ok(failed.score < healthy.score, 'Fehlerdruck muss den Score senken')

console.log(`PASS  routing.hot_peak — ${healthy.reasons.hotPeak}`)
console.log(`PASS  routing.error_pressure — ${failed.reasons.errorPressure}`)
console.log(`PASS  routing.all_models — ${two.map((c) => c.model.id).join(',')}`)

// Die Summe-1-Zusage je Scope ist die Grundlage der Vergleichbarkeit.
for (const [scope, weights] of Object.entries(SCOPE_WEIGHTS)) {
  const sum = VECTOR_DIMENSIONS.reduce((n, key) => n + Number(weights[key] || 0), 0)
  assert.ok(Math.abs(sum - 1) < 1e-9, `${scope} Summe ${sum}`)
}
assert.ok(Math.abs(VECTOR_DIMENSIONS.reduce((n, key) => n + DEFAULT_WEIGHTS[key], 0) - 1) < 1e-9)
console.log(`PASS  routing.scope_weights_sum — ${Object.keys(SCOPE_WEIGHTS).length} Scopes`)

// Skalierung ist keine Aussage: doppelte Gewichte muessen denselben Score
// ergeben, sonst kippt ein Override die Rangfolge ohne inhaltlichen Grund.
const sample = { quality: 0.9, reliability: 0.8, speed: 0.4, efficiency: 0.6, availability: 0.3, contractValidity: 0.3 }
const doubled = Object.fromEntries(VECTOR_DIMENSIONS.map((key) => [key, DEFAULT_WEIGHTS[key] * 2]))
const scaleDefault = vectorScore(sample, DEFAULT_WEIGHTS)
const scaleDoubled = vectorScore(sample, doubled)
assert.ok(Math.abs(scaleDefault - scaleDoubled) < 1e-12, `${scaleDefault} != ${scaleDoubled}`)
console.log(`PASS  routing.weight_scale_invariant — ${scaleDefault.toFixed(6)}`)

// base {alle 1} ist kein Default-Ersatz, sondern ein uniformes Mittel: nach
// Normierung wiegt jede Dimension 1/5. Der Score bleibt damit im Bereich [0,1].
const uniform = resolveWeights('planning', { base: { quality: 1, reliability: 1, speed: 1, efficiency: 1, availability: 1, contractValidity: 1 } })
const mean = VECTOR_DIMENSIONS.reduce((n, key) => n + sample[key], 0) / VECTOR_DIMENSIONS.length
const uniformScore = vectorScore(sample, uniform)
assert.ok(Math.abs(uniformScore - mean) < 1e-12, `${uniformScore} != ${mean}`)
assert.ok(uniformScore >= 0 && uniformScore <= 1, `ausserhalb [0,1]: ${uniformScore}`)
console.log(`PASS  routing.base_uniform_mean — ${uniformScore.toFixed(6)}`)

// Dieselbe Rangfolge mit einfachen und doppelten Scope-Gewichten.
const twoScores = {
  'planning|nvidia|model-a': {
    provider: 'nvidia', model: 'model-a', attempts: 5, failures: 0,
    vector: { quality: 0.9, reliability: 0.8, speed: 0.4, efficiency: 0.6, availability: 0.3, contractValidity: 0.3 },
  },
  'planning|nvidia|model-b': {
    provider: 'nvidia', model: 'model-b', attempts: 5, failures: 0,
    vector: { quality: 0.2, reliability: 0.9, speed: 0.9, efficiency: 0.9, availability: 0.9, contractValidity: 0.9 },
  },
}
const candidates = [
  { ...base, model: { id: 'model-a', contextWindow: 131072, free: false } },
  { ...base, model: { id: 'model-b', contextWindow: 131072, free: false } },
]
const plainWeights = resolveWeights('planning')
const doubleWeights = Object.fromEntries(VECTOR_DIMENSIONS.map((key) => [key, plainWeights[key] * 2]))
const plainRank = rankCandidates(candidates, { scope: 'planning', scores: twoScores, weights: plainWeights })
const doubleRank = rankCandidates(candidates, { scope: 'planning', scores: twoScores, weights: doubleWeights })
assert.deepEqual(
  plainRank.map((c) => c.model.id),
  doubleRank.map((c) => c.model.id),
  'Skalierung darf die Rangfolge nicht aendern',
)
assert.ok(Math.abs(plainRank[0].score - doubleRank[0].score) < 1e-12)
console.log(`PASS  routing.rank_scale_stable — ${plainRank.map((c) => c.model.id).join(',')}`)

// Kontextbezug: Bei gleicher Qualitaet gewinnt das kleinste ausreichende
// Fenster fuer einen kleinen Auftrag, nicht der 131k-Brocke. Grosse Auftraege
// werden in model-router.mjs hart gefiltert; hier zaehlt nur die Gewichtung.
const contextCandidates = rankCandidates([
  { ...base, model: { id: 'small', contextWindow: 32768, free: false }, contextNeedTokens: 8000, contextLimitTokens: 32000 },
  { ...base, model: { id: 'big', contextWindow: 131072, free: false }, contextNeedTokens: 8000, contextLimitTokens: 128000 },
], { scope: 'planning', scores: {} })
assert.equal(contextCandidates[0].model.id, 'small', `Kontext-Fit: ${contextCandidates.map((c) => c.model.id).join(',')}`)
assert.ok(contextCandidates.find((c) => c.model.id === 'small').reasons.contextFitBonus >
  contextCandidates.find((c) => c.model.id === 'big').reasons.contextFitBonus)
console.log(`PASS  routing.context_fit — ${contextCandidates.map((c) => c.model.id).join(',')}`)

// Budget-Druck: derselbe Auftrag auf einem Modell mit 10k Tagesbudget verliert
// gegen ein Modell ohne Tagesdeckel. Die Strafe ist proportional zum Anteil,
// nicht ein fixer Abzug fuer "hat ein Limit".
const budgetCandidates = rankCandidates([
  { ...base, model: { id: 'capped', contextWindow: 131072, free: true }, contextNeedTokens: 5000, contextLimitTokens: 128000, quota: { remaining: 1, tokensPerDay: 10000 } },
  { ...base, model: { id: 'open', contextWindow: 131072, free: true }, contextNeedTokens: 5000, contextLimitTokens: 128000, quota: { remaining: 1, tokensPerDay: null } },
], { scope: 'planning', scores: {} })
assert.equal(budgetCandidates[0].model.id, 'open', `Budget-Druck: ${budgetCandidates.map((c) => c.model.id).join(',')}`)
assert.ok(budgetCandidates.find((c) => c.model.id === 'capped').reasons.budgetPenalty > 0)
console.log(`PASS  routing.budget_weight — ${budgetCandidates.map((c) => c.model.id).join(',')}`)

console.log('Routing-Policy-Pruefungen gruen')
