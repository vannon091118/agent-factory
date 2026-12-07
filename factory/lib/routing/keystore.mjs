// Schluessel-Pools und ihr persistierter Zustand. Der Zustand lebt GENAU EINMAL
// hier; der Router liest ihn ueber diese Funktionen. Kein Rueckimport: dieses
// Modul kennt den Router nicht, es kennt nur Provider, Env und DB.
import { all, get, run, tx } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { effectiveEnv, resolveEnv } from '../env.mjs'
import { activeProvider, activeProviderId, getProvider, providerKeys } from '../providers.mjs'
import { firstKey } from '../keys.mjs'

const pools = new Map()

export function loadKeys(env = effectiveEnv(), providerId = activeProviderId()) {
  const provider = getProvider(providerId) || activeProvider()
  // Kein Provider-Pool-Mix: ein Groq-Job darf keinen NVIDIA-Key sehen.
  return providerKeys(provider, env)
}

export function poolFor(providerId = activeProviderId()) {
  if (!pools.has(providerId)) pools.set(providerId, loadKeys(effectiveEnv(), providerId))
  return pools.get(providerId)
}

export const keyId = (providerId, index) => `${providerId}#key#${index}`

export function keyCount(providerId = activeProviderId()) {
  return poolFor(providerId).length
}

export function keyValueFor(providerId, index) {
  return poolFor(providerId)[index] || ''
}

// Die UI schreibt ins Overlay; danach muessen alle Pools neu gelesen werden.
// Die Arrays werden nicht ersetzt, damit laufende Aufrufer keinen alten Stand halten.
export function reloadKeys(providerId) {
  if (providerId) pools.delete(providerId)
  else pools.clear()
  return keyCount(activeProviderId())
}

// Nur serverseitig fuer den Key-Test. Wird nie in einer Antwort ausgegeben.
export function keyValue(name) {
  const resolved = resolveEnv(name)
  if (!resolved.set) return null
  return firstKey(resolved.value)
}

// Free-Tier-Verbrauch: eigener Speicher, eigener Tabellenbereich. Der Scope
// `*` sammelt das Konto-Limit (providerweit), jeder Modell-Scope sein
// Stundenfenster. Wird sofort geschrieben: ein Neustart darf die Tagesquote
// nicht vergessen.
const usage = new Map()

export function usageFor(providerId, modelId = '*') {
  const scope = `${providerId}:${modelId}`
  if (!usage.has(scope)) {
    const row = get('SELECT * FROM routing_usage WHERE scope = ?', scope)
    let hour = []
    try { hour = JSON.parse(row?.hour || '[]') } catch {}
    usage.set(scope, {
      scope,
      hour: Array.isArray(hour) ? hour.filter((ts) => Number.isFinite(ts)) : [],
      day: row?.day || '',
      dayCalls: Number(row?.day_calls) || 0,
      dayTokens: Number(row?.day_tokens) || 0,
    })
  }
  return usage.get(scope)
}

function bump(providerId, modelId, tokens, at) {
  const state = usageFor(providerId, modelId)
  state.hour = state.hour.filter((ts) => ts > at - 3600000)
  state.hour.push(at)
  const day = new Date(at).toISOString().slice(0, 10)
  if (state.day !== day) {
    state.day = day
    state.dayCalls = 0
    state.dayTokens = 0
  }
  state.dayCalls += 1
  if (tokens > 0) state.dayTokens += tokens
  run(
    `INSERT INTO routing_usage(scope, hour, day, day_calls, day_tokens, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(scope) DO UPDATE SET hour = excluded.hour, day = excluded.day,
       day_calls = excluded.day_calls, day_tokens = excluded.day_tokens, updated_at = excluded.updated_at`,
    state.scope,
    JSON.stringify(state.hour),
    state.day,
    state.dayCalls,
    state.dayTokens,
    nowIso(),
  )
}

// Jeder Call zaehlt fuer sein Modell UND fuer das Provider-Konto. Zwei Scopes,
// zwei Wahrheiten: das Modelllimit ist stuendlich, das Konto-Limit taeglich.
export function recordUsage(providerId, modelId, { tokens = 0, at = Date.now() } = {}) {
  if (!modelId) return
  bump(providerId, modelId, tokens, at)
  if (modelId !== '*') bump(providerId, '*', tokens, at)
}

export const fresh = (limit) => ({
  rpm: [],
  tokens: [],
  inflight: 0,
  cooldownUntil: 0,
  latency: 900,
  ok: 0,
  err: 0,
  learnedLimit: limit,
})

let cache = null

export function memory(limit, providerId) {
  if (!cache) {
    cache = { keys: {} }
    for (const row of all('SELECT key_id, state FROM routing')) {
      try {
        cache.keys[row.key_id] = JSON.parse(row.state)
      } catch {}
    }
    // Inflight ist prozessgebunden: nach einem Neustart ist nichts mehr unterwegs.
    for (const entry of Object.values(cache.keys)) entry.inflight = 0
  }
  const keys = poolFor(providerId)
  for (let i = 0; i < keys.length; i++) {
    const id = keyId(providerId, i)
    if (!cache.keys[id]) cache.keys[id] = fresh(limit)
    const entry = cache.keys[id]
    if (!Array.isArray(entry.tokens)) entry.tokens = []
    if (!Number.isFinite(entry.inflight)) entry.inflight = 0
    if (!Number.isFinite(entry.learnedLimit) || entry.learnedLimit <= 0) entry.learnedLimit = limit
  }
  return cache
}

const persistPending = new Map()
const persistWritten = new Map()
export const PERSIST_DELAY_MS = 400

function persistedState(entry) {
  // Inflight ist Prozesszustand: eine persistierte Zahl wuerde nach einem
  // Neustart Slots blockieren, die niemand mehr haelt.
  return JSON.stringify({ ...entry, inflight: 0, rpm: entry.rpm, tokens: entry.tokens })
}

function writeState(id, json) {
  tx(() => {
    run(
      `INSERT INTO routing(key_id, state, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`,
      id,
      json,
      nowIso(),
    )
  })
}

// Vor dem DB-Close aufrufen: ein offener 400ms-Timer soll keinen Zustand
// verlieren, den niemand mehr nachschreiben kann.
export function flushRouting() {
  for (const id of [...persistPending.keys()]) flushPersist(id)
}

function flushPersist(id) {
  const pending = persistPending.get(id)
  if (!pending) return
  persistPending.delete(id)
  if (pending.timer) clearTimeout(pending.timer)
  const json = persistedState(pending.entry)
  if (persistWritten.get(id) === json) return
  try {
    writeState(id, json)
    persistWritten.set(id, json)
  } catch {
    // Ein fehlgeschlagener Zwischenstand darf den Turn nicht toeten; der
    // naechste Observe-Versuch schreibt denselben Key erneut.
    persistPending.set(id, { entry: pending.entry, timer: null })
  }
}

export function persist(id, entry, immediate = false) {
  const json = persistedState(entry)
  if (persistWritten.get(id) === json && !persistPending.has(id)) return
  const pending = persistPending.get(id) || { entry, timer: null }
  pending.entry = entry
  persistPending.set(id, pending)
  if (immediate) {
    flushPersist(id)
    return
  }
  if (!pending.timer) {
    pending.timer = setTimeout(() => flushPersist(id), PERSIST_DELAY_MS)
    // Ein offener Timer ist kein Grund, den Prozess am Leben zu halten.
    pending.timer.unref?.()
  }
}
