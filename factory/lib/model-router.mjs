// Modell-Routing: verteilt Agenten auf Provider und lernt aus jedem Turn.
// Die Entscheidung ist provider-neutral; Key-Werte bleiben in router.mjs.
import { all, get, run, tx } from './db.mjs'
import { nowIso } from './store.mjs'
import { effectiveEnv } from './env.mjs'
import { activeProviderId, getProvider, isRoutableModel, providerModel, providers, routableModels, routableProvider } from './providers.mjs'
import { keyCount, providerCapacity, rpmLimitFor } from './router.mjs'
import { capabilityInputBytes } from './model-capabilities.mjs'
import { aggregateOutcomes, jobOutcomes } from './job-ledger.mjs'
import {
  DEFAULT_VECTOR,
  VECTOR_DIMENSIONS,
  classifyTask,
  clamp01,
  normalizeVector,
  rankCandidates,
  resolveWeights,
  SCOPE_WEIGHTS,
  scoreKey,
  vectorScore,
} from './routing-policy.mjs'

const assigned = new Map()

function runningByRoute() {
  const counts = {}
  for (const row of all(`SELECT provider, model, COUNT(*) AS n FROM jobs WHERE state = 'running' AND provider IS NOT NULL GROUP BY provider, model`)) {
    if (row.provider) counts[`${row.provider}:${row.model || ''}`] = Number(row.n) || 0
  }
  return counts
}

function activeAgentByRoute() {
  const counts = {}
  for (const row of all(`SELECT a.provider, a.model, COUNT(*) AS n FROM agents a
      JOIN agent_status s ON s.agent_id = a.id
      WHERE a.state = 'active' AND s.state = 'working' AND a.provider IS NOT NULL
      GROUP BY a.provider, a.model`)) {
    if (row.provider) counts[`${row.provider}:${row.model || ''}`] = Number(row.n) || 0
  }
  return counts
}

export function loadScores(scope) {
  const out = {}
  for (const row of all('SELECT * FROM model_scores WHERE scope = ?', scope)) {
    let vector = {}
    try {
      vector = JSON.parse(row.vector || '{}')
    } catch {}
    out[scoreKey(scope, row.provider, row.model)] = {
      provider: row.provider,
      model: row.model,
      attempts: Number(row.attempts) || 0,
      valid: Number(row.valid) || 0,
      failures: Number(row.failures) || 0,
      totalMs: Number(row.total_ms) || 0,
      totalTokens: Number(row.total_tokens) || 0,
      peakTokens: Number(row.peak_tokens) || 0,
      vector: normalizeVector(vector),
      updatedAt: row.updated_at,
    }
  }
  return out
}

const SCORE_CACHE_MS = 1000
const scoreCache = new Map()
const WEIGHT_META = 'routing_weights'
const WEIGHT_CACHE_MS = 2000
let weightCache = { raw: undefined, value: null, at: 0 }

function loadScoresCached(scope) {
  const hit = scoreCache.get(scope)
  if (hit && Date.now() - hit.at < SCORE_CACHE_MS) return hit.scores
  const scores = loadScores(scope)
  scoreCache.set(scope, { at: Date.now(), scores })
  return scores
}

// Die persistierte Zeile ist ein Override, keine Kopie der Code-Defaults.
// Wuerde sie SCOPE_WEIGHTS mitschreiben, waere jedes spaetere Tuning im Code
// fuer immer eingefroren. Sie startet deshalb leer und waechst nur durch
// ausdrueckliche Betreiber-Aenderungen.
export function weightsFor(scope) {
  const cached = weightCache.raw !== undefined && Date.now() - weightCache.at < WEIGHT_CACHE_MS
  if (!cached) {
    let raw = ''
    try {
      raw = get('SELECT value FROM meta WHERE key = ?', WEIGHT_META)?.value || ''
    } catch {
      raw = ''
    }
    if (!raw) {
      raw = JSON.stringify({ base: null, scopes: {} })
      try {
        run(
          'INSERT INTO meta(key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING',
          WEIGHT_META,
          raw,
        )
        raw = get('SELECT value FROM meta WHERE key = ?', WEIGHT_META)?.value || raw
      } catch {
        raw = ''
      }
    }
    let parsed = null
    try { parsed = raw ? JSON.parse(raw) : null } catch { parsed = null }
    weightCache = { raw, value: parsed, at: Date.now() }
  }
  return resolveWeights(scope, weightCache.value)
}

