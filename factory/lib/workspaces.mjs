// Workspaces haben zwei Quellen:
//   1. FACTORY_WORKSPACES: vom Operator gesetzt, unveraenderlich, Default ro.
//   2. Registry: vom Nutzer im UI ausdruecklich bestaetigt, in SQLite persistiert.
// Die API nimmt fuer die Registry einen absoluten Pfad entgegen, aber niemals
// blind: realpath, Verzeichnis, nicht Dateisystemwurzel, kein geschuetzter
// interner Baum. Die Listen-API liefert nur den Ordnernamen (Basename), nie
// den absoluten Root. Das Entfernen loescht standardmaessig nur den
// Registry-Eintrag; den Baum loescht nur eine ausdrueckliche Wahl
// (`deleteTree`) und nur nach denselben Schutzpruefungen.
import os from 'node:os'
import path from 'node:path'
import { promises as fsp, readFileSync, realpathSync, rmSync, statSync } from 'node:fs'
import {
  DATA_DIR, closeStore, findRowStoreId, get, mapStores, registerStoreIds, run,
  storeConnection, tx, withGlobal, withWorkspace,
} from './db.mjs'
import { ROOT, nowIso } from './store.mjs'
import { isAbsoluteProtectedPath, isAbsoluteWriteProtectedPath } from './paths.mjs'

const NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/
const ENTRY_SEPARATOR = /[\n;]/
const REGISTRY_KEY = 'workspaces.registry.v1'
const MAX_REGISTRY_ENTRIES = 24
const MAX_BROWSE_ENTRIES = 500
const INSPECT_TTL_MS = 1500
const INSPECT_MAX = 128

// realpath/stat sind synchron, weil getWorkspace() aus dem Job-Pfad synchron
// bleibt. Ein kurzer Cache verhindert, dass jeder Status-Poll dieselben
// OneDrive-/UNC-Pfade erneut aufloest; ein kalter Pfad kann den ersten Aufruf
// weiterhin blockieren. Mutationen invalidieren den Eintrag.
const inspectCache = new Map()

function inspectCacheKey(root) {
  const resolved = path.resolve(String(root || ''))
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved
}

function inspectRoot(root) {
  const key = inspectCacheKey(root)
  const now = Date.now()
  const cached = inspectCache.get(key)
  if (cached && now - cached.at < INSPECT_TTL_MS) return cached.value
  let real = null
  let reasonCode = ''
  try {
    real = realpathSync(key)
    if (!statSync(real).isDirectory()) reasonCode = 'nicht_verzeichnis'
    else if (real === path.parse(real).root) reasonCode = 'dateisystemwurzel'
    else if (isAbsoluteProtectedPath(real)) reasonCode = 'geschuetzt'
  } catch {
    // Nur feste Codes, keine Rohfehler: sonst kann ein EACCES-Text den
    // konfigurierten Host-Pfad an die Browser-API leaken.
    reasonCode = 'nicht_erreichbar'
  }
  const value = { real, reasonCode }
  inspectCache.delete(key)
  inspectCache.set(key, { at: now, value })
  if (inspectCache.size > INSPECT_MAX) inspectCache.delete(inspectCache.keys().next().value)
  return value
}

function forgetInspect(root) {
  inspectCache.delete(inspectCacheKey(root))
}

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

function sameRoot(a, b) {
  const left = path.resolve(String(a || ''))
  const right = path.resolve(String(b || ''))
  return process.platform === 'win32'
    ? left.toLowerCase() === right.toLowerCase()
    : left === right
}

function badRequest(message, feld = null) {
  return Object.assign(new Error(message), { code: 'bad_request', ...(feld ? { feld } : {}) })
}

