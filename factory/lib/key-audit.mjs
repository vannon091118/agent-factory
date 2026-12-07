// Optionaler Audit aller hinterlegten API-Keys: jeder Key wird einzeln
// geprueft, das Ergebnis bleibt mit Zeitstempel, Fingerprint und Herkunft in
// SQLite. Der Wert selbst wird nie gespeichert, nie geloggt, nie zurueckgegeben.
import { createHash } from 'node:crypto'
import { effectiveEnv, resolveEnv } from './env.mjs'
import { keyParts } from './keys.mjs'
import { getProvider, modelIsValid, providerKeys, providers } from './providers.mjs'
import { testKey } from './keycheck.mjs'
import { all, run, tx } from './db.mjs'
import { newId, nowIso } from './store.mjs'
import { badRequest as bad, conflict } from './domain/errors.mjs'

const MAX_KEYS = 32
let auditing = false

// 64 Bit aus SHA-256 reichen, um denselben Key ueber Monate wiederzuerkennen;
// der Wert ist daraus nicht rekonstruierbar.
export function keyFingerprint(value) {
  const raw = String(value ?? '')
  if (!raw) return null
  return `sha256:${createHash('sha256').update(raw).digest('hex').slice(0, 16)}`
}

// Der Audit prueft genau den Pool, den der Router benutzt (`providerKeys`),
// und ordnet jedem Wert seinen Variablennamen zu. Kein zweiter Parser.
function keyEntries(p) {
  if (!p || p.auth === 'none') return []
  const env = effectiveEnv()
  const names = new Map()
  for (const name of p.keyEnv) {
    const raw = Object.prototype.hasOwnProperty.call(env, name) ? env[name] : resolveEnv(name).value
    for (const key of keyParts(raw, 9)) if (!names.has(key)) names.set(key, name)
  }
  return providerKeys(p).slice(0, MAX_KEYS).map((value, index) => ({
    value,
    index,
    // Ein Key aus AGENT_KEYS_FILE hat keinen eigenen Variablennamen; der
    // erste Slot ist dann die ehrlichste Naeherung, der Fingerprint bleibt die Identitaet.
    name: names.get(value) || p.keyEnv[0] || p.id,
  }))
}

function chatOf(result) {
  return (result.checks || []).find((check) => check.check === 'chat') || {}
}

function modelsStatusOf(result) {
  const models = (result.checks || []).find((check) => check.check === 'models')
  return models?.status ?? null
}

function insertRow(entry) {
  run(
    'INSERT INTO key_checks (id, audit_id, checked_at, provider, key_name, key_index, fingerprint, key_length, verdict, model, base_host, chat_status, models_status, latency_ms, detail) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    entry.id,
    entry.auditId,
    entry.checkedAt,
    entry.provider,
    entry.keyName,
    entry.keyIndex,
    entry.fingerprint,
    entry.keyLength,
    entry.verdict,
    entry.model,
    entry.baseHost,
    entry.chatStatus,
    entry.modelsStatus,
    entry.latencyMs,
    entry.detail,
  )
}

// Kein Start, kein Job und kein Statusaufruf loest diesen Lauf aus. Er ist
// optional und explizit: ein Chat-Call je Key, also echte Tokens.
export async function runKeyAudit({ provider = null, model = null } = {}) {
  const wanted = String(provider || '').trim()
  const single = wanted ? getProvider(wanted) : null
  if (wanted && !single) throw bad('Provider unbekannt')
  if (wanted && single.retired) throw bad(`${single.name} ist retired`)
  if (auditing) throw conflict('Key-Audit laeuft bereits')
  auditing = true
  const auditId = newId('audit')
  const startedAt = nowIso()
  try {
    const targets = single ? [single] : providers().filter((p) => !p.retired)
    const results = []
    const skipped = []
    for (const p of targets) {
      if (p.auth === 'none') {
        skipped.push({ provider: p.id, reason: 'keyless' })
        continue
      }
      const entries = keyEntries(p)
      if (!entries.length) {
        skipped.push({ provider: p.id, reason: 'no_key' })
        continue
      }
      const requested = String(model || '').trim()
      const testModel = requested && modelIsValid(p, requested) ? requested : p.defaultModel
      if (!testModel) {
        skipped.push({ provider: p.id, reason: 'no_model' })
        continue
      }
      for (const entry of entries) {
        const outcome = await testKey({ name: entry.name, value: entry.value, providerId: p.id, model: testModel })
        const chat = chatOf(outcome)
        results.push({
          id: newId('keycheck'),
          auditId,
          checkedAt: nowIso(),
          provider: p.id,
          keyName: entry.name,
          keyIndex: entry.index,
          fingerprint: keyFingerprint(entry.value),
          keyLength: String(entry.value).length,
          verdict: outcome.verdict,
          model: outcome.model,
          baseHost: outcome.baseUrlHost || '',
          chatStatus: chat.status ?? null,
          modelsStatus: modelsStatusOf(outcome),
          latencyMs: chat.ms ?? null,
          detail: chat.detail || '',
          checks: outcome.checks,
        })
      }
    }
    tx(() => {
      for (const row of results) insertRow(row)
    })
    return {
      auditId,
      startedAt,
      finishedAt: nowIso(),
      provider: wanted || null,
      results,
      skipped,
      summary: {
        providers: new Set(results.map((row) => row.provider)).size,
        keys: results.length,
        valid: results.filter((row) => row.verdict === 'valid').length,
        invalid: results.filter((row) => row.verdict === 'invalid').length,
        unreachable: results.filter((row) => row.verdict === 'unreachable').length,
        unknown: results.filter((row) => row.verdict === 'unknown').length,
        skipped: skipped.length,
      },
    }
  } finally {
    auditing = false
  }
}

