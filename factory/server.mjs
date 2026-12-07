// Daemon: HTTP-API, Live-Stream und Web-Oberflaeche auf 127.0.0.1.
import http from 'node:http'
import path from 'node:path'
import { existsSync } from 'node:fs'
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
  messageJob, cancelJob,
} from './lib/orchestrator.mjs'
import { stream, tail, trace } from './lib/trace.mjs'
import { routingSnapshot } from './lib/router.mjs'
import { envSource } from './lib/env.mjs'
import { activeProvider, activeProviderId, providerStatus, modelIsValid } from './lib/providers.mjs'
import { modelScores } from './lib/model-router.mjs'
import { createSession, listSessions, getSession, closeSession, sessionDigest } from './lib/session-repo.mjs'
import { startMission, missionsList, getMission, updateMissionScope, resumeMission } from './lib/mission.mjs'
import { configView } from './lib/config-view.mjs'
import { listWorkspaces } from './lib/workspaces.mjs'
import { capabilitySnapshot, refreshCapabilityMetadata, syncCapabilityRegistry } from './lib/capability-store.mjs'
import { startSwarm } from './lib/swarm-service.mjs'
import {
  deleteKey, fetchProviderModels, removeProviderModel, saveKey, saveProviderModel, setProvider, testProviderKey,
} from './lib/provider-settings.mjs'
import { badRequest as bad } from './lib/domain/errors.mjs'
import { jobShapeProblem } from './lib/domain/job-input.mjs'
// Transport (JSON-Antwort, Body-Deckel, Status-Map) liegt in lib/http.mjs.
import { json, bodyOf, statusFor } from './lib/http.mjs'
import { timingSafeEqual } from 'node:crypto'
import {
  approveRelease, getRelease, listReleases, prepareMissionRelease, prepareSessionRelease,
  releaseApiConfig, saveReleaseConfig, setReleaseTone,
} from './lib/release-service.mjs'
import { clampCount } from './shared/domain.mjs'
import {
  applyBundle, configuredPatchRoot, listJournals, loadBundles, planBundle,
} from './lib/patcher.mjs'
import { progressionSnapshot, agentProgression } from './lib/progression.mjs'

const PORT = Number(process.env.FACTORY_PORT || config.port || 7717)
const HOST = process.env.FACTORY_HOST || config.host || '127.0.0.1'
// Auth fuer mutierende Routen. Bisher schuetzte nur der Same-Origin-Guard, und
// der steigt ohne Origin-Header sofort aus: `curl` auf denselben Host schrieb
// Keys, Jobs und Releases ohne jede Pruefung. Ein Token schliesst genau diese
// Luecke; auf Loopback bleibt es optional, weil dort nur die eigene Maschine
// zugreift.
const TOKEN = String(process.env.FACTORY_TOKEN || '').trim()
const LOOPBACK_HOSTS = new Set(['127.0.0.1', '::1', 'localhost'])
// Platzhalter-Bindungen sind keine Adresse: sie taugen weder als Origin noch
// als Vergleichswert. `0.0.0.0` in einer Origin ist immer falsch, auch wenn
// der Prozess genau darauf lauscht.
const WILDCARD_HOSTS = new Set(['0.0.0.0', '::', '[::]', ''])
const EXPOSED_BIND = !LOOPBACK_HOSTS.has(String(HOST))
// Der Token wird erzwungen, wo er etwas schuetzt: auf einer exponierten
// Bindung. Auf Loopback bleibt er freiwillig, weil die UI keinen Token
// mitsendet und ein erzwungener Token dort nur die eigene Oberflaeche
// aussperrt. Wer ihn auch lokal will, setzt FACTORY_TOKEN_REQUIRED=1.
const TOKEN_REQUIRED = String(process.env.FACTORY_TOKEN_REQUIRED || '') === '1'
const TOKEN_ENFORCED = Boolean(TOKEN) && (EXPOSED_BIND || TOKEN_REQUIRED)
// Test-Ausnahme, absichtlich laut und nicht still: nur fuer Suiten, die einen
// exponierten Bind brauchen, ohne Auth zu testen.
const ALLOW_INSECURE_BIND = String(process.env.FACTORY_ALLOW_INSECURE_BIND || '') === '1'
const UI = new URL('./ui/index.html', import.meta.url)
const UI_CSS = new URL('./ui/theme.css', import.meta.url)
const UI_JS = new URL('./ui/app.js', import.meta.url)
const RELEASE_DOMAIN_JS = new URL('./lib/domain/release.mjs', import.meta.url)
const WEIGHTING_JS = new URL('./lib/weighting.mjs', import.meta.url)
const SHARED_DOMAIN_JS = new URL('./shared/domain.mjs', import.meta.url)

// Job-Eingaben werden geprueft, bevor sie in die Queue gehen. Ohne diese
// Pruefung landet ein 5-MB-Task oder ein Array als context erst in der
// Job-Zeile und stirbt spaeter am INSERT oder im Router. Grenzen bewusst
// grosszuegig: 100k Zeichen Task und 20k Zeichen context reichen fuer jeden
// echten Auftrag und halten die DB-Zeile im Rahmen.
// Die Form-Regeln liegen in domain/job-input.mjs: dieselben Caps gelten an der
// HTTP-Tuer und fuer interne enqueue-Aufrufer (Mission/Manager/Schwarm).
function jobInputProblem(body) {
  const shape = jobShapeProblem(body)
  if (shape) return shape
  const sessionId = body.sessionId ?? body.session_id ?? null
  if (sessionId !== null) {
    if (typeof sessionId !== 'string' || !sessionId.trim()) {
      return { feld: 'sessionId', text: 'sessionId ist leer' }
    }
    const session = getSession(sessionId)
    if (!session) return { feld: 'sessionId', text: 'Session unbekannt', code: 'not_found' }
    // Geschlossene Session war schon vorher ein 400 (der Job-Pfad in
    // `queuedJob` wirft `bad_request`); die Tuer bleibt bei diesem Code und
    // ergaenzt nur das Feld, statt still auf 409 umzustellen.
    if (session.state !== 'active') {
      return { feld: 'sessionId', text: 'Session ist geschlossen' }
    }
  }
  return null
}

// Die UI laeuft auf derselben Origin; ein fremder Browser-Tab soll keine Jobs,
// Freigaben oder Keys schreiben. Verglichen wird gegen die gebundene Adresse,
// nicht gegen den angreifbaren Host-Header (DNS-Rebinding).
const SAME_ORIGIN_HOSTS = new Set([
  // Nur eine echte Bindungsadresse ist eine Origin. Wildcards fliegen raus.
  ...(WILDCARD_HOSTS.has(String(HOST)) ? [] : [`${HOST}:${PORT}`]),
  `127.0.0.1:${PORT}`,
  `localhost:${PORT}`,
  `[::1]:${PORT}`,
  `::1:${PORT}`,
  // Preview-/LAN-Origins kommen ausschliesslich aus einer expliziten Liste.
  // Der Host-Header bleibt unbenutzt: ein DNS-Rebinding darf sich hier nicht
  // selbst erlauben, nur weil es den Host-Header faelscht.
  ...String(process.env.FACTORY_EXTRA_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
])

// Zeitkonstanter Vergleich: ein Token darf nicht ueber Antwortzeiten ratbar
// werden. Laengen ungleich ist sofort falsch, das ist kein Geheimnis.
function sameSecret(given, expected) {
  const a = Buffer.from(String(given || ''))
  const b = Buffer.from(String(expected || ''))
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b)
}

