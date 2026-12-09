// Eine Wahrheit fuer Delegation und Werkzeug-Grenzen. Diese Datei ist bewusst
// frei von DB-/HTTP-Importen: der Daemon, die Werkzeug-Guards und der optionale
// IDE-Adapter lesen dieselbe Tabelle, ohne eine Datenbank zu oeffnen.
// Der Graph benutzt die Rollen, die auf Platte liegen. Vorher waren 21 von 28
// Rollen unerreichbar: eine Mission konnte "adversarial pruefen" verlangen,
// ohne dass eine Pruefrolle erreichbar war. Die Ebenen bleiben hart, aber jede
// Ebene bekommt die Spezialisten, fuer die sie gebaut ist.
//
// Bewusst NICHT enthalten: gate/preflight/publish/harden. Diese Rollen sagen in
// ihrem Profil "kein Ausfuehrungswerkzeug"; sie brauchen ein externes Protokoll
// als Eingabe und wuerden im Baum per Definition blocked zurueckgeben.
export const HIERARCHY = {
  orchestrator: ['department-manager', 'thinker', 'atomizer'],
  'department-manager': ['team-lead', 'red-team', 'static-analyst'],
  'team-lead': ['code-researcher', 'code-searcher', 'editor', 'crosscheck',
    'test-agent', 'static-analyst', 'compress',
    'git-scout', 'git-rebaser', 'git-conflict-thinker', 'git-integrator'],
}

export const MANAGER_ROLES = new Set(Object.keys(HIERARCHY))

// Schreiben ist keine allgemeine Modellfaehigkeit. Der optionale IDE-Adapter
// (Mensch) laeuft separat und ist hier bewusst nicht enthalten.
export const WRITE_ROLES = new Set(['editor'])

// Freigabe-Scopes sind eine Sicherheitsgrenze, keine UI-Auswahl.
// 'edit' ist die Schreibfreigabe fuer den Editor-Job: sie wird explizit
// erteilt, im Trace protokolliert und im Board-Kontext zugestellt. Sie
// ersetzt keine Rollenpruefung — Schreiben haengt weiter an Rolle und
// workspaceReadOnly (`hooks.mjs`), 'edit' macht die Freigabe nur erteilbar
// und damit pruefbar.
export const RELEASE_SCOPES = new Set(['test', 'test-exec', 'edit'])

// Ein abgebrochener Job ist kein Ergebnis. Er blockiert die Stufe wie ein
// Fehlschlag, statt als "irgendwie terminal" durchgewinkt zu werden.
const FAILED_STATES = new Set(['failed', 'blocked', 'retired', 'complete_with_errors', 'cancelled'])

// Ein Fakt, eine Stelle. Vorher stand diese Liste in vier Dateien, jeweils
// leicht anders — genau daraus entstehen dann Zustaende, die niemand mehr
// als terminal erkennt.
export const TERMINAL_STATES = new Set(['complete', 'failed', 'blocked', 'cancelled', 'complete_with_errors', 'retired'])
export const isTerminalState = (state) => TERMINAL_STATES.has(String(state || ''))

export function isFailedJob(row = {}) {
  return FAILED_STATES.has(row.state) ||
    (row.exit !== null && row.exit !== undefined && Number(row.exit) !== 0)
}
