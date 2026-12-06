// Geometrie und reine Helfer der Graph-Ansicht. Kein DOM, kein Zustand:
// nur Zahlen, Positionen und Umrechnungen, die Szene und Komposition teilen.
export const W = 1060
export const H = 560
// Feste Anker: der Besitzer links, der Schwarm als Traube, Router rechts.
// Die Zwoelf-Uhr-Position bleibt frei fuer die Sprechblase.
export const DAEMON = { dx: 800, dy: 280 }
export const PROVIDER = { px: 975, py: 280 }
export const OWNER_X = 86
export const SLOTS = [
  { x: 300, y: 130 }, { x: 470, y: 120 }, { x: 640, y: 168 },
  { x: 330, y: 390 }, { x: 500, y: 420 }, { x: 660, y: 380 },
]

export function providerLabel(provider) {
  // Registry-Name, nicht Host-Raten. Den Klammerzusatz nur fuer die enge
  // SVG-Zeile kuerzen; die Identitaet bleibt der Eintrag aus /api/providers.
  const raw = String(provider?.name || provider?.id || '').replace(/\s*\([^)]*\)\s*$/, '').trim()
  if (raw) return raw.toUpperCase()
  return String(provider?.model || 'PROVIDER').split('/')[0].toUpperCase()
}

export function loadState(ratio, cooling) {
  if (cooling || ratio > 0.9) return 'bad'
  if (ratio > 0.6) return 'warm'
  return 'signal'
}

export function edgeWidth(tokens) {
  return 1.4 + Math.min(6, Math.max(0, Math.log10((tokens || 0) + 10) - 0.6))
}

// Zwei Zeilen Sprechblase ohne Textmetrics: an Wortgrenzen, mit Ellipse.
export function bubbleLines(text, max = 30) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (!line) line = w
    else if ((line + ' ' + w).length <= max) line += ' ' + w
    else {
      lines.push(line)
      line = w
      if (lines.length === 2) break
    }
  }
  if (line && lines.length < 2) lines.push(line)
  if (lines.length === 2 && words.join(' ').length > lines.join(' ').length) {
    lines[1] = lines[1].slice(0, max - 1).trimEnd() + '…'
  }
  return lines.length ? lines : ['—']
}