function requireToken(req) {
  if (!TOKEN_ENFORCED) return
  const header = String(req.headers.authorization || '')
  const bearer = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : ''
  const direct = String(req.headers['x-factory-token'] || '').trim()
  const given = bearer || direct
  if (!given || !sameSecret(given, TOKEN)) {
    throw Object.assign(new Error('Token fehlt oder ungueltig'), { code: 'forbidden' })
  }
}

function requireSameOrigin(req) {
  const origin = req.headers.origin
  if (!origin) return
  if (String(req.headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site') {
    throw Object.assign(new Error('Origin nicht erlaubt'), { code: 'forbidden' })
  }
  let host = null
  let hostname = null
  try {
    const parsed = new URL(origin)
    host = parsed.host
    hostname = parsed.hostname
  } catch {}
  // Eine Wildcard ist keine Origin, egal was in der Allowlist steht.
  if (WILDCARD_HOSTS.has(String(hostname)) || WILDCARD_HOSTS.has(String(host))) {
    throw Object.assign(new Error('Origin nicht erlaubt'), { code: 'forbidden' })
  }
  if (!host || !SAME_ORIGIN_HOSTS.has(host)) {
    throw Object.assign(new Error('Origin nicht erlaubt'), { code: 'forbidden' })
  }
}

// Patch-Schnittstelle: der Root kommt ausschliesslich aus der Prozessumgebung.
// Ein Pfad im Request waere eine Einladung, fremde Checkouts zu beschreiben.
function patchRoot() {
  const info = configuredPatchRoot()
  if (!info.configured || info.reasonCode) {
    throw Object.assign(
      new Error(`Patch-Root nicht nutzbar: ${info.reasonCode || 'keine_konfiguration'}`),
      { code: 'patch_disabled' },
    )
  }
  return info.root
}

function patchBundleDir(root) {
  return path.join(root || ROOT, 'factory', 'patches')
}

function patchCatalogue(root) {
  const dir = patchBundleDir(root)
  // Ein fehlendes Bundle-Verzeichnis ist ein leerer Katalog, kein Daemon-Tod.
  // Ein kaputtes Bundle ist dagegen ein Fehler: als "nichts da" verkauft,
  // versteckt der Endpunkt den defekten Stand.
  if (!existsSync(dir)) return []
  return loadBundles(dir).map((bundle) => ({
    id: bundle.id,
    title: bundle.title,
    reason: bundle.reason,
    files: bundle.files.map((file) => file.path),
  }))
}

function findPatchBundle(root, id) {
  const wanted = String(id || '').trim()
  if (!wanted) throw bad('id fehlt')
  const bundle = loadBundles(patchBundleDir(root)).find((entry) => entry.id === wanted)
  if (!bundle) throw Object.assign(new Error(`Patch unbekannt: ${wanted}`), { code: 'not_found' })
  return bundle
}

async function handle(req, res) {
  const url = new URL(req.url, `http://${HOST}:${PORT}`)
  const route = url.pathname

  // Eine Stelle fuer alle mutierenden API-Routen. Ein einzelner vergessener
  // Handler ist damit kein offenes Fenster mehr.
  const mutating = req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS'
  if (mutating && route.startsWith('/api/')) {
    // Token zuerst: ohne gueltiges Token wird nichts gelesen, nichts geparst,
    // nichts geschrieben. Der Origin-Guard bleibt als zweite Wand bestehen.
    requireToken(req)
    requireSameOrigin(req)
  }
  // Lesen ist nicht automatisch harmlos: /api/trace und /api/events zeigen
  // gespeicherte Betriebsereignisse, /api/config Key-Namen samt Quelle.
  // Auf exponierter Bindung gilt der Token fuer diese drei Lese-Routen. /api/health bleibt
  // frei, sonst kann kein Healthcheck und kein Start-Warten funktionieren.
  const protectedRead = route === '/api/trace' || route === '/api/events' || route === '/api/config' || route === '/api/progression' || new RegExp('^/api/agents/[^/]+/progression
  if (!mutating && protectedRead) requireToken(req)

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

  // Dieselbe reine Domaenenschicht wie im Server, ohne Kopie im Browser.
  if (route === '/ui/domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(SHARED_DOMAIN_JS, 'utf8'))
  }

  if (route === '/ui/release-domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(RELEASE_DOMAIN_JS, 'utf8'))
  }

  // Dieselbe reine Gewichtsdefinition wie im Server, ohne Kopie im Browser.
  if (route === '/ui/weights.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(WEIGHTING_JS, 'utf8'))
  }

  // UI-Assets derselben Domaene: Module, Gesichter und spaeter Schriften.
  // Dieselbe Allowlist wie zuvor, jetzt auch fuer Bilder — kein Pfad, kein
  // Punkt im Namen, kein Ordner, also kein Ausbruch aus ./ui/.
  if (route.startsWith('/ui/')) {
    const name = route.slice('/ui/'.length)
    const asset = /^([a-z0-9-]+)\.(js|jpg|jpeg|png|webp|svg|woff2)$/.exec(name)
    if (asset) {
      const type = {
        js: 'text/javascript; charset=utf-8',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        svg: 'image/svg+xml',
        woff2: 'font/woff2',
      }[asset[2]]
      try {
        const source = asset[2] === 'js'
          ? await readFile(new URL(`./ui/${name}`, import.meta.url), 'utf8')
          : await readFile(new URL(`./ui/${name}`, import.meta.url))
        // Bilder sind unveraenderlich und teuer; Module bleiben no-store, damit
        // ein UI-Fix nicht am Browser-Cache haengt.
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': asset[2] === 'js' ? 'no-store' : 'public, max-age=3600' })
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

  // Atomare Patch-Schnittstelle. Ein Patch ist JSON, kein Skript: die API
  // fuehrt keinen Code aus, sie validiert Daten und schreibt Dateien mit
  // Backup, Journal und Rollback. Anwenden nur mit dem Fingerabdruck eines
  // vorher gelesenen Plans — kein Blind-Apply auf einen gepinnten Anker.
  if (route === '/api/patches' && req.method === 'GET') {
    const info = configuredPatchRoot()
    const usable = info.configured && !info.reasonCode
    const bundles = patchCatalogue(usable ? info.root : ROOT)
    const journals = usable
      ? listJournals(info.root).map(({ id, state, at }) => ({ id, state, at }))
      : []
    return json(res, 200, {
      configured: usable,
      ...(usable ? {} : { reasonCode: info.configured ? info.reasonCode : 'keine_konfiguration' }),
      bundles,
      journals,
    })
  }

  if (route === '/api/patches/plan' && req.method === 'POST') {
    requireSameOrigin(req)
    const root = patchRoot()
    const body = await bodyOf(req)
    const bundle = findPatchBundle(root, body.id)
    const plan = planBundle(root, bundle)
    await trace('patch.plan', { id: bundle.id, status: plan.status, files: plan.files.length })
    return json(res, 200, plan)
  }

  if (route === '/api/patches/apply' && req.method === 'POST') {
    requireSameOrigin(req)
    const root = patchRoot()
    const body = await bodyOf(req)
    const fingerprint = String(body.plan || '').trim()
    if (!fingerprint) {
      throw bad('plan fehlt: erst /api/patches/plan lesen, dann mit Fingerabdruck anwenden')
    }
    const bundle = findPatchBundle(root, body.id)
    try {
      const result = await applyBundle(root, bundle, { expectFingerprint: fingerprint })
      const journalId = result.journal ? path.basename(path.dirname(result.journal)) : null
      await trace('patch.apply', {
        id: result.id,
        status: result.status,
        written: result.written.length,
      })
      return json(res, 200, {
        id: result.id,
        status: result.status,
        fingerprint: result.fingerprint,
        written: result.written,
        journalId,
        files: result.files,
      })
    } catch (error) {
      await trace('patch.refused', { id: bundle.id, code: error.code || 'error' })
      // Ein read-only Mount ist kein Serverfehler: der Operator hat ihn so
      // konfiguriert. Ehrlich als verweigerte Nutzung melden, nicht als 500.
      if (['EACCES', 'EPERM', 'EROFS', 'ENOSPC'].includes(error.code)) {
        throw Object.assign(new Error(`Patch-Root nicht beschreibbar: ${error.code}`), { code: 'patch_disabled' })
      }
      throw error
    }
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

  // XP/Level stammen aus terminalen DB-/Trace-Fakten, nicht aus UI-Polls.
  if (route === '/api/progression' && req.method === 'GET') {
    return json(res, 200, progressionSnapshot())
  }

  const agentProgMatch = route.match(new RegExp('^/api/agents/([^/]+)/progression
    return json(res, 200, { missions: missionsList(clampCount(url.searchParams.get('limit'), 30, 1, 100)) })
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

  // Scope-Neuausrichtung einer laufenden Mission. Der Manager bekommt sie als
  // Nachricht; die Revision bleibt historisch nachvollziehbar.
  if (mission && req.method === 'PATCH') {
    requireSameOrigin(req)
    return json(res, 200, await updateMissionScope(decodeURIComponent(mission[1]), await bodyOf(req)))
  }

  // Ein blockierter Lauf ist kein Endzustand: dieselbe Stufe wird mit dem
  // aktuell gueltigen Scope erneut eingereiht.
  const missionResume = route.match(/^\/api\/missions\/([^/]+)\/resume$/)
  if (missionResume && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await resumeMission(decodeURIComponent(missionResume[1]), await bodyOf(req)))
  }

  if (route === '/api/releases/config' && req.method === 'GET') {
    return json(res, 200, releaseApiConfig())
  }

  if (route === '/api/releases/config' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveReleaseConfig(await bodyOf(req)))
  }

  if (route === '/api/releases' && req.method === 'GET') {
    return json(res, 200, { releases: listReleases(clampCount(url.searchParams.get('limit'), 20, 1, 100), url.searchParams.get('state') || '') })
  }

  if (route === '/api/releases/prepare' && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    const scopeType = String(body.scopeType || 'session')
    const scopeId = String(body.scopeId || body.sessionId || body.missionId || '').trim()
    if (!scopeId) throw bad('scopeId fehlt')
    if (scopeType === 'mission') {
      const found = getMission(scopeId)
      if (!found) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
      return json(res, 200, await prepareMissionRelease(found))
    }
    if (scopeType !== 'session') throw bad('scopeType muss session oder mission sein')
    return json(res, 200, await prepareSessionRelease(scopeId))
  }

  const releaseApprove = route.match(/^\/api\/releases\/([^/]+)\/approve$/)
  if (releaseApprove && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await approveRelease(decodeURIComponent(releaseApprove[1]), await bodyOf(req)))
  }

  const releaseTone = route.match(/^\/api\/releases\/([^/]+)\/tone$/)
  if (releaseTone && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    return json(res, 200, await setReleaseTone(decodeURIComponent(releaseTone[1]), body.tone))
  }

  const releaseDetail = route.match(/^\/api\/releases\/([^/]+)$/)
  if (releaseDetail && req.method === 'GET') {
    const found = getRelease(decodeURIComponent(releaseDetail[1]))
    if (!found) throw Object.assign(new Error('Release unbekannt'), { code: 'not_found' })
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
    return json(res, 202, await startSwarm(() => bodyOf(req), session, { enqueue, enqueueBatch }))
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
    const since = Math.max(0, Number(url.searchParams.get('since') || 0) || 0)
    return json(res, 200, { events: await tail(Number(url.searchParams.get('limit') || 100), since) })
  }

  if (route === '/api/events' && req.method === 'GET') {
    const headerSince = Number(req.headers['last-event-id'] || 0) || 0
    const querySince = Number(url.searchParams.get('since') || 0) || 0
    return stream(res, { since: Math.max(0, headerSince, querySince) })
  }

  if (route === '/api/jobs' && req.method === 'POST') {
    const body = await bodyOf(req)
    const problem = jobInputProblem(body)
    if (problem) {
      throw Object.assign(new Error(problem.text), { code: problem.code || 'bad_request', feld: problem.feld })
    }
    // Rollen-Vorpruefung an der Tuer: `ensureKnownRoles` wirft im Orchestrator mit
    // `bad_request`, aber ohne Feldnamen — der Client muesste raten. Dieselbe
    // Liste und derselbe Wortlaut wie dort, damit Status und Text unveraendert
    // bleiben und nur `feld` dazukommt.
    if (typeof body.role === 'string') {
      const known = await rolesList()
      const role = body.role.trim()
      if (role && !(known.roles || []).includes(role)) {
        throw Object.assign(new Error(`Rolle unbekannt: ${role}`), { code: 'bad_request', feld: 'role' })
      }
    }
    if (body.sessionId === undefined && body.session_id !== undefined) body.sessionId = body.session_id
    if (body.context && typeof body.context === 'object') body.context = JSON.stringify(body.context)
    if (body.model) {
      const provider = activeProvider()
      if (!modelIsValid(provider, String(body.model))) {
        throw Object.assign(new Error(`Modell nicht im Template: ${provider.id}`), { code: 'bad_request', feld: 'model' })
      }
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

  // Der Nutzerkanal in einen laufenden oder wartenden Manager.
  const jobMessage = route.match(/^\/api\/jobs\/([^/]+)\/message$/)
  if (jobMessage && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await messageJob(decodeURIComponent(jobMessage[1]), await bodyOf(req)))
  }

  const jobCancel = route.match(/^\/api\/jobs\/([^/]+)\/cancel$/)
  if (jobCancel && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await cancelJob(decodeURIComponent(jobCancel[1]), await bodyOf(req)))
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
    return json(res, 200, await setProvider(await bodyOf(req)))
  }

  if (route === '/api/config/key' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveKey(await bodyOf(req)))
  }

  const dropKey = route.match(/^\/api\/config\/key\/([^/]+)$/)
  if (dropKey && req.method === 'DELETE') {
    requireSameOrigin(req)
    return json(res, 200, await deleteKey(decodeURIComponent(dropKey[1])))
  }

  if (route === '/api/config/test' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await testProviderKey(() => bodyOf(req)))
  }

  // Der Modell-Pool: echte /models-Abfrage plus manuelle Pflege. Die statische
  // Registry bleibt Default, diese Routen schreiben ausschliesslich das Overlay.
  if (route === '/api/config/models/fetch' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await fetchProviderModels(await bodyOf(req)))
  }

  if (route === '/api/config/models' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveProviderModel(await bodyOf(req)))
  }

  if (route === '/api/config/models/remove' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await removeProviderModel(await bodyOf(req)))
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
    const code = statusFor(error)
    // `feld` nennt das abgelehnte Eingabefeld, damit ein Client nicht raten muss,
    // welcher Teil seines Bodys falsch war. Fehlt es, bleibt das Format wie vorher.
    const payload = { error: error.message, code: error.code || null }
    if (error.feld) payload.feld = error.feld
    json(res, code, payload)
  })
})

