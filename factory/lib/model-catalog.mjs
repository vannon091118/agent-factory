// Modell-Pool je Provider: live entdeckte (/models) und manuell gepflegte
// Modelle. Die statische Registry (providers/index.json) bleibt der Default;
// diese Tabelle ist das Overlay fuer Allowlist, Preis, Free-Status und
// Routing-Gewicht. Kein Netz, keine Provider-Keys in diesem Modul.
import { all, get, run, tx } from './db.mjs'
import { nowIso } from './store.mjs'

export const DEFAULT_WEIGHT = 1
export const MAX_WEIGHT = 10

// Modell-IDs sind Provider-Pfade: vendor/model, model:free, lokale Namen.
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:\/-]{0,199}$/
const FREE_RE = /(^|[:/])free$/i

const bad = (message) => Object.assign(new Error(message), { code: 'bad_request' })

export const isFreeModelId = (id) => FREE_RE.test(String(id || ''))

function intOrNull(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.trunc(number) : null
}

// Preise kommen bei OpenAI-kompatiblen Providern pro Token (OpenRouter:
// pricing.prompt/completion). Nach aussen rechnen wir USD je 1M Tokens, weil
// niemand 0.0000015 lesen will. Negative Werte sind "unbekannt", nicht gratis.
function parsePricePerMillion(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) return null
  return Number((number * 1_000_000).toFixed(6))
}

function priceOrExisting(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback
  const number = Number(value)
  if (!Number.isFinite(number) || number < 0) return fallback
  return Number(number.toFixed(6))
}

export function weightOr(value, fallback = DEFAULT_WEIGHT) {
  if (value === null || value === undefined || value === '') return fallback
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Number(Math.max(0, Math.min(MAX_WEIGHT, number)).toFixed(2))
}

function modelFromPayload(entry) {
  if (!entry || typeof entry !== 'object') return null
  const id = String(entry.id || entry.model || entry.name || '').trim()
  if (!ID_RE.test(id)) return null
  const pricing = entry.pricing && typeof entry.pricing === 'object' && !Array.isArray(entry.pricing)
    ? entry.pricing
    : null
  const priceIn = pricing
    ? parsePricePerMillion(pricing.prompt ?? pricing.input ?? pricing.input_per_token)
    : null
  const priceOut = pricing
    ? parsePricePerMillion(pricing.completion ?? pricing.output ?? pricing.output_per_token)
    : null
  const contextWindow = intOrNull(
    entry.context_length ??
    entry.context_window ??
    entry.max_context_length ??
    entry.max_model_len ??
    entry.input_token_limit ??
    entry.top_provider?.context_length,
  )
  const maxOutputTokens = intOrNull(
    entry.max_completion_tokens ??
    entry.max_output_tokens ??
    entry.max_tokens ??
    entry.top_provider?.max_completion_tokens,
  )
  const priced = Boolean(pricing) && priceIn !== null && priceOut !== null
  const free = isFreeModelId(id) || (priced && priceIn === 0 && priceOut === 0)
  return {
    model: id,
    contextWindow,
    maxOutputTokens,
    priceIn,
    priceOut,
    free,
  }
}

/**
 * Normalisiert eine echte /models-Antwort. Akzeptiert `data`, `models` oder
 * eine nackte Liste; unbekannte Felder werden ignoriert, nicht erfunden.
 */
export function parseModelPayload(payload) {
  const list = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.models)
      ? payload.models
      : Array.isArray(payload)
        ? payload
        : []
  const out = new Map()
  for (const entry of list) {
    const model = modelFromPayload(entry)
    if (model) out.set(model.model, model)
  }
  return [...out.values()]
}

/**
 * Eine Seite ist keine vollstaendige Liste. Ohne diese Pruefung wuerde der
 * Stale-Lauf die nicht gelieferten Seiten deaktivieren.
 */
