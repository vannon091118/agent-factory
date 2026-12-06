// Die Gate-Entscheidung des Runners als reine Funktion. Sie kennt keine
// Prozesse und keine Uhr: nur das Ergebnis der Einzelpruefungen. Damit ist der
// gefaehrlichste Fall des Runners pruefbar — ein Lauf, der ohne echte
// Umgebungsluecke als "pass" durchgeht.
//
// `hardExit` sind Ausfuehrungsfehler (Timeout, Spawn-Fehler, Exit != 0) von
// Teilen, fuer die keine Umgebungsluecke belegt ist. Sie duerfen nie
// heruntergestuft werden, auch wenn die PASS-Zahlen zufaellig stimmen.
//
// `expectedMisses` sind Teile, deren PASS/FAIL-Zahl nicht der Erwartung
// entspricht und fuer die keine Umgebungsluecke belegt ist. Auch sie sind ein
// harter Grund: eine Suite, die weniger Pruefungen schreibt, aber sauber mit 0
// endet, darf nicht als Umgebungsfall durchgehen.
// Eine Suite mit belegter Umgebungsluecke ist nur dann entschuldigt, wenn
// JEDER ihrer FAILs zu genau dieser Luecke gehoert. Ein zusaetzlicher
// Fehlschlag oder ein Abbruch ohne FAIL-Zeile bleibt ein harter Fehler; die
// pauschale Suite-Freigabe war das dritte Falschgruen-Loch.
const GAP_FAILS = {
  release: (name, { gh }) => name === 'release.branch_binding' && !gh,
  releaseApi: (name, { chromium }) => name === 'release.api.lauf' && !chromium,
  responsive: (name, { chromium }) => name === 'responsive.chromium' && !chromium,
}

export function excusedGapExit(key, failNames = [], external = {}) {
  const isGapFail = GAP_FAILS[key]
  if (!isGapFail || failNames.length === 0) return false
  return failNames.every((name) => isGapFail(name, external))
}

// Erwartete PASS-Untergrenze einer Gap-Suite. `release` darf genau den belegten
// `branch_binding`-FAIL verlieren; fehlt zusaetzlich eine Pruefung, ist das
// keine Umgebungsluecke mehr. `releaseApi` bleibt bewusst aussen vor, weil dort
// die fehlenden Browser-Checks selbst die Umgebungsluecke sind.
export function gapPassFloor(key, expected, external = {}) {
  if (key === 'release' && !external.gh) return expected - 1
  return null
}

export function decideGate({ failed, ranDocker, hardShortfalls = [], unexcused = [], hardExit = [], expectedMisses = [], envGaps = [] }) {
  if (!failed) return { failed: false, line: null }

  const excusable = !ranDocker
    && hardShortfalls.length === 0
    && unexcused.length === 0
    && hardExit.length === 0
    && expectedMisses.length === 0
    && envGaps.length > 0
  if (excusable) {
    return { failed: false, line: `GATE    pass_with_environment_gaps: ${envGaps.join(', ')}` }
  }

  const names = [...new Set([...hardShortfalls, ...hardExit, ...expectedMisses, ...unexcused])]
  return { failed: true, line: `GATE    fail: ${names.join(', ') || 'siehe FAIL-Zeilen oben'}` }
}