function rowShape(row) {
  return {
    id: row.id,
    auditId: row.audit_id,
    checkedAt: row.checked_at,
    provider: row.provider,
    keyName: row.key_name,
    keyIndex: row.key_index,
    fingerprint: row.fingerprint,
    keyLength: row.key_length,
    verdict: row.verdict,
    model: row.model,
    baseHost: row.base_host,
    chatStatus: row.chat_status,
    modelsStatus: row.models_status,
    latencyMs: row.latency_ms,
    detail: row.detail,
  }
}

export function keyCheckHistory({ provider = null, keyName = null, limit = 200 } = {}) {
  const cap = Math.max(1, Math.min(Number(limit) || 200, 1000))
  const where = []
  const params = []
  if (provider) {
    where.push('provider = ?')
    params.push(String(provider))
  }
  if (keyName) {
    where.push('key_name = ?')
    params.push(String(keyName))
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : ''
  return all(`SELECT * FROM key_checks ${clause} ORDER BY checked_at DESC, rowid DESC LIMIT ?`, ...params, cap).map(rowShape)
}

// Langzeit-Gueltigkeit: Fingerprint plus Provider ist der Schluessel, nicht
// der Variablenname. Ein neuer Key in derselben Variable erbt deshalb keine
// alte Historie, ein alter Erfolg ueberdeckt keinen frischen Fehlschlag, und
// derselbe Key bei zwei Anbietern bleibt zwei Urteile statt eines gemischten.
// Gezaehlt wird ueber die ganze Tabelle, nicht ueber ein Lesefenster: sonst
// wandert `firstCheckedAt` nach genug Laeufen stillschweigend nach vorn.
export function keyValidity() {
  const aggregates = all(
    'SELECT provider, fingerprint, MIN(checked_at) AS first_checked_at, MAX(checked_at) AS last_checked_at, ' +
      'COUNT(*) AS checks, ' +
      "SUM(CASE WHEN verdict = 'valid' THEN 1 ELSE 0 END) AS valid_count, " +
      "SUM(CASE WHEN verdict = 'invalid' THEN 1 ELSE 0 END) AS invalid_count, " +
      "MAX(CASE WHEN verdict = 'valid' THEN checked_at END) AS last_valid_at, " +
      "MAX(CASE WHEN verdict = 'invalid' THEN checked_at END) AS last_invalid_at " +
      'FROM key_checks GROUP BY provider, fingerprint ORDER BY last_checked_at DESC',
  )
  // Genau die letzte Zeile je (Provider, Fingerprint) traegt das aktuelle
  // Urteil; eine Summe oder ein MAX(verdict) waere hier eine Luege.
  const latest = all(
    'SELECT k.* FROM key_checks k WHERE k.rowid = (' +
      'SELECT x.rowid FROM key_checks x WHERE x.provider = k.provider AND x.fingerprint = k.fingerprint ' +
      'ORDER BY x.checked_at DESC, x.rowid DESC LIMIT 1)',
  )
  const byKey = new Map(latest.map((row) => {
    const shaped = rowShape(row)
    return [`${shaped.provider}\u0000${shaped.fingerprint}`, shaped]
  }))
  return {
    total: aggregates.length,
    keys: aggregates.map((agg) => {
      const row = byKey.get(`${agg.provider}\u0000${agg.fingerprint}`) || {}
      return {
        fingerprint: agg.fingerprint,
        provider: agg.provider,
        keyName: row.keyName || agg.provider,
        keyLength: row.keyLength ?? null,
        checks: agg.checks,
        validCount: agg.valid_count,
        invalidCount: agg.invalid_count,
        // Ein Urteil ohne Beleg gibt es nicht: `current` ist die letzte Zeile.
        lastVerdict: row.verdict || null,
        current: row.verdict || null,
        lastCheckedAt: agg.last_checked_at,
        firstCheckedAt: agg.first_checked_at,
        lastValidAt: agg.last_valid_at,
        lastInvalidAt: agg.last_invalid_at,
        chatStatus: row.chatStatus ?? null,
        models: row.model ? [row.model] : [],
      }
    }),
  }
}

export function keyCheckReport(params = {}) {
  const provider = params.provider ? String(params.provider) : null
  const keyName = params.name ? String(params.name) : null
  // `limit` begrenzt die Liste der Einzelpruefungen; die Gueltigkeit ist immer
  // ein Aggregat ueber die ganze Tabelle und wird nicht beschnitten.
  const limit = params.limit ? Number(params.limit) : 200
  return { checks: keyCheckHistory({ provider, keyName, limit }), validity: keyValidity() }
}
