// Ausfuehrung der Git-QA-Pipeline: Worktrees, Rebase, Push, PR.
// Bewusste Trennung von integration.mjs (Plan, Review, Risiken):
// der Plan ist lesbar und pruebar, die Ausfuehrung fasst den Baum an.
import path from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { DATA_DIR, run } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { escalate } from '../escalations.mjs'
import { trace } from '../trace.mjs'
import { repoById, worktreeSlug } from './store.mjs'
import { createPullRequest } from './service.mjs'
import {
  INTEGRATION_PREFIX, getIntegrationRun, modelReview, parallelCap, reviewIntegrationRun, riskSpec, waveSegments,
} from './integration.mjs'

const execFileAsync = promisify(execFile)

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

// Welche Integrations-Refs existieren schon auf dem Remote? Ein zweiter Lauf
// wuerde sie ueberschreiben; das ist ein Force-Push und braucht Zustimmung.
async function remoteIntegrationRefs(runRow, repo) {
  const names = runRow.branches.map((row) => `${INTEGRATION_PREFIX}${row.branch}`)
  if (!names.length) return []
  const result = await git(['ls-remote', '--heads', 'origin', ...names], repo.local_path, { allowFailure: true })
  if (!result.ok) return []
  const existing = new Set()
  for (const line of String(result.stdout || '').split('\n')) {
    const ref = line.split('\t')[1] || ''
    if (ref.startsWith('refs/heads/')) existing.add(ref.slice('refs/heads/'.length))
  }
  return names.filter((name) => existing.has(name))
}

// Die Zustimmung nennt den zu ueberschreibenden Remote-Branch im Klartext.
// Sie liegt im Review desselben Laufs, damit ein zweiter Lauf sie nicht erbt.
export function approveForcePush(id, { branch, approvedBy = '' } = {}) {
  const runRow = getIntegrationRun(id)
  if (!runRow) throw Object.assign(new Error('Git-QA-Lauf unbekannt'), { code: 'not_found' })
  if (!['planned', 'approved', 'needs_review', 'needs_approval'].includes(runRow.state)) {
    throw Object.assign(
      new Error(`Git-QA-Lauf ist im Zustand ${runRow.state}; Force-Freigabe nicht mehr moeglich`),
      { code: 'conflict' },
    )
  }
  const wanted = String(branch || '').trim()
  const allowed = runRow.branches.map((row) => `${INTEGRATION_PREFIX}${row.branch}`)
  if (!allowed.includes(wanted)) {
    throw Object.assign(
      new Error(`Branch ${wanted || '(leer)'} gehoert nicht zu diesem Lauf`),
      { code: 'bad_request', allowed },
    )
  }
  const review = { ...(runRow.review || {}) }
  const forcePush = Array.isArray(review.forcePush) ? review.forcePush.slice() : []
  if (!forcePush.includes(wanted)) forcePush.push(wanted)
  review.forcePush = forcePush
  review.forcePushBy = String(approvedBy || '').trim() || 'operator'
  review.forcePushAt = nowIso()
  // Der Modell-Review bleibt das Urteil; die Zustimmung schaltet nur den
  // Force-Teil frei. Ist der Lauf noch nicht modellfreigegeben, bleibt er es.
  const state = runRow.state === 'needs_approval' && review.approved === true ? 'approved' : runRow.state
  run('UPDATE github_integration_runs SET state = ?, review = ?, updated_at = ? WHERE id = ?',
    state, JSON.stringify(review).slice(0, 20000), nowIso(), id)
  return getIntegrationRun(id)
}

