// Gemeinsamer Orchestrator-Zustand. Bewusst ein Objekt: Init, Heartbeat,
// Job-Kern und Shutdown muessen dieselben Instanzen sehen. Die Auslagerung
// aendert nur den Ort, nicht die Initialisierung oder die Feldnamen.
import { nowIso } from '../store.mjs'

export const state = {
  contractSchema: null,
  startedAt: nowIso(),
  dynamicRoles: {},
  roleModes: {},
  roleStats: {},
  runId: null,
  heartbeatAt: null,
  heartbeatTimer: null,
  shuttingDown: false,
}

export const work = { active: 0 }
