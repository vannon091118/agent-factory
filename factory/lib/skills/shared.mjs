// Gemeinsame Helfer des Skill-Pakets. Bewusst ohne DB-Zugriff, damit jedes
// Untermodul sie nutzen kann, ohne den Barrel zu importieren (kein Zyklus).
export function cleanPlainText(value, maxLen = 64) {
  return String(value ?? '')
    .replace(/[<>"'&]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen)
}

export function safeParse(raw, fallback = {}) {
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}
