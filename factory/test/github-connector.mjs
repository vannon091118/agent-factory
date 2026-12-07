// GitHub-Konnektor: OAuth-URL und -Tausch (ohne Netz, mit injiziertem fetch),
// Verbindungs-State (Single-Use), Repo-Klon gegen ein lokales Bare-Repo und
// echte Worktrees. Dazu die HTTP-Routen des Daemons mit eigener DB.
// Kein Test spricht github.com an; der Token bleibt in der DB.
import path from 'node:path'
import os from 'node:os'
import net from 'node:net'
import http from 'node:http'
import { spawn, execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { rm, mkdir, writeFile, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const execFileAsync = promisify(execFile)
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.github-connector')
// Eigene DB, bevor irgendein lib-Modul sie oeffnet.
const UNIT_DB = path.join(os.tmpdir(), `github-connector-${process.pid}.db`)
process.env.FACTORY_DB = UNIT_DB
process.env.FACTORY_DATA_DIR = path.dirname(UNIT_DB)

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })

// --- 1. OAuth: URL, Konfiguration, Tausch ----------------------------------
process.env.GITHUB_CLIENT_ID = 'test-client'
process.env.GITHUB_CLIENT_SECRET = 'test-secret'
process.env.GITHUB_REDIRECT_URI = 'http://127.0.0.1:1/api/github/oauth/callback'

const { oauthConfig, requireConfig, authorizeUrl, exchangeCode } = await import('../lib/github/oauth.mjs')

const cfg = oauthConfig(7717)
const url = new URL(authorizeUrl({ ...cfg, state: 'abc123' }))
ok('oauth.url_params',
  url.origin === 'https://github.com' && url.pathname === '/login/oauth/authorize' &&
  url.searchParams.get('client_id') === 'test-client' &&
  url.searchParams.get('state') === 'abc123' &&
  url.searchParams.get('redirect_uri') === cfg.redirectUri &&
  url.searchParams.get('scope').includes('repo'),
  `scope=${url.searchParams.get('scope')}`)

const saved = [process.env.GITHUB_CLIENT_ID, process.env.GITHUB_CLIENT_SECRET]
process.env.GITHUB_CLIENT_ID = ''
process.env.GITHUB_CLIENT_SECRET = ''
let unconfigured = null
try { requireConfig(7717) } catch (error) { unconfigured = error.code }
ok('oauth.require_config_blocks', unconfigured === 'conflict', `code=${unconfigured}`)
process.env.GITHUB_CLIENT_ID = saved[0]
process.env.GITHUB_CLIENT_SECRET = saved[1]

const fakeFetch = (body, status = 200) => async () => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})
const exchanged = await exchangeCode({
  code: 'c0de', clientId: 'id', clientSecret: 'secret', redirectUri: 'http://x/cb',
  fetchImpl: fakeFetch({ access_token: 'gho_test', scope: 'repo,read:user', token_type: 'bearer' }),
})
ok('oauth.exchange_success', exchanged.token === 'gho_test' && exchanged.scopes === 'repo,read:user')
let exchangeError = ''
try {
  await exchangeCode({
    code: 'c0de', clientId: 'id', clientSecret: 'secret', redirectUri: 'http://x/cb',
    fetchImpl: fakeFetch({ error: 'bad_verification_code' }, 200),
  })
} catch (error) { exchangeError = error.code }
ok('oauth.exchange_rejects', exchangeError === 'conflict', `code=${exchangeError}`)

// --- 2. Store: State und Pfad-/Ref-Validierung ------------------------------
const { putState, takeState, checkBranch, checkFullName, connectionToken, saveConnection, connection } = await import('../lib/github/store.mjs')
putState('state-einmal')
const first = takeState('state-einmal')
const second = takeState('state-einmal')
ok('store.state_single_use', first === true && second === false, `erster=${first}, zweiter=${second}`)

const rejects = (fn) => {
  try { fn(); return false } catch { return true }
}
ok('store.rejects_path_and_ref_tricks',
  rejects(() => checkFullName('a/b/c')) &&
  rejects(() => checkFullName('a/')) &&
  rejects(() => checkFullName('../evil')) &&
  rejects(() => checkBranch('-böse')) &&
  rejects(() => checkBranch('feature/../main')) &&
  rejects(() => checkBranch('a//b')) &&
  checkBranch('feature/worktree-1') === 'feature/worktree-1',
  'owner/repo und normale Branches bleiben erlaubt')

