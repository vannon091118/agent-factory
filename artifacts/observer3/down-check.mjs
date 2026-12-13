// UI-Zustand bei totem Daemon, danach Erholung nach Neustart (Aufruf in zwei Laeufen).
import { chromium } from 'playwright'
const phase = process.argv[2] || 'down'
const b = await chromium.launch({ headless: true })
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
const errs = []
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)) })
p.on('requestfailed', (r) => errs.push('FAILED ' + r.url().slice(0, 100)))
await p.goto('http://127.0.0.1:7911/', { waitUntil: 'domcontentloaded', timeout: 20000 }).catch((e) => errs.push('goto: ' + e.message.slice(0, 80)))
await p.waitForTimeout(6000)
const snap = await p.evaluate(() => {
  const el = document.querySelector('#conn-state')
  return {
    conn: { text: el?.innerText, state: el?.getAttribute('data-state'), title: el?.getAttribute('title') },
    body: (document.body.innerText || '').slice(0, 900),
    hasApp: !!document.querySelector('#l4-root'),
  }
})
await p.screenshot({ path: `artifacts/observer3/shots/${phase}-daemon.png` })
console.log(JSON.stringify({ phase, ...snap, errs: errs.slice(0, 8) }, null, 1))
await b.close()
