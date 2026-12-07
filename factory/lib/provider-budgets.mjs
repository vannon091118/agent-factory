// Free-Tier-Budgets sind Betriebsdaten, nicht Template-Wahrheit: Ein Anbieter
// aendert sein Limit, ein Key hat ein anderes Kontingent, oder der Nutzer will
// bewusst strenger fahren. Deshalb liegen Overrides in `meta`, werden sofort
// geschrieben und vom Router bei jeder Capability-Aufloesung angewendet.
//
// Semantik:
//   - fehlender Eintrag  -> Template/Capability gilt
//   - Zahl (>= 1)        -> harter Wert, auch wenn das Template etwas anderes sagt
//   - null               -> ausdruecklich UNBEGRENZT (nur freeTier/inflight)
// Ein `null` bei rpmLimit bedeutet "Template/Default", weil rpmLimitFor() ohne
// Wert auf 40 zurueckfaellt und das kein Unlimited-Versprechen ist.
import { get, run } from './db.mjs'

export const BUDGET_KEY = 'provider_budgets'
export const BUDGET_FIELDS = Object.freeze(['rpmLimit', 'requestsPerHour', 'requestsPerDay', 'tokensPerDay', 'inflightLimit'])
const MAX_BUDGET = 10_000_000
let cache = null

const empty = () => ({})
const clone = (value) => JSON.parse(JSON.stringify(value))

function sanitizeStored(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out = {}
  for (const [providerId, models] of Object.entries(raw)) {
    if (!models || typeof models !== 'object' || Array.isArray(models)) continue
    const cleanModels = {}
    for (const [modelId, fields] of Object.entries(models)) {
      if (!fields || typeof fields !== 'object' || Array.isArray(fields)) continue
      const clean = {}
      for (const field of BUDGET_FIELDS) {
        if (!Object.hasOwn(fields, field)) continue
        const value = fields[field]
        if (value === null) { clean[field] = null; continue }
        const number = Number(value)
        if (Number.isFinite(number) && number >= 1 && number <= MAX_BUDGET) clean[field] = Math.trunc(number)
      }
      if (Object.keys(clean).length) cleanModels[modelId] = clean
    }
    if (Object.keys(cleanModels).length) out[providerId] = cleanModels
  }
  return out
}

export function allBudgets() {
  if (cache) return clone(cache)
  let parsed = {}
  try {
    parsed = JSON.parse(get('SELECT value FROM meta WHERE key = ?', BUDGET_KEY)?.value || '{}')
  } catch {
    parsed = {}
  }
  cache = sanitizeStored(parsed)
  return clone(cache)
}

function persist(next) {
  cache = next
  run(
    `INSERT INTO meta(key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    BUDGET_KEY,
    JSON.stringify(next),
  )
}

export function budgetOverrides(providerId, modelId = '*') {
  const provider = allBudgets()[providerId]
  if (!provider) return empty()
  return {
    ...(provider['*'] || {}),
    ...(modelId && modelId !== '*' ? provider[modelId] || {} : {}),
  }
}

export function setBudget(providerId, modelId, fields) {
  const next = allBudgets()
  const scoped = { ...(next[providerId] || {}) }
  scoped[modelId] = { ...(scoped[modelId] || {}), ...fields }
  next[providerId] = scoped
  persist(sanitizeStored(next))
  return budgetOverrides(providerId, modelId)
}

export function clearBudget(providerId, modelId = '*') {
  const next = allBudgets()
  const scoped = { ...(next[providerId] || {}) }
  if (!Object.hasOwn(scoped, modelId)) return false
  delete scoped[modelId]
  if (Object.keys(scoped).length) next[providerId] = scoped
  else delete next[providerId]
  persist(next)
  return true
}

// Wendet die Overrides auf eine bereits aufgeloeste Capability an. Das Original
// wird nicht mutiert: capabilityFor() liefert gecachte Objekte, ein Override
// darf sie nicht fuer andere Provider/Modelle veraendern.
export function applyBudgetOverride(capability, providerId, modelId) {
  const override = budgetOverrides(providerId, modelId)
  const fields = Object.keys(override)
  if (!fields.length) return capability
  const next = {
    ...capability,
    freeTier: { ...(capability.freeTier || {}) },
    budgetOverride: true,
  }
  for (const field of ['requestsPerHour', 'requestsPerDay', 'tokensPerDay']) {
    if (Object.hasOwn(override, field)) next.freeTier[field] = override[field]
  }
  if (Object.hasOwn(override, 'rpmLimit')) next.rpmLimit = override.rpmLimit
  if (Object.hasOwn(override, 'inflightLimit')) next.inflightLimit = override.inflightLimit
  return next
}
