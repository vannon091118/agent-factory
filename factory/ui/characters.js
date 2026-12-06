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
