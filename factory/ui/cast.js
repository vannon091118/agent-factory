// Die Besetzung des Leitstands. Neun Gesichter, feste Reihenfolge; das
// Charakterblatt liegt als char-01..09.jpg daneben. Die Zuordnung ist
// Rollen-Identitaet, keine Statusfarbe: dieselbe Rolle traegt bei jedem Reload
// dasselbe Gesicht und denselben Ring. Unbekannte Rollen leihen sich
// deterministisch einen Slot, damit keine Rolle gesichtslos bleibt.
export const CAST = [
  { role: 'orchestrator', name: 'Kuro', accent: '#6ef7c8' },
  { role: 'department-manager', name: 'Aoi', accent: '#c29bff' },
  { role: 'team-lead', name: 'Ren', accent: '#ffae82' },
  { role: 'thinker', name: 'Sora', accent: '#78c8ff' },
  { role: 'atomizer', name: 'Mio', accent: '#ff9ec4' },
  { role: 'editor', name: 'Yui', accent: '#ffe08a' },
  { role: 'crosscheck', name: 'Nao', accent: '#a8f0d8' },
  { role: 'static-analyst', name: 'Hana', accent: '#d8b4ff' },
  { role: 'test-agent', name: 'Rin', accent: '#ffc9a8' },
]

const SLOT = new Map(CAST.map((entry, index) => [entry.role, index]))

// Derselbe Rollenname ergibt denselben Slot. Kein Math.random: ein Reload
// darf kein neues Gesicht wuerfeln.
export function slotFor(role) {
  const key = String(role || '')
  const fixed = SLOT.get(key)
  if (fixed !== undefined) return fixed
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash % CAST.length
}

export function castEntry(role) {
  return CAST[slotFor(role)]
}

export function portraitSrc(role) {
  return '/ui/char-' + String(slotFor(role) + 1).padStart(2, '0') + '.jpg'
}

export function accentFor(role) {
  return castEntry(role).accent
}

export function nameFor(role) {
  const key = String(role || '')
  const entry = CAST.find((item) => item.role === key)
  return entry ? entry.name : key
}
