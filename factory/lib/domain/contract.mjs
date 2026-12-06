// Contract-Domaene: Parsen, Kanonisieren und Validieren des Modellvertrags.
// Reine Funktionen; die bekannten Agentenstatus werden vom Orchestrator
// hereingereicht, damit dieses Modul ohne DB und ohne Seiteneffekte testbar ist.
import { existsSync, realpathSync, statSync } from 'node:fs'
import path from 'node:path'

export function statusToExit(status) {
  if (status === 'complete' || status === 'complete_with_warnings') return 0
  return 96
}

export function extractContract(text) {
  const idx = String(text || '').lastIndexOf('CONTRACT:')
  if (idx < 0) {
    const blocks = [...String(text || '').matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].reverse()
    for (const block of blocks) {
      try {
        const parsed = JSON.parse(block[1].trim())
        if (parsed && typeof parsed === 'object' && parsed.role && parsed.status && parsed.board) return parsed
      } catch {}
    }
    return null
  }
  const tail = String(text).slice(idx + 'CONTRACT:'.length)
  const fenced = tail.match(/```(?:json)?\s*([\s\S]*?)```/)
  const candidates = [fenced?.[1], tail].filter(Boolean)
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate.trim())
    } catch {}
    const start = candidate.indexOf('{')
    if (start < 0) continue
    let depth = 0
    let inString = false
    let escaped = false
    for (let i = start; i < candidate.length; i++) {
      const char = candidate[i]
      if (inString) {
        if (escaped) escaped = false
        else if (char === '\\') escaped = true
        else if (char === '"') inString = false
        continue
      }
      if (char === '"') inString = true
      else if (char === '{') depth += 1
      else if (char === '}') {
        depth -= 1
        if (depth === 0) {
          try {
            return JSON.parse(candidate.slice(start, i + 1))
          } catch {
            break
          }
        }
      }
    }
  }
  return null
}

export function validateContract(schema, role, contract, statuses = []) {
  if (!contract || typeof contract !== 'object') return 'CONTRACT-Block fehlt oder ist kein JSON'
  if (Number(schema?.version) !== 1) return `Contract-Schema-Version ${schema?.version ?? 'fehlt'}, erwartet 1`
  const contractVersion = contract.version ?? schema?.version
  if (Number(contractVersion) !== 1) return `Contract-Version ${contractVersion ?? 'fehlt'}, erwartet 1`
  if (contract.role !== role) return `role im Contract ist "${contract.role}", erwartet "${role}"`
  if (!schema.allowedStatus?.includes(contract.status)) return 'status ungueltig'
  if (!contract.summary) return 'summary fehlt'
  if (!Array.isArray(contract.evidence)) return 'evidence fehlt'
  if (schema.rolesWithFindings?.includes(role)) {
    if (!schema.verdicts?.includes(contract.verdict)) return 'verdict fehlt'
    if (!Array.isArray(contract.findings)) return 'findings fehlt'
  }
  const board = contract.board
  if (!board || typeof board !== 'object' || Array.isArray(board)) return 'board fehlt'
  if (!schema.boardStates?.includes(board.state)) return 'board.state ungueltig'
  if (!board.summary || typeof board.summary !== 'string') return 'board.summary fehlt'
  for (const key of ['openTasks', 'knownIssues', 'checked']) {
    if (!Array.isArray(board[key])) return `board.${key} fehlt (Array)`
  }
  board.checked = normalizeCheckedRoles(board.checked)
  const knownRoles = new Set(['orchestrator', ...statuses.map((s) => s.role)])
  knownRoles.add(role)
  const unknownCheck = board.checked.find((entry) => typeof entry !== 'string' || !knownRoles.has(entry))
  if (unknownCheck !== undefined) return `board.checked nennt unbekannte Rolle: ${unknownCheck}`
  const otherStatuses = statuses.filter((s) => s.role !== role)
  if (otherStatuses.length && !board.checked.some((entry) => entry !== role)) {
    return 'board.checked muss mindestens eine andere Rolle nennen, wenn Board-Status existieren'
  }
  if (typeof board.handoff !== 'string') return 'board.handoff fehlt'
  const required = schema.requiredByRole?.[role] || {}
  for (const key of Object.keys(required)) {
    if (typeof contract[key] !== 'string' || !contract[key].trim()) return `${key} fehlt`
  }
  return null
}

