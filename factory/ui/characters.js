// Stabile Rollen-Identitaet, unabhaengig von der Agenten-Instanz. Zwei
// Instanzen derselben Rolle teilen Gesicht und Glyph, bleiben aber getrennte
// Knoten. Kein Math.random: derselbe Reload zeigt dieselbe Identitaet.
import { hue } from '/ui/format.js'

const NAMED = {
  orchestrator: { name: 'Kuro', glyph: 'KR' },
  'department-manager': { name: 'Aoi', glyph: 'AO' },
}

export function identity(role) {
  const key = String(role || '')
  const known = NAMED[key]
  const compact = key.replace(/[^a-z0-9]/gi, '')
  return {
    role: key,
    name: known?.name || key,
    glyph: known?.glyph || (compact.slice(0, 2) || '??').toUpperCase(),
    // Eine Farbwahrheit: dieselbe Hashfunktion wie die uebrigen Knoten.
    hue: hue(key),
  }
}

export function glyphFor(role) {
  return identity(role).glyph
}
