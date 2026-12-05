// Read-only Werkzeuge fuer Modelljobs. Kein Schreiben, kein Secret-Pfad.
import path from 'node:path'
import { readFile, readdir, stat, writeFile, mkdir, realpath } from 'node:fs/promises'
import { ROOT } from './store.mjs'
import { get } from './db.mjs'

const DENY = [
  'factory/.env',
  'factory/.env.docker',
  '.env.docker',
  '.agents_factory/.env',
  '.agents/.cloud-attachments',
  'factory/data',
  'factory/test/.tmp',
]
const SKIP = new Set(['node_modules', '.git', 'factory/data', 'factory/test/.tmp', '.freebuff'])

// Schreiben ist keine allgemeine Modellfaehigkeit. Nur der Editor bekommt die
// beiden mutierenden Werkzeuge; alle anderen Rollen sehen sie nicht einmal.
const WRITE_ROLES = new Set(['editor'])

// Die Hierarchie ist bewusst klein und explizit: Der Projektmanager delegiert
// nur an Abteilungsmanager, diese nur an Teamleads, Teamleads an Entwickler/QA.
// Keine Rolle darf quer über Ebenen springen; das verhindert, dass der
// Orchestrator selbst zum Coder wird oder ein Junior QA-Aufgaben einreiht.
export const HIERARCHY = {
  orchestrator: ['department-manager'],
  'department-manager': ['team-lead'],
  'team-lead': ['code-researcher', 'editor', 'crosscheck', 'test-agent'],
}
const MANAGER_ROLES = new Set(Object.keys(HIERARCHY))

export const TOOL_DEFS = [
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Liest eine Textdatei im Projekt. Optional Zeilenfenster.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Pfad relativ zum Projektroot' },
          offset: { type: 'integer', description: 'Startzeile ab 1' },
          limit: { type: 'integer', description: 'Anzahl Zeilen (max 400)' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_dir',
      description: 'Listet Dateien und Ordner eines Verzeichnisses.',
      parameters: {
        type: 'object',
        properties: { path: { type: 'string', description: 'Pfad relativ zum Projektroot' } },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_code',
      description: 'Sucht ein Textmuster rekursiv und liefert Pfad:Zeile mit Kontext.',
      parameters: {
        type: 'object',
        properties: {
          pattern: { type: 'string', description: 'Text oder Regex' },
          glob: { type: 'string', description: 'Optional: Dateiendung wie .mjs' },
        },
        required: ['pattern'],
      },
    },
  },
]

const WRITE_TOOL_DEFS = [
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Schreibt eine Textdatei im Projekt (nur Editor). Pfad relativ zum Projektroot.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          content: { type: 'string' },
        },
        required: ['path', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'replace_in_file',
      description: 'Ersetzt einen exakten Textabschnitt in einer Datei (nur Editor).',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          oldString: { type: 'string' },
          newString: { type: 'string' },
          replaceAll: { type: 'boolean' },
        },
        required: ['path', 'oldString', 'newString'],
      },
    },
  },
]

export function toolDefsFor(role = '') {
  const defs = WRITE_ROLES.has(String(role).toLowerCase()) ? [...TOOL_DEFS, ...WRITE_TOOL_DEFS] : [...TOOL_DEFS]
  if (MANAGER_ROLES.has(String(role))) {
    defs.push({
      type: 'function',
      function: {
        name: 'dispatch_job',
        description: `Legt einen untergeordneten Job in derselben Session an. Erlaubte direkte Rollen: ${HIERARCHY[role].join(', ')}. Nur delegieren, nicht selbst implementieren.`,
        parameters: {
          type: 'object',
          properties: {
            role: { type: 'string', description: 'Direkt untergeordnete Rolle' },
            task: { type: 'string', description: 'Konkreter Auftrag mit Scope und Abnahme' },
            context: { type: 'string', description: 'Optionaler, knapper Eingangskontext' },
          },
          required: ['role', 'task'],
        },
      },
    })
  }
  return defs
}

