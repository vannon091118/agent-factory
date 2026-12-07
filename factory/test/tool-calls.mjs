// Werkzeugschicht: was das Modell als Tool-Nachricht zurueckbekommt.
//
// Zwei dokumentierte Defekte in `factory/lib/llm/tool-calls.mjs` (die Datei
// liegt unter `llm/`, nicht unter `lib/` — der Auftrag nannte den kuerzeren
// Pfad):
//   1. `catch { args = {} }` — unparsebares Argument-JSON wird still zu einem
//      leeren Objekt, das Werkzeug laeuft trotzdem. Das Modell bekommt dann
//      "EISDIR"/"Pfad ausserhalb" und korrigiert am falschen Ende.
//   2. `JSON.stringify(result).slice(0, 30000)` — bei Ueberschreitung erhaelt
//      das Modell abgeschnittenes, ungueltiges JSON in der Nachricht, die es
//      parsen soll.
//
// Der Fix haelt den Vertrag fuer kleine Ergebnisse byte-identisch (gleiche
// Nachricht wie vorher) und aendert nur die beiden Fehlerfaelle. Diese
// Verhaltensaenderung ist sichtbar: bei kaputten Argumenten wird das Werkzeug
// nicht mehr ausgefuehrt, und bei >30 kB kommt `{truncated,bytes,preview}`
// statt eines String-Schnitts.
import path from 'node:path'
import { mkdir, writeFile, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.tool-calls-data')
const WORK = path.join(ROOT, 'factory', 'test', 'tool-calls-tmp')

await rm(TMP, { recursive: true, force: true })
await rm(WORK, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })
await mkdir(WORK, { recursive: true })
process.env.FACTORY_DATA_DIR = TMP
process.env.FACTORY_DB = path.join(TMP, 'factory.db')

// `read_file` kappt seinen Text selbst bei ~20 kB — damit laesst sich die
// 30-kB-Grenze der Tool-Nachricht nicht erreichen. `list_dir` liefert bis zu
// 300 Eintraege ungekuerzt; mit langen Dateinamen liegt das JSON-Ergebnis
// sicher ueber 30 kB und die Grenze wird real beruehrt.
const BIGDIR = path.join(WORK, 'bigdir')
await mkdir(BIGDIR, { recursive: true })
await Promise.all(Array.from({ length: 300 }, (_, i) =>
  writeFile(path.join(BIGDIR, `f${String(i).padStart(3, '0')}-${'n'.repeat(150)}.txt`), '', { flag: 'w' })))
const SMALL = path.join(WORK, 'small.txt')
await writeFile(SMALL, 'zeile eins\nzeile zwei', 'utf8')

const { runToolCalls, toolResultContent, utf8Slice, TOOL_RESULT_LIMIT } = await import('../lib/llm/tool-calls.mjs')
const { get, closeDb } = await import('../lib/db.mjs')

