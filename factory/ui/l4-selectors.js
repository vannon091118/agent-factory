// Reine Ableitungen fuer die Buehne: Briefe aus Board/Delegationen und echte
// Level-Aufstiege. Kein DOM, kein React, kein Timer — damit testbar.
import { identity } from './characters.js'

export function nameFor(role) {
  if (!role) return 'Bühne'
  try {
    return identity(role)?.name || role
  } catch {
    return role
  }
}

export function hashOf(value) {
  let hash = 0
  const text = String(value || '')
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0
  return Math.abs(hash).toString(36)
}

export function shortText(value, max = 110) {
  const text = String(value || '').replace(/\s+/g, ' ').trim()
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text
}

export function deriveLetters(board, recentEvents = []) {
  const found = []
  const threads = Array.isArray(board?.threads) ? board.threads : []

  for (const thread of threads) {
    const comments = Array.isArray(thread?.comments) ? thread.comments : []
    const last = comments.at(-1)
    const body = last?.body || last?.text || last?.content || ''
    if (!body) continue
    const author = last?.author || last?.role || ''
    const recipient = thread?.role && thread.role !== author ? thread.role : 'Bühne'
    found.push({
      key: 'board:' + (thread.id || '') + ':' + comments.length + ':' + hashOf(body),
      from: nameFor(author),
      to: nameFor(recipient),
      text: shortText(body),
      kind: 'note',
    })
  }

  for (const event of recentEvents || []) {
    if (String(event?.type || '') !== 'job.delegated') continue
    found.push({
      key: 'delegated:' + (event.id || hashOf(event.role + (event.task || ''))),
      from: 'Orchestrator',
      to: nameFor(event.role),
      text: shortText('Delegation: ' + (event.task || event.summary || 'Auftrag'), 90),
      kind: 'order',
    })
  }

  return found
}

// previousLevels: Map(role -> level). Liefert den naechsten Stand und nur
// Aufstiege, die gegen den vorherigen Stand wirklich neu sind.
export function deriveLevelUps(previousLevels, progression) {
  const known = new Map(previousLevels || [])
  const roles = progression?.roles && typeof progression.roles === 'object' ? progression.roles : {}
  const raised = []
  for (const [role, profile] of Object.entries(roles)) {
    const level = Number(profile?.level || 0)
    if (!level) continue
    const previous = known.get(role)
    if (previous !== undefined && level > previous) raised.push({ role, level })
    known.set(role, level)
  }
  return { levels: known, raised }
}
