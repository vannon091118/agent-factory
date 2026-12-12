// Stufendefinitionen einer Mission und ihre Ableitungen. Daten plus zwei
// Leser aus der DB; kein Lock, kein Missionszustand. Dieses Modul importiert
// mission.mjs NICHT, damit der Lebenszyklus es ohne Zyklus benutzen kann.
import { all } from '../db.mjs'
import { shapeGuide } from '../intake/classify.mjs'
import { splitMechanical } from '../atomizer.mjs'
import { BATTLE_STAGE } from './battle.mjs'
import { preflightBlock } from './preflight.mjs'
import { baselineNote } from './baseline-note.mjs'

export { BATTLE_STAGE } from './battle.mjs'

export const MISSION_STAGES = [
  {
    id: 'plan',
    title: 'Planung',
    instruction: 'Zerlege das Ziel zuerst mechanisch mit der Runtime (`atomizer.mjs`): explizite Listen, Dateien und belegte Sätze. Nur wenn die Runtime keine belastbare Zerlegung liefert, darf der Atomizer semantisch ergänzen — nur mit Budget. Delegiere die Planung an einen Abteilungsmanager. Kein Code, kein Edit. Liefere den Plan zusätzlich maschinenlesbar im Contract als `plan.steps[]`: id (mit Stufen-Präfix, z.B. `implement:api`), title, purpose, depends_on[] (IDs), expected_result, acceptance. Ohne Plan läuft die alte Sieben-Stufen-Folge.',
  },
  {
    id: 'plan-review',
    title: 'Falsifizierung des Plans (Lillith)',
    instruction: 'Bevor der Plan angenommen wird, falsifiziert `evil-twin` ihn gegen die Vision: Welche Annahme ist unbelegt? Welcher Schritt hat keine pruefbare Abnahme? Welcher Punkt ist nicht konkret genug, um ihn zu delegieren? Delegiere an einen Abteilungsmanager und dieser an `evil-twin`; red-team und static-analyst pruefen zusaetzlich. Das Urteil gehoert in den Contract als `verdict` mit `findings` (severity, problem, required_correction). `verdict: block` haelt den Plan auf: die offenen Punkte gehen als neue Planungsrunde zurueck. Kein Code in dieser Stufe.',
  },
  {
    id: 'implement',
    title: 'Implementierung',
    instruction: 'Lass die Arbeitspakete implementieren. Delegiere an einen Abteilungsmanager; Teamleads führen Entwickler/QA. Du editierst nicht selbst.',
  },
  {
    id: 'adversarial-review',
    title: 'Adversarialer Review',
    instruction: 'Lass Implementierung und Tests adversarial prüfen. Delegiere an einen Abteilungsmanager; kein eigener Edit.',
  },
  {
    id: 'harden',
    title: 'Härtung',
    instruction: 'Lass die gefundenen Schwachstellen und offenen Risiken härten und erneut prüfen. Delegiere an einen Abteilungsmanager.',
  },
  {
    id: 'final-gate',
    title: 'Endabnahme',
    instruction: 'Lass die Endabnahme mit Evidenz, Tests und offenen Grenzen durchführen. Delegiere an einen Abteilungsmanager. Melde complete nur mit belegter Abnahme.',
  },
  {
    id: 'push',
    title: 'Push',
    instruction: 'Veröffentliche nur nach ausdrücklicher Freigabe und nur mit konfiguriertem Git-Remote. In diesem Workspace ist kein Push freigegeben.',
  },
]

// Das Team-Meeting ist ein optionaler Vorlauf, kein achter Pflichtschritt.
// Die sieben Stufen und ihre Indizes bleiben stabil; ein Aufrufer, der den
// Battle will, startet ihn ueber `missionStartStage({ battle: true })` und
// `buildTeamMeetingJob` aus `battle.mjs`. `promptFor` bleibt fuer die
// Pflichtstufen zustaendig.
export function optionalStartStages({ battle = false } = {}) {
  return battle ? [BATTLE_STAGE] : []
}

