// Briefe als Uebertragungs-Visualisierung: neue Board-Kommentare und
// Delegationen fliegen als Papier ueber die Buehne. Der Text kommt aus dem
// Kommentar, nicht aus einer erfundenen Dramaturgie.
import React, { useEffect, useRef, useState } from 'react'
import { identity } from '/ui/characters.js'
import { useStoreSelector } from './useStoreSelector.js'

const LETTER_MS = 8200

function nameFor(role) {
  if (!role) return 'Bühne'
  try {
    return identity(role)?.name || role
  } catch {
    return role
  }
}

function hashOf(value) {
  let hash = 0
  const text = String(value || '')
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0
  return Math.abs(hash).toString(36)
}

function shortText(value, max = 110) {
  const text = String(value || '').replace(/\s+/g, ' ').trim()
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text
}

export function Letters({ store }) {
  const board = useStoreSelector(store, (state) => state.board)
  const recentEvents = useStoreSelector(store, (state) => state.recentEvents)
  const seen = useRef(new Set())
  const primed = useRef(false)
  const timers = useRef(new Set())
  const [letters, setLetters] = useState([])

  // Leerer Startzustand darf den ersten echten Kommentar nicht verschlucken:
  // nach dem initialen Laden wird geprimt, auch wenn das Board noch leer ist.
  useEffect(() => {
    const timer = setTimeout(() => { primed.current = true }, 1400)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const found = []

    const threads = Array.isArray(board?.threads) ? board.threads : []
    for (const thread of threads) {
      const comments = Array.isArray(thread?.comments) ? thread.comments : []
      const last = comments.at(-1)
      const body = last?.body || last?.text || last?.content || ''
      if (!body) continue
      const author = last?.author || last?.role || ''
      const recipient = thread?.role && thread.role !== author ? thread.role : 'Bühne'
      found.push({
        key: 'board:' + (thread.id || '') + ':' + comments.length + ':' + hashOf(body),
        from: nameFor(author),
        to: nameFor(recipient),
        text: shortText(body),
        kind: 'note',
      })
    }

    for (const event of recentEvents || []) {
      if (String(event?.type || '') !== 'job.delegated') continue
      found.push({
        key: 'delegated:' + (event.id || hashOf(event.role + (event.task || ''))),
        from: 'Orchestrator',
        to: nameFor(event.role),
        text: shortText('Delegation: ' + (event.task || event.summary || 'Auftrag'), 90),
        kind: 'order',
      })
    }

    if (!primed.current) {
      for (const letter of found) seen.current.add(letter.key)
      if (found.length || threads.length) primed.current = true
      return
    }

    const fresh = found.filter((letter) => !seen.current.has(letter.key))
    if (!fresh.length) return
    for (const letter of fresh) {
      seen.current.add(letter.key)
      const timer = setTimeout(() => {
        timers.current.delete(timer)
        setLetters((list) => list.filter((item) => item.key !== letter.key))
      }, LETTER_MS)
      timers.current.add(timer)
    }
    setLetters((list) => [...list, ...fresh].slice(-6))
  }, [board, recentEvents])

  useEffect(() => () => {
    for (const timer of timers.current) clearTimeout(timer)
    timers.current.clear()
  }, [])

  return (
    <div className="l4-letter-layer" aria-hidden="true">
      {letters.map((letter) => (
        <div className={'l4-letter is-' + letter.kind} key={letter.key}>
          <span className="l4-letter-flap" />
          <span className="l4-letter-route">{letter.from} <i>→</i> {letter.to}</span>
          <span className="l4-letter-text">{letter.text}</span>
        </div>
      ))}
    </div>
  )
}
