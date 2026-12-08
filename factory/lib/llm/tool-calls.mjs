// Ausfuehrung der Tool-Calls eines Modellschritts. Reine Verschiebung aus
// `llm.mjs`: gleiche Reihenfolge, gleiche Traces.
//
// Zwei dokumentierte Defekte sind hier behoben (Suite:
// `factory/test/tool-calls.mjs`, alter Code dort 6 Fehler):
//   1. `catch { args = {} }` liess unparsebare Argumente still zu einem leeren
//      Objekt werden — das Werkzeug lief und antwortete mit "EISDIR" oder
//      "Pfad ausserhalb". Das Modell korrigierte dann den Pfad statt sein JSON.
//      Jetzt: kein Werkzeugaufruf, Nachricht
//      `{error:'tool_arguments_not_json', raw:<max 200 Zeichen>, ...}` + Trace.
//      Das ist eine sichtbare Verhaltensaenderung, kein stiller Wechsel.
//   2. `JSON.stringify(result).slice(0, 30000)` schickte bei Ueberschreitung
//      abgeschnittenes, ungueltiges JSON als Tool-Nachricht. Jetzt:
//      `{truncated:true, bytes:<n>, preview:<string>}` — weiter JSON, weiter
//      parsebar, und die Kappung ist sichtbar statt heimlich.
// Kleine Ergebnisse bleiben byte-identisch (`JSON.stringify(result)`).
//
// Rueckmeldung aus dem Evil-Twin-Review: die Grenze wurde zunaechst in
// UTF-16-Zeichen geprueft (`serialized.length`). Bei Nicht-ASCII gehen damit
// bis zu dreimal so viele Bytes an das Modell, wie das Limit erlaubt
// (16000 x 'ä' = 32002 Bytes, aber nur 16002 Zeichen). Deshalb entscheidet
// jetzt `Buffer.byteLength(..., 'utf8')`, und der Preview wird ebenfalls in
// Bytes geschnitten (ohne Surrogatpaare zu zerteilen), bis die gesamte
// Tool-Nachricht wieder unter dem Byte-Limit liegt.
import { execTool } from '../tools.mjs'
import { get } from '../db.mjs'
import { trace } from '../trace.mjs'
import { emitStage } from '../events/emit.mjs'

// Grenze in **Bytes** (UTF-8), nicht in UTF-16-Zeichen. `TOOL_RESULT_LIMIT`
// ist die Obergrenze der gesamten Tool-Nachricht, `TOOL_RESULT_PREVIEW_LIMIT`
// die Obergrenze des Preview-Strings (Zeichen *und* Bytes werden geprueft).
export const TOOL_RESULT_LIMIT = 30000
export const TOOL_RESULT_PREVIEW_LIMIT = 20000
export const TOOL_ARGS_RAW_LIMIT = 200

// Schneidet auf hoechstens `maxBytes` UTF-8-Bytes, ohne eine Sequenz (und
// damit ein Surrogatpaar) zu zerteilen. Ruckt dazu vom Schnittpunkt zurueck,
// solange das naechste Byte ein Continuation-Byte ist.
export function utf8Slice(text, maxBytes) {
  const buffer = Buffer.from(String(text ?? ''), 'utf8')
  if (buffer.length <= maxBytes) return buffer.toString('utf8')
  let end = Math.max(0, Math.floor(maxBytes))
  while (end > 0 && (buffer[end] & 0xc0) === 0x80) end -= 1
  return buffer.subarray(0, end).toString('utf8')
}

export function toolResultContent(result) {
  let serialized
  try {
    serialized = JSON.stringify(result) ?? 'null'
  } catch (error) {
    return JSON.stringify({ fehler: 'result_not_serializable', grund: error.message })
  }
  const bytes = Buffer.byteLength(serialized, 'utf8')
  if (bytes <= TOOL_RESULT_LIMIT) return serialized
  // JSON-Escaping kann den Preview wieder aufblaehen (Anfuehrungszeichen,
  // Backslashes, Steuerzeichen). Deshalb wird der Preview in Bytes geschnitten
  // und anschliessend verkleinert, bis die ganze Nachricht unter dem Limit
  // liegt — die Grenze gilt fuer das, was das Modell tatsaechlich liest.
  let previewBytes = Math.min(TOOL_RESULT_PREVIEW_LIMIT, TOOL_RESULT_LIMIT)
  let payload = buildTruncated(serialized, bytes, previewBytes)
  while (TOOL_RESULT_LIMIT < Buffer.byteLength(payload, 'utf8') && previewBytes > 0) {
    previewBytes = Math.floor(previewBytes * 0.9)
    payload = buildTruncated(serialized, bytes, previewBytes)
  }
  return payload
}

function buildTruncated(serialized, bytes, previewBytes) {
  return JSON.stringify({
    truncated: true,
    bytes,
    preview: utf8Slice(serialized, previewBytes),
  })
}

function toolArgsErrorContent(raw) {
  const text = String(raw ?? '')
  const payload = { error: 'tool_arguments_not_json', raw: text.slice(0, TOOL_ARGS_RAW_LIMIT) }
  if (text.length > TOOL_ARGS_RAW_LIMIT) {
    payload.rawTruncated = true
    payload.rawBytes = Buffer.byteLength(text, 'utf8')
  }
  return JSON.stringify(payload)
}

export async function runToolCalls(calls, { messages, role, jobId, sessionId, workspaceRoot, workspaceName, workspaceReadOnly }) {
  for (const call of calls) {
    const name = call.function?.name
    const rawArgs = call.function?.arguments
    let args = {}
    let argsInvalid = false
    try {
      const parsed = JSON.parse(rawArgs || '{}')
      // Ein Top-Level-Wert, der kein Objekt ist, kann keine benannten Argumente
      // tragen (`null`, Zahl, String, Array). Das ist derselbe Fehlerfall.
      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) argsInvalid = true
      else args = parsed
    } catch {
      argsInvalid = true
    }

    if (argsInvalid) {
      await trace('tool.call', {
        jobId,
        role,
        werkzeug: name,
        ziel: '',
        ok: false,
        fehler: 'tool_arguments_not_json',
      })
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: toolArgsErrorContent(rawArgs),
      })
      continue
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
    const toolStarted = performance.now()
    try {
      result = await execTool(name, args, { role, jobId, sessionId, workspaceRoot, workspaceName, workspaceReadOnly, approvals })
      emitStage('tool', performance.now() - toolStarted, { jobId, sessionId, role, extra: { tool: name, ok: true } })
      await trace('tool.call', {
        jobId,
        role,
        werkzeug: name,
        ziel: args.path || args.pattern || '',
        ok: true,
      })
    } catch (error) {
      emitStage('tool', performance.now() - toolStarted, { jobId, sessionId, role, extra: { tool: name, ok: false } })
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
      content: toolResultContent(result),
    })
  }
}
