// Prueft die Bannerfamilie des README. Die Bilder sind statische Raster-Assets:
// Hero, drei Kapitel-Trenner, FAQ, Beleg und fuenf Charakterbanner. Es gibt
// nichts zu rendern; der Lauf prueft Existenz, Format, Bildmasse und die
// README-Referenzen. Ein Banner, das still die Groesse oder das Format wechselt,
// ist Drift — genau wie ein README-Verweis auf ein Bild, das niemand pflegt.
//
//   node docs/banners/build.mjs           # prueft, Exit 1 bei Abweichung
//   node docs/banners/build.mjs --check   # identisch; der Name bleibt fuer Hooks
//
// Seit 2026-12-10 prueft derselbe Lauf drei Doku-Assets, die `npm run test:docs`
// sonst niemandem gehoeren: die Bannerfamilie, die Belege unter
// `artifacts/ui-review/` (Manifest gegen Scheibe, Manifest gegen Dokumente) und
// die Bindung der Metrik-Quelle in `docs/audits/testkette/metrics.json`.
// Kein eigenes Gate, kein neuer Sollwert in `suites.mjs`: der Aufruf steht
// bereits in `package.json` unter `test:docs`.
//
// Bewusst ohne Abhaengigkeiten: die Masse werden aus dem Dateikopf gelesen
// (JPEG-SOF, WebP VP8/VP8L/VP8X), damit der Lauf ohne node_modules gruen oder
// rot werden kann.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const README = path.join(HERE, '..', '..', 'README.md')

// Format und Masse sind der Kanon. 1584x672 ist das Hero-Format; die
// Kapitel-Trenner teilen es, damit die README-Spalte nicht springt.
const BANNERS = [
  { file: 'hero.webp', format: 'webp', width: 1584, height: 672 },
  { file: '05-start.webp', format: 'webp', width: 1584, height: 672 },
  { file: '07-grenzen.webp', format: 'webp', width: 1584, height: 672 },
  { file: '08-orientierung.webp', format: 'webp', width: 1584, height: 672 },
  { file: 'faq.jpg', format: 'jpeg', width: 1392, height: 752 },
  { file: 'beweis.jpg', format: 'jpeg', width: 1392, height: 752 },
]

// Die Charakterbanner sind Streifen: feste Breite, Hoehe je Figur. Eine
// erzwungene gemeinsamer Hoehe wuerde die Figuren beschneiden.
const CHARACTERS = ['vannon', 'shinon', 'lhytaria', 'lillith', 'jenova']
const CHARACTER_WIDTH = 640

const jpegSize = (buffer) => {
  let offset = 2
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1
      continue
    }
    const marker = buffer[offset + 1]
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2
      continue
    }
    const length = buffer.readUInt16BE(offset + 2)
    const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
    if (isSof) return { format: 'jpeg', height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) }
    offset += 2 + length
  }
  return null
}

