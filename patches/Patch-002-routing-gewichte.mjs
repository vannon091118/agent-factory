#!/usr/bin/env node
// Patch-002 — Routing-Gewichte, Persistenz, weniger redundante IO.
//   node patches/Patch-002-routing-gewichte.mjs
//   node patches/Patch-002-routing-gewichte.mjs /pfad/zum/agent-factory
// Idempotent. Kein Commit, keine Keys.
//
// factory/lib/routing-policy.mjs
//   Manager-Rollen werden zu scope "orchestration".
//   SCOPE_WEIGHTS legt die Laufzeit-Gewichtung je Aufgabe fest.
//   resolveWeights mischt Code-Default und persistierte Overrides.
// factory/lib/model-router.mjs
//   chooseRoute benutzt resolveWeights.
//   Die Zeile meta.routing_weights wird einmal angelegt und danach nicht
//   ueberschrieben. Gesetzte scopes/base schlagen den Code.
//   model_scores werden 1s gecacht und beim Schreiben invalidiert.
// factory/lib/router.mjs
//   Key-Zustand wird nur geschrieben, wenn er sich geaendert hat.
//   429 sofort, sonst hoechstens alle 400ms. inflight bleibt Prozesszustand.

import { join } from 'node:path'
import { swap, requireRoot } from './kanon.mjs'

const POLICY_ROLES_FROM = `  publish: 'publish',
  'post-commit': 'publish',
}`

const POLICY_ROLES_TO = `  publish: 'publish',
  'post-commit': 'publish',
  orchestrator: 'orchestration',
  'department-manager': 'orchestration',
  'team-lead': 'orchestration',
}`

const POLICY_WEIGHTS_FROM = `export const DEFAULT_WEIGHTS = Object.freeze({
  quality: 0.4,
  reliability: 0.22,
  speed: 0.12,
  efficiency: 0.08,
  availability: 0.18,
})`

const POLICY_WEIGHTS_TO = `export const DEFAULT_WEIGHTS = Object.freeze({
  quality: 0.4,
  reliability: 0.22,
  speed: 0.12,
  efficiency: 0.08,
  availability: 0.18,
})

// Kritischer Pfad (Orchestrator) gewichtet Geschwindigkeit hoeher als Recherche.
// Review bleibt qualitats-lastig. Die Summe bleibt 1, damit vectorScore
// vergleichbar bleibt.
export const SCOPE_WEIGHTS = Object.freeze({
  orchestration: { quality: 0.28, reliability: 0.24, speed: 0.26, efficiency: 0.1, availability: 0.12 },
  coding: { quality: 0.32, reliability: 0.18, speed: 0.24, efficiency: 0.14, availability: 0.12 },
  research: { quality: 0.46, reliability: 0.2, speed: 0.1, efficiency: 0.08, availability: 0.16 },
  review: { quality: 0.44, reliability: 0.26, speed: 0.08, efficiency: 0.06, availability: 0.16 },
  test: { quality: 0.28, reliability: 0.3, speed: 0.18, efficiency: 0.08, availability: 0.16 },
  planning: { quality: 0.42, reliability: 0.24, speed: 0.12, efficiency: 0.06, availability: 0.16 },
  general: { quality: 0.4, reliability: 0.22, speed: 0.12, efficiency: 0.08, availability: 0.18 },
  publish: { quality: 0.36, reliability: 0.28, speed: 0.12, efficiency: 0.08, availability: 0.16 },
})

export function resolveWeights(scope, stored = null) {
  const weights = { ...DEFAULT_WEIGHTS, ...(SCOPE_WEIGHTS[scope] || {}) }
  const apply = (source) => {
    if (!source || typeof source !== 'object' || Array.isArray(source)) return
    for (const key of VECTOR_DIMENSIONS) {
      const n = Number(source[key])
      if (Number.isFinite(n)) weights[key] = Math.max(0, Math.min(1, n))
    }
  }
  if (stored && typeof stored === 'object') {
    apply(stored.base)
    apply(stored.scopes?.[scope])
  }
  return weights
}`

const ROUTER_IMPORT_FROM = `  rankCandidates,
  scoreKey,
  vectorScore,
} from './routing-policy.mjs'`

const ROUTER_IMPORT_TO = `  rankCandidates,
  resolveWeights,
  SCOPE_WEIGHTS,
  scoreKey,
  vectorScore,
} from './routing-policy.mjs'`

const LOAD_SCORES_FROM = `  return out
}

// Kandidaten sind nur Provider, die fuer diesen Job ueberhaupt in Frage kommen.`

