// OpenAI-kompatibler Stub fuer den Docker-E2E-Lauf. Er laeuft auf dem Host und
// ist ueber host.docker.internal aus dem Container erreichbar. Jeder Job macht
// einen Werkzeugaufruf; Manager delegieren zuerst einen Kindjob. Danach liefert
// der Stub einen Contract, damit die echte Queue und der Contract-Gate-Pfad
// durchlaufen werden.
import http from 'node:http'

const HOST = process.env.STUB_HOST || '0.0.0.0'
const PORT = Number(process.env.STUB_PORT || 0)
const MODEL = process.env.STUB_MODEL || 'docker-stub-model'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const HIERARCHY = {
  orchestrator: 'department-manager',
  'department-manager': 'team-lead',
  'team-lead': 'code-researcher',
}

function roleFrom(messages) {
  const text = (messages || []).map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n')
  const matches = [...text.matchAll(/role="([a-z0-9-]+)"/g)]
  return matches.length ? matches[matches.length - 1][1] : 'thinker'
}

function contractFor(role, messages = []) {
  const allText = messages.map((message) => (typeof message.content === 'string' ? message.content : '')).join('\n')
  const toolText = messages.filter((message) => message.role === 'tool').map((message) => String(message.content || '')).join('\n')
  const marker = /FACTORY_WORKSPACE=([A-Za-z0-9_-]+)/.exec(toolText)
  // Das Board nennt die tatsaechlichen Rollen. Der Stub waehlt eine fremde
  // Statusrolle, statt sich selbst zu pruefen; sonst scheitert der Contract
  // genau dann, wenn ein anderer Agent bereits auf dem Board steht.
  const statusRoles = [...allText.matchAll(/^- ([a-z0-9-]+) \((active|idle|working|blocked|done|waiting|retired)\)/gm)].map((match) => match[1])
  const checkedRole = (role === 'orchestrator' && process.env.STUB_ORCHESTRATOR_CHECK) || statusRoles.find((entry) => entry !== role) || statusRoles[0] || role
  const board = {
    state: 'idle',
    summary: `Docker-E2E: ${role} hat den Auftrag abgeschlossen.`,
    openTasks: [],
    knownIssues: [],
    checked: [checkedRole],
    handoff: 'Keine offenen Punkte.',
  }
  const contract = {
    version: /CONTRACT-V2(?:\b|:)/i.test(allText) ? 2 : 1,
    role,
    status: 'complete',
    summary: `Docker-E2E-Stub fuer ${role}: Pfad und Contract sind durchlaufen.${marker ? ` Workspace-Marker=${marker[1]}` : ''}`,
    evidence: [marker ? `WORKSPACE_MARKER.txt:1 ${marker[0]}` : 'factory/config.json:1'],
    board,
  }
  if (['thinker', 'atomizer', 'orchestrator', 'department-manager', 'team-lead'].includes(role)) {
    contract.scope = 'Nur den zugewiesenen Docker-E2E-Auftrag pruefen.'
    contract.acceptance = 'Contract und Job sind sichtbar gespeichert.'
  }
  if (role === 'crosscheck' || role === 'red-team') {
    contract.verdict = 'pass_with_notes'
    contract.findings = []
  }
  return contract
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url.startsWith('/v1/models')) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ data: [{ id: MODEL, object: 'model' }] }))
    return
  }

  // Gezielte Provider-Stoerung fuer den Mehrturn-Fall: Der bevorzugte
  // Provider bekommt einen echten HTTP-429, der Router muss selbst auf den
  // konfigurierten Fallback wechseln. Kein Router-Mock.
  const auth = String(req.headers.authorization || '')
  if (process.env.STUB_FAIL_AUTH && auth.includes(process.env.STUB_FAIL_AUTH)) {
    res.writeHead(Number(process.env.STUB_FAIL_STATUS || 429), {
      'Content-Type': 'application/json',
      'Retry-After': '0',
    })
    res.end(JSON.stringify({ error: { message: 'injizierter Provider-Fehler', type: 'rate_limit_error' } }))
    return
  }
  if (!req.url.startsWith('/v1/chat/completions')) {
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: { message: 'unbekannter Stub-Pfad' } }))
    return
  }

  let raw = ''
  for await (const chunk of req) raw += chunk
  let body = {}
  // Testaufbau: Fehler absichtlich ignoriert
  try { body = JSON.parse(raw) } catch {}
  const messages = body.messages || []
  const role = roleFrom(messages)
  const afterTool = messages.some((m) => m.role === 'tool')
  const hasRead = messages.some((m) => m.role === 'assistant' && Array.isArray(m.tool_calls) && m.tool_calls.some((call) => call.function?.name === 'read_file'))
  const hasWrite = messages.some((m) => m.role === 'assistant' && Array.isArray(m.tool_calls) && m.tool_calls.some((call) => call.function?.name === 'write_file'))
  let message
  if (!afterTool && process.env.STUB_BATCH_ROLE === role) {
    // Eigener Fall fuer den atomaren Tool-Batch: zwei gleichrangige Kinder in
    // einem einzigen Modell-Tool-Call, nicht zwei getrennte dispatch_job-Calls.
    message = {
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `docker-batch-${role}-${Date.now()}`,
        type: 'function',
        function: {
          name: 'dispatch_jobs',
          arguments: JSON.stringify({
            jobs: [
              { role: 'department-manager', task: 'BATCH-TOOL-CHILD-A: pruefe Session und Routing.', acceptance: 'Session und Routing sind mit Trace belegt.' },
              { role: 'department-manager', task: 'BATCH-TOOL-CHILD-B: pruefe Board und Contract.', acceptance: 'Board und Contract sind mit Trace belegt.' },
            ],
            context: `Elternrolle ${role}; atomarer Docker-Batch.`,
          }),
        },
      }],
    }
  } else if (!afterTool && HIERARCHY[role]) {
    const child = HIERARCHY[role]
    message = {
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `docker-${role}-${Date.now()}`,
        type: 'function',
        function: {
          name: 'dispatch_job',
          arguments: JSON.stringify({
            role: child,
            task: `Docker-E2E-Unterauftrag fuer ${child}. role="${child}"`,
            context: `Elternrolle ${role}; Docker-E2E-Kette.`,
          }),
        },
      }],
    }
  } else if (process.env.STUB_WRITE_PATH && role === 'editor' && !hasWrite) {
    // Der Editor versucht einen echten Schreibzugriff gegen den read-only
    // Workspace. Der erwartete Fehler wird als Trace-Evidenz geprueft.
    message = {
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `docker-write-${Date.now()}`,
        type: 'function',
        function: { name: 'write_file', arguments: JSON.stringify({ path: process.env.STUB_WRITE_PATH, content: 'must not land' }) },
      }],
    }
  } else if (!hasRead) {
    // Auch Manager lesen vor dem Contract einmal den Workspace-Marker. Sonst
    // belegt der Contract nur, dass irgendein Pfad existiert, nicht welcher.
    message = {
      role: 'assistant',
      content: null,
      tool_calls: [{
        id: `docker-read-${Date.now()}`,
        type: 'function',
        function: { name: 'read_file', arguments: JSON.stringify({ path: process.env.STUB_READ_PATH || 'factory/config.json' }) },
      }],
    }
  } else {
    message = {
      role: 'assistant',
      content: `Docker-E2E-Bericht.\n\nCONTRACT:\n\`\`\`json\n${JSON.stringify(contractFor(role, messages), null, 2)}\n\`\`\``,
    }
  }

  await sleep(Number(process.env.STUB_DELAY_MS || 25))
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({
    id: `docker-stub-${Date.now()}`,
    object: 'chat.completion',
    choices: [{ index: 0, message, finish_reason: afterTool ? 'stop' : 'tool_calls' }],
    usage: { prompt_tokens: 10, completion_tokens: 10 },
  }))
})

await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(PORT, HOST, resolve)
})
console.log(`DOCKER_E2E_STUB=${server.address().port}`)
