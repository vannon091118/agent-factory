// Gemeinsamer Delegationspfad fuer Managerrollen. Die HTTP-/Swarm-Schicht
// erzeugt Nutzerjobs direkt; dieser Dienst ist die einzige Stelle, an der ein
// Manager Kindjobs per Tool anlegt. Ein Batch wird vor dem ersten Insert
// vollstaendig validiert und danach atomar ueber enqueueBatch geschrieben.
import { createHash } from 'node:crypto'
import { get } from './db.mjs'
import { assertSessionActive } from './session-repo.mjs'
import { HIERARCHY, MANAGER_ROLES, isFailedJob } from './domain/hierarchy.mjs'

// Eine Quelle fuer HIERARCHY/MANAGER_ROLES: dispatch.mjs, der Orchestrator und
// die internen Hooks importieren dieselbe reine Tabelle.
export { HIERARCHY, MANAGER_ROLES } from './domain/hierarchy.mjs'

const MAX_CHILDREN = 12
const MAX_TASK = 8000
const MAX_CONTEXT = 20000

function entriesFrom(args = {}) {
  const raw = Array.isArray(args.jobs)
    ? args.jobs
    : [{ role: args.role, task: args.task, context: args.context, replaces_job_id: args.replaces_job_id }]
  if (!raw.length) throw new Error('dispatch_jobs braucht mindestens einen Job')
  if (raw.length > MAX_CHILDREN) throw new Error(`dispatch: maximal ${MAX_CHILDREN} Kinder pro Job`)
  return raw.map((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`dispatch_jobs: Eintrag ${index + 1} ist kein Objekt`)
    }
    const role = String(entry.role || '').trim()
    const task = String(entry.task || '').trim()
    if (!task) throw new Error(`dispatch_jobs: task fehlt bei Eintrag ${index + 1}`)
    return {
      role,
      task: task.slice(0, MAX_TASK),
      context: String(entry.context ?? args.context ?? '').slice(0, MAX_CONTEXT),
      replacesJobId: String(entry.replaces_job_id ?? '').trim() || null,
    }
  })
}

function validateEntries(managerRole, entries) {
  for (const entry of entries) {
    if (!entry.role) throw new Error('dispatch_jobs: role fehlt')
    if (!HIERARCHY[managerRole].includes(entry.role)) {
      throw new Error(`Rolle ${managerRole} darf nicht an ${entry.role} delegieren`)
    }
  }
}

function validateReplacements(context, entries) {
  for (const entry of entries) {
    if (!entry.replacesJobId) continue
    const old = get('SELECT id, role, parent_id, state, exit FROM jobs WHERE id = ?', entry.replacesJobId)
    if (!old || old.parent_id !== context.jobId) {
      throw new Error(`dispatch: replaces_job_id ${entry.replacesJobId} ist kein direktes Kind dieses Jobs`)
    }
    if (old.role !== entry.role) {
      throw new Error(`dispatch: replaces_job_id ${old.id} hat Rolle ${old.role}, der Reparaturjob ${entry.role}`)
    }
    if (!isFailedJob(old)) {
      throw new Error(`dispatch: replaces_job_id ${old.id} ist nicht fehlgeschlagen (${old.state}/${old.exit ?? '-'})`)
    }
  }
}

function checkParent(context) {
  if (!context.jobId) throw new Error('dispatch braucht einen Parent-Job')
  if (!context.sessionId) throw new Error('dispatch braucht eine Session')
  const parent = get('SELECT id, role, session_id, state, cancel_requested, mission_id, revision FROM jobs WHERE id = ?', context.jobId)
  if (!parent) throw new Error(`dispatch: Parent-Job ${context.jobId} unbekannt`)
  if (String(parent.role || '').toLowerCase() !== String(context.role || '').toLowerCase()) {
    throw new Error('dispatch: Parent-Rolle passt nicht zur aufrufenden Rolle')
  }
  if (String(parent.session_id || '') !== String(context.sessionId)) {
    throw new Error('dispatch: Parent-Job gehoert nicht zu dieser Session')
  }
  if (!['queued', 'running'].includes(parent.state)) {
    throw new Error(`dispatch: Parent-Job ist nicht aktiv (${parent.state})`)
  }
  // Ein abgebrochener Manager darf in seinem letzten Schritt keine neuen
  // Kinder mehr erzeugen. Sonst ueberlebt alte Arbeit den Scope-Wechsel und
  // laeuft unter der verworfenen Revision weiter.
  if (Number(parent.cancel_requested) === 1) {
    throw new Error('dispatch: Parent-Job ist abgebrochen; keine neuen Kinder')
  }
  assertSessionActive(context.sessionId, {
    missingCode: 'bad_request',
    missingMessage: 'dispatch: Session unbekannt',
    inactiveCode: 'bad_request',
    closedMessage: 'dispatch: Session ist geschlossen',
    archivedMessage: 'dispatch: Session ist geschlossen',
  })
  return parent
}

function resultFor(existing, sessionId) {
  return {
    id: existing.id,
    role: existing.role,
    state: existing.state,
    sessionId,
    parentId: existing.parent_id,
  }
}

