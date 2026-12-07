// Empirische Reasoning-Stufe: Heuristik als Startwert, Ledger als Vergleich.
// Die Stichproben sind Jobs, keine Modellaufrufe.
import path from 'node:path'
import { rm, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.reasoning')
await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
process.env.FACTORY_DATA_DIR = path.relative(ROOT, TMP)
process.env.FACTORY_DB = path.relative(ROOT, path.join(TMP, 'factory.db'))

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

try {
  const { run, closeDb } = await import('../lib/db.mjs')
  const { chooseReasoningEffort, heuristicEffort, reasoningStats } = await import('../lib/reasoning.mjs')
  const at = new Date(Date.now() - 1000).toISOString()
  const now = new Date().toISOString()
  const add = (id, effort, status, tokens, ms) => run(
    `INSERT INTO jobs(id, role, task, provider, model, state, status, exit, reasoning_effort,
       started_at, finished_at, usage, created_at)
     VALUES (?, 'thinker', 'Plan und Architektur', 'stub', 'stub-model', ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, status === 'complete' ? 'complete' : 'failed', status, status === 'complete' ? 0 : 1,
    effort, at, new Date(Date.now() - 1000 + ms).toISOString(), JSON.stringify({ prompt_tokens: tokens, completion_tokens: 0 }), now,
  )

  ok('heuristic.planning_high', heuristicEffort({ role: 'thinker', task: 'Plan und Architektur' }) === 'high')
  ok('heuristic.chat_low', heuristicEffort({ role: 'assistant', task: 'Was ist 2+2?' }) === 'low')
  ok('heuristic.deep_high', heuristicEffort({ role: 'editor', task: 'x', shape: 'deep' }) === 'high')
  ok('unsupported_none', chooseReasoningEffort({ role: 'thinker', task: 'Plan', supportsThinking: false }) === '')

  for (let i = 0; i < 3; i += 1) add(`low-${i}`, 'low', 'complete', 100, 100)
  for (let i = 0; i < 3; i += 1) add(`high-${i}`, 'high', 'complete', 1000, 100)
  const stats = reasoningStats({ provider: 'stub', model: 'stub-model' })
  ok('stats.grouped', stats.length === 2 && stats.every((row) => row.attempts === 3), JSON.stringify(stats.map((row) => [row.effort, row.attempts])))
  const chosen = chooseReasoningEffort({ role: 'thinker', task: 'Plan und Architektur', provider: 'stub', model: 'stub-model', supportsThinking: true })
  ok('overthinking.picks_low', chosen === 'low', chosen)
  closeDb()
} catch (error) {
  failed += 1
  console.log(`FAIL  unerwartet — ${error.stack || error.message}`)
}

await rm(TMP, { recursive: true, force: true })
if (failed) process.exit(1)
console.log('Reasoning-Pruefungen gruen')