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
// Die Regel steht an einer Stelle: `job-ledger.isContractRejected`. `metrics.mjs`
// liest sie, statt sie ein zweites Mal zu formulieren. Der Test prueft deshalb
// die Zahl UND die Richtung des Zugriffs, nicht die Kopie.
ok('exit.95_is_contract',
  JOB_EXIT.contractInvalid === 95 && /JOB_EXIT\.contractInvalid/.test(ledger) && /isContractRejected/.test(metrics))

// Fuenf Stellen fuehrten 95 als Zahl im Rumpf. `JOB_EXIT` ist der Besitzer; wo
// die Zahl steht, kann sie umgedeutet werden, ohne dass jemand die Tabelle
// anfasst. Der Test liest die Dateien, weil eine Zahl im Rumpf kein Export ist
// und von aussen nicht sichtbar waere.
const exitLiteralFiles = [
  'job-ledger.mjs', 'metrics.mjs', 'skill-quality.mjs', 'skill-telemetry.mjs',
  'orchestrator/turn/finish.mjs',
]
const exitLiterals = exitLiteralFiles.filter((rel) => /(=|:)\s*95\b/.test(readFileSync(new URL(`../lib/${rel}`, import.meta.url), 'utf8')))
ok('exit.95_no_literal_in_body', exitLiterals.length === 0, exitLiterals.join(', ') || 'keine Zahl')

// Die Crash-Recovery schreibt weiter 99, und der Pump benutzt die Klassifikation.
// Der Anker prueft die echte Kette statt einer Zeilenform: der Sweep laeuft
// durch den Guard (`transition(<id>, 'crash', { exit: 99, ... })`), und 99 ist
// derselbe Code wie `JOB_EXIT.unexpected` — nur so sieht ein abgebrochener Lauf
// nicht wie ein stiller Erfolg aus. Eine umformatierte Zuweisung darf den
// Nachweis nicht mehr falsch-negativ machen.
// Seit dem Schnitt vom 11.12.2026 liegt der Crash-Sweep in `orchestrator/init.mjs`,
// die Fehlerklassifikation des Pumps in `orchestrator/pool.mjs`.
const orchestrator = readFileSync(new URL('../lib/orchestrator/init.mjs', import.meta.url), 'utf8')
const poolSource = readFileSync(new URL('../lib/orchestrator/pool.mjs', import.meta.url), 'utf8')
const crashIndex = orchestrator.search(/transition\(row\.id, 'crash', \{/)
const crashBlock = crashIndex === -1 ? '' : orchestrator.slice(crashIndex, crashIndex + 240)
ok(
  'exit.crash_recovery_99',
  JOB_EXIT.unexpected === 99 && crashIndex !== -1 && /exit:\s*99\b/.test(crashBlock),
  crashIndex === -1 ? 'kein transition(..., crash) im Crash-Sweep gefunden' : 'JOB_EXIT.unexpected=99 + transition(crash, exit:99)',
)
ok('exit.pump_uses_classifier', /const exit = exitForError\(error\)/.test(poolSource))

process.exit(done('exit-codes') ? 0 : 1)
