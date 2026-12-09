// Optional Git-QA pipeline. It is deliberately conservative:
//   - plan is read-only,
//   - execution requires factory_trusted=1,
//   - every rebase happens in a throwaway worktree,
//   - only a new factory/integration/<branch> ref is pushed,
//   - main is never merged or force-pushed,
//   - a conflict is a team escalation, not a guessed edit.
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { DATA_DIR, all, get, run, tx } from '../db.mjs'
import { newId, nowIso } from '../store.mjs'
import { raiseEscalation } from '../escalations.mjs'
import { trace } from '../trace.mjs'
import { repoById, repoSlug, worktreeSlug } from './store.mjs'
import { branchOverview, createPullRequest, syncRepo } from './service.mjs'

const execFileAsync = promisify(execFile)

export const RISK_LEVELS = Object.freeze([
  { level: 0, key: 'read_only', label: 'Lesen', auto: true },
  { level: 1, key: 'analysis', label: 'Analyse', auto: true },
  { level: 2, key: 'isolated_rebase', label: 'Rebase im Wegwerf-Worktree', auto: true },
  { level: 3, key: 'push_pr', label: 'Integrationsbranch + PR', auto: true, review: true },
  { level: 4, key: 'merge_force_delete', label: 'Merge/Force/Loeschen', auto: false, review: true },
  { level: 5, key: 'data_loss_unclear', label: 'Datenverlust, Richtung unklar', auto: false, block: true },
])

export function riskSpec(level) {
  return RISK_LEVELS.find((entry) => entry.level === Number(level)) || RISK_LEVELS[0]
}

export function riskForBranch(branch) {
  if (branch.isBase) return 0
  if (Number(branch.deletedFiles) > 0 && branch.conflict) return 5
  if (Number(branch.deletedFiles) > 0) return 4
  if (branch.conflict) return 2
  if (Number(branch.ahead) > 0) return 3
  return 1
}

export function trustRepo(repoId, trusted) {
  const repo = repoById(repoId)
  run('UPDATE github_repos SET factory_trusted = ? WHERE id = ?', trusted ? 1 : 0, repo.id)
  return { ...repo, factory_trusted: trusted ? 1 : 0 }
}

export function repoTrust(repoId) {
  return Number(repoById(repoId).factory_trusted || 0) === 1
}

function branchRow(runId, branch, plan) {
  const risk = riskForBranch(branch)
  const state = risk >= 5 ? 'blocked' : risk === 2 ? 'needs_team' : risk >= 4 ? 'needs_review' : 'planned'
  return {
    runId,
    branch: branch.name,
    head: branch.head || '',
    ahead: Number(branch.ahead) || 0,
    behind: Number(branch.behind) || 0,
    changedFiles: Number(branch.changedFiles) || 0,
    deletedFiles: Number(branch.deletedFiles) || 0,
    conflict: branch.conflict ? 1 : 0,
    riskLevel: risk,
    action: risk >= 4 ? 'block' : branch.conflict ? 'conflict-review' : 'rebase+pr',
    state,
    prNumber: null,
    error: '',
    updatedAt: nowIso(),
    plan,
  }
}

// A plan is a snapshot, not a promise that the remote still looks the same.
// Each branch gets its own row so a later execution cannot silently drop one.
export async function buildIntegrationPlan(repoId, { maxParallel = 3, token, fetchImpl } = {}) {
  const overview = await branchOverview(repoId, { token, fetchImpl })
  // Local-only branches cannot be rebased from origin/<branch>. They stay in
  // the overview, but the pipeline plan only contains remote material.
  const candidates = overview.branches.filter((branch) => !branch.isBase && branch.hasRemote)
  const planned = candidates.map((branch) => branchRow('', branch, 'plan'))
  // Clean work first, then conflicts. The order is deterministic: repository
  // owners can read it, and the push sequence is not a side effect of SQL.
  planned.sort((a, b) => a.riskLevel - b.riskLevel || b.ahead - a.ahead || a.branch.localeCompare(b.branch))
  const waves = []
  for (let i = 0; i < planned.length; i += maxParallel) waves.push(planned.slice(i, i + maxParallel).map((row) => row.branch))
  return {
    repoId: overview.repoId,
    fullName: overview.fullName,
    baseBranch: overview.baseBranch,
    maxParallel: Math.max(1, Math.min(3, Number(maxParallel) || 3)),
    branches: planned,
    waves,
    blocked: planned.filter((row) => row.riskLevel >= 4).map((row) => row.branch),
    needsTeam: planned.filter((row) => row.riskLevel === 2 || row.riskLevel >= 5).map((row) => row.branch),
    createdAt: nowIso(),
  }
}