const PID_FILE = path.join(path.dirname(dbInfo().file), 'pid.json')
const dbLabel = () => {
  const rel = path.relative(ROOT, dbInfo().file)
  return rel.startsWith('..') ? dbInfo().file : rel
}

// Fail-closed: ein exponierter Bind ohne Token ist ein offenes Schreibrecht
// fuer jeden im Netz. Lieber kein Start als ein stiller. Die Test-Ausnahme
// muss explizit gesetzt und im Log sichtbar sein.
if (EXPOSED_BIND && !TOKEN && !ALLOW_INSECURE_BIND) {
  console.error(
    `factory: Bindung ${HOST}:${PORT} ist nicht Loopback und FACTORY_TOKEN fehlt — Start verweigert. `
    + 'Setze FACTORY_TOKEN (Bearer/x-factory-token) oder, ausschliesslich fuer Tests, FACTORY_ALLOW_INSECURE_BIND=1.',
  )
  process.exit(1)
}
if (EXPOSED_BIND && !TOKEN && ALLOW_INSECURE_BIND) {
  console.warn(`factory: WARNUNG ${HOST}:${PORT} ohne Token (FACTORY_ALLOW_INSECURE_BIND=1) — nur fuer Tests.`)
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
).test(route)
  if (!mutating && protectedRead) requireToken(req)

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

  // Dieselbe reine Domaenenschicht wie im Server, ohne Kopie im Browser.
  if (route === '/ui/domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(SHARED_DOMAIN_JS, 'utf8'))
  }

  if (route === '/ui/release-domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(RELEASE_DOMAIN_JS, 'utf8'))
  }

  // Dieselbe reine Gewichtsdefinition wie im Server, ohne Kopie im Browser.
  if (route === '/ui/weights.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(WEIGHTING_JS, 'utf8'))
  }

  // UI-Assets derselben Domaene: Module, Gesichter und spaeter Schriften.
  // Dieselbe Allowlist wie zuvor, jetzt auch fuer Bilder — kein Pfad, kein
  // Punkt im Namen, kein Ordner, also kein Ausbruch aus ./ui/.
  if (route.startsWith('/ui/')) {
    const name = route.slice('/ui/'.length)
    const asset = /^([a-z0-9-]+)\.(js|jpg|jpeg|png|webp|svg|woff2)$/.exec(name)
    if (asset) {
      const type = {
        js: 'text/javascript; charset=utf-8',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        svg: 'image/svg+xml',
        woff2: 'font/woff2',
      }[asset[2]]
      try {
        const source = asset[2] === 'js'
          ? await readFile(new URL(`./ui/${name}`, import.meta.url), 'utf8')
          : await readFile(new URL(`./ui/${name}`, import.meta.url))
        // Bilder sind unveraenderlich und teuer; Module bleiben no-store, damit
        // ein UI-Fix nicht am Browser-Cache haengt.
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': asset[2] === 'js' ? 'no-store' : 'public, max-age=3600' })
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

  // Atomare Patch-Schnittstelle. Ein Patch ist JSON, kein Skript: die API
  // fuehrt keinen Code aus, sie validiert Daten und schreibt Dateien mit
  // Backup, Journal und Rollback. Anwenden nur mit dem Fingerabdruck eines
  // vorher gelesenen Plans — kein Blind-Apply auf einen gepinnten Anker.
  if (route === '/api/patches' && req.method === 'GET') {
    const info = configuredPatchRoot()
    const usable = info.configured && !info.reasonCode
    const bundles = patchCatalogue(usable ? info.root : ROOT)
    const journals = usable
      ? listJournals(info.root).map(({ id, state, at }) => ({ id, state, at }))
      : []
    return json(res, 200, {
      configured: usable,
      ...(usable ? {} : { reasonCode: info.configured ? info.reasonCode : 'keine_konfiguration' }),
      bundles,
      journals,
    })
  }

  if (route === '/api/patches/plan' && req.method === 'POST') {
    requireSameOrigin(req)
    const root = patchRoot()
    const body = await bodyOf(req)
    const bundle = findPatchBundle(root, body.id)
    const plan = planBundle(root, bundle)
    await trace('patch.plan', { id: bundle.id, status: plan.status, files: plan.files.length })
    return json(res, 200, plan)
  }

  if (route === '/api/patches/apply' && req.method === 'POST') {
    requireSameOrigin(req)
    const root = patchRoot()
    const body = await bodyOf(req)
    const fingerprint = String(body.plan || '').trim()
    if (!fingerprint) {
      throw bad('plan fehlt: erst /api/patches/plan lesen, dann mit Fingerabdruck anwenden')
    }
    const bundle = findPatchBundle(root, body.id)
    try {
      const result = await applyBundle(root, bundle, { expectFingerprint: fingerprint })
      const journalId = result.journal ? path.basename(path.dirname(result.journal)) : null
      await trace('patch.apply', {
        id: result.id,
        status: result.status,
        written: result.written.length,
      })
      return json(res, 200, {
        id: result.id,
        status: result.status,
        fingerprint: result.fingerprint,
        written: result.written,
        journalId,
        files: result.files,
      })
    } catch (error) {
      await trace('patch.refused', { id: bundle.id, code: error.code || 'error' })
      // Ein read-only Mount ist kein Serverfehler: der Operator hat ihn so
      // konfiguriert. Ehrlich als verweigerte Nutzung melden, nicht als 500.
      if (['EACCES', 'EPERM', 'EROFS', 'ENOSPC'].includes(error.code)) {
        throw Object.assign(new Error(`Patch-Root nicht beschreibbar: ${error.code}`), { code: 'patch_disabled' })
      }
      throw error
    }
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
    return json(res, 200, { missions: missionsList(clampCount(url.searchParams.get('limit'), 30, 1, 100)) })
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

  // Scope-Neuausrichtung einer laufenden Mission. Der Manager bekommt sie als
  // Nachricht; die Revision bleibt historisch nachvollziehbar.
  if (mission && req.method === 'PATCH') {
    requireSameOrigin(req)
    return json(res, 200, await updateMissionScope(decodeURIComponent(mission[1]), await bodyOf(req)))
  }

  // Ein blockierter Lauf ist kein Endzustand: dieselbe Stufe wird mit dem
  // aktuell gueltigen Scope erneut eingereiht.
  const missionResume = route.match(/^\/api\/missions\/([^/]+)\/resume$/)
  if (missionResume && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await resumeMission(decodeURIComponent(missionResume[1]), await bodyOf(req)))
  }

  if (route === '/api/releases/config' && req.method === 'GET') {
    return json(res, 200, releaseApiConfig())
  }

  if (route === '/api/releases/config' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveReleaseConfig(await bodyOf(req)))
  }

  if (route === '/api/releases' && req.method === 'GET') {
    return json(res, 200, { releases: listReleases(clampCount(url.searchParams.get('limit'), 20, 1, 100), url.searchParams.get('state') || '') })
  }

  if (route === '/api/releases/prepare' && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    const scopeType = String(body.scopeType || 'session')
    const scopeId = String(body.scopeId || body.sessionId || body.missionId || '').trim()
    if (!scopeId) throw bad('scopeId fehlt')
    if (scopeType === 'mission') {
      const found = getMission(scopeId)
      if (!found) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
      return json(res, 200, await prepareMissionRelease(found))
    }
    if (scopeType !== 'session') throw bad('scopeType muss session oder mission sein')
    return json(res, 200, await prepareSessionRelease(scopeId))
  }

  const releaseApprove = route.match(/^\/api\/releases\/([^/]+)\/approve$/)
  if (releaseApprove && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await approveRelease(decodeURIComponent(releaseApprove[1]), await bodyOf(req)))
  }

  const releaseTone = route.match(/^\/api\/releases\/([^/]+)\/tone$/)
  if (releaseTone && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    return json(res, 200, await setReleaseTone(decodeURIComponent(releaseTone[1]), body.tone))
  }

  const releaseDetail = route.match(/^\/api\/releases\/([^/]+)$/)
  if (releaseDetail && req.method === 'GET') {
    const found = getRelease(decodeURIComponent(releaseDetail[1]))
    if (!found) throw Object.assign(new Error('Release unbekannt'), { code: 'not_found' })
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
    return json(res, 202, await startSwarm(() => bodyOf(req), session, { enqueue, enqueueBatch }))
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
    const since = Math.max(0, Number(url.searchParams.get('since') || 0) || 0)
    return json(res, 200, { events: await tail(Number(url.searchParams.get('limit') || 100), since) })
  }

  if (route === '/api/events' && req.method === 'GET') {
    const headerSince = Number(req.headers['last-event-id'] || 0) || 0
    const querySince = Number(url.searchParams.get('since') || 0) || 0
    return stream(res, { since: Math.max(0, headerSince, querySince) })
  }

  if (route === '/api/jobs' && req.method === 'POST') {
    const body = await bodyOf(req)
    const problem = jobInputProblem(body)
    if (problem) {
      throw Object.assign(new Error(problem.text), { code: problem.code || 'bad_request', feld: problem.feld })
    }
    // Rollen-Vorpruefung an der Tuer: `ensureKnownRoles` wirft im Orchestrator mit
    // `bad_request`, aber ohne Feldnamen — der Client muesste raten. Dieselbe
    // Liste und derselbe Wortlaut wie dort, damit Status und Text unveraendert
    // bleiben und nur `feld` dazukommt.
    if (typeof body.role === 'string') {
      const known = await rolesList()
      const role = body.role.trim()
      if (role && !(known.roles || []).includes(role)) {
        throw Object.assign(new Error(`Rolle unbekannt: ${role}`), { code: 'bad_request', feld: 'role' })
      }
    }
    if (body.sessionId === undefined && body.session_id !== undefined) body.sessionId = body.session_id
    if (body.context && typeof body.context === 'object') body.context = JSON.stringify(body.context)
    if (body.model) {
      const provider = activeProvider()
      if (!modelIsValid(provider, String(body.model))) {
        throw Object.assign(new Error(`Modell nicht im Template: ${provider.id}`), { code: 'bad_request', feld: 'model' })
      }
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

  // Der Nutzerkanal in einen laufenden oder wartenden Manager.
  const jobMessage = route.match(/^\/api\/jobs\/([^/]+)\/message$/)
  if (jobMessage && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await messageJob(decodeURIComponent(jobMessage[1]), await bodyOf(req)))
  }

  const jobCancel = route.match(/^\/api\/jobs\/([^/]+)\/cancel$/)
  if (jobCancel && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await cancelJob(decodeURIComponent(jobCancel[1]), await bodyOf(req)))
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
    return json(res, 200, await setProvider(await bodyOf(req)))
  }

  if (route === '/api/config/key' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveKey(await bodyOf(req)))
  }

  const dropKey = route.match(/^\/api\/config\/key\/([^/]+)$/)
  if (dropKey && req.method === 'DELETE') {
    requireSameOrigin(req)
    return json(res, 200, await deleteKey(decodeURIComponent(dropKey[1])))
  }

  if (route === '/api/config/test' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await testProviderKey(() => bodyOf(req)))
  }

  // Der Modell-Pool: echte /models-Abfrage plus manuelle Pflege. Die statische
  // Registry bleibt Default, diese Routen schreiben ausschliesslich das Overlay.
  if (route === '/api/config/models/fetch' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await fetchProviderModels(await bodyOf(req)))
  }

  if (route === '/api/config/models' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveProviderModel(await bodyOf(req)))
  }

  if (route === '/api/config/models/remove' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await removeProviderModel(await bodyOf(req)))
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
    const code = statusFor(error)
    // `feld` nennt das abgelehnte Eingabefeld, damit ein Client nicht raten muss,
    // welcher Teil seines Bodys falsch war. Fehlt es, bleibt das Format wie vorher.
    const payload = { error: error.message, code: error.code || null }
    if (error.feld) payload.feld = error.feld
    json(res, code, payload)
  })
})

