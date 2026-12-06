// Kanonische Patch-Schnittstelle. Jeder Patch importiert nur diese drei Helfer.
// Ein Patch ist ein Node-Prozess: node patches/Patch-00N-....mjs [repo-root]
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'

export function findRoot(start) {
  let dir = resolve(start)
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, 'factory/lib/orchestrator.mjs'))) return dir
    const parent = resolve(dir, '..')
    if (parent === dir) break
    dir = parent
  }
  return null
}

export function swap(path, from, to, label) {
  if (!existsSync(path)) throw new Error('Datei fehlt: ' + path)
  const src = readFileSync(path, 'utf8')
  if (src.includes(to)) {
    console.log('  bereits: ' + label)
    return false
  }
  if (!src.includes(from)) throw new Error('Anker nicht gefunden (' + label + ') in ' + path)
  writeFileSync(path, src.replace(from, to))
  console.log('  gesetzt: ' + label)
  return true
}

export function requireRoot(argvPath) {
  const root = findRoot(argvPath || process.cwd())
  if (!root) {
    console.error('Kein agent-factory-Root (factory/lib/orchestrator.mjs). Cwd oder Pfad angeben.')
    process.exit(1)
  }
  return root
}
