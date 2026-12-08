// Buehnenfassungen der sechs Raeume.
//
// Die Raeume liegen als 1280x720 (16:9) vor. Die Buehne rechnet aber in
// 1060x560; mit `object-fit: cover` hat der Browser bisher oben und unten
// beschnitten, je nach Breite unterschiedlich viel. Diese Fassung schneidet
// einmal, deterministisch, und die Buehne zeigt sie ohne Cover-Crop.
//
// Aufruf (aus der Repo-Wurzel):
//   npm install --no-save sharp
//   node docs/agent-assets/stage-rooms.mjs
//
// Gleiches Rohmaterial, gleiche Dateien: der Lauf ist idempotent.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const UI = path.resolve(HERE, '..', '..', 'factory', 'ui')
export const STAGE_W = 1060
export const STAGE_H = 560
const SITUATIONS = ['morning', 'midday', 'dusk', 'night', 'storm', 'deepnight']
// 1280 -> 1060 skaliert ergibt 596 px Hoehe; der Schnitt sitzt leicht ueber
// der Mitte, weil dort Gesichter und Tischkante liegen.
const SCALED_H = Math.round((720 * STAGE_W) / 1280)
const TOP = Math.round((SCALED_H - STAGE_H) * 0.42)

export async function buildStageRooms() {
  const written = []
  for (const id of SITUATIONS) {
    const source = path.join(UI, `room-${id}.png`)
    const target = path.join(UI, `room-${id}-stage.png`)
    const buffer = await sharp(source)
      .resize(STAGE_W, SCALED_H, { fit: 'fill' })
      .extract({ left: 0, top: TOP, width: STAGE_W, height: STAGE_H })
      .png({ compressionLevel: 9 })
      .toBuffer()
    await fs.writeFile(target, buffer)
    written.push({ id, file: `factory/ui/room-${id}-stage.png`, bytes: buffer.length })
  }
  return written
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const written = await buildStageRooms()
  for (const entry of written) console.log(`${entry.file} — ${STAGE_W}x${STAGE_H}, ${Math.round(entry.bytes / 1024)} KB`)
}
