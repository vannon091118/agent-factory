// Absturztest: Daemon hart beenden, UI-Zustand festhalten, neu starten, Erholung pruefen.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({ headless: true })
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } })
const out = {}
await p.goto('http://127.0.0.1:7911/', { waitUntil: 'domcontentloaded' })
await p.waitForTimeout(4000)
await p.screenshot({ path: 'artifacts/observer3/shots/70-vor-absturz.png' })
const conn = () => p.evaluate(() => {
  const el = document.querySelector('#conn-state')
  return { text: el?.innerText, state: el?.getAttribute('data-state'), title: el?.getAttribute('title') }
})
out.before = await conn()
writeFileSync('/c/Users/vanno/AppData/Local/Temp/obs3/crash-phase.json', JSON.stringify({ phase: 'kill' }))
// Warten, bis ein externer Prozess den Daemon beendet (Signal von aussen) – hier direkt pruefen.
for (let i = 0; i < 20; i++) {
  await p.waitForTimeout(1500)
  try {
    const r = await fetch('http://127.0.0.1:7911/api/health', { signal: AbortSignal.timeout(1200) })
    if (!r.ok) throw new Error('not ok')
  } catch {
    out.downAfterMs = (i + 1) * 1500
    break
  }
}
if (!out.downAfterMs) { console.log(JSON.stringify({ ...out, note: 'daemon lief weiter' })); await b.close(); process.exit(2) }
await p.waitForTimeout(2000)
out.during = await conn()
await p.screenshot({ path: 'artifacts/observer3/shots/71-waehrend-absturz.png' })
out.duringText = (await p.evaluate(() => document.body.innerText)).slice(0, 600)
console.log(JSON.stringify(out, null, 1))
await b.close()
