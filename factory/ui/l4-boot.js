// L4-Boot: die React-Buehne als Standard-Leitstand unter /. Sie benutzt denselben Store,
// dieselben Events und dieselbe /api wie der Vanilla-Leitstand; gezeichnet wird
// mit dem vorhandenen SVG-Renderer in die drei Ebenen der L4-Viewport-SVG.
import { $, api } from '/ui/core.js'
import { createStore, domainsForEvent } from '/ui/store.js'
import { createEventsClient } from '/ui/events-client.js'
import { renderGraph } from '/ui/graph.js'
import { createPerformanceGuard } from '/ui/l4-performance.js'

const store = createStore()
let perfGuard = null
perfGuard = createPerformanceGuard({
  onChange: (snap) => store.setQualityProfile?.(snap),
})
const pendingDomains = new Set()
let debounceTimer = null

function scheduleDomainRefresh(domains) {
  if (store.getState().paused) return
  for (const domain of domains || []) if (domain) pendingDomains.add(domain)
  if (!pendingDomains.size || debounceTimer) return
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    const batch = [...pendingDomains]
    pendingDomains.clear()
    if (!batch.length) return
    void store.refreshDomains(batch).catch((error) => {
      console.warn('L4-Domain-Refresh fehlgeschlagen:', error?.message || error)
    })
  }, 160)
}

const eventsClient = createEventsClient({
  api,
  onEvent: (event) => {
    store.pushEvent(event, true)
    store.applyRuntimeEvent(event)
    scheduleDomainRefresh(domainsForEvent(event))
  },
  onGapRecovered: (recovered) => {
    if (!Array.isArray(recovered) || !recovered.length) return
    const domains = new Set()
    for (const event of recovered) {
      store.applyRuntimeEvent(event)
      for (const domain of domainsForEvent(event)) domains.add(domain)
    }
    scheduleDomainRefresh(domains.size ? [...domains] : ['status'])
  },
  onConnectionChange: (connection) => store.setConnection(connection),
})

// Der L4-Viewport ruft den Vanilla-Renderer in seine SVG-Ebenen. Alles, was an
// Studio/WebGL haengt, bleibt hier bewusst ein No-op: die L4-Seite hat ihre
// eigene Darstellung, und ein stiller Stub ist ehrlicher als ein halber Effekt.
const stageBridge = {
  renderGraph: (status, routing, board, view) => renderGraph(status, routing, board, view),
  resetGraphDiffCache: () => {},
  getLayerTelemetry: () => null,
  setPointerTarget: () => {},
  pauseScheduler: () => {},
  resumeScheduler: () => {},
  setPerfMode: (mode) => perfGuard?.setMode?.(mode),
  getPerfSnap: () => perfGuard?.snapshot?.() || { tier: 'full', fps: 60 },
  getStore: () => store,
}

async function boot() {
  const shell = $('app-shell')
  if (!shell) throw new Error('L4-Shell fehlt')
  const { mountL4App } = await import('/ui-dist/l4-app.js')
  mountL4App(shell, { store, stageBridge })
  perfGuard?.start?.()
  await store.refreshAll()
  eventsClient.start?.()
  setInterval(() => {
    if (store.getState().paused) return
    void store.refreshAll().catch((error) => {
      console.warn('L4-Refresh fehlgeschlagen:', error?.message || error)
    })
  }, 8000)
}

void boot().catch((error) => {
  console.error('L4-Boot fehlgeschlagen:', error)
  const shell = $('app-shell')
  if (shell) {
    shell.innerHTML = '<div class="l4-boot-error"><b>L4 konnte nicht starten.</b><span>'
      + String(error?.message || error).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))
      + '</span><span>Der Vanilla-Leitstand unter / bleibt unberührt.</span></div>'
  }
})