export async function createIntegrationRun(repoId, { maxParallel = 3, token, fetchImpl } = {}) {
  const repo = repoById(repoId)
  const plan = await buildIntegrationPlan(repo.id, { maxParallel, token, fetchImpl })
  const id = newId('gitqa')
  const at = nowIso()
  tx(() => {
    run(
      `INSERT INTO github_integration_runs(id, repo_id, base_branch, state, max_parallel, plan, created_at, updated_at)
       VALUES (?, ?, ?, 'planned', ?, ?, ?, ?)`,
      id, repo.id, plan.baseBranch, plan.maxParallel, JSON.stringify(plan).slice(0, 200000), at, at,
    )
    for (const row of plan.branches) {
      run(
        `INSERT INTO github_integration_branches
         (run_id, branch, head, ahead, behind, changed_files, deleted_files, conflict,
          risk_level, action, state, error, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)`,
        id, row.branch, row.head, row.ahead, row.behind, row.changedFiles, row.deletedFiles,
        row.conflict, row.riskLevel, row.action, row.state, at,
      )
    }
  })
  return getIntegrationRun(id)
}

function mapRun(row) {
  if (!row) return null
  let plan = {}
  try { plan = JSON.parse(row.plan || '{}') } catch {}
  return {
    id: row.id,
    repoId: row.repo_id,
    baseBranch: row.base_branch,
    state: row.state,
    maxParallel: Number(row.max_parallel),
    plan,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    branches: all('SELECT * FROM github_integration_branches WHERE run_id = ? ORDER BY risk_level, branch', row.id),
  }
}

export function getIntegrationRun(id) {
  return mapRun(get('SELECT * FROM github_integration_runs WHERE id = ?', String(id || '')))
}

async function git(args, cwd, { allowFailure = false, timeoutMs = 120000 } = {}) {
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat' },
      timeout: timeoutMs,
      windowsHide: true,
      maxBuffer: 32 * 1024 * 1024,
      encoding: 'utf8',
    })
    return { ok: true, stdout: String(stdout || '').trim(), stderr: String(stderr || '').trim() }
  } catch (error) {
    const result = { ok: false, stdout: String(error?.stdout || '').trim(), stderr: String(error?.stderr || '').trim() }
    if (!allowFailure) throw Object.assign(new Error(`git ${args[0]}: ${result.stderr || result.stdout || error.message}`), { code: 'github_git_error' })
    return result
  }
}

function setBranch(runId, branch, patch) {
  const fields = Object.keys(patch)
  if (!fields.length) return
  const values = fields.map((key) => patch[key])
  run(`UPDATE github_integration_branches SET ${fields.map((key) => `${key} = ?`).join(', ')}, updated_at = ? WHERE run_id = ? AND branch = ?`,
    ...values, nowIso(), runId, branch)
}