const LOAD_SCORES_TO = `  return out
}

const SCORE_CACHE_MS = 1000
const scoreCache = new Map()
const WEIGHT_META = 'routing_weights'
let weightCache = { raw: undefined, value: null }

function loadScoresCached(scope) {
  const hit = scoreCache.get(scope)
  if (hit && Date.now() - hit.at < SCORE_CACHE_MS) return hit.scores
  const scores = loadScores(scope)
  scoreCache.set(scope, { at: Date.now(), scores })
  return scores
}

export function weightsFor(scope) {
  let raw = ''
  try {
    raw = get('SELECT value FROM meta WHERE key = ?', WEIGHT_META)?.value || ''
  } catch {
    raw = ''
  }
  if (!raw) {
    raw = JSON.stringify({ scopes: SCOPE_WEIGHTS })
    try {
      run(
        'INSERT INTO meta(key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING',
        WEIGHT_META,
        raw,
      )
    } catch {
      raw = ''
    }
  }
  if (weightCache.raw !== raw) {
    let parsed = null
    try { parsed = raw ? JSON.parse(raw) : null } catch { parsed = null }
    weightCache = { raw, value: parsed }
  }
  return resolveWeights(scope, weightCache.value)
}

// Kandidaten sind nur Provider, die fuer diesen Job ueberhaupt in Frage kommen.`

const CHOOSE_FROM = `  const scope = classifyTask(role, task)
  const scores = loadScores(scope)`

const CHOOSE_TO = `  const scope = classifyTask(role, task)
  const scores = loadScoresCached(scope)`

const RANK_FROM = `  const ranked = rankCandidates(candidates, { scope, scores, assigned: assignedNow })`

const RANK_TO = `  const ranked = rankCandidates(candidates, { scope, scores, assigned: assignedNow, weights: weightsFor(scope) })`

const INVALIDATE_FROM = `  })
  return { scope, provider, model, vector: next, key }
}`

const INVALIDATE_TO = `  })
  scoreCache.delete(scope)
  return { scope, provider, model, vector: next, key }
}`

const PERSIST_FROM = `function persist(id, entry) {
  tx(() => {
    run(
      \`INSERT INTO routing(key_id, state, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at\`,
      id,
      JSON.stringify(entry),
      nowIso(),
    )
  })
}`

const PERSIST_TO = `const persistPending = new Map()
const persistWritten = new Map()

function persistedState(entry) {
  return JSON.stringify({ ...entry, inflight: 0, rpm: entry.rpm, tokens: entry.tokens })
}

function flushPersist(id) {
  const pending = persistPending.get(id)
  persistPending.delete(id)
  if (!pending) return
  if (pending.timer) clearTimeout(pending.timer)
  const json = persistedState(pending.entry)
  if (persistWritten.get(id) === json) return
  persistWritten.set(id, json)
  tx(() => {
    run(
      \`INSERT INTO routing(key_id, state, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at\`,
      id,
      json,
      nowIso(),
    )
  })
}

function persist(id, entry, immediate = false) {
  const json = persistedState(entry)
  if (persistWritten.get(id) === json && !persistPending.has(id)) return
  const pending = persistPending.get(id) || { entry, timer: null }
  pending.entry = entry
  if (immediate) {
    persistPending.set(id, pending)
    flushPersist(id)
    return
  }
  if (!pending.timer) {
    pending.timer = setTimeout(() => flushPersist(id), 400)
  }
  persistPending.set(id, pending)
}`

const OBSERVE_FROM = `  persist(keyId(providerId, index), s)
}`

const OBSERVE_TO = `  persist(keyId(providerId, index), s, status === 429)
}`

function main() {
  const root = requireRoot(process.argv[2])
  console.log('Patch-002 auf ' + root)
  const policy = join(root, 'factory/lib/routing-policy.mjs')
  const model = join(root, 'factory/lib/model-router.mjs')
  const router = join(root, 'factory/lib/router.mjs')
  swap(policy, POLICY_ROLES_FROM, POLICY_ROLES_TO, 'orchestration-Scope fuer Manager')
  swap(policy, POLICY_WEIGHTS_FROM, POLICY_WEIGHTS_TO, 'SCOPE_WEIGHTS + resolveWeights')
  swap(model, ROUTER_IMPORT_FROM, ROUTER_IMPORT_TO, 'Import resolveWeights')
  swap(model, LOAD_SCORES_FROM, LOAD_SCORES_TO, 'Score-Cache und meta.routing_weights')
  swap(model, CHOOSE_FROM, CHOOSE_TO, 'chooseRoute liest den Score-Cache')
  swap(model, RANK_FROM, RANK_TO, 'chooseRoute uebergibt Laufzeit-Gewichte')
  swap(model, INVALIDATE_FROM, INVALIDATE_TO, 'Score-Cache nach Outcome leeren')
  swap(router, PERSIST_FROM, PERSIST_TO, 'Routing-Zustand gebuendelt persistieren')
  swap(router, OBSERVE_FROM, OBSERVE_TO, '429 schreibt sofort, sonst gebuendelt')
  console.log('Patch-002 fertig.')
}

main()
