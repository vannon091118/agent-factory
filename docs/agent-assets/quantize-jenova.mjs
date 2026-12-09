// Quantize the Jenova raster output after build-jenova.py. Palette PNG keeps
// the alpha channel and cuts the state files from ~160 kB to ~55 kB.
//
//   node docs/agent-assets/quantize-jenova.mjs
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const STATES = ['idle', 'active', 'review', 'waiting', 'failed', 'done']
const FILES = [
  ...STATES.map((name) => `factory/ui/state-jenova-${name}-cut.png`),
  'factory/ui/agent-jenova-cut.png',
  'factory/ui/agent-jenova.png',
  ...STATES.map((name) => `docs/agent-assets/states/jenova-${name}.png`),
  'docs/agent-assets/sheets/jenova-anim.png',
]

for (const file of FILES) {
  if (!fs.existsSync(file)) throw new Error(`missing: ${file}`)
  const before = fs.statSync(file).size
  const buffer = await sharp(file)
    .png({ palette: true, colours: 256, compressionLevel: 9, dither: 1 })
    .toBuffer()
  fs.writeFileSync(file, buffer)
  console.log(`${path.basename(file)}: ${before} -> ${buffer.length} bytes`)
}
