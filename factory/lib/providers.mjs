// Provider-Templates: eine Quelle fuer UI, Router, Key-Test und Doku.
// Werte werden nie nach aussen gegeben; nur Quelle und Anzahl.
import path from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { ROOT } from './store.mjs'
import { effectiveEnv, resolveEnv, ENV_NAMES } from './env.mjs'
import { keyParts } from './keys.mjs'
import { resolveCapability } from './model-capabilities.mjs'
import { cachedCapability } from './capability-cache.mjs'
import { applyBudgetOverride } from './provider-budgets.mjs'
import { all, run, tx } from './db.mjs'
import { catalogRows, isFreeModelId, upsertCatalogModel } from './model-catalog.mjs'

const FILE = path.join(ROOT, 'factory', 'providers', 'index.json')
const AUTH_STYLES = new Set(['bearer', 'x-api-key', 'none'])
let cache = null
let templateIds = new Map()

// Die eine Routing-Wahrheit: nur ein vom Nutzer explizit ausgewaehltes,
// nicht stale Chat-Modell mit Gewicht > 0 ist routbar. Embedding- und
// STT-Eintraege dokumentieren Limit und Faehigkeit, sind aber keine
// Completion-Ziele; sie hier herauszufiltern ist billiger als ein 400er.
export function isRoutableModel(model) {
  if (!model) return false
  if (model.type && model.type !== 'chat') return false
  return model.pool === true && model.stale !== true && Number(model.weight ?? 1) > 0
}

export function routableModels(provider) {
  return (provider?.models || []).filter(isRoutableModel)
}

// Ein Katalog-Eintrag aus der DB traegt Preis, Free-Status, Pool-Auswahl und
// Routing-Gewicht. `enabled` ist nur die abgeleitete Lesesicht derselben Regel;
// Entscheidungen laufen ueber isRoutableModel(). Nur fuer Modelle ausserhalb des
// Templates werden Context/Output zu Capability-Fakten.
function catalogFields(row) {
  const weight = Number(row.weight ?? 1)
  const pool = row.pool === 1
  const stale = row.stale === 1
  return {
    priceIn: row.price_in ?? null,
    priceOut: row.price_out ?? null,
    free: Boolean(row.free) || isFreeModelId(row.model),
    weight,
    pool,
    enabled: isRoutableModel({ pool, stale, weight }),
    stale,
    catalogSource: row.source,
    fetchedAt: row.fetched_at,
  }
}

function expiresFrom(fetchedAt, now = Date.now()) {
  const at = Date.parse(fetchedAt || '')
  const start = Number.isFinite(at) ? at : now
  return new Date(start + 30 * 24 * 60 * 60 * 1000).toISOString()
}

function catalogModel(row) {
  const capabilities = {}
  if (row.context_window) capabilities.contextWindow = row.context_window
  if (row.max_output_tokens) {
    capabilities.maxOutputTokens = row.max_output_tokens
    capabilities.outputReservation = row.max_output_tokens
  }
  if (row.source === 'fetch') {
    capabilities.source = `models:${row.provider}`
    capabilities.trust = 'provider-metadata'
    capabilities.updatedAt = row.fetched_at
    capabilities.expiresAt = expiresFrom(row.fetched_at)
    capabilities.profileVersion = 1
  } else {
    capabilities.source = 'catalog:manual'
    capabilities.trust = 'local-policy'
    capabilities.updatedAt = row.fetched_at
    capabilities.profileVersion = 1
  }
  return {
    id: row.model,
    ...(row.context_window ? { contextWindow: row.context_window } : {}),
    ...(row.max_output_tokens ? { maxTokens: row.max_output_tokens } : {}),
    capabilities,
    catalogOnly: true,
    ...catalogFields(row),
  }
}

