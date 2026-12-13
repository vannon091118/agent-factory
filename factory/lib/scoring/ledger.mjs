// Score-Ledger: die persistierte Zeile ist aus den Job-Ergebnissen abgeleitet.
// Reine Auslagerung aus model-router.mjs, keine Semantik geaendert.
import { all, findRowStoreId, get, run, tx, withGlobal, withWorkspace } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { aggregateOutcomes, jobOutcomes } from '../job-ledger.mjs'
import {
  DEFAULT_VECTOR,
  VECTOR_DIMENSIONS,
  classifyTask,
  clamp01,
  normalizeVector,
  scoreKey,
  vectorScore,
} from '../routing-policy.mjs'

export function loadScores(scope) {
  return withGlobal(() => loadScoresInStore(scope))
}

function loadScoresInStore(scope) {
  const out = {}
  // Veraltete Zeilen bleiben lesbar (`modelScores`), ranken aber nicht mit:
  // vor der Markierung waren sie geloescht, und ein Rebuild soll die Rangfolge
  // nicht allein durch ein neues Flag veraendern.
  for (const row of all('SELECT * FROM model_scores WHERE scope = ? AND stale = 0', scope)) {
    let vector = {}
    try {
      vector = JSON.parse(row.vector || '{}')
    // Bestand: ein kaputter Vektor faellt auf {}; die uebrigen Zaehler bleiben lesbar.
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

// Der gelernte Vektor eines Modells fuer einen Scope. Reine Lesefunktion: der
// Battle-Pin braucht genau diesen Vektor, ohne den ganzen Score-Katalog zu
// laden. Fehlt eine Zeile, bleibt der neutrale Default sichtbar.
export function learnedVectorFor(input = {}) {
  return withGlobal(() => learnedVectorForInStore(input))
}

function learnedVectorForInStore({ scope, provider, model } = {}) {
  const fallback = normalizeVector(DEFAULT_VECTOR)
  if (!scope || !provider || !model) {
    return {
      scope: scope || '',
      vector: fallback,
      attempts: 0,
      valid: 0,
      failures: 0,
      score: Number(vectorScore(fallback).toFixed(6)),
    }
  }
  const row = get(
    'SELECT vector, attempts, valid, failures FROM model_scores WHERE scope = ? AND provider = ? AND model = ? AND stale = 0',
    scope, provider, model,
  )
  let vector = fallback
  try {
    vector = normalizeVector(JSON.parse(row?.vector || '{}'))
  } catch {
    vector = fallback
  }
  return {
    scope,
    vector,
    attempts: Number(row?.attempts) || 0,
    valid: Number(row?.valid) || 0,
    failures: Number(row?.failures) || 0,
    score: Number(vectorScore(vector).toFixed(6)),
  }
}

const SCORE_CACHE_MS = 1000
const scoreCache = new Map()

export function loadScoresCached(scope) {
  const hit = scoreCache.get(scope)
  if (hit && Date.now() - hit.at < SCORE_CACHE_MS) return hit.scores
  const scores = loadScores(scope)
  scoreCache.set(scope, { at: Date.now(), scores })
  return scores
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
         stale = 0,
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
function writeLedgerScore(input) {
  return withGlobal(() => writeLedgerScoreInStore(input))
}

function writeLedgerScoreInStore({ scope, provider, model, aggregate }) {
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
      `INSERT INTO model_scores(scope, provider, model, attempts, valid, failures, total_ms, total_tokens, peak_tokens, contract_rejects, stale, vector, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
       ON CONFLICT(scope, provider, model) DO UPDATE SET
         attempts = excluded.attempts,
         valid = excluded.valid,
         failures = excluded.failures,
         total_ms = excluded.total_ms,
         total_tokens = excluded.total_tokens,
         peak_tokens = excluded.peak_tokens,
         contract_rejects = excluded.contract_rejects,
         stale = 0,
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
  // Der Job lebt in seinem Workspace-Store; der Score ist globaler Bestand.
  // Lesen dort, schreiben (ueber refreshModelScore) hier oben global.
  const storeId = findRowStoreId('jobs', 'id', jobId)
  const row = storeId === null ? null : withWorkspace(storeId, () => get('SELECT id, role, task, provider, model, state, status, exit, started_at, finished_at, usage FROM jobs WHERE id = ?', jobId))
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
// Ledger-Basis verschwinden nicht mehr; ein Reparaturlauf darf den gelernten
// Stand nicht auf null setzen. Sie bekommen `stale = 1` und ranken danach nicht
// mehr mit (loadScores), bleiben aber als Wert lesbar.
export function rebuildModelScores() {
  return withGlobal(() => rebuildModelScoresInStore())
}

function rebuildModelScoresInStore() {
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
  for (const row of all('SELECT scope, provider, model, stale FROM model_scores')) {
    if (keys.has(scoreKey(row.scope, row.provider, row.model))) continue
    if (Number(row.stale) === 1) continue
    run('UPDATE model_scores SET stale = 1 WHERE scope = ? AND provider = ? AND model = ?', row.scope, row.provider, row.model)
    scoreCache.delete(row.scope)
  }
  return written
}

export function modelScores(scope = null) {
  return withGlobal(() => modelScoresInStore(scope))
}

function modelScoresInStore(scope = null) {
  const rows = scope
    // Deterministisch nach Schluessel, nicht nach Schreibzeit: ein Rebuild
    // schreibt dieselben Zeilen in neuer Reihenfolge, und `updated_at DESC`
    // machte die Ausgabe dann zufaellig — Idempotenz war nicht pruefbar.
    ? all('SELECT * FROM model_scores WHERE scope = ? ORDER BY provider ASC, model ASC', scope)
    : all('SELECT * FROM model_scores ORDER BY provider ASC, model ASC LIMIT 200')
  return rows.map((row) => {
    let vector = DEFAULT_VECTOR
    try {
      vector = normalizeVector(JSON.parse(row.vector || '{}'))
    // Bestand: ein kaputter Vektor faellt auf den Default-Vektor.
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
      // Veraltet heisst: der Wert steht, aber kein Job im Ledger traegt ihn mehr.
      stale: Number(row.stale) === 1,
      score: Number(vectorScore(vector).toFixed(6)),
      updatedAt: row.updated_at,
    }
  })
}
