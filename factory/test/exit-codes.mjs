// Eine Zahl, eine Bedeutung. Dieser Test haelt die Zuordnung Fehler->Exit-Code
// fest, damit 99 nicht wieder zum Sammelbecken fuer alles wird.
import { readFileSync } from 'node:fs'
import { JOB_EXIT, exitForError } from '../lib/job-exit.mjs'
import { createRunner } from './harness.mjs'

// Bootstrap aus `harness.mjs`: Zähler, Format und Exit-Code an einer Stelle.
const { ok, done } = createRunner()

const codes = Object.entries(JOB_EXIT)
ok('exit.codes_unique', new Set(codes.map(([, v]) => v)).size === codes.length, codes.map(([k, v]) => `${k}=${v}`).join(' '))

ok('exit.capacity_no_key', exitForError(Object.assign(new Error('x'), { code: 'no_key' })) === JOB_EXIT.capacity)
ok('exit.capacity_busy', exitForError(Object.assign(new Error('x'), { code: 'keys_busy' })) === JOB_EXIT.capacity)
ok('exit.context_overflow', exitForError(Object.assign(new Error('x'), { code: 'context_overflow' })) === 93)
ok('exit.route_exhausted', exitForError(Object.assign(new Error('x'), { code: 'no_pool_model' })) === 94)
ok('exit.unhandled', exitForError(new Error('irgendwas')) === 99)
// Die drei neuen Fehlerklassen haben eigene Codes. Vorher waren sie im Ledger
// von einem unbehandelten Crash nicht zu unterscheiden (alle 99).
ok('exit.bad_request', exitForError(Object.assign(new Error('x'), { code: 'bad_request' })) === 89)
ok('exit.provider_unavailable', exitForError(Object.assign(new Error('x'), { code: 'provider_unavailable' })) === 90)
ok('exit.key_rejected', exitForError(Object.assign(new Error('x'), { code: 'key_rejected' })) === 91)
ok('exit.unhandled_unknown_code', exitForError(Object.assign(new Error('x'), { code: 'provider_error' })) === 99)
ok('exit.no_error_object', exitForError(null) === 99)

// 95 gehoert dem Contract, nicht dem Budget: die Zaehler in Ledger und Metriken
// lesen genau diese Zahl.
const ledger = readFileSync(new URL('../lib/job-ledger.mjs', import.meta.url), 'utf8')
const metrics = readFileSync(new URL('../lib/metrics.mjs', import.meta.url), 'utf8')
ok('exit.95_is_contract', JOB_EXIT.contractInvalid === 95 && /exit === 95/.test(ledger) && /Number\(job\?\.exit\) === 95/.test(metrics))

// Die Wiederaufnahme nach einem Neustart: ein unterbrochener `runs`-Eintrag
// wird `crash` (99 bleibt der Code fuer Unbehandeltes), ein unterbrochener Job
// laeuft per Guard zurueck in die Queue und blockt nach dem Limit mit 92. Der
// Pump klassifiziert weiter ueber `exitForError`; beide Anker lesen die echte
// Kette in `orchestrator/restart.mjs`, nicht eine Zeilenform.
const restart = readFileSync(new URL('../lib/orchestrator/restart.mjs', import.meta.url), 'utf8')
const poolSource = readFileSync(new URL('../lib/orchestrator/pool.mjs', import.meta.url), 'utf8')
ok(
  'exit.restart_resume_chain',
  JOB_EXIT.unexpected === 99 && JOB_EXIT.blockedBeforeStart === 92 &&
    /outcome = 'crash'/.test(restart) && /transition\(row\.id, 'requeue'/.test(restart) &&
    /resume_limit_reached/.test(restart),
  'Run crash + Job requeue + Limit 92',
)
ok('exit.pump_uses_classifier', /const exit = exitForError\(error\)/.test(poolSource))

process.exit(done('exit-codes') ? 0 : 1)
