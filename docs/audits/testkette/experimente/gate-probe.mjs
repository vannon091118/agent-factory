// Prueft die Gate-Entscheidung ohne Prozessstart. Der wichtigste Fall ist der
// alte Fehler: Exit != 0, alle PASS-Zahlen stimmen, keine FAIL-Zeile, keine
// Umgebungsluecke — das darf niemals "pass" werden.
//
// Und der zweite, neue: ein Lauf mit Skips ist nicht gruen. Frueher gab es
// dafuer die Zeile `GATE pass_with_environment_gaps`; sie machte aus vier nie
// gelaufenen Teilen einen gruenen Lauf. Jetzt ist die Antwort `incomplete`.
import assert from 'node:assert/strict'
import { checkRegistry, decideGate, describeSkips, isCleanUnit, measureRegistry } from '../../../../factory/test/runner-gate.mjs'
import { classifyRun } from '../../../../factory/lib/run-summary.mjs'
import { EXPECTED, NATIVE_SUITES, SEPARATED_KEYS, SEPARATED_SUITES, selectSuites } from '../../../../factory/test/suites.mjs'

let failed = false
function check(name, fn) {
  try {
    fn()
    console.log(`PASS  gate.${name}`)
  } catch (error) {
    failed = true
    console.log(`FAIL  gate.${name} — ${error.message}`)
  }
}

// a) hooks schreibt 48/49 PASS und endet mit Exit 1. Kein FAIL-Name: der
//    Shortfall und der harte Exit muessen das Gate rot machen.
check('hooks_shortfall_with_exit', () => {
  const result = decideGate({ failed: true, ranDocker: false, hardShortfalls: ['hooks'], hardExit: ['hooks'] })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: hooks$/)
})

// b) Exit 1 ohne FAIL-Zeile, alle PASS-Zahlen korrekt.
check('exit_without_fail_line', () => {
  const result = decideGate({ failed: true, ranDocker: false, hardExit: ['e2e'] })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: e2e$/)
})

// c) Der neue Kern: kein Fehler, aber vier Skips. Das ist nicht gruen.
check('skip_is_incomplete_not_pass', () => {
  const skips = [
    { key: 'releaseApi', reason: 'chromium fehlt: Binary fehlt' },
    { key: 'responsive', reason: 'chromium fehlt: Systembibliotheken fehlen: libnss3' },
    { key: 'releaseLock', reason: 'chromium fehlt: Binary fehlt' },
    { key: 'poolUi', reason: 'chromium fehlt: Binary fehlt' },
  ]
  const result = decideGate({ failed: false, ranDocker: false, skipCount: skips.length, skips })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}incomplete: skip=4 \(/)
  assert.match(result.line, /chromium fehlt/)
})

// d) Ein sauberer Lauf bleibt gruen und schreibt keinen Gate-Text.
check('clean_run', () => {
  const result = decideGate({ failed: false, ranDocker: false })
  assert.equal(result.failed, false)
  assert.equal(result.complete, true)
  assert.equal(result.line, null)
})

// e) `failed` ohne Namen: rot, ohne Ausrede.
check('no_reason_is_not_a_pass', () => {
  const result = decideGate({ failed: true, ranDocker: false })
  assert.equal(result.failed, true)
  assert.equal(result.line, 'GATE    fail: siehe FAIL-Zeilen oben')
})

// f) Ein Teil, der abgebrochen ist, macht den Lauf unvollstaendig — auch ohne
//    Skip und ohne FAIL.
check('not_run_is_incomplete', () => {
  const result = decideGate({ failed: false, ranDocker: false, notRun: 7 })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}incomplete: not_run=7$/)
})

// g) Beides gleichzeitig: Skip und abgebrochene Teile stehen beide in der Zeile.
check('skip_and_not_run', () => {
  const result = decideGate({ failed: false, ranDocker: false, skipCount: 1, skips: [{ key: 'poolUi', reason: 'chromium fehlt' }], notRun: 2 })
  assert.equal(result.failed, true)
  assert.match(result.line, /skip=1 \(poolUi \(chromium fehlt\)\)/)
  assert.match(result.line, /not_run=2/)
})

// h) Ein Budgetriss bleibt fatal, auch wenn sonst alles gruen ist.
check('budget_breach_is_fatal', () => {
  const result = decideGate({ failed: true, ranDocker: false, budgetBreaches: ['testzeit (272 s > 240 s)'] })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: testzeit \(272 s > 240 s\)$/)
})

