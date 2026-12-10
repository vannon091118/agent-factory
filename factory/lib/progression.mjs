// Progressionsdomaene: deterministische Ableitung und persistentes Ledger fuer
// Agentenprofile, XP, Level 1-4, Meilensteine, Belegketten und Quellenreferenzen.
// Keine XP fuer Polls, Renderzyklen, Atmosphaere oder Fehler/Abbrueche.
import { all, get, run, tx } from './db.mjs'
import { nowIso } from './store.mjs'
import { buildSkillPoolView, recentSkillActivations, recentSkillImpulses, syncSkillImpulses } from './skills.mjs'
import { emitEvent } from './events/emit.mjs'

export const XP_RULES = Object.freeze({
  job_success: Object.freeze({ xp: 25, label: 'Auftrag sauber abgeschlossen' }),
  job_verified_bonus: Object.freeze({ xp: 5, label: 'Valider Contract & Output-Nachweis' }),
  job_warn: Object.freeze({ xp: 10, label: 'Abschluss mit Warnungen (complete_with_errors)' }),
  clean_delegation: Object.freeze({ xp: 15, label: 'Saubere Delegation an Kind-Auftrag' }),
  receipt_chain_complete: Object.freeze({ xp: 12, label: 'Vollstaendige Belegkette durchlaufen' }),
  ping_answered: Object.freeze({ xp: 8, label: 'Offener Ping beantwortet' }),
  mission_stage_verified: Object.freeze({ xp: 20, label: 'Nachgewiesene Mission-Stufe abgeschlossen' }),
  job_failed: Object.freeze({ xp: 0, label: 'Fehlgeschlagen — Aktivitaet ohne Erfolgs-XP' }),
  job_cancelled: Object.freeze({ xp: 0, label: 'Abgebrochen — Aktivitaet ohne Erfolgs-XP' }),
  job_blocked: Object.freeze({ xp: 0, label: 'Blockiert — Aktivitaet ohne Erfolgs-XP' }),
})

export const LEVEL_THRESHOLDS_BASE = Object.freeze([0, 40, 140, 320])

export const MILESTONE_DEFS = Object.freeze([
  { id: 'first_clean_job', label: 'Erster sauberer Abschluss', test: (s) => s.cleanJobs >= 1 },
  { id: 'clean_delegation', label: 'Saubere Delegation', test: (s) => s.delegations >= 1 },
  { id: 'full_receipt_chain', label: 'Vollstaendige Belegkette', test: (s) => s.receiptChains >= 1 },
  { id: 'mission_contributor', label: 'Missions-Stufe bewiesen', test: (s) => s.missionStages >= 1 },
  { id: 'streak_three', label: '3 saubere Abschluesse', test: (s) => s.cleanJobs >= 3 },
  { id: 'veteran_ten', label: '10 bewiesene Beitraege', test: (s) => s.cleanJobs + s.delegations + s.missionStages >= 10 },
])

