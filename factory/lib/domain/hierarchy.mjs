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
// `evil-twin` ist der Falsifizierer (Lillith). Bis Phase 3 stand er in keiner
// Liste: eine Mission konnte "adversarial pruefen" verlangen, aber kein Manager
// durfte ihn beauftragen. Er haengt an beiden Ebenen, weil der Plan-Review auf
// Abteilungs- und auf Teamleiterebene stattfinden kann.
export const HIERARCHY = {
  orchestrator: ['department-manager', 'thinker', 'atomizer'],
  'department-manager': ['team-lead', 'red-team', 'static-analyst', 'evil-twin'],
  'team-lead': ['code-researcher', 'code-searcher', 'editor', 'crosscheck',
    'test-agent', 'static-analyst', 'compress', 'evil-twin',
    'git-scout', 'git-rebaser', 'git-conflict-thinker', 'git-integrator'],
  // Lillith schickt gefundene Punkte zurueck. Sie ist eine eigene Ebene, weil
  // sie delegieren muss und `MANAGER_ROLES` genau das steuert: Werkzeugmenge,
  // Dispatch-Pruefung und Handoff lesen dieselbe Menge. Kinder sind bewusst
  // nur lesende und pruefende Rollen — ein Falsifizierer, der selbst editiert,
  // prueft sich selbst.
  'evil-twin': ['code-researcher', 'code-searcher', 'static-analyst'],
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
