// Git-Binary portabel aufloesen. `which` liefert auf Windows einen POSIX-Pfad
// (/mingw64/bin/git), den Node nicht spawnen kann; `where` liefert den
// Windows-Pfad, den auch der sh-Shim benutzen kann.
import { spawnSync } from 'node:child_process'

export function resolveGit() {
  if (spawnSync('git', ['--version'], { encoding: 'utf8' }).status !== 0) return ''
  if (process.platform === 'win32') {
    const where = spawnSync('where', ['git'], { encoding: 'utf8' })
    const first = String(where.stdout || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)[0]
    return first || ''
  }
  return String(spawnSync('which', ['git'], { encoding: 'utf8' }).stdout || '').trim()
}

// Der Pfad landet in einem sh-Skript in Anfuehrungszeichen. Backslashes sind
// dort nur vor $, `, " und \ besonders; Schraegstriche sind immer sicher.
export function shimPath(binary) {
  return String(binary).replace(/\\/g, '/')
}
