// Persistenz des GitHub-Konnektors: eine Verbindung, kurzlebige OAuth-States
// und die verbundenen Repositories. Der Token verlaesst diese Datei nur in
// Richtung GitHub-API — nie in einer HTTP-Antwort, nie im Trace.
import path from 'node:path'
import { DATA_DIR, all, get, run } from '../db.mjs'
import { newId, nowIso } from '../store.mjs'
import { badRequest, conflict, notFound } from '../domain/errors.mjs'

// Eigener Zweig unter dem Datenverzeichnis: Klone und Worktrees sind
// Wegwerf-Material des Daemons, kein Teil des Projekts.
const GITHUB_ROOT = path.join(DATA_DIR, 'github')
export const REPOS_ROOT = path.join(GITHUB_ROOT, 'repos')
export const WORKTREES_ROOT = path.join(GITHUB_ROOT, 'worktrees')

const FULL_NAME = /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/
// `..`, `//`, ein fuehrender Punkt oder Strich und ein `.lock`-Ende sind keine
// Branch-Namen, sondern Pfad- und Ref-Tricks. Git wuerde sie teils annehmen;
// der Konnektor tut es nicht.
export function checkFullName(value) {
  const name = String(value || '').trim()
  if (!FULL_NAME.test(name)) throw badRequest('Repository muss die Form owner/repo haben')
  if (name.includes('..') || name.endsWith('.git')) throw badRequest('Repository-Name ungueltig')
  return name
}

export function checkBranch(value) {
  const branch = String(value || '').trim()
  if (!branch) throw badRequest('Branch fehlt')
  if (branch.length > 120) throw badRequest('Branch zu lang')
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(branch)) throw badRequest('Branch enthaelt unerlaubte Zeichen')
  if (branch.includes('..') || branch.includes('//') || branch.endsWith('/') || branch.endsWith('.lock')) {
    throw badRequest('Branch ist kein gueltiger Ref-Name')
  }
  // git lehnt zusaetzlich Segmente ab, die mit '.' beginnen oder enden
  // (`a/.b`, `a/b.`) — sonst kommt der Fehler erst aus `git worktree`.
  for (const segment of branch.split('/')) {
    if (!segment || segment.startsWith('.') || segment.endsWith('.')) {
      throw badRequest('Branch ist kein gueltiger Ref-Name')
    }
  }
  return branch
}

// GitHub-Reponamen sind case-insensitiv; der Ordner und der DB-Vergleich
// muessen das sein, sonst ist `Owner/One` ein zweites Repository.
export const repoSlug = (fullName) => checkFullName(fullName).replace('/', '__').toLowerCase()
// `/` als `%2F` statt als `__`: Branch-Namen duerfen kein `%` enthalten, damit
// sind `feature/x` und `feature__x` garantiert zwei Verzeichnisse.
export const worktreeSlug = (branch) => checkBranch(branch).replace(/\//g, '%2F')

export function connection() {
  return get('SELECT login, scopes, connected_at FROM github_connection WHERE id = 1') || null
}

export function connectionToken() {
  return get('SELECT token FROM github_connection WHERE id = 1')?.token || null
}

export function saveConnection({ login, token, scopes }) {
  run(
    `INSERT INTO github_connection (id, login, token, scopes, connected_at)
     VALUES (1, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET login = excluded.login, token = excluded.token,
       scopes = excluded.scopes, connected_at = excluded.connected_at`,
    login, token, scopes, nowIso(),
  )
  return connection()
}

export function dropConnection() {
  run('DELETE FROM github_connection WHERE id = 1')
}

export function putState(state, ttlMs = 10 * 60 * 1000) {
  const now = Date.now()
  // Abgelaufene States raeumen, damit die Tabelle nicht zur Toilette wird.
  run('DELETE FROM github_oauth_states WHERE expires_at <= ?', now)
  run('INSERT INTO github_oauth_states (state, created_at, expires_at) VALUES (?, ?, ?)',
    state, nowIso(), now + ttlMs)
}

// Single-Use: der State wird beim Einloesen geloescht, egal ob der Tausch
// danach gelingt. Ein zweiter Callback mit demselben Wert ist ein Replay.
export function takeState(state) {
  const wanted = String(state || '').trim()
  if (!wanted) return false
  const row = get('SELECT state, expires_at FROM github_oauth_states WHERE state = ?', wanted)
  run('DELETE FROM github_oauth_states WHERE state = ?', wanted)
  return Boolean(row) && Number(row.expires_at) > Date.now()
}

export function listRepos() {
  return all('SELECT id, full_name, default_branch, local_path, factory_trusted, connected_at FROM github_repos ORDER BY full_name')
}

export function findRepo(fullName) {
  return get('SELECT id, full_name, default_branch, local_path, factory_trusted, connected_at FROM github_repos WHERE lower(full_name) = lower(?)', String(fullName || '').trim()) || null
}

export function repoById(id) {
  const repo = get('SELECT id, full_name, default_branch, local_path, factory_trusted, connected_at FROM github_repos WHERE id = ?', String(id || ''))
  if (!repo) throw notFound('Repository ist nicht verbunden')
  return repo
}

export function saveRepo({ fullName, defaultBranch, localPath }) {
  const name = checkFullName(fullName)
  const branch = String(defaultBranch || 'main')
  const existing = get('SELECT id, default_branch, local_path FROM github_repos WHERE lower(full_name) = lower(?)', name)
  if (existing) {
    // Ein Reconnect kann einen neuen Default-Branch mitbringen; die Zeile
    // soll nicht weiter den alten nennen.
    run('UPDATE github_repos SET default_branch = ? WHERE id = ?', branch, existing.id)
    return repoById(existing.id)
  }
    const id = newId('repo')
  run('INSERT INTO github_repos(id, full_name, default_branch, local_path, connected_at) VALUES (?, ?, ?, ?, ?)',
    id, name, branch, localPath, nowIso())
  return repoById(id)
}

export function removeRepo(id) {
  const repo = repoById(id)
  run('DELETE FROM github_repos WHERE id = ?', repo.id)
  return repo
}

// Eine Stelle fuer die Pfade eines Repos: Klon und Worktree-Verzeichnis.
// `root` existiert nur fuer Tests, die in einem Temp-Baum arbeiten.
export function repoPaths(repo, root) {
  return {
    clone: repo.local_path,
    worktrees: root
      ? path.join(root, 'worktrees', repoSlug(repo.full_name))
      : path.join(WORKTREES_ROOT, repoSlug(repo.full_name)),
  }
}

export function assertInside(parent, target) {
  const root = path.resolve(parent)
  const resolved = path.resolve(target)
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw conflict('Pfad liegt ausserhalb des Worktree-Verzeichnisses')
  }
  return resolved
}
