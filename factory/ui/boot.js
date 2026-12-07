// Startsequenz und globale Bedienung: Filter, Pause, Tastatur, Dock-Hoehe,
// Uhr und das Polling. Der Zustand (view, letzte Event-ID) bleibt in app.js und
// wird als Getter/Setter hereingereicht.
import { $, esc, api } from '/ui/core.js'
import { clock } from '/ui/format.js'
import { closeRelease } from '/ui/release.js'
import { closeJobTable } from '/ui/jobtable.js'
import { createEventsClient } from '/ui/events-client.js'

// Tastatur-Regel als reine Funktion: der Test kann echte Ereignis-Objekte
// uebergeben, ohne Browser. `true` heisst: die Taste wurde verarbeitet.
// Ctrl/⌘/Alt gehoeren dem Browser; vorher hat Ctrl+R die Seite neu geladen
// UND die App aktualisiert — das war kein Feature, das war ein Doppelklick.
export function handleGlobalKey(e, actions = {}) {
  if (!e || typeof e.key !== 'string') return false
  if (e.ctrlKey || e.metaKey || e.altKey) return false
  const target = e.target || null
  const inField = Boolean(target && (
    target.matches?.('input, textarea, select') ||
    target.isContentEditable === true ||
    target.closest?.('[role="textbox"], [contenteditable="true"], [contenteditable=""]')
  ))
  if (inField) {
    // Ein offenes Freigabefenster schliesst auch aus dem Commit-Feld.
    if (e.key === 'Escape' && !actions.closeRelease?.() && !actions.closeJobTable?.()) target.blur?.()
    return true
  }
  if (e.key === 'Enter' && target?.dataset?.job) { actions.openJob?.(target.dataset.job); return true }
  if ((e.key === 'Enter' || e.key === ' ') && target?.dataset?.thread) {
    e.preventDefault?.()
    actions.openThread?.(target.dataset.thread)
    return true
  }
  switch (e.key) {
    case '/': e.preventDefault?.(); actions.focusTask?.(); return true
    case 'Escape':
      actions.closeDrawer?.()
      actions.closeRelease?.()
      actions.closeJobTable?.()
      return true
    case 'r': actions.refresh?.(); return true
    case 'p': actions.togglePause?.(); return true
    case '1': case '2': case '3': case '4': case '5': {
      const section = { 1: 'p-net', 2: 'p-ledger', 3: 'p-board', 4: 'p-trace', 5: 'p-routes' }[e.key]
      e.preventDefault?.()
      actions.jumpToSection?.(section)
      return true
    }
    case '6': actions.togglePerf?.(); return true
    default: return false
  }
}

// Ein Sprung, der den Fokus wirklich setzt. Vorher nur `scrollIntoView`:
// Tastatur- und Screenreader-Fokus blieben im Header, waehrend die Seite
// weiter unten stand. `tabindex="-1"` steht in `index.html` an den Sektionen.
export function jumpToSection(id) {
  const el = $(id)
  if (!el) return false
  if (typeof el.focus === 'function') {
    try { el.focus({ preventScroll: true }) } catch { el.focus() }
  }
  el.scrollIntoView?.({ block: 'start' })
  return true
}

export function createBoot({
  view, refresh, refreshTrace, addEvent, openJob, openThread, closeDrawer, setLastEventId, scheduler = null,
}) {
  let dockHeightSeen = 0
  let refreshDebounce = null
  const eventsClient = createEventsClient({
    api,
    onEvent: (ev) => {
      if (!Array.isArray(view.recentEvents)) view.recentEvents = []
      if (!view.recentEvents.some((item) => item.id === ev.id)) {
        view.recentEvents.push(ev)
        if (view.recentEvents.length > 260) view.recentEvents.shift()
      }
      setLastEventId?.(ev.id)
      if (view.paused) {
        if (!Array.isArray(view.pausedEvents)) view.pausedEvents = []
        view.pausedEvents.push(ev)
        if (view.pausedEvents.length > 260) view.pausedEvents.shift()
      } else {
        addEvent(ev, true)
        if (refreshDebounce === null && (typeof document === 'undefined' || document.visibilityState !== 'hidden')) {
          refreshDebounce = setTimeout(() => {
            refreshDebounce = null
            if (!view.paused) refresh()
          }, 250)
        }
      }
    },
    onConnectionChange: (conn) => {
      view.eventConnection = conn
      const indicator = $('event-connection')
      if (!indicator) return
      const labels = { live: 'Live', stale: 'Veraltet', reconnecting: 'Verbinde…', offline: 'Offline' }
      indicator.dataset.state = conn.state
      indicator.textContent = labels[conn.state] || conn.state
      indicator.title = conn.error ? labels[conn.state] + ': ' + conn.error : labels[conn.state]
    },
  })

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
      if (view.paused) scheduler?.pause()
      else scheduler?.resume()
      $('pause').classList.toggle('on', view.paused)
      $('pause').textContent = view.paused ? 'läuft weiter' : 'pausieren'
      if (!view.paused && Array.isArray(view.pausedEvents) && view.pausedEvents.length) {
        for (const ev of view.pausedEvents) addEvent(ev, true)
        view.pausedEvents = []
        refresh()
      }
    })

    $('drawer-close').addEventListener('click', closeDrawer)

    document.addEventListener('keydown', (e) => handleGlobalKey(e, {
      focusTask: () => $('task').focus(),
      refresh,
      togglePause: () => $('pause').click(),
      jumpToSection,
      togglePerf: () => {
        const panel = $('p-perf')
        if (!panel) return
        panel.hidden = !panel.hidden
        // Synchron anstossen, damit die Werkbank nicht auf den naechsten
        // Sekundentakt wartet; der Observer bleibt der Fallback.
        if (!panel.hidden && typeof CustomEvent === 'function') {
          document.dispatchEvent(new CustomEvent('werkbank:open'))
        }
      },
      closeDrawer,
      closeRelease,
      closeJobTable,
      openJob,
      openThread,
    }))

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

    void eventsClient.start()
    setInterval(() => { $('clock').textContent = clock() }, 1000)
    $('clock').textContent = clock()
    refresh()
    // Polling bleibt der Rückfall, ruht aber bei einem versteckten Tab vollständig.
    setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') refresh()
    }, 1000)
    // SSE bleibt primaer. Nur bei nicht-live Verbindung wird alle 5 Sekunden
    // ueber den persistierten Trace nachgezogen.
    setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        if (eventsClient.getState().state !== 'live') {
          eventsClient.recoverSince(eventsClient.getLastEventId()).catch(() => {})
        }
      }
    }, 5000)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          scheduler?.pause()
          return
        }
        if (!view.paused) scheduler?.resume()
        refresh()
        eventsClient.recoverSince(eventsClient.getLastEventId()).catch(() => {})
      })
    }
  }

  return { wire, syncDockHeight, stop: eventsClient.stop }
}
