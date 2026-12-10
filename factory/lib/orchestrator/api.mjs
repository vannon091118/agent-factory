// Job-API: Freigabe, Nachricht, Abbruch, Board und Rollenverwaltung. Die
// Funktionen brauchen nur den Orchestrator-Zustand; er kommt als Referenz
// herein, damit dieses Modul nicht zurueckimportieren muss.
import { all, get, run, tx } from '../db.mjs'
import { nowIso, newId } from '../store.mjs'
import { trace } from '../trace.mjs'
import { emitEvent } from '../events/emit.mjs'
import { agentFromRow, jobFromRow } from '../records.mjs'
import { agentStatuses, saveAgentStatus } from '../agent-state.mjs'
import { agentsList as agentsListIn, retireAgentIn, spawnAgentIn } from '../agent-repo.mjs'
import { boardPostIn, threads } from '../board-repo.mjs'
import { boardDigest } from '../board-context.mjs'
import { loadRole, listRoles, roleTemplate } from '../roles.mjs'
import { RELEASE_SCOPES, WRITE_ROLES } from '../domain/hierarchy.mjs'
import { isTerminalState } from '../domain/hierarchy.mjs'
import { recordJobOutcome } from '../model-router.mjs'
import { enqueue } from '../job-queue.mjs'
import { clearWait } from './prompt.mjs'
import { transition } from '../domain/transitions.mjs'
import { classifyForJob } from '../inbox.mjs'
import { escalate } from '../escalations.mjs'
import { wakeParent } from './manager.mjs'
import { appendSessionMessage } from '../session-repo.mjs'

let state = {}

export function configureApi(next) {
  state = next
}
// Der Main-Agent ist die Freigabeinstanz zwischen Nutzer und Schwarm. Eine
// Freigabe muss auch einen bereits laufenden Job erreichen; stepHook liest sie
// beim naechsten Modellschritt aus der DB.
export async function releaseJob(id, input = {}) {
  const row = get('SELECT * FROM jobs WHERE id = ?', id)
  if (!row) throw Object.assign(new Error('Job unbekannt'), { code: 'not_found' })
  const current = jobFromRow(row)
  const incoming = (Array.isArray(input.approvals) ? input.approvals : input.scope ? [input.scope] : ['test'])
    .map((item) => String(item || '').trim())
    .filter(Boolean)
  const invalid = incoming.filter((scope) => !RELEASE_SCOPES.has(scope))
  if (invalid.length) {
    throw Object.assign(new Error(`Freigabe-Scope nicht erlaubt: ${invalid.join(', ')}`), { code: 'bad_request' })
  }
  if (incoming.includes('test-exec') && String(current.role).toLowerCase() !== 'test-agent') {
    throw Object.assign(new Error('test-exec ist nur fuer test-agent erlaubt'), { code: 'bad_request' })
  }
  // 'edit' ist an die Schreibrolle gebunden, wie test-exec an den test-agent.
  if (incoming.includes('edit') && !WRITE_ROLES.has(String(current.role).toLowerCase())) {
    throw Object.assign(new Error('edit ist nur fuer die Schreibrolle erlaubt'), { code: 'bad_request' })
  }
  const merged = [...new Set([...(current.approvals || []), ...incoming])]
  run('UPDATE jobs SET approvals = ? WHERE id = ?', JSON.stringify(merged), id)
  await trace('job.release', { jobId: id, role: current.role, approvals: merged, note: String(input.note || '').slice(0, 300) })
  return jobFromRow(get('SELECT * FROM jobs WHERE id = ?', id))
}

