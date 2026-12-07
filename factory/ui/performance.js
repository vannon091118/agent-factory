function reducedMotionPreference() {
  if (typeof matchMedia !== 'function') return false
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}

function baseTier() {
  const cores = Number(globalThis.navigator?.hardwareConcurrency || 4)
  const memory = Number(globalThis.navigator?.deviceMemory || 8)
  return cores <= 2 || memory <= 2 ? 'spar' : 'full'
}

export function createPerformanceController() {
  let profile = null
  let longTasks = []
  const listeners = new Set()

  function calculate() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    longTasks = longTasks.filter((at) => now - at < 5000)
    let tier = baseTier()
    if (longTasks.length >= 8) tier = 'not'
    else if (longTasks.length >= 3 && tier === 'full') tier = 'spar'
    const visible = typeof document === 'undefined' || document.visibilityState !== 'hidden'
    const motion = !reducedMotionPreference()
    return {
      tier,
      visible,
      motion,
      effects: visible && motion && tier !== 'not',
      decorative: visible && motion && tier === 'full',
    }
  }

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
      if (!profile) apply()
      return profile
    },
  }
}
