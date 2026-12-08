// Daemon: HTTP-API, Live-Stream und Web-Oberflaeche auf 127.0.0.1.
// Der Router liegt in server/: shared.mjs (Bindung, Token, Same-Origin),
// static.mjs (Assets) und routes/{system,agents,flow,github}.mjs. Hier stehen
// nur Bootstrap, die Auth-Gates und die Reihenfolge der Gruppen.
import http from 'node:http'
import { writeFile, unlink } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { ROOT } from './lib/store.mjs'
import { init, shutdown } from './lib/orchestrator.mjs'
import { trace } from './lib/trace.mjs'
import { syncCapabilityRegistry } from './lib/capability-store.mjs'
import { purgeExpiredSessions } from './lib/session-repo.mjs'
import { json, statusFor } from './lib/http.mjs'
import {
  PORT, HOST, TOKEN, EXPOSED_BIND, TOKEN_ENFORCED, ALLOW_INSECURE_BIND,
  pidFile, dbLabel, requireToken, requireSameOrigin,
} from './server/shared.mjs'
import { serveStatic } from './server/static.mjs'
import { systemRoutes } from './server/routes/system.mjs'
import { agentRoutes } from './server/routes/agents.mjs'
import { flowRoutes } from './server/routes/flow.mjs'
import { githubRoutes } from './server/routes/github.mjs'

// Der Heartbeat läuft nur, solange ein Manager arbeitet. Ein Daemon ohne Job
// würde abgelaufene Archive sonst bis zum nächsten Neustart behalten. Der
// stündliche Sweep ist die unabhängige Lebenszyklus-Uhr; der Start räumt
// zusätzlich sofort auf. Lesen der Session-Liste bleibt ohne Nebenwirkung.
const ARCHIVE_SWEEP_MS = 60 * 60 * 1000
let archiveSweep = null

async function sweepArchives(reason) {
  try {
    return purgeExpiredSessions()
  } catch (error) {
    await trace('session.purge_error', { error: error.message, reason }).catch(() => {})
    return []
  }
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
  // Lesen ist nicht automatisch harmlos: Trace, Events und Progression zeigen
  // gespeicherte Betriebs- und Agentendaten; /api/config zeigt Key-Namen.
  // Auf exponierter Bindung gilt der Token fuer diese Lese-Routen. /api/health bleibt
  // frei, sonst kann kein Healthcheck und kein Start-Warten funktionieren.
  const agentProgressionRead = route.startsWith('/api/agents/') && route.endsWith('/progression') && !route.slice(12, -12).includes('/')
  // GitHub-Daten (Login, Repo-Liste) gehoeren auf einer exponierten Bindung
  // hinter den Token. Der OAuth-Callback kommt als Browser-Redirect von
  // GitHub und kann keinen Token setzen; auf Loopback bleibt er ohnehin frei.
  const githubRead = route.startsWith('/api/github/') && !route.startsWith('/api/github/oauth/callback')
  const identityRead = route === '/api/identities' || (route.startsWith('/api/identities/') && route.endsWith('/pool'))
  // Freigaben, Contract-Antraege und Reasoning-Statistik verraten Kommandos,
  // Workspace-Grenzen und Modellverhalten. Sie sind keine oeffentlichen
  // Statuszahlen und gehoeren auf einer exponierten Bindung hinter den Token.
  const controlRead = route === '/api/permissions' || route === '/api/contract-requests' || route === '/api/reasoning'
  // Session-Digest und Chatverlauf sind personenbezogene Arbeit, keine
  // oeffentliche Statuszahl. Auf einer exponierten Bindung gelten dieselben
  // Token-Regeln wie fuer Trace und Config.
  const sessionRead = route === '/api/sessions' || /^\/api\/sessions\/[^/]+(\/messages)?$/.test(route)
  // Gilde und Relation verraten Namen, Rollen, XP, Fehlerquoten, Fokus und
  // Evidenz. Dieselbe Datenklasse wie /api/identities, also derselbe Token.
  const guildRead = route === '/api/guild' || route === '/api/relation'
  const protectedRead = route === '/api/trace' || route === '/api/events' || route === '/api/config' || route === '/api/progression' || route === '/api/skills/activations' || route === '/api/workspaces/browse' || identityRead || agentProgressionRead || githubRead || controlRead || sessionRead || guildRead
  if (!mutating && protectedRead) requireToken(req)

  const ctx = { req, res, url, route }
  if (await serveStatic(ctx)) return
  if (await systemRoutes(ctx)) return
  if (await agentRoutes(ctx)) return
  if (await flowRoutes(ctx)) return
  if (await githubRoutes(ctx)) return

  json(res, 404, { error: 'Route unbekannt', code: 'not_found', route, nextAction: 'Route pruefen' })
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
// Die Archivfrist ist persistiert; dieser Lauf setzt sie beim Start durch und
// nicht erst, wenn jemand die Session-Liste oeffnet. Ein Fehler darf den
// Daemon nicht blockieren, der naechste Heartbeat oder Sweep versucht es erneut.
await sweepArchives('startup')
archiveSweep = setInterval(() => { void sweepArchives('interval') }, ARCHIVE_SWEEP_MS)
archiveSweep.unref?.()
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
    // Additiv: wenn der Fehler die naechste Aktion offensichtlich kennt (Feld
    // oder not_found), reist sie mit. Kein bestehendes Feld wird umbenannt.
    const nextAction = error.nextAction || (error.feld
      ? `Feld "${error.feld}" korrigieren`
      : error.code === 'not_found' ? 'ID oder Route pruefen' : null)
    if (nextAction) payload.nextAction = nextAction
    json(res, code, payload)
  })
})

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
  await writeFile(pidFile(), `${JSON.stringify({ pid: process.pid, port: PORT, host: HOST, seit: new Date().toISOString() })}\n`, 'utf8')
  await trace('http.listen', { host: HOST, port: PORT, db: dbLabel() })
  console.log(`factory daemon: http://${HOST}:${PORT}  db=${dbLabel()}`)
})

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    if (archiveSweep) clearInterval(archiveSweep)
    await unlink(pidFile()).catch(() => {})
    await shutdown().catch(() => {})
    // SSE-Streams halten server.close() sonst offen, bis Docker SIGKILL schickt.
    server.closeAllConnections?.()
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 1500).unref()
  })
}
