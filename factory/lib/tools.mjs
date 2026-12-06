// Read-only Werkzeuge fuer Modelljobs. Kein Schreiben, kein Secret-Pfad.
import path from 'node:path'
import { readFile, readdir, stat, lstat, writeFile, mkdir, realpath } from 'node:fs/promises'
import { ROOT } from './store.mjs'
import { get } from './db.mjs'
import { HIERARCHY, MANAGER_ROLES, dispatchJobs } from './dispatch.mjs'
import { repairChild, releaseChild, runApprovedTest } from './self-repair.mjs'
import { isProtectedPath, isWriteProtectedPath, isWalkSkipped } from './paths.mjs'
import { WRITE_ROLES } from './domain/hierarchy.mjs'
import { preToolUse, postToolUse } from './hooks.mjs'
import { trace } from './trace.mjs'

export { HIERARCHY } from './dispatch.mjs'

// Die Sperrliste lebt in ./paths.mjs und wird mit der Test-Kopie geteilt.
// Eine eigene Kopie hier war der Grund, warum `factory/secrets` in der
// Sandbox fehlte und im Alltagspfad offen blieb.


// Schreiben ist keine allgemeine Modellfaehigkeit. Nur der Editor bekommt die
// beiden mutierenden Werkzeuge; alle anderen Rollen sehen sie nicht einmal.
// Die Menge liegt in domain/hierarchy.mjs, damit Guard und Tool-Definition
// dieselbe Wahrheit lesen.

const JOB_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    role: { type: 'string', description: 'Direkt untergeordnete Rolle' },
    task: { type: 'string', description: 'Konkreter Auftrag mit Scope und Abnahme' },
    context: { type: 'string', description: 'Optionaler, knapper Eingangskontext' },
    replaces_job_id: { type: 'string', description: 'Optional: ID eines frueheren fehlgeschlagenen direkten Kind-Jobs, den dieser Job repariert' },
  },
  required: ['role', 'task'],
}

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

const TEST_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'run_test',
    description: 'Fuehrt nach Freigabe test-exec genau eine erlaubte Node-Pruefung aus: node-check (Syntax) oder node-test (Sandbox, Datei unter test/). Kein Shell, keine beliebigen Kommandos.',
    parameters: {
      type: 'object',
      properties: {
        suite: { type: 'string', enum: ['node-check', 'node-test'], description: 'node-check oder node-test' },
        path: { type: 'string', description: 'Relativer Pfad zur Testdatei im Workspace' },
      },
      required: ['suite', 'path'],
    },
  },
}

const RELEASE_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'release_job',
    description: 'Gibt ein direktes Kind explizit frei (test-exec fuer test-agent oder test). Nur aktive Kinder derselben Session.',
    parameters: {
      type: 'object',
      properties: {
        job_id: { type: 'string', description: 'ID des direkten Kind-Jobs' },
        scope: { type: 'string', enum: ['test-exec', 'test'], description: 'Freigabeumfang' },
        note: { type: 'string', description: 'Kurzer Grund fuer das Trace' },
      },
      required: ['job_id'],
    },
  },
}

const REPAIR_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'repair_job',
    description: 'Legt fuer ein fehlgeschlagenes direktes Kind einen neuen Job mit replaces_job_id an. Kein stiller Retry; der Fehlversuch bleibt sichtbar.',
    parameters: {
      type: 'object',
      properties: {
        job_id: { type: 'string', description: 'ID des fehlgeschlagenen direkten Kind-Jobs' },
        task: { type: 'string', description: 'Optionaler praezisierter Reparaturauftrag' },
        context: { type: 'string', description: 'Optionaler Fehler-/Evidenzkontext' },
      },
      required: ['job_id'],
    },
  },
}

// Ein Manager muss dem Nutzer berichten koennen, ohne seinen Job zu beenden.
// Sonst gibt es nur den End-Contract pro Stufe — und bei Blockade gar nichts.
const REPORT_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'report_progress',
    description: 'Zwischenbericht an den Nutzer, ohne den Job zu beenden. Schreibt in die laufende Mission (falls vorhanden) und sonst ins Forum. Nutze es, sobald ein Kind terminal ist, ein Blocker auftaucht oder du den Scope anpassen musst.',
    parameters: {
      type: 'object',
      properties: {
        body: { type: 'string', description: 'Kurzbericht: was ist erreicht, was ist offen, was ist blockiert' },
        kind: { type: 'string', enum: ['status', 'blocker', 'scope'], description: 'Art des Berichts' },
      },
      required: ['body'],
    },
  },
}