// Der Nutzer spricht mit einem laufenden oder wartenden Manager. Die Nachricht
// wird persistiert, damit sie einen Neustart ueberlebt, und beim naechsten
// Schritt/Resume als User-Message zugestellt.
export async function messageJob(id, input = {}) {
  const row = get('SELECT * FROM jobs WHERE id = ?', id)
  if (!row) throw Object.assign(new Error('Job unbekannt'), { code: 'not_found' })
  const body = String(input.body || '').trim()
  if (!body) throw Object.assign(new Error('body fehlt'), { code: 'bad_request' })
  if (['complete', 'failed', 'blocked', 'cancelled', 'complete_with_errors', 'retired', 'invalid_contract'].includes(row.state)) {
    throw Object.assign(new Error(`Job ist terminal (${row.state}); Nachricht nicht zustellbar`), { code: 'job_terminal' })
  }
  const source = String(input.source || 'user')
  // Klassifikation ist Pflicht, kein Prompt-Hinweis. Unklare Eingaben bleiben
  // als Fall sichtbar, statt still als Scope-Korrektur zu gelten.
  const written = classifyForJob({ jobId: id, body, kind: input.kind, source })
  // Der Job-Inbox-Eintrag ueberlebt den Prozess, aber der Chat liest den
  // Session-Verlauf. Eine Nutzernachricht an einen laufenden Manager muss
  // deshalb auch dort stehen, sonst verschwindet sie beim naechsten Laden.
  if (source === 'user' && row.session_id) {
    appendSessionMessage({
      sessionId: row.session_id,
      role: 'user',
      body,
      meta: { lane: 'message', jobId: id, kind: written.kind, source },
    })
  }
  let parked = false
  if (!written.classified && written.created) {
    escalate({
      missionId: row.mission_id || null,
      jobId: id,
      // Pro Nachricht, nicht pro Mission: zwei unklare Eingaben sind zwei
      // Faelle. Gegen doppelte Zustellung schuetzt `written.created`.
      cause: `input_unclassified:${written.row.id}`,
      evidence: JSON.stringify({ inboxId: written.row.id, source, zeichen: body.length }),
      severity: 'normal',
      owner: 'orchestrator',
      nextAction: 'Nachricht klassifizieren (info|correction|priority|scope|approval|decision) oder verwerfen',
    })
  }
  // Nur eine Entscheidung oder eine echte Freigabe parkt den betroffenen Teil.
  // Ein laufender Manager wartet ueber den Guard; die anderen Klassen laufen
  // weiter und fragen den Nutzer nicht.
  if (['decision', 'approval'].includes(written.kind)) {
    const waiting = transition(id, 'wait', { status: 'waiting_user' })
    parked = waiting.changed
  }
  // Ein wartender Manager belegt keinen Worker. Ohne Wake bleibt die Nachricht
  // bis zum naechsten Kind-Ende liegen; hat er noch aktive Kinder, ist genau
  // das richtig und der Wake scheitert bewusst.
  const woken = row.state === 'waiting' ? await wakeParent(id, 'user_message') : false
  await trace('user.message', {
    jobId: id,
    role: row.role,
    inboxId: written.row.id,
    kind: written.kind,
    created: written.created,
    parked,
    source,
    woken,
    zeichen: body.length,
  })
  return {
    jobId: id,
    inboxId: written.row.id,
    kind: written.kind,
    created: written.created,
    classified: written.classified,
    parked,
    state: get('SELECT state FROM jobs WHERE id = ?', id)?.state || row.state,
    woken,
    pending: true,
  }
}

