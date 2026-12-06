// Abschluss und Blockade sind Marker, keine Fakten. Beide schreiben
// Compare-and-Set auf (state, updated_at) des gelesenen Stands: ein spaeter
// fertig werdender Job oder ein zwischenzeitliches resume darf den Marker
// nicht ueberschreiben. Kein Lock — die Aufrufer halten ihn oder lesen frisch.
import { get, run, tx } from '../db.mjs'
import { nowIso } from '../store.mjs'
import { trace } from '../trace.mjs'

export async function completeMission(mission, stage) {
  const at = nowIso()
  const expectedAt = mission.updated_at || null
  let applied = false
  if (expectedAt) {
    tx(() => {
      const cas = run(
        `UPDATE missions SET state = 'complete', stall_at = NULL, updated_at = ? WHERE id = ? AND state = ? AND updated_at = ?`,
        at, mission.id, 'running', expectedAt,
      )
      if (Number(cas.changes) !== 1) return
      run(`UPDATE mission_stages SET state = 'complete', updated_at = ? WHERE mission_id = ? AND stage = ?`,
        at, mission.id, stage)
      applied = true
    })
  }
  if (!applied) {
    const current = get('SELECT state, updated_at FROM missions WHERE id = ?', mission.id)
    await trace('mission.complete_skipped', {
      missionId: mission.id,
      stage,
      grund: expectedAt ? 'Zustand oder Stand hat sich seit der Entscheidung geaendert' : 'kein_zeitstempel',
      erwartet: { state: 'running', updatedAt: expectedAt },
      gefunden: current ? { state: current.state, updatedAt: current.updated_at } : null,
    })
    return false
  }
  await trace('mission.complete', { missionId: mission.id })
  return true
}

// Exportiert, weil der Release-Pfad ausserhalb des Locks blockt und weil der
// CAS ohne direkten Aufruf nicht pruefbar waere (siehe mission-markers.mjs).
export async function blockMission(mission, stage, error, index = null) {
  const at = nowIso()
  // Nur ein laufender Lauf kann blockieren. `state = 'running'` ist die
  // Bedingung, nicht der gelesene Zustand: sonst wuerde ein zweiter Marker auf
  // einer bereits blockierten Mission sie erneut "blockieren" und ein zweites
  // Event schreiben.
  const expectedState = 'running'
  const expectedAt = mission.updated_at || null
  // Ohne Zeitstempel gibt es keinen Stand, gegen den man schreiben koennte.
  // Ein Fallback auf `state` allein wuerde den CAS still aushebeln: eine frisch
  // resumed Mission ist auch 'running' und wuerde den alten Marker schlucken.
  if (!expectedAt) {
    await trace('mission.marker_skipped', {
      missionId: mission.id,
      stage,
      grund: 'kein_zeitstempel',
      erwartet: { state: expectedState, updatedAt: null },
      gefunden: (() => {
        const current = get('SELECT state, updated_at FROM missions WHERE id = ?', mission.id)
        return current ? { state: current.state, updatedAt: current.updated_at } : null
      })(),
      error: String(error || '').slice(0, 200),
    })
    return false
  }
  let applied = false
  tx(() => {
    const cas = `state = ? AND updated_at = ?`
    const casArgs = [expectedState, expectedAt]
    const base = index === null
      ? run(`UPDATE missions SET state = 'blocked', replan_pending = 0, updated_at = ? WHERE id = ? AND ${cas}`, at, mission.id, ...casArgs)
      : run(`UPDATE missions SET state = 'blocked', replan_pending = 0, stage = ?, stage_index = ?, updated_at = ? WHERE id = ? AND ${cas}`, stage, index, at, mission.id, ...casArgs)
    if (Number(base.changes) !== 1) return
    run(`UPDATE mission_stages SET state = 'blocked', error = ?, updated_at = ? WHERE mission_id = ? AND stage = ?`,
      error, at, mission.id, stage)
    // Ein blockierter Lauf plant nichts. Das Flag muss mit weg, sonst liegt die
    // Mission mit "Neuplanung ausstehend" und "blockiert" gleichzeitig da.
    applied = true
  })
  if (!applied) {
    const current = get('SELECT state, updated_at FROM missions WHERE id = ?', mission.id)
    await trace('mission.marker_skipped', {
      missionId: mission.id,
      stage,
      grund: 'Zustand oder Stand hat sich seit der Entscheidung geaendert',
      erwartet: { state: expectedState, updatedAt: expectedAt },
      gefunden: current ? { state: current.state, updatedAt: current.updated_at } : null,
      error: String(error || '').slice(0, 200),
    })
    return false
  }
  await trace('mission.blocked', { missionId: mission.id, stage, error })
  return true
}
