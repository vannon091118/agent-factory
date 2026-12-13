// Rendert die RAND-Platte. Kein generatives Bild: Typografie, Raster und
// Farbe kommen aus den Tokens des Leitstands (factory/ui), gesetzt als HTML
// und in Chromium als PNG/PDF ausgegeben.
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = 'artifacts/kapitel6'
const font = (name) => readFileSync(`factory/ui/${name}.woff2`).toString('base64')
const cinzel = font('cinzel')
const jakarta = font('plus-jakarta-sans')
const mono = font('jetbrains-mono')

const weights = [8, 12, 9, 15, 10, 10, 8, 10, 7, 11]
const bars = weights.map((weight) => `
  <div class="bar" style="height:${weight * 72}px"></div>`).join('')
const labels = weights.map((weight, index) => `
  <div class="lab"><span>V${index + 1}</span><b>${String(weight).padStart(2, '0')}</b></div>`).join('')
const legend = (start) => weights
  .slice(start, start + 5)
  .map((weight, index) => `<span>V${start + index + 1} · ${String(weight).padStart(2, '0')}</span>`)
  .join('')

const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><style>
  @font-face { font-family: Cinzel; font-weight: 600 700; src: url(data:font/woff2;base64,${cinzel}) format("woff2"); }
  @font-face { font-family: "Plus Jakarta Sans"; font-weight: 400 700; src: url(data:font/woff2;base64,${jakarta}) format("woff2"); }
  @font-face { font-family: "JetBrains Mono"; font-weight: 400 500; src: url(data:font/woff2;base64,${mono}) format("woff2"); }

  :root {
    --void: #0d0805; --paper: #f6f0e7; --muted: #d2c5b4; --dim: #b4a593;
    --faint: #968776; --signal: #dcff4a; --warn: #ffbe55;
    --hair: rgba(246, 232, 210, 0.16); --hair2: rgba(246, 232, 210, 0.08);
    --mono: "JetBrains Mono", monospace; --display: Cinzel, Georgia, serif;
    --sans: "Plus Jakarta Sans", system-ui, sans-serif;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1600px; height: 2263px; overflow: hidden; }
  body { position: relative; background: var(--void); color: var(--paper); font-family: var(--mono); }
  .plate {
    position: absolute; inset: 0;
    background:
      radial-gradient(900px 620px at 12% -6%, rgba(255, 178, 108, 0.13), transparent 62%),
      radial-gradient(720px 520px at 94% 4%, rgba(220, 255, 74, 0.05), transparent 58%),
      linear-gradient(180deg, #1a100a 0%, #0f0906 56%, #0a0604 100%);
  }
  .frame { position: absolute; inset: 64px; border: 1px solid rgba(246, 232, 210, 0.20); }
  .vignette { position: absolute; inset: 0; box-shadow: inset 0 0 260px 90px rgba(0, 0, 0, 0.55); }
  .grain {
    position: absolute; inset: 0; opacity: 0.055;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2'/><feColorMatrix type='saturate' values='0'/></filter><rect width='260' height='260' filter='url(%23n)' opacity='0.6'/></svg>");
  }

  header {
    position: absolute; left: 110px; right: 110px; top: 96px;
    display: flex; justify-content: space-between;
    font: 9px/1 var(--mono); letter-spacing: 0.22em; text-transform: uppercase; color: var(--faint);
  }
  .rule-top { position: absolute; left: 110px; right: 110px; top: 132px; height: 1px; background: rgba(246, 232, 210, 0.22); }

  .axis { position: absolute; left: 110px; top: 330px; width: 54px; height: 1250px; }
  .tick { position: absolute; left: 0; right: 8px; height: 1px; background: rgba(246, 232, 210, 0.22); }
  .tick span { position: absolute; right: 0; top: -13px; font: 9px/1 var(--mono); color: var(--dim); letter-spacing: 0.08em; }

  .field {
    position: absolute; left: 180px; right: 110px; top: 330px; height: 1250px;
    display: grid; grid-template-columns: repeat(10, 1fr); gap: 13px; align-items: end;
    border-bottom: 1px solid rgba(246, 232, 210, 0.55);
  }
  .bar {
    position: relative; width: 100%;
    background:
      repeating-linear-gradient(to top, rgba(246, 240, 231, 0.58) 0 1px, transparent 1px 12px),
      rgba(246, 240, 231, 0.018);
    border-left: 1px solid rgba(246, 232, 210, 0.05);
    border-right: 1px solid rgba(246, 232, 210, 0.05);
  }
  .bar::before { content: ""; position: absolute; left: -1px; right: -1px; top: -1px; height: 1px; background: var(--paper); }

  .labels {
    position: absolute; left: 180px; right: 110px; top: 1592px;
    display: grid; grid-template-columns: repeat(10, 1fr); gap: 13px;
  }
  .lab { display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .lab span { font: 9px/1 var(--mono); letter-spacing: 0.14em; color: var(--faint); }
  .lab b { font: 500 11px/1 var(--mono); letter-spacing: 0.06em; color: var(--muted); }

  .escape-v { position: absolute; left: 1430px; top: 250px; width: 2px; height: 540px; background: var(--signal); }
  .escape-h { position: absolute; left: 1430px; top: 250px; width: 60px; height: 2px; background: var(--signal); }
  .dot { position: absolute; left: 1487px; top: 247px; width: 7px; height: 7px; background: var(--signal); }
  .edge { position: absolute; right: 110px; top: 214px; width: 62px; text-align: right; font: 8px/1 var(--mono); letter-spacing: 0.16em; color: var(--signal); }

  .kicker { position: absolute; left: 110px; top: 1650px; font: 10px/1 var(--mono); letter-spacing: 0.28em; text-transform: uppercase; color: var(--faint); }
  .title { position: absolute; left: 104px; top: 1666px; font: 600 300px/0.9 var(--display); letter-spacing: 0.06em; color: var(--paper); white-space: nowrap; }
  .thesis { position: absolute; left: 110px; top: 2000px; font: 12px/1.4 var(--mono); letter-spacing: 0.18em; text-transform: uppercase; color: var(--muted); }

  .legend { position: absolute; right: 110px; top: 1666px; width: 340px; }
  .legend-head { display: flex; justify-content: space-between; padding-bottom: 9px; border-bottom: 1px solid var(--hair); font: 8.5px/1 var(--mono); letter-spacing: 0.18em; color: var(--dim); }
  .legend-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 28px; padding-top: 12px; font: 9.5px/22px var(--mono); letter-spacing: 0.08em; color: var(--dim); }
  .legend-cols div:last-child { border-left: 1px solid var(--hair2); padding-left: 22px; }
  .legend-cols span { display: block; }

  footer { position: absolute; left: 110px; right: 110px; bottom: 96px; display: flex; justify-content: space-between; font: 9px/1 var(--mono); letter-spacing: 0.2em; color: var(--faint); text-transform: uppercase; }
</style></head>
<body>
  <div class="plate"></div>
  <div class="vignette"></div>
  <div class="grain"></div>
  <div class="frame"></div>

  <header><span>FACTORY · PLATTE 06</span><span>MESSUNG · 09 · 12 · 2026</span></header>
  <div class="rule-top"></div>

  <div class="axis">
    <div class="tick" style="bottom: 1080px"><span>15</span></div>
    <div class="tick" style="bottom: 720px"><span>10</span></div>
    <div class="tick" style="bottom: 360px"><span>05</span></div>
  </div>

  <div class="field">${bars}</div>
  <div class="labels">${labels}</div>

  <div class="escape-v"></div>
  <div class="escape-h"></div>
  <div class="dot"></div>
  <div class="edge">UNGEMESSEN</div>

  <div class="kicker">Kapitel 06 · Die Messung</div>
  <div class="title">RAND</div>
  <div class="thesis">Ein System ist so ehrlich wie sein Rand.</div>

  <div class="legend">
    <div class="legend-head"><span>Vektor · Gewicht</span><span>Σ 100</span></div>
    <div class="legend-cols"><div>${legend(0)}</div><div>${legend(5)}</div></div>
  </div>

  <footer><span>Sieben Auftritte</span><span>Zehn Vektoren</span></footer>
</body></html>`

writeFileSync(`${OUT}/poster.html`, html)

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1600, height: 2263 }, deviceScaleFactor: 2 })
await page.setContent(html, { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(350)

const boxes = await page.evaluate(() => {
  const rect = (selector) => {
    const node = document.querySelector(selector)
    if (!node) return null
    const box = node.getBoundingClientRect()
    return { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height), right: Math.round(box.right), bottom: Math.round(box.bottom) }
  }
  return {
    title: rect('.title'), legend: rect('.legend'), thesis: rect('.thesis'),
    escape: rect('.escape-v'), labels: rect('.labels'), footer: rect('footer'),
    titleFont: getComputedStyle(document.querySelector('.title')).fontFamily,
  }
})
console.log(JSON.stringify(boxes, null, 2))

const overlaps = (a, b) => a && b && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom
const pairs = [
  ['title', boxes.title, 'legend', boxes.legend],
  ['title', boxes.title, 'thesis', boxes.thesis],
  ['legend', boxes.legend, 'thesis', boxes.thesis],
  ['title', boxes.title, 'footer', boxes.footer],
]
for (const [nameA, a, nameB, b] of pairs) {
  if (overlaps(a, b)) console.log(`OVERLAP ${nameA} / ${nameB}`)
}

await page.screenshot({ path: `${OUT}/RAND.png` })
await page.pdf({ path: `${OUT}/RAND.pdf`, width: '1600px', height: '2263px', printBackground: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } })
await browser.close()
console.log('WROTE RAND.png, RAND.pdf, poster.html')
