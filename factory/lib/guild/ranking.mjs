// ranking.mjs — aus guild.mjs gezogen (Basis 4776aa5).
// Bloecke sind zeilengleich verschoben; nur Importe und Exportliste sind neu.

import { all, get } from '../db.mjs'
import { CVAR_MIN_SAMPLES, cvarLowerTail, qualityRisk, wilsonLower } from '../analytics/risk.mjs'
import { COST_CV_LAMBDA_K, COST_MIN_SAMPLES, costScoreFrom, spreadAdjustedCost } from '../analytics/cost-risk.mjs'
import { CUSUM_H, CUSUM_K, CUSUM_MU0, cusumQuality, qualityEscalationLevel } from '../analytics/cusum.mjs'
import { modelScores } from '../model-router.mjs'
import { LEVEL_THRESHOLDS_BASE, levelForXp } from '../progression.mjs'
import { TEAM_SIZE, parseJson } from './base.mjs'
import { identityKey, profileFor } from './cast.mjs'

function blankMetric() {
  return {
    jobs: 0,
    completed: 0,
    failed: 0,
    tokens: 0,
    lastAt: null,
    roles: {},
    xp: 0,
    cleanJobs: 0,
    warnJobs: 0,
    router: { attempts: 0, valid: 0, failures: 0, contractRejects: 0, score: 0, reliability: 0 },
    competence: { samples: 0, quality: 0, efficiency: 0, composite: 0, domains: {} },
    relation: { reported: 0, confirmed: 0, unconfirmed: 0, falseAlarms: 0, lastAt: null },
    // Kosten je Job und je Versuch. `perJob` bleibt der alte Quotient aus
    // Gesamttokens und Jobzahl; `adjustedPerJob` traegt die Streuung der
    // Telemetrie-Tokens, wenn mindestens zwei Messungen vorliegen.
    cost: {
      tokens: 0, perJob: 0, samples: 0, meanPerJob: 0, cv: 0,
      lambdaK: COST_CV_LAMBDA_K, adjustedPerJob: 0, score: 0.5,
      source: 'none', reason: 'keine Messläufe',
    },
    // Risiko aus echten Zeilen: schlechtester Tail der Qualitaet (CVaR) und
    // Wilson-Untergrenze der Erfolgsquote. `quality` ist die Komponente, die
    // das Ranking liest; unter der Mindeststichprobe ist sie der Mittelwert
    // ueber alle Episoden (`qualityBasis = mean_all`).
    risk: {
      cvar: null, cvarReason: 'keine Messläufe', cvarSamples: 0, cvarTail: 0,
      cvarAlpha: 0.10, cvarMinSamples: CVAR_MIN_SAMPLES,
      mean: null, quality: null, qualityBasis: 'none', qualityReason: 'keine Messläufe',
      qualitySamples: 0,
      wilsonLower: null, wilsonReason: 'keine abgeschlossenen oder fehlgeschlagenen Jobs',
      wilsonSamples: 0, successRate: null,
    },
    // CUSUM ueber dieselbe Qualitaetsreihe. Der Level kommt aus derselben
    // `ESCALATION`-Skala wie Contract- und Budgetmetriken; er straft den Score
    // noch nicht, er macht den Abfall sichtbar und benannt.
    qualityControl: {
      level: 'unknown', state: 'no_data', s: 0, peakS: 0, h: CUSUM_H,
      mu0: CUSUM_MU0, k: CUSUM_K, alarms: 0, alarmAt: null,
      deescalationAt: null, samples: 0, reason: 'keine Messläufe',
    },
    // Gemessene Kontextguete. Sie wird gelesen und angezeigt, aber nicht
    // gewichtet: ohne echte Atomdaten und providerfeste Kalibrierung waere
    // eine Gewichtung eine Strafe nach einer erfundenen Konstante.
    context: { gamma: null, samples: 0, atoms: 0 },
  }
}

function medianOf(values) {
  const list = values.map((value) => Number(value) || 0).sort((a, b) => a - b)
  if (!list.length) return 0
  const middle = Math.floor(list.length / 2)
  return list.length % 2 ? list[middle] : (list[middle - 1] + list[middle]) / 2
}

/**
 * Messwerte je Persona. Die Bindung laeuft ueber `jobs.guild_identity_id`;
 * Altbestand ohne Bindung faellt auf Sitz 1 seines Modells zurueck. Die
 * Modell-Router-Scores bleiben die des Modells — sie werden nicht in eine
 * zweite Routing-Wahrheit umgerechnet.
 */
