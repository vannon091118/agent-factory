// Verbundene Repositories und ihre Worktrees. Klone liegen unter dem
// Datenverzeichnis, nie im Projekt; jeder git-Aufruf ist ein execFile ohne
// Shell, mit festem Zeitbudget und deaktiviertem Terminal-Prompt.
import path from 'node:path'
import { existsSync } from 'node:fs'
import { mkdir, rename, rm } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import {
  connectionToken, findRepo, listRepos, repoById, repoPaths, saveRepo,
  checkBranch, checkFullName, repoSlug, worktreeSlug, assertInside, REPOS_ROOT,
} from './store.mjs'
import { repoInfo } from './api.mjs'
import { conflict } from '../domain/errors.mjs'

const execFileAsync = promisify(execFile)

async function git(args, cwd, { allowFailure = false, timeoutMs = 120000 } = {}) {
  try {
    const { stdout, stderr } = await execFileAsync('git', args, {
      cwd,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_PAGER: 'cat' },
      timeout: Math.max(1, timeoutMs),
      windowsHide: true,
      maxBuffer: 32 * 1024 * 1024,
      encoding: 'utf8',
    })
    return { ok: true, stdout: String(stdout || '').trim(), stderr: String(stderr || '').trim() }
  } catch (error) {
    const output = {
      ok: false,
      stdout: String(error.stdout || '').trim(),
      stderr: String(error.stderr || '').trim(),
    }
    if (!allowFailure) {
      throw conflict(`git ${args[0]}: ${output.stderr || output.stdout || error.message}`)
    }
    return output
  }
}

// Authorization per Header, nicht in der URL: ein Token in der Clone-URL
// landet in `.git/config` und in jeder Fehlermeldung. `http.extraheader` gilt
// nur fuer diesen einen Aufruf und wird nicht gespeichert. GitHub akzeptiert
// diese Basic-Form fuer App- und OAuth-Tokens; gegen ein privates Repo ist
// der Pfad im README als "von Hand zu bestaetigen" markiert.
function authArgs(token) {
  if (!token) return []
  const basic = Buffer.from(`x-access-token:${token}`, 'utf8').toString('base64')
  return ['-c', `http.extraheader=AUTHORIZATION: basic ${basic}`]
}

async function isGitRepo(dir) {
  if (!existsSync(dir)) return false
  const probe = await git(['rev-parse', '--git-dir'], dir, { allowFailure: true, timeoutMs: 10000 })
  return probe.ok
}

// Nur HTTPS ist ein GitHub-Remote. Ein `file://`- oder `git://`-Ziel kaeme
// sonst aus einer API-Antwort und liesse den Daemon lokale Pfade klonen; der
// Test darf das ausdruecklich, weil er genau das pruefen will.
function cloneTarget(raw, allowFileUrls) {
  let url
  try { url = new URL(String(raw || '')) } catch { throw conflict('GitHub lieferte keine gueltige Clone-URL') }
  if (url.protocol === 'https:') return url.toString()
  if (allowFileUrls && url.protocol === 'file:') return url.toString()
  throw conflict(`Clone-URL mit Protokoll ${url.protocol} wird nicht akzeptiert`)
}

export async function connectRepo(fullName, { fetchImpl, root, token, allowFileUrls = false } = {}) {
  const name = checkFullName(fullName)
  const auth = token || connectionToken()
  if (!auth) throw conflict('GitHub ist nicht verbunden')
  const existing = findRepo(name)
  // Eine DB-Zeile ohne Klon ist keine Verbindung. Sonst zeigt die UI ein
  // Repository, dessen Worktrees dauerhaft mit "not a git repository" sterben.
  if (existing && await isGitRepo(existing.local_path)) {
    // Trotzdem nachfragen: ein Reconnect kann einen neuen Default-Branch
    // mitbringen, und die Anzeige soll nicht den alten nennen.
    const info = await repoInfo(existing.full_name, { token: auth, fetchImpl })
    return {
      ...saveRepo({ fullName: existing.full_name, defaultBranch: info.defaultBranch, localPath: existing.local_path }),
      existing: true,
    }
  }
  const info = await repoInfo(name, { token: auth, fetchImpl })
  const base = root ? path.join(root, 'repos') : REPOS_ROOT
  const localPath = existing?.local_path || path.join(base, repoSlug(name))
  if (existsSync(localPath)) {
    // Ein fremdes Verzeichnis wird nicht geloescht, auch nicht "nur schnell".
    // Wer hier etwas anderes abgelegt hat, bekommt die Entscheidung zurueck.
    throw conflict(`Zielverzeichnis existiert und ist kein Git-Repository: ${localPath}`)
  }
  await mkdir(base, { recursive: true })
  const url = cloneTarget(info.cloneUrl || `https://github.com/${name}.git`, allowFileUrls)
  // Erst in einen eigenen Staging-Ordner klonen, dann atomar umbenennen: zwei
  // gleichzeitige Connects sehen sonst beide "frei" und einer stirbt mitten
  // im Klon mit einer rohen git-Meldung.
  const staging = `${localPath}.clone-${process.pid}`
  await rm(staging, { recursive: true, force: true })
  await git([...authArgs(auth), 'clone', '--quiet', url, staging], base, { timeoutMs: 180000 })
  try {
    await rename(staging, localPath)
  } catch (error) {
    await rm(staging, { recursive: true, force: true })
    throw conflict(`Zielverzeichnis wurde waehrend des Klons belegt: ${localPath} (${error.code || 'rename'})`)
  }
  return { ...saveRepo({ fullName: name, defaultBranch: info.defaultBranch, localPath }), existing: false }
}

