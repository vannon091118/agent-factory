// UI-Abnahme fuer die Job-Akte: prueft die reine Dossier-Funktion der echten
// UI-Datei (kein Nachbau) ohne Browser. Der Loader mappt nur die absoluten
// /ui/*-Specifier, die der Daemon ausliefert.
//
// Warum kein DOM-Shim: die Akte ist eine reine String-Funktion. Wer sie durch
// einen halben Browser schickt, testet den Shim. Geprueft wird der Vertrag:
// Revision, Acceptance, Beziehungen, Fehlerklasse, "nicht erfasst" statt
// leerer Zeile, kein "undefined", und esc() gegen HTML in Nutzdaten.
import { register } from 'node:module'

register(new URL('./ui-app-loader.mjs', import.meta.url))

const { renderJobDossier, errorClass, missing } = await import('../ui/drawer.js')
const { blockedLine } = await import('../ui/panels.js')

let failed = 0
let ran = 0
const ok = (name, condition, detail = '') => {
  ran += 1
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

const full = {
  id: 'job-abc123456789',
  role: 'editor',
  state: 'blocked',
  status: 'blocked',
  exit: 95,
  error: 'Contract ungültig',
  contractError: 'summary fehlt',
  task: 'Datei reparieren',
  acceptance: 'Test gruen, Diff klein',
  revision: 2,
  missionId: 'mission-1',
  parentId: 'job-parent-0001',
  children: [
    { id: 'job-child-0001', role: 'crosscheck', state: 'complete', exit: 0 },
    { id: 'job-child-0002', role: 'test-agent', state: 'running', exit: null },
  ],
  mission: { id: 'mission-1', revision: 2, stage: 'implement', state: 'running' },
  escalation: { id: 'esc-1', owner: 'orchestrator', nextAction: 'Scope neu zuschneiden', state: 'open', severity: 'high' },
  createdAt: '2026-12-06T10:00:00.000Z',
  finishedAt: null,
  model: 'stub/model',
  sessionId: 'session-1',
  workspace: 'edit',
  key: 'Key 1',
  contextBytes: 100,
  contextWindow: 8000,
  threadId: 'thread-1',
  contract: null,
  resultPreview: 'nichts',
}

const minimal = { id: 'job-min-0001', role: 'editor', state: 'queued', exit: null }

const html = renderJobDossier(full)
const bare = renderJobDossier(minimal)

ok('dossier.no_undefined', !html.includes('undefined') && !bare.includes('undefined'))
ok('dossier.revision', html.includes('Revision') && html.includes('>2<') || html.includes('>2</span>'), 'Revision 2 sichtbar')
ok('dossier.acceptance', html.includes('Test gruen, Diff klein'))
ok('dossier.owner', html.includes('orchestrator') && html.includes('Scope neu zuschneiden'))
ok('dossier.error_class', html.includes('Contract'), `errorClass=${errorClass(full)}`)
ok('dossier.mission_link', html.includes('data-job="mission-1"'), 'Mission klickbar')
ok('dossier.parent_link', html.includes('data-job="job-parent-0001"'))
ok('dossier.children', html.includes('data-job="job-child-0001"') && html.includes('data-job="job-child-0002"'))
ok('dossier.missing_data', bare.includes('nicht erfasst') && !bare.includes('undefined'))
ok('dossier.missing_helper',
  missing(null) === 'nicht erfasst' && missing('   ') === 'nicht erfasst' && missing(0) === '0')

const xss = renderJobDossier({ ...full, acceptance: '<img src=x onerror=alert(1)>', task: '<script>alert(2)</script>' })
ok('dossier.escaped', xss.includes('&lt;img') && !xss.includes('<img src=x') && xss.includes('&lt;script&gt;'))

ok('error.class_exit_95', errorClass({ exit: 95 }) === 'Contract')
ok('error.class_exit_99', errorClass({ exit: 99, error: 'boom' }) === 'unbehandelt')
// 92 = nie gestartet (Guard/Queue), 98 = Nutzerabbruch. Zwei Codes, zwei
// Bedeutungen — vorher war beides 98 und die Akte log.
ok('error.class_exit_92_vs_98',
  errorClass({ exit: 92, error: 'nicht gestartet: stale_revision' }) === 'System-Stopp' &&
    errorClass({ exit: 98 }) === 'Abbruch')
ok('error.class_none', errorClass({ exit: 0 }) === '—' && errorClass(null) === '—')

const blockedBare = blockedLine({ state: 'blocked', escalation: null })
ok('mission.blocked_without_owner', blockedBare.includes('kein Owner erfasst') && blockedBare.includes('keine nächste Aktion erfasst'))
const blockedOwned = blockedLine({ state: 'blocked', escalation: { owner: 'orchestrator', nextAction: 'neu planen' } })
ok('mission.blocked_with_owner', blockedOwned.includes('orchestrator') && blockedOwned.includes('neu planen'))
ok('mission.not_blocked_empty', blockedLine({ state: 'running' }) === '')

if (failed) {
  console.log(`\nUI-Akte: ${failed} FAIL`)
  process.exit(1)
}
// Zaehler aus dem Lauf, nicht getippt: eine feste 17/17 haette die neue
// Pruefung stillschweigend verschluckt.
console.log(`\nUI-Akte: ${ran - failed}/${ran} PASS`)
