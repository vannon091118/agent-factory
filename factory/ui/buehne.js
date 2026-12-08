// Die Buehne als eigene Schicht: Level-Popups, Briefe und live generierte
// Buehnen-Texte. Die Daten kommen aus /api/identities, /api/progression und
// dem Board — nichts wird hier erfunden. Was fehlt, bleibt leer.
import { $, esc, api } from '/ui/core.js'
import { identity } from '/ui/characters.js'
import { deriveLetters, deriveLevelUps, nameFor, shortText } from '/ui/l4-selectors.js'

const LEVEL_POPUP_MS = 4600
const LETTER_MS = 8200
const IDENTITY_POLL_MS = 12000
const ROTATE_MS = 8000

// Anhaengen ohne Annahme ueber die DOM-Stufe: ein echter Browser hat
// appendChild, minimale DOM-Attrappen (Test-Shims, Headless-Laeufe) teils nur
// append oder prepend. Fehlt alles, bleibt der Knoten lose statt zu werfen —
// die Buehne ist eine Sicht, kein Startblocker fuer den Leitstand.
function attach(parent, node) {
  if (!parent || !node) return false
  if (typeof parent.appendChild === 'function') {
    parent.appendChild(node)
    return true
  }
  if (typeof parent.append === 'function') {
    parent.append(node)
    return true
  }
  if (typeof parent.prepend === 'function') {
    parent.prepend(node)
    return true
  }
  return false
}

// querySelector mit Rueckfall: minimale DOM-Attrappen (Headless-Laeufe) kennen
// teils nur querySelectorAll. Beide sind Standard, das Ergebnis ist dasselbe.
function pick(root, selector) {
  if (!root) return null
  if (typeof root.querySelector === 'function') return root.querySelector(selector)
  if (typeof root.querySelectorAll === 'function') return root.querySelectorAll(selector)[0] || null
  return null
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
  attach(panel || document.body, host)

  const textCard = pick(host, '#buehnen-text')
  const textLine = pick(textCard, '.bt-line')
  const textQuote = pick(textCard, '.bt-quote')
  const textMeta = pick(textCard, '.bt-meta')
  const letterLayer = pick(host, '#letter-layer')
  const popupLayer = pick(host, '#level-popups')

  function paintStage(entry) {
    if (!entry || !textCard) return
    const latest = entry.latest || {}
    const line = latest.stage || entry.stageText || 'Die Bühne ist still.'
    textLine.textContent = line
    const quote = latest.status || ''
    textQuote.textContent = quote
    textQuote.hidden = !quote
    textMeta.textContent = [
      entry.name || nameFor(entry.role),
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
      // Die Gilde ist die primaere Buehnenquelle; der Rollen-Pool bleibt der
      // Fallback fuer Installationen ohne ausgewaehlte Modelle.
      const guild = await api('/api/guild').catch(() => null)
      // Nur das aktive Team (max. 12) kommt auf die Buehne. Der Pool ist
      // Vorrat, keine Mannschaft; ohne Team greift der Rollen-Fallback.
      const guildEntries = (Array.isArray(guild?.team) ? guild.team : [])
        .slice(0, 12)
        .filter((entry) => entry?.latest?.stage || entry?.stage)
      if (guildEntries.length) {
        identities = guildEntries.map((entry) => ({
          ...entry,
          stageText: entry.stage || entry.stageText || '',
          cap: 100,
          pool: { total: entry.lines?.total || 0 },
        }))
      } else {
        const data = await api('/api/identities')
        identities = Array.isArray(data?.identities) ? data.identities : []
      }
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
    attach(popupLayer, node)
    setTimeout(() => node.remove(), LEVEL_POPUP_MS)
  }

  function checkLevels(progression) {
    const { levels, raised } = deriveLevelUps(previousLevels, progression)
    previousLevels.clear()
    for (const [role, level] of levels) previousLevels.set(role, level)
    for (const { role, level } of raised) popupLevel(role, level)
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
    attach(letterLayer, node)
    setTimeout(() => node.remove(), LETTER_MS)
  }

  function lettersFromBoard(board) {
    for (const letter of deriveLetters(board, []).filter((item) => item.kind === 'note').slice(0, 4)) {
      addLetter(letter)
    }
  }

  function lettersFromEvents(events) {
    for (const letter of deriveLetters({ threads: [] }, events)) addLetter(letter)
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
