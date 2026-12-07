// Prueft die Gate-Entscheidung ohne Prozessstart. Der wichtigste Fall ist der
// alte Fehler: Exit != 0, alle PASS-Zahlen stimmen, keine FAIL-Zeile, keine
// Umgebungsluecke — das darf niemals "pass" werden.
import assert from 'node:assert/strict'
import { GAPS, decideGate, excusedGapExit, gapPassFloor, gapReason, isExcusedGapFail } from '../../../../factory/test/runner-gate.mjs'
import { selectSuites } from '../../../../factory/test/suites.mjs'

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
check('gap_api_exact', () => {
  assert.equal(excusedGapExit('releaseApi', ['release.api.lauf'], { gh: true, chromium: false }), true)
  assert.equal(excusedGapExit('releaseApi', ['release.api.lauf', 'release.api.other'], { gh: true, chromium: false }), false)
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
  assert.deepEqual(GAPS.map((entry) => entry.key), ['release', 'releaseApi', 'responsive'])
  assert.equal(new Set(GAPS.map((entry) => entry.failName)).size, GAPS.length)
  assert.equal(Object.isFrozen(GAPS), true)
  assert.ok(GAPS.every((entry) => typeof entry.missing === 'function' && entry.reason))
})

// r) Die Tabelle liefert den Grund nur, wenn die Voraussetzung wirklich fehlt.
check('gap_reason_table', () => {
  assert.equal(gapReason('release', { gh: false, chromium: true }), 'gh fehlt')
  assert.equal(gapReason('releaseApi', { gh: true, chromium: false }), 'Chromium/Playwright fehlt')
  assert.equal(gapReason('responsive', { gh: true, chromium: false }), 'Chromium/Playwright fehlt')
  assert.equal(gapReason('releaseApi', { gh: true, chromium: true }), null)
  assert.equal(gapReason('unknown', { gh: false, chromium: false }), null)
})

// s) FAIL-Namen werden nur bei fehlender Voraussetzung entschuldigt.
check('gap_fail_table', () => {
  assert.equal(isExcusedGapFail('release.branch_binding', { gh: false, chromium: true }), true)
  assert.equal(isExcusedGapFail('release.branch_binding', { gh: true, chromium: true }), false)
  assert.equal(isExcusedGapFail('release.api.lauf', { gh: true, chromium: false }), true)
  assert.equal(isExcusedGapFail('responsive.chromium', { gh: true, chromium: false }), true)
  assert.equal(isExcusedGapFail('responsive.chromium', { gh: true, chromium: true }), false)
  assert.equal(isExcusedGapFail('release.other', { gh: false, chromium: false }), false)
})

// t) Responsive hat denselben exakten FAIL-Vertrag wie die anderen Gaps.
check('gap_responsive_exact', () => {
  assert.equal(excusedGapExit('responsive', ['responsive.chromium'], { chromium: false }), true)
  assert.equal(excusedGapExit('responsive', ['responsive.chromium', 'responsive.other'], { chromium: false }), false)
  assert.equal(gapPassFloor('releaseApi', 3, { chromium: false }), null)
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

process.exitCode = failed ? 1 : 0
