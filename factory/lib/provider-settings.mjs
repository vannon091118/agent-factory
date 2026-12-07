// Provider-/Key-Domaene: Validierung, Persistenz ins Overlay, Reload und
// Key-Test. HTTP-Origin und Response-Format bleiben in server.mjs; hier gibt
// es nur die fachlichen Uebergaenge und ihre Fehlercodes.
import { envSource, effectiveEnv, writeEnvValue, removeEnvValue } from './env.mjs'
import {
  activeProviderId, getProvider, allKeyNames, modelIsValid, authHeaders, isRoutableModel, isTemplateModel,
  reloadProviders, templateModelIds,
} from './providers.mjs'
import { keyCount, keyValueFor, keyValue, reloadKeys, modelConfig } from './router.mjs'
import {
  mergeFetchedModels, parseModelPayload, payloadLooksComplete, removeFromPool, upsertCatalogModel,
} from './model-catalog.mjs'
import { testKey } from './keycheck.mjs'
import { runKeyAudit } from './key-audit.mjs'
import { configView } from './config-view.mjs'
import { trace } from './trace.mjs'
import { BUDGET_FIELDS, allBudgets, budgetOverrides, clearBudget, setBudget } from './provider-budgets.mjs'
import { badRequest as bad, conflict } from './domain/errors.mjs'

const VALUE_RE = /^[A-Za-z0-9._:/+=,-]{8,4096}$/
let keyTestRunning = false

async function discoverLocalModel(provider) {
  const base = modelConfig(undefined, provider.id).baseUrl
  if (!base) throw bad(`${provider.name}: Base-URL fehlt`)
  let response
  try {
    response = await fetch(`${base}/models`, { signal: AbortSignal.timeout(5000) })
  } catch (error) {
    throw bad(`${provider.name}: Modell-Erkennung fehlgeschlagen (${error.message})`)
  }
  if (!response.ok) throw bad(`${provider.name}: /models antwortet HTTP ${response.status}`)
  let parsed = null
  try { parsed = await response.json() } catch {}
  const first = Array.isArray(parsed?.data) ? parsed.data[0] : null
  const id = first?.id || first?.name
  if (!id) throw bad(`${provider.name}: kein Modell geladen`)
  return String(id)
}

export async function setProvider(body = {}) {
  const provider = getProvider(String(body.provider || ''))
  if (!provider) throw bad('Provider unbekannt')
  if (provider.retired) throw bad(`${provider.name} ist retired und nicht aktivierbar`)
  let model = String(body.model || '').trim()
  let baseUrl = String(body.baseUrl || '').trim().replace(/\/+$/, '')
  if (provider.id === 'custom') {
    const persisted = effectiveEnv()
    if (!baseUrl) baseUrl = String(persisted.CUSTOM_BASE_URL || '').trim().replace(/\/+$/, '')
    if (!model) model = String(persisted.CUSTOM_MODEL || '').trim()
  }
  if (provider.id === 'custom') {
    if (!/^https?:\/\/[^\s]+$/.test(baseUrl)) throw bad('Custom-Provider braucht eine http(s)-Base-URL')
    if (!model) throw bad('Custom-Provider braucht eine Modell-ID')
  } else if (baseUrl) {
    throw bad('Base-URL aendern nur beim Custom-Provider')
  }
  let chosen = model || provider.defaultModel
  if (!chosen && (provider.id === 'lmstudio' || provider.id === 'ollama')) chosen = await discoverLocalModel(provider)
  if (!chosen) throw bad('Modell fehlt')
  if (!modelIsValid(provider, chosen)) throw bad(`Modell nicht im Template: ${provider.id}`)
  // Aktivieren ist eine Auswahl: auch ein Template-Modell kommt dabei in den
  // Pool, sonst waere "aktiv" eine Anzeige ohne Routing.
  upsertCatalogModel(provider.id, { model: chosen, pool: true })
  writeEnvValue('FACTORY_PROVIDER', provider.id)
  writeEnvValue('FACTORY_MODEL', chosen)
  if (provider.id === 'custom') {
    writeEnvValue('CUSTOM_BASE_URL', baseUrl)
    writeEnvValue('CUSTOM_MODEL', chosen)
    writeEnvValue('FACTORY_BASE_URL', baseUrl)
  } else {
    removeEnvValue('FACTORY_BASE_URL')
  }
  reloadKeys(provider.id)
  reloadProviders()
  const chosenRow = getProvider(provider.id)?.models.find((model) => model.id === chosen)
  const routable = Boolean(chosenRow && isRoutableModel(chosenRow))
  await trace('config.provider_set', {
    provider: provider.id,
    model: chosen,
    base: provider.id === 'custom' ? (() => { try { return new URL(baseUrl).host } catch { return null } })() : null,
  })
  const view = configView()
  return {
    ...view,
    saved: true,
    providerId: provider.id,
    active: activeProviderId(),
    routable,
    blocked: view.provider.source === 'process' && view.provider.id !== provider.id,
  }
}

