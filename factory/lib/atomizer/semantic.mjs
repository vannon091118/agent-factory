// Semantische Schicht des Atomizers: der bezahlte Fallback.
//
// Nur erlaubt, wenn mechanisch nicht reicht UND ein Adapter UND Budget da sind.
// Der Adapter bekommt `{ messages, budget, goal, context }` und liefert
// `{ content, usage?, model?, provider? }`. Es gibt keinen stillen Modellruf:
// ohne Adapter bleibt der Split offen und nennt den Grund.
import { planProblem } from '../domain/contract.mjs'
import {
  ATOMIZER_MAX_GOAL_CHARS, ATOMIZER_MAX_STEPS, ATOMIZER_MIN_BUDGET, ATOMIZER_STAGE_IDS,
} from './config.mjs'
import { cutText, splitMechanical } from './mechanical.mjs'

export function normalizeBudget(budget) {
  if (typeof budget === 'number' && Number.isFinite(budget)) {
    const value = Math.max(0, budget)
    return { remaining: value, max: value }
  }
  if (budget && typeof budget === 'object') {
    const rawRemaining = Number(budget.remaining ?? budget.tokens ?? budget.budget ?? 0)
    const rawMax = Number(budget.max ?? budget.remaining ?? budget.tokens ?? budget.budget ?? 0)
    const remaining = Number.isFinite(rawRemaining) ? Math.max(0, rawRemaining) : 0
    const max = Number.isFinite(rawMax) ? Math.max(0, rawMax) : remaining
    return { remaining, max }
  }
  return { remaining: 0, max: 0 }
}

function parseJson(text) {
  const raw = String(text || '').trim()
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = fenced ? fenced[1].trim() : raw
  try {
    return JSON.parse(candidate)
  // Bestand: ein Kandidat ohne JSON wird verworfen; der naechste Kandidat zaehlt.
  } catch {}
  const objectStart = candidate.indexOf('{')
  const objectEnd = candidate.lastIndexOf('}')
  if (objectStart >= 0 && objectEnd > objectStart) {
    return JSON.parse(candidate.slice(objectStart, objectEnd + 1))
  }
  const arrayStart = candidate.indexOf('[')
  const arrayEnd = candidate.lastIndexOf(']')
  if (arrayStart >= 0 && arrayEnd > arrayStart) {
    return JSON.parse(candidate.slice(arrayStart, arrayEnd + 1))
  }
  throw new Error('kein JSON')
}

function tokenUsage(usage, text) {
  for (const value of [usage?.totalTokens, usage?.total_tokens, usage?.total, usage?.outputTokens]) {
    const number = Number(value)
    if (Number.isFinite(number) && number > 0) return Math.ceil(number)
  }
  return Math.ceil(String(text || '').length / 4)
}

function normalizeSemanticSteps(rawSteps, limit) {
  return rawSteps.slice(0, limit).map((step, index) => {
    const value = step && typeof step === 'object' ? step : {}
    const dependsOn = Array.isArray(value.depends_on)
      ? value.depends_on
      : (typeof value.depends_on === 'string' && value.depends_on.trim() ? [value.depends_on] : [])
    return {
      id: String(value.id || `implement:semantisch-${index + 1}`).trim(),
      title: String(value.title || '').trim(),
      purpose: String(value.purpose || '').trim(),
      depends_on: [...new Set(dependsOn.map((dep) => String(dep).trim()).filter(Boolean))],
      expected_result: String(value.expected_result || '').trim(),
      acceptance: String(value.acceptance || '').trim(),
      source: 'semantic',
    }
  })
}

export function buildSemanticMessages({ goal, context = '', mechanical = null } = {}) {
  const system = [
    'Du bist der Atomizer.',
    'Die Runtime hat das Ziel mechanisch geprueft und konnte es nicht belastbar zerlegen.',
    'Zerlege nur den semantischen Rest, nicht die ganze Aufgabe neu.',
    `Maximal ${ATOMIZER_MAX_STEPS} Schritte.`,
    'Jeder Schritt hat: id (Stufe als Praefix, z.B. implement:api), title, purpose, depends_on (IDs), expected_result, acceptance.',
    'Keine Prosa, keine erfundenen Dateien, keine erfundenen Befunde.',
    'Antworte NUR mit JSON: {"steps":[...]}.',
  ].join(' ')
  const user = {
    goal: String(goal || ''),
    context: cutText(context, 4000),
    mechanical_steps: mechanical?.steps || [],
    mechanical_reason: mechanical?.reason || null,
    max_steps: ATOMIZER_MAX_STEPS,
    format: {
      steps: [{
        id: 'implement:beispiel',
        title: '...',
        purpose: '...',
        depends_on: [],
        expected_result: '...',
        acceptance: '...',
      }],
    },
  }
  return [
    { role: 'system', content: system },
    { role: 'user', content: JSON.stringify(user) },
  ]
}

