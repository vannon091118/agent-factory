#!/usr/bin/env node
// Patch-001 — Cozy-Runtime-Bindung
// Ausführen im agent-factory-Checkout:
//   node patches/Patch-001-cozy-runtime.mjs
// oder mit Pfad:
//   node Patch-001-cozy-runtime.mjs /pfad/zum/agent-factory
// Idempotent. Legt keine Secrets an. Macht keinen Commit.
//
// Ändert:
//   factory/lib/orchestrator.mjs  status.jobs += parentId, provider, replacesJobId
//                                  runningJobs/waitingJobs += parentId
//   factory/ui/characters.js       neu, Rolle -> stabile Identität
//   factory/ui/graph.js            Delegation aus parentId, Rollen-Glyph, fetched-Kante

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'

const MARK = 'patch-001-cozy-runtime'

function findRoot(start) {
  let dir = resolve(start)
  for (let i = 0; i < 6; i++) {
    if (existsSync(join(dir, 'factory/lib/orchestrator.mjs'))) return dir
    const parent = resolve(dir, '..')
    if (parent === dir) break
    dir = parent
  }
  return null
}

function mustRead(path) {
  if (!existsSync(path)) throw new Error('Datei fehlt: ' + path)
  return readFileSync(path, 'utf8')
}

function swap(path, from, to, label) {
  const src = mustRead(path)
  if (src.includes(to)) {
    console.log('  bereits: ' + label)
    return
  }
  if (!src.includes(from)) throw new Error('Anker nicht gefunden (' + label + ') in ' + path)
  writeFileSync(path, src.replace(from, to))
  console.log('  gesetzt: ' + label)
}

const CHARACTERS = `// ${MARK}
// Stabile Rollen-Identität. Nicht die Agenten-Instanz-ID.
const NAMED = {
  orchestrator: { name: 'Kuro', glyph: 'KR', hue: 78 },
  'department-manager': { name: 'Aoi', glyph: 'AO', hue: 204 },
}

function hashHue(role) {
  let h = 2166136261
  for (const c of String(role)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h >>> 0) % 360
}

export function identity(role) {
  const key = String(role || '')
  const known = NAMED[key]
  if (known) return { role: key, ...known }
  const compact = key.replace(/[^a-z0-9]/gi, '')
  const glyph = (compact.slice(0, 2) || '??').toUpperCase()
  return { role: key, name: key, glyph, hue: hashHue(key) }
}

export function glyphFor(role) {
  return identity(role).glyph
}
`

