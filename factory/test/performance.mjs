// P3-Abnahme: Performance-Profile unter Last. Geprueft wird die Entscheidung
// (Tabelle), nicht eine FPS-Zahl: welche Stufe gilt, welche Dauer waehlt der
// Scheduler, und ob die Lebensschicht im verborgenen Tab still bleibt.
import { register } from 'node:module'

let failed = 0
const ok = (name, cond, detail = '') => {
  if (cond) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

register(new URL('./ui-app-loader.mjs', import.meta.url))

const { decideProfile } = await import('../ui/performance.js')
const { stepTiming, createAnimationScheduler } = await import('../ui/scheduler.js')
const { shouldPaintScene } = await import('../ui/studio.js')

// --- 1. Entscheidungstabelle ----------------------------------------------
const weak = decideProfile({ cores: 2, memory: 4 })
ok('performance.weak_hardware_is_spar',
  weak.tier === 'spar' && weak.effects === true && weak.decorative === false,
  JSON.stringify(weak))

const strong = decideProfile({ cores: 8, memory: 16 })
ok('performance.strong_hardware_is_full',
  strong.tier === 'full' && strong.effects === true && strong.decorative === true,
  JSON.stringify(strong))

const sustained = decideProfile({ longTasks: 8, longTaskSpanMs: 3000 })
ok('performance.sustained_load_is_not',
  sustained.tier === 'not' && sustained.effects === false,
  JSON.stringify(sustained))

const burst = decideProfile({ longTasks: 8, longTaskSpanMs: 400 })
ok('performance.single_burst_does_not_force_not',
  burst.tier === 'spar' && burst.effects === true,
  JSON.stringify(burst))

const heavy = decideProfile({ longTasks: 12, longTaskSpanMs: 100 })
ok('performance.twelve_tasks_are_not',
  heavy.tier === 'not',
  JSON.stringify(heavy))

const hidden = decideProfile({ hidden: true })
ok('performance.hidden_tab_has_no_effects',
  hidden.visible === false && hidden.effects === false && hidden.decorative === false,
  JSON.stringify(hidden))

const still = decideProfile({ motion: false })
ok('performance.reduced_motion_has_no_effects',
  still.motion === false && still.effects === false,
  JSON.stringify(still))

// --- 2. Dauer: Stufe entscheidet, nicht nur Reduced-Motion ----------------
const full = stepTiming({ durationMs: 520, reducedDurationMs: 220, delayMs: 140 }, { tier: 'full' })
const spar = stepTiming({ durationMs: 520, reducedDurationMs: 220, delayMs: 140 }, { tier: 'spar' })
const rm = stepTiming({ durationMs: 520, reducedDurationMs: 220, delayMs: 140 }, { tier: 'full', reducedMotion: true })
const overloaded = stepTiming({ durationMs: 520, reducedDurationMs: 220, delayMs: 140 }, { tier: 'full', overloaded: true })
ok('performance.spar_uses_reduced_duration',
  full.durationMs === 520 && spar.durationMs === 220 && spar.delayMs === 91 && rm.delayMs === 56,
  `full=${full.durationMs}/${full.delayMs}, spar=${spar.durationMs}/${spar.delayMs}, rm=${rm.durationMs}/${rm.delayMs}`)
ok('performance.overload_scales_only_full',
  overloaded.durationMs === 338 && overloaded.delayMs === 91 && spar.compact === true,
  JSON.stringify(overloaded))

// --- 3. Lebensschicht: hidden und effects-off malen nicht -----------------
ok('performance.scene_guard',
  shouldPaintScene({ effects: 'on', visibility: 'visible' }) === true &&
  shouldPaintScene({ effects: 'off', visibility: 'visible' }) === false &&
  shouldPaintScene({ effects: 'on', visibility: 'hidden' }) === false,
  'off/hidden blocken')

// --- 4. Burst: der echte Scheduler waehlt die reduzierte Dauer ------------
const steps = []
const scheduler = createAnimationScheduler({ onStep: (step) => steps.push(step) })
scheduler.setProfile({ qualityTier: 'spar' })
scheduler.enqueue({ eventClass: 'job.accepted', role: 'editor', agentId: 'ag-editor' })
await new Promise((resolve) => setTimeout(resolve, 450))
const durations = steps.map((step) => step.durationMs)
ok('performance.scheduler_spar_burst_uses_reduced_duration',
  steps.length === 3 && durations.every((value) => value > 0 && value <= 320) &&
  durations[0] === 220,
  `steps=${steps.length}, durations=${durations.join(',')}`)
scheduler.clear()

// --- 5. Die Werkbank zeichnet wirklich --------------------------------------
// `mountPanel` rief intern `get()`, das nur eine Methode des Rueckgabeobjekts
// ist: der Render starb als stille unhandled rejection, das Panel blieb leer.
const { createPerformanceController } = await import('../ui/performance.js')
const fakeBody = { innerHTML: '' }
const fakePanel = { hidden: false, querySelector: (sel) => (sel === '.perf-body' ? fakeBody : null) }
const perfController = createPerformanceController()
const stopPanel = perfController.mountPanel(fakePanel)
const painted = (fakeBody.innerHTML.match(/class="perf-row/g) || []).length
ok('performance.workbench_paints_rows',
  painted === 7 && fakeBody.innerHTML.includes('Stufe') && fakeBody.innerHTML.includes('Bildraten'),
  `rows=${painted}`)
ok('performance.workbench_mount_returns_stop', typeof stopPanel === 'function', typeof stopPanel)
if (typeof stopPanel === 'function') {
  stopPanel()
  // Nach dem Stopp darf kein Tick mehr zeichnen: ohne diese Probe waere die
  // Rueckgabe nur eine Behauptung.
  fakeBody.innerHTML = 'MARKER'
  await new Promise((resolve) => setTimeout(resolve, 1200))
  ok('performance.workbench_stop_halts_ticks', fakeBody.innerHTML === 'MARKER', fakeBody.innerHTML.slice(0, 40))
}

// Ein alter Stop darf den Eintrag des aktuellen Mounts nicht loeschen: sonst
// kann ein dritter Mount den zweiten nicht mehr abmelden und dessen Timer
// malt weiter. Der Test meldet s2 ueber s3 ab und prueft, dass Ruhe ist.
const body2 = { innerHTML: '' }
const panel2 = { hidden: false, querySelector: (sel) => (sel === '.perf-body' ? body2 : null) }
const controller2 = createPerformanceController()
const stopOld = controller2.mountPanel(panel2)
const stopSecond = controller2.mountPanel(panel2) // s2 stoppt s1
stopOld() // darf s2 nicht aus der Map werfen
const stopThird = controller2.mountPanel(panel2) // s3 muss s2 stoppen
stopThird()
body2.innerHTML = 'MARKER2'
await new Promise((resolve) => setTimeout(resolve, 1300))
ok('performance.workbench_old_stop_keeps_new_mount_stoppable',
  body2.innerHTML === 'MARKER2', body2.innerHTML.slice(0, 40))
// Im Fehlerfall laeuft s2 weiter; ohne diesen Stop haenge der Prozess und der
// Gate-Lauf saehe einen Timeout statt eines FAIL.
stopSecond()

// Die FPS-Zeile muss nach der Probe einen Wert zeigen und ihn behalten.
// Node hat kein rAF; die Ersatzuhr tickt mit 16 ms wie ein 60-Hz-Bild.
globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16)
const body3 = { innerHTML: '' }
const panel3 = { hidden: false, querySelector: (sel) => (sel === '.perf-body' ? body3 : null) }
const controller3 = createPerformanceController()
const stopFps = controller3.mountPanel(panel3)
await new Promise((resolve) => setTimeout(resolve, 1400))
const fpsMatch = /Bildraten \(1s Probe\)<\/span><b>(\d+)<\/b>/.exec(body3.innerHTML)
ok('performance.workbench_fps_shows_value', Number(fpsMatch?.[1]) > 0, `fps=${fpsMatch?.[1]}`)
// Und der Wert bleibt beim naechsten Tick stehen, statt auf "—" zu springen.
await new Promise((resolve) => setTimeout(resolve, 1200))
const kept = /Bildraten \(1s Probe\)<\/span><b>(\d+)<\/b>/.exec(body3.innerHTML)
ok('performance.workbench_fps_stays_visible', Number(kept?.[1]) > 0, `fps=${kept?.[1]}`)
stopFps()
delete globalThis.requestAnimationFrame

if (failed) {
  console.log(`Performance-Pruefungen rot: ${failed} FAIL`)
  process.exitCode = 1
} else {
  console.log('Performance-Pruefungen gruen')
}
