// Prueft die Buehnen-Assets, nicht ihr Aussehen: Freisteller mit Alpha,
// sechs Raumvarianten in einer Groesse, Requisiten mit Alpha, und dass keine
// verwaiste Datei herumliegt. Kein sharp: PNG-Kopf und Chunks reichen.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const UI = path.join(ROOT, 'factory', 'ui')
const LAB = path.join(ROOT, 'docs', 'agent-assets')

const failures = []
let passes = 0
function ok(name, problems = [], note = '') {
  if (problems.length === 0) {
    passes += 1
    console.log(`PASS  scene.${name}${note ? ` — ${note}` : ''}`)
    return
  }
  for (const problem of problems) failures.push(`${name}: ${problem}`)
  console.log(`FAIL  scene.${name} — ${problems.join('; ')}`)
}

// cast.js ist Browser-ESM ohne Imports; als data-URL laden.
const source = readFileSync(path.join(UI, 'cast.js'), 'utf8')
const { POOL, CORE } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)

const STATE_IDS = ['idle', 'active', 'review', 'waiting', 'failed', 'done']
const ROOMS = ['morning', 'midday', 'dusk', 'night', 'storm', 'deepnight']
const PROPS = ['lamp', 'mug', 'papers', 'toolbox', 'fern', 'pendant']

// --- PNG lesen, ohne Abhaengigkeit ---------------------------------------
function pngInfo(file) {
  const buffer = readFileSync(file)
  const isPng = buffer.toString('ascii', 1, 4) === 'PNG'
  const width = buffer.readUInt32BE(16)
  const height = buffer.readUInt32BE(20)
  const colorType = buffer[25]
  let hasAlphaChunk = false
  let offset = 8
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    if (type === 'tRNS') hasAlphaChunk = true
    if (type === 'IEND') break
    offset += 12 + length
  }
  return {
    isPng,
    width,
    height,
    alpha: colorType === 6 || hasAlphaChunk,
    size: statSync(file).size,
  }
}

// --- 1. Rollen-Freisteller ------------------------------------------------
const cutMissing = []
const cutBad = []
for (const id of POOL) {
  const file = path.join(UI, `agent-${id}-cut.png`)
  if (!existsSync(file)) {
    cutMissing.push(id)
    continue
  }
  const info = pngInfo(file)
  if (!info.isPng || info.width !== 384 || info.height !== 384 || !info.alpha || info.size < 6000) {
    cutBad.push(`${id}:${info.width}x${info.height}${info.alpha ? '' : ' ohne Alpha'}${info.size < 6000 ? ' zu klein' : ''}`)
  }
}
ok('cut_present', cutMissing, cutMissing.length ? '' : `${POOL.length} Freisteller`)
ok('cut_shape', cutBad, '384 x 384, Alpha, nicht leer')

// --- 2. Zustands-Freisteller ---------------------------------------------
const stateMissing = []
const stateBad = []
for (const entry of CORE) {
  for (const state of STATE_IDS) {
    const file = path.join(UI, `state-${entry.id}-${state}-cut.png`)
    if (!existsSync(file)) {
      stateMissing.push(`${entry.id}-${state}`)
      continue
    }
    const info = pngInfo(file)
    if (!info.isPng || info.width !== 384 || info.height !== 384 || !info.alpha || info.size < 6000) {
      stateBad.push(`${entry.id}-${state}`)
    }
  }
}
ok('state_cut_present', stateMissing, stateMissing.length ? '' : `${CORE.length * STATE_IDS.length} Zustands-Freisteller`)
ok('state_cut_shape', stateBad, '384 x 384, Alpha')

// --- 3. Räume -------------------------------------------------------------
const roomMissing = []
const roomBad = []
for (const name of ROOMS) {
  const file = path.join(UI, `room-${name}.png`)
  if (!existsSync(file)) {
    roomMissing.push(name)
    continue
  }
  const info = pngInfo(file)
  if (!info.isPng || info.width !== 1280 || info.height !== 720) roomBad.push(`${name}:${info.width}x${info.height}`)
}
ok('rooms_present', roomMissing, roomMissing.length ? '' : `${ROOMS.length} Situationen`)
ok('rooms_shape', roomBad, '1280 x 720')

