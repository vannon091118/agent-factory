#!/usr/bin/env node
// Erzeugt die Journal-Aussage in der README aus den Protokollen selbst.
//
// Grund: der Satz "Lauf 16 ist der einzige Lauf in Stufe 2" stand von Hand in
// der README und war falsch — Lauf 12 stand im Journal in `plan-review`.
// Eine Aussage ueber den Stand wird erzeugt, nicht gepflegt: dieses Skript
// liest die Journale (`protokoll-*.json`, `mission-lauf7.log`) und schreibt
// den Block zwischen den Markern neu. `--check` macht dieselbe Rechnung und
// ist Teil von `npm run test:docs`: wer den Block von Hand aendert, faellt rot.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const README = path.join(HERE, 'README.md')
const BEGIN = '<!-- journal:beginn (erzeugt von journal-auswertung.mjs — nicht von Hand aendern) -->'
const END = '<!-- journal:ende -->'

function journalFacts() {
  const facts = []
  for (const name of fs.readdirSync(HERE).sort()) {
    if (!/^protokoll-.*\.json$/.test(name)) continue
    const data = JSON.parse(fs.readFileSync(path.join(HERE, name), 'utf8'))
    const journal = Array.isArray(data?.mission?.journal) ? data.mission.journal : []
    const reached = [...new Set(journal.map((entry) => entry.stage).filter(Boolean))]
    facts.push({
      label: String(data.label || name),
      missionId: String(data.mission?.id || ''),
      file: name,
      journal: journal.map((entry) => ({ state: entry.state || '', stage: entry.stage || '', at: entry.at || '' })),
      reached,
    })
  }
  // Lauf 7 liegt nur als Log vor: `MISSION <state>/<stage>` je Zeile.
  const logPath = path.join(HERE, 'mission-lauf7.log')
  if (fs.existsSync(logPath)) {
    const text = fs.readFileSync(logPath, 'utf8')
    const missionId = text.match(/mission-[a-z0-9]+-[a-f0-9]+/)?.[0] || ''
    const journal = [...text.matchAll(/MISSION ([\w-]+)\/([\w-]+)/g)].map((m) => ({ state: m[1], stage: m[2], at: '' }))
    facts.push({
      label: 'lauf7 (Log)',
      missionId,
      file: 'mission-lauf7.log',
      journal,
      reached: [...new Set(journal.map((entry) => entry.stage))],
    })
  }
  return facts.sort((a, b) => a.label.localeCompare(b.label, 'de', { numeric: true }))
}

export function journalBlock(facts = journalFacts()) {
  const inReview = facts.filter((fact) => fact.reached.includes('plan-review'))
  const lines = facts.map((fact) => {
    if (!fact.journal.length) {
      return `- ${fact.label} (\`${fact.missionId}\`, ${fact.file}): kein Journal im Protokoll — daraus ist keine Stufen-Aussage ableitbar.`
    }
    const way = fact.journal.map((entry) => `${entry.state}/${entry.stage}`).join(' → ')
    const at = fact.journal.find((entry) => entry.stage === 'plan-review')?.at || ''
    return `- ${fact.label} (\`${fact.missionId}\`, ${fact.file}): ${way}${at ? `, \`plan-review\` um ${at.slice(0, 16).replace('T', ' ')} Uhr` : ''}.`
  })
  const names = inReview.map((fact) => `${fact.label} (\`${fact.missionId}\`)`).join(', ')
  return [
    BEGIN,
    'Aus den Journalen gelesen (nicht von Hand gepflegt):',
    '',
    ...lines,
    '',
    `Laufe in \`plan-review\` laut Journal: ${names || 'keiner'}. Damit ist jeder aeltere Satz, der einen einzigen dieser Lauufe nennt, falsch; massgeblich ist diese Liste.`,
    END,
  ].join('\n')
}

function currentBlock(text) {
  const start = text.indexOf(BEGIN)
  const end = text.indexOf(END)
  if (start === -1 || end === -1 || end < start) return null
  return text.slice(start, end + END.length)
}

const check = process.argv.includes('--check')
const facts = journalFacts()
const expected = journalBlock(facts)
const text = fs.readFileSync(README, 'utf8')
const actual = currentBlock(text)
if (!actual) {
  console.error(`FAIL  dice.journal — Marker fehlen in artifacts/dice-mission/README.md (${BEGIN} … ${END})`)
  process.exit(1)
}
if (check) {
  if (actual !== expected) {
    console.error('FAIL  dice.journal — README-Block weicht von den Journalen ab. `node artifacts/dice-mission/journal-auswertung.mjs` schreibt ihn neu.')
    process.exit(1)
  }
  const reviewed = facts.filter((fact) => fact.reached.includes('plan-review')).length
  console.log(`PASS  dice.journal — ${facts.length} Quellen gelesen, Lauf/Läufe in plan-review: ${reviewed}`)
} else {
  fs.writeFileSync(README, text.replace(actual, expected))
  console.log('WRITE artifacts/dice-mission/README.md — Journal-Block aus den Protokollen erzeugt')
}
