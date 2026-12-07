// Release-Fenster: Diff ansehen, Ton/Mode stellen, genau eine Freigabe klicken.
// Die Git-Ausfuehrung bleibt serverseitig; hier wird nur der explizite Request
// mit den ausgewaehlten Aktionen abgeschickt.
import { $, api, esc, toast, showError } from '/ui/core.js'
import { releaseStateLabel } from '/ui/release-domain.js'

let current = null
let config = null
let seen = new Set()
// Was der Nutzer zuletzt geschlossen hat. Ein Apply-Antwortkoerper ohne
// `updatedAt` oder ein unveraenderter Stand darf das Overlay nicht wieder
// aufreissen; nur ein wirklich neuer Zyklus (anderer Zustand) tut das.
let dismissed = null
let busy = false

function setStatus(message = '', bad = false) {
  const el = $('release-status')
  if (!el) return
  el.textContent = message
  el.classList.toggle('bad', Boolean(bad))
}

function renderActions() {
  const box = $('release-actions')
  if (!box || !current) return
  const canPr = current.branch && current.base && current.branch !== current.base
  if (current.state === 'ready') {
    box.innerHTML = '<button class="primary" data-rel-action="push">Push</button>' +
      '<button data-rel-action="pr"' + (canPr ? '' : ' disabled title="Arbeitsbranch fehlt: PR braucht einen Branch ungleich ' + esc(current.base || 'main') + '"') + '>Push + PR</button>' +
      '<button data-rel-action="merge"' + (canPr ? '' : ' disabled') + '>Push + PR + Merge</button>'
  } else if (current.state === 'awaiting_pr') {
    box.innerHTML = '<button class="primary" data-rel-action="pr">PR erstellen · abschließen</button>' +
      '<button data-rel-action="merge">PR + Merge</button>'
  } else if (current.state === 'complete') {
    box.innerHTML = '<button data-rel-action="close">schließen</button>'
  } else if (current.state === 'blocked' || current.state === 'failed') {
    box.innerHTML = '<button class="primary" data-rel-action="refresh">Stand neu einlesen</button>' +
      '<button data-rel-action="retry">Erneut versuchen</button>' +
      '<button data-rel-action="close">schließen</button>'
  } else {
    box.innerHTML = '<button data-rel-action="close">schließen</button>'
  }
}

function render() {
  if (!current) return
  $('release-title').textContent = 'Freigabe · ' + releaseStateLabel(current.state)
  $('release-meta').textContent = [
    current.scopeType + ':' + current.scopeId,
    current.sessionId ? 'session ' + current.sessionId : '',
    current.mode === 'autonomous' ? 'autonom' : 'manuell',
    current.branch ? 'branch ' + current.branch : '',
    current.remote ? 'remote ' + current.remote : '',
    current.jobCount + ' Schritte',
    current.fileCount + ' Dateien',
  ].filter(Boolean).join(' · ')
  $('release-evidence').textContent = current.evidence || 'Keine Destill-Evidenz.'
  $('release-diffstat').textContent = (current.diffStat || 'Keine Diffstatistik') +
    (current.diffTruncated ? ' · Diff gekuerzt: Commit blockiert, bitte Aenderungen aufteilen' : '') +
    (current.error ? ' · ' + current.error : '')
  $('release-diff').textContent = current.diff || '(kein Diff — Arbeitsbaum sauber oder bereits gepusht)'
  $('release-tone').value = current.tone || 'sachlich'
  $('release-commit').value = current.commitMessage || current.evidence || ''
  setStatus(current.state === 'blocked' || current.state === 'failed' ? current.error || 'Release blockiert' : '', current.state === 'blocked' || current.state === 'failed')
  renderActions()
}

let returnFocus = null

function open({ moveFocus = false, returnTo = null } = {}) {
  const modal = $('release-modal')
  const wasOpen = !!(modal && modal.classList && modal.classList.contains('open'))
  dismissed = null
  // Der Rueckweg wird nur beim Uebergang zu -> auf festgehalten, nicht bei
  // jedem Statuswechsel: sonst zeigt er spaeter mitten in das offene Fenster.
  if (!wasOpen) {
    const trigger = returnTo || document.activeElement
    returnFocus = trigger && trigger !== document.body && typeof trigger.focus === 'function' ? trigger : null
  }
  modal.classList.add('open')
  modal.setAttribute('aria-hidden', 'false')
  // Nur ein bewusst geoeffnetes Fenster darf den Fokus ziehen. Eine automatisch
  // erscheinende Freigabe reisst sonst die laufende Eingabe im Composer ab.
  if (moveFocus) {
    const closer = $('release-close')
    if (closer && typeof closer.focus === 'function') closer.focus()
  }
}

