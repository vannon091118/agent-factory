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
//
// Der Filter liest nicht den rohen String, sondern das, was die Shell aus dem
// String macht: `g""it push` ist fuer einen Zeichenvergleich kein Git, fuer
// `/bin/sh -lc` aber genau `git push`. Die Aufloesung steht direkt darunter;
// hier bleibt nur die Frage, ob ein aufgeloestes Wort Git oder `gh` ist.
const OPERATOR_CHARS = new Set([';', '&', '|', '(', ')'])

/**
 * Zerlegt eine Shell-Zeile in Woerter und Operatoren, so wie die Shell sie
 * sieht: Anfuehrungszeichen (einfach, doppelt) entfernt, Backslash aufgeloest,
 * Zeilenfortsetzung zusammengezogen, `$IFS`/`${IFS}` als Feldschluss. Jeder
 * Eintrag ist `{ type: 'word' | 'op', value }`. Kein Ersatz fuer die Shell:
 * Parameter-, Kommando- und Arithmetiksubstitution loest diese Funktion nicht
 * auf, sie bleibt bei allem Unklaren konservativ.
 */
export function shellWords(command) {
  const text = String(command ?? '')
  const tokens = []
  let word = ''
  let open = false
  let quote = ''
  const flush = () => {
    if (!open) return
    tokens.push({ type: 'word', value: word })
    word = ''
    open = false
  }

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]

    if (quote === "'") {
      if (ch === "'") quote = ''
      else word += ch
      continue
    }

    if (quote === '"') {
      if (ch === '"') {
        quote = ''
        continue
      }
      if (ch === '\\') {
        const next = text[i + 1]
        // In doppelten Anfuehrungszeichen verliert der Backslash nur vor
        // $ ` " \ und Zeilenende seine Bedeutung.
        if (next === undefined) {
          word += ch
          continue
        }
        if (next === '\n') {
          i += 1
          continue
        }
        if ('$`"\\'.includes(next)) {
          word += next
          i += 1
          continue
        }
        word += ch
        continue
      }
      word += ch
      continue
    }

    if (ch === '\\') {
      const next = text[i + 1]
      // Backslash am Zeilenende ist eine Zeilenfortsetzung: beide Zeichen
      // verschwinden, das Wort waechst zusammen.
      if (next === '\n') {
        i += 1
        continue
      }
      if (next === undefined) {
        word += ch
        open = true
        continue
      }
      word += next
      open = true
      i += 1
      continue
    }

    if (ch === "'" || ch === '"') {
      quote = ch
      open = true
      continue
    }

    // $IFS und ${IFS} sind der Feldtrenner der Shell, kein Text.
    if (ch === '$' && (text.startsWith('${IFS}', i) || text.startsWith('$IFS', i))) {
      flush()
      i += text.startsWith('${IFS}', i) ? 5 : 3
      continue
    }

    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      flush()
      continue
    }

    if (OPERATOR_CHARS.has(ch)) {
      flush()
      let op = ch
      while (text[i + 1] === ch) {
        op += ch
        i += 1
      }
      tokens.push({ type: 'op', value: op })
      continue
    }

    word += ch
    open = true
  }

  flush()
  return tokens
}

/**
 * Die Befehle einer Zeile: jeder Operator (`;`, `;;`, `&`, `&&`, `|`, `||`,
 * Klammern) beginnt einen neuen Abschnitt. Ein Abschnitt ist eine Wortliste.
 */
export function shellSegments(command) {
  const segments = []
  let current = []
  for (const token of shellWords(command)) {
    if (token.type === 'op') {
      segments.push(current)
      current = []
      continue
    }
    current.push(token.value)
  }
  segments.push(current)
  return segments
}

const PUBLISH_SUBCOMMANDS = new Set(['push', 'commit', 'merge'])
const SHELL_NAMES = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'ash', 'busybox'])
// Ein Skript in einem Skript ist endlich tief. Mehr als vier Verpackungen
// (`sudo sh -c "sh -c ..."`) sind kein Befehl mehr, sondern ein Spiel.
const MAX_SHELL_DEPTH = 4

