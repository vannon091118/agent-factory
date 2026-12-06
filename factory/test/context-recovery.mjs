// Exit 93 ist keine Sackgasse: einmal halbieren, erneut versuchen, erst dann
// aufgeben. Der Test prueft die reine Planung, den Einmal-Merker, die
// Untergrenze und die Verdrahtung im Pump.
import { readFileSync } from 'node:fs'
import { planContextRecovery, resetContextRecovery, CONTEXT_RECOVERY_FLOOR_BYTES } from '../lib/context-recovery.mjs'
import { exitForError, JOB_EXIT } from '../lib/job-exit.mjs'

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

resetContextRecovery()
const big = 'x'.repeat(20000)
const first = planContextRecovery('job-rec-1', big)
ok('recovery.plan_exists', Boolean(first), JSON.stringify(first && { von: first.fromBytes, nach: first.toBytes }))
ok('recovery.halves_budget', first && first.budgetBytes === 10000 && first.toBytes < first.fromBytes, `${first?.fromBytes} → ${first?.toBytes} (Budget ${first?.budgetBytes})`)
ok('recovery.keeps_hint', Boolean(first) && /read_job_result/.test(first.context), first?.context.slice(-80))
ok('recovery.once_per_run', planContextRecovery('job-rec-1', big) === null)
ok('recovery.floor_blocks_tiny', planContextRecovery('job-rec-2', 'y'.repeat(CONTEXT_RECOVERY_FLOOR_BYTES - 1)) === null)
resetContextRecovery()
ok('recovery.reset_allows_again', Boolean(planContextRecovery('job-rec-1', big)))

ok('recovery.exit_unchanged', exitForError(Object.assign(new Error('x'), { code: 'context_overflow' })) === JOB_EXIT.contextOverflow && JOB_EXIT.contextOverflow === 93)

const orchestrator = readFileSync(new URL('../lib/orchestrator.mjs', import.meta.url), 'utf8')
ok('recovery.pump_wired', /planContextRecovery\(job\.id, job\.context/.test(orchestrator) && /'context\.recovery'/.test(orchestrator) && /state: 'queued', context: recovery\.context/.test(orchestrator))

// Simulierter Lauf: erster Versuch ueberschreitet, Recovery greift, zweiter
// Versuch scheitert erneut → 93, kein dritter Versuch.
resetContextRecovery()
let attempts = 0
let exit = null
while (attempts < 5) {
  attempts += 1
  const recovery = planContextRecovery('job-rec-3', big)
  if (!recovery) { exit = exitForError(Object.assign(new Error('Kontextbudget'), { code: 'context_overflow' })); break }
}
ok('recovery.one_retry_then_93', attempts === 2 && exit === 93, `Versuche=${attempts} exit=${exit}`)

console.log(failed === 0 ? '\nPASS  context-recovery (8 Pruefungen, 0 Fehler)' : `\nFAIL  context-recovery (${failed} Fehler)`)
process.exit(failed === 0 ? 0 : 1)
