// Live generierte Buehnen-Texte im React-L4-Leitstand. Die Wahrheit liegt in
// /api/identities (SQLite + CSV-Export); hier wird nur rotiert, was da ist.
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '/ui/core.js'

const POLL_MS = 12000
const ROTATE_MS = 8000

export function BuehnenText() {
  const [entries, setEntries] = useState([])
  const [index, setIndex] = useState(0)

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const data = await api('/api/identities')
        if (!alive) return
        setEntries((Array.isArray(data?.identities) ? data.identities : [])
          .filter((entry) => entry?.latest?.stage || entry?.stageText))
      } catch {
        // Ohne Endpunkt bleibt die Buehne leer statt zu luegen.
      }
    }
    void load()
    const poll = setInterval(load, POLL_MS)
    return () => {
      alive = false
      clearInterval(poll)
    }
  }, [])

  useEffect(() => {
    if (entries.length < 2) return undefined
    const timer = setInterval(() => setIndex((value) => (value + 1) % entries.length), ROTATE_MS)
    return () => clearInterval(timer)
  }, [entries.length])

  const entry = useMemo(() => entries[index % (entries.length || 1)] || null, [entries, index])
  const latest = entry?.latest || {}
  const line = latest.stage || entry?.stageText || 'Die Bühne wartet auf den ersten Zug.'
  const quote = latest.status || ''
  const meta = [
    entry?.name || entry?.role,
    entry?.toneLabel ? 'Ton: ' + entry.toneLabel : '',
    'Pool ' + (entry?.pool?.total || 0) + '/' + (entry?.cap || 100),
  ].filter(Boolean).join(' · ')

  return (
    <div className="l4-buehnen-text" aria-live="polite">
      <span className="l4-bt-kicker">Bühne</span>
      <p className="l4-bt-line">{line}</p>
      {quote ? <p className="l4-bt-quote">{quote}</p> : null}
      <span className="l4-bt-meta">{meta}</span>
    </div>
  )
}