function conflict(message) {
  return Object.assign(new Error(message), { code: 'conflict' })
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
    const inspected = inspectRoot(root)
    const real = inspected.real
    let reasonCode = inspected.reasonCode
    if (!reasonCode && real) {
      if (writable) {
        // Der Operator hat diesen Eintrag ausdruecklich als schreibbar
        // konfiguriert. Ein read-only Mount bleibt trotzdem ein Fehler.
        if (readOnlyMount(real) === true) reasonCode = 'read_only'
      } else {
        // Ein explizit beschreibbarer Mount ist fuer einen read-only-Eintrag
        // tabu. Windows liefert keine mountinfo (null); dort gilt die logische
        // readOnly-Grenze im Job-Kontext, nicht ein fehlendes Mount-Flag.
        if (readOnlyMount(real) === false) reasonCode = 'nicht_read_only'
      }
    }
    entries.push({
      id: name,
      label: name,
      root: real || root,
      readOnly: writable ? false : true,
      available: Boolean(real) && !reasonCode,
      reason: reasonCode,
      source: 'env',
    })
  }
  return entries
}

function parseRegistry() {
  // Die Registry ist Bestand des globalen Stores, auch wenn der Aufrufer in
  // einem Workspace-Kontext laeuft (Session-Anlage, Baum-Loeschung).
  const row = withGlobal(() => get('SELECT value FROM meta WHERE key = ?', REGISTRY_KEY))
  if (!row?.value) return []
  try {
    const parsed = JSON.parse(row.value)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry) => entry && typeof entry === 'object')
      .map((entry) => ({
        id: String(entry.id || '').trim(),
        label: String(entry.label || entry.id || '').trim(),
        path: String(entry.path || '').trim(),
        readOnly: entry.readOnly !== false,
        createdAt: entry.createdAt || null,
      }))
      .filter((entry) => NAME.test(entry.id) && path.isAbsolute(entry.path))
  } catch {
    // Eine kaputte Registry ist kein Grund, den Daemon oder die Env-Eintraege
    // zu verlieren. Sie wird beim naechsten Schreibvorgang sauber ersetzt.
    return []
  }
}

function registryEntries() {
  const entries = []
  const seen = new Set()
  for (const item of parseRegistry()) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    const configuredPath = path.resolve(item.path)
    const inspected = inspectRoot(configuredPath)
    const real = inspected.real
    let reasonCode = inspected.reasonCode
    if (!reasonCode && real && !item.readOnly && readOnlyMount(real) === true) reasonCode = 'read_only'
    entries.push({
      id: item.id,
      label: item.label || item.id,
      root: real || configuredPath,
      readOnly: item.readOnly,
      available: Boolean(real) && !reasonCode,
      reason: reasonCode,
      source: 'registry',
      createdAt: item.createdAt,
    })
  }
  return entries
}

function allEntries() {
  const env = configuredEntries()
  const envIds = new Set(env.map((entry) => entry.id))
  return [...env, ...registryEntries().filter((entry) => !envIds.has(entry.id))]
}

function publicEntry(entry) {
  return {
    id: entry.id,
    label: entry.label,
    // Nur der Ordnername: die Uebersicht zeigt, welcher lokale Baum gemeint
    // ist, ohne den absoluten Host-Pfad auszuliefern.
    folder: entry.root ? path.basename(entry.root) : '',
    readOnly: entry.readOnly,
    available: entry.available,
    source: entry.source,
    removable: entry.source === 'registry',
    ...(entry.available ? {} : { reason: entry.reason }),
  }
}

// Public: keine absoluten Host-Pfade, keine internen Roots. Die UI bekommt
// Namen, Ordnername, Quelle und den ehrlichen Zustand. Der Root bleibt
// serverseitig.
export function listWorkspaces() {
  const entries = allEntries()
  // Jeder Eintrag besitzt seinen Store (db/stores.mjs); die Kennungen hier
  // anmelden, damit Router, Pump und Status sie spaeter wiederfinden.
  registerStoreIds(entries.map((entry) => entry.id))
  return entries.map(publicEntry)
}

// Alle Store-Kennungen aus Env und Registry anmelden (Boot und Migration).
export function discoverStoreIds() {
  const ids = allEntries().map((entry) => entry.id)
  registerStoreIds(ids)
  return ids
}