// Kandidaten sind nur Provider, die fuer diesen Job ueberhaupt in Frage kommen.
// Ein explizites Modell oder eine leere Fallback-Liste bleibt bewusst pinned;
// nur der Spread-Modus verteilt parallel auf mehrere freie APIs.
export function chooseRoute({
  role,
  task = '',
  model = '',
  providerId = '',
  config = {},
  contextBytes = 0,
  preferredModel = '',
  preferredProvider = '',
  reserve = false,
  exclude = [],
  now = Date.now(),
} = {}) {
  const active = providerId || activeProviderId()
  // FACTORY_BASE_URL ist ein Override fuer den AKTIVEN Provider, nicht fuer
  // jeden Fallback. Diese Entscheidung gehoert hierher, nicht in den Executor.
  const envActive = activeProviderId()
  // Ein Job-Modell ist ein harter Pin, sofern es im Pool liegt. FACTORY_MODEL ist die Praeferenz des
  // aktiven Providers, kein stiller Pin: sonst wuerde jede Provider-Aktivierung
  // den Modell-Pool aushebeln. Nur routeStrategy=pinned stellt das alte
  // Verhalten wieder her; ein Job-Modell pinnt immer.
  const envModel = String(effectiveEnv().FACTORY_MODEL || '').trim()
  const jobModel = String(model || '').trim()
  const strategy = String(process.env.FACTORY_ROUTE_STRATEGY || config.routeStrategy || 'spread')
  const pinnedStrategy = strategy === 'pinned'
  const wantedModel = jobModel || (pinnedStrategy ? envModel : '')
  const preferredModelEnv = wantedModel ? '' : envModel
  const preferredProviderEnv = preferredModelEnv ? activeProviderId() : ''
  const explicitProvider = Boolean(providerId)
  // S1: Der Kandidatenvorrat ist der Pool verfuegbarer Provider, sonst nichts.
  // S2: Keylos ist kein Ausschlusskriterium; `routableProvider()` entscheidet
  // fuer Scan und Ausfuehrung gleich. Ein explizit gebundener Provider oder ein
  // Pin schliesst den Scan aus.
  const configuredProviders = !wantedModel && !explicitProvider && !pinnedStrategy
    ? providers().filter(routableProvider).map((p) => p.id)
    : []
  const spread = !wantedModel && !explicitProvider && !pinnedStrategy && configuredProviders.length > 0
  const ids = [...new Set([active, ...(spread ? configuredProviders : [])])].filter((id) => id && !exclude.includes(id))
  const scope = classifyTask(role, task)
  const scores = loadScoresCached(scope)
  const running = runningByRoute()
  const agentLoad = activeAgentByRoute()
  const assignedNow = {}
  const candidates = []

  for (const id of ids) {
    const provider = getProvider(id)
    if (!provider || provider.retired) continue
    // Keylose Provider haben genau einen synthetischen Slot; `keyCount` liefert
    // fuer sie 1 (providerKeys: ['']). Der Filter unten trifft deshalb nur
    // Provider, denen ein echter Key fehlt.
    const keys = keyCount(id)
    const primary = id === active
    // Ein Provider ohne Key ist nur als explizit aktives Fallback-Ziel erlaubt;
    // dort erzeugt chat() den nachvollziehbaren no_key-/Fallback-Trace.
    if (keys === 0 && !primary) continue
    const limit = rpmLimitFor(id, Number(config.rpmLimit || 40))
    const capacity = providerCapacity(id, limit)
    // providerCapacity() rechnet laufende Jobs bereits providerweit. Nur die
    // lokalen Reservierungen dieses Prozesses fehlen dort noch; sie werden
    // providerweit abgezogen, damit mehrere Modelle den Pool nicht ueberziehen.
    let reserved = 0
    for (const [key, value] of assigned) {
      if (key === id || key.startsWith(`${id}:`)) reserved += Number(value) || 0
    }
    const freeSlots = Math.max(0, (Number(capacity.freeSlots) || 0) - reserved)
    // Ein volles TPM-Fenster ist ein harter Filter; der aktive Primaerprovider
    // bleibt sichtbar, damit sein Fehler/Trace nicht verschluckt wird.
    if (!primary && capacity.tpmSaturated) continue
    // Alle Pool-Modelle eines Providers sind Kandidaten; im pinned-Modus bleibt
    // genau das gewuenschte Modell uebrig. Nur die vom Nutzer ausgewaehlten
    // Modelle (pool=true, auch Templates nur nach Auswahl) mit Gewicht > 0
    // und ohne stale werden geroutet. Ein per /models gefundener Kandidat ist noch
    // keine Routing-Entscheidung. Ein explizit gepinntes Modell bleibt ein Pin,
    // muss aber ebenfalls im Pool liegen.
    // Auch ein expliziter Pin muss im Pool liegen. Sonst waere "pool ist die
    // Routing-Wahrheit" nur eine Behauptung fuer den Spread-Modus.
    const pinnedModel = primary && wantedModel ? providerModel(provider, wantedModel, undefined, id === envActive) : null
    const modelIds = primary && wantedModel
      ? (pinnedModel?.valid === true && isRoutableModel(pinnedModel) ? [pinnedModel.id] : [])
      : [...new Set(routableModels(provider).filter((m) => m && m.id).map((m) => m.id))]
    for (const modelId of modelIds) {
      const selected = providerModel(provider, modelId, undefined, id === envActive)
      if (!selected.id) continue
      // Capability-Registry statt einer zweiten Kontextformel: der Kandidat
      // muss den Input nach Abzug der Output-Reservierung wirklich aufnehmen
      // koennen. Ein unbekannter/abgelaufener Wert ist konservativ, nie Infinity.
      const capability = selected.capability
      const inputBytes = capability
        ? capabilityInputBytes(capability)
        : Number(selected.contextWindow || 0) * 4
      if (!primary && contextBytes > inputBytes) continue
      const routeKey = `${id}:${selected.id}`
      assignedNow[routeKey] = Math.max(running[routeKey] || 0, agentLoad[routeKey] || 0) + (assigned.get(routeKey) || 0)
      candidates.push({
        providerId: id,
        providerName: provider.name,
        model: selected,
        limit,
        keyCount: capacity.keyCount || keys,
        freeSlots,
        utilization: capacity.utilization,
        contextBytes,
        preferred: Boolean(
          (preferredProvider || preferredProviderEnv) === id &&
          (preferredModel || preferredModelEnv) &&
          selected.id === (preferredModel || preferredModelEnv),
        ),
      })
    }
  }

  const ranked = rankCandidates(candidates, { scope, scores, assigned: assignedNow, weights: weightsFor(scope) })
  if (!ranked.length) return null
  const winner = ranked[0]
  let release = null
  if (reserve) {
    const routeKey = `${winner.providerId}:${winner.model.id}`
    assigned.set(routeKey, (assigned.get(routeKey) || 0) + 1)
    release = () => {
      const next = Math.max(0, (assigned.get(routeKey) || 0) - 1)
      if (next) assigned.set(routeKey, next)
      else assigned.delete(routeKey)
    }
  }
  return {
    ...winner,
    scope,
    // S1: Die vollstaendige Rangfolge ist das Ergebnis, nicht nur der Sieger.
    // Der Executor konsumiert genau diese Liste und sortiert nicht nach.
    routes: ranked.map((candidate) => ({
      providerId: candidate.providerId,
      model: candidate.model,
      score: candidate.score,
    })),
    alternatives: ranked.slice(1, 5).map((candidate) => ({
      providerId: candidate.providerId,
      model: candidate.model.id,
      score: candidate.score,
    })),
    release,
    at: now,
  }
}

