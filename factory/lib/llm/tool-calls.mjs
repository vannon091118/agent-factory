// Ausfuehrung der Tool-Calls eines Modellschritts. Reine Verschiebung aus
// `llm.mjs`: gleiche Reihenfolge, gleiche Traces, gleiche 30k-Kappung.
import { execTool } from '../tools.mjs'
import { get } from '../db.mjs'
import { trace } from '../trace.mjs'

export async function runToolCalls(calls, { messages, role, jobId, sessionId, workspaceRoot, workspaceName, workspaceReadOnly }) {
  for (const call of calls) {
    const name = call.function?.name
    let args = {}
    try {
      args = JSON.parse(call.function?.arguments || '{}')
    } catch {
      args = {}
    }
    // Die Schreibfreigabe kommt aus dem Job-Datensatz, nicht aus dem Modell:
    // ein Aufruf kann sich seine Freigabe nicht selbst mitbringen.
    let approvals = []
    if (jobId) {
      try {
        const row = get('SELECT approvals FROM jobs WHERE id = ?', jobId)
        approvals = JSON.parse(row?.approvals || '[]')
      } catch { approvals = [] }
    }
    let result
    try {
      result = await execTool(name, args, { role, jobId, sessionId, workspaceRoot, workspaceName, workspaceReadOnly, approvals })
      await trace('tool.call', {
        jobId,
        role,
        werkzeug: name,
        ziel: args.path || args.pattern || '',
        ok: true,
      })
    } catch (error) {
      result = { fehler: error.message }
      await trace('tool.call', {
        jobId,
        role,
        werkzeug: name,
        ziel: args.path || args.pattern || '',
        ok: false,
        fehler: error.message,
      })
    }
    messages.push({
      role: 'tool',
      tool_call_id: call.id,
      content: JSON.stringify(result).slice(0, 30000),
    })
  }
}