function inside(root, full) {
  const rel = path.relative(root, full)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

async function resolveSafe(rel, root = ROOT) {
  const rootPath = path.resolve(root)
  const lexical = path.resolve(rootPath, rel || '.')
  if (!inside(rootPath, lexical)) throw new Error('Pfad ausserhalb des Workspaces')
  const rootReal = await realpath(rootPath).catch(() => rootPath)
  const normalized = path.relative(rootPath, lexical).split(path.sep).join('/')
  let real = await realpath(lexical).catch((error) => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  const realNormalized = real ? path.relative(rootReal, real).split(path.sep).join('/') : normalized
  const denied = (candidate) => DENY.some((d) => candidate === d || candidate.startsWith(`${d}/`))
  if (denied(normalized) || denied(realNormalized)) {
    throw new Error('Pfad ist gesperrt')
  }
  if (real && !inside(rootReal, real)) throw new Error('Pfad ausserhalb des Workspaces (Symlink)')
  return { full: real || lexical, normalized, rootReal }
}

function clip(text, max = 20000) {
  return text.length > max ? `${text.slice(0, max)}\n[... gekuerzt, ${text.length} Zeichen]` : text
}

async function resolveWritable(rel, root = ROOT) {
  const { full, normalized, rootReal } = await resolveSafe(rel, root)
  const parent = path.dirname(full)
  // Vor mkdir den naechsten existierenden Vorfahren durch realpath pruefen.
  // Sonst koennte ein neuer Leaf unter einem Symlink ausserhalb des Roots
  // angelegt werden, bevor der Parent-Check greift.
  let existing = parent
  while (true) {
    try {
      const existingReal = await realpath(existing)
      if (!inside(rootReal, existingReal)) throw new Error('Pfad ausserhalb des Workspaces (Symlink)')
      break
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      const next = path.dirname(existing)
      if (next === existing) throw new Error('Pfad ausserhalb des Workspaces')
      existing = next
    }
  }
  await mkdir(parent, { recursive: true })
  const parentReal = await realpath(parent)
  if (!inside(rootReal, parentReal)) throw new Error('Pfad ausserhalb des Workspaces')
  try {
    const fileReal = await realpath(full)
    if (!inside(rootReal, fileReal)) throw new Error('Pfad ausserhalb des Workspaces (Symlink)')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  return { full, normalized }
}

export async function execTool(name, args = {}, context = {}) {
  if (name === 'dispatch_job') {
    const role = String(context.role || '')
    if (!MANAGER_ROLES.has(role)) throw new Error('dispatch_job ist nur fuer Managerrollen erlaubt')
    const childRole = String(args.role || '')
    if (!HIERARCHY[role].includes(childRole)) {
      throw new Error(`Rolle ${role} darf nicht an ${childRole || '(leer)'} delegieren`)
    }
    if (!context.jobId) throw new Error('dispatch_job braucht einen Parent-Job')
    if (!context.sessionId) throw new Error('dispatch_job braucht eine Session')
    const task = String(args.task || '').trim()
    if (!task) throw new Error('task fehlt')
    const existing = get(
      'SELECT id, role, state, parent_id FROM jobs WHERE parent_id = ? AND role = ? AND task = ? LIMIT 1',
      context.jobId,
      childRole,
      task.slice(0, 8000),
    )
    if (existing) return { id: existing.id, role: existing.role, state: existing.state, sessionId: context.sessionId, parentId: existing.parent_id, deduped: true }
    const count = Number(get('SELECT COUNT(*) AS n FROM jobs WHERE parent_id = ?', context.jobId)?.n || 0)
    if (count >= 12) throw new Error('dispatch_job: maximal 12 Kinder pro Job')
    const { enqueue } = await import('./orchestrator.mjs')
    const job = await enqueue({
      role: childRole,
      task: task.slice(0, 8000),
      context: String(args.context || '').slice(0, 20000),
      sessionId: context.sessionId,
      parentId: context.jobId,
    })
    return { id: job.id, role: job.role, state: job.state, sessionId: job.sessionId, parentId: job.parentId }
  }

  if (name === 'read_file') {
    const { full, normalized } = await resolveSafe(args.path, context.workspaceRoot || ROOT)
    const info = await stat(full)
    if (info.size > 2_000_000) throw new Error('Datei zu gross (max 2 MB)')
    const text = await readFile(full, 'utf8')
    const lines = text.split(/\r?\n/)
    const offset = Math.max(1, Number(args.offset) || 1)
    const limit = Math.min(400, Math.max(1, Number(args.limit) || lines.length))
    const slice = lines.slice(offset - 1, offset - 1 + limit)
    return { path: normalized, offset, lines: slice.length, text: clip(slice.join('\n')) }
  }

  if (name === 'list_dir') {
    const { full, normalized } = await resolveSafe(args.path, context.workspaceRoot || ROOT)
    const entries = await readdir(full, { withFileTypes: true })
    return {
      path: normalized,
      entries: entries
        .map((e) => (e.isDirectory() ? `${e.name}/` : e.name))
        .sort()
        .slice(0, 300),
    }
  }

  if (name === 'search_code') {
    const pattern = String(args.pattern || '')
    if (pattern.length < 2) throw new Error('Muster zu kurz')
    let re
    try {
      re = new RegExp(pattern, 'i')
    } catch {
      re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    }
    const root = path.resolve(context.workspaceRoot || ROOT)
    const hits = []
    let scanned = 0
    const walk = async (dir) => {
      if (hits.length >= 80 || scanned > 4000) return
      const entries = await readdir(dir, { withFileTypes: true }).catch(() => [])
      for (const e of entries) {
        if (hits.length >= 80 || scanned > 4000) return
        if (e.isSymbolicLink()) continue
        const rel = path.relative(root, path.join(dir, e.name)).split(path.sep).join('/')
        if (SKIP.has(rel) || SKIP.has(e.name)) continue
        if (DENY.some((d) => rel === d || rel.startsWith(`${d}/`))) continue
        if (e.isDirectory()) {
          await walk(path.join(dir, e.name))
          continue
        }
        if (args.glob && !e.name.endsWith(args.glob)) continue
        const info = await stat(path.join(dir, e.name)).catch(() => null)
        if (!info || info.size > 400_000) continue
        scanned += 1
        const text = await readFile(path.join(dir, e.name), 'utf8').catch(() => null)
        if (!text) continue
        for (const [i, line] of text.split(/\r?\n/).entries()) {
          if (re.test(line)) {
            hits.push(`${rel}:${i + 1}: ${line.trim().slice(0, 200)}`)
            if (hits.length >= 80) break
          }
        }
      }
    }
    await walk(root)
    return { pattern, scanned, hits }
  }

  if (name === 'write_file' || name === 'replace_in_file') {
    if (!WRITE_ROLES.has(String(context.role || '').toLowerCase())) {
      throw new Error(`Schreibwerkzeug nur fuer editor, nicht fuer ${context.role || 'unbekannt'}`)
    }
    if (context.workspaceReadOnly) throw new Error('Workspace ist read-only; Schreiben ist gesperrt')
    const { full, normalized } = await resolveWritable(args.path, context.workspaceRoot || ROOT)
    if (name === 'write_file') {
      const content = String(args.content ?? '')
      if (Buffer.byteLength(content, 'utf8') > 1_000_000) throw new Error('Datei zu gross (max 1 MB)')
      await writeFile(full, content, 'utf8')
      return { path: normalized, bytes: Buffer.byteLength(content, 'utf8'), written: true }
    }
    const oldString = String(args.oldString ?? '')
    const newString = String(args.newString ?? '')
    if (!oldString) throw new Error('oldString fehlt')
    const current = await readFile(full, 'utf8')
    const count = current.split(oldString).length - 1
    if (!count) throw new Error('oldString kommt in der Datei nicht vor')
    if (!args.replaceAll && count > 1) throw new Error(`oldString kommt ${count}x vor; replaceAll oder eindeutigen Text waehlen`)
    const next = args.replaceAll ? current.split(oldString).join(newString) : current.replace(oldString, newString)
    await writeFile(full, next, 'utf8')
    return { path: normalized, replacements: args.replaceAll ? count : 1, bytes: Buffer.byteLength(next, 'utf8'), written: true }
  }

  throw new Error(`Unbekanntes Werkzeug: ${name}`)
}
