// Gemeinsamer Lebenszyklus fuer echte Daemon-Rotationsfaelle: freier Port,
// eigenes Datenverzeichnis, Log-Capture, Health-Polling und sicheres Beenden.
// Kein Mock des Servers; die Faelle sprechen weiterhin HTTP mit dem echten
// factory/server.mjs.
import net from 'node:net'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'

export function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

export async function startDaemon({ root, dataDir, name = 'daemon', env = {}, attempts = 80, port = null } = {}) {
  const daemonPort = port || await freePort()
  const dir = path.join(dataDir, name)
  mkdirSync(dir, { recursive: true })
  const child = spawn(process.execPath, [path.join(root, 'factory', 'server.mjs')], {
    cwd: root,
    env: {
      ...process.env,
      ...env,
      FACTORY_PORT: String(daemonPort),
      FACTORY_HOST: '127.0.0.1',
      FACTORY_DATA_DIR: dir,
      FACTORY_DB: path.join(dir, 'factory.db'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  child.stdout.on('data', (chunk) => { log += chunk })
  child.stderr.on('data', (chunk) => { log += chunk })
  const base = `http://127.0.0.1:${daemonPort}`
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

  async function ready() {
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (child.exitCode !== null || child.signalCode !== null) break
      try {
        const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(400) })
        if (response.ok) return true
      } catch {}
      await sleep(100)
    }
    throw new Error(`Daemon ${name} nicht bereit: ${log.slice(-800)}`)
  }

  async function stop() {
    const alive = () => child.exitCode === null && child.signalCode === null
    if (alive()) child.kill('SIGTERM')
    await new Promise((resolve) => {
      if (!alive()) resolve()
      else {
        child.once('exit', resolve)
        setTimeout(resolve, 2000)
      }
    })
    if (alive()) {
      child.kill('SIGKILL')
      await new Promise((resolve) => {
        child.once('exit', resolve)
        setTimeout(resolve, 1000)
      })
    }
    if (alive()) throw new Error(`Daemon ${name} beendet nicht: ${log.slice(-300)}`)
  }

  return { child, port: daemonPort, base, dir, ready, stop, log: () => log }
}
