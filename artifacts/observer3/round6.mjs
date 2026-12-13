// Beobachter 3, Runde 6: Gilde, Routing, Freigaben – sauber, ohne offenen Drawer.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:7911'
const OUT = 'artifacts/observer3/shots'
mkdirSync(OUT, { recursive: true })
const out = {}
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) })
page.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()) })

await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(4000)

const stageTab = (label) => page.locator('.panel.net [role="tab"], .pn-tabs [role="tab"], .panel.net button', { hasText: label }).first()

for (const [label, name] of [['Gilde', '50-gilde'], ['Routing', '51-routing'], ['Halle', '52-halle']]) {
  await stageTab(label).click().catch(() => {})
  await page.waitForTimeout(1800)
  await page.screenshot({ path: path.join(OUT, name + '-1440.png') })
  const pane = await page.locator('.panel.net').first().innerText().catch(() => '')
  out[name] = pane.slice(0, 3500)
}

// Freigaben-Modal
await page.locator('#release-open').click().catch(() => {})
await page.waitForTimeout(2000)
await page.screenshot({ path: path.join(OUT, '53-freigaben-1440.png') })
out.freigaben = (await page.evaluate(() => document.body.innerText)).slice(0, 3500)
await page.keyboard.press('Escape')
await page.waitForTimeout(800)

// 900 px
await page.setViewportSize({ width: 900, height: 1000 })
await page.waitForTimeout(800)
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(3500)
await stageTab('Gilde').click().catch(() => {})
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, '54-gilde-900.png'), fullPage: false })
out.metrics900 = await page.evaluate(() => {
  const clip = []
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && el.children.length <= 6) {
      const t = (el.textContent || '').trim().slice(0, 70)
      if (t) clip.push({ t, w: el.clientWidth, sw: el.scrollWidth, cls: String(el.className).slice(0, 40) })
    }
  }
  return clip.slice(0, 20)
})
await page.locator('#release-open').click().catch(() => {})
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, '55-freigaben-900.png') })

out.errors = errs.slice(0, 10)
writeFileSync(path.join(OUT, 'round6.json'), JSON.stringify(out, null, 2))
console.log(JSON.stringify({ errors: out.errors, metrics900: out.metrics900 }, null, 1))
await browser.close()
