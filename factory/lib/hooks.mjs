// Interne Guards der Factory. Kein IDE-Hook und keine Alt-Runtime: jeder
// Modellwerkzeug-Aufruf laeuft durch diese Schicht, bevor er Dateien, Jobs oder
// Freigaben beruehrt. Ein Guard-Fehler ist ein Deny (fail-closed), kein
// stilles Weiterlaufen. Die Evidenz landet im normalen Trace; der optionale
// IDE-Adapter schreibt zusaetzlich nach factory/state/hooks.jsonl.
import path from 'node:path'
import { isProtectedPath, isWriteProtectedPath, normalizeRelative } from './paths.mjs'
import { MANAGER_ROLES, RELEASE_SCOPES, WRITE_ROLES } from './domain/hierarchy.mjs'

export const READ_TOOLS = new Set(['read_file', 'list_dir', 'search_code'])
export const WRITE_TOOLS = new Set(['write_file', 'replace_in_file'])
// report_progress und read_job_result gehoeren zur Managerrolle: ein Manager
// berichtet dem Nutzer und liest das vollstaendige Kind-Ergebnis, auch wenn es
// nicht in sein Prompt-Budget gepasst hat.
export const MANAGER_TOOLS = new Set(['dispatch_job', 'dispatch_jobs', 'release_job', 'repair_job', 'report_progress', 'read_job_result'])
// Der Falsifizierer (`evil-twin`/Lillith) ist eine eigene Ebene in
// `domain/hierarchy.mjs` und damit Teil von MANAGER_ROLES: er muss offene
// Punkte zurueckschicken koennen. Eine zweite Werkzeugliste waere eine zweite
// Wahrheit ueber dieselbe Frage.
export const TEST_TOOLS = new Set(['run_test'])
// Factory_tool ist die interne Fassade; Manager duerfen sie aufrufen, aber ein
// Terminalbefehl darin braucht eine persistierte Nutzerfreigabe.
export const FACTORY_TOOLS = new Set(['factory_tool'])
// Nachlesen verdraengter Notizen ist Lesen, nicht Fuehren: jede Rolle darf es,
// die Session-Grenze prueft der Handler.
export const READ_SESSION_TOOLS = new Set(['read_session_note'])
// Das Vergleichsartefakt der Falsifizierung ist ein Schreibziel ohne
// `write`-Recht: nur die Rollen aus `ARTIFACT_ROLES` erhalten es, und der
// Handler begrenzt Pfad und Groesse. Ein unbekanntes Werkzeug waere ein Deny
// fuer die Rolle, die es braucht.
export const ARTIFACT_TOOLS = new Set(['write_comparison_artifact'])
export const KNOWN_TOOLS = new Set([...READ_TOOLS, ...WRITE_TOOLS, ...MANAGER_TOOLS, ...TEST_TOOLS, ...READ_SESSION_TOOLS, ...ARTIFACT_TOOLS, ...FACTORY_TOOLS])
// search_code ist bewusst pfadlos: der rekursive Walker prueft die
// geschuetzten Pfade selbst. Nur Werkzeuge mit einem konkreten Ziel brauchen
// die Pfadgrenze.
const PATH_TOOLS = new Set(['read_file', 'list_dir', 'write_file', 'replace_in_file'])

// Der optionale IDE-Adapter meldet sich als Rolle `host` UND mit
// hostAdapter: true. Eine Daemon-Rolle namens `host` kann damit nicht
// schreiben; die Schreibmenge selbst kommt aus domain/hierarchy.mjs.

function allow() {
  return { allow: true }
}

function deny(reason) {
  return { allow: false, reason }
}