export function releaseRoute(selection) {
  try {
    selection?.release?.()
  } catch {}
}

// Ein Turn = ein Job-Durchlauf. Die Stichprobe wird exponentiell geglaettet,
// damit ein einzelner Ausreisser die gelernte Eignung nicht sofort kippt.
export function recordModelOutcome({
  role,
  task = '',
  provider,
  model,
  valid = false,
  status = '',
  ms = 0,
  tokens = 0,
  rotations = 0,
  contractReject = false,
} = {}) {
  if (!provider || !model) return null
  const scope = classifyTask(role, task)
  const key = scoreKey(scope, provider, model)
  const previous = get('SELECT * FROM model_scores WHERE scope = ? AND provider = ? AND model = ?', scope, provider, model)
  let oldVector = DEFAULT_VECTOR
  try {
    oldVector = normalizeVector(previous ? JSON.parse(previous.vector || '{}') : DEFAULT_VECTOR)
  } catch {
    oldVector = DEFAULT_VECTOR
  }
  const quality = valid
    ? status === 'complete' ? 1 : status === 'complete_with_warnings' ? 0.8 : 0.55
    : 0
  const sample = {
    quality,
    reliability: valid ? 1 : 0,
    speed: clamp01(1 - Math.max(0, Number(ms) || 0) / 60000),
    efficiency: clamp01(1 - Math.max(0, Number(tokens) || 0) / 24000),
    availability: rotations > 0 ? 0.25 : valid ? 1 : 0.35,
    // Ohne Contract-Versuch ist die Dimension unbekannt (0.5), nicht schlecht.
    contractValidity: contractReject ? 0 : valid ? 1 : 0.5,
  }
  const alpha = previous ? 0.3 : 1
  const next = Object.fromEntries(VECTOR_DIMENSIONS.map((dimension) => [
    dimension,
    Number((oldVector[dimension] * (1 - alpha) + sample[dimension] * alpha).toFixed(4)),
  ]))
  const at = nowIso()
  tx(() => {
    run(
      `INSERT INTO model_scores(scope, provider, model, attempts, valid, failures, total_ms, total_tokens, peak_tokens, contract_rejects, vector, updated_at)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(scope, provider, model) DO UPDATE SET
         attempts = model_scores.attempts + 1,
         valid = model_scores.valid + excluded.valid,
         failures = model_scores.failures + excluded.failures,
         total_ms = model_scores.total_ms + excluded.total_ms,
         total_tokens = model_scores.total_tokens + excluded.total_tokens,
         peak_tokens = MAX(model_scores.peak_tokens, excluded.peak_tokens),
         contract_rejects = model_scores.contract_rejects + excluded.contract_rejects,
         vector = excluded.vector,
         updated_at = excluded.updated_at`,
      scope,
      provider,
      model,
      valid ? 1 : 0,
      valid ? 0 : 1,
      Math.max(0, Number(ms) || 0),
      Math.max(0, Number(tokens) || 0),
      Math.max(0, Number(tokens) || 0),
      contractReject ? 1 : 0,
      JSON.stringify(next),
      at,
    )
  })
  // Der eigene Turn muss den eigenen Score sofort sehen; der Cache ist nur
  // fuer Fremdschreiber tolerant.
  scoreCache.delete(scope)
  return { scope, provider, model, vector: next, key }
}

