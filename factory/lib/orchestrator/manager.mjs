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
import { blockingFindings } from '../domain/contract.mjs'
import { activeChildren, directChildren, setJob, waitRowFor } from './prompt.mjs'
import { transition } from '../domain/transitions.mjs'
import { decideStep } from '../loop.mjs'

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
// Version des Uebergabe-Envelopes. Der Envelope ist Runtime-Sache und
// projektunabhaengig; was in `result` steht, bleibt Sache von Contract und
// Kind-Job. Aenderungen an Feldern hier ziehen eine neue Version nach sich.
export const HANDOFF_VERSION = 2

const MAX_HANDOFF_FINDINGS = 8

// Ein Urteil ist ein Ergebnis, keine Fussnote. Vorher fielen `verdict` und
// `findings` genau hier heraus, und ein `block` erreichte den Parent nur als
// abgeschnittene Prosa. Die Felder kommen aus `contracts/output.json`; die
// Leseregel fuer `block` steht in `domain/contract.mjs`.
function entryVerdict(contract) {
  const verdict = String(contract?.verdict || '').toLowerCase()
  return verdict || null
}

function entryFindings(contract) {
  const list = Array.isArray(contract?.findings) ? contract.findings : []
  return list.slice(0, MAX_HANDOFF_FINDINGS).map((finding) => ({
    id: String(finding?.id ?? ''),
    severity: String(finding?.severity ?? ''),
    problem: String(finding?.problem ?? '').slice(0, 240),
    required_correction: String(finding?.required_correction ?? '').slice(0, 240),
  }))
}

function verdictLine(entry) {
  if (!entry?.verdict) return ''
  if (!entry.blocking) return `\nVERDICT: ${entry.verdict}`
  const fixes = (entry.findings || [])
    .map((finding) => finding.required_correction || finding.problem)
    .filter(Boolean)
  const text = fixes.length ? fixes.join(' | ') : 'kein Befundtext'
  return `\nVERDICT: block · ${fixes.length} offene(r) Punkt(e): ${text.slice(0, 400)}`
}

export function buildHandoff(jobId, rows = [], budget = 8000) {
  const entries = []
  const omitted = []
  let total = 0
  for (const row of rows) {
    let contract = null
    try { contract = JSON.parse(row.contract || 'null') } catch {}
    const summary = String(contract?.summary || '').trim()
    const body = String(row.result_preview || summary || '').trim()
    // Der Envelope traegt die Daten, aus denen der Text entsteht: Referenz,
    // Status, Contract-Version, Evidenz. `clipped` sagt ehrlich, dass der
    // Volltext nur per read_job_result kommt.
    const entry = {
      jobId: row.id,
      role: row.role,
      state: row.state,
      status: row.status ?? null,
      exit: row.exit ?? null,
      contractVersion: contract?.version ?? null,
      resultRef: `job:${row.id}`,
      evidence: Array.isArray(contract?.evidence) ? contract.evidence : [],
      result: body.slice(0, 1600),
      clipped: body.length > 1600,
      verdict: entryVerdict(contract),
      findings: entryFindings(contract),
      blocking: blockingFindings(contract).length > 0,
    }
    const text = `[${row.role}] ${row.id} · ${row.state}/${row.status || '-'} · exit ${row.exit ?? '-'}\n${entry.result}${verdictLine(entry)}`
    if (total + text.length > budget) {
      omitted.push(`${row.role}:${row.id}/${row.state}`)
      continue
    }
    entry.inPrompt = true
    entries.push(entry)
    total += text.length
  }
  return { version: HANDOFF_VERSION, parentId: jobId, entries, omitted }
}

export function renderHandoff(bundle) {
  if (!bundle?.entries?.length && !bundle?.omitted?.length) return '- keine terminalen Kind-Jobs'
  const parts = bundle.entries.map((entry) => `[${entry.role}] ${entry.jobId} · ${entry.state}/${entry.status || '-'} · exit ${entry.exit ?? '-'}\n${entry.result}${verdictLine(entry)}`)
  if (bundle.omitted?.length) {
    parts.push(`[${bundle.omitted.length} WEITERE ERGEBNISSE NICHT IM PROMPT: ${bundle.omitted.join(', ')} — vollstaendig per read_job_result abrufbar. Als offen behandeln, nicht als erledigt.]`)
  }
  return parts.join('\n\n')
}

export function delegationHandoff(jobId, budget = 8000) {
  const rows = directChildren(jobId).filter((row) => !['queued', 'running', 'waiting'].includes(row.state))
  return buildHandoff(jobId, rows, budget)
}