export async function fetchProviderModels(body = {}) {
  const provider = getProvider(String(body.provider || activeProviderId()))
  if (!provider) throw bad('Provider unbekannt')
  if (provider.retired) throw bad(`${provider.name} ist retired`)
  const model = modelConfig(undefined, provider.id)
  const base = String(model.baseUrl || '').replace(/\/+$/, '')
  if (!base) throw bad(`${provider.name}: Base-URL fehlt`)
  // Einige Provider liefern /models oeffentlich (OpenRouter, NVIDIA). Ohne Key
  // darf die Liste trotzdem abgerufen werden; erst ein 401/403 daraus ist ein
  // Key-Problem. Der Key bleibt optional und wird nie protokolliert.
  const key = provider.auth === 'none' ? '' : keyValueFor(provider.id, 0)
  // Ohne Key keinen leeren Bearer-Header senden: manche Gateways lehnen das ab,
  // obwohl die Liste oeffentlich waere.
  const headers = key ? authHeaders(provider.auth, key, model.headers) : { ...model.headers }
  let response
  try {
    response = await fetch(`${base}/models`, {
      headers,
      signal: AbortSignal.timeout(12000),
    })
  } catch (error) {
    throw bad(`${provider.name}: /models nicht erreichbar (${error.message})`)
  }
  if (!response.ok) {
    if (!key && (response.status === 401 || response.status === 403)) {
      throw bad(`${provider.name}: /models verlangt einen Key (HTTP ${response.status})`)
    }
    throw bad(`${provider.name}: /models antwortet HTTP ${response.status}`)
  }
  let payload = null
  try { payload = await response.json() } catch {}
  const discovered = parseModelPayload(payload)
  if (!discovered.length) throw bad(`${provider.name}: /models liefert keine Modelle`)
  // Paginierte Antworten duerfen nicht die nicht gelieferten Seiten als stale
  // abschalten; Template-Modelle sind ohnehin nicht stale-faehig.
  const merged = mergeFetchedModels(provider.id, discovered, {
    templateModels: templateModelIds(provider.id),
    markStale: payloadLooksComplete(payload),
  })
  reloadProviders()
  // Die Pool-Zahl kommt aus derselben Sicht wie die UI: ausgewaehlte
  // Template-Modelle haben eine Katalogzeile und zaehlen normal mit.
  const inPool = getProvider(provider.id)?.models.filter((model) => model.pool === true).length || 0
  await trace('config.models_fetched', {
    provider: provider.id,
    total: merged.total,
    added: merged.added,
    updated: merged.updated,
    stale: merged.stale,
    pool: inPool,
  })
  return {
    ...configView(),
    fetched: {
      provider: provider.id, total: merged.total, added: merged.added, updated: merged.updated,
      stale: merged.stale, pool: inPool, at: merged.at,
    },
  }
}

export async function saveProviderModel(body = {}) {
  const provider = getProvider(String(body.provider || activeProviderId()))
  if (!provider) throw bad('Provider unbekannt')
  if (provider.retired) throw bad(`${provider.name} ist retired`)
  const model = String(body.model || body.id || '').trim()
  if (!model) throw bad('Modell-ID fehlt')
  const row = upsertCatalogModel(provider.id, {
    model,
    contextWindow: body.contextWindow,
    maxOutputTokens: body.maxOutputTokens,
    priceIn: body.priceIn,
    priceOut: body.priceOut,
    free: typeof body.free === 'boolean' ? body.free : undefined,
    weight: body.weight,
    pool: typeof body.pool === 'boolean' ? body.pool : undefined,
  })
  reloadProviders()
  await trace('config.model_saved', {
    provider: provider.id,
    model: row.model,
    weight: row.weight,
    enabled: row.enabled !== 0,
    source: row.source,
  })
  return {
    ...configView(),
    saved: true,
    model: row.model,
    weight: row.weight,
    pool: row.pool === 1,
    template: isTemplateModel(provider.id, row.model),
  }
}