function applyCatalog(provider) {
  const rows = catalogRows(provider.id)
  const byModel = new Map(rows.map((row) => [row.model, row]))
  const seen = new Set()
  const models = provider.models.map((model) => {
    seen.add(model.id)
    const row = byModel.get(model.id)
    // Auch Template-Modelle ohne Pool-Zeile brauchen die Free-Kategorie:
    // OpenRouters Default ist z. B. ein :free-Modell. Ohne Katalogzeile ist
    // ein Template-Modell ein Kandidat, keine stille Routing-Auswahl; erst
    // + Pool oder eine positive Gewichtsangabe erzeugt die Katalogzeile.
    const base = {
      ...model,
      free: Boolean(model.free) || isFreeModelId(model.id),
      pool: false,
      enabled: false,
      stale: false,
      weight: 1,
    }
    const merged = row ? { ...base, ...catalogFields(row) } : base
    merged.enabled = isRoutableModel(merged)
    return merged
  })
  for (const row of rows) {
    if (!seen.has(row.model)) models.push(catalogModel(row))
  }
  return { ...provider, models }
}

// `/api/config` und `/api/providers` fragen fuer jeden Provider und jedes
// Modell dieselbe Capability ab. Ohne Memo sind das bei 55 Templates und 244
// Modellen hunderte SQL-Abfragen pro Request; das hat den 60-s-E2E-Deckel
// gerissen. Der Memo lebt nur im Prozess und wird bei reloadProviders()
// geleert, weil dann Registry, Metadata oder Budget-Overrides neu gelten.
const capabilityMemo = new Map()

function capabilityFor(p, modelId) {
  const key = `${p.id}\0${modelId || ''}`
  if (capabilityMemo.has(key)) return capabilityMemo.get(key)
  const profile = resolveCapability(p, modelId)
  // Ein frischer Provider-Metadata-Snapshot gewinnt gegen das statische Profil;
  // ohne Snapshot bleibt die Auflösung rein und testbar.
  const resolved = cachedCapability(p.id, modelId, profile)
  // Betriebs-Overrides (API/UI) kommen NACH der Aufloesung: sie duerfen ein
  // Template-Limit ersetzen, ohne die Registry zu editieren oder den Cache zu
  // vergiften. allBudgets() liest aus SQLite, reloadProviders() leert nur die
  // Provider-Sicht. Der Memo haelt den fertig angewendeten Wert.
  const value = applyBudgetOverride(resolved, p.id, modelId)
  capabilityMemo.set(key, value)
  return value
}

// Provider per ENV: `FACTORY_PROVIDERS_JSON` (Inline-Array) oder
// `FACTORY_PROVIDERS_FILE` (JSON-Datei innerhalb der Projektwurzel). Templates
// bleiben Defaults; gleiche `id` ueberschreibt den Template-Eintrag feldweise.
// Ungueltige Eintraege werden gewarnt und ignoriert, nicht der ganze Start
// abgebrochen: ein Tippfehler in einer optionalen Quelle darf nichts toeten.
function envProviders(env = effectiveEnv()) {
  const out = []
  const take = (text, source) => {
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch (error) {
      console.warn(`[providers] ${source} ignoriert: ${error.message}`)
      return
    }
    if (!Array.isArray(parsed)) {
      console.warn(`[providers] ${source} ignoriert: Array erwartet`)
      return
    }
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object' || !/^[a-z0-9][a-z0-9_-]{1,31}$/.test(String(entry.id || ''))) {
        console.warn(`[providers] ${source}: Eintrag ohne gueltige id ignoriert`)
        continue
      }
      out.push({ ...entry, __origin: source })
    }
  }
  const inline = String(env.FACTORY_PROVIDERS_JSON || '').trim()
  if (inline) take(inline, 'FACTORY_PROVIDERS_JSON')
  const file = String(env.FACTORY_PROVIDERS_FILE || '').trim()
  if (file) {
    const full = path.resolve(ROOT, file)
    const relative = path.relative(ROOT, full)
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      console.warn(`[providers] FACTORY_PROVIDERS_FILE ausserhalb der Projektwurzel ignoriert: ${file}`)
    } else if (!existsSync(full)) {
      console.warn(`[providers] FACTORY_PROVIDERS_FILE nicht gefunden: ${file}`)
    } else {
      take(readFileSync(full, 'utf8'), `file:${relative.replace(/\\/g, '/')}`)
    }
  }
  return out
}