// Schliesst das Fenster und gibt den Fokus zurueck. Liefert false, wenn es
// bereits zu war — der Escape-Handler blurrt dann das Feld wie gewohnt.
function close() {
  const modal = $('release-modal')
  if (!modal || !modal.classList || !modal.classList.contains('open')) return false
  modal.classList.remove('open')
  dismissed = current ? { id: current.id, state: current.state } : null
  // Fokus zurueck, bevor das Fenster aria-hidden wird: sonst steht er in einem
  // versteckten Dialog und die Tastatur laeuft ins Leere.
  const reachable = returnFocus && returnFocus !== document.body &&
    (typeof document.contains !== 'function' || document.contains(returnFocus))
  const back = reachable ? returnFocus : $('release-open')
  returnFocus = null
  if (back && typeof back.focus === 'function') back.focus()
  else if (document.activeElement && typeof document.activeElement.blur === 'function') document.activeElement.blur()
  modal.setAttribute('aria-hidden', 'true')
  return true
}

// Escape schliesst auch die Freigabe, nicht nur die Akte.
export function closeRelease() { return close() }

// Ein Status ohne naechsten Schritt ist eine Diagnose. Dieselbe Regel wie im
// Toast: Ursache, dann die Aktion, die den Zustand aendert.
const failText = (error, prefix = '') =>
  (prefix ? prefix + ': ' : '') + (error?.message || 'Fehler') +
  (error?.nextAction ? ' — ' + error.nextAction : '')

async function loadConfig() {
  if (config) return config
  try {
    config = await api('/api/releases/config')
    $('release-mode').value = config.mode || 'manual'
  } catch (error) {
    // Nicht stillschweigend "manual" annehmen: ein nicht gelesener Modus ist
    // unbekannt, nicht manuell. Der Drawer bleibt bedienbar, sagt aber warum.
    config = { mode: '' }
    const select = $('release-mode')
    if (select) {
      select.innerHTML = '<option value="">Modus unbekannt (nicht lesbar)</option>'
      select.value = ''
    }
    setStatus(failText(error, 'Release-Konfiguration nicht lesbar'), true)
  }
  return config
}

async function openRelease(id, { moveFocus = false, returnTo = null } = {}) {
  // Vor dem ersten await festhalten: Queue-Rendern ersetzt den geklickten Knopf.
  const trigger = returnTo || document.activeElement
  try {
    current = await api('/api/releases/' + encodeURIComponent(id))
    await loadConfig()
    await renderQueue()
    render()
    open({ moveFocus, returnTo: trigger })
  } catch (error) {
    showError(error, 'Release')
  }
}

async function renderQueue() {
  const box = $('release-queue')
  if (!box) return
  try {
    const data = await api('/api/releases?limit=20')
    const rows = (data.releases || []).filter((row) => ['ready', 'awaiting_pr', 'blocked', 'failed'].includes(row.state))
    box.innerHTML = rows.map((row) =>
      '<button type="button" data-release-id="' + esc(row.id) + '"' + (current?.id === row.id ? ' class="active"' : '') + '>' +
      esc((row.scopeType || '?') + ' · ' + releaseStateLabel(row.state) + ' · ' + (row.evidence || row.id).slice(0, 52)) +
      '</button>'
    ).join('')
  } catch (error) {
    // Eine leere Liste ist eine Aussage ("nichts offen"). Ein 403/500 darf
    // nicht genauso aussehen — sonst wartet der Nutzer auf eine Freigabe,
    // die gerade nicht gelesen werden kann. Der naechste Poll ueberschreibt.
    box.innerHTML = '<div class="meta">Freigaben nicht lesbar — Stand unbekannt (' + esc(error.message) + '). Neuer Versuch beim naechsten Poll.</div>'
  }
}

async function openLatestRelease() {
  try {
    const data = await api('/api/releases?limit=20')
    const row = (data.releases || []).find((entry) => ['ready', 'awaiting_pr', 'blocked', 'failed'].includes(entry.state))
    if (!row) { toast('Keine offene Freigabe.'); return }
    await openRelease(row.id, { moveFocus: true, returnTo: $('release-open') })
  } catch (error) { showError(error, 'Freigaben') }
}

