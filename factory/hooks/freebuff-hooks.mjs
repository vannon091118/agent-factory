// Freebuff-Hooks fuer diese Werkbank.
// Claude-kompatibel: liest den Hook-Payload als JSON von stdin, Exit 2 blockiert.
// Die Hooks sind eine mechanische Bremse, keine Sicherheitsgrenze: wer das Skript
// umgeht, umgeht sie. Verbindlich bleibt der Git-Hook aus .agents_factory.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pruefeFreigabe } from '../../.agents_factory/ci/checkpoint.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const SPUR = path.join(ROOT, '.agents', 'state', 'hooks.jsonl')
const LOCK = path.join(ROOT, '.agents_factory', 'runtime.lock', 'pid.json')

const still = (text) => process.stderr.write(String(text).replace(/\s*$/, '') + '\n')

function liesEingabe() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}')
  } catch {
    return null
  }
}

function protokolliere(eintrag) {
  try {
    mkdirSync(path.dirname(SPUR), { recursive: true })
    appendFileSync(SPUR, `${JSON.stringify({ zeit: new Date().toISOString(), ...eintrag })}\n`, 'utf8')
  } catch {
    // Ein Protokollfehler darf den Agenten nicht blockieren.
  }
}

function laufAktiv() {
  try {
    const { pid } = JSON.parse(readFileSync(LOCK, 'utf8'))
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

// Ein Terminalbefehl, der Git veroeffentlicht, braucht eine gueltige Freigabe.
function gitBefehl(command) {
  const text = String(command ?? '')
  if (/\bgit\s+(-[^\s]+\s+)*commit\b/.test(text)) return 'commit'
  if (/\bgit\s+(-[^\s]+\s+)*push\b/.test(text)) return 'push'
  if (/\bgit\s+(-[^\s]+\s+)*merge\b/.test(text)) return 'merge'
  return ''
}

function zielPfad(toolInput) {
  const roh = toolInput?.file_path ?? toolInput?.path ?? toolInput?.notebook_path ?? ''
  if (!roh) return ''
  return path.isAbsolute(roh) ? path.resolve(roh) : path.resolve(ROOT, roh)
}

function preToolUse(payload) {
  const werkzeug = payload.tool_name ?? ''
  const eingabe = payload.tool_input ?? {}

  if (werkzeug === 'Bash') {
    const art = gitBefehl(eingabe.command)
    if (!art) return 0
    const freigabe = pruefeFreigabe()
    if (freigabe.ok) return 0
    still(`HOOK: git ${art} blockiert - ${freigabe.grund}.`)
    still('HOOK: Erst den Distill-Report quittieren; Details: node .agents_factory/ci/pipeline.mjs --status')
    protokolliere({ event: 'PreToolUse', rolle: 'git-sperre', art, blockiert: true, grund: freigabe.grund })
    return 2
  }

  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(werkzeug)) {
    const ziel = zielPfad(eingabe)
    const relativ = ziel ? path.relative(ROOT, ziel) : ''
    if (!relativ || relativ.startsWith('..')) return 0
    if (relativ.split(path.sep)[0] === '.agents_factory' && laufAktiv()) {
      still(`HOOK: Schreibzugriff auf ${relativ} blockiert - ein Pipeline-Lauf ist aktiv.`)
      still('HOOK: Waehrend eines Laufs bleibt .agents_factory unveraendert (AGENTS.md P0).')
      protokolliere({ event: 'PreToolUse', rolle: 'runtime-schutz', ziel: relativ, blockiert: true })
      return 2
    }
    return 0
  }

  return 0
}

function postToolUse(payload) {
  const werkzeug = String(payload.tool_name ?? '')
  const klasse =
    werkzeug === 'Bash'
      ? 'terminal'
      : ['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(werkzeug)
        ? 'datei'
        : werkzeug === 'Read'
          ? 'lesen'
          : 'andere'
  protokolliere({
    event: 'PostToolUse',
    werkzeug,
    klasse,
    ziel: zielPfad(payload.tool_input ?? {}) || undefined,
  })
  return 0
}

const payload = liesEingabe()
if (!payload) {
  protokolliere({ event: 'unlesbar' })
  process.exit(0)
}

const event = payload.hook_event_name ?? payload.hook_event ?? ''
if (event === 'PreToolUse') process.exit(preToolUse(payload))
if (event === 'PostToolUse') process.exit(postToolUse(payload))
if (event === 'Stop') process.exit(0)
process.exit(0)