function mergeEnvProviders(raw, env = effectiveEnv()) {
  const entries = envProviders(env)
  if (!entries.length) return raw
  const byId = new Map(raw.filter((p) => p && typeof p.id === 'string' && p.id).map((p) => [p.id, p]))
  for (const entry of entries) {
    const origin = entry.__origin
    delete entry.__origin
    const existing = byId.get(entry.id)
    if (!existing) {
      if (!/^https?:\/\//i.test(String(entry.baseUrl || ''))) {
        console.warn(`[providers] ${origin}: ${entry.id} braucht eine http(s)-Base-URL`)
        continue
      }
      if (entry.auth !== 'none' && (!Array.isArray(entry.keyEnv) || entry.keyEnv.length === 0)) {
        console.warn(`[providers] ${origin}: ${entry.id} braucht keyEnv (oder auth: none)`)
        continue
      }
    }
    byId.set(entry.id, { ...(existing || {}), ...entry, origin })
  }
  return [...byId.values()]
}

function cleanHeaders(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out = {}
  for (const [name, headerValue] of Object.entries(value)) {
    if (/^[A-Za-z0-9-]+$/.test(name) && typeof headerValue === 'string' && headerValue.length < 200) {
      out[name] = headerValue
    }
  }
  return out
}

// Einmalige Migration fuer Bestandsinstallationen: Die frueher implizite
// Template-Auswahl wird als normale Katalogzeile mit pool=1 materialisiert.
// Danach ist sie abwaehlbar; frische DBs haben den Marker bereits auf 'done'.
function seedLegacyTemplates(templates) {
  const state = all("SELECT value FROM meta WHERE key = 'template_pool_seed'")[0]?.value
  if (state !== 'pending') return
  tx(() => {
    for (const provider of templates) {
      if (provider.retired || !provider.models.length) continue
      const known = new Set(catalogRows(provider.id).map((row) => row.model))
      for (const model of provider.models) {
        if (!known.has(model.id)) upsertCatalogModel(provider.id, { model: model.id, pool: true })
      }
    }
    run("UPDATE meta SET value = 'done' WHERE key = 'template_pool_seed'")
  })
}

function load() {
  if (cache) return cache
  let raw = []
  try {
    raw = JSON.parse(readFileSync(FILE, 'utf8'))
  } catch {
    raw = []
  }
  cache = mergeEnvProviders(raw)
    .filter((p) => p && typeof p.id === 'string' && p.id)
    .map((p) => ({
      id: p.id,
      origin: p.origin === 'template' || !p.origin ? 'template' : p.origin,
      name: p.name || p.id,
      // Eine ungueltige URL ist keine Basis: lieber leer und sichtbar
      // unbrauchbar als spaeter einen Call gegen die falsche Domain.
      baseUrl: /^https?:\/\//i.test(String(p.baseUrl || '')) ? String(p.baseUrl) : '',
      defaultModel: p.defaultModel || '',
      models: Array.isArray(p.models)
        ? p.models.filter((m) => m && m.id).map((m) => ({
            ...m,
            type: ['chat', 'embedding', 'stt'].includes(m.type) ? m.type : 'chat',
            free: Boolean(m.free),
            capabilities: m.capabilities && typeof m.capabilities === 'object' ? m.capabilities : {},
          }))
        : [],
      keyEnv: Array.isArray(p.keyEnv) ? p.keyEnv.filter((name) => /^[A-Z][A-Z0-9_]{0,63}$/.test(name)) : [],
      auth: AUTH_STYLES.has(p.auth) ? p.auth : 'bearer',
      supportsTools: p.supportsTools !== false,
      free: Boolean(p.free),
      maxTokens: Number(p.maxTokens) || 8192,
      contextWindow: Number(p.contextWindow) || 32768,
      rpmLimit: Number(p.rpmLimit) || 0,
      capabilities: p.capabilities && typeof p.capabilities === 'object' ? p.capabilities : {},
      docs: p.docs || '',
      notes: p.notes || '',
      retired: Boolean(p.retired),
      allowAnyModel: Boolean(p.allowAnyModel),
      headers: cleanHeaders(p.headers),
    }))
  // Vor dem Overlay festhalten, was wirklich im Template steht: diese IDs
  // bleiben als Template-Modelle erkennbar (Free-Kategorie, Stale-Schutz);
  // Pool und Entfernen laufen fuer alle ueber denselben Katalog.
  templateIds = new Map(cache.map((p) => [p.id, new Set(p.models.map((m) => m.id))]))
  seedLegacyTemplates(cache)
  cache = cache.map(applyCatalog)
  return cache
}