// Abbruch: queued/waiting werden sofort terminal, ein laufender Job bekommt
// ein Flag. Der stepHook liest es und beendet den Job als cancelled.
export async function cancelJob(id, input = {}) {
  const row = get('SELECT * FROM jobs WHERE id = ?', id)
  if (!row) throw Object.assign(new Error('Job unbekannt'), { code: 'not_found' })
  const reason = String(input.reason || 'Vom Nutzer abgebrochen').slice(0, 400)
  if (isTerminalState(row.state)) return jobFromRow(row)
  const at = nowIso()
  // Ein Abbruch muss kaskadieren. Vorher blieb ein laufendes Kind am Leben,
  // verbrannte Tokens und blockierte die Stufe danach als Baumfehler.
  const queue = [id]
  const seen = new Set()
  // Jobs, die hier terminal werden, muessen ins Ledger. Ein laufender Job endet
  // spaeter im Pump und wird dort gescort; ein queued/waiting Job hat keinen
  // anderen Schreiber und war vorher fuer die Scores unsichtbar.
  const ledgerIds = []
  while (queue.length && seen.size < 200) {
    const currentId = queue.shift()
    if (seen.has(currentId)) continue
    seen.add(currentId)
    const current = get('SELECT id, role, state FROM jobs WHERE id = ?', currentId)
    if (!current) continue
    for (const child of all(`SELECT id FROM jobs WHERE parent_id = ? AND state IN ('queued','running','waiting')`, currentId)) {
      queue.push(child.id)
    }
    if (isTerminalState(current.state)) continue
    if (current.state === 'running') {
      run('UPDATE jobs SET cancel_requested = 1, error = ? WHERE id = ?', reason, current.id)
    } else {
      // Kein State-Schreiben am Guard vorbei: nur queued/waiting werden
      // terminal, ein laufender Job bekommt oben ausschliesslich das Flag.
      const cancelled = transition(current.id, 'cancel', {
        status: 'cancelled', exit: 98, error: reason, finished_at: at,
      })
      if (!cancelled.changed) continue
      clearWait(current.id)
      ledgerIds.push(current.id)
      await trace('job.end', { jobId: current.id, role: current.role, status: 'cancelled', exit: 98 })
    }
    await trace(current.id === id ? 'job.cancel' : 'job.cancel_child', {
      jobId: current.id,
      role: current.role,
      reason,
      vorher: current.state,
      wurzel: id,
    })
  }
  // Ein Abbruch ist ein Fakt, kein Modellurteil: der Ledger bekommt die Zeile
  // (sichtbar, zaehlbar), `aggregateOutcomes` laesst sie aus den Modellwerten
  // heraus, weil der Nutzer abgebrochen hat und nicht das Modell versagt.
  for (const ledgerId of ledgerIds) {
    const role = get('SELECT role FROM jobs WHERE id = ?', ledgerId)?.role || row.role
    try {
      recordJobOutcome(ledgerId)
      await trace('ledger.cancel', { jobId: ledgerId, role, wurzel: id, grund: reason.slice(0, 200) })
    } catch (error) {
      await trace('routing.score_error', { jobId: ledgerId, role, fehler: error.message })
    }
  }
  return jobFromRow(get('SELECT * FROM jobs WHERE id = ?', id))
}

export async function boardPost(input) {
  return boardPostIn(input, enqueue)
}

export async function rolesList() {
  return { roles: await listRoles(state.dynamicRoles), dynamic: Object.keys(state.dynamicRoles) }
}

// Rollen-Swap zur Laufzeit: kein Eingriff in .agents_factory/roles, nur Overlay in der Datenbank.
export async function registerRole({ role, prompt, from } = {}) {
  const name = String(role || '').trim().toLowerCase()
  if (!/^[a-z0-9][a-z0-9-]{1,31}$/.test(name)) {
    throw Object.assign(new Error('Rollenname: 2-32 Zeichen, a-z, 0-9, Bindestrich'), { code: 'bad_request' })
  }
  // `host` gehoert dem optionalen IDE-Adapter und darf keine Daemon-Rolle
  // werden; sonst liesse sich die Schreibgrenze ueber einen Rollennamen oeffnen.
  if (['host', 'system', 'main'].includes(name)) {
    throw Object.assign(new Error(`Rollenname ist reserviert: ${name}`), { code: 'bad_request' })
  }
  const existing = await listRoles(state.dynamicRoles)
  if (existing.includes(name)) {
    throw Object.assign(new Error(`Rolle existiert bereits: ${name}`), { code: 'conflict' })
  }

  const kopf = `Du bist die Rolle "${name}". Der CONTRACT-Block MUSS role: "${name}" tragen.`
  let text = String(prompt || '').trim()
  if (!text && from) {
    const base = await loadRole(from, 'normal', state.dynamicRoles)
    // Beispiele der Vorlage tragen deren Rollennamen — sonst liefert der Agent den falschen Contract.
    const umgeschrieben = base.text.replaceAll(`role="${from}"`, `role="${name}"`)
    text = `${kopf}\nAbgeleitet aus der Rolle "${from}".\n\n${umgeschrieben}`
  }
  if (!text) text = `${kopf}\n\n${roleTemplate(name)}`

  state.dynamicRoles[name] = text
  tx(() => {
    run('INSERT INTO role_extra(role, prompt, created_at) VALUES (?, ?, ?)', name, text, nowIso())
  })
  await trace('role.added', { role: name, von: from || null, zeichen: text.length })
  return { role: name, dynamic: true, zeichen: text.length }
}

