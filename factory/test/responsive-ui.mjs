// Layout im echten Chromium: ein Einstieg, drei Breiten.
//
// Der frueher hier gepruefte Klassiker (Fokuslagen, `data-focus`, zweite Shell)
// ist entfernt. Geprueft wird jetzt die eine Shell: kein horizontaler Overflow,
// Buehne und Register sichtbar, Dock innerhalb des Viewports, und die
// PNG-Buehne liefert wirklich ein Bild statt einer leeren Flaeche.
import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.responsive-ui')
const PORT = 7819
const BASE = `http://127.0.0.1:${PORT}`
const PID_FILE = path.join(TMP, 'pid.json')
let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

const clearTmp = async () => {
  for (let i = 0; i < 10; i += 1) {
    try { await rm(TMP, { recursive: true, force: true }); return true } catch { await new Promise((resolve) => setTimeout(resolve, 200)) }
  }
  return false
}
const staleServer = async () => {
  try {
    const info = JSON.parse(await readFile(PID_FILE, 'utf8'))
    if (info.port !== PORT || !Number.isInteger(info.pid) || info.pid <= 0) return null
    try { process.kill(info.pid, 0) } catch { return null }
    return info
  } catch { return null }
}
const stale = await staleServer()
if (stale) {
  console.log(`FAIL  responsive.stale — Daemon PID ${stale.pid} auf Port ${PORT} laeuft noch; bitte beenden`)
  process.exit(1)
}
if (!(await clearTmp())) {
  console.log(`FAIL  responsive.tmp_clean — ${TMP} ist gesperrt (EBUSY), fremder Daemon?`)
  process.exit(1)
}
if (!fs.existsSync(chromium.executablePath())) {
  console.log('FAIL  responsive.chromium — Chromium/Playwright fehlt')
  process.exit(1)
}
await mkdir(TMP, { recursive: true })
const server = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env: {
    ...process.env,
    FACTORY_PORT: String(PORT),
    FACTORY_DATA_DIR: TMP,
    FACTORY_DB: path.join(TMP, 'factory.db'),
    FACTORY_WORKERS: '0',
  },
  stdio: 'ignore',
})

const stopServer = async () => {
  server.kill()
  await new Promise((resolve) => {
    server.once('exit', resolve)
    setTimeout(resolve, 2000)
  })
  if (server.exitCode === null) {
    try { server.kill('SIGKILL') } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  if (!(await clearTmp())) {
    console.log(`FAIL  responsive.tmp_clean — ${TMP} bleibt nach dem Kill gesperrt`)
    failed += 1
  }
}

let up = false
for (let i = 0; i < 80 && !up; i += 1) {
  try { up = (await fetch(BASE + '/')).ok } catch {}
  if (!up) await new Promise((resolve) => setTimeout(resolve, 250))
}
if (!up) {
  console.log('FAIL  responsive.server — Daemon nicht erreichbar')
  await stopServer()
  process.exit(1)
}

let browser
const probe = async (width, height) => {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.pn-stage', { timeout: 15000 })
  await page.evaluate(() => document.fonts.ready).catch(() => {})
  await page.waitForTimeout(400)
  const metrics = await page.evaluate(() => {
    const box = (selector) => {
      const node = document.querySelector(selector)
      if (!node) return null
      const rect = node.getBoundingClientRect()
      return { width: Math.round(rect.width), height: Math.round(rect.height), top: Math.round(rect.top) }
    }
    return {
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      stage: box('.pn-stage'),
      rail: box('.workspace-rail'),
      dock: box('.dock'),
      tabs: document.querySelectorAll('.rail-tab').length,
      roomLoaded: (() => {
        const img = document.querySelector('.pn-room-img')
        return Boolean(img && img.complete && img.naturalWidth > 0)
      })(),
      fonts: document.fonts.check('600 17px "Cinzel"'),
    }
  })
  await page.close()
  return metrics
}

let launchError = null
try {
  browser = await chromium.launch({ headless: true })
  const desktop = await probe(1440, 900)
  ok('responsive.desktop_no_overflow', desktop.scrollWidth <= desktop.clientWidth + 1,
    `${desktop.scrollWidth}/${desktop.clientWidth}`)
  ok('responsive.desktop_stage', Boolean(desktop.stage && desktop.stage.width > 500 && desktop.stage.height > 200),
    `${desktop.stage?.width}x${desktop.stage?.height}`)
  ok('responsive.desktop_dock_in_viewport',
    Boolean(desktop.dock && desktop.dock.height > 0 && desktop.dock.top + desktop.dock.height <= 902),
    `${desktop.dock?.height}px @ ${desktop.dock?.top}`)

  const narrow = await probe(900, 844)
  ok('responsive.narrow_no_overflow', narrow.scrollWidth <= narrow.clientWidth + 1,
    `${narrow.scrollWidth}/${narrow.clientWidth}`)
  ok('responsive.narrow_rails', narrow.tabs >= 3 && Boolean(narrow.rail && narrow.rail.width > 0), `${narrow.tabs} Register`)

  const mobile = await probe(390, 844)
  ok('responsive.mobile_no_overflow', mobile.scrollWidth <= mobile.clientWidth + 1,
    `${mobile.scrollWidth}/${mobile.clientWidth}`)
  ok('responsive.mobile_stage_png', mobile.roomLoaded && Boolean(mobile.stage && mobile.stage.width > 200),
    `Raum ${mobile.roomLoaded ? 'geladen' : 'fehlt'} · ${mobile.stage?.width}px`)
  ok('responsive.fonts_loaded', desktop.fonts, 'Cinzel')
} catch (error) {
  launchError = error
  console.log(`FAIL  responsive.launch — ${error.message}`)
  failed += 1
} finally {
  if (browser) { try { await browser.close() } catch {} }
  await stopServer()
}

if (failed) {
  console.log(`Responsive-Pruefungen rot (${failed})${launchError ? ' — Browserstart: ' + launchError.message : ''}`)
  process.exit(1)
}
console.log('Responsive-Pruefungen gruen')
