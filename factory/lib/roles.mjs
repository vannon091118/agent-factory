// Laedt Rollen und injiziert die Skills, die die Rolle in Zeile 1 nennt.
// Ersetzt die alte Runtime-Injektion, ohne AGENTS.md oder Git zu brauchen.
import path from 'node:path'
import { readFile, readdir } from 'node:fs/promises'
import { ROOT, WAREHOUSE } from './store.mjs'

const ROLE_DIR = path.join(WAREHOUSE, 'roles')
const SKILL_DIR = path.join(ROOT, 'skill')

export const MODE_SUFFIX = {
  strict:
    'VERSCHAERFT: Halte exakt das vorgegebene Ausgabeformat ein. Keine Prosa ausserhalb des Reports, keine Wiederholung des Auftrags, keine Ausschmueckung. Schliesse mit genau einem CONTRACT-Block ab.',
  loose:
    'LOCKER: Antworte knapp und direkt. Keine Zusammenfassung der Aufgabe, keine Floskeln, keine Wiederholungen.',
  normal: '',
}

export async function listRoles(extra = {}) {
  let fromDisk = []
  try {
    const files = await readdir(ROLE_DIR)
    fromDisk = files.filter((f) => f.endsWith('.txt')).map((f) => f.replace(/\.txt$/, ''))
  } catch {}
  return [...new Set([...fromDisk, ...Object.keys(extra)])].sort()
}

export function roleTemplate(role, prompt) {
  return [
    `Du bist die Rolle "${role}" in der Factory.`,
    prompt || 'Bearbeite den Auftrag knapp, belege jeden Befund mit Pfad:Zeile und erfinde nichts.',
    '',
    'Antworte auf Deutsch, ohne Floskeln. Fehlt dir Information, sage das, statt zu raten.',
  ].join('\n')
}

// Rollen nennen Skills noch als .agents_factory/skills/<datei>. Kanonisch liegen sie
// unter skill/<datei>; alte Pfade und der Werkbank-Ordner bleiben als Fallback.
async function skillFile(ref) {
  const rel = ref.replace(/^\.\//, '')
  const base = path.basename(rel)
  const candidates = [
    path.join(SKILL_DIR, base),
    path.resolve(ROOT, rel),
    path.resolve(WAREHOUSE, rel.replace(/^\.agents_factory\//, '')),
    path.join(WAREHOUSE, 'skills', base),
  ]
  for (const full of candidates) {
    if (!full.startsWith(ROOT)) continue
    try {
      return { rel, text: (await readFile(full, 'utf8')).trim() }
    } catch {}
  }
  return null
}

async function skillBlock(refs) {
  const parts = []
  for (const ref of refs) {
    const found = await skillFile(ref)
    parts.push(found ? `<!-- ${found.rel} -->\n${found.text}` : `<!-- Skill fehlt: ${ref} -->`)
  }
  return parts.join('\n\n---\n\n')
}

export async function loadRole(role, mode = 'normal', extra = {}) {
  const file = path.join(ROLE_DIR, `${role}.txt`)
  let raw
  if (Object.prototype.hasOwnProperty.call(extra, role)) {
    raw = extra[role]
  } else {
    try {
      raw = await readFile(file, 'utf8')
    } catch {
      throw Object.assign(new Error(`Rolle unbekannt: ${role}`), { code: 'unknown_role' })
    }
  }

  const lines = raw.split(/\r?\n/)
  let skills = []
  if (lines[0]?.startsWith('SKILLS:')) {
    skills = lines[0]
      .slice('SKILLS:'.length)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    lines.shift()
  }

  let text = lines.join('\n')
  const injected = await skillBlock(skills)
  if (text.includes('{{"Skillinhalt"}}')) {
    text = text.replaceAll('{{"Skillinhalt"}}', injected)
  } else if (injected) {
    text = `${injected}\n\n${text}`
  }

  const suffix = MODE_SUFFIX[mode] || ''
  if (suffix) text = `${text.trim()}\n\n${suffix}`

  return { role, skills, text: text.trim() }
}

export function contractReminder(role) {
  const scope = ['thinker', 'atomizer', 'orchestrator', 'department-manager', 'team-lead'].includes(role)
    ? ' Fuer diese Rolle sind zusaetzlich `scope` und `acceptance` Pflicht.'
    : ''
  return [
    '',
    `Pflicht am Ende: eine Zeile \`CONTRACT:\` und darunter genau ein JSON-Block mit`,
    `role="${role}", status (complete|complete_with_warnings|partial|blocked|invalid_input|invalid_output),`,
    'summary, evidence (Array), board: {state (working|idle|blocked|done), summary,',
    'openTasks (Array), knownIssues (Array), checked (Array von Rollen), handoff (String)}.',
    'Bei crosscheck und red-team zusaetzlich verdict und findings.',
    `${scope}`,
  ].join('\n')
}