export const agentsList = agentsListIn
export const retireAgent = retireAgentIn
export async function spawnAgent(input = {}) {
  return spawnAgentIn(input, state.dynamicRoles)
}

export async function removeRole(role) {
  if (!state.dynamicRoles[role]) {
    throw Object.assign(new Error('Nur dynamisch eingewechselte Rollen sind entfernbar'), { code: 'bad_request' })
  }
  delete state.dynamicRoles[role]
  tx(() => {
    run('DELETE FROM role_extra WHERE role = ?', role)
    // Zugehoerige Agenten nicht verwaisen lassen: sie bleiben als Historie, aber inaktiv.
    for (const agent of all('SELECT * FROM agents WHERE role = ? AND state = ?', role, 'active')) {
      run('UPDATE agents SET state = ?, retired_at = ? WHERE id = ?', 'retired', nowIso(), agent.id)
      saveAgentStatus(agentFromRow(agent), {
        state: 'retired',
        summary: 'Rolle entfernt',
        openTasks: '[]',
        knownIssues: '[]',
        checked: '[]',
        handoff: 'Rolle existiert nicht mehr.',
      })
      emitEvent('agent.retired', { agentId: agent.id, role, grund: 'role_removed' })
    }
    emitEvent('role.removed', { role })
  })
  return { role, entfernt: true }
}

export async function setRoleMode(role, mode) {
  if (!['normal', 'strict', 'loose'].includes(mode)) {
    throw Object.assign(new Error('Modus muss normal, strict oder loose sein'), { code: 'bad_request' })
  }
  state.roleModes[role] = mode
  tx(() => {
    run(
      `INSERT INTO role_modes(role, mode) VALUES (?, ?)
       ON CONFLICT(role) DO UPDATE SET mode = excluded.mode`,
      role,
      mode,
    )
  })
  await trace('orchestrator.adjust', { role, art: 'role_mode', nach: mode, grund: 'manuell' })
  return { role, mode }
}

export const runsList = (limit = 20) =>
  all(
    `SELECT r.id, r.source, r.pid, r.started_at, r.ended_at, r.outcome,
       (SELECT COUNT(*) FROM jobs j WHERE j.run_id = r.id) AS jobs
     FROM runs r ORDER BY r.started_at DESC LIMIT ?`,
    Math.max(1, Math.min(Number(limit) || 20, 100)),
  ).map((r) => ({
    id: r.id,
    source: r.source,
    pid: r.pid,
    startedAt: r.started_at,
    endedAt: r.ended_at,
    outcome: r.outcome,
    jobs: r.jobs,
  }))

