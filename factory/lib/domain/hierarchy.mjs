// Eine Wahrheit fuer Delegation und Werkzeug-Grenzen. Diese Datei ist bewusst
// frei von DB-/HTTP-Importen: der Daemon, die Werkzeug-Guards und der optionale
// IDE-Adapter lesen dieselbe Tabelle, ohne eine Datenbank zu oeffnen.
export const HIERARCHY = {
  orchestrator: ['department-manager'],
  'department-manager': ['team-lead'],
  'team-lead': ['code-researcher', 'editor', 'crosscheck', 'test-agent'],
}

export const MANAGER_ROLES = new Set(Object.keys(HIERARCHY))

// Schreiben ist keine allgemeine Modellfaehigkeit. Der optionale IDE-Adapter
// (Mensch) laeuft separat und ist hier bewusst nicht enthalten.
export const WRITE_ROLES = new Set(['editor'])

// Freigabe-Scopes sind eine Sicherheitsgrenze, keine UI-Auswahl.
export const RELEASE_SCOPES = new Set(['test', 'test-exec'])

const FAILED_STATES = new Set(['failed', 'blocked', 'retired', 'complete_with_errors'])

export function isFailedJob(row = {}) {
  return FAILED_STATES.has(row.state) ||
    (row.exit !== null && row.exit !== undefined && Number(row.exit) !== 0)
}
