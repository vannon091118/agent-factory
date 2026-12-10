// Phase-1-Beleg: echte Ansicht aus dem Daemon, gleiche Viewports und Scroll-
// staende fuer Vorher/Nachher. Aus dem Repo-Wurzelverzeichnis starten; der
// Daemon muss auf 127.0.0.1:7823 laufen (siehe 04-phase-1-optik.md).
// Phase-1-Beleg: echte Ansicht aus dem Daemon, gleiche Viewports und Scroll-
// staende fuer Vorher/Nachher. Kein Screenshot aus dem Kopf.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const req = createRequire(path.resolve('package.json'))
const { chromium } = req('@playwright/test')

const BASE = 'http://127.0.0.1:7823'
const phase = process.argv[2] || 'vorher'
const bundle = process.argv[3] || ''
const out = path.resolve('docs/audits/ui/phase-1-optik', phase)
fs.mkdirSync(out, { recursive: true })

const SELECTORS = [
  '.thread h3', '.thread-author', '.thread .who .meta', '.thread-tag', '.thread-foot',
  '.thread-latest-comment .txt', '.board-search', '.phead .hint', '.rail-tab',
  '.monitor-subtab', '.board-status-label', '.board-role-pill', '.ping',
]

async function measure(page) {
  return page.evaluate((selectors) => {
    const clipped = []
    for (const sel of selectors) {
      document.querySelectorAll(sel).forEach((el, i) => {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) return
        const row = {
          sel, i,
          text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 90),
          box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
          client: [el.clientWidth, el.clientHeight],
          scroll: [el.scrollWidth, el.scrollHeight],
        }
        if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) clipped.push(row)
      })
    }
    const overlaps = []
    const pairs = [['.thread .who', '*'], ['.thread-foot', '*'], ['.board-toolbar', '*'], ['.rail-nav', '*'], ['.phead', '*']]
    for (const [container, child] of pairs) {
      document.querySelectorAll(container).forEach((box, i) => {
        const kids = [...box.querySelectorAll(':scope > ' + child)].filter((k) => {
          const r = k.getBoundingClientRect()
          return r.width > 0 && r.height > 0
        })
        for (let a = 0; a < kids.length; a += 1) {
          for (let b = a + 1; b < kids.length; b += 1) {
            const A = kids[a].getBoundingClientRect()
            const B = kids[b].getBoundingClientRect()
            const dx = Math.min(A.right, B.right) - Math.max(A.left, B.left)
            const dy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top)
            if (dx > 1 && dy > 1) {
              overlaps.push({
                container, i,
                a: (kids[a].textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
                b: (kids[b].textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
                dx: Math.round(dx), dy: Math.round(dy),
              })
            }
          }
        }
      })
    }
    const threads = [...document.querySelectorAll('.thread:not(.is-empty)')]
    return {
      viewport: [innerWidth, innerHeight],
      docWidth: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
      bodyOverflow: getComputedStyle(document.body).overflowY,
      clipped, overlaps,
      threadHeights: threads.map((el) => Math.round(el.getBoundingClientRect().height)),
      threadCount: threads.length,
      threadIds: threads.map((el) => el.getAttribute('data-thread')).filter(Boolean).slice(0, 3),
      virtual: {
        active: document.querySelector('#threads')?.dataset.virtualized || null,
        total: document.querySelector('#threads')?.dataset.totalItems || null,
        header: Math.round(document.querySelector('.board-status-wrap')?.getBoundingClientRect().height || 0),
        scrollTop: Math.round(document.querySelector('#threads')?.scrollTop || 0),
      },
      room: document.querySelector('.pn-room')?.dataset.situation || null,
      roomState: document.querySelector('.pn-stage')?.dataset.roomState || null,
      stageBox: (() => {
        const r = document.querySelector('.pn-stage')?.getBoundingClientRect()
        return r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : null
      })(),
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      fonts: document.fonts.check('600 17px "Cinzel"'),
      depth: {
        dx: getComputedStyle(document.querySelector('.pn-stage')).getPropertyValue('--pn-dx').trim(),
        dy: getComputedStyle(document.querySelector('.pn-stage')).getPropertyValue('--pn-dy').trim(),
        room: getComputedStyle(document.querySelector('.pn-room-img')).transform,
        props: getComputedStyle(document.querySelector('.pn-room-props')).transform,
        wires: getComputedStyle(document.querySelector('.pn-wires')).transform,
      },
    }
  }, SELECTORS)
}

async function shot(page, name, log) {
  await page.waitForTimeout(420)
  await page.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' })
  log[name] = await measure(page)
}

async function openForum(page) {
  await page.getByRole('tab', { name: /^Forum/ }).click()
  await page.waitForSelector('#threads .thread', { timeout: 15000 })
  await page.waitForTimeout(500)
}

