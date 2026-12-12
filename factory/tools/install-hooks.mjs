// Setzt `core.hooksPath` auf `.githooks`, damit das Pre-Push-Gate im Klon aktiv
// ist. Laeuft als `postinstall`; ausserhalb eines Git-Baums ist das ein No-op.
// Kein Gate und kein Test: der Hook selbst ist die Pruefung, dieser Lauf macht
// ihn nur erreichbar.
import { spawnSync } from 'node:child_process'

const git = (args) => spawnSync('git', args, { encoding: 'utf8' })
const inside = git(['rev-parse', '--is-inside-work-tree'])
if (inside.status !== 0 || inside.stdout.trim() !== 'true') process.exit(0)

const current = git(['config', '--get', 'core.hooksPath'])
if (current.status === 0 && current.stdout.trim() === '.githooks') {
  console.log('[install-hooks] aktiv: core.hooksPath = .githooks')
  process.exit(0)
}
const set = git(['config', 'core.hooksPath', '.githooks'])
if (set.status === 0) console.log('[install-hooks] gesetzt: core.hooksPath = .githooks')
else console.log(`[install-hooks] nicht gesetzt: ${String(set.stderr || '').trim()} — \`npm run hooks:install\` manuell ausfuehren.`)
// Ein Installationsfehler darf `npm ci` nicht abbrechen; verify meldet ihn.
process.exit(0)
