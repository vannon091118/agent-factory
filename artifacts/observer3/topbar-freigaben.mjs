// Klick auf "Freigaben" (Topbar) – was oeffnet sich wirklich?
import { chromium } from 'playwright'
const b = await chromium.launch({ headless: true })
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
await p.goto('http://127.0.0.1:7911/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(3500)
const snap = () => p.evaluate(() => ({
  toast: [...document.querySelectorAll('.toast, [class*=toast]')].map((e) => e.innerText).slice(0, 3),
  visibleOverlays: [...document.querySelectorAll('body > div, [class*=modal], [class*=overlay], [role=dialog], [class*=drawer]')]
    .filter((e) => e.offsetParent && e.getBoundingClientRect().width > 300)
    .map((e) => ({ cls: String(e.className).slice(0, 50), text: e.innerText.replace(/\s+/g, ' ').slice(0, 70) })),
  headings: [...document.querySelectorAll('h1,h2,h3')].filter((e) => e.offsetParent).map((e) => e.innerText.slice(0, 50)).slice(0, 8),
}))
const before = await snap()
await p.locator('#release-open').click()
await p.waitForTimeout(1800)
const after = await snap()
await p.screenshot({ path: 'artifacts/observer3/shots/56-freigaben-klick.png' })
console.log(JSON.stringify({ before, after }, null, 1))
await b.close()
