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
      description: 'Liest Textdatei (max 2 MB); offset/limit max 400.',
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
      description: 'Listet Verzeichnis (max 300, sortiert).',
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
      description: 'Sucht rekursiv (max 80 Treffer, Muster ab 2 Zeichen).',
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
      description: 'Schreibt Textdatei (nur Editor, max 1 MB).',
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
      description: 'Ersetzt exakten Text (nur Editor); oldString muss eindeutig sein.',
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
    description: 'Fuehrt node-check/node-test nach test-exec-Freigabe aus.',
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
    description: 'Gibt direktes Kind frei (test-exec/edit/test).',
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
    description: 'Neuer Job fuer fehlgeschlagenes direktes Kind (replaces_job_id).',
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
    description: 'Zwischenbericht ohne Job-Ende; kind=blocker eskaliert nicht.',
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

// Verdraengte Notizen sind nicht verloren. Der Digest nennt ihre IDs; dieses
// Werkzeug liest sie vollstaendig nach — inklusive archivierter Eintraege.
const READ_NOTE_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'read_session_note',
    description: 'Liest Session-Notiz; offset/limit 500-20000.',
    parameters: {
      type: 'object',
      properties: {
        note_id: { type: 'string', description: 'ID der Notiz aus dem Digest-Marker' },
        offset: { type: 'integer', description: 'Zeichenoffset ab 0' },
        limit: { type: 'integer', description: 'Maximale Zeichen (Standard 4000)' },
      },
      required: ['note_id'],
    },
  },
}

// Das vollstaendige Ergebnis eines Kindes bleibt ladbar, auch wenn es nicht in
// das Prompt-Budget gepasst hat. Kein stiller Informationsverlust.
const READ_RESULT_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'read_job_result',
    description: 'Liest volles Job-Ergebnis (max 32 Ebenen).',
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


// ---------------------------------------------------------------------------
// Capability-Resolver: Rolle + Phase + Contract -> erlaubte Werkzeugnamen.
//
// Eine Quelle fuer Prompt-Auswahl und serverseitige Pruefung. Die Rueckgabe
// ist deterministisch (sortierte Namen), damit derselbe Eingang immer dieselbe
// Menge ergibt. Der Contract selbst wandert nur als `contractVersion` durch;
// seine Struktur bleibt Sache des Contract-Pfads (Runtime-Envelope getrennt).
export const CAPABILITY_PHASES = ['plan', 'work', 'review']

export const TOOL_CAPABILITY = {
  read_file: 'read',
  list_dir: 'read',
  search_code: 'read',
  read_session_note: 'read',
  read_job_result: 'read',
  write_file: 'write',
  replace_in_file: 'write',
  run_test: 'test',
  dispatch_job: 'delegate',
  dispatch_jobs: 'delegate',
  release_job: 'delegate',
  repair_job: 'delegate',
  report_progress: 'delegate',
  factory_tool: 'delegate',
}

// Phase schneidet, sie erweitert nicht: was die Rolle nicht hat, gibt keine
// Phase dazu. `plan` heisst lesen und delegieren; `review` heisst lesen,
// pruefen, berichten; Schreiben gibt es nur in `work`.
const PHASE_CAPABILITIES = {
  plan: ['read', 'delegate'],
  work: ['read', 'write', 'test', 'delegate'],
  review: ['read', 'test', 'delegate'],
}

const PLAN_STATUSES = new Set(['plan', 'planning', 'planned', 'draft'])
const REVIEW_STATUSES = new Set(['review', 'reviewing', 'validated', 'verified', 'complete'])

export function phaseForContract(contract) {
  if (!contract || typeof contract !== 'object') return 'work'
  const explicit = String(contract.phase || '').toLowerCase()
  if (CAPABILITY_PHASES.includes(explicit)) return explicit
  const status = String(contract.status || '').toLowerCase()
  if (PLAN_STATUSES.has(status)) return 'plan'
  if (REVIEW_STATUSES.has(status)) return 'review'
  return 'work'
}

export function roleCapabilities(role = '') {
  const roleName = String(role).toLowerCase()
  const caps = new Set(['read'])
  if (WRITE_ROLES.has(roleName)) caps.add('write')
  if (roleName === 'test-agent') caps.add('test')
  if (MANAGER_ROLES.has(roleName)) caps.add('delegate')
  return caps
}