// S4: Die Zeile ist abgeleitet, nicht fortgeschrieben. Geschrieben wird der
// absolute Stand des Ledgers, damit ein Rebuild nach jedem Schreibfehler wieder
// denselben Wert erzeugt.
function writeLedgerScore({ scope, provider, model, aggregate }) {
  const vector = normalizeVector({
    quality: aggregate.quality,
    reliability: aggregate.reliability,
    speed: aggregate.speed,
    efficiency: aggregate.efficiency,
    availability: aggregate.availability,
    contractValidity: aggregate.contractValidity,
  })
  const at = nowIso()
  tx(() => {
    run(
      `INSERT INTO model_scores(scope, provider, model, attempts, valid, failures, total_ms, total_tokens, peak_tokens, contract_rejects, vector, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(scope, provider, model) DO UPDATE SET
         attempts = excluded.attempts,
         valid = excluded.valid,
         failures = excluded.failures,
         total_ms = excluded.total_ms,
         total_tokens = excluded.total_tokens,
         peak_tokens = excluded.peak_tokens,
         contract_rejects = excluded.contract_rejects,
         vector = excluded.vector,
         updated_at = excluded.updated_at`,
      scope,
      provider,
      model,
      aggregate.attempts,
      aggregate.valid,
      aggregate.failures,
      aggregate.totalMs,
      aggregate.totalTokens,
      aggregate.peakTokens,
      aggregate.contractRejects,
      JSON.stringify(vector),
      at,
    )
  })
  scoreCache.delete(scope)
  return { scope, provider, model, vector, ...aggregate }
}

