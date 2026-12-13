// Die automatische Integrationslinie: Fetch je Repo, und bei vertrauten
// Repos ein Plan- und Ausfuehrungslauf der Git-QA-Pipeline.
//
// Bewusst duenn: ausgeloest wird sie am Session-Ende (und manuell per
// Aufruf), gedrosselt auf einen Lauf je Zehn-Minuten-Fenster. Jeder
// Fehler landet laut im Trace und im letzten Lauf-Stand (meta), nie
// still: ein Abbruch nach dem Fetch hiesse, der naechste Agent arbeitet
// auf veraltetem Stand, ohne es zu sehen. Rebase und Push bleiben
// Sache der Pipeline (Wegwerf-Worktree, agent/integration/*, Review);
// diese Linie startet sie nur und meldet das Ergebnis.
import { run, withGlobal } from '../db.mjs'
import { trace } from '../trace.mjs'
import { listRepos } from './store.mjs'
import { syncRepo } from './service.mjs'
import { buildIntegrationPlan, createIntegrationRun, repoTrust, startIntegrationRun } from './integration.mjs'

const MIN_INTERVAL_MS = 600000
let lastStartedAt = 0
let running = null

export async function runIntegrationLine({ reason = 'manual', sessionId = null, fetchImpl, reviewFn } = {}) {
  if (running) return { skipped: 'running', reason, at: new Date().toISOString() }
  const startedAt = Date.now()
  if (startedAt - lastStartedAt < MIN_INTERVAL_MS) {
    return { skipped: 'throttled', reason, sinceMs: startedAt - lastStartedAt }
  }
  lastStartedAt = startedAt
  running = withGlobal(() => runIntegrationLineInner({ reason, sessionId, fetchImpl, reviewFn }))
  try {
    return await running
  } finally {
    running = null
  }
}

async function runIntegrationLineInner({ reason, sessionId, fetchImpl, reviewFn }) {
  const results = []
  for (const repo of listRepos()) {
    const entry = { repoId: repo.id, fullName: repo.full_name, fetched: false }
    try {
      await syncRepo(repo.id)
      entry.fetched = true
    } catch (error) {
      entry.error = String(error?.message || error).slice(0, 300)
      results.push(entry)
      await trace('github.integration_line_error', { repoId: repo.id, reason, sessionId, error: entry.error })
      continue
    }
    entry.trusted = repoTrust(repo.id)
    if (entry.trusted) {
      try {
        const plan = await buildIntegrationPlan(repo.id, { fetchImpl })
        const actionable = plan.branches.filter((row) => row.state === 'planned')
        if (actionable.length) {
          const runRow = await createIntegrationRun(repo.id, { fetchImpl })
          entry.runId = runRow.id
          const startedRun = await startIntegrationRun(runRow.id, { fetchImpl, reviewFn })
          entry.state = startedRun.state
        } else {
          entry.action = 'none'
        }
      } catch (error) {
        entry.runError = String(error?.message || error).slice(0, 300)
        await trace('github.integration_line_run_error', { repoId: repo.id, reason, sessionId, error: entry.runError })
      }
    }
    results.push(entry)
  }
  const summary = { at: new Date().toISOString(), reason, sessionId, repos: results }
  await withGlobal(() =>
    run(
      `INSERT INTO meta(key, value) VALUES ('integration_last_line', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      JSON.stringify(summary),
    ),
  )
  await trace('github.integration_line', {
    reason, sessionId,
    repos: results.map((row) => ({
      repoId: row.repoId, fetched: row.fetched, trusted: row.trusted || false,
      state: row.state || null, runId: row.runId || null,
      error: row.error || row.runError || null,
    })),
  })
  return summary
}
