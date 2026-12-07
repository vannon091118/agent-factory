// P4-Abnahme: Progressionsdomaene & XP/Level-Ledger (echte SQLite-Datenbasis,
// terminale Ergebnisse vs. 0-XP-Fehler/Polls, Belegketten, Missions-Stufen,
// idempotenter Replay-Schutz, Kalibrierung, /api/progression und Buehnen-/Aktenansicht).
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { register } from 'node:module'
import { createServer } from 'node:http'

// `team.js` importiert im Browser absolute `/ui/*`-Pfade. Ohne den Loader sucht
// Node sie am Dateisystem-Root und der Test stirbt vor der ersten Pruefung.
register(new URL('./ui-app-loader.mjs', import.meta.url))

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.progression-test')

let failed = 0
const ok = (name, cond, detail = '') => {
  if (cond) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
process.env.FACTORY_DATA_DIR = TMP
process.env.FACTORY_DB = path.join(TMP, 'factory.db')

const { run, all, closeDb } = await import('../lib/db.mjs')
const {
  XP_RULES,
  calibrateLevelThresholds,
  levelForXp,
  syncProgression,
  progressionSnapshot,
  agentProgression,
} = await import('../lib/progression.mjs')

// --- 1. Kalibrierungs- und Level-Tests (Level 1-4) ---------------------------
const calBase = calibrateLevelThresholds({ sampleJobs: 3, medianRoleXp: 20 })
const calRich = calibrateLevelThresholds({ sampleJobs: 40, medianRoleXp: 100 })
ok('progression.calibration_adapts_to_history',
  calBase.basis === 'calibrated_baseline' &&
  calBase.thresholds.join(',') === '0,40,140,320' &&
  calRich.basis === 'history_median_calibrated' &&
  calRich.thresholds[3] > calRich.thresholds[2] &&
  levelForXp(0, calBase.thresholds).level === 1 &&
  levelForXp(45, calBase.thresholds).level === 2 &&
  levelForXp(150, calBase.thresholds).level === 3 &&
  levelForXp(400, calBase.thresholds).level === 4,
  `rich=${calRich.thresholds.join('/')}`)

// --- 2. Echte SQLite-Daten einspeisen ---------------------------------------
const now = '2026-12-06T15:00:00.000Z'
run(`INSERT INTO agents (id, role, owner, state, jobs, tokens, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  'ag-orch-1', 'orchestrator', 'main', 'active', 2, 4200, now)
run(`INSERT INTO agents (id, role, owner, state, jobs, tokens, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  'ag-ed-1', 'editor', 'orchestrator', 'active', 3, 9800, now)
run(`INSERT INTO agents (id, role, owner, state, jobs, tokens, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  'ag-th-1', 'thinker', 'orchestrator', 'active', 1, 500, now)

// Trace-Events fuer verknuepfte Event-IDs (#seq)
run(`INSERT INTO events (seq, at, type, data) VALUES (?, ?, ?, ?)`,
  10, now, 'job.end', JSON.stringify({ jobId: 'job-orch-root', role: 'orchestrator', exit: 0 }))
run(`INSERT INTO events (seq, at, type, data) VALUES (?, ?, ?, ?)`,
  11, now, 'job.end', JSON.stringify({ jobId: 'job-ed-clean', role: 'editor', exit: 0 }))
run(`INSERT INTO events (seq, at, type, data) VALUES (?, ?, ?, ?)`,
  12, now, 'job.end', JSON.stringify({ jobId: 'job-th-fail', role: 'thinker', exit: 97 }))
run(`INSERT INTO events (seq, at, type, data) VALUES (?, ?, ?, ?)`,
  13, now, 'board.answered', JSON.stringify({ threadId: 'th-1', role: 'editor' }))
run(`INSERT INTO events (seq, at, type, data) VALUES (?, ?, ?, ?)`,
  14, now, 'mission.stage', JSON.stringify({ missionId: 'mis-1', stage: 'implement' }))

// Jobs: sauber + Contract/Tokens (30 XP), sauber delegiertes Kind (30 XP + 15 XP Delegation fuer orchestrator),
// Warnung (10 XP), laufend (0 XP / nicht terminal), fehlgeschlagen/abgebrochen (0 XP experience_only).
run(`INSERT INTO jobs (id, role, task, context, agent_id, state, status, exit, contract, usage, created_at, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  'job-orch-root', 'orchestrator', 'Plane', '{}', 'ag-orch-1', 'complete', 'complete', 0, '{"ok":true}',
  JSON.stringify({ prompt_tokens: 500, completion_tokens: 300 }), now, '2026-12-06T15:01:00.000Z')

run(`INSERT INTO jobs (id, role, task, context, agent_id, parent_id, state, status, exit, contract, usage, created_at, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  'job-ed-clean', 'editor', 'Baue UI', '{}', 'ag-ed-1', 'job-orch-root', 'complete', 'complete', 0, '{"ok":true}',
  JSON.stringify({ prompt_tokens: 800, completion_tokens: 400 }), now, '2026-12-06T15:02:00.000Z')

run(`INSERT INTO jobs (id, role, task, context, agent_id, state, status, exit, contract, usage, created_at, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  'job-ed-warn', 'editor', 'Pruefe', '{}', 'ag-ed-1', 'complete', 'complete_with_errors', 0, '{"ok":true}',
  JSON.stringify({ prompt_tokens: 200, completion_tokens: 50 }), now, '2026-12-06T15:03:00.000Z')

run(`INSERT INTO jobs (id, role, task, context, agent_id, state, status, exit, contract, usage, created_at, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  'job-th-fail', 'thinker', 'Analysiere', '{}', 'ag-th-1', 'failed', 'failed', 97, null, '{}', now, '2026-12-06T15:04:00.000Z')

run(`INSERT INTO jobs (id, role, task, context, agent_id, state, status, exit, contract, usage, created_at, finished_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  'job-th-cancel', 'thinker', 'Abgebrochen', '{}', 'ag-th-1', 'cancelled', 'cancelled', 98, null, '{}', now, '2026-12-06T15:04:30.000Z')

run(`INSERT INTO jobs (id, role, task, context, agent_id, state, status, exit, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  'job-ed-running', 'editor', 'Laeuft noch', '{}', 'ag-ed-1', 'running', 'running', null, now)

run(`INSERT INTO jobs (id, role, task, context, agent_id, state, status, exit, contract_error, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  'job-ed-contract-invalid', 'editor', 'Contract mit Fehler', '{}', 'ag-ed-1',
  'complete', 'complete', 0, 'Contract-Pruefung fehlgeschlagen', now)

for (let index = 0; index < 12; index += 1) {
  run(`INSERT INTO jobs (id, role, task, context, agent_id, state, status, exit, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    `job-ed-running-${index}`, 'editor', 'Weiterer laufender Auftrag', '{}', 'ag-ed-1',
    'running', 'running', null, now)
}

// Threads + Receipts: vollstaendige Belegkette fuer editor (+12 XP), einfache Antwort fuer orchestrator (+8 XP)
run(`INSERT INTO threads (id, title, author, role, status, mentions, created_at, closed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, 'th-1', 'Review', 'orchestrator', 'editor', 'closed', '[]', now, now)
run(`INSERT INTO receipts (thread_id, role, delivered_at, fetched_at, seen_at, answered_at)
     VALUES (?, ?, ?, ?, ?, ?)`, 'th-1', 'editor', now, now, now, '2026-12-06T15:05:00.000Z')
run(`INSERT INTO receipts (thread_id, role, delivered_at, fetched_at, seen_at, answered_at)
     VALUES (?, ?, ?, ?, ?, ?)`, 'th-1', 'orchestrator', now, null, null, '2026-12-06T15:06:00.000Z')

// Verifizierte Mission-Stufe fuer editor (+20 XP)
run(`INSERT INTO missions (id, session_id, goal, state, stage, stage_index, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, 'mis-1', 'ses-1', 'UI liefern', 'complete', 'done', 4, now, now)
run(`INSERT INTO mission_stages (mission_id, stage, state, job_id, error, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`, 'mis-1', 'implement', 'complete', 'job-ed-clean', null, '2026-12-06T15:07:00.000Z')

for (const [stage, jobId] of [
  ['failed-job', 'job-th-fail'],
  ['cancelled-job', 'job-th-cancel'],
  ['running-job', 'job-ed-running'],
  ['contract-invalid-job', 'job-ed-contract-invalid'],
]) {
  run(`INSERT INTO mission_stages (mission_id, stage, state, job_id, error, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    'mis-1', stage, 'complete', jobId, null, now)
}

// Erster Sync + Idempotenz-Check (wiederholte Aufrufe geben 0 neue Eintraege und 0 Extra-XP)
const sync1 = syncProgression()
const sync2 = syncProgression()
const snap1 = progressionSnapshot()
const snap2 = progressionSnapshot()

const edProg = snap1.agents['ag-ed-1']
const orchProg = snap1.agents['ag-orch-1']
const thProg = snap1.agents['ag-th-1']
const edPool = edProg.skillPool
const thPool = thProg.skillPool

const expectedEdXp = (XP_RULES.job_success.xp + XP_RULES.job_verified_bonus.xp) +
  XP_RULES.job_warn.xp + XP_RULES.receipt_chain_complete.xp + XP_RULES.mission_stage_verified.xp
const expectedOrchXp = (XP_RULES.job_success.xp + XP_RULES.job_verified_bonus.xp) +
  XP_RULES.clean_delegation.xp + XP_RULES.ping_answered.xp

ok('progression.xp_rules_exact',
  edProg.xp === expectedEdXp &&
  orchProg.xp === expectedOrchXp &&
  edProg.level === 2 &&
  orchProg.level === 2,
  `editor=${edProg.xp} XP (Lvl ${edProg.level}), orchestrator=${orchProg.xp} XP (Lvl ${orchProg.level})`)

ok('progression.failures_zero_xp_with_history',
  thProg.xp === 0 &&
  thProg.level === 1 &&
  thProg.stats.failedExperiences === 2 &&
  thProg.history.length === 2 &&
  thProg.history.every((h) => h.xpDelta === 0 && h.outcome === 'experience_only' && h.eventId !== undefined),
  `thinkerXP=${thProg.xp}, history=${thProg.history.length}`)

ok('progression.replay_protection_idempotent',
  sync1.inserted > 0 &&
  sync2.inserted === 0 &&
  snap1.swarm.totalXp === snap2.swarm.totalXp &&
  snap1.swarm.ledgerEntries === snap2.swarm.ledgerEntries,
  `inserted1=${sync1.inserted}, inserted2=${sync2.inserted}, totalXp=${snap2.swarm.totalXp}`)

ok('progression.milestones_and_event_refs',
  edProg.milestones.some((m) => m.id === 'full_receipt_chain') &&
  edProg.milestones.some((m) => m.id === 'mission_contributor') &&
  orchProg.milestones.some((m) => m.id === 'clean_delegation') &&
  edProg.history.some((h) => h.eventId === 11) &&
  edProg.history.some((h) => h.eventId === 13),
  `edMilestones=${edProg.milestones.map((m) => m.id).join(',')}`)

const verifiedStages = all(
  "SELECT source_key FROM progression_ledger WHERE category = 'mission_stage_verified' ORDER BY source_key",
)
ok('progression.mission_stages_require_successful_jobs',
  verifiedStages.length === 1 &&
  verifiedStages[0].source_key === 'mission_stage:mis-1:implement',
  `verified=${verifiedStages.map((row) => row.source_key).join(',')}`)
ok('progression.calibration_counts_terminal_jobs_only',
  snap1.calibration.sampleJobs === 6,
  `sampleJobs=${snap1.calibration.sampleJobs}`)

const singleAgent = agentProgression('ag-ed-1')
ok('progression.agent_detail_lookup', singleAgent.ok && singleAgent.profile.xp === expectedEdXp)
ok('progression.skill_pool_impulses_and_failure_guard',
  Boolean(edPool) && edPool.used >= 2 && edPool.capacity === 4 && edPool.preferredDirections.length === 3 &&
  thPool.used === 0 && thPool.skills.length === 0 && snap1.swarm.skillsCount >= 2 &&
  snap1.recentImpulses.length >= 2 && sync1.skillImpulsesInserted >= 2 && sync2.skillImpulsesInserted === 0,
  `editor=${edPool.used}/${edPool.capacity}, thinker=${thPool.used}, impulses=${snap1.recentImpulses.length}`)

closeDb()

// --- 3. Live HTTP Routes: GET /api/progression & /api/agents/:id/progression -
const portProbe = createServer()
await new Promise((r) => portProbe.listen(0, '127.0.0.1', r))
const PORT = portProbe.address().port
await new Promise((r) => portProbe.close(r))
const BASE = `http://127.0.0.1:${PORT}`

const serverEnv = {
  ...process.env,
  PORT: String(PORT),
  FACTORY_DATA_DIR: TMP,
  FACTORY_DB: path.join(TMP, 'factory.db'),
  FACTORY_WORKERS: '0',
}
delete serverEnv.FACTORY_PORT
const server = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env: serverEnv,
  stdio: 'ignore',
})

let up = false
for (let i = 0; i < 60 && !up; i += 1) {
  try { up = (await fetch(`${BASE}/api/health`)).ok } catch {}
  if (!up) await new Promise((r) => setTimeout(r, 150))
}

try {
  const httpProg1 = await (await fetch(`${BASE}/api/progression`)).json()
  const httpProg2 = await (await fetch(`${BASE}/api/progression`)).json()
  const httpAgent = await (await fetch(`${BASE}/api/agents/ag-ed-1/progression`)).json()
  const httpMiss = await fetch(`${BASE}/api/agents/nonexistent-agent/progression`)
  ok('progression.http_endpoints_and_poll_idempotency',
    up &&
    httpProg1.ok &&
    httpProg1.swarm.totalXp === expectedEdXp + expectedOrchXp &&
    httpProg2.swarm.totalXp === httpProg1.swarm.totalXp &&
    httpAgent.ok &&
    httpAgent.profile.xp === expectedEdXp &&
    httpMiss.status === 404,
    `totalXp=${httpProg1.swarm.totalXp}, missStatus=${httpMiss.status}`)

  const autoFuseRes = await (await fetch(`${BASE}/api/agents/ag-ed-1/skills/auto-fuse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ autoFuse: true }),
  })).json()
  const fuseCandidates = httpAgent.profile.skillPool?.fusionCandidates || []
  const candidate = fuseCandidates[0]
  const fuseRes = candidate ? await (await fetch(`${BASE}/api/agents/ag-ed-1/skills/fuse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skillIds: candidate.skillIds }),
  })).json() : null
  const afterFuseAgent = await (await fetch(`${BASE}/api/agents/ag-ed-1/progression`)).json()
  const secretSkill = afterFuseAgent.profile?.skillPool?.skills?.find((skill) => skill.isSecretPower)
  ok('progression.skill_fusion_and_autofuse_endpoints',
    Boolean(candidate) && autoFuseRes.ok && autoFuseRes.autoFuse === true &&
    fuseRes?.ok && fuseRes.skill?.isSecretPower === true &&
    afterFuseAgent.profile.skillPool.used < httpAgent.profile.skillPool.used &&
    Boolean(secretSkill) && afterFuseAgent.profile.skillPool.autoFuse === true,
    `secret=${secretSkill?.name || 'missing'}, used=${afterFuseAgent.profile.skillPool.used}/${afterFuseAgent.profile.skillPool.capacity}`)

  // --- 4. UI-Darstellung im bestehenden Teamstreifen und in der Agentenakte ---
  const { teamView, teamGrowth, teamDetail } = await import('../ui/team.js')
  const { renderProgressionAkteMarkup, renderSkillPoolAkteMarkup } = await import('../ui/progression.js')
  const { renderAgentSkillStrip } = await import('../ui/graph-scene.js')
  const { computeDynamicLayout, H: GRAPH_HEIGHT } = await import('../ui/graph-geometry.js')
  const highProgSnapshot = {
    ...httpProg1,
    agents: { ...httpProg1.agents, 'ag-ed-1': { ...httpProg1.agents['ag-ed-1'], xp: 380, level: 4, progressPct: 100, nextThreshold: null } },
    roles: { ...httpProg1.roles, editor: { ...httpProg1.roles.editor, xp: 380, level: 4, progressPct: 100, nextThreshold: null } },
  }
  const team = teamView(
    { agents: [{ id: 'ag-ed-1', role: 'editor', state: 'active', jobs: 2, tokens: 1200 }], jobs: [] },
    { threads: [] },
    highProgSnapshot,
  )
  const editor = team.members.find((member) => member.role === 'editor')
  const growthMarkup = teamGrowth(team)
  const detailMarkup = teamDetail(team)
  const dossierMarkup = renderProgressionAkteMarkup(httpAgent)
  ok('progression.ui_team_strip_and_agent_dossier',
    editor?.level === 4 &&
    editor?.xp === 380 &&
    growthMarkup.includes('XP') &&
    growthMarkup.includes('Schwarm') &&
    detailMarkup.includes('Level 4') &&
    detailMarkup.includes('380 XP') &&
    dossierMarkup.includes('Warum hat dieser Agent XP erhalten?') &&
    dossierMarkup.includes('Skill-Pool') &&
    dossierMarkup.includes('#11'),
    'Team-Level/XP und belegte Agentenakte sichtbar')
  const skillStripMarkup = renderAgentSkillStrip({ x: 400, y: 180, skillPool: afterFuseAgent.profile.skillPool })
  ok('progression.ui_graph_skill_slots',
    skillStripMarkup.includes('skill-slot-bar') && skillStripMarkup.includes('data-slots-used') && skillStripMarkup.includes('skill-slot-box') &&
    renderSkillPoolAkteMarkup(afterFuseAgent.profile.skillPool).includes('skill-autofuse-toggle'),
    'Skill-Slots werden als SVG-Graph-Elemente gerendert')
  const layoutNodes = Array.from({ length: 6 }, (_, index) => ({ id: 'layout-' + index, role: 'layout-role-' + index }))
  const layout = computeDynamicLayout({
    nodes: layoutNodes,
    jobs: [],
    pairs: new Map([['layout-role-0|layout-role-1', { from: 'layout-role-0', to: 'layout-role-1', count: 1, state: 'done' }]]),
    nodeOfRole: new Map(layoutNodes.map((node) => [node.role, node.id])),
    roleOfJob: new Map(),
  })
  const lowestSkillStrip = Math.max(...[...layout.posOf.values()].map((position) => position.y + 120))
  ok('progression.ui_graph_skill_slots_fit_viewport',
    layout.posOf.size === 6 && lowestSkillStrip <= GRAPH_HEIGHT,
    `lowestBottom=${lowestSkillStrip}, graphHeight=${GRAPH_HEIGHT}`)
} finally {
  server.kill()
  await new Promise((r) => { server.once('exit', r); setTimeout(r, 2000) })
  if (server.exitCode === null) { try { server.kill('SIGKILL') } catch {} }
  await rm(TMP, { recursive: true, force: true })
}

if (failed) {
  console.log(`Progressions-Pruefungen rot: ${failed} FAIL`)
  process.exitCode = 1
} else {
  console.log('Progressions-Pruefungen gruen')
}
