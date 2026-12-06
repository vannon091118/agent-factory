// Eine Zahl, eine Bedeutung. Dieser Test haelt die Zuordnung Fehler->Exit-Code
// fest, damit 99 nicht wieder zum Sammelbecken fuer alles wird.
import { readFileSync } from 'node:fs'
import { JOB_EXIT, exitForError } from '../lib/job-exit.mjs'

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) { console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`); return }
  failed += 1
  console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
}

const codes = Object.entries(JOB_EXIT)
ok('exit.codes_unique', new Set(codes.map(([, v]) => v)).size === codes.length, codes.map(([k, v]) => `${k}=${v}`).join(' '))

ok('exit.capacity_no_key', exitForError(Object.assign(new Error('x'), { code: 'no_key' })) === JOB_EXIT.capacity)
ok('exit.capacity_busy', exitForError(Object.assign(new Error('x'), { code: 'keys_busy' })) === JOB_EXIT.capacity)
ok('exit.context_overflow', exitForError(Object.assign(new Error('x'), { code: 'context_overflow' })) === 93)
ok('exit.route_exhausted', exitForError(Object.assign(new Error('x'), { code: 'no_pool_model' })) === 94)
ok('exit.unhandled', exitForError(new Error('irgendwas')) === 99)
ok('exit.unhandled_unknown_code', exitForError(Object.assign(new Error('x'), { code: 'provider_error' })) === 99)
ok('exit.no_error_object', exitForError(null) === 99)

// 95 gehoert dem Contract, nicht dem Budget: die Zaehler in Ledger und Metriken
// lesen genau diese Zahl.
const ledger = readFileSync(new URL('../lib/job-ledger.mjs', import.meta.url), 'utf8')
const metrics = readFileSync(new URL('../lib/metrics.mjs', import.meta.url), 'utf8')
ok('exit.95_is_contract', JOB_EXIT.contractInvalid === 95 && /exit === 95/.test(ledger) && /Number\(job\?\.exit\) === 95/.test(metrics))

// Die Crash-Recovery schreibt weiter 99, und der Pump benutzt die Klassifikation.
const orchestrator = readFileSync(new URL('../lib/orchestrator.mjs', import.meta.url), 'utf8')
ok('exit.crash_recovery_99', /state = 'failed', exit = 99/.test(orchestrator))
ok('exit.pump_uses_classifier', /const exit = exitForError\(error\)/.test(orchestrator))

console.log(failed === 0 ? '\nPASS  exit-codes (10 Pruefungen, 0 Fehler)' : `\nFAIL  exit-codes (${failed} Fehler)`)
process.exit(failed === 0 ? 0 : 1)