export function missionStartStage({ battle = false } = {}) {
  return battle ? BATTLE_STAGE : MISSION_STAGES[0]
}

// Welche Spezialisten eine Stufe tatsaechlich braucht. Vorher war das nur ein
// Satz Prosa ("adversarial pruefen") bei identischer Rollenmenge fuer alle
// Stufen; jetzt steht die Rollenabsicht im Prompt und der Graph kann sie tragen.
const STAGE_ROLES = {
  'team-meeting': BATTLE_STAGE.panel,
  plan: ['thinker', 'atomizer'],
  'plan-review': ['evil-twin', 'red-team', 'static-analyst'],
  implement: ['code-researcher', 'code-searcher', 'editor', 'crosscheck', 'test-agent'],
  'adversarial-review': ['red-team', 'static-analyst', 'crosscheck'],
  harden: ['editor', 'test-agent', 'static-analyst'],
  'final-gate': ['crosscheck', 'static-analyst'],
  push: [],
}

// Jede Kuerzung traegt ihren Grund und ihre Groesse. Ein Auszug ohne Marker
// ist eine Luege ueber die Vollstaendigkeit.
export function cutMarked(text, limit) {
  if (text.length <= limit) return text
  return `${text.slice(0, limit)}\n[… ${text.length - limit} Zeichen gekuerzt; vollstaendig in jobs.result]`
}

// `step` ist der Plandatensatz dieser Stufe (mission_steps). Bis Phase 2 wurde
// er nach dem Plan geschrieben und nie gelesen: `expected_result` und
// `acceptance` standen 18/18 in der Tabelle und in keinem Prompt. Der Schritt
// gewinnt gegen die Mission — er ist die konkrete Abnahme dieser Stufe; die
// Mission ist der Fallback, wenn der Plan keinen Schritt nennt.
export function promptFor(mission, index, previous = [], step = null) {
  const stage = MISSION_STAGES[index]
  const roles = STAGE_ROLES[stage.id] || []
  const shape = mission.work_shape || mission.workShape || 'standard'
  const acceptance = String(step?.acceptance || mission.acceptance || '').trim()
  const history = previous.length
    ? previous.map((p) => `- ${p.stage}: ${cutMarked(String(p.result || ''), 4000)}`).join('\n')
    : '- keine Vorphase'
  // Die Plan-Stufe bekommt den mechanischen Split der Runtime als Startpunkt.
  // Das ist kein Modellaufruf; die semantische Ergaenzung bleibt dem Atomizer
  // mit Budget vorbehalten.
  const mechanical = stage.id === 'plan'
    ? splitMechanical(mission.goal, { context: mission.scope })
    : null
  const splitLines = !mechanical ? [] : mechanical.ok ? [
    '',
    'MECHANISCHER SPLIT DER RUNTIME (deterministisch, ohne Modell):',
    ...mechanical.steps.map((step) => `- ${step.id}: ${step.title}${step.depends_on.length ? ` (nach ${step.depends_on.join(', ')})` : ''}`),
    `Herkunft: ${mechanical.confidence}. Nutze diesen Split, wenn er das Ziel abdeckt.`,
    'Nur wenn er nachweislich nicht reicht, darf der Atomizer semantisch ergänzen — nur mit Budget.',
    '',
  ] : [
    '',
    `MECHANISCHER SPLIT: keine belastbare Zerlegung (${mechanical.reason}).`,
    'Der Atomizer darf nur mit Budget semantisch ergänzen. Ohne Budget bleibt die Zerlegung offen.',
    '',
  ]
  // Rechte stehen als Zustand direkt nach dem Ziel: bevor der Agent ueber
  // Aufgaben nachdenkt, weiss er, womit er arbeiten darf. Fehlt der Preflight
  // (Altbestand), bleibt der Prompt wie vorher — keine erfundene Erlaubnis.
  const rights = preflightBlock(mission.rights)
  // Die gepruefte Basis steht im Prompt. Ohne diesen Satz arbeitet das Modell
  // auf einem Stand, den niemand genannt hat.
  const baseline = baselineNote(mission.id)
  return [
    `AUTONOME MISSION ${mission.id} · STUFE ${index + 1}/${MISSION_STAGES.length}: ${stage.title}`,
    '',
    `CEO-ZIEL: ${mission.goal}`,
    `ARBEITSFORM: ${shape} — ${shapeGuide(shape)}`,
    ...(rights ? ['', rights] : []),
    ...(baseline ? ['', baseline] : []),
    '',
    ...(mission.scope ? [`SCOPE (Revision ${mission.revision || 1}): ${mission.scope}`] : []),
    ...(step?.title ? [`PLAN-SCHRITT: ${step.title}`] : []),
    ...(step?.purpose ? [`ZWECK: ${step.purpose}`] : []),
    ...(step?.expected_result ? [`ERWARTETES ERGEBNIS: ${step.expected_result}`] : []),
    ...(acceptance ? [`ABNAHME: ${acceptance}`] : []),
    '',
    `AUFTRAG DIESER STUFE: ${stage.instruction}`,
    '',
    ...splitLines,
    'Du bist der Lead Developer und Projektmanager. Du löst nichts selbst: du delegierst per dispatch_job (einzeln) oder dispatch_jobs (1–12 Jobs atomar) an einen Abteilungsmanager; dieser delegiert an Teamleads; Teamleads an Entwickler/QA.',
    `Rollen fuer diese Stufe (ueber die Ebenen): ${roles.length ? roles.join(', ') : 'keine (Gate-Stufe)'}.`,
    'Pflicht: scope und acceptance im Contract. Die Stufe ist erst fertig, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist.',
    'Pflicht: mindestens EIN Zwischenbericht pro Stufe per report_progress — sobald der erste Kind-Job terminal ist oder ein Blocker auftaucht. Ein Bericht ohne Delegation zaehlt nicht.',
    'Der Nutzer kann dir jederzeit eine NACHRICHT schicken; sie kommt als User-Message. Behandle sie als verbindliche Scope-Korrektur: passe die Delegation an, statt den alten Auftrag zu wiederholen. Aenderst du den Scope dadurch, gehoert das in den Contract.',
    'Was nicht in dein Prompt-Budget passt, wird als ausgelassen markiert. Lies es per read_job_result (Jobs deines Auftragsbaums), statt es zu erfinden.',
    'Kein Push in dieser Stufe. Keine erfundenen Testergebnisse.',
    '',
    'BISHERIGE STUFEN:',
    history,
  ].join('\n')
}

