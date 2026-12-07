function reducedMotionPreference() {
  if (typeof matchMedia !== 'function') return false
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Die Entscheidung als reine Funktion: dieselbe Tabelle gilt im Browser und
// im Test. `longTaskSpanMs` ist die Spanne der letzten Longtasks, nicht ihre
// Zahl allein — acht Aufgaben in einem einzigen Burst sind ein Schluckauf,
// acht ueber mehrere Sekunden sind anhaltende Last.
export function decideProfile({
  cores = 4,
  memory = 8,
  longTasks = 0,
  longTaskSpanMs = 0,
  hidden = false,
  motion = true,
} = {}) {
  let tier = cores <= 2 || memory <= 2 ? 'spar' : 'full'
  if (longTasks >= 12 || (longTasks >= 8 && longTaskSpanMs >= 2000)) tier = 'not'
  else if (longTasks >= 3 && tier === 'full') tier = 'spar'
  const visible = !hidden
  return {
    tier,
    visible,
    motion,
    longTasks,
    effects: visible && motion && tier !== 'not',
    decorative: visible && motion && tier === 'full',
  }
}

function countAnimations() {
  if (typeof document === 'undefined' || typeof document.getAnimations !== 'function') return null
  try { return document.getAnimations().length } catch { return null }
}

function heapMB() {
  const mem = typeof performance !== 'undefined' ? performance.memory : null
  if (!mem || !Number.isFinite(mem.usedJSHeapSize)) return null
  return mem.usedJSHeapSize / 1048576
}

// FPS nur beim Oeffnen (und beim Sichtbarwerden) messen: ein Sekunden-Burst,
// danach malt der Tick nur die Textzeilen. Kein dauerhafter rAF-Loop fuer
// eine Zahl, die niemand liest.
function sampleFps() {
  if (typeof requestAnimationFrame !== 'function') return Promise.resolve(null)
  return new Promise((resolve) => {
    let frames = 0
    let done = false
    const start = performance.now()
    const finish = (value) => {
      if (done) return
      done = true
      clearTimeout(fallback)
      resolve(value)
    }
    const tick = () => {
      if (done) return
      frames += 1
      // Die Funktion kann waehrend der Probe verschwinden (Test-Teardown,
      // eingefrorene Umgebung); dann sauber auswerten statt zu crashen.
      if (performance.now() - start < 1000 && typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(tick)
        return
      }
      finish(Math.round(frames * 1000 / (performance.now() - start)))
    }
    // Der Fallback haelt den Prozess nicht laenger als noetig.
    const fallback = setTimeout(() => finish(frames || null), 2500)
    requestAnimationFrame(tick)
  })
}

export function createPerformanceController() {
  let profile = null
  let longTasks = []
  const listeners = new Set()

  function calculate() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    longTasks = longTasks.filter((at) => now - at < 5000)
    const span = longTasks.length ? Math.max(...longTasks) - Math.min(...longTasks) : 0
    const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
    return decideProfile({
      cores: Number(globalThis.navigator?.hardwareConcurrency || 4),
      memory: Number(globalThis.navigator?.deviceMemory || 8),
      longTasks: longTasks.length,
      longTaskSpanMs: span,
      hidden,
      motion: !reducedMotionPreference(),
    })
  }

  // Ein Name fuer "aktuelles Profil, notfalls berechnet": `get()` ist eine
  // Methode des Rueckgabeobjekts, kein freier Bezeichner. `mountPanel` lief
  // vorher in ein `get is not defined`, das der async-Render als stille
  // unhandled rejection verschluckte — die Werkbank blieb leer.
  const currentProfile = () => {
    if (!profile) apply()
    return profile
  }

  // Ein Panel, ein Mount: ein zweiter Mount auf derselben Flaeche meldet den
  // ersten ab, sonst stapeln sich Timer und ein Stop laesst den anderen leben.
  const panelStops = new WeakMap()

  function apply() {
    const next = calculate()
    const changed = JSON.stringify(next) !== JSON.stringify(profile)
    profile = next
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.performance = next.tier
      document.documentElement.dataset.motion = next.motion ? 'full' : 'reduced'
      document.documentElement.dataset.visibility = next.visible ? 'visible' : 'hidden'
    }
    if (changed) for (const listener of listeners) listener(profile)
  }

  function onVisibility() { apply() }
  function onMotionChange() { apply() }
  function onLongTask(list) {
    for (const entry of list.getEntries()) longTasks.push(entry.startTime)
    apply()
  }

  return {
    mount() {
      apply()
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
      if (typeof matchMedia === 'function') {
        const media = matchMedia('(prefers-reduced-motion: reduce)')
        if (media.addEventListener) media.addEventListener('change', onMotionChange)
        else if (media.addListener) media.addListener(onMotionChange)
      }
      if (typeof PerformanceObserver === 'function') {
        try {
          const observer = new PerformanceObserver(onLongTask)
          observer.observe({ type: 'longtask', buffered: true })
        } catch {}
      }
    },
    subscribe(listener) {
      listeners.add(listener)
      if (profile) listener(profile)
      return () => listeners.delete(listener)
    },
    get() {
      return currentProfile()
    },
    // Die Werkbank: das sichtbare Pruefpanel. Sie aktualisiert sich nur, wenn
    // sie aufgeklappt ist; zu-geklappt kostet der Tick einen Vergleich.
    mountPanel(panel) {
      if (!panel || typeof panel.querySelector !== 'function') return
      const body = panel.querySelector('.perf-body')
      if (!body) return
      panelStops.get(panel)?.()
      const paint = (state, fps, heap, animations) => {
        body.innerHTML =
          '<div class="perf-row"><span>Stufe</span><b>' + state.tier + '</b></div>' +
          '<div class="perf-row"><span>Tab</span><b>' + (state.visible ? 'sichtbar' : 'verborgen') + '</b></div>' +
          '<div class="perf-row"><span>Bewegung</span><b>' + (state.motion ? 'voll' : 'reduziert') + '</b></div>' +
          '<div class="perf-row' + (state.longTasks >= 3 ? ' warn' : '') + '"><span>Lange Aufgaben / 5s</span><b>' + state.longTasks + '</b></div>' +
          '<div class="perf-row"><span>Aktive Animationen</span><b>' + (animations === null ? '—' : String(animations)) + '</b></div>' +
          '<div class="perf-row' + (heap !== null && heap > 150 ? ' warn' : '') + '"><span>Heap</span><b>' + (heap === null ? '—' : heap.toFixed(0) + ' MB') + '</b></div>' +
          '<div class="perf-row"><span>Bildraten (1s Probe)</span><b>' + (fps === null ? '—' : String(fps)) + '</b></div>'
      }
      let stopped = false
      // Der letzte gemessene Wert bleibt stehen: ohne ihn wuerde jeder
      // Sekundentakt die Zeile erst auf "—" zuruecksetzen und eine Sekunde
      // spaeter wieder fuellen — die Anzeige blinkt.
      let lastFps = null
      // Eine gueltige Probe, eine Generation: ein Oeffnen waehrend einer
      // laufenden Probe macht die alte ungueltig, statt ihr Ergebnis
      // nachtraeglich in ein frisch geoeffnetes Panel zu malen.
      let probeToken = 0
      let probeInFlight = false

      const render = () => {
        if (stopped || panel.hidden) return
        paint(currentProfile(), lastFps, heapMB(), countAnimations())
      }
      const startProbe = (fresh = false) => {
        if (stopped || panel.hidden) return
        if (probeInFlight && !fresh) return
        const token = ++probeToken
        if (fresh) lastFps = null
        probeInFlight = true
        void (async () => {
          paint(currentProfile(), lastFps, heapMB(), countAnimations())
          const fps = await sampleFps()
          probeInFlight = false
          if (stopped || panel.hidden || token !== probeToken) return
          if (fps !== null) lastFps = fps
          paint(currentProfile(), lastFps, heapMB(), countAnimations())
        })()
      }
      render()
      startProbe()
      const timer = setInterval(render, 1000)
      // Oeffnen ist ein Zustandswechsel, kein Tick. Ein Trigger (das synchrone
      // Event aus boot.js) statt Event plus MutationObserver: zwei Trigger
      // starteten zwei Proben fuer denselben Oeffnungsvorgang.
      const openFresh = () => { startProbe(true) }
      // Nur echtes Sichtbarwerden misst neu; `hidden`-Events unter einem
      // flackernden Tab wuerden sonst einen Sturm von Proben starten.
      const onVisible = () => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') startProbe()
      }
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('werkbank:open', openFresh)
        document.addEventListener('visibilitychange', onVisible)
      }
      // Nicht nur den Tick loesen: ein laufender Render darf nach dem await
      // nicht weiterzeichnen, sonst malt ein abgemeldetes Panel den Remount an.
      const stop = () => {
        stopped = true
        probeToken += 1
        clearInterval(timer)
        if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
          document.removeEventListener('werkbank:open', openFresh)
          document.removeEventListener('visibilitychange', onVisible)
        }
        // Nur den eigenen Eintrag loeschen: ein alter Stop darf den aktuellen
        // Mount nicht aus der Map werfen.
        if (panelStops.get(panel) === stop) panelStops.delete(panel)
      }
      panelStops.set(panel, stop)
      return stop
    },
  }
}
