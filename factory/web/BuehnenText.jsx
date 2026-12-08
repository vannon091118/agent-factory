// Live generierte Buehnen-Texte im React-L4-Leitstand. Zuerst liest die Buehne
// die sechs Gilden-Identitaeten aus dem Store; ohne Modell-Pool faellt sie
// einmalig auf die bestehenden Rollen-Identitaeten zurueck. Rotiert wird nur,
// was da ist.
import React, { useEffect, useMemo, useState } from 'react'
import { api } from '/ui/core.js'
import { useStoreSelector } from './useStoreSelector.js'

const ROTATE_MS = 8000

export function BuehnenText({ store }) {
  const guild = useStoreSelector(store, (s) => s.guild)
  const [fallbackEntries, setFallbackEntries] = useState([])
  const [index, setIndex] = useState(0)

  const guildEntries = useMemo(() => [
    ...(Array.isArray(guild?.team) ? guild.team : []),
    ...(!guild?.team?.length && Array.isArray(guild?.identities) ? guild.identities : []),
  ].filter((entry) => entry?.latest?.stage || entry?.stage), [guild])

  useEffect(() => {
    if (guildEntries.length) return undefined
    let alive = true
    api('/api/identities')
      .then((data) => {
        if (!alive) return
        setFallbackEntries((Array.isArray(data?.identities) ? data.identities : [])
          .filter((entry) => entry?.latest?.stage || entry?.stageText))
      })
      .catch(() => {
        // Ohne Endpunkt bleibt die Buehne leer statt zu luegen.
      })
    return () => {
      alive = false
    }
  }, [guildEntries.length])

  const entries = guildEntries.length ? guildEntries : fallbackEntries

  useEffect(() => {
    if (entries.length < 2) return undefined
    const timer = setInterval(() => setIndex((value) => (value + 1) % entries.length), ROTATE_MS)
    return () => clearInterval(timer)
  }, [entries.length])

  const entry = useMemo(() => entries[index % (entries.length || 1)] || null, [entries, index])
  const latest = entry?.latest || {}
  const line = latest.stage || entry?.stage || entry?.stageText || 'Die Bühne wartet auf den ersten Zug.'
  const quote = latest.status || ''
  const cap = guild?.cap || 100
  const meta = [
    entry?.name || entry?.role,
    entry?.roleLabel || entry?.role || '',
    entry?.level ? 'Lv ' + entry.level : '',
    entry?.toneLabel ? 'Ton: ' + entry.toneLabel : '',
    entry?.lines ? 'Pool ' + (entry.lines.total || 0) + '/' + cap : '',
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