/**
 * Zweischichtiger Split. Mechanisch ist immer erlaubt. Semantisch nur, wenn
 * mechanisch nicht reicht UND ein Adapter UND mindestens `ATOMIZER_MIN_BUDGET`
 * Tokens vorhanden sind.
 */
export async function splitGoal({
  goal, context = '', budget = null, semantic = null, maxSteps = ATOMIZER_MAX_STEPS,
} = {}) {
  const goalText = String(goal || '').trim()
  const mechanical = splitMechanical(goal, { context, maxSteps })
  const normalizedBudget = normalizeBudget(budget)
  if (mechanical.ok) {
    return { ...mechanical, mode: 'mechanical', budget: normalizedBudget, budgetUsed: 0 }
  }
  if (!goalText) {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: normalizedBudget,
      budgetUsed: 0,
      reason: 'Ziel fehlt',
    }
  }
  if (goalText.length > ATOMIZER_MAX_GOAL_CHARS) {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: normalizedBudget,
      budgetUsed: 0,
      reason: `Ziel ist groesser als ${ATOMIZER_MAX_GOAL_CHARS} Zeichen`,
    }
  }
  const messages = buildSemanticMessages({ goal: goalText, context, mechanical })
  // Das Budget muss den Prompt tragen. Sonst waere der Modellaufruf schon
  // vor dem ersten Token ueberzogen; 200 Tokens bleiben fuer die Antwort.
  const estimated = Math.ceil(Buffer.byteLength(JSON.stringify(messages), 'utf8') / 4) + 200
  const needed = Math.max(ATOMIZER_MIN_BUDGET, estimated)
  const missing = []
  if (!semantic) missing.push('kein semantischer Adapter')
  if (normalizedBudget.remaining < needed) {
    missing.push(`Budget ${normalizedBudget.remaining} < ${needed}`)
  }
  if (missing.length) {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: normalizedBudget,
      budgetUsed: 0,
      reason: `${mechanical.reason}; ${missing.join('; ')}`,
    }
  }
  let response
  try {
    response = await semantic({ messages, budget: normalizedBudget, goal, context })
  } catch (error) {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: normalizedBudget,
      budgetUsed: 0,
      reason: `semantischer Split fehlgeschlagen: ${error?.message || error}`,
    }
  }
  const content = String(response?.content || '')
  const used = tokenUsage(response?.usage, content)
  const overBudget = used > normalizedBudget.remaining
  const remaining = Math.max(0, normalizedBudget.remaining - used)
  if (overBudget) {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: { ...normalizedBudget, remaining: 0 },
      budgetUsed: used,
      overBudget: true,
      reason: `Budget ueberschritten (${used} > ${normalizedBudget.remaining})`,
    }
  }
  let parsed
  try {
    parsed = parseJson(content)
  } catch {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: { ...normalizedBudget, remaining },
      budgetUsed: used,
      overBudget,
      reason: 'semantische Antwort ist kein JSON',
    }
  }
  const rawSteps = Array.isArray(parsed) ? parsed : parsed?.steps
  if (!Array.isArray(rawSteps) || !rawSteps.length) {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: { ...normalizedBudget, remaining },
      budgetUsed: used,
      overBudget,
      reason: 'semantische Antwort enthaelt keine Schritte',
    }
  }
  const limit = Math.max(1, Math.min(ATOMIZER_MAX_STEPS, Number(maxSteps) || ATOMIZER_MAX_STEPS))
  const steps = normalizeSemanticSteps(rawSteps, limit)
  const issue = planProblem({ steps }, ATOMIZER_STAGE_IDS)
  if (issue) {
    return {
      ...mechanical,
      mode: 'needs_semantics',
      steps: [],
      budget: { ...normalizedBudget, remaining },
      budgetUsed: used,
      overBudget,
      reason: `semantischer Plan ungueltig: ${issue}`,
    }
  }
  return {
    ok: true,
    mode: 'semantic',
    steps,
    source: 'semantic',
    confidence: 'semantic',
    reason: `mechanisch nicht ausreichend (${mechanical.reason})`,
    truncated: rawSteps.length > steps.length,
    budget: { ...normalizedBudget, remaining },
    budgetUsed: used,
    overBudget,
    model: response?.model || null,
    provider: response?.provider || null,
  }
}

export function validateSteps(steps) {
  return planProblem({ steps }, ATOMIZER_STAGE_IDS)
}