// Das vollstaendige Ergebnis eines Kindes bleibt ladbar, auch wenn es nicht in
// das Prompt-Budget gepasst hat. Kein stiller Informationsverlust.
const READ_RESULT_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'read_job_result',
    description: 'Liest das vollstaendige Ergebnis eines direkten Kind-Jobs (nicht nur die 1600-Zeichen-Vorschau). Pfad- und zeilenweise nachladbar.',
    parameters: {
      type: 'object',
      properties: {
        job_id: { type: 'string', description: 'ID des direkten Kind-Jobs' },
        offset: { type: 'integer', description: 'Zeichenoffset ab 0' },
        limit: { type: 'integer', description: 'Maximale Zeichen (Standard 12000)' },
      },
      required: ['job_id'],
    },
  },
}

export function toolDefsFor(role = '') {
  const roleName = String(role).toLowerCase()
  const defs = WRITE_ROLES.has(roleName) ? [...TOOL_DEFS, ...WRITE_TOOL_DEFS] : [...TOOL_DEFS]
  if (roleName === 'test-agent') defs.push(TEST_TOOL_DEF)
  if (MANAGER_ROLES.has(roleName)) {
    defs.push({
      type: 'function',
      function: {
        name: 'dispatch_job',
        description: `Legt einen untergeordneten Job in derselben Session an. Erlaubte direkte Rollen: ${HIERARCHY[roleName].join(', ')}. Nur delegieren, nicht selbst implementieren.`,
        parameters: JOB_INPUT_SCHEMA,
      },
    })
    defs.push({
      type: 'function',
      function: {
        name: 'dispatch_jobs',
        description: `Legt 1-12 untergeordnete Jobs atomar in derselben Session an. Erlaubte direkte Rollen: ${HIERARCHY[roleName].join(', ')}. Ein ungueltiger Eintrag weist den ganzen Batch ab; nur delegieren, nicht selbst implementieren.`,
        parameters: {
          type: 'object',
          properties: {
            jobs: {
              type: 'array',
              minItems: 1,
              maxItems: 12,
              items: JOB_INPUT_SCHEMA,
            },
            context: { type: 'string', description: 'Optionaler gemeinsamer Eingangskontext' },
          },
          required: ['jobs'],
        },
      },
    })
    defs.push(RELEASE_TOOL_DEF)
    defs.push(REPAIR_TOOL_DEF)
    defs.push(REPORT_TOOL_DEF)
    defs.push(READ_RESULT_TOOL_DEF)
  }
  return defs
}

