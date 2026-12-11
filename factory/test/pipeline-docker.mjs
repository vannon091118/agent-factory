// Nicht im Runner: braucht Docker. Ohne Binary endet `spawnSync docker` mit
// ENOENT (Lauf 2026-12-07: Exit 1, "Docker-Build nicht startbar: spawnSync
// docker ENOENT"); die Containerabnahme bleibt `docker=skip`.
// Pipeline-Smoke-Run gegen den laufenden Docker-Daemon.
// Schreibt keine lokale DB und keine Testartefakte: Jobs und Board liegen im
// Docker-Volume; die Auswertung wird nur auf stdout ausgegeben.
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { mkdirSync, readFileSync } from 'node:fs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const PIPELINE = JSON.parse(readFileSync(path.join(ROOT, 'factory', 'test', 'pipeline-config.json'), 'utf8'))
const COMPOSE_FILE = path.join(ROOT, PIPELINE.composeFile)
// Default fest, pro Checkout uebersteuerbar: zwei parallele Laeufe duerfen sich
// nicht Volume und Host-Port teilen.
const COMPOSE_PROJECT = process.env.COMPOSE_PROJECT_NAME || PIPELINE.composeProject
const HOST_PORT = Number(process.env.FACTORY_HOST_PORT || PIPELINE.hostPort)
const BASE = `http://${PIPELINE.host}:${HOST_PORT}`
const REPO = PIPELINE.fixture
const REPO_IN_CONTAINER = PIPELINE.fixtureInContainer
// E auf Temp binden, nicht auf den Repo-Pfad: ein Testlauf schreibt nicht in
// `factory/workspaces` (nicht ignoriert) und laesst sich danach nicht von
// eigener Arbeit unterscheiden.
const EDIT_WORKSPACE_DIR = path.join(ROOT, 'factory', 'test', '.tmp', 'workspace-edit')
mkdirSync(EDIT_WORKSPACE_DIR, { recursive: true })
const tracked = new Set()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function json(url, options) {
  const response = await fetch(url, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`${url} -> ${response.status} ${data.error || ''}`)
  return data
}

const BOARD_RULE = PIPELINE.boardRule