// --- 3. Echter Klon + echte Worktrees (lokales Bare-Repo) -------------------
const src = path.join(TMP, 'src')
const bare = path.join(TMP, 'origin.git')
await mkdir(src, { recursive: true })
await writeFile(path.join(src, 'README.md'), '# quelle\n')
const git = (args, cwd) => execFileAsync('git', args, {
  cwd,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  encoding: 'utf8',
  windowsHide: true,
})
await git(['init', '-q', '-b', 'main'], src)
await git(['add', '.'], src)
await git(['-c', 'user.email=test@example.invalid', '-c', 'user.name=Test', 'commit', '-q', '-m', 'initial'], src)
await git(['clone', '-q', '--bare', src, bare], TMP)

const service = await import('../lib/github/service.mjs')
saveConnection({ login: 'tester', token: 'gho_test', scopes: 'repo' })
const ghRoot = path.join(TMP, 'gh')
const remoteFetch = fakeFetch({
  full_name: 'owner/repo',
  default_branch: 'main',
  clone_url: `file://${bare}`,
  html_url: 'https://example.invalid/owner/repo',
})

const repo = await service.connectRepo('owner/repo', { fetchImpl: remoteFetch, root: ghRoot, allowFileUrls: true })
await access(path.join(repo.local_path, 'README.md'))
ok('repo.connect_clones', repo.full_name === 'owner/repo' && repo.default_branch === 'main',
  repo.local_path)

const again = await service.connectRepo('owner/repo', { fetchImpl: remoteFetch, root: ghRoot, allowFileUrls: true })
ok('repo.connect_is_idempotent', again.existing === true && again.id === repo.id)

// Ein fremdes Verzeichnis am Zielpfad wird nicht geloescht: der Nutzer
// bekommt die Entscheidung zurueck, statt still Daten zu verlieren.
const foreign = path.join(ghRoot, 'repos', 'fremd__repo')
await mkdir(foreign, { recursive: true })
await writeFile(path.join(foreign, 'wichtig.txt'), 'nicht loeschen')
const foreignFetch = fakeFetch({ full_name: 'fremd/repo', default_branch: 'main', clone_url: `file://${bare}` })
let foreignCode = ''
try { await service.connectRepo('fremd/repo', { fetchImpl: foreignFetch, root: ghRoot, allowFileUrls: true }) } catch (error) { foreignCode = error.code }
let foreignKept = false
try { await access(path.join(foreign, 'wichtig.txt')); foreignKept = true } catch {}
ok('repo.never_deletes_foreign_directory', foreignCode === 'conflict' && foreignKept, `code=${foreignCode}`)

// Eine DB-Zeile ohne Klon ist keine Verbindung: neu klonen statt "existing".
await rm(repo.local_path, { recursive: true, force: true })
const repaired = await service.connectRepo('owner/repo', { fetchImpl: remoteFetch, root: ghRoot, allowFileUrls: true })
let repairedClone = false
try { await access(path.join(repaired.local_path, 'README.md')); repairedClone = true } catch {}
ok('repo.reconnects_missing_clone', repaired.existing === false && repairedClone, `existing=${repaired.existing}`)

const added = await service.addWorktree(repo.id, 'feature/one', { root: ghRoot })
const listed = await service.listWorktrees(repo.id, { root: ghRoot })
ok('worktree.add_and_list',
  added.created === true && listed.some((item) => item.branch === 'feature/one' && !item.primary),
  listed.map((item) => `${item.branch || 'detached'}${item.primary ? '*' : ''}`).join(', '))

// `feature/x` und `feature__x` sind zwei Branches und duerfen nicht denselben
// Ordner beanspruchen.
const slash = await service.addWorktree(repo.id, 'feature/x', { root: ghRoot })
const double = await service.addWorktree(repo.id, 'feature__x', { root: ghRoot })
ok('worktree.slug_collision_free', slash.path !== double.path, `${path.basename(slash.path)} != ${path.basename(double.path)}`)

const removed = await service.removeWorktree(repo.id, added.path, { root: ghRoot })
const afterRemove = await service.listWorktrees(repo.id, { root: ghRoot })
ok('worktree.remove',
  removed.removed === added.path && !afterRemove.some((item) => item.branch === 'feature/one'))

let branchConflict = ''
try { await service.addWorktree(repo.id, 'main', { root: ghRoot }) } catch (error) { branchConflict = error.code }
ok('worktree.rejects_existing_branch', branchConflict === 'conflict', `code=${branchConflict}`)

const outsideDir = path.join(TMP, 'aussen')
await mkdir(outsideDir, { recursive: true })
await writeFile(path.join(outsideDir, 'bleibt.txt'), 'aussen')
let outside = ''
try { await service.removeWorktree(repo.id, outsideDir, { root: ghRoot }) } catch (error) { outside = error.code }
let outsideKept = false
try { await access(path.join(outsideDir, 'bleibt.txt')); outsideKept = true } catch {}
ok('worktree.remove_is_bounded', outside === 'conflict' && outsideKept, `code=${outside}, datei=${outsideKept}`)
const leaked = JSON.stringify([connection(), service.connectedRepos()])
ok('connection.token_never_serialized',
  typeof connectionToken() === 'string' && connectionToken() === 'gho_test' && !leaked.includes('gho_test'),
  `token in status/db-shape: ${leaked.includes('gho_test')}`)

