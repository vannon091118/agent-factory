// HTTP-/UI-Smoke fuer das Release-Gate: echter Daemon, keine gemockten Routen.
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.release-api')
const PORT = 7814
const BASE = `http://127.0.0.1:${PORT}`
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
let failed = 0
let browser = null
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
process.env.FACTORY_DATA_DIR = TMP
process.env.FACTORY_DB = path.join(TMP, 'factory.db')
const { run, closeDb } = await import('../lib/db.mjs')
run(
  `INSERT INTO releases(id, scope_type, scope_id, state, mode, tone, evidence, diff, diff_stat,
     job_count, file_count, branch, remote, base, operations, background, created_at, updated_at)
   VALUES (?, 'session', 'session-ui-smoke', 'ready', 'manual', 'sachlich', ?, ?, ?, 1, 1, 'main', 'origin', 'main', '[]', '{}', ?, ?)`,
  'release-ui-smoke', 'Fertig: 1 Schritt · 1 Datei · Evidenz: app.txt:1',
  'diff --git a/app.txt b/app.txt\n+hello', 'app.txt | 1 +', new Date().toISOString(), new Date().toISOString(),
)
closeDb()
const server = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env: {
    ...process.env,
    FACTORY_PORT: String(PORT),
    FACTORY_DATA_DIR: TMP,
    FACTORY_DB: path.join(TMP, 'factory.db'),
    FACTORY_WORKERS: '0',
    FACTORY_RELEASE_ROOT: TMP,
  },
  stdio: 'ignore',
})