// Der Dedupe-Schluessel ist die Identitaet eines Handoffs: derselbe Parent,
// dieselbe Rolle, dieselbe Aufgabe (der Schritt) und dieselbe Reparatur-ID.
// Step/Deps haben im Dispatch-Eingang heute kein eigenes Feld; sie zu erfinden
// waere eine zweite Wahrheit. `task` ist die vorhandene Schritt-Identitaet.
function dedupeKeyFor(parentId, entry) {
  // `context` gehoert in die Identitaet: zwei Kinder mit demselben Task-Text,
  // aber unterschiedlichem Auftragskontext (z. B. zwei Dateien) sind nicht
  // derselbe Handoff. Ohne ihn verschluckt ein Replay echte Arbeit.
  const digest = createHash('sha1')
    .update(`${entry.task}\u0000${entry.context || ''}\u0000${entry.replacesJobId || ''}`)
    .digest('hex')
    .slice(0, 20)
  return `dispatch:${parentId}:${entry.role}:${digest}`
}

function planEntries(context, entries, parent = {}) {
  const resolved = []
  const pending = []
  const byKey = new Map()
  for (const entry of entries) {
    // Dieselbe Identitaet wie der persistente Schluessel — inklusive Kontext.
    // Vorher fehlte der Kontext nur hier: zwei Eintraege desselben Batches mit
    // gleichem Task-Text, aber verschiedenem Auftragskontext (zwei Dateien)
    // fielen zusammen, waehrend ein Replay sie korrekt getrennt haette.
    const key = dedupeKeyFor(context.jobId, entry)
    if (byKey.has(key)) {
      const duplicate = byKey.get(key)
      resolved.push({ slot: duplicate.slot, deduped: true })
      continue
    }
    const dedupeKey = dedupeKeyFor(context.jobId, entry)
    const existing = get('SELECT id, role, state, parent_id FROM jobs WHERE dedupe_key = ? LIMIT 1', dedupeKey)
      // Altbestand ohne Schluessel: gleiche Aufgabe unter demselben Parent.
      // Nur fuer Zeilen ohne `dedupe_key` — sonst wuerde dieser Fallback den
      // Kontext ignorieren und echte parallele Kinder verschlucken.
      || get(
        `SELECT id, role, state, parent_id FROM jobs
          WHERE parent_id = ? AND role = ? AND task = ? AND COALESCE(replaces_job_id, '') = ?
            AND dedupe_key IS NULL
          LIMIT 1`,
        context.jobId,
        entry.role,
        entry.task,
        entry.replacesJobId || '',
      )
    if (existing) {
      const planned = { slot: resultFor(existing, context.sessionId), deduped: true }
      byKey.set(key, planned)
      resolved.push(planned)
      continue
    }
    const slot = { id: null, role: entry.role, state: 'queued', sessionId: context.sessionId, parentId: context.jobId }
    const planned = { slot, deduped: false }
    byKey.set(key, planned)
    resolved.push(planned)
    pending.push({
      input: {
        ...entry,
        sessionId: context.sessionId,
        parentId: context.jobId,
        // Das Kind erbt die Missionsbindung des Parents. Sonst kennt es die
        // Revision nicht, unter der es arbeitet, und die Null-Kind-Regel im
        // Gate kann Missionsbaeume nicht von Test-Fixtures unterscheiden.
        missionId: parent.mission_id || null,
        revision: parent.mission_id ? Number(parent.revision) || 1 : null,
        dedupeKey,
      },
      slot,
    })
  }
  return { resolved, pending }
}

export async function dispatchJobs(context = {}, args = {}) {
  const managerRole = String(context.role || '').toLowerCase()
  if (!MANAGER_ROLES.has(managerRole)) {
    throw new Error('dispatch ist nur fuer Managerrollen erlaubt')
  }
  const entries = entriesFrom(args)
  validateEntries(managerRole, entries)

  const { enqueueBatch } = await import('./orchestrator.mjs')
  let planned = null
  const created = await enqueueBatch([], {
    guard: () => {
      // Parent, Dedupe, Max-12 und Inserts laufen in derselben Transaktion.
      const parent = checkParent(context)
      validateReplacements(context, entries)
      planned = planEntries(context, entries, parent)
      const childCount = Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', context.jobId)?.n || 0)
      if (childCount + planned.pending.length > MAX_CHILDREN) {
        throw new Error(`dispatch: maximal ${MAX_CHILDREN} Kinder pro Job`)
      }
      return planned.pending.map(({ input }) => input)
    },
  })
  for (const [index, job] of created.entries()) {
    const slot = planned.pending[index].slot
    slot.id = job.id
    slot.role = job.role
    slot.state = job.state
    slot.sessionId = job.sessionId
    slot.parentId = job.parentId
  }

  const jobs = planned.resolved.map(({ slot, deduped }) => ({ ...slot, deduped }))
  if (!Array.isArray(args.jobs)) return jobs[0]
  return { jobs, count: jobs.length, created: planned.pending.length }
}
