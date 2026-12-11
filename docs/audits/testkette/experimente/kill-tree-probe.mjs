// Beweisprobe fuer den Haertungs-Fix in `factory/test/verify.mjs`: eine Suite
// laeuft als Leiter einer eigenen Prozessgruppe (`detached`). Ein SIGKILL an
// die negative PID beendet damit auch ihre Daemons/Stubs, nicht nur das
// direkte Kind. Reines Experiment, kein Gate-Test.
import { spawn } from 'node:child_process'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const alive = (pid) => {
  try { process.kill(pid, 0); return true } catch { return false }
}

const child = spawn(process.execPath, ['-e', `
  const { spawn } = require('node:child_process')
  const grandchild = spawn('sleep', ['30'])
  console.log(JSON.stringify({ child: process.pid, grandchild: grandchild.pid }))
  setTimeout(() => process.exit(0), 30000)
`], { detached: true, stdio: ['ignore', 'pipe', 'ignore'] })

let buffer = ''
child.stdout.setEncoding('utf8')
child.stdout.on('data', (chunk) => { buffer += chunk })
const deadline = Date.now() + 5000
while (!buffer.includes('\n') && Date.now() < deadline) await sleep(25)

const line = buffer.split('\n')[0]
let pids = null
// Bestand: ein kaputter Wert faellt auf den Default; die Zeile bleibt lesbar statt den Aufruf zu reissen.
try { pids = JSON.parse(line) } catch {}
if (!pids || !pids.grandchild) {
  console.log('FAIL  kill_tree.pids — Kind/Enkel nicht gestartet:', JSON.stringify(buffer.slice(0, 200)))
  // Aufraeumen beim Beenden: der Prozess ist schon beendet oder nicht startbar.
  try { process.kill(-child.pid, 'SIGKILL') } catch {}
  process.exit(1)
}

const before = alive(pids.grandchild)
process.kill(-child.pid, 'SIGKILL')
await new Promise((resolve) => {
  if (child.exitCode !== null || child.signalCode !== null) return resolve()
  child.once('close', resolve)
  setTimeout(resolve, 2000)
})
await sleep(300)
const after = alive(pids.grandchild)

console.log(`${before ? 'PASS' : 'FAIL'}  kill_tree.grandchild_alive_before — pid ${pids.grandchild}`)
console.log(`${!after ? 'PASS' : 'FAIL'}  kill_tree.grandchild_dead_after_group_kill — pid ${pids.grandchild}`)
console.log(`      Gruppe ${pids.child} -> Enkel ${before ? 'lebte' : 'war tot'}, danach ${after ? 'lebt noch' : 'tot'}`)
// Aufraeumen beim Beenden: der Prozess ist schon beendet oder nicht startbar.
try { if (after) process.kill(pids.grandchild, 'SIGKILL') } catch {}
process.exit(before && !after ? 0 : 1)
