// Notfall-Cleanup fuer den Docker-E2E. Wird detached gestartet, damit auch ein
// hart beendeter Node-Prozess (Windows/SIGKILL) keinen Teststack und keine
// Override-Datei hinterlaesst. Das Projekt ist immer ein generiertes
// agentfactory-e2e-*; fremde Stacks werden nie angefasst.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync } from 'node:fs'

const [project, compose, override, parentPid, keep, workspaceDir, stubPid, lockPath] = process.argv.slice(2)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function alive(pid) {
  try {
    process.kill(Number(pid), 0)
    return true
  } catch {
    return false
  }
}

if (!project?.startsWith('agentfactory-e2e-') || !compose || !override || !parentPid) process.exit(2)

while (alive(parentPid)) await sleep(500)
await sleep(750)
if (keep !== '1') {
  const args = ['compose', '-p', project, '-f', compose]
  if (existsSync(override)) args.push('-f', override)
  args.push('down', '-v', '--remove-orphans')
  spawnSync('docker', args, { encoding: 'utf8', timeout: 120000 })
}
rmSync(override, { force: true })
if (keep !== '1' && workspaceDir && /(?:^|[\\/])workspace-W-[^\\/]+$/.test(workspaceDir)) {
  rmSync(workspaceDir, { recursive: true, force: true })
}
if (keep !== '1' && stubPid) {
  // Testaufbau: Fehler absichtlich ignoriert
  try { process.kill(Number(stubPid), 'SIGTERM') } catch {}
}
// Nur den Lock des verstorbenen Elternprozesses entfernen; ein neuer Lauf
// darf nicht den Lock eines anderen Halters verlieren.
if (keep !== '1' && lockPath && existsSync(lockPath)) {
  try {
    if (readFileSync(lockPath, 'utf8').trim() === String(parentPid)) rmSync(lockPath, { force: true })
  // Testaufbau: Fehler absichtlich ignoriert
  } catch {}
}