// i) Erwartungsverstoss plus Skip: der Fehler gewinnt, nicht der Skip.
check('expected_miss_beats_skip', () => {
  const result = decideGate({ failed: true, ranDocker: false, expectedMisses: ['hooks'], skipCount: 1, skips: [{ key: 'poolUi', reason: 'chromium fehlt' }] })
  assert.equal(result.failed, true)
  assert.equal(result.line, 'GATE    fail: hooks')
})

// j) Eine Wahrheit fuer beide Leser: `classifyRun` und `decideGate` duerfen fuer
//    dieselbe Lage nicht verschiedene Urteile liefern.
check('one_truth_for_run_and_gate', () => {
  const cases = [
    { pass: 10, fail: 0, skip: 0, notRun: 0 },
    { pass: 10, fail: 1, skip: 0, notRun: 0 },
    { pass: 10, fail: 0, skip: 1, notRun: 0, skips: [{ key: 'poolUi', reason: 'chromium fehlt' }] },
    { pass: 10, fail: 0, skip: 0, notRun: 3 },
  ]
  for (const entry of cases) {
    const status = classifyRun(entry)
    const gate = decideGate({
      failed: entry.fail > 0,
      ranDocker: false,
      skipCount: entry.skip,
      skips: entry.skips || [],
      notRun: entry.notRun,
    })
    assert.equal(gate.failed, !status.complete, JSON.stringify(entry))
  }
})

// k) Jede Suite, die ein Werkzeug verlangt, nennt eines, das eine Sonde hat.
//    Ein Tippfehler waere sonst ein Dauer-Skip ohne Beleg.
check('requires_names_a_probe', () => {
  const known = new Set(['gh', 'chromium', 'posix'])
  const withRequires = NATIVE_SUITES.filter((suite) => suite.requires)
  assert.equal(withRequires.length >= 4, true)
  for (const suite of withRequires) assert.equal(known.has(suite.requires), true, `${suite.key}: ${suite.requires}`)
  assert.equal(NATIVE_SUITES.find((suite) => suite.key === 'release').requires, undefined, 'release laeuft ohne gh')
})

// l) Die Skip-Zeile ist lesbar und nennt jeden Grund.
check('skip_description', () => {
  assert.equal(describeSkips([{ key: 'a', reason: 'x' }, { key: 'b', reason: '' }]), 'a (x), b')
  assert.equal(describeSkips([]), '')
})

// m) E2E ist eigene Abnahme: die Tiefenabnahme laesst ihn weg, bis jemand ihn
//    ausdruecklich anfordert; das Gate faehrt ihn nie.
check('deep_without_e2e', () => {
  const keys = selectSuites({ deep: true }).map((suite) => suite.key)
  assert.equal(keys.includes('e2e'), false)
  assert.equal(keys.length > 10, true)
  assert.equal(selectSuites({ deep: false }).some((suite) => suite.key === 'e2e'), false)
  assert.equal(selectSuites({ deep: true, e2e: true }).some((suite) => suite.key === 'e2e'), true)
  assert.equal(selectSuites({ deep: false, e2e: true }).every((suite) => suite.gate), true)
})

// n) Die separierten Kerntests sind markiert, aber nicht verschwunden.
check('separated_marked_not_gate', () => {
  const gateKeys = selectSuites({ deep: false }).map((suite) => suite.key)
  const deepKeys = selectSuites({ deep: true }).map((suite) => suite.key)
  // 13.12.2026: `delegation` kam dazu, weil sie auf langsamen Hosts im Pool
  // 300 s Wandzeit braucht und dort in die Zeitgrenze lief (kein FAIL).
  assert.deepEqual([...SEPARATED_KEYS].sort(), ['delegation', 'mission', 'progression', 'releaseLocal'].sort())
  assert.equal(SEPARATED_SUITES.every((suite) => suite.separated === true && !suite.gate), true)
  for (const suite of SEPARATED_SUITES) {
    assert.equal(gateKeys.includes(suite.key), false, `${suite.key} darf nicht im 60-s-Pool liegen`)
    assert.equal(deepKeys.includes(suite.key), true, `${suite.key} muss im Tiefenlauf liegen`)
    assert.equal(suite.timeoutMs >= 120000, true, `${suite.key} braucht ein eigenes, grosszuegiges Timeout`)
  }
})