function safeParse(raw, fallback = {}) {
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

export function calibrateLevelThresholds(historyStats = {}) {
  const sampleJobs = Number(historyStats.sampleJobs || 0)
  const medianRoleXp = Number(historyStats.medianRoleXp || 0)
  if (sampleJobs < 12 || medianRoleXp <= 0) {
    return {
      thresholds: [...LEVEL_THRESHOLDS_BASE],
      basis: sampleJobs > 0 ? 'calibrated_baseline' : 'default_baseline',
      sampleJobs,
      medianRoleXp,
    }
  }
  // Skaliert Level 2-4 moderat am historischen Rollen-Median, ohne unter sinnvolle Mindestgrenzen zu fallen.
  const l2 = Math.max(30, Math.min(90, Math.round(medianRoleXp * 0.85)))
  const l3 = Math.max(l2 + 70, Math.min(280, Math.round(medianRoleXp * 2.4)))
  const l4 = Math.max(l3 + 120, Math.min(600, Math.round(medianRoleXp * 4.8)))
  return {
    thresholds: [0, l2, l3, l4],
    basis: 'history_median_calibrated',
    sampleJobs,
    medianRoleXp,
  }
}

export function levelForXp(xp, thresholds = LEVEL_THRESHOLDS_BASE) {
  const n = Math.max(0, Number(xp) || 0)
  const [t1, t2, t3, t4] = thresholds
  if (n >= t4) {
    return { level: 4, currentFloor: t4, nextThreshold: null, progressPct: 100 }
  }
  if (n >= t3) {
    return {
      level: 3,
      currentFloor: t3,
      nextThreshold: t4,
      progressPct: Math.min(99, Math.round(((n - t3) / Math.max(1, t4 - t3)) * 100)),
    }
  }
  if (n >= t2) {
    return {
      level: 2,
      currentFloor: t2,
      nextThreshold: t3,
      progressPct: Math.min(99, Math.round(((n - t2) / Math.max(1, t3 - t2)) * 100)),
    }
  }
  return {
    level: 1,
    currentFloor: t1,
    nextThreshold: t2,
    progressPct: Math.min(99, Math.round((n / Math.max(1, t2)) * 100)),
  }
}

function buildEventLookup() {
  const jobEndSeq = new Map()
  const missionStageSeq = new Map()
  const boardAnswerSeq = new Map()
  const rows = all(
    `SELECT seq, type, data FROM events
     WHERE type IN ('job.end', 'mission.stage', 'mission.complete', 'board.answered', 'board.comment')
     ORDER BY seq DESC LIMIT 2000`,
  )
  for (const row of rows) {
    const data = safeParse(row.data, {})
    const seq = Number(row.seq)
    if (row.type === 'job.end' && data.jobId && !jobEndSeq.has(data.jobId)) {
      jobEndSeq.set(String(data.jobId), seq)
    } else if (row.type === 'mission.stage' && data.missionId && data.stage) {
      const k = `${data.missionId}:${data.stage}`
      if (!missionStageSeq.has(k)) missionStageSeq.set(k, seq)
    } else if ((row.type === 'board.answered' || row.type === 'board.comment') && data.threadId) {
      const role = data.role || data.author
      const k = `${data.threadId}:${role}`
      if (role && !boardAnswerSeq.has(k)) boardAnswerSeq.set(k, seq)
    }
  }
  return { jobEndSeq, missionStageSeq, boardAnswerSeq }
}

// Ein Stufen-Aufstieg ist ein Fakt, kein UI-Effekt. Er wird dort geschrieben,
// wo die XP gebucht werden: an der Ledger-Zeile, die die Schwelle reisst. Der
// Zeitstempel ist die Zeit dieser Zeile, der Schluessel macht den Sync
// idempotent. Ohne Agenten-Zeile gibt es keinen Aufstieg und kein Ereignis.
function publishLevelUps() {
  const rows = all(
    'SELECT id, source_key, agent_id, role, xp_delta, created_at FROM progression_ledger ORDER BY created_at ASC, id ASC',
  )
  if (!rows.length) return 0
  const totalJobs = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE COALESCE(job_kind, 'work') != 'skill_outjob' AND state IN ('complete', 'failed', 'cancelled', 'blocked')")?.n || 0)
  const xpByRole = new Map()
  for (const row of rows) {
    xpByRole.set(row.role, (xpByRole.get(row.role) || 0) + Number(row.xp_delta || 0))
  }
  const positive = [...xpByRole.values()].filter((value) => value > 0).sort((a, b) => a - b)
  const medianRoleXp = positive.length ? positive[Math.floor(positive.length / 2)] : 0
  const thresholds = calibrateLevelThresholds({ sampleJobs: totalJobs, medianRoleXp }).thresholds
  const agents = all('SELECT id, role FROM agents ORDER BY created_at ASC, rowid ASC')
  let written = 0
  for (const agent of agents) {
    // Dieselbe Rechnung wie die Snapshot-Sicht: eigene Zeilen plus die
    // rollenweiten Buchungen ohne agent_id.
    const series = rows
      .filter((row) => row.agent_id === agent.id || (!row.agent_id && row.role === agent.role))
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)) || a.id - b.id)
    let xp = 0
    let level = 1
    for (const entry of series) {
      xp += Number(entry.xp_delta || 0)
      const reached = levelForXp(xp, thresholds).level
      while (level < reached) {
        level += 1
        const key = `evt:progression.level_up:${agent.id}:${level}`
        if (get('SELECT seq FROM events WHERE dedupe_key = ? LIMIT 1', key)) continue
        emitEvent('progression.level_up', {
          agentId: agent.id,
          role: agent.role,
          level,
          xp,
          sourceKey: entry.source_key,
          ledgerId: entry.id,
        }, {
          at: entry.created_at,
          dedupeKey: key,
          correlationId: `agent:${agent.id}`,
        })
        written += 1
      }
    }
  }
  return written
}