async function run(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  if (bundle) {
    await page.route('**/ui-dist/l4-app.js', (route) => route.fulfill({ path: bundle, contentType: 'text/javascript' }))
  }
  await page.goto(BASE + '/', { waitUntil: 'networkidle' })
  await page.waitForSelector('.pn-stage', { timeout: 20000 })
  await page.evaluate(() => document.fonts.ready).catch(() => {})
  await page.waitForTimeout(900)

  const tag = width === 900 ? '900' : '1440'
  const log = {}

  if (width === 1440) {
    await shot(page, 'leitstand-1440', log)

    const box = await page.locator('.pn-stage').boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(950)
    await shot(page, 'buehne-1440-mitte', log)
    await page.mouse.move(box.x + 26, box.y + 26)
    await page.waitForTimeout(950)
    await shot(page, 'buehne-1440-rand', log)
  }

  await openForum(page)
  await page.mouse.move(4, 4)
  await shot(page, `forum-${tag}-top`, log)

  if (width === 1440) {
    await page.locator('.thread:not(.is-empty)').nth(1).hover()
    await page.waitForTimeout(360)
    await shot(page, 'forum-1440-hover', log)
    await page.mouse.move(4, 4)
    await page.evaluate(() => { const el = document.querySelector('#threads'); if (el) el.scrollTop = 260 })
    await page.waitForTimeout(300)
    await shot(page, 'forum-1440-scrolled', log)
    await page.evaluate(() => { const el = document.querySelector('#threads'); if (el) el.scrollTop = 0 })

    await page.getByRole('tab', { name: /^Verlauf/ }).click()
    await page.waitForSelector('#jobs .row', { timeout: 15000 })
    await page.locator('.monitor-subtab', { hasText: 'Vorgänge' }).first().click()
    await page.waitForTimeout(400)
    await shot(page, 'verlauf-1440', log)

    // Tiefenbeleg bei voller Qualitaet: der Guard steht im Headless auf
    // "not" und schaltet die Ebenen aus. Ueber die Profilsteuerung wird
    // "full" gewaehlt, danach dieselbe Bewegung zweimal aufgenommen.
    await page.click('#perf-open')
    await page.waitForTimeout(500)
    await page.click('.perf-mode[data-mode="full"]')
    await page.waitForTimeout(700)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    const deep = await page.locator('.pn-stage').boundingBox()
    await page.mouse.move(deep.x + deep.width / 2, deep.y + deep.height / 2)
    await page.waitForTimeout(950)
    await shot(page, 'buehne-1440-mitte-voll', log)
    await page.mouse.move(deep.x + 26, deep.y + 26)
    await page.waitForTimeout(950)
    await shot(page, 'buehne-1440-rand-voll', log)

    // Gegenprobe: auf Stufe "not" muss dieselbe Bewegung 0 bleiben.
    await page.click('#perf-open')
    await page.waitForTimeout(500)
    await page.click('.perf-mode[data-mode="not"]')
    await page.waitForTimeout(700)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(500)
    await page.mouse.move(deep.x + deep.width / 2, deep.y + deep.height / 2)
    await page.waitForTimeout(400)
    await page.mouse.move(deep.x + 26, deep.y + 26)
    await page.waitForTimeout(950)
    extra.depthGuard = await page.evaluate(() => ({
      tier: document.documentElement.dataset.qualityTier,
      dx: getComputedStyle(document.querySelector('.pn-stage')).getPropertyValue('--pn-dx').trim(),
      dy: getComputedStyle(document.querySelector('.pn-stage')).getPropertyValue('--pn-dy').trim(),
      room: getComputedStyle(document.querySelector('.pn-room-img')).transform,
      props: getComputedStyle(document.querySelector('.pn-room-props')).transform,
    }))
  }

  await page.close()
  return log
}

const browser = await chromium.launch({ headless: true })
const result = {}
const extra = {}
try {
  result.wide = await run(1440, 900)
  result.narrow = await run(900, 844)
} finally {
  await browser.close()
}
fs.writeFileSync(path.join(out, 'messung.json'), JSON.stringify({ phase, base: BASE, bundle: bundle || null, at: new Date().toISOString(), extra, result }, null, 2))
console.log('geschrieben:', out)
for (const [key, value] of Object.entries(result)) {
  const shots = Object.keys(value)
  const clipped = shots.reduce((sum, name) => sum + value[name].clipped.length, 0)
  const overlaps = shots.reduce((sum, name) => sum + value[name].overlaps.length, 0)
  console.log(`${key}: ${shots.length} Bilder, ${clipped} Clips, ${overlaps} Overlaps`)
  for (const name of shots) console.log('  ', name, 'threads=' + value[name].threadCount, 'heights=' + JSON.stringify(value[name].threadHeights), 'room=' + value[name].room)
}