function metricsForIdentities(rows = []) {
  const out = new Map()
  const legacyByBase = new Map()
  for (const row of rows) {
    out.set(row.id, blankMetric())
    if ((Number(row.seat) || 1) === 1) legacyByBase.set(identityKey(row.provider, row.model), row.id)
  }
  const metricFor = (row) => {
    const id = row.guild_identity_id || legacyByBase.get(identityKey(row.provider, row.model))
    return id ? out.get(id) || null : null
  }
  const composites = new Map()
  const qualities = new Map()
  const efficiencies = new Map()
  const tokenCosts = new Map()
  const gammaValues = new Map()
  const atomTotals = new Map()
  const push = (map, key, value) => {
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(value)
  }

  const jobs = all(
    `SELECT id, provider, model, guild_identity_id, role, state, status, exit, usage, finished_at, contract_error
     FROM jobs
     WHERE provider IS NOT NULL AND model IS NOT NULL
       AND COALESCE(job_kind, 'work') != 'skill_outjob'`,
  )
  for (const job of jobs) {
    const metric = metricFor(job)
    if (!metric) continue
    metric.jobs += 1
    if (job.state === 'complete' && Number(job.exit) === 0 && !job.contract_error) metric.completed += 1
    if (job.state === 'failed' || job.state === 'cancelled' || job.state === 'blocked' ||
      (job.state === 'complete' && (Number(job.exit) !== 0 || job.contract_error))) metric.failed += 1
    const usage = parseJson(job.usage, {})
    metric.tokens += Number(usage.prompt_tokens || 0) + Number(usage.completion_tokens || 0)
    if (job.finished_at && (!metric.lastAt || String(job.finished_at) > metric.lastAt)) metric.lastAt = String(job.finished_at)
    if (job.role) metric.roles[job.role] = (metric.roles[job.role] || 0) + 1
  }

  const xpRows = all(
    `SELECT j.provider, j.model, j.guild_identity_id, l.category, l.xp_delta
     FROM progression_ledger l
     JOIN jobs j ON j.id = l.ref_id
     WHERE l.xp_delta > 0 AND l.role = j.role
       AND l.category IN ('job_success', 'job_warn')`,
  )
  for (const row of xpRows) {
    const metric = metricFor(row)
    if (!metric) continue
    metric.xp += Number(row.xp_delta) || 0
    if (row.category === 'job_success') metric.cleanJobs += 1
    if (row.category === 'job_warn') metric.warnJobs += 1
  }

  const telemetry = all(
    `SELECT t.composite_score, t.quality_score, t.efficiency_score, t.task_domain, t.tokens,
            t.context_atoms, t.context_gamma,
            j.provider, j.model, j.guild_identity_id
     FROM agent_work_telemetry t
     JOIN jobs j ON j.id = t.job_id`,
  )
  for (const row of telemetry) {
    const metric = metricFor(row)
    if (!metric) continue
    const key = row.guild_identity_id || legacyByBase.get(identityKey(row.provider, row.model))
    metric.competence.samples += 1
    push(composites, key, row.composite_score)
    push(qualities, key, row.quality_score)
    push(efficiencies, key, row.efficiency_score)
    // 0 Tokens ist keine gemessene Null, sondern eine fehlende Messung. Eine
    // 0 in die Streuung zu nehmen wuerde einen kuenstlichen Ausreisser bauen.
    if (row.tokens !== null && row.tokens !== undefined && Number(row.tokens) > 0) {
      push(tokenCosts, key, Number(row.tokens))
    }
    if (row.context_gamma !== null && row.context_gamma !== undefined && Number.isFinite(Number(row.context_gamma))) {
      push(gammaValues, key, Number(row.context_gamma))
    }
    const atomCount = Array.isArray(parseJson(row.context_atoms, [])) ? parseJson(row.context_atoms, []).length : 0
    if (atomCount) atomTotals.set(key, (atomTotals.get(key) || 0) + atomCount)
    if (row.task_domain) metric.competence.domains[row.task_domain] = (metric.competence.domains[row.task_domain] || 0) + 1
  }

  const relations = all(
    `SELECT target_id, SUM(reported) AS reported, SUM(confirmed) AS confirmed,
            SUM(false_alarms) AS false_alarms, MAX(updated_at) AS last_at
     FROM agent_relation_stats GROUP BY target_id`,
  )
  for (const row of relations) {
    const metric = out.get(row.target_id)
    if (!metric) continue
    metric.relation.reported = Number(row.reported) || 0
    metric.relation.confirmed = Number(row.confirmed) || 0
    metric.relation.unconfirmed = Math.max(0, metric.relation.reported - metric.relation.confirmed)
    metric.relation.falseAlarms = Number(row.false_alarms) || 0
    metric.relation.lastAt = row.last_at || null
  }

  for (const score of modelScores()) {
    for (const row of rows) {
      if (row.provider !== score.provider || row.model !== score.model) continue
      const metric = out.get(row.id)
      if (!metric) continue
      const attempts = Number(score.attempts) || 0
      metric.router.attempts += attempts
      metric.router.valid += Number(score.valid) || 0
      metric.router.failures += Number(score.failures) || 0
      metric.router.contractRejects += Number(score.contractRejects) || 0
      metric.router.score += (Number(score.score) || 0) * attempts
    }
  }
  for (const [id, metric] of out) {
    const attempts = metric.router.attempts
    metric.router.score = attempts ? Number((metric.router.score / attempts).toFixed(4)) : 0
    metric.router.reliability = attempts ? Number((metric.router.valid / attempts).toFixed(4)) : 0
    metric.competence.composite = Number(medianOf(composites.get(id) || []).toFixed(4))
    metric.competence.quality = Number(medianOf(qualities.get(id) || []).toFixed(4))
    metric.competence.efficiency = Number(medianOf(efficiencies.get(id) || []).toFixed(4))
    metric.cost.tokens = metric.tokens
    metric.cost.perJob = metric.jobs ? Math.round(metric.tokens / metric.jobs) : 0
    // Kosten je Versuch aus der Telemetrie (tokens je Job), nicht nur der
    // Quotient aus Gesamttokens und Jobzahl. Ohne mindestens zwei Messungen
    // bleibt der alte perJob-Wert; `source` und `reason` nennen den Fallback.
    const costSpread = spreadAdjustedCost(tokenCosts.get(id) || [])
    const useSpread = costSpread.samples >= COST_MIN_SAMPLES
    const adjustedCost = useSpread ? costSpread.adjusted : metric.cost.perJob
    metric.cost.samples = costSpread.samples
    metric.cost.meanPerJob = metric.jobs ? Math.round(costSpread.mean) : 0
    metric.cost.cv = useSpread ? costSpread.cv : 0
    metric.cost.lambdaK = COST_CV_LAMBDA_K
    metric.cost.adjustedPerJob = Math.round(adjustedCost)
    metric.cost.score = metric.jobs ? costScoreFrom(adjustedCost) : 0.5
    metric.cost.source = useSpread ? 'telemetry' : (metric.jobs ? 'perJob' : 'none')
    metric.cost.reason = useSpread ? null : (costSpread.reason || 'keine Telemetrie je Versuch')
    // Qualitaet: unterer Tail ueber der Mindeststichprobe, darunter der
    // Mittelwert ueber alle Episoden. Der Composite-Median bleibt daneben
    // stehen, ist aber nicht mehr die Komponente der gewichteten Summe.
    const qrisk = qualityRisk(qualities.get(id) || [])
    const cvar = cvarLowerTail(qualities.get(id) || [])
    const wilson = wilsonLower(metric.completed, metric.failed)
    const control = cusumQuality(qualities.get(id) || [])
    metric.risk = {
      cvar: cvar.value,
      cvarReason: cvar.reason,
      cvarSamples: cvar.n,
      cvarTail: cvar.tail,
      cvarAlpha: cvar.alpha,
      // Die Mindeststichprobe steht in der Antwort, damit die Oberflaeche
      // "n/36" schreiben kann, ohne die Zahl aus einem Grundtext zu raten.
      cvarMinSamples: CVAR_MIN_SAMPLES,
      mean: qrisk.mean,
      quality: qrisk.value,
      qualityBasis: qrisk.basis,
      qualityReason: qrisk.reason,
      qualitySamples: qrisk.n,
      wilsonLower: wilson.value,
      wilsonReason: wilson.reason,
      wilsonSamples: wilson.n,
      successRate: wilson.rate,
    }
    const gammas = gammaValues.get(id) || []
    metric.context = {
      gamma: gammas.length ? Number(medianOf(gammas).toFixed(4)) : null,
      samples: gammas.length,
      atoms: atomTotals.get(id) || 0,
    }
    metric.qualityControl = {
      level: qualityEscalationLevel(control),
      state: control.state,
      s: control.s,
      peakS: control.peakS,
      h: control.h,
      mu0: control.mu0,
      k: control.k,
      alarms: control.alarms,
      alarmAt: control.alarmAt,
      deescalationAt: control.deescalationAt,
      samples: control.n,
      reason: control.reason,
    }
  }
  return out
}

