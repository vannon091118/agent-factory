// Atomizer-Split: mechanisch zuerst, semantisch nur als bezahlter Fallback.
//
// Die mechanische Schicht ist rein: kein Modell, keine DB, keine Zeit, keinen
// Zufall. Gleiches Ziel -> gleiche Schritte. Sie erkennt explizite Listen,
// Dateien, Saetze und Klauseln. Reicht das nicht, entscheidet `splitGoal`, ob
// ein semantischer Adapter mit Budget aufgerufen werden darf. Ohne Budget oder
// ohne Adapter bleibt der Split offen; es gibt keinen stillen Modellruf.
import { planProblem } from './domain/contract.mjs'

export const ATOMIZER_VERSION = 1
export const ATOMIZER_MAX_STEPS = 12
export const ATOMIZER_MIN_BUDGET = 600
export const ATOMIZER_MAX_GOAL_CHARS = 20000

// Muss zu den Stufen in mission/stages.mjs passen. Lokal gehalten, damit diese
// Runtime ohne DB und ohne Missionsmodul geladen und getestet werden kann.
export const ATOMIZER_STAGE_IDS = Object.freeze([
  'plan', 'plan-review', 'implement', 'adversarial-review',
  'harden', 'final-gate', 'push',
])

const ACTION = /\b(fix|fixe|reparier\w*|ändere|aendere|change|rename|umbenenn\w*|update|aktualisier\w*|anpass\w*|bearbeit\w*|optimier\w*|verbesser\w*|erweiter\w*|ergänz\w*|ergaenz\w*|add|hinzufüg\w*|hinzufueg\w*|entfern\w*|lösch\w*|loesch\w*|schreib\w*|bau\w*|implementier\w*|installier\w*|start\w*|stopp\w*|prüf\w*|pruef\w*|test\w*|commit\w*|push\w*|benenn\w*|verschieb\w*|korrigier\w*|mach\w*|beheb\w*|erstell\w*|füg\w*|fueg\w*|öffn\w*|oeffn\w*|schließ\w*|schliess\w*|speicher\w*|lad\w*|send\w*|schick\w*|lies\w*|refactor\w*|migrier\w*|deploy\w*|release\w*|audit\w*|review\w*|analysier\w*|recherchier\w*|plan\w*|entwirf\w*|konzipier\w*)\b/i
const FILE = /\b[\w./-]+\.(?:mjs|js|ts|tsx|jsx|json|md|css|html|txt|yml|yaml|sh|py|go|rs|java|sql)\b/g
const VAGUE_ACTION = /^(mach|mache|tu|erledige|fixe|repariere|optimiere|verbessere|prüfe|pruefe|check)\s+(das|es|dies|alles|mal)\b/i

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim()
}

function cutText(value, max) {
  const text = String(value || '')
  if (text.length <= max) return text
  return `${text.slice(0, max)}\n[... ${text.length - max} Zeichen gekuerzt]`
}