// --- 4. HTTP-Routen des Daemons -------------------------------------------
const freePort = async () => {
  const probe = net.createServer()
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve))
  const port = probe.address().port
  await new Promise((resolve) => probe.close(resolve))
  return port
}
const port = await freePort()
const base = `http://127.0.0.1:${port}`
const serverEnv = {
  ...process.env,
  FACTORY_PORT: String(port),
  FACTORY_DB: path.join(TMP, 'server.db'),
  FACTORY_DATA_DIR: TMP,
  FACTORY_PROVIDER: 'agnes',
  FACTORY_RPM_LIMIT: '100',
  FACTORY_WORKERS: '1',
  GITHUB_CLIENT_ID: 'route-client',
  GITHUB_CLIENT_SECRET: 'route-secret',
  GITHUB_REDIRECT_URI: `http://127.0.0.1:${port}/api/github/oauth/callback`,
  AGENT_KEYS: '',
  AGENT_KEYS_FILE: '',
  AGNES_API_KEY: '',
  AGNES_API_KEYS: '',
}
for (const key of ['FACTORY_MODEL', 'FACTORY_BASE_URL', 'FACTORY_API_KEY', 'FACTORY_ROUTE_STRATEGY', 'FACTORY_TOKEN']) {
  delete serverEnv[key]
}
const daemon = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env: serverEnv,
  stdio: ['ignore', 'pipe', 'pipe'],
})
let log = ''
daemon.stdout.on('data', (chunk) => (log += chunk))
daemon.stderr.on('data', (chunk) => (log += chunk))

const call = async (url, options = {}) => {
  const response = await fetch(base + url, options)
  const text = await response.text()
  let body = {}
  try { body = JSON.parse(text) } catch {}
  return { status: response.status, body, text }
}
const waitForServer = async () => {
  for (let i = 0; i < 100; i += 1) {
    try { if ((await fetch(base + '/api/health')).ok) return true } catch {}
    await sleep(100)
  }
  return false
}

try {
  const up = await waitForServer()
  ok('api.server_up', up, up ? `port ${port}` : log.slice(-400))
  const status = await call('/api/github/status')
  ok('api.status_unconnected',
    status.status === 200 && status.body.configured === true &&
    status.body.connected === false && Array.isArray(status.body.repos),
    `configured=${status.body.configured}, connected=${status.body.connected}`)

  const start = await call('/api/github/oauth/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: '{}',
  })
  const startUrl = start.body.url ? new URL(start.body.url) : null
  ok('api.oauth_start_url',
    start.status === 200 && startUrl?.searchParams.get('client_id') === 'route-client' &&
    Boolean(startUrl?.searchParams.get('state')),
    `status=${start.status}`)

  const state = startUrl?.searchParams.get('state') || ''
  const bad = await call('/api/github/oauth/callback?code=x&state=falsch')
  const firstCallback = await call(`/api/github/oauth/callback?code=x&state=${encodeURIComponent(state)}`)
  const replay = await call(`/api/github/oauth/callback?code=x&state=${encodeURIComponent(state)}`)
  ok('api.callback_state_single_use',
    bad.status === 400 && firstCallback.status !== 400 && replay.status === 400,
    `falsch=${bad.status}, gueltig=${firstCallback.status}, replay=${replay.status}`)

  const repos = await call('/api/github/repos')
  ok('api.repos_requires_connection',
    repos.status === 401 || repos.status === 409,
    `status=${repos.status}`)

  const connect = await call('/api/github/repos/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ fullName: '../boese' }),
  })
  ok('api.connect_validates_name', connect.status === 400, `status=${connect.status}`)

  const logout = await call('/api/github/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: '{}',
  })
  ok('api.logout', logout.status === 200 && logout.body.connected === false)
} finally {
  daemon.kill()
}

for (const suffix of ['', '-wal', '-shm']) {
  await rm(`${UNIT_DB}${suffix}`, { force: true }).catch(() => {})
}
// Klone, Bare-Repo und Daemon-DB sind Wegwerfmaterial; der Test hinterlaesst
// keinen Workspace im Baum.
await rm(TMP, { recursive: true, force: true }).catch(() => {})

if (failed) {
  console.log(`GitHub-Konnektor-Pruefungen rot: ${failed} FAIL`)
  process.exitCode = 1
} else {
  console.log('GitHub-Konnektor-Pruefungen gruen')
}