async function prepareBranch({ run, repo, branch, token, fetchImpl, forceBranches = [] }) {
  if (Number(branch.ahead) <= 0) {
    return { branch: branch.branch, state: 'skipped', error: 'Keine Commits gegen die Basis' }
  }
  if (branch.risk_level >= 4) {
    return { branch: branch.branch, state: 'needs_review', error: 'Merge/Force/Loeschen ist nicht automatisch erlaubt' }
  }
  if (branch.conflict) {
    return { branch: branch.branch, state: 'needs_team', error: 'Konflikt gegen die Basis; Teamentscheidung noetig' }
  }
  const temp = path.join(DATA_DIR, 'github', 'qa', run.id, worktreeSlug(branch.branch))
  const integrationBranch = `${INTEGRATION_PREFIX}${branch.branch}`
  const added = await git(['worktree', 'add', '--detach', temp, `origin/${branch.branch}`], repo.local_path, { allowFailure: true })
  if (!added.ok) return { branch: branch.branch, state: 'failed', error: added.stderr || 'Worktree konnte nicht angelegt werden' }
  // Sauberkeits-Gate vor dem Rebase: der Wegwerf-Worktree muss leer sein.
  // Ein Rebase auf vermuteter Basis wuerde sonst fremde Aenderungen still
  // verschlucken; der Branch bleibt sichtbar bei needs_team stehen.
  const dirty = await git(['status', '--porcelain'], temp, { allowFailure: true })
  if (!dirty.ok || dirty.stdout) {
    await git(['worktree', 'remove', '--force', temp], repo.local_path, { allowFailure: true })
    return { branch: branch.branch, state: 'needs_team', error: `Wegwerf-Worktree nicht sauber (${dirty.ok ? 'Aenderungen vorhanden' : dirty.stderr || 'Status unklar'}); kein Rebase auf vermuteter Basis` }
  }
  // `getIntegrationRun` liefert camelCase; die Zeile aus SQL traegt snake_case.
  // Vorher stand hier nur `run.base_branch` — die Ausfuehrung rebaste gegen
  // `origin/undefined` und meldete das als Konflikt.
  const base = run.baseBranch || run.base_branch
  let rebase = await git(['rebase', `origin/${base}`], temp, { allowFailure: true })
  if (!rebase.ok) {
    await git(['rebase', '--abort'], temp, { allowFailure: true })
    await git(['worktree', 'remove', '--force', temp], repo.local_path, { allowFailure: true })
    return { branch: branch.branch, state: 'needs_team', error: `Rebase-Konflikt; Worktree abgebrochen: ${String(rebase.stderr || rebase.stdout || '').slice(0, 300)}` }
  }
  const checkout = await git(['checkout', '-B', integrationBranch], temp, { allowFailure: true })
  if (!checkout.ok) {
    await git(['worktree', 'remove', '--force', temp], repo.local_path, { allowFailure: true })
    return { branch: branch.branch, state: 'failed', error: checkout.stderr || 'Integrationsbranch konnte nicht angelegt werden' }
  }
  // Standard ist ein normaler Push. Force ueberschreibt einen vorhandenen
  // Remote-Branch und laeuft nur, wenn `approveForcePush` genau diesen Ref
  // namentlich freigegeben hat.
  const force = forceBranches.includes(integrationBranch)
  if (force) {
    await trace('github.qa.force_push', {
      runId: run.id, branch: branch.branch, ref: integrationBranch,
      approvedBy: run.review?.forcePushBy || null,
    })
  }
  const push = await git(
    force
      ? ['push', '--force-with-lease', 'origin', `HEAD:refs/heads/${integrationBranch}`]
      : ['push', 'origin', `HEAD:refs/heads/${integrationBranch}`],
    temp,
    { allowFailure: true },
  )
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
export async function startIntegrationRun(id, { token, fetchImpl, reviewFn = modelReview } = {}) {
  let runRow = getIntegrationRun(id)
  if (!runRow) throw Object.assign(new Error('Git-QA-Lauf unbekannt'), { code: 'not_found' })
  const repo = repoById(runRow.repoId)
  if (Number(repo.factory_trusted || 0) !== 1) {
    throw Object.assign(new Error('GitHub ist diesem Repository nicht anvertraut; Plan bleibt read-only'), { code: 'github_trust_required' })
  }
  if (!['planned', 'approved', 'needs_review'].includes(runRow.state)) {
    throw Object.assign(new Error('Lauf ist nicht mehr im Planstatus'), { code: 'conflict' })
  }
  if (runRow.state !== 'approved') {
    runRow = await reviewIntegrationRun(id, { reviewFn })
    if (runRow.state !== 'approved') {
      const reason = runRow.review?.reason || 'Modellpruefung nicht bestanden'
      throw Object.assign(new Error(`Git-QA nicht freigegeben: ${reason}`), { code: 'github_review_required' })
    }
  }
  // Force ist verboten, solange nicht `approveForcePush` den Ref namentlich
  // freigegeben hat. Die Pruefung steht vor dem Start: kein Branch bekommt
  // einen Worktree, kein Push passiert, und der Zustand ist sichtbar.
  const forceBranches = Array.isArray(runRow.review?.forcePush) ? runRow.review.forcePush : []
  const pending = (await remoteIntegrationRefs(runRow, repo)).filter((name) => !forceBranches.includes(name))
  if (pending.length) {
    const list = pending.map((name) => `origin/${name}`).join(', ')
    const review = {
      ...(runRow.review || {}),
      reason: `Force-Push braucht Zustimmung: ${list} existiert bereits. Freigabe je Branch per POST /api/github/integration/${id}/force.`,
      needsApproval: pending,
    }
    run('UPDATE github_integration_runs SET state = ?, review = ?, updated_at = ? WHERE id = ?',
      'needs_approval', JSON.stringify(review).slice(0, 20000), nowIso(), id)
    throw Object.assign(
      new Error(`Force-Push nicht freigegeben: ${list}`),
      { code: 'github_force_approval_required', branches: pending },
    )
  }
  run('UPDATE github_integration_runs SET state = ?, updated_at = ? WHERE id = ?', 'running', nowIso(), id)
  const byBranch = new Map(runRow.branches.map((row) => [row.branch, row]))
  const waves = Array.isArray(runRow.plan?.waves) && runRow.plan.waves.length
    ? runRow.plan.waves
    : [runRow.branches.map((row) => row.branch)]
  // Dieselbe Grenze wie im Plan. Ein alter Plan mit laengeren Wellen wird in
  // Deckel-Stuecke geteilt; es gibt keinen stillen Schnitt mehr.
  const cap = parallelCap(runRow.plan?.maxParallel ?? runRow.maxParallel)
  let failed = 0
  for (const wave of waves) {
    for (const segment of waveSegments(wave, cap)) {
      const results = await Promise.all(segment.map(async (name) => {
        const row = byBranch.get(name)
        if (!row) return null
        const result = await prepareBranch({ run: runRow, repo, branch: row, token, fetchImpl, forceBranches })
        if (result.state === 'needs_team') {
          try {
            escalate({
              cause: `github.qa_conflict:${runRow.id}:${name}`,
              evidence: JSON.stringify({ runId: runRow.id, repo: repo.full_name, branch: name, error: result.error }),
              severity: 'high',
              owner: 'team',
              nextAction: `Branch ${name} gegen ${runRow.baseBranch} pruefen; Konflikt manuell oder per Team-Modell aufloesen.`,
            })
          } catch (error) {
            await trace('github.qa.escalation_error', { runId: runRow.id, branch: name, error: error.message })
          }
        }
        setBranch(runRow.id, name, {
          state: result.state,
          error: String(result.error || '').slice(0, 1000),
          ...(result.prNumber ? { pr_number: result.prNumber } : {}),
        })
        if (!['complete', 'skipped'].includes(result.state)) failed += 1
        return result
      }))
      await trace('github.qa.wave', { runId: runRow.id, segment, results: results.filter(Boolean) })
    }
  }
  const final = failed ? 'partial' : 'complete'
  run('UPDATE github_integration_runs SET state = ?, updated_at = ? WHERE id = ?', final, nowIso(), id)
  return getIntegrationRun(id)
}
