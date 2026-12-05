// Daemon: HTTP-API, Live-Stream und Web-Oberflaeche auf 127.0.0.1.
import http from 'node:http'
import path from 'node:path'
import { readFile, writeFile, unlink } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { config, ROOT } from './lib/store.mjs'
import { dbInfo } from './lib/db.mjs'
import {
  init, enqueue, enqueueBatch, status, job, boardPost, commentOnThread, closeThread, setRoleMode,
  boardState,
  readThread, fetchThread, rolesList, registerRole, removeRole,
  agentsList, spawnAgent, retireAgent, runsList, releaseJob, shutdown,
} from './lib/orchestrator.mjs'
import { stream, tail, trace } from './lib/trace.mjs'
import { routingSnapshot, keyCount, keyValueFor, reloadKeys, keyValue, modelConfig } from './lib/router.mjs'
import { envSource, effectiveEnv, writeEnvValue, removeEnvValue } from './lib/env.mjs'
import { activeProvider, activeProviderId, getProvider, providerStatus, allKeyNames, modelIsValid } from './lib/providers.mjs'
import { modelScores } from './lib/model-router.mjs'
import { createSession, listSessions, getSession, closeSession, sessionDigest } from './lib/session-repo.mjs'
import { startMission, missionsList, getMission } from './lib/mission.mjs'
import { testKey } from './lib/keycheck.mjs'
import { configView } from './lib/config-view.mjs'
import { listWorkspaces } from './lib/workspaces.mjs'
import { capabilitySnapshot, refreshCapabilityMetadata, syncCapabilityRegistry } from './lib/capability-store.mjs'

const PORT = Number(process.env.FACTORY_PORT || config.port || 7717)
const HOST = process.env.FACTORY_HOST || config.host || '127.0.0.1'
const UI = new URL('./ui/index.html', import.meta.url)
const UI_CSS = new URL('./ui/theme.css', import.meta.url)
const UI_JS = new URL('./ui/app.js', import.meta.url)

const json = (res, code, data) => {
  const body = JSON.stringify(data)
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(body)
}

async function bodyOf(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > 1_000_000) throw Object.assign(new Error('Body zu gross'), { code: 'too_large' })
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('JSON ungueltig'), { code: 'bad_request' })
  }
}

const bad = (message) => Object.assign(new Error(message), { code: 'bad_request' })
const clampedCount = (value, fallback, min, max) => {
  const n = Number(value ?? fallback)
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback
}

// Lokale Provider haben kein universelles Default-Modell. Beim Aktivieren einmal
// /models fragen, statt den Nutzer eine Modell-ID raten zu lassen.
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
  try {
    parsed = await response.json()
  } catch {}
  const first = Array.isArray(parsed?.data) ? parsed.data[0] : null
  const id = first?.id || first?.name
  if (!id) throw bad(`${provider.name}: kein Modell geladen`)
  return String(id)
}

// Die UI laeuft auf derselben Origin; ein fremder Browser-Tab soll keine Keys schreiben.
function requireSameOrigin(req) {
  const origin = req.headers.origin
  if (!origin) return
  let host = null
  try {
    host = new URL(origin).host
  } catch {}
  if (host !== req.headers.host) throw Object.assign(new Error('Origin nicht erlaubt'), { code: 'forbidden' })
}

let keyTestRunning = false

