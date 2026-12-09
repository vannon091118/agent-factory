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
        '<button id="gh-import" title="Lokale gh-Anmeldung serverseitig übernehmen">Mit gh verbinden</button>' +
        '<button id="gh-refresh">aktualisieren</button>' +
        '<button class="ghost" id="gh-logout">trennen</button>' +
      '</div>' +
      '<p class="meta">OAuth über diese Daemon-Instanz. Klone und Worktrees liegen unter dem ' +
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
      '<input class="gh-branch" placeholder="Branch für Worktree" autocomplete="off">' +
      '<button class="gh-add">Worktree</button>' +
      '<button class="gh-list">anzeigen</button>' +
      '<button class="gh-sync">sync</button>' +
      '<button class="gh-overview-btn">Branches/PRs</button>' +
    '</div>' +
    '<label class="meta"><input type="checkbox" class="gh-trust"' + (repo.factoryTrusted ? ' checked' : '') + '> GitHub der Factory anvertrauen</label>' +
    '<div class="cfgrow">' +
      '<button class="gh-plan">QA-Plan</button>' +
      '<button class="gh-run">Pipeline starten</button>' +
    '</div>' +
    '<div class="meta gh-wt"></div>' +
    '<div class="gh-overview"></div>' +
    '<div class="gh-plan-out"></div>' +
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
  const ghReady = status.gh?.available === true
  line.textContent = status.connected
    ? 'verbunden als ' + status.login
    : status.configured
      ? 'nicht verbunden'
      : ghReady
        ? 'OAuth nicht konfiguriert; lokale gh-Anmeldung verfügbar'
        : 'nicht verbunden: OAuth fehlt und gh ist nicht angemeldet'
  $('gh-connect').disabled = status.connected || !status.configured
  $('gh-import').disabled = status.connected || !ghReady
  $('gh-logout').disabled = !status.connected
  $('gh-refresh').disabled = !status.configured && !status.connected && !ghReady
  $('gh-repos').innerHTML = (status.repos || []).map(repoRow).join('') ||
    '<p class="meta">Kein Repository verbunden.</p>'
}

function riskLabel(branch) {
  if (branch.isBase) return 'Basis'
  if (branch.deletedFiles > 0) return 'Datenlöschung'
  if (branch.conflict) return 'Konflikt'
  return branch.ahead > 0 ? 'bereit' : 'leer'
}

function paintPlan(container, run) {
  if (!container) return
  if (!run) {
    container.innerHTML = '<p class="meta">Kein QA-Plan.</p>'
    return
  }
  const labels = ['Lesen', 'Analyse', 'Rebase', 'Push+PR', 'Merge/Force/Löschen', 'Datenverlust unklar']
  const review = run.review && run.review.reason
    ? '<p class="meta">Modellprüfung: ' + esc(run.review.approved ? 'freigegeben' : 'nicht freigegeben') +
      ' · ' + esc(run.review.reason) + '</p>'
    : '<p class="meta">Modellprüfung steht aus.</p>'
  container.innerHTML = '<p class="meta">' + esc(run.state) + ' · Basis ' + esc(run.baseBranch) +
    ' · max ' + esc(run.maxParallel) + ' parallel</p>' + review +
    (run.branches || []).map((row) =>
      '<div class="hist-row">' +
        '<b>' + esc(row.branch) + '</b>' +
        '<span class="meta">' + esc(row.ahead) + ' ahead · ' + esc(row.changed_files) +
          ' Datei(en) · Stufe ' + esc(row.risk_level) + ' ' + esc(labels[Number(row.risk_level)] || '?') +
          ' · ' + esc(row.state) + (row.pr_number ? ' · PR #' + esc(row.pr_number) : '') + '</span>' +
      '</div>').join('')
}

