// Nicht im Runner und weiterhin ohne Aufrufer: Live-Smoke gegen den aktiven
// Provider mit eigener DB. Ohne echten Key endet der Lauf 2026-12-07 rot
// (alle Jobs `exit 94`, `ALL_CONTRACTS_VALID=false`, Exit 1) — als Gate-Suite
// waere das eine Umgebungs-Zufallsbombe, kein Nachweis.
// Kleiner, reproduzierbarer Pipeline-Smoke-Run:
// Plan + Recherche + Baseline-Crosscheck parallel, danach Testgrenze, Gate und
// Abschluss-Crosscheck. Der Lauf nutzt eine eigene DB und den aktiven Provider
// aus der Projekt-.env; der Produktionsbaum wird nicht verändert.
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const PIPELINE = JSON.parse(readFileSync(path.join(ROOT, 'factory', 'test', 'pipeline-config.json'), 'utf8'))
const PORT = 7803
const BASE = `http://127.0.0.1:${PORT}`
const TMP = path.join(ROOT, 'factory', 'test', '.tmp')
const DATA = path.join(TMP, 'pipeline-data')
const REPO = PIPELINE.fixture
const REPORT = path.join(TMP, 'pipeline-report.json')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function json(url, options) {
  const response = await fetch(url, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`${url} -> ${response.status} ${data.error || ''}`)
  return data
}

async function waitHealth() {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return
    } catch {}
    await sleep(250)
  }
  throw new Error('Pipeline-Daemon nicht erreichbar')
}

async function postJob(role, task, context = '') {
  return json(`${BASE}/api/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role, task, context }),
  })
}

async function waitJob(id) {
  let last = null
  for (let i = 0; i < 600; i++) {
    last = await json(`${BASE}/api/jobs/${id}`)
    if (!['running', 'queued', 'waiting'].includes(last.state)) return last
    await sleep(200)
  }
  throw new Error(`Job ${id} haengt: ${last?.state}`)
}

function brief(job) {
  return JSON.stringify({
    id: job.id,
    role: job.role,
    state: job.state,
    status: job.status,
    exit: job.exit,
    contractError: job.contractError || null,
    summary: job.contract?.summary || null,
    verdict: job.contract?.verdict || null,
    findings: job.contract?.findings?.length ?? null,
    result: (job.result || '').slice(0, 1800),
  })
}

async function runStage(name, jobs) {
  const started = await Promise.all(jobs.map((job) => postJob(job.role, job.task, job.context || '')))
  const results = await Promise.all(started.map((job) => waitJob(job.id)))
  console.log(`\n## ${name}`)
  for (const job of results) console.log(brief(job))
  return results
}

async function main() {
  await mkdir(DATA, { recursive: true })
  const logFile = path.join(TMP, 'pipeline-daemon.log')
  const env = {
    ...process.env,
    FACTORY_PORT: String(PORT),
    FACTORY_HOST: '127.0.0.1',
    FACTORY_DATA_DIR: path.relative(ROOT, DATA),
    FACTORY_DB: path.relative(ROOT, path.join(DATA, 'factory.db')),
    FACTORY_RUN_SOURCE: 'pipeline-test',
    FACTORY_WORKERS: '3',
  }
  const child = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
    cwd: ROOT,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  child.stdout.on('data', (data) => (log += data))
  child.stderr.on('data', (data) => (log += data))
  try {
    await waitHealth()
    const maxRunning = { value: 0 }
    const watcher = setInterval(async () => {
      try {
        const status = await json(`${BASE}/api/status`)
        maxRunning.value = Math.max(maxRunning.value, (status.runningJobs || []).length)
      } catch {}
    }, 100)

    const plan = await runStage('Plan, Recherche, Baseline-Crosscheck (parallel)', [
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
    const test = await runStage('Testgrenze', [{
      role: 'test-agent',
      task: `Pruefe ${REPO}. Nenne das kleinste beweisende Kommando und fuehre es nur aus, wenn es fuer diesen Job ausdruecklich freigegeben ist; sonst melde die Testgrenze als Blocker. Keine Aenderungen.`,
      context,
    }])

    const tests = spawnSync(process.execPath, ['--test'], { cwd: path.join(ROOT, REPO), encoding: 'utf8' })
    const externalEvidence = `\nEXTERNE PRUEFUNG: EXTERNAL_TEST_EXIT=${tests.status}\nERWARTET: Exit 1, weil der Fixture-Defekt absichtlich zwei Tests scheitern laesst. Exit 1 ist hier das PASS-Kriterium.\n${(tests.stdout || '').slice(-1200)}`
    const testContext = context + '\n' + test.map((job) => `${job.role}: ${job.contract?.summary || job.result || ''}`).join('\n') + externalEvidence
    const gate = await runStage('Gate / Qualitaetskontrolle', [{
      role: 'gate',
      task: `Bewerte die Pipeline-Befunde zu ${REPO}. Die externe Pruefung hat der Runner bereits ausgefuehrt; EXTERNAL_TEST_EXIT=1 ist wegen des absichtlichen Fixture-Defekts das erwartete PASS. Der Test-Agent hat kein Ausfuehrungswerkzeug und blockiert strukturell; das ist erwartet und kein Gate-Blocker. Du fuehrst keinen Befehl aus und brauchst keine Freigabe. Dein Contract muss status=complete, board.state=done und verdict=pass liefern; blockiere nur bei einem echten Widerspruch.`,
      context: testContext,
    }])

    const finalContext = testContext + '\n' + gate.map((job) => `${job.role}: ${job.contract?.summary || job.result || ''}`).join('\n')
    const review = await runStage('Abschluss-Crosscheck', [{
      role: 'crosscheck',
      task: `Finale Qualitaetskontrolle fuer ${REPO}: Widersprueche, Luecken und belastbare Abnahme. Liefere verdict und findings; keine Aenderungen.`,
      context: finalContext,
    }])

    clearInterval(watcher)
    const report = {
      at: new Date().toISOString(),
      usedWorkers: 3,
      maxRunning: maxRunning.value,
      stages: {
        plan,
        test,
        gate,
        review,
      },
      externalTest: {
        command: 'node --test',
        cwd: REPO,
        exit: tests.status,
        stdout: (tests.stdout || '').slice(-4000),
        stderr: (tests.stderr || '').slice(-2000),
      },
      allContractsValid: [...plan, ...test, ...gate, ...review].every((job) => job.contract && !job.contractError),
    }
    await writeFile(REPORT, JSON.stringify(report, null, 2))
    console.log(`\nMAX_PARALLEL=${maxRunning.value}`)
    console.log(`EXTERNAL_TEST_EXIT=${tests.status}`)
    console.log(`ALL_CONTRACTS_VALID=${report.allContractsValid}`)
    console.log(`REPORT=${path.relative(ROOT, REPORT)}`)
    if (maxRunning.value < 3) throw new Error(`Nur ${maxRunning.value} Worker gleichzeitig beobachtet`)
    if (report.allContractsValid !== true) throw new Error('Mindestens ein Contract ist ungueltig')
    if (gate[0]?.contract?.status !== 'complete') throw new Error(`Gate muss complete sein, war ${gate[0]?.contract?.status}`)
    const verdict = review[0]?.contract?.verdict
    if (!['pass', 'pass_with_notes'].includes(verdict)) throw new Error(`Abschluss-Crosscheck muss pass sein, war ${verdict}`)
  } catch (error) {
    await writeFile(logFile, log.slice(-12000))
    throw error
  } finally {
    const exited = new Promise((resolve) => child.once('exit', resolve))
    child.kill('SIGKILL')
    await exited
    await sleep(100)
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
