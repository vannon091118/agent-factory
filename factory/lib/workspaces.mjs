// Erlaubte Workspaces kommen ausschliesslich aus der Prozessumgebung. Die API
// nimmt nur einen Namen entgegen; ein Pfad aus einem Request wird nie verwendet.
// Ein Workspace gilt nur dann als nutzbar, wenn sein Pfad existiert und der
// konfigurierte Modus nachweisbar ist: standardmaessig read-only, per
// Suffix `|rw` explizit schreibbar. Damit ist die Auswahl kein Etikett.
import path from 'node:path'
import { readFileSync, realpathSync, statSync } from 'node:fs'

const NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/
const ENTRY_SEPARATOR = /[\n;]/

function decodeMountPath(value) {
  return value.replace(/\\([0-7]{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)))
}

function readOnlyMount(root) {
  // Docker/Linux: /proc/self/mountinfo nennt die effektiven Mount-Optionen.
  // Ohne diese Quelle wird nichts als read-only verkauft.
  try {
    const lines = readFileSync('/proc/self/mountinfo', 'utf8').split(/\r?\n/)
    let best = null
    for (const line of lines) {
      if (!line) continue
      const fields = line.split(' ')
      const mountPoint = decodeMountPath(fields[4] || '')
      if (!mountPoint) continue
      const options = String(fields[5] || '').split(',')
      const inside = root === mountPoint || root.startsWith(mountPoint.endsWith('/') ? mountPoint : `${mountPoint}/`)
      if (!inside) continue
      if (!best || mountPoint.length > best.mountPoint.length) best = { mountPoint, readOnly: options.includes('ro') }
    }
    return best ? best.readOnly : false
  } catch {
    return null
  }
}

function configuredEntries() {
  const raw = String(process.env.FACTORY_WORKSPACES || '').trim()
  if (!raw) return []
  const entries = []
  const seen = new Set()
  for (const part of raw.split(ENTRY_SEPARATOR)) {
    const line = part.trim()
    if (!line) continue
    const at = line.indexOf('=')
    if (at <= 0) continue
    const name = line.slice(0, at).trim()
    const rawPath = line.slice(at + 1).trim()
    const writable = /\|rw$/i.test(rawPath)
    const configuredPath = rawPath.replace(/\|rw$/i, '').trim()
    if (!NAME.test(name) || !configuredPath || seen.has(name)) continue
    seen.add(name)
    // Der Operator konfiguriert den Mount; der Request darf niemals einen Pfad
    // einschleusen. Relative Pfade werden gegen das Prozess-CWD aufgeloest und
    // sind damit explizit, nicht aus einem Job ableitbar.
    const root = path.resolve(configuredPath)
    let real = null
    let reasonCode = ''
    let mountReadOnly = false
    try {
      real = realpathSync(root)
      if (!statSync(real).isDirectory()) reasonCode = 'nicht_verzeichnis'
      else if (real === path.parse(real).root) reasonCode = 'dateisystemwurzel'
      else if (writable) {
        // Der Operator hat diesen Eintrag ausdruecklich als schreibbar
        // konfiguriert. Ein read-only Mount bleibt trotzdem ein Fehler.
        mountReadOnly = readOnlyMount(real) === true
        if (mountReadOnly) reasonCode = 'read_only'
      } else {
        mountReadOnly = readOnlyMount(real) === true
        if (!mountReadOnly) reasonCode = 'nicht_read_only'
      }
    } catch {
      // Nur feste Codes, keine Rohfehler: sonst kann ein EACCES-Text den
      // konfigurierten Host-Pfad an die Browser-API leaken.
      reasonCode = 'nicht_erreichbar'
    }
    entries.push({
      id: name,
      label: name,
      root: real || root,
      readOnly: writable ? false : true,
      available: Boolean(real) && !reasonCode,
      reason: reasonCode,
    })
  }
  return entries
}

// Public: keine Host-Pfade, keine internen Roots. Die UI bekommt nur Namen und
// den ehrlichen Zustand. Der Root bleibt serverseitig.
export function listWorkspaces() {
  return configuredEntries().map((entry) => ({
    id: entry.id,
    label: entry.label,
    readOnly: entry.readOnly,
    available: entry.available,
    ...(entry.available ? {} : { reason: entry.reason }),
  }))
}

export function getWorkspace(name) {
  const wanted = String(name || '').trim()
  if (!wanted) return null
  const found = configuredEntries().find((entry) => entry.id === wanted)
  if (!found) {
    throw Object.assign(new Error(`Workspace nicht erlaubt: ${wanted}`), { code: 'bad_request' })
  }
  if (!found.available) {
    throw Object.assign(new Error(`Workspace ${wanted} nicht nutzbar: ${found.reason}`), { code: 'bad_request' })
  }
  return found
}