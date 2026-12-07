// Echte Pruefung eines Schluessels: Modelle abrufen und genau ein Token anfordern.
// Der Wert verlaesst diese Datei nicht in Richtung Antwort oder Trace.
import { modelConfig } from './router.mjs'
import { authHeaders } from './providers.mjs'

const TIMEOUT_MS = 15000

function hostOf(url) {
  try {
    return new URL(url).host
  } catch {
    return String(url || '')
  }
}

function mask(text, secret) {
  let out = String(text || '')
  if (secret) out = out.replaceAll(secret, '***')
  // Ein Anbieter kann den Key auch umgewandelt echoen (gekuerzt, in Quotes,
  // URL-codiert). Deshalb zusaetzlich die belegten Prefix-Formate maskieren:
  // NVIDIA, Agnes/OpenRouter/Gemini, Groq, Cerebras, Together, Z.ai.
  out = out.replace(/\b(nvapi|sk|gsk_|csk|xai|tgp_v1_|zai)[-_A-Za-z0-9]{8,}\b/g, '$1-***')
  out = out.replace(/\bAIza[A-Za-z0-9_-]{10,}\b/g, 'AIza-***')
  return out.replace(/\s+/g, ' ').trim().slice(0, 240)
}

async function call(fn, timeout = TIMEOUT_MS) {
  const started = Date.now()
  try {
    const res = await fn(AbortSignal.timeout(timeout))
    return { res, ms: Date.now() - started }
  } catch (error) {
    return { error, ms: Date.now() - started }
  }
}

export async function testKey({ name, value, providerId, model: wantedModel }) {
  const model = modelConfig(wantedModel, providerId)
  const base = String(model.baseUrl || '').replace(/\/+$/, '')
  const headers = {
    'Content-Type': 'application/json',
    ...authHeaders(model.auth, value, model.headers),
  }
  const checks = []

  const models = await call((signal) => fetch(`${base}/models`, { headers, signal }))
  if (models.error) {
    checks.push({ check: 'models', ok: false, status: 0, ms: models.ms, detail: mask(models.error.message, value) })
  } else {
    const text = await models.res.text().catch(() => '')
    let count = null
    try {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed.data)) count = parsed.data.length
    } catch {}
    const shape = count !== null
    checks.push({
      check: 'models',
      ok: models.res.ok && shape,
      status: models.res.status,
      ms: models.ms,
      detail: models.res.ok && shape ? `${count} Modelle` : models.res.ok ? '200 ohne Modelldaten' : mask(text, value),
    })
  }

  const chat = await call((signal) =>
    fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: model.id,
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 1,
        temperature: 0,
      }),
      signal,
    }),
  )
  if (chat.error) {
    checks.push({ check: 'chat', ok: false, status: 0, ms: chat.ms, detail: mask(chat.error.message, value) })
  } else {
    const text = await chat.res.text().catch(() => '')
    let detail = '1 Completion-Token angefordert'
    let shape = false
    try {
      const parsed = JSON.parse(text)
      shape = Array.isArray(parsed.choices) && parsed.choices.length > 0
      const usage = parsed.usage
      if (usage) detail = `${usage.total_tokens ?? usage.completion_tokens ?? 1} Token verbraucht`
      if (chat.res.ok && !shape) detail = '200 ohne Chat-JSON'
      if (!chat.res.ok) detail = mask(text, value)
    } catch {
      if (chat.res.ok) detail = '200 ohne Chat-JSON'
      else detail = mask(text, value)
    }
    checks.push({ check: 'chat', ok: chat.res.ok && shape, status: chat.res.status, ms: chat.ms, detail })
  }

  const byName = Object.fromEntries(checks.map((c) => [c.check, c]))
  const chatCheck = byName.chat
  // /models ist bei einigen Anbietern oeffentlich: 200 beweist keinen gueltigen Key.
  // Das Urteil haengt am authentifizierten Chat-Call.
  let verdict = 'unknown'
  if (chatCheck?.ok) verdict = 'valid'
  else if (chatCheck && (chatCheck.status === 401 || chatCheck.status === 403)) verdict = 'invalid'
  else if (chatCheck?.status === 429) verdict = 'valid'
  else if (chatCheck?.status === 0 && checks.every((c) => c.status === 0)) verdict = 'unreachable'

  return {
    name,
    verdict,
    provider: model.provider,
    model: model.id,
    baseUrlHost: hostOf(base),
    checks,
    models: byName.models?.ok || false,
    chat: byName.chat?.ok || false,
  }
}
