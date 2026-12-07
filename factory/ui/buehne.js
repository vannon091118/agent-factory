// Die Buehne als eigene Schicht: Level-Popups, Briefe und live generierte
// Buehnen-Texte. Die Daten kommen aus /api/identities, /api/progression und
// dem Board — nichts wird hier erfunden. Was fehlt, bleibt leer.
import { $, esc, api } from '/ui/core.js'
import { identity } from '/ui/characters.js'

const LEVEL_POPUP_MS = 4600
const LETTER_MS = 8200
const IDENTITY_POLL_MS = 12000
const ROTATE_MS = 8000

function hashOf(value) {
  let hash = 0
  const text = String(value || '')
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0
  return Math.abs(hash).toString(36)
}

function shortText(value, max = 96) {
  const text = String(value || '').replace(/\s+/g, ' ').trim()
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text
}

function roleName(role) {
  try {
    return identity(role)?.name || role || 'Die Bühne'
  } catch {
    return role || 'Die Bühne'
  }
}

function commentBody(comment) {
  return comment?.body || comment?.text || comment?.content || ''
}

function commentAuthor(comment) {
  return comment?.author || comment?.role || comment?.agent || comment?.von || ''
}

export function createBuehne({ view, statusCache } = {}) {
  const previousLevels = new Map()
  const seenLetters = new Set()
  let identities = []
  let rotateIndex = 0
  let lastIdentityPoll = 0
  let rotateTimer = null

  const host = document.createElement('div')
  host.id = 'buehne-layer'
  host.className = 'buehne-layer'
  host.innerHTML = `
    <div class="buehnen-text" id="buehnen-text" aria-live="polite">
      <span class="bt-kicker">Bühne</span>
      <p class="bt-line">Die Bühne wartet auf den ersten Zug.</p>
      <p class="bt-quote" hidden></p>
      <span class="bt-meta"></span>
    </div>
    <div class="letter-layer" id="letter-layer" aria-hidden="true"></div>
    <div class="level-popups" id="level-popups" aria-live="polite"></div>`
  const panel = $('p-net')
  ;(panel || document.body).appendChild(host)

  const textCard = host.querySelector('#buehnen-text')
  const textLine = textCard?.querySelector('.bt-line')
  const textQuote = textCard?.querySelector('.bt-quote')
  const textMeta = textCard?.querySelector('.bt-meta')
  const letterLayer = host.querySelector('#letter-layer')
  const popupLayer = host.querySelector('#level-popups')

  function paintStage(entry) {
    if (!entry || !textCard) return
    const latest = entry.latest || {}
    const line = latest.stage || entry.stageText || 'Die Bühne ist still.'
    textLine.textContent = line
    const quote = latest.status || ''
    textQuote.textContent = quote
    textQuote.hidden = !quote
    textMeta.textContent = [
      entry.name || roleName(entry.role),
      entry.toneLabel ? 'Ton: ' + entry.toneLabel : '',
      'Pool ' + (entry.pool?.total || 0) + '/' + (entry.cap || 100),
    ].filter(Boolean).join(' · ')
  }

  function rotationCandidates() {
    return identities.filter((entry) => entry?.latest?.stage || entry?.stageText)
  }

  function rotate() {
    const candidates = rotationCandidates()
    if (!candidates.length) return
    rotateIndex = (rotateIndex + 1) % candidates.length
    paintStage(candidates[rotateIndex])
  }

  async function refreshIdentities(force = false) {
    const now = Date.now()
    if (!force && now - lastIdentityPoll < IDENTITY_POLL_MS) return
    lastIdentityPoll = now
    try {
      const data = await api('/api/identities')
      identities = Array.isArray(data?.identities) ? data.identities : []
      const candidates = rotationCandidates()
      if (candidates.length) {
        rotateIndex %= candidates.length
        paintStage(candidates[rotateIndex])
      }
    } catch {
      // Die Buehne ist eine Sicht; ein fehlender Endpunkt bleibt still.
    }
  }

  function popupLevel(role, level) {
    if (!popupLayer) return
    const info = identity(role)
    const node = document.createElement('div')
    node.className = 'level-popup'
    node.innerHTML = `
      <span class="lp-glyph" aria-hidden="true">${esc(info?.glyph || '◆')}</span>
      <span class="lp-copy"><b>${esc(info?.name || role)}</b><span>Level ${Number(level) || 1}</span></span>`
    popupLayer.appendChild(node)
    setTimeout(() => node.remove(), LEVEL_POPUP_MS)
  }

  function checkLevels(progression) {
    const roles = progression?.roles || {}
    for (const [role, profile] of Object.entries(roles)) {
      const level = Number(profile?.level || 0)
      if (!level) continue
      const previous = previousLevels.get(role)
      if (previous !== undefined && level > previous) popupLevel(role, level)
      previousLevels.set(role, level)
    }
  }

  function addLetter({ key, from, to, text, kind = 'note' }) {
    if (!letterLayer || !key || seenLetters.has(key)) return
    seenLetters.add(key)
    if (seenLetters.size > 240) {
      const oldest = seenLetters.values().next().value
      seenLetters.delete(oldest)
    }
    const node = document.createElement('div')
    node.className = 'letter is-' + kind
    node.innerHTML = `
      <span class="letter-flap" aria-hidden="true"></span>
      <span class="letter-copy">
        <span class="letter-route">${esc(shortText(from, 22))} <i>→</i> ${esc(shortText(to, 22))}</span>
        <span class="letter-text">${esc(shortText(text, 110))}</span>
      </span>`
    letterLayer.appendChild(node)
    setTimeout(() => node.remove(), LETTER_MS)
  }

  function lettersFromBoard(board) {
    const threads = Array.isArray(board?.threads) ? board.threads : []
    let index = 0
    for (const thread of threads) {
      if (index >= 4) break
      const comments = Array.isArray(thread?.comments) ? thread.comments : []
      const last = comments.at(-1)
      const body = commentBody(last)
      if (!body) continue
      const author = commentAuthor(last) || thread?.role || thread?.author || ''
      const recipient = thread?.role && thread.role !== author ? thread.role : 'Bühne'
      addLetter({
        key: 'board:' + (thread.id || index) + ':' + comments.length + ':' + hashOf(body),
        from: roleName(author),
        to: roleName(recipient),
        text: body,
        kind: 'note',
      })
      index += 1
    }
  }

  function lettersFromEvents(events) {
    for (const event of events || []) {
      if (String(event?.type || '') !== 'job.delegated') continue
      const child = event.role || 'Job'
      addLetter({
        key: 'delegated:' + (event.id || event.jobId || hashOf(child + (event.parentId || ''))),
        from: roleName(event.parentRole || 'orchestrator'),
        to: roleName(child),
        text: 'Delegation: ' + shortText(event.task || 'Auftrag', 80),
        kind: 'order',
      })
    }
  }

  function sync({ status, board, progression, events } = {}) {
    checkLevels(progression || statusCache?.progression)
    lettersFromBoard(board || statusCache?.board)
    lettersFromEvents(events || view?.recentEvents)
    void refreshIdentities(false)
  }

  // Der erste Lauf holt die Identitaeten sofort; danach rotiert die Buehne
  // alle acht Sekunden, ohne den Poll-Takt zu beruehren.
  void refreshIdentities(true)
  rotateTimer = setInterval(rotate, ROTATE_MS)
  if (rotateTimer?.unref) rotateTimer.unref()

  return {
    sync,
    refresh: () => refreshIdentities(true),
    stage: () => identities,
    destroy: () => {
      clearInterval(rotateTimer)
      host.remove()
    },
  }
}
