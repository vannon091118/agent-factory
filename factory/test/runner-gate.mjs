// Die Gate-Entscheidung des Runners als reine Funktion. Sie kennt keine
// Prozesse und keine Uhr: nur das Ergebnis der Einzelpruefungen. Damit ist der
// gefaehrlichste Fall des Runners pruefbar — ein Lauf, der ohne echte
// Umgebungsluecke als "pass" durchgeht.
//
// `hardExit` sind Ausfuehrungsfehler (Timeout, Spawn-Fehler, Exit != 0) von
// Teilen, fuer die keine Umgebungsluecke belegt ist. Sie duerfen nie
// heruntergestuft werden, auch wenn die PASS-Zahlen zufaellig stimmen.
//
// `budgetBreaches` sind Teile oder der ganze Lauf, die ihr Zeitbudget gerissen
// haben. Das ist weder Testfehler noch Umgebungsluecke: das Gate ist dann zu
// langsam fuer `npm test`, und Langsames gehoert in die manuelle Tiefenabnahme.
// Aus demselben Grund darf ein Budgetriss nie heruntergestuft werden.
//
// `expectedMisses` sind Teile, deren PASS/FAIL-Zahl nicht der Erwartung
// entspricht und fuer die keine Umgebungsluecke belegt ist. Auch sie sind ein
// harter Grund: eine Suite, die weniger Pruefungen schreibt, aber sauber mit 0
// endet, darf nicht als Umgebungsfall durchgehen.
// Eine Suite mit belegter Umgebungsluecke ist nur dann entschuldigt, wenn
// JEDER ihrer FAILs zu genau dieser Luecke gehoert. Ein zusaetzlicher
// Fehlschlag oder ein Abbruch ohne FAIL-Zeile bleibt ein harter Fehler; die
// pauschale Suite-Freigabe war das dritte Falschgruen-Loch.
//
// `GAPS` ist die einzige Gap-Wahrheit: Key, Grund, Probe, FAIL-Name und
// optionale PASS-Untergrenze. `verify.mjs` fragt nur ueber die Helfer ab und
// fuehrt keine eigene Key-/FAIL-Liste mehr.
const gap = (key, reason, missing, failName, floor = null) =>
  Object.freeze({ key, reason, missing, failName, floor })

export const GAPS = Object.freeze([
  gap('release', 'gh fehlt', ({ gh }) => !gh, 'release.branch_binding', (expected) => expected - 1),
  // Nur fehlende Systembibliotheken sind eine Umgebungsluecke, und der Grund
  // nennt den Befehl, der sie schliesst. Ein Browser, der ohne diese Ursache
  // nicht startet — oder gar kein Binary hat — bleibt ein harter Fehler und
  // wird hier nicht entschuldigt.
  gap('releaseApi', 'Chromium startet nicht: Systembibliotheken fehlen (`npm run test:ui:libs`)', ({ chromiumLibs }) => chromiumLibs === true, 'release.api.lauf'),
  gap('responsive', 'Chromium startet nicht: Systembibliotheken fehlen (`npm run test:ui:libs`)', ({ chromiumLibs }) => chromiumLibs === true, 'responsive.lauf'),
  // `release-lock` probt die Buehne im selben Browser; derselbe Grund, derselbe
  // Hinweis, aber ein eigener FAIL-Name.
  gap('releaseLock', 'Chromium startet nicht: Systembibliotheken fehlen (`npm run test:ui:libs`)', ({ chromiumLibs }) => chromiumLibs === true, 'release.health_responsive'),
  // `pool-ui` bricht ohne FAIL-Zeile ab: `openBrowser` beendet den Prozess mit
  // `SKIP`, sobald nur Bibliotheken fehlen. Der Key muss hier stehen, sonst ist
  // der saubere Ausfall ein Shortfall.
  gap('poolUi', 'Chromium startet nicht: Systembibliotheken fehlen (`npm run test:ui:libs`)', ({ chromiumLibs }) => chromiumLibs === true, 'pool.ui.lauf'),
  // SIGKILL ist kein Windows-Signal. Die Crash-Probe sagt das selbst (`SKIP`)
  // und endet sauber mit 0 PASS. Ohne diesen Eintrag waere der Tiefenlauf auf
  // Windows strukturell rot — nicht wegen des Codes, sondern wegen des Hosts.
  // `posix === false` statt `!posix`: ohne ausdruecklichen Plattform-Fakt ist
  // die Luecke NICHT belegt. Sonst entschuldigt jeder Aufrufer ohne `posix`
  // einen echten Ausfall der Crash-Probe.
  gap('patchCrash', 'SIGKILL/SIGTERM nur auf POSIX', ({ posix }) => posix === false, 'patch.crash_sigkill'),
])

