// Kleine, zustandsfreie Helfer rund um Job-Zeilen und Prompt-Budgets. Sie
// liegen ausserhalb des Orchestrators, damit Manager-, Abschluss- und
// Versuchs-Pfad dieselben Funktionen benutzen statt Kopien.
import { all, get, run } from '../db.mjs'

export const ACTIVE_CHILD_STATES = `('queued', 'running', 'waiting')`

export function setJob(id, fields) {
  const keys = Object.keys(fields)
  if (!keys.length) return
  run(`UPDATE jobs SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...keys.map((k) => fields[k]), id)
}

export function waitRowFor(jobId) {
  return get('SELECT * FROM job_waits WHERE job_id = ?', jobId) || null
}

export function clearWait(jobId) {
  run('DELETE FROM job_waits WHERE job_id = ?', jobId)
}

export function directChildren(jobId) {
  return all(
    `SELECT rowid, id, role, state, status, exit, contract, result_preview, replaces_job_id
       FROM jobs WHERE parent_id = ? ORDER BY rowid ASC`,
    jobId,
  )
}

export function activeChildren(jobId) {
  return all(
    `SELECT id, role, state FROM jobs WHERE parent_id = ? AND state IN ${ACTIVE_CHILD_STATES} ORDER BY rowid ASC`,
    jobId,
  )
}

export function hasAnyChild(jobId) {
  return Boolean(get('SELECT 1 AS x FROM jobs WHERE parent_id = ? LIMIT 1', jobId))
}

export function trimContext(job, limitBytes) {
  const taskBytes = Buffer.byteLength(job.task || '', 'utf8')
  const contextBytes = Buffer.byteLength(job.context || '', 'utf8')
  if (taskBytes + contextBytes <= limitBytes) return { trimmed: false }
  const keep = Math.max(0, limitBytes - taskBytes - 500)
  const marker = `\n[KONTEXT GEKUERZT: ${contextBytes} B > ${keep} B; Kopf und Ende bleiben, Mitte entfernt]\n`
  const usable = Math.max(0, keep - Buffer.byteLength(marker, 'utf8'))
  const headBytes = Math.floor(usable * 0.4)
  const tailBytes = Math.max(0, usable - headBytes)
  const raw = Buffer.from(job.context || '', 'utf8')
  // Frueher: slice(-keep). Das schnitt den Kopf weg — also den Scope- und
  // Abnahmeblock, den der Parent bewusst nach vorne schreibt.
  const head = raw.subarray(0, headBytes).toString('utf8')
  const tail = tailBytes > 0 ? raw.subarray(Math.max(0, raw.length - tailBytes)).toString('utf8') : ''
  job.context = `${head}${marker}${tail}`
  job.trimmed = true
  return { trimmed: true, before: contextBytes, after: Buffer.byteLength(job.context, 'utf8') }
}

export function fitPromptText(text, limitBytes) {
  let bytes = Buffer.byteLength(text, 'utf8')
  if (bytes <= limitBytes) return { text, bytes, trimmed: false }
  const marker = `\n[KONTEXT GEKUERZT: ${bytes} B > ${limitBytes} B]`
  const room = Math.max(0, limitBytes - Buffer.byteLength(marker, 'utf8') - 4)
  let cut = Buffer.from(text, 'utf8').subarray(0, room).toString('utf8')
  if (Buffer.byteLength(cut, 'utf8') > room) cut = cut.slice(0, -1)
  const fitted = `${cut}${marker}`
  bytes = Buffer.byteLength(fitted, 'utf8')
  return { text: fitted, bytes, trimmed: true }
}