// Ein Job ist fertig: seinen (Scope, Provider, Modell)-Stand aus dem Ledger neu
// bilden. Ein Provider-Versuch ohne Job schreibt hier nichts.
export function recordJobOutcome(jobId) {
  if (!jobId) return null
  const row = get('SELECT id, role, task, provider, model, state, status, exit, started_at, finished_at, usage FROM jobs WHERE id = ?', jobId)
  if (!row || !row.provider || !row.model) return null
  return refreshModelScore({
    scope: classifyTask(row.role, row.task),
    provider: row.provider,
    model: row.model,
  })
}

export function refreshModelScore({ scope, provider, model }) {
  const aggregate = aggregateOutcomes(jobOutcomes({ scope, provider, model }))
  if (!aggregate) return null
  return writeLedgerScore({ scope, provider, model, aggregate })
}

// Rebuild fuer Reparatur und Beweis: alle Zeilen aus dem Job-Ledger. Zeilen ohne
// Ledger-Basis verschwinden - sie sind keine gelernte Wahrheit mehr.
export function rebuildModelScores() {
  const groups = new Map()
  for (const outcome of jobOutcomes()) {
    const key = scoreKey(outcome.scope, outcome.provider, outcome.model)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(outcome)
  }
  const written = []
  for (const list of groups.values()) {
    const first = list[0]
    const aggregate = aggregateOutcomes(list)
    if (!aggregate) continue
    written.push(writeLedgerScore({ scope: first.scope, provider: first.provider, model: first.model, aggregate }))
  }
  const keys = new Set(written.map((entry) => scoreKey(entry.scope, entry.provider, entry.model)))
  for (const row of all('SELECT scope, provider, model FROM model_scores')) {
    if (keys.has(scoreKey(row.scope, row.provider, row.model))) continue
    run('DELETE FROM model_scores WHERE scope = ? AND provider = ? AND model = ?', row.scope, row.provider, row.model)
    scoreCache.delete(row.scope)
  }
  return written
}

export function modelScores(scope = null) {
  const rows = scope
    ? all('SELECT * FROM model_scores WHERE scope = ? ORDER BY updated_at DESC', scope)
    : all('SELECT * FROM model_scores ORDER BY updated_at DESC LIMIT 200')
  return rows.map((row) => {
    let vector = DEFAULT_VECTOR
    try {
      vector = normalizeVector(JSON.parse(row.vector || '{}'))
    } catch {}
    return {
      scope: row.scope,
      provider: row.provider,
      model: row.model,
      attempts: Number(row.attempts) || 0,
      valid: Number(row.valid) || 0,
      failures: Number(row.failures) || 0,
      totalTokens: Number(row.total_tokens) || 0,
      peakTokens: Number(row.peak_tokens) || 0,
      vector: normalizeVector(vector),
      // Beide Werte sind aus den gezaehlten Job-Ergebnissen abgeleitet, nicht
      // gespeichert: eine zweite Wahrheit waere nach dem naechsten Rebuild
      // falsch. Die Rate darf NICHT aus `contractValidity` zurueckgerechnet
      // werden - die hat einen anderen Nenner (nur angekommene Contracts).
      contractRejects: Number(row.contract_rejects) || 0,
      contractRejectRate: Number(((Number(row.contract_rejects) || 0) / Math.max(1, Number(row.attempts) || 0)).toFixed(4)),
      score: Number(vectorScore(vector).toFixed(6)),
      updatedAt: row.updated_at,
    }
  })
}

export { classifyTask, scoreKey }
