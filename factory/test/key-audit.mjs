// Optionaler Key-Audit: jeder Key einzeln, mit Zeitstempel und Fingerprint in
// SQLite - und ohne dass der Wert in Antwort, Trace oder Datenbank landet.
import http from 'node:http'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { rm, mkdir, readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.key-audit')
const PORT = 7831
const VALID_A = 'zai-valid-key-aaaaaaaa'
const VALID_B = 'zai-valid-key-bbbbbbbb'
const BAD = 'zai-bad-key-cccccccc'
const KEYS = [VALID_A, VALID_B, BAD]

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? `  — ${detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? `  — ${detail}` : ''}`)
  }
}

await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })

// Stub: /models antwortet fuer jeden Key mit 200 (wie ein oeffentlicher
// Endpunkt). Nur der authentifizierte Chat-Call entscheidet ueber gueltig.
const seen = []
const stub = http.createServer((req, res) => {
  const auth = String(req.headers.authorization || '')
  seen.push({ url: String(req.url || ''), auth })
  if (String(req.url || '').includes('/models')) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ data: [{ id: 'glm-4.6' }] }))
    return
  }
  if (auth === `Bearer ${VALID_A}` || auth === `Bearer ${VALID_B}`) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: 'ok' } }], usage: { total_tokens: 2 } }))
    return
  }
  res.writeHead(401, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ error: { code: '1000', message: 'Authentication parameter invalid' } }))
})
await new Promise((resolve) => stub.listen(0, '127.0.0.1', resolve))
const stubPort = stub.address().port

const env = {
  ...process.env,
  FACTORY_DATA_DIR: path.relative(ROOT, TMP),
  FACTORY_DB: path.relative(ROOT, path.join(TMP, 'factory.db')),
  FACTORY_ENV_FILE: path.relative(ROOT, path.join(TMP, 'env')),
  FACTORY_PORT: String(PORT),
  FACTORY_HOST: '127.0.0.1',
  FACTORY_PROVIDER: 'zai',
  FACTORY_MODEL: 'glm-4.6',
  FACTORY_RPM_LIMIT: '1000',
  ZAI_API_KEY: KEYS.join(','),
  ZAI_BASE_URL: `http://127.0.0.1:${stubPort}/v1`,
}
delete env.FACTORY_TOKEN
delete env.FACTORY_BASE_URL
delete env.FACTORY_ROUTE_STRATEGY

const daemon = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
})
let daemonLog = ''
// Ein Spawn-Fehler und ein Daemon, der vor dem finally schon tot ist, duerfen
// den Test nicht auf den verify-Timeout (240 s) legen: beides wird gemeldet.
daemon.on('error', (error) => { daemonLog += `spawn: ${error.message}\n` })
daemon.stdout.on('data', (chunk) => { daemonLog += String(chunk) })
daemon.stderr.on('data', (chunk) => { daemonLog += String(chunk) })

const base = `http://127.0.0.1:${PORT}`
const json = async (route, init) => {
  const response = await fetch(base + route, init)
  let body = null
  try {
    body = await response.json()
  } catch {}
  return { status: response.status, body }
}
const post = (route, payload, headers = {}) => json(route, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(payload),
})

async function ready() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(700) })
      if (response.ok) return true
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  return false
}

