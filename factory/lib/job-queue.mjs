// Einreihung: die eine Stelle, an der ein Job eine Zeile bekommt.
//
// Der Worker-Pool, der Lauf und die dynamischen Rollen gehoeren dem
// Orchestrator. Damit hier kein Zyklus zurueck entsteht, kommen genau diese
// drei Dinge als Hook herein: `pump`, `runId`, `dynamicRoles`. Der Orchestrator
// konfiguriert sie einmal beim Laden; ohne Konfiguration reiht die Queue ein,
// startet aber nichts — das ist Absicht und nicht still, der einzige Importeur
// ist der Orchestrator.
import { run, tx } from './db.mjs'
import { newId, nowIso } from './store.mjs'
import { trace } from './trace.mjs'
import { listRoles } from './roles.mjs'
import { getSession, boundWorkspace } from './session-repo.mjs'
import { getWorkspace } from './workspaces.mjs'
import { jobShapeProblem } from './domain/job-input.mjs'
import { WRITE_ROLES } from './domain/hierarchy.mjs'

const runtime = {
  pump: () => {},
  runId: () => null,
  dynamicRoles: () => ({}),
}

export function configureJobQueue(hooks = {}) {
  if (typeof hooks.pump === 'function') runtime.pump = hooks.pump
  if (typeof hooks.runId === 'function') runtime.runId = hooks.runId
  if (typeof hooks.dynamicRoles === 'function') runtime.dynamicRoles = hooks.dynamicRoles
  return runtime
}

function queuedJob({ role, task, context = '', model, threadId = null, approvals = [], sessionId = null, parentId = null, workspace = '', replacesJobId = null }) {
  if (!role || !task) throw Object.assign(new Error('role und task sind Pflicht'), { code: 'bad_request' })
  let cleanWorkspace = ''
  if (sessionId) {
    const session = getSession(sessionId)
    if (!session) throw Object.assign(new Error('Session unbekannt'), { code: 'bad_request' })
    if (session.state !== 'active') {
      throw Object.assign(new Error('Session ist geschlossen'), { code: 'bad_request' })
    }
    // Eine Session ist die Bindung. Ein Job darf sie nicht nachtraeglich auf
    // einen anderen Workspace umbiegen; auch ein leerer Session-Workspace ist
    // /project und kein Freibrief fuer einen stillen Fallback.
    cleanWorkspace = boundWorkspace(session, workspace)
  } else if (workspace) {
    cleanWorkspace = getWorkspace(workspace).id
  }
  // Freigaben sind kein Freitext: nur die zwei bekannten Scopes, und
  // test-exec ausschliesslich fuer test-agent. Ein Client kann sich damit
  // keine Testausfuehrung selbst genehmigen.
  // 'edit' gilt nur fuer die Schreibrolle, test-exec nur fuer den test-agent:
  // ein Client kann sich weder Testausfuehrung noch Schreibfreigabe selbst
  // genehmigen, indem er sie beim Anlegen mitgibt.
  const freigaben = [...new Set((Array.isArray(approvals) ? approvals : [approvals]).map((item) => String(item || '').trim()).filter(Boolean))]
    .filter((scope) => scope === 'test'
      || (scope === 'test-exec' && String(role).toLowerCase() === 'test-agent')
      || (scope === 'edit' && WRITE_ROLES.has(String(role).toLowerCase())))
  const job = {
    id: newId('job'),
    role,
    task,
    context,
    model: model || null,
    approvals: freigaben,
    sessionId: sessionId || null,
    workspace: cleanWorkspace || null,
    parentId: parentId || null,
    replacesJobId: replacesJobId || null,
    threadId,
    state: 'queued',
    createdAt: nowIso(),
  }
  return job
}

// Unbekannte Rollen kosten keinen Worker-Slot: sie werden vor der Transaktion
// abgewiesen, nicht erst beim Laden des Prompts.
async function ensureKnownRoles(list = []) {
  if (!list.length) return
  const known = new Set(await listRoles(runtime.dynamicRoles()))
  for (const input of list) {
    const role = String(input?.role || '').trim()
    if (role && !known.has(role)) {
      throw Object.assign(new Error(`Rolle unbekannt: ${role}`), { code: 'bad_request' })
    }
  }
}

export async function enqueueBatch(inputs = [], options = {}) {
  const list = Array.isArray(inputs) ? inputs : [inputs]
  await ensureKnownRoles(list)
  if (!list.length && !options.guard) return []
  // Der optionale guard laeuft INNERHALB derselben BEGIN-IMMEDIATE-Transaktion
  // wie die Inserts. So bleiben Dedupe, Max-12-Pruefung und Schreiben atomar,
  // auch wenn zwei Manager-Tool-Calls gleichzeitig planen. Der guard validiert
  // und liefert die tatsaechlich einzufuegenden Eingaben; ein Fehler rollt
  // alles zurueck, auch bereits geplante Jobs.
  const jobs = tx(() => {
    const finalInputs = options.guard ? options.guard() : list
    // Dieselben Caps wie an der HTTP-Tuer (domain/job-input.mjs). Mission,
    // Manager und Schwarm rufen hier vorbei an server.mjs — ohne diese Pruefung
    // ist nur die Tuer bewacht, nicht das Haus. Die Session-Existenz bleibt
    // Sache der Tuer: intern gibt es Mission-Sessions.
    for (const input of (Array.isArray(finalInputs) ? finalInputs : [finalInputs])) {
      const problem = jobShapeProblem(input)
      if (problem) throw Object.assign(new Error(problem.text), { code: 'bad_request', feld: problem.feld })
    }
    return enqueueBatchInTx(finalInputs)
  })
  for (const job of jobs) await trace('job.queued', { jobId: job.id, role: job.role, threadId: job.threadId, parentId: job.parentId, workspace: job.workspace || null })
  runtime.pump()
  return jobs
}

// Nur fuer Aufrufer, die ihre eigene Transaktion bereits halten. Diese Funktion
// validiert und schreibt synchron; sie darf nicht ausserhalb von tx() laufen.
function enqueueBatchInTx(inputs = []) {
  const list = Array.isArray(inputs) ? inputs : [inputs]
  const jobs = list.map((input) => queuedJob(input || {}))
  for (const job of jobs) {
    run(
      `INSERT INTO jobs(id, run_id, role, task, context, model, thread_id, state, created_at, approvals, session_id, parent_id, workspace, replaces_job_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?, ?, ?)`,
      job.id,
      runtime.runId(),
      job.role,
      job.task,
      job.context,
      job.model,
      job.threadId,
      job.createdAt,
      JSON.stringify(job.approvals),
      job.sessionId,
      job.parentId,
      job.workspace,
      job.replacesJobId,
    )
  }
  return jobs
}

export async function enqueue(input = {}) {
  const [job] = await enqueueBatch([input])
  return job
}
