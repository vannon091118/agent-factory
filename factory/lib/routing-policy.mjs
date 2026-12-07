// Reine Routing-Politik: Klassifikation und Rangfolge ohne DB, Netz oder Secrets.
// Die ausfuehrende Schicht (model-router.mjs) liefert Kandidaten, Kapazitaet und
// gelernte Vektoren; hier bleibt die Entscheidung deterministisch und testbar.
// Die Pool-Praeferenz kommt aus weighting.mjs: eine Definition, keine Kopie.
import { preferenceBonus } from './weighting.mjs'

// `contractValidity` ist die S4-Dimension: 1 - Anteil Jobs ohne gueltigen
// Contract. Sie heisst bewusst nicht `contractRejectRate`, weil jede Dimension
// dieses Vektors "hoeher ist besser" bedeutet; die Rate steht in modelScores().
export const VECTOR_DIMENSIONS = ['quality', 'reliability', 'speed', 'efficiency', 'availability', 'contractValidity']

export const DEFAULT_VECTOR = Object.freeze({
  quality: 0.5,
  reliability: 0.5,
  speed: 0.5,
  efficiency: 0.5,
  availability: 0.5,
  contractValidity: 0.5,
})

export const DEFAULT_WEIGHTS = Object.freeze({
  quality: 0.36,
  reliability: 0.198,
  speed: 0.108,
  efficiency: 0.072,
  availability: 0.162,
  contractValidity: 0.1,
})

// Gewichtung je Aufgabenklasse. Die Summe bleibt 1, damit vectorScore
// zwischen Scopes vergleichbar bleibt. Persistierte Overrides (meta
// routing_weights) schlagen diese Defaults, nicht umgekehrt.
// S4: `contractValidity` bekommt in jedem Scope Gewicht; die bisherigen
// Dimensionen werden dafuer gleichmaessig auf die verbleibende Masse skaliert,
// damit die Summe 1 bleibt und kein Scope still umpriorisiert wird.
export const SCOPE_WEIGHTS = Object.freeze({
  orchestration: { quality: 0.2408, reliability: 0.2064, speed: 0.2236, efficiency: 0.086, availability: 0.1032, contractValidity: 0.14 },
  coding: { quality: 0.288, reliability: 0.162, speed: 0.216, efficiency: 0.126, availability: 0.108, contractValidity: 0.1 },
  research: { quality: 0.4324, reliability: 0.188, speed: 0.094, efficiency: 0.0752, availability: 0.1504, contractValidity: 0.06 },
  review: { quality: 0.3872, reliability: 0.2288, speed: 0.0704, efficiency: 0.0528, availability: 0.1408, contractValidity: 0.12 },
  test: { quality: 0.2576, reliability: 0.276, speed: 0.1656, efficiency: 0.0736, availability: 0.1472, contractValidity: 0.08 },
  planning: { quality: 0.3864, reliability: 0.2208, speed: 0.1104, efficiency: 0.0552, availability: 0.1472, contractValidity: 0.08 },
  general: { quality: 0.368, reliability: 0.2024, speed: 0.1104, efficiency: 0.0736, availability: 0.1656, contractValidity: 0.08 },
  publish: { quality: 0.3312, reliability: 0.2576, speed: 0.1104, efficiency: 0.0736, availability: 0.1472, contractValidity: 0.08 },
})