function scorePart(value) {
  return Math.max(0, Math.min(1, Number(value) || 0))
}

const RELATION_RISK_HALF_LIFE_DAYS = 30

/**
 * Bestaetigte Fremdbefunde verlieren mit der Zeit an Gewicht. Der Faktor
 * halbiert sich alle 30 Tage; ohne Datum bleibt der alte Wert stehen, statt
 * eine Frische zu erfinden. `confirmed` ist die Anzahl, nicht die Quote.
 */
export function decayedRelationRisk(confirmed, lastAt = null, now = Date.now()) {
  const count = Math.max(0, Number(confirmed) || 0)
  if (!count) return 0
  const updated = lastAt instanceof Date ? lastAt.getTime() : Date.parse(lastAt || '')
  const at = now instanceof Date ? now.getTime()
    : typeof now === 'number' ? now
      : now ? Date.parse(now) : Date.now()
  const ageDays = Number.isFinite(updated) && Number.isFinite(at)
    ? Math.max(0, (at - updated) / 86400000)
    : 0
  const factor = Math.pow(0.5, ageDays / RELATION_RISK_HALF_LIFE_DAYS)
  return Number(Math.max(0, Math.min(1, (count * factor) / 4)).toFixed(4))
}

/**
 * Gewichte der Gilde. Der Router bleibt unveraendert; hier waechst nur der
 * Anteil echter Arbeitsmessung (Kompetenz, Relation) mit der Evidenzmenge.
 * Ohne Messdaten entscheiden XP/Router, mit Messdaten das Ergebnis.
 */
