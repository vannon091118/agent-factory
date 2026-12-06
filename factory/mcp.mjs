// MCP-Server (stdio, JSON-RPC 2.0). Kein SDK, keine Abhaengigkeit.
// Startet den Daemon bei Bedarf selbst und spricht danach nur HTTP.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import readline from 'node:readline'
import { config } from './lib/store.mjs'

const PORT = Number(process.env.FACTORY_PORT || config.port || 7717)
const BASE = `http://127.0.0.1:${PORT}`

const TOOLS = [
  {
    name: 'factory_status',
    description: 'Status des Daemons: laufender Job, Queue, letzte Jobs, Board-Zaehler, Rollenmodi.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'factory_enqueue',
    description: 'Stellt einen Agentenjob in die Queue (sequenziell, ein Worker).',
    inputSchema: {
      type: 'object',
      properties: {
        role: { type: 'string', description: 'Rollenname aus factory/roles' },
        task: { type: 'string', description: 'Der Auftrag' },
        context: { type: 'string', description: 'Optionaler fester Kontextrahmen' },
        model: { type: 'string', description: 'Optionales Modell' },
      },
      required: ['role', 'task'],
    },
  },
  {
    name: 'factory_job',
    description: 'Einzelnen Job samt Ergebnis-Vorschau und Contract lesen.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
  {
    name: 'factory_mission',
    description: 'Startet eine autonome Mission (Planung, Review, Implementierung, Haertung, Endabnahme) ueber den persistenten Orchestrator. Push wird ohne Repo/Freigabe als blocked gemeldet, nicht ausgefuehrt.',
    inputSchema: {
      type: 'object',
      properties: {
        goal: { type: 'string', description: 'CEO-Ziel' },
        sessionId: { type: 'string', description: 'Aktive Session-ID' },
      },
      required: ['goal', 'sessionId'],
    },
  },
  {
    name: 'factory_session',
    description: 'Neue Session fuer externe A-Agenten anlegen; die ID wird fuer factory_mission gebraucht.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Session-Name, 1-80 Zeichen' },
        project: { type: 'string', description: 'Optionaler Projektname' },
        budgetBytes: { type: 'integer', description: 'Optionales Byte-Budget' },
      },
      required: ['name'],
    },
  },
  {
    name: 'factory_missions',
    description: 'Autonome Missionen und ihren Stufenstand lesen.',
    inputSchema: { type: 'object', properties: { limit: { type: 'integer' } } },
  },
  {
    name: 'factory_board_read',
    description: 'Board-Threads abrufen. Mit role wird der Abruf als solcher festgehalten (nicht als gelesen).',
    inputSchema: {
      type: 'object',
      properties: { role: { type: 'string', description: 'Rolle, die abruft' } },
    },
  },
  {
    name: 'factory_board_ack',
    description: 'Lesebestaetigung fuer einen Thread abgeben. Erst danach gilt die Nachricht als gelesen.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string' },
        role: { type: 'string', description: 'Rolle, die gelesen hat' },
      },
      required: ['threadId', 'role'],
    },
  },
  {
    name: 'factory_agents',
    description: 'Agenteninstanzen mit Owner, Status und Historie lesen.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'factory_agent_spawn',
    description: 'Neue Agenteninstanz fuer eine Rolle spawnen. Die bisherige Instanz wird in den Ruhestand versetzt (Swap).',
    inputSchema: {
      type: 'object',
      properties: {
        role: { type: 'string' },
        owner: { type: 'string', description: 'Owner, Standard main' },
        parallel: { type: 'boolean', description: 'true laesst die bisherige Instanz aktiv (mehrere Agenten je Rolle)' },
      },
      required: ['role'],
    },
  },
  {
    name: 'factory_agent_retire',
    description: 'Agenteninstanz aus dem aktiven Schwarm nehmen; die Historie bleibt erhalten.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
  {
    name: 'factory_role_swap',
    description: 'Rolle zur Laufzeit einwechseln (erscheint sofort im Schwarm) oder entfernen. Ohne prompt wird eine Vorlage benutzt, mit from eine bestehende Rolle kopiert.',
    inputSchema: {
      type: 'object',
      properties: {
        role: { type: 'string', description: 'Rollenname: 2-32 Zeichen, a-z, 0-9, Bindestrich' },
        prompt: { type: 'string', description: 'Optionaler Rollenprompt' },
        from: { type: 'string', description: 'Optional: bestehende Rolle als Vorlage' },
        remove: { type: 'boolean', description: 'true entfernt die Rolle wieder' },
      },
      required: ['role'],
    },
  },
  {
    name: 'factory_board_post',
    description: 'Beitrag im Agent-Board anlegen. mentions erzeugt Pings an andere Rollen.',
    inputSchema: {
      type: 'object',
      properties: {
        author: { type: 'string' },
        role: { type: 'string' },
        title: { type: 'string' },
        body: { type: 'string' },
        mentions: { type: 'array', items: { type: 'string' } },
      },
      required: ['body'],
    },
  },
  {
    name: 'factory_board_comment',
    description: 'Antwort als Kommentar in einen Board-Thread schreiben.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string' },
        author: { type: 'string' },
        body: { type: 'string' },
      },
      required: ['threadId', 'body'],
    },
  },
  {
    name: 'factory_trace',
    description: 'Letzte Trace-Ereignisse (Tool-Calls, Reads, Edits, Routing, Anpassungen).',
    inputSchema: {
      type: 'object',
      properties: { limit: { type: 'integer' } },
    },
  },
  {
    name: 'factory_route',
    description: 'Routing-Zustand: RPM je Schluessel, gelerntes Limit, Cooldown, Latenz.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'factory_runs',
    description: 'Laeufe des Daemons (Host oder Container) mit Start, Ende und Jobzahl — zum Vergleichen.',
    inputSchema: { type: 'object', properties: { limit: { type: 'integer' } } },
  },
  {
    name: 'factory_patches',
    description: 'Atomare Patch-Schnittstelle (Operator): Patches listen, planen oder anwenden. Der Ziel-Root kommt aus FACTORY_PATCH_ROOT, nie aus diesem Aufruf. apply verlangt den Fingerabdruck eines vorher gelesenen Plans UND FACTORY_PATCH_MCP_APPLY=1; ohne beides kein Schreibzugriff per MCP.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'plan', 'apply'], description: 'list, plan oder apply' },
        id: { type: 'string', description: 'Patch-ID, z. B. 001-cozy-runtime' },
        plan: { type: 'string', description: 'Fingerabdruck aus plan; fuer apply Pflicht' },
      },
      required: ['action'],
    },
  },
]

