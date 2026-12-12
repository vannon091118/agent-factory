// Schluessel-Pools und ihr persistierter Zustand. Der Zustand lebt GENAU EINMAL
// hier; der Router liest ihn ueber diese Funktionen. Kein Rueckimport: dieses
// Modul kennt den Router nicht, es kennt nur Provider, Env und DB.
import { all, run, tx } from '../db.mjs'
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

// Gelernte Key-Stats haengen am Index (provider#key#n). Sobald sich die Liste
// aendert, gehoeren sie zu einem anderen Key; deshalb werden sie beim Reload
// geloescht statt falsch weiterzuleben.
export function resetKeyStates(providerId) {
  if (!providerId) return
  if (cache?.keys) {
    for (const id of Object.keys(cache.keys)) if (id.startsWith(`${providerId}#`)) delete cache.keys[id]
  }
  for (const id of [...persistPending.keys()]) if (id.startsWith(`${providerId}#`)) persistPending.delete(id)
  // Ein bewusst verworfener Zustand ist auch kein Defekt mehr: sonst wuerde der
  // naechste Aufbau den Schluessel erneut sperren und `reloadKeys()` waere ein
  // Befehl ohne Wirkung.
  for (const id of [...corrupt]) if (id.startsWith(`${providerId}#`)) corrupt.delete(id)
  tx(() => run('DELETE FROM routing WHERE key_id LIKE ?', `${providerId}#%`))
}

// Die UI schreibt ins Overlay; danach muessen alle Pools neu gelesen werden.
// Die Arrays werden nicht ersetzt, damit laufende Aufrufer keinen alten Stand halten.
export function reloadKeys(providerId) {
  if (providerId) pools.delete(providerId)
  else pools.clear()
  resetKeyStates(providerId)
  return keyCount(activeProviderId())
}

// Nur serverseitig fuer den Key-Test. Wird nie in einer Antwort ausgegeben.
export function keyValue(name) {
  const resolved = resolveEnv(name)
  if (!resolved.set) return null
  return firstKey(resolved.value)
}

export const fresh = (limit) => ({
  rpm: [],
  tokens: [],
  inflight: 0,
  cooldownUntil: 0,
  // 401/403: eine Aussage ueber den Schluessel, nicht ueber ein Zeitfenster.
  // Ein Cooldown laeuft ab, eine Ablehnung nicht. Der Wert bleibt stehen, bis
  // `reloadKeys()` die routing-Zeile loescht — das ist der dokumentierte Weg,
  // einen reparierten Key wieder aufzunehmen.
  authRejected: null,
  latency: 900,
  ok: 0,
  err: 0,
  learnedLimit: limit,
})

let cache = null

// Ein gespeicherter Zustand ist nur brauchbar, wenn er ein Objekt ist. Alles
// andere ist Defekt, keine Freigabe.
function storedState(text) {
  const value = JSON.parse(text)
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Zustand ist kein Objekt')
  return value
}

// Ein Zustand, der nicht lesbar ist, ist keine Freigabe. Vorher fiel er auf
// `fresh()` zurueck, und ein per 401 gesperrter Key war nach einem kaputten
// Eintrag wieder waehlbar — ein Schloss, das bei Defekt aufgeht. Jetzt bleibt
// genau dieser Key gesperrt; `reloadKeys()` ist weiter der benannte Weg heraus.
const corrupt = new Set()
const locked = (limit, reason) => ({ ...fresh(limit), authRejected: { at: Date.now(), status: 0, reason } })

export function memory(limit, providerId) {
  if (!cache) {
    cache = { keys: {} }
    corrupt.clear()
    for (const row of all('SELECT key_id, state FROM routing')) {
      try {
        cache.keys[row.key_id] = storedState(row.state)
      } catch {
        // Nicht still verwerfen: der Schluessel bleibt blockiert, bis jemand
        // den Zustand ueber `reloadKeys()` bewusst verwirft.
        corrupt.add(row.key_id)
      }
    }
    // Inflight ist prozessgebunden: nach einem Neustart ist nichts mehr unterwegs.
    for (const entry of Object.values(cache.keys)) entry.inflight = 0
  }
  const keys = poolFor(providerId)
  for (let i = 0; i < keys.length; i++) {
    const id = keyId(providerId, i)
    if (!cache.keys[id]) cache.keys[id] = corrupt.has(id) ? locked(limit, 'gespeicherter Zustand nicht lesbar') : fresh(limit)
    const entry = cache.keys[id]
    if (!Array.isArray(entry.tokens)) entry.tokens = []
    if (!Number.isFinite(entry.inflight)) entry.inflight = 0
    if (!Number.isFinite(entry.learnedLimit) || entry.learnedLimit <= 0) entry.learnedLimit = limit
    // Alte Zeilen kennen das Feld gar nicht: fehlt es, war der Key nie
    // abgelehnt. Steht es da und ist unlesbar, ist das ein Defekt und keine
    // Entwarnung — dann bleibt der Key gesperrt, mit Grund.
    if (entry.authRejected === null || entry.authRejected === undefined) entry.authRejected = null
    else if (typeof entry.authRejected !== 'object' || !Number.isFinite(Number(entry.authRejected.at))) {
      entry.authRejected = { at: Date.now(), status: 0, reason: 'Ablehnung nicht lesbar' }
    }
  }
  return cache
}

const persistPending = new Map()
const persistWritten = new Map()
export const PERSIST_DELAY_MS = 400

function persistedState(entry) {
  // Inflight ist Prozesszustand: eine persistierte Zahl wuerde nach einem
  // Neustart Slots blockieren, die niemand mehr haelt. `authRejected` gehoert
  // dagegen in die Zeile: ein Neustart darf einen bekannten toten Key nicht
  // wieder probieren. Geloescht wird er nur ueber `reloadKeys()`.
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