export function guildWeights(identities = []) {
  const list = Array.isArray(identities) ? identities : []
  const samples = list.reduce((sum, entry) => sum + Number(entry.competence?.samples || 0), 0)
  const relationReported = list.reduce((sum, entry) => sum + Number(entry.relation?.reported || 0), 0)
  const competence = Number((0.06 + Math.min(1, samples / 120) * 0.14).toFixed(4))
  const relationRisk = Number((0.01 + Math.min(1, relationReported / 40) * 0.05).toFixed(4))
  const efficiency = 0.04
  const cost = 0.06
  const base = { xp: 0.34, router: 0.22, reliability: 0.14, jobs: 0.08, fresh: 0.04 }
  const scale = (1 - competence - relationRisk - efficiency - cost) / 0.82
  return {
    xp: Number((base.xp * scale).toFixed(4)),
    router: Number((base.router * scale).toFixed(4)),
    reliability: Number((base.reliability * scale).toFixed(4)),
    jobs: Number((base.jobs * scale).toFixed(4)),
    fresh: Number((base.fresh * scale).toFixed(4)),
    competence,
    efficiency,
    cost,
    relationRisk,
    role: 0,
    basis: { samples, relationReported, source: 'Evidenzmenge: Kompetenz/Relation wachsen, Router bleibt unveraendert' },
  }
}

/**
 * Rangfolge ohne DB. Neben XP/Router/Verlaesslichkeit/Frische zaehlen jetzt
 * die gemessene Kompetenz, Effizienz (Kosten je Job) und das Risiko aus
 * bestaetigten Fremdbefunden. `role` gewichtet die Passung fuer eine konkrete
 * Aufgabe, ohne die Basisgewichte zu verfaelschen.
 */
