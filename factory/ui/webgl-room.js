// L1 WebGL-Raumatmosphaere: warmes Studio-Holz, Fensterlicht, Tiefe und
// stimmungsgekoppelte Lichtstimmung. Faellt bei fehlendem WebGL, Kontextverlust
// oder im statischen Not-/Reduced-Motion-Profil sauber auf CSS / #bg-layer zurueck.
import { W, H } from '/ui/graph-geometry.js'

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`

const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uAccent;
uniform float uIntensity;
uniform float uWarmth;
uniform float uActivity;
uniform vec2 uFocus;

float grainHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = vUv;
  float aspect = max(1.0, uRes.x / max(1.0, uRes.y));

  // Warmes geroestetes Walnuss-/Kastanienholz mit feiner Dielen-Fuge & tiefem Kontrast
  vec3 baseDark = vec3(0.068, 0.044, 0.029);
  vec3 woodTone = mix(vec3(0.165, 0.105, 0.068), vec3(0.265, 0.174, 0.110), uWarmth);
  float plank = sin(uv.y * 28.0 + sin(uv.x * 3.8) * 1.2) * 0.5 + 0.5;
  float fineGrain = sin(uv.y * 92.0 + uv.x * 7.0) * 0.5 + 0.5;
  float seam = smoothstep(0.96, 1.0, abs(sin(uv.y * 9.42)));
  float subtleGrain = grainHash(floor(uv * vec2(220.0, 90.0))) * 0.015;
  vec3 room = mix(baseDark, woodTone, 0.34 + plank * 0.18 + fineGrain * 0.06) - seam * 0.020 + subtleGrain;

  // Schraege Sonnenstrahlen vom Atelierfenster + sanfte Atelier-Atmung im Idle
  float idleBreath = 0.90 + 0.10 * sin(uTime * 0.55);
  float driftA = sin(uTime * 0.24) * 0.028;
  float driftB = cos(uTime * 0.17) * 0.022;
  float beam1 = smoothstep(0.44, 0.0, abs((uv.x * 0.85 - uv.y * 0.62) + 0.08 + driftA));
  float beam2 = smoothstep(0.32, 0.0, abs((uv.x * 0.81 - uv.y * 0.66) - 0.18 + driftB));
  float beam3 = smoothstep(0.22, 0.0, abs((uv.x * 0.78 - uv.y * 0.64) - 0.36 + driftA * 0.7));
  float sunWash = (beam1 * 0.105 + beam2 * 0.062 + beam3 * 0.032) * idleBreath;

  // Warme Tisch-Pools + dynamisches Focus-Licht auf aktive Arbeit
  float centerPool = exp(-length((uv - vec2(0.46, 0.50)) * vec2(aspect, 1.0)) * 1.55);
  float topRightLantern = exp(-length((uv - vec2(0.85, 0.88)) * vec2(aspect, 1.0)) * 2.3);
  float bottomLeftWarm = exp(-length((uv - vec2(0.13, 0.16)) * vec2(aspect, 1.0)) * 2.1);
  float focusPool = exp(-length((uv - uFocus) * vec2(aspect, 1.0)) * 2.6);

  vec3 sunTint = mix(vec3(1.0, 0.82, 0.56), uAccent, 0.40);
  float pulse = 0.93 + (0.04 + 0.05 * uActivity) * sin(uTime * (0.85 + uActivity * 0.9));
  room += sunTint * (sunWash + centerPool * 0.145) * uIntensity * pulse;
  room += uAccent * focusPool * (0.06 + 0.11 * uActivity) * uIntensity;
  room += vec3(1.0, 0.74, 0.42) * (topRightLantern * 0.125 + bottomLeftWarm * 0.088) * uWarmth;

  // Knackiger Rand-Kontrast (Vignette) fuer Vordergrund-Lesbarkeit
  float vig = smoothstep(1.24, 0.24, length((uv - 0.5) * vec2(1.10, 1.04)));
  room *= mix(0.48, 1.0, vig);

  gl_FragColor = vec4(room, 0.97);
}
`

export function moodUniformFor(mood = 'quiet', tone = 'calm') {
  if (mood === 'troubled' || mood === 'disconnected' || tone === 'bad') {
    return { accent: [1.0, 0.38, 0.35], intensity: 0.72, warmth: 0.38, activity: 0.55 }
  }
  if (mood === 'waiting' || mood === 'stale' || tone === 'warn') {
    return { accent: [1.0, 0.72, 0.30], intensity: 0.85, warmth: 0.62, activity: 0.42 }
  }
  if (mood === 'focused' || mood === 'busy' || mood === 'celebrating' || tone === 'signal') {
    return { accent: [0.84, 1.0, 0.25], intensity: mood === 'celebrating' ? 1.05 : 0.9, warmth: 0.82, activity: mood === 'busy' ? 1.0 : 0.82 }
  }
  return { accent: [1.0, 0.68, 0.51], intensity: 0.72, warmth: 0.66, activity: 0.12 }
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh)
    return null
  }
  return sh
}

