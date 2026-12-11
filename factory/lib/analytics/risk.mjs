// Risikokennzahlen aus echten Zeilen. Zwei Zahlen, zwei Fragen:
//
// - CVaR zum Niveau 0.10 ueber `agent_work_telemetry.quality_score` je Agent:
//   "Wie schlecht sind die schlechtesten zehn Prozent?" Der Mittelwert einer
//   Verteilung ist dafuer blind.
// - Wilson-Untergrenze (z = 1.96, 97,5 % einseitig) aus `completed`/`failed`: "Welche
//   Erfolgsquote ist bei dieser Stichprobe noch plausibel?" Eine Quote von
//   8/10 ist keine 80-%-Aussage.
//
// Beide Werte werden nur berechnet und lesbar gemacht. Keine Produktformel,
// kein Score-Umbau: die gewichtete Summe in `guild/ranking.mjs` bleibt
// unveraendert. Unterhalb der Mindeststichprobe gibt es `null` plus Grund —
// keine erfundene Zahl.
import { all } from '../db.mjs'

/** Tail-Niveau des CVaR. 0.10 heisst: die schlechtesten zehn Prozent. */
export const CVAR_ALPHA = 0.10

/**
 * Empfehlung fuer die Mindeststichprobe, ab der CVaR angezeigt wird. Das ist
 * NICHT die Bedingung der Messung, die die Zahl begruendet: `cvarStability`
 * rechnet mit `CVAR_STABILITY_MIN_SAMPLES` und meldet `stableFrom` als
 * Ergebnis. Der Lauf vom 11.12.2026 bucht 40 gemischte Zeilen durch den echten
 * Pfad (`factory/tools/cvar-sample-size.mjs`, Tabelle in
 * `docs/audits/analytics/cvar-stichprobe.md`) und misst stabil ab n=37 bei
 * `CVAR_STABILITY_EPSILON = 0.01`. Die frueheren 36 stammten aus einem
 * zirkulaeren Lauf: er begann erst bei 36 und konnte deshalb nur 36
 * bestaetigen. 36 bleibt als Empfehlung stehen und liegt damit einen Lauf
 * unter der Messung. Aendert sich die Mischung, laeuft das Werkzeug neu.
 *
 * ENTSCHEIDUNG OFFEN: Code sagt 36, der Lauf vom 11.12.2026 sagt 37
 * (`docs/audits/analytics/cvar-stichprobe.md`, Abschnitt "Kennzahlen des
 * Laufs"). 36 oder 37 entscheidet der Eigentuemer; bis dahin bleibt 36 stehen,
 * damit die Anzeige nicht ohne Beschluss umspringt.
 */
export const CVAR_MIN_SAMPLES = 36

/** z der Wilson-Untergrenze (97,5 % einseitig). 1,96, nicht 1,645: konservativ. */
export const WILSON_Z = 1.96

/**
 * Ab welcher Aenderung gilt der Tail als stabil? 0.01 ist eine Setzung, keine
 * Messung: ein Prozentpunkt Sprung im schlechtesten Tail ist die Schwelle, ab
 * der ein neuer Messlauf die Aussage noch verschiebt. Der Wert ist bewusst
 * klein und benannt, damit `cvarStability` und die Doku dieselbe Zahl nennen.
 */
export const CVAR_STABILITY_EPSILON = 0.01

const clamp01 = (value) => Math.max(0, Math.min(1, Number(value) || 0))
const round4 = (value) => Number(Number(value).toFixed(4))

/**
 * CVaR (Expected Shortfall) der unteren Tail. `tail` ist die Anzahl der
 * betrachteten Zeilen, `value` deren Mittelwert. Liegen weniger als
 * `minSamples` gueltige Werte vor, ist `value` null und `reason` nennt die Zahl.
 */
export function cvarLowerTail(scores, { alpha = CVAR_ALPHA, minSamples = CVAR_MIN_SAMPLES } = {}) {
  const values = (Array.isArray(scores) ? scores : [])
    .filter((value) => value !== null && value !== undefined && value !== '')
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value))
    .sort((a, b) => a - b)
  const n = values.length
  const level = clamp01(alpha) || CVAR_ALPHA
  const minimum = Math.max(1, Math.floor(Number(minSamples) || CVAR_MIN_SAMPLES))
  if (n < minimum) {
    return { value: null, n, tail: 0, alpha: level, reason: `n=${n} < ${minimum}` }
  }
  const tail = Math.max(1, Math.ceil(n * level))
  const worst = values.slice(0, tail)
  const mean = worst.reduce((sum, value) => sum + value, 0) / worst.length
  return { value: round4(clamp01(mean)), n, tail, alpha: level, reason: null }
}

/**
 * Wilson-Untergrenze eines Anteils. `completed` und `failed` sind Zaehler, keine
 * Quoten. Ohne Beobachtung: null plus Grund.
 */
