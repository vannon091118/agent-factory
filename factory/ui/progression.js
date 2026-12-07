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
    recentActivations: Array.isArray(progSnapshot.recentActivations) ? progSnapshot.recentActivations : [],
  }
}

export function normalizeAnimSpec(raw = null) {
  const presets = ['arc-pulse', 'ember-burst', 'crystal-orbit', 'prism-wave', 'rune-flash', 'void-ripple']
  const shapes = ['ring', 'hex', 'star', 'wave', 'spark', 'shield']
  const trails = ['dashed', 'dotted', 'solid', 'orbit']
  const src = raw && typeof raw === 'object' ? raw : {}
  const hexOk = (c) => /^#[0-9a-f]{6}$/i.test(String(c || ''))
  return {
    preset: presets.includes(src.preset) ? src.preset : 'crystal-orbit',
    auraShape: shapes.includes(src.auraShape) ? src.auraShape : 'ring',
    trailStyle: trails.includes(src.trailStyle) ? src.trailStyle : 'orbit',
    primaryColor: hexOk(src.primaryColor) ? String(src.primaryColor) : '#38bdf8',
    secondaryColor: hexOk(src.secondaryColor) ? String(src.secondaryColor) : '#a855f7',
    durationMs: Math.max(700, Math.min(4500, Number(src.durationMs) || 1700)),
    particleCount: Math.max(2, Math.min(8, Number(src.particleCount) || 4)),
    intensity: Math.max(1, Math.min(3, Number(src.intensity) || 2)),
    label: String(src.label || 'Skill-Aura').slice(0, 32),
  }
}

export function resolveActiveSkillActivations(agent, jobs = [], progIndex = null, recentEvents = [], now = Date.now()) {
  if (!agent) return []
  const TTL_MS = 28000
  const byKey = new Map()
  const addAct = (raw) => {
    if (!raw) return
    const key = String(raw.skillKey || raw.skillName || '').trim()
    if (!key) return
    const spec = normalizeAnimSpec(raw.animationSpec)
    if (!byKey.has(key)) {
      byKey.set(key, {
        skillId: raw.skillId || null,
        skillKey: raw.skillKey || key,
        skillName: raw.skillName || key,
        level: Number(raw.level || 1),
        isSecretPower: Boolean(raw.isSecretPower),
        matchReason: raw.matchReason || '',
        animationSpec: spec,
        createdAt: raw.createdAt || null,
      })
    }
  }

  for (const job of jobs || []) {
    if (String(job.jobKind || 'work') === 'skill_outjob') continue
    const matchesAgent = (job.agentId && job.agentId === agent.id) || (!job.agentId && job.role === agent.role)
    if (!matchesAgent) continue
    const isLive = job.state === 'running' || job.state === 'queued'
    const finishedTs = job.finishedAt ? new Date(job.finishedAt).getTime() : 0
    const isRecent = finishedTs > 0 && (now - finishedTs) < TTL_MS
    if (!isLive && !isRecent) continue
    for (const act of (job.activatedSkills || [])) addAct(act)
  }

  for (const ev of [...(recentEvents || [])].reverse()) {
    if (String(ev?.type || '') !== 'skill.activated') continue
    const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
    const matchesAgent = (p.agentId && p.agentId === agent.id) || (!p.agentId && p.role === agent.role)
    if (!matchesAgent) continue
    const ts = ev.t ? new Date(ev.t).getTime() : now
    if (Number.isFinite(ts) && (now - ts) < TTL_MS) addAct(p)
  }

  for (const act of (progIndex?.recentActivations || [])) {
    const matchesAgent = (act.agentId && act.agentId === agent.id) || (!act.agentId && act.role === agent.role)
    if (!matchesAgent) continue
    const ts = act.createdAt ? new Date(act.createdAt).getTime() : 0
    if (ts > 0 && (now - ts) < TTL_MS) addAct(act)
  }

  return [...byKey.values()].slice(0, 3)
}

export function customFxShapePath(shape, cx, cy, r = 46) {
  if (shape === 'hex') {
    return Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i - Math.PI / 6
      return `${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`
    }).join(' ') + ' Z'
  }
  if (shape === 'star') {
    return Array.from({ length: 12 }, (_, i) => {
      const rad = i % 2 === 0 ? r + 4 : r - 7
      const a = (Math.PI / 6) * i - Math.PI / 2
      return `${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)}`
    }).join(' ') + ' Z'
  }
  if (shape === 'shield') {
    const w = r * 0.86
    const h = r * 0.96
    return `M ${cx} ${(cy - h).toFixed(1)} L ${(cx + w).toFixed(1)} ${(cy - h * 0.45).toFixed(1)} L ${(cx + w * 0.78).toFixed(1)} ${(cy + h * 0.55).toFixed(1)} L ${cx} ${(cy + h).toFixed(1)} L ${(cx - w * 0.78).toFixed(1)} ${(cy + h * 0.55).toFixed(1)} L ${(cx - w).toFixed(1)} ${(cy - h * 0.45).toFixed(1)} Z`
  }
  if (shape === 'spark') {
    return Array.from({ length: 8 }, (_, i) => {
      const rad = i % 2 === 0 ? r + 6 : r - 11
      const a = (Math.PI / 4) * i
      return `${i === 0 ? 'M' : 'L'} ${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)}`
    }).join(' ') + ' Z'
  }
  return ''
}

