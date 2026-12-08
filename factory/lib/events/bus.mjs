// Ein Bus fuer alle Runtime-Events. `emitEvent` schreibt die Zeile und
// publiziert sie hier; `trace`, SSE und die UI lesen dieselbe Form. Vorher
// publizierte nur `trace`, waehrend `emitStage`/`capability.*`/`handoff.*`
// direkt in SQLite landeten — die UI sah diese Klassen nur als Replay.
import { EventEmitter } from 'node:events'

export const bus = new EventEmitter()
bus.setMaxListeners(0)

// Eine Form fuer Live, `tail` und SSE-Replay. Keine Kopie in `payload`, keine
// abgeleiteten Felder: der Producer schreibt, der Client liest.
export function eventEnvelope({ id, t, type, data = {} }) {
  return {
    ...(data && typeof data === 'object' ? data : {}),
    id: Number(id),
    t: String(t || ''),
    type: String(type || 'unknown'),
  }
}