const gapForKey = (key) => GAPS.find((entry) => entry.key === key)

export function gapReason(key, external = {}) {
  const entry = gapForKey(key)
  return entry && entry.missing(external) ? entry.reason : null
}

export function isExcusedGapFail(name, external = {}) {
  return GAPS.some((entry) => entry.failName === name && entry.missing(external))
}

export function excusedGapExit(key, failNames = [], external = {}) {
  const entry = gapForKey(key)
  if (!entry || !entry.missing(external) || failNames.length === 0) return false
  return failNames.every((name) => name === entry.failName)
}

// Erwartete PASS-Untergrenze einer Gap-Suite. `release` darf genau den belegten
// `branch_binding`-FAIL verlieren; fehlt zusaetzlich eine Pruefung, ist das
// keine Umgebungsluecke mehr. `releaseApi` und `responsive` bleiben bewusst
// aussen vor, weil dort die fehlenden Browser-Checks selbst die
// Umgebungsluecke sind.
export function gapPassFloor(key, expected, external = {}) {
  const entry = gapForKey(key)
  if (!entry || !entry.missing(external) || typeof entry.floor !== 'function') return null
  return entry.floor(expected)
}

// Eine belegte Luecke entschuldigt auch einen sauberen Ausfall: die Suite
// nennt ihre Plattform per `SKIP` und schreibt keine einzige PASS-Zeile
// (`patch-crash` auf Windows). Ein roter Lauf oder ein stiller Ausfall ohne
// diese Zeile bleibt hart — der SKIP-Text ist die Bedingung, nicht die 0.
export function gapCleanSkip(key, external = {}) {
  const entry = gapForKey(key)
  return entry && entry.missing(external) ? /^SKIP /m : null
}

// Ein Teil ist nur sauber, wenn Ausfuehrung und Erwartung zusammenpassen.
// `separated=3/3` darf nicht aus einer PASS-Zahl allein entstehen: eine Suite,
// die alle PASS-Zeilen schreibt und danach mit Exit != 0 stirbt, ist rot.
export function isCleanUnit({ status, error = null, timedOut = false, fail = 0, pass = 0, expected, hard = false, shortfall = false }) {
  return status === 0 && !error && !timedOut && fail === 0 && pass === expected && !hard && !shortfall
}

export function decideGate({ failed, ranDocker, hardShortfalls = [], unexcused = [], hardExit = [], expectedMisses = [], budgetBreaches = [], envGaps = [] }) {
  if (!failed) return { failed: false, line: null }

  const excusable = !ranDocker
    && hardShortfalls.length === 0
    && unexcused.length === 0
    && hardExit.length === 0
    && expectedMisses.length === 0
    && budgetBreaches.length === 0
    && envGaps.length > 0
  if (excusable) {
    return { failed: false, line: `GATE    pass_with_environment_gaps: ${envGaps.join(', ')}` }
  }

  const names = [...new Set([...hardShortfalls, ...hardExit, ...expectedMisses, ...budgetBreaches, ...unexcused])]
  return { failed: true, line: `GATE    fail: ${names.join(', ') || 'siehe FAIL-Zeilen oben'}` }
}
