// Die Gate-Entscheidung des Runners als reine Funktion. Sie kennt keine
// Prozesse und keine Uhr: nur das Ergebnis der Einzelpruefungen. Damit ist der
// gefaehrlichste Fall des Runners pruefbar — ein Lauf, der ohne echte
// Umgebungsluecke als "pass" durchgeht.
//
// Die fruehere Ausnahme "belegte Umgebungsluecke -> GATE pass_with_environment_gaps"
// ist ersatzlos entfallen. Sie war ehrlich gemeint und hat gelogen: vier Teile
// sind nie gelaufen, und der Lauf stand trotzdem als gruen in der Doku. Eine
// fehlende Umgebung ist jetzt ein `SKIP` mit Sonde (siehe `probes.mjs`), und ein
// Lauf mit Skips ist nicht gruen. Es gibt genau drei Ausgaenge:
//
//   GATE pass             fail = 0, skip = 0, not_run = 0
//   GATE incomplete       fail = 0, aber skip oder not_run > 0
//   GATE fail             irgendein Fehler, ein Shortfall oder ein Budgetriss
//
// `hardExit` sind Ausfuehrungsfehler (Timeout, Spawn-Fehler, Exit != 0).
// `expectedMisses` sind Abweichungen von der erwarteten PASS-Zahl. Beides ist
// hart: eine Suite, die weniger Pruefungen schreibt, aber sauber mit 0 endet,
// ist kein Umgebungsfall, sondern eine Luecke.
// `budgetBreaches` sind gerissene Zeitbudgets. Das ist kein Testfehler und keine
// Umgebungsluecke: das Gate ist dann zu langsam fuer `npm test`.

// Ein Teil ist nur sauber, wenn Ausfuehrung und Erwartung zusammenpassen.
// `separated=3/3` darf nicht aus einer PASS-Zahl allein entstehen: eine Suite,
// die alle PASS-Zeilen schreibt und danach mit Exit != 0 stirbt, ist rot.
export function isCleanUnit({ status, error = null, timedOut = false, fail = 0, pass = 0, expected, hard = false, shortfall = false }) {
  return status === 0 && !error && !timedOut && fail === 0 && pass === expected && !hard && !shortfall
}

/** Die Skip-Liste als ein Satz, damit die GATE-Zeile lesbar bleibt. */
export function describeSkips(skips = []) {
  return skips.map((entry) => (entry.reason ? `${entry.key} (${entry.reason})` : entry.key)).join(', ')
}

export function decideGate({
  failed,
  ranDocker,
  skipCount = 0,
  notRun = 0,
  skips = [],
  hardShortfalls = [],
  hardExit = [],
  expectedMisses = [],
  budgetBreaches = [],
}) {
  if (failed) {
    const names = [...new Set([...hardShortfalls, ...hardExit, ...expectedMisses, ...budgetBreaches])]
    return { failed: true, complete: false, line: `GATE    fail: ${names.join(', ') || 'siehe FAIL-Zeilen oben'}` }
  }
  // Kein Fehler, aber auch keine Messung: ein Skip oder ein abgebrochener Teil.
  if (skipCount > 0 || notRun > 0) {
    const parts = []
    if (skipCount > 0) parts.push(`skip=${skipCount} (${describeSkips(skips)})`)
    if (notRun > 0) parts.push(`not_run=${notRun}`)
    return { failed: true, complete: false, line: `GATE    incomplete: ${parts.join(', ')}` }
  }
  // `ranDocker` ist in dieser Entscheidung nur noch Information: ohne Docker
  // laeuft ein eigener Block, der als `SKIP` in der Zusammenfassung steht.
  void ranDocker
  return { failed: false, complete: true, line: null }
}