export function payloadLooksComplete(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return true
  if (payload.has_more === true) return false
  if (payload.has_more === false) return true
  const token = payload.next_page_token ?? payload.nextPageToken ?? payload.next ?? payload.last_id ?? payload.lastId
  return !token
}

export function catalogRows(providerId) {
  return all('SELECT * FROM provider_models WHERE provider = ? ORDER BY model', providerId)
}

export function catalogModel(providerId, modelId) {
  return get('SELECT * FROM provider_models WHERE provider = ? AND model = ?', providerId, modelId) || null
}

/**
 * Manuelles Modell oder Update eines bestehenden Pool-Eintrags. Nicht genannte
 * Felder behalten den bisherigen Wert; ein Live-Fetch wird dadurch nicht
 * versehentlich von einer Gewichts-Aenderung ueberschrieben.
 *
 * Gewicht > 0 ist ein bewusstes Re-Enable: ein zuvor als `stale` markiertes
 * Modell wird wieder aktiv und als `manual` adoptiert, damit der naechste
 * Fetch es nicht sofort wieder abschaltet. Gewicht 0 deaktiviert es.
 */
export function upsertCatalogModel(providerId, input = {}) {
  const model = String(input.model || input.id || '').trim()
  if (!ID_RE.test(model)) throw bad('Modell-ID ungueltig')
  const existing = catalogModel(providerId, model)
  const at = nowIso()
  let source = String(input.source || existing?.source || 'manual')
  const contextWindow = input.contextWindow === undefined
    ? existing?.context_window ?? null
    : intOrNull(input.contextWindow)
  const maxOutputTokens = input.maxOutputTokens === undefined
    ? existing?.max_output_tokens ?? null
    : intOrNull(input.maxOutputTokens)
  const priceIn = input.priceIn === undefined ? existing?.price_in ?? null : priceOrExisting(input.priceIn, existing?.price_in ?? null)
  const priceOut = input.priceOut === undefined ? existing?.price_out ?? null : priceOrExisting(input.priceOut, existing?.price_out ?? null)
  const free = typeof input.free === 'boolean' ? (input.free ? 1 : 0) : existing?.free ?? (isFreeModelId(model) ? 1 : 0)
  const weight = input.weight === undefined ? existing?.weight ?? DEFAULT_WEIGHT : weightOr(input.weight, existing?.weight ?? DEFAULT_WEIGHT)
  let stale = typeof input.stale === 'boolean' ? (input.stale ? 1 : 0) : existing?.stale ?? 0
  let enabled = typeof input.enabled === 'boolean'
    ? (input.enabled ? 1 : 0)
    : existing?.enabled ?? 1
  if (typeof input.enabled === 'boolean') {
    if (input.enabled) stale = 0
  } else if (input.weight !== undefined) {
    if (weight > 0) {
      enabled = 1
      if (stale) {
        stale = 0
        source = 'manual'
      }
    } else {
      enabled = 0
    }
  }
  run(
    `INSERT INTO provider_models(provider, model, source, context_window, max_output_tokens, price_in, price_out, free, weight, enabled, stale, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(provider, model) DO UPDATE SET
       source = excluded.source,
       context_window = excluded.context_window,
       max_output_tokens = excluded.max_output_tokens,
       price_in = excluded.price_in,
       price_out = excluded.price_out,
       free = excluded.free,
       weight = excluded.weight,
       enabled = excluded.enabled,
       stale = excluded.stale,
       fetched_at = excluded.fetched_at`,
    providerId,
    model,
    source,
    contextWindow,
    maxOutputTokens,
    priceIn,
    priceOut,
    free,
    weight,
    enabled,
    stale,
    at,
  )
  return catalogModel(providerId, model)
}

export function removeCatalogModel(providerId, modelId) {
  const existing = catalogModel(providerId, modelId)
  if (!existing) return { removed: false, row: null }
  run('DELETE FROM provider_models WHERE provider = ? AND model = ?', providerId, modelId)
  return { removed: true, row: existing }
}

