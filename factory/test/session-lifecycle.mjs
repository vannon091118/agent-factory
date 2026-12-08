// Session-Lebenszyklus, persistierter Direktchat und die Terminal-Freigabe.
// Isolierte DB; keine echten Workspace-Dateien, keine Modellaufrufe.
import path from 'node:path'
import { rm, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.session-lifecycle')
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
  const repo = await import('../lib/session-repo.mjs')
  const { run, get, closeDb } = await import('../lib/db.mjs')
  const tools = await import('../lib/factory-tool.mjs')

  const session = repo.createSession({ name: 'Lifecycle', project: 'probe' })
  ok('session.create', session.state === 'active' && session.retentionDays === 30, session.id)
  repo.appendSessionMessage({ sessionId: session.id, role: 'user', body: 'Hallo' })
  repo.appendSessionMessage({ sessionId: session.id, role: 'assistant', body: 'Antwort' })
  const messages = repo.listSessionMessages(session.id)
  ok('chat.persist', messages.length === 2 && messages[1].body === 'Antwort', String(messages.length))

  const archived = repo.archiveSession(session.id)
  const left = Math.round((Date.parse(archived.purgeAfter) - Date.now()) / 86400000)
  ok('archive.state', archived.state === 'archived' && left >= 29 && left <= 30, `days=${left}`)
  ok('archive.restore', repo.restoreSession(session.id).state === 'active')

  // Ein aktiver Job darf eine Session nicht unter laufender Arbeit archivieren.
  run(`INSERT INTO jobs(id, role, task, state, session_id, created_at)
       VALUES ('job-live', 'editor', 'x', 'running', ?, ?)`, session.id, new Date().toISOString())
  let blocked = ''
  try { repo.archiveSession(session.id) } catch (error) { blocked = error.message }
  ok('archive.active_job_blocked', /aktive Auftraege/.test(blocked), blocked)
  run("UPDATE jobs SET state = 'complete' WHERE id = 'job-live'")

  const archivedAgain = repo.archiveSession(session.id)
  run('UPDATE sessions SET purge_after = ? WHERE id = ?', '2000-01-01T00:00:00.000Z', session.id)
  const purged = repo.purgeExpiredSessions()
  ok('purge.expired', purged.includes(session.id) && !get('SELECT id FROM sessions WHERE id = ?', session.id), JSON.stringify(purged))
  ok('purge.workspace_untouched', archivedAgain.workspace === '', 'workspace bleibt Registry-Sache')

  const live = repo.createSession({ name: 'Terminal' })
  const first = await tools.factoryTool({ action: 'run_command', command: 'echo factory' }, { sessionId: live.id, jobId: null })
  ok('permission.requested', first.status === 'approval_required' && first.commandKey === 'echo factory', first.commandKey)
  const denied = tools.decidePermission(first.requestId, { decision: 'deny' })
  ok('permission.denied', denied.request.status === 'denied' && denied.grant === null, denied.request.status)
  const second = await tools.factoryTool({ action: 'run_command', command: 'echo factory' }, { sessionId: live.id, jobId: null })
  ok('permission.deny_blocks', second.status === 'approval_required', second.status)
  tools.decidePermission(second.requestId, { decision: 'allow', scope: 'once' })
  const third = await tools.factoryTool({ action: 'run_command', command: 'echo factory' }, { sessionId: live.id, jobId: null })
  ok('permission.once_executes', third.status === 'ok' && /factory/.test(third.stdout), `${third.status}:${String(third.stdout).trim()}`)
  const fourth = await tools.factoryTool({ action: 'run_command', command: 'echo factory' }, { sessionId: live.id, jobId: null })
  ok('permission.once_consumed', fourth.status === 'approval_required', fourth.status)

  const publish = await tools.factoryTool({ action: 'run_command', command: 'git push origin main' }, { sessionId: live.id, jobId: null })
    .then(() => 'allowed').catch((error) => error.message)
  ok('permission.publish_blocked', /Release-Service/.test(publish), publish)

  // Hartes Loeschen nimmt auch die abgeleitete Arbeit mit: Telemetrie, Ledger
  // und Skill-Impulse duerfen nicht als verwaiste Personenbezuege stehen bleiben.
  const doomed = repo.createSession({ name: 'Doomed', project: 'probe' })
  repo.appendSessionMessage({ sessionId: doomed.id, role: 'user', body: 'verschwindet' })
  const at = new Date().toISOString()
  run(`INSERT INTO jobs(id, role, task, state, session_id, created_at)
       VALUES ('job-doomed', 'editor', 'x', 'complete', ?, ?)`, doomed.id, at)
  run("INSERT INTO agent_work_telemetry(job_id, agent_id, role, created_at) VALUES ('job-doomed', 'agent-1', 'editor', ?)", at)
  run("INSERT INTO progression_ledger(source_key, role, category, outcome, reason, ref_id, created_at) VALUES ('doomed-1', 'editor', 'job', 'complete', 'probe', 'job-doomed', ?)", at)
  run("INSERT INTO skill_impulses(source_key, job_id, role, domain, skill_key, skill_name, action, summary, created_at) VALUES ('doomed-2', 'job-doomed', 'editor', 'planning', 'probe', 'Probe', 'learned', 'probe', ?)", at)
  run(`INSERT INTO jobs(id, role, task, state, session_id, created_at)
       VALUES ('job-keep', 'editor', 'bleibt', 'complete', ?, ?)`, live.id, at)
  run("INSERT INTO agent_work_telemetry(job_id, agent_id, role, created_at) VALUES ('job-keep', 'agent-2', 'editor', ?)", at)
  run("INSERT INTO progression_ledger(source_key, role, category, outcome, reason, ref_id, created_at) VALUES ('keep-1', 'editor', 'job', 'complete', 'probe', 'job-keep', ?)", at)
  run("INSERT INTO skill_impulses(source_key, job_id, role, domain, skill_key, skill_name, action, summary, created_at) VALUES ('keep-2', 'job-keep', 'editor', 'planning', 'probe', 'Probe', 'learned', 'probe', ?)", at)
  const removed = repo.deleteSession(doomed.id)
  ok('delete.returns', removed.deleted === true && removed.workspaceUntouched === null, JSON.stringify(removed))
  ok('delete.messages', !get('SELECT id FROM session_messages WHERE session_id = ?', doomed.id))
  ok('delete.telemetry', !get("SELECT id FROM agent_work_telemetry WHERE job_id = 'job-doomed'"))
  ok('delete.ledger', !get("SELECT id FROM progression_ledger WHERE ref_id = 'job-doomed'"))
  ok('delete.skill_impulse', !get("SELECT id FROM skill_impulses WHERE job_id = 'job-doomed'"))
  ok('delete.keeps_other_session_job', Boolean(get("SELECT id FROM jobs WHERE id = 'job-keep'")))
  ok('delete.keeps_other_telemetry', Boolean(get("SELECT id FROM agent_work_telemetry WHERE job_id = 'job-keep'")))
  ok('delete.keeps_other_ledger', Boolean(get("SELECT id FROM progression_ledger WHERE ref_id = 'job-keep'")))
  ok('delete.keeps_other_skill_impulse', Boolean(get("SELECT id FROM skill_impulses WHERE job_id = 'job-keep'")))
  closeDb()
} catch (error) {
  failed += 1
  console.log(`FAIL  unerwartet — ${error.stack || error.message}`)
}

await rm(TMP, { recursive: true, force: true })
if (failed) process.exit(1)
console.log('Session-/Freigabe-Pruefungen gruen')