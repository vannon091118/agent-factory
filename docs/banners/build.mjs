// Prueft die Bannerfamilie des README. Die Bilder sind statische Raster-Assets:
// Hero, drei Kapitel-Trenner, FAQ, Beleg und fuenf Charakterbanner. Es gibt
// nichts zu rendern; der Lauf prueft Existenz, Format, Bildmasse und die
// README-Referenzen. Ein Banner, das still die Groesse oder das Format wechselt,
// ist Drift — genau wie ein README-Verweis auf ein Bild, das niemand pflegt.
//
//   node docs/banners/build.mjs           # prueft, Exit 1 bei Abweichung
//   node docs/banners/build.mjs --check   # identisch; der Name bleibt fuer Hooks
//
// Bewusst ohne Abhaengigkeiten: die Masse werden aus dem Dateikopf gelesen
// (JPEG-SOF, WebP VP8/VP8L/VP8X), damit der Lauf ohne node_modules gruen oder
// rot werden kann.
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

if (problems.length) {
  for (const problem of problems) console.error(`DRIFT  ${problem}`)
  console.error(`\n${problems.length} Abweichung(en). Die Bannerfamilie ist nicht mehr die, die das README behauptet.`)
  process.exit(1)
}
console.log(`Banner-Check ok: ${BANNERS.length} Banner, ${CHARACTERS.length} Charakterbanner, ${referenced.size} README-Verweise, Format und Masse stimmen.`)
