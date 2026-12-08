// UI-Struktur: ein Einstieg, ein PNG-Manifest, eine Registry, keine Altlast.
//
// Der Lauf ersetzt die frueheren ID-Pruefungen des klassischen Leitstands: die
// Datei, die sie prueften, existiert nicht mehr. Geprueft wird hier, was die
// neue Struktur traegt — dass jede Buehnendatei im Baum liegt, dass das
// Manifest keine toten Pfade kennt, dass die Registry doppelte Slots ablehnt
// und dass die Shell ihre Panels wirklich aus der Registry nimmt.
import fs from 'node:fs'
import path from 'node:path'
import { register } from 'node:module'
import { fileURLToPath } from 'node:url'

register(new URL('./ui-app-loader.mjs', import.meta.url))

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const UI_DIR = path.join(ROOT, 'factory', 'ui')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const exists = (rel) => fs.existsSync(path.join(ROOT, rel))

let failed = 0
let checks = 0
const ok = (name, condition, detail = '') => {
  checks += 1
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

// --- 1. Kein Legacy-Einstieg mehr ----------------------------------------
const LEGACY = [
  'factory/ui/index.html', 'factory/ui/app.js', 'factory/ui/panels.js',
  'factory/ui/boot.js', 'factory/ui/theme.css', 'factory/ui/studio.js',
  'factory/ui/webgl-room.js', 'factory/ui/bridges.js', 'factory/ui/buehne.js',
  'factory/ui/scene.js', 'factory/ui/graph.js', 'factory/ui/graph-scene.js',
  'factory/ui/canvas-edges.js', 'factory/ui/projection.js',
  'factory/ui/performance.js', 'factory/ui/drawer.js', 'factory/ui/chats.js',
  'factory/ui/jobtable.js', 'factory/ui/jobform.js', 'factory/ui/team.js',
  'factory/ui/history.js', 'factory/ui/release.js', 'factory/ui/ambient.js',
]
const stillThere = LEGACY.filter(exists)
ok('ui.legacy_removed', stillThere.length === 0, stillThere.length ? stillThere.join(', ') : `${LEGACY.length} Dateien entfernt`)

// Jedes verbliebene UI-Modul muss ohne die geloeschten Module auskommen.
// Drei Pfade sind absichtlich keine Dateien, sondern Alias-Routen des Daemons
// (/ui/domain.js, /ui/release-domain.js, /ui/weights.js liefern Servermodule).
const ALIASES = new Set(['domain', 'release-domain', 'weights'])
const uiModules = fs.readdirSync(UI_DIR).filter((name) => name.endsWith('.js'))
const danglingImports = []
for (const name of uiModules) {
  const source = read('factory/ui/' + name)
  for (const match of source.matchAll(/from '\/ui\/([a-z0-9-]+)\.js'/g)) {
    if (ALIASES.has(match[1])) continue
    if (!exists('factory/ui/' + match[1] + '.js')) danglingImports.push(`${name} -> ${match[1]}.js`)
  }
}
ok('ui.no_dangling_ui_imports', danglingImports.length === 0, danglingImports.join(', ') || `${uiModules.length} Module geprueft`)

// --- 2. Ein HTML-Einstieg, eine Stylesheet-Kette -------------------------
const htmlFiles = fs.readdirSync(UI_DIR).filter((name) => name.endsWith('.html'))
ok('ui.single_html_entry', htmlFiles.length === 1 && htmlFiles[0] === 'l4.html', htmlFiles.join(', '))
const html = read('factory/ui/l4.html')
ok('ui.html_links_fonts_and_theme',
  /<link[^>]+href="\/ui\/fonts\.css"/.test(html) && /<link[^>]+href="\/ui\/theme-l4\.css"/.test(html) && /\/ui\/l4-boot\.js/.test(html),
  'fonts.css + theme-l4.css + l4-boot.js')
const themeL4 = read('factory/ui/theme-l4.css')
ok('ui.theme_chain',
  themeL4.startsWith('@import url("/ui/theme-base.css");') && themeL4.includes('@import url("/ui/stage-room.css");'),
  'theme-base + stage-room')

// --- 3. Das PNG-Manifest ist die einzige Pfadwahrheit -------------------
const assets = await import('../web/ui/assets.js')
const stagePaths = assets.stageAssetPaths()
const missingAssets = stagePaths.filter((url) => !fs.existsSync(path.join(UI_DIR, url.replace('/ui/', ''))))
ok('ui.stage_assets_present', missingAssets.length === 0,
  missingAssets.length ? missingAssets.join(', ') : `${stagePaths.length} Dateien`)
ok('ui.stage_assets_complete',
  assets.SITUATIONS.length === 6 && assets.STAGE_PROPS.length === 5 &&
  assets.CORE_STATE_AGENTS.length === 5 && assets.STAGE_STATES.length === 6 &&
  stagePaths.length === 6 + 6 + 5 + 30 + assets.guildAssetPaths().length,
  `${assets.SITUATIONS.length} Situationen · ${assets.STAGE_PROPS.length} Requisiten · ${stagePaths.length} Pfade`)

// Die Buehnenfassung existiert fuer jede Situation und ist breiter als hoch.
const brokenRooms = assets.SITUATIONS.filter((id) => {
  const file = path.join(UI_DIR, `room-${id}-stage.png`)
  if (!fs.existsSync(file)) return true
  const buffer = fs.readFileSync(file)
  return buffer.readUInt32BE(16) !== assets.STAGE_W || buffer.readUInt32BE(20) !== assets.STAGE_H
})
ok('ui.room_stage_size', brokenRooms.length === 0, brokenRooms.join(', ') || `${assets.STAGE_W}x${assets.STAGE_H}`)

// --- 4. Uhr und Fallback sind deterministisch ---------------------------
const at = (hour) => new Date(2026, 11, 8, hour, 30, 0)
const hourCases = [
  [2, 'deepnight'], [6, 'morning'], [12, 'midday'], [18, 'dusk'], [22, 'night'],
]
const wrongHour = hourCases.filter(([hour, expected]) => assets.situationFor(at(hour), []) !== expected)
ok('ui.situation_follows_clock', wrongHour.length === 0,
  wrongHour.map(([hour, expected]) => `${hour}h!==${expected}`).join(', ') || '5 Uhrzeiten')
const noon = at(12).getTime()
const storm = assets.situationFor(at(12), [{ finishedAt: new Date(noon - 30_000).toISOString(), exit: 1 }])
const calm = assets.situationFor(at(12), [{ finishedAt: new Date(noon - 600_000).toISOString(), exit: 1 }])
ok('ui.situation_storm_only_recent', storm === 'storm' && calm === 'midday', `${storm}/${calm}`)
ok('ui.situation_normalizes_unknown', assets.normalizeSituation('nope') === 'morning' && assets.roomSrc('nope').endsWith('room-morning-stage.png'), 'morning')

// --- 5. Registry-Vertrag ------------------------------------------------
const { createUiRegistry } = await import('../web/ui/registry.js')
const registry = createUiRegistry()
registry.add('rail', { id: 'b', label: 'B', mount: () => null, order: 20 })
registry.add('rail', { id: 'a', label: 'A', mount: () => null, order: 10 })
registry.add('rail', { id: 'group', label: 'G', group: true, subnav: true, order: 30 })
const ordered = registry.list('rail').map((entry) => entry.id).join(',')
ok('ui.registry_orders_by_order', ordered === 'a,b,group', ordered)
const duplicates = (() => { try { registry.add('rail', { id: 'a', mount: () => null }); return false } catch { return true } })()
ok('ui.registry_rejects_duplicate_id', duplicates, 'doppelte id wirft')
const unknownArea = (() => { try { registry.add('nope', { id: 'x', mount: () => null }); return false } catch { return true } })()
ok('ui.registry_rejects_unknown_area', unknownArea, 'fremder Bereich wirft')
const missingMount = (() => { try { registry.add('rail', { id: 'x' }); return false } catch { return true } })()
ok('ui.registry_requires_mount', missingMount, 'Panel ohne mount wirft')
const doubleTopbar = (() => {
  try { createUiRegistry().set('topbar', { id: 'a', mount: () => null }); return false } catch { return true }
})()
ok('ui.registry_single_slot', doubleTopbar === false, 'Topbar einmal setzbar')

// --- 6. Die Shell nimmt ihre Teile aus der Registry ---------------------
const app = read('factory/web/App.jsx')
ok('ui.shell_uses_registry',
  app.includes("from './ui/panels.jsx'") && app.includes("ui.list('rail')") && app.includes("ui.list('stage')") && app.includes("ui.list('overlay')"),
  'App.jsx liest rail/stage/overlay aus der Registry')
ok('ui.shell_has_no_hardcoded_panels',
  !app.includes('OrchestratorChatPanel') && !app.includes('SmartRouterGraph') && !app.includes('WorkspaceSidebar'),
  'keine Panel-Importe in der Shell')
const panels = read('factory/web/ui/panels.jsx')
const railIds = [...panels.matchAll(/ui\.add\('rail',\s*\{\s*id: '([a-z-]+)'/g)].map((match) => match[1])
const monitorIds = [...panels.matchAll(/ui\.add\('monitor',\s*\{\s*id: '([a-z-]+)'/g)].map((match) => match[1])
ok('ui.registry_covers_store_tabs',
  ['chat', 'mission', 'monitor'].every((id) => railIds.includes(id)) &&
  ['ledger', 'trace', 'routes', 'sessions'].every((id) => monitorIds.includes(id)),
  `rail=${railIds.join(',')} · monitor=${monitorIds.join(',')}`)
const stages = [...panels.matchAll(/ui\.add\('stage',\s*\{\s*id: '([a-z-]+)'/g)].map((match) => match[1])
ok('ui.registry_covers_stage_views', ['swarm', 'router'].every((id) => stages.includes(id)), stages.join(','))
const stageIsland = read('factory/web/StageIsland.jsx')
ok('ui.stage_host_is_generic',
  stageIsland.includes('active.mount({ store, stageBridge })') && !stageIsland.includes('renderGraph'),
  'StageIsland mountet den Registry-Eintrag')

// --- 7. Die Buehne ist PNG-first ---------------------------------------
const swarm = read('factory/web/ui/stage/SwarmStage.jsx')
const room = read('factory/web/ui/stage/RoomStage.jsx')
ok('ui.stage_renders_room_png',
  room.includes('roomSrc(current)') && room.includes("className=\"pn-room-props\"") && room.includes('pn-room-wipe'),
  'Raum, Requisiten, Wipe')
ok('ui.stage_renders_faces',
  swarm.includes('identity(node.role, pool)') && swarm.includes('png-plate') === false && swarm.includes('pn-plate') && swarm.includes('stateCutForPool'),
  'Gesichter + Zustandsbild + Namensschild')
ok('ui.stage_has_no_second_renderer',
  !exists('factory/ui/studio.js') && !exists('factory/ui/webgl-room.js') && !swarm.includes('webgl') && !swarm.includes('renderGraph'),
  'kein Studio/WebGL-Pfad')

// --- 8. Portraits: jede Pool-ID hat Bild und Freisteller ----------------
const { POOL } = await import('../ui/cast.js')
const missingFaces = POOL.filter((id) => !exists(`factory/ui/agent-${id}.png`) || !exists(`factory/ui/agent-${id}-cut.png`))
ok('ui.portraits_complete', missingFaces.length === 0, missingFaces.join(', ') || `${POOL.length} IDs`)

if (failed) {
  console.log(`UI-Struktur rot: ${failed} von ${checks} FAIL`)
  process.exitCode = 1
} else {
  console.log(`UI-Struktur gruen (${checks} Pruefungen)`)
}