const PID_FILE = path.join(path.dirname(dbInfo().file), 'pid.json')
const dbLabel = () => {
  const rel = path.relative(ROOT, dbInfo().file)
  return rel.startsWith('..') ? dbInfo().file : rel
}

// Fail-closed: ein exponierter Bind ohne Token ist ein offenes Schreibrecht
// fuer jeden im Netz. Lieber kein Start als ein stiller. Die Test-Ausnahme
// muss explizit gesetzt und im Log sichtbar sein.
if (EXPOSED_BIND && !TOKEN && !ALLOW_INSECURE_BIND) {
  console.error(
    `factory: Bindung ${HOST}:${PORT} ist nicht Loopback und FACTORY_TOKEN fehlt — Start verweigert. `
    + 'Setze FACTORY_TOKEN (Bearer/x-factory-token) oder, ausschliesslich fuer Tests, FACTORY_ALLOW_INSECURE_BIND=1.',
  )
  process.exit(1)
}
if (EXPOSED_BIND && !TOKEN && ALLOW_INSECURE_BIND) {
  console.warn(`factory: WARNUNG ${HOST}:${PORT} ohne Token (FACTORY_ALLOW_INSECURE_BIND=1) — nur fuer Tests.`)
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
))
  if (agentProgMatch && req.method === 'GET') {
    return json(res, 200, agentProgression(decodeURIComponent(agentProgMatch[1])))
  }

  if (route === '/api/missions' && req.method === 'GET') {
    return json(res, 200, { missions: missionsList(clampCount(url.searchParams.get('limit'), 30, 1, 100)) })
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

  // Scope-Neuausrichtung einer laufenden Mission. Der Manager bekommt sie als
  // Nachricht; die Revision bleibt historisch nachvollziehbar.
  if (mission && req.method === 'PATCH') {
    requireSameOrigin(req)
    return json(res, 200, await updateMissionScope(decodeURIComponent(mission[1]), await bodyOf(req)))
  }

  // Ein blockierter Lauf ist kein Endzustand: dieselbe Stufe wird mit dem
  // aktuell gueltigen Scope erneut eingereiht.
  const missionResume = route.match(/^\/api\/missions\/([^/]+)\/resume$/)
  if (missionResume && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await resumeMission(decodeURIComponent(missionResume[1]), await bodyOf(req)))
  }

  if (route === '/api/releases/config' && req.method === 'GET') {
    return json(res, 200, releaseApiConfig())
  }

  if (route === '/api/releases/config' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveReleaseConfig(await bodyOf(req)))
  }

  if (route === '/api/releases' && req.method === 'GET') {
    return json(res, 200, { releases: listReleases(clampCount(url.searchParams.get('limit'), 20, 1, 100), url.searchParams.get('state') || '') })
  }

  if (route === '/api/releases/prepare' && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    const scopeType = String(body.scopeType || 'session')
    const scopeId = String(body.scopeId || body.sessionId || body.missionId || '').trim()
    if (!scopeId) throw bad('scopeId fehlt')
    if (scopeType === 'mission') {
      const found = getMission(scopeId)
      if (!found) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
      return json(res, 200, await prepareMissionRelease(found))
    }
    if (scopeType !== 'session') throw bad('scopeType muss session oder mission sein')
    return json(res, 200, await prepareSessionRelease(scopeId))
  }

  const releaseApprove = route.match(/^\/api\/releases\/([^/]+)\/approve$/)
  if (releaseApprove && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await approveRelease(decodeURIComponent(releaseApprove[1]), await bodyOf(req)))
  }

  const releaseTone = route.match(/^\/api\/releases\/([^/]+)\/tone$/)
  if (releaseTone && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    return json(res, 200, await setReleaseTone(decodeURIComponent(releaseTone[1]), body.tone))
  }

  const releaseDetail = route.match(/^\/api\/releases\/([^/]+)$/)
  if (releaseDetail && req.method === 'GET') {
    const found = getRelease(decodeURIComponent(releaseDetail[1]))
    if (!found) throw Object.assign(new Error('Release unbekannt'), { code: 'not_found' })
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
    return json(res, 202, await startSwarm(() => bodyOf(req), session, { enqueue, enqueueBatch }))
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
    const since = Math.max(0, Number(url.searchParams.get('since') || 0) || 0)
    return json(res, 200, { events: await tail(Number(url.searchParams.get('limit') || 100), since) })
  }

  if (route === '/api/events' && req.method === 'GET') {
    const headerSince = Number(req.headers['last-event-id'] || 0) || 0
    const querySince = Number(url.searchParams.get('since') || 0) || 0
    return stream(res, { since: Math.max(0, headerSince, querySince) })
  }

  if (route === '/api/jobs' && req.method === 'POST') {
    const body = await bodyOf(req)
    const problem = jobInputProblem(body)
    if (problem) {
      throw Object.assign(new Error(problem.text), { code: problem.code || 'bad_request', feld: problem.feld })
    }
    // Rollen-Vorpruefung an der Tuer: `ensureKnownRoles` wirft im Orchestrator mit
    // `bad_request`, aber ohne Feldnamen — der Client muesste raten. Dieselbe
    // Liste und derselbe Wortlaut wie dort, damit Status und Text unveraendert
    // bleiben und nur `feld` dazukommt.
    if (typeof body.role === 'string') {
      const known = await rolesList()
      const role = body.role.trim()
      if (role && !(known.roles || []).includes(role)) {
        throw Object.assign(new Error(`Rolle unbekannt: ${role}`), { code: 'bad_request', feld: 'role' })
      }
    }
    if (body.sessionId === undefined && body.session_id !== undefined) body.sessionId = body.session_id
    if (body.context && typeof body.context === 'object') body.context = JSON.stringify(body.context)
    if (body.model) {
      const provider = activeProvider()
      if (!modelIsValid(provider, String(body.model))) {
        throw Object.assign(new Error(`Modell nicht im Template: ${provider.id}`), { code: 'bad_request', feld: 'model' })
      }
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

  // Der Nutzerkanal in einen laufenden oder wartenden Manager.
  const jobMessage = route.match(/^\/api\/jobs\/([^/]+)\/message$/)
  if (jobMessage && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await messageJob(decodeURIComponent(jobMessage[1]), await bodyOf(req)))
  }

  const jobCancel = route.match(/^\/api\/jobs\/([^/]+)\/cancel$/)
  if (jobCancel && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await cancelJob(decodeURIComponent(jobCancel[1]), await bodyOf(req)))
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
    return json(res, 200, await setProvider(await bodyOf(req)))
  }

  if (route === '/api/config/key' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveKey(await bodyOf(req)))
  }

  const dropKey = route.match(/^\/api\/config\/key\/([^/]+)$/)
  if (dropKey && req.method === 'DELETE') {
    requireSameOrigin(req)
    return json(res, 200, await deleteKey(decodeURIComponent(dropKey[1])))
  }

  if (route === '/api/config/test' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await testProviderKey(() => bodyOf(req)))
  }

  // Der Modell-Pool: echte /models-Abfrage plus manuelle Pflege. Die statische
  // Registry bleibt Default, diese Routen schreiben ausschliesslich das Overlay.
  if (route === '/api/config/models/fetch' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await fetchProviderModels(await bodyOf(req)))
  }

  if (route === '/api/config/models' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveProviderModel(await bodyOf(req)))
  }

  if (route === '/api/config/models/remove' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await removeProviderModel(await bodyOf(req)))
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
    const code = statusFor(error)
    // `feld` nennt das abgelehnte Eingabefeld, damit ein Client nicht raten muss,
    // welcher Teil seines Bodys falsch war. Fehlt es, bleibt das Format wie vorher.
    const payload = { error: error.message, code: error.code || null }
    if (error.feld) payload.feld = error.feld
    json(res, code, payload)
  })
})

