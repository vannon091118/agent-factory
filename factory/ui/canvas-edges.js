// L2 Canvas-Kanten & Bewegungsflaechen: zeichnet Forum-, Delegations-, Trunk- und
// Provider-Kanten auf ein gepooltes HiDPI-Canvas exakt aus graph-geometry.js + scene.js.
// Wenn Canvas 2D nicht verfuegbar ist, uebernimmt L3 SVG den Kanten-Fallback ohne Duplikat.
import { W, H, OWNER_X, edgeWidth, shortTask } from '/ui/graph-geometry.js'

const MAX_PARTICLES = 64
const MAX_FLIGHTS = 18
const MAX_BURSTS = 24
const MAX_WAVES = 28
const MAX_ORBITS = 20

const COLOR_MAP = {
  'var(--signal)': '#d7ff3f',
  'var(--warn)': '#ffb84d',
  'var(--bad)': '#ff6259',
  'var(--paper)': '#efe9de',
  'var(--mint)': '#6ef7c8',
  'var(--butter)': '#ffe08a',
  'var(--peach)': '#ffae82',
  'var(--lavender)': '#c29bff',
}

function resolveColor(col) {
  return COLOR_MAP[col] || col || '#efe9de'
}

export function computeViewportTransform(cssW = W, cssH = H, dpr = 1) {
  const safeW = Math.max(1, Number(cssW) || W)
  const safeH = Math.max(1, Number(cssH) || H)
  const safeDpr = Math.min(2, Math.max(1, Number(dpr) || 1))
  const scale = Math.min(safeW / W, safeH / H)
  const offsetX = (safeW - W * scale) / 2
  const offsetY = (safeH - H * scale) / 2
  return { cssW: safeW, cssH: safeH, dpr: safeDpr, scale, offsetX, offsetY }
}

function cubicAt(t, p0, p1, p2, p3) {
  const mt = 1 - t
  const mt2 = mt * mt
  const t2 = t * t
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  }
}

function quadAt(t, p0, p1, p2) {
  const mt = 1 - t
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  }
}

