// Provider-Templates: eine Quelle fuer UI, Router, Key-Test und Doku.
// Werte werden nie nach aussen gegeben; nur Quelle und Anzahl.
import path from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { ROOT } from './store.mjs'
import { effectiveEnv, resolveEnv, ENV_NAMES } from './env.mjs'
import { keyParts } from './keys.mjs'
import { resolveCapability } from './model-capabilities.mjs'
import { cachedCapability } from './capability-cache.mjs'

const FILE = path.join(ROOT, 'factory', 'providers', 'index.json')
const AUTH_STYLES = new Set(['bearer', 'x-api-key', 'none'])
let cache = null

function capabilityFor(p, modelId) {
  const profile = resolveCapability(p, modelId)
  // Ein frischer Provider-Metadata-Snapshot gewinnt gegen das statische Profil;
  // ohne Snapshot bleibt die Auflösung rein und testbar.
  return cachedCapability(p.id, modelId, profile)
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

function load() {
  if (cache) return cache
  let raw = []
  try {
    raw = JSON.parse(readFileSync(FILE, 'utf8'))
  } catch {
    raw = []
  }
  cache = raw
    .filter((p) => p && typeof p.id === 'string' && p.id)
    .map((p) => ({
      id: p.id,
      name: p.name || p.id,
      baseUrl: p.baseUrl || '',
      defaultModel: p.defaultModel || '',
      models: Array.isArray(p.models)
        ? p.models.filter((m) => m && m.id).map((m) => ({
            ...m,
            capabilities: m.capabilities && typeof m.capabilities === 'object' ? m.capabilities : {},
          }))
        : [],
      keyEnv: Array.isArray(p.keyEnv) ? p.keyEnv.filter(Boolean) : [],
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
  return cache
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