async function api(path, options = {}) {
  // Die HTTP-Grenze verlangt auf exponierter Bindung einen Token; ohne diesen
  // Header war jeder MCP-Write dort 403. Der Wert bleibt in der Umgebung und
  // wird nie geloggt oder zurueckgegeben.
  const token = String(process.env.FACTORY_TOKEN || '').trim()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(30000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

function ensureDaemon() {
  // Im Container gibt es genau einen Daemon. Autostart wuerde einen zweiten Worker
  // auf dasselbe Volume setzen — deshalb dort hart aus.
  if (process.env.FACTORY_NO_AUTOSTART === '1') return false
  const check = spawnSync(process.execPath, [fileURLToPath(new URL('./server.mjs', import.meta.url)), '--ensure'], {
    encoding: 'utf8',
    timeout: 20000,
  })
  return check.status === 0
}

function send(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`)
}

async function callTool(name, args) {
  switch (name) {
    case 'factory_status':
      return api('/api/status')
    case 'factory_enqueue':
      return api('/api/jobs', { method: 'POST', body: JSON.stringify(args) })
    case 'factory_job':
      return api(`/api/jobs/${encodeURIComponent(args.id)}`)
    case 'factory_mission':
      return api('/api/missions', { method: 'POST', body: JSON.stringify({ goal: args.goal, sessionId: args.sessionId }) })
    case 'factory_session':
      return api('/api/sessions', { method: 'POST', body: JSON.stringify({ name: args.name, project: args.project, budgetBytes: args.budgetBytes }) })
    case 'factory_missions':
      return api(`/api/missions?limit=${Number(args.limit || 30)}`)
    case 'factory_board_read': {
      const board = await api('/api/board')
      if (!args.role) return board
      for (const thread of board.threads || []) {
        const own = (thread.pings || []).filter((p) => p.role === args.role && p.state !== 'done')
        if (own.length) await api(`/api/board/${encodeURIComponent(thread.id)}/fetch`, {
          method: 'POST',
          body: JSON.stringify({ role: args.role }),
        })
      }
      return api('/api/board')
    }
    case 'factory_board_ack':
      return api(`/api/board/${encodeURIComponent(args.threadId)}/read`, {
        method: 'POST',
        body: JSON.stringify({ role: args.role }),
      })
    case 'factory_agents':
      return api('/api/agents')
    case 'factory_agent_spawn':
      return api('/api/agents', { method: 'POST', body: JSON.stringify({ role: args.role, owner: args.owner, parallel: args.parallel }) })
    case 'factory_agent_retire':
      return api(`/api/agents/${encodeURIComponent(args.id)}/retire`, { method: 'POST' })
    case 'factory_role_swap':
      if (args.remove) return api(`/api/roles/${encodeURIComponent(args.role)}`, { method: 'DELETE' })
      return api('/api/roles', {
        method: 'POST',
        body: JSON.stringify({ role: args.role, prompt: args.prompt, from: args.from }),
      })
    case 'factory_board_post':
      return api('/api/board', { method: 'POST', body: JSON.stringify(args) })
    case 'factory_board_comment':
      return api(`/api/board/${encodeURIComponent(args.threadId)}/comments`, {
        method: 'POST',
        body: JSON.stringify({ author: args.author, body: args.body }),
      })
    case 'factory_trace':
      return api(`/api/trace?limit=${Number(args.limit || 50)}`)
    case 'factory_route':
      return api('/api/routing')
    case 'factory_runs':
      return api(`/api/runs?limit=${Number(args.limit || 20)}`)
    case 'factory_patches':
      if (args.action === 'list') return api('/api/patches')
      if (args.action === 'plan') {
        return api('/api/patches/plan', { method: 'POST', body: JSON.stringify({ id: args.id }) })
      }
      if (args.action === 'apply') {
        // MCP ist ein Modellpfad. Schreiben bleibt eine ausdrueckliche
        // Betreiberentscheidung, nicht die Folge eines vorhandenen Roots.
        if (process.env.FACTORY_PATCH_MCP_APPLY !== '1') {
          throw new Error('apply per MCP ist gesperrt: FACTORY_PATCH_MCP_APPLY=1 setzen (Betreiber) oder die HTTP-API mit Plan-Fingerabdruck nutzen')
        }
        return api('/api/patches/apply', {
          method: 'POST',
          body: JSON.stringify({ id: args.id, plan: args.plan }),
        })
      }
      throw new Error(`Unbekannte Patch-Aktion: ${args.action}`)
    default:
      throw new Error(`Unbekanntes Tool: ${name}`)
  }
}

const rl = readline.createInterface({ input: process.stdin })

rl.on('line', async (line) => {
  const text = line.trim()
  if (!text) return
  let msg
  try {
    msg = JSON.parse(text)
  } catch {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
  }

  if (msg.method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'factory-daemon', version: '0.1.0' },
      },
    })
  }

  if (msg.method === 'notifications/initialized' || msg.id === undefined) return

  if (msg.method === 'tools/list') {
    return send({ jsonrpc: '2.0', id: msg.id, result: { tools: TOOLS } })
  }

  if (msg.method === 'tools/call') {
    const name = msg.params?.name
    const args = msg.params?.arguments || {}
    try {
      const result = await callTool(name, args)
      return send({
        jsonrpc: '2.0',
        id: msg.id,
        result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] },
      })
    } catch (error) {
      if (String(error.cause?.code || error.message).includes('ECONNREFUSED')) {
        ensureDaemon()
        try {
          const result = await callTool(name, args)
          return send({
            jsonrpc: '2.0',
            id: msg.id,
            result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] },
          })
        } catch (second) {
          return send({
            jsonrpc: '2.0',
            id: msg.id,
            result: { content: [{ type: 'text', text: `Daemon nicht erreichbar: ${second.message}` }], isError: true },
          })
        }
      }
      return send({
        jsonrpc: '2.0',
        id: msg.id,
        result: { content: [{ type: 'text', text: `Fehler: ${error.message}` }], isError: true },
      })
    }
  }

  send({ jsonrpc: '2.0', id: msg.id ?? null, error: { code: -32601, message: `Methode unbekannt: ${msg.method}` } })
})