try {
  ok('audit.health', await ready(), `Port ${PORT}`)

  const first = await post('/api/config/keys/test', { provider: 'zai' })
  const body = first.body || {}
  const results = body.results || []
  ok('audit.scope', first.status === 200 && body.summary?.keys === 3 && body.summary?.providers === 1,
    JSON.stringify(body.summary))

  const byIndex = new Map(results.map((row) => [row.keyIndex, row]))
  ok('audit.per_key_verdict',
    byIndex.get(0)?.verdict === 'valid' && byIndex.get(1)?.verdict === 'valid' && byIndex.get(2)?.verdict === 'invalid',
    [...byIndex.values()].map((row) => `#${row.keyIndex}:${row.verdict}`).join(' '))

  // 200 auf /models beweist nichts: der ungueltige Key hat models=200 und chat=401.
  const bad = byIndex.get(2) || {}
  ok('audit.models_do_not_prove', bad.modelsStatus === 200 && bad.chatStatus === 401 && bad.verdict === 'invalid',
    JSON.stringify({ models: bad.modelsStatus, chat: bad.chatStatus }))

  const fingerprints = results.map((row) => row.fingerprint)
  ok('audit.fingerprint',
    new Set(fingerprints).size === 3 &&
      fingerprints.every((value) => /^sha256:[0-9a-f]{16}$/.test(String(value))) &&
      results.every((row) => row.keyLength === KEYS[row.keyIndex].length),
    fingerprints.join(' '))

  const stamps = results.map((row) => Date.parse(row.checkedAt || ''))
  ok('audit.timestamps',
    stamps.every((value) => Number.isFinite(value)) &&
      new Set(results.map((row) => row.auditId)).size === 1 &&
      Date.parse(body.finishedAt) >= Date.parse(body.startedAt),
    `${body.startedAt} → ${body.finishedAt}`)

  const firstJson = JSON.stringify(body)
  ok('audit.no_secret_response', KEYS.every((key) => !firstJson.includes(key)), `${firstJson.length} Bytes geprueft`)

  // Zweiter Lauf: derselbe Key bekommt dieselbe Identitaet, die Historie waechst.
  const again = await post('/api/config/keys/test', { provider: 'zai', model: 'glm-4.6' })
  ok('audit.second_run',
    again.status === 200 && again.body?.summary?.valid === 2 && again.body?.summary?.invalid === 1,
    JSON.stringify(again.body?.summary))

  const report = await json('/api/config/keys/checks?provider=zai&limit=50')
  const rows = report.body?.checks || []
  const ordered = rows.every((row, index) => index === 0 || Date.parse(rows[index - 1].checkedAt) >= Date.parse(row.checkedAt))
  ok('checks.history', report.status === 200 && rows.length === 6 && ordered,
    `${rows.length} Zeilen, absteigend ${ordered}`)

  const validity = report.body?.validity?.keys || []
  ok('checks.validity', validity.length === 3 && validity.every((entry) => entry.checks === 2),
    validity.map((entry) => `${entry.fingerprint}:${entry.checks}`).join(' '))

  const good = validity.find((entry) => entry.provider === 'zai' && entry.current === 'valid' && entry.validCount === 2)
  const broken = validity.find((entry) => entry.current === 'invalid')
  ok('checks.long_term',
    Boolean(good) && good.lastValidAt && !good.lastInvalidAt &&
      Boolean(broken) && broken.invalidCount === 2 && broken.lastInvalidAt &&
      Date.parse(good.firstCheckedAt) <= Date.parse(good.lastCheckedAt),
    JSON.stringify({ good: good && [good.validCount, good.lastValidAt], broken: broken && [broken.invalidCount, broken.lastInvalidAt] }))

  const otherProvider = await json('/api/config/keys/checks?provider=nvidia')
  const named = await json('/api/config/keys/checks?name=ZAI_API_KEY')
  ok('checks.filter',
    (otherProvider.body?.checks || []).length === 0 && (named.body?.checks || []).length === 6,
    `nvidia=${otherProvider.body?.checks?.length} name=${named.body?.checks?.length}`)

  // Optional heisst optional: ein Konfigurationsaufruf loest keinen Lauf aus.
  const configRead = await json('/api/config')
  const afterRead = await json('/api/config/keys/checks?provider=zai')
  ok('audit.optional', configRead.status === 200 && (afterRead.body?.checks || []).length === 6,
    `${afterRead.body?.checks?.length} Zeilen unveraendert`)

  const unknown = await post('/api/config/keys/test', { provider: 'gibtsnicht' })
  ok('audit.reject_unknown_provider', unknown.status === 400, `HTTP ${unknown.status}`)

  const foreign = await post('/api/config/keys/test', {}, { Origin: 'http://evil.example' })
  ok('audit.reject_origin', foreign.status === 403, `HTTP ${foreign.status}`)

  // Weder Datenbank noch WAL duerfen einen Key im Klartext enthalten.
  const files = [path.join(TMP, 'factory.db'), path.join(TMP, 'factory.db-wal')].filter((file) => existsSync(file))
  const blobs = await Promise.all(files.map((file) => readFile(file)))
  const leaked = blobs.some((blob) => KEYS.some((key) => blob.includes(key)))
  ok('db.no_secret', files.length > 0 && !leaked, `${files.length} Dateien, ${blobs.reduce((sum, blob) => sum + blob.length, 0)} Bytes`)

  ok('audit.three_keys_used', new Set(seen.map((hit) => hit.auth)).size === 3,
    `${seen.length} Stub-Aufrufe`)
} catch (error) {
  failed += 1
  console.log(`FAIL  audit.crash  — ${error.message}`)
  console.log(daemonLog.split('\n').slice(-20).join('\n'))
} finally {
  if (daemon.exitCode === null && daemon.signalCode === null) {
    daemon.kill('SIGTERM')
    await Promise.race([
      new Promise((resolve) => daemon.once('exit', resolve)),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ])
    if (daemon.exitCode === null && daemon.signalCode === null) daemon.kill('SIGKILL')
  }
  await new Promise((resolve) => stub.close(resolve))
  await rm(TMP, { recursive: true, force: true })
}

process.exit(failed === 0 ? 0 : 1)