// o) Die Erwartungen der separierten Teile bleiben unveraendert.
// Die Summe ist eine Sperre gegen stilles Verschieben: wer eine Zahl aendert,
// aendert sie hier mit Grund. `mission` 52 -> 56 (0.0.17h): vier Faelle fuer
// Replan aus dem Kindbaum, Plan im Pruefer-Prompt, fehlenden Plan und die
// Uebernahme des zweiten Plans, danach der Vorlauf team-meeting als bekannte
// Stufe (sieben Faelle in `mission`). Summe 101 -> 105 -> 112.
// 13.12.2026: `delegation` (39) kam in den separierten Block, weil sie auf
// diesem Host im Pool die Zeitgrenze riss, ohne rot zu sein. 112 + 39 = 151.
// Die Zahlen der drei alten Teile bleiben unveraendert; die Zusatzpruefung
// nennt jede Erwartung einzeln, damit ein stilles Verschieben auffaellt.
check('separated_expectations_unchanged', () => {
  assert.equal(SEPARATED_SUITES.every((suite) => suite.expected === EXPECTED[suite.key]), true)
  assert.deepEqual(
    Object.fromEntries(SEPARATED_SUITES.map((suite) => [suite.key, suite.expected])),
    { mission: 63, releaseLocal: 22, progression: 27, delegation: 39 },
  )
  assert.equal(SEPARATED_SUITES.reduce((sum, suite) => sum + suite.expected, 0), 151)
})

// p) Die Anti-Falschgruen-Regel der separierten Summary.
check('clean_unit_contract', () => {
  const clean = { status: 0, error: null, timedOut: false, fail: 0, pass: 30, expected: 30, hard: false, shortfall: false }
  assert.equal(isCleanUnit(clean), true)
  assert.equal(isCleanUnit({ ...clean, status: 1 }), false)
  assert.equal(isCleanUnit({ ...clean, fail: 1 }), false)
  assert.equal(isCleanUnit({ ...clean, pass: 29 }), false)
  assert.equal(isCleanUnit({ ...clean, timedOut: true }), false)
  assert.equal(isCleanUnit({ ...clean, error: new Error('spawn') }), false)
  assert.equal(isCleanUnit({ ...clean, hard: true }), false)
  assert.equal(isCleanUnit({ ...clean, shortfall: true }), false)
})

// q) Unter dem Soll ist ein Verlust: rot, Text `registry.shrunk`, die Differenz
//    in Pruefungen steht dabei. Faellt die Suitenzahl mit, nennt die Zeile sie.
check('registry_shortfall_is_red', () => {
  const floor = { gate: 37, deep: 86, nativeSum: 2461 }
  const result = checkRegistry({ gate: 37, deep: 86, nativeSum: 2455 }, floor)
  assert.equal(result.failed, true)
  assert.match(result.failLine, /^registry\.shrunk/)
  assert.match(result.failLine, /6 Prüfungen/)
  assert.match(result.failLine, /vorhandene Suite weniger/)
  assert.equal(result.warnLines.length, 0)
  const suites = checkRegistry({ gate: 36, deep: 86, nativeSum: 2461 }, floor)
  assert.equal(suites.failed, true)
  assert.match(suites.failLine, /gate 36 unter Soll 37 \(−1 Suite\)/)
  assert.match(suites.failLine, /Registry-Eintrag/)
})

// r) Ueber dem Soll ist nichts verschwunden: der Lauf bleibt gruen, der Sollwert
//    ist veraltet. Die Warnzeile nennt alte und neue Zahl.
check('registry_growth_warns_only', () => {
  const floor = { gate: 37, deep: 86, nativeSum: 2461 }
  const grown = checkRegistry({ gate: 37, deep: 86, nativeSum: 2470 }, floor)
  assert.equal(grown.failed, false)
  assert.equal(grown.failLine, null)
  assert.equal(grown.warnLines.length, 1)
  assert.match(grown.warnLines[0], /^WARN {2}registry\.stale/)
  assert.match(grown.warnLines[0], /nativeSum 2470 über Soll 2461 \(\+9 Prüfungen\)/)
  assert.match(grown.warnLines[0], /npm run registry:record/)
  const both = checkRegistry({ gate: 38, deep: 87, nativeSum: 2461 }, floor)
  assert.equal(both.failed, false)
  assert.equal(both.warnLines.length, 2)
  const exact = checkRegistry(floor, floor)
  assert.equal(exact.failed, false)
  assert.deepEqual(exact.warnLines, [])
  // Dieselbe Formel, die der Waechter misst: Docker und Leer-Katalog zaehlen nicht.
  const measured = measureRegistry({ EXPECTED: { a: 3, docker: 8, empty: 1 }, NATIVE_SUITES: [{ gate: true }, { gate: false }], ROTATION_CASES: ['x'] })
  assert.deepEqual(measured, { gate: 1, deep: 3, nativeSum: 3 })
})

process.exitCode = failed ? 1 : 0
