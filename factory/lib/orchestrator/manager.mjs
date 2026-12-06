// Delegations- und Weckpfad: was ein Manager tut, waehrend er keinen Worker
// belegt. Der Modul bekommt Zustand und Ausgaenge als Hooks, damit kein
// Rueckimport in den Orchestrator entsteht.
import { readdirSync } from 'node:fs'
import { config, nowIso } from '../store.mjs'
import { all, get, run, tx } from '../db.mjs'
import { trace } from '../trace.mjs'
import { saveAgentStatus } from '../agent-state.mjs'
import { missionContextForJob } from '../mission.mjs'
import { HIERARCHY, MANAGER_ROLES, isFailedJob } from '../domain/hierarchy.mjs'
import { activeChildren, directChildren, setJob, waitRowFor } from './prompt.mjs'

const hooks = {
  pump: () => {},
  messageJob: async () => { throw new Error('manager: messageJob nicht konfiguriert') },
  enqueue: async () => { throw new Error('manager: enqueue nicht konfiguriert') },
  heartbeatAt: () => null,
  dynamicRoles: () => ({}),
}

export function configureManager(next = {}) {
  Object.assign(hooks, next)
}

// Nur terminale Kinder duerfen in den Resume-Prompt. Ein laufendes Kind ist
// kein Ergebnis; der Manager bleibt dann weiter im Wartezustand.
export function delegationReport(jobId, budget = 8000) {
  const rows = directChildren(jobId).filter((row) => !['queued', 'running', 'waiting'].includes(row.state))
  if (!rows.length) return '- keine terminalen Kind-Jobs'
  const parts = []
  const omitted = []
  let total = 0
  for (const row of rows) {
    let contract = null
    try { contract = JSON.parse(row.contract || 'null') } catch {}
    const summary = String(contract?.summary || '').trim()
    const body = String(row.result_preview || summary || '(kein Ergebnis)').trim()
    const text = `[${row.role}] ${row.id} · ${row.state}/${row.status || '-'} · exit ${row.exit ?? '-'}\n${body.slice(0, 1600)}`
    // Frueher: break bei 8000. Ab dem sechsten Kind fehlten dem Manager
    // Ergebnisse ersatzlos, und der Bericht sah vollstaendig aus. Jetzt wird
    // jedes ausgelassene Kind benannt und bleibt per read_job_result ladbar.
    if (total + text.length > budget) {
      omitted.push(`${row.role}:${row.id}/${row.state}`)
      continue
    }
    parts.push(text)
    total += text.length
  }
  if (omitted.length) {
    parts.push(`[${omitted.length} WEITERE ERGEBNISSE NICHT IM PROMPT: ${omitted.join(', ')} — vollstaendig per read_job_result abrufbar. Als offen behandeln, nicht als erledigt.]`)
  }
  return parts.join('\n\n')
}

export function resumeNote(round, report, context = null) {
  const lines = [
    `DELEGATIONS-RUNDE ${round}: Deine direkt delegierten Jobs sind terminal.`,
    'Ergebnisse:',
    report,
    '',
  ]
  // Der Resume-Prompt enthielt frueher nur Kind-Ergebnisse. Das Modell musste
  // den Auftrag aus dem Gedaechtnis rekonstruieren; jetzt steht er drin.
  if (context?.goal) lines.push(`DEIN AUFTRAG (unveraendert gueltig): ${String(context.goal).slice(0, 1500)}`)
  if (context?.scope) lines.push(`SCOPE (Revision ${context.revision || 1}): ${String(context.scope).slice(0, 1500)}`)
  if (context?.acceptance) lines.push(`ABNAHME: ${String(context.acceptance).slice(0, 800)}`)
  lines.push('Pruefe den urspruenglichen Auftrag gegen diese Ergebnisse. Ist er noch nicht erfuellt, delegiere gezielte Reparaturen per dispatch_job/dispatch_jobs. Ist er erfuellt, liefere den finalen Contract.')
  lines.push('Erfinde keine Ergebnisse. Offene oder fehlgeschlagene Punkte bleiben offen und gehoeren in den Contract.')
  return lines.join('\n')
}

// Ein wartender Manager belegt keinen Worker. Sobald kein direktes Kind mehr
// aktiv ist, wird er wieder queued und im selben Prozess vom Pump aufgenommen.
export async function wakeParent(parentId, source = 'child_end') {
  if (!parentId) return false
  const parent = get('SELECT id, role, state, agent_id FROM jobs WHERE id = ?', parentId)
  if (!parent || parent.state !== 'waiting') return false
  if (activeChildren(parentId).length) return false
  const claimed = run(
    `UPDATE jobs SET state = 'queued', status = NULL, error = NULL WHERE id = ? AND state = 'waiting'`,
    parentId,
  )
  if (!claimed.changes) return false
  const agent = parent.agent_id ? get('SELECT * FROM agents WHERE id = ?', parent.agent_id) : null
  if (agent) {
    saveAgentStatus(agent, {
      state: 'working',
      summary: `Manager aus idle geweckt (${source}); Delegationsergebnisse werden geprueft.`,
      openTasks: '[]',
      knownIssues: '[]',
      checked: '[]',
      handoff: 'Kinder sind terminal; Resume laeuft.',
    }, parentId)
  }
  await trace('manager.wake', {
    jobId: parentId,
    role: parent.role,
    agentId: parent.agent_id || null,
    quelle: source,
    kinder: directChildren(parentId).length,
    runde: Number(waitRowFor(parentId)?.rounds) || 0,
  })
  setImmediate(hooks.pump)
  return true
}

