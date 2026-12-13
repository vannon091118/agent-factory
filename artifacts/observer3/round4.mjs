// Beobachter 3, Runde 4: Mission starten und im Leitstand beobachten.
// Auftrag -> Zerlegung -> Delegation -> Ausfuehrung -> Pruefung -> Abnahme.
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:7911'
const OUT = 'artifacts/observer3/shots'
mkdirSync(OUT, { recursive: true })
const res = { timeline: [] }
const post = (p, body) => fetch(BASE + p, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE }, body: JSON.stringify(body),
}).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }))
const get = (p) => fetch(BASE + p).then((r) => r.json())

const session = await post('/api/sessions', { name: 'OBSERV3 Mission' })
res.session = session
const sessionId = session.body?.id || session.body?.session?.id
const mission = await post('/api/missions', {
  sessionId,
  goal: 'OBERVERV: Pruefe, ob factory/README.md existiert, und melde in einem Satz, was dort als Startkommando steht. Keine Aenderungen vornehmen.',
})
res.missionPost = { status: mission.status, id: mission.body?.id, error: mission.body?.error }
const id = mission.body?.id
if (!id) { writeFileSync(path.join(OUT, 'round4.json'), JSON.stringify(res, null, 2)); console.log(JSON.stringify(res)); process.exit(1) }

const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(3000)
// Forum-Register (Mission + Forum liegen dort)
await page.locator('.rail-nav .rail-tab', { hasText: 'Forum' }).click().catch(() => {})

const t0 = Date.now()
let lastStage = ''
for (let i = 0; i < 45; i++) {
  await page.waitForTimeout(8000)
  const m = await get('/api/missions/' + encodeURIComponent(id))
  const stage = m.state + '/' + m.stage + '/' + (m.stage_index ?? '?')
  const stages = (m.stages || []).map((s) => s.stage + ':' + s.state).join(',')
  res.timeline.push({ t: Math.round((Date.now() - t0) / 1000), stage, stages, acceptance: (m.acceptance || '').slice(0, 60) })
  if (stage.split('/')[0] !== lastStage) {
    lastStage = stage.split('/')[0]
    await page.screenshot({ path: path.join(OUT, `30-mission-t${Math.round((Date.now() - t0) / 1000)}s-${lastStage}.png`) })
  }
  if (['complete', 'blocked', 'failed', 'cancelled', 'aborted'].includes(m.state)) { res.final = m; break }
}
if (!res.final) res.final = await get('/api/missions/' + encodeURIComponent(id))
await page.screenshot({ path: path.join(OUT, '31-mission-ende.png') })
// Verlauf/Vorgaenge
await page.locator('.rail-nav .rail-tab', { hasText: 'Verlauf' }).click().catch(() => {})
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, '32-mission-vorgaenge.png') })
await page.locator('.rail-nav .rail-tab', { hasText: 'Forum' }).click().catch(() => {})
await page.waitForTimeout(1500)
await page.screenshot({ path: path.join(OUT, '33-mission-forum.png') })
res.forumText = (await page.evaluate(() => document.body.innerText)).slice(0, 3000)
writeFileSync(path.join(OUT, 'round4.json'), JSON.stringify(res, null, 2))
console.log(JSON.stringify({
  missionId: id, missionPost: res.missionPost, sessionId,
  timeline: res.timeline.slice(-12),
  final: res.final && {
    state: res.final.state, stage: res.final.stage, acceptance: (res.final.acceptance || '').slice(0, 400),
    stages: (res.final.stages || []).map((s) => s.stage + ':' + s.state),
    jobs: (res.final.jobs || []).map((j) => ({ role: j.role, state: j.state, error: (j.error || '').slice(0, 100) })),
  },
}, null, 1))
await browser.close()
