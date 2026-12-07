// Messharness fuer die Testkette. Kein Test, kein Gate: nur Wanduhrzeit je
// Suite. Die Liste wird aus factory/test/verify.mjs gelesen, damit dieses
// Skript keine zweite Wahrheit ueber die Kette pflegt.
//
// Aufruf: node docs/audits/testkette/timing-harness.mjs [--budget-ms 480000]
// Ergebnis: docs/audits/testkette/timing.json (nach jeder Suite aktualisiert)
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..', '..', '..')
const testDir = path.join(root, 'factory', 'test')
const verifySource = readFileSync(path.join(testDir, 'verify.mjs'), 'utf8')
const outFile = path.join(here, 'timing.json')

const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : Number(process.argv[index + 1])
}
const budgetMs = arg('budget-ms', 480000)
const extraMode = process.argv.includes('--extra')

// Suiten, die NICHT in verify.mjs stehen, aber ueber npm-Skripte erreichbar
// sind. Getrennt ausgewiesen: sie gehoeren nicht zur Pflichtkette, kosten aber
// Arbeitszeit, wenn jemand sie faehrt.
const EXTRA_UNITS = [
  'routing-policy.mjs', 'routing-matrix.mjs', 'routing-db.mjs', 'routing-live.mjs',
  'hierarchy.mjs', 'sessions.mjs', 'capabilities.mjs', 'docs-architektur.mjs',
  'prompt-plan.mjs', 'rotation-429.mjs',
].map((script) => ({
  name: script.replace(/\.mjs$/, ''),
  script,
  timeout: 90000,
  kind: 'ausserhalb-verify',
}))

// 1. Einzelaufrufe aus verify.mjs: run('<name>', '<script>', env, <timeout>)
const units = []
const seen = new Set()
for (const match of extraMode ? [] : verifySource.matchAll(
  /run\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*[^,]+,\s*(\d+)\s*\)/g,
)) {
  const [, name, script, timeout] = match
  // Dockerfaelle haben hier keinen Platz: eigener Befehl, eigener Beweis.
  if (name.includes('docker')) continue
  if (seen.has(name)) continue
  seen.add(name)
  units.push({ name, script, timeout: Number(timeout), kind: 'verify' })
}

// 2. Rotationsfaelle: ein Aufruf, neun Faelle, je eigener Index.
const rotationMatch = extraMode ? null : verifySource.match(/const ROTATION_CASES = \[([\s\S]*?)\]/)
const rotationCases = rotationMatch
  ? [...rotationMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1])
  : []
rotationCases.forEach((caseId, index) => {
  units.push({
    name: `rotation:${caseId}`,
    script: 'rotation.mjs',
    timeout: 180000,
    kind: 'rotation',
    env: { FACTORY_TEST_CASE: String(index), FACTORY_TEST_CASE_ID: '' },
  })
})

// 3. Selbsttests (SELF_EXPECTED steht nicht in run()-Zeilen).
const selfMatch = extraMode ? null : verifySource.match(/const SELF_EXPECTED = \{([\s\S]*?)\}/)
if (selfMatch) {
  for (const match of selfMatch[1].matchAll(/'([^']+)'\s*:\s*(\d+)/g)) {
    const name = match[1]
    if (seen.has(name)) continue
    seen.add(name)
    units.push({ name, script: `${name}.mjs`, timeout: 300000, kind: 'self' })
  }
}

// Umgebungsproben: gleiche Logik wie verify.mjs, nur fuer die Einordnung
// "Umgebungsluecke" statt "Testfehler".
const external = {
  gh: spawnSync('gh', ['--version'], { encoding: 'utf8' }).status === 0,
  chromium: spawnSync(process.execPath, ['--input-type=module', '-e',
    "import { chromium } from '@playwright/test';import fs from 'node:fs';process.exit(fs.existsSync(chromium.executablePath()) ? 0 : 1)"],
  { encoding: 'utf8', timeout: 30000 }).status === 0,
}

mkdirSync(here, { recursive: true })
if (extraMode) units.push(...EXTRA_UNITS)
const existing = extraMode
  ? JSON.parse(readFileSync(outFile, 'utf8'))
  : { units: [], notMeasured: [] }
const result = {
  startedAt: existing.startedAt || new Date().toISOString(),
  budgetMs,
  external,
  units: [...existing.units],
  notMeasured: [...existing.notMeasured],
  extraRunAt: extraMode ? new Date().toISOString() : existing.extraRunAt,
}
const started = performance.now()
const save = () => writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`)

for (const unit of units) {
  const elapsed = performance.now() - started
  if (elapsed > budgetMs) {
    result.notMeasured.push({ name: unit.name, reason: 'Budget erschoepft' })
    continue
  }
  const env = { ...process.env, ...(unit.env || {}) }
  if (unit.env && 'FACTORY_TEST_CASE_ID' in unit.env && !unit.env.FACTORY_TEST_CASE_ID) {
    delete env.FACTORY_TEST_CASE_ID
  }
  const t0 = performance.now()
  const child = spawnSync(process.execPath, [path.join(testDir, unit.script)], {
    cwd: root,
    encoding: 'utf8',
    env,
    timeout: unit.timeout,
  })
  const ms = Math.round(performance.now() - t0)
  const stdout = child.stdout || ''
  const pass = (stdout.match(/^PASS {2}/gm) || []).length
  const fail = (stdout.match(/^FAIL {2}/gm) || []).length
  const timedOut = child.error?.code === 'ETIMEDOUT' || child.signal === 'SIGTERM'
  let status = 'pass'
  if (timedOut) status = 'timeout'
  else if (child.status !== 0) status = 'fail'
  const gapFor = (unit.name === 'release' && !external.gh)
    || (unit.name === 'release-api' && !external.chromium)
  if (status !== 'pass' && gapFor) status = 'env_gap'
  result.units.push({
    name: unit.name,
    script: unit.script,
    kind: unit.kind,
    timeoutMs: unit.timeout,
    ms,
    status,
    exitCode: child.status,
    signal: child.signal || null,
    pass,
    fail,
  })
  save()
  console.log(`${String(ms).padStart(7)} ms  ${status.padEnd(8)} ${unit.name}  PASS=${pass} FAIL=${fail}`)
}

result.finishedAt = new Date().toISOString()
result.totalMs = result.units
  .filter((u) => u.kind !== 'ausserhalb-verify')
  .reduce((sum, u) => sum + u.ms, 0)
result.extraMeasuredMs = extraMode
  ? result.units.filter((u) => u.kind === 'ausserhalb-verify').reduce((s, u) => s + u.ms, 0)
  : result.extraMeasuredMs
save()
const measured = result.units.filter((u) => u.status !== 'timeout')
console.log(`\nSUM ${result.totalMs} ms ueber ${measured.length} Einheiten, ${result.notMeasured.length} nicht gemessen`)
