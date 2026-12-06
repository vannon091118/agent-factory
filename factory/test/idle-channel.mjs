// Der Kanal, der den 1h-Run stumm gemacht hat: eine Nachricht muss einen
// wartenden Manager erreichen, ein Abbruch muss kaskadieren, und eine
// blockierte Mission muss unter neuem Scope fortsetzbar sein. Ohne diesen Test
// haengt die teuerste neue Zeile allein an einer manuellen Probe.
import path from 'node:path'
import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.idle-channel-test')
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
  const { init, shutdown, messageJob, cancelJob, wakesManager, inboxRows, inboxNote } = await import('../lib/orchestrator.mjs')
  await init()
  const { createSession } = await import('../lib/session-repo.mjs')
  const { startMission, updateMissionScope, resumeMission, reportProgress } = await import('../lib/mission.mjs')
  const { all, get, run } = await import('../lib/db.mjs')

  const session = createSession({ name: 'Idle-Kanal', project: 'factory' })
  const at = new Date().toISOString()
  const insertJob = (id, role, state, parentId = null) => run(
    `INSERT INTO jobs(id, role, task, state, created_at, session_id, parent_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id, role, `Kanal-Test ${id}`, state, at, session.id, parentId,
  )

  // 1. Wartender Manager ohne Kinder: Nachricht weckt ihn.
  insertJob('job-wait', 'orchestrator', 'waiting')
  run('INSERT INTO job_waits(job_id, rounds, waiting_at, updated_at) VALUES (?, 1, ?, ?)', 'job-wait', at, at)
  const woken = await messageJob('job-wait', { body: 'Nur den Kanal bauen.' })
  ok('channel.wake', woken.woken === true && get('SELECT state FROM jobs WHERE id = ?', 'job-wait').state === 'queued', JSON.stringify(woken))
  const stored = get(`SELECT COUNT(*) AS n FROM job_inbox WHERE job_id = ? AND consumed_at IS NULL`, 'job-wait')
  ok('channel.stored', Number(stored.n) === 1, String(stored.n))

  // 2. Wartender Manager mit aktivem Kind: Nachricht haelt, kein Wake.
  insertJob('job-wait2', 'orchestrator', 'waiting')
  run('INSERT INTO job_waits(job_id, rounds, waiting_at, updated_at) VALUES (?, 1, ?, ?)', 'job-wait2', at, at)
  insertJob('job-child2', 'department-manager', 'running', 'job-wait2')
  insertJob('job-grandchild2', 'team-lead', 'queued', 'job-child2')
  const held = await messageJob('job-wait2', { body: 'Scope enger.' })
  ok(
    'channel.hold_with_active_child',
    held.woken === false && get('SELECT state FROM jobs WHERE id = ?', 'job-wait2').state === 'waiting',
    JSON.stringify(held),
  )
  ok(
    'channel.hold_stored',
    Number(get(`SELECT COUNT(*) AS n FROM job_inbox WHERE job_id = ? AND consumed_at IS NULL`, 'job-wait2').n) === 1,
  )

  // 3. Abbruch kaskadiert: laufendes Kind bekommt Flag, wartendes wird terminal.
  const cancelled = await cancelJob('job-wait2', { reason: 'Kanal-Test' })
  ok('cancel.parent', cancelled.state === 'cancelled' && cancelled.exit === 98, `${cancelled.state}/${cancelled.exit}`)
  const child = get('SELECT state, cancel_requested FROM jobs WHERE id = ?', 'job-child2')
  ok('cancel.running_child_flag', Number(child.cancel_requested) === 1, JSON.stringify(child))
  const grandchild = get('SELECT state FROM jobs WHERE id = ?', 'job-grandchild2')
  ok('cancel.queued_child', grandchild.state === 'cancelled', String(grandchild.state))

  // 4. Genau einmal zugestellt: was die Assembly liest, sperrt der Schritt-Hook.
  insertJob('job-dup', 'orchestrator', 'waiting')
  run('INSERT INTO job_waits(job_id, rounds, waiting_at, updated_at) VALUES (?, 1, ?, ?)', 'job-dup', at, at)
  await messageJob('job-dup', { body: 'genau einmal' })
  const pending = inboxRows('job-dup')
  const deliveredByAssembly = new Set(pending.map((row) => row.id))
  const secondDelivery = inboxNote('job-dup', deliveredByAssembly)
  ok('inbox.single_delivery', pending.length === 1 && secondDelivery === null, `${pending.length} offen, hook=${secondDelivery === null ? 'null' : 'Text'}`)
  const laterDelivery = inboxNote('job-dup')
  ok('inbox.later_delivery', Boolean(laterDelivery) && laterDelivery.includes('genau einmal'))
  ok('inbox.consumed', inboxRows('job-dup').length === 0)

  // 5. Terminaler Job nimmt keine Nachricht mehr an.
  await rejects('channel.terminal_rejected', () => messageJob('job-wait2', { body: 'zu spaet' }), 'terminal')

  // 4b. Adressierung: Mensch weckt, Agent nur wenn adressiert.
  const { boardPostIn } = await import('../lib/board-repo.mjs')
  const childThread = await boardPostIn(
    { author: 'team-lead', role: 'team-lead', title: 'Kind-Thread', body: 'Arbeit laeuft', mentions: [] },
    async () => null,
  )
  ok(
    'wake.human_in_child_thread',
    wakesManager({ type: 'board.comment', data: JSON.stringify({ threadId: childThread.id, author: 'agent' }) }) === true,
  )
  ok(
    'wake.agent_self_talk_ignored',
    wakesManager({ type: 'board.comment', data: JSON.stringify({ threadId: childThread.id, author: 'team-lead', automatisch: true }) }) === false,
  )
  const addressedThread = await boardPostIn(
    { author: 'team-lead', role: 'team-lead', title: 'Adressiert', body: 'brauche Entscheidung', mentions: ['orchestrator'] },
    async () => null,
  )
  ok(
    'wake.agent_when_addressed',
    wakesManager({ type: 'board.comment', data: JSON.stringify({ threadId: addressedThread.id, author: 'team-lead' }) }) === true,
  )
  ok(
    'wake.delivered_role',
    wakesManager({ type: 'board.delivered', data: JSON.stringify({ role: 'orchestrator' }) }) === true,
  )

  // 5. Scope-Revision einer laufenden Mission: Revision, Bericht, Inbox.
  const started = await startMission({ goal: 'Scope-Revision pruefen', sessionId: session.id })
  const missionId = started.mission.id
  const revised = await updateMissionScope(missionId, {
    scope: 'Nur den Idle-Kanal',
    acceptance: 'Nachricht erreicht den wartenden Job',
    note: 'bitte enger schneiden',
  })
  ok('scope.revision', revised.revision === 2 && revised.scope === 'Nur den Idle-Kanal', `rev=${revised.revision}`)
  ok(
    'scope.report',
    revised.reports.some((report) => String(report.body).includes('enger schneiden')),
    String(revised.reports.length),
  )
  ok(
    'scope.inbox',
    Number(get(`SELECT COUNT(*) AS n FROM job_inbox WHERE job_id = ? AND source = 'scope'`, started.job.id).n) === 1,
  )

  // 6. Bericht ohne Mission: ein Thread pro Rolle, nicht pro Bericht.
  insertJob('job-plain', 'team-lead', 'running')
  await reportProgress({ role: 'team-lead', jobId: 'job-plain' }, { body: 'erster Zwischenstand' })
  await reportProgress({ role: 'team-lead', jobId: 'job-plain' }, { body: 'zweiter Zwischenstand' })
  const threads = all(`SELECT id FROM threads WHERE title = 'Zwischenbericht team-lead'`)
  const comments = threads.length
    ? Number(get(`SELECT COUNT(*) AS n FROM comments WHERE thread_id = ?`, threads[0].id).n)
    : 0
  ok('report.thread_reuse', threads.length === 1 && comments === 2, `${threads.length} Thread(s)/${comments} Kommentar(e)`)

  // 8. Blockierte Mission: Scope aenderbar und unter neuem Scope fortsetzbar.
  run(`UPDATE missions SET state = 'blocked' WHERE id = ?`, missionId)
  const afterBlocked = await updateMissionScope(missionId, { note: 'blockiert, aber korrigierbar' })
  ok('scope.blocked_editable', afterBlocked.revision === 3, `rev=${afterBlocked.revision}`)
  // Der alte Stufenjob laeuft noch (hier: queued). Resume muss ihn ablehnen.
  await rejects('resume.refuses_live_stage', () => resumeMission(missionId, { note: 'zu frueh' }), 'erst abbrechen')
  run(`UPDATE jobs SET state = 'blocked' WHERE id = ?`, started.job.id)
  const resumed = await resumeMission(missionId, { note: 'weiter mit dem neuen Scope' })
  ok(
    'resume.running',
    resumed.mission.state === 'running' && resumed.mission.stage === 'plan',
    `${resumed.mission.state}/${resumed.mission.stage}`,
  )
  ok('resume.job', resumed.job.role === 'orchestrator' && resumed.mission.stages[0].jobId === resumed.job.id)

  await shutdown()
} catch (error) {
  failed += 1
  console.error('FAIL  idle-channel.abort —', error.message)
  console.error(error.stack?.split('\n').slice(0, 6).join('\n'))
}

console.log(failed === 0 ? '\nIdle-Kanal-Pruefungen gruen' : `\n${failed} Idle-Kanal-Pruefung(en) rot`)
process.exitCode = failed ? 1 : 0
