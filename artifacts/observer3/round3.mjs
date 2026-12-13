// Beobachter 3, Runde 3: Pool fuellen (ueber die UI) und einen Job im Leitstand beobachten.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:7911'
const OUT = 'artifacts/observer3/shots'
mkdirSync(OUT, { recursive: true })
const res = {}
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const netFail = []
page.on('response', (r) => { if (r.status() >= 400) netFail.push({ url: r.url(), status: r.status() }) })
page.on('console', (m) => { if (m.type() === 'error') netFail.push({ console: m.text().slice(0, 200) }) })

await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(3500)

// Drawer oeffnen
await page.locator('button', { hasText: 'Modelle' }).first().click().catch(() => {})
await page.waitForTimeout(800)
await page.locator('#cfg-models-fetch').click()
await page.waitForTimeout(6000)
res.poolBefore = await page.locator('#cfg-pool-count').innerText().catch(() => '?')
res.poolLineBefore = await page.locator('#cfg-pool-cross').innerText().catch(() => '?')
await page.screenshot({ path: path.join(OUT, '20-modelle-fetch.png') })
res.poolButtons = await page.$$eval('#cfg-pool-list button', (els) => els.slice(0, 12).map((e) => e.innerText.trim()))
res.poolListText = (await page.locator('#cfg-pool-list').innerText().catch(() => '')).slice(0, 800)

// Erstes "+ Pool" klicken
const poolBtn = page.locator('#cfg-pool-list button', { hasText: /Pool/i }).first()
if (await poolBtn.count()) {
  await poolBtn.click()
  await page.waitForTimeout(3000)
  res.clicked = 'Pool-Knopf'
} else {
  const id = (res.poolListText.split('\n')[0] || '').trim()
  await page.fill('#cfg-new-model', id || 'nvidia/nemotron-3.5-super-vl-120b-a12b')
  await page.click('#cfg-model-add')
  await page.waitForTimeout(3000)
  res.clicked = 'manuell: ' + id
}
res.poolAfter = await page.locator('#cfg-pool-count').innerText().catch(() => '?')
res.poolLineAfter = await page.locator('#cfg-pool-cross').innerText().catch(() => '?')
await page.screenshot({ path: path.join(OUT, '21-modelle-pool.png') })

await page.keyboard.press('Escape')
await page.waitForTimeout(1200)

// Job ueber die echte API anlegen (gleiche Origin, wie die UI)
const created = await fetch(BASE + '/api/jobs', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Origin: BASE },
  body: JSON.stringify({
    role: 'thinker',
    task: 'OBERVERV-LAUF: Lies factory/config.json und nenne in genau einem Satz, was darin festgelegt ist. Nur lesen, nichts aendern.',
  }),
}).then((r) => r.json())
res.job = created
const id = created.id
const shots = []
for (let i = 0; i < 24; i++) {
  await page.waitForTimeout(4000)
  const state = await fetch(BASE + '/api/jobs/' + encodeURIComponent(id)).then((r) => r.json())
  const shot = path.join(OUT, `22-job-t${(i + 1) * 4}s.png`)
  await page.screenshot({ path: shot })
  shots.push({ t: (i + 1) * 4, state: state.state, error: (state.error || '').slice(0, 120) })
  if (['complete', 'failed', 'cancelled'].includes(state.state)) {
    res.final = state
    break
  }
}
res.shots = shots
res.netFail = netFail.slice(0, 15)
writeFileSync(path.join(OUT, 'round3.json'), JSON.stringify(res, null, 2))
console.log(JSON.stringify({ poolBefore: res.poolBefore, poolLineBefore: res.poolLineBefore, poolButtons: res.poolButtons, clicked: res.clicked, poolAfter: res.poolAfter, poolLineAfter: res.poolLineAfter, shots, jobId: id }, null, 1))
await page.screenshot({ path: path.join(OUT, '23-job-ende.png') })
await browser.close()
