// Smart-Routing: Schluessel mit RPM-Gedaechtnis, Cooldown und gelernter Grenze.
// Kein Key-Wert verlaesst diesen Prozess: nach aussen geht nur provider#key#n.
// Jeder Provider hat seinen eigenen Pool; ein laufender Job bleibt auf seinem Pool.
import { isVisionModel } from './model-capabilities.mjs'
import { activeProvider, activeProviderId, getProvider, providerModel, providers } from './providers.mjs'
import { contextFitsCapability } from './model-capabilities.mjs'
import { fresh, keyId, memory, persist, poolFor } from './routing/keystore.mjs'
import { routingMetrics } from './routing/metrics.mjs'
import { config } from './store.mjs'
import { isProduction } from '../shared/runtime-mode.mjs'

// Pool-Zustand, Key-Lesen und die P0-Metriken liegen in eigenen Modulen.
// Diese Re-Exporte halten die oeffentliche Flaeche des Routers unveraendert.
export { flushRouting, keyCount, keyId, keyValue, keyValueFor, loadKeys, reloadKeys } from './routing/keystore.mjs'
export { routingMetrics } from './routing/metrics.mjs'

// Das RPM-Fenster ist eine gleitende Minute. Der Wert ist fuer Tests
// uebersteuerbar, weil ein Beweis sonst 60 s dauern muesste; im Betrieb bleibt
// er bei 60000. Eine Wartezeit, die nicht aus diesem Fenster kommt, ist geraten.
// Der Schalter darf das Fenster nur verkuerzen, wenn der Prozess als Test laeuft:
// eine falsch gesetzte Env im Betrieb wuerde die Provider-Limits real verletzen
// (zu viele Aufrufe -> 429). Deshalb keine stille Uebernahme, sondern 60 s plus
// laute Warnung. Produktion schaltet den Testhaken ab; kein Throw, weil ein
// laufender Daemon nicht an einem Tippfehler in der Env sterben darf.
const DEFAULT_WINDOW_MS = 60000

