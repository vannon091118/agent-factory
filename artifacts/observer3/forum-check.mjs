// Forum-Register mit echtem Thread pruefen (1440 + 900).
import { chromium } from 'playwright'
const b = await chromium.launch({ headless: true })
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
const errs = []
p.on('response', (r) => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()) })
await p.goto('http://127.0.0.1:7911/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(4000)
await p.locator('.rail-nav .rail-tab', { hasText: 'Forum' }).click()
await p.waitForTimeout(2000)
await p.screenshot({ path: 'artifacts/observer3/shots/60-forum-thread-1440.png' })
const txt = await p.locator('.rail-pane:not(.is-hidden)').first().innerText().catch(() => '')
// Thread oeffnen
const item = p.locator('text=OBERVERV Forum-Test').first()
if (await item.count()) { await item.click().catch(() => {}); await p.waitForTimeout(1500) }
await p.screenshot({ path: 'artifacts/observer3/shots/61-forum-thread-offen-1440.png' })
const txt2 = await p.locator('.rail-pane:not(.is-hidden)').first().innerText().catch(() => '')
await p.setViewportSize({ width: 900, height: 1000 })
await p.waitForTimeout(1200)
await p.screenshot({ path: 'artifacts/observer3/shots/62-forum-900.png' })
console.log(JSON.stringify({ errs: errs.slice(0, 8), pane: txt.slice(0, 1200), offen: txt2.slice(0, 1200) }, null, 1))
await b.close()