export function wilsonLower(completed, failed, { z = WILSON_Z } = {}) {
  const success = Math.max(0, Number(completed) || 0)
  const failure = Math.max(0, Number(failed) || 0)
  const n = success + failure
  if (!n) return { value: null, n: 0, rate: null, z, reason: 'keine abgeschlossenen oder fehlgeschlagenen Jobs' }
  const rate = success / n
  const zed = Math.max(0, Number(z) || WILSON_Z)
  const denominator = 1 + (zed * zed) / n
  const centre = rate + (zed * zed) / (2 * n)
  const margin = zed * Math.sqrt((rate * (1 - rate)) / n + (zed * zed) / (4 * n * n))
  return {
    value: round4(clamp01((centre - margin) / denominator)),
    n,
    rate: round4(rate),
    z: zed,
    reason: null,
  }
}

/**
 * Eigenes Mindest-n der Stabilitaetsmessung. Bewusst 1 und nicht
 * `CVAR_MIN_SAMPLES`: eine Messung, die erst ab der Schwelle anfaengt, kann nur
 * die Schwelle bestaetigen. `CVAR_MIN_SAMPLES` ist die Empfehlung fuer die
 * Verwendung der Zahl, nicht die Bedingung, die sie begruendet.
 */
export const CVAR_STABILITY_MIN_SAMPLES = 1

/**
 * Tail-Streuung ueber die wachsende Stichprobe: fuer jedes n der CVaR der
 * ersten n Zeilen und die Aenderung zum vorherigen n. Gemessen wird mit einem
 * eigenen, kleinen Mindest-n (`CVAR_STABILITY_MIN_SAMPLES`), damit `stableFrom`
 * ein Ergebnis ist und keine Voraussetzung. `stableFrom` ist das kleinste n,
 * ab dem jede weitere Aenderung unter `epsilon` bleibt; null, solange die
 * Reihe bis zum Ende schwankt.
 */
export function cvarStability(scores, { epsilon = CVAR_STABILITY_EPSILON, minSamples = CVAR_STABILITY_MIN_SAMPLES } = {}) {
  const list = Array.isArray(scores) ? scores : []
  const limit = Math.max(0, Number(epsilon) || CVAR_STABILITY_EPSILON)
  const rows = []
  let previous = null
  for (let index = 1; index <= list.length; index += 1) {
    const cvar = cvarLowerTail(list.slice(0, index), { minSamples })
    const delta = previous === null || cvar.value === null
      ? null
      : Math.abs(cvar.value - previous)
    if (cvar.value !== null) previous = cvar.value
    rows.push({ n: index, cvar: cvar.value, delta, enough: cvar.value !== null, reason: cvar.reason })
  }
  const measured = rows.filter((row) => row.enough)
  let stableFrom = null
  for (let index = 0; index < measured.length - 1; index += 1) {
    const rest = measured.slice(index)
    // Die Aenderung in das n selbst zaehlt: wer bei n springt, ist nicht ab n stabil.
    if (rest.every((row) => row.delta === null || row.delta < limit)) {
      stableFrom = measured[index].n
      break
    }
  }
  return { rows, measured, stableFrom, epsilon: limit, minSamples }
}

/** Beide Kennzahlen aus bereits gelesenen Zeilen. */
export function riskFromScores({ scores = [], completed = 0, failed = 0 } = {}) {
  return {
    cvar: cvarLowerTail(scores),
    wilson: wilsonLower(completed, failed),
  }
}

/** Erfuellt eine Job-Zeile die Zaehlregel aus `ranking.mjs` (completed)? */
export function countsAsCompleted(job = {}) {
  return job.state === 'complete' && Number(job.exit) === 0 && !Number(job.contract_error || 0)
}

/** Erfuellt eine Job-Zeile die Zaehlregel aus `ranking.mjs` (failed)? */
export function countsAsFailed(job = {}) {
  if (job.state === 'failed' || job.state === 'cancelled' || job.state === 'blocked') return true
  return job.state === 'complete' && (Number(job.exit) !== 0 || Boolean(Number(job.contract_error || 0)))
}

/**
 * Dieselben zwei Kennzahlen fuer einen Agenten, direkt aus der DB gelesen:
 * Qualitaet je `agent_id` aus `agent_work_telemetry`, Erfolg/Fehler aus den
 * Jobs seiner Sitzplaetze. Das ist der Pfad fuer eine Einzelabfrage; die
 * Rangliste rechnet dieselben Formeln auf ihren bereits gelesenen Zeilen.
 */
export function agentRisk(agentId) {
  const id = String(agentId || '')
  if (!id) return { agentId: id, scores: 0, completed: 0, failed: 0, cvar: cvarLowerTail([]), wilson: wilsonLower(0, 0) }
  const scores = all(
    'SELECT quality_score FROM agent_work_telemetry WHERE agent_id = ? ORDER BY created_at ASC, id ASC',
    id,
  ).map((row) => Number(row.quality_score))
  const jobs = all(
    `SELECT j.state, j.exit, j.contract_error
       FROM jobs j JOIN guild_identities g ON g.id = j.guild_identity_id
      WHERE g.agent_id = ?`,
    id,
  )
  const completed = jobs.filter(countsAsCompleted).length
  const failed = jobs.filter(countsAsFailed).length
  return {
    agentId: id,
    scores: scores.length,
    completed,
    failed,
    cvar: cvarLowerTail(scores),
    wilson: wilsonLower(completed, failed),
  }
}
