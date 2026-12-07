// Smart-Routing: Schluessel mit RPM-Gedaechtnis, Cooldown und gelernter Grenze.
// Kein Key-Wert verlaesst diesen Prozess: nach aussen geht nur provider#key#n.
// Jeder Provider hat seinen eigenen Pool; ein laufender Job bleibt auf seinem Pool.
import { effectiveEnv } from './env.mjs'
import { activeProvider, activeProviderId, getProvider, providerModel } from './providers.mjs'
import { contextFitsCapability } from './model-capabilities.mjs'
import { fresh, keyId, memory, persist, poolFor, recordUsage, usageFor } from './routing/keystore.mjs'
import { routingMetrics } from './routing/metrics.mjs'

// Pool-Zustand, Key-Lesen und die P0-Metriken liegen in eigenen Modulen.
// Diese Re-Exporte halten die oeffentliche Flaeche des Routers unveraendert.
export { flushRouting, keyCount, keyId, keyValue, keyValueFor, loadKeys, reloadKeys } from './routing/keystore.mjs'
export { routingMetrics } from './routing/metrics.mjs'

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

export function rpmLimitFor(providerId = activeProviderId(), fallback = 40, modelId = null) {
  // Ein expliziter Betreiber-/Test-Deckel schlaegt die Capability. Sonst waere
  // FACTORY_RPM_LIMIT nur ein Vorschlag, den eine gecachte 40er-Grenze ignoriert.
  const override = Number(process.env.FACTORY_RPM_LIMIT || 0)
  if (override > 0) return override
  const provider = getProvider(providerId)
  // Die aufgeloeste Capability kommt aus der Registry, nicht aus einem
  // zufaellig am Roh-Provider haengenden Feld. modelId ist Pflicht, sobald
  // ein konkreter Kandidat geroutet wird: sonst wuerde ein Modell-Override
  // gegen das Default-Modell geprueft und waere nur Dekoration.
  const selectedModel = modelId || provider?.defaultModel || provider?.models[0]?.id || ''
  const capability = provider ? providerModel(provider, selectedModel).capability : null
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

// Freie Free-Tier-Quote eines Modells: Stundenlimit je Modell, Tageslimit und
// Tages-Token je Konto. `remaining` ist der kleinste Anteil, `blocked` heisst
// hart am Limit. Beides wird vor jedem Call und im Ranking gelesen.
export function modelQuota(providerId, modelId, now = Date.now()) {
  const provider = getProvider(providerId)
  const capability = provider ? providerModel(provider, modelId).capability : null
  const free = capability?.freeTier || {}
  const perHour = Number(free.requestsPerHour) || 0
  const perDay = Number(free.requestsPerDay) || 0
  const tokensPerDay = Number(free.tokensPerDay) || 0
  const hourUsed = modelId
    ? usageFor(providerId, modelId).hour.filter((ts) => ts > now - 3600000).length
    : 0
  const today = new Date(now).toISOString().slice(0, 10)
  const account = usageFor(providerId)
  const dayCalls = account.day === today ? account.dayCalls : 0
  const dayTokens = account.day === today ? account.dayTokens : 0
  const ratios = []
  if (perHour) ratios.push(1 - Math.min(1, hourUsed / perHour))
  if (perDay) ratios.push(1 - Math.min(1, dayCalls / perDay))
  if (tokensPerDay) ratios.push(1 - Math.min(1, dayTokens / tokensPerDay))
  const remaining = ratios.length ? Math.min(...ratios) : 1
  return {
    perHour,
    perDay,
    tokensPerDay,
    hourUsed,
    dayCalls,
    dayTokens,
    tokenRemaining: tokensPerDay ? Number(Math.max(0, 1 - dayTokens / tokensPerDay).toFixed(4)) : null,
    remaining: Number(remaining.toFixed(4)),
    blocked: remaining <= 0,
  }
}

export async function pickKey(limit, providerId = activeProviderId(), modelId = null) {
  const keys = poolFor(providerId)
  if (!keys.length) {
    throw Object.assign(new Error('keine Schluessel konfiguriert'), { code: 'no_key' })
  }
  const m = memory(limit, providerId)
  const now = Date.now()
  const provider = getProvider(providerId)
  // Genau die Route, nicht das Default-Modell: requestsPerHour, tokensPerDay,
  // TPM und inflightLimit haengen am gewaehlten Modell bzw. an dessen
  // Budget-Override. modelId kommt aus llm.mjs/chooseRoute.
  const selectedModel = modelId || provider?.defaultModel || provider?.models[0]?.id || ''
  const capability = provider ? providerModel(provider, selectedModel).capability : {}
  const tpmLimit = Number(capability.tpmLimit) || 0
  const inflightLimit = Number(capability.inflightLimit) || 0
  // Free-Tier ist eine harte Grenze, keine Empfehlung: Stundenlimit je Modell,
  // Tageslimit und Tages-Token je Konto. Lieber Exit 3 als ein gebrochenes
  // Limit beim Anbieter; `waitMs` bleibt durch `waitFrom` gedeckelt.
  const free = capability.freeTier || {}
  const perHour = Number(free.requestsPerHour) || 0
  const perDay = Number(free.requestsPerDay) || 0
  const tokensPerDay = Number(free.tokensPerDay) || 0
  if (perDay > 0 || tokensPerDay > 0) {
    const today = new Date(now).toISOString().slice(0, 10)
    const account = usageFor(providerId)
    const dayCalls = account.day === today ? account.dayCalls : 0
    const dayTokens = account.day === today ? account.dayTokens : 0
    if (perDay > 0 && dayCalls >= perDay) {
      throw Object.assign(new Error(`Tageslimit erreicht (${dayCalls}/${perDay} Anfragen)`), { code: 'keys_busy', waitMs: waitFrom(now + 60000, now) })
    }
    if (tokensPerDay > 0 && dayTokens >= tokensPerDay) {
      throw Object.assign(new Error(`Tages-Tokenlimit erreicht (${dayTokens}/${tokensPerDay})`), { code: 'keys_busy', waitMs: waitFrom(now + 60000, now) })
    }
  }
  if (modelId && perHour > 0) {
    const recent = usageFor(providerId, modelId).hour.filter((ts) => ts > now - 3600000)
    if (recent.length >= perHour) {
      const oldest = Math.min(...recent)
      throw Object.assign(new Error(`Stundenlimit erreicht (${recent.length}/${perHour} Anfragen fuer ${modelId})`), { code: 'keys_busy', waitMs: waitFrom(oldest + 3600000, now) })
    }
  }
  // Parallelitaet gilt pro Konto, nicht pro Key: mehrere Schluessel duerfen ein
  // Anbieter-Limit nicht aushebeln.
  if (inflightLimit > 0) {
    const running = keys.reduce((sum, _, index) => sum + (m.keys[keyId(providerId, index)].inflight || 0), 0)
    if (running >= inflightLimit) {
      throw Object.assign(new Error(`Parallelitaetslimit erreicht (${running}/${inflightLimit})`), { code: 'keys_busy', waitMs: 1000 })
    }
  }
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

export async function observe(providerId, index, { status, ms, limit, tokens, model } = {}) {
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
  // Quote zaehlt jeden Versuch, nicht nur Erfolge: ein 401 verbraucht beim
  // Anbieter ebenfalls einen Aufruf, und genau das darf nicht uebersehen werden.
  if (model) recordUsage(providerId, model, { tokens: tokens || 0, at: now })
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