let checks = 0
let failed = 0
const ok = (name, cond, detail = '') => {
  checks += 1
  if (cond) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

const call = (id, name, args) => ({ id, type: 'function', function: { name, arguments: args } })
const run = async (calls) => {
  const messages = []
  await runToolCalls(calls, { messages, role: 'editor', workspaceRoot: ROOT })
  return messages
}
const parse = (message) => {
  try { return JSON.parse(message.content) } catch { return null }
}

// --- 1. Kaputtes Argument-JSON --------------------------------------------
const brokenRaw = `{"path":"${'x'.repeat(500)}`
const brokenMessages = await run([
  call('call-broken', 'list_dir', brokenRaw),
  call('call-broken-2', 'read_file', '{'),
])
const broken = parse(brokenMessages[0])
ok('tool_calls.broken_args_are_named_not_swallowed',
  broken !== null && broken.error === 'tool_arguments_not_json',
  broken === null ? 'content ist kein JSON' : `error=${broken.error ?? '-'}`)
ok('tool_calls.broken_args_not_executed',
  broken !== null && !('eintraege' in broken) && !('entries' in broken) && !('fehler' in broken),
  broken === null ? '-' : Object.keys(broken).join(','))
ok('tool_calls.broken_args_raw_is_capped',
  broken !== null && typeof broken.raw === 'string' && broken.raw.length <= 200 && broken.rawTruncated === true,
  broken === null ? '-' : `raw=${broken?.raw?.length ?? '-'} truncated=${broken?.rawTruncated}`)
ok('tool_calls.tool_call_id_preserved',
  brokenMessages.length === 2 &&
  brokenMessages[0].tool_call_id === 'call-broken' &&
  brokenMessages[1].tool_call_id === 'call-broken-2' &&
  brokenMessages.every((m) => m.role === 'tool'),
  brokenMessages.map((m) => m.tool_call_id).join(','))
ok('tool_calls.every_tool_message_is_json',
  brokenMessages.every((m) => parse(m) !== null),
  brokenMessages.map((m) => (parse(m) ? 'json' : 'MUELL')).join(','))
const deniedTraces = get(
  "SELECT count(*) AS n FROM events WHERE type = 'tool.call' AND data LIKE '%tool_arguments_not_json%'",
)?.n ?? 0
ok('tool_calls.broken_args_are_traced', Number(deniedTraces) === 2, `events=${deniedTraces}`)

// --- 2. Gueltige Argumente laufen weiter ----------------------------------
const validMessages = await run([call('call-valid', 'list_dir', JSON.stringify({ path: 'factory/lib' }))])
const valid = parse(validMessages[0])
ok('tool_calls.valid_args_still_execute',
  valid !== null && !('error' in valid) && valid.truncated !== true && Array.isArray(valid.eintraege ?? valid.entries ?? valid.items),
  valid === null ? 'kein JSON' : Object.keys(valid).join(','))
const smallMessages = await run([call('call-small', 'read_file', JSON.stringify({ path: path.relative(ROOT, SMALL).split(path.sep).join('/') }))])
const small = parse(smallMessages[0])
// Vertragstreue: ein kleines Ergebnis kommt unveraendert an. `truncated:false`
// ist additiv (die read_file-Kappung traegt das Flag) und kein Kappungsfall.
ok('tool_calls.small_result_unchanged',
  small !== null && small.text === 'zeile eins\nzeile zwei' && small.lines === 2 && small.truncated !== true,
  small === null ? 'kein JSON' : `lines=${small.lines} keys=${Object.keys(small).join(',')}`)

// --- 3. Ergebnis ueber 30 kB ----------------------------------------------
const bigMessages = await run([call('call-big', 'list_dir', JSON.stringify({ path: path.relative(ROOT, BIGDIR).split(path.sep).join('/') }))])
const big = parse(bigMessages[0])
ok('tool_calls.big_result_stays_valid_json',
  big !== null && !('entries' in big),
  big === null ? 'content ist abgeschnittenes JSON (slice)' : Object.keys(big).join(','))
ok('tool_calls.big_result_is_flagged',
  big !== null && big.truncated === true && Number(big.bytes) > 30000 && typeof big.preview === 'string' && big.preview.length > 0,
  big === null ? '-' : `bytes=${big?.bytes} preview=${big?.preview?.length}`)
ok('tool_calls.big_result_fits_the_limit',
  bigMessages[0].content.length <= 30000,
  `content=${bigMessages[0].content.length}`)

// --- 4. Grenze in Bytes, nicht in UTF-16-Zeichen ---------------------------
// Evil-Twin-Befund: `serialized.length` zaehlte Zeichen. 16000 x 'ä' sind
// 16002 Zeichen, aber 32002 Bytes — und gingen ungekappt an das Modell.
const umlautBig = toolResultContent({ s: 'ä'.repeat(16000) })
const umlautBigParsed = JSON.parse(umlautBig)
ok('tool_calls.byte_limit_truncates_multibyte',
  umlautBigParsed.truncated === true &&
  Number(umlautBigParsed.bytes) >= 32000 &&
  typeof umlautBigParsed.preview === 'string' &&
  umlautBigParsed.preview.length > 0,
  `bytes=${umlautBigParsed.bytes} chars=${umlautBigParsed.preview?.length ?? '-'} truncated=${umlautBigParsed.truncated}`)
ok('tool_calls.byte_limit_message_stays_under_limit',
  Buffer.byteLength(umlautBig, 'utf8') <= TOOL_RESULT_LIMIT,
  `contentBytes=${Buffer.byteLength(umlautBig, 'utf8')} limit=${TOOL_RESULT_LIMIT}`)

const umlautSmall = toolResultContent({ s: 'ä'.repeat(10001) })
ok('tool_calls.byte_limit_keeps_small_multibyte_untruncated',
  umlautSmall === JSON.stringify({ s: 'ä'.repeat(10001) }),
  `bytes=${Buffer.byteLength(umlautSmall, 'utf8')}`)

// Exakte Grenze: {"s":"…"} hat 8 Zeichen Geruest, also 29992 'x' = 30000 Bytes.
const exact = JSON.stringify({ s: 'x'.repeat(29992) })
ok('tool_calls.byte_limit_exact_boundary_is_inclusive',
  Buffer.byteLength(exact, 'utf8') === TOOL_RESULT_LIMIT && toolResultContent({ s: 'x'.repeat(29992) }) === exact,
  `bytes=${Buffer.byteLength(exact, 'utf8')}`)
const overParsed = JSON.parse(toolResultContent({ s: 'x'.repeat(29993) }))
ok('tool_calls.byte_limit_one_over_is_truncated',
  overParsed.truncated === true && Number(overParsed.bytes) === TOOL_RESULT_LIMIT + 1,
  `bytes=${overParsed.bytes}`)

ok('tool_calls.non_string_results_still_serialized',
  toolResultContent(42) === '42' && toolResultContent([1, 2]) === '[1,2]' && toolResultContent(null) === 'null',
  `${toolResultContent(42)}|${toolResultContent([1, 2])}|${toolResultContent(null)}`)

// Der Byte-Schnitt darf kein Surrogatpaar zerteilen (sonst Ersatzzeichen im
// JSON, das das Modell als Textfehler liest).
const sliced = utf8Slice('😀'.repeat(10), 11)
ok('tool_calls.preview_cut_keeps_utf8_valid',
  sliced === '😀😀' && !sliced.includes('\ufffd'),
  `len=${sliced.length} bytes=${Buffer.byteLength(sliced, 'utf8')}`)

console.log(`${failed ? 'FAIL' : 'PASS'}  toolCalls (${checks} Pruefungen, ${failed} Fehler)`)
closeDb()
await rm(TMP, { recursive: true, force: true })
await rm(WORK, { recursive: true, force: true })
process.exitCode = failed ? 1 : 0