function inside(root, full) {
  const rel = path.relative(root, full)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

function toolPath(args = {}) {
  return normalizeRelative(args.path ?? args.file_path ?? args.notebook_path ?? '')
}

const PRE_GUARDS = [
  {
    name: 'rolle-werkzeug',
    check({ tool, context = {} }) {
      const role = String(context.role || '').toLowerCase()
      if (!KNOWN_TOOLS.has(tool)) return deny(`unbekanntes Werkzeug: ${tool}`)
      if (!role) return deny('Rolle fehlt; ohne Rolle gibt es kein Werkzeug')
      const mayWrite = WRITE_ROLES.has(role) || (role === 'host' && context.hostAdapter === true)
      if (WRITE_TOOLS.has(tool) && !mayWrite) {
        return deny(`Schreibwerkzeug nur fuer editor, nicht fuer ${role}`)
      }
      if (TEST_TOOLS.has(tool) && role !== 'test-agent') {
        return deny(`run_test nur fuer test-agent, nicht fuer ${role}`)
      }
      if ((MANAGER_TOOLS.has(tool) || FACTORY_TOOLS.has(tool)) && !MANAGER_ROLES.has(role)) {
        return deny(`${tool} nur fuer Managerrollen, nicht fuer ${role}`)
      }
      return allow()
    },
  },
  {
    name: 'pfad-grenze',
    check({ tool, args = {}, context = {} }) {
      if (!PATH_TOOLS.has(tool)) return allow()
      const rel = toolPath(args)
      if (!rel) return deny('Pfad fehlt')
      const root = path.resolve(context.workspaceRoot || process.cwd())
      const lexical = path.resolve(root, rel)
      if (!inside(root, lexical)) return deny(`Pfad ausserhalb des Workspaces: ${rel}`)
      // Der aufgeloeste Pfad ist die Wahrheit: `./`, `..` und absolute Pfade
      // duerfen den Runtime-Schutz nicht umgehen.
      const normalized = path.relative(root, lexical).split(path.sep).join('/')
      if (isProtectedPath(normalized)) return deny(`Pfad ist gesperrt: ${normalized}`)
      if (WRITE_TOOLS.has(tool)) {
        if (context.workspaceReadOnly) return deny('Workspace ist read-only')
        const role = String(context.role || '').toLowerCase()
        const hostAdapter = role === 'host' && context.hostAdapter === true
        if (!hostAdapter && isWriteProtectedPath(normalized)) {
          return deny(`Runtime-Datei ist schreibgeschuetzt: ${normalized}`)
        }
      }
      return allow()
    },
  },
  {
    name: 'schreibfreigabe',
    check({ tool, context = {} }) {
      if (!WRITE_TOOLS.has(tool)) return allow()
      // Der Host-Adapter ist keine Daemon-Rolle und hat keinen Job-Kontext.
      const role = String(context.role || '').toLowerCase()
      if (role === 'host' && context.hostAdapter === true) return allow()
      if (!WRITE_ROLES.has(role)) return allow() // Rolle selbst sperrt bereits
      const approvals = Array.isArray(context.approvals) ? context.approvals : []
      if (approvals.includes('edit')) return allow()
      return deny('Schreibfreigabe edit fehlt: erst release_job mit scope "edit" (nur editor), dann schreiben')
    },
  },
  {
    name: 'freigabe-scope',
    check({ tool, args = {} }) {
      if (tool !== 'release_job') return allow()
      const scope = String(args.scope || 'test-exec').trim()
      if (!RELEASE_SCOPES.has(scope)) return deny(`Freigabe-Scope nicht erlaubt: ${scope}`)
      return allow()
    },
  },
]

const POST_GUARDS = [
  {
    name: 'schreibziel-nachpruefung',
    check({ tool, args = {}, context = {}, ok }) {
      if (!ok || !WRITE_TOOLS.has(tool)) return allow()
      const rel = toolPath(args)
      if (!rel) return deny('Schreibziel fehlt')
      const root = path.resolve(context.workspaceRoot || process.cwd())
      const normalized = path.relative(root, path.resolve(root, rel)).split(path.sep).join('/')
      if (isProtectedPath(normalized)) return deny(`Schreibziel ist gesperrt: ${normalized}`)
      const role = String(context.role || '').toLowerCase()
      const hostAdapter = role === 'host' && context.hostAdapter === true
      if (!hostAdapter && isWriteProtectedPath(normalized)) {
        return deny(`Schreibziel ist eine Runtime-Datei: ${normalized}`)
      }
      return allow()
    },
  },
]

async function runGuards(guards, event) {
  const decisions = []
  for (const guard of guards) {
    let result
    try {
      result = await guard.check(event)
    } catch (error) {
      // Fail-closed: ein werfender Guard darf kein Werkzeug durchlassen.
      result = deny(`Guard ${guard.name} fehler: ${error.message}`)
    }
    decisions.push({ guard: guard.name, allow: result.allow, reason: result.reason || null })
    if (!result.allow) {
      return { allow: false, guard: guard.name, reason: result.reason, decisions }
    }
  }
  return { allow: true, decisions }
}

export async function preToolUse(event = {}) {
  return runGuards(PRE_GUARDS, event)
}

export async function postToolUse(event = {}) {
  const verdict = await runGuards(POST_GUARDS, event)
  return { ...verdict, violations: verdict.allow ? [] : [verdict] }
}

// Terminal-Grenze fuer den IDE-Adapter: Veroeffentlichen nur mit explizitem
// Release-GO. Der Daemon selbst ruft Git ausschliesslich im Release-Service.
export function gitPublishVerb(command) {
  // Segmentweise und tokenbasiert: `git -c user.name=x push` ist derselbe
  // Veroeffentlichungsbefehl wie `git push`. Ein Deny ist hier billiger als
  // eine zu clevere Regex.
  const segments = String(command || '').split(/&&|\|\||;|\|/)
  for (const segment of segments) {
    const tokens = segment.trim().split(/\s+/).filter(Boolean)
    if (!tokens.length) continue
    const executable = (token) => /(^|[\\/])(git|git\.exe|gh|gh\.exe)["']?$/.test(token)
    if (tokens.some(executable)) {
      if (tokens.some((token) => /^git(\.exe)?["']?$/i.test(token) || /[\\/]git(\.exe)?["']?$/i.test(token))) {
        if (tokens.some((token) => token === 'commit')) return 'commit'
        if (tokens.some((token) => token === 'push')) return 'push'
        if (tokens.some((token) => token === 'merge')) return 'merge'
      }
      if (tokens.some((token) => /[\\/]?gh(\.exe)?["']?$/i.test(token)) && tokens.includes('pr') && tokens.some((token) => token === 'create' || token === 'merge')) {
        return 'pr'
      }
    }
  }
  // Letzte Klammer: `sh -c "git push"`, `bash -lc 'gh pr merge'` und
  // aehnliche Verpackungen, in denen das erste Token nicht git/gh ist.
  const text = String(command || '')
  const fallback = text.match(/\bgit(?:\.exe)?\b[^\n;&|]*\b(push|commit|merge)\b/i)
  if (fallback) return fallback[1].toLowerCase()
  if (/\bgh(?:\.exe)?\b[^\n;&|]*\bpr\b[^\n;&|]*\b(create|merge)\b/i.test(text)) return 'pr'
  return ''
}