function inside(root, full) {
  const rel = path.relative(root, full)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

// Ein realer Pfad (auch ein aufgeloester Verzeichnis-Symlink) muss innerhalb
// des Roots und ausserhalb der geschuetzten Baeume liegen. Das gilt fuer das
// Ziel, seinen Parent und jeden existierenden Vorfahren.
function assertWritableReal(realPath, rootReal) {
  if (!inside(rootReal, realPath)) throw new Error('Pfad ausserhalb des Workspaces (Symlink)')
  const rel = path.relative(rootReal, realPath).split(path.sep).join('/')
  if (isProtectedPath(rel) || isWriteProtectedPath(rel)) throw new Error('Pfad ist gesperrt')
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
  if (isProtectedPath(normalized) || isProtectedPath(realNormalized)) {
    throw new Error('Pfad ist gesperrt')
  }
  if (real && !inside(rootReal, real)) throw new Error('Pfad ausserhalb des Workspaces (Symlink)')
  return { full: real || lexical, lexical, normalized, realNormalized, rootReal }
}

function clip(text, max = 20000) {
  return text.length > max ? `${text.slice(0, max)}\n[... gekuerzt, ${text.length} Zeichen]` : text
}

async function resolveWritable(rel, root = ROOT) {
  const { full, lexical, normalized, realNormalized, rootReal } = await resolveSafe(rel, root)
  // Defense in depth: auch ein aufgeloester Pfad darf den Werkzeugkern nicht
  // umschreiben, selbst wenn der Guard davor manipuliert wuerde.
  if (isWriteProtectedPath(normalized) || isWriteProtectedPath(realNormalized)) {
    throw new Error('Runtime-Datei ist schreibgeschuetzt')
  }
  const parent = path.dirname(full)
  // Vor mkdir den naechsten existierenden Vorfahren durch realpath pruefen.
  // Sonst koennte ein neuer Leaf unter einem Symlink ausserhalb des Roots
  // angelegt werden, bevor der Parent-Check greift.
  let existing = parent
  while (true) {
    try {
      const existingReal = await realpath(existing)
      assertWritableReal(existingReal, rootReal)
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
  assertWritableReal(parentReal, rootReal)
  // Das Blatt selbst pruefen: ein existierender Symlink (auch auf ein Ziel
  // innerhalb des Roots) und ein dangling Symlink sind keine Schreibziele.
  let leaf = null
  try {
    leaf = await lstat(lexical)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (leaf?.isSymbolicLink()) throw new Error('Schreibziel ist ein Symlink')
  if (leaf) {
    const fileReal = await realpath(full)
    assertWritableReal(fileReal, rootReal)
  }
  return { full, normalized }
}

// Der eigentliche Werkzeugkoerper. Oeffentlich ist nur execTool(), das die
// internen Guards (PreToolUse/PostToolUse) fail-closed erzwingt.
async function runTool(name, args = {}, context = {}) {
  if (name === 'dispatch_job' || name === 'dispatch_jobs') return dispatchJobs(context, args)
  if (name === 'report_progress') {
    const { reportProgress } = await import('./mission.mjs')
    return reportProgress(context, args)
  }
  if (name === 'read_job_result') {
    const row = get(
      'SELECT id, role, parent_id, state, status, exit, result, result_preview FROM jobs WHERE id = ?',
      String(args.job_id || ''),
    )
    if (!row) throw new Error('Job unbekannt')
    if (!context.jobId) throw new Error('read_job_result braucht einen Parent-Job')
    // Der Stufen-Prompt verweist auf tiefere Ergebnisse des Auftragsbaums.
    // Ein Werkzeug, das sie ablehnt, ist eine Luege im Prompt.
    if (row.parent_id !== context.jobId) {
      let cursor = row.parent_id
      let related = false
      for (let hops = 0; cursor && hops < 32; hops += 1) {
        if (cursor === context.jobId) { related = true; break }
        cursor = get('SELECT parent_id FROM jobs WHERE id = ?', cursor)?.parent_id || null
      }
      if (!related) throw new Error('read_job_result nur fuer Jobs im eigenen Auftragsbaum')
    }
    const text = String(row.result || row.result_preview || '')
    const offset = Math.max(0, Number(args.offset) || 0)
    const limit = Math.min(20000, Math.max(500, Number(args.limit) || 12000))
    const slice = text.slice(offset, offset + limit)
    return {
      jobId: row.id,
      role: row.role,
      state: row.state,
      status: row.status,
      exit: row.exit,
      bytes: Buffer.byteLength(text, 'utf8'),
      chars: text.length,
      offset,
      truncated: offset + limit < text.length,
      text: clip(slice, limit),
    }
  }
  if (name === 'run_test') return runApprovedTest(args, context)
  if (name === 'release_job') return releaseChild(args, context)
  if (name === 'repair_job') return repairChild(args, context)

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
        if (isWalkSkipped(rel) || isWalkSkipped(e.name)) continue
        if (isProtectedPath(rel)) continue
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

export async function execTool(name, args = {}, context = {}) {
  const pre = await preToolUse({ tool: name, args, context })
  if (!pre.allow) {
    await trace('hook.deny', {
      guard: pre.guard,
      werkzeug: name,
      role: context.role || null,
      jobId: context.jobId || null,
      ziel: args?.path || args?.job_id || '',
      grund: pre.reason,
    })
    throw Object.assign(new Error(`Werkzeug ${name} blockiert (${pre.guard}): ${pre.reason}`), { code: 'hook_denied' })
  }
  try {
    const result = await runTool(name, args, context)
    const post = await postToolUse({ tool: name, args, context, ok: true })
    if (post.violations.length) {
      await trace('hook.violation', {
        werkzeug: name,
        role: context.role || null,
        jobId: context.jobId || null,
        grund: post.violations.map((item) => item.reason).join('; '),
      })
    }
    return result
  } catch (error) {
    await postToolUse({ tool: name, args, context, ok: false, error })
    throw error
  }
}
