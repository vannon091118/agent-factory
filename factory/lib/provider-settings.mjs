// Provider-/Key-Domaene: Validierung, Persistenz ins Overlay, Reload und
// Key-Test. HTTP-Origin und Response-Format bleiben in server.mjs; hier gibt
// es nur die fachlichen Uebergaenge und ihre Fehlercodes.
import { envSource, effectiveEnv, writeEnvValue, removeEnvValue } from './env.mjs'
import { activeProviderId, getProvider, allKeyNames, modelIsValid } from './providers.mjs'
import { keyCount, keyValueFor, keyValue, reloadKeys, modelConfig } from './router.mjs'
import { testKey } from './keycheck.mjs'
import { configView } from './config-view.mjs'
import { trace } from './trace.mjs'
import { badRequest as bad, conflict } from './domain/errors.mjs'

const VALUE_RE = /^[A-Za-z0-9._:/+=,-]{8,4096}$/
let keyTestRunning = false

async function discoverLocalModel(provider) {
  const base = modelConfig(undefined, provider.id).baseUrl
  if (!base) throw bad(`${provider.name}: Base-URL fehlt`)
  let response
  try {
    response = await fetch(`${base}/models`, { signal: AbortSignal.timeout(5000) })
  } catch (error) {
    throw bad(`${provider.name}: Modell-Erkennung fehlgeschlagen (${error.message})`)
  }
  if (!response.ok) throw bad(`${provider.name}: /models antwortet HTTP ${response.status}`)
  let parsed = null
  try { parsed = await response.json() } catch {}
  const first = Array.isArray(parsed?.data) ? parsed.data[0] : null
  const id = first?.id || first?.name
  if (!id) throw bad(`${provider.name}: kein Modell geladen`)
  return String(id)
}

export async function setProvider(body = {}) {
  const provider = getProvider(String(body.provider || ''))
  if (!provider) throw bad('Provider unbekannt')
  if (provider.retired) throw bad(`${provider.name} ist retired und nicht aktivierbar`)
  let model = String(body.model || '').trim()
  let baseUrl = String(body.baseUrl || '').trim().replace(/\/+$/, '')
  if (provider.id === 'custom') {
    const persisted = effectiveEnv()
    if (!baseUrl) baseUrl = String(persisted.CUSTOM_BASE_URL || '').trim().replace(/\/+$/, '')
    if (!model) model = String(persisted.CUSTOM_MODEL || '').trim()
  }
  if (provider.id === 'custom') {
    if (!/^https?:\/\/[^\s]+$/.test(baseUrl)) throw bad('Custom-Provider braucht eine http(s)-Base-URL')
    if (!model) throw bad('Custom-Provider braucht eine Modell-ID')
  } else if (baseUrl) {
    throw bad('Base-URL aendern nur beim Custom-Provider')
  }
  let chosen = model || provider.defaultModel
  if (!chosen && (provider.id === 'lmstudio' || provider.id === 'ollama')) chosen = await discoverLocalModel(provider)
  if (!chosen) throw bad('Modell fehlt')
  if (!modelIsValid(provider, chosen)) throw bad(`Modell nicht im Template: ${provider.id}`)
  writeEnvValue('FACTORY_PROVIDER', provider.id)
  writeEnvValue('FACTORY_MODEL', chosen)
  if (provider.id === 'custom') {
    writeEnvValue('CUSTOM_BASE_URL', baseUrl)
    writeEnvValue('CUSTOM_MODEL', chosen)
    writeEnvValue('FACTORY_BASE_URL', baseUrl)
  } else {
    removeEnvValue('FACTORY_BASE_URL')
  }
  reloadKeys(provider.id)
  await trace('config.provider_set', {
    provider: provider.id,
    model: chosen,
    base: provider.id === 'custom' ? (() => { try { return new URL(baseUrl).host } catch { return null } })() : null,
  })
  const view = configView()
  return {
    ...view,
    saved: true,
    providerId: provider.id,
    active: activeProviderId(),
    blocked: view.provider.source === 'process' && view.provider.id !== provider.id,
  }
}

export async function saveKey(body = {}) {
  const name = String(body.name || '')
  const value = String(body.value || '').trim()
  if (!allKeyNames().includes(name)) throw bad('Schluesselname nicht erlaubt')
  if (!VALUE_RE.test(value)) throw bad('Wert: 8-4096 Zeichen, keine Leerzeichen, keine Anfuehrungszeichen')
  writeEnvValue(name, value)
  reloadKeys()
  await trace('config.key_set', { name, laenge: value.length })
  return { ...configView(), saved: true, name }
}

export async function deleteKey(name) {
  if (!allKeyNames().includes(name)) throw bad('Schluesselname nicht erlaubt')
  const removed = removeEnvValue(name)
  reloadKeys()
  await trace('config.key_removed', { name, entfernt: removed.removed })
  return { ...configView(), ...removed }
}

export async function testProviderKey(body = {}) {
  if (keyTestRunning) throw conflict('Key-Test laeuft bereits')
  keyTestRunning = true
  try {
    // Der Aufrufer uebergibt eine Reader-Funktion. Die Sperre steht dadurch
    // vor dem ersten Lesen des Requests, nicht erst nach dem Parsen.
    body = typeof body === 'function' ? await body() : await body
    const providerId = String(body.provider || activeProviderId())
    const provider = getProvider(providerId)
    if (!provider) throw bad('Provider unbekannt')
    if (provider.retired) throw bad(`${provider.name} ist retired`)
    const wantedModel = String(body.model || '').trim()
    const testModel = wantedModel || provider.defaultModel
    if (!testModel) throw bad('Modell fehlt')
    if (!modelIsValid(provider, testModel)) throw bad(`Modell nicht im Template: ${provider.id}`)
    const requestedName = String(body.name || '')
    if (requestedName && !allKeyNames().includes(requestedName)) throw bad('Schluesselname nicht erlaubt')
    if (requestedName && !provider.keyEnv.includes(requestedName)) {
      throw bad(`Schluessel ${requestedName} gehoert nicht zu ${provider.id}`)
    }
    const envName = provider.keyEnv.find((keyName) => keyValue(keyName)) || ''
    const name = requestedName || envName || provider.keyEnv[0] || ''
    const typed = String(body.value || '').trim()
    if (typed && !VALUE_RE.test(typed)) throw bad('Wert: 8-4096 Zeichen, keine Leerzeichen, keine Anfuehrungszeichen')
    const typedFirst = typed.split(',').map((part) => part.trim()).filter(Boolean)[0] || ''
    const stored = requestedName
      ? keyValue(requestedName)
      : envName
        ? keyValue(envName)
        : provider.auth === 'none'
          ? null
          : keyValueFor(provider.id, 0) || null
    const value = typedFirst || stored || (provider.auth === 'none' ? 'local' : null)
    if (!value) throw bad(`Kein Wert gesetzt: ${name || provider.id}`)
    const source = typed ? 'input' : provider.auth === 'none' ? 'provider' : envSource(name) || (keyCount(provider.id) ? 'file' : null)
    const result = await testKey({ name: name || provider.id, value, providerId, model: String(body.model || '') || undefined })
    await trace('config.key_test', {
      name: name || provider.id,
      provider: provider.id,
      source,
      verdict: result.verdict,
      checks: result.checks.map((c) => ({ check: c.check, status: c.status, ok: c.ok, ms: c.ms })),
    })
    return { ...result, source }
  } finally {
    keyTestRunning = false
  }
}