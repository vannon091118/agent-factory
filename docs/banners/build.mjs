// Eine Quelle fuer den Artstyle der Kapitel-Trenner. Aendert man Farbe, Raster
// oder Typografie, aendert man sie hier und laesst den Rest neu schreiben:
//
//   node docs/banners/build.mjs
//
// Die SVGs werden als <img> eingebunden; jede Datei ist ein eigenes Dokument,
// deshalb duerfen die Gradient-IDs in allen Dateien gleich heissen.
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))

const CHAPTERS = [
  { n: '01', slug: '01-idee', title: 'Die Idee', kicker: 'WARUM ES DAS GIBT' },
  { n: '02', slug: '02-betrieb', title: 'Der Betrieb', kicker: 'VON AUFTRAG BIS IDLE' },
  { n: '03', slug: '03-hausordnung', title: 'Die Hausordnung', kicker: 'WER DARF WAS' },
  { n: '04', slug: '04-maschinenraum', title: 'Maschinenraum', kicker: 'MODELLE, ROUTEN, KEYS' },
  { n: '05', slug: '05-start', title: 'Start und Käfig', kicker: 'HOCHFAHREN, EINSPERREN' },
  { n: '06', slug: '06-beweise', title: 'Benutzung und Beweise', kicker: 'LEITSTAND, API, TESTS' },
  { n: '07', slug: '07-grenzen', title: 'Grenzen', kicker: 'WAS HIER NICHT PASSIERT' },
  { n: '08', slug: '08-orientierung', title: 'Orientierung', kicker: 'WO WAS LIEGT' },
]

const svg = ({ n, title, kicker }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 112" width="1600" height="112" role="img" aria-label="Kapitel ${n}: ${title}">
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
  <text x="48" y="44" font-family="Georgia, 'Times New Roman', serif" font-size="15" fill="#e8b26a" letter-spacing="6.5">KAPITEL ${n}</text>
  <text x="46" y="86" font-family="Georgia, 'Times New Roman', serif" font-size="35" fill="#f5e7d2" letter-spacing="1.2">${title}</text>
  <text x="1552" y="66" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="#6fd3c0" letter-spacing="3.6" opacity="0.9">${kicker}</text>
  <g fill="none" stroke="#6fd3c0" stroke-opacity="0.45" stroke-width="1.2">
    <circle cx="1552" cy="86" r="2.5"/>
    <circle cx="1532" cy="86" r="1.6"/>
    <circle cx="1516" cy="86" r="1.2"/>
    <path d="M1506 86h-22"/>
  </g>
</svg>
`

for (const chapter of CHAPTERS) {
  const file = path.join(HERE, `${chapter.slug}.svg`)
  writeFileSync(file, svg(chapter))
  console.log(`geschrieben: docs/banners/${chapter.slug}.svg`)
}