export function delegationReport(jobId, budget = 8000) {
  return renderHandoff(delegationHandoff(jobId, budget))
}

export function resumeNote(round, report, context = null) {
  // Auftrag, Scope und Abnahme stehen VOR dem Bericht. Vorher standen sie
  // dahinter und flogen bei einem 8000-Zeichen-Bericht zuerst raus — genau die
  // drei Zeilen, ohne die das Modell nicht mehr weiss, was es abnehmen soll.
  const lines = [`DELEGATIONS-RUNDE ${round}: Deine direkt delegierten Jobs sind terminal.`]
  if (context?.goal) lines.push(`DEIN AUFTRAG (unveraendert gueltig): ${String(context.goal).slice(0, 1500)}`)
  if (context?.scope) lines.push(`SCOPE (Revision ${context.revision || 1}): ${String(context.scope).slice(0, 1500)}`)
  if (context?.acceptance) lines.push(`ABNAHME: ${String(context.acceptance).slice(0, 800)}`)
  lines.push('Ergebnisse:', report, '')
  lines.push('Pruefe den urspruenglichen Auftrag gegen diese Ergebnisse. Ist er noch nicht erfuellt, delegiere gezielte Reparaturen per dispatch_job/dispatch_jobs. Ist er erfuellt, liefere den finalen Contract.')
  lines.push('Erfinde keine Ergebnisse. Offene oder fehlgeschlagene Punkte bleiben offen und gehoeren in den Contract.')
  return lines.join('\n')
}