export function renderCustomSkillFxMarkup({ x, y, activations = [] }) {
  if (!activations || !activations.length) return ''
  const primary = activations[0]
  const spec = normalizeAnimSpec(primary.animationSpec)
  const dash = spec.trailStyle === 'dashed' ? '6 4'
    : spec.trailStyle === 'dotted' ? '2 4'
      : spec.trailStyle === 'orbit' ? '10 5'
        : ''

  const layers = activations.slice(0, 2).map((act, idx) => {
    const aSpec = normalizeAnimSpec(act.animationSpec)
    const r = 46 + idx * 5
    const shapePath = customFxShapePath(aSpec.auraShape, x, y, r)
    const shapeMarkup = shapePath
      ? `<path class="skill-fx-shape" d="${shapePath}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`
      : aSpec.auraShape === 'wave'
        ? `<circle class="skill-fx-shape" cx="${x}" cy="${y}" r="${r - 2}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>` +
          `<circle class="skill-fx-shape is-outer" cx="${x}" cy="${y}" r="${r + 4}"/>`
        : `<circle class="skill-fx-shape" cx="${x}" cy="${y}" r="${r}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`

    const particles = Array.from({ length: aSpec.particleCount }, (_, pi) => {
      const angle = ((Math.PI * 2) / aSpec.particleCount) * pi - Math.PI / 2
      const px = (x + Math.cos(angle) * (r + 1)).toFixed(1)
      const py = (y + Math.sin(angle) * (r + 1)).toFixed(1)
      const delay = (pi * (aSpec.durationMs / Math.max(2, aSpec.particleCount)) * 0.45).toFixed(0)
      return `<circle class="skill-fx-particle" cx="${px}" cy="${py}" r="${aSpec.intensity >= 3 ? 2.8 : 2.2}" style="--fx-delay:${delay}ms"/>`
    }).join('')

    return `<g class="skill-custom-fx preset-${esc(aSpec.preset)} shape-${esc(aSpec.auraShape)} intensity-${aSpec.intensity}" ` +
      `data-skill-fx="${esc(act.skillKey)}" data-preset="${esc(aSpec.preset)}" ` +
      `style="--fx-c1:${esc(aSpec.primaryColor)};--fx-c2:${esc(aSpec.secondaryColor)};--fx-dur:${aSpec.durationMs}ms" aria-hidden="true">` +
      shapeMarkup +
      particles +
    '</g>'
  }).join('')

  return layers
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

export function deriveNodeSkillBadge(agent, skillPool = null, recentEvents = [], now = Date.now(), activations = []) {
  if (!agent) return null
  const TTL_MS = 24000
  if (Array.isArray(activations) && activations.length) {
    const first = activations[0]
    const spec = normalizeAnimSpec(first.animationSpec)
    return {
      kind: 'activated',
      text: `⚡ Fähigkeit aktiviert: ${first.skillName || first.skillKey}`,
      skillName: first.skillName || first.skillKey,
      animationSpec: spec,
      key: `act-${first.skillKey}`,
    }
  }
  const evMatch = [...(recentEvents || [])].reverse().find((ev) => {
    const type = String(ev?.type || '')
    if (!type.startsWith('skill.') || type === 'skill.prefs' || type === 'skill.outjob.start' || type === 'skill.outjob.queued') return false
    const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
    const matchesAgent = (p.agentId && p.agentId === agent.id) || (!p.agentId && p.role === agent.role)
    if (!matchesAgent) return false
    const ts = ev.t ? new Date(ev.t).getTime() : now
    return Number.isFinite(ts) && now - ts < TTL_MS
  })

  if (evMatch) {
    const p = evMatch.payload && typeof evMatch.payload === 'object' ? evMatch.payload : evMatch
    if (evMatch.type === 'skill.activated') {
      return {
        kind: 'activated',
        text: `⚡ Fähigkeit aktiviert: ${p.skillName || 'Skill'}`,
        skillName: p.skillName || 'Skill',
        animationSpec: normalizeAnimSpec(p.animationSpec),
        key: `ev-${evMatch.id}`,
      }
    }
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
  const metrics = skillPool.workMetrics || {}
  const trackedRuns = Math.max(0, Number(metrics.trackedRuns || 0))
  const qualityPct = Math.round(Math.max(0, Math.min(1, Number(metrics.medianQuality ?? 0.5))) * 100)
  const efficiencyPct = Math.round(Math.max(0, Math.min(1, Number(metrics.medianEfficiency ?? 0.5))) * 100)
  const trendLabel = metrics.trendState === 'rising' ? 'steigend'
    : metrics.trendState === 'declining' ? 'rückläufig'
      : metrics.trendState === 'flat' ? 'stabil' : 'noch offen'
  const combos = Array.isArray(skillPool.comboStats) ? skillPool.comboStats : []

  const prefBadges = prefs.map((d) =>
    '<span class="skill-dir-badge">' + esc(d.icon + ' ' + d.label) + '</span>',
  ).join('')

  const metricsHtml = trackedRuns
    ? '<div class="skill-learning-metrics" aria-label="Abgeleitete Agentenleistung">' +
      '<div class="skill-learning-metric"><span>Messläufe</span><b>' + esc(String(trackedRuns)) + '</b></div>' +
      '<div class="skill-learning-metric"><span>Qualitätsindikator</span><b>' + esc(String(qualityPct)) + '%</b></div>' +
      '<div class="skill-learning-metric"><span>Effizienzindikator</span><b>' + esc(String(efficiencyPct)) + '%</b></div>' +
      '<div class="skill-learning-metric"><span>Trend</span><b>' + esc(trendLabel) + '</b></div>' +
      '</div>' +
      '<div class="skill-learning-note">Abgeleitete Heuristik aus Jobstatus, Contract, Evidenz, Laufzeit und Tokenverbrauch. Keine menschliche Qualitätsbewertung.</div>'
    : '<div class="skill-learning-empty">Leistungswerte entstehen aus abgeschlossenen Jobs. Vorher wird kein Skill künstlich bewertet.</div>'
  const provenCombos = combos.filter((combo) => Number(combo.samples || 0) >= 2).slice(0, 3)
  const comboHtml = provenCombos.length
    ? '<div class="skill-combo-summary"><b>Bewährte Kombinationen</b><div class="skill-combo-list">' +
      provenCombos.map((combo) =>
        '<span class="skill-combo-pill">' + esc((combo.skillNames || []).join(' + ')) +
        ' · ' + esc(String(Math.round(Number(combo.avgComposite || 0) * 100))) + '% · n=' +
        esc(String(combo.samples)) + '</span>',
      ).join('') + '</div></div>'
    : ''

  const cardsHtml = Array.from({ length: capacity }, (_, idx) => {
    const sk = skills[idx]
    if (!sk) {
      return '<div class="skill-card is-empty">' +
        '<div class="skill-card-head"><span class="skill-card-icon">+</span><b>Leerer Slot ' + (idx + 1) + '</b></div>' +
        '<div class="meta">Wird durch abgeschlossene Arbeit gefuellt</div>' +
      '</div>'
    }
    const pct = Math.max(4, Math.min(100, Number(sk.progressPct || 0)))
    const anim = normalizeAnimSpec(sk.animationSpec)
    const triggersHtml = Array.isArray(sk.triggers) && sk.triggers.length
      ? '<div class="skill-trigger-row">' + sk.triggers.slice(0, 4).map((t) => '<span class="skill-trigger-pill">' + esc(t) + '</span>').join('') + '</div>'
      : ''
    const shapeD = customFxShapePath(anim.auraShape, 12, 12, 8.5)
    const shapeSvg = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style="flex:none">' +
      (shapeD
        ? '<path d="' + shapeD + '" fill="none" stroke="' + esc(anim.primaryColor) + '" stroke-width="2"/>'
        : '<circle cx="12" cy="12" r="8" fill="none" stroke="' + esc(anim.primaryColor) + '" stroke-width="2"/>') +
      '<circle cx="12" cy="12" r="3" fill="' + esc(anim.secondaryColor) + '"/></svg>'
    const fxBadge = '<div class="skill-fx-preview preset-' + esc(anim.preset) + '" style="--fx-c1:' + esc(anim.primaryColor) + ';--fx-c2:' + esc(anim.secondaryColor) + ';--fx-dur:' + anim.durationMs + 'ms">' +
      shapeSvg +
      '<span>' + esc(anim.label) + ' (' + esc(anim.preset) + ')</span>' +
      (sk.craftedBy === 'outjob_model' ? '<span class="skill-outjob-tag">Outjob</span>' : '') +
    '</div>'
    return '<div class="skill-card' + (sk.isSecretPower ? ' is-secret' : '') + '">' +
      '<div class="skill-card-head">' +
        '<span class="skill-card-icon">' + esc(sk.icon || '◆') + '</span>' +
        '<b>' + esc(sk.name) + '</b>' +
        '<span class="skill-lvl-tag">Lv.' + esc(String(sk.level)) + '</span>' +
      '</div>' +
      '<div class="skill-card-meta">' + esc(sk.originWork) + ' · Macht ' + esc(String(sk.powerValue)) + ' · ' + esc(String(sk.activationCount || 0)) + '× aktiv</div>' +
      fxBadge +
      triggersHtml +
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
    metricsHtml +
    comboHtml +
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