function shorten(value, max = 80) {
  const text = cleanText(value)
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  const at = cut.lastIndexOf(' ')
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).trim()}...`
}

function slug(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

function filesIn(text) {
  return [...new Set(String(text || '').match(FILE) || [])]
}

function listItems(text) {
  const raw = String(text || '')
  const lines = raw.split(/\r?\n/)
  const items = []
  for (const line of lines) {
    const match = line.trim().match(/^(?:\d{1,2}[.)]|[-*•])\s+(.+)$/)
    if (match) items.push(cleanText(match[1]))
  }
  if (items.length >= 2) return items
  // Eine Zeile mit "1. ... 2. ..." ist auch eine Liste. Nur am Anfang, damit
  // "Wir haben 2. Tests" nicht als Nummerierung gilt.
  if (!/^\s*\d{1,2}[.)]\s+/.test(raw)) return []
  return cleanText(raw)
    .split(/\s+(?=\d{1,2}[.)]\s+)/)
    .map((part) => cleanText(part.replace(/^\d{1,2}[.)]\s+/, '')))
    .filter(Boolean)
}

function sentenceItems(text) {
  return String(text || '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map(cleanText)
    .filter((sentence) => sentence.length >= 8)
    .filter((sentence) => ACTION.test(sentence) || filesIn(sentence).length > 0)
}

function clauseItems(text) {
  const parts = String(text || '')
    .split(/;|\bund dann\b|\banschließend\b|\banschliessend\b|\bdanach\b/i)
    .map(cleanText)
    .filter((part) => part.length >= 12 && (ACTION.test(part) || filesIn(part).length > 0))
  return parts.length >= 2 ? parts : []
}

function fileItems(text) {
  const files = filesIn(text)
  if (files.length < 2) return []
  return files.map((file) => ({
    title: `Ändere ${file}`,
    purpose: `Bearbeite ${file} gemäß Ziel: ${shorten(text, 240)}`,
  }))
}

function vagueReason(text, raw = text) {
  const clean = cleanText(text)
  if (!clean) return 'Ziel fehlt'
  if (clean.length > ATOMIZER_MAX_GOAL_CHARS) {
    return `Ziel ist groesser als ${ATOMIZER_MAX_GOAL_CHARS} Zeichen`
  }
  if (clean.length < 4) return 'Ziel ist zu kurz'
  const files = filesIn(clean)
  if (!ACTION.test(clean) && !files.length && listItems(raw).length < 2) {
    return 'kein erkennbares Arbeitsverb und keine Datei'
  }
  if (!files.length && VAGUE_ACTION.test(clean)) return 'Ziel ist zu vage'
  return null
}

function buildMechanical(items, confidence, reason, limit) {
  const selected = items.slice(0, limit)
  const normalized = selected.map((item) => {
    if (typeof item === 'string') {
      return { title: shorten(item, 80), purpose: cleanText(item).slice(0, 500) }
    }
    return {
      title: shorten(item.title, 80),
      purpose: cleanText(item.purpose || item.title).slice(0, 500),
    }
  }).filter((item) => item.title)
  if (!normalized.length) {
    return {
      ok: false, mode: 'none', steps: [], source: 'mechanical',
      confidence: 'none', reason: reason || 'keine Schritte', budgetUsed: 0,
    }
  }
  const ids = normalized.map((item, index) => (
    `implement:${index + 1}-${slug(item.title) || `schritt-${index + 1}`}`
  ))
  const steps = normalized.map((item, index) => ({
    id: ids[index],
    title: item.title,
    purpose: item.purpose || item.title,
    depends_on: index > 0 ? [ids[index - 1]] : [],
    expected_result: `${item.title} ist umgesetzt.`,
    acceptance: `Ergebnis von "${item.title}" liegt vor und ist geprüft.`,
    source: 'mechanical',
  }))
  const issue = planProblem({ steps }, ATOMIZER_STAGE_IDS)
  if (issue) {
    return {
      ok: false, mode: 'none', steps, source: 'mechanical',
      confidence: 'none', reason: issue, budgetUsed: 0,
    }
  }
  return {
    ok: true,
    mode: 'mechanical',
    steps,
    source: 'mechanical',
    confidence,
    reason,
    truncated: items.length > limit,
    budgetUsed: 0,
  }
}

/**
 * Mechanischer Split. Kein Modell, kein Budget, keine Seiteneffekte.
 * Reihenfolge: explizite Liste, mehrere Dateien, Klauseln, Saetze, Einzelschritt.
 * Ein Einzelschritt ist ein gueltiges Ergebnis, wenn das Ziel klar ist; dann
 * braucht auch die semantische Schicht keinen Aufruf.
 */
export function splitMechanical(goal, { context = '', maxSteps = ATOMIZER_MAX_STEPS } = {}) {
  void context // Der Kontext gehoert zum semantischen Rest, nicht in die mechanische Regel.
  const raw = String(goal || '')
  const text = cleanText(raw)
  const reason = vagueReason(text, raw)
  if (reason) {
    return {
      ok: false, mode: 'none', steps: [], source: 'mechanical',
      confidence: 'none', reason, budgetUsed: 0,
    }
  }
  const limit = Math.max(1, Math.min(ATOMIZER_MAX_STEPS, Number(maxSteps) || ATOMIZER_MAX_STEPS))
  const list = listItems(raw)
  if (list.length >= 2) return buildMechanical(list, 'list', `${list.length} Listenpunkte`, limit)
  const files = fileItems(text)
  if (files.length >= 2) return buildMechanical(files, 'files', `${files.length} Dateien`, limit)
  const clauses = clauseItems(text)
  if (clauses.length >= 2) return buildMechanical(clauses, 'clauses', `${clauses.length} Klauseln`, limit)
  const sentences = sentenceItems(raw)
  if (sentences.length >= 2) return buildMechanical(sentences, 'sentences', `${sentences.length} Saetze`, limit)
  return buildMechanical([text], 'single', 'ein klarer Einzelschritt', limit)
}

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
 * Tokens vorhanden sind. Der Adapter bekommt `{ messages, budget, goal, context }`
 * und liefert `{ content, usage?, model?, provider? }`.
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