// --- 4. Requisiten --------------------------------------------------------
const propMissing = []
const propBad = []
for (const name of PROPS) {
  const file = path.join(UI, `prop-${name}.png`)
  if (!existsSync(file)) {
    propMissing.push(name)
    continue
  }
  const info = pngInfo(file)
  if (!info.isPng || !info.alpha || Math.max(info.width, info.height) > 512 || info.size < 2000) {
    propBad.push(`${name}:${info.width}x${info.height}${info.alpha ? '' : ' ohne Alpha'}`)
  }
}
ok('props_present', propMissing, propMissing.length ? '' : `${PROPS.length} Requisiten`)
ok('props_shape', propBad, 'Alpha, max 512 px')

// --- 5. Zustandsbilder im Manifest-Pfad ----------------------------------
const staleStates = STATE_IDS.flatMap((state) => CORE.map((entry) => `${entry.id}-${state}`))
  .filter((name) => !existsSync(path.join(LAB, 'states', `${name}.png`)))
ok('states_present', staleStates, staleStates.length ? '' : `${CORE.length * STATE_IDS.length} Zustandsbilder`)

// --- 6. Keine verwaisten Freisteller -------------------------------------
const known = new Set([
  ...POOL.map((id) => `agent-${id}-cut.png`),
  ...CORE.flatMap((entry) => STATE_IDS.map((state) => `state-${entry.id}-${state}-cut.png`)),
])
const orphans = readdirSync(UI).filter((name) => name.endsWith('-cut.png') && !known.has(name))
ok('no_orphans', orphans)

// --- 7. Das Labor benutzt die Assets -------------------------------------
const labJs = readFileSync(path.join(LAB, 'lab.js'), 'utf8')
const labHtml = readFileSync(path.join(LAB, 'lab.html'), 'utf8')
ok('lab_room', labJs.includes("room-'") && labJs.includes('room-switch') ? [] : ['Raumebene fehlt in lab.js'])
ok('lab_props', labJs.includes("prop-${prop.id}") ? [] : ['Requisiten fehlen in lab.js'])
ok('lab_cut', labJs.includes("-cut.png") ? [] : ['Freisteller fehlen in lab.js'])
ok('lab_section', labHtml.includes('id="room"') && labHtml.includes('room-layers') ? [] : ['Raum-Markup fehlt'])

// --- 8. Die laufende Buehne benutzt den Raum ------------------------------
// Nicht das Aussehen: die Verdrahtung in studio.js, ihre Ebenen und der
// Rueckfall auf die gezeichnete Werkstatt muessen im Quelltext stehen.
const studioJs = readFileSync(path.join(UI, 'studio.js'), 'utf8')
const themeCss = readFileSync(path.join(UI, 'theme.css'), 'utf8')
const stageWiring = []
if (!studioJs.includes('studio-room')) stageWiring.push('Ebene .studio-room fehlt')
if (!studioJs.includes("'/ui/room-'")) stageWiring.push('Raumpfad fehlt')
if (!studioJs.includes('situationFor')) stageWiring.push('Situationsableitung fehlt')
if (!studioJs.includes('studio-room-live')) stageWiring.push('Fallback-Schalter fehlt')
if (!studioJs.includes("addEventListener('error'")) stageWiring.push('Bildfehler faengt niemand')
for (const id of ROOMS) if (!studioJs.includes(`'${id}'`)) stageWiring.push(`Situation ${id} fehlt`)
ok('stage_wiring', stageWiring, stageWiring.length ? '' : `${ROOMS.length} Situationen, Fehlerpfad im studio.js`)

const stageStyle = []
if (!themeCss.includes('.studio-room-layer')) stageStyle.push('Ebenenstil fehlt')
if (!themeCss.includes('studio-room-wipe')) stageStyle.push('Maskenwechsel fehlt')
if (!themeCss.includes('.studio-room-live .studio-fallback')) stageStyle.push('Fallback-Regel fehlt')
ok('stage_style', stageStyle, stageStyle.length ? '' : 'Maske, Ebenen und Rueckfall im CSS')

// --- 9. Budget ------------------------------------------------------------
const total = readdirSync(UI)
  .filter((name) => name.endsWith('.png'))
  .reduce((sum, name) => sum + statSync(path.join(UI, name)).size, 0)
ok('budget', total > 16 * 1024 * 1024 ? [`${(total / 1024 / 1024).toFixed(1)} MB`] : [],
  `${(total / 1024 / 1024).toFixed(1)} MB PNG im UI`)

console.log(`\n${failures.length === 0 ? 'Szenen-Pruefungen gruen' : 'Szenen-Pruefungen rot'} · ${passes} PASS, ${failures.length} FAIL`)
if (failures.length) {
  for (const failure of failures) console.error(`  · ${failure}`)
  process.exit(1)
}
