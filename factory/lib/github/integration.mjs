// Optional Git-QA pipeline. It is deliberately conservative:
//   - plan is read-only,
//   - execution requires factory_trusted=1,
//   - every rebase happens in a throwaway worktree,
//   - only a new agent/integration/<branch> ref is pushed,
//   - main is never merged or force-pushed,
//   - a conflict is a team escalation, not a guessed edit.
import { DATA_DIR, all, get, run, tx } from '../db.mjs'
import { config, newId, nowIso } from '../store.mjs'
import { escalate } from '../escalations.mjs'
import { trace } from '../trace.mjs'
import { chooseRoute } from '../model-router.mjs'
import { chat } from '../llm.mjs'
import { repoById, worktreeSlug } from './store.mjs'
import { branchOverview, createPullRequest } from './service.mjs'

// Einziger Push-Namensraum der Pipeline: agent/* (Sandbox-Schema des
// Tokens). Force-Pushes sind nur hier erlaubt und werden protokolliert.
export const INTEGRATION_PREFIX = 'agent/integration/'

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
  // A deletion in a feature branch is not a factory deletion: main stays
  // untouched and a human decides the PR. It only blocks when the direction is
  // unclear because the branch also conflicts with the baseline.
  if (Number(branch.deletedFiles) > 0 && branch.conflict) return 5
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

// Stage 3 (push + PR) gets a model review before anything leaves the machine.
// The review is not an "accept all": it must return a JSON verdict, and a
// timeout, a missing route or malformed JSON is a rejection. Stages 0-2 stay
// local; stages 4-5 never auto-approve.
export async function modelReview(run) {
  const task = [
    'Pruefe den folgenden Git-QA-Plan vor einem Push.',
    `Quellbranches duerfen beliebige gueltige Git-Namen haben. Gepusht wird nur der neue Zielbranch ${INTEGRATION_PREFIX}<branch>; danach wird ein PR gegen die Basis geoeffnet.`,
    'Ein Push in einen neuen Integrationsbranch und ein PR loeschen keine Daten. main bleibt unveraendert.',
    'Blockiere nur, wenn der Push selbst unvermeidbar Daten loescht oder die Richtung trotz Kontext unklar ist. Ein Konflikt allein ist kein Datenverlust.',
    'Antworte ausschliesslich mit JSON: {"approved":boolean,"reason":"...","risks":["..."]}.',
    JSON.stringify({ base: run.baseBranch, branches: run.branches.map((row) => ({
      source: row.branch, target: `${INTEGRATION_PREFIX}${row.branch}`,
      ahead: row.ahead, behind: row.behind, changedFiles: row.changedFiles,
      deletedFiles: row.deletedFiles, conflict: Boolean(row.conflict), risk: row.risk_level,
    })) }),
  ].join('\n')
  let selection = null
  try {
    selection = chooseRoute({ role: 'git-integrator', task, config, reserve: false })
  } catch {
    selection = null
  }
  if (!selection) return { approved: false, reason: 'Keine Modellroute fuer die Git-QA-Pruefung', risks: ['no_model_route'] }
  const response = await chat({
    config,
    messages: [
      { role: 'system', content: 'Du bist der Git-Integrator. Du pruefst Plaene, keine Diffs. Du erfindest keine Befunde. Antworte nur als JSON.' },
      { role: 'user', content: task },
    ],
    model: selection.model.id,
    providerId: selection.providerId,
    routes: selection.routes,
    maxSteps: 0,
    limitRpm: Number(config.rpmLimit || 40),
    role: 'git-integrator',
    jobId: null,
    sessionId: null,
    contract: null,
  })
  const match = String(response?.content || '').match(/\{[\s\S]*\}/)
  if (!match) return { approved: false, reason: 'Modellpruefung lieferte kein JSON', risks: ['invalid_review'] }
  let verdict
  try { verdict = JSON.parse(match[0]) } catch { return { approved: false, reason: 'Modellpruefung lieferte kein gueltiges JSON', risks: ['invalid_review'] } }
  return {
    approved: verdict.approved === true,
    reason: String(verdict.reason || '').slice(0, 2000),
    risks: Array.isArray(verdict.risks) ? verdict.risks.slice(0, 20).map((risk) => String(risk).slice(0, 300)) : [],
    provider: response.provider || selection.providerId,
    model: response.model || selection.model.id,
  }
}