function paintOverview(container, data) {
  if (!container) return
  if (!data || !Array.isArray(data.branches)) {
    container.innerHTML = '<p class="meta">Keine Branch-Daten.</p>'
    return
  }
  const pullLine = (pull) => pull
    ? '<a href="' + esc(pull.htmlUrl) + '" target="_blank" rel="noopener">PR #' + esc(pull.number) + '</a>'
    : '—'
  container.innerHTML =
    '<p class="meta">' + esc(data.fullName) + ' · Basis ' + esc(data.baseBranch) +
      ' · max ' + esc(data.maxParallel || 3) + ' parallel</p>' +
    '<div class="hist-row gh-branch-head"><b>Branch</b><span class="meta">ahead / behind · Dateien · Risiko · PR</span></div>' +
    data.branches.map((branch) =>
      '<div class="hist-row gh-branch-row">' +
        '<b>' + esc(branch.name) + (branch.worktree ? ' · Worktree' : '') + '</b>' +
        '<span class="meta">' + esc(branch.ahead) + ' / ' + esc(branch.behind) +
          ' · ' + esc(branch.changedFiles) + ' Datei(en)' +
          ' · ' + esc(riskLabel(branch)) + ' · ' + pullLine(branch.pull) + '</span>' +
        (branch.isBase ? '' : '<button class="gh-pr" data-branch="' + esc(branch.name) + '" data-base="' + esc(data.baseBranch) + '">PR</button>') +
      '</div>').join('') || '<p class="meta">Keine Branches.</p>'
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
  $('gh-import').addEventListener('click', async () => {
    try {
      const data = await api('/api/github/connect/gh', { method: 'POST', headers: JSON_HEADERS, body: '{}' })
      toast('gh verbunden als ' + (data.login || 'github'))
      await refresh()
      await loadAvailable()
    } catch (error) {
      showError(error, 'gh verbinden')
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

  repos.addEventListener('change', async (event) => {
    const box = event.target.closest('.gh-trust')
    if (!box) return
    const row = box.closest('.gh-repo')
    try {
      await api('/api/github/repos/' + encodeURIComponent(row.dataset.id) + '/trust', {
        method: 'POST', headers: JSON_HEADERS,
        body: JSON.stringify({ trusted: box.checked }),
      })
      toast(box.checked ? 'Git-QA vertraut diesem Repository' : 'Git-QA bleibt read-only')
    } catch (error) {
      box.checked = !box.checked
      showError(error, 'Git-QA-Vertrauen')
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
      } else if (event.target.closest('.gh-sync')) {
        await api('/api/github/repos/' + encodeURIComponent(id) + '/sync',
          { method: 'POST', headers: JSON_HEADERS, body: '{}' })
        const data = await api('/api/github/repos/' + encodeURIComponent(id) + '/overview')
        paintOverview(row.querySelector('.gh-overview'), data)
        toast('Branches synchronisiert')
      } else if (event.target.closest('.gh-overview-btn')) {
        const data = await api('/api/github/repos/' + encodeURIComponent(id) + '/overview')
        paintOverview(row.querySelector('.gh-overview'), data)
      } else if (event.target.closest('.gh-plan')) {
        const data = await api('/api/github/repos/' + encodeURIComponent(id) + '/integration/plan',
          { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ maxParallel: 3 }) })
        row.dataset.runId = data.run.id
        paintPlan(row.querySelector('.gh-plan-out'), data.run)
        toast('QA-Plan erstellt')
      } else if (event.target.closest('.gh-run')) {
        const runId = row.dataset.runId || ''
        if (!runId) { toast('Erst QA-Plan erstellen'); return }
        const checked = await api('/api/github/integration/' + encodeURIComponent(runId) + '/review', {
          method: 'POST', headers: JSON_HEADERS, body: '{}',
        })
        paintPlan(row.querySelector('.gh-plan-out'), checked.run)
        if (checked.run.state !== 'approved') {
          showError(new Error(checked.run.review?.reason || 'Modellprüfung nicht bestanden'), 'Git-QA-Prüfung')
          return
        }
        if (!window.confirm('Git-QA jetzt ausführen? Es werden nur neue Integrationsbranches gepusht, nie main geändert.')) return
        const data = await api('/api/github/integration/' + encodeURIComponent(runId) + '/start', {
          method: 'POST', headers: JSON_HEADERS, body: '{}',
        })
        paintPlan(row.querySelector('.gh-plan-out'), data.run)
        toast('Git-QA: ' + data.run.state)
      } else if (event.target.closest('.gh-pr')) {
        const button = event.target.closest('.gh-pr')
        const head = button.dataset.branch || ''
        const base = button.dataset.base || ''
        const title = window.prompt('PR-Titel für ' + head, 'Integration: ' + head)
        if (!title) return
        const data = await api('/api/github/repos/' + encodeURIComponent(id) + '/pulls', {
          method: 'POST', headers: JSON_HEADERS,
          body: JSON.stringify({ head, base, title, body: 'Erstellt aus der Factory-Branch-Übersicht.' }),
        })
        toast('PR #' + data.pull.number + ' erstellt')
        const overview = await api('/api/github/repos/' + encodeURIComponent(id) + '/overview')
        paintOverview(row.querySelector('.gh-overview'), overview)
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