export function rankGuild(identities, { weights = null, role = '', taskDomain = '' } = {}) {
  const list = Array.isArray(identities) ? identities : []
  const baseWeights = weights || guildWeights(list)
  const use = { ...baseWeights }
  if (role) {
    for (const key of ['xp', 'router', 'reliability', 'jobs', 'fresh', 'competence', 'efficiency', 'cost', 'relationRisk']) {
      use[key] = Number((Number(use[key] || 0) * 0.9).toFixed(4))
    }
    use.role = 0.1
  }
  const maxXp = Math.max(1, ...list.map((entry) => Number(entry.xp) || 0))
  const maxCompleted = Math.max(1, ...list.map((entry) => Number(entry.stats?.completed) || 0))
  const freshCut = Date.now() - 14 * 24 * 60 * 60 * 1000
  return list.map((entry) => {
    const xpNorm = scorePart((Number(entry.xp) || 0) / maxXp)
    const routerNorm = scorePart(entry.router?.score)
    const reliability = scorePart(entry.router?.reliability)
    const jobsNorm = scorePart((Number(entry.stats?.completed) || 0) / maxCompleted)
    const last = Date.parse(entry.stats?.lastAt || '')
    const fresh = Number.isFinite(last) && last >= freshCut ? 1 : 0
    const samples = Number(entry.competence?.samples) || 0
    // Qualitaetskomponente: unterer Tail, nicht der Median des Composites.
    // `qualityBasis` sagt, ob CVaR oder der benannte Mittelwert-Fallback gilt.
    const qualitySamples = Number(entry.risk?.qualitySamples ?? entry.risk?.cvarSamples ?? samples) || 0
    const qualityFromRisk = entry.risk?.quality === null || entry.risk?.quality === undefined
      ? Number.NaN : Number(entry.risk.quality)
    const qualityFromMean = entry.risk?.mean === null || entry.risk?.mean === undefined
      ? Number.NaN : Number(entry.risk.mean)
    let qualityValue = 0
    let qualityBasis = 'none'
    if (qualitySamples > 0) {
      if (Number.isFinite(qualityFromRisk) && qualityFromRisk >= 0) {
        qualityValue = qualityFromRisk
        qualityBasis = String(entry.risk?.qualityBasis || (entry.risk?.cvar !== null ? 'cvar' : 'mean_all'))
      } else if (Number.isFinite(qualityFromMean) && qualityFromMean >= 0) {
        qualityValue = qualityFromMean
        qualityBasis = 'mean_all'
      } else if (Number.isFinite(Number(entry.competence?.quality))) {
        qualityValue = Number(entry.competence.quality)
        qualityBasis = 'mean_all'
      } else if (Number.isFinite(Number(entry.competence?.composite))) {
        qualityValue = Number(entry.competence.composite)
        qualityBasis = 'composite_fallback'
      }
    }
    const competence = samples ? scorePart(qualityValue) : 0
    const efficiency = samples ? scorePart(entry.competence?.efficiency) : 0
    // Kosten: adjustierter Wert aus der Telemetrie, sonst der alte Quotient.
    const costAdjusted = Number(entry.cost?.adjustedPerJob)
    const costHasSpread = Number(entry.cost?.samples) >= COST_MIN_SAMPLES && Number.isFinite(costAdjusted)
    const costValue = costHasSpread ? costAdjusted : (Number(entry.cost?.perJob) || 0)
    const costScore = Number(entry.stats?.jobs) ? costScoreFrom(costValue) : 0.5
    const relationRisk = decayedRelationRisk(entry.relation?.confirmed, entry.relation?.lastAt)
    const roleFit = role ? (entry.role === role ? 1 : 0.35) : 0
    const domainSamples = taskDomain ? Number(entry.competence?.domains?.[taskDomain] || 0) : 0
    const taskBonus = taskDomain ? Math.min(0.06, domainSamples * 0.01) : 0
    const score = Number((
      xpNorm * use.xp +
      routerNorm * use.router +
      reliability * use.reliability +
      jobsNorm * use.jobs +
      fresh * use.fresh +
      competence * use.competence +
      efficiency * use.efficiency +
      costScore * use.cost +
      roleFit * (use.role || 0) +
      taskBonus -
      relationRisk * use.relationRisk
    ).toFixed(4))
    const parts = []
    if (entry.xp > 0) parts.push(`XP ${entry.xp}`)
    if (entry.router?.attempts > 0) parts.push(`Router ${entry.router.valid}/${entry.router.attempts} (${Math.round(reliability * 100)}%)`)
    if (entry.stats?.completed > 0) parts.push(`${entry.stats.completed} sauber`)
    if (samples > 0) parts.push(`${samples} Messläufe · ${Math.round(competence * 100)}% ${qualityBasis === 'cvar' ? 'CVaR' : 'Mittel'}`)
    if (costHasSpread) parts.push(`Kosten ${Math.round(costValue)} · CV ${Math.round((Number(entry.cost?.cv) || 0) * 100)} %`)
    if (entry.relation?.confirmed > 0) parts.push(`${entry.relation.confirmed} bestätigte Befunde`)
    if (role && entry.role === role) parts.push(`Rolle ${role}`)
    if (!parts.length) parts.push('Noch keine Messdaten · Rolle als Tie-Break')
    return {
      ...entry,
      score,
      scoreParts: {
        xp: Number(xpNorm.toFixed(4)),
        router: Number(routerNorm.toFixed(4)),
        reliability,
        jobs: Number(jobsNorm.toFixed(4)),
        fresh,
        competence: Number(competence.toFixed(4)),
        qualityValue: Number(scorePart(qualityValue).toFixed(4)),
        qualityBasis,
        efficiency: Number(efficiency.toFixed(4)),
        cost: Number(costScore.toFixed(4)),
        costAdjusted: Number(costValue.toFixed(4)),
        costCV: Number(Number(entry.cost?.cv) || 0),
        costSource: String(entry.cost?.source || (costHasSpread ? 'telemetry' : 'perJob')),
        relationRisk: Number(relationRisk.toFixed(4)),
        roleFit: Number(roleFit.toFixed(4)),
        taskBonus: Number(taskBonus.toFixed(4)),
      },
      reason: parts.join(' · '),
      weights: use,
    }
  }).sort((a, b) => b.score - a.score || b.xp - a.xp || String(a.key).localeCompare(String(b.key)))
}

