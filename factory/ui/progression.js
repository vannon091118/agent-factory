// Reine Progressions-Ansichten fuer Schwarm, Buehne und Akte.
// Alle XP-, Level-, Skill-Pool-, Fusions- und Belegdaten stammen aus /api/progression
// oder echten terminalen DB-Ergebnissen — niemals aus Polls oder Renderzyklen.
import { esc } from '/ui/core.js'
import { fmtNum, fmtTime } from '/ui/format.js'

export function buildProgressionIndex(progSnapshot = null) {
  const byAgent = new Map()
  const byRole = new Map()
  if (!progSnapshot || typeof progSnapshot !== 'object') {
    return { byAgent, byRole, swarm: null, calibration: null, recentImpulses: [] }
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
    recentImpulses: Array.isArray(progSnapshot.recentImpulses) ? progSnapshot.recentImpulses : [],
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
    skillPool: prof.skillPool || null,
  }
}

export function deriveNodeSkillBadge(agent, skillPool = null, recentEvents = [], now = Date.now()) {
  if (!agent) return null
  const TTL_MS = 24000
  const evMatch = [...(recentEvents || [])].reverse().find((ev) => {
    const type = String(ev?.type || '')
    if (!type.startsWith('skill.') || type === 'skill.prefs') return false
    const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
    const matchesAgent = (p.agentId && p.agentId === agent.id) || (!p.agentId && p.role === agent.role)
    if (!matchesAgent) return false
    const ts = ev.t ? new Date(ev.t).getTime() : now
    return Number.isFinite(ts) && now - ts < TTL_MS
  })

  if (evMatch) {
    const p = evMatch.payload && typeof evMatch.payload === 'object' ? evMatch.payload : evMatch
    if (evMatch.type === 'skill.fused') {
      return { kind: 'fused', text: '⚡ Secret Power!', key: `ev-${evMatch.id}` }
    }
    if (evMatch.type === 'skill.learned') {
      return { kind: 'learned', text: `+Skill: ${p.skillName || 'Neu'}`, key: `ev-${evMatch.id}` }
    }
    if (evMatch.type === 'skill.upgraded') {
      return { kind: 'upgraded', text: `Upgrade → Lv.${p.newLevel || 2}`, key: `ev-${evMatch.id}` }
    }
  }

  const imp = skillPool?.latestImpulse || null
  if (imp && imp.createdAt) {
    const ts = new Date(imp.createdAt).getTime()
    if (Number.isFinite(ts) && now - ts < TTL_MS) {
      if (imp.action === 'fused') {
        return { kind: 'fused', text: '⚡ Secret Power!', key: imp.sourceKey || String(imp.id) }
      }
      if (imp.action === 'learned') {
        return { kind: 'learned', text: `+Skill: ${imp.skillName}`, key: imp.sourceKey || String(imp.id) }
      }
      if (imp.action === 'upgraded') {
        return { kind: 'upgraded', text: `Upgrade → Lv.${imp.newLevel}`, key: imp.sourceKey || String(imp.id) }
      }
    }
  }
  return null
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
    skillsCount: Number(swarm.skillsCount || 0),
    secretPowers: Number(swarm.secretPowers || 0),
    fusionReadyAgents: Number(swarm.fusionReadyAgents || 0),
    calibrationBasis: progSnapshot?.calibration?.basis || 'default_baseline',
    thresholds: progSnapshot?.calibration?.thresholds || [0, 40, 140, 320],
  }
}

export function renderSkillPoolAkteMarkup(skillPool) {
  if (!skillPool) return ''
  const capacity = Number(skillPool.capacity || 4)
  const used = Number(skillPool.used || 0)
  const skills = Array.isArray(skillPool.skills) ? skillPool.skills : []
  const prefs = Array.isArray(skillPool.preferredDirections) ? skillPool.preferredDirections : []
  const candidates = Array.isArray(skillPool.fusionCandidates) ? skillPool.fusionCandidates : []

  const prefBadges = prefs.map((d) =>
    '<span class="skill-dir-badge">' + esc(d.icon + ' ' + d.label) + '</span>',
  ).join('')

  const cardsHtml = Array.from({ length: capacity }, (_, idx) => {
    const sk = skills[idx]
    if (!sk) {
      return '<div class="skill-card is-empty">' +
        '<div class="skill-card-head"><span class="skill-card-icon">+</span><b>Leerer Slot ' + (idx + 1) + '</b></div>' +
        '<div class="meta">Wird durch abgeschlossene Arbeit gefuellt</div>' +
      '</div>'
    }
    const pct = Math.max(4, Math.min(100, Number(sk.progressPct || 0)))
    return '<div class="skill-card' + (sk.isSecretPower ? ' is-secret' : '') + '">' +
      '<div class="skill-card-head">' +
        '<span class="skill-card-icon">' + esc(sk.icon || '◆') + '</span>' +
        '<b>' + esc(sk.name) + '</b>' +
        '<span class="skill-lvl-tag">Lv.' + esc(String(sk.level)) + '</span>' +
      '</div>' +
      '<div class="skill-card-meta">' + esc(sk.originWork) + ' · Macht ' + esc(String(sk.powerValue)) + '</div>' +
      '<div class="xp-bar skill-xp-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="skill-card-foot">' + esc(String(sk.xp)) + ' / ' + esc(String(sk.nextXp)) + ' Skill-XP</div>' +
    '</div>'
  }).join('')

  const fusionHead =
    '<div class="skill-fusion-head">' +
      '<b>⚡ Secret Power Fusion</b>' +
      '<button type="button" class="ghost skill-autofuse-toggle" data-agent-autofuse="' + esc(skillPool.agentId) + '" data-next="' + (skillPool.autoFuse ? '0' : '1') + '">' +
        (skillPool.autoFuse ? 'Auto-Fusion: AN' : 'Auto-Fusion: AUS') +
      '</button>' +
    '</div>'
  const fusionRows = candidates.length
    ? candidates.slice(0, 3).map((candidate) =>
        '<div class="skill-fusion-row">' +
          '<div class="skill-fusion-info">' +
            '<b>⚡ ' + esc(candidate.targetName) + ' (Lv.' + esc(String(candidate.resultingLevel)) + ')</b>' +
            '<div class="meta">' + esc(candidate.sourceNames.join(' + ')) + ' · ' + esc(candidate.reason) + '</div>' +
          '</div>' +
          '<button type="button" class="primary skill-fuse-btn" data-agent-fuse="' + esc(skillPool.agentId) + '" data-skill-ids="' + esc(candidate.skillIds.join(',')) + '">Fusionieren</button>' +
        '</div>',
      ).join('')
    : '<div class="meta" style="margin-bottom:4px">Noch keine kompatiblen Skill-Paare. Auto-Fusion kann bereits aktiviert werden.</div>'
  const fusionHtml = '<div class="skill-fusion-box' + (skillPool.fusionReady ? ' is-ready' : '') + '">' +
    fusionHead + fusionRows +
  '</div>'

  return '<h2>Skill-Pool (' + used + ' / ' + capacity + ' Slots voll)</h2>' +
    (prefBadges ? '<div class="skill-dir-row">' + prefBadges + '</div>' : '') +
    '<div class="skill-grid">' + cardsHtml + '</div>' +
    fusionHtml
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

  return renderSkillPoolAkteMarkup(p.skillPool) +
    '<h2>Progression & Erfahrung</h2>' +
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
