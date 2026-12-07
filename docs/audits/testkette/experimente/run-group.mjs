// Messharness fuer die Testkette. Startet eine feste Suite-Gruppe entweder
// seriell oder gleichzeitig, schreibt je Suite ein Rohlog und misst die
// Wandzeit. Kein Teil des Produkts, nur Beweismittel unter docs/audits.
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..', '..', '..')

const GROUPS = {
  isolated: ['hooks.mjs', 'domain.mjs', 'weights.mjs', 'job-ledger.mjs', 'contract-gate.mjs', 'patches.mjs'],
  daemon: ['routing-metrics.mjs', 'rpm-window.mjs', 'job-input.mjs', 'auth-routes.mjs'],
  heavy: ['e2e.mjs', 'model-pool.mjs', 'model-pool-ui.mjs', 'session-api.mjs', 'mission.mjs', 'idle-channel.mjs'],
  ports: ['delegation-loop.mjs', 'release-api.mjs'],
}

const args = process.argv.slice(2)
const get = (name, fallback) => {
  const hit = args.find((entry) => entry.startsWith(`--${name}=`))
  return hit ? hit.slice(name.length + 3) : fallback
}
const groupName = get('group', 'isolated')
const mode = get('mode', 'serial')
const tag = get('tag', String(Date.now()))
const timeout = Number(get('timeout', '300000'))
const suites = GROUPS[groupName]
if (!suites) throw new Error(`unbekannte Gruppe: ${groupName}`)

mkdirSync(HERE, { recursive: true })

function runSuite(script) {
  return new Promise((resolve) => {
    const started = Date.now()
    const child = spawn(process.execPath, [path.join(ROOT, 'factory', 'test', script)], {
      cwd: ROOT,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let err = ''
    const timer = setTimeout(() => child.kill('SIGKILL'), timeout)
    child.stdout.on('data', (chunk) => { out += chunk })
    child.stderr.on('data', (chunk) => { err += chunk })
    child.on('close', (code, signal) => {
      clearTimeout(timer)
      writeFileSync(path.join(HERE, `log-${groupName}-${mode}-${tag}-${script}.log`), out + err)
      resolve({
        suite: script,
        ms: Date.now() - started,
        code,
        signal,
        pass: (out.match(/^PASS {2}/gm) || []).length,
        fail: (out.match(/^FAIL {2}/gm) || []).length,
      })
    })
  })
}

const started = Date.now()
const results = []
if (mode === 'serial') {
  for (const script of suites) results.push(await runSuite(script))
} else {
  results.push(...await Promise.all(suites.map((script) => runSuite(script))))
}
const wall = Date.now() - started
const report = { group: groupName, mode, tag, wall, results }
writeFileSync(path.join(HERE, `result-${groupName}-${mode}-${tag}.json`), `${JSON.stringify(report, null, 2)}\n`)
console.log(JSON.stringify(report, null, 2))
process.exitCode = results.every((entry) => entry.code === 0) ? 0 : 1