// Die UI schreibt den Pool; danach muss die Allowlist neu gelesen werden.
export function reloadProviders() {
  cache = null
  capabilityMemo.clear()
  return providers()
}

// Nach einem Capability-Snapshot/Refresh muss der Memo fallen, auch wenn die
// Registry selbst unveraendert bleibt. Der Server ruft das nach den
// Capability-Routen; saveProviderBudget() erledigt es ueber reloadProviders().
export function clearCapabilityMemo() {
  capabilityMemo.clear()
}

export function isTemplateModel(providerId, modelId) {
  load()
  return Boolean(templateIds.get(providerId)?.has(modelId))
}

export function templateModelIds(providerId) {
  load()
  return [...(templateIds.get(providerId) || [])]
}

export const providers = () => load()

export function getProvider(id) {
  return providers().find((p) => p.id === id) || null
}

export function activeProviderId() {
  const wanted = effectiveEnv().FACTORY_PROVIDER
  const candidate = getProvider(wanted)
  return candidate && !candidate.retired ? wanted : 'nvidia'
}

export function activeProvider() {
  return getProvider(activeProviderId()) || providers()[0]
}

// Alle Key-Namen, die die UI anbieten/testen darf (Provider plus Legacy).
export function allKeyNames() {
  return [...new Set([...ENV_NAMES, ...providers().flatMap((p) => p.keyEnv)])]
}

export function normalizeBaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '')
}

// Eine Quelle fuer Pool, Status und Anzeige: Key-Namen plus NVIDIAs Altdatei.
// Werte bleiben hier; nach aussen geht nur die Anzahl bzw. der Name.
export function providerKeys(p, env = effectiveEnv()) {
  if (!p) return []
  if (p.auth === 'none') return ['']
  const out = []
  for (const name of p.keyEnv) {
    const value = Object.prototype.hasOwnProperty.call(env, name) ? env[name] : resolveEnv(name).value
    out.push(...keyParts(value, 9))
  }
  if (p.id === 'nvidia' && env.AGENT_KEYS_FILE) {
    const full = path.resolve(ROOT, env.AGENT_KEYS_FILE)
    if (full.startsWith(ROOT) && existsSync(full)) {
      for (const line of readFileSync(full, 'utf8').split(/\r?\n/)) {
        const key = line.trim()
        if (key.startsWith('nvapi') || key.startsWith('sk-')) out.push(key)
      }
    }
  }
  return [...new Set(out)].slice(0, 32)
}

// Ein Provider ist ein Routing-Kandidat, wenn er nicht ausgemustert ist und
// entweder ohne Key auskommt (lokale Endpunkte) oder mindestens einen Key im
// Pool hat. `auth: none` ist eine gueltige Auth-Art, keine Unbrauchbarkeit:
// eine Regel fuer Discovery und Ausfuehrung, nicht zwei Meinungen.
export function routableProvider(provider) {
  if (!provider || provider.retired) return false
  if (provider.auth === 'none') return true
  return providerKeys(provider).length > 0
}