function escalateBlocked(runRow) {
  for (const row of runRow.branches.filter((branch) => Number(branch.risk_level) >= 4)) {
    try {
      escalate({
        cause: `github.qa_blocked:${runRow.id}:${row.branch}`,
        evidence: JSON.stringify({
          runId: runRow.id, repo: runRow.plan?.fullName || runRow.repoId, branch: row.branch,
          riskLevel: row.risk_level, deletedFiles: row.deleted_files, conflict: Boolean(row.conflict),
        }),
        severity: 'high',
        owner: 'team',
        nextAction: `Frag das Team: Branch ${row.branch} gegen ${runRow.baseBranch} pruefen. Ohne Teamfreigabe kein Push und kein Reset.`,
      })
    } catch (error) {
      trace('github.qa.escalation_error', { runId: runRow.id, branch: row.branch, error: error.message })
    }
  }
}

export async function reviewIntegrationRun(id, { reviewFn = modelReview } = {}) {
  const runRow = getIntegrationRun(id)
  if (!runRow) throw Object.assign(new Error('Git-QA-Lauf unbekannt'), { code: 'not_found' })
  // Nur vor dem Start pruefen. Ein laufender oder abgeschlossener Lauf darf
  // nicht per Review wieder auf approved springen und ein zweites Mal pushen.
  if (!['planned', 'approved', 'needs_review'].includes(runRow.state)) {
    throw Object.assign(
      new Error(`Git-QA-Lauf ist im Zustand ${runRow.state} und kann nicht geprueft werden`),
      { code: 'conflict' },
    )
  }
  const risks = runRow.branches.map((row) => Number(row.risk_level) || 0)
  const maxRisk = risks.length ? Math.max(...risks) : 0
  if (maxRisk >= 4) {
    escalateBlocked(runRow)
    const branches = runRow.branches.filter((row) => Number(row.risk_level) >= 4).map((row) => row.branch)
    const level = maxRisk >= 5 ? 5 : 4
    const review = {
      approved: false,
      reason: level >= 5
        ? 'Stufe 5: Datenverlust und Konflikt sind zusammen nicht eindeutig. Das Team muss die Richtung entscheiden.'
        : 'Stufe 4: Merge, Force oder Loeschen ist nicht automatisch erlaubt. Das Team muss die Aktion freigeben.',
      risks: branches.map((branch) => 'blocked:' + branch),
      level,
    }
    run(
      'UPDATE github_integration_runs SET state = ?, review = ?, reviewed_at = ?, updated_at = ? WHERE id = ?',
      level >= 5 ? 'blocked' : 'needs_review',
      JSON.stringify(review).slice(0, 20000), nowIso(), nowIso(), id,
    )
    return getIntegrationRun(id)
  }
  let review = { approved: true, reason: 'Stufen 0-2 sind lokal und ohne Push', risks: [] }
  if (maxRisk === 3) {
    try {
      review = await reviewFn(runRow)
    } catch (error) {
      review = { approved: false, reason: `Modellpruefung fehlgeschlagen: ${String(error.message || error).slice(0, 500)}`, risks: ['review_error'] }
    }
  }
  const approved = review?.approved === true
  run(
    'UPDATE github_integration_runs SET state = ?, review = ?, reviewed_at = ?, updated_at = ? WHERE id = ?',
    approved ? 'approved' : 'needs_review',
    JSON.stringify(review || {}).slice(0, 20000), nowIso(), nowIso(), id,
  )
  await trace('github.qa.review', {
    runId: id, approved, maxRisk,
    reason: String(review?.reason || '').slice(0, 300),
    provider: review?.provider || null, model: review?.model || null,
  })
  return getIntegrationRun(id)
}

function branchRow(runId, branch, plan) {
  const risk = riskForBranch(branch)
  const ahead = Number(branch.ahead) || 0
  const state = risk >= 5 ? 'blocked' : risk === 2 ? 'needs_team' : risk >= 4 ? 'needs_review' : ahead === 0 ? 'skipped' : 'planned'
  return {
    runId,
    branch: branch.name,
    head: branch.head || '',
    ahead,
    behind: Number(branch.behind) || 0,
    changedFiles: Number(branch.changedFiles) || 0,
    deletedFiles: Number(branch.deletedFiles) || 0,
    conflict: branch.conflict ? 1 : 0,
    riskLevel: risk,
    action: risk >= 4 ? 'block' : branch.conflict ? 'conflict-review' : ahead === 0 ? 'skip' : 'rebase+pr',
    state,
    prNumber: null,
    error: '',
    updatedAt: nowIso(),
    plan,
  }
}

