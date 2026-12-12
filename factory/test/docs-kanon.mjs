// Kanonischer Doku-Check. Die Architektur-Anker pruefen den Code gegen die
// Landkarte; dieser Lauf prueft die Dokumente gegen ihre Aufgaben. Ein README,
// das Testmatrix und Kennzahlen mitschleppt, ein todo.md mit abgehakter Arbeit
// und ein Changelog ohne Cut-Regel sind keine Geschmacksfragen: sie erzeugen
// zwei Wahrheiten, und die teurere gewinnt.
//
// Eigenstaendig: `node factory/test/docs-kanon.mjs`.
// Im Gate: `npm run test:docs` und der direkte `verify.mjs`-Pfad.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const abs = (rel) => path.join(root, rel)
const read = (rel) => fs.readFileSync(abs(rel), 'utf8')
const exists = (rel) => fs.existsSync(abs(rel))
const lines = (rel) => read(rel).split('\n')

let failed = 0
const report = (name, faults, passDetail) => {
  if (!faults.length) {
    console.log(`PASS  ${name}${passDetail ? ` — ${passDetail}` : ''}`)
    return
  }
  failed += 1
  console.log(`FAIL  ${name} — ${faults.length} Verletzung(en)`)
  for (const fault of faults) console.log(`        · ${fault}`)
}

const PFLICHT = [
  'README.md',
  'docs/DOKU.md',
  'docs/SYSTEMBESCHREIBUNG.md',
  'docs/ROADMAP.md',
  'todo.md',
  'CHANGELOG.md',
  'docs/changelog/ARCHIV.md',
  'docs/ARCHITEKTUR.md',
  'docs/metrics/factory-metrics.csv',
]
// Die Prosa-Dokumente, fuer die Links, CI-Aussagen und Versionsbezug gelten.
const KANON = ['README.md', 'docs/DOKU.md', 'docs/SYSTEMBESCHREIBUNG.md', 'docs/ROADMAP.md', 'todo.md', 'CHANGELOG.md', 'docs/changelog/ARCHIV.md']
// Ein Versionskopf ist ein Anker. Bindestrich statt Em-Dash macht ihn
// unsichtbar — und damit jede Dublette und jede Reihenfolge gruen.
const VERSION_HEAD = /^## (\d+\.\d+\.\d+[a-z]?) — (\d{4}-\d{2}-\d{2}|ohne Datum) — /gm
const VERSION_HEAD_TEST = /^## (\d+\.\d+\.\d+[a-z]?) — (\d{4}-\d{2}-\d{2}|ohne Datum) — /
const VERSION_FORMAT = /^\d+\.\d+\.\d+[a-z]?$/
// `0.0.10b` ist ein gueltiger Doku-Anker, aber kein gueltiges Semver. Die
// package.json traegt deshalb die Basis; der Suffix lebt im Changelog.
const baseVersion = (version) => version.replace(/[a-z]$/, '')

// --- 1. Pflichtdokumente existieren und sind nicht leer -------------------
const missing = PFLICHT.filter((rel) => !exists(rel) || !read(rel).trim())
report('kanon.pflichtdokumente', missing.map((rel) => `${rel}: fehlt oder ist leer`), `${PFLICHT.length} Pflichtdokumente vorhanden`)

// --- 2. Der Kanon kennt seine eigenen Dokumente --------------------------
// Kanonische Pfade stehen in DOKU.md in Backticks. Genau diese Schreibweise
// wird geprueft; ein Linktext allein ist keine Landkarte.
const dokuText = exists('docs/DOKU.md') ? read('docs/DOKU.md') : ''
const unknown = PFLICHT.filter((rel) => !dokuText.includes(`\`${rel}\``))
report('kanon.doku_karte', unknown.map((rel) => `docs/DOKU.md nennt \`${rel}\` nicht`), `${PFLICHT.length} Pflichtdokumente in der Landkarte`)

