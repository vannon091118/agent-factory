// Team-Wachstum aus echten Slots: Level, erledigte Aufträge und Aktivität.
// Keine erfundenen Mitglieder; was nicht in den Daten steht, bleibt weg.
import React from 'react'
import { useStoreSelector } from './useStoreSelector.js'

export function TeamGrowth({ store }) {
  const slots = useStoreSelector(store, (state) => state.teamSlots || [])
  if (!slots.length) return null
  const grown = slots.filter((slot) => Number(slot.level || 1) > 1 || Number(slot.completed || 0) > 0)
  return (
    <details className="l4-team-growth">
      <summary>
        Team · {slots.length} Rollen
        <span> · {grown.length} gewachsen</span>
      </summary>
      <div className="l4-tg-list">
        {slots.map((slot) => (
          <div className="l4-tg-row" key={slot.role}>
            <b>{slot.name || slot.role}</b>
            <span>Lv {slot.level || 1}</span>
            <span>{slot.completed || 0} erledigt</span>
            <em data-activity={slot.activity}>{slot.activity || 'idle'}</em>
          </div>
        ))}
      </div>
    </details>
  )
}
