// Wer laeuft gerade? Ein Testlauf schreibt eine Markerdatei mit seiner PID in
// ein Verzeichnis ausserhalb des Baums. Ein zweiter Lauf sieht sie.
//
// Das ist keine Sperre fuer den vollen Lauf (der braucht ohnehin den ganzen
// Rechner), sondern eine Aussage: "hier laeuft noch einer". Sie entscheidet,
// ob ein Timeout als Code-Fehler oder als Ressourcenkonkurrenz gemeldet wird.
// Ein Timeout unter Last bleibt ein Timeout; er wird nur richtig benannt.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const RUN_DIR = path.join(os.tmpdir(), 'factory-test-runs')

function ensureDir(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true })
  // Testaufbau: fehlt das Verzeichnis, legt es der erste Schreibvorgang an
  } catch {}
}

export function alive(pid) {
  const id = Number(pid)
  if (!Number.isInteger(id) || id <= 0) return false
  try {
    process.kill(id, 0)
    return true
  } catch (error) {
    // EPERM heisst: der Prozess existiert, gehoert nur einem anderen Benutzer.
    return error?.code === 'EPERM'
  }
}

// Der eigene Marker liegt in derselben Form wie fremde: ein Lauf, der sich
// selbst zaehlt, wuerde sich unter Last setzen.
export function registerRun({ pid = process.pid, mode = 'gate', cwd = process.cwd(), dir = RUN_DIR } = {}) {
  ensureDir(dir)
  const file = path.join(dir, `${pid}.json`)
  try {
    fs.writeFileSync(file, JSON.stringify({ pid, mode, cwd, startedAt: new Date().toISOString() }))
  // Testaufbau: ein nicht schreibbarer Temp-Pfad darf den Lauf nicht kippen
  } catch {}
  return file
}

export function unregisterRun(file) {
  try {
    fs.unlinkSync(file)
  // Testaufbau: ein bereits entferner Marker ist kein Fehler
  } catch {}
}

// Lebende fremde Laeufe. Tote Marker werden entfernt: ein per SIGKILL
// beendeter Lauf darf den naechsten nicht dauerhaft als "unter Last" markieren.
export function liveRuns({ pid = process.pid, dir = RUN_DIR } = {}) {
  let names = []
  try {
    names = fs.readdirSync(dir)
  // Testaufbau: kein Marker-Verzeichnis heisst: niemand laeuft
  } catch { return [] }
  const runs = []
  for (const name of names) {
    if (!name.endsWith('.json')) continue
    const file = path.join(dir, name)
    let info = null
    try { info = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { info = null }
    if (!info || !alive(info.pid)) {
      unregisterRun(file)
      continue
    }
    if (Number(info.pid) === Number(pid)) continue
    runs.push(info)
  }
  return runs
}

// Ein Timeout ist nur dann Last, wenn gleichzeitig ein fremder Lauf lief.
// Marker allein reichen nicht: ein fremder Lauf aus einem aelteren Stand
// schreibt keinen. Deshalb zaehlt bei einem Timeout auch, ob auf der Maschine
// ueberhaupt ein anderer Testprozess laeuft (Windows, einmalig, ~0,3 s).
export function foreignNodeRuns() {
  if (process.platform !== 'win32') return 0
  const script = "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -match 'verify\\.mjs|npm-cli\\.js.*(test|run)' } | Measure-Object | Select-Object -ExpandProperty Count"
  const result = spawnSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', timeout: 5000 })
  const count = Number(String(result.stdout || '').trim())
  // Der eigene Prozess steckt in der Zahl.
  return Number.isFinite(count) ? Math.max(0, count - 1) : 0
}

// Es gibt keinen anderen Grund, eine Grenze zu ueberschreiten, ohne dass der
// Code sie verletzt.
export function timeoutIsLoad(foreignCount) {
  return Number(foreignCount) > 0
}

// Der Bereichslauf teilt sich den Arbeitsbaum (Temp-Wurzeln, Ports, Caches).
// Zwei gleichzeitige Bereichslaeufe auf demselben Baum sind kein Parallel-
// gewinn, sondern ein Rennen um dieselben Dateien.
export function scopeLockPath(cwd = process.cwd()) {
  const digest = Buffer.from(path.resolve(cwd)).toString('hex').slice(0, 24)
  return path.join(os.tmpdir(), `factory-scope-${digest}.lock`)
}

export function acquireScopeLock(cwd = process.cwd()) {
  const file = scopeLockPath(cwd)
  try {
    const previous = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (alive(previous.pid)) return { ok: false, file, holder: previous }
  // Testaufbau: fehlende oder kaputte Sperrdatei gilt als frei
  } catch {}
  try {
    fs.writeFileSync(file, JSON.stringify({ pid: process.pid, cwd: path.resolve(cwd), startedAt: new Date().toISOString() }))
    return { ok: true, file }
  } catch (error) {
    return { ok: false, file, holder: null, error }
  }
}

export function releaseScopeLock(file) {
  try {
    fs.unlinkSync(file)
  // Testaufbau: eine bereits entfernte Sperre ist kein Fehler
  } catch {}
}
