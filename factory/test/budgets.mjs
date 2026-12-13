// Zeitlimits aus Messung, nicht aus einer Konstante.
//
// `estMs` in `suites.mjs` ist die gemessene Wandzeit der Suite. Das Limit ist
// das Doppelte, mit Untergrenze und Deckel. Damit ist ein Timeout eine Aussage
// ueber die Grenze ("falsch bemessen"), nicht ueber den Code. Der Deckel
// verhindert, dass ein einmaliger Ausreisser die Grenze fuer immer aufblaeht.
//
// Reine Funktionen, kein Zustand: die Probe `gate-budget-scope.mjs` rechnet
// dieselben Faelle ohne Prozessstart nach. Die eine Ausnahme ist der letzte
// gemessene Gate-Wert, der maschinenlokal in `.tmp` liegt: `estMs` in
// `suites.mjs` ist ein Startwert vom 06.12. und unterschaetzt den Lauf.
import fs from 'node:fs'

// Faktor 2: der Messwert ist die gemessene Wandzeit derselben Maschine. Das
// Doppelte deckt Lastspitzen; ein 3-facher Aufschlag war keine Reserve, sondern
// drei Schaetzungen uebereinander. Ein Timeout heisst "falsch bemessen".
export const BUDGET_FACTOR = 2
// Untergrenze: Prozessstart und DB-Init kosten auf Windows Sekunden. Ein Limit
// von 4 s fuer eine 2-s-Suite waere eine Wette auf den Prozessstart.
export const BUDGET_FLOOR_MS = 30000
// Nie gemessen: 120 s. Gross genug fuer eine echte Suite unter Last, klein
// genug, dass ein Haenger nicht den halben Lauf frisst.
export const BUDGET_UNMEASURED_MS = 120000
// Obergrenze: eine Suite, die 150 s braucht, ist ein eigener Block, kein Pool.
export const BUDGET_MAX_MS = 300000
// Gesamtbudget: mindestens der alte, gemessene Wert, sonst aus der Summe.
// Die Standardlinie ist auf 120 s ausgelegt; 120 s ist damit auch die
// Untergrenze des Gesamtbudgets, nicht die alte 240-s-Zahl aus dem 53-Suiten-Gate.
export const TOTAL_MIN_MS = 120000
export const TOTAL_FACTOR = 2
// Unbekannte Teile zaehlen in die Summe mit einem mittleren Startwert, nicht
// mit 0: eine Summe aus Nullen behauptet, unbekannte Teile seien kostenlos.
const TOTAL_UNKNOWN_MS = 15000

export function suiteBudget(estMs) {
  const measured = Number(estMs) || 0
  if (measured <= 0) return BUDGET_UNMEASURED_MS
  return Math.min(BUDGET_MAX_MS, Math.max(BUDGET_FLOOR_MS, Math.round(measured * BUDGET_FACTOR)))
}

// Gesamtbudget fuer den Pool: die gemessene Summe, verteilt auf die Worker,
// mit Reserve. Auf einem langsamen Host waechst die Zahl mit den Messwerten,
// statt bei einer festen 240 zu reissen, die niemand mehr begruenden kann.
export function totalBudget(estMsList = [], jobs = 1, lastGateMs = 0) {
  const sum = estMsList.reduce((total, estMs) => total + (Number(estMs) > 0 ? Number(estMs) : TOTAL_UNKNOWN_MS), 0)
  const parallel = Math.max(1, Number(jobs) || 1)
  // Der laengste Teil bestimmt die Wanduhr; der Rest verteilt sich auf die
  // Worker. Summe/Worker allein unterschaetzt genau diesen Schwanz.
  const tail = estMsList.reduce((top, estMs) => Math.max(top, Number(estMs) || 0), 0)
  const critical = Math.round((tail + (sum - tail) / parallel) * TOTAL_FACTOR)
  // Die ehrlichste Grundlage ist der letzte vollstaendige Gate-Lauf auf dieser
  // Maschine. Ohne ihn bleibt die Untergrenze.
  const fromLast = Number(lastGateMs) > 0 ? Math.round(Number(lastGateMs) * TOTAL_FACTOR) : 0
  return Math.max(TOTAL_MIN_MS, critical, fromLast)
}

// Maschinenlokal, nicht versioniert: die Messung gilt fuer diese Kiste.
const STATE_DIR = new URL('./.tmp/', import.meta.url)
export const GATE_STATE_FILE = new URL('gate-budget.json', STATE_DIR)

export function readGateMs(file = GATE_STATE_FILE) {
  try {
    const state = JSON.parse(fs.readFileSync(file, 'utf8'))
    return Number(state.gateMs) || 0
  // Testaufbau: keine oder kaputte Messdatei heisst "noch nicht gemessen"
  } catch {
    return 0
  }
}

export function writeGateMs(gateMs, file = GATE_STATE_FILE) {
  const value = Math.round(Number(gateMs) || 0)
  if (value <= 0) return 0
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true })
    fs.writeFileSync(file, JSON.stringify({ gateMs: value, at: new Date().toISOString() }))
  // Testaufbau: ein nicht schreibbarer Temp-Pfad darf den Lauf nicht kippen
  } catch {
    return 0
  }
  return value
}

// Eine Zeile fuer den Bericht: gemessen, Limit und Grund in einer Aussage.
export function budgetNote(estMs) {
  const measured = Number(estMs) || 0
  const budget = suiteBudget(measured)
  if (measured <= 0) return `${budget} ms (ohne Messung)`
  const factorMs = Math.round(measured * BUDGET_FACTOR)
  // Greift der Deckel, ist "3x N ms" eine falsche Auskunft: sie behauptet ein
  // Limit, das nie gilt. Dann stehen beide Zahlen und der Deckel da.
  if (factorMs > BUDGET_MAX_MS) return `${budget} ms (3x ${measured} ms = ${factorMs} ms, Deckel ${BUDGET_MAX_MS} ms)`
  return `${budget} ms (${BUDGET_FACTOR}x ${measured} ms)`
}