export function syncProgression() {
  const { jobEndSeq, missionStageSeq, boardAnswerSeq } = buildEventLookup()
  const jobs = all('SELECT * FROM jobs ORDER BY created_at ASC')
  const jobById = new Map(jobs.map((j) => [j.id, j]))
  const receipts = all('SELECT * FROM receipts')
  const stages = all('SELECT * FROM mission_stages')

  let inserted = 0
  tx(() => {
    for (const job of jobs) {
      if (String(job.job_kind || 'work') === 'skill_outjob') continue
      const state = String(job.state || '')
      const isTerminal = ['complete', 'failed', 'cancelled', 'blocked'].includes(state)
      if (!isTerminal) continue

      const eventId = jobEndSeq.get(job.id) ?? null
      const usage = safeParse(job.usage, {})
      const hasTokens = Number(usage.prompt_tokens || 0) + Number(usage.completion_tokens || 0) > 0
      const createdAt = job.finished_at || job.created_at || nowIso()

      if (state === 'complete' && Number(job.exit) === 0 && !job.contract_error) {
        if (job.status === 'complete_with_errors') {
          const res = run(
            `INSERT OR IGNORE INTO progression_ledger
             (source_key, event_id, agent_id, role, category, xp_delta, outcome, reason, ref_id, meta, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            `job:${job.id}`,
            eventId,
            job.agent_id || null,
            job.role,
            'job_warn',
            XP_RULES.job_warn.xp,
            'warning',
            `${XP_RULES.job_warn.label} (${job.id.slice(-8)})`,
            job.id,
            JSON.stringify({ exit: job.exit, status: job.status }),
            createdAt,
          )
          if (res.changes) inserted += 1
        } else {
          const bonus = job.contract && hasTokens ? XP_RULES.job_verified_bonus.xp : 0
          const totalXp = XP_RULES.job_success.xp + bonus
          const reason = bonus
            ? `${XP_RULES.job_success.label} + Contract/Output-Nachweis (${job.id.slice(-8)})`
            : `${XP_RULES.job_success.label} (${job.id.slice(-8)})`
          const res = run(
            `INSERT OR IGNORE INTO progression_ledger
             (source_key, event_id, agent_id, role, category, xp_delta, outcome, reason, ref_id, meta, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            `job:${job.id}`,
            eventId,
            job.agent_id || null,
            job.role,
            'job_success',
            totalXp,
            'success',
            reason,
            job.id,
            JSON.stringify({ exit: 0, contractBonus: bonus }),
            createdAt,
          )
          if (res.changes) inserted += 1

          if (job.parent_id) {
            const parent = jobById.get(job.parent_id)
            if (parent && parent.role !== job.role) {
              const delRes = run(
                `INSERT OR IGNORE INTO progression_ledger
                 (source_key, event_id, agent_id, role, category, xp_delta, outcome, reason, ref_id, meta, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                `delegation:${parent.id}:${job.id}`,
                eventId,
                parent.agent_id || null,
                parent.role,
                'clean_delegation',
                XP_RULES.clean_delegation.xp,
                'success',
                `${XP_RULES.clean_delegation.label}: ${parent.role} → ${job.role}`,
                job.id,
                JSON.stringify({ parentJobId: parent.id, childJobId: job.id, childRole: job.role }),
                createdAt,
              )
              if (delRes.changes) inserted += 1
            }
          }
        }
      } else {
        // Fehler, Abbruch und Blockade geben ausdruecklich 0 Erfolgs-XP, bleiben
        // aber als nachvollziehbare Erfahrung in der Historie sichtbar.
        const category = state === 'cancelled' || Number(job.exit) === 98
          ? 'job_cancelled'
          : state === 'blocked' || Number(job.exit) === 96
            ? 'job_blocked'
            : 'job_failed'
        const rule = XP_RULES[category]
        const res = run(
          `INSERT OR IGNORE INTO progression_ledger
           (source_key, event_id, agent_id, role, category, xp_delta, outcome, reason, ref_id, meta, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          `job:${job.id}`,
          eventId,
          job.agent_id || null,
          job.role,
          category,
          0,
          'experience_only',
          `${rule.label} (${job.id.slice(-8)}, Exit ${job.exit ?? '—'})`,
          job.id,
          JSON.stringify({ state, exit: job.exit ?? null, contractError: job.contract_error || null }),
          createdAt,
        )
        if (res.changes) inserted += 1
      }
    }

    for (const r of receipts) {
      if (!r.answered_at) continue
      const fullChain = Boolean(r.delivered_at && r.fetched_at && r.seen_at && r.answered_at)
      const category = fullChain ? 'receipt_chain_complete' : 'ping_answered'
      const rule = XP_RULES[category]
      const eventId = boardAnswerSeq.get(`${r.thread_id}:${r.role}`) ?? null
      const res = run(
        `INSERT OR IGNORE INTO progression_ledger
         (source_key, event_id, agent_id, role, category, xp_delta, outcome, reason, ref_id, meta, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        `receipt:${r.thread_id}:${r.role}`,
        eventId,
        null,
        r.role,
        category,
        rule.xp,
        'success',
        `${rule.label} (Thread ${String(r.thread_id).slice(-6)})`,
        r.thread_id,
        JSON.stringify({ fullChain, deliveredAt: r.delivered_at, fetchedAt: r.fetched_at, seenAt: r.seen_at, answeredAt: r.answered_at }),
        r.answered_at,
      )
      if (res.changes) inserted += 1
    }

    for (const st of stages) {
      if (st.state !== 'complete' || !st.job_id) continue
      const job = jobById.get(st.job_id)
      if (!job || job.state !== 'complete' || Number(job.exit) !== 0 || job.contract_error) continue
      const eventId = missionStageSeq.get(`${st.mission_id}:${st.stage}`) ?? jobEndSeq.get(st.job_id) ?? null
      const res = run(
        `INSERT OR IGNORE INTO progression_ledger
         (source_key, event_id, agent_id, role, category, xp_delta, outcome, reason, ref_id, meta, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        `mission_stage:${st.mission_id}:${st.stage}`,
        eventId,
        job.agent_id || null,
        job.role,
        'mission_stage_verified',
        XP_RULES.mission_stage_verified.xp,
        'success',
        `${XP_RULES.mission_stage_verified.label}: ${st.stage}`,
        st.mission_id,
        JSON.stringify({ stage: st.stage, jobId: st.job_id }),
        st.updated_at || nowIso(),
      )
      if (res.changes) inserted += 1
    }
  })

  const levelUps = publishLevelUps()
  const skillSync = syncSkillImpulses({ jobs, stages, endEvents: jobEndSeq })
  return { inserted, levelUps, skillImpulsesInserted: skillSync.inserted, skillTelemetryInserted: skillSync.telemetryInserted, skillImpulses: skillSync.impulses }
}

function summarizeEntries(entries, thresholds) {
  let xp = 0
  let cleanJobs = 0
  let warnJobs = 0
  let failedExperiences = 0
  let delegations = 0
  let receiptChains = 0
  let pingsAnswered = 0
  let missionStages = 0

  for (const e of entries) {
    xp += Number(e.xp_delta || 0)
    if (e.category === 'job_success') cleanJobs += 1
    else if (e.category === 'job_warn') warnJobs += 1
    else if (e.category === 'clean_delegation') delegations += 1
    else if (e.category === 'receipt_chain_complete') receiptChains += 1
    else if (e.category === 'ping_answered') pingsAnswered += 1
    else if (e.category === 'mission_stage_verified') missionStages += 1
    else if (e.outcome === 'experience_only') failedExperiences += 1
  }

  const lvl = levelForXp(xp, thresholds)
  const stats = { xp, cleanJobs, warnJobs, failedExperiences, delegations, receiptChains, pingsAnswered, missionStages }
  const milestones = MILESTONE_DEFS
    .filter((m) => m.test(stats))
    .map((m) => ({ id: m.id, label: m.label }))

  const history = entries.slice(-25).reverse().map((e) => ({
    id: Number(e.id),
    sourceKey: e.source_key,
    eventId: e.event_id !== null && e.event_id !== undefined ? Number(e.event_id) : null,
    agentId: e.agent_id || null,
    role: e.role,
    category: e.category,
    xpDelta: Number(e.xp_delta || 0),
    outcome: e.outcome,
    reason: e.reason,
    refId: e.ref_id || null,
    meta: safeParse(e.meta, {}),
    createdAt: e.created_at,
  }))

  return {
    xp,
    ...lvl,
    stats,
    milestones,
    receiptSummary: {
      fullChains: receiptChains,
      pingsAnswered,
    },
    latestReward: history.find((h) => h.xpDelta > 0) || history[0] || null,
    history,
  }
}

export function progressionSnapshot() {
  syncProgression()

  const rows = all('SELECT * FROM progression_ledger ORDER BY created_at ASC, id ASC')
  const agents = all('SELECT id, role, owner, state, jobs, tokens, created_at FROM agents ORDER BY created_at ASC')
  const totalJobs = Number(get("SELECT COUNT(*) AS n FROM jobs WHERE COALESCE(job_kind, 'work') != 'skill_outjob' AND state IN ('complete', 'failed', 'cancelled', 'blocked')")?.n || 0)

  const xpByRoleRaw = new Map()
  for (const r of rows) {
    xpByRoleRaw.set(r.role, (xpByRoleRaw.get(r.role) || 0) + Number(r.xp_delta || 0))
  }
  const positiveRoleXps = [...xpByRoleRaw.values()].filter((v) => v > 0).sort((a, b) => a - b)
  const medianRoleXp = positiveRoleXps.length
    ? positiveRoleXps[Math.floor(positiveRoleXps.length / 2)]
    : 0
  const calibration = calibrateLevelThresholds({ sampleJobs: totalJobs, medianRoleXp })

  const byRoleEntries = new Map()
  const byAgentEntries = new Map()
  for (const r of rows) {
    if (!byRoleEntries.has(r.role)) byRoleEntries.set(r.role, [])
    byRoleEntries.get(r.role).push(r)
    if (r.agent_id) {
      if (!byAgentEntries.has(r.agent_id)) byAgentEntries.set(r.agent_id, [])
      byAgentEntries.get(r.agent_id).push(r)
    }
  }

  const roles = {}
  for (const [role, entries] of byRoleEntries.entries()) {
    const summary = summarizeEntries(entries, calibration.thresholds)
    const primaryAgent = agents.find((a) => a.role === role && a.state === 'active') || agents.find((a) => a.role === role)
    const skillPool = buildSkillPoolView(primaryAgent ? primaryAgent.id : `role-${role}`, role, summary.level)
    roles[role] = { ...summary, skillPool }
  }

  const byAgent = {}
  for (const a of agents) {
    const specific = byAgentEntries.get(a.id) || []
    // Belegketten- und Legacy-Rollenbuchungen (agent_id NULL) fliessen nachvollziehbar
    // in die aktive Rollen-Sicht ein, ohne Duplikate zu zaehlen.
    const sharedRoleOnly = (byRoleEntries.get(a.role) || []).filter((r) => !r.agent_id)
    const combined = [...specific, ...sharedRoleOnly].sort((x, y) => String(x.created_at).localeCompare(String(y.created_at)) || x.id - y.id)
    const summary = summarizeEntries(combined, calibration.thresholds)
    const skillPool = buildSkillPoolView(a.id, a.role, summary.level)
    byAgent[a.id] = {
      agentId: a.id,
      role: a.role,
      owner: a.owner,
      state: a.state,
      ...summary,
      skillPool,
    }
  }

  const totalXp = rows.reduce((s, r) => s + Number(r.xp_delta || 0), 0)
  const activeProfiles = Object.values(roles)
  const agentPools = Object.values(byAgent).map((p) => p.skillPool).filter(Boolean)
  const skillsCount = agentPools.reduce((sum, pool) => sum + Number(pool.used || 0), 0)
  const secretPowers = agentPools.reduce((sum, pool) => sum + (pool.skills || []).filter((skill) => skill.isSecretPower).length, 0)
  const fusionReadyAgents = agentPools.filter((pool) => pool.fusionReady).length
  const avgLevel = activeProfiles.length
    ? Number((activeProfiles.reduce((s, p) => s + p.level, 0) / activeProfiles.length).toFixed(2))
    : 1

  return {
    ok: true,
    calibration,
    swarm: {
      totalXp,
      avgLevel,
      ledgerEntries: rows.length,
      activeRoles: activeProfiles.length,
      cleanJobs: activeProfiles.reduce((s, p) => s + p.stats.cleanJobs, 0),
      receiptChains: activeProfiles.reduce((s, p) => s + p.stats.receiptChains, 0),
      missionStages: activeProfiles.reduce((s, p) => s + p.stats.missionStages, 0),
      failedExperiences: activeProfiles.reduce((s, p) => s + p.stats.failedExperiences, 0),
      skillsCount,
      secretPowers,
      fusionReadyAgents,
    },
    roles,
    agents: byAgent,
    recentImpulses: recentSkillImpulses(30),
    recentActivations: recentSkillActivations(30),
  }
}

export function agentProgression(agentId) {
  const snap = progressionSnapshot()
  const direct = snap.agents[agentId]
  if (direct) {
    return { ok: true, calibration: snap.calibration, profile: direct }
  }
  const agentRow = get('SELECT id, role, owner, state FROM agents WHERE id = ?', agentId)
  if (!agentRow) {
    throw Object.assign(new Error('Agent unbekannt'), { code: 'not_found' })
  }
  return {
    ok: true,
    calibration: snap.calibration,
    profile: {
      agentId: agentRow.id,
      role: agentRow.role,
      owner: agentRow.owner,
      state: agentRow.state,
      ...summarizeEntries([], snap.calibration.thresholds),
      skillPool: buildSkillPoolView(agentRow.id, agentRow.role),
    },
  }
}