export function createWebglRoom({ env = globalThis, onStats = null } = {}) {
  let canvas = null
  let gl = null
  let program = null
  let buf = null
  let uLoc = null
  let rafId = null
  let resizeObs = null
  let tier = 'full'
  let reducedMotion = false
  let hidden = env.document?.visibilityState === 'hidden'
  let mood = 'quiet'
  let tone = 'calm'
  let targetFocus = [0.48, 0.52]
  let curUniforms = { accent: [1.0, 0.68, 0.51], intensity: 0.72, warmth: 0.66, activity: 0.12, focus: [0.48, 0.52] }
  let webglActive = false
  let fallbackReason = 'unmounted'
  let gpuMs = null
  let startTs = 0
  let cssW = W
  let cssH = H

  const emitStats = () => {
    onStats?.({
      webglActive,
      fallbackReason,
      gpuMs,
      mood,
    })
  }

  const setCanvasVisible = (visible) => {
    if (canvas?.style) canvas.style.display = visible ? '' : 'none'
  }

  const shouldAnimate = () => webglActive && !hidden && !reducedMotion && tier !== 'not' && tier !== 'reduced-motion'

  const resize = () => {
    if (!canvas) return
    const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null
    cssW = Math.max(1, Math.round(rect?.width || canvas.clientWidth || W))
    cssH = Math.max(1, Math.round(rect?.height || canvas.clientHeight || H))
    const dpr = Math.min(2, Math.max(1, Number(env.devicePixelRatio || 1)))
    const targetW = Math.round(cssW * (tier === 'spar' ? 1 : dpr))
    const targetH = Math.round(cssH * (tier === 'spar' ? 1 : dpr))
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }
    if (gl && webglActive) gl.viewport(0, 0, canvas.width, canvas.height)
  }

  const drawFrame = (ts) => {
    if (!gl || !program || !webglActive) return
    if (typeof gl.isContextLost === 'function' && gl.isContextLost()) {
      onContextLost()
      return
    }
    const t0 = env.performance?.now ? env.performance.now() : Date.now()
    if (!startTs) startTs = ts
    const sec = reducedMotion || tier === 'not' || tier === 'reduced-motion' ? 0 : (ts - startTs) / 1000
    const target = moodUniformFor(mood, tone)
    const rate = shouldAnimate() ? 0.08 : 1.0
    curUniforms.accent[0] += (target.accent[0] - curUniforms.accent[0]) * rate
    curUniforms.accent[1] += (target.accent[1] - curUniforms.accent[1]) * rate
    curUniforms.accent[2] += (target.accent[2] - curUniforms.accent[2]) * rate
    curUniforms.intensity += (target.intensity - curUniforms.intensity) * rate
    curUniforms.warmth += (target.warmth - curUniforms.warmth) * rate
    curUniforms.activity += ((target.activity ?? 0.2) - curUniforms.activity) * rate
    curUniforms.focus[0] += (targetFocus[0] - curUniforms.focus[0]) * rate
    curUniforms.focus[1] += (targetFocus[1] - curUniforms.focus[1]) * rate

    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    const loc = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    gl.uniform1f(uLoc.uTime, sec)
    gl.uniform2f(uLoc.uRes, canvas.width || cssW, canvas.height || cssH)
    gl.uniform3f(uLoc.uAccent, curUniforms.accent[0], curUniforms.accent[1], curUniforms.accent[2])
    gl.uniform1f(uLoc.uIntensity, curUniforms.intensity)
    gl.uniform1f(uLoc.uWarmth, curUniforms.warmth)
    if (uLoc.uActivity !== null && uLoc.uActivity !== undefined) gl.uniform1f(uLoc.uActivity, curUniforms.activity)
    if (uLoc.uFocus !== null && uLoc.uFocus !== undefined) gl.uniform2f(uLoc.uFocus, curUniforms.focus[0], curUniforms.focus[1])
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    const t1 = env.performance?.now ? env.performance.now() : Date.now()
    const dt = Math.max(0, t1 - t0)
    gpuMs = gpuMs === null ? Math.round(dt * 100) / 100 : Math.round((gpuMs * 0.8 + dt * 0.2) * 100) / 100
  }

  const loop = (ts) => {
    rafId = null
    if (!shouldAnimate()) return
    drawFrame(ts)
    emitStats()
    if (typeof env.requestAnimationFrame === 'function') {
      rafId = env.requestAnimationFrame(loop)
    }
  }

  const scheduleLoop = () => {
    if (rafId && typeof env.cancelAnimationFrame === 'function') {
      env.cancelAnimationFrame(rafId)
      rafId = null
    }
    if (!webglActive) return
    if (shouldAnimate() && typeof env.requestAnimationFrame === 'function') {
      rafId = env.requestAnimationFrame(loop)
    } else if (!hidden) {
      drawFrame(startTs || 0)
      emitStats()
    }
  }

  const initContext = () => {
    if (!canvas || typeof canvas.getContext !== 'function') {
      webglActive = false
      fallbackReason = 'no_canvas'
      setCanvasVisible(false)
      emitStats()
      return false
    }
    const opts = { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }
    gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts)
    if (!gl) {
      webglActive = false
      fallbackReason = 'webgl_unavailable'
      setCanvasVisible(false)
      emitStats()
      return false
    }
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC)
    if (!vs || !fs) {
      webglActive = false
      fallbackReason = 'shader_compile_failed'
      setCanvasVisible(false)
      emitStats()
      return false
    }
    program = gl.createProgram()
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      webglActive = false
      fallbackReason = 'program_link_failed'
      setCanvasVisible(false)
      emitStats()
      return false
    }
    buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    uLoc = {
      uTime: gl.getUniformLocation(program, 'uTime'),
      uRes: gl.getUniformLocation(program, 'uRes'),
      uAccent: gl.getUniformLocation(program, 'uAccent'),
      uIntensity: gl.getUniformLocation(program, 'uIntensity'),
      uWarmth: gl.getUniformLocation(program, 'uWarmth'),
      uActivity: gl.getUniformLocation(program, 'uActivity'),
      uFocus: gl.getUniformLocation(program, 'uFocus'),
    }
    webglActive = true
    fallbackReason = null
    setCanvasVisible(true)
    resize()
    scheduleLoop()
    emitStats()
    return true
  }

  const onContextLost = (e) => {
    e?.preventDefault?.()
    webglActive = false
    fallbackReason = 'context_lost'
    setCanvasVisible(false)
    if (rafId && typeof env.cancelAnimationFrame === 'function') {
      env.cancelAnimationFrame(rafId)
      rafId = null
    }
    emitStats()
  }

  const onContextRestored = () => {
    initContext()
  }

  const onVisibilityChange = () => {
    hidden = env.document?.visibilityState === 'hidden'
    scheduleLoop()
  }

  const mount = (el) => {
    if (!el) return false
    if (canvas === el && gl) return webglActive
    if (canvas && canvas !== el) unmount()
    canvas = el
    canvas.addEventListener?.('webglcontextlost', onContextLost)
    canvas.addEventListener?.('webglcontextrestored', onContextRestored)
    env.document?.addEventListener?.('visibilitychange', onVisibilityChange)
    if (typeof env.ResizeObserver === 'function') {
      resizeObs = new env.ResizeObserver(() => {
        resize()
        if (webglActive && !shouldAnimate() && !hidden) drawFrame(startTs || 0)
      })
      resizeObs.observe(canvas)
    }
    return initContext()
  }

  const unmount = () => {
    if (rafId && typeof env.cancelAnimationFrame === 'function') {
      env.cancelAnimationFrame(rafId)
      rafId = null
    }
    if (resizeObs) { try { resizeObs.disconnect() } catch {} resizeObs = null }
    if (canvas) {
      canvas.removeEventListener?.('webglcontextlost', onContextLost)
      canvas.removeEventListener?.('webglcontextrestored', onContextRestored)
      setCanvasVisible(false)
    }
    env.document?.removeEventListener?.('visibilitychange', onVisibilityChange)
    canvas = null
    gl = null
    program = null
    buf = null
    webglActive = false
    fallbackReason = 'unmounted'
    emitStats()
  }

  const setMood = ({ mood: nextMood = 'quiet', tone: nextTone = 'calm' } = {}) => {
    mood = nextMood
    tone = nextTone
    if (webglActive && !shouldAnimate() && !hidden) {
      drawFrame(startTs || 0)
      emitStats()
    }
  }

  const setFocusPoint = (nx = 0.48, ny = 0.52) => {
    targetFocus = [
      Math.max(0.05, Math.min(0.95, Number.isFinite(nx) ? nx : 0.48)),
      Math.max(0.05, Math.min(0.95, Number.isFinite(ny) ? ny : 0.52)),
    ]
    if (webglActive && !shouldAnimate() && !hidden) {
      drawFrame(startTs || 0)
    }
  }

  const setProfile = ({ qualityTier, isReducedMotion } = {}) => {
    if (qualityTier) tier = qualityTier
    if (typeof isReducedMotion === 'boolean') reducedMotion = isReducedMotion
    resize()
    scheduleLoop()
  }

  return {
    mount,
    unmount,
    setMood,
    setFocusPoint,
    setProfile,
    isActive: () => webglActive,
    stats: () => ({ webglActive, fallbackReason, gpuMs, mood, tier, reducedMotion }),
  }
}
