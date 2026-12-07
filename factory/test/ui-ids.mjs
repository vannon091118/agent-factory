// Die klassische Shell hatte zwei Elemente mit id="workspace" (Main und
// Select). syncWorkspaces traf das Main und leerte es. Der Browser-Test fand
// das nur zufaellig; dieser Lauf verhindert die Klasse Fehler im Gate.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

for (const file of ['factory/ui/index.html', 'factory/ui/l4.html']) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8')
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1])
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index)
  ok(`ui_ids.unique.${path.basename(file)}`, duplicates.length === 0, [...new Set(duplicates)].join(', ') || `${ids.length} IDs`)
}

const classic = fs.readFileSync(path.join(ROOT, 'factory/ui/index.html'), 'utf8')
ok('ui_ids.classic_main_and_select',
  /<main id="workspace"/.test(classic) && /id="workspace-select"/.test(classic) &&
  !/id="workspace"[^>]*aria-label="Workspace"/.test(classic))
const chats = fs.readFileSync(path.join(ROOT, 'factory/ui/chats.js'), 'utf8')
ok('ui_ids.consumers_use_select', !/\$\('workspace'\)/.test(chats))

if (failed) {
  console.log(`UI-ID-Pruefungen rot: ${failed} FAIL`)
  process.exitCode = 1
} else {
  console.log('UI-ID-Pruefungen gruen')
}
