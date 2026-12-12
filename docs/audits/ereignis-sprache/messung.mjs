// Messung "Ereignis -> sichtbare Zeile" auf einer echten Datenbank.
//
// Kein Urteil aus dem Quelltext: jede Zeile wird aus `events` gelesen und
// durch beide Fassungen geschickt — den Stand vor `feat/ereignis-sprache`
// (`git show <ref>:factory/shared/domain.mjs`) und den heutigen. Beide Texte
// werden mit derselben Regel (`eventLanguageFaults`) klassifiziert: Sprache
// oder Aufzaehlung.
//
//   node docs/audits/ereignis-sprache/messung.mjs [--db <pfad>] [--ref <rev>] [--write]
//
// Rohdatenquelle der Belege: `node factory/test/demo.mjs` schreibt
// `factory/test/.tmp/demo.db`.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { eventLanguageFaults, narrateEventParts, narrateTraceEvent } from '../../../factory/shared/ereignis-sprache.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..', '..')
const arg = (name, fallback) => {
  const index = process.argv.indexOf(name)
  return index > 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback
}

const dbPath = path.resolve(ROOT, arg('--db', 'factory/test/.tmp/demo.db'))
const ref = arg('--ref', '0ddcf95')
const write = process.argv.includes('--write')

// Alte Fassung aus dem Git-Stand holen, nicht abschreiben: sonst vergleicht die
// Messung eine Erinnerung mit dem Code.
const oldFile = path.join(ROOT, 'factory/test/.tmp/domain-vorher.mjs')
fs.mkdirSync(path.dirname(oldFile), { recursive: true })
fs.writeFileSync(oldFile, execFileSync('git', ['show', `${ref}:factory/shared/domain.mjs`], { cwd: ROOT, encoding: 'utf8' }))
const before = await import(pathToFileURL(oldFile).href)

if (!fs.existsSync(dbPath)) {
  console.error(`keine Datenbank: ${dbPath} — zuerst "node factory/test/demo.mjs" laufen lassen`)
  process.exit(1)
}
const db = new DatabaseSync(dbPath, { readOnly: true })
const rows = db.prepare('SELECT seq, at, type, data FROM events ORDER BY seq').all()
db.close()

const verdict = (line) => (eventLanguageFaults(line).length ? 'Aufzaehlung' : 'Sprache')
const flat = (event) => ({ ...event, ...event.data })

const measured = rows.map((row) => {
  let data = {}
  // Bestand: eine kaputte Zeile ist selbst ein Befund, kein Grund abzubrechen.
  try { data = JSON.parse(row.data || '{}') } catch {}
  const event = { id: row.seq, t: row.at, type: row.type, ...data }
  const oldLine = before.narrateTraceEvent(event)
  const newLine = narrateTraceEvent(event)
  const parts = narrateEventParts(event)
  return {
    seq: row.seq,
    type: row.type,
    oldLine,
    oldVerdict: verdict(oldLine),
    newLine,
    newVerdict: verdict(newLine),
    questions: ['was', 'warum', 'dann'].filter((key) => Boolean(parts[key])).length,
  }
})

const tally = (key) => measured.filter((entry) => entry[key] === 'Sprache').length
const emptyOld = measured.filter((entry) => !entry.oldLine.trim()).length
const emptyNew = measured.filter((entry) => !entry.newLine.trim()).length
const types = new Set(measured.map((entry) => entry.type))

const lines = [
  `# Ereignis und sichtbare Zeile — Messung auf einem echten Lauf`,
  '',
  `Stand: 2026-12-12 · Zweig \`feat/ereignis-sprache\` · Basis \`${ref}\` · Datenbank \`${path.relative(ROOT, dbPath)}\``,
  `Erzeugt von \`docs/audits/ereignis-sprache/messung.mjs\`; die Zeilen sind Rohdaten aus \`events\`, keine Beispiele.`,
  '',
  `| Kennzahl | vorher | nachher |`,
  `|---|---:|---:|`,
  `| Ereignisse gelesen | ${measured.length} | ${measured.length} |`,
  `| Ereignistypen | ${types.size} | ${types.size} |`,
  `| Zeilen in Sprachform | ${tally('oldVerdict')} | ${tally('newVerdict')} |`,
  `| Zeilen als Aufzaehlung | ${measured.length - tally('oldVerdict')} | ${measured.length - tally('newVerdict')} |`,
  `| leere Zeilen | ${emptyOld} | ${emptyNew} |`,
  '',
  '## Je Ereignistyp',
  '',
  '| Typ | vorher (echt) | vorher | nachher (echt) | nachher |',
  '|---|---|---|---|---|',
]
const seen = new Set()
for (const entry of measured) {
  if (seen.has(entry.type)) continue
  seen.add(entry.type)
  const cell = (value) => String(value).replace(/\|/g, '\\|')
  lines.push(`| \`${entry.type}\` | ${cell(entry.oldLine) || '*(leer)*'} | ${entry.oldVerdict} | ${cell(entry.newLine)} | ${entry.newVerdict} |`)
}

console.log(lines.join('\n'))
if (write) {
  const target = path.join(HERE, '2026-12-12-vorher-nachher.md')
  fs.writeFileSync(target, `${lines.join('\n')}\n`)
  console.log(`\nWRITE ${path.relative(ROOT, target)}`)
}
if (measured.length - tally('newVerdict') > 0) process.exitCode = 1
