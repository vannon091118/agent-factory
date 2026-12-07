// Eine Quelle fuer die drei generierten Kapitel-Trenner. Die fünf Charakterbanner
// sind statische WebP-Dateien; der Check prueft ihre Existenz und README-Referenzen.
//
//   node docs/banners/build.mjs           # schreibt die drei Kapitel-SVGs neu
//   node docs/banners/build.mjs --check    # Exit 1 bei Drift, schreibt nichts
//
// Im Check-Modus werden die drei Kapitel-SVGs gegen ihr Template geprueft,
// die fuenf statischen Charakterbilder auf Existenz und README-Referenzen
// kontrolliert und verwaiste oder fehlende Verweise gemeldet. Die SVGs werden
// als <img> eingebunden; jede Datei ist ein eigenes Dokument, deshalb duerfen
// die Gradient-IDs ueberall gleich heissen.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const README = path.join(HERE, '..', '..', 'README.md')
const CHECK = process.argv.includes('--check')

const CHAPTERS = [
  { n: '05', slug: '05-start', title: 'Start und Käfig', kicker: 'HOCHFAHREN, EINSPERREN' },
  { n: '07', slug: '07-grenzen', title: 'Grenzen', kicker: 'WAS HIER NICHT PASSIERT' },
  { n: '08', slug: '08-orientierung', title: 'Orientierung', kicker: 'WO WAS LIEGT' },
]

const CHARACTER_BANNERS = ['vannon', 'shinon', 'lhytaria', 'lillith', 'jenova']

// Der Titel muss auch auf einem 375-px-Handy lesbar bleiben: 50 px bei 1600 px
// Breite sind dort rund 12 px, 35 px waeren ein grauer Schmierfilm.
const svg = ({ n, title, kicker }) => `<!-- generiert von docs/banners/build.mjs - nicht von Hand editieren -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 112" width="1600" height="112" role="img" aria-label="Kapitel ${n}: ${title}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#14110e"/>
      <stop offset="0.55" stop-color="#1b1712"/>
      <stop offset="1" stop-color="#241a10"/>
    </linearGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#e8b26a" stop-opacity="0"/>
      <stop offset="0.12" stop-color="#e8b26a" stop-opacity="0.9"/>
      <stop offset="0.5" stop-color="#6fd3c0" stop-opacity="0.9"/>
      <stop offset="0.88" stop-color="#e8b26a" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#e8b26a" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.12" cy="0.7" r="0.6">
      <stop offset="0" stop-color="#e8b26a" stop-opacity="0.10"/>
      <stop offset="1" stop-color="#e8b26a" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="26" height="26" patternUnits="userSpaceOnUse">
      <path d="M26 0H0V26" fill="none" stroke="#e8b26a" stroke-opacity="0.05" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1600" height="112" fill="url(#bg)"/>
  <rect width="1600" height="112" fill="url(#grid)"/>
  <rect width="1600" height="112" fill="url(#glow)"/>
  <rect x="0" y="0" width="5" height="112" fill="#e8b26a" fill-opacity="0.75"/>
  <rect x="0" y="0" width="1600" height="1.6" fill="url(#rule)"/>
  <rect x="0" y="110.4" width="1600" height="1.6" fill="url(#rule)" opacity="0.55"/>
  <text x="48" y="40" font-family="Georgia, 'Times New Roman', serif" font-size="14" fill="#e8b26a" letter-spacing="6.5">KAPITEL ${n}</text>
  <text x="46" y="92" font-family="Georgia, 'Times New Roman', serif" font-size="50" fill="#f5e7d2" letter-spacing="1">${title}</text>
  <text x="1552" y="62" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="#6fd3c0" letter-spacing="3.6" opacity="0.9">${kicker}</text>
  <g fill="none" stroke="#6fd3c0" stroke-opacity="0.45" stroke-width="1.2">
    <circle cx="1552" cy="84" r="2.5"/>
    <circle cx="1532" cy="84" r="1.6"/>
    <circle cx="1516" cy="84" r="1.2"/>
    <path d="M1506 84h-22"/>
  </g>
</svg>
`

const fileFor = (chapter) => path.join(HERE, `${chapter.slug}.svg`)

if (CHECK) {
  const problems = []
  for (const chapter of CHAPTERS) {
    let current = ''
    try {
      current = readFileSync(fileFor(chapter), 'utf8')
    } catch {
      problems.push(`fehlt: docs/banners/${chapter.slug}.svg`)
      continue
    }
    if (current !== svg(chapter)) problems.push(`abweichend: docs/banners/${chapter.slug}.svg`)
  }
  let readme = ''
  try {
    readme = readFileSync(README, 'utf8')
  } catch {
    problems.push('README.md nicht lesbar')
  }
  const refs = new Set([...readme.matchAll(/docs\/banners\/([A-Za-z0-9._-]+\.svg)/g)].map((match) => match[1]))
  for (const chapter of CHAPTERS) {
    if (!refs.has(`${chapter.slug}.svg`)) problems.push(`README referenziert docs/banners/${chapter.slug}.svg nicht`)
  }
  for (const ref of refs) {
    if (!CHAPTERS.some((chapter) => `${chapter.slug}.svg` === ref)) {
      problems.push(`README referenziert unbekanntes Kapitel-SVG: docs/banners/${ref}`)
    }
  }

  const characterRefs = new Set([...readme.matchAll(/docs\/banners\/characters\/([A-Za-z0-9._-]+\.webp)/g)].map((match) => match[1]))
  for (const name of CHARACTER_BANNERS) {
    const file = `${name}.webp`
    if (!characterRefs.has(file)) problems.push(`README referenziert docs/banners/characters/${file} nicht`)
    try {
      readFileSync(path.join(HERE, 'characters', file))
    } catch {
      problems.push(`fehlt: docs/banners/characters/${file}`)
    }
  }
  for (const ref of characterRefs) {
    if (!CHARACTER_BANNERS.some((name) => `${name}.webp` === ref)) {
      problems.push(`README referenziert unbekanntes Charakterbanner: docs/banners/characters/${ref}`)
    }
  }
  if (!readme.includes('docs/banners/hero.webp')) problems.push('README referenziert hero.webp nicht')
  try {
    readFileSync(path.join(HERE, 'hero.webp'))
  } catch {
    problems.push('fehlt: docs/banners/hero.webp')
  }
  if (problems.length) {
    for (const problem of problems) console.error(`DRIFT  ${problem}`)
    console.error(`\n${problems.length} Abweichung(en). Neu schreiben: node docs/banners/build.mjs`)
    process.exit(1)
  }
  console.log(`Banner-Check ok: ${CHAPTERS.length} Kapitel-SVGs, ${CHARACTER_BANNERS.length} Charakterbanner, README-Referenzen stimmen.`)
  process.exit(0)
}

for (const chapter of CHAPTERS) {
  writeFileSync(fileFor(chapter), svg(chapter))
  console.log(`geschrieben: docs/banners/${chapter.slug}.svg`)
}
