// Live generierte Buehnen-Texte im React-L4-Leitstand. Die Buehne liest nur
// das aktive Gilden-Team (maximal 12), nicht den ganzen Pool. Ohne Team faellt
// sie einmalig auf die bestehenden Rollen-Identitaeten zurueck. Rotiert wird
// nur, was da ist.
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '/ui/core.js'
import { useStoreSelector } from './useStoreSelector.js'

const ROTATE_MS = 8000

export function BuehnenText({ store }) {
  const guild = useStoreSelector(store, (s) => s.guild)
  const idleDialog = useStoreSelector(store, (s) => s.idleDialog)
  const [fallbackEntries, setFallbackEntries] = useState([])
  const [index, setIndex]     = useState(0)
  // Die Karte auf der Buehne bleibt klein. Der ganze Text gehoert in ein
  // eigenes Fenster: ein Auftrag mit 700 Zeichen passt in keine Ecke.
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const bubbleRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const guildEntries = useMemo(() => (Array.isArray(guild?.team) ? guild.team : [])
    .slice(0, 12)
    .filter((entry) => entry?.latest?.stage || entry?.stage), [guild])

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

  const entry = useMemo(() => {
    if (idleDialog) return { name: idleDialog.speaker, role: '', toneLabel: '' }
    return entries[index % (entries.length || 1)] || null
  }, [idleDialog, entries, index])

  // Sprechblasen-Popup direkt ueber dem sprechenden Charakter positionieren.
  useEffect(() => {
    if (!entry) { setPos(null); return undefined }
    const speakerName = String(entry?.name || '').toLowerCase()
    const speakerRole = String(entry?.role || '').toLowerCase()
    const update = () => {
      const container = bubbleRef.current?.offsetParent || document.querySelector('.netwrap')
      if (!container) return
      const nodes = Array.from(document.querySelectorAll('.pn-node'))
      const speakerWords = (speakerName + ' ' + speakerRole).split(/[^a-zäöü]+/i).filter((w) => w.length > 2)
      let best = null, bestScore = 0
      for (const node of nodes) {
        const label = (node.getAttribute('aria-label') || '').toLowerCase()
        let score = 0
        for (const w of speakerWords) if (label.includes(w)) score += 1
        if (score > bestScore) { bestScore = score; best = node }
      }
      const match = bestScore > 0 ? best : nodes[0]
      if (!match) { setPos(null); return }
      const cRect = container.getBoundingClientRect()
      const nRect = match.getBoundingClientRect()
      setPos({
        left: nRect.left - cRect.left + nRect.width / 2,
        top: nRect.top - cRect.top,
      })
    }
    update()
    const timer = setInterval(update, 500)
    window.addEventListener('resize', update)
    return () => { clearInterval(timer); window.removeEventListener('resize', update) }
  }, [entry])
  const latest = entry?.latest || {}
  const line = idleDialog ? idleDialog.text : (latest.stage || entry?.stage || entry?.stageText || 'Die Bühne wartet auf den ersten Zug.')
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
    <>
      {pos ? (
      <button
        ref={bubbleRef}
        type="button"
        className="l4-buehnen-bubble"
        aria-live="polite"
        title="Ganzen Bühnen-Text öffnen"
        onClick={() => setOpen(true)}
        style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      >
        <span className="l4-bt-kicker">Bühne</span>
        <span className="l4-bt-line">{line}</span>
        {quote ? <span className="l4-bt-quote">{quote}</span> : null}
        <span className="l4-bt-meta">{meta}</span>
      </button>
      ) : null}
      {/* Schliessen auf mousedown, nicht auf click: der Backdrop erscheint
          zwischen mousedown und mouseup, dann landet der click auf ihm und
          das Fenster schliesst sich sofort wieder. */}
      {open ? (
        <div
          className="l4-bt-full-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false) }}
        >
          <section
            className="l4-bt-full"
            role="dialog"
            aria-modal="true"
            aria-label="Bühnen-Text"
          >
            <header className="l4-bt-full-head">
              <span className="l4-bt-kicker">Bühne</span>
              <span className="l4-bt-meta">{meta}</span>
              <button type="button" className="ghost" onClick={() => setOpen(false)}>schließen</button>
            </header>
            <p className="l4-bt-full-line">{line}</p>
            {quote ? <p className="l4-bt-full-quote">{quote}</p> : null}
          </section>
        </div>
      ) : null}
    </>
  )
}