// Ein Deckel, eine Zahl. Vorher schnitt der Plan mit dem rohen `maxParallel`,
// meldete `min(3, …)` und die Ausfuehrung nahm `slice(0, 3)`: eine Welle konnte
// Branches enthalten, die nie einen Worktree bekamen, und die gemeldete Zahl
// war nicht die ausgefuehrte.
export const PARALLEL_CAP = 3

export function parallelCap(value) {
  const number = Number(value)
  return Math.max(1, Math.min(PARALLEL_CAP, Number.isFinite(number) && number > 0 ? number : PARALLEL_CAP))
}

// Eine gespeicherte Welle kann aus einem alten Plan laenger als der Deckel
// sein. Sie wird dann in Deckel-Stuecke geteilt; kein Branch faellt weg.
export function waveSegments(wave, cap = PARALLEL_CAP) {
  const rows = Array.isArray(wave) ? wave : []
  const size = parallelCap(cap)
  const segments = []
  for (let i = 0; i < rows.length; i += size) segments.push(rows.slice(i, i + size))
  return segments
}

// A plan is a snapshot, not a promise that the remote still looks the same.
// Each branch gets its own row so a later execution cannot silently drop one.
export async function buildIntegrationPlan(repoId, { maxParallel = 3, token, fetchImpl } = {}) {
  const parallel = parallelCap(maxParallel)
  const overview = await branchOverview(repoId, { token, fetchImpl })
  // Local-only branches cannot be rebased from origin/<branch>. They stay in
  // the overview, but the pipeline plan only contains remote material.
  // Integrations-Branches sind Ausgabe der Pipeline, keine Quelle: ohne
  // diese Sperre planten sie sich selbst (agent/integration/agent/...).
  const candidates = overview.branches.filter((branch) => !branch.isBase && branch.hasRemote && Number(branch.ahead) > 0 && !branch.name.startsWith(INTEGRATION_PREFIX))
  const planned = candidates.map((branch) => branchRow('', branch, 'plan'))
  // Clean work first, then conflicts. The order is deterministic: repository
  // owners can read it, and the push sequence is not a side effect of SQL.
  planned.sort((a, b) => a.riskLevel - b.riskLevel || b.ahead - a.ahead || a.branch.localeCompare(b.branch))
  const waves = []
  for (let i = 0; i < planned.length; i += parallel) waves.push(planned.slice(i, i + parallel).map((row) => row.branch))
  return {
    repoId: overview.repoId,
    fullName: overview.fullName,
    baseBranch: overview.baseBranch,
    maxParallel: parallel,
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
  const created = getIntegrationRun(id)
  // Stufe 4/5 braucht keine Modellroute: die Entscheidung ist bereits klar
  // blockiert. Das Verdikt wird sofort gespeichert, damit die UI den Grund
  // zeigt, statt „Prüfung steht aus“ neben einem toten Startknopf zu stellen.
  if (plan.branches.some((row) => row.riskLevel >= 4)) return reviewIntegrationRun(id)
  return created
}

function mapRun(row) {
  if (!row) return null
  let plan = {}
  // Bestand: ein kaputter Plan faellt auf {}; die Zeile bleibt lesbar.
  try { plan = JSON.parse(row.plan || '{}') } catch {}
  return {
    id: row.id,
    repoId: row.repo_id,
    baseBranch: row.base_branch,
    state: row.state,
    maxParallel: Number(row.max_parallel),
    plan,
    review: (() => { try { return JSON.parse(row.review || '{}') } catch { return {} } })(),
    reviewedAt: row.reviewed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    branches: all('SELECT * FROM github_integration_branches WHERE run_id = ? ORDER BY risk_level, branch', row.id),
  }
}

export function getIntegrationRun(id) {
  return mapRun(get('SELECT * FROM github_integration_runs WHERE id = ?', String(id || '')))
}

export function latestIntegrationRun(repoId) {
  const row = get(
    'SELECT * FROM github_integration_runs WHERE repo_id = ? ORDER BY created_at DESC, id DESC LIMIT 1',
    String(repoId || ''),
  )
  return mapRun(row)
}

// Ausfuehrung (Worktrees, Rebase, Push) liegt in integration-exec.mjs;
// die Einkspeicher bleiben hier, damit bestehende Importe weiterlaufen.
export { approveForcePush, startIntegrationRun } from "./integration-exec.mjs";
