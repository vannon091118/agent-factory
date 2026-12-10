// Prueft die Gate-Entscheidung ohne Prozessstart. Der wichtigste Fall ist der
// alte Fehler: Exit != 0, alle PASS-Zahlen stimmen, keine FAIL-Zeile, keine
// Umgebungsluecke — das darf niemals "pass" werden.
import assert from 'node:assert/strict'
import { GAPS, decideGate, excusedGapExit, gapCleanSkip, gapPassFloor, gapReason, isCleanUnit, isExcusedGapFail } from '../../../../factory/test/runner-gate.mjs'
import { EXPECTED, SEPARATED_KEYS, SEPARATED_SUITES, selectSuites } from '../../../../factory/test/suites.mjs'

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

// a) hooks schreibt 48/49 PASS und endet mit Exit 1. Kein FAIL-Name, kein
//    Umgebungs-Gap: der Shortfall und der harte Exit muessen das Gate rot machen.
check('hooks_shortfall_with_exit', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: ['hooks'], unexcused: [], hardExit: ['hooks'], envGaps: [],
  })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: hooks$/)
})

// b) Exit 1 ohne FAIL-Zeile, alle PASS-Zahlen korrekt. Nur `hardExit` traegt
//    den Fehler — er darf nicht als Umgebungsluecke durchgehen.
check('exit_without_fail_line', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: ['e2e'], envGaps: [],
  })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: e2e$/)
})

// c) Nur die belegte Umgebungsluecke: `gh` fehlt, `release` ist der einzige
//    rote Teil. Das ist der eine erlaubte Downgrade.
check('environment_gap_only', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [], envGaps: ['release (gh fehlt)'],
  })
  assert.equal(result.failed, false)
  assert.equal(result.line, 'GATE    pass_with_environment_gaps: release (gh fehlt)')
})

// d) Sauberer Lauf: kein Gate-Text, kein Fehlschlag.
check('clean_run', () => {
  const result = decideGate({
    failed: false, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [], envGaps: [],
  })
  assert.equal(result.failed, false)
  assert.equal(result.line, null)
})

// e) Der alte Bug: `failed` ist gesetzt, aber keine der drei Ursachenlisten
//    traegt einen Namen und es gibt keine Umgebungsluecke. Frueher wurde das
//    zu "pass_with_environment_gaps" — jetzt bleibt es rot.
check('no_reason_is_not_a_pass', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [], envGaps: [],
  })
  assert.equal(result.failed, true)
  assert.equal(result.line, 'GATE    fail: siehe FAIL-Zeilen oben')
})

// f) Docker-Laeufe werden nie heruntergestuft, auch nicht mit Umgebungsluecke.
check('docker_never_downgraded', () => {
  const result = decideGate({
    failed: true, ranDocker: true,
    hardShortfalls: [], unexcused: [], hardExit: [], envGaps: ['release (gh fehlt)'],
  })
  assert.equal(result.failed, true)
})

// g) Self-Suite schreibt 4/5 PASS, endet mit 0, und es gibt eine Env-Gap:
//    der zweite Falschgruen-Pfad aus Audit 2. Die Erwartungsverletzung muss
//    rot bleiben, obwohl eine Umgebungsluecke vorliegt.
check('self_shortfall_with_gap', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [],
    expectedMisses: ['rotation-state'], envGaps: ['release (gh fehlt)'],
  })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: rotation-state$/)
})

// h) Self-Suite sauber: kein Gate-Text, kein Fehlschlag.
check('self_clean', () => {
  const result = decideGate({
    failed: false, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [],
    expectedMisses: [], envGaps: [],
  })
  assert.equal(result.failed, false)
  assert.equal(result.line, null)
})

// i) Erwartungsverstoss einer normalen Suite plus Env-Gap: rot mit Namen.
check('expected_miss_with_gap', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [],
    expectedMisses: ['hooks'], envGaps: ['release (gh fehlt)'],
  })
  assert.equal(result.failed, true)
  assert.equal(result.line, 'GATE    fail: hooks')
})

// j) Genau der belegte Gap-Fail (`gh` fehlt, branch_binding) ist entschuldigt.
check('gap_fail_exact', () => {
  assert.equal(excusedGapExit('release', ['release.branch_binding'], { gh: false, chromium: true }), true)
})

// k) Ein zusaetzlicher FAIL in derselben Suite ist NICHT entschuldigt.
check('gap_fail_extra', () => {
  assert.equal(excusedGapExit('release', ['release.branch_binding', 'release.other'], { gh: false, chromium: true }), false)
})

// l) Ein Abbruch ohne FAIL-Zeile ist NICHT entschuldigt.
check('gap_no_fail', () => {
  assert.equal(excusedGapExit('release', [], { gh: false, chromium: true }), false)
})