export function getWorkspace(name) {
  const wanted = String(name || '').trim()
  if (!wanted) return null
  const found = allEntries().find((entry) => entry.id === wanted)
  if (!found) {
    throw Object.assign(new Error(`Workspace nicht erlaubt: ${wanted}`), { code: 'bad_request' })
  }
  if (!found.available) {
    throw Object.assign(new Error(`Workspace ${wanted} nicht nutzbar: ${found.reason}`), { code: 'bad_request' })
  }
  return found
}

// Der zum Pfad gehoerende Workspace (realpath-verglichen) oder null.
// Interner Helfer fuer die Zugriffsfreigabe im Direktkanal; die Listen-API
// bleibt pfadfrei, dieser Lookup verlaesst das Haus nicht.
export function workspaceForPath(inputPath) {
  let real
  try { real = realpathSync(String(inputPath || '')) } catch { return null }
  const found = withGlobal(() => allEntries()).find((entry) => entry.root && sameRoot(entry.root, real))
  return found || null
}

export function registerWorkspace({ name, path: inputPath, readOnly = true, confirm = false, confirmWritable = false } = {}) {
  const id = String(name || '').trim()
  if (!NAME.test(id)) throw badRequest('Workspace-Name: 1-64 Zeichen, Buchstaben/Zahlen/_/-', 'name')
  if (confirm !== true) throw badRequest('Workspace-Registrierung muss ausdruecklich bestaetigt werden', 'confirm')
  const rawPath = String(inputPath || '').trim()
  if (!rawPath || rawPath.length > 4096 || !path.isAbsolute(rawPath)) {
    throw badRequest('Workspace-Pfad muss absolut sein', 'path')
  }
  let real
  try {
    real = realpathSync(rawPath)
    if (!statSync(real).isDirectory()) throw badRequest('Workspace-Pfad ist kein Verzeichnis', 'path')
  } catch (error) {
    if (error?.code === 'bad_request') throw error
    throw badRequest('Workspace-Ordner ist nicht erreichbar', 'path')
  }
  if (real === path.parse(real).root) throw badRequest('Dateisystemwurzel ist kein Workspace', 'path')
  if (isAbsoluteProtectedPath(real)) throw badRequest('Workspace-Ordner ist ein geschuetzter interner Pfad', 'path')
  if (allEntries().some((entry) => entry.id === id)) {
    throw conflict(`Workspace ${id} existiert bereits`)
  }
  // Derselbe reale Ordner darf nicht unter zwei Namen mit womoeglich
  // widersprechenden Modi existieren. Sonst ist nicht mehr eindeutig, welcher
  // Workspace-Vertrag fuer eine Session gilt.
  const samePath = allEntries().find((entry) => entry.id !== id && sameRoot(entry.root, real))
  if (samePath) {
    throw conflict(`Workspace-Ordner ist bereits als ${samePath.id} registriert`)
  }
  if (readOnly !== true && readOnly !== false) throw badRequest('readOnly muss boolesch sein', 'readOnly')
  if (readOnly === false) {
    if (confirmWritable !== true) throw badRequest('Schreibzugriff muss separat bestaetigt werden', 'confirmWritable')
    if (isAbsoluteWriteProtectedPath(real)) throw badRequest('Workspace-Ordner ist schreibgeschuetzt', 'path')
    if (readOnlyMount(real) === true) throw conflict('Workspace-Ordner ist read-only gemountet')
  }
  const current = parseRegistry()
  if (current.length >= MAX_REGISTRY_ENTRIES) throw conflict(`Maximal ${MAX_REGISTRY_ENTRIES} registrierte Workspaces`)
  const next = [
    ...current.filter((entry) => entry.id !== id),
    { id, label: id, path: real, readOnly, createdAt: nowIso() },
  ].slice(-MAX_REGISTRY_ENTRIES)
  withGlobal(() => run(
    `INSERT INTO meta(key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    REGISTRY_KEY,
    JSON.stringify(next),
  ))
  forgetInspect(real)
  const entry = allEntries().find((candidate) => candidate.id === id)
  if (!entry) throw new Error('Workspace konnte nicht registriert werden')
  return publicEntry(entry)
}

// Standard-Shell-Ordner eines Profils sind keine Projektbaeume. Ein Baum mit
// solchem Namen (z. B. der Desktop eines fremden Profils) darf per Registry-
// Loeschung niemals rekursiv fallen; nur der Eintrag geht.
const SHELL_FOLDER_NAMES = new Set([
  'desktop', 'documents', 'downloads', 'pictures', 'music', 'videos',
  '3d objects', 'saved games', 'searches', 'links', 'contacts', 'favorites',
])

function insideOrEqual(parent, child) {
  const fold = (v) => (process.platform === 'win32' ? v.toLowerCase() : v)
  const p = fold(path.resolve(String(parent || '')))
  const c = fold(path.resolve(String(child || '')))
  return c === p || c.startsWith(p + path.sep)
}

// Der Baum darf nur fallen, wenn er ein eigener Projektordner ist: keine
// Wurzel, kein geschuetzter Pfad, keine Ueberlappung mit der Factory selbst,
// nicht das Heimatprofil oder ein Vorfahr davon, kein Profil-Shell-Ordner und
// kein Vorfahr eines anderen Workspaces. Jede Verletzung verweigert die
// ganze Loeschung — Registry-Eintrag und Baum bleiben dann stehen.
function assertTreeDeletable(id, real) {
  const base = path.basename(real)
  if (real === path.parse(real).root) {
    throw conflict(`Workspace ${id}: Dateisystemwurzel wird nie geloescht`)
  }
  if (isAbsoluteProtectedPath(real)) {
    throw conflict(`Workspace ${id}: ${base} ist ein geschuetzter interner Pfad; Baum bleibt`)
  }
  if (insideOrEqual(real, ROOT) || insideOrEqual(ROOT, real)) {
    throw conflict(`Workspace ${id}: ${base} liegt in oder ueber der Factory; Baum bleibt`)
  }
  if (insideOrEqual(real, os.homedir())) {
    throw conflict(`Workspace ${id}: ${base} ist das Heimatprofil oder ein Vorfahr davon; Baum bleibt`)
  }
  if (SHELL_FOLDER_NAMES.has(base.toLowerCase())) {
    throw conflict(`Workspace ${id}: ${base} ist ein Profil-Ordner, kein Projektbaum; Baum bleibt`)
  }
  const other = allEntries().find((entry) => entry.id !== id && insideOrEqual(real, entry.root))
  if (other) {
    throw conflict(`Workspace ${id}: ${base} enthaelt Workspace ${other.id}; Baum bleibt`)
  }
}

export function removeWorkspace(name, { deleteTree = false } = {}) {
  const id = String(name || '').trim()
  if (!NAME.test(id)) throw badRequest('Workspace-Name ungueltig', 'name')
  const env = configuredEntries().find((entry) => entry.id === id)
  if (env) throw conflict('Env-Workspaces koennen nicht ueber die UI entfernt werden')
  const current = parseRegistry()
  const registered = current.find((entry) => entry.id === id)
  if (!registered) {
    throw Object.assign(new Error('Workspace unbekannt'), { code: 'not_found' })
  }
  // Eine Session bindet ihren Workspace beim Anlegen; enge Jobs erben ihn.
  // Ein Registry-Eintrag darf deshalb nicht verschwinden, solange noch eine
  // Session oder ein laufender/queued Job auf ihn zeigt. Sonst faellt der
  // spaetere getWorkspace()-Lookup aus und der Job stirbt an der Bindung.
  // Die Bindung wird ueber alle Stores geprueft: eine Session liegt in ihrem
  // Workspace-Store, ein Job ebenso; die Registry selbst bleibt global.
  const sessionStore = findRowStoreId('sessions', 'workspace', id)
  if (sessionStore !== null) {
    const bound = withWorkspace(sessionStore, () => get('SELECT id FROM sessions WHERE workspace = ? LIMIT 1', id))
    throw conflict(`Workspace ${id} ist noch an Session ${bound?.id || ''} gebunden; erst Session loeschen`)
  }
  const activeHit = mapStores(() => get(
    "SELECT id FROM jobs_active WHERE workspace = ? AND state IN ('queued', 'running', 'waiting') LIMIT 1",
    id,
  )).find((hit) => hit.value)
  if (activeHit) {
    throw conflict(`Workspace ${id} wird noch von Job ${activeHit.value.id} verwendet; erst Job beenden`)
  }
  // Baum-Loeschung ist eine ausdrueckliche Wahl im Dialog, nie der Default:
  // ohne `deleteTree` bleibt der Ordner unberuehrt (Bestand). Mit der Wahl
  // faellt zuerst der Baum (schlaegt das fehl, bleiben Eintrag und Meldung
  // ehrlich), dann der Eintrag. Ein bereits verschwundener Ordner ist kein
  // Fehler — es gibt nichts zu loeschen, der Eintrag geht trotzdem.
  let treeDeleted = false
  if (deleteTree === true) {
    const real = inspectRoot(registered.path).real
    let isDir = false
    if (real) {
      try { isDir = statSync(real).isDirectory() } catch { isDir = false }
    }
    if (real && isDir) {
      assertTreeDeletable(id, real)
      rmSync(real, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
      forgetInspect(real)
      treeDeleted = true
      // Der Baum faellt, sein Store mit: ein verwaister Store ohne Workspace
      // waere Bestand ohne Besitzer. Erst schliessen (Windows-Sperren), dann
      // das Verzeichnis unter stores/<id> entfernen.
      closeStore(id)
      rmSync(path.join(DATA_DIR, 'stores', id), { recursive: true, force: true })
    }
  }
  const next = current.filter((entry) => entry.id !== id)
  withGlobal(() => run(
    `INSERT INTO meta(key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    REGISTRY_KEY,
    JSON.stringify(next),
  ))
  return { id, removed: true, treeDeleted }
}

// Ein Ordnerbaum fuer die explizite Auswahl. Es werden nur Verzeichnisnamen
// geliefert, keine Dateien und keine Inhalte. Symlinks werden nicht verfolgt:
// die Auswahl wird beim Registrieren ohnehin per realpath aufgeloest.
export async function browseWorkspaceDirectories(inputPath = '') {
  const raw = String(inputPath || '').trim()
  let requested = raw || os.homedir()
  if (!path.isAbsolute(requested)) throw badRequest('Pfad muss absolut sein', 'path')
  requested = path.resolve(requested)
  let real
  try {
    // Netz- und OneDrive-Pfade duerfen den Daemon-Eventloop nicht blockieren.
    real = await fsp.realpath(requested)
  } catch {
    throw badRequest('Ordner ist nicht erreichbar', 'path')
  }
  // Die Schutzpruefung steht vor der Typ-Pruefung: ein geschuetzter Pfad ist
  // geschuetzt, gleich ob Verzeichnis oder Datei. In einem Git-Worktree ist
  // `.git` eine Datei; vorher hiess die Absage dort "Pfad ist kein
  // Verzeichnis", und die Schutzgrenze war an ihrer Antwort nicht erkennbar.
  if (isAbsoluteProtectedPath(real)) throw badRequest('Ordner ist ein geschuetzter interner Pfad', 'path')
  let directory = false
  // Bestand: ein unloesbarer Pfad ist ein Negativtreffer, kein Fehler.
  try { directory = (await fsp.stat(real)).isDirectory() } catch {}
  if (!directory) throw badRequest('Pfad ist kein Verzeichnis', 'path')
  let dirents = []
  try {
    dirents = await fsp.readdir(real, { withFileTypes: true })
  } catch {
    throw badRequest('Ordner ist nicht lesbar', 'path')
  }
  const names = dirents
    .filter((entry) => entry.isDirectory() && !entry.isSymbolicLink())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b))
  return {
    path: real,
    parent: path.dirname(real) === real ? null : path.dirname(real),
    entries: names.slice(0, MAX_BROWSE_ENTRIES),
    total: names.length,
    truncated: names.length > MAX_BROWSE_ENTRIES,
  }
}

