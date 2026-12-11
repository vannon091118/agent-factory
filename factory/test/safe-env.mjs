// `safeEnv` ist eine Whitelist, keine Blacklist. Der Test prueft beide Seiten:
// was ein Kindprozess erbt und was nicht. Ein Test gegen eine Namensliste
// (KEY|TOKEN) waere wieder eine Blacklist und wuerde DATABASE_URL, FACTORY_*
// und *_PROXY durchlassen — genau der Fehler, der hier behoben wurde.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

// `factory-tool.mjs` zieht die DB ueber den Import mit. Der Test arbeitet gegen
// eine eigene Datei, damit die Live-DB unberuehrt bleibt.
const TMP = mkdtempSync(path.join(tmpdir(), 'factory-safe-env-'))
process.env.FACTORY_DB = path.join(TMP, 'factory.db')
const { safeEnv } = await import('../lib/factory-tool.mjs')
const { closeDb } = await import('../lib/db.mjs')

// Windows legt diese Systemnamen beim Erzeugen eines Prozesses selbst an,
// unabhaengig vom uebergebenen `env` (gemessen: env -i und spawnSync mit nur
// PATH liefern dieselbe Liste). Sie tragen keinen Wert aus dem Elternprozess
// und sind deshalb keine Vererbung — der Test duldet sie nur dort.
const WINDOWS_SYSTEM = ['HOMEDRIVE', 'HOMEPATH', 'LOGONSERVER', 'SYSTEMDRIVE', 'USERDOMAIN', 'USERNAME', 'WINDIR']

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

// Erwartung: genau diese Namen und nichts weiter. Die Liste steht hier
// absichtlich als Literal, damit ein neuer Eintrag in `factory-tool.mjs` den
// Test rot macht statt still mitzufliegen.
const ERWARTET = [
  'COMSPEC', 'HOME', 'LANG', 'LC_ALL', 'LC_TIME', 'PATHEXT', 'PATH',
  'SYSTEMROOT', 'TEMP', 'TERM', 'TMP', 'USERPROFILE',
]

const quelle = {
  PATH: '/usr/bin:/bin',
  HOME: '/home/kind',
  USERPROFILE: 'C:/Users/kind',
  SYSTEMROOT: 'C:/Windows',
  COMSPEC: 'C:/Windows/system32/cmd.exe',
  PATHEXT: '.EXE;.CMD;.BAT',
  TEMP: '/tmp',
  TMP: '/tmp',
  LANG: 'de_DE.UTF-8',
  LC_ALL: 'de_DE.UTF-8',
  LC_TIME: 'C',
  TERM: 'xterm-256color',
  // Alles hierunter darf das Kind nie sehen.
  DATABASE_URL: 'postgres://user:secret@host/db',
  FACTORY_TOKEN: 'token',
  FACTORY_DB: 'factory.db',
  FACTORY_PROVIDER: 'nvidia',
  OPENAI_API_KEY: 'sk-test',
  NVIDIA_API_KEY: 'nvapi-test',
  AGNES_API_KEY: 'agnes-test',
  GITHUB_TOKEN: 'ghp-test',
  HTTPS_PROXY: 'http://proxy:3128',
  HTTP_PROXY: 'http://proxy:3128',
  RANDOM_THING: 'x',
}

const safe = safeEnv(quelle)
const namen = Object.keys(safe).sort()
// Die Erwartung wird ebenfalls sortiert: `PATH` ist ein Praefix von `PATHEXT`
// und steht deshalb davor. Die Reihenfolge im Literal ist lesbar, nicht Sortierregel.
ok('safeenv.exact_whitelist', JSON.stringify(namen) === JSON.stringify([...ERWARTET].sort()), namen.join(','))
ok('safeenv.keeps_values', safe.PATH === '/usr/bin:/bin' && safe.LANG === 'de_DE.UTF-8' && safe.LC_TIME === 'C')
ok('safeenv.lc_prefix', namen.includes('LC_ALL') && namen.includes('LC_TIME'))