export function collectEdgeSpecs(scene = null) {
  if (!scene || !scene.posOf) return []
  const edges = []
  const { dx, dy, px, py, stroke, upW, downW, live, jobs = [], nodes = [], pairs = new Map(), nodeOfRole = new Map(), posOf, roleOfJob = new Map(), currentJob, pingState = new Map(), progression = null, hierarchyActive = false, mission = null } = scene

  // 0. Zentrale Mission-Hub-Verbindungen (wenn Hierarchie + aktive Mission sichtbar)
  if (hierarchyActive && mission) {
    const hub = { x: 472, y: 272 }
    nodes.forEach((agent, idx) => {
      const p = posOf.get(agent.id)
      if (!p) return
      const activeRole = (currentJob && currentJob.role === agent.role) || jobs.some((j) => j.role === agent.role && (j.state === 'running' || j.state === 'waiting'))
      const palette = ['#d7ff3f', '#c29bff', '#78c8ff', '#ffae82', '#6ef7c8']
      edges.push({
        kind: 'quad',
        category: 'mission-link',
        agentIds: [agent.id],
        p0: { x: p.x, y: p.y },
        p1: { x: (p.x + hub.x) / 2 + (idx % 2 === 0 ? -24 : 24), y: (p.y + hub.y) / 2 - 18 },
        p2: hub,
        color: activeRole ? palette[idx % palette.length] : 'var(--paper)',
        opacity: activeRole ? 0.62 : 0.16,
        width: activeRole ? 2.0 : 1.0,
        animated: Boolean(activeRole),
        glow: Boolean(activeRole),
        dashed: false,
      })
    })
  }

  // 1. Forum-Kanten
  for (const [key, edge] of pairs) {
    const [a, b] = key.split('|')
    const idA = nodeOfRole.get(a)
    const idB = nodeOfRole.get(b)
    if (!idA || !idB) continue
    if (edge.state === 'done' && edge.count < 3) continue
    const p1 = posOf.get(idA)
    const p2 = posOf.get(idB)
    if (!p1 || !p2) continue
    const col = edge.state === 'open' ? 'var(--warn)' : edge.state === 'fetched' ? '#9fd4ff' : edge.state === 'seen' ? 'var(--paper)' : 'var(--signal)'
    edges.push({
      kind: 'quad',
      category: 'forum',
      agentIds: [idA, idB],
      p0: { x: p1.x, y: p1.y },
      p1: { x: (p1.x + p2.x) / 2 + 54, y: (p1.y + p2.y) / 2 - 24 },
      p2: { x: p2.x, y: p2.y },
      color: col,
      opacity: edge.state === 'done' ? 0.18 : 0.72,
      width: 1.2 + Math.min(1.4, edge.count * 0.25),
      animated: edge.state !== 'done',
      glow: edge.state !== 'done',
      dashed: false,
      conveyor: edge.state === 'open' || edge.state === 'fetched',
      taskLabel: edge.topic || '',
    })
  }

  // 2. Delegations-Kanten (Task-Weitergabe in der Hierarchie)
  const seenDeleg = new Set()
  for (const job of jobs) {
    if (!job.parentId) continue
    const parentRole = roleOfJob.get(job.parentId)
    if (!parentRole) continue
    const idA = nodeOfRole.get(parentRole)
    const idB = nodeOfRole.get(job.role)
    if (!idA || !idB || idA === idB) continue
    const dkey = parentRole + '>' + job.role
    if (seenDeleg.has(dkey)) continue
    seenDeleg.add(dkey)
    const p1 = posOf.get(idA)
    const p2 = posOf.get(idB)
    if (!p1 || !p2) continue
    const isLiveDeleg = job.state === 'running' || job.state === 'waiting' || job.state === 'queued'
    edges.push({
      kind: 'quad',
      category: 'delegation',
      agentIds: [idA, idB],
      p0: { x: p1.x, y: p1.y },
      p1: { x: (p1.x + p2.x) / 2 - 36, y: (p1.y + p2.y) / 2 - 28 },
      p2: { x: p2.x, y: p2.y },
      color: isLiveDeleg ? '#d4c2ff' : '#c9b8ff',
      opacity: isLiveDeleg ? 0.86 : 0.52,
      width: isLiveDeleg ? 2.1 : 1.35,
      animated: true,
      glow: true,
      dashed: true,
      conveyor: isLiveDeleg,
      arrow: true,
      taskLabel: shortTask(job.task, 20),
    })
  }

  // 3. Owner <-> Agent <-> Daemon Kanten
  for (const agent of nodes) {
    const p = posOf.get(agent.id)
    if (!p) continue
    const role = agent.role
    const onDuty = Boolean(currentJob && (
      (currentJob.agentId && currentJob.agentId === agent.id) ||
      (!currentJob.agentId && currentJob.role === role) ||
      agent.id === 'role-' + role
    ))
    const tokens = jobs.find((j) => j.role === role)?.tokens || 0
    const w = edgeWidth(tokens)
    const st = pingState.get(role)
    const jobCount = jobs.filter((j) => j.role === role).length
    const mainCol = st === 'open' ? 'var(--warn)' : st === 'seen' ? 'var(--paper)' : 'var(--signal)'
    const mainW = 1 + Math.min(4, jobCount * 0.55)
    const lvl = progression?.roles?.get?.(role)?.level || progression?.byAgentId?.get?.(agent.id)?.level || 1

    edges.push({
      kind: 'cubic',
      category: 'owner-agent',
      agentIds: [agent.id],
      p0: { x: OWNER_X + 34, y: dy },
      p1: { x: 150 + (p.x - OWNER_X) * 0.3, y: dy },
      p2: { x: p.x - 120, y: p.y },
      p3: { x: p.x - 34, y: p.y },
      color: onDuty ? mainCol : 'var(--paper)',
      opacity: onDuty ? 0.8 : 0.16,
      width: onDuty ? mainW : 1.1,
      animated: onDuty,
      glow: onDuty,
      dashed: false,
    })

    edges.push({
      kind: 'cubic',
      category: 'agent-daemon',
      agentIds: [agent.id],
      p0: { x: p.x + 34, y: p.y },
      p1: { x: p.x + 140, y: p.y },
      p2: { x: dx - 170, y: dy },
      p3: { x: dx - 44, y: dy },
      color: onDuty ? stroke : 'var(--paper)',
      opacity: onDuty ? 0.85 : 0.14,
      width: onDuty ? Math.min(2.6, w) : 0.9,
      animated: onDuty,
      glow: onDuty && lvl >= 3,
      dashed: false,
    })
  }

  // 4. Daemon <-> Provider Lanes
  edges.push({
    kind: 'cubic',
    category: 'lane-up',
    p0: { x: dx + 24, y: dy - 30 },
    p1: { x: dx + 50, y: dy - 96 },
    p2: { x: px - 96, y: py - 96 },
    p3: { x: px - 78, y: py - 31 },
    color: stroke,
    opacity: live ? 0.82 : 0.16,
    width: upW || 1.4,
    animated: Boolean(live),
    glow: Boolean(live),
    dashed: false,
  })
  edges.push({
    kind: 'cubic',
    category: 'lane-down',
    p0: { x: px - 78, y: py + 31 },
    p1: { x: px - 96, y: py + 96 },
    p2: { x: dx + 50, y: dy + 96 },
    p3: { x: dx + 24, y: dy + 30 },
    color: stroke,
    opacity: live ? 0.82 : 0.16,
    width: downW || 1.4,
    animated: Boolean(live),
    glow: Boolean(live),
    dashed: false,
  })

  return edges
}

export function particleLimitForTier(tier = 'full', reducedMotion = false) {
  if (reducedMotion || tier === 'reduced-motion' || tier === 'not') return 0
  if (tier === 'spar') return 18
  return 48
}

