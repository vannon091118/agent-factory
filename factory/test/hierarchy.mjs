// Hierarchie-Beweis: Der Orchestrator delegiert an Abteilungsmanager, diese an
// Teamleads, Teamleads an Entwickler/QA. Keine Rolle darf Ebenen ueberspringen.
import path from 'node:path'
import { mkdir, rm } from 'node:fs/promises'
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
  const { get, run } = await import('../lib/db.mjs')

  ok('hierarchy.roles', ['orchestrator', 'department-manager', 'team-lead'].every((r) => (HIERARCHY[r] || []).length), JSON.stringify(HIERARCHY))
  ok('hierarchy.tool_orchestrator', toolDefsFor('orchestrator').some((t) => t.function.name === 'dispatch_job'))
  ok('hierarchy.tool_editor', !toolDefsFor('editor').some((t) => t.function.name === 'dispatch_job'))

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