// Bestand aus der Zeit vor den Workspace-Stores in die eigenen Stores
// ueberfuehren. Idempotent: bleibt ein Lauf haengen, kopiert der naechste
// die Reste erneut (INSERT OR IGNORE) und loescht erst dann global. Kinder
// werden vor ihren Eltern geloescht, damit die Fremdschluessel des globalen
// Stores (FK an) unterwegs nie brechen.
export function migrateWorkspaceStores() {
  const global = storeConnection('')
  const hasColumn = (conn, table, column) => conn
    .prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === column)
  const moved = []
  for (const id of discoverStoreIds()) {
    if (!id) continue
    const ws = storeConnection(id)
    const sessionIds = global.prepare('SELECT id FROM sessions WHERE workspace = ?').all(id).map((r) => r.id)
    const jobIds = global.prepare('SELECT id FROM jobs WHERE workspace = ?').all(id).map((r) => r.id)
    if (!sessionIds.length && !jobIds.length) continue
    const inList = (values) => (values.length ? values.map(() => '?').join(',') : null)
    const copyBy = (table, column, values) => {
      if (!values || !values.length || !hasColumn(global, table, column)) return []
      const rows = global.prepare(`SELECT * FROM ${table} WHERE ${column} IN (${inList(values)})`).all(...values)
      if (!rows.length) return rows
      const cols = Object.keys(rows[0]).filter((c) => hasColumn(ws, table, c))
      const stmt = ws.prepare(`INSERT OR IGNORE INTO ${table}(${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
      for (const row of rows) stmt.run(...cols.map((c) => row[c]))
      return rows
    }
    copyBy('sessions', 'workspace', [id])
    copyBy('session_notes', 'session_id', sessionIds)
    copyBy('session_messages', 'session_id', sessionIds)
    copyBy('session_reports', 'session_id', sessionIds)
    copyBy('context_compressions', 'session_id', sessionIds)
    copyBy('permission_requests', 'session_id', sessionIds)
    copyBy('tool_grants', 'session_id', sessionIds)
    copyBy('jobs', 'workspace', [id])
    copyBy('job_inbox', 'job_id', jobIds)
    copyBy('job_waits', 'job_id', jobIds)
    copyBy('write_denials', 'job_id', jobIds)
    const missions = copyBy('missions', 'session_id', sessionIds)
    const missionIds = missions.map((r) => r.id)
    copyBy('mission_stages', 'mission_id', missionIds)
    copyBy('mission_steps', 'mission_id', missionIds)
    copyBy('mission_reports', 'mission_id', missionIds)
    copyBy('mission_rights', 'mission_id', missionIds)
    copyBy('mission_revisions', 'mission_id', missionIds)
    copyBy('escalations', 'mission_id', missionIds)
    copyBy('battles', 'mission_id', missionIds)
    copyBy('contract_requests', 'mission_id', missionIds)
    copyBy('contract_requests', 'session_id', sessionIds)
    copyBy('batches', 'mission_id', missionIds)
    const del = (table, column, values) => {
      if (!values.length || !hasColumn(global, table, column)) return
      global.prepare(`DELETE FROM ${table} WHERE ${column} IN (${inList(values)})`).run(...values)
    }
    withGlobal(() => tx(() => {
      del('job_inbox', 'job_id', jobIds)
      del('job_waits', 'job_id', jobIds)
      del('write_denials', 'job_id', jobIds)
      del('mission_stages', 'mission_id', missionIds)
      del('mission_steps', 'mission_id', missionIds)
      del('mission_reports', 'mission_id', missionIds)
      del('mission_rights', 'mission_id', missionIds)
      del('mission_revisions', 'mission_id', missionIds)
      del('escalations', 'mission_id', missionIds)
      del('battles', 'mission_id', missionIds)
      del('contract_requests', 'mission_id', missionIds)
      del('contract_requests', 'session_id', sessionIds)
      del('batches', 'mission_id', missionIds)
      del('missions', 'session_id', sessionIds)
      del('jobs', 'workspace', [id])
      del('session_notes', 'session_id', sessionIds)
      del('session_messages', 'session_id', sessionIds)
      del('session_reports', 'session_id', sessionIds)
      del('context_compressions', 'session_id', sessionIds)
      del('permission_requests', 'session_id', sessionIds)
      del('tool_grants', 'session_id', sessionIds)
      del('sessions', 'workspace', [id])
    }))
    moved.push(id)
  }
  return moved
}
