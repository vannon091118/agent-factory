// Reine Entscheidung fuer die Delegationsschleife. Orchestrator und Manager
// liefern nur Daten; dieses Modul kennt weder DB noch Netz noch Zeit. Damit ist
// die Decision Table ohne Daemon und ohne Modell pruefbar.
export const LOOP_ACTIONS = Object.freeze([
  'ignore', 'wait', 'resume', 'block_rounds', 'reject_complete', 'finish',
])

const KINDS = new Set(['wake', 'manager'])

function count(value) {
  return Math.max(0, Math.trunc(Number(value) || 0))
}

export function createLoopContext(input = {}) {
  const kind = String(input.kind || '')
  if (!KINDS.has(kind)) throw new Error(`LoopContext: unbekannte Art "${kind}"`)
  return Object.freeze({
    kind,
    parentState: input.parentState ? String(input.parentState) : null,
    activeChildren: count(input.activeChildren),
    manager: Boolean(input.manager),
    rounds: count(input.rounds),
    maxRounds: count(input.maxRounds ?? 3),
    contractStatus: String(input.contractStatus || ''),
    contractError: Boolean(input.contractError),
    childFailure: input.childFailure ? String(input.childFailure) : null,
  })
}

export function decideStep(input = {}) {
  const ctx = createLoopContext(input)
  if (ctx.kind === 'wake') {
    if (!ctx.parentState) return { action: 'ignore', reason: 'unknown_parent' }
    if (ctx.parentState !== 'waiting') return { action: 'ignore', reason: 'not_waiting' }
    if (ctx.activeChildren > 0) return { action: 'wait', reason: 'active_children' }
    return { action: 'resume', reason: 'children_terminal' }
  }
  if (!ctx.manager) return { action: 'finish', reason: 'not_manager' }
  if (ctx.activeChildren > 0) {
    return ctx.rounds >= ctx.maxRounds
      ? { action: 'block_rounds', reason: 'round_limit' }
      : { action: 'wait', reason: 'active_children' }
  }
  const complete = ctx.contractStatus === 'complete' || ctx.contractStatus === 'complete_with_warnings'
  if (!ctx.contractError && complete && ctx.childFailure) {
    return { action: 'reject_complete', reason: 'failed_children' }
  }
  return { action: 'finish', reason: 'no_blocker' }
}
