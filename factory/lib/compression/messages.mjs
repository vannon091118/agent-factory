// Nachrichten lesen und verdichten: Nachrichtentext, Belege, Digest, Budget-Schnitt.
//
// Rein ueber dem uebergebenen Array: keine DB, kein Trace, keine Zeit. Wer
// schreibt, tut das in `context-compression.mjs`; hier wird nur gerechnet.
import { COMPRESSION_LEVELS, MAX_DIGEST_CHARS } from './levels.mjs'

export function textOf(value) {
  if (typeof value === 'string') return value
  if (value === null || value === undefined) return ''
  try { return JSON.stringify(value) } catch { return String(value) }
}

export function messageText(message) {
  const parts = [textOf(message?.content)]
  if (Array.isArray(message?.tool_calls)) {
    parts.push(message.tool_calls.map((call) => `${call?.function?.name || 'tool'}(${String(call?.function?.arguments || '').slice(0, 180)})`).join(' '))
  }
  return parts.filter(Boolean).join('\n')
}

export function messagesBytes(messages = []) {
  return Buffer.byteLength(JSON.stringify(Array.isArray(messages) ? messages : []), 'utf8')
}

export function cleanLine(line) {
  return String(line || '')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function isAnchor(line) {
  const path = /(?:^|[\s("'`])(?:[\w.-]+[/])+[\w.-]+(?::\d+)?/i
  const keyword = /\b(?:error|fehler|exit|status|contract|blocked|failed|offen|open|todo|risiko|finding|F-\d+)\b/i
  return path.test(line) || keyword.test(line)
}

export function evidenceFrom(messages = [], limit = 40) {
  const seen = new Set()
  const out = []
  for (const message of messages) {
    const text = messageText(message)
    for (const raw of text.split(/\r?\n/)) {
      const line = cleanLine(raw)
      if (!line || line.length < 4 || !isAnchor(line)) continue
      const clipped = line.slice(0, 260)
      if (seen.has(clipped)) continue
      seen.add(clipped)
      out.push(clipped)
      if (out.length >= limit) return out
    }
  }
  return out
}

function chooseMethod(oldMessages = [], text = '') {
  const joined = oldMessages.map(messageText).join('\n')
  if (/\bCONTRACT\b|"status"\s*:|\{\s*"role"/i.test(joined)) return 'contract-anchor'
  if (/(?:[\w.-]+[/])+[\w.-]+/.test(joined)) return 'evidence-sieve'
  if (/tool_calls|tool result|werkzeug/i.test(joined) || text.length > 12000) return 'tail-window'
  return 'evidence-sieve'
}

export function compactMessages(messages = [], { level = 'agent' } = {}) {
  const spec = COMPRESSION_LEVELS[level] || COMPRESSION_LEVELS.agent
  const list = Array.isArray(messages) ? messages : []
  const system = list.filter((message) => message?.role === 'system')
  const turns = list.filter((message) => message?.role !== 'system')
  if (!turns.length) return { messages: [...system], old: [], recent: [], method: spec.method }
  const recent = turns.slice(-spec.keepRecent)
  const old = turns.slice(0, Math.max(0, turns.length - recent.length))
  if (!old.length) return { messages: [...system, ...recent], old, recent, method: spec.method }
  const method = chooseMethod(old, old.map(messageText).join('\n'))
  const evidence = evidenceFrom(old)
  const toolCount = old.filter((message) => message?.role === 'tool').length
  const assistantCount = old.filter((message) => message?.role === 'assistant').length
  const digestLines = [
    `[KONTEXT VERDICHTET · ${spec.label} · ${method}]`,
    `${old.length} aeltere Nachricht(en) zusammengefasst (${toolCount} Tool-Ergebnis(se), ${assistantCount} Assistant-Antwort(en)).`,
    evidence.length ? 'Belege und Entscheidungen:' : 'Keine belastbaren Belege in den alten Nachrichten gefunden.',
    ...evidence.map((line) => `- ${line}`),
    'Die vollstaendigen Daten bleiben in SQLite und sind per Session-Notiz oder Job-Ergebnis nachlesbar. Nichts hiervon ist eine neue Behauptung.',
  ]
  let digest = digestLines.join('\n')
  if (digest.length > MAX_DIGEST_CHARS) digest = `${digest.slice(0, MAX_DIGEST_CHARS - 80)}\n[gekuerzt: weitere Belege per Session-Notiz nachlesen]`
  return {
    messages: [...system, { role: 'user', content: digest }, ...recent],
    old,
    recent,
    method,
    digest,
  }
}

export function fitMessages(messages, budgetBytes) {
  let out = messages
  let guard = 0
  while (messagesBytes(out) > budgetBytes && guard < 8) {
    guard += 1
    const nonSystem = out.filter((message) => message?.role !== 'system')
    if (nonSystem.length <= 1) break
    // Keep the newest turn and remove the oldest after the digest.
    const system = out.filter((message) => message?.role === 'system')
    const turns = out.filter((message) => message?.role !== 'system')
    turns.splice(1, 1)
    out = [...system, ...turns]
  }
  return out
}