// Evidenz ist ein Beleg, kein Platzhalter. Jeder Eintrag ist "datei:zeile"
// (oder { path, line }), die Zeile ist Pflicht, und ohne bekannten Arbeitsbaum
// ist die Datei nicht pruefbar — dann gibt es keine Abnahme. Ein Symlink, der
// aus dem Baum zeigt, ist kein Beleg im Baum: geprueft wird der realpath.
export function evidenceProblem(contract, root = null) {
  const entries = contract?.evidence
  if (!Array.isArray(entries) || !entries.length) return 'Evidenz fehlt'
  if (!root) return 'Evidenz nicht pruefbar: kein Arbeitsbaum'
  let base = null
  try { base = realpathSync(path.resolve(String(root))) } catch { return 'Evidenz nicht pruefbar: Arbeitsbaum fehlt' }
  for (const entry of entries) {
    const isObject = Boolean(entry) && typeof entry === 'object'
    const raw = isObject ? entry.path : entry
    if (typeof raw !== 'string' || !raw.trim()) return 'Evidenz-Eintrag ist kein Pfad'
    let file = raw.trim()
    if (isObject) {
      const line = Number(entry.line)
      if (!Number.isInteger(line) || line <= 0) return `Evidenz-Eintrag ohne Zeile: ${file.slice(0, 60)}`
      file = file.replace(/:\d+(?:-\d+)?$/, '')
      if (/\s/.test(file) || file.includes(':')) return `Evidenz-Eintrag ist kein datei:zeile: ${file.slice(0, 60)}`
    } else {
      if (!/^[^\s:]+:\d+(?:-\d+)?$/.test(file)) return `Evidenz-Eintrag ist kein datei:zeile: ${file.slice(0, 60)}`
      file = file.replace(/:\d+(?:-\d+)?$/, '')
    }
    if (path.isAbsolute(file)) return `Evidenz-Pfad ist absolut: ${file}`
    const resolved = path.resolve(base, file)
    if (resolved !== base && !resolved.startsWith(base + path.sep)) return `Evidenz-Pfad verlaesst den Arbeitsbaum: ${file}`
    if (!existsSync(resolved)) return `Evidenz-Datei fehlt: ${file}`
    let real = null
    try { real = realpathSync(resolved) } catch { return `Evidenz-Datei fehlt: ${file}` }
    // Erst der aufgeloeste Pfad entscheidet ueber den Baum: ein Symlink im
    // Workspace, der nach draussen zeigt, ist ein Ausbruch und kein Beleg.
    if (real !== base && !real.startsWith(base + path.sep)) return `Evidenz-Pfad verlaesst den Arbeitsbaum: ${file}`
    let stat = null
    try { stat = statSync(real) } catch { return `Evidenz-Datei fehlt: ${file}` }
    if (!stat.isFile()) return `Evidenz ist keine Datei: ${file}`
  }
  return null
}

export function normalizeContract(contract, schema) {
  if (!contract || typeof contract !== 'object') return []
  const changed = []
  const statusMap = {
    pass: 'complete',
    passed: 'complete',
    pass_with_notes: 'complete_with_warnings',
    passed_with_notes: 'complete_with_warnings',
    fail: 'blocked',
    failed: 'blocked',
    block: 'blocked',
  }
  if (!schema.allowedStatus?.includes(contract.status) && statusMap[String(contract.status)]) {
    changed.push(`status:${contract.status}->${statusMap[String(contract.status)]}`)
    contract.status = statusMap[String(contract.status)]
  }
  if (contract.board && contract.board.state === 'complete') {
    changed.push('board.state:complete->done')
    contract.board.state = 'done'
  }
  return changed
}

export function normalizeCheckedRoles(entries = []) {
  return entries.map((entry) => String(entry).trim().replaceAll('\\', '/').split('/').pop().replace(/\.mjs$/i, ''))
}