export async function removeProviderModel(body = {}) {
  const provider = getProvider(String(body.provider || activeProviderId()))
  if (!provider) throw bad('Provider unbekannt')
  if (provider.retired) throw bad(`${provider.name} ist retired`)
  const model = String(body.model || '').trim()
  if (!model) throw bad('Modell-ID fehlt')
  const template = isTemplateModel(provider.id, model)
  const removed = removeFromPool(provider.id, model)
  // Remove ist idempotent: ein bereits nicht gewaehltes Modell ist kein
  // Fehler, solange es als Kandidat existiert (Template ohne Katalogzeile
  // oder Katalogzeile mit pool=0).
  if (!removed.row) {
    if (template) return { ...configView(), removed: false, model, template: true }
    throw bad('Modell nicht im Katalog')
  }
  if (!removed.removed) return { ...configView(), removed: false, model, template }
  reloadProviders()
  await trace('config.model_removed', { provider: provider.id, model, template })
  return { ...configView(), removed: true, model, template }
}

// Free-Tier-Budgets: Betriebs-Override, kein Template-Edit. `null` heisst
// ausdruecklich unbegrenzt; ein fehlendes Feld bleibt beim Template. `reset`
// loescht den Override fuer Provider+Modell (oder '*' = alle Modelle).
export function providerBudgetsView() {
  return { budgets: allBudgets(), fields: BUDGET_FIELDS }
}

export async function saveProviderBudget(body = {}) {
  const provider = getProvider(String(body.provider || activeProviderId()))
  if (!provider) throw bad('Provider unbekannt')
  if (provider.retired) throw bad(`${provider.name} ist retired`)
  const model = String(body.model || '*').trim() || '*'
  if (model !== '*' && !modelIsValid(provider, model)) throw bad(`Modell nicht im Template: ${model}`)
  if (body.reset === true) {
    const removed = clearBudget(provider.id, model)
    reloadProviders()
    await trace('config.budget_reset', { provider: provider.id, model, removed })
    return { ...configView(), reset: true, removed, provider: provider.id, model, budgets: allBudgets() }
  }
  const values = {}
  for (const field of BUDGET_FIELDS) {
    if (!Object.hasOwn(body, field)) continue
    const raw = body[field]
    if (raw === null || raw === '') { values[field] = null; continue }
    const number = Number(raw)
    // 0 waere ein stiller Unlimited-Wert in der Quotenpruefung; wer sperren
    // will, nimmt 1. null ist der einzige Weg zu "unbegrenzt".
    if (!Number.isFinite(number) || number < 1 || number > 10_000_000) throw bad(`${field}: 1..10000000 oder null`)
    values[field] = Math.trunc(number)
  }
  if (!Object.keys(values).length) throw bad('Kein Budgetfeld angegeben')
  setBudget(provider.id, model, values)
  reloadProviders()
  await trace('config.budget_set', {
    provider: provider.id,
    model,
    fields: Object.entries(values).filter(([, value]) => value !== null).map(([field]) => field),
    unlimited: Object.entries(values).filter(([, value]) => value === null).map(([field]) => field),
  })
  return {
    ...configView(),
    saved: true,
    provider: provider.id,
    model,
    budget: budgetOverrides(provider.id, model),
    budgets: allBudgets(),
  }
}

export async function saveKey(body = {}) {
  const name = String(body.name || '')
  const value = String(body.value || '').trim()
  if (!allKeyNames().includes(name)) throw bad('Schluesselname nicht erlaubt')
  if (!VALUE_RE.test(value)) throw bad('Wert: 8-4096 Zeichen, keine Leerzeichen, keine Anfuehrungszeichen')
  writeEnvValue(name, value)
  reloadKeys()
  await trace('config.key_set', { name, laenge: value.length })
  return { ...configView(), saved: true, name }
}