export function maxDelegationRounds() {
  return Math.max(0, Math.min(10, Number(config.maxDelegationRounds ?? 3)))
}

export function delegationWaitTimeoutMs() {
  // 0 ist die bewusste Default-Einstellung: "bis erfuellt" heisst nicht
  // "nach 30 Minuten aufgeben". Ein konfigurierter Wert > 0 setzt eine
  // ausdrueckliche Obergrenze fuer haengende Kind-Baeume.
  const value = Number(config.delegationWaitTimeoutMs ?? 0)
  return value > 0 ? Math.max(1000, value) : 0
}

export function markManagerIdle(agent, jobId, round, active = activeChildren(jobId)) {
  if (!agent || agent.state !== 'active') return
  // "Wartet" allein ist keine Auskunft. Der Status nennt jetzt Stufe und die
  // Kinder, auf die tatsaechlich gewartet wird.
  const stageCtx = missionContextForJob(jobId)
  const kinder = active.map((child) => `${child.role}:${child.id}`)
  saveAgentStatus(agent, {
    state: 'idle',
    summary: [
      `Wartet (Runde ${Number(round) || 0})`,
      stageCtx ? `Stufe ${stageCtx.stage}` : null,
      kinder.length ? `aktiv: ${kinder.map((entry) => entry.split(':')[0]).join(', ')}` : 'keine aktiven Kinder',
    ].filter(Boolean).join(' · '),
    openTasks: JSON.stringify(kinder),
    knownIssues: '[]',
    checked: '[]',
    handoff: 'Heartbeat haelt den Manager am Leben; Kind-Ende oder Nutzernachricht weckt ihn.',
  }, jobId)
}

// --- Nutzerkanal in einen Job --------------------------------------------
// Ein wartender Manager hat keinen LLM-Loop. Nachrichten werden deshalb
// persistiert und beim naechsten Resume als eigene User-Message zugestellt.
export function inboxRows(jobId) {
  return all(
    `SELECT id, source, body, created_at FROM job_inbox
      WHERE job_id = ? AND consumed_at IS NULL ORDER BY created_at ASC, rowid ASC LIMIT 20`,
    jobId,
  )
}

export function consumeInbox(rows) {
  if (!rows.length) return
  const at = nowIso()
  tx(() => {
    for (const row of rows) run('UPDATE job_inbox SET consumed_at = ? WHERE id = ?', at, row.id)
  })
}

export function inboxTextFrom(rows) {
  const text = rows
    .map((row) => `[${row.source} · ${row.created_at}] ${String(row.body || '').slice(0, 4000)}`)
    .join('\n\n')
  return `NACHRICHT VOM NUTZER (waehrend der Delegation eingegangen):\n${text}\n\nBehandle das als verbindliche Scope-Korrektur. Wenn der Auftrag dadurch anders ist, delegiere neu statt den alten Auftrag zu wiederholen.`
}

// Konsumiert sofort: gedacht fuer den Schritt-Hook, wo der Lauf bereits laeuft.
// skipIds sind Nachrichten, die die Prompt-Assembly in dieser Runde schon
// zugestellt hat. Ohne diese Sperre las der erste Schritt-Hook dieselben
// unkonsumierten Zeilen noch einmal und haengte den Text doppelt an.
export function inboxNote(jobId, skipIds = null) {
  const rows = inboxRows(jobId).filter((row) => !skipIds?.has(row.id))
  if (!rows.length) return null
  consumeInbox(rows)
  return inboxTextFrom(rows)
}

export function boardWakeText(event, payload = {}) {
  return [
    `Board-Aktivitaet (${event.type}) im Thread ${payload.threadId || 'unbekannt'}.`,
    'Lies den Thread und den offenen Punkt. Aendert er den Auftrag, passe Scope und Delegation an und delegiere neu; sonst melde blocked mit Grund.',
    'Kein blosser Statusbericht, keine erfundene Erledigung.',
  ].join('\n')
}

// Eine Reparatur ist ein spaeterer erfolgreicher Job derselben Rolle unter
// demselben Parent. Der alte Fehlversuch bleibt im Trace sichtbar, zaehlt aber
// nicht mehr als aktueller Abnahmegrund. Ohne diesen Schritt koennte ein
// Manager nach einem fehlgeschlagenen Kind nie wieder "complete" erreichen.
export function effectiveFailures(rows) {
  const failed = rows.filter(isFailedJob)
  return failed.filter((row) => !rows.some((later) =>
    Number(later.rowid) > Number(row.rowid) &&
    later.role === row.role &&
    later.replaces_job_id === row.id &&
    later.state === 'complete' &&
    (later.exit === null || Number(later.exit) === 0),
  ))
}

