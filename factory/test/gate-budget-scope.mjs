// Budgets aus Messung, Bereichsplan und Lasterkennung: die drei Regeln, die
// verhindern, dass ein Timeout als Code-Fehler verkauft wird und jede
// Zwischenstufe den vollen Lauf braucht.
//
// Die Faelle, die niemand plant:
//  - Suite ohne Messung beim ersten Lauf
//  - eine Datei, die zwei Bereiche beruehrt
//  - eine geaenderte Datei ohne zugeordnete Suite
//  - zwei Bereichslaeufe gleichzeitig auf einem Arbeitsbaum
//  - eine Grenze knapp ueber der gemessenen Dauer (kein Flackern)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BUDGET_FLOOR_MS, BUDGET_MAX_MS, BUDGET_UNMEASURED_MS, TOTAL_MIN_MS, budgetNote, readGateMs, suiteBudget, totalBudget, writeGateMs } from './budgets.mjs'
import { AREAS, FULL_RUN_ONLY, areasForFile, areasForFiles, dependentsOf, planScope, suitesForAreas } from './scope.mjs'
import { NATIVE_SUITES } from './suites.mjs'
import { acquireScopeLock, liveRuns, registerRun, releaseScopeLock, timeoutIsLoad, unregisterRun } from './run-load.mjs'

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

// --- 1. Grenze kommt aus der Messung ---------------------------------------
ok('budget.from_measured', suiteBudget(20000) === 60000, `${suiteBudget(20000)} ms`)
// Unter Last braucht dieselbe Suite gut das Doppelte. 2x war die Grenze, die
// bei 264 s Gate-Zeit und 30-s-Suiten gerissen ist.
ok('budget.reserve_for_load', suiteBudget(9000) >= 60000, `${suiteBudget(9000)} ms`)
ok('budget.floor_for_fast', suiteBudget(500) === BUDGET_FLOOR_MS, `${suiteBudget(500)} ms`)
// Der Fall, den niemand plant: noch nie gemessen. Kein Limit von 0.
ok('budget.unmeasured_gets_default', suiteBudget(0) === BUDGET_UNMEASURED_MS && suiteBudget(undefined) === BUDGET_UNMEASURED_MS)
ok('budget.caps_runaway', suiteBudget(900000) === BUDGET_MAX_MS, `${suiteBudget(900000)} ms`)
ok('budget.note_names_source', budgetNote(69000) === `${suiteBudget(69000)} ms (3x 69000 ms)`, budgetNote(69000))
// Der Deckel greift bei langen Suiten: dann nennt die Zeile den Deckel und
// nicht "3x", sonst behauptet sie ein Limit von 627 s, das nie gilt.
ok('budget.note_names_ceiling', budgetNote(209000).includes(`Deckel ${BUDGET_MAX_MS} ms`), budgetNote(209000))

// --- 2. Gesamtbudget waechst mit der Messung --------------------------------
ok('budget.total_floor', totalBudget([1000], 2) === TOTAL_MIN_MS, `${totalBudget([1000], 2)} ms`)
ok('budget.total_scales', totalBudget([400000], 1) > TOTAL_MIN_MS, `${totalBudget([400000], 1)} ms`)
// Die Summe der estMs unterschaetzt den Schwanz; der letzte gemessene Lauf
// dieser Maschine ist die ehrlichere Grundlage.
ok('budget.total_from_last_run', totalBudget([1000], 2, 300000) === 600000, `${totalBudget([1000], 2, 300000)} ms`)
const stateFile = path.join(os.tmpdir(), `factory-gate-state-${process.pid}.json`)
writeGateMs(123000, stateFile)
ok('budget.state_roundtrip', readGateMs(stateFile) === 123000, `${readGateMs(stateFile)} ms`)
fs.rmSync(stateFile, { force: true })

// --- 3. Pfad zu Bereich -----------------------------------------------------
ok('scope.path_to_area', areasForFile('factory/lib/orchestrator/pool.mjs').includes('orchestrator'))
ok('scope.unknown_is_named', JSON.stringify(areasForFiles(['Makefile']).unknown) === JSON.stringify(['Makefile']))
ok('scope.union_dedup', JSON.stringify(suitesForAreas(['ui', 'ui'])) === JSON.stringify(suitesForAreas(['ui'])))

// Eine Datei, zwei Bereiche: die Vereinigung, nicht der erste Treffer.
// `domain/hierarchy.mjs` gehoert zur Hierarchie (orchestrator) und zum
// Domain-Schnitt (domain).
const both = areasForFile('factory/lib/domain/hierarchy.mjs')
ok('scope.one_file_two_areas', both.includes('orchestrator') && both.includes('domain'), both.join(','))