const webpSize = (buffer) => {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return null
  let offset = 12
  while (offset + 8 <= buffer.length) {
    const chunk = buffer.toString('ascii', offset, offset + 4)
    const size = buffer.readUInt32LE(offset + 4)
    const data = offset + 8
    if (chunk === 'VP8X') {
      return { format: 'webp', width: buffer.readUIntLE(data + 4, 3) + 1, height: buffer.readUIntLE(data + 7, 3) + 1 }
    }
    if (chunk === 'VP8 ') {
      return { format: 'webp', width: buffer.readUInt16LE(data + 6) & 0x3fff, height: buffer.readUInt16LE(data + 8) & 0x3fff }
    }
    if (chunk === 'VP8L') {
      const bits = buffer.readUInt32LE(data + 1)
      return { format: 'webp', width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
    }
    offset = data + size + (size % 2)
  }
  return null
}

// Nach Magic Bytes entscheiden, nicht raten: ein JPEG-Scan ueber einen
// WebP-Payload findet irgendwann ein 0xFF und liest dann Unsinn.
const imageSize = (buffer) => {
  if (buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return webpSize(buffer)
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8) return jpegSize(buffer)
  return null
}

const problems = []
const rel = (file) => `docs/banners/${file}`

for (const banner of BANNERS) {
  let buffer
  try {
    buffer = readFileSync(path.join(HERE, banner.file))
  } catch {
    problems.push(`fehlt: ${rel(banner.file)}`)
    continue
  }
  const size = imageSize(buffer)
  if (!size) {
    problems.push(`${rel(banner.file)}: Kopf ist kein lesbares JPEG/WebP`)
    continue
  }
  if (size.format !== banner.format) problems.push(`${rel(banner.file)}: Format ${size.format}, erwartet ${banner.format}`)
  if (size.width !== banner.width || size.height !== banner.height) {
    problems.push(`${rel(banner.file)}: ${size.width}x${size.height}, erwartet ${banner.width}x${banner.height}`)
  }
}

for (const name of CHARACTERS) {
  const file = `characters/${name}.webp`
  let buffer
  try {
    buffer = readFileSync(path.join(HERE, file))
  } catch {
    problems.push(`fehlt: ${rel(file)}`)
    continue
  }
  const size = imageSize(buffer)
  if (!size || size.format !== 'webp') {
    problems.push(`${rel(file)}: kein lesbares WebP`)
    continue
  }
  if (size.width !== CHARACTER_WIDTH) problems.push(`${rel(file)}: Breite ${size.width}, erwartet ${CHARACTER_WIDTH}`)
}

// --- README-Referenzen und verwaiste Dateien ------------------------------
let readme = ''
try {
  readme = readFileSync(README, 'utf8')
} catch {
  problems.push('README.md nicht lesbar')
}

const referenced = new Set([...readme.matchAll(/docs\/banners\/((?:characters\/)?[A-Za-z0-9._-]+\.(?:webp|jpg|jpeg|png|svg))/g)].map((match) => match[1]))
const expected = new Set([...BANNERS.map((banner) => banner.file), ...CHARACTERS.map((name) => `characters/${name}.webp`)])

for (const ref of expected) {
  if (!referenced.has(ref)) problems.push(`README referenziert ${rel(ref)} nicht`)
}
for (const ref of referenced) {
  if (!expected.has(ref)) problems.push(`README referenziert unbekannte Datei: ${rel(ref)}`)
}

const onDisk = [
  ...readdirSync(HERE, { withFileTypes: true }).filter((entry) => entry.isFile() && /\.(webp|jpg|jpeg|png|svg)$/i.test(entry.name)).map((entry) => entry.name),
  ...readdirSync(path.join(HERE, 'characters'), { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => `characters/${entry.name}`),
]
for (const file of onDisk) {
  if (!expected.has(file)) problems.push(`verwaist: ${rel(file)} wird nirgends eingebunden`)
}

// --- 2. Belege der UI-Review: Manifest gegen Scheibe und Dokument ---------
// `artifacts/ui-review/belege.json` ist die Namensliste der Bilder, die noch
// Beleg sind. Vorher hing die Bindung an Backtick-Nennungen in beliebigen
// Dokumenten: fiel ein Bild weg, merkte es kein Gate. Jetzt gilt: was gelistet
// ist, muss da sein; was da ist, muss gelistet sein; und das genannte Dokument
// muss den Dateinamen noch enthalten.
const UI_REVIEW = path.join(HERE, '..', '..', 'artifacts', 'ui-review')
const BELEGE = path.join(UI_REVIEW, 'belege.json')
const BELEGE_README = path.join(UI_REVIEW, 'README.md')
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const MIN_PNG_BYTES = 10 * 1024
const belegProblems = []
let belegCount = 0

try {
  const manifest = JSON.parse(readFileSync(BELEGE, 'utf8'))
  const entries = Array.isArray(manifest.belege) ? manifest.belege : []
  if (!entries.length) belegProblems.push(`belege.json: keine Belege gelistet`)
  const listing = readFileSync(BELEGE_README, 'utf8')
  const listed = new Set()
  for (const entry of entries) {
    const name = typeof entry?.datei === 'string' ? entry.datei : ''
    if (!name || name.includes('/')) {
      belegProblems.push(`belege.json: Eintrag ohne Dateinamen (${JSON.stringify(entry)})`)
      continue
    }
    if (listed.has(name)) belegProblems.push(`belege.json: ${name} doppelt gelistet`)
    listed.add(name)
    let bytes
    try {
      bytes = readFileSync(path.join(UI_REVIEW, name))
    } catch {
      belegProblems.push(`fehlt: artifacts/ui-review/${name} ist als Beleg gelistet, liegt aber nicht im Baum`)
      continue
    }
    if (!bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) belegProblems.push(`artifacts/ui-review/${name}: keine PNG-Signatur`)
    if (bytes.length <= MIN_PNG_BYTES) belegProblems.push(`artifacts/ui-review/${name}: ${bytes.length} Bytes, mindestens ${MIN_PNG_BYTES} erwartet`)
    if (!listing.includes(name)) belegProblems.push(`artifacts/ui-review/${name}: im Manifest, aber in artifacts/ui-review/README.md nicht namentlich genannt`)
    const cited = Array.isArray(entry.belegt) ? entry.belegt : []
    if (!cited.length) belegProblems.push(`belege.json: ${name} nennt kein belegendes Dokument`)
    for (const doc of cited) {
      let body
      try {
        body = readFileSync(path.join(HERE, '..', '..', String(doc)), 'utf8')
      } catch {
        belegProblems.push(`${name}: belegendes Dokument ${doc} fehlt`)
        continue
      }
      if (!body.includes(name)) belegProblems.push(`${name}: ${doc} nennt den Dateinamen nicht mehr`)
    }
  }
  const onDisk = readdirSync(UI_REVIEW, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.png'))
    .map((entry) => entry.name)
  for (const name of onDisk) {
    if (!listed.has(name)) belegProblems.push(`verwaist: artifacts/ui-review/${name} ist kein gelisteter Beleg (loeschen oder in belege.json aufnehmen)`)
  }
  belegCount = listed.size
} catch (error) {
  belegProblems.push(`artifacts/ui-review/belege.json: nicht lesbar (${error.message})`)
}

// --- 3. Metrik-Quelle: Inhalt gegen metrics.json gepinnt ------------------
// Vorher hing die Frischepruefung an der mtime: war die Quelle aelter als
// metrics.json, galt der Messblock. Ein umbenanntes oder vertauschtes
// Belegfile kippte das still. Dieser Lauf bindet die Quelle an den Inhalt:
// SUMMARY, GATE, rotation, Datum und Wandzeit in der Quelle muessen zu den
// Zahlen in metrics.json passen. Traegt metrics.json zusaetzlich das Feld
// `sourceSha256`, wird es hart geprueft; fehlt es, nennt der Lauf den Sollwert.
const METRICS = path.join(HERE, '..', '..', 'docs', 'audits', 'testkette', 'metrics.json')
const pinProblems = []
let pinState = 'nicht geprueft'
const squash = (text) => String(text).replace(/\s+/g, ' ').trim()

try {
  const metrics = JSON.parse(readFileSync(METRICS, 'utf8'))
  if (typeof metrics.sourceLog !== 'string' || !metrics.sourceLog) throw new Error('sourceLog fehlt')
  const sourceBytes = readFileSync(path.join(HERE, '..', '..', metrics.sourceLog))
  const raw = sourceBytes.toString('utf8')
  const summary = raw.match(/^SUMMARY\s+native_expected=(\d+)\s+PASS=(\d+)\s+FAIL=(\d+)\s+not_run=(\d+)\s*$/m)
  const gate = raw.match(/^GATE\s+(.+?)\s*$/m)
  const rotation = raw.match(/rotation=(\d+\/\d+)/)
  const date = raw.match(/^# Datum:\s*(\d{4}-\d{2}-\d{2})\s*$/m)
  const wall = raw.match(/^wall_ms=(\d+)\s*$/m)
  if (!summary || !gate || !rotation || !date || !wall) {
    pinProblems.push(`${metrics.sourceLog}: traegt nicht alle Messzeilen (# Datum:, wall_ms=, SUMMARY, GATE, rotation)`)
  } else {
    const [, expected, pass, fail, notRun] = summary
    const pairs = [
      ['nativeExpected', expected],
      ['pass', pass],
      ['fail', fail],
      ['notRun', notRun],
      ['wallMs', wall[1]],
    ]
    for (const [field, value] of pairs) {
      if (Number(metrics[field]) !== Number(value)) pinProblems.push(`metrics.${field}=${metrics[field]}, Quelle sagt ${value}`)
    }
    if (metrics.measuredAt !== date[1]) pinProblems.push(`metrics.measuredAt=${metrics.measuredAt}, Quelle sagt ${date[1]}`)
    if (metrics.rotation !== rotation[1]) pinProblems.push(`metrics.rotation=${metrics.rotation}, Quelle sagt ${rotation[1]}`)
    if (squash(metrics.gate) !== squash(gate[1])) pinProblems.push(`metrics.gate passt nicht zur GATE-Zeile der Quelle`)
  }
  const digest = createHash('sha256').update(sourceBytes).digest('hex')
  if (typeof metrics.sourceSha256 === 'string' && metrics.sourceSha256) {
    if (metrics.sourceSha256 !== digest) pinProblems.push(`metrics.sourceSha256 passt nicht zur Quelle (Ist ${digest}); npm run docs:metrics`)
    else pinState = `Pruefsumme ${digest.slice(0, 12)} stimmt`
  } else {
    console.warn(`HINWEIS  metrics.json traegt kein Feld "sourceSha256". Sollwert fuer ${metrics.sourceLog}: ${digest}`)
    console.warn('         Das Feld setzt, wer den Messlauf schreibt (npm run docs:metrics, Doku-Agent). Bis dahin bindet der Inhalt die Quelle.')
    pinState = 'inhaltlich gebunden, Pruefsummenfeld offen'
  }
} catch (error) {
  pinProblems.push(`Metrik-Quelle: ${error.message}`)
}

const allProblems = [...problems, ...belegProblems, ...pinProblems]
if (allProblems.length) {
  for (const problem of allProblems) console.error(`DRIFT  ${problem}`)
  console.error(`\n${allProblems.length} Abweichung(en). Die Doku-Assets sind nicht mehr die, die das README behauptet.`)
  process.exit(1)
}
console.log(`Banner-Check ok: ${BANNERS.length} Banner, ${CHARACTERS.length} Charakterbanner, ${referenced.size} README-Verweise, Format und Masse stimmen.`)
console.log(`Belege ok: ${belegCount} UI-Review-PNG, jedes namentlich genannt, jedes in einem Dokument verankert.`)
console.log(`Metrik-Quelle ok: ${pinState}.`)