function testMode(env = process.env) {
  return !isProduction && (env.FACTORY_TEST_MODE === '1' || env.NODE_ENV === 'test')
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

export async function routingSnapshot(providerId = activeProviderId()) {
  const m = memory(rpmLimitFor(providerId, 40), providerId)
  const keys = poolFor(providerId).map((_, i) => {
    const s = m.keys[keyId(providerId, i)] || fresh(rpmLimitFor(providerId, 40))
    prune(s)
    const cutoff = Date.now() - WINDOW_MS
    s.tokens = (s.tokens || []).filter((t) => t.at > cutoff)
    return {
      key: keyId(providerId, i),
      provider: providerId,
      rpm: s.rpm.length,
      tpm: s.tokens.reduce((n, t) => n + t.n, 0),
      inflight: s.inflight || 0,
      learnedLimit: Math.max(1, Math.min(rpmLimitFor(providerId, 40), Number(s.learnedLimit) || rpmLimitFor(providerId, 40))), // dieselbe Grenze wie pickKey
      cooldownMs: Math.max(0, s.cooldownUntil - Date.now()),
      // Die UI muss "abgelehnt" von "ausgelastet" unterscheiden koennen: ein
      // Key im 3-s-Cooldown ist wieder da, ein abgelehnter nicht.
      authRejected: Boolean(s.authRejected),
      latency: Math.round(s.latency),
      ok: s.ok,
      err: s.err,
    }
  })
  return { ...routingMeta(providerId, keys.length, rpmLimitFor(providerId, 40)), provider: providerId, keys, metrics: routingMetrics() }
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
  // Ein bekannter Provider-Wert ist die echte Grenze, kein Deckel auf 40. Der
  // Fallback greift nur, wenn weder Capability noch Provider etwas liefern.
  return configured > 0 ? Math.max(1, configured) : Math.max(1, Number(fallback) || 40)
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
    // Ein abgelehnter Schluessel liefert keine freien Slots. Sonst bewertet der
    // Router einen toten Key wie einen freien und schickt Arbeit in einen 401.
    freeSlots += s.authRejected ? 0 : Math.max(0, cap - used)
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
    // 401/403 sind eine Aussage ueber den Schluessel, nicht ueber das Fenster.
    // Der 1500-ms-Cooldown fragte denselben toten Key alle 1,5 s erneut: live
    // am 09.12.2026 waren 364 Calls auf zwei Keys zu 100 % 401.
    if (s.authRejected) continue
    if (s.cooldownUntil > now) continue
    if (inflightLimit > 0 && (s.inflight || 0) >= inflightLimit) continue
    // Inflight zaehlt mit: sonst greifen drei parallele Jobs alle auf denselben
    // letzten freien Slot und laufen in eine vermeidbare 429-Kaskade.
    if (s.rpm.length + (s.inflight || 0) >= cap) continue
    candidates.push({ index: i, rpm: s.rpm.length, latency: s.latency })
  }
  if (!candidates.length) {
    // Alle Schluessel abgelehnt ist keine Kapazitaetsfrage. Der Aufrufer bekommt
    // die Ablehnung mit Providertext (Exit 91), nicht `keys_busy` (Exit 3) —
    // sonst sieht ein toter Key aus wie ein volles Fenster.
    const rejected = keys
      .map((_, index) => m.keys[keyId(providerId, index)].authRejected)
      .filter(Boolean)
    if (rejected.length === keys.length) {
      const last = rejected[rejected.length - 1]
      throw Object.assign(
        new Error(`alle Schluessel abgelehnt (HTTP ${last.status}${last.reason ? `: ${last.reason}` : ''})`),
        { code: 'key_rejected', status: last.status, body: last.reason || '' },
      )
    }
    const capFor = (state) => Math.max(1, Math.min(limit, state.learnedLimit || limit))
    const freeAt = keys.reduce((earliest, _, index) => {
      const state = m.keys[keyId(providerId, index)]
      // Ein abgelehnter Schluessel wird nie frei: er darf die Wartezeit der
      // uebrigen nicht bestimmen.
      if (state.authRejected) return earliest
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

export async function observe(providerId, index, { status, ms, limit, tokens, park = true, body = '' }) {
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
  if (status === 401 || status === 403) {
    s.err += 1
    // Der Providertext ist die einzige Auskunft, die ein abgelehnter Schluessel
    // hergibt. Er bleibt im Zustand, damit `pickKey` ihn spaeter nennen kann.
    // Kein Cooldown: 1500 ms hiessen, denselben toten Key alle 1,5 s erneut zu
    // fragen. Die Sperre endet mit `reloadKeys()`.
    s.authRejected = { at: now, status, reason: String(body || '').slice(0, 300) }
  } else if (status === 429) {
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
    // Ein 5xx ist ein Provider-Fehler, kein Key-Problem: `park: false` laesst den
    // Key sofort wieder zu, damit der Aufrufer wirklich erneut senden kann statt
    // in Cooldown zu laufen und dieselbe Ablehnung dreimal zu zaehlen.
    if (park) s.cooldownUntil = now + 1500
  }
  persist(keyId(providerId, index), s, status === 429 || status === 401 || status === 403)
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

// Die UI liest hier den echten Zustand: Endpoint, erwartetes Limit aus
// Key-Anzahl x Provider-RPM, freie Slots fuer Parallelitaet und den
// Vision-Pool fuer den Art-Director. Keine Zahl in der UI wird geschaetzt.
function routingMeta(providerId, keyCount, limit) {
  const provider = getProvider(providerId)
  const model = modelConfig(undefined, providerId)
  let endpoint = String(model.baseUrl || '')
  try { endpoint = new URL(endpoint).origin } catch {}
  const capacity = providerCapacity(providerId, limit)
  const visionPool = []
  for (const p of providers().filter((entry) => !entry.retired)) {
    for (const m of p.models || []) {
      if (m.pool === true && isVisionModel(m)) visionPool.push({ provider: p.id, providerName: p.name, model: m.id })
    }
  }
  return {
    providerName: provider?.name || providerId,
    endpoint,
    // Dieselbe Aufloesung wie model-router.mjs: eine Anzeige, die den
    // Config-Wert ignoriert, meldet 'spread', waehrend der Router 'pinned'
    // faehrt. Das war eine Luege im Dashboard, keine Anzeige-Vorliebe.
    strategy: String(process.env.FACTORY_ROUTE_STRATEGY || config.routeStrategy || 'spread'),
    rpmLimit: limit,
    expectedLimit: keyCount * limit,
    keyCount,
    freeSlots: capacity.freeSlots,
    inUse: capacity.inUse,
    utilization: capacity.utilization,
    vision: { pool: visionPool, artDirector: visionPool[0] || null },
  }
}