// m) Chromium-Fail der Release-API ist entschuldigt, ein fremder nicht.
// Seit der ehrlichen Chromium-Sonde ist der Grund praezise: nur fehlende
// Systembibliotheken entschuldigen. `chromium: false` ohne `chromiumLibs` heisst
// "Browser kaputt oder nicht installiert" und bleibt ein harter Fehler.
check('gap_api_exact', () => {
  assert.equal(excusedGapExit('releaseApi', ['release.api.lauf'], { gh: true, chromiumLibs: true }), true)
  assert.equal(excusedGapExit('releaseApi', ['release.api.lauf', 'release.api.other'], { gh: true, chromiumLibs: true }), false)
})

// n) Ein harter Exit in einer Gap-Suite blockt den Downgrade.
check('gap_suite_hard_exit', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: ['release'],
    expectedMisses: [], envGaps: ['release (gh fehlt)'],
  })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: release$/)
})

// o) Die PASS-Untergrenze einer Gap-Suite ist exakt 19, nicht 17.
check('gap_pass_floor_exact', () => {
  assert.equal(gapPassFloor('release', 20, { gh: false, chromium: true }), 19)
  assert.equal(gapPassFloor('release', 20, { gh: true, chromium: true }), null)
})

// p) Belegter Gap-FAIL plus eine fehlende Pruefung bleibt rot, nicht Gap-Pass.
check('gap_pass_floor_short', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [],
    expectedMisses: ['release'], envGaps: ['release (gh fehlt)'],
  })
  assert.equal(result.failed, true)
  assert.equal(result.line, 'GATE    fail: release')
})

// q) Eine Tabelle ist die einzige Wahrheit; Keys und FAIL-Namen sind eindeutig.
check('gap_table_single_source', () => {
  assert.deepEqual(GAPS.map((entry) => entry.key), ['release', 'releaseApi', 'responsive', 'releaseLock', 'poolUi', 'patchCrash'])
  assert.equal(new Set(GAPS.map((entry) => entry.failName)).size, GAPS.length)
  assert.equal(Object.isFrozen(GAPS), true)
  assert.ok(GAPS.every((entry) => typeof entry.missing === 'function' && entry.reason))
})

// r) Die Tabelle liefert den Grund nur, wenn die Voraussetzung wirklich fehlt.
check('gap_reason_table', () => {
  const LIBS = 'Chromium startet nicht: Systembibliotheken fehlen (`npm run test:ui:libs`)'
  assert.equal(gapReason('release', { gh: false, chromium: true }), 'gh fehlt')
  assert.equal(gapReason('releaseApi', { gh: true, chromiumLibs: true }), LIBS)
  assert.equal(gapReason('responsive', { gh: true, chromiumLibs: true }), LIBS)
  assert.equal(gapReason('releaseLock', { gh: true, chromiumLibs: true }), LIBS)
  assert.equal(gapReason('poolUi', { chromiumLibs: true }), LIBS)
  assert.equal(gapReason('poolUi', { chromium: false, chromiumLibs: false }), null)
  assert.equal(gapReason('releaseApi', { gh: true, chromium: true }), null)
  // Fehlt Chromium selbst, gibt es keinen Grund und keine Entschuldigung.
  assert.equal(gapReason('releaseApi', { gh: true, chromium: false, chromiumLibs: false }), null)
  assert.equal(gapReason('responsive', { chromium: false, chromiumLibs: false }), null)
  assert.equal(gapReason('unknown', { gh: false, chromium: false }), null)
  // Die Plattform-Luecke der Crash-Probe: nur ein ausdrueckliches `posix:false`
  // belegt sie. Ohne den Fakt (undefined) bleibt sie unentschuldigt.
  assert.equal(gapReason('patchCrash', { posix: false }), 'SIGKILL/SIGTERM nur auf POSIX')
  assert.equal(gapReason('patchCrash', { posix: true }), null)
  assert.equal(gapReason('patchCrash', {}), null)
})

// a2) Eine Luecke mit sauberem Ausfall entschuldigt nur, wenn die Suite ihren
// Ausfall selbst als `SKIP` benennt. Ein stiller Nulllauf bleibt hart.
check('gap_clean_skip', () => {
  assert.ok(gapCleanSkip('patchCrash', { posix: false })?.test('SKIP patch-crash: SIGKILL-Abbruch ist auf Windows kein POSIX-Signal'))
  assert.equal(gapCleanSkip('patchCrash', { posix: false })?.test('PASS  irgendwas'), false)
  assert.equal(gapCleanSkip('patchCrash', { posix: true }), null)
  assert.equal(gapCleanSkip('unknown', { posix: false }), null)
})

