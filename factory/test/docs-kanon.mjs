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

// Warnungen statt Blocker (Aufräumaktion): reine Zähl- und Formangaben
// (Todo-Kopfzählung, Versions-Suffix, README-Budget, Roadmap-Versionszeile)
// machen den Lauf nicht mehr rot — sie veralten, ohne dass der Baum falsch
// wird. Hart bleibt, was eine Aussage trägt: Pflichtdokumente existieren,
// todo.md ohne Haken, Punkt je mit Priorität, Messstand-Zahlen stimmen,
// Anker und Links lösen auf.
let warnings = 0
const warnReport = (name, faults) => {
  if (!faults.length) return
  warnings += faults.length
  console.log(`WARN  ${name} — ${faults.length} Hinweis(e), kein Blocker:`)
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
const readmeWarns = []
if (readmeLines > BUDGET) readmeWarns.push(`README.md hat ${readmeLines} Zeilen, Budget ${BUDGET}`)
if (/npm run test/.test(readme)) readmeFaults.push('README.md nennt Testkommandos (`npm run test…`) — die gehoeren in die Systembeschreibung')
// Frueher stand hier eine Wortliste: jede Zahl vor "Module|Pruefungen|Tests"
// war verboten. Das prueft nicht, ob eine Aussage stimmt, sondern ob ein Wort
// vorkommt — und es zwang jede Doku, die eine Zahl nennt, in ein Verstummen.
// Jetzt gilt die Gegenrichtung: nennt das README ein Testergebnis, muss die
// Zahl mit dem Messstand uebereinstimmen. Eine falsche Zahl ist rot, eine
// wahre ist erlaubt.
let measured = null
try {
  measured = JSON.parse(read('docs/audits/testkette/metrics.json'))
} catch {
  readmeFaults.push('docs/audits/testkette/metrics.json ist nicht lesbar — das README kann seinen Messstand nicht belegen')
}
if (measured) {
  for (const claim of readme.matchAll(/([\d.]+)\s*(?:PASS|Prüfungen|Pruefungen|Tests|Prueffälle)\b/g)) {
    const value = Number(claim[1].replace(/\./g, ''))
    if (value !== measured.pass) readmeFaults.push(`README.md nennt "${claim[0]}", der Messstand nennt PASS=${measured.pass}`)
  }
}
if (/\.mjs:\d+/.test(readme)) readmeFaults.push('README.md nennt Code-Zeilenanker — die gehoeren in die Architektur')
report('kanon.readme_budget', readmeFaults, `${readmeLines} Zeilen (Budget ${BUDGET})`)
warnReport('kanon.readme_budget_warnung', readmeWarns)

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
const todoWarns = []
const done = todo.split('\n').filter((line) => /^\s*[-*+] \[[xX]\]/.test(line))
if (done.length) todoFaults.push(`${done.length} abgehakte(r) Punkt(e) in todo.md — erledigte Arbeit gehoert in CHANGELOG.md`)
if (!/^\s*[-*+] \[ \]/m.test(todo)) todoFaults.push('todo.md enthaelt keinen offenen Punkt')
// Die Zahl im Kopf ist eine Behauptung ueber den Bestand. Sie wird hier aus den
// Checkbox-Zeilen gezaehlt, nicht geglaubt: eine handgeschriebene Summe ist die
// erste Zahl, die veraltet.
const todoEntries = todo.split('\n').filter((line) => /^- \[ \]/.test(line))
const counted = {
  punkte: todoEntries.length,
  beauftragt: todoEntries.filter((line) => /^- \[ \] `beauftragt`/.test(line)).length,
  eigentuemer: todoEntries.filter((line) => /^- \[ \] `Eigentümer`/.test(line)).length,
}
const todoClaim = todo.match(/\*\*Zählung:\*\*\s*(\d+)\s*Punkte,\s*(\d+)\s*`beauftragt`,\s*(\d+)\s*`Eigentümer`/)
if (!todoClaim) {
  todoWarns.push('todo.md: Kopf nennt keine Zählung "**Zählung:** N Punkte, N `beauftragt`, N `Eigentümer`"')
} else if (Number(todoClaim[1]) !== counted.punkte || Number(todoClaim[2]) !== counted.beauftragt || Number(todoClaim[3]) !== counted.eigentuemer) {
  todoWarns.push(`todo.md: Kopf sagt ${todoClaim[1]}/${todoClaim[2]}/${todoClaim[3]}, gezaehlt sind ${counted.punkte}/${counted.beauftragt}/${counted.eigentuemer}`)
}
// Prioritaet ist ein Pflichtfeld. Vorher trug kein Punkt eine, und eine
// Release-Regel "keine offenen P0" war damit gegenstandslos: sie pruefte eine
// Menge, die per Konstruktion leer war.
const prio = { P0: 0, P1: 0, P2: 0 }
for (const line of todoEntries) {
  const match = /^- \[ \] `(?:beauftragt|Eigentümer)` `(P[0-2])` /.exec(line)
  if (!match) todoFaults.push(`todo.md: offener Punkt ohne Prioritaet: "${line.slice(0, 70)}"`)
  else prio[match[1]] += 1
}
const prioClaim = todo.match(/`P0` (\d+), `P1` (\d+), `P2` (\d+)/)
if (!prioClaim) {
  todoWarns.push('todo.md: Kopf nennt keine Verteilung "`P0` N, `P1` N, `P2` N"')
} else if (Number(prioClaim[1]) !== prio.P0 || Number(prioClaim[2]) !== prio.P1 || Number(prioClaim[3]) !== prio.P2) {
  todoWarns.push(`todo.md: Kopf sagt P0/P1/P2 ${prioClaim[1]}/${prioClaim[2]}/${prioClaim[3]}, gezaehlt sind ${prio.P0}/${prio.P1}/${prio.P2}`)
}
// Genau ein Zaehl-Block. Ein zweiter entsteht beim Merge, wenn der Kopf
// doppelt hineinlaeuft; `match` liest nur den ersten, der Rest bliebe
// unsichtbar und die Zahlen waeren zwei Wahrheiten.
const claimBlocks = todo.match(/\*\*Zählung:\*\*/g) || []
const prioBlocks = todo.match(/`P0` \d+, `P1` \d+, `P2` \d+/g) || []
if (claimBlocks.length !== 1) todoWarns.push(`todo.md: ${claimBlocks.length} Zähl-Blöcke statt einem`)
if (prioBlocks.length !== 1) todoWarns.push(`todo.md: ${prioBlocks.length} Prioritäts-Verteilungen statt einer`)
report('kanon.todo_offen', todoFaults, `keine Haken, ${counted.punkte} offene Punkte (${counted.beauftragt} beauftragt, ${counted.eigentuemer} Eigentümer; P0 ${prio.P0}, P1 ${prio.P1}, P2 ${prio.P2})`)
warnReport('kanon.todo_warnung', todoWarns)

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
// Keine Ausnahme fuer eine doppelte Nummer: tragen zwei Arbeiten dieselbe
// Version, werden sie unter einem Anker getrennt beschrieben. Ein zweiter
// Anker mit derselben Zahl ist ein Doku-Fehler, kein Sonderfall.
const archiveRepeats = archiveVersions.filter((version, index) => archiveVersions.indexOf(version) !== index)
if (archiveRepeats.length) changelogFaults.push(`doppelte Versionsnummer im ARCHIV: ${[...new Set(archiveRepeats)].join(', ')}`)
// Eine Version lebt an genau einer Stelle. Steht dieselbe Nummer hier und im
// Archiv, ist der Cut kopiert statt verschoben; eine doppelte Arbeit unter
// derselben Nummer bekommt einen Anker mit zwei Absaetzen, nicht zwei Anker.
const doubleBooked = archiveVersions.filter((version) => versions.includes(version))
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
const versionWarns = []
const newest = versions[0]
const badVersion = versions.find((version) => !VERSION_FORMAT.test(version))
if (badVersion) versionWarns.push(`Version "${badVersion}" passt nicht auf x.y.zz[a-z]`)
if (newest && pkg.version !== baseVersion(newest)) {
  versionFaults.push(`package.json sagt ${pkg.version ?? 'nichts'}, Basis der neuesten Changelog-Version ${newest} ist ${baseVersion(newest)}`)
}
const roadmap = exists('docs/ROADMAP.md') ? read('docs/ROADMAP.md') : ''
if (newest && !roadmap.includes(`\`${newest}\``)) {
  versionWarns.push(`docs/ROADMAP.md nennt die neueste Version ${newest} nicht (Verweis statt Chronik)`)
}
report('kanon.version', versionFaults, `${newest ?? 'keine'} (Basis ${newest ? baseVersion(newest) : '—'}) = package.json`)
warnReport('kanon.version_warnung', versionWarns)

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

// --- 15. Jeder Anker zeigt auf eine Datei und eine Zeile, die es gibt -----
// Ein `datei:zeile` ist ein Beleg, keine Zierde. Geprueft wird, was ein Anker
// braucht: die Datei existiert, und jede genannte Zeile existiert. Changelog
// und Archiv sind ausgenommen — sie beschreiben einen Stand von damals, ihre
// Zeilenzahlen lassen sich gegen den heutigen Baum nicht pruefen und sollen es
// auch nicht. Die Auflösung ist fest geordnet (Dokumentverzeichnis, dann die
// bekannten Quellordner); wer den Ordner nicht trifft, schreibt den Pfad aus.
const ANCHOR_DOCS = [
  ...KANON.filter((rel) => !['CHANGELOG.md', 'docs/changelog/ARCHIV.md'].includes(rel)),
  'docs/ARCHITEKTUR.md',
  ...(exists('factory/contracts')
    ? fs.readdirSync(abs('factory/contracts')).filter((name) => name.endsWith('.md')).map((name) => `factory/contracts/${name}`)
    : []),
]
const ANCHOR_DIRS = ['', 'factory', 'factory/lib', 'factory/server', 'factory/ui', 'factory/test', 'factory/contracts', 'docs', 'web']
const ANCHOR = /([A-Za-z0-9_./-]+\.(?:mjs|jsx|js|md|css|csv|json)):(\d+)((?:[-,/]\d+)*)/g
const anchorFaults = []
let anchorsChecked = 0
for (const rel of ANCHOR_DOCS) {
  if (!exists(rel)) continue
  lines(rel).forEach((line, index) => {
    for (const match of line.matchAll(ANCHOR)) {
      const found = [...new Set([
        path.resolve(path.dirname(abs(rel)), match[1]),
        ...ANCHOR_DIRS.map((dir) => path.resolve(path.join(root, dir), match[1])),
      ])].find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile())
      if (!found) {
        anchorFaults.push(`${rel}:${index + 1} Anker ${match[0]}: Datei fehlt`)
        continue
      }
      anchorsChecked += 1
      const total = fs.readFileSync(found, 'utf8').split('\n').length
      const numbers = [match[2], ...match[3].split(/[-,/]/).filter(Boolean)].map(Number)
      for (const number of numbers) {
        if (number > total) {
          anchorFaults.push(`${rel}:${index + 1} Anker ${match[0]}: ${path.relative(root, found)} hat ${total} Zeilen`)
        }
      }
    }
  })
}
report('kanon.anker', anchorFaults, `${anchorsChecked} Anker auf existierende Datei und Zeile geprueft`)

if (failed) {
  console.error(`Doku-Kanon rot: ${failed} Pruefung(en). Die Dokumente widersprechen ihren Aufgaben.`)
  process.exit(1)
}
console.log(`Doku-Kanon gruen: ${PFLICHT.length} Pflichtdokumente, README ${readmeLines} Zeilen, Changelog ${versions.length} Versionen.${warnings ? ` ${warnings} Warnung(en) ohne Blocker.` : ''}`)
