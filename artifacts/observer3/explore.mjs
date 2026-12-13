// Beobachter 3: Headless-Durchgang des Leitstands. Keine Repo-Aenderung,
// nur Screenshots + Messwerte unter artifacts/observer3/.
// Aufruf: node artifacts/observer3/explore.mjs <base> <outDir>
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:7911'
const OUT = process.argv[3] || 'artifacts/observer3/shots'
mkdirSync(OUT, { recursive: true })

const report = { base: BASE, startedAt: new Date().toISOString(), views: [], console: [], requests: [] }

const browser = await chromium.launch({ headless: true })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await ctx.newPage()

page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) report.console.push({ type: m.type(), text: m.text().slice(0, 500) })
})
page.on('pageerror', (e) => report.console.push({ type: 'pageerror', text: String(e.message).slice(0, 500) }))
page.on('requestfailed', (r) => report.requests.push({ url: r.url(), failure: r.failure()?.errorText }))
page.on('response', (r) => {
  if (r.status() >= 400) report.requests.push({ url: r.url(), status: r.status() })
})

async function measure(label) {
  const data = await page.evaluate(() => {
    const docW = document.documentElement.scrollWidth
    const winW = window.innerWidth
    const clipped = []
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el)
      if (cs.overflow === 'hidden' || cs.overflowX === 'hidden') {
        if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && el.children.length <= 6) {
          const text = (el.textContent || '').trim().slice(0, 80)
          if (text) clipped.push({ text, scrollW: el.scrollWidth, clientW: el.clientWidth, cls: el.className?.toString?.().slice(0, 60) })
        }
      }
      if (el.scrollHeight > el.clientHeight + 4 && cs.overflowY === 'hidden' && (el.textContent || '').length > 0) {
        const text = (el.textContent || '').trim().slice(0, 80)
        if (text) clipped.push({ text, scrollH: el.scrollHeight, clientH: el.clientHeight, cls: el.className?.toString?.().slice(0, 60) })
      }
    }
    const offscreen = []
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && (r.right > window.innerWidth + 4 || r.left < -4)) {
        const text = (el.textContent || '').trim().slice(0, 60)
        if (text && el.children.length === 0) offscreen.push({ text, left: Math.round(r.left), right: Math.round(r.right), cls: el.className?.toString?.().slice(0, 60) })
      }
    }
    const hiddenFields = []
    for (const el of document.querySelectorAll('input, textarea, select, button')) {
      const r = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) {
        hiddenFields.push({ tag: el.tagName, id: el.id, ph: el.placeholder || '', w: Math.round(r.width), h: Math.round(r.height), disp: cs.display })
      }
    }
    return {
      title: document.title,
      docW, winW, overflowX: docW > winW + 1,
      clipped: clipped.slice(0, 25),
      offscreen: offscreen.slice(0, 25),
      hiddenFields: hiddenFields.slice(0, 25),
      bodyText: (document.body.innerText || '').slice(0, 6000),
      tabs: [...document.querySelectorAll('[role="tab"]')].map((b) => ({ label: b.innerText.trim(), on: b.getAttribute('aria-selected') })),
      metrics: Object.fromEntries([...document.querySelectorAll('#m-queue,#m-blocked,#m-escalation,#m-running,#m-pings,#m-rpm,#m-model,#conn-state')].map((e) => [e.id, e.innerText.trim()])),
      stageCount: document.querySelectorAll('[data-agent]').length,
      events: [...document.querySelectorAll('#events [data-event-id]')].slice(0, 10).map((e) => e.innerText.trim().slice(0, 200)),
    }
  })
  report.views.push({ label, ...data })
  const file = path.join(OUT, `${label}.png`)
  await page.screenshot({ path: file, fullPage: false })
  const full = path.join(OUT, `${label}-full.png`)
  await page.screenshot({ path: full, fullPage: true })
  return data
}

await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('#l4-root', { timeout: 20000 }).catch(() => {})
await page.waitForTimeout(4000)
await measure('01-start-1440')

// Register durchklicken, jeweils Screenshot
const railLabels = await page.$$eval('.rail-nav .rail-tab', (els) => els.map((e) => e.innerText.trim()))
report.railTabs = railLabels
for (let i = 0; i < railLabels.length; i++) {
  const label = railLabels[i]
  await page.locator('.rail-nav .rail-tab').nth(i).click().catch(() => {})
  await page.waitForTimeout(900)
  const safe = label.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 30)
  await measure(`02-tab-${i}-${safe}-1440`)
  // Monitor-Unteransichten, falls sichtbar
  const subs = await page.$$eval('.monitor-subnav:not([hidden]) .monitor-subtab', (els) => els.map((e) => e.innerText.trim()))
  for (let j = 0; j < subs.length; j++) {
    await page.locator('.monitor-subnav:not([hidden]) .monitor-subtab').nth(j).click().catch(() => {})
    await page.waitForTimeout(700)
    await measure(`03-sub-${i}-${j}-${subs[j].replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 24)}-1440`)
  }
}

// 900 px
await page.setViewportSize({ width: 900, height: 1000 })
await page.waitForTimeout(800)
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(3500)
await measure('04-start-900')
for (let i = 0; i < railLabels.length; i++) {
  await page.locator('.rail-nav .rail-tab').nth(i).click().catch(() => {})
  await page.waitForTimeout(700)
  await measure(`05-tab-${i}-900`)
}

writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2))
console.log('VIEWS', report.views.map((v) => v.label).join(', '))
console.log('CONSOLE', JSON.stringify(report.console.slice(0, 12)))
console.log('REQUESTS', JSON.stringify(report.requests.slice(0, 12)))
await browser.close()