async function job(role, task, context = '') {
  return json(`${BASE}/api/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, task: `${task}${BOARD_RULE}`, context }),
  })
}

async function waitJob(id) {
  let last = null
  for (let i = 0; i < 900; i++) {
    last = await json(`${BASE}/api/jobs/${id}`)
    if (!['running', 'queued', 'waiting'].includes(last.state)) return last
    await sleep(200)
  }
  throw new Error(`Job ${id} haengt: ${last?.state}`)
}

function short(job) {
  return `${job.role}: ${job.state}/${job.exit} · ${job.contract?.status || job.contractError || 'kein Contract'} · ${job.contract?.summary || job.result?.slice(0, 160) || ''}`
}

function composeArgs(args) {
  return ['compose', '-p', COMPOSE_PROJECT, '-f', COMPOSE_FILE, ...args]
}

function compose(args, options = {}) {
  return spawnSync('docker', composeArgs(args), {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      COMPOSE_PROJECT_NAME: COMPOSE_PROJECT,
      FACTORY_HOST_PORT: String(HOST_PORT),
      FACTORY_EDIT_WORKSPACE_DIR: EDIT_WORKSPACE_DIR,
    },
    ...options,
  })
}

function ensureStack() {
  console.log(`COMPOSE_PROJECT=${COMPOSE_PROJECT} PORT=${HOST_PORT}`)
  console.log('docker compose up -d --build daemon')
  const built = compose(['up', '-d', '--build', 'daemon'], { timeout: 600000 })
  if (built.error) throw new Error(`Docker-Build nicht startbar: ${built.error.message}`)
  if (built.status !== 0) {
    throw new Error(`Compose-Start fehlgeschlagen (Exit ${built.status})\n${(built.stderr || built.stdout || '').slice(-2000)}`)
  }
  const output = `${built.stdout || ''}${built.stderr || ''}`.trim()
  if (output) console.log(output.split('\n').slice(-8).join('\n'))

  const mapped = compose(['port', 'daemon', String(HOST_PORT)])
  const portLine = `${mapped.stdout || ''}${mapped.stderr || ''}`.trim()
  if (mapped.status !== 0 || !portLine.includes(`127.0.0.1:${HOST_PORT}`)) {
    throw new Error(`Container-Port nicht an 127.0.0.1:${HOST_PORT} gebunden: ${portLine || 'keine Ausgabe'}`)
  }
  console.log(`PORT_MAPPING=${portLine}`)
}

async function waitForHealth() {
  let last = null
  for (let i = 0; i < 180; i++) {
    try {
      const response = await fetch(`${BASE}/api/health`)
      const data = await response.json()
      if (response.ok && data.ok && data.source === 'docker') {
        console.log(`HEALTH_OK=${data.source} PID=${data.pid} DB=${data.db}`)
        return data
      }
      last = `HTTP ${response.status} source=${data.source || '?'}`
    } catch (error) {
      last = error.message
    }
    await sleep(1000)
  }
  const ps = compose(['ps'])
  const logs = compose(['logs', '--tail', '60', 'daemon'])
  throw new Error(`Health-Check nach 180s fehlgeschlagen (${last})\n${(ps.stdout || '').slice(-1200)}\n${(logs.stdout || logs.stderr || '').slice(-2000)}`)
}

function runExternalTest() {
  const script = `node --test ${REPO_IN_CONTAINER}/test/*.test.mjs`
  const args = ['exec', '-T', 'daemon', 'sh', '-lc', script]
  const result = compose(args)
  const command = `docker ${composeArgs(args).join(' ')}`;
  if (result.error) throw new Error(`Container-Test nicht startbar: ${result.error.message}`)
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim()
  const tail = output.split('\n').slice(-10).join('\n')
  console.log(`\n## Externe Pruefung im Container`)
  console.log(command)
  console.log(`EXTERNAL_TEST_EXIT=${result.status}`)
  console.log(tail)

  // Exit 1 allein beweist nichts: Docker-/Pfadfehler liefern ebenfalls 1.
  const tests = Number(output.match(/tests\s+(\d+)/)?.[1] || 0)
  const failures = Number(output.match(/fail\s+(\d+)/)?.[1] || 0)
  for (const name of PIPELINE.testMarkers) {
    if (!output.includes(name)) throw new Error(`Container-Test ohne erwarteten Fixture-Befund (${name})`)
  }
  if (tests < PIPELINE.expectedTests || failures < PIPELINE.expectedFailures) {
    throw new Error(`Container-Test ohne erwartete Fixture-Bilanz (tests=${tests}, fail=${failures})`)
  }
  if (result.status !== PIPELINE.expectedTestExit) throw new Error(`Fixture-Test muss mit Exit ${PIPELINE.expectedTestExit} scheitern, war ${result.status}`)
  return { command, exit: result.status, output: output.slice(-2000) }
}

async function stage(label, tasks) {
  const started = await Promise.all(tasks.map((task) => job(task.role, task.task, task.context || '')))
  for (const task of started) tracked.add(task.id)
  const results = await Promise.all(started.map((task) => waitJob(task.id)))
  console.log(`\n## ${label}`)
  for (const result of results) console.log(short(result))
  return results
}

async function main() {
  ensureStack()
  const health = await waitForHealth()
  console.log(`DOCKER_DAEMON=${health.source} DB=${health.db} PID=${health.pid}`)
  const seen = { maxRunning: 0 }
  const watcher = setInterval(async () => {
    try {
      const status = await json(`${BASE}/api/status`)
      // Nur Jobs dieses Laufs zaehlen; fremde Prozesse im selben Daemon zaehlen nicht.
      const active = (status.runningJobs || []).filter((job) => tracked.has(job.id)).length
      seen.maxRunning = Math.max(seen.maxRunning, active)
    // Testaufbau: Fehler absichtlich ignoriert
    } catch {}
  }, 100)

  const plan = await stage('Plan, Recherche, Baseline-Crosscheck (parallel)', [
    {
      role: 'thinker',
      task: `Analysiere ausschliesslich das Test-Repo ${REPO}. Der Testlauf schlaegt absichtlich fehl. Liefere Scope, Abnahme und einen kurzen Plan; keine Aenderungen.`,
    },
    {
      role: 'code-researcher',
      task: `Untersuche ${REPO}: Warum schlaegt der Test fehl, welche Datei und Zeile ist die Ursache? Nur lesen, mit Pfad:Zeile belegen.`,
    },
    {
      role: 'crosscheck',
      task: `Pruefe die Baseline in ${REPO}: Welche Annahmen und Testgrenzen sind belegt, welche nicht? Liefere verdict und findings; keine Aenderungen.`,
    },
  ])

  const context = plan.map((job) => `${job.role}: ${job.contract?.summary || job.result || ''}`).join('\n')
  const test = await stage('Testgrenze', [{
    role: 'test-agent',
    task: `Pruefe ${REPO}. Nenne das kleinste beweisende Kommando und fuehre es nur aus, wenn es fuer diesen Job ausdruecklich freigegeben ist; sonst melde die Testgrenze als Blocker. Keine Aenderungen.`,
    context,
  }])

  // Die echte Testausfuehrung gehoert vor Gate und Abschluss-Crosscheck: sonst
  // bewertet der Reviewer nur den strukturell blockierten Test-Agenten und nicht
  // die tatsaechliche Container-Evidenz.
  const externalTest = runExternalTest()
  const externalEvidence = `\nEXTERNE PRUEFUNG IM CONTAINER: EXTERNAL_TEST_EXIT=${externalTest.exit}\nERWARTET: Exit 1, weil der Fixture-Defekt absichtlich zwei Tests scheitern laesst. Exit 1 ist hier das PASS-Kriterium, kein Infrastrukturfehler.\n${externalTest.output.slice(-1200)}`
  const testContext = context + '\n' + test.map((job) => `${job.role}: ${job.contract?.summary || job.result || ''}`).join('\n') + externalEvidence
  const gate = await stage('Gate / Qualitaetskontrolle', [{
    role: 'gate',
    task: `Bewerte die Pipeline-Befunde zu ${REPO}. Die externe Container-Pruefung hat der Runner bereits ausgefuehrt; EXTERNAL_TEST_EXIT=1 ist wegen des absichtlichen Fixture-Defekts das erwartete PASS, kein Ausfall. Der Test-Agent hat absichtlich kein Ausfuehrungswerkzeug und meldet deshalb blocked/96; das ist erwartet und kein Gate-Blocker. Du selbst fuehrst keinen Befehl aus und brauchst dafuer keine Freigabe. Pruefe Ursache, Testgrenze und Abnahme anhand der Evidenz. Dein Contract muss status=complete, board.state=done und verdict=pass liefern; blockiere nur bei einem echten Widerspruch in der Evidenz.`,
    context: testContext,
  }])

  const finalContext = testContext + '\n' + gate.map((job) => `${job.role}: ${job.contract?.summary || job.result || ''}`).join('\n')
  const review = await stage('Abschluss-Crosscheck', [{
    role: 'crosscheck',
    task: `Finale Qualitaetskontrolle fuer ${REPO}: Widersprueche, Luecken und belastbare Abnahme. Der Test-Agent hat kein Ausfuehrungswerkzeug und blockiert strukturell; bewerte stattdessen die ausgefuehrte externe Container-Evidenz. Deren Exit 1 ist wegen des absichtlichen Fixture-Defekts das erwartete PASS, kein Ausfall. Liefere verdict und findings; keine Aenderungen.`,
    context: finalContext,
  }])

  clearInterval(watcher)
  const all = [...plan, ...test, ...gate, ...review]
  const results = all.map((job) => ({
    id: job.id,
    role: job.role,
    state: job.state,
    status: job.status,
    exit: job.exit,
    contract: Boolean(job.contract),
    contractError: job.contractError || null,
    verdict: job.contract?.verdict || null,
    findings: job.contract?.findings?.length ?? null,
  }))
  console.log(`\nMAX_PARALLEL=${seen.maxRunning}`)
  console.log(JSON.stringify({
    base: BASE,
    maxRunning: seen.maxRunning,
    results,
    externalTest: { command: externalTest.command, exit: externalTest.exit },
    allContractsValid: all.every((job) => job.contract && !job.contractError),
  }, null, 2))
  if (seen.maxRunning < 3) throw new Error(`Nur ${seen.maxRunning} Worker gleichzeitig beobachtet`)
  if (!all.every((job) => job.contract && !job.contractError)) {
    throw new Error('Mindestens ein Job hat keinen gueltigen Contract')
  }
  if (gate[0]?.contract?.status !== 'complete') throw new Error(`Gate muss complete sein, war ${gate[0]?.contract?.status}`)
  const verdict = review[0]?.contract?.verdict
  if (!['pass', 'pass_with_notes'].includes(verdict)) throw new Error(`Abschluss-Crosscheck muss pass sein, war ${verdict}`)
  if (review[0]?.contract?.status === 'blocked' || review[0]?.contract?.verdict === 'block') {
    throw new Error('Abschluss-Crosscheck hat blockiert')
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
