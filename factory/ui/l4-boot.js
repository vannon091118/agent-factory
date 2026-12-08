// L4-Boot: die React-Buehne als Standard-Leitstand unter /. Sie benutzt denselben Store,
// dieselben Events und dieselbe /api wie der Vanilla-Leitstand; gezeichnet wird
// mit dem vorhandenen SVG-Renderer in die drei Ebenen der L4-Viewport-SVG.
import { $, api } from '/ui/core.js'
import { createStore, domainsForEvent } from '/ui/store.js'
import { createEventsClient } from '/ui/events-client.js'
import { createAnimationScheduler } from '/ui/scheduler.js'
import { renderGraph } from '/ui/graph.js'
import { createPerformanceGuard } from '/ui/l4-performance.js'

const store = createStore()
let perfGuard = null
perfGuard = createPerformanceGuard({
  onChange: (snap) => store.setQualityProfile?.(snap),
})
// Dieselbe Choreografie wie im Vanilla-Leitstand: L4 erbt die Event-Klassen,
// statt eine zweite Animationssprache zu erfinden.
const pulseDomClass = (node, className, durationMs = 600) => {
  if (!node?.classList) return
  node.classList.remove(className)
  void node.offsetWidth
  node.classList.add(className)
  setTimeout(() => node.classList.remove(className), durationMs)
}
const scheduler = createAnimationScheduler({
  onStep: (step) => {
    try {
      const targetId = String(step.agentId || step.targetKey || '')
      const nodes = Array.from(document.querySelectorAll('#graph [data-agent]'))
      const agentNode = targetId ? nodes.find((node) => node.getAttribute('data-agent') === targetId) : null
      const rows = Array.from(document.querySelectorAll('#events [data-event-id]'))
      const matching = (step.sourceEventIds || []).map((id) => rows.find((row) => row.dataset.eventId === String(id))).filter(Boolean)
      if (step.stepType === 'brief_flight') pulseDomClass(agentNode || document.querySelector('#graph'), agentNode ? 'scheduler-agent-flight' : 'scheduler-stage-pulse', step.durationMs)
      else if (step.stepType === 'agent_react') {
        const reaction = step.eventClass === 'job.failed' || step.eventClass === 'capability.denied' ? 'scheduler-agent-bad'
          : step.eventClass === 'routing.fallback' || step.eventClass === 'handoff.prepared' ? 'scheduler-agent-warn' : 'scheduler-agent-react'
        pulseDomClass(agentNode || document.querySelector('#graph'), agentNode ? reaction : 'scheduler-stage-pulse', step.durationMs)
      } else if (step.stepType === 'receipt_pip') pulseDomClass(matching[0] || document.querySelector('#m-pings'), matching.length ? 'scheduler-receipt-pip' : 'scheduler-counter-delta', step.durationMs)
      else if (step.stepType === 'counter_delta') {
        const metric = step.eventClass?.startsWith('message.') || step.eventClass === 'handoff.prepared' ? 'm-pings'
          : step.eventClass === 'job.accepted' || step.eventClass === 'job.delegated' ? 'm-queue' : 'm-running'
        pulseDomClass(document.querySelector('#' + metric), 'scheduler-counter-delta', step.durationMs)
      } else if (step.stepType === 'trace_highlight') {
        // Die Event-Zeile wird vom Store oft erst nach dem Step gerendert.
        // Ohne kurzen Nachlauf landet die Animation fuer stage.timing,
        // validation, capability.* und handoff.prepared im Nichts, obwohl
        // die Zeile Sekundenbruchteile spaeter im DOM steht.
        let attempts = 0
        const paintTrace = () => {
          const currentRows = Array.from(document.querySelectorAll('#events [data-event-id]'))
          const currentMatches = (step.sourceEventIds || [])
            .map((id) => currentRows.find((row) => row.dataset.eventId === String(id)))
            .filter(Boolean)
          if (!currentMatches.length && attempts++ < 4) {
            setTimeout(paintTrace, 120)
            return
          }
          for (const row of currentMatches) pulseDomClass(row, 'scheduler-trace-highlight', step.durationMs)
        }
        paintTrace()
      } else if (step.stepType === 'pulse') {
        pulseDomClass(document.querySelector('#graph'), 'scheduler-stage-pulse', step.durationMs)
      }
    } catch {}
  },
})
const recentEnough = (event) => {
  const t = Date.parse(event?.t || '')
  return !Number.isFinite(t) || Date.now() - t <= 15000
}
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
    // Replay ist Anzeige, keine neue Handlung — exakt dieselbe Regel wie im
    // Vanilla-Leitstand.
    if (!event.replay && recentEnough(event)) scheduler.enqueueEvent(event)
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