export async function syncRelease(summary) {
  if (!summary?.id) return
  if (!seen.has(summary.id)) {
    seen.add(summary.id)
    if (['ready', 'awaiting_pr', 'blocked', 'failed'].includes(summary.state)) await openRelease(summary.id)
    return
  }
  // Der erste Status kann "running" gewesen sein; dann gibt es noch kein
  // current. Ein spaeterer ready/awaiting-Status muss trotzdem oeffnen.
  if (!current && ['ready', 'awaiting_pr', 'blocked', 'failed'].includes(summary.state)) {
    await openRelease(summary.id)
    return
  }
  if (current?.id === summary.id && summary.updatedAt !== current.updatedAt) {
    try {
      current = await api('/api/releases/' + encodeURIComponent(summary.id))
      await renderQueue()
      render()
      // Ein neuer Zyklus kann dieselbe Release-ID aktualisieren; dann muss das
      // Fenster auch nach einem frueheren Schliessen wieder aufgehen. Ein
      // geschlossener, unveraenderter Zustand bleibt aber zu: sonst blockiert
      // das Overlay die ganze Oberflaeche im Sekundentakt.
      const openable = ['ready', 'awaiting_pr', 'blocked', 'failed'].includes(current.state)
      if (openable && !(dismissed?.id === current.id && dismissed.state === current.state)) open()
    } catch (error) {
      setStatus(failText(error, 'Freigabe-Status nicht lesbar'), true)
    }
  }
}

$('release-close').addEventListener('click', close)
$('release-open').addEventListener('click', openLatestRelease)
$('release-queue').addEventListener('click', (event) => {
  const button = event.target.closest('[data-release-id]')
  if (button) void openRelease(button.dataset.releaseId, { moveFocus: true, returnTo: button })
})
$('release-modal').addEventListener('click', (event) => {
  if (event.target === $('release-modal')) close()
})

$('release-mode').addEventListener('change', async (event) => {
  try {
    config = await api('/api/releases/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: event.target.value }),
    })
    toast('Release-Modus: ' + config.mode)
  } catch (error) { showError(error, 'Modus') }
})

$('release-tone').addEventListener('change', async (event) => {
  if (!current) return
  try {
    current = await api('/api/releases/' + encodeURIComponent(current.id) + '/tone', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tone: event.target.value }),
    })
    config = await api('/api/releases/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tone: event.target.value }),
    }).catch(() => config)
    render()
    toast('Destill-Ton: ' + event.target.value)
  } catch (error) { showError(error, 'Ton') }
})

$('release-actions').addEventListener('click', async (event) => {
  const button = event.target.closest('[data-rel-action]')
  if (!button || busy || !current) return
  if (button.dataset.relAction === 'close') { close(); return }
  const action = button.dataset.relAction
  if (action === 'refresh') {
    busy = true
    button.disabled = true
    try {
      current = await api('/api/releases/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scopeType: current.scopeType, scopeId: current.scopeId }),
      })
      await renderQueue()
      render()
      toast('Aktueller Stand neu eingelesen — Diff pruefen')
    } catch (error) { setStatus(failText(error), true) }
    finally { busy = false; if (current) renderActions() }
    return
  }
  const pushed = (current.operations || []).some((entry) => entry.action === 'push' && entry.status === 'ok')
  const actions = action === 'retry'
    ? (current.prUrl ? ['merge'] : pushed ? ['pr'] : ['commit', 'push'])
    : action === 'push'
    ? ['commit', 'push']
    : action === 'pr'
      ? (current.state === 'awaiting_pr' ? ['pr'] : ['commit', 'push', 'pr'])
      : (current.state === 'awaiting_pr' ? ['pr', 'merge'] : ['commit', 'push', 'pr', 'merge'])
  busy = true
  button.disabled = true
  setStatus('Git-Operationen laufen …')
  try {
    current = await api('/api/releases/' + encodeURIComponent(current.id) + '/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actions,
        commitMessage: $('release-commit').value.trim() || undefined,
      }),
    })
    config = await api('/api/releases/config').catch(() => config)
    render()
    if (current.state === 'complete') {
      toast('Release abgeschlossen · Destill/Self-Improvement laufen im Hintergrund')
      setTimeout(close, 700)
    } else if (current.state === 'awaiting_pr') {
      setStatus('Push erledigt. Der PR-Button ist die letzte menschliche Freigabe.')
    } else {
      setStatus('Release-Status: ' + releaseStateLabel(current.state), true)
    }
  } catch (error) {
    setStatus(failText(error), true)
  } finally {
    busy = false
    if (current) renderActions()
  }
})