import assert from 'node:assert/strict'
import { rankCandidates } from '../lib/routing-policy.mjs'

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
console.log('Routing-Policy-Pruefungen gruen')
