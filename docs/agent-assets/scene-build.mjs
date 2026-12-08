// Szene bauen: Freisteller, Raumvarianten und Requisiten aus den Rohbildern.
// Wie build.mjs ein Werkzeug, keine Laufzeitabhaengigkeit.
//
//   node docs/agent-assets/scene-build.mjs --cast /tmp/agentgen3 \
//        --states /tmp/emo --rooms /tmp/room --props /tmp/props
//
// Erst wird geschnitten (Python, rembg), dann beschnitten und ausgegeben
// (sharp). Zwei Schritte, weil rembg Python ist und sharp Node — eine Kette,
// kein zweiter Weg.
//
// Ergebnis:
//   factory/ui/agent-<id>-cut.png              30 Freisteller (384 px, Alpha)
//   factory/ui/state-<id>-<state>-cut.png      30 Zustands-Freisteller
//   factory/ui/room-<situation>.png            6 Raumvarianten (1280 x 720)
//   factory/ui/prop-<name>.png                 6 Requisiten (Alpha)
//   docs/agent-assets/states/<id>-<state>.png  Zustandsbilder mit Hintergrund
//
// Die Rohbilder sind nicht getrackt. Gleiches Rohmaterial, gleiche Dateien.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const UI = path.join(ROOT, 'factory', 'ui')
const STATES = path.join(HERE, 'states')
const CACHE = '/tmp/cut'

const args = process.argv.slice(2)
const arg = (name, fallback) => {
  const index = args.indexOf(`--${name}`)
  return index >= 0 ? args[index + 1] : fallback
}

const RAW_CAST = arg('cast', '/tmp/agentgen3')
const RAW_STATES = arg('states', '/tmp/emo')
const RAW_ROOMS = arg('rooms', '/tmp/room')
const RAW_PROPS = arg('props', '/tmp/props')
const ONLY = arg('only')

const CORE = [
  { id: 'shinon', role: 'orchestrator' },
  { id: 'vannon', role: 'main' },
  { id: 'lhytaria', role: 'editor' },
  { id: 'lillith', role: 'evil-twin' },
  { id: 'jenova', role: 'crosscheck' },
]
const STATE_IDS = ['idle', 'active', 'review', 'waiting', 'failed', 'done']
const ROOMS = ['morning', 'midday', 'dusk', 'night', 'storm', 'deepnight']
const PROPS = ['lamp', 'mug', 'papers', 'toolbox', 'fern', 'pendant']

const source = readFileSync(path.join(UI, 'cast.js'), 'utf8')
const { POOL } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
const want = (step) => !ONLY || ONLY === step
const log = (...parts) => console.log(...parts)

mkdirSync(CACHE, { recursive: true })
mkdirSync(STATES, { recursive: true })

// --- 1. Freistellen (ein Python-Lauf fuer alles) --------------------------
const jobs = []
const addJob = (input, output) => {
  if (!existsSync(input)) throw new Error(`Rohbild fehlt: ${input}`)
  jobs.push({ in: input, out: output })
}
if (want('cast')) {
  for (const id of POOL) addJob(path.join(RAW_CAST, `${id}.jpg`), path.join(CACHE, `agent-${id}.png`))
}
if (want('states')) {
  for (const { id } of CORE) {
    for (const state of STATE_IDS) {
      if (state === 'idle') continue
      addJob(path.join(RAW_STATES, `${id}-${state}.jpg`), path.join(CACHE, `state-${id}-${state}.png`))
    }
  }
}
if (want('props')) {
  for (const name of PROPS) addJob(path.join(RAW_PROPS, `${name}.jpg`), path.join(CACHE, `prop-${name}.png`))
}
if (jobs.length) {
  const jobFile = path.join(CACHE, 'jobs.json')
  const boxFile = path.join(CACHE, 'boxes.json')
  writeFileSync(jobFile, JSON.stringify(jobs))
  execFileSync('python3', [path.join(HERE, 'cutout.py'), '--jobs', jobFile, '--boxes', boxFile], { stdio: 'inherit' })
}
const boxes = existsSync(path.join(CACHE, 'boxes.json'))
  ? JSON.parse(readFileSync(path.join(CACHE, 'boxes.json'), 'utf8'))
  : {}

