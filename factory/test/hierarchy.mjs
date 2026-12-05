// Hierarchie-Beweis: Der Orchestrator delegiert an Abteilungsmanager, diese an
// Teamleads, Teamleads an Entwickler/QA. Keine Rolle darf Ebenen ueberspringen.
import path from 'node:path'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.hierarchy-test')
await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
process.env.FACTORY_DATA_DIR = path.relative(ROOT, TMP)
process.env.FACTORY_DB = path.relative(ROOT, path.join(TMP, 'factory.db'))
process.env.FACTORY_WORKERS = '0'

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}
const rejects = async (name, fn, needle) => {
  try {
    await fn()
    ok(name, false, 'kein Fehler')
  } catch (error) {
    ok(name, String(error.message).includes(needle), error.message)
  }
}

try {
  const { init, shutdown } = await import('../lib/orchestrator.mjs')
  await init()
  const { createSession } = await import('../lib/session-repo.mjs')
  const { execTool, toolDefsFor, HIERARCHY } = await import('../lib/tools.mjs')
  const { all, get, run } = await import('../lib/db.mjs')

  ok('hierarchy.roles', ['orchestrator', 'department-manager', 'team-lead'].every((r) => (HIERARCHY[r] || []).length), JSON.stringify(HIERARCHY))
  ok('hierarchy.tool_orchestrator', toolDefsFor('orchestrator').some((t) => t.function.name === 'dispatch_job'))
  ok('hierarchy.tool_batch', toolDefsFor('orchestrator').some((t) => t.function.name === 'dispatch_jobs'))
  ok('hierarchy.tool_managers', ['department-manager', 'team-lead'].every((role) => { const names = toolDefsFor(role).map((t) => t.function.name); return names.includes('dispatch_job') && names.includes('dispatch_jobs') }))
  ok('hierarchy.tool_editor', !['dispatch_job', 'dispatch_jobs'].some((name) => toolDefsFor('editor').some((t) => t.function.name === name)))
  const testAgentTools = toolDefsFor('test-agent').map((tool) => tool.function.name)
  ok('hierarchy.test_agent_readonly', JSON.stringify([...testAgentTools].sort()) === JSON.stringify(['list_dir', 'read_file', 'search_code']), JSON.stringify(testAgentTools))
  const { loadRole } = await import('../lib/roles.mjs')
  const testAgentPrompt = (await loadRole('test-agent')).text
  const normalizedPrompt = testAgentPrompt.replace(/\s+/g, ' ')
  ok('hierarchy.test_agent_prompt', normalizedPrompt.includes('kein Ausfuehrungswerkzeug') && !normalizedPrompt.includes('## Ausgeführt') && !/Führe [^.]* aus/i.test(normalizedPrompt), 'zusammengesetzter Test-Agent-Prompt behauptet keine Ausfuehrung')
  await rejects('hierarchy.test_agent_write_rejected', () => execTool('write_file', { path: 'factory/test/.hierarchy-test/blocked.txt', content: 'x' }, { role: 'test-agent' }), 'Schreibwerkzeug nur fuer editor')
  const basherPrompt = (await loadRole('basher')).text.replace(/\s+/g, ' ')
  ok('hierarchy.basher_prompt', !basherPrompt.includes('run_command') && !basherPrompt.includes('## Ausgeführt'), 'Basher-Prompt behauptet keine Ausfuehrung')
  const prompts = await Promise.all(['orchestrator', 'department-manager', 'team-lead'].map((role) => readFile(path.join(ROOT, 'factory', 'roles', `${role}.txt`), 'utf8')))
  ok('hierarchy.batch_prompt', prompts.every((text) => text.includes('dispatch_jobs')), 'Rollen-Prompts nennen dispatch_jobs')

  const session = createSession({ name: 'Hierarchie-Beweis', project: 'factory' })
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-parent', 'orchestrator', 'Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )

  const child = await execTool('dispatch_job', {
    role: 'department-manager',
    task: 'Abteilung Entwicklung: pruefe die Session-API.',
  }, { role: 'orchestrator', jobId: 'job-parent', sessionId: session.id })
  ok('hierarchy.dispatch', child.role === 'department-manager' && child.parentId === 'job-parent', JSON.stringify(child))
  const row = get('SELECT role, parent_id, session_id FROM jobs WHERE id = ?', child.id)
  ok('hierarchy.persisted', row?.role === 'department-manager' && row?.parent_id === 'job-parent' && row?.session_id === session.id, JSON.stringify(row))
  const duplicate = await execTool('dispatch_job', {
    role: 'department-manager',
    task: 'Abteilung Entwicklung: pruefe die Session-API.',
  }, { role: 'orchestrator', jobId: 'job-parent', sessionId: session.id })
  ok('hierarchy.dedupe', duplicate.id === child.id && duplicate.deduped === true, JSON.stringify(duplicate))

  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-batch-parent', 'orchestrator', 'Batch-Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )
  const batchArgs = {
    jobs: [
      { role: 'department-manager', task: 'Batch-Abteilung A.' },
      { role: 'department-manager', task: 'Batch-Abteilung B.' },
    ],
  }
  const batch = await execTool('dispatch_jobs', batchArgs, { role: 'orchestrator', jobId: 'job-batch-parent', sessionId: session.id })
  ok('hierarchy.batch_dispatch', batch.count === 2 && batch.created === 2 && batch.jobs.every((job) => job.parentId === 'job-batch-parent' && job.sessionId === session.id), JSON.stringify(batch))
  const batchRows = all('SELECT id, role, parent_id, session_id FROM jobs WHERE parent_id = ? ORDER BY created_at', 'job-batch-parent')
  ok('hierarchy.batch_persisted', batchRows.length === 2 && batchRows.every((row) => row.session_id === session.id), JSON.stringify(batchRows))
  const batchAgain = await execTool('dispatch_jobs', batchArgs, { role: 'orchestrator', jobId: 'job-batch-parent', sessionId: session.id })
  ok('hierarchy.batch_dedupe', batchAgain.created === 0 && batchAgain.jobs.every((job) => job.deduped === true) && batchAgain.jobs.map((job) => job.id).join(',') === batch.jobs.map((job) => job.id).join(','), JSON.stringify(batchAgain))

  const beforeRejected = Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', 'job-batch-parent')?.n || 0)
  await rejects('hierarchy.batch_reject_atomic', () => execTool('dispatch_jobs', {
    jobs: [
      { role: 'department-manager', task: 'darf nicht halb landen' },
      { role: 'editor', task: 'falsche Ebene' },
    ],
  }, { role: 'orchestrator', jobId: 'job-batch-parent', sessionId: session.id }), 'nicht an editor')
  const afterRejected = Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', 'job-batch-parent')?.n || 0)
  ok('hierarchy.batch_atomic', beforeRejected === afterRejected, `${beforeRejected} -> ${afterRejected}`)
  await rejects('hierarchy.batch_reject_role', () => execTool('dispatch_jobs', batchArgs, { role: 'editor', jobId: 'job-batch-parent', sessionId: session.id }), 'Managerrollen')
  await rejects('hierarchy.batch_parent_session', () => execTool('dispatch_jobs', batchArgs, { role: 'orchestrator', jobId: 'job-batch-parent', sessionId: 'session-fremd' }), 'Session')
  await rejects('hierarchy.batch_parent_unknown', () => execTool('dispatch_jobs', batchArgs, { role: 'orchestrator', jobId: 'job-fehlt', sessionId: session.id }), 'unbekannt')
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-role-parent', 'team-lead', 'Rollen-Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )
  await rejects('hierarchy.batch_parent_role', () => execTool('dispatch_jobs', { jobs: [{ role: 'department-manager', task: 'falsche Parent-Rolle' }] }, { role: 'orchestrator', jobId: 'job-role-parent', sessionId: session.id }), 'Parent-Rolle')

  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-dupe-parent', 'orchestrator', 'Dupe-Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )
  const dupeBatch = await execTool('dispatch_jobs', {
    jobs: [
      { role: 'department-manager', task: 'gleicher Batch-Eintrag' },
      { role: 'department-manager', task: 'gleicher Batch-Eintrag' },
    ],
  }, { role: 'orchestrator', jobId: 'job-dupe-parent', sessionId: session.id })
  ok('hierarchy.batch_duplicate_metadata', dupeBatch.created === 1 && dupeBatch.jobs[0].deduped === false && dupeBatch.jobs[1].deduped === true && dupeBatch.jobs[0].id === dupeBatch.jobs[1].id, JSON.stringify(dupeBatch))

  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-parallel-parent', 'orchestrator', 'Parallel-Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )
  const makeParallelBatch = (prefix) => ({
    jobs: Array.from({ length: 7 }, (_, index) => ({ role: 'department-manager', task: `${prefix}-${index}` })),
  })
  const parallel = await Promise.allSettled([
    execTool('dispatch_jobs', makeParallelBatch('parallel-a'), { role: 'orchestrator', jobId: 'job-parallel-parent', sessionId: session.id }),
    execTool('dispatch_jobs', makeParallelBatch('parallel-b'), { role: 'orchestrator', jobId: 'job-parallel-parent', sessionId: session.id }),
  ])
  const parallelRows = Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', 'job-parallel-parent')?.n || 0)
  ok('hierarchy.batch_parallel_cap', parallel.filter((item) => item.status === 'fulfilled').length === 1 && parallel.filter((item) => item.status === 'rejected').length === 1 && parallelRows === 7, JSON.stringify({ states: parallel.map((item) => item.status), parallelRows }))

  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-cap-parent', 'orchestrator', 'Cap-Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )
  for (let index = 0; index < 11; index += 1) {
    run(
      `INSERT INTO jobs(id, role, task, state, created_at, session_id, parent_id)
       VALUES (?, 'department-manager', ?, 'queued', ?, ?, 'job-cap-parent')`,
      `job-cap-${index}`,
      `cap-${index}`,
      new Date().toISOString(),
      session.id,
    )
  }
  const capOk = await execTool('dispatch_jobs', { jobs: [{ role: 'department-manager', task: 'cap-11' }] }, { role: 'orchestrator', jobId: 'job-cap-parent', sessionId: session.id })
  ok('hierarchy.batch_cap_exact', capOk.created === 1 && Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', 'job-cap-parent')?.n) === 12, JSON.stringify(capOk))
  await rejects('hierarchy.batch_cap_reject', () => execTool('dispatch_jobs', { jobs: [{ role: 'department-manager', task: 'cap-12' }] }, { role: 'orchestrator', jobId: 'job-cap-parent', sessionId: session.id }), 'maximal 12')
  ok('hierarchy.batch_cap_unchanged', Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', 'job-cap-parent')?.n) === 12)

  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-rollback-parent', 'orchestrator', 'Rollback-Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )
  run('DROP TRIGGER IF EXISTS hierarchy_batch_abort')
  run(`CREATE TRIGGER hierarchy_batch_abort BEFORE INSERT ON jobs
       WHEN NEW.task = 'trigger-rollback-second'
       BEGIN SELECT RAISE(ABORT, 'hierarchy rollback'); END`)
  try {
    await rejects('hierarchy.batch_rollback', () => execTool('dispatch_jobs', {
      jobs: [
        { role: 'department-manager', task: 'trigger-rollback-first' },
        { role: 'department-manager', task: 'trigger-rollback-second' },
      ],
    }, { role: 'orchestrator', jobId: 'job-rollback-parent', sessionId: session.id }), 'hierarchy rollback')
  } finally {
    run('DROP TRIGGER IF EXISTS hierarchy_batch_abort')
  }
  ok('hierarchy.batch_rollback_clean', Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', 'job-rollback-parent')?.n) === 0)

  const closedSession = createSession({ name: 'Geschlossene Session', project: 'factory' })
  run('UPDATE sessions SET state = ? WHERE id = ?', 'closed', closedSession.id)
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-closed-parent', 'orchestrator', 'Closed-Parent', 'running', ?, ?)`,
    new Date().toISOString(),
    closedSession.id,
  )
  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id, parent_id)
     VALUES ('job-closed-existing', 'department-manager', 'schon vorhanden', 'queued', ?, ?, 'job-closed-parent')`,
    new Date().toISOString(),
    closedSession.id,
  )
  await rejects('hierarchy.batch_closed_session', () => execTool('dispatch_jobs', { jobs: [{ role: 'department-manager', task: 'darf nicht in geschlossene Session' }] }, { role: 'orchestrator', jobId: 'job-closed-parent', sessionId: closedSession.id }), 'Session ist geschlossen')
  await rejects('hierarchy.batch_closed_dedupe', () => execTool('dispatch_jobs', { jobs: [{ role: 'department-manager', task: 'schon vorhanden' }] }, { role: 'orchestrator', jobId: 'job-closed-parent', sessionId: closedSession.id }), 'Session ist geschlossen')

  run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id)
     VALUES ('job-terminal-parent', 'orchestrator', 'Terminal-Parent', 'complete', ?, ?)`,
    new Date().toISOString(),
    session.id,
  )
  await rejects('hierarchy.batch_terminal_parent', () => execTool('dispatch_jobs', { jobs: [{ role: 'department-manager', task: 'darf nicht an terminalen Parent' }] }, { role: 'orchestrator', jobId: 'job-terminal-parent', sessionId: session.id }), 'nicht aktiv')

  const team = await execTool('dispatch_job', {
    role: 'team-lead',
    task: 'Team Edit: kleiner Slice.',
  }, { role: 'department-manager', jobId: child.id, sessionId: session.id })
  ok('hierarchy.second_level', team.parentId === child.id, team.id)

  await rejects('hierarchy.reject_skip', () => execTool('dispatch_job', {
    role: 'editor',
    task: 'darf nicht direkt',
  }, { role: 'orchestrator', jobId: 'job-parent', sessionId: session.id }), 'nicht an editor')

  await rejects('hierarchy.reject_unknown', () => execTool('dispatch_job', {
    role: 'ceo',
    task: 'gibt es nicht',
  }, { role: 'team-lead', jobId: child.id, sessionId: session.id }), 'nicht an ceo')

  await rejects('hierarchy.reject_without_session', () => execTool('dispatch_job', {
    role: 'team-lead',
    task: 'ohne Session',
  }, { role: 'department-manager', jobId: child.id }), 'Session')

  await shutdown()
} catch (error) {
  failed += 1
  console.error(`FAIL  hierarchy.lauf — ${error.stack || error.message}`)
} finally {
  await rm(TMP, { recursive: true, force: true })
}

if (failed) {
  console.error(`${failed} Hierarchie-Pruefung(en) rot`)
  process.exit(1)
}
console.log('Hierarchie-Pruefungen grün')
