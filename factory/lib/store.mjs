// Projektwurzel, Konfiguration, IDs. Kein Zustand mehr: der liegt in der Datenbank.
import path from 'node:path'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

const CODE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

// Im Container zeigt ROOT auf den read-only eingehaengten Projektbaum, nicht auf den Code.
export const ROOT = process.env.FACTORY_PROJECT_DIR
  ? path.resolve(CODE_ROOT, process.env.FACTORY_PROJECT_DIR)
  : CODE_ROOT

export const FACTORY_DIR = path.join(ROOT, 'factory')

// Werkbank liegt im Zielbild unter factory/ (Rollen, Vertraege, .env).
// Der Fallback haelt alte Baeume am Leben, in denen sie noch .agents_factory heisst.
export const WAREHOUSE = existsSync(path.join(FACTORY_DIR, 'roles'))
  ? FACTORY_DIR
  : path.join(ROOT, '.agents_factory')

export const nowIso = () => new Date().toISOString()

export const newId = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`

export async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return fallback
  }
}

export const config = await readJson(path.join(FACTORY_DIR, 'config.json'), {})
if (process.env.FACTORY_WORKERS) config.workers = Number(process.env.FACTORY_WORKERS)
if (process.env.FACTORY_RPM_LIMIT) config.rpmLimit = Number(process.env.FACTORY_RPM_LIMIT)
if (process.env.FACTORY_HEARTBEAT_MS) config.heartbeatMs = Number(process.env.FACTORY_HEARTBEAT_MS)
if (process.env.FACTORY_MAX_DELEGATION_ROUNDS) config.maxDelegationRounds = Number(process.env.FACTORY_MAX_DELEGATION_ROUNDS)
if (process.env.FACTORY_DELEGATION_WAIT_TIMEOUT_MS) config.delegationWaitTimeoutMs = Number(process.env.FACTORY_DELEGATION_WAIT_TIMEOUT_MS)
if (process.env.FACTORY_WORKER_ROLES !== undefined) {
  config.workerRoles = String(process.env.FACTORY_WORKER_ROLES).split(',').map((r) => r.trim()).filter(Boolean)
}
