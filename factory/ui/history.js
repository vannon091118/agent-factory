// Drawer-Inhalt fuer den Ruhestand. Reine Praesentation ohne eigenen Zustand:
// die API liefert die Instanzen, die Navigation kommt als Rueckruf herein.
// Dadurch bleibt app.js der einzige Ort, der Drawer und Graph kennt, und diese
// Datei laesst sich ohne Zyklus testen.
import { $, api, esc, toast, showError } from '/ui/core.js'
import { fmtTime } from '/ui/format.js'

export async function openHistory({ openAgent } = {}) {
  try {
    const data = await api('/api/agents')
    // Nur wirklich pensionierte Instanzen. `idle` ist ein lebender Agent ohne
    // Job, kein Ruhestaendler — sonst behauptet der Drawer einen Austritt,
    // den es nie gab (retiredAt ist dann leer).
    const retired = (data.agents || []).filter((a) => a.state === 'retired')
    $('drawer-title').textContent = 'Ruhestand · ' + retired.length
    $('drawer-body').innerHTML = retired.length
      ? '<div class="hist">' + retired.map((a) =>
          '<div class="hist-row" data-retired="' + esc(a.id) + '" role="button" tabindex="0" style="cursor:pointer"><b>' + esc(a.role) + '</b><span>' + esc(a.owner) + '</span><span>' +
          fmtTime(a.createdAt) + ' – ' + fmtTime(a.retiredAt) + '</span><span>' + (a.jobs || 0) + ' jobs</span></div>').join('') + '</div>'
      : '<div class="meta">Noch kein Agent im Ruhestand.</div>'
    $('drawer').classList.add('open')
    $('drawer').setAttribute('aria-hidden', 'false')
    $('drawer-body').querySelectorAll('[data-retired]').forEach((row) => {
      row.addEventListener('click', () => openAgent(row.dataset.retired))
      row.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        openAgent(row.dataset.retired)
      })
    })
  } catch (error) {
    // Auch hier gilt der Fehlervertrag: Ursache und naechster Schritt, kein
    // nackter Text.
    showError(error, 'Historie')
  }
}
