// Gegenprobe auf 2699166 mit frischer DB: Kopfzeile zeigt Modell, Pool leer, Job tot.
import { chromium } from 'playwright'
const BASE = 'http://127.0.0.1:7911'
const b = await chromium.launch({ headless: true })
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(4500)
await p.screenshot({ path: 'artifacts/observer3/shots/90-baseline-1440.png' })
const m = await p.evaluate(() => ({
  model: document.querySelector('#m-model')?.innerText,
  modelClipped: (() => { const e = document.querySelector('#m-model'); return e ? e.scrollWidth > e.clientWidth : null })(),
  rpm: document.querySelector('#m-rpm')?.innerText,
  keys: document.querySelector('.metric.rpm .k')?.innerText,
  queue: document.querySelector('#m-queue')?.innerText,
  hasError: document.body.innerText.includes('routbares Pool'),
}))
await p.setViewportSize({ width: 900, height: 1000 })
await p.waitForTimeout(1500)
await p.screenshot({ path: 'artifacts/observer3/shots/91-baseline-900.png' })
const labels = await p.evaluate(() => {
  const out = []
  for (const el of document.querySelectorAll('.kpistrip .metric .k')) {
    const r = el.getBoundingClientRect()
    out.push({ t: el.innerText, x: Math.round(r.x), w: Math.round(r.width), sw: el.scrollWidth })
  }
  return out
})
console.log(JSON.stringify({ m, labels }, null, 1))
await b.close()