function programName(word) {
  // Eine Kommandosubstitution im Wort loest die Shell vor dem Start auf:
  // `git$(echo) push` ist `git push`. Fuer den Namensvergleich faellt sie weg.
  const bare = String(word ?? '').replace(/\$\([^)]*\)|`[^`]*`/g, '')
  const base = bare.split(/[\\/]/).pop() || ''
  return base.toLowerCase().replace(/\.exe$/, '')
}

// Kommandosubstitution laeuft vor dem Befehl, der sie enthaelt: `$(git push)`
// ist ein Publish, auch wenn das erste Wort `echo` heisst.
function substitutionsOf(text) {
  const source = String(text ?? '')
  const found = []
  for (let i = 0; i < source.length; i += 1) {
    if (source[i] === '`') {
      const end = source.indexOf('`', i + 1)
      if (end > i) {
        found.push(source.slice(i + 1, end))
        i = end
      }
      continue
    }
    if (source[i] === '$' && source[i + 1] === '(') {
      let depth = 0
      for (let j = i + 1; j < source.length; j += 1) {
        if (source[j] === '(') depth += 1
        else if (source[j] === ')') {
          depth -= 1
          if (depth === 0) {
            found.push(source.slice(i + 2, j))
            i = j
            break
          }
        }
      }
    }
  }
  return found
}

function verbOfSegment(words, depth) {
  if (!words.length) return ''
  const names = words.map(programName)

  // `git\ push` ist fuer die Shell ein Programm namens `git push` und damit
  // kein Publish. Der Filter hat es vorher gesperrt, und ein Filter, der
  // ploetzlich mehr durchlaesst als gestern, ist keine Verbesserung. Gesperrt
  // bleibt nur die Kommandoposition: `echo "git push"` ist Text, kein Befehl.
  const commandWord = words[0].trim().split(/\s+/)
  if (commandWord.length > 1 && programName(commandWord[0]) === 'git') {
    const glued = commandWord.slice(1).map((part) => part.toLowerCase())
      .find((part) => PUBLISH_SUBCOMMANDS.has(part))
    if (glued) return glued
  }

  // `git -c user.name=x push` ist derselbe Veroeffentlichungsbefehl wie
  // `git push`; `sudo git push` und `env git push` ebenso.
  const gitAt = names.indexOf('git')
  if (gitAt >= 0) {
    const verb = words.slice(gitAt + 1).map((word) => word.toLowerCase())
      .find((word) => PUBLISH_SUBCOMMANDS.has(word))
    if (verb) return verb
  }

  const ghAt = names.indexOf('gh')
  if (ghAt >= 0) {
    const args = words.slice(ghAt + 1).map((word) => word.toLowerCase())
    if (args.includes('pr') && (args.includes('create') || args.includes('merge'))) return 'pr'
  }

  if (depth >= MAX_SHELL_DEPTH) return ''

  // `sh -c '...'`, `bash -lc "..."`: der Skripttext ist ausfuehrbarer Text.
  // Ihn als Argument zu behandeln waere die Luecke, die der Filter schliessen
  // soll.
  if (SHELL_NAMES.has(names[0])) {
    const flag = words.findIndex((word, index) => index > 0 && /^-[a-z]*c[a-z]*$/i.test(word))
    if (flag > 0 && words[flag + 1] !== undefined) {
      const nested = publishVerbOf(words[flag + 1], depth + 1)
      if (nested) return nested
    }
  }

  if (names[0] === 'eval') {
    const nested = publishVerbOf(words.slice(1).join(' '), depth + 1)
    if (nested) return nested
  }

  return ''
}

function publishVerbOf(text, depth = 0) {
  if (depth > MAX_SHELL_DEPTH) return ''
  for (const segment of shellSegments(text)) {
    const verb = verbOfSegment(segment, depth)
    if (verb) return verb
  }
  for (const inner of substitutionsOf(text)) {
    const verb = publishVerbOf(inner, depth + 1)
    if (verb) return verb
  }
  return ''
}

/**
 * Das Veroeffentlichungsverb eines Befehls, oder `''`. Geprueft werden die
 * Woerter, die die Shell bildet — nicht der Text, den jemand getippt hat.
 */
export function gitPublishVerb(command) {
  return publishVerbOf(String(command || ''))
}
