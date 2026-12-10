// Risikokennzahlen aus echten Zeilen. Zwei Zahlen, zwei Fragen:
//
// - CVaR zum Niveau 0.10 ueber `agent_work_telemetry.quality_score` je Agent:
//   "Wie schlecht sind die schlechtesten zehn Prozent?" Der Mittelwert einer
//   Verteilung ist dafuer blind.
// - Wilson-Untergrenze (z = 1.96) aus `completed`/`failed`: "Welche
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
 * Mindeststichprobe fuer CVaR. Unter 20 Messlaeufen beschreibt der schlechteste
 * Tail einen einzelnen Job, nicht die Verteilung. Die Zahl ist eine Setzung,
 * keine Messung; sie steht hier, damit sie pruefbar ist.
 */
export const CVAR_MIN_SAMPLES = 20

/** z der Wilson-Untergrenze (95 % einseitig). */
export const WILSON_Z = 1.96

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