export function childFailureReason(jobId) {
  const rows = directChildren(jobId)
  const failed = effectiveFailures(rows)
  if (!failed.length) return null
  return `${failed.length} Kind-Job(s) nicht erfolgreich: ${failed.map((row) => `${row.role}:${row.id}/${row.state || row.exit}`).join(', ')}`
}

// Der Heartbeat ist der Keepalive des Managers, kein zweiter LLM-Loop. Er
// haelt den persistenten Orchestrator aktiv, setzt wartende Manager auf idle
// und weckt sie, sobald seit dem letzten Beat eine relevante Aktivitaet
// stattgefunden hat. Der schnelle Pfad ruft wakeParent direkt nach dem letzten
// Kind-Ende; dieser Beat ist das Sicherheitsnetz und die Zustandsanzeige.
// Die Rollenmenge ist offen: role_extra legt neue Rollen zur Laufzeit an.
// Deshalb kommt sie aus dem Rollenverzeichnis plus Hierarchie plus dem
// dynamischen Register, nicht aus einer zweiten gepflegten Liste.
const AGENT_AUTHORS = new Set([
  ...MANAGER_ROLES,
  ...Object.keys(HIERARCHY),
  ...Object.values(HIERARCHY).flat(),
  ...(() => {
    try {
      return readdirSync(new URL('../../roles/', import.meta.url)).map((file) => file.replace(/\.txt$/, ''))
    } catch { return [] }
  })(),
])

export function isAgentAuthor(author) {
  if (!author) return false
  if (AGENT_AUTHORS.has(author)) return true
  return Object.prototype.hasOwnProperty.call(hooks.dynamicRoles() || {}, author)
}
export const WAKE_TYPES = new Set(['board.post', 'board.comment', 'board.answered', 'board.delivered'])

// Wer darf einen wartenden Manager wecken? Ein Mensch in irgendeinem Thread —
// auch im Thread eines Kindes, denn genau dort antwortet er. Ein Agent nur,
// wenn er den Manager adressiert: jeder Job kommentiert beim eigenen Ende in
// seinen eigenen Thread, und ohne diese Trennung weckt sich der Schwarm selbst.
export function wakesManager(row) {
  let data = {}
  try { data = JSON.parse(row.data || '{}') } catch { return false }
  if (row.type === 'board.delivered') return data.role === 'orchestrator'
  if (row.type === 'board.comment') {
    const author = String(data.author || '')
    if (author && !isAgentAuthor(author)) return true
  }
  if (data.threadId) {
    const thread = get('SELECT role, mentions FROM threads WHERE id = ?', data.threadId)
    if (thread) {
      if (String(thread.role || '') === 'orchestrator') return true
      try {
        if (JSON.parse(thread.mentions || '[]').includes('orchestrator')) return true
      } catch {}
    }
  }
  const mentions = Array.isArray(data.mentions) ? data.mentions : String(data.mentions || '').split(',')
  return mentions.map((entry) => String(entry).trim()).includes('orchestrator')
}

const MANAGER_ACTIVITY_TYPES = [
  'job.queued', 'job.end', 'job.waiting', 'manager.wake',
  'mission.stage', 'mission.complete', 'mission.blocked',
  'board.post', 'board.comment', 'board.delivered', 'board.answered',
]

export function recentManagerActivity() {
  const cursor = Number(get(`SELECT value FROM meta WHERE key = 'manager_activity_cursor'`)?.value) || 0
  const rows = all(
    `SELECT seq, at, type, data FROM events WHERE seq > ? AND type IN (${MANAGER_ACTIVITY_TYPES.map(() => '?').join(',')}) ORDER BY seq ASC LIMIT 80`,
    cursor,
    ...MANAGER_ACTIVITY_TYPES,
  )
  return { cursor, rows, newest: rows.at(-1)?.seq || cursor }
}

const PENDING_BOARD_KEY = 'manager_pending_board_wake'

export function pendingBoardWake() {
  try {
    const pending = JSON.parse(get(`SELECT value FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)?.value || 'null')
    if (!pending?.at) return null
    // Ein uralter Ping ist keine Aktivitaet mehr, sondern Ballast.
    if (Date.now() - new Date(pending.at).getTime() > 7 * 24 * 60 * 60 * 1000) {
      run(`DELETE FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)
      return null
    }
    return pending
  } catch { return null }
}

export function setPendingBoardWake(value) {
  if (!value) {
    run(`DELETE FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)
    return
  }
  run(
    `INSERT INTO meta(key, value) VALUES ('${PENDING_BOARD_KEY}', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(value),
  )
}