// --- 3. README bleibt Einstieg, kein Handbuch ----------------------------
const readme = exists('README.md') ? read('README.md') : ''
const readmeLines = readme ? readme.split('\n').length - (readme.endsWith('\n') ? 1 : 0) : 0
const BUDGET = 240
const readmeFaults = []
if (readmeLines > BUDGET) readmeFaults.push(`README.md hat ${readmeLines} Zeilen, Budget ${BUDGET}`)
if (/npm run test/.test(readme)) readmeFaults.push('README.md nennt Testkommandos (`npm run test…`) — die gehoeren in die Systembeschreibung')
const numberClaim = readme.match(/\b\d+\s+(Module|UI-Module|Einstiege|Zeilen)\b/)
if (numberClaim) readmeFaults.push(`README.md behauptet "${numberClaim[0]}" — Zahlen gehoeren in die CSV`)
if (/\bPASS\b/.test(readme)) readmeFaults.push('README.md nennt PASS-Zahlen — die gehoeren in den Messblock')
if (/\.mjs:\d+/.test(readme)) readmeFaults.push('README.md nennt Code-Zeilenanker — die gehoeren in die Architektur')
report('kanon.readme_budget', readmeFaults, `${readmeLines} Zeilen (Budget ${BUDGET})`)

// --- 4. README beantwortet Fragen — innerhalb des FAQ-Abschnitts ---------
const readmeRows = readme.split('\n')
const faqAt = readmeRows.findIndex((line) => /^## FAQ\s*$/.test(line))
const faqFaults = []
if (faqAt === -1) faqFaults.push('Abschnitt "## FAQ" fehlt')
else {
  const after = readmeRows.slice(faqAt + 1)
  const endAt = after.findIndex((line) => /^## /.test(line))
  const block = endAt === -1 ? after : after.slice(0, endAt)
  const questions = block
    .filter((line) => /^### .+/.test(line))
    .map((line) => line.replace(/^###\s+/, '').trim())
    .filter((title) => title.endsWith('?'))
  if (questions.length < 4) faqFaults.push(`nur ${questions.length} Frage(n) im FAQ-Abschnitt gefunden, mindestens 4 erwartet`)
}
report('kanon.readme_faq', faqFaults, 'FAQ mit Fragen als "### …?"')

// --- 5. Systembeschreibung deckt die technischen Pflichtthemen ----------
const system = exists('docs/SYSTEMBESCHREIBUNG.md') ? read('docs/SYSTEMBESCHREIBUNG.md') : ''
const SYSTEM_ABSCHNITTE = ['## Hausordnung', '## Model Router und Provider', '## Tests und Nachweise', '## Grenzen und Betrieb']
report('kanon.system_abschnitte',
  SYSTEM_ABSCHNITTE.filter((heading) => !system.includes(heading)).map((heading) => `docs/SYSTEMBESCHREIBUNG.md: Abschnitt "${heading}" fehlt`),
  `${SYSTEM_ABSCHNITTE.length} Pflichtabschnitte`)

// --- 6. todo.md ist eine Liste offener Arbeit ----------------------------
const todo = exists('todo.md') ? read('todo.md') : ''
const todoFaults = []
const done = todo.split('\n').filter((line) => /^\s*[-*+] \[[xX]\]/.test(line))
if (done.length) todoFaults.push(`${done.length} abgehakte(r) Punkt(e) in todo.md — erledigte Arbeit gehoert in CHANGELOG.md`)
if (!/^\s*[-*+] \[ \]/m.test(todo)) todoFaults.push('todo.md enthaelt keinen offenen Punkt')
report('kanon.todo_offen', todoFaults, 'keine Haken, offene Punkte vorhanden')

// --- 7. Changelog: Cut, Reihenfolge, Inhalt, sichtbare Koepfe -----------
const changelog = exists('CHANGELOG.md') ? read('CHANGELOG.md') : ''
const changelogLines = changelog ? changelog.split('\n').length - (changelog.endsWith('\n') ? 1 : 0) : 0
const entries = [...changelog.matchAll(VERSION_HEAD)].map((match) => ({ version: match[1], date: match[2] }))
const versions = entries.map((entry) => entry.version)
const changelogFaults = []
if (changelogLines > 300) changelogFaults.push(`CHANGELOG.md hat ${changelogLines} Zeilen, Cut bei 300 — aelteste Versionen nach docs/changelog/ARCHIV.md`)
if (versions.length < 3) changelogFaults.push(`nur ${versions.length} Version(en) erkannt`)
if (!changelog.includes('docs/changelog/ARCHIV.md')) changelogFaults.push('CHANGELOG.md verlinkt das Archiv nicht')
if (new Set(versions).size !== versions.length) changelogFaults.push('doppelte Versionsnummer im CHANGELOG')
// Ein Anker ist genau einmal vergeben. Steht dieselbe Version hier und im
// Archiv, ist sie zweimal im Baum und jede Suche nach "welcher Stand gilt"
// findet zwei Antworten. Der Cut verschiebt, er kopiert nicht.
const archiveVersions = [...(exists('docs/changelog/ARCHIV.md') ? read('docs/changelog/ARCHIV.md') : '').matchAll(VERSION_HEAD)].map((match) => match[1])
const archiveRepeats = archiveVersions.filter((version, index) => archiveVersions.indexOf(version) !== index)
if (archiveRepeats.length) changelogFaults.push(`doppelte Versionsnummer im ARCHIV: ${[...new Set(archiveRepeats)].join(', ')}`)
// Eine Kollision ist historisch und im Archiv selbst benannt: `0.0.13t`
// tragen zwei Arbeiten (Rechte-Guard und Chromium), beide Fassungen bleiben
// vollstaendig (Stand-Notiz in docs/changelog/ARCHIV.md). Sie ist die einzige
// Ausnahme; jede neue Dublette ist rot.
const LEGACY_DOUBLE = new Set(['0.0.13t'])
const doubleBooked = archiveVersions.filter((version) => versions.includes(version) && !LEGACY_DOUBLE.has(version))
if (doubleBooked.length) changelogFaults.push(`Version in CHANGELOG und ARCHIV doppelt: ${[...new Set(doubleBooked)].join(', ')}`)
for (const row of changelog.split('\n')) {
  if (!/^## \d+\.\d+\.\d+/.test(row)) continue
  if (/^## \d+\.\d+\.\d+[a-z]?\s+[-–]\s+/.test(row)) {
    changelogFaults.push(`Versionskopf mit Bindestrich: "${row}" — der Parser (und der Leser) erwartet " — "`)
    continue
  }
  if (!VERSION_HEAD_TEST.test(row)) changelogFaults.push(`Versionskopf ohne gültiges Datum: "${row}"`)
}
// Jede Version braucht Inhalt. Drei leere Ueberschriften sind kein Changelog.
let currentEntry = null
const emptyVersions = []
for (const row of changelog.split('\n')) {
  const head = VERSION_HEAD_TEST.exec(row)
  if (head) {
    currentEntry = { version: head[1], body: 0 }
    emptyVersions.push(currentEntry)
    continue
  }
  if (/^## /.test(row)) { currentEntry = null; continue }
  if (currentEntry && row.trim() && !row.startsWith('#')) currentEntry.body += 1
}
for (const entry of emptyVersions) {
  if (!entry.body) changelogFaults.push(`Version ${entry.version} hat keinen Inhalt`)
}
const rank = (version) => {
  const [, major, minor, patch, suffix] = /^(\d+)\.(\d+)\.(\d+)([a-z]?)$/.exec(version)
  return [Number(major), Number(minor), Number(patch), suffix]
}
const sorted = [...versions].sort((a, b) => {
  const left = rank(a)
  const right = rank(b)
  for (let i = 0; i < 4; i += 1) {
    if (left[i] === right[i]) continue
    return left[i] > right[i] ? -1 : 1
  }
  return 0
})
if (versions.join(',') !== sorted.join(',')) changelogFaults.push(`Versionen nicht absteigend: ${versions.join(' > ')}`)
report('kanon.changelog_budget', changelogFaults, `${versions.length} Versionen, ${changelogLines} Zeilen`)

// --- 8. Versionsmuster, Basis-Semver und package.json -------------------
const pkg = exists('package.json') ? JSON.parse(read('package.json')) : {}
const versionFaults = []
const newest = versions[0]
const badVersion = versions.find((version) => !VERSION_FORMAT.test(version))
if (badVersion) versionFaults.push(`Version "${badVersion}" passt nicht auf x.y.zz[a-z]`)
if (newest && pkg.version !== baseVersion(newest)) {
  versionFaults.push(`package.json sagt ${pkg.version ?? 'nichts'}, Basis der neuesten Changelog-Version ${newest} ist ${baseVersion(newest)}`)
}
const roadmap = exists('docs/ROADMAP.md') ? read('docs/ROADMAP.md') : ''
if (newest && !roadmap.includes(`\`${newest}\``)) {
  versionFaults.push(`docs/ROADMAP.md nennt die neueste Version ${newest} nicht`)
}
report('kanon.version', versionFaults, `${newest ?? 'keine'} (Basis ${newest ? baseVersion(newest) : '—'}) = package.json`)

// --- 9. Roadmap traegt Zielbild, Etappen, Scope und Parallelregel --------
const ROADMAP_ABSCHNITTE = ['## Zielbild', '## Etappen', '## Scope', '## Versionshistorie', '## Parallelität und Versions-Suffixe']
const roadmapFaults = ROADMAP_ABSCHNITTE
  .filter((heading) => !roadmap.includes(heading))
  .map((heading) => `docs/ROADMAP.md: Abschnitt "${heading}" fehlt`)
if (!/^### Drin/m.test(roadmap)) roadmapFaults.push('docs/ROADMAP.md: "### Drin" fehlt')
if (!/^### Draußen/m.test(roadmap)) roadmapFaults.push('docs/ROADMAP.md: "### Draußen" fehlt')
report('kanon.roadmap', roadmapFaults, `${ROADMAP_ABSCHNITTE.length} Pflichtabschnitte, Scope getrennt`)

// --- 10. Die Architektur ist die letzte Pflichtdoku ---------------------
const order = lines('docs/DOKU.md').find((line) => line.startsWith('Pflichtreihenfolge:')) || ''
const ARCH_ORDER = ['README.md', 'docs/SYSTEMBESCHREIBUNG.md', 'docs/ROADMAP.md', 'todo.md', 'CHANGELOG.md', 'docs/changelog/ARCHIV.md', 'docs/ARCHITEKTUR.md']
const archFaults = ARCH_ORDER
  .filter((rel) => !order.includes(rel))
  .map((rel) => `docs/DOKU.md: Pflichtreihenfolge nennt ${rel} nicht`)
if (!order.trimEnd().endsWith('docs/ARCHITEKTUR.md')) archFaults.push('docs/DOKU.md: Pflichtreihenfolge endet nicht mit docs/ARCHITEKTUR.md')
const arch = exists('docs/ARCHITEKTUR.md') ? read('docs/ARCHITEKTUR.md') : ''
if (!/^# Architektur — Ist-Zustand/m.test(arch)) archFaults.push('docs/ARCHITEKTUR.md: Kopf ist nicht als Ist-Zustand markiert')
report('kanon.architektur_zuletzt', archFaults, 'Architektur steht am Ende der Pflichtreihenfolge')

// --- 11. Kein CI, keine CI-Behauptung -----------------------------------
const ciFaults = []
for (const rel of ['.github/workflows']) {
  if (!exists(rel)) continue
  for (const entry of fs.readdirSync(abs(rel))) {
    if (/\.ya?ml$/.test(entry)) ciFaults.push(`${rel}/${entry}: Workflow-Datei existiert, CI ist gestrichen`)
  }
}
for (const rel of KANON) {
  if (!exists(rel)) continue
  lines(rel).forEach((line, index) => {
    if (!/GitHub Actions/.test(line)) return
    if (/kein|keine|nicht|gestrichen/i.test(line)) return
    ciFaults.push(`${rel}:${index + 1} behauptet GitHub Actions ohne Absage`)
  })
}
report('kanon.keine_ci', ciFaults, 'keine Workflow-Datei, keine CI-Behauptung')

// --- 12. Lokale Links und Kommandos loesen auf --------------------------
// Eine Doku darf keine Datei verlinken, die es nicht gibt, und kein Kommando
// nennen, das package.json nicht kennt. Beides ist sonst nur Prosa mit Pfeil.
const linkFaults = []
let linksChecked = 0
for (const rel of KANON) {
  if (!exists(rel)) continue
  for (const match of read(rel).matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = match[1]
    if (/^(https?:|#|mailto:)/.test(target)) continue
    const clean = target.split('#')[0]
    if (!clean) continue
    linksChecked += 1
    const resolved = path.resolve(path.dirname(abs(rel)), clean)
    if (!fs.existsSync(resolved)) linkFaults.push(`${rel}: Linkziel ${target} fehlt`)
  }
}
const scripts = Object.keys(pkg.scripts || {})
const scriptFaults = []
let scriptsChecked = 0
for (const match of system.matchAll(/npm run ([\w:.-]+)/g)) {
  scriptsChecked += 1
  if (!scripts.includes(match[1])) scriptFaults.push(`docs/SYSTEMBESCHREIBUNG.md: npm-Skript "${match[1]}" fehlt in package.json`)
}
report('kanon.verweise', [...linkFaults, ...scriptFaults], `${linksChecked} lokale Links, ${scriptsChecked} npm-Kommandos`)

// --- 13. Die CSV ist eine Tabelle, kein Sammeltext ----------------------
const csvFaults = []
let csvRows = 0
if (exists('docs/metrics/factory-metrics.csv')) {
  const rows = read('docs/metrics/factory-metrics.csv').split('\n').filter((row) => row.trim())
  const header = rows[0]?.split(',') ?? []
  if (header[0] !== 'metric') csvFaults.push('Kopfzeile beginnt nicht mit "metric"')
  const stamps = header.slice(1)
  for (const stamp of stamps) {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/.test(stamp)) csvFaults.push(`Spaltenkopf "${stamp}" ist kein UTC-Stempel YYYY-MM-DDTHH:MMZ`)
  }
  const names = new Set()
  for (const row of rows.slice(1)) {
    const cells = row.split(',')
    csvRows += 1
    if (cells.length !== header.length) csvFaults.push(`Zeile "${cells[0]}" hat ${cells.length} Zellen, Kopf hat ${header.length}`)
    if (!cells[0]?.trim()) csvFaults.push('leerer Kennzahlenname')
    else if (names.has(cells[0])) csvFaults.push(`Kennzahl "${cells[0]}" doppelt`)
    else names.add(cells[0])
  }
}
report('kanon.metrics_csv', csvFaults, `${csvRows} Kennzahlen, ${csvFaults.length ? '' : 'Spalten konsistent'}`)

// --- 14. Der Review-Einstieg ist nicht leer und bleibt der Einstieg ------
// Das Regelwerk steht alphabetisch vorne und wird von jedem Review-Agenten
// zuerst gelesen. Ein leeres, umbenanntes oder halb geloeschtes Dokument macht
// diese Zusage still falsch. Geprueft wird der Name, der Einstiegsblock und die
// Zahl der Bewertungsvektoren — nicht die Prosa dazwischen.
const matrix = exists('0-REVIEW-VECTOR-MATRIX.md') ? read('0-REVIEW-VECTOR-MATRIX.md') : ''
const matrixFaults = []
if (!matrix.trim()) matrixFaults.push('0-REVIEW-VECTOR-MATRIX.md: fehlt oder ist leer')
if (!/^# Review Vector Matrix/m.test(matrix)) matrixFaults.push('0-REVIEW-VECTOR-MATRIX.md: Kopf ist nicht "# Review Vector Matrix"')
if (!/EINSTIEG — FÜR JEDEN REVIEW-AGENTEN ZUERST/.test(matrix)) matrixFaults.push('0-REVIEW-VECTOR-MATRIX.md: Einstiegsblock fehlt')
const VECTORS = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10']
const missingVectors = VECTORS.filter((id) => !new RegExp(`\\|\\s*${id}\\s*\\|`).test(matrix))
if (missingVectors.length) matrixFaults.push(`0-REVIEW-VECTOR-MATRIX.md: Vektoren fehlen: ${missingVectors.join(', ')}`)
report('kanon.review_einstieg', matrixFaults, 'Kopf, Einstiegsblock und 10 Vektoren')

// --- 15. Umgebungen haben genau zwei Namen -------------------------------
// Zwei Agents, die dieselbe Maschine verschieden benennen, schreiben zwei
// Wahrheiten ueber denselben Lauf. Geprueft wird die Festlegung selbst, nicht
// die Prosa: beide Namen muessen im Kanon stehen, und die Ersatznamen duerfen
// im Kanon nicht als Umgebung auftauchen.
const defs = exists('docs/DEFINITIONEN.md') ? read('docs/DEFINITIONEN.md') : ''
const agents = exists('AGENTS.md') ? read('AGENTS.md') : ''
const UMGEBUNGEN = ['BUFFY A', 'BUFFY B']
const envFaults = []
for (const name of UMGEBUNGEN) {
  if (!new RegExp(`\\*\\*${name}\\*\\*`).test(defs)) envFaults.push(`docs/DEFINITIONEN.md: ${name} ist nicht festgelegt`)
  if (!agents.includes(name)) envFaults.push(`AGENTS.md: ${name} fehlt`)
}
// Die zwei Aufzeichnungen bleiben aussen vor: Changelog und Archiv sind Belege
// eines Tages und werden nicht nachgeschrieben (DEFINITIONEN, Doku-Grenzen 3).
const ERSATZNAMEN = [/diese Maschine/i, /lokale Maschine/i, /auf diesem Rechner/i, /auf dieser Maschine/i]
const HISTORIE = new Set(['CHANGELOG.md', 'docs/changelog/ARCHIV.md'])
for (const rel of KANON) {
  if (!exists(rel) || HISTORIE.has(rel)) continue
  lines(rel).forEach((line, index) => {
    // Die Regel selbst muss die verbotenen Woerter nennen duerfen.
    if (/keine Umgebungsnamen/.test(line)) return
    for (const pattern of ERSATZNAMEN) {
      if (pattern.test(line)) envFaults.push(`${rel}:${index + 1} nennt eine Umgebung als "${line.trim().slice(0, 60)}"`)
    }
  })
}
report('kanon.umgebungen', envFaults, `${UMGEBUNGEN.join(' und ')} festgelegt, keine Ersatznamen im Kanon`)

// --- 16. Archivgrenze: 10 MiB fuer docs/ ohne docs/archiv ----------------
// Die Grenze war bisher Prosa und wurde dreimal gerissen. Gemessen wird der
// Arbeitsbaum ohne den Archivordner: was dort liegt, ist bewusst alt und
// zaehlt nicht gegen das Budget der gepflegten Doku.
const ARCHIV_MIB = 10
const sizeFaults = []
let docBytes = 0
let docFiles = 0
const walkDocs = (rel) => {
  for (const entry of fs.readdirSync(abs(rel), { withFileTypes: true })) {
    const child = `${rel}/${entry.name}`
    if (entry.name === 'archiv' && rel === 'docs') continue
    if (entry.isDirectory()) walkDocs(child)
    else if (entry.isFile()) {
      docBytes += fs.statSync(abs(child)).size
      docFiles += 1
    }
  }
}
if (exists('docs')) walkDocs('docs')
const docMib = docBytes / (1024 * 1024)
if (docMib > ARCHIV_MIB) {
  sizeFaults.push(`docs/ hat ${docMib.toFixed(2)} MiB in ${docFiles} Dateien, Grenze ${ARCHIV_MIB} MiB — das Aelteste nach docs/archiv/ verschieben`)
}
report('kanon.archivgrenze', sizeFaults, `${docMib.toFixed(2)} MiB in ${docFiles} Dateien (Grenze ${ARCHIV_MIB} MiB, ohne docs/archiv/)`)

if (failed) {
  console.error(`Doku-Kanon rot: ${failed} Pruefung(en). Die Dokumente widersprechen ihren Aufgaben.`)
  process.exit(1)
}
console.log(`Doku-Kanon gruen: ${PFLICHT.length} Pflichtdokumente, README ${readmeLines} Zeilen, Changelog ${versions.length} Versionen.`)