// Persistierte Overrides sind ein Zusatz, keine Kopie des Codes: fehlt ein
// Scope in der Zeile, gilt der Code-Default und bleibt damit aenderbar.
export function resolveWeights(scope, stored = null) {
  const weights = { ...DEFAULT_WEIGHTS, ...(SCOPE_WEIGHTS[scope] || {}) }
  const apply = (source) => {
    if (!source || typeof source !== 'object' || Array.isArray(source)) return
    for (const key of VECTOR_DIMENSIONS) {
      const n = Number(source[key])
      if (Number.isFinite(n)) weights[key] = Math.max(0, Math.min(1, n))
    }
  }
  if (stored && typeof stored === 'object') {
    apply(stored.base)
    apply(stored.scopes?.[scope])
  }
  return weights
}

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
  // Manager sind kein Nebenprodukt der Research-Klasse: ihr kritischer Pfad
  // ist Geschwindigkeit plus Verlaesslichkeit, nicht Quellenbreite.
  orchestrator: 'orchestration',
  'department-manager': 'orchestration',
  'team-lead': 'orchestration',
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
  let mass = 0
  for (const key of VECTOR_DIMENSIONS) {
    const weight = Number(weights[key] || 0)
    total += v[key] * weight
    mass += weight
  }
  // Persistierte Overrides sind nicht auf Summe 1 verpflichtet. Ohne diese
  // Normierung waere derselbe Vektor mit "Summe 2" doppelt so wertvoll und
  // Rangfolgen kippten allein durch Skalierung. Geteilt wird durch die
  // tatsaechliche Gewichtsmasse, nicht durch eine angenommene 1.
  return mass > 0 ? total / mass : 0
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
    const contextBonus = Math.min(1, (Number(candidate.model.contextWindow) || 0) / 262144) * 0.01
    // Kontextbezug: Ein 8k-Auftrag soll nicht den 131k-Brocken belegen, nur weil
    // der Bonus fuer das Fenster groesser ist. contextFit belohnt das kleinste
    // ausreichende Fenster; das harte Filter fuer zu kleine Fenster sitzt in
    // model-router.mjs und bleibt dort.
    const contextNeedTokens = Math.max(0, Number(candidate.contextNeedTokens) || 0)
    const contextLimitTokens = Math.max(0, Number(candidate.contextLimitTokens) || Number(candidate.model.contextWindow) || 0)
    const contextFit = contextNeedTokens > 0 && contextLimitTokens > 0
      ? clamp01(contextNeedTokens / contextLimitTokens)
      : 0
    const contextFitBonus = contextFit * 0.05
    // Budget-Druck: Ein Auftrag, der einen grossen Teil des Tages-Tokenbudgets
    // frisst, verliert gegen ein Modell ohne Deckel bzw. mit mehr Restbudget.
    // Ohne Tagesbudget gibt es keine Strafe; die aktuelle Restquote bestraft
    // bereits ausgeschoepfte Konten.
    const dailyTokens = Number(candidate.quota?.tokensPerDay) || 0
    const budgetPressure = contextNeedTokens > 0 && dailyTokens > 0
      ? clamp01(contextNeedTokens / dailyTokens)
      : 0
    const budgetPenalty = budgetPressure * 0.18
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
    // Free-Tier-Quote wirkt auf die Rangfolge, nicht erst auf den Fehler: ein
    // Modell mit 3/4 Stundenaufrufen verliert gegen ein frisches, bevor der
    // naechste Call ins Limit laeuft. Keine Quote = keine Strafe.
    const rawQuota = Number(candidate.quota?.remaining)
    const quota = Number.isFinite(rawQuota) ? clamp01(rawQuota) : 1
    const quotaPenalty = (1 - quota) * 0.12
    const score = quality + capacity * 0.18 - loadPenalty - hotPenalty - errorPenalty - quotaPenalty +
      contextBonus + contextFitBonus - budgetPenalty + freeBonus + weightBonus + exploration + preferredBonus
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
        quota: Number(quota.toFixed(4)),
        quotaPenalty: Number(quotaPenalty.toFixed(4)),
        contextBonus: Number(contextBonus.toFixed(4)),
        contextNeedTokens,
        contextFit: Number(contextFit.toFixed(4)),
        contextFitBonus: Number(contextFitBonus.toFixed(4)),
        budgetPressure: Number(budgetPressure.toFixed(4)),
        budgetPenalty: Number(budgetPenalty.toFixed(4)),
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
