// Re-Export fuer direkten Node-Import; die Implementierung liegt direkt in domain.mjs,
// damit /ui/domain.js im Browser ohne relative Unter-Imports laeuft.
export {
  hashSeed,
  pickVariant,
  narrateXpEvent,
  narrateJobSuccessReason,
  narrateSkillImpulse,
  narrateTraceEvent,
  narrateActivityPulse,
  narrateAgentStateWord,
  narrateHandoffBanner,
} from './domain.mjs'