// s) FAIL-Namen werden nur bei fehlender Voraussetzung entschuldigt.
check('gap_fail_table', () => {
  assert.equal(isExcusedGapFail('release.branch_binding', { gh: false, chromium: true }), true)
  assert.equal(isExcusedGapFail('release.branch_binding', { gh: true, chromium: true }), false)
  assert.equal(isExcusedGapFail('release.api.lauf', { gh: true, chromiumLibs: true }), true)
  assert.equal(isExcusedGapFail('responsive.lauf', { gh: true, chromiumLibs: true }), true)
  assert.equal(isExcusedGapFail('responsive.lauf', { gh: true, chromium: true }), false)
  assert.equal(isExcusedGapFail('release.health_responsive', { chromiumLibs: true }), true)
  assert.equal(isExcusedGapFail('release.other', { gh: false, chromium: false }), false)
})

// t) Responsive hat denselben exakten FAIL-Vertrag wie die anderen Gaps.
check('gap_responsive_exact', () => {
  assert.equal(excusedGapExit('responsive', ['responsive.lauf'], { chromiumLibs: true }), true)
  assert.equal(excusedGapExit('responsive', ['responsive.lauf', 'responsive.other'], { chromiumLibs: true }), false)
  assert.equal(gapPassFloor('releaseApi', 3, { chromiumLibs: true }), null)
})

// u) Budgetriss ist kein Umgebungsfall: auch mit belegter Luecke bleibt das
//    Gate rot, wenn es sein Zeitbudget gerissen hat. Ein zu langsames Gate ist
//    ein Befund ueber das Gate, nicht ueber den Rechner.
check('budget_breach_is_fatal', () => {
  const result = decideGate({
    failed: true, ranDocker: false,
    hardShortfalls: [], unexcused: [], hardExit: [], expectedMisses: [],
    budgetBreaches: ['testzeit (72 s > 60 s)'], envGaps: ['release (gh fehlt)'],
  })
  assert.equal(result.failed, true)
  assert.match(result.line, /^GATE {4}fail: testzeit \(72 s > 60 s\)$/)
})

// v) E2E ist eigene Abnahme: die Tiefenabnahme laesst ihn weg, bis jemand ihn
//    ausdruecklich anfordert; das Gate faehrt ihn nie.
check('deep_without_e2e', () => {
  const keys = selectSuites({ deep: true }).map((suite) => suite.key)
  assert.equal(keys.includes('e2e'), false)
  assert.equal(keys.length > 10, true)
  assert.equal(selectSuites({ deep: false }).some((suite) => suite.key === 'e2e'), false)
  assert.equal(selectSuites({ deep: true, e2e: true }).some((suite) => suite.key === 'e2e'), true)
  assert.equal(selectSuites({ deep: false, e2e: true }).every((suite) => suite.gate), true)
})

// w) Die separierten Kerntests sind markiert, aber nicht verschwunden: kein
//    `gate: true`, im Tiefenlauf enthalten, mit eigenem Timeout. Genau diese
//    Trennung verhindert, dass ein langsamer Host sie aus dem Push-Gate
//    draengt, waehrend `verify.mjs` sie als eigenen Block faehrt.
check('separated_marked_not_gate', () => {
  const gateKeys = selectSuites({ deep: false }).map((suite) => suite.key)
  const deepKeys = selectSuites({ deep: true }).map((suite) => suite.key)
  assert.deepEqual([...SEPARATED_KEYS].sort(), ['mission', 'progression', 'releaseLocal'].sort())
  assert.equal(SEPARATED_SUITES.every((suite) => suite.separated === true && !suite.gate), true)
  for (const suite of SEPARATED_SUITES) {
    assert.equal(gateKeys.includes(suite.key), false, `${suite.key} darf nicht im 60-s-Pool liegen`)
    assert.equal(deepKeys.includes(suite.key), true, `${suite.key} muss im Tiefenlauf liegen`)
    assert.equal(suite.timeoutMs >= 120000, true, `${suite.key} braucht ein eigenes, grosszuegiges Timeout`)
  }
})

// x) Die Erwartungen der separierten Teile bleiben die Gate-Erwartungen:
//    verschieben heisst nicht, eine Pruefung fallen zu lassen.
//    Die Summe ist die Gate-Erwartung und wandert nur nach oben: am 09.12.2026
//    kamen in `mission` neun Pruefungen dazu (Abnahme durch die Kette und
//    Lilith vor der Plan-Abnahme, 85 -> 94) und zwei weitere fuer den
//    Mission-404-Pfad (94 -> 96). B3 ergaenzt fuenf Eskalationspruefungen
//    (96 -> 101). Keine Suite verliess den Block.
check('separated_expectations_unchanged', () => {
  assert.equal(SEPARATED_SUITES.every((suite) => suite.expected === EXPECTED[suite.key]), true)
  assert.equal(SEPARATED_SUITES.reduce((sum, suite) => sum + suite.expected, 0), 101)
})

// y) Die Anti-Falschgruen-Regel der separierten Summary: gleiche PASS-Zahl ist
//    kein gruener Lauf, wenn Exit, FAIL, Timeout oder ein Verdacht dagegen
//    steht. Genau diese Regel traegt `separated=3/3`.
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

process.exitCode = failed ? 1 : 0