export function providerStatus() {
  return providers().map((p) => {
    const keys = p.keyEnv.map((name) => {
      const resolved = resolveEnv(name)
      const count = keyParts(resolved.value).length
      return { name, set: resolved.set, source: resolved.source, count }
    })
    const present = keys.filter((k) => k.set)
    const pool = providerKeys(p)
    const fileKeys = p.id === 'nvidia' && p.auth !== 'none' ? Math.max(0, pool.length - [...new Set(present.flatMap((key) => {
      const resolved = resolveEnv(key.name)
      return keyParts(resolved.value, 9)
    }))].length) : 0
    const sources = [...new Set(present.map((k) => k.source).filter(Boolean))]
    if (fileKeys > 0) sources.push('file')
    const availability = p.retired ? 'retired' : p.auth === 'none' ? 'keyless' : pool.filter(Boolean).length ? 'key' : 'missing'
    const defaultCapability = capabilityFor(p, p.defaultModel || p.models[0]?.id || '')
    return {
      id: p.id,
      origin: p.origin,
      name: p.name,
      free: p.free,
      retired: p.retired,
      auth: p.auth,
      docs: p.docs,
      notes: p.notes,
      baseUrl: normalizeBaseUrl(p.baseUrl),
      defaultModel: p.defaultModel,
      models: p.models.map((model) => ({
        ...model,
        capability: capabilityFor(p, model.id),
      })),
      capability: defaultCapability,
      // Legacy-Felder bleiben fuer bestehende UI-Aufrufer da, zeigen aber den
      // aufgeloesten Default statt einen zweiten, widerspruechlichen Wert.
      contextWindow: defaultCapability.contextWindow,
      rpmLimit: defaultCapability.rpmLimit ?? (p.rpmLimit || 0),
      supportsTools: p.supportsTools,
      maxTokens: defaultCapability.maxOutputTokens,
      keyEnv: p.keyEnv,
      keys,
      available: !p.retired && (p.auth === 'none' || pool.filter(Boolean).length > 0),
      availability,
      keyCount: p.auth === 'none' ? 0 : pool.length,
      fileKeys,
      source: sources.join('+') || null,
      sources,
    }
  })
}

export function modelIsValid(provider, id) {
  if (!provider || provider.retired) return false
  if (!id) return false
  if (provider.allowAnyModel || !provider.models.length) return true
  return provider.models.some((model) => model.id === id)
}

export function providerModel(provider, wanted, env = effectiveEnv(), allowGlobalBase = true) {
  const p = provider || activeProvider()
  const models = p.models.length ? p.models : []
  const fallback = p.defaultModel || models[0]?.id || ''
  const scopedModel = env[`${p.id.toUpperCase().replace(/-/g, '_')}_MODEL`]
  const requested = String(wanted || env.FACTORY_MODEL || scopedModel || fallback || '')
  const valid = modelIsValid(p, requested)
  const id = valid ? requested : fallback
  const record = models.find((model) => model.id === id) || null
  const capability = capabilityFor(p, id)
  // Docker: lokale Provider brauchen host.docker.internal statt Container-Loopback.
  const scopedBase = env[`${p.id.toUpperCase().replace(/-/g, '_')}_BASE_URL`]
  const globalBase = allowGlobalBase ? env.FACTORY_BASE_URL : ''
  return {
    id,
    requested,
    valid,
    provider: p.id,
    providerName: p.name,
    baseUrl: normalizeBaseUrl(globalBase || scopedBase || p.baseUrl),
    // contextWindow/maxTokens bleiben als Legacy-Felder erhalten; die
    // Registry-Werte sind die aufgeloeste, konservative Wahrheit.
    contextWindow: capability.contextWindow,
    maxInputTokens: capability.maxInputTokens,
    maxOutputTokens: capability.maxOutputTokens,
    outputReservation: capability.outputReservation,
    rpmLimit: capability.rpmLimit ?? (p.rpmLimit || 0),
    auth: p.auth,
    supportsTools: p.supportsTools,
    maxTokens: capability.maxOutputTokens,
    capability,
    free: p.free,
    // Modell-Ebene, nicht Provider-Tier: nur so kann der Router ein :free-Modell
    // in einem kostenpflichtigen Provider bevorzugen.
    modelFree: Boolean(record?.free),
    priceIn: record?.priceIn ?? null,
    priceOut: record?.priceOut ?? null,
    weight: Number(record?.weight ?? 1),
    pool: record ? record.pool === true : false,
    stale: record?.stale === true,
    enabled: record ? isRoutableModel(record) : false,
    catalogSource: record?.catalogSource || 'template',
    retired: p.retired,
    docs: p.docs,
    headers: { ...p.headers },
  }
}

// Header fuer LLM-Aufrufe und Key-Test. Der Wert bleibt in diesem Prozess.
export function authHeaders(auth, value, extra = {}) {
  const headers = { ...extra }
  if (auth === 'bearer') headers.Authorization = `Bearer ${value}`
  else if (auth === 'x-api-key') headers['x-api-key'] = value
  return headers
}
