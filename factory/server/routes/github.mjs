// GitHub-Konnektor: Status, OAuth-Start/Callback, Repos, Worktrees.
// Der OAuth-Callback antwortet bewusst als HTML-Seite, nicht als JSON.
import { json, bodyOf, statusFor } from '../../lib/http.mjs'
import { PORT } from '../shared.mjs'
import { oauthConfig, requireConfig, newState, authorizeUrl, exchangeCode } from '../../lib/github/oauth.mjs'
import {
  putState, takeState, saveConnection, dropConnection, connection, connectionToken, removeRepo, repoById,
} from '../../lib/github/store.mjs'
import { whoami, listRepos as githubListRepos } from '../../lib/github/api.mjs'
import {
  connectRepo, connectedRepos, listWorktrees, addWorktree, removeWorktree, removeRepoFiles,
} from '../../lib/github/service.mjs'

// Mini-Seite fuer den OAuth-Redirect. Zwei kontrollierte Strings, aber der
// Fehlertext kann von GitHub kommen — deshalb wird escaped.
const htmlEsc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]))

function githubPage(res, code, title, text) {
  const body = '<!doctype html><meta charset="utf-8"><title>' + htmlEsc(title) + '</title>' +
    '<body style="font:16px/1.5 system-ui;padding:2rem;max-width:44rem">' +
    '<h1>' + htmlEsc(title) + '</h1><p>' + htmlEsc(text) + '</p>' +
    '<p><button onclick="window.close()">Fenster schliessen</button></p>'
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(body)
  return true
}

export async function githubRoutes({ req, res, url, route }) {
  if (route === '/api/github/status' && req.method === 'GET') {
    const cfg = oauthConfig(PORT)
    const conn = connection()
    json(res, 200, {
      configured: cfg.configured,
      redirectUri: cfg.redirectUri,
      scopes: cfg.scopes,
      connected: Boolean(conn),
      login: conn?.login || null,
      connectedAt: conn?.connected_at || null,
      repos: connectedRepos(),
    })
    return true
  }

  if (route === '/api/github/oauth/start' && req.method === 'POST') {
    const cfg = requireConfig(PORT)
    const state = newState()
    putState(state)
    json(res, 200, { url: authorizeUrl({ ...cfg, state }) })
    return true
  }

  // Der Callback ist bewusst eine HTML-Seite: GitHub schickt den Browser, und
  // ein JSON-Body in einem Tab ist eine Sackgasse.
  if (route === '/api/github/oauth/callback' && req.method === 'GET') {
    const cfg = oauthConfig(PORT)
    if (!cfg.configured) {
      return githubPage(res, 409, 'Nicht konfiguriert',
        'GITHUB_CLIENT_ID und GITHUB_CLIENT_SECRET fehlen auf dem Server.')
    }
    if (!takeState(url.searchParams.get('state'))) {
      return githubPage(res, 400, 'State ungueltig',
        'Der OAuth-State ist unbekannt, verbraucht oder abgelaufen. Starte die Verbindung neu.')
    }
    try {
      const token = await exchangeCode({
        code: url.searchParams.get('code'),
        clientId: cfg.clientId,
        clientSecret: cfg.clientSecret,
        redirectUri: cfg.redirectUri,
      })
      const user = await whoami({ token: token.token })
      saveConnection({ login: user.login || 'github', token: token.token, scopes: token.scopes })
      return githubPage(res, 200, 'Verbunden',
        `GitHub-Konto ${user.login} ist verbunden. Dieses Fenster kann geschlossen werden.`)
    } catch (error) {
      return githubPage(res, statusFor(error), 'Verbindung fehlgeschlagen', String(error?.message || error))
    }
  }

  if (route === '/api/github/logout' && req.method === 'POST') {
    dropConnection()
    json(res, 200, { connected: false })
    return true
  }

  if (route === '/api/github/repos' && req.method === 'GET') {
    const token = connectionToken()
    if (!token) throw Object.assign(new Error('GitHub ist nicht verbunden'), { code: 'github_unauthorized' })
    const { repos: available, truncated } = await githubListRepos({ token })
    const linked = new Set(connectedRepos().map((repo) => repo.fullName))
    json(res, 200, {
      repos: available.map((repo) => ({ ...repo, connected: linked.has(repo.fullName) })),
      truncated,
    })
    return true
  }

  if (route === '/api/github/repos/connect' && req.method === 'POST') {
    const body = await bodyOf(req)
    const repo = await connectRepo(body.fullName)
    json(res, 200, { repo, repos: connectedRepos() })
    return true
  }

  const githubWorktrees = route.match(/^\/api\/github\/repos\/([^/]+)\/worktrees$/)
  if (githubWorktrees) {
    const id = decodeURIComponent(githubWorktrees[1])
    if (req.method === 'GET') {
      json(res, 200, { worktrees: await listWorktrees(id) })
      return true
    }
    if (req.method === 'POST') {
      const body = await bodyOf(req)
      const worktree = await addWorktree(id, body.branch, { create: body.create !== false })
      json(res, 200, { worktree, worktrees: await listWorktrees(id) })
      return true
    }
    if (req.method === 'DELETE') {
      const target = url.searchParams.get('path') || ''
      json(res, 200, await removeWorktree(id, target))
      return true
    }
  }

  const githubRepo = route.match(/^\/api\/github\/repos\/([^/]+)$/)
  if (githubRepo && req.method === 'DELETE') {
    const repo = repoById(decodeURIComponent(githubRepo[1]))
    // Erst die Dateien, dann die Zeile: schlaegt das Loeschen fehl, bleibt das
    // Repo sichtbar, statt als "weg" zu gelten und Dateien zu hinterlassen.
    // Entfernen der Dateien ist eine eigene Entscheidung, kein Nebeneffekt
    // von "Verbindung loesen".
    if (url.searchParams.get('remove') === '1') await removeRepoFiles(repo)
    removeRepo(repo.id)
    json(res, 200, { removed: repo.id, repos: connectedRepos() })
    return true
  }

  return false
}
