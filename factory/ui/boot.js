// Startsequenz und globale Bedienung: Filter, Pause, Tastatur, Dock-Hoehe,
// Uhr und das Polling. Der Zustand (view, letzte Event-ID) bleibt in app.js und
// wird als Getter/Setter hereingereicht.
import { $, esc, api } from '/ui/core.js'
import { clock } from '/ui/format.js'
import { closeRelease } from '/ui/release.js'
import { closeJobTable } from '/ui/jobtable.js'

export function createBoot({
  view, refresh, refreshTrace, addEvent, openJob, openThread, closeDrawer, setLastEventId,
}) {
  let dockHeightSeen = 0

  // Die Dock-Hoehe ist nicht konstant: sie haengt an der Breite (der Composer
  // bricht um) und am aufgeklappten „mehr". Toast und Drawer-Padding lesen
  // --dock-h, also wird sie gemessen statt geraten.
  function syncDockHeight() {
    const dock = document.querySelector('.dock')
    const root = document.documentElement
    if (!dock || !root || !root.style || !root.style.setProperty) return
    const rect = dock.getBoundingClientRect ? dock.getBoundingClientRect() : null
    const h = Math.round(Number(dock.offsetHeight) || (rect ? Number(rect.height) : 0) || 0)
    if (!h || h === dockHeightSeen) return
    dockHeightSeen = h
    root.style.setProperty('--dock-h', h + 'px')
  }

  function wire() {
    $('filters').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-f]')
      if (!chip) return
      view.filter = chip.dataset.f
      document.querySelectorAll('#filters .chip').forEach((c) => c.classList.toggle('on', c === chip))
      $('events').innerHTML = ''
      api('/api/trace?limit=120').then((d) => d.events.forEach((ev) => addEvent(ev, false))).catch((error) => {
        // Ein leerer Strom ist nicht dasselbe wie ein nicht gelesener. Ohne diese
        // Zeile sieht ein 403/500 im Trace wie "nichts passiert" aus.
        $('events').innerHTML = '<div class="row"><span class="meta">Trace nicht lesbar: ' + esc(error.message) + '</span></div>'
      })
    })

    $('pause').addEventListener('click', () => {
      view.paused = !view.paused
      $('pause').classList.toggle('on', view.paused)
      $('pause').textContent = view.paused ? 'läuft weiter' : 'pausieren'
    })

    $('drawer-close').addEventListener('click', closeDrawer)

    document.addEventListener('keydown', (e) => {
      if (e.target.matches('input, textarea, select')) {
        // Ein offenes Freigabefenster schliesst auch aus dem Commit-Feld.
        if (e.key === 'Escape' && !closeRelease() && !closeJobTable()) e.target.blur()
        return
      }
      if (e.key === 'Enter' && e.target.dataset?.job) { openJob(e.target.dataset.job); return }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.thread) {
        e.preventDefault()
        openThread(e.target.dataset.thread)
        return
      }
      if (e.key === '/') { e.preventDefault(); $('task').focus() }
      if (e.key === 'Escape') { closeDrawer(); closeRelease(); closeJobTable() }
      if (e.key === 'r') refresh()
      if (e.key === 'p') $('pause').click()
      if (e.key === '1') $('p-net').scrollIntoView({ block: 'start' })
      if (e.key === '2') $('p-ledger').scrollIntoView({ block: 'start' })
      if (e.key === '3') $('p-board').scrollIntoView({ block: 'start' })
      if (e.key === '4') $('p-trace').scrollIntoView({ block: 'start' })
      if (e.key === '5') $('p-routes').scrollIntoView({ block: 'start' })
      if (e.key === '6') { const panel = $('p-perf'); if (panel) panel.hidden = !panel.hidden }
    })

    syncDockHeight()
    // Der DOM-Shim der UI-Tests kennt weder window noch ResizeObserver; im Browser
    // melden beide, wenn der Composer die Dock-Hoehe veraendert.
    if (typeof addEventListener === 'function') addEventListener('resize', syncDockHeight)
    if (typeof ResizeObserver === 'function') {
      const dockBox = document.querySelector('.dock')
      if (dockBox) new ResizeObserver(syncDockHeight).observe(dockBox)
    }

    // Mobil zeigt der Composer zuerst nur Auftrag und Einreihen. Der Rest klappt
    // auf Wunsch auf; auf Desktop ist der Schalter unsichtbar und der Block offen.
    $('composer-more').addEventListener('click', () => {
      const open = $('jobform').classList.toggle('expanded')
      document.querySelector('.composer').classList.toggle('expanded')
      $('composer-more').setAttribute('aria-expanded', open ? 'true' : 'false')
      $('composer-more').textContent = open ? 'weniger' : 'mehr'
      syncDockHeight()
    })

    api('/api/trace?limit=120').then((d) => {
      const events = d.events || []
      events.forEach((ev) => addEvent(ev, false))
      setLastEventId(Math.max(0, ...events.map((ev) => Number(ev.id) || 0)))
    }).catch(() => {})
    setInterval(() => { $('clock').textContent = clock() }, 1000)
    $('clock').textContent = clock()
    refresh()
    // Polling bleibt der Rückfall, ruht aber bei einem versteckten Tab vollständig.
    setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') refresh()
    }, 1000)
    setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') refreshTrace()
    }, 1000)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          refresh()
          refreshTrace()
        }
      })
    }
  }

  return { wire, syncDockHeight }
}