// --- 4. Ein geaenderter Pfad landet im Plan oder wird genannt ---------------
const plan = planScope({ files: ['factory/web/DockComposer.jsx', 'Makefile'], includeDependents: false })
ok('scope.plan_areas', plan.areas.includes('ui'), plan.areas.join(','))
ok('scope.plan_names_unknown', plan.unknown.includes('Makefile'), plan.unknown.join(','))

// --- 5. Import-Graph findet den Abhaengigen ---------------------------------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'factory-scope-'))
try {
  fs.mkdirSync(path.join(tmp, 'factory', 'lib', 'ap'), { recursive: true })
  fs.writeFileSync(path.join(tmp, 'factory', 'lib', 'ap', 'b.mjs'), 'export const b = 1\n')
  fs.writeFileSync(path.join(tmp, 'factory', 'lib', 'ap', 'a.mjs'), "import { b } from './b.mjs'\n")
  const deps = dependentsOf(['factory/lib/ap/b.mjs'], { root: tmp })
  ok('scope.graph_finds_dependent', deps.includes('factory/lib/ap/a.mjs'), deps.join(','))

  // --- 6. Zwei Bereichslaeufe auf demselben Baum ---------------------------
  const lock = acquireScopeLock(tmp)
  const second = acquireScopeLock(tmp)
  releaseScopeLock(lock.file)
  ok('scope.lock_is_exclusive', lock.ok === true && second.ok === false, `zweit=${second.ok}`)
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}

// --- 7. Last wird erkannt, nicht geraten ------------------------------------
const runsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'factory-runs-'))
try {
  registerRun({ pid: process.pid, dir: runsDir })
  const onlySelf = liveRuns({ pid: process.pid, dir: runsDir })
  ok('load.self_is_not_foreign', onlySelf.length === 0, `${onlySelf.length}`)
  // Ein toter Marker ist keine Last und wird aufgeraeumt.
  fs.writeFileSync(path.join(runsDir, '999999.json'), JSON.stringify({ pid: 999999, mode: 'gate', cwd: 'x' }))
  const afterDead = liveRuns({ pid: process.pid, dir: runsDir })
  ok('load.dead_marker_cleaned', afterDead.length === 0 && !fs.existsSync(path.join(runsDir, '999999.json')))
  unregisterRun(path.join(runsDir, `${process.pid}.json`))
} finally {
  fs.rmSync(runsDir, { recursive: true, force: true })
}
ok('load.timeout_is_load_only_with_foreign', timeoutIsLoad(2) === true && timeoutIsLoad(0) === false)

// --- 8. Jede Suite gehoert einem Bereich ------------------------------------
// Gate-Suiten sind Pflicht: sie laufen bei jeder Zwischenstufe. Tiefen-Suiten
// duerfen fehlen, aber nicht stillschweigend: entweder sie haben einen
// Bereich oder sie stehen als Vollauf-Suite in `FULL_RUN_ONLY`. Vorher pruefte
// nur das Gate, und eine neue Gate-Suite ohne Bereich war ein Zufallsfund.
const mapped = new Set(Object.values(AREAS).flatMap((area) => area.suites))
const unmappedGate = NATIVE_SUITES.filter((suite) => suite.gate && !mapped.has(suite.key)).map((suite) => suite.key)
ok('scope.every_gate_suite_mapped', unmappedGate.length === 0, unmappedGate.join(',') || `${NATIVE_SUITES.filter((suite) => suite.gate).length} Gate-Suiten zugeordnet`)
const unmappedAll = NATIVE_SUITES
  .filter((suite) => !suite.gate && !mapped.has(suite.key) && !FULL_RUN_ONLY.includes(suite.key))
  .map((suite) => suite.key)
ok('scope.every_suite_mapped_or_full_run', unmappedAll.length === 0, unmappedAll.join(',') || `${NATIVE_SUITES.length - FULL_RUN_ONLY.length} Suiten zugeordnet, ${FULL_RUN_ONLY.length} als Vollauf markiert`)
// Und keine Suite im Plan ist unbekannt (Tippfehler in der Tabelle).
const known = new Set(NATIVE_SUITES.map((suite) => suite.key))
const ghosts = [...mapped].filter((key) => !known.has(key))
ok('scope.no_ghost_suites', ghosts.length === 0, ghosts.join(',') || 'keine')

if (failed) {
  console.log(`Budget/Scope/Load rot: ${failed} FAIL`)
  process.exit(1)
}
console.log('Budget, Scope und Last gruen')
