// Stabile Rollen-Identitaet, unabhaengig von der Agenten-Instanz. Zwei
// Instanzen derselben Rolle teilen Gesicht und Glyph, bleiben aber getrennte
// Knoten. Kein Math.random: derselbe Reload zeigt dieselbe Identitaet.
import { accentFor, nameFor, portraitSrc, slotFor } from '/ui/cast.js'

// Monogramme, die aus dem Charakterblatt stammen: Kuro und Aoi behalten ihre
// zwei Buchstaben, alle anderen Rollen nehmen die ersten zwei Zeichen.
const GLYPH = { orchestrator: 'KR', 'department-manager': 'AO' }

export function identity(role) {
  const key = String(role || '')
  const compact = key.replace(/[^a-z0-9]/gi, '')
  return {
    role: key,
    // Kuro und Aoi sind Namen, keine zweite Farbe. Alle anderen Rollen tragen
    // ihren eigenen Namen nur, wenn das Charakterblatt einen kennt.
    name: nameFor(key),
    glyph: GLYPH[key] || (compact.slice(0, 2) || '??').toUpperCase(),
    accent: accentFor(key),
    portrait: portraitSrc(key),
  }
}

export function glyphFor(role) {
  return identity(role).glyph
}

export function roleBadgeIconMarkup(role, accent = 'var(--signal)') {
  const key = String(role || '').toLowerCase()
  const stroke = accent || 'var(--signal)'
  if (key === 'orchestrator' || key === 'main') {
    return '<polygon points="0,-5 1.4,-1.4 5,0 1.4,1.4 0,5 -1.4,1.4 -5,0 -1.4,-1.4" fill="' + stroke + '"/>'
  }
  if (key === 'department-manager' || key === 'team-lead') {
    return '<path d="M -4 -3 L 4 -3 L 4 3.5 L -4 3.5 Z M -2 -5 L 2 -5" fill="none" stroke="' + stroke + '" stroke-width="1.3" stroke-linecap="round"/>'
  }
  if (key === 'editor') {
    return '<path d="M -3.5 3.5 L 3 -3 L 4.5 -1.5 L -2 5 Z" fill="' + stroke + '"/>'
  }
  if (key === 'crosscheck' || key === 'research') {
    return '<circle cx="-1" cy="-1" r="3.2" fill="none" stroke="' + stroke + '" stroke-width="1.4"/><line x1="1.5" y1="1.5" x2="4.5" y2="4.5" stroke="' + stroke + '" stroke-width="1.4" stroke-linecap="round"/>'
  }
  if (key === 'static-analyst' || key === 'test-agent') {
    return '<path d="M 0 -5 L 4 -3 L 3.4 1.6 L 0 4.8 L -3.4 1.6 L -4 -3 Z" fill="none" stroke="' + stroke + '" stroke-width="1.3" stroke-linejoin="round"/>'
  }
  if (key === 'thinker' || key === 'atomizer') {
    return '<circle cx="0" cy="0" r="2.2" fill="' + stroke + '"/><circle cx="0" cy="0" r="4.6" fill="none" stroke="' + stroke + '" stroke-width="1" stroke-dasharray="2 2"/>'
  }
  return '<circle cx="0" cy="0" r="3" fill="' + stroke + '"/>'
}