async function handle(req, res) {
  const url = new URL(req.url, `http://${HOST}:${PORT}`)
  const route = url.pathname

  if (route === '/' || route === '/index.html') {
    const html = await readFile(UI, 'utf8')
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(html)
  }

  if (route === '/ui.css') {
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(UI_CSS, 'utf8'))
  }

  if (route === '/ui.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(UI_JS, 'utf8'))
  }

  if (route.startsWith('/ui/') && route.endsWith('.js')) {
    const name = route.slice('/ui/'.length)
    if (/^[a-z0-9-]+\.js$/.test(name)) {
      try {
        const source = await readFile(new URL(`./ui/${name}`, import.meta.url), 'utf8')
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
        return res.end(source)
      } catch {}
    }
  }

  if (route === '/api/health') {
    return json(res, 200, {
      ok: true,
      pid: process.pid,
      port: PORT,
      db: dbLabel(),
      source: process.env.FACTORY_RUN_SOURCE || 'host',
    })
  }

  if (route === '/api/runs' && req.method === 'GET') {
    return json(res, 200, { runs: runsList(Number(url.searchParams.get('limit') || 20)) })
  }

  if (route === '/api/status' && req.method === 'GET') {
    return json(res, 200, status())
  }

  if (route === '/api/workspaces' && req.method === 'GET') {
    const workspaces = listWorkspaces()
    return json(res, 200, {
      workspaces,
      configured: workspaces.length > 0,
      // Leere Konfiguration ist kein stilles Nichts: ein fester, host-pfadfreier
      // Grund macht den Zustand fuer UI und Tests eindeutig.
      ...(workspaces.length === 0 ? { reasonCode: 'keine_konfiguration' } : {}),
      defaultRoot: '/project',
    })
  }

  if (route === '/api/agents' && req.method === 'GET') {
    return json(res, 200, await agentsList())
  }

  if (route === '/api/agents' && req.method === 'POST') {
    return json(res, 201, await spawnAgent(await bodyOf(req)))
  }

  const retire = route.match(/^\/api\/agents\/([^/]+)\/retire$/)
  if (retire && req.method === 'POST') {
    return json(res, 200, await retireAgent(decodeURIComponent(retire[1])))
  }

  if (route === '/api/routing' && req.method === 'GET') {
    return json(res, 200, await routingSnapshot())
  }

  if (route === '/api/model-scores' && req.method === 'GET') {
    return json(res, 200, { scores: modelScores(url.searchParams.get('scope') || null) })
  }

  if (route === '/api/capabilities/refresh' && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    const providerId = String(body.provider || activeProviderId())
    const result = await refreshCapabilityMetadata(providerId)
    await trace('capabilities.refresh', { provider: providerId, updated: result.updated.length, skipped: result.skipped.length })
    return json(res, 200, result)
  }

  if (route === '/api/capabilities' && req.method === 'GET') {
    return json(res, 200, {
      capabilities: capabilitySnapshot({
        provider: url.searchParams.get('provider') || '',
        model: url.searchParams.get('model') || '',
      }),
      // Facts and learned scores stay separate on purpose; this endpoint must
      // never turn a capability into a quality claim.
      scoresTable: 'model_scores',
    })
  }

  if (route === '/api/sessions' && req.method === 'GET') {
    return json(res, 200, { sessions: listSessions() })
  }

  if (route === '/api/sessions' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 201, createSession(await bodyOf(req)))
  }

  if (route === '/api/missions' && req.method === 'GET') {
    return json(res, 200, { missions: missionsList(clampedCount(url.searchParams.get('limit'), 30, 1, 100)) })
  }

  if (route === '/api/missions' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 201, await startMission(await bodyOf(req)))
  }

  const mission = route.match(/^\/api\/missions\/([^/]+)$/)
  if (mission && req.method === 'GET') {
    const found = getMission(decodeURIComponent(mission[1]))
    if (!found) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
    return json(res, 200, found)
  }

  const sessionRoute = route.match(/^\/api\/sessions\/([^/]+)$/)
  if (sessionRoute && req.method === 'GET') {
    const session = getSession(decodeURIComponent(sessionRoute[1]))
    if (!session) return json(res, 404, { error: 'Session unbekannt' })
    return json(res, 200, { session, digest: sessionDigest(session.id, config.sessionContextBytes || 16000) })
  }

  const closeSessionRoute = route.match(/^\/api\/sessions\/([^/]+)\/close$/)
  if (closeSessionRoute && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, closeSession(decodeURIComponent(closeSessionRoute[1])))
  }

  const swarmRoute = route.match(/^\/api\/sessions\/([^/]+)\/swarm$/)
  if (swarmRoute && req.method === 'POST') {
    requireSameOrigin(req)
    const session = getSession(decodeURIComponent(swarmRoute[1]))
    if (!session) return json(res, 404, { error: 'Session unbekannt' })
    if (session.state !== 'active') return json(res, 409, { error: 'Session ist geschlossen' })
    const body = await bodyOf(req)
    const goal = String(body.goal || '').trim().slice(0, 4000)
    if (!goal) throw bad('goal ist Pflicht')
    const project = String(body.project || session.project || '—').trim().slice(0, 240)
    // Die Rollenauswahl kann den Orchestrator explizit mitschicken. Dann ist
    // der Batch kein flacher Job-Dispenser, sondern startet den persistenten
    // Orchestrator-Run als Wurzel des Schwarms. `hierarchical` bleibt als
    // kompatibler Alias fuer bestehende Aufrufer erhalten.
    const wantsOrchestrator = body.orchestrator === true || body.orchestrator === 'true' ||
      String(body.role || '').toLowerCase() === 'orchestrator' || body.hierarchical === true || body.hierarchical === 'true'
    const policy = {
      collectors: clampedCount(body.collectors, config.batch?.collectors ?? 4, 1, 12),
      thinkers: clampedCount(body.thinkers, config.batch?.thinkers ?? 1, 0, 2),
      editors: clampedCount(body.editors, config.batch?.editors ?? 2, 0, 6),
      reviewers: clampedCount(body.reviewers, config.batch?.reviewers ?? 3, 1, 8),
    }
    if (wantsOrchestrator) {
      const manager = await enqueue({
        role: 'orchestrator',
        task: `Nutzerauftrag: ${goal}\n\nDu bist Projektmanager. Zerlege den Auftrag in Abteilungen und delegiere per dispatch_job (einzeln) oder dispatch_jobs (1–12 Jobs atomar) an department-manager. Jeder Auftrag braucht Ziel, Scope, Abnahme und Abbruchkriterium. Du implementierst nichts selbst.`,
        context: `Projekt: ${project}\nSession: ${session.name}\nHierarchie: orchestrator -> department-manager -> team-lead -> code-researcher/editor/crosscheck/test-agent.`,
        sessionId: session.id,
      })
      // Der alte Eventname bleibt fuer bestehende Trace-Konsumenten stabil; die
      // Quelle macht den neuen Rollenpfad trotzdem eindeutig.
      await trace('swarm.hierarchy', { sessionId: session.id, projekt: project, jobId: manager.id, goal: goal.slice(0, 300), quelle: String(body.role || '').toLowerCase() === 'orchestrator' ? 'role' : body.orchestrator ? 'orchestrator' : 'hierarchical' })
      return json(res, 202, { session: getSession(session.id), policy: { ...policy, hierarchical: true, orchestrator: true }, jobs: [manager] })
    }
    const tasks = []
    for (let i = 1; i <= policy.collectors; i++) {
      tasks.push({ role: 'code-researcher', task: `Bereich ${i}/${policy.collectors} sammeln: ${goal}. Lies nur diesen Ausschnitt, belege Pfad:Zeile, kein Vollbaum.` })
    }
    for (let i = 1; i <= policy.thinkers; i++) {
      tasks.push({ role: 'thinker', task: `Gesamtplan ${i}/${policy.thinkers}: ${goal}. Die Sammler laufen parallel; nutze den Session-Digest und markiere fehlende Befunde als offen. Scope und Abnahme knapp halten.` })
    }
    for (let i = 1; i <= policy.editors; i++) {
      tasks.push({ role: 'editor', task: `Kleiner Edit ${i}/${policy.editors}: ${goal}. Nur den zugewiesenen Bereich aendern, keine Sammelrefactors. Fehlt ein belegter Plan, blockiere statt zu raten.` })
    }
    for (let i = 1; i <= policy.reviewers; i++) {
      tasks.push({ role: 'crosscheck', task: `Review ${i}/${policy.reviewers}: ${goal}. Pruefe den aktuellen Stand adversarial, markiere offene Edits als findings.` })
    }
    const jobs = await enqueueBatch(tasks.map((task) => ({
      ...task,
      sessionId: session.id,
      context: `Projekt: ${project}\nSession: ${session.name}`,
    })))
    await trace('swarm.plan', { sessionId: session.id, projekt: project, jobs: jobs.length, policy, goal: goal.slice(0, 300) })
    return json(res, 202, { session: getSession(session.id), policy, jobs })
  }

  if (route === '/api/roles' && req.method === 'GET') {
    return json(res, 200, await rolesList())
  }

  // Rollen-Swap: der Agent erscheint im Schwarm, sobald er eingewechselt wird.
  if (route === '/api/roles' && req.method === 'POST') {
    return json(res, 201, await registerRole(await bodyOf(req)))
  }

  const dropRole = route.match(/^\/api\/roles\/([^/]+)$/)
  if (dropRole && req.method === 'DELETE') {
    return json(res, 200, await removeRole(decodeURIComponent(dropRole[1])))
  }

  if (route === '/api/trace' && req.method === 'GET') {
    return json(res, 200, { events: await tail(Number(url.searchParams.get('limit') || 100)) })
  }

  if (route === '/api/events') {
    return stream(res)
  }

  if (route === '/api/jobs' && req.method === 'POST') {
    const body = await bodyOf(req)
    if (body.model) {
      const provider = activeProvider()
      if (!modelIsValid(provider, String(body.model))) throw bad(`Modell nicht im Template: ${provider.id}`)
    }
    const created = await enqueue(body)
    return json(res, 202, created)
  }

  if (route.startsWith('/api/jobs/') && req.method === 'GET') {
    const found = job(route.slice('/api/jobs/'.length))
    return found ? json(res, 200, found) : json(res, 404, { error: 'Job unbekannt' })
  }

  const release = route.match(/^\/api\/jobs\/([^/]+)\/release$/)
  if (release && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await releaseJob(decodeURIComponent(release[1]), await bodyOf(req)))
  }

  if (route === '/api/board' && req.method === 'GET') {
    return json(res, 200, boardState())
  }

  if (route === '/api/board' && req.method === 'POST') {
    return json(res, 201, await boardPost(await bodyOf(req)))
  }

  const comment = route.match(/^\/api\/board\/([^/]+)\/comments$/)
  if (comment && req.method === 'POST') {
    const body = await bodyOf(req)
    return json(res, 201, await commentOnThread(comment[1], body.author || 'agent', body.body))
  }

  const fetchRoute = route.match(/^\/api\/board\/([^/]+)\/fetch$/)
  if (fetchRoute && req.method === 'POST') {
    const body = await bodyOf(req)
    if (!body.role) throw Object.assign(new Error('role ist Pflicht'), { code: 'bad_request' })
    return json(res, 200, await fetchThread(fetchRoute[1], body.role))
  }

  const read = route.match(/^\/api\/board\/([^/]+)\/read$/)
  if (read && req.method === 'POST') {
    const body = await bodyOf(req)
    if (!body.role) throw Object.assign(new Error('role ist Pflicht'), { code: 'bad_request' })
    return json(res, 200, await readThread(read[1], body.role))
  }

  const close = route.match(/^\/api\/board\/([^/]+)\/close$/)
  if (close && req.method === 'POST') {
    return json(res, 200, await closeThread(close[1]))
  }

  const mode = route.match(/^\/api\/roles\/([^/]+)\/mode$/)
  if (mode && req.method === 'POST') {
    const body = await bodyOf(req)
    return json(res, 200, await setRoleMode(mode[1], body.mode))
  }

  if (route === '/api/config' && req.method === 'GET') {
    return json(res, 200, configView())
  }

  if (route === '/api/providers' && req.method === 'GET') {
    return json(res, 200, {
      active: activeProviderId(),
      source: envSource('FACTORY_PROVIDER'),
      providers: providerStatus(),
    })
  }

  if (route === '/api/config/provider' && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    const provider = getProvider(String(body.provider || ''))
    if (!provider) throw bad('Provider unbekannt')
    if (provider.retired) throw bad(`${provider.name} ist retired und nicht aktivierbar`)
    let model = String(body.model || '').trim()
    let baseUrl = String(body.baseUrl || '').trim().replace(/\/+$/, '')
    // Custom-Ziel nicht beim Wechsel auf einen anderen Provider verlieren.
    // Eigene Namespaces bleiben im Overlay, auch wenn FACTORY_BASE_URL entfernt wird.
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
    if (!chosen && (provider.id === 'lmstudio' || provider.id === 'ollama')) {
      chosen = await discoverLocalModel(provider)
    }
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
    return json(res, 200, {
      ...view,
      saved: true,
      providerId: provider.id,
      active: activeProviderId(),
      blocked: view.provider.source === 'process' && view.provider.id !== provider.id,
    })
  }

  if (route === '/api/config/key' && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    const name = String(body.name || '')
    const value = String(body.value || '').trim()
    if (!allKeyNames().includes(name)) throw bad('Schluesselname nicht erlaubt')
    if (!/^[A-Za-z0-9._:/+=,-]{8,4096}$/.test(value)) {
      throw bad('Wert: 8-4096 Zeichen, keine Leerzeichen, keine Anfuehrungszeichen')
    }
    writeEnvValue(name, value)
    reloadKeys()
    await trace('config.key_set', { name, laenge: value.length })
    return json(res, 200, { ...configView(), saved: true, name })
  }

  const dropKey = route.match(/^\/api\/config\/key\/([^/]+)$/)
  if (dropKey && req.method === 'DELETE') {
    requireSameOrigin(req)
    const name = decodeURIComponent(dropKey[1])
    if (!allKeyNames().includes(name)) throw bad('Schluesselname nicht erlaubt')
    const removed = removeEnvValue(name)
    reloadKeys()
    await trace('config.key_removed', { name, entfernt: removed.removed })
    return json(res, 200, { ...configView(), ...removed })
  }

  if (route === '/api/config/test' && req.method === 'POST') {
    requireSameOrigin(req)
    // Sperre vor dem Body lesen, sonst koennen zwei Requests gleichzeitig starten.
    if (keyTestRunning) throw Object.assign(new Error('Key-Test laeuft bereits'), { code: 'conflict' })
    keyTestRunning = true
    try {
      const body = await bodyOf(req)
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
      // Der Test darf nur einen Key des gewaehlten Providers verwenden; sonst
      // wandert ein NVIDIA-Key an eine fremde Base-URL.
      if (requestedName && !provider.keyEnv.includes(requestedName)) {
        throw bad(`Schluessel ${requestedName} gehoert nicht zu ${provider.id}`)
      }
      // Ohne expliziten Namen den ersten gesetzten Key des Providers nehmen.
      // Faellt der nur aus AGENT_KEYS_FILE, kommt der Wert aus dem Provider-Pool.
      const envName = provider.keyEnv.find((keyName) => keyValue(keyName)) || ''
      const name = requestedName || envName || provider.keyEnv[0] || ''
      // Optionaler Wert wird direkt geprueft und NICHT gespeichert. So muss kein
      // ungueltiger Key erst ins aktive Overlay geschrieben werden.
      const typed = String(body.value || '').trim()
      if (typed && !/^[A-Za-z0-9._:/+=,-]{8,4096}$/.test(typed)) {
        throw bad('Wert: 8-4096 Zeichen, keine Leerzeichen, keine Anfuehrungszeichen')
      }
      // Listen sind erlaubt, der Test nimmt wie der gespeicherte Pfad den ersten Key.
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
      const result = await testKey({
        name: name || provider.id,
        value,
        providerId,
        model: String(body.model || '') || undefined,
      })
      await trace('config.key_test', {
        name: name || provider.id,
        provider: provider.id,
        source,
        verdict: result.verdict,
        checks: result.checks.map((c) => ({ check: c.check, status: c.status, ok: c.ok, ms: c.ms })),
      })
      return json(res, 200, { ...result, source })
    } finally {
      keyTestRunning = false
    }
  }

  return json(res, 404, { error: 'Route unbekannt', route })
}

