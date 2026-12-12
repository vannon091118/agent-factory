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
//
// `checkRegistry` bewacht die Registry (`suites.mjs`) und trennt die Richtung:
// unter dem Soll ist ein Verlust (Gate rot, `registry.shrunk`), ueber dem Soll
// ist der Sollwert veraltet (Lauf bleibt gruen, eine Warnzeile). Bis zum
// 10.12.2026 war beides derselbe Fehler: `nativeSum !== floor`. Damit wurde ein
// Baum, der eine Pruefung dazubekommt, mit dem Text "verschwunden" rot — genau
// das passierte auf `main` mit 2460 gemessenen gegen 2438 erwartete Pruefungen.

// Ein Teil ist nur sauber, wenn Ausfuehrung und Erwartung zusammenpassen.
// `separated=3/3` darf nicht aus einer PASS-Zahl allein entstehen: eine Suite,
// die alle PASS-Zeilen schreibt und danach mit Exit != 0 stirbt, ist rot.
export function isCleanUnit({ status, error = null, timedOut = false, fail = 0, pass = 0, expected, hard = false, shortfall = false }) {
  return status === 0 && !error && !timedOut && fail === 0 && pass === expected && !hard && !shortfall
}

/**
 * Der gemessene Registry-Stand aus den Daten. Eine Formel fuer beide Leser:
 * `verify.mjs` (Waechter) und `factory/tools/registry-record.mjs` (Sollwert).
 * Docker und Leer-Katalog laufen in einem eigenen Block und zaehlen nicht mit.
 */
export function measureRegistry({ EXPECTED = {}, NATIVE_SUITES = [], ROTATION_CASES = [] } = {}) {
  const nativeSum = Object.entries(EXPECTED)
    .filter(([key]) => key !== 'docker' && key !== 'empty')
    .reduce((sum, [, value]) => sum + value, 0)
  return {
    gate: NATIVE_SUITES.filter((suite) => suite.gate).length,
    deep: NATIVE_SUITES.filter((suite) => !suite.gate).length + ROTATION_CASES.length + 1,
    nativeSum,
  }
}

/**
 * Richtung trennen: `gate`/`deep` sind Untergrenzen (Suiten bzw. Teile), die
 * Summe ist ebenfalls eine Untergrenze — aber je Pruefung, nicht je Suite.
 *
 *   unter dem Soll   echter Verlust -> `failed: true`, Zeile `registry.shrunk`
 *   ueber dem Soll   Sollwert veraltet -> `failed: false`, Zeile `registry.stale`
 *
 * Die Registry fuehrt nur Summen, keine Pruefzahl je Suite. Welche Suite einen
 * Verlust traegt, ist deshalb nur mittelbar bestimmbar; der Text nennt den
 * Hinweis, der ohne die Einzelzahl tragfaehig ist.
 */
export function checkRegistry(measured, floor) {
  const losses = []
  const stale = []
  const unit = (key, delta) => (key === 'nativeSum'
    ? (delta === 1 ? 'Prüfung' : 'Prüfungen')
    : key === 'gate' ? (delta === 1 ? 'Suite' : 'Suiten') : 'Teile')

  for (const key of ['gate', 'deep', 'nativeSum']) {
    const delta = measured[key] - floor[key]
    if (delta < 0) losses.push(`${key} ${measured[key]} unter Soll ${floor[key]} (−${-delta} ${unit(key, -delta)})`)
    else if (delta > 0) stale.push(`${key} ${measured[key]} über Soll ${floor[key]} (+${delta} ${unit(key, delta)})`)
  }

  const warnLines = stale.map((line) => `WARN  registry.stale — ${line}: der Sollwert ist veraltet, nachziehen mit \`npm run registry:record\``)

  if (!losses.length) return { failed: false, failLine: null, warnLines }

  // Der Hinweis ohne Einzelzahlen: faellt nur die Summe, prueft eine vorhandene
  // Suite weniger. Faellt auch `gate` oder `deep`, fehlt ein Registry-Eintrag.
  const hint = losses.every((line) => line.startsWith('nativeSum'))
    ? 'nur die Summe fällt, also prüft eine vorhandene Suite weniger'
    : 'auch die Suitenzahl fällt, also fehlt ein Registry-Eintrag'
  return {
    failed: true,
    failLine: `registry.shrunk — ${losses.join(', ')}: eine Suite oder ihre Prüfungen sind verschwunden (${hint}; die Registry führt keine Prüfzahl je Suite)`,
    warnLines,
  }
}

/**
 * Eine fehlende Umgebung ist nur dann ein Skip, wenn sie keine Testaussage
 * verhindert. Fuer UI-Suiten ist ein fehlender Browser ein roter Fehler: ein
 * Test, der springt, weil Chromium fehlt, verschweigt die Wahrheit. Deshalb
 * traegt `chromium` kein Skip-Recht — die Suite wird rot und nennt den Grund.
 *
 * Rueckgabe `null` heisst: starten. `{hard: false}` heisst: Skip mit Sonde.
 * `{hard: true}` heisst: Fehler, kein Skip.
 */
export function skipVerdict(unit, probe) {
  if (!unit?.requires) return null
  if (probe.ok) return null
  if (probe.missing === false) {
    return { hard: true, key: unit.key, reason: `${unit.requires} ist da, funktioniert aber nicht: ${probe.detail}`, command: probe.command }
  }
  if (unit.requires === 'chromium') {
    return { hard: true, key: unit.key, reason: `Chromium fehlt: ${probe.detail} — ein UI-Test ohne Browser ist ein Fehler, kein Skip`, command: probe.command }
  }
  return { key: unit.key, reason: `${unit.requires} fehlt: ${probe.detail}`, command: probe.command }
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
  notRuns = [],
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
    if (notRun > 0) {
      const reasons = notRuns
        .filter((entry) => entry.reason)
        .map((entry) => `${entry.key}: ${entry.reason}`)
        .join('; ')
      parts.push(`not_run=${notRun}${reasons ? ` (${reasons})` : ''}`)
    }
    return { failed: true, complete: false, line: `GATE    incomplete: ${parts.join(', ')}` }
  }
  // `ranDocker` ist in dieser Entscheidung nur noch Information: ohne Docker
  // laeuft ein eigener Block, der als `SKIP` in der Zusammenfassung steht.
  void ranDocker
  return { failed: false, complete: true, line: null }
}