// Keine Host-Pfade in der API: die UI braucht den Namen, nicht das
// Dateisystem. Worktree-Pfade sind die Ausnahme, weil sie die ID zum
// Entfernen sind — sie liegen aber immer unter dem Datenverzeichnis.
export function connectedRepos() {
  return listRepos().map((repo) => ({
    id: repo.id,
    fullName: repo.full_name,
    defaultBranch: repo.default_branch,
    connectedAt: repo.connected_at,
  }))
}

function parseWorktrees(text) {
  const out = []
  let current = null
  for (const line of String(text || '').split(/\r?\n/)) {
    if (line.startsWith('worktree ')) {
      if (current) out.push(current)
      current = { path: line.slice('worktree '.length), head: null, branch: null, detached: false, bare: false }
      continue
    }
    if (!current) continue
    if (line.startsWith('HEAD ')) current.head = line.slice(5)
    else if (line.startsWith('branch ')) current.branch = line.slice(7).replace(/^refs\/heads\//, '')
    else if (line === 'detached') current.detached = true
    else if (line === 'bare') current.bare = true
  }
  if (current) out.push(current)
  return out
}

export async function listWorktrees(id, { root } = {}) {
  const repo = repoById(id)
  const worktreesRoot = repoPaths(repo, root).worktrees
  const result = await git(['worktree', 'list', '--porcelain'], repo.local_path)
  return parseWorktrees(result.stdout).map((item) => ({
    ...item,
    primary: path.resolve(item.path) === path.resolve(repo.local_path),
    managed: path.resolve(item.path).startsWith(worktreesRoot + path.sep),
  }))
}

export async function addWorktree(id, branch, { create = true, root } = {}) {
  const repo = repoById(id)
  const name = checkBranch(branch)
  const worktreesRoot = repoPaths(repo, root).worktrees
  const target = assertInside(path.dirname(worktreesRoot), path.join(worktreesRoot, worktreeSlug(name)))
  if (existsSync(target)) throw conflict(`Worktree-Verzeichnis existiert bereits: ${target}`)
  await mkdir(path.dirname(target), { recursive: true })
  if (create) {
    const ref = await git(['rev-parse', '--verify', `refs/heads/${name}`], repo.local_path, { allowFailure: true, timeoutMs: 15000 })
    if (ref.ok) throw conflict(`Branch existiert bereits: ${name}`)
    await git(['worktree', 'add', '-b', name, target], repo.local_path)
  } else {
    await git(['worktree', 'add', target, name], repo.local_path)
  }
  return { branch: name, path: target, created: create }
}

export async function removeWorktree(id, target, { root } = {}) {
  const repo = repoById(id)
  // Derselbe Wurzelpfad wie beim Anlegen: `root/worktrees/<repo-sluq>`, nicht
  // das gemeinsame Elternverzeichnis. Sonst duerfte der Client einen Worktree
  // eines anderen Repos zum Entfernen adressieren.
  const worktreesRoot = repoPaths(repo, root).worktrees
  const resolved = assertInside(worktreesRoot, path.resolve(target || ''))
  if (path.resolve(resolved) === path.resolve(repo.local_path)) throw conflict('Der Haupt-Klon ist kein entfernbarer Worktree')
  await git(['worktree', 'remove', '--force', resolved], repo.local_path)
  return { removed: resolved }
}

// `?remove=1` raeumt beide Verzeichnisse: ein geloeschter Klon ohne seine
// Worktrees hinterlaesst Leichen, die niemand mehr zuordnen kann.
export async function removeRepoFiles(repo, { root } = {}) {
  const worktreesRoot = repoPaths(repo, root).worktrees
  await rm(repo.local_path, { recursive: true, force: true })
  await rm(worktreesRoot, { recursive: true, force: true })
  return { clone: repo.local_path, worktrees: worktreesRoot }
}