// Die Akte braucht Beziehungen und Auftragsdaten, nicht nur die Jobzeile.
// Additiv: die alten Felder bleiben, alles Neue ist aus vorhandenen Tabellen
// gelesen (jobs, missions, escalations) — keine zweite Wahrheit.
export function jobDetail(id) {
  const row = get('SELECT * FROM jobs WHERE id = ?', id)
  if (!row) return null
  const base = jobFromRow(row)
  const children = all(
    'SELECT id, role, state, exit FROM jobs WHERE parent_id = ? ORDER BY created_at ASC',
    id,
  ).map((child) => ({ id: child.id, role: child.role, state: child.state, exit: child.exit ?? null }))
  const mission = row.mission_id
    ? get('SELECT id, revision, stage, state FROM missions WHERE id = ?', row.mission_id)
    : null
  const escalation = get(
    `SELECT id, cause, severity, owner, next_action, state FROM escalations
     WHERE job_id = ? AND state != 'resolved' ORDER BY created_at DESC LIMIT 1`,
    id,
  )
  return {
    ...base,
    missionId: row.mission_id || null,
    revision: row.revision ?? null,
    // Abgeleitet, nicht gespeichert: ein Ergebnis unter alter Revision ist
    // sichtbar veraltet, statt geloescht zu werden.
    stale: Boolean(row.mission_id && Number(row.revision ?? 0) < Number(mission?.revision || 0)),
    // Persistiert (B4.3): bleibt sichtbar, auch wenn `stale` nach einem Replan
    // wieder falsch waere. Loeschen waere Ergebnisvernichtung.
    superseded: row.superseded_by !== null && row.superseded_by !== undefined,
    supersededBy: row.superseded_by ?? null,
    acceptance: row.acceptance || '',
    leaseUntil: row.lease_until ?? null,
    children,
    mission: mission ? { id: mission.id, revision: mission.revision, stage: mission.stage, state: mission.state } : null,
    escalation: escalation
      ? {
          id: escalation.id,
          cause: escalation.cause,
          severity: escalation.severity,
          owner: escalation.owner,
          nextAction: escalation.next_action,
          state: escalation.state,
        }
      : null,
  }
}

// Alter Name bleibt der Route erhalten; jetzt mit Beziehungen.
export function job(id) {
  return jobDetail(id)
}

export function boardState() {
  return { threads: threads(), statuses: agentStatuses(), digest: boardDigest() }
}



export async function scheduleSkillOutjob(sourceJobId, { force = false } = {}) {
  const row = get('SELECT * FROM jobs WHERE id = ?', String(sourceJobId || '').trim())
  if (!row) throw Object.assign(new Error('Job unbekannt'), { code: 'not_found' })
  if (String(row.job_kind || 'work') === 'skill_outjob') {
    throw Object.assign(new Error('Ein Skill-Outjob kann keinen weiteren Outjob ausloesen'), { code: 'bad_request' })
  }
  if (row.state !== 'complete' || Number(row.exit) !== 0 || row.contract_error) {
    throw Object.assign(new Error('Skill-Outjob braucht einen sauber abgeschlossenen Job'), { code: 'bad_request' })
  }
  const existing = get(
    `SELECT * FROM jobs WHERE source_job_id = ? AND job_kind = 'skill_outjob' ORDER BY created_at DESC LIMIT 1`,
    row.id,
  )
  if (existing && (['queued', 'running'].includes(existing.state) || (!force && existing.state === 'complete'))) {
    return { ok: true, alreadyExists: true, outjob: jobFromRow(existing) }
  }
  const outjob = await enqueue({
    role: row.role,
    task: `Skill-Schmiede Outjob fuer ${row.role} (${row.id.slice(-8)})`,
    context: `SQLite-Daten und Aufgaben-Spezifikation von ${row.id} auswerten, Skill erstellen/weiterentwickeln und eigene Aktivierungs-Animation entwerfen.`,
    // Session-Notizen kommen über source_job_id aus der DB. So bleibt der
    // Outjob auch nach Schließen seiner ursprünglichen Session einreihbar.
    sessionId: null,
    workspace: '',
    jobKind: 'skill_outjob',
    sourceJobId: row.id,
    skillOutjob: false,
  })
  await trace('skill.outjob.queued', {
    outjobId: outjob.id,
    sourceJobId: row.id,
    agentId: row.agent_id || null,
    role: row.role,
    trigger: force ? 'manual' : 'api',
  })
  return { ok: true, alreadyExists: false, outjob }
}
