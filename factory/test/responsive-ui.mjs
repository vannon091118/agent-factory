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
  const cleaned = await clearTmp()
  if (!cleaned) {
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
const probe = async (width, height, pathname = '/klassik') => {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(BASE + pathname, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.sub', { state: 'attached' })
  await page.evaluate(() => document.fonts.ready).catch(() => {})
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
      fontLoaded: document.fonts.check('italic 11px "Plus Jakarta Sans"'),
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

// Die L4 ist der Standard unter /; sie hat eine eigene, kleinere Shell. Der
// klassische Test oben prueft weiter /klassik, damit beide Eingaenge belegt sind.
const probeL4 = async (width, height) => {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#p-net, .stage', { state: 'attached' })
  await page.waitForTimeout(500)
  const metrics = await page.evaluate(() => {
    const stage = document.querySelector('#p-net, .stage')
    const top = document.querySelector('.top')
    return {
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      stageVisible: Boolean(stage && stage.getBoundingClientRect().width > 0),
      topVisible: Boolean(top && top.getBoundingClientRect().height > 0),
    }
  })
  await page.close()
  return metrics
}

// Existenz ist kein Beweis fuer Lauffaehigkeit: liegt das Binary im Cache,
// fehlt aber eine Shared Library (libglib-2.0.so.0), wirft launch() eine
// unbehandelte Exception — der Lauf endet dann mit 0 PASS/0 FAIL und ohne
// FAIL-Zeile. Der Log-Parser (`docs-metrics --from-log`) verlangt aber genau
// so viele FAIL-Zeilen wie die SUMMARY nennt. Deshalb: ein Startfehler wird
// EINE ehrliche FAIL-Zeile, keine stille Nullnummer.
let launchError = null
try {
  browser = await chromium.launch()
} catch (error) {
  launchError = error
}
if (launchError) {
  const reason = String(launchError?.message ?? launchError)
    .split('\n')
    .map((line) => line.trim())
    .find(Boolean) ?? 'unbekannter Startfehler'
  ok('responsive.chromium', false,
    `Chromium startet nicht: ${reason} — Umgebungsloesung: npm run test:ui:install, fehlende Shared Library (z. B. libglib-2.0.so.0)`)
  // Kein finally hier drueber: stopServer() raeumt vollstaendig auf (Kill,
  // Wartezeit, TMP), danach ist der Prozess fertig. browser ist undefined.
  await stopServer()
  process.exit(1)
}

try {
  const mobile = await probe(390, 844)
  ok('responsive.mobile_signature',
    mobile.display !== 'none' &&
    mobile.fontStyle === 'italic' &&
    mobile.fontSize === '11px' &&
    /Plus Jakarta Sans/i.test(mobile.fontFamily) &&
    mobile.fontLoaded &&
    mobile.sub.width > 0 && mobile.sub.height > 0 &&
    mobile.sub.left >= 0 && mobile.sub.right <= mobile.viewport + 0.5 &&
    !mobile.clipped,
    `${mobile.display}/${mobile.fontSize}/${mobile.sub.left}–${mobile.sub.right} von ${mobile.viewport}`)
  ok('responsive.mobile_no_overflow',
    mobile.scrollWidth <= mobile.clientWidth && mobile.clientWidth === mobile.viewport,
    `scrollWidth=${mobile.scrollWidth} clientWidth=${mobile.clientWidth}`)

  const l4Phone = await probeL4(390, 844)
  ok('responsive.l4_mobile_no_overflow',
    l4Phone.scrollWidth <= l4Phone.clientWidth + 1 && l4Phone.clientWidth <= l4Phone.viewport,
    `scrollWidth=${l4Phone.scrollWidth} clientWidth=${l4Phone.clientWidth}/${l4Phone.viewport}`)
  ok('responsive.l4_mobile_stage_visible', l4Phone.stageVisible && l4Phone.topVisible)

  const l4Landscape = await probeL4(844, 390)
  ok('responsive.l4_landscape_no_overflow',
    l4Landscape.scrollWidth <= l4Landscape.clientWidth + 1 && l4Landscape.clientWidth <= l4Landscape.viewport,
    `scrollWidth=${l4Landscape.scrollWidth} clientWidth=${l4Landscape.clientWidth}/${l4Landscape.viewport}`)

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

  const focusPage = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await focusPage.goto(BASE + '/klassik', { waitUntil: 'domcontentloaded' })
  await focusPage.waitForSelector('#net-focus-switch [data-focus-choice="chat"]')
  const focusSnapshot = () => focusPage.evaluate(() => {
    const main = document.getElementById('workspace')
    const netStyle = getComputedStyle(document.getElementById('p-net'))
    const chatStyle = getComputedStyle(document.getElementById('p-chats'))
    const rect = (id) => {
      const box = document.getElementById(id).getBoundingClientRect()
      return { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height) }
    }
    return {
      focus: main.dataset.focus,
      netRows: [netStyle.gridRowStart, netStyle.gridRowEnd],
      chatRows: [chatStyle.gridRowStart, chatStyle.gridRowEnd],
      net: rect('p-net'),
      chat: rect('p-chats'),
      netHeadOverflow: document.querySelector('#p-net .phead').scrollWidth > document.querySelector('#p-net .phead').clientWidth + 1,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      chatPressed: document.querySelector('#net-focus-switch [data-focus-choice="chat"]')?.getAttribute('aria-pressed'),
    }
  })
  const graphFocus = await focusSnapshot()
  ok('responsive.focus_graph_default',
    graphFocus.focus === 'graph' &&
    graphFocus.netRows[0] === 'net' && graphFocus.chatRows[0] === 'chats' &&
    graphFocus.net.w > graphFocus.chat.w,
    `focus=${graphFocus.focus}, net=${graphFocus.net.w}px, chat=${graphFocus.chat.w}px`)

  await focusPage.click('#net-focus-switch [data-focus-choice="chat"]')
  const chatFocus = await focusSnapshot()
  ok('responsive.focus_chat_expands_session_workspace',
    chatFocus.focus === 'chat' &&
    chatFocus.chat.h > graphFocus.chat.h &&
    chatFocus.net.h > graphFocus.net.h &&
    chatFocus.chatPressed === 'true' &&
    chatFocus.scrollWidth <= chatFocus.clientWidth,
    `focus=${chatFocus.focus}, chatH=${chatFocus.chat.h}px (${graphFocus.chat.h}px), netH=${chatFocus.net.h}px (${graphFocus.net.h}px)`)


  await focusPage.click('#net-focus-switch [data-focus-choice="split"]')
  const splitFocus = await focusSnapshot()
  ok('responsive.focus_split_restores_baseline',
    splitFocus.focus === 'split' &&
    splitFocus.netRows[0] === 'net' && splitFocus.chatRows[0] === 'chats' &&
    splitFocus.chat.h === graphFocus.chat.h && splitFocus.net.h === graphFocus.net.h,
    `focus=${splitFocus.focus}, netH=${splitFocus.net.h}px/${graphFocus.net.h}px, chatH=${splitFocus.chat.h}px/${graphFocus.chat.h}px`)

  await focusPage.setViewportSize({ width: 1100, height: 844 })
  await focusPage.click('#net-focus-switch [data-focus-choice="chat"]')
  const narrowFocus = await focusSnapshot()
  ok('responsive.focus_chat_narrow_desktop',
    narrowFocus.focus === 'chat' &&
    narrowFocus.chat.w > 0 && narrowFocus.net.w > 0 &&
    !narrowFocus.netHeadOverflow &&
    narrowFocus.scrollWidth <= narrowFocus.clientWidth,
    `cols=${await focusPage.evaluate(() => getComputedStyle(document.getElementById('workspace')).gridTemplateColumns)}, overflow=${narrowFocus.scrollWidth - narrowFocus.clientWidth}`)
  await focusPage.close()

  const mobileFocusPage = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await mobileFocusPage.goto(BASE + '/klassik', { waitUntil: 'domcontentloaded' })
  await mobileFocusPage.waitForSelector('#chat-focus-switch [data-focus-choice="chat"]')
  await mobileFocusPage.click('#chat-focus-switch [data-focus-choice="chat"]')
  const mobileChatOrder = await mobileFocusPage.evaluate(() => ({
    focus: document.getElementById('workspace').dataset.focus,
    chatTop: document.getElementById('p-chats').getBoundingClientRect().top,
    graphTop: document.getElementById('p-net').getBoundingClientRect().top,
  }))
  ok('responsive.focus_mobile_reorders_chat_first',
    mobileChatOrder.focus === 'chat' && mobileChatOrder.chatTop < mobileChatOrder.graphTop,
    `chatTop=${mobileChatOrder.chatTop}, graphTop=${mobileChatOrder.graphTop}`)
  await mobileFocusPage.close()

} finally {
  if (browser) { try { await browser.close() } catch {} }
  await stopServer()
}

if (failed) {
  console.log(`Responsive-Pruefungen rot (${failed})`)
  process.exit(1)
}
console.log('Responsive-Pruefungen gruen')