export function stageRows(missionId) {
  return all('SELECT * FROM mission_stages WHERE mission_id = ? ORDER BY rowid ASC', missionId)
}

export function stageOutputs(jobId) {
  const rows = all(
    `WITH RECURSIVE tree(id) AS (
       SELECT id FROM jobs WHERE id = ?
       UNION ALL
       SELECT j.id FROM jobs j JOIN tree t ON j.parent_id = t.id
     )
     SELECT id, role, state, result_preview FROM jobs WHERE id IN (SELECT id FROM tree) AND result_preview <> ''
     ORDER BY rowid ASC`,
    jobId,
  )
  const budget = 8000
  const markerReserve = 700
  let total = 0
  const parts = []
  const omitted = []
  for (const row of rows) {
    const text = cutMarked(String(row.result_preview || ''), 1600)
    if (!text) continue
    const line = `[${row.role}] ${text}`
    // Frueher: break. Ab dem sechsten Ergebnis fiel der Rest still raus, und
    // die naechste Stufe hielt den Auszug fuer den ganzen Baum.
    if (total + line.length > budget - markerReserve) {
      omitted.push(`${row.role}:${row.id}/${row.state}`)
      continue
    }
    parts.push(line)
    total += line.length
  }
  if (omitted.length) {
    parts.push(`[${omitted.length} ERGEBNISSE AUSGELASSEN: ${omitted.join(', ')} — vollstaendig in jobs.result des jeweiligen Jobs. Als offen behandeln, nicht als erledigt.]`)
  }
  return parts.join('\n')
}
