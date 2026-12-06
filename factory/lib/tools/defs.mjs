// Tool-Definitionen: das, was dem Modell angeboten wird. Reine Daten und die
// rollenabhaengige Auswahl — keine Datei-, Netz- oder DB-Zugriffe.
import { HIERARCHY, MANAGER_ROLES } from '../dispatch.mjs'
import { WRITE_ROLES } from '../domain/hierarchy.mjs'

const JOB_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    role: { type: 'string', description: 'Direkt untergeordnete Rolle' },
    task: { type: 'string', description: 'Konkreter Auftrag mit Scope und Abnahme' },
    context: { type: 'string', description: 'Optionaler, knapper Eingangskontext' },
    replaces_job_id: { type: 'string', description: 'Optional: ID eines frueheren fehlgeschlagenen direkten Kind-Jobs, den dieser Job repariert' },
  },
  required: ['role', 'task'],
}

export const TOOL_DEFS = [
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Liest eine Textdatei im Projekt. Optional Zeilenfenster.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Pfad relativ zum Projektroot' },
          offset: { type: 'integer', description: 'Startzeile ab 1' },
          limit: { type: 'integer', description: 'Anzahl Zeilen (max 400)' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_dir',
      description: 'Listet Dateien und Ordner eines Verzeichnisses.',
      parameters: {
        type: 'object',
        properties: { path: { type: 'string', description: 'Pfad relativ zum Projektroot' } },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_code',
      description: 'Sucht ein Textmuster rekursiv und liefert Pfad:Zeile mit Kontext.',
      parameters: {
        type: 'object',
        properties: {
          pattern: { type: 'string', description: 'Text oder Regex' },
          glob: { type: 'string', description: 'Optional: Dateiendung wie .mjs' },
        },
        required: ['pattern'],
      },
    },
  },
]

const WRITE_TOOL_DEFS = [
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Schreibt eine Textdatei im Projekt (nur Editor). Pfad relativ zum Projektroot.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          content: { type: 'string' },
        },
        required: ['path', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'replace_in_file',
      description: 'Ersetzt einen exakten Textabschnitt in einer Datei (nur Editor).',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string' },
          oldString: { type: 'string' },
          newString: { type: 'string' },
          replaceAll: { type: 'boolean' },
        },
        required: ['path', 'oldString', 'newString'],
      },
    },
  },
]

const TEST_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'run_test',
    description: 'Fuehrt nach Freigabe test-exec genau eine erlaubte Node-Pruefung aus: node-check (Syntax) oder node-test (Sandbox, Datei unter test/). Kein Shell, keine beliebigen Kommandos.',
    parameters: {
      type: 'object',
      properties: {
        suite: { type: 'string', enum: ['node-check', 'node-test'], description: 'node-check oder node-test' },
        path: { type: 'string', description: 'Relativer Pfad zur Testdatei im Workspace' },
      },
      required: ['suite', 'path'],
    },
  },
}

const RELEASE_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'release_job',
    description: 'Gibt ein direktes Kind explizit frei (test-exec fuer test-agent, edit fuer die Schreibrolle oder test). Nur aktive Kinder derselben Session.',
    parameters: {
      type: 'object',
      properties: {
        job_id: { type: 'string', description: 'ID des direkten Kind-Jobs' },
        scope: { type: 'string', enum: ['test-exec', 'test', 'edit'], description: 'Freigabeumfang' },
        note: { type: 'string', description: 'Kurzer Grund fuer das Trace' },
      },
      required: ['job_id'],
    },
  },
}

const REPAIR_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'repair_job',
    description: 'Legt fuer ein fehlgeschlagenes direktes Kind einen neuen Job mit replaces_job_id an. Kein stiller Retry; der Fehlversuch bleibt sichtbar.',
    parameters: {
      type: 'object',
      properties: {
        job_id: { type: 'string', description: 'ID des fehlgeschlagenen direkten Kind-Jobs' },
        task: { type: 'string', description: 'Optionaler praezisierter Reparaturauftrag' },
        context: { type: 'string', description: 'Optionaler Fehler-/Evidenzkontext' },
      },
      required: ['job_id'],
    },
  },
}

// Ein Manager muss dem Nutzer berichten koennen, ohne seinen Job zu beenden.
// Sonst gibt es nur den End-Contract pro Stufe — und bei Blockade gar nichts.
const REPORT_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'report_progress',
    description: 'Zwischenbericht an den Nutzer, ohne den Job zu beenden. Schreibt in die laufende Mission (falls vorhanden) und sonst ins Forum. Nutze es, sobald ein Kind terminal ist, ein Blocker auftaucht oder du den Scope anpassen musst.',
    parameters: {
      type: 'object',
      properties: {
        body: { type: 'string', description: 'Kurzbericht: was ist erreicht, was ist offen, was ist blockiert' },
        kind: { type: 'string', enum: ['status', 'blocker', 'scope'], description: 'Art des Berichts' },
      },
      required: ['body'],
    },
  },
}

// Das vollstaendige Ergebnis eines Kindes bleibt ladbar, auch wenn es nicht in
// das Prompt-Budget gepasst hat. Kein stiller Informationsverlust.
const READ_RESULT_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'read_job_result',
    description: 'Liest das vollstaendige Ergebnis eines direkten Kind-Jobs (nicht nur die 1600-Zeichen-Vorschau). Pfad- und zeilenweise nachladbar.',
    parameters: {
      type: 'object',
      properties: {
        job_id: { type: 'string', description: 'ID des direkten Kind-Jobs' },
        offset: { type: 'integer', description: 'Zeichenoffset ab 0' },
        limit: { type: 'integer', description: 'Maximale Zeichen (Standard 12000)' },
      },
      required: ['job_id'],
    },
  },
}

export function toolDefsFor(role = '') {
  const roleName = String(role).toLowerCase()
  const defs = WRITE_ROLES.has(roleName) ? [...TOOL_DEFS, ...WRITE_TOOL_DEFS] : [...TOOL_DEFS]
  if (roleName === 'test-agent') defs.push(TEST_TOOL_DEF)
  if (MANAGER_ROLES.has(roleName)) {
    defs.push({
      type: 'function',
      function: {
        name: 'dispatch_job',
        description: `Legt einen untergeordneten Job in derselben Session an. Erlaubte direkte Rollen: ${HIERARCHY[roleName].join(', ')}. Nur delegieren, nicht selbst implementieren.`,
        parameters: JOB_INPUT_SCHEMA,
      },
    })
    defs.push({
      type: 'function',
      function: {
        name: 'dispatch_jobs',
        description: `Legt 1-12 untergeordnete Jobs atomar in derselben Session an. Erlaubte direkte Rollen: ${HIERARCHY[roleName].join(', ')}. Ein ungueltiger Eintrag weist den ganzen Batch ab; nur delegieren, nicht selbst implementieren.`,
        parameters: {
          type: 'object',
          properties: {
            jobs: {
              type: 'array',
              minItems: 1,
              maxItems: 12,
              items: JOB_INPUT_SCHEMA,
            },
            context: { type: 'string', description: 'Optionaler gemeinsamer Eingangskontext' },
          },
          required: ['jobs'],
        },
      },
    })
    defs.push(RELEASE_TOOL_DEF)
    defs.push(REPAIR_TOOL_DEF)
    defs.push(REPORT_TOOL_DEF)
    defs.push(READ_RESULT_TOOL_DEF)
  }
  return defs
}
