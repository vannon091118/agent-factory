// Kopfleiste im echten Chromium: Die Serif-Signatur muss auf dem Telefon
// sichtbar sein, ohne die Seite zu verbreitern, und ab dem Desktop-Breakpoint
// wieder in derselben Zeile wie die Marke stehen.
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

// Windows gibt SQLite-Dateien erst nach Prozessende frei; ein einzelnes rm kann
// an einem fremden Daemon mit EBUSY scheitern. Dann laut scheitern, nicht stumm.
const clearTmp = async () => {
  for (let i = 0; i < 10; i += 1) {
    try { await rm(TMP, { recursive: true, force: true }); return true } catch { await new Promise((resolve) => setTimeout(resolve, 200)) }
  }
  return false
}
// Ein abgebrochener Lauf kann seinen Daemon hinterlassen. Wir beenden ihn
// nicht blind: die PID kann nach einem Neustart wiederverwendet worden sein.
// Ein lebender Eintrag auf Port 7819 ist ein lauter Fehler mit PID; Aufraeumen
// bleibt eine bewusste Entscheidung.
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

let up = false
for (let i = 0; i < 80 && !up; i += 1) {
  try { up = (await fetch(BASE + '/')).ok } catch {}
  if (!up) await new Promise((resolve) => setTimeout(resolve, 250))
}
if (!up) {
  console.log('FAIL  responsive.server — Daemon nicht erreichbar')
  server.kill()
  process.exit(1)
}

let browser
const probe = async (width, height) => {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.sub', { state: 'attached' })
  await page.waitForTimeout(300)
  const metrics = await page.evaluate(() => {
    const sub = document.querySelector('.sub')
    const word = document.querySelector('.brand .word')
    const head = document.querySelector('header.top')
    const style = getComputedStyle(sub)
    const box = (el) => {
      const rect = el.getBoundingClientRect()
      return { left: +rect.left.toFixed(1), right: +rect.right.toFixed(1), top: +rect.top.toFixed(1), width: +rect.width.toFixed(1), height: +rect.height.toFixed(1) }
    }
    return {
      display: style.display,
      fontFamily: style.fontFamily,
      fontStyle: style.fontStyle,
      fontSize: style.fontSize,
      sub: box(sub),
      word: box(word),
      head: box(head),
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      clipped: sub.scrollWidth > sub.clientWidth + 1,
    }
  })
  await page.close()
  return metrics
}

try {
  browser = await chromium.launch()
  const mobile = await probe(390, 844)
  ok('responsive.mobile_signature',
    mobile.display !== 'none' &&
    mobile.fontStyle === 'italic' &&
    mobile.fontSize === '11px' &&
    /serif/i.test(mobile.fontFamily) &&
    mobile.sub.width > 0 && mobile.sub.height > 0 &&
    mobile.sub.left >= 0 && mobile.sub.right <= mobile.viewport + 0.5 &&
    !mobile.clipped,
    `${mobile.display}/${mobile.fontSize}/${mobile.sub.left}–${mobile.sub.right} von ${mobile.viewport}`)
  ok('responsive.mobile_no_overflow',
    mobile.scrollWidth <= mobile.clientWidth && mobile.clientWidth === mobile.viewport,
    `scrollWidth=${mobile.scrollWidth} clientWidth=${mobile.clientWidth}`)

  // 899 px ist der letzte Telefon-Pixel: eigene Zeile, 11 px, zweizeiliger Kopf.
  const phone = await probe(899, 844)
  ok('responsive.phone_899_signature',
    phone.display === 'block' &&
    phone.fontSize === '11px' &&
    phone.sub.top > phone.word.top + 5 &&
    Math.abs(phone.head.height - 104.1) <= 1,
    `${phone.display}/${phone.fontSize}, top ${phone.sub.top}/${phone.word.top}, Kopf ${phone.head.height}`)
  ok('responsive.phone_899_no_overflow',
    phone.scrollWidth <= phone.clientWidth,
    `scrollWidth=${phone.scrollWidth} clientWidth=${phone.clientWidth}`)

  // 900 px ist die vertragliche Grenze: ab hier muss der Desktop-Stand stehen,
  // nicht das Telefon-Layout mit zweizeiligem Kopf.
  for (const width of [900, 1440]) {
    const desktop = await probe(width, 844)
    ok(`responsive.desktop_${width}_inline`,
      Math.abs(desktop.sub.top - desktop.word.top) <= 2 &&
      desktop.fontSize === '12.5px' &&
      desktop.display === 'block' &&
      Math.abs(desktop.head.height - 61) <= 1,
      `top ${desktop.sub.top}/${desktop.word.top}, ${desktop.fontSize}, Kopf ${desktop.head.height}`)
    ok(`responsive.desktop_${width}_no_overflow`,
      desktop.scrollWidth <= desktop.clientWidth,
      `scrollWidth=${desktop.scrollWidth} clientWidth=${desktop.clientWidth}`)
  }
} finally {
  if (browser) { try { await browser.close() } catch {} }
  server.kill()
  // Windows gibt die SQLite-Dateien erst nach dem Prozessende frei; ein
  // einzelnes rm direkt nach kill scheitert mit EBUSY. Ein haengender Daemon
  // bekommt nach dem Warten ein SIGKILL, aber nur dieses eigene Kind.
  await new Promise((resolve) => {
    server.once('exit', resolve)
    setTimeout(resolve, 2000)
  })
  if (server.exitCode === null) {
    try { server.kill('SIGKILL') } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  const cleaned = await clearTmp()
  if (!cleaned) {
    console.log(`FAIL  responsive.tmp_clean — ${TMP} bleibt nach dem Kill gesperrt`)
    failed += 1
  }
}

if (failed) {
  console.log(`Responsive-Pruefungen rot (${failed})`)
  process.exit(1)
}
console.log('Responsive-Pruefungen gruen')