const boxOf = (file) => boxes[file] || { left: 0, top: 0, width: 384, height: 384 }

function unionBox(list, pad = 6) {
  const left = Math.min(...list.map((box) => box.left))
  const top = Math.min(...list.map((box) => box.top))
  const right = Math.max(...list.map((box) => box.left + box.width))
  const bottom = Math.max(...list.map((box) => box.top + box.height))
  return { left, top, width: right - left, height: bottom - top, pad }
}

async function saveCut(file, box, out, size = 384) {
  const pad = box.pad || 0
  const image = sharp(file).ensureAlpha()
  const meta = await image.metadata()
  const left = Math.max(0, box.left - pad)
  const top = Math.max(0, box.top - pad)
  const width = Math.min(meta.width - left, box.width + pad * 2)
  const height = Math.min(meta.height - top, box.height + pad * 2)
  await sharp(await image.toBuffer())
    .extract({ left, top, width, height })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9, palette: true, colours: 255, quality: 82 })
    .toFile(out)
}

// --- 2. Cast-Freisteller -------------------------------------------------
if (want('cast')) {
  for (const id of POOL) {
    const file = path.join(CACHE, `agent-${id}.png`)
    await saveCut(file, { ...boxOf(file), pad: 6 }, path.join(UI, `agent-${id}-cut.png`))
    log('cut', id)
  }
}

// --- 3. Zustaende: gleicher Ausschnitt fuer alle sechs Fassungen -----------
if (want('states')) {
  for (const { id } of CORE) {
    const files = STATE_IDS.map((state) => state === 'idle'
      ? path.join(CACHE, `agent-${id}.png`)
      : path.join(CACHE, `state-${id}-${state}.png`))
    const union = unionBox(files.map((file) => boxOf(file)))
    for (let index = 0; index < STATE_IDS.length; index += 1) {
      const state = STATE_IDS[index]
      const file = files[index]
      await saveCut(file, union, path.join(UI, `state-${id}-${state}-cut.png`))
      if (state === 'idle') continue
      // Zustandsbild mit Hintergrund fuer Manifest, Tafeln und Sheets.
      const buffer = await sharp(file).flatten({ background: '#e8e2d6' }).toBuffer()
      await sharp(buffer)
        .resize(384, 384, { fit: 'cover' })
        .png({ compressionLevel: 9, palette: true, colours: 224, quality: 82 })
        .toFile(path.join(STATES, `${id}-${state}.png`))
    }
    // Idle bleibt das Produktionsportraet: derselbe Anker, kein zweites Gesicht.
    await sharp(path.join(UI, `agent-${id}.png`))
      .png({ compressionLevel: 9, palette: true, colours: 224, quality: 82 })
      .toFile(path.join(STATES, `${id}-idle.png`))
    log('states', id)
  }
}

// --- 4. Raumvarianten ----------------------------------------------------
if (want('rooms')) {
  for (const name of ROOMS) {
    await sharp(path.join(RAW_ROOMS, `${name}.jpg`))
      .resize(1280, 720, { fit: 'cover' })
      .png({ compressionLevel: 9, palette: true, colours: 256, quality: 88 })
      .toFile(path.join(UI, `room-${name}.png`))
    log('room', name)
  }
}

// --- 5. Requisiten -------------------------------------------------------
if (want('props')) {
  for (const name of PROPS) {
    const file = path.join(CACHE, `prop-${name}.png`)
    await saveCut(file, { ...boxOf(file), pad: 4 }, path.join(UI, `prop-${name}.png`), 512)
    log('prop', name)
  }
}

log('fertig')
