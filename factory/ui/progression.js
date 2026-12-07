// Reine Progressions-Ansichten fuer Schwarm, Buehne und Akte.
// Alle XP-, Level-, Meilenstein- und Belegdaten stammen aus /api/progression
// oder echten terminalen DB-Ergebnissen — niemals aus Polls oder Renderzyklen.
import { esc } from '/ui/core.js'
import { fmtNum, fmtTime } from '/ui/format.js'

export function buildProgressionIndex(progSnapshot = null) {
  const byAgent = new Map()
  const byRole = new Map()
  if (!progSnapshot || typeof progSnapshot !== 'object') {
    return { byAgent, byRole, swarm: null, calibration: null }
  }
  for (const [id, prof] of Object.entries(progSnapshot.agents || {})) {
    byAgent.set(id, prof)
  }
  for (const [role, prof] of Object.entries(progSnapshot.roles || {})) {
    byRole.set(role, prof)
  }
  return {
    byAgent,
    byRole,
    swarm: progSnapshot.swarm || null,
    calibration: progSnapshot.calibration || null,
  }
}

export function progressionForNode(agent, progIndex) {
  if (!agent || !progIndex) return null
  const prof = progIndex.byAgent?.get(agent.id) || progIndex.byRole?.get(agent.role) || null
  if (!prof) return null
  return {
    xp: Number(prof.xp || 0),
    level: Number(prof.level || 1),
    progressPct: Number(prof.progressPct || 0),
    nextThreshold: prof.nextThreshold ?? null,
    milestones: Array.isArray(prof.milestones) ? prof.milestones : [],
    receiptSummary: prof.receiptSummary || { fullChains: 0, pingsAnswered: 0 },
    latestReward: prof.latestReward || null,
  }
}

export function deriveSwarmProgress(progSnapshot = null, teamSlots = []) {
  const swarm = progSnapshot?.swarm || {}
  const activeSlots = (teamSlots || []).filter((s) => s.jobsTotal > 0 || s.xp > 0)
  return {
    totalXp: Number(swarm.totalXp || 0),
    avgLevel: Number(swarm.avgLevel || 1),
    cleanJobs: Number(swarm.cleanJobs || 0),
    receiptChains: Number(swarm.receiptChains || 0),
    missionStages: Number(swarm.missionStages || 0),
    failedExperiences: Number(swarm.failedExperiences || 0),
    activeRoles: Number(swarm.activeRoles || activeSlots.length),
    calibrationBasis: progSnapshot?.calibration?.basis || 'default_baseline',
    thresholds: progSnapshot?.calibration?.thresholds || [0, 40, 140, 320],
  }
}

export function renderProgressionAkteMarkup(progResponse) {
  const p = progResponse?.profile
  if (!p) {
    return '<h2>Progression</h2><div class="meta">Noch keine Progressionsdaten erfasst.</div>'
  }
  const cal = progResponse?.calibration || {}
  const nextTxt = p.nextThreshold !== null && p.nextThreshold !== undefined
    ? `${fmtNum(p.xp)} / ${fmtNum(p.nextThreshold)} XP (${p.progressPct}%)`
    : `${fmtNum(p.xp)} XP (Maximalstufe)`
  const milestonesHtml = (p.milestones || []).length
    ? '<div class="milestone-list">' + p.milestones.map((m) =>
        '<span class="milestone-pill">' + esc(m.label) + '</span>').join('') + '</div>'
    : '<div class="meta">Noch keine Meilensteine abgeschlossen.</div>'

  const history = Array.isArray(p.history) ? p.history : []
  const historyHtml = history.length
    ? '<div class="hist">' + history.map((h) => {
        const xpTag = h.xpDelta > 0 ? `+${h.xpDelta} XP` : '0 XP · Historie'
        const cls = h.xpDelta > 0 ? 'xp-pos' : 'xp-zero'
        const evRef = h.eventId ? `#${h.eventId}` : 'DB'
        return '<div class="hist-row prog-row">' +
          '<b title="' + esc(h.sourceKey) + '">' + esc(h.reason) + '</b>' +
          '<span class="' + cls + '">' + esc(xpTag) + '</span>' +
          '<span>' + esc(evRef) + (h.refId ? ' · ' + esc(String(h.refId).slice(-8)) : '') + '</span>' +
          '<span>' + fmtTime(h.createdAt) + '</span>' +
        '</div>'
      }).join('') + '</div>'
    : '<div class="meta">Noch keine terminalen Ereignisse verbucht. Polls, Render und Fehler geben keine Erfolgs-XP.</div>'

  return '<h2>Progression & Erfahrung</h2>' +
    '<div class="kv">' +
      '<span>Level</span><span>Level ' + esc(String(p.level)) + ' / 4</span>' +
      '<span>XP</span><span>' + esc(nextTxt) + '</span>' +
      '<span>Belegketten</span><span>' + esc(String(p.receiptSummary?.fullChains || 0)) + ' vollstaendig · ' + esc(String(p.receiptSummary?.pingsAnswered || 0)) + ' beantwortet</span>' +
      '<span>Schwellen</span><span>' + esc((cal.thresholds || [0, 40, 140, 320]).join(' / ')) + ' (' + esc(cal.basis || 'baseline') + ')</span>' +
    '</div>' +
    '<div class="xp-bar"><i style="width:' + Math.max(2, Math.min(100, Number(p.progressPct || 0))) + '%"></i></div>' +
    '<h2>Meilensteine</h2>' + milestonesHtml +
    '<h2>Warum hat dieser Agent XP erhalten?</h2>' +
    '<div class="meta" style="margin-bottom:6px">Nur echte terminale Ergebnisse (Erfolg, saubere Delegation, Belegkette, Mission-Stufe). Fehler erscheinen ohne Erfolgs-XP.</div>' +
    historyHtml
}