/**
 * Room-Mannschaft: erst die Handwahl, dann je Rolle der Beste, dann auffuellen.
 * Maximal TEAM_SIZE (12). Die frueheren sechs Slots waren eine Buehnenregel,
 * keine Kapazitaetsgrenze.
 */
export function selectGuildTeam(ranked, sizeOrOptions = TEAM_SIZE) {
  const options = sizeOrOptions && typeof sizeOrOptions === 'object'
    ? sizeOrOptions
    : { size: sizeOrOptions }
  const size = Math.max(1, Math.min(TEAM_SIZE, Number(options.size) || TEAM_SIZE))
  const pins = options.pins instanceof Map ? options.pins : new Map(Object.entries(options.pins || {}))
  const list = Array.isArray(ranked) ? ranked : []
  const selected = []
  const roles = new Set()
  const add = (entry) => {
    if (!entry || selected.length >= size || selected.includes(entry)) return
    selected.push(entry)
    if (entry.role) roles.add(entry.role)
  }
  for (const identityId of pins.values()) {
    add(list.find((entry) => entry.id === identityId || entry.key === identityId))
  }
  for (const entry of list) {
    if (selected.length >= size) break
    if (!entry.role || roles.has(entry.role)) continue
    add(entry)
  }
  for (const entry of list) {
    if (selected.length >= size) break
    add(entry)
  }
  return selected.slice(0, size).map((entry, index) => ({ ...entry, slot: index + 1 }))
}

/**
 * Leichte Fassung fuer die Auswahl: keine Linien, Skills oder Buehnentexte.
 * Die Auswahl laeuft bei jedem Jobstart; teure UI-Projektion gehoert in den
 * Snapshot, nicht in den heissen Pfad.
 */
function measureIdentities(rows, metrics) {
  return rows.map((row) => {
    const metric = metrics.get(row.id) || blankMetric()
    const lvl = levelForXp(metric.xp, LEVEL_THRESHOLDS_BASE)
    return {
      id: row.id,
      key: row.identity_key,
      provider: row.provider,
      model: row.model,
      seat: Number(row.seat) || 1,
      name: row.name,
      role: row.role,
      roleLabel: profileFor(row.role).label,
      xp: metric.xp,
      level: lvl.level,
      stats: {
        jobs: metric.jobs,
        completed: metric.completed,
        failed: metric.failed,
        tokens: metric.tokens,
        lastAt: metric.lastAt,
        roles: metric.roles,
      },
      router: metric.router,
      competence: metric.competence,
      relation: metric.relation,
      cost: metric.cost,
      risk: metric.risk,
      qualityControl: metric.qualityControl,
      context: metric.context,
      reason: '',
      active: true,
    }
  })
}

export { blankMetric, metricsForIdentities, measureIdentities }
