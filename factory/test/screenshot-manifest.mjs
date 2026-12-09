// Prueft die Screenshot-Versionierung gegen ihren Vertrag in
// `docs/screenshots/README.md`: Ordner je Version, lueckenlose Nummern, echte
// PNGs, mindestens ein README-Verweis auf die aktuelle Version, und jeder
// Verweis loest auf. Der Lauf braucht keinen Server und keine Datenbank — nur
// den Baum.
//
// Eigenstaendig: `node factory/test/screenshot-manifest.mjs`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const abs = (rel) => path.join(root, rel)
const exists = (rel) => fs.existsSync(abs(rel))
const read = (rel) => fs.readFileSync(abs(rel), 'utf8')

let failed = 0
const report = (name, faults, passDetail = '') => {
  if (!faults.length) {
    console.log(`PASS  ${name}${passDetail ? ` — ${passDetail}` : ''}`)
    return
  }
  failed += 1
  console.log(`FAIL  ${name} — ${faults.length} Verletzung(en)`)
  for (const fault of faults) console.log(`        · ${fault}`)
}

// --- 1. Der Ordner der aktuellen Version existiert ------------------------
// Die Version kommt aus package.json, nicht aus dem Changelog: dort darf ein
// Suffix stehen, der Ordner soll aber zur Basis passen.
const pkg = JSON.parse(read('package.json'))
const version = String(pkg.version || '')
const folder = `docs/screenshots/v${version}`
const entries = exists(folder) && fs.statSync(abs(folder)).isDirectory()
  ? fs.readdirSync(abs(folder)).filter((name) => !name.startsWith('.')).sort()
  : []
const folderFaults = []
if (!version) folderFaults.push('package.json hat keine version')
if (!entries.length) folderFaults.push(`${folder}: fehlt oder ist leer — Screenshots der aktuellen Version anlegen`)
report('screenshots.folder', folderFaults, `${folder} mit ${entries.length} Datei(en)`)

// --- 2. Jede Datei folgt dem Namensmuster --------------------------------
// `01-leitstand.png`, zweistellig, Slug klein ohne Umlaute. Eine Datei, die
// nicht passt, ist entweder ein Tippfehler oder ein Fremdbild im Ordner.
const NAME = /^(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.png$/
const foreign = entries.filter((name) => !NAME.test(name))
report('screenshots.namen',
  foreign.map((name) => `${folder}/${name}: erwartet <nn>-<slug>.png`),
  `${entries.length - foreign.length} Datei(en) im Muster`)

// --- 3. Nummern sind lueckenlos ab 01 ------------------------------------
// Die Nummer ist die Lesereihenfolge. Eine Luecke heisst: ein Screen ist
// verschwunden, ohne dass jemand die Reihenfolge nachgezogen hat.
const numbered = entries
  .map((name) => NAME.exec(name))
  .filter(Boolean)
  .map((match) => Number(match[1]))
  .sort((left, right) => left - right)
const numberFaults = []
if (numbered.length) {
  if (numbered[0] !== 1) numberFaults.push(`beginnt bei ${String(numbered[0]).padStart(2, '0')}, erwartet 01`)
  for (let index = 1; index < numbered.length; index += 1) {
    if (numbered[index] === numbered[index - 1]) numberFaults.push(`Nummer ${String(numbered[index]).padStart(2, '0')} doppelt vergeben`)
    else if (numbered[index] !== numbered[index - 1] + 1) numberFaults.push(`Luecke zwischen ${String(numbered[index - 1]).padStart(2, '0')} und ${String(numbered[index]).padStart(2, '0')}`)
  }
}
report('screenshots.nummern', numberFaults, numbered.length ? `01–${String(numbered.at(-1)).padStart(2, '0')}, lueckenlos` : 'keine Dateien')

// --- 4. Jede Datei ist ein echtes PNG ueber 10 KB ------------------------
// Magic Bytes statt Dateiendung: eine umbenannte JPEG-Datei ist kein PNG. Und
// ein 2-KB-PNG ist ein Platzhalter, kein Beleg.
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const MIN_BYTES = 10 * 1024
const imageFaults = []
for (const name of entries.filter((entry) => NAME.test(entry))) {
  const file = abs(`${folder}/${name}`)
  const stat = fs.statSync(file)
  const head = Buffer.alloc(PNG.length)
  const handle = fs.openSync(file, 'r')
  fs.readSync(handle, head, 0, PNG.length, 0)
  fs.closeSync(handle)
  if (!head.equals(PNG)) imageFaults.push(`${folder}/${name}: keine PNG-Signatur`)
  if (stat.size <= MIN_BYTES) imageFaults.push(`${folder}/${name}: ${stat.size} Bytes, mindestens ${MIN_BYTES} erwartet`)
}
report('screenshots.dateien', imageFaults, imageFaults.length ? '' : 'Signatur und Groesse stimmen')

// --- 5. Das README zeigt die aktuelle Version ----------------------------
// Ein Screenshot, den niemand einbindet, ist ein Ordner. Mindestens ein Verweis
// muss auf den Ordner der aktuellen Version zeigen.
const readme = exists('README.md') ? read('README.md') : ''
const REF = /(docs\/screenshots\/[^\s)"'>]+\.(?:png|webp|jpg|jpeg))/g
const refs = [...readme.matchAll(REF)].map((match) => match[1])
const currentRefs = refs.filter((rel) => rel.startsWith(`${folder}/`))
const refFaults = []
if (!refs.length) refFaults.push(`README.md verweist auf kein Bild unter ${folder}/`)
else if (!currentRefs.length) refFaults.push(`README.md verweist nur auf ${refs.map((rel) => rel.split('/')[0]).join(', ')}, nicht auf v${version}`)
report('screenshots.verweis', refFaults, currentRefs.length ? `${currentRefs.length} Verweis(e) auf v${version}` : 'kein Verweis')

// --- 6. Jeder Verweis loest auf -----------------------------------------
// Bildpfade im README sind relativ zum Wurzelverzeichnis. Ein toter Verweis
// faellt sonst erst im Browser auf, also nie.
const missingRefs = refs
  .map((rel) => ({ rel, file: abs(rel) }))
  .filter(({ file }) => !fs.existsSync(file) || !fs.statSync(file).isFile())
  .map(({ rel }) => `README.md verweist auf ${rel}, die Datei fehlt`)
report('screenshots.verweise_aufloesbar', missingRefs, `${refs.length} Verweis(e) im README`)

// --- Zusammenfassung -----------------------------------------------------
const shown = currentRefs.length
if (failed) {
  console.log(`\nScreenshot-Manifest rot: ${failed} Pruefung(en). Der Vertrag steht in docs/screenshots/README.md.`)
  process.exit(1)
}
console.log(`\nScreenshot-Manifest gruen: v${version}, ${entries.length} Bild(er), ${shown} Verweis(e) im README.`)