async function prepareBranch({ run, repo, branch, token, fetchImpl }) {
  if (branch.risk_level >= 4) {
    return { branch: branch.branch, state: 'needs_review', error: 'Merge/Force/Loeschen ist nicht automatisch erlaubt' }
  }
  if (branch.conflict) {
    return { branch: branch.branch, state: 'needs_team', error: 'Konflikt gegen die Basis; Teamentscheidung noetig' }
  }
  const temp = path.join(DATA_DIR, 'github', 'qa', run.id, worktreeSlug(branch.branch))
  const integrationBranch = `factory/integration/${branch.branch}`
  const added = await git(['worktree', 'add', '--detach', temp, `origin/${branch.branch}`], repo.local_path, { allowFailure: true })
  if (!added.ok) return { branch: branch.branch, state: 'failed', error: added.stderr || 'Worktree konnte nicht angelegt werden' }
  let rebase = await git(['rebase', `origin/${run.base_branch}`], temp, { allowFailure: true })
  if (!rebase.ok) {
    await git(['rebase', '--abort'], temp, { allowFailure: true })
    await git(['worktree', 'remove', '--force', temp], repo.local_path, { allowFailure: true })
    return { branch: branch.branch, state: 'needs_team', error: 'Rebase-Konflikt; Worktree abgebrochen' }
  }
  const checkout = await git(['checkout', '-B', integrationBranch], temp, { allowFailure: true })
  if (!checkout.ok) {
    await git(['worktree', 'remove', '--force', temp], repo.local_path, { allowFailure: true })
    return { branch: branch.branch, state: 'failed', error: checkout.stderr || 'Integrationsbranch konnte nicht angelegt werden' }
  }
  const push = await git(['push', '--force-with-lease', 'origin', `HEAD:refs/heads/${integrationBranch}`], temp, { allowFailure: true })
  await git(['worktree', 'remove', '--force', temp], repo.local_path, { allowFailure: true })
  if (!push.ok) return { branch: branch.branch, state: 'failed', error: push.stderr || 'Push abgelehnt' }
  let pr = null
  try {
    pr = await createPullRequest(repo.id, {
      token, fetchImpl, head: integrationBranch, base: run.base_branch,
      title: `Integration: ${branch.branch} → ${run.base_branch}`,
      body: `Automatisch vorbereitet von der Factory Git-QA-Pipeline.\n\nQuelle: ${branch.branch}\nBasis: ${run.base_branch}\nRisiko: ${riskSpec(branch.risk_level).label}`,
    })
  } catch (error) {
    return { branch: branch.branch, state: 'failed', error: `Push ok, PR fehlgeschlagen: ${error.message}` }
  }
  return { branch: branch.branch, state: 'complete', prNumber: pr.number || null, error: '' }
}

// Execution is opt-in at the repository level. The original branch is never
// touched; a new integration branch is the only thing pushed.
export async function startIntegrationRun(id, { token, fetchImpl } = {}) {
  const run = getIntegrationRun(id)
  if (!run) throw Object.assign(new Error('Git-QA-Lauf unbekannt'), { code: 'not_found' })
  const repo = repoById(run.repoId)
  if (Number(repo.factory_trusted || 0) !== 1) {
    throw Object.assign(new Error('GitHub ist diesem Repository nicht anvertraut; Plan bleibt read-only'), { code: 'github_trust_required' })
  }
  if (run.state !== 'planned') throw Object.assign(new Error('Lauf ist nicht mehr im Planstatus'), { code: 'conflict' })
  run('UPDATE github_integration_runs SET state = ?, updated_at = ? WHERE id = ?', 'running', nowIso(), id)
  const byBranch = new Map(run.branches.map((row) => [row.branch, row]))
  const waves = Array.isArray(run.plan?.waves) && run.plan.waves.length
    ? run.plan.waves
    : [run.branches.map((row) => row.branch)]
  let failed = 0
  for (const wave of waves) {
    const results = await Promise.all(wave.slice(0, 3).map(async (name) => {
      const row = byBranch.get(name)
      if (!row) return null
      const result = await prepareBranch({ run, repo, branch: row, token, fetchImpl })
      if (result.state === 'needs_team') {
        try {
          raiseEscalation({
            cause: `github.qa_conflict:${run.id}:${name}`,
            evidence: JSON.stringify({ runId: run.id, repo: repo.full_name, branch: name, error: result.error }),
            severity: 'high',
            owner: 'team',
            nextAction: `Branch ${name} gegen ${run.baseBranch} pruefen; Konflikt manuell oder per Team-Modell aufloesen.`,
          })
        } catch (error) {
          await trace('github.qa.escalation_error', { runId: run.id, branch: name, error: error.message })
        }
      }
      setBranch(run.id, name, {
        state: result.state,
        error: String(result.error || '').slice(0, 1000),
        ...(result.prNumber ? { pr_number: result.prNumber } : {}),
      })
      if (result.state !== 'complete') failed += 1
      return result
    }))
    await trace('github.qa.wave', { runId: run.id, wave, results: results.filter(Boolean) })
  }
  const final = failed ? 'partial' : 'complete'
  run('UPDATE github_integration_runs SET state = ?, updated_at = ? WHERE id = ?', final, nowIso(), id)
  return getIntegrationRun(id)
}
