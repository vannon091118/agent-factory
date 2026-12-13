// Beobachter 3, Runde 5: laufende Missionen beobachten (UI + API), Stage-Wechsel als Bild.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:7911'
const OUT = 'artifacts/observer3/shots'
const MAX_S = Number(process.argv[3] || 420)
mkdirSync(OUT, { recursive: true })
const res = { changes: [], diag: [] }
const get = (p) => fetch(BASE + p).then((r) => r.json())

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(3000)
await page.locator('.rail-nav .rail-tab', { hasText: 'Forum' }).click().catch(() => {})

const t0 = Date.now()
let last = ''
let shot = 0
while ((Date.now() - t0) / 1000 < MAX_S) {
  await page.waitForTimeout(6000)
  const list = await get('/api/missions')
  const sig = (list.missions || []).map((m) => `${m.id}:${m.state}:${m.stage}:${m.stageIndex}`).join(' | ')
  const done = (list.missions || []).every((m) => ['complete', 'blocked', 'failed', 'cancelled'].includes(m.state))
  if (sig !== last) {
    last = sig
    shot += 1
    const file = path.join(OUT, `40-mission-${String(shot).padStart(2, '0')}-t${Math.round((Date.now() - t0) / 1000)}s.png`)
    await page.screenshot({ path: file })
    res.changes.push({ t: Math.round((Date.now() - t0) / 1000), sig: sig.slice(0, 400), file })
  }
  res.diag.push({ t: Math.round((Date.now() - t0) / 1000), sig: sig.slice(0, 300) })
  if (done) break
}
const list = await get('/api/missions')
res.missions = list.missions
await page.screenshot({ path: path.join(OUT, '41-mission-final.png') })
await page.locator('.rail-nav .rail-tab', { hasText: 'Verlauf' }).click().catch(() => {})
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, '42-mission-vorgaenge.png') })
res.verlauf = (await page.evaluate(() => document.body.innerText)).slice(0, 2000)
writeFileSync(path.join(OUT, 'round5.json'), JSON.stringify(res, null, 2))
for (const m of res.missions) {
  console.log(m.id, m.state, 'stage=' + m.stage, 'idx=' + m.stageIndex, 'acceptance=' + (m.acceptance || '').slice(0, 60))
  console.log('  stages:', (m.stages || []).map((s) => s.stage + ':' + s.state + (s.error ? '(' + s.error.slice(0, 40) + ')' : '')).join(', '))
}
console.log('CHANGES', res.changes.map((c) => c.t + 's ' + c.file.split('/').pop()).join(' ; '))
await browser.close()
