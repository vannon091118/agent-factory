// Abnahme: keine Datei waechst ueber 400 physische Zeilen — ausser der Bestand
// steht in `loc-baseline.json` und waechst nicht weiter.
//
// Warum mechanisch: "bitte klein halten" ist kein Gate. Eine Grenze, die nur in
// einer Doku-Zeile steht, wird beim naechsten Feature gebrochen, und niemand
// merkt es, weil niemand 200 Dateien zaehlt. Dieser Lauf zaehlt.
//
// Regeln (genau drei, absichtlich nicht mehr):
//   1. Jede Datei im Scan ueber `LIMIT` Zeilen, die NICHT in der Baseline
//      steht, ist rot. Neue Monster sind damit verboten.
//   2. Eine Datei, die in der Baseline steht, darf nicht ueber ihre Zahl
//      wachsen. Stillstand ist erlaubt, Wachstum nicht.
//   3. Eine gelistete Datei, die unter `LIMIT` faellt, ist gruen — egal ob der
//      Eintrag bleibt oder entfernt wird. Ein erledigter Eintrag ist kein
//      Fehler; er ist der Beweis, dass die Teilung passiert ist.
//
// Nicht gescannt: `factory/ui-dist/**` (Vite-Build-Ausgabe) und
// `factory/test/**` (Tests duerfen lang sein — sie sind die Belege) und
// `node_modules`.
//
// Baseline erneuern: `node factory/test/loc-limit.mjs --write`. Das Werkzeug
// misst, es schaetzt nicht.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const BASELINE = path.join(HERE, 'loc-baseline.json')
const LIMIT = 400

// Drei Gruppen, drei Endungen: Runtime, UI-Module, React-Panels. Wer eine vierte
// Quelle baut, traegt sie hier ein — nicht in einem zweiten Werkzeug.
const GROUPS = [
  { dir: 'factory/lib', ext: ['.mjs'] },
  { dir: 'factory/ui', ext: ['.js'] },
  { dir: 'factory/web', ext: ['.jsx'] },
]
const SKIP_DIRS = new Set(['node_modules', '.git', 'ui-dist', '.cache'])

const write = process.argv.includes('--write')

// Zeilen wie im Editor gezaehlt: ein abschliessender Zeilenumbruch macht keine
// zusaetzliche Zeile. Fuer alle Dateien im Baum ist das dieselbe Zahl wie `wc -l`.
const lineCount = (abs) => {
  const text = fs.readFileSync(abs, 'utf8')
  const parts = text.split('\n').length
  return text.endsWith('\n') ? parts - 1 : parts
}

const files = []
const walk = (rel) => {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs)) return
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const child = `${rel}/${entry.name}`
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(child)
      continue
    }
    const group = GROUPS.find((g) => rel === g.dir || rel.startsWith(`${g.dir}/`))
    if (group && group.ext.some((ext) => entry.name.endsWith(ext))) files.push(child)
  }
}
for (const group of GROUPS) walk(group.dir)

const measured = new Map(files.sort().map((rel) => [rel, lineCount(path.join(ROOT, rel))]))

if (write) {
  const listed = [...measured.entries()]
    .filter(([, lines]) => lines > LIMIT)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const payload = {
    limit: LIMIT,
    note: 'Bestand bei Einfuehrung des Gates. Eine gelistete Datei darf nicht wachsen; wer sie unter die Grenze teilt, darf den Eintrag loeschen.',
    files: Object.fromEntries(listed),
  }
  fs.writeFileSync(BASELINE, `${JSON.stringify(payload, null, 2)}\n`)
  console.log(`WRITE factory/test/loc-baseline.json — ${listed.length} Dateien ueber ${LIMIT} Zeilen von ${measured.size} gemessenen`)
  process.exit(0)
}

let failed = 0
const ok = (name, faults, detail) => {
  if (!faults.length) {
    console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
    return
  }
  failed += 1
  console.log(`FAIL  ${name} — ${faults.length} Verletzung(en)`)
  for (const fault of faults.slice(0, 20)) console.log(`        · ${fault}`)
  if (faults.length > 20) console.log(`        · … +${faults.length - 20} weitere`)
}

let baseline = {}
let baselineFaults = []
try {
  const parsed = JSON.parse(fs.readFileSync(BASELINE, 'utf8'))
  if (Number(parsed.limit) !== LIMIT) baselineFaults.push(`Baseline nennt Grenze ${parsed.limit}, Werkzeug ${LIMIT}`)
  baseline = parsed.files && typeof parsed.files === 'object' ? parsed.files : {}
  if (!Object.keys(baseline).length) baselineFaults.push('Baseline ist leer — dann ist jede Datei ueber der Grenze rot')
} catch (error) {
  baselineFaults.push(`Baseline nicht lesbar: ${error.message}`)
}

// Eine Sonde, die nichts findet, ist nicht gruen. Gemessen sind heute 286
// Dateien; 200 ist die Untergrenze, ab der ein kaputter Scan auffaellt.
ok('loc.scan', measured.size < 200 ? [`nur ${measured.size} Dateien gemessen`] : [], `${measured.size} Dateien, Grenze ${LIMIT}`)

const unlisted = [...measured.entries()]
  .filter(([rel, lines]) => lines > LIMIT && !(rel in baseline))
  .map(([rel, lines]) => `${rel}: ${lines} Zeilen, nicht in der Baseline`)

ok('loc.unlisted', unlisted, unlisted.length
  ? `${unlisted.length} Datei(en) ueber ${LIMIT} ohne Baseline-Eintrag`
  : `keine unbekannte Datei ueber ${LIMIT}`)

// Wachstum zaehlt gegen die Zahl in der Baseline, nicht gegen die Grenze: eine
// Datei mit 900 Zeilen darf nicht wachsen, nur weil sie schon ueber 400 liegt.
const grown = [...measured.entries()]
  .filter(([rel, lines]) => rel in baseline && lines > Number(baseline[rel]))
  .map(([rel, lines]) => `${rel}: Baseline ${baseline[rel]}, jetzt ${lines}`)

ok('loc.no_growth', grown, grown.length
  ? `${grown.length} gelistete Datei(en) gewachsen`
  : `${Object.keys(baseline).length} gelistete Datei(en) nicht gewachsen`)

const missing = Object.keys(baseline)
  .filter((rel) => !measured.has(rel))
  .map((rel) => `${rel}: in der Baseline, aber nicht im Scan (umbenannt oder geloescht?)`)

ok('loc.baseline_paths', [...baselineFaults, ...missing], baselineFaults.length || missing.length
  ? `${baselineFaults.length + missing.length} Baseline-Eintrag(e) unbrauchbar`
  : `alle ${Object.keys(baseline).length} Baseline-Pfade existieren`)

console.log(`loc-limit: 4 Pruefungen, ${failed} Fehler, ${measured.size} Dateien, Grenze ${LIMIT}, ${Object.keys(baseline).length} in der Baseline`)
process.exitCode = failed ? 1 : 0
