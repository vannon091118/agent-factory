// GitHub-Konnektor im Konfigurations-Drawer: OAuth starten, Repositories
// verbinden und daraus Worktrees anlegen. Die Oberflaeche kennt nur Routen und
// Namen; Tokens bleiben serverseitig.
import { $, esc, api, toast, showError } from './core.js'

const JSON_HEADERS = { 'Content-Type': 'application/json' }

export function githubSection() {
  return '<h2>GitHub</h2>' +
    '<div class="cfgbox" data-section="github">' +
      '<div class="cfgrow"><span class="meta" id="gh-status">Status wird geladen …</span></div>' +
      '<div class="cfgrow">' +
        '<button class="primary" id="gh-connect">GitHub verbinden</button>' +
        '<button id="gh-refresh">aktualisieren</button>' +
        '<button class="ghost" id="gh-logout">trennen</button>' +
      '</div>' +
      '<p class="meta">OAuth ueber diese Daemon-Instanz. Klone und Worktrees liegen unter dem ' +
        'Datenverzeichnis, nie im Projekt.</p>' +
      '<div id="gh-repos"></div>' +
      '<div id="gh-available"></div>' +
    '</div>'
}

function repoRow(repo) {
  return '<div class="hist-row gh-repo" data-id="' + esc(repo.id) + '">' +
    '<b>' + esc(repo.fullName) + '</b>' +
    '<span class="meta">' + esc(repo.defaultBranch) + ' · verbunden</span>' +
    '<div class="cfgrow">' +
      '<input class="gh-branch" placeholder="Branch fuer Worktree" autocomplete="off">' +
      '<button class="gh-add">Worktree</button>' +
      '<button class="gh-list">anzeigen</button>' +
    '</div>' +
    '<div class="meta gh-wt"></div>' +
  '</div>'
}

function worktreeLine(worktree) {
  const label = worktree.primary ? ' (Haupt-Klon)' : worktree.managed ? '' : ' (extern)'
  const branch = worktree.branch || (worktree.detached ? 'detached' : '?')
  return '<div class="gh-wt-row">' + esc(branch) + label + ' · ' + esc(worktree.path) +
    (worktree.managed && !worktree.primary
      ? ' <button class="ghost gh-remove" data-path="' + esc(worktree.path) + '">entfernen</button>'
      : '') + '</div>'
}

function paintWorktrees(container, worktrees) {
  if (!container) return
  container.innerHTML = (worktrees || []).map(worktreeLine).join('') ||
    '<span class="meta">Keine Worktrees.</span>'
}

function paintStatus(status) {
  const line = $('gh-status')
  if (!line) return
  line.textContent = !status.configured
    ? 'OAuth nicht konfiguriert: GITHUB_CLIENT_ID und GITHUB_CLIENT_SECRET fehlen'
    : status.connected ? 'verbunden als ' + status.login : 'nicht verbunden'
  // Ohne Client-ID/Secret waere der Klick ein leeres Popup plus Fehlertext.
  // Der Zustand steht schon in der Statuszeile; der Knopf ist dann tot.
  $('gh-connect').disabled = status.connected || !status.configured
  $('gh-logout').disabled = !status.connected
  $('gh-refresh').disabled = !status.configured && !status.connected
  $('gh-repos').innerHTML = (status.repos || []).map(repoRow).join('') ||
    '<p class="meta">Kein Repository verbunden.</p>'
}

async function refresh() {
  try {
    const status = await api('/api/github/status')
    paintStatus(status)
  } catch (error) {
    showError(error, 'GitHub-Status')
  }
}

async function loadAvailable() {
  const box = $('gh-available')
  if (!box) return
  box.innerHTML = '<p class="meta">Repositories werden geladen …</p>'
  try {
    const data = await api('/api/github/repos')
    box.innerHTML = (data.repos || []).map((repo) =>
      '<div class="hist-row"><b>' + esc(repo.fullName) + '</b>' +
      '<span class="meta">' + (repo.private ? 'privat' : 'oeffentlich') + ' · ' + esc(repo.defaultBranch) + '</span>' +
      (repo.connected
        ? '<span class="meta">verbunden</span>'
        : '<button class="gh-connect-repo" data-name="' + esc(repo.fullName) + '">verbinden</button>') +
      '</div>').join('') || '<p class="meta">Keine Repositories sichtbar.</p>'
    if (data.truncated) box.innerHTML += '<p class="meta">Liste bei 500 Repositories gekappt.</p>'
  } catch (error) {
    box.innerHTML = ''
    showError(error, 'Repository-Liste')
  }
}

export async function wireGithub() {
  const repos = $('gh-repos')
  const available = $('gh-available')
  if (!repos || !available) return

  $('gh-connect').addEventListener('click', async () => {
    // Das Fenster synchron oeffnen: nach einem await blockt Chromium den
    // Popup und der Button waere tot. Die URL wird nachgereicht.
    const popup = window.open('', '_blank', 'width=520,height=720')
    try {
      const data = await api('/api/github/oauth/start', { method: 'POST', headers: JSON_HEADERS, body: '{}' })
      if (popup) popup.location = data.url
      toast('GitHub-Fenster geoeffnet; danach „aktualisieren“ druecken')
    } catch (error) {
      if (popup) popup.close()
      showError(error, 'GitHub verbinden')
    }
  })
  $('gh-refresh').addEventListener('click', async () => {
    await refresh()
    await loadAvailable()
  })
  $('gh-logout').addEventListener('click', async () => {
    try {
      await api('/api/github/logout', { method: 'POST', headers: JSON_HEADERS, body: '{}' })
      $('gh-available').innerHTML = ''
      await refresh()
      toast('GitHub getrennt')
    } catch (error) {
      showError(error, 'GitHub trennen')
    }
  })

  repos.addEventListener('click', async (event) => {
    const row = event.target.closest('.gh-repo')
    if (!row) return
    const id = row.dataset.id
    try {
      if (event.target.closest('.gh-add')) {
        const branch = row.querySelector('.gh-branch')?.value.trim() || ''
        const data = await api('/api/github/repos/' + encodeURIComponent(id) + '/worktrees',
          { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ branch }) })
        paintWorktrees(row.querySelector('.gh-wt'), data.worktrees)
        toast('Worktree: ' + data.worktree.branch)
      } else if (event.target.closest('.gh-list')) {
        const data = await api('/api/github/repos/' + encodeURIComponent(id) + '/worktrees')
        paintWorktrees(row.querySelector('.gh-wt'), data.worktrees)
      } else if (event.target.closest('.gh-remove')) {
        const target = event.target.closest('.gh-remove').dataset.path
        await api('/api/github/repos/' + encodeURIComponent(id) + '/worktrees?path=' + encodeURIComponent(target),
          { method: 'DELETE' })
        const data = await api('/api/github/repos/' + encodeURIComponent(id) + '/worktrees')
        paintWorktrees(row.querySelector('.gh-wt'), data.worktrees)
        toast('Worktree entfernt')
      }
    } catch (error) {
      showError(error, 'Worktree')
    }
  })

  available.addEventListener('click', async (event) => {
    const button = event.target.closest('.gh-connect-repo')
    if (!button) return
    try {
      await api('/api/github/repos/connect',
        { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ fullName: button.dataset.name }) })
      await refresh()
      await loadAvailable()
      toast('Repository verbunden: ' + button.dataset.name)
    } catch (error) {
      showError(error, 'Repository verbinden')
    }
  })

  await refresh()
}
