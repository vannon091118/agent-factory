// Smart-Routing: Schluessel mit RPM-Gedaechtnis, Cooldown und gelernter Grenze.
// Kein Key-Wert verlaesst diesen Prozess: nach aussen geht nur provider#key#n.
// Jeder Provider hat seinen eigenen Pool; ein laufender Job bleibt auf seinem Pool.
import { all, run, tx } from './db.mjs'
import { nowIso } from './store.mjs'
import { routeRegret, contractRejectRate, contextLossRate } from './metrics.mjs'
import { parseDigestEvents } from './session-repo.mjs'
import { escalationLevel } from './weighting.mjs'
import { effectiveEnv, resolveEnv } from './env.mjs'
import { activeProvider, activeProviderId, getProvider, providerKeys, providerModel } from './providers.mjs'
import { firstKey } from './keys.mjs'
import { contextFitsCapability } from './model-capabilities.mjs'

// Das RPM-Fenster ist eine gleitende Minute. Der Wert ist fuer Tests
// uebersteuerbar, weil ein Beweis sonst 60 s dauern muesste; im Betrieb bleibt
// er bei 60000. Eine Wartezeit, die nicht aus diesem Fenster kommt, ist geraten.
//
// Der Schalter darf das Fenster nur verkuerzen, wenn der Prozess als Test laeuft:
// eine falsch gesetzte Env im Betrieb wuerde die Provider-Limits real verletzen
// (zu viele Aufrufe -> 429). Deshalb keine stille Uebernahme, sondern 60 s plus
// laute Warnung. Kein Throw: ein laufender Daemon darf nicht an einem Tippfehler
// in der Env sterben.
const DEFAULT_WINDOW_MS = 60000

function testMode(env = process.env) {
  return env.FACTORY_TEST_MODE === '1' || env.NODE_ENV === 'test'
}

export function resolveWindowMs(env = process.env) {
  const raw = Number(env.FACTORY_RPM_WINDOW_MS)
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_WINDOW_MS
  if (!testMode(env) && raw < DEFAULT_WINDOW_MS) {
    console.error(`[routing] FACTORY_RPM_WINDOW_MS=${raw} ignoriert: Testmodus fehlt (FACTORY_TEST_MODE=1), RPM-Fenster bleibt ${DEFAULT_WINDOW_MS} ms`)
    return DEFAULT_WINDOW_MS
  }
  return Math.max(1000, raw)
}

const WINDOW_MS = resolveWindowMs()

export const rpmWindowMs = () => WINDOW_MS
const pools = new Map()

export function loadKeys(env = effectiveEnv(), providerId = activeProviderId()) {
  const provider = getProvider(providerId) || activeProvider()
  // Kein Provider-Pool-Mix: ein Groq-Job darf keinen NVIDIA-Key sehen.
  return providerKeys(provider, env)
}