const PID_FILE = path.join(path.dirname(dbInfo().file), 'pid.json')
const dbLabel = () => {
  const rel = path.relative(ROOT, dbInfo().file)
  return rel.startsWith('..') ? dbInfo().file : rel
}

// Fail-closed: ein exponierter Bind ohne Token ist ein offenes Schreibrecht
// fuer jeden im Netz. Lieber kein Start als ein stiller. Die Test-Ausnahme
// muss explizit gesetzt und im Log sichtbar sein.
if (EXPOSED_BIND && !TOKEN && !ALLOW_INSECURE_BIND) {
  console.error(
    `factory: Bindung ${HOST}:${PORT} ist nicht Loopback und FACTORY_TOKEN fehlt — Start verweigert. `
    + 'Setze FACTORY_TOKEN (Bearer/x-factory-token) oder, ausschliesslich fuer Tests, FACTORY_ALLOW_INSECURE_BIND=1.',
  )
  process.exit(1)
}
if (EXPOSED_BIND && !TOKEN && ALLOW_INSECURE_BIND) {
  console.warn(`factory: WARNUNG ${HOST}:${PORT} ohne Token (FACTORY_ALLOW_INSECURE_BIND=1) — nur fuer Tests.`)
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
).test(route)
  if (!mutating && protectedRead) requireToken(req)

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

  // Dieselbe reine Domaenenschicht wie im Server, ohne Kopie im Browser.
  if (route === '/ui/domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(SHARED_DOMAIN_JS, 'utf8'))
  }

  if (route === '/ui/release-domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(RELEASE_DOMAIN_JS, 'utf8'))
  }

  // Dieselbe reine Gewichtsdefinition wie im Server, ohne Kopie im Browser.
  if (route === '/ui/weights.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    return res.end(await readFile(WEIGHTING_JS, 'utf8'))
  }

  // UI-Assets derselben Domaene: Module, Gesichter und spaeter Schriften.
  // Dieselbe Allowlist wie zuvor, jetzt auch fuer Bilder — kein Pfad, kein
  // Punkt im Namen, kein Ordner, also kein Ausbruch aus ./ui/.
  if (route.startsWith('/ui/')) {
    const name = route.slice('/ui/'.length)
    const asset = /^([a-z0-9-]+)\.(js|jpg|jpeg|png|webp|svg|woff2)$/.exec(name)
    if (asset) {
      const type = {
        js: 'text/javascript; charset=utf-8',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        svg: 'image/svg+xml',
        woff2: 'font/woff2',
      }[asset[2]]
      try {
        const source = asset[2] === 'js'
          ? await readFile(new URL(`./ui/${name}`, import.meta.url), 'utf8')
          : await readFile(new URL(`./ui/${name}`, import.meta.url))
        // Bilder sind unveraenderlich und teuer; Module bleiben no-store, damit
        // ein UI-Fix nicht am Browser-Cache haengt.
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': asset[2] === 'js' ? 'no-store' : 'public, max-age=3600' })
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

  // Atomare Patch-Schnittstelle. Ein Patch ist JSON, kein Skript: die API
  // fuehrt keinen Code aus, sie validiert Daten und schreibt Dateien mit
  // Backup, Journal und Rollback. Anwenden nur mit dem Fingerabdruck eines
  // vorher gelesenen Plans — kein Blind-Apply auf einen gepinnten Anker.
  if (route === '/api/patches' && req.method === 'GET') {
    const info = configuredPatchRoot()
    const usable = info.configured && !info.reasonCode
    const bundles = patchCatalogue(usable ? info.root : ROOT)
    const journals = usable
      ? listJournals(info.root).map(({ id, state, at }) => ({ id, state, at }))
      : []
    return json(res, 200, {
      configured: usable,
      ...(usable ? {} : { reasonCode: info.configured ? info.reasonCode : 'keine_konfiguration' }),
      bundles,
      journals,
    })
  }

  if (route === '/api/patches/plan' && req.method === 'POST') {
    requireSameOrigin(req)
    const root = patchRoot()
    const body = await bodyOf(req)
    const bundle = findPatchBundle(root, body.id)
    const plan = planBundle(root, bundle)
    await trace('patch.plan', { id: bundle.id, status: plan.status, files: plan.files.length })
    return json(res, 200, plan)
  }

  if (route === '/api/patches/apply' && req.method === 'POST') {
    requireSameOrigin(req)
    const root = patchRoot()
    const body = await bodyOf(req)
    const fingerprint = String(body.plan || '').trim()
    if (!fingerprint) {
      throw bad('plan fehlt: erst /api/patches/plan lesen, dann mit Fingerabdruck anwenden')
    }
    const bundle = findPatchBundle(root, body.id)
    try {
      const result = await applyBundle(root, bundle, { expectFingerprint: fingerprint })
      const journalId = result.journal ? path.basename(path.dirname(result.journal)) : null
      await trace('patch.apply', {
        id: result.id,
        status: result.status,
        written: result.written.length,
      })
      return json(res, 200, {
        id: result.id,
        status: result.status,
        fingerprint: result.fingerprint,
        written: result.written,
        journalId,
        files: result.files,
      })
    } catch (error) {
      await trace('patch.refused', { id: bundle.id, code: error.code || 'error' })
      // Ein read-only Mount ist kein Serverfehler: der Operator hat ihn so
      // konfiguriert. Ehrlich als verweigerte Nutzung melden, nicht als 500.
      if (['EACCES', 'EPERM', 'EROFS', 'ENOSPC'].includes(error.code)) {
        throw Object.assign(new Error(`Patch-Root nicht beschreibbar: ${error.code}`), { code: 'patch_disabled' })
      }
      throw error
    }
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
    return json(res, 200, { missions: missionsList(clampCount(url.searchParams.get('limit'), 30, 1, 100)) })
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

  // Scope-Neuausrichtung einer laufenden Mission. Der Manager bekommt sie als
  // Nachricht; die Revision bleibt historisch nachvollziehbar.
  if (mission && req.method === 'PATCH') {
    requireSameOrigin(req)
    return json(res, 200, await updateMissionScope(decodeURIComponent(mission[1]), await bodyOf(req)))
  }

  // Ein blockierter Lauf ist kein Endzustand: dieselbe Stufe wird mit dem
  // aktuell gueltigen Scope erneut eingereiht.
  const missionResume = route.match(/^\/api\/missions\/([^/]+)\/resume$/)
  if (missionResume && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await resumeMission(decodeURIComponent(missionResume[1]), await bodyOf(req)))
  }

  if (route === '/api/releases/config' && req.method === 'GET') {
    return json(res, 200, releaseApiConfig())
  }

  if (route === '/api/releases/config' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveReleaseConfig(await bodyOf(req)))
  }

  if (route === '/api/releases' && req.method === 'GET') {
    return json(res, 200, { releases: listReleases(clampCount(url.searchParams.get('limit'), 20, 1, 100), url.searchParams.get('state') || '') })
  }

  if (route === '/api/releases/prepare' && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    const scopeType = String(body.scopeType || 'session')
    const scopeId = String(body.scopeId || body.sessionId || body.missionId || '').trim()
    if (!scopeId) throw bad('scopeId fehlt')
    if (scopeType === 'mission') {
      const found = getMission(scopeId)
      if (!found) throw Object.assign(new Error('Mission unbekannt'), { code: 'not_found' })
      return json(res, 200, await prepareMissionRelease(found))
    }
    if (scopeType !== 'session') throw bad('scopeType muss session oder mission sein')
    return json(res, 200, await prepareSessionRelease(scopeId))
  }

  const releaseApprove = route.match(/^\/api\/releases\/([^/]+)\/approve$/)
  if (releaseApprove && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await approveRelease(decodeURIComponent(releaseApprove[1]), await bodyOf(req)))
  }

  const releaseTone = route.match(/^\/api\/releases\/([^/]+)\/tone$/)
  if (releaseTone && req.method === 'POST') {
    requireSameOrigin(req)
    const body = await bodyOf(req)
    return json(res, 200, await setReleaseTone(decodeURIComponent(releaseTone[1]), body.tone))
  }

  const releaseDetail = route.match(/^\/api\/releases\/([^/]+)$/)
  if (releaseDetail && req.method === 'GET') {
    const found = getRelease(decodeURIComponent(releaseDetail[1]))
    if (!found) throw Object.assign(new Error('Release unbekannt'), { code: 'not_found' })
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
    return json(res, 202, await startSwarm(() => bodyOf(req), session, { enqueue, enqueueBatch }))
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
    const since = Math.max(0, Number(url.searchParams.get('since') || 0) || 0)
    return json(res, 200, { events: await tail(Number(url.searchParams.get('limit') || 100), since) })
  }

  if (route === '/api/events' && req.method === 'GET') {
    const headerSince = Number(req.headers['last-event-id'] || 0) || 0
    const querySince = Number(url.searchParams.get('since') || 0) || 0
    return stream(res, { since: Math.max(0, headerSince, querySince) })
  }

  if (route === '/api/jobs' && req.method === 'POST') {
    const body = await bodyOf(req)
    const problem = jobInputProblem(body)
    if (problem) {
      throw Object.assign(new Error(problem.text), { code: problem.code || 'bad_request', feld: problem.feld })
    }
    // Rollen-Vorpruefung an der Tuer: `ensureKnownRoles` wirft im Orchestrator mit
    // `bad_request`, aber ohne Feldnamen — der Client muesste raten. Dieselbe
    // Liste und derselbe Wortlaut wie dort, damit Status und Text unveraendert
    // bleiben und nur `feld` dazukommt.
    if (typeof body.role === 'string') {
      const known = await rolesList()
      const role = body.role.trim()
      if (role && !(known.roles || []).includes(role)) {
        throw Object.assign(new Error(`Rolle unbekannt: ${role}`), { code: 'bad_request', feld: 'role' })
      }
    }
    if (body.sessionId === undefined && body.session_id !== undefined) body.sessionId = body.session_id
    if (body.context && typeof body.context === 'object') body.context = JSON.stringify(body.context)
    if (body.model) {
      const provider = activeProvider()
      if (!modelIsValid(provider, String(body.model))) {
        throw Object.assign(new Error(`Modell nicht im Template: ${provider.id}`), { code: 'bad_request', feld: 'model' })
      }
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

  // Der Nutzerkanal in einen laufenden oder wartenden Manager.
  const jobMessage = route.match(/^\/api\/jobs\/([^/]+)\/message$/)
  if (jobMessage && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 202, await messageJob(decodeURIComponent(jobMessage[1]), await bodyOf(req)))
  }

  const jobCancel = route.match(/^\/api\/jobs\/([^/]+)\/cancel$/)
  if (jobCancel && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await cancelJob(decodeURIComponent(jobCancel[1]), await bodyOf(req)))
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
    return json(res, 200, await setProvider(await bodyOf(req)))
  }

  if (route === '/api/config/key' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveKey(await bodyOf(req)))
  }

  const dropKey = route.match(/^\/api\/config\/key\/([^/]+)$/)
  if (dropKey && req.method === 'DELETE') {
    requireSameOrigin(req)
    return json(res, 200, await deleteKey(decodeURIComponent(dropKey[1])))
  }

  if (route === '/api/config/test' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await testProviderKey(() => bodyOf(req)))
  }

  // Der Modell-Pool: echte /models-Abfrage plus manuelle Pflege. Die statische
  // Registry bleibt Default, diese Routen schreiben ausschliesslich das Overlay.
  if (route === '/api/config/models/fetch' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await fetchProviderModels(await bodyOf(req)))
  }

  if (route === '/api/config/models' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await saveProviderModel(await bodyOf(req)))
  }

  if (route === '/api/config/models/remove' && req.method === 'POST') {
    requireSameOrigin(req)
    return json(res, 200, await removeProviderModel(await bodyOf(req)))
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
    const code = statusFor(error)
    // `feld` nennt das abgelehnte Eingabefeld, damit ein Client nicht raten muss,
    // welcher Teil seines Bodys falsch war. Fehlt es, bleibt das Format wie vorher.
    const payload = { error: error.message, code: error.code || null }
    if (error.feld) payload.feld = error.feld
    json(res, code, payload)
  })
})

const PID_FILE = path.join(path.dirname(dbInfo().file), 'pid.json')
const dbLabel = () => {
  const rel = path.relative(ROOT, dbInfo().file)
  return rel.startsWith('..') ? dbInfo().file : rel
}

// Fail-closed: ein exponierter Bind ohne Token ist ein offenes Schreibrecht
// fuer jeden im Netz. Lieber kein Start als ein stiller. Die Test-Ausnahme
// muss explizit gesetzt und im Log sichtbar sein.
if (EXPOSED_BIND && !TOKEN && !ALLOW_INSECURE_BIND) {
  console.error(
    `factory: Bindung ${HOST}:${PORT} ist nicht Loopback und FACTORY_TOKEN fehlt — Start verweigert. `
    + 'Setze FACTORY_TOKEN (Bearer/x-factory-token) oder, ausschliesslich fuer Tests, FACTORY_ALLOW_INSECURE_BIND=1.',
  )
  process.exit(1)
}
if (EXPOSED_BIND && !TOKEN && ALLOW_INSECURE_BIND) {
  console.warn(`factory: WARNUNG ${HOST}:${PORT} ohne Token (FACTORY_ALLOW_INSECURE_BIND=1) — nur fuer Tests.`)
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