export function resolveCapabilities({ role = '', phase = null, contract = null } = {}) {
  const resolvedPhase = CAPABILITY_PHASES.includes(String(phase || '').toLowerCase())
    ? String(phase).toLowerCase()
    : phaseForContract(contract)
  const roleGranted = roleCapabilities(role)
  const phaseGranted = PHASE_CAPABILITIES[resolvedPhase]
  const capabilities = [...roleGranted].filter((cap) => phaseGranted.includes(cap)).sort()
  const tools = Object.entries(TOOL_CAPABILITY)
    .filter(([, cap]) => capabilities.includes(cap))
    .map(([name]) => name)
    .sort()
  return {
    role: String(role).toLowerCase(),
    phase: resolvedPhase,
    capabilities,
    tools,
    contractVersion: contract && typeof contract === 'object' ? (contract.version ?? null) : null,
    reason: `rolle=${String(role).toLowerCase() || '-'};phase=${resolvedPhase}`,
  }
}

export function toolDefsFor(role = '', options = {}) {
  const allowed = new Set(resolveCapabilities({ role, ...options }).tools)
  const all = buildToolDefs(role)
  return all.filter((def) => allowed.has(def.function?.name))
}

// Die eine interne Fassade. Terminal ist darin kein Freifahrtschein: die
// Ausfuehrung prueft eine persistierte Nutzerfreigabe (factory-tool.mjs).
const FACTORY_TOOL_DEF = {
  type: 'function',
  function: {
    name: 'factory_tool',
    description: 'Manager-Fassade: permissions/request/run_command mit Freigabe; git/gh gesperrt.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['workspace', 'permissions', 'request_permission', 'run_command', 'request_contract_change', 'contract_requests', 'help'] },
        command: { type: 'string', description: 'Nur run_command/request_permission: konkreter Befehl' },
        reason: { type: 'string', description: 'Warum der Zugriff oder die Contract-Anpassung noetig ist' },
        workspace: { type: 'string', description: 'Optionaler Workspace-Name' },
        mission_id: { type: 'string', description: 'Optional bei request_contract_change' },
        scope: { type: 'string', description: 'Optional bei request_contract_change: neuer Scope' },
        acceptance: { type: 'string', description: 'Optional bei request_contract_change: neue Abnahme' },
      },
      required: ['action'],
    },
  },
}

function buildToolDefs(role = '') {
  const roleName = String(role).toLowerCase()
  const defs = WRITE_ROLES.has(roleName) ? [...TOOL_DEFS, ...WRITE_TOOL_DEFS] : [...TOOL_DEFS]
  // Jede Rolle darf nachlesen, was aus ihrem Digest gefallen ist — nicht nur
  // Manager. Die Session-Pruefung sitzt im Handler, nicht in der Rollenliste.
  defs.push(READ_NOTE_TOOL_DEF)
  if (roleName === 'test-agent') defs.push(TEST_TOOL_DEF)
  if (MANAGER_ROLES.has(roleName)) {
    defs.push({
      type: 'function',
      function: {
        name: 'dispatch_job',
        description: `Legt direkten Kind-Job an; Rollen: ${HIERARCHY[roleName].join(', ')}. Ziel, Scope, Abnahme noetig.`,
        parameters: JOB_INPUT_SCHEMA,
      },
    })
    defs.push({
      type: 'function',
      function: {
        name: 'dispatch_jobs',
        description: `Legt 1-12 Kind-Jobs atomar an; Rollen: ${HIERARCHY[roleName].join(', ')}.`,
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
    defs.push(FACTORY_TOOL_DEF)
  }
  return defs
}

// Contract kommt als Objekt oder als JSON-String aus der Job-Zeile. Ein
// kaputter String ist kein Grund fuer einen Deny: dann gilt die Rolle ohne
// Contract-Phase (Work). Die Struktur bleibt beim Contract-Pfad, hier wird
// nur `version`/`status`/`phase` gelesen.
export function contractOrNull(raw) {
  if (!raw) return null
  if (typeof raw === 'object') return raw
  try { return JSON.parse(raw) } catch { return null }
}
