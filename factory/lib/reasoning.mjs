// Reasoning-Routing: Die Stufe wird nicht aus "mehr ist besser" abgeleitet,
// sondern aus echten terminalen Jobs verglichen. Erst wenn eine Stufe genug
// Stichproben hat, darf sie den heuristischen Startwert ueberstimmen.
import { all, run } from './db.mjs'
import { classifyTask } from './routing-policy.mjs'
import { usageTokens } from './job-ledger.mjs'

export const REASONING_EFFORTS = ['low', 'medium', 'high']
const MIN_SAMPLES = 3
const CACHE_MS = 5000
let cache = { at: 0, rows: [] }

function qualityOf(row) {
  if (String(row.status || '') === 'complete' || String(row.state || '') === 'complete') return 1
  if (String(row.status || '') === 'complete_with_warnings') return 0.8
  return 0
}

function sampleRows({ provider = '', model = '' } = {}) {
  if (Date.now() - cache.at < CACHE_MS) return cache.rows
  const rows = all(
    `SELECT role, task, provider, model, reasoning_effort, state, status, started_at, finished_at, usage
       FROM jobs
      WHERE reasoning_effort IS NOT NULL AND reasoning_effort <> ''
        AND provider IS NOT NULL AND model IS NOT NULL
      ORDER BY finished_at DESC LIMIT 400`,
  ).map((row) => ({
    role: row.role,
    scope: classifyTask(row.role, row.task),
    provider: row.provider,
    model: row.model,
    effort: row.reasoning_effort,
    quality: qualityOf(row),
    tokens: usageTokens(row),
    ms: row.started_at && row.finished_at ? Math.max(0, Date.parse(row.finished_at) - Date.parse(row.started_at)) : 0,
  }))
  cache = { at: Date.now(), rows }
  return rows
}

export function reasoningStats({ provider = '', model = '', scope = '' } = {}) {
  const groups = new Map()
  for (const row of sampleRows()) {
    if (provider && row.provider !== provider) continue
    if (model && row.model !== model) continue
    if (scope && row.scope !== scope) continue
    const key = `${row.scope}|${row.provider}|${row.model}|${row.effort}`
    if (!groups.has(key)) groups.set(key, { scope: row.scope, provider: row.provider, model: row.model, effort: row.effort, attempts: 0, quality: 0, tokens: 0, ms: 0 })
    const group = groups.get(key)
    group.attempts += 1
    group.quality += row.quality
    group.tokens += row.tokens
    group.ms += row.ms
  }
  return [...groups.values()].map((group) => ({
    ...group,
    quality: Number((group.quality / group.attempts).toFixed(4)),
    avgTokens: Math.round(group.tokens / group.attempts),
    avgMs: Math.round(group.ms / group.attempts),
    utility: Number((group.quality / group.attempts - (group.tokens / group.attempts) / 24000 - (group.ms / group.attempts) / 60000).toFixed(4)),
  })).sort((a, b) => a.scope.localeCompare(b.scope) || a.provider.localeCompare(b.provider) || a.model.localeCompare(b.model) || a.effort.localeCompare(b.effort))
}

// Nur als Startwert. Jede Stufe bleibt eine Hypothese, bis der Ledger sie
// verglichen hat; ein unbekanntes Modell bekommt nicht "high" als Belohnung.
export function heuristicEffort({ role = '', task = '', shape = '' } = {}) {
  const scope = classifyTask(role, task)
  const text = String(task || '')
  if (role === 'assistant') return 'low'
  if (text.length < 600 && /\?\s*$/.test(text)) return 'low'
  if (shape === 'deep' || text.length > 5000) return 'high'
  if (/plan|architekt|design|debug|review|analyse|audit|diagnos/.test(scope)) return 'high'
  if (/chat|search|lookup|status/.test(scope)) return 'low'
  if (/implement|edit|test|fix/.test(scope)) return 'medium'
  return 'medium'
}

export function chooseReasoningEffort({ role = '', task = '', shape = '', provider = '', model = '', supportsThinking = false } = {}) {
  if (!supportsThinking) return ''
  const scope = classifyTask(role, task)
  const allRows = reasoningStats({ provider, model, scope })
  const byEffort = new Map()
  for (const row of allRows) {
    if (!byEffort.has(row.effort)) byEffort.set(row.effort, row)
  }
  const enough = [...byEffort.values()].filter((row) => row.attempts >= MIN_SAMPLES)
  if (enough.length >= 2) {
    const low = byEffort.get('low')
    const medium = byEffort.get('medium')
    const high = byEffort.get('high')
    // Overthinking: high kostet mehr, liefert aber keinen messbaren Vorsprung.
    if (high && low && high.attempts >= MIN_SAMPLES && low.attempts >= MIN_SAMPLES
      && high.quality <= low.quality + 0.02 && high.avgTokens > low.avgTokens * 1.1) {
      if (!medium || low.quality >= medium.quality - 0.02) return 'low'
      return 'medium'
    }
    return enough.sort((a, b) => b.utility - a.utility)[0].effort
  }
  return heuristicEffort({ role, task, shape })
}

export function recordReasoningChoice(jobId, effort) {
  if (!jobId || !effort) return
  try { run('UPDATE jobs SET reasoning_effort = ? WHERE id = ?', effort, jobId) } catch {}
  cache.at = 0
}