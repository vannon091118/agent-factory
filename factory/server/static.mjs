// Statische Auslieferung des Leitstands. Getrennt vom REST-Router, weil hier
// nur Dateien mit Allowlist und Cache-Header rausgehen — kein JSON, kein Trace.
import { readFile } from 'node:fs/promises'
import {
  UI, UI_L4, UI_CSS, UI_JS, RELEASE_DOMAIN_JS, WEIGHTING_JS, SHARED_DOMAIN_JS,
} from './shared.mjs'

export async function serveStatic({ req, res, route }) {
  if (route === '/' || route === '/index.html' || route === '/klassik') {
    const html = await readFile(route === '/' ? UI_L4 : UI, 'utf8')
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(html)
    return true
  }

  if (route === '/ui.css') {
    res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile(UI_CSS, 'utf8'))
    return true
  }

  if (route === '/ui.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile(UI_JS, 'utf8'))
    return true
  }

  // Dieselbe reine Domaenenschicht wie im Server, ohne Kopie im Browser.
  if (route === '/ui/domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile(SHARED_DOMAIN_JS, 'utf8'))
    return true
  }

  if (route === '/ui/release-domain.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile(RELEASE_DOMAIN_JS, 'utf8'))
    return true
  }

  // Dieselbe reine Gewichtsdefinition wie im Server, ohne Kopie im Browser.
  if (route === '/ui/weights.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(await readFile(WEIGHTING_JS, 'utf8'))
    return true
  }

  // UI-Assets derselben Domaene: Module, Gesichter und spaeter Schriften.
  // Dieselbe Allowlist wie zuvor, jetzt auch fuer Bilder — kein Pfad, kein
  // Punkt im Namen, kein Ordner, also kein Ausbruch aus ./ui/.
  if (route.startsWith('/ui/')) {
    const name = route.slice('/ui/'.length)
    const asset = /^([a-z0-9-]+)\.(js|css|html|jpg|jpeg|png|webp|svg|woff2)$/.exec(name)
    if (asset) {
      const type = {
        js: 'text/javascript; charset=utf-8',
        css: 'text/css; charset=utf-8',
        html: 'text/html; charset=utf-8',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        svg: 'image/svg+xml',
        woff2: 'font/woff2',
      }[asset[2]]
      try {
        const source = asset[2] === 'js' || asset[2] === 'css' || asset[2] === 'html'
          ? await readFile(new URL(`../ui/${name}`, import.meta.url), 'utf8')
          : await readFile(new URL(`../ui/${name}`, import.meta.url))
        // Bilder sind unveraenderlich und teuer; Module, Styles und Seiten bleiben
        // no-store, damit ein UI-Fix nicht am Browser-Cache haengt.
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': ['js', 'css', 'html'].includes(asset[2]) ? 'no-store' : 'public, max-age=3600' })
        res.end(source)
        return true
      } catch {}
    }
  }

  // Auslieferung des gebauten React-L4-Bundles aus ui-dist/ unter strikter
  // Flat-Allowlist (kein Verzeichniswechsel, kein Punkt ausser Dateiendung).
  if (route.startsWith('/ui-dist/') && (req.method === 'GET' || req.method === 'HEAD')) {
    const name = route.slice('/ui-dist/'.length)
    const asset = /^(l4-[a-z0-9-]+)\.(js|css)$/.exec(name)
    if (asset) {
      const type = asset[2] === 'css' ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8'
      try {
        const source = await readFile(new URL(`../ui-dist/${name}`, import.meta.url), 'utf8')
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
        res.end(req.method === 'HEAD' ? undefined : source)
        return true
      } catch {}
    }
  }

  return false
}