function poolFor(providerId = activeProviderId()) {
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

const fresh = (limit) => ({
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

function memory(limit, providerId) {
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
const PERSIST_DELAY_MS = 400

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

function persist(id, entry, immediate = false) {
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

function prune(entry) {
  const cutoff = Date.now() - WINDOW_MS
  entry.rpm = entry.rpm.filter((t) => t > cutoff)
}

// Wann ist dieser Schluessel wieder frei? `busy: true` allein hilft dem Aufrufer
// nicht: nach 5 s ist derselbe Slot in einem 60-s-Fenster immer noch belegt, und
// der Job stirbt mit Exit 3, obwohl der Key nach 12 s freigegeben wird.
function keyFreeAt(state, cap, now) {
  if ((state.inflight || 0) > 0 && state.rpm.length < cap) {
    // Laufender Aufruf belegt den Slot; er endet oder laeuft in den Timeout.
    return now + 1000
  }
  if (state.rpm.length < cap) return now
  const sorted = state.rpm.slice().sort((a, b) => a - b)
  const overflow = Math.max(1, state.rpm.length - cap + 1)
  const oldest = sorted[Math.min(overflow, sorted.length) - 1]
  return (oldest || now) + WINDOW_MS
}

// Bei vollgelaufenem TPM-Limit zaehlt nicht der aelteste Call, sondern der
// aelteste Token-Block, nach dessen Ablauf wieder Platz ist.
function tpmFreeAt(states, tpmLimit, now) {
  const tokens = states
    .flatMap((state) => state.tokens || [])
    .sort((a, b) => a.at - b.at)
  let used = tokens.reduce((sum, token) => sum + token.n, 0)
  for (const token of tokens) {
    if (used < tpmLimit) return now
    used -= token.n
    if (used < tpmLimit) return token.at + WINDOW_MS
  }
  return now + WINDOW_MS
}

// Keine Wartezeit ohne Grenze: mindestens ein kurzer Versatz (kein Busy-Loop),
// hoechstens ein volles Fenster (laenger kann kein Slot frei werden).
function waitFrom(freeAt, now) {
  return Math.max(250, Math.min(WINDOW_MS, freeAt - now))
}

// Die drei P0-Kennzahlen gehoeren in die Routing-Antwort, nicht nur in einen
// CLI-Report, den niemand startet. Gerechnet wird mit denselben Funktionen wie
// `report-weights`, nur ueber ein kleineres Fenster und gecacht: die UI fragt
// alle paar Sekunden, drei Tabellen-Scans pro Refresh waeren Verschwendung.
const METRIC_WINDOW = 200
const METRIC_CACHE_MS = 3000
let metricCache = { at: 0, value: null }

function metricBox(metric, value, samples) {
  // `Number(null)` ist 0 — und 0 liegt unter jeder Schwelle, also kaeme ohne
  // diesen Zweig Level `ok` fuer eine Messung, die nie stattfand. Kein Wert,
  // kein Urteil: `unknown`.
  const number = value === null || value === undefined ? NaN : Number(value)
  const valid = Number.isFinite(number)
  return {
    value: valid ? number : null,
    level: valid ? escalationLevel(metric, number) : 'unknown',
    samples,
  }
}

function computeRoutingMetrics() {
  const regretRows = all("SELECT data FROM events WHERE type = 'routing.model' ORDER BY seq DESC LIMIT ?", METRIC_WINDOW)
  const regrets = regretRows
    .map((row) => { try { return JSON.parse(row.data) } catch { return null } })
    .filter(Boolean)
    .map((event) => routeRegret({
      chosen: event.score ?? event.chosen,
      alternatives: Array.isArray(event.alternatives)
        ? event.alternatives.map((entry) => (typeof entry === 'number' ? entry : entry?.score))
        : [],
    }))
    .filter((value) => value !== null)
  const regretAvg = regrets.length
    ? Number((regrets.reduce((sum, value) => sum + value, 0) / regrets.length).toFixed(4))
    : null

  // Der Nenner sind entschiedene Jobs. `queued`/`running` haben nichts
  // geliefert und wuerden die Ablehnungsquote kuenstlich druecken; `job-ledger`
  // und `report-weights` zaehlen dieselbe terminale Menge, damit UI und Report
  // nicht zwei verschiedene Zahlen fuer dieselbe Frage zeigen.
  const TERMINAL_JOB_STATES = ['complete', 'complete_with_errors', 'blocked', 'failed', 'cancelled', 'invalid_contract', 'retired']
  const terminalMarks = TERMINAL_JOB_STATES.map(() => '?').join(', ')
  const jobs = all(
    `SELECT status, exit, error FROM jobs WHERE state IN (${terminalMarks}) ORDER BY created_at DESC LIMIT ?`,
    ...TERMINAL_JOB_STATES,
    METRIC_WINDOW,
  )
  const digests = parseDigestEvents(all("SELECT data FROM events WHERE type = 'session.digest' ORDER BY seq DESC LIMIT ?", METRIC_WINDOW))

  return {
    window: { limit: METRIC_WINDOW, jobs: jobs.length, routingEvents: regrets.length, digests: digests.length },
    routeRegret: metricBox('routeRegret', regretAvg, regrets.length),
    contractRejectRate: metricBox('contractRejectRate', contractRejectRate(jobs), jobs.length),
    contextLossRate: metricBox('contextLossRate', contextLossRate(digests), digests.length),
  }
}

// Kein Wert ohne Stichprobe: ohne Datenbasis bleibt `value` null und `level`
// `unknown`. 0.0 waere hier eine Luege ueber eine Messung, die nie stattfand.
export function routingMetrics() {
  if (metricCache.value && Date.now() - metricCache.at < METRIC_CACHE_MS) return metricCache.value
  const value = computeRoutingMetrics()
  metricCache = { at: Date.now(), value }
  return value
}

export async function routingSnapshot(providerId = activeProviderId()) {
  const m = memory(Number(effectiveEnv().FACTORY_RPM_LIMIT || 40), providerId)
  const keys = poolFor(providerId).map((_, i) => {
    const s = m.keys[keyId(providerId, i)] || fresh(40)
    prune(s)
    const cutoff = Date.now() - WINDOW_MS
    s.tokens = (s.tokens || []).filter((t) => t.at > cutoff)
    return {
      key: keyId(providerId, i),
      provider: providerId,
      rpm: s.rpm.length,
      tpm: s.tokens.reduce((n, t) => n + t.n, 0),
      inflight: s.inflight || 0,
      learnedLimit: s.learnedLimit,
      cooldownMs: Math.max(0, s.cooldownUntil - Date.now()),
      latency: Math.round(s.latency),
      ok: s.ok,
      err: s.err,
    }
  })
  return { provider: providerId, keys, metrics: routingMetrics() }
}

export function rpmLimitFor(providerId = activeProviderId(), fallback = 40) {
  // Ein expliziter Betreiber-/Test-Deckel schlaegt die Capability. Sonst waere
  // FACTORY_RPM_LIMIT nur ein Vorschlag, den eine gecachte 40er-Grenze ignoriert.
  const override = Number(process.env.FACTORY_RPM_LIMIT || 0)
  if (override > 0) return override
  const provider = getProvider(providerId)
  // Die aufgeloeste Capability kommt aus der Registry, nicht aus einem
  // zufaellig am Roh-Provider haengenden Feld. So wirkt auch ein per
  // /models aktualisiertes RPM-Limit im Routing.
  const capability = provider ? providerModel(provider, provider.defaultModel || provider.models[0]?.id || '').capability : null
  // Ein unbekanntes RPM ist kein Unlimited-Limit. Der explizite Fallback
  // bleibt ein Sicherheitsdeckel, kein behaupteter Provider-Wert.
  const capabilityLimit = Number(capability?.rpmLimit || 0)
  const configured = capabilityLimit > 0 ? capabilityLimit : Number(provider?.rpmLimit || 0)
  return Math.max(1, Math.min(Number(fallback) || 40, configured > 0 ? configured : Number(fallback) || 40))
}

// Freie Slots je Provider. Die Route waehlt nicht nur nach Key-Anzahl, sondern
// nach tatsaechlich freiem RPM-Fenster; laufende Aufrufe blockieren ihren Slot
// bereits, bevor der HTTP-Call startet.
export function providerCapacity(providerId = activeProviderId(), limit = 40) {
  const keys = poolFor(providerId)
  const provider = getProvider(providerId)
  const capability = provider ? providerModel(provider, provider.defaultModel || provider.models[0]?.id || '').capability : {}
  const tpmLimit = Number(capability.tpmLimit) || 0
  if (!keys.length) {
    return {
      provider: providerId,
      keyCount: 0,
      freeSlots: 0,
      inUse: 0,
      cooldown: 0,
      utilization: 1,
      tpmLimit,
      tpmUsed: 0,
      tpmSaturated: false,
      inflightLimit: Number(capability.inflightLimit) || 0,
    }
  }
  const m = memory(limit, providerId)
  const now = Date.now()
  const tokenCutoff = now - WINDOW_MS
  let freeSlots = 0
  let inUse = 0
  let cooldown = 0
  let tpmUsed = 0
  for (let i = 0; i < keys.length; i++) {
    const s = m.keys[keyId(providerId, i)]
    prune(s)
    s.tokens = (s.tokens || []).filter((token) => token.at > tokenCutoff)
    tpmUsed += s.tokens.reduce((sum, token) => sum + token.n, 0)
    const cap = Math.max(1, Math.min(limit, s.learnedLimit || limit))
    const used = s.rpm.length + (s.inflight || 0)
    inUse += used
    freeSlots += Math.max(0, cap - used)
    if (s.cooldownUntil > now) cooldown += 1
  }
  const total = keys.length * Math.max(1, limit)
  return {
    provider: providerId,
    keyCount: keys.length,
    freeSlots,
    inUse,
    cooldown,
    utilization: total ? Math.min(1, inUse / total) : 1,
    tpmLimit,
    tpmUsed,
    tpmSaturated: tpmLimit > 0 && tpmUsed >= tpmLimit,
    inflightLimit: Number(capability.inflightLimit) || 0,
  }
}

export async function pickKey(limit, providerId = activeProviderId()) {
  const keys = poolFor(providerId)
  if (!keys.length) {
    throw Object.assign(new Error('keine Schluessel konfiguriert'), { code: 'no_key' })
  }
  const m = memory(limit, providerId)
  const now = Date.now()
  const provider = getProvider(providerId)
  const capability = provider ? providerModel(provider, provider.defaultModel || provider.models[0]?.id || '').capability : {}
  const tpmLimit = Number(capability.tpmLimit) || 0
  const inflightLimit = Number(capability.inflightLimit) || 0
  const tokenCutoff = now - WINDOW_MS
  const tpmUsed = keys.reduce((sum, _, index) => {
    const state = m.keys[keyId(providerId, index)]
    state.tokens = (state.tokens || []).filter((token) => token.at > tokenCutoff)
    return sum + state.tokens.reduce((n, token) => n + token.n, 0)
  }, 0)
  // Ein bekanntes TPM-Limit ist eine echte Kapazitaetsgrenze, kein Dashboard-
  // Wert. Sobald das beobachtete Fenster voll ist, wird kein weiterer Call
  // gestartet; der naechste Versuch wartet auf das gleitende Minutenfenster.
  if (tpmLimit > 0 && tpmUsed >= tpmLimit) {
    const stateList = keys.map((_, index) => m.keys[keyId(providerId, index)])
    const waitMs = waitFrom(tpmFreeAt(stateList, tpmLimit, now), now)
    throw Object.assign(new Error(`TPM-Limit erreicht (${tpmUsed}/${tpmLimit})`), { code: 'keys_busy', waitMs })
  }
  const candidates = []
  for (let i = 0; i < keys.length; i++) {
    const s = m.keys[keyId(providerId, i)]
    prune(s)
    const cap = Math.max(1, Math.min(limit, s.learnedLimit || limit))
    if (s.cooldownUntil > now) continue
    if (inflightLimit > 0 && (s.inflight || 0) >= inflightLimit) continue
    // Inflight zaehlt mit: sonst greifen drei parallele Jobs alle auf denselben
    // letzten freien Slot und laufen in eine vermeidbare 429-Kaskade.
    if (s.rpm.length + (s.inflight || 0) >= cap) continue
    candidates.push({ index: i, rpm: s.rpm.length, latency: s.latency })
  }
  if (!candidates.length) {
    const capFor = (state) => Math.max(1, Math.min(limit, state.learnedLimit || limit))
    const freeAt = keys.reduce((earliest, _, index) => {
      const state = m.keys[keyId(providerId, index)]
      const cooldownAt = state.cooldownUntil > now ? state.cooldownUntil : keyFreeAt(state, capFor(state), now)
      return Math.min(earliest, cooldownAt)
    }, Number.POSITIVE_INFINITY)
    const waitMs = waitFrom(freeAt, now)
    const detail = keys.map((_, index) => {
      const state = m.keys[keyId(providerId, index)]
      return `${keyId(providerId, index)}=rpm:${state.rpm.length},inflight:${state.inflight || 0},cap:${capFor(state)},cool:${Math.max(0, state.cooldownUntil - now)}`
    }).join(' ') + (tpmLimit > 0 ? ` tpm:${tpmUsed}/${tpmLimit}` : '') + ` freiIn:${waitMs}`
    throw Object.assign(new Error(`alle Schluessel gesperrt (${detail})`), { code: 'keys_busy', waitMs })
  }
  candidates.sort((a, b) => a.rpm - b.rpm || a.latency - b.latency)
  const chosen = candidates[0].index
  m.keys[keyId(providerId, chosen)].inflight = (m.keys[keyId(providerId, chosen)].inflight || 0) + 1
  return chosen
}

export async function observe(providerId, index, { status, ms, limit, tokens }) {
  const m = memory(limit, providerId)
  const s = m.keys[keyId(providerId, index)]
  if (!s) return
  const now = Date.now()
  s.rpm.push(now)
  s.inflight = Math.max(0, (s.inflight || 0) - 1)
  if (tokens > 0) {
    s.tokens = [...(s.tokens || []).filter((t) => t.at > now - WINDOW_MS), { at: now, n: tokens }]
  }
  prune(s)
  if (status === 429) {
    s.err += 1
    // Gelernte Grenze: bei 429 liegt das echte Limit niedriger als angenommen.
    s.learnedLimit = Math.max(1, Math.min(s.learnedLimit, s.rpm.length))
    s.cooldownUntil = now + 3000
  } else if (status >= 200 && status < 300) {
    s.ok += 1
    s.latency = s.latency * 0.7 + Math.max(50, ms) * 0.3
    // Probe nach oben: wenn es bei der bisherigen Grenze noch erfolgreich war, eine Stufe mehr.
    if (s.rpm.length >= s.learnedLimit) s.learnedLimit += 1
  } else {
    s.err += 1
    s.cooldownUntil = now + 1500
  }
  persist(keyId(providerId, index), s, status === 429)
}

export function modelConfig(wanted, providerId) {
  const provider = getProvider(providerId) || activeProvider()
  // Der globale FACTORY_BASE_URL-Override gilt nur fuer den aktiven Provider.
  // Sonst koennte ein Custom-Ziel den Key eines per Spread gewaehlten Providers
  // an die falsche Base-URL schicken.
  const allowGlobalBase = String(providerId || activeProviderId()) === String(activeProviderId())
  return providerModel(provider, wanted || undefined, undefined, allowGlobalBase)
}

export function contextFits(model, bytes) {
  // Die Registry liefert bereits das konservative Input-Budget (Context minus
  // Output-Reservierung) und die Byte-pro-Token-Schaetzung. Alte Aufrufer mit
  // einem nackten Modellobjekt bleiben auf dem bisherigen 4-Byte-Fallback.
  const capability = model?.capability
  if (capability) return contextFitsCapability(capability, bytes)
  return Number(bytes) <= Number(model?.contextWindow || 0) * 4
}