// Ein wartender Manager belegt keinen Worker. Sobald kein direktes Kind mehr
// aktiv ist, wird er wieder queued und im selben Prozess vom Pump aufgenommen.
export async function wakeParent(parentId, source = 'child_end') {
  if (!parentId) return false
  const parent = get('SELECT id, role, state, agent_id FROM jobs WHERE id = ?', parentId)
  const active = parent?.state === 'waiting' ? activeChildren(parentId) : []
  const step = decideStep({ kind: 'wake', parentState: parent?.state || null, activeChildren: active.length })
  if (step.action !== 'resume') return false
  // Ein blockierender Review ist kein Ergebnis, das man nur noch einmal liest.
  // Bevor der Manager aufwacht, geht genau eine Reparatur zurueck in die Queue.
  // Der Parent bleibt `waiting`; sein naechster Resume sieht das Ergebnis der
  // Reparatur. Ohne diesen Schritt war `block` eine Notiz im Prompt.
  try {
    const { queueBlockedRepairs } = await import('../self-repair.mjs')
    const repair = await queueBlockedRepairs(parentId, { source })
    if (repair) {
      await trace('manager.repair_queued', {
        jobId: parentId,
        role: parent.role,
        repariert: repair.id,
        ersetzt: repair.replacesJobId || null,
        quelle: source,
      })
      setImmediate(hooks.pump)
      return false
    }
  } catch (error) {
    // Eine geplatzte Reparatur darf den Resume nicht verhindern; sie ist
    // sichtbar, nicht still.
    await trace('manager.repair_error', { jobId: parentId, fehler: error.message })
  }
  const claimed = transition(parentId, 'resume', { status: null, error: null }, { expectState: 'waiting' })
  if (!claimed.changed) return false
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
    `SELECT id, source, body, kind, created_at FROM job_inbox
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
    .map((row) => `[${row.kind || 'info'} · ${row.source} · ${row.created_at}] ${String(row.body || '').slice(0, 4000)}`)
    .join('\n\n')
  // Nur eine Scope-/Korrektur-Eingabe aendert den Auftrag. Eine Information
  // ist keine stillschweigende Neuplanung; "Entscheidung" gehoert dem Nutzer
  // und wird nicht als Auftrag umgedeutet.
  const scope = rows.some((row) => ['scope', 'correction'].includes(row.kind))
  const hint = scope
    ? 'Behandle die Scope-/Korrektur-Eingabe als verbindliche Aenderung. Wenn der Auftrag dadurch anders ist, delegiere neu statt den alten Auftrag zu wiederholen.'
    : 'Ordne die Nachricht ihrer Klasse zu. Aendere den Auftrag nur, wenn die Klasse scope oder correction ist.'
  return `NACHRICHT VOM NUTZER (waehrend der Delegation eingegangen):\n${text}\n\n${hint}`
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

// Ein blockierender Review ist ein Fehlschlag mit Exit 0. `state`/`exit`
// allein sagen darueber nichts aus, deshalb zaehlt das Urteil mit — sonst
// beendet der Parent sich als `complete`, obwohl sein Pruefer `block` sagte.
function blockingChildren(rows) {
  const replaced = new Set(rows.map((row) => String(row.replaces_job_id || '')).filter(Boolean))
  return rows.filter((row) => {
    if (replaced.has(row.id)) return false
    let contract = null
    try { contract = JSON.parse(row.contract || 'null') } catch { contract = null }
    return blockingFindings(contract).length > 0
  })
}

export function childFailureReason(jobId) {
  const rows = directChildren(jobId)
  const failed = effectiveFailures(rows)
  const failedIds = new Set(failed.map((row) => row.id))
  const blocked = blockingChildren(rows).filter((row) => !failedIds.has(row.id))
  if (!failed.length && !blocked.length) return null
  const parts = []
  if (failed.length) {
    parts.push(`${failed.length} Kind-Job(s) nicht erfolgreich: ${failed.map((row) => `${row.role}:${row.id}/${row.state || row.exit}`).join(', ')}`)
  }
  if (blocked.length) {
    parts.push(`${blocked.length} blockierte Abnahme(n): ${blocked.map((row) => `${row.role}:${row.id}/block`).join(', ')}`)
  }
  return parts.join(' · ')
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

// Ein parkender Ping war bisher genau einer. Zwei Pings in einem Tick hiessen:
// der zweite wurde nie zugestellt. Deshalb ist der Speicher jetzt eine Liste;
// das alte Objekt-Format wird weiter gelesen (Bestandsinstallationen).
function writePendingList(list) {
  if (!list.length) {
    run(`DELETE FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)
    return
  }
  run(
    `INSERT INTO meta(key, value) VALUES ('${PENDING_BOARD_KEY}', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    JSON.stringify(list),
  )
}

export function pendingBoardWakes() {
  let parsed = null
  try { parsed = JSON.parse(get(`SELECT value FROM meta WHERE key = '${PENDING_BOARD_KEY}'`)?.value || 'null') } catch { return [] }
  const list = Array.isArray(parsed) ? parsed : parsed ? [parsed] : []
  const fresh = list.filter((item) => item && item.seq && item.at &&
    Date.now() - new Date(item.at).getTime() <= 7 * 24 * 60 * 60 * 1000)
  if (fresh.length !== list.length) writePendingList(fresh)
  return fresh
}

export function pendingBoardWake() {
  return pendingBoardWakes()[0] || null
}

export function setPendingBoardWake(value) {
  if (!value) return writePendingList([])
  writePendingList(Array.isArray(value) ? value : [value])
}

export function appendPendingBoardWake(item) {
  if (!item?.seq) return
  const list = pendingBoardWakes()
  if (list.some((entry) => entry.seq === item.seq)) return
  list.push(item)
  writePendingList(list)
}

// Zustellung aller adressierten Board-Pings eines Batches. Der Aufrufer gibt
// die Zustellfunktion; dadurch ist der Pfad ohne Heartbeat, Session und
// Provider testbar. Rueckgabe: wie viele zugestellt wurden, was parkt und bis
// zu welcher seq der Cursor gefahrlos vorlaufen darf.
export async function drainBoardWakes(activity, deliver) {
  const fromActivity = (activity?.rows || [])
    .filter((row) => WAKE_TYPES.has(row.type) && wakesManager(row))
    .map((row) => ({ type: row.type, data: row.data, seq: Number(row.seq), at: row.at }))
  const items = []
  const seen = new Set()
  for (const item of [...fromActivity, ...pendingBoardWakes().map((entry) => ({ ...entry, pending: true }))]) {
    if (!item?.seq || seen.has(item.seq)) continue
    seen.add(item.seq)
    items.push(item)
  }
  const remaining = []
  let delivered = 0
  for (const item of items) {
    let ok = false
    try {
      ok = Boolean(await deliver(item))
    } catch (error) {
      await trace('manager.activity_wake_error', { type: item.type, fehler: error.message, eventSeq: item.seq })
    }
    if (ok) delivered += 1
    else remaining.push({ type: item.type, data: item.data, seq: item.seq, at: item.at || nowIso() })
  }
  setPendingBoardWake(remaining.length ? remaining : null)
  const cursor = Number(activity?.newest) || 0
  // Der Cursor folgt der verarbeiteten Leseseite, nicht der neuesten Zeile:
  // alles bis hierher wurde zugestellt oder liegt in der Pending-Liste. Der
  // naechste Batch holt den Rest; nichts faellt zwischen zwei Ticks heraus.
  if (cursor) {
    run(`INSERT INTO meta(key, value) VALUES ('manager_activity_cursor', ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`, String(cursor))
  }
  return { delivered, remaining: remaining.length, cursor }
}