const verboten = [
  'DATABASE_URL', 'FACTORY_TOKEN', 'FACTORY_DB', 'FACTORY_PROVIDER',
  'OPENAI_API_KEY', 'NVIDIA_API_KEY', 'AGNES_API_KEY', 'GITHUB_TOKEN',
  'HTTPS_PROXY', 'HTTP_PROXY', 'RANDOM_THING',
]
const leck = verboten.filter((name) => name in safe)
ok('safeenv.no_blacklist_leak', leck.length === 0, leck.join(',') || 'keine')

// Ein fehlender Wert erbt nicht: `undefined` ist kein leerer String.
const mitLeer = safeEnv({ PATH: '/bin', DATABASE_URL: undefined })
ok('safeenv.skips_undefined', Object.keys(mitLeer).join(',') === 'PATH', Object.keys(mitLeer).join(','))

// Prozess-Ebene: der echte Prozess traegt Verbotenes, das Kind darf es nicht
// sehen. `node` wird ueber PATH gefunden — das beweist, dass PATH wirkt.
const vorher = { DATABASE_URL: process.env.DATABASE_URL, FACTORY_DB: process.env.FACTORY_DB }
process.env.DATABASE_URL = 'postgres://echt:geheim@host/db'
process.env.FACTORY_DB = 'factory/data/factory.db'
try {
  const kind = spawnSync(process.execPath, ['-e', 'process.stdout.write(JSON.stringify(process.env))'], {
    env: safeEnv(),
    encoding: 'utf8',
    timeout: 20000,
    windowsHide: true,
  })
  let gesehen = {}
  // Testaufbau: Fehler absichtlich ignoriert
  try { gesehen = JSON.parse(kind.stdout || '{}') } catch {}
  ok('safeenv.child_runs', kind.status === 0, `status=${kind.status} ${String(kind.stderr || '').slice(0, 120)}`)
  ok('safeenv.child_has_path', Boolean(gesehen.PATH), String(gesehen.PATH || '').slice(0, 60))
  ok('safeenv.child_no_database_url', !('DATABASE_URL' in gesehen), String(gesehen.DATABASE_URL || 'fehlt'))
  ok('safeenv.child_no_factory_db', !('FACTORY_DB' in gesehen), String(gesehen.FACTORY_DB || 'fehlt'))
  // Praefixe zaehlen wie in der Whitelist selbst: `LC_` ist eine Regel, kein
  // Einzelname. Git setzt in seiner Umgebung `LC_CTYPE`; ein Test, der nur
  // Literale kennt, wird dort rot, obwohl nichts durchgelassen wurde, was die
  // Whitelist verbietet.
  const fremd = Object.keys(gesehen).filter((name) => !ERWARTET.includes(name) &&
    !name.startsWith('LC_') &&
    !(process.platform === 'win32' && WINDOWS_SYSTEM.includes(name)))
  ok('safeenv.child_only_whitelist', fremd.length === 0, fremd.join(',') || 'nur Whitelist')
} finally {
  if (vorher.DATABASE_URL === undefined) delete process.env.DATABASE_URL
  else process.env.DATABASE_URL = vorher.DATABASE_URL
  if (vorher.FACTORY_DB === undefined) delete process.env.FACTORY_DB
  else process.env.FACTORY_DB = vorher.FACTORY_DB
}

// Der Terminalpfad selbst: `safeEnv()` wird ohne Argument benutzt, also muss
// die Funktion auch mit dem echten Prozess umgehen koennen.
ok('safeenv.default_source', typeof safeEnv() === 'object' && Boolean(safeEnv().PATH),
  Object.keys(safeEnv()).length ? `${Object.keys(safeEnv()).length} Namen` : 'leer')

// Erst die DB schliessen, dann raeumen: ein offenes SQLite-Handle haelt die
// Datei auf Windows fest (EPERM).
try { closeDb() } catch {}
// Testaufbau: Fehler absichtlich ignoriert
try { rmSync(TMP, { recursive: true, force: true }) } catch {}

if (failed) {
  console.log(`${failed} Pruefung(en) rot — safeEnv ist keine Whitelist mehr.`)
  process.exit(1)
}
console.log('Safe-Env-Pruefungen gruen (nur Whitelist, kein DATABASE_URL, kein FACTORY_*, kein Proxy).')
