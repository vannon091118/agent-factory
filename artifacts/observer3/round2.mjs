// Beobachter 3, Runde 2: Fehlstand nach dem fehlgeschlagenen Job sichtbar?
// Und: Modelle/Pool-Ansicht oeffnen. Nur Screenshots + Text.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:7911'
const OUT = 'artifacts/observer3/shots'
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const log = []
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.type() + ': ' + m.text().slice(0, 300)) })
page.on('pageerror', (e) => log.push('pageerror: ' + e.message.slice(0, 300)))

const out = { notes: [] }
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(4000)

// 1. Fehlstand: taucht "kein routbares Pool-Modell" irgendwo auf?
out.errorVisibleOnStart = (await page.evaluate(() => document.body.innerText)).includes('routbares Pool')
out.jobVisibleOnStart = (await page.evaluate(() => document.body.innerText)).includes('d00288')
await page.screenshot({ path: path.join(OUT, '10-nach-failed-start.png') })

// Verlauf -> Vorgaenge
await page.locator('.rail-nav .rail-tab', { hasText: 'Verlauf' }).click().catch(() => {})
await page.waitForTimeout(1200)
await page.screenshot({ path: path.join(OUT, '11-verlauf-nach-failed.png') })
out.verlaufText = (await page.locator('.rail-pane:not(.is-hidden)').first().innerText().catch(() => '')).slice(0, 1500)

// Vorgaenge-Tabelle oeffnen, falls Knopf da
const tbl = page.locator('#jobtable-open')
out.jobTableVisible = await tbl.isVisible().catch(() => false)
if (out.jobTableVisible) {
  await tbl.click().catch(() => {})
  await page.waitForTimeout(1000)
  await page.screenshot({ path: path.join(OUT, '12-vorgaenge-tabelle.png') })
  out.jobTableText = (await page.evaluate(() => document.body.innerText)).slice(0, 2500)
}

// 2. Forum
await page.locator('.rail-nav .rail-tab', { hasText: 'Forum' }).click().catch(() => {})
await page.waitForTimeout(1000)
await page.screenshot({ path: path.join(OUT, '13-forum-nach-failed.png') })

// 3. Buehne -> Modelle
await page.locator('.rail-nav .rail-tab', { hasText: 'Büro' }).click().catch(() => {})
await page.waitForTimeout(600)
const modelBtn = page.locator('.panel.net button, .pn-tabs button', { hasText: 'Modelle' }).first()
out.modelBtnText = await modelBtn.innerText().catch(() => '(none)')
await modelBtn.click().catch(() => {})
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, '14-modelle-1440.png') })
out.modelleText = (await page.evaluate(() => document.body.innerText)).slice(0, 4000)

// 4. Routing-Register
const routeTab = page.locator('[role="tab"]', { hasText: 'Routing' }).first()
await routeTab.click().catch(() => {})
await page.waitForTimeout(1200)
await page.screenshot({ path: path.join(OUT, '15-routing-1440.png') })
out.routingText = (await page.evaluate(() => document.body.innerText)).slice(0, 3000)

// 5. Gilde-Register (Cast)
const guildTab = page.locator('[role="tab"]', { hasText: 'Gilde' }).first()
await guildTab.click().catch(() => {})
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, '16-gilde-1440.png') })
out.gildeText = (await page.evaluate(() => document.body.innerText)).slice(0, 4000)

out.console = log.slice(0, 20)
writeFileSync(path.join(OUT, 'round2.json'), JSON.stringify(out, null, 2))
console.log(JSON.stringify({ errorVisibleOnStart: out.errorVisibleOnStart, jobVisibleOnStart: out.jobVisibleOnStart, jobTableVisible: out.jobTableVisible, modelBtnText: out.modelBtnText, console: out.console }, null, 1))
await browser.close()