async function healthy() {
  try {
    const res = await fetch(`http://${HOST}:${PORT}/api/health`, { signal: AbortSignal.timeout(800) })
    return res.ok
  } catch {
    return false
  }
}

async function ensure() {
  if (await healthy()) {
    console.log(`DAEMON laeuft bereits auf http://${HOST}:${PORT}`)
    return 0
  }
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--daemon'], {
    detached: true,
    stdio: 'ignore',
    env: { ...process.env },
    cwd: ROOT,
  })
  child.unref()
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 250))
    if (await healthy()) {
      console.log(`DAEMON gestartet auf http://${HOST}:${PORT} (pid ${child.pid})`)
      return 0
    }
  }
  console.error('DAEMON startet nicht. Vordergrund starten: node factory/server.mjs')
  return 1
}

if (process.argv.includes('--ensure')) {
  process.exit(await ensure())
}

await init()
// Der persistente Capability-Snapshot wird beim Start aus den versionierten
// Provider-Profilen aktualisiert. Fehler blockieren den Daemon nicht: die
// Laufzeitaufloesung in providers.mjs hat ohnehin konservative Defaults.
try {
  const capabilities = syncCapabilityRegistry()
  await trace('capabilities.sync', { rows: capabilities.length })
} catch (error) {
  await trace('capabilities.sync_error', { error: error.message })
}
const server = http.createServer((req, res) => {
  handle(req, res).catch((error) => {
    const code = { bad_request: 400, invalid_mission: 400, session_required: 400, session_closed: 409, forbidden: 403, not_found: 404, conflict: 409, unknown_role: 404 }[error.code] || 500
    json(res, code, { error: error.message, code: error.code || null })
  })
})

const PID_FILE = path.join(path.dirname(dbInfo().file), 'pid.json')
const dbLabel = () => {
  const rel = path.relative(ROOT, dbInfo().file)
  return rel.startsWith('..') ? dbInfo().file : rel
}

server.listen(PORT, HOST, async () => {
  await writeFile(PID_FILE, `${JSON.stringify({ pid: process.pid, port: PORT, host: HOST, seit: new Date().toISOString() })}\n`, 'utf8')
  await trace('http.listen', { host: HOST, port: PORT, db: dbLabel() })
  console.log(`factory daemon: http://${HOST}:${PORT}  db=${dbLabel()}`)
})

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    await unlink(PID_FILE).catch(() => {})
    await shutdown().catch(() => {})
    // SSE-Streams halten server.close() sonst offen, bis Docker SIGKILL schickt.
    server.closeAllConnections?.()
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 1500).unref()
  })
}
