// HTTP-/UI-Smoke fuer das Release-Gate: echter Daemon, keine gemockten Routen.
// Geprueft wird der eine Einstieg (`/`), der Redirect des alten Klassikers und
// die Buehne im echten Browser. Die frueheren Klick-Pfade des Vanilla-Modals
// gehoeren zu Code, den es nicht mehr gibt; das React-Release-Fenster hat eine
// eigene Abnahme und steht in `todo.md` als offener Punkt.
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

  // Ein Einstieg: `/` liefert l4.html. `/klassik` ist ein Redirect, kein
  // zweiter Baum mit eigenem Script.
  const l4Html = await (await fetch(`${BASE}/`)).text()
  ok('release.api.ui_markup', l4Html.includes('/ui/l4-boot.js') && !l4Html.includes('id="release-modal"'), '/ = l4.html')
  const klassik = await fetch(`${BASE}/klassik`, { redirect: 'manual' })
  ok('release.api.classic_redirect', klassik.status === 302 && klassik.headers.get('location') === '/',
    `HTTP ${klassik.status} -> ${klassik.headers.get('location')}`)
  const domain = await fetch(`${BASE}/ui/release-domain.js`)
  const domainText = await domain.text()
  ok('release.api.domain_asset', domain.ok && domainText.includes('awaiting_release'), 'gleiche Regeln im Browser')
  const stageCss = await fetch(`${BASE}/ui/stage-room.css`)
  ok('release.api.stage_css', stageCss.ok && (stageCss.headers.get('content-type') || '').includes('text/css'), stageCss.headers.get('content-type'))

  browser = await chromium.launch({ headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.rail-tab', { timeout: 10000 })
  const railTabs = await page.locator('.rail-tab').count()
  ok('release.api.l4_shell', railTabs >= 3, `${railTabs} Register`)
  const releaseButton = await page.locator('#release-open').count()
  ok('release.api.l4_release_button', releaseButton === 1, 'Freigaben-Knopf in der Kopfzeile')
  await page.waitForSelector('.pn-room-img', { timeout: 10000 })
  const stage = await page.evaluate(() => {
    const img = document.querySelector('.pn-room-img')
    const stageNode = document.querySelector('.pn-stage')
    return {
      loaded: Boolean(img && img.complete && img.naturalWidth > 0),
      width: Math.round(stageNode?.getBoundingClientRect().width || 0),
      situation: stageNode?.dataset.roomState || '',
    }
  })
  ok('release.api.l4_stage_png', stage.loaded && stage.width > 300,
    `${stage.width}px · ${stage.situation}`)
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
