// Eine gemeinsame Pfadliste: der Werkzeug-Guard (Alltag, ohne Container) und
// die Test-Kopie (Sandbox) lesen dieselbe Quelle. Getrennt gepflegte Listen
// waren der Grund, warum `secrets` in der Kopie fehlte und im Alltagspfad
// offen blieb. Wer hier etwas ergaenzt, schuetzt beide Pfade gleichzeitig.

// Immer gesperrt: nie lesen, nie schreiben, nie kopieren. Pfade relativ zum
// Repo-Root, ohne fuehrenden Slash.
export const PROTECTED_PATHS = Object.freeze([
  // `.env`-Varianten deckt isEnvFile() ab; hier stehen nur die Pfade, die
  // kein Dateiname allein ausdrueckt.
  '.agents/.cloud-attachments',
  'factory/data',
  'factory/test/.tmp',
  'factory/secrets',
  // W ist der read-only Workspace. E (`factory/workspaces/edit`) bleibt
  // bewusst schreibbar; gesperrt wird nur der read-only Zweig.
  'factory/workspaces/W',
])

// Reine Walk-Pfade (Suche/Verzeichnislauf): dasselbe Wissen wie
// COPY_ONLY_SKIPS, deshalb eine Funktion statt einer zweiten Liste in tools.mjs.
export function isWalkSkipped(value) {
  return isCopySkipped(value)
}

// Zusaetzlich nur fuer die Test-Kopie: Historie, Abhaengigkeiten und
// Werkzeugzustaende gehoeren nicht in eine Sandbox-Kopie.
export const COPY_ONLY_SKIPS = Object.freeze([
  '.git',
  'node_modules',
  '.freebuff',
])

export function normalizeRelative(value) {
  const clean = String(value || '').replace(/\\/g, '/').replace(/^\.\//, '')
  return clean.replace(/\/+$/, '')
}

function matches(rel, prefix) {
  return rel === prefix || rel.startsWith(`${prefix}/`)
}

// Jede `.env`-Datei ist geschuetzt, auch eine neue Variante. Vorlagen ohne
// Secrets (`.env.example`, `.env.sample`, `.env.template`) bleiben lesbar.
const ENV_TEMPLATES = new Set(['.env.example', '.env.sample', '.env.template'])
function isEnvFile(rel) {
  return rel.split('/').some((segment) => segment === '.env' ||
    (segment.startsWith('.env.') && !ENV_TEMPLATES.has(segment)))
}

export function isProtectedPath(value) {
  const rel = normalizeRelative(value)
  if (!rel) return false
  if (isEnvFile(rel)) return true
  return PROTECTED_PATHS.some((prefix) => matches(rel, prefix))
}

export function isCopySkipped(value) {
  const rel = normalizeRelative(value)
  if (!rel) return false
  if (isProtectedPath(rel)) return true
  return COPY_ONLY_SKIPS.some((prefix) => matches(rel, prefix))
}