export function createCanvasEdges({ env = globalThis, onStats = null } = {}) {
  let canvas = null
  let ctx = null
  let rafId = null
  let resizeObs = null
  let tier = 'full'
  let reducedMotion = false
  let hidden = env.document?.visibilityState === 'hidden'
  let active = false
  let edges = []
  let hoverAgentId = null
  let hoverConnectedIds = new Set()
  let transform = computeViewportTransform(W, H, 1)
  let lastTs = 0

  // Vorgeschalteter Partikel-Pool: 0 Garbage-Collection pro Frame.
  const particles = Array.from({ length: MAX_PARTICLES }, (_, i) => ({
    edgeIdx: i,
    t: (i * 0.17) % 1,
    speed: 0.28 + (i % 5) * 0.08,
  }))
  const idleMotes = Array.from({ length: 24 }, (_, i) => ({
    x: 68 + ((i * 193) % (W - 136)),
    y: 72 + ((i * 137) % (H - 168)),
    phase: i * 0.61,
    speed: 0.22 + (i % 4) * 0.09,
    radius: i % 3 === 0 ? 2.4 : 1.5,
    color: i % 4 === 0 ? '#ffe391' : i % 4 === 1 ? '#79ccff' : i % 4 === 2 ? '#dcff4a' : '#ffae82',
  }))
  const flights = []
  const bursts = Array.from({ length: MAX_BURSTS }, () => ({
    active: false,
    x: 0,
    y: 0,
    color: '#d7ff3f',
    secondaryColor: '#a855f7',
    count: 10,
    preset: 'arc-pulse',
    shape: 'ring',
    startedAt: 0,
    durationMs: 900,
    intensity: 3,
    seed: 0,
  }))
  let burstCursor = 0
  const waves = Array.from({ length: MAX_WAVES }, () => ({
    active: false,
    x: 0,
    y: 0,
    color: '#d7ff3f',
    secondaryColor: '#6ef7c8',
    kind: 'wave',
    startedAt: 0,
    durationMs: 650,
    maxRadius: 68,
    rings: 2,
  }))
  let waveCursor = 0
  const orbits = Array.from({ length: MAX_ORBITS }, () => ({
    active: false,
    x: 0,
    y: 0,
    color: '#38bdf8',
    secondaryColor: '#ffe08a',
    mode: 'orbit',
    count: 6,
    startedAt: 0,
    durationMs: 720,
    radius: 36,
    seed: 0,
  }))
  let orbitCursor = 0

  const emitStats = () => {
    let activeBursts = 0
    for (let i = 0; i < MAX_BURSTS; i += 1) {
      if (bursts[i].active) activeBursts += 1
    }
    let activeWaves = 0
    for (let i = 0; i < MAX_WAVES; i += 1) {
      if (waves[i].active) activeWaves += 1
    }
    let activeOrbits = 0
    for (let i = 0; i < MAX_ORBITS; i += 1) {
      if (orbits[i].active) activeOrbits += 1
    }
    onStats?.({
      canvasActive: active,
      canvasParticles: active ? particleLimitForTier(tier, reducedMotion) : 0,
      activeFlights: flights.length,
      activeBursts,
      activeWaves,
      activeOrbits,
    })
  }

  const shouldLoop = () => active && !hidden && !reducedMotion && tier !== 'not' && tier !== 'reduced-motion'

  const resize = () => {
    if (!canvas) return
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null
    const cssW = Math.max(1, Math.round(rect?.width || canvas.clientWidth || W))
    const cssH = Math.max(1, Math.round(rect?.height || canvas.clientHeight || H))
    const dpr = Math.min(2, Math.max(1, Number(env.devicePixelRatio || 1)))
    transform = computeViewportTransform(cssW, cssH, dpr)
    const pixelW = Math.round(cssW * dpr)
    const pixelH = Math.round(cssH * dpr)
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW
      canvas.height = pixelH
    }
  }

  const drawEnvelope = (x, y, angle, color, alpha, label = '') => {
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    const rot = (lx, ly) => ({ x: x + lx * cos - ly * sin, y: y + lx * sin + ly * cos })
    const hw = 8.4
    const hh = 5.5
    const p1 = rot(-hw, -hh)
    const p2 = rot(hw, -hh)
    const p3 = rot(hw, hh)
    const p4 = rot(-hw, hh)
    const flap = rot(0, 1.5)
    const resolvedCol = resolveColor(color)

    ctx.save()
    ctx.globalAlpha = alpha
    if (tier === 'full') {
      ctx.shadowColor = resolvedCol
      ctx.shadowBlur = 12
    }
    ctx.fillStyle = '#fff8eb'
    ctx.strokeStyle = resolvedCol
    ctx.lineWidth = 1.7
    ctx.beginPath()
    ctx.moveTo(p1.x, p1.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.lineTo(p3.x, p3.y)
    ctx.lineTo(p4.x, p4.y)
    ctx.lineTo(p1.x, p1.y)
    ctx.fill()
    ctx.stroke()

    ctx.shadowBlur = 0
    ctx.lineWidth = 1.15
    ctx.beginPath()
    ctx.moveTo(p1.x, p1.y)
    ctx.lineTo(flap.x, flap.y)
    ctx.lineTo(p2.x, p2.y)
    ctx.stroke()

    if (label && typeof ctx.fillText === 'function' && typeof ctx.measureText === 'function') {
      ctx.font = '500 9.5px "JetBrains Mono", monospace'
      const textW = Math.min(132, Math.max(24, ctx.measureText(label).width))
      const boxW = textW + 12
      const boxH = 16
      const bx = x - boxW / 2
      const by = y - 24
      ctx.fillStyle = 'rgba(14, 9, 6, 0.92)'
      ctx.strokeStyle = resolvedCol
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + boxW, by)
      ctx.lineTo(bx + boxW, by + boxH)
      ctx.lineTo(bx, by + boxH)
      ctx.lineTo(bx, by)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#f6f0e7'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, x, by + boxH / 2 + 0.5, 128)
    }
    ctx.restore()
  }

  const drawWave = (w, now) => {
    const u = Math.min(1, Math.max(0, (now - w.startedAt) / w.durationMs))
    if (u >= 1) {
      w.active = false
      return
    }
    const c1 = resolveColor(w.color)
    const c2 = resolveColor(w.secondaryColor || w.color)
    const isEcho = w.kind === 'echo'
    const rings = tier === 'spar' ? 1 : w.rings
    ctx.save()
    for (let rIdx = 0; rIdx < rings; rIdx += 1) {
      const localU = Math.min(1, Math.max(0, (u - rIdx * 0.18) / (1 - rIdx * 0.18)))
      if (localU <= 0) continue
      const ease = 1 - ((1 - localU) ** 3)
      const fade = (1 - localU) * (isEcho ? 0.55 : 0.78) * (rIdx === 0 ? 1 : 0.68)
      const rad = (isEcho ? 16 : 12) + ease * (w.maxRadius + rIdx * 14)
      if (tier === 'full' && rIdx === 0) {
        ctx.shadowColor = c1
        ctx.shadowBlur = 11 * (1 - localU)
      } else {
        ctx.shadowBlur = 0
      }
      ctx.globalAlpha = fade
      ctx.strokeStyle = rIdx === 0 ? c1 : c2
      ctx.lineWidth = Math.max(0.8, (isEcho ? 1.4 : 2.1) * (1 - localU * 0.65))
      if (isEcho) ctx.setLineDash([4, 5])
      else ctx.setLineDash([])
      ctx.beginPath()
      ctx.arc(w.x, w.y, rad, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }

  const drawOrbit = (o, now) => {
    const u = Math.min(1, Math.max(0, (now - o.startedAt) / o.durationMs))
    if (u >= 1) {
      o.active = false
      return
    }
    const c1 = resolveColor(o.color)
    const c2 = resolveColor(o.secondaryColor || o.color)
    const isCharge = o.mode === 'charge'
    const bell = Math.sin(u * Math.PI)
    const curR = isCharge
      ? o.radius * (1.55 - 1.12 * (1 - ((1 - u) ** 2)))
      : o.radius * (0.72 + 0.42 * Math.sin(u * Math.PI * 0.5))
    const spin = o.seed + u * Math.PI * (isCharge ? -2.2 : 2.8)
    const count = tier === 'spar' ? Math.max(3, Math.round(o.count * 0.5)) : o.count

    ctx.save()
    if (tier === 'full') {
      ctx.shadowColor = c1
      ctx.shadowBlur = 10 * bell
    }
    ctx.globalAlpha = bell * 0.48
    ctx.strokeStyle = c1
    ctx.lineWidth = 1.35
    ctx.setLineDash([5, 6])
    ctx.beginPath()
    ctx.arc(o.x, o.y, Math.max(6, curR), spin * 0.4, spin * 0.4 + Math.PI * 1.65)
    ctx.stroke()
    ctx.setLineDash([])

    for (let k = 0; k < count; k += 1) {
      const a = spin + ((Math.PI * 2) / count) * k
      const px = o.x + Math.cos(a) * curR
      const py = o.y + Math.sin(a) * curR
      const dotR = (k % 2 === 0 ? 2.8 : 2.0) * (0.55 + 0.45 * bell)
      ctx.globalAlpha = bell * 0.92
      ctx.fillStyle = k % 2 === 0 ? c1 : c2
      ctx.beginPath()
      ctx.arc(px, py, dotR, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  const drawArrowhead = (pt, prevPt, color, alpha) => {
    const ang = Math.atan2(pt.y - prevPt.y, pt.x - prevPt.x)
    const cos = Math.cos(ang)
    const sin = Math.sin(ang)
    const tip = { x: pt.x + cos * 4, y: pt.y + sin * 4 }
    const left = { x: pt.x - cos * 6 + sin * 4.5, y: pt.y - sin * 6 - cos * 4.5 }
    const right = { x: pt.x - cos * 6 - sin * 4.5, y: pt.y - sin * 6 + cos * 4.5 }
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = resolveColor(color)
    ctx.beginPath()
    ctx.moveTo(tip.x, tip.y)
    ctx.lineTo(left.x, left.y)
    ctx.lineTo(right.x, right.y)
    ctx.lineTo(tip.x, tip.y)
    ctx.fill()
    ctx.restore()
  }

  const drawBurst = (b, now) => {
    const u = Math.min(1, Math.max(0, (now - b.startedAt) / b.durationMs))
    if (u >= 1) {
      b.active = false
      return
    }
    const ease = 1 - ((1 - u) ** 3)
    const fade = Math.max(0, 1 - u)
    const c1 = resolveColor(b.color)
    const c2 = resolveColor(b.secondaryColor || b.color)
    const radius = 18 + ease * (36 + b.intensity * 9)

    ctx.save()
    if (tier === 'full') {
      ctx.shadowColor = c1
      ctx.shadowBlur = 14 * fade
    }
    ctx.globalAlpha = fade * 0.82
    ctx.strokeStyle = c1
    ctx.lineWidth = Math.max(0.9, (1 - u * 0.6) * 2.5)
    if (b.shape === 'hex') {
      ctx.beginPath()
      for (let k = 0; k < 6; k += 1) {
        const a = (Math.PI / 3) * k + u * 0.55
        const px = b.x + Math.cos(a) * radius
        const py = b.y + Math.sin(a) * radius
        if (k === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.stroke()
    } else if (b.shape === 'star') {
      ctx.beginPath()
      for (let k = 0; k < 8; k += 1) {
        const a = (Math.PI / 4) * k + u * 0.4
        const r = k % 2 === 0 ? radius : radius * 0.56
        const px = b.x + Math.cos(a) * r
        const py = b.y + Math.sin(a) * r
        if (k === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.arc(b.x, b.y, radius, 0, Math.PI * 2)
      ctx.stroke()
    }

    if (tier === 'full') {
      ctx.globalAlpha = fade * 0.45
      ctx.strokeStyle = c2
      ctx.lineWidth = 1.25
      ctx.beginPath()
      ctx.arc(b.x, b.y, radius * 0.65 + 6, 0, Math.PI * 2)
      ctx.stroke()
    }

    const pCount = tier === 'spar' ? Math.max(3, Math.round(b.count * 0.5)) : b.count
    for (let k = 0; k < pCount; k += 1) {
      const baseAngle = ((Math.PI * 2) / pCount) * k + b.seed
      const orbitSpin = b.preset === 'crystal-orbit' ? u * Math.PI * 1.4 : b.preset === 'prism-wave' ? Math.sin(u * Math.PI * 2) * 0.4 : 0
      const ang = baseAngle + orbitSpin
      const dist = 14 + ease * (28 + (k % 3) * 12 + b.intensity * 4)
      const liftY = b.preset === 'ember-burst' ? -u * (16 + (k % 3) * 7) : 0
      const px = b.x + Math.cos(ang) * dist
      const py = b.y + Math.sin(ang) * dist + liftY
      const pRadius = Math.max(1.2, (1 - u * 0.62) * (k % 2 === 0 ? 3.4 : 2.5))
      ctx.fillStyle = k % 2 === 0 ? c1 : c2
      ctx.globalAlpha = fade * 0.95
      ctx.beginPath()
      ctx.arc(px, py, pRadius, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  const drawFrame = (ts) => {
    if (!ctx || !active) return
    const dtSec = lastTs ? Math.min(0.08, Math.max(0, (ts - lastTs) / 1000)) : 0.016
    lastTs = ts

    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(
      transform.scale * transform.dpr,
      0,
      0,
      transform.scale * transform.dpr,
      transform.offsetX * transform.dpr,
      transform.offsetY * transform.dpr,
    )

    const sec = (ts || 0) * 0.001
    const idlePulse = 0.5 + 0.5 * Math.sin(sec * 1.25)
    const hasHover = Boolean(hoverAgentId)
    const animatedEdges = []
    for (let i = 0; i < edges.length; i += 1) {
      const e = edges[i]
      const eAgents = Array.isArray(e.agentIds) ? e.agentIds : []
      const isDirectHover = hasHover && eAgents.includes(hoverAgentId)
      const isPeerHover = hasHover && !isDirectHover && eAgents.length > 0 && eAgents.some((id) => hoverConnectedIds.has(id))
      const isDim = hasHover && !isDirectHover && !isPeerHover
      const effAnimated = isDirectHover || e.animated
      const effGlow = isDirectHover ? true : (isDim ? false : e.glow)
      const effOpacity = isDirectHover
        ? Math.max(0.95, e.opacity)
        : isPeerHover
          ? Math.max(0.56, e.opacity * 0.92)
          : isDim
            ? Math.max(0.08, e.opacity * 0.24)
            : (e.animated ? e.opacity : Math.min(0.42, e.opacity + idlePulse * 0.07))
      const effWidth = isDirectHover ? e.width + 1.4 : isPeerHover ? e.width + 0.45 : e.width

      if (effAnimated && !isDim) animatedEdges.push(e)
      const col = isDirectHover && e.color === 'var(--paper)' ? '#ffe391' : resolveColor(e.color)

      // Subtile Basis-Spur bei aktiven, gehoverten oder fliessenden Kanten fuer Tiefe ohne Chaos
      if ((effAnimated || effGlow) && !isDim) {
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(e.p0.x, e.p0.y)
        if (e.kind === 'quad') ctx.quadraticCurveTo(e.p1.x, e.p1.y, e.p2.x, e.p2.y)
        else ctx.bezierCurveTo(e.p1.x, e.p1.y, e.p2.x, e.p2.y, e.p3.x, e.p3.y)
        ctx.strokeStyle = col
        ctx.globalAlpha = isDirectHover ? 0.34 : Math.max(0.11, effOpacity * 0.28)
        ctx.lineWidth = effWidth + (effGlow ? 4.4 : 2.2)
        ctx.lineCap = 'round'
        ctx.setLineDash([])
        ctx.stroke()
        ctx.restore()
      }

      ctx.save()
      ctx.beginPath()
      ctx.moveTo(e.p0.x, e.p0.y)
      if (e.kind === 'quad') ctx.quadraticCurveTo(e.p1.x, e.p1.y, e.p2.x, e.p2.y)
      else ctx.bezierCurveTo(e.p1.x, e.p1.y, e.p2.x, e.p2.y, e.p3.x, e.p3.y)

      ctx.strokeStyle = col
      ctx.globalAlpha = effOpacity
      ctx.lineWidth = effWidth
      ctx.lineCap = 'round'
      if (e.dashed) ctx.setLineDash([5, 4])
      else if (effAnimated) ctx.setLineDash([7, 9])
      else ctx.setLineDash([])
      if (effAnimated) ctx.lineDashOffset = -(ts * (isDirectHover ? 0.048 : 0.036))
      if (effGlow && tier === 'full') {
        ctx.shadowColor = col
        ctx.shadowBlur = isDirectHover ? 14 : 9
      }
      ctx.stroke()
      ctx.restore()

      if (e.arrow && e.kind === 'quad') {
        const ptA = quadAt(0.74, e.p0, e.p1, e.p2)
        const ptB = quadAt(0.70, e.p0, e.p1, e.p2)
        drawArrowhead(ptA, ptB, e.color, isDim ? 0.16 : Math.min(0.95, effOpacity + 0.22))
      }

      if (e.conveyor && !reducedMotion && tier !== 'not' && !isDim) {
        const ct = ((ts || 0) * 0.00032 + i * 0.29) % 1
        const cPt = e.kind === 'quad' ? quadAt(ct, e.p0, e.p1, e.p2) : cubicAt(ct, e.p0, e.p1, e.p2, e.p3)
        const cPrev = e.kind === 'quad'
          ? quadAt(Math.max(0, ct - 0.03), e.p0, e.p1, e.p2)
          : cubicAt(Math.max(0, ct - 0.03), e.p0, e.p1, e.p2, e.p3)
        const cAng = Math.atan2(cPt.y - cPrev.y, cPt.x - cPrev.x) * 0.35
        drawEnvelope(cPt.x, cPt.y, cAng, e.color, 0.94, e.taskLabel || '')
      }
    }

    // Gepoolte Richtungs-Partikel mit Lichtschweif entlang aktiver Kanten
    const pLimit = particleLimitForTier(tier, reducedMotion)
    if (pLimit > 0 && animatedEdges.length > 0) {
      for (let i = 0; i < pLimit; i += 1) {
        const p = particles[i]
        p.t = (p.t + dtSec * p.speed) % 1
        const e = animatedEdges[i % animatedEdges.length]
        const pt = e.kind === 'quad'
          ? quadAt(p.t, e.p0, e.p1, e.p2)
          : cubicAt(p.t, e.p0, e.p1, e.p2, e.p3)
        const trailPt = e.kind === 'quad'
          ? quadAt(Math.max(0, p.t - 0.035), e.p0, e.p1, e.p2)
          : cubicAt(Math.max(0, p.t - 0.035), e.p0, e.p1, e.p2, e.p3)
        const col = hasHover && e.agentIds?.includes(hoverAgentId) && e.color === 'var(--paper)' ? '#ffe391' : resolveColor(e.color)
        ctx.save()
        if (tier === 'full') {
          ctx.shadowColor = col
          ctx.shadowBlur = 10
        }
        ctx.strokeStyle = col
        ctx.lineWidth = 2.0
        ctx.globalAlpha = 0.42
        ctx.beginPath()
        ctx.moveTo(trailPt.x, trailPt.y)
        ctx.lineTo(pt.x, pt.y)
        ctx.stroke()

        ctx.fillStyle = col
        ctx.globalAlpha = 0.34
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 4.9, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 0.96
        ctx.fillStyle = '#fff9ee'
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 2.0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    } else if (pLimit > 0 && !reducedMotion && tier !== 'not') {
      // Ruhe-Phase (Idle): sanfte goldene Lichtpartikel + ruhige Standby-Pulse entlang der Leitungen
      const moteCount = Math.min(idleMotes.length, tier === 'spar' ? 10 : 22)
      for (let i = 0; i < moteCount; i += 1) {
        const m = idleMotes[i]
        const mx = m.x + Math.sin(sec * m.speed + m.phase) * 14
        const my = m.y + Math.cos(sec * (m.speed * 0.85) + m.phase * 1.3) * 10 - ((sec * 5 + i * 19) % 24) * 0.25
        const alpha = 0.14 + 0.22 * (0.5 + 0.5 * Math.sin(sec * 1.4 + m.phase))
        ctx.save()
        ctx.fillStyle = m.color
        ctx.globalAlpha = alpha * 0.38
        ctx.beginPath()
        ctx.arc(mx, my, m.radius * 2.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = alpha
        ctx.beginPath()
        ctx.arc(mx, my, m.radius, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      const idleEdgeCount = Math.min(edges.length, 8)
      for (let i = 0; i < idleEdgeCount; i += 1) {
        const e = edges[i]
        const t = ((sec * 0.08 + i * 0.19) % 1)
        const pt = e.kind === 'quad' ? quadAt(t, e.p0, e.p1, e.p2) : cubicAt(t, e.p0, e.p1, e.p2, e.p3)
        ctx.save()
        ctx.fillStyle = '#ffe391'
        ctx.globalAlpha = 0.24
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }

    // Parabolische Brief-Fluege mit Leucht-Schweif, Kuvert und Aufgaben-Etikett
    const now = Date.now()
    for (let i = flights.length - 1; i >= 0; i -= 1) {
      const fl = flights[i]
      const u = Math.min(1, (now - fl.startedAt) / fl.durationMs)
      const cx = (fl.fromX + fl.toX) / 2
      const cy = Math.min(fl.fromY, fl.toY) - 52
      const p0 = { x: fl.fromX, y: fl.fromY }
      const p1 = { x: cx, y: cy }
      const p2 = { x: fl.toX, y: fl.toY }
      const pt = quadAt(u, p0, p1, p2)
      const prevPt = quadAt(Math.max(0, u - 0.04), p0, p1, p2)
      const angle = Math.atan2(pt.y - prevPt.y, pt.x - prevPt.x) * 0.42

      // Kometenschweif
      for (let k = 4; k >= 1; k -= 1) {
        const tu = Math.max(0, u - k * 0.04)
        const tPt = quadAt(tu, p0, p1, p2)
        ctx.save()
        ctx.fillStyle = resolveColor(fl.color)
        ctx.globalAlpha = Math.max(0, (1 - u * 0.35) * (0.40 - k * 0.08))
        ctx.beginPath()
        ctx.arc(tPt.x, tPt.y, 4.6 - k * 0.75, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      drawEnvelope(pt.x, pt.y, angle, fl.color, Math.min(1, (1 - u * 0.16)), fl.label || '')
      if (u >= 1) {
        enqueueBurst({
          x: fl.toX,
          y: fl.toY,
          color: fl.color,
          secondaryColor: 'var(--paper)',
          count: 8,
          durationMs: 480,
          intensity: 1.8,
          preset: 'arc-pulse',
          shape: 'ring',
        })
        flights.splice(i, 1)
      }
    }

    // Gepoolte Skill-/Aktivierungs-Bursts, Wellen & Orbit-Sparks (0 GC)
    if (!reducedMotion && tier !== 'not' && tier !== 'reduced-motion') {
      for (let i = 0; i < MAX_BURSTS; i += 1) {
        if (bursts[i].active) drawBurst(bursts[i], now)
      }
      for (let i = 0; i < MAX_WAVES; i += 1) {
        if (waves[i].active) drawWave(waves[i], now)
      }
      for (let i = 0; i < MAX_ORBITS; i += 1) {
        if (orbits[i].active) drawOrbit(orbits[i], now)
      }
    }

    ctx.restore()
  }

  const loop = (ts) => {
    rafId = null
    if (!shouldLoop()) return
    drawFrame(ts)
    if (typeof env.requestAnimationFrame === 'function') {
      rafId = env.requestAnimationFrame(loop)
    }
  }

  const scheduleLoop = () => {
    if (rafId && typeof env.cancelAnimationFrame === 'function') {
      env.cancelAnimationFrame(rafId)
      rafId = null
    }
    if (!active) return
    if (shouldLoop() && typeof env.requestAnimationFrame === 'function') {
      rafId = env.requestAnimationFrame(loop)
    } else if (!hidden) {
      drawFrame(lastTs || 0)
    }
  }

  const onVisibilityChange = () => {
    hidden = env.document?.visibilityState === 'hidden'
    scheduleLoop()
  }

  const onWindowResize = () => {
    resize()
    if (active && !hidden) drawFrame(lastTs || 0)
  }

  const mount = (el) => {
    if (!el) return false
    if (canvas === el && active) return true
    if (canvas && canvas !== el) unmount()
    canvas = el
    if (typeof canvas.getContext !== 'function') {
      active = false
      emitStats()
      return false
    }
    ctx = canvas.getContext('2d')
    if (!ctx) {
      active = false
      emitStats()
      return false
    }
    active = true
    env.document?.addEventListener?.('visibilitychange', onVisibilityChange)
    env.addEventListener?.('resize', onWindowResize)
    if (typeof env.ResizeObserver === 'function') {
      resizeObs = new env.ResizeObserver(() => {
        resize()
        if (active && !hidden) drawFrame(lastTs || 0)
      })
      resizeObs.observe(canvas)
    }
    resize()
    scheduleLoop()
    emitStats()
    return true
  }

  const unmount = () => {
    if (rafId && typeof env.cancelAnimationFrame === 'function') {
      env.cancelAnimationFrame(rafId)
      rafId = null
    }
    if (resizeObs) { try { resizeObs.disconnect() } catch {} resizeObs = null }
    env.document?.removeEventListener?.('visibilitychange', onVisibilityChange)
    env.removeEventListener?.('resize', onWindowResize)
    flights.length = 0
    for (let i = 0; i < MAX_BURSTS; i += 1) bursts[i].active = false
    for (let i = 0; i < MAX_WAVES; i += 1) waves[i].active = false
    for (let i = 0; i < MAX_ORBITS; i += 1) orbits[i].active = false
    canvas = null
    ctx = null
    active = false
    emitStats()
  }

  const updateScene = (scene) => {
    edges = collectEdgeSpecs(scene)
    if (active && !hidden) drawFrame(lastTs || 0)
    emitStats()
  }

  const setProfile = ({ qualityTier, isReducedMotion } = {}) => {
    if (qualityTier) tier = qualityTier
    if (typeof isReducedMotion === 'boolean') reducedMotion = isReducedMotion
    scheduleLoop()
    emitStats()
  }

  const enqueueFlight = ({ fromX, fromY, toX, toY, color = 'var(--signal)', durationMs = 520, eventId = null, label = '' }) => {
    if (!active || reducedMotion || tier === 'not' || tier === 'reduced-motion') return false
    if (flights.length >= MAX_FLIGHTS) flights.shift()
    flights.push({
      fromX: Number(fromX || 0),
      fromY: Number(fromY || 0),
      toX: Number(toX || 0),
      toY: Number(toY || 0),
      color,
      durationMs: Math.max(160, Number(durationMs) || 520),
      eventId,
      label: String(label || '').slice(0, 24),
      startedAt: Date.now(),
    })
    return true
  }

  const enqueueBurst = ({
    x = 0,
    y = 0,
    color = 'var(--signal)',
    secondaryColor = '#a855f7',
    count = 10,
    preset = 'arc-pulse',
    shape = 'ring',
    durationMs = 900,
    intensity = 3,
  } = {}) => {
    if (!active || reducedMotion || tier === 'not' || tier === 'reduced-motion') return false
    let slot = null
    for (let i = 0; i < MAX_BURSTS; i += 1) {
      if (!bursts[i].active) { slot = bursts[i]; break }
    }
    if (!slot) {
      slot = bursts[burstCursor % MAX_BURSTS]
      burstCursor += 1
    }
    slot.active = true
    slot.x = Number(x || 0)
    slot.y = Number(y || 0)
    slot.color = color || 'var(--signal)'
    slot.secondaryColor = secondaryColor || color || '#a855f7'
    slot.count = Math.max(4, Math.min(20, Number(count) || 10))
    slot.preset = String(preset || 'arc-pulse')
    slot.shape = String(shape || 'ring')
    slot.startedAt = Date.now()
    slot.durationMs = Math.max(240, Number(durationMs) || 900)
    slot.intensity = Math.max(1, Math.min(5, Number(intensity) || 3))
    slot.seed = (burstCursor * 0.73) % (Math.PI * 2)
    return true
  }

  const enqueueWave = ({
    x = 0,
    y = 0,
    color = 'var(--signal)',
    secondaryColor = 'var(--mint)',
    kind = 'wave',
    durationMs = 640,
    intensity = 3,
  } = {}) => {
    if (!active || reducedMotion || tier === 'not' || tier === 'reduced-motion') return false
    let slot = null
    for (let i = 0; i < MAX_WAVES; i += 1) {
      if (!waves[i].active) { slot = waves[i]; break }
    }
    if (!slot) {
      slot = waves[waveCursor % MAX_WAVES]
      waveCursor += 1
    }
    slot.active = true
    slot.x = Number(x || 0)
    slot.y = Number(y || 0)
    slot.color = color || 'var(--signal)'
    slot.secondaryColor = secondaryColor || color || 'var(--mint)'
    slot.kind = kind === 'echo' ? 'echo' : 'wave'
    slot.startedAt = Date.now()
    slot.durationMs = Math.max(200, Number(durationMs) || 640)
    slot.maxRadius = 42 + Math.max(1, Math.min(5, Number(intensity) || 3)) * 10
    slot.rings = slot.kind === 'echo' ? 1 : 2
    return true
  }

  const enqueueOrbit = ({
    x = 0,
    y = 0,
    color = '#38bdf8',
    secondaryColor = 'var(--butter)',
    mode = 'orbit',
    count = 6,
    durationMs = 680,
    radius = 36,
  } = {}) => {
    if (!active || reducedMotion || tier === 'not' || tier === 'reduced-motion') return false
    let slot = null
    for (let i = 0; i < MAX_ORBITS; i += 1) {
      if (!orbits[i].active) { slot = orbits[i]; break }
    }
    if (!slot) {
      slot = orbits[orbitCursor % MAX_ORBITS]
      orbitCursor += 1
    }
    slot.active = true
    slot.x = Number(x || 0)
    slot.y = Number(y || 0)
    slot.color = color || '#38bdf8'
    slot.secondaryColor = secondaryColor || 'var(--butter)'
    slot.mode = mode === 'charge' ? 'charge' : 'orbit'
    slot.count = Math.max(3, Math.min(12, Number(count) || 6))
    slot.startedAt = Date.now()
    slot.durationMs = Math.max(200, Number(durationMs) || 680)
    slot.radius = Math.max(22, Math.min(64, Number(radius) || 36))
    slot.seed = (orbitCursor * 0.91) % (Math.PI * 2)
    return true
  }

  const setHoverTarget = (agentId = null, connectedIds = null) => {
    const nextId = agentId ? String(agentId) : null
    const nextConn = connectedIds instanceof Set ? new Set(connectedIds) : new Set(Array.isArray(connectedIds) ? connectedIds : [])
    if (nextId) nextConn.add(nextId)
    hoverAgentId = nextId
    hoverConnectedIds = nextConn
    if (active && !hidden) drawFrame(lastTs || 0)
  }

  return {
    mount,
    unmount,
    updateScene,
    setProfile,
    setHoverTarget,
    enqueueFlight,
    enqueueBurst,
    enqueueWave,
    enqueueOrbit,
    isActive: () => active,
    stats: () => {
      let activeBursts = 0
      for (let i = 0; i < MAX_BURSTS; i += 1) {
        if (bursts[i].active) activeBursts += 1
      }
      let activeWaves = 0
      for (let i = 0; i < MAX_WAVES; i += 1) {
        if (waves[i].active) activeWaves += 1
      }
      let activeOrbits = 0
      for (let i = 0; i < MAX_ORBITS; i += 1) {
        if (orbits[i].active) activeOrbits += 1
      }
      return {
        canvasActive: active,
        edgeCount: edges.length,
        hoverAgentId,
        canvasParticles: active ? particleLimitForTier(tier, reducedMotion) : 0,
        activeFlights: flights.length,
        activeBursts,
        activeWaves,
        activeOrbits,
        transform: { ...transform },
      }
    },
  }
}