/**
 * Persistiert einen /models-Abruf. Neue Modelle landen mit Gewicht 1 und
 * aktiviert im Pool; vorhandene behalten Gewicht und Enabled, weil ein Fetch
 * keine Routing-Entscheidung des Nutzers ueberschreiben darf. Preise und
 * Kontext werden nur ersetzt, wenn der Provider sie diesmal wirklich meldet.
 *
 * `stale` trennt "Provider meldet das Modell nicht mehr" von "Nutzer hat es
 * deaktiviert". Template-Modelle werden nie vom Stale-Lauf abgeschaltet, und
 * bei paginierten Antworten (`markStale: false`) wird nichts deaktiviert.
 */
export function mergeFetchedModels(providerId, models, {
  now = nowIso(),
  templateModels = [],
  markStale = true,
} = {}) {
  let added = 0
  let updated = 0
  let stale = 0
  const seen = new Set()
  const templates = new Set(templateModels)
  tx(() => {
    for (const model of models || []) {
      const id = String(model?.model || model?.id || '').trim()
      if (!ID_RE.test(id)) continue
      seen.add(id)
      const existing = catalogModel(providerId, id)
      if (existing) updated += 1
      else added += 1
      // Free ist nur dann eine Aussage, wenn der Provider Preise meldet oder
      // die ID ein :free-Endpunkt ist. Sonst bleibt der bekannte Wert stehen,
      // statt ein bezahlt gewordenes Modell weiter als free zu zeigen.
      const priced = model.priceIn !== null && model.priceIn !== undefined &&
        model.priceOut !== null && model.priceOut !== undefined
      const free = model.free ? 1 : priced ? 0 : existing?.free ?? 0
      run(
        `INSERT INTO provider_models(provider, model, source, context_window, max_output_tokens, price_in, price_out, free, weight, enabled, stale, fetched_at)
         VALUES (?, ?, 'fetch', ?, ?, ?, ?, ?, ?, ?, 0, ?)
         ON CONFLICT(provider, model) DO UPDATE SET
           context_window = COALESCE(excluded.context_window, provider_models.context_window),
           max_output_tokens = COALESCE(excluded.max_output_tokens, provider_models.max_output_tokens),
           price_in = COALESCE(excluded.price_in, provider_models.price_in),
           price_out = COALESCE(excluded.price_out, provider_models.price_out),
           free = excluded.free,
           source = CASE WHEN provider_models.source = 'manual' THEN 'manual' ELSE 'fetch' END,
           enabled = CASE WHEN provider_models.stale = 1 THEN 1 ELSE provider_models.enabled END,
           stale = 0,
           fetched_at = excluded.fetched_at`,
        providerId,
        id,
        intOrNull(model.contextWindow),
        intOrNull(model.maxOutputTokens),
        model.priceIn ?? null,
        model.priceOut ?? null,
        free,
        DEFAULT_WEIGHT,
        1,
        now,
      )
    }
    if (!markStale) return
    // /models ist die aktuelle Wahrheit des Providers. Ein frueher entdecktes
    // Modell, das nicht mehr gemeldet wird, bleibt sichtbar, wird aber
    // deaktiviert statt als Geist weiter geroutet. Template-Modelle und
    // manuelle Eintraege bleiben unangetastet; ein bewusstes Gewicht > 0
    // reaktiviert ein stale Modell und adoptiert es als manual.
    for (const row of all("SELECT model, stale FROM provider_models WHERE provider = ? AND source = 'fetch'", providerId)) {
      if (seen.has(row.model) || templates.has(row.model) || Number(row.stale) === 1) continue
      run('UPDATE provider_models SET stale = 1, enabled = 0 WHERE provider = ? AND model = ?', providerId, row.model)
      stale += 1
    }
  })
  return { total: (models || []).length, added, updated, stale, markStale, at: now }
}
