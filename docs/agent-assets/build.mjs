// Baut das Agenten-Assetpaket: Zustands-PNGs, Zustandstafel und
// Animations-Sheet. Die 1024er Rohbilder entstehen ausserhalb des Repos ueber
// die Freebuff-Bild-API; dieses Skript macht daraus die getrackten Dateien.
//
//   node docs/agent-assets/build.mjs --import /tmp/agentgen
//   node docs/agent-assets/build.mjs --sheets
//
// `sharp` ist Werkzeug, keine Laufzeitabhaengigkeit:
//   npm install --no-save sharp
//
// Kein Zufall: dieselben Rohbilder ergeben dieselben Dateien. Die
// Animationsframes sind deterministische Ausschnitte des jeweiligen
// Zustandsbildes — kein zweiter Generierungslauf, keine driftenden Posen.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { AGENT_ASSETS, AGENT_STATES, AGENT_ANIMATIONS } from './manifest.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const STATES_DIR = path.join(HERE, 'states')
const SHEETS_DIR = path.join(HERE, 'sheets')

const STATE_PX = 384
const SHEET_CELL = 256
const ANIM_CELL = 160
const GUTTER = 4
const PAPER_DARK = '#0f0a07'

const args = process.argv.slice(2)
const importAt = args.indexOf('--import')
const importDir = importAt >= 0 ? args[importAt + 1] : null
const doImport = Boolean(importDir)
const doSheets = doImport || args.includes('--sheets')

if (!doImport && !doSheets) {
  console.error('Nichts zu tun. --import <dir> oder --sheets.')
  process.exit(1)
}

const stateFile = (agentId, state) => path.join(STATES_DIR, `${agentId}-${state}.png`)

async function importRaw() {
  await fs.mkdir(STATES_DIR, { recursive: true })
  let written = 0
  for (const agent of AGENT_ASSETS.agents) {
    for (const state of AGENT_STATES) {
      const raw = path.join(importDir, `${agent.id}-${state.id}.jpg`)
      const out = stateFile(agent.id, state.id)
      // Hochformat-Brustbild, mittig beschnitten: das Gesicht bleibt im
      // Kreisausschnitt der Buehne, egal ob der Generator knapp gerahmt hat.
      await sharp(raw)
        .resize(STATE_PX, STATE_PX, { fit: 'cover', position: 'attention' })
        .png({ compressionLevel: 9, palette: true, colours: 224, dither: 0.55 })
        .toFile(out)
      written += 1
    }
  }
  return written
}

// Ein Animationsframe ist ein fensterbarer Ausschnitt des Zustandsbildes.
// `scale` > 1 zoomt heran, `dx`/`dy` verschieben das Fenster. Kleine Werte:
// Atemzug, nicht Zappeln.
const MASTER = 640
function windowFor(frame) {
  // Kein Zoom unter 1.0: das Masterbild ist der Rand. "Weiter weg" gibt es
  // nicht, sonst muesste das Fenster ueber den Rand hinaus lesen.
  const size = Math.min(MASTER, Math.max(8, Math.round(MASTER / Math.max(1, frame.scale))))
  const max = MASTER - size
  const left = Math.min(max, Math.max(0, Math.round((max / 2) + (frame.dx || 0))))
  const top = Math.min(max, Math.max(0, Math.round((max / 2) + (frame.dy || 0))))
  return { left, top, width: size, height: size }
}

async function animationFrame(source, frame) {
  const master = await sharp(source).resize(MASTER, MASTER, { fit: 'cover' }).toBuffer()
  let pipeline = sharp(master).extract(windowFor(frame)).resize(ANIM_CELL, ANIM_CELL, { fit: 'cover' })
  if (frame.brightness && frame.brightness !== 1) pipeline = pipeline.modulate({ brightness: frame.brightness })
  return pipeline.png({ compressionLevel: 9, palette: true, colours: 200, dither: 0.5 }).toBuffer()
}

async function writeSheet(file, columns, rows, cell, cells) {
  const width = columns * cell + (columns + 1) * GUTTER
  const height = rows * cell + (rows + 1) * GUTTER
  const composites = []
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const buf = cells[row * columns + col]
      if (!buf) continue
      composites.push({ input: buf, left: GUTTER + col * (cell + GUTTER), top: GUTTER + row * (cell + GUTTER) })
    }
  }
  await sharp({ create: { width, height, channels: 3, background: PAPER_DARK } })
    .composite(composites)
    .png({ compressionLevel: 9, palette: true, colours: 224, dither: 0.55 })
    .toFile(file)
  return { width, height }
}

async function buildSheets() {
  await fs.mkdir(SHEETS_DIR, { recursive: true })
  const report = []
  for (const agent of AGENT_ASSETS.agents) {
    const stateCells = []
    for (const state of AGENT_STATES) {
      stateCells.push(await sharp(stateFile(agent.id, state.id))
        .resize(SHEET_CELL, SHEET_CELL, { fit: 'cover' })
        .png({ compressionLevel: 9, palette: true, colours: 200, dither: 0.5 })
        .toBuffer())
    }
    const states = await writeSheet(path.join(SHEETS_DIR, `${agent.id}-states.png`), 3, 2, SHEET_CELL, stateCells)

    const animCells = []
    const sheetAnimations = AGENT_ANIMATIONS.filter((animation) => animation.kind === 'sheet')
    for (const animation of sheetAnimations) {
      for (const frame of animation.frames) {
        animCells.push(await animationFrame(stateFile(agent.id, animation.from), frame))
      }
    }
    const anim = await writeSheet(path.join(SHEETS_DIR, `${agent.id}-anim.png`), 4, sheetAnimations.length, ANIM_CELL, animCells)
    report.push({ agent: agent.id, states, anim })
  }
  return report
}

if (doImport) {
  const count = await importRaw()
  console.log(`importiert: ${count} Zustandsbilder (${STATE_PX}px, PNG)`)
}
if (doSheets) {
  const report = await buildSheets()
  for (const entry of report) {
    console.log(`tafel ${entry.agent}: states ${entry.states.width}x${entry.states.height}, anim ${entry.anim.width}x${entry.anim.height}`)
  }
}
