// Zustand nach dem Absturz im UI: blocked, Grund, Resume-Knopf, Fehler in der Akte.
import { chromium } from 'playwright'
const b = await chromium.launch({ headless: true })
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
await p.goto('http://127.0.0.1:7911/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(4000)
await p.locator('.rail-nav .rail-tab', { hasText: 'Forum' }).click()
await p.waitForTimeout(2000)
await p.screenshot({ path: 'artifacts/observer3/shots/74-blocked-forum.png' })
const pane = await p.locator('.rail-pane:not(.is-hidden)').first().innerText().catch(() => '')
const buttons = await p.locator('.rail-pane:not(.is-hidden) button').allInnerTexts().catch(() => [])
await p.locator('.rail-nav .rail-tab', { hasText: 'Verlauf' }).click()
await p.waitForTimeout(1200)
const tbl = p.locator('#jobtable-open')
let tableText = ''
if (await tbl.isVisible().catch(() => false)) {
  await tbl.click()
  await p.waitForTimeout(1500)
  tableText = await p.evaluate(() => document.body.innerText).catch(() => '')
  await p.screenshot({ path: 'artifacts/observer3/shots/75-blocked-vorgaenge.png' })
}
console.log(JSON.stringify({ pane: pane.slice(0, 1800), buttons: buttons.slice(0, 20), table: tableText.slice(0, 2500) }, null, 1))
await b.close()