try {
  let healthy = false
  for (let i = 0; i < 50; i += 1) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) { healthy = true; break }
    } catch {}
    await sleep(100)
  }
  ok('release.api.daemon', healthy, healthy ? `port ${PORT}` : 'kein Health')
  if (!healthy) throw new Error('Daemon nicht erreichbar')

  const config = await (await fetch(`${BASE}/api/releases/config`)).json()
  ok('release.api.config', config.mode === 'manual' && config.tone === 'sachlich', `${config.mode}/${config.tone}`)
  const status = await (await fetch(`${BASE}/api/status`)).json()
  ok('release.api.status', Object.hasOwn(status, 'release'), String(status.release))
  // Seit dem L4-Standard liefert `/` die Buehne (l4.html); der klassische
  // Leitstand mit Release-Fenster liegt unter `/klassik`. Der Markup-Check
  // gehoert deshalb auf die Route, die das Fenster wirklich enthaelt — und
  // `/` wird gegen den L4-Stand geprueft, statt ihn stillschweigend zu
  // unterstellen.
  const classicHtml = await (await fetch(`${BASE}/klassik`)).text()
  const l4Html = await (await fetch(`${BASE}/`)).text()
  const classicMarkup = ['id="release-modal"', 'id="release-open"', 'id="release-queue"', '/ui.js']
    .every((needle) => classicHtml.includes(needle))
  const l4Route = l4Html.includes('/ui/l4-boot.js') && !l4Html.includes('id="release-modal"')
  ok('release.api.ui_markup', classicMarkup && l4Route, `klassik:${classicMarkup ? 'Modal/Queue' : 'Markup fehlt'} · /:${l4Route ? 'L4' : 'kein L4'}`)
  const ui = await fetch(`${BASE}/ui/release.js`)
  const uiText = await ui.text()
  ok('release.api.ui_asset', ui.ok && /syncRelease/.test(uiText) && (ui.headers.get('content-type') || '').includes('javascript'), ui.headers.get('content-type'))
  const domain = await fetch(`${BASE}/ui/release-domain.js`)
  const domainText = await domain.text()
  ok('release.api.domain_asset', domain.ok && domainText.includes('awaiting_release'), 'gleiche Regeln im Browser')

  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  await page.goto(`${BASE}/klassik`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#release-modal.open', { timeout: 10000 })
  const evidence = await page.textContent('#release-evidence')
  ok('release.api.modal_opens', evidence.includes('Evidenz') && evidence.includes('app.txt:1'), evidence || 'leer')
  // Automatisch geöffnet darf das Fenster den Fokus nicht aus dem Composer ziehen.
  const autoFocus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName || '')
  ok('release.api.auto_open_keeps_focus', autoFocus === 'BODY', autoFocus)
  let approveBody = null
  await page.route('**/api/releases/**/approve', async (route) => {
    approveBody = JSON.parse(route.request().postData() || '{}')
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'release-ui-smoke', state: 'ready', evidence: 'ok', operations: [], branch: 'main', base: 'main' }),
    })
  })
  const approval = page.waitForResponse('**/api/releases/**/approve', { timeout: 5000 })
  await page.click('[data-rel-action="push"]')
  await approval
  ok('release.api.approve_click', Array.isArray(approveBody?.actions) && approveBody.actions.includes('commit') && approveBody.actions.includes('push'), JSON.stringify(approveBody))
  await page.click('#release-close')
  const closed = await page.evaluate(() => !document.getElementById('release-modal').classList.contains('open'))
  ok('release.api.modal_closes', closed)
  // Das Gate darf nach dem Schliessen nicht jede Sekunde wieder aufgehen:
  // sonst blockiert das Overlay die ganze restliche Oberflaeche.
  await page.waitForTimeout(1600)
  const staysClosed = await page.evaluate(() => !document.getElementById('release-modal').classList.contains('open'))
  ok('release.api.gate_stays_closed', staysClosed)

  // Fokus-Haushalt: bewusst geoeffnet zieht den Fokus ins Fenster, Escape
  // schliesst auch aus dem Commit-Feld und gibt ihn an den Ausloeser zurueck.
  await page.click('#release-open')
  await page.waitForSelector('#release-modal.open', { timeout: 10000 })
  const focusIn = await page.evaluate(() => document.activeElement?.id || '')
  await page.focus('#release-commit')
  await page.keyboard.press('Escape')
  const afterEscape = await page.evaluate(() => ({
    closed: !document.getElementById('release-modal').classList.contains('open'),
    id: document.activeElement?.id || document.activeElement?.tagName || '',
  }))
  ok('release.api.escape_closes_and_returns_focus', afterEscape.closed && focusIn === 'release-close' && afterEscape.id === 'release-open', `${focusIn}/${afterEscape.id}`)

  // Queue-Weg: der geklickte Eintrag wird beim Neu-Rendern ersetzt. Der Fokus
  // darf trotzdem nicht im versteckten Fenster landen.
  await page.click('#release-open')
  await page.waitForSelector('#release-modal.open', { timeout: 5000 })
  await page.click('#release-queue button[data-release-id]')
  await page.waitForTimeout(250)
  await page.keyboard.press('Escape')
  const queueFocus = await page.evaluate(() => ({
    closed: !document.getElementById('release-modal').classList.contains('open'),
    id: document.activeElement?.id || document.activeElement?.tagName || '',
  }))
  ok('release.api.queue_open_returns_focus', queueFocus.closed && queueFocus.id === 'release-open', queueFocus.id)

  // Host-UI: Composer, Session, Job-Drawer. Kein Container, kein
  // Provider-Key: der Composer kommt aus /api/roles, die Session legt sich
  // ueber die echte UI an, der Drawer oeffnet sich aus der echten Job-Zeile.
  const roleOptions = await page.locator('#role option').count()
  ok('release.api.host_composer', roleOptions > 0, `${roleOptions} Rollen im Composer`)
  const sessionName = `Host-UI ${Date.now()}`
  await page.fill('#chat-name', sessionName)
  await page.press('#chat-name', 'Enter')
  await page.waitForFunction(
    (name) => (document.getElementById('chats').textContent || '').includes(name),
    sessionName,
    { timeout: 5000 },
  )
  ok('release.api.host_session', true, sessionName)
  const sessions = await (await fetch(`${BASE}/api/sessions`)).json()
  const session = (sessions.sessions || []).find((item) => item.name === sessionName)
  ok('release.api.host_session_id', Boolean(session), sessionName)
  // Der Composer selbst schickt den Job: Formular ausfuellen und absenden,
  // statt die API direkt zu rufen.
  const beforeJobs = await page.locator('#jobs [data-job]').count()
  if (session) await page.selectOption('#session', session.id).catch(() => {})
  await page.fill('#task', 'Host-UI: Drawer oeffnen')
  await page.selectOption('#role', 'thinker').catch(() => {})
  await page.click('#jobform button[type="submit"]')
  await page.waitForFunction(
    (count) => document.querySelectorAll('#jobs [data-job]').length > count,
    beforeJobs,
    { timeout: 15000 },
  )
  ok('release.api.host_composer_submit', true, 'Job ueber den Composer')
  await page.click('#jobs [data-job]')
  await page.waitForSelector('#drawer.open', { timeout: 5000 })
  const drawerTitle = await page.textContent('#drawer-title')
  ok('release.api.host_drawer', Boolean(drawerTitle && drawerTitle.includes(' · ')), drawerTitle || '')
} catch (error) {
  failed += 1
  console.error(`FAIL  release.api.lauf — ${error.message}`)
} finally {
  if (browser) await browser.close().catch(() => {})
  const exited = new Promise((resolve) => server.once('exit', resolve))
  server.kill()
  await Promise.race([exited, sleep(2000)])
  await rm(TMP, { recursive: true, force: true }).catch(() => {})
}

console.log(failed ? `Release-API-Pruefungen: ${failed} FAIL` : 'Release-API-Pruefungen gruen')
process.exitCode = failed ? 1 : 0