export async function deleteKey(name) {
  if (!allKeyNames().includes(name)) throw bad('Schluesselname nicht erlaubt')
  const removed = removeEnvValue(name)
  reloadKeys()
  await trace('config.key_removed', { name, entfernt: removed.removed })
  return { ...configView(), ...removed }
}

// Optionaler Audit: prueft jeden gespeicherten Key einzeln und legt das
// Ergebnis mit Zeitstempel ab. Kein Start, kein Job und kein Statusaufruf
// loest ihn aus - nur dieser explizite Aufruf.
export async function testAllProviderKeys(body = {}) {
  body = typeof body === 'function' ? await body() : await body
  const providerId = String(body.provider || '').trim()
  const model = String(body.model || '').trim()
  if (providerId) {
    const provider = getProvider(providerId)
    if (!provider) throw bad('Provider unbekannt')
    if (model && !modelIsValid(provider, model)) throw bad(`Modell nicht im Template: ${providerId}`)
  }
  const result = await runKeyAudit({ provider: providerId || null, model: model || null })
  await trace('config.key_audit', {
    audit: result.auditId,
    provider: providerId || 'alle',
    keys: result.summary.keys,
    valid: result.summary.valid,
    invalid: result.summary.invalid,
    unreachable: result.summary.unreachable,
    skipped: result.skipped.map((entry) => entry.provider + ':' + entry.reason),
  })
  return result
}

export async function testProviderKey(body = {}) {
  if (keyTestRunning) throw conflict('Key-Test laeuft bereits')
  keyTestRunning = true
  try {
    // Der Aufrufer uebergibt eine Reader-Funktion. Die Sperre steht dadurch
    // vor dem ersten Lesen des Requests, nicht erst nach dem Parsen.
    body = typeof body === 'function' ? await body() : await body
    const providerId = String(body.provider || activeProviderId())
    const provider = getProvider(providerId)
    if (!provider) throw bad('Provider unbekannt')
    if (provider.retired) throw bad(`${provider.name} ist retired`)
    const wantedModel = String(body.model || '').trim()
    const testModel = wantedModel || provider.defaultModel
    if (!testModel) throw bad('Modell fehlt')
    if (!modelIsValid(provider, testModel)) throw bad(`Modell nicht im Template: ${provider.id}`)
    const requestedName = String(body.name || '')
    if (requestedName && !allKeyNames().includes(requestedName)) throw bad('Schluesselname nicht erlaubt')
    if (requestedName && !provider.keyEnv.includes(requestedName)) {
      throw bad(`Schluessel ${requestedName} gehoert nicht zu ${provider.id}`)
    }
    const envName = provider.keyEnv.find((keyName) => keyValue(keyName)) || ''
    const name = requestedName || envName || provider.keyEnv[0] || ''
    const typed = String(body.value || '').trim()
    if (typed && !VALUE_RE.test(typed)) throw bad('Wert: 8-4096 Zeichen, keine Leerzeichen, keine Anfuehrungszeichen')
    const typedFirst = typed.split(',').map((part) => part.trim()).filter(Boolean)[0] || ''
    const stored = requestedName
      ? keyValue(requestedName)
      : envName
        ? keyValue(envName)
        : provider.auth === 'none'
          ? null
          : keyValueFor(provider.id, 0) || null
    const value = typedFirst || stored || (provider.auth === 'none' ? 'local' : null)
    if (!value) throw bad(`Kein Wert gesetzt: ${name || provider.id}`)
    const source = typed ? 'input' : provider.auth === 'none' ? 'provider' : envSource(name) || (keyCount(provider.id) ? 'file' : null)
    const result = await testKey({ name: name || provider.id, value, providerId, model: String(body.model || '') || undefined })
    await trace('config.key_test', {
      name: name || provider.id,
      provider: provider.id,
      source,
      verdict: result.verdict,
      checks: result.checks.map((c) => ({ check: c.check, status: c.status, ok: c.ok, ms: c.ms })),
    })
    return { ...result, source }
  } finally {
    keyTestRunning = false
  }
}