function main() {
  const arg = process.argv[2]
  const root = findRoot(arg || process.cwd())
  if (!root) {
    console.error('Kein agent-factory-Root (factory/lib/orchestrator.mjs). Cwd oder Pfad angeben.')
    process.exit(1)
  }
  console.log('Patch-001 auf ' + root)

  const orch = join(root, 'factory/lib/orchestrator.mjs')
  swap(
    orch,
    `const runningJobs = all(\`SELECT id, role, started_at FROM jobs WHERE state = 'running' ORDER BY started_at ASC\`)
    .map((row) => ({ id: row.id, role: row.role, startedAt: row.started_at }))
  const waitingJobs = all(\`SELECT id, role, started_at FROM jobs WHERE state = 'waiting' ORDER BY started_at ASC\`)
    .map((row) => ({ id: row.id, role: row.role, startedAt: row.started_at }))`,
    `const runningJobs = all(\`SELECT id, role, parent_id, started_at FROM jobs WHERE state = 'running' ORDER BY started_at ASC\`)
    .map((row) => ({ id: row.id, role: row.role, parentId: row.parent_id || null, startedAt: row.started_at }))
  const waitingJobs = all(\`SELECT id, role, parent_id, started_at FROM jobs WHERE state = 'waiting' ORDER BY started_at ASC\`)
    .map((row) => ({ id: row.id, role: row.role, parentId: row.parent_id || null, startedAt: row.started_at }))`,
    'runningJobs/waitingJobs.parentId',
  )
  swap(
    orch,
    `      id: j.id,
      role: j.role,
      sessionId: j.sessionId || null,`,
    `      id: j.id,
      role: j.role,
      parentId: j.parentId || null,
      provider: j.provider || null,
      replacesJobId: j.replacesJobId || null,
      sessionId: j.sessionId || null,`,
    'status.jobs parentId/provider/replacesJobId',
  )

  const characters = join(root, 'factory/ui/characters.js')
  if (!existsSync(characters) || !mustRead(characters).includes(MARK)) {
    writeFileSync(characters, CHARACTERS)
    console.log('  geschrieben: factory/ui/characters.js')
  } else {
    console.log('  bereits: factory/ui/characters.js')
  }

  const graph = join(root, 'factory/ui/graph.js')
  swap(
    graph,
    `import { $, esc } from '/ui/core.js'
import { fmtNum, hue } from '/ui/format.js'`,
    `import { $, esc } from '/ui/core.js'
import { fmtNum, hue } from '/ui/format.js'
import { glyphFor } from '/ui/characters.js'`,
    'graph import glyphFor',
  )
  swap(
    graph,
    `  const rank = { open: 3, seen: 2, done: 1 }`,
    `  const rank = { open: 4, fetched: 3, seen: 2, done: 1 }`,
    'receipt rank inkl. fetched',
  )
  swap(
    graph,
    `      const st = p.state === 'open' ? 'open' : p.state === 'seen' ? 'seen' : 'done'
      if ((rank[st] || 0) > (rank[pingState.get(p.role)] || 0)) pingState.set(p.role, st)`,
    `      const st = rank[p.state] ? p.state : 'done'
      if ((rank[st] || 0) > (rank[pingState.get(p.role)] || 0)) pingState.set(p.role, st)`,
    'pingState behält fetched',
  )
  swap(
    graph,
    `          const st = p.state === 'open' ? 'open' : p.state === 'seen' ? 'seen' : 'done'`,
    `          const st = rank[p.state] ? p.state : 'done'`,
    'kantenstatus behält fetched',
  )
  swap(
    graph,
    `    view.focusAgent, view.focusKey,`,
    `    view.focusAgent, view.focusKey,
    jobs.map((j) => [j.id, j.parentId || null, j.provider || null, j.state]),`,
    'graph-Signatur mit parentId',
  )
  swap(
    graph,
    `    const col = edge.state === 'open' ? 'var(--warn)' : edge.state === 'seen' ? 'var(--paper)' : 'var(--signal)'`,
    `    const col = edge.state === 'open' ? 'var(--warn)' : edge.state === 'fetched' ? '#9fd4ff' : edge.state === 'seen' ? 'var(--paper)' : 'var(--signal)'`,
    'fetched-Kantenfarbe',
  )
  swap(
    graph,
    `  nodes.forEach((agent) => {`,
    `  const roleOfJob = new Map(jobs.map((j) => [j.id, j.role]))
  const seenDeleg = new Set()
  for (const job of jobs) {
    if (!job.parentId) continue
    const parentRole = roleOfJob.get(job.parentId)
    if (!parentRole) continue
    const idA = nodeOfRole.get(parentRole)
    const idB = nodeOfRole.get(job.role)
    if (!idA || !idB || idA === idB) continue
    const dkey = parentRole + '>' + job.role
    if (seenDeleg.has(dkey)) continue
    seenDeleg.add(dkey)
    const y1 = yOf.get(idA)
    const y2 = yOf.get(idB)
    parts.push('<path class="edge flow" stroke-dasharray="5 4" style="--dur:1.8s;color:#c9b8ff;opacity:.9" stroke-width="1.35" d="M 328 ' + y1 + ' C 390 ' + y1 + ', 390 ' + y2 + ', 328 ' + y2 + '"><title>' + esc('Delegation ' + parentRole + ' → ' + job.role) + '</title></path>')
  }

  nodes.forEach((agent) => {`,
    'Delegationskanten aus parentId',
  )
  swap(
    graph,
    `esc(role.slice(0, 2).toUpperCase())`,
    `esc(glyphFor(role))`,
    'Rollen-Glyph statt der ersten zwei Buchstaben',
  )

  console.log('Patch-001 fertig.')
}

main()
