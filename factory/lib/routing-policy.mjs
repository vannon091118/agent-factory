// Reine Routing-Politik: Klassifikation und Rangfolge ohne DB, Netz oder Secrets.
// Die ausfuehrende Schicht (model-router.mjs) liefert Kandidaten, Kapazitaet und
// gelernte Vektoren; hier bleibt die Entscheidung deterministisch und testbar.
// Die Pool-Praeferenz kommt aus weighting.mjs: eine Definition, keine Kopie.
import { preferenceBonus } from './weighting.mjs'

export const VECTOR_DIMENSIONS = ['quality', 'reliability', 'speed', 'efficiency', 'availability']

export const DEFAULT_VECTOR = Object.freeze({
  quality: 0.5,
  reliability: 0.5,
  speed: 0.5,
  efficiency: 0.5,
  availability: 0.5,
})

export const DEFAULT_WEIGHTS = Object.freeze({
  quality: 0.4,
  reliability: 0.22,
  speed: 0.12,
  efficiency: 0.08,
  availability: 0.18,
})

const ROLE_CLASSES = {
  thinker: 'planning',
  atomizer: 'planning',
  reason: 'planning',
  harvest: 'research',
  'file-picker': 'research',
  'function-mapper': 'research',
  'export-mapper': 'research',
  'code-searcher': 'research',
  'code-researcher': 'research',
  compress: 'research',
  distill: 'research',
  kontext: 'research',
  editor: 'coding',
  harden: 'coding',
  basher: 'coding',
  test: 'test',
  'test-agent': 'test',
  preflight: 'test',
  gate: 'review',
  crosscheck: 'review',
  'red-team': 'review',
  'static-analyst': 'review',
  'evil-twin': 'review',
  publish: 'publish',
  'post-commit': 'publish',
}

const KEYWORDS = [
  ['test', /\b(test|tests|pruef|prüf|assert|fixture|exit-code)\b/i],
  ['coding', /\b(code|datei|patch|diff|implement|schreib|fix|repair|refactor)\b/i],
  ['review', /\b(review|pruef|prüf|gate|crosscheck|risiko|widerspruch|abnahme)\b/i],
  ['planning', /\b(plan|scope|architektur|entscheid|zerleg|strategie)\b/i],
  ['research', /\b(suche|recherche|lies|lesen|finde|quelle|beleg|kontext)\b/i],
]

export function classifyTask(role, task = '') {
  const byRole = ROLE_CLASSES[String(role || '').trim().toLowerCase()]
  if (byRole) return byRole
  const text = String(task || '')
  for (const [name, re] of KEYWORDS) if (re.test(text)) return name
  return 'general'
}

export function clamp01(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(1, n))
}

export function normalizeVector(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  return Object.fromEntries(VECTOR_DIMENSIONS.map((key) => [key, clamp01(source[key] ?? DEFAULT_VECTOR[key])]))
}

export function vectorScore(vector, weights = DEFAULT_WEIGHTS) {
  const v = normalizeVector(vector)
  let total = 0
  for (const key of VECTOR_DIMENSIONS) total += v[key] * Number(weights[key] || 0)
  return total
}

export function scoreKey(scope, providerId, modelId) {
  return `${scope}|${providerId}|${modelId}`
}

// Kandidaten muessen bereits alle harten Filter bestanden haben (Key vorhanden,
// Kontext passt, Modell erlaubt). Diese Funktion gewichtet nur noch.
export function rankCandidates(candidates, { scope, scores = {}, assigned = {}, weights = DEFAULT_WEIGHTS } = {}) {
  const out = []
  for (const candidate of candidates || []) {
    if (!candidate?.providerId || !candidate?.model?.id) continue
    const key = scoreKey(scope, candidate.providerId, candidate.model.id)
    const learned = scores[key] || null
    const vector = normalizeVector(learned?.vector)
    const quality = vectorScore(vector, weights)
    const attempts = Number(learned?.attempts || 0)
    const freeSlots = Math.max(0, Number(candidate.freeSlots) || 0)
    const keyCount = Math.max(1, Number(candidate.keyCount) || 1)
    const capacity = freeSlots / (freeSlots + 1)
    const routeKey = `${candidate.providerId}:${candidate.model.id}`
    const load = Math.max(0, Number(assigned[routeKey]) || Number(assigned[candidate.providerId]) || 0)
    const loadPenalty = (load / keyCount) * 0.18
    const contextBonus = Math.min(1, (Number(candidate.model.contextWindow) || 0) / 262144) * 0.04
    const freeBonus = candidate.model.free || candidate.model.modelFree ? 0.02 : 0
    // Gewicht ist die direkte Nutzer-Praeferenz: 1 = neutral, 10 = +0.27,
    // 0 = nicht routbar (der Aufrufer filtert solche Modelle bereits aus).
    const rawWeight = Number(candidate.model.weight)
    const weight = Number.isFinite(rawWeight) ? Math.max(0, Math.min(10, rawWeight)) : 1
    const weightBonus = preferenceBonus(weight)
    const exploration = attempts === 0 ? 0.06 : 0
    const preferredBonus = candidate.preferred ? 0.04 : 0
    // Token-Hot-Peak und Fehlerdruck wirken auf den NAECHSTEN Turn, nicht erst
    // im Dashboard: hohe Durchschnittslast und viele Fehlschlaege senken den Score.
    const avgTokens = attempts ? (Number(learned?.totalTokens) || 0) / attempts : 0
    const peakTokens = Number(learned?.peakTokens) || 0
    const hotPeak = clamp01(Math.max(avgTokens, peakTokens) / 24000)
    const errorPressure = attempts ? clamp01((Number(learned?.failures) || 0) / attempts) : 0
    const hotPenalty = hotPeak * 0.08
    const errorPenalty = errorPressure * 0.10
    const score = quality + capacity * 0.18 - loadPenalty - hotPenalty - errorPenalty + contextBonus + freeBonus + weightBonus + exploration + preferredBonus
    out.push({
      ...candidate,
      score: Number(score.toFixed(6)),
      quality: Number(quality.toFixed(6)),
      attempts,
      reasons: {
        vector,
        capacity: Number(capacity.toFixed(4)),
        load,
        loadPenalty: Number(loadPenalty.toFixed(4)),
        hotPeak: Number(hotPeak.toFixed(4)),
        hotPenalty: Number(hotPenalty.toFixed(4)),
        errorPressure: Number(errorPressure.toFixed(4)),
        errorPenalty: Number(errorPenalty.toFixed(4)),
        contextBonus: Number(contextBonus.toFixed(4)),
        freeBonus,
        weight,
        weightBonus,
        exploration,
        preferredBonus,
      },
    })
  }
  out.sort((a, b) => b.score - a.score || String(a.providerId).localeCompare(String(b.providerId)))
  return out
}
