// Atomizer-Split: mechanisch zuerst, semantisch nur als bezahlter Fallback.
//
// Die Fassade haelt nur die oeffentliche Exportliste; der Koerper liegt nach
// Verantwortung getrennt:
//   `atomizer/config.mjs`     — Grenzen und Stufen.
//   `atomizer/mechanical.mjs` — reine Regeln, kein Modell, keine DB, kein Netz.
//   `atomizer/semantic.mjs`   — Budgetpruefung, Adapteraufruf, JSON-Pruefung.
// Ohne Budget oder ohne Adapter bleibt der Split offen; es gibt keinen stillen
// Modellruf.
export {
  ATOMIZER_MAX_GOAL_CHARS,
  ATOMIZER_MAX_STEPS,
  ATOMIZER_MIN_BUDGET,
  ATOMIZER_STAGE_IDS,
  ATOMIZER_VERSION,
} from './atomizer/config.mjs'

export { splitMechanical } from './atomizer/mechanical.mjs'

export {
  buildSemanticMessages,
  normalizeBudget,
  splitGoal,
  validateSteps,
} from './atomizer/semantic.mjs'
