// Standard-Verifikation: E2E, alle Rotationsfälle, Rotations-State/Fehler-Hook,
// der run-all-Fehlerpfad und alle Docker-Nutzerfälle laufen in einem Durchgang.
// Ein Teil darf den nächsten nicht verschlucken; der Exit ist rot, sobald ein
// Teil rot ist. Die bestehenden Fall-IDs, Compose-Projekte und Ports werden nur
// gepinnt, nicht umdefiniert.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const ROTATION_CASES = [
  'routing-hot-peak-pinned',
  'routing-provider-model-candidates',
  'hierarchy-dedupe-second-level',
  'mission-stage-handoff-and-gate',
  'daemon-http-session-mission',
  'session-budget-rebudget',
  'compression-rebudget',
  '429-fallback-persisted',
  'mission-blocked-child',
]
const DOCKER_CASES = [
  'docker-user-session-job-routing',
  'docker-user-swarm-batch',
  'docker-user-orchestrator-batch-tool',
  'docker-user-ui-router',
  'docker-user-workspace-selection',
  'docker-user-mission-start',
  'docker-user-contract-v1-v2-routing',
  'docker-user-multiturn-routing-fallback',
]
const counts = { domain: 0, release: 0, releaseApi: 0, e2e: 0, rotation: 0, docker: 0, empty: 0, pass: 0, fail: 0 }
let failed = false

function run(name, script, env = process.env, timeout = 300000) {
  const result = spawnSync(process.execPath, [path.join(here, script)], {
    encoding: 'utf8',
    env,
    timeout,
  })
  const stdout = result.stdout || ''
  const stderr = result.stderr || ''
  if (stdout) process.stdout.write(stdout)
  if (stderr) process.stderr.write(stderr)
  const pass = (stdout.match(/^PASS  /gm) || []).length
  const fail = (stdout.match(/^FAIL  /gm) || []).length
  counts.pass += pass
  counts.fail += fail
  // Ein rotes Kind schreibt seinen FAIL oft nach stderr. Ein Exit-Code ohne
  // PASS/FAIL-Zeile ist trotzdem ein Fehler, keine stille Null.
  if (result.status !== 0 && fail === 0) counts.fail += 1
  if (result.error) {
    console.error(`Verifikation ${name} konnte nicht starten: ${result.error.message}`)
    failed = true
  } else if (result.status !== 0) {
    failed = true
  }
  return { result, stdout, pass, fail }
}

// 1. Die reine Domänenschicht vor allen Prozess-/Docker-Fällen.
const domain = run('domain', 'domain.mjs', process.env, 60000)
if (domain.pass === 0 || domain.fail !== 0) {
  console.error('Verifikation domain: keine grüne, ausgeführte Domänenprüfung')
  failed = true
} else {
  counts.domain = domain.pass
}

// 2. Release-Gate mit temporaerem Repo/Bare-Remote: Diff, Evidenz, Commit,
//    Push, Hintergrundarbeit, Autonomie und fehlendes Remote.
const release = run('release', 'releases.mjs', process.env, 120000)
if (release.pass !== 18 || release.fail !== 0) {
  console.error('Verifikation release: Release-Gate nicht vollstaendig gruen')
  failed = true
} else {
  counts.release = release.pass
}

const releaseApi = run('release-api', 'release-api.mjs', process.env, 60000)
if (releaseApi.pass !== 9 || releaseApi.fail !== 0) {
  console.error('Verifikation release-api: HTTP-/UI-Smoke nicht vollstaendig gruen')
  failed = true
} else {
  counts.releaseApi = releaseApi.pass
}

// 3. Der vollständige lokale E2E-Lauf, inklusive Symlink-Schutz und
//    Reason-Code gegen den echten lokalen Daemon.
const e2e = run('e2e', 'e2e.mjs', process.env, 120000)
const e2eSummary = e2e.stdout.match(/(\d+)\/(\d+) Prüfungen grün/)
if (!e2eSummary || e2eSummary[1] !== e2eSummary[2]) {
  console.error('Verifikation e2e: keine vollständige Prüfsumme im Log')
  failed = true
}
counts.e2e = e2eSummary ? Number(e2eSummary[1]) : 0

// 4. Jeder Rotationsfall einmal, ohne den persistenten Rotationszeiger zu
//    verschieben. Der normale `test:rotation`-Befehl bleibt unverändert.
for (const [index, caseId] of ROTATION_CASES.entries()) {
  const env = { ...process.env, FACTORY_TEST_CASE: String(index) }
  delete env.FACTORY_TEST_CASE_ID
  const result = run(`rotation ${caseId}`, 'rotation.mjs', env, 180000)
  if (result.pass !== 1 || result.fail !== 0 || !new RegExp(`^PASS  rotation\\.${caseId} `, 'm').test(result.stdout)) {
    console.error(`Verifikation rotation ${caseId}: kein grüner, ausgeführter Fall`)
    failed = true
  } else {
    counts.rotation += 1
  }
}

// 5. State-/Runner-Selbsttest und der absichtlich rote run-all-Pfad.
for (const script of ['rotation-state.mjs', 'run-all-self.mjs']) {
  run(script, script, process.env, 300000)
}

// 6. Alle acht echten Docker-Nutzerfälle, jeweils eigener Compose-Name/Port
//    durch den vorhandenen Runner. Keine Änderung an den Projekten.
if (process.env.FACTORY_DOCKER_E2E === '0') {
  console.log('SKIP  docker_e2e — FACTORY_DOCKER_E2E=0')
  failed = true
} else {
  for (const caseId of DOCKER_CASES) {
    const env = { ...process.env, FACTORY_DOCKER_E2E_CASE: caseId }
    const result = run(`docker ${caseId}`, 'docker-user-e2e.mjs', env, 600000)
    if (result.pass !== 1 || result.fail !== 0 || !new RegExp(`^PASS  docker_e2e\\.${caseId} `, 'm').test(result.stdout)) {
      console.error(`Verifikation docker ${caseId}: kein grüner, ausgeführter Fall`)
      failed = true
    } else {
      counts.docker += 1
    }
  }

  // 7. Eigener Stack ohne Workspace-Konfiguration: echte leere API, fester
  //    host-pfadfreier Grund und genau eine deaktivierte, ehrliche UI-Option.
  const empty = run('docker empty workspace', 'docker-empty-workspace-e2e.mjs', process.env, 600000)
  if (empty.pass !== 1 || empty.fail !== 0 || !/^PASS  docker_e2e\.docker-user-workspace-empty /m.test(empty.stdout)) {
    console.error('Verifikation docker empty: Leer-Katalog nicht grün')
    failed = true
  } else {
    counts.empty = 1
  }
}

if (counts.rotation !== ROTATION_CASES.length) failed = true
if (process.env.FACTORY_DOCKER_E2E !== '0' && counts.docker !== DOCKER_CASES.length) failed = true
// Der Standardlauf ist nur dann ein Beweis, wenn Zahl und Exit zusammenpassen.
// Einzelne Selbsttests koennen sonst FAIL melden und trotzdem mit Exit 0 enden.
const expected = { domain: 14, release: 18, releaseApi: 9, e2e: 78, rotation: 9, docker: 8, empty: 1, pass: 144, fail: 0 }
if (counts.e2e !== expected.e2e || counts.rotation !== expected.rotation ||
    counts.docker !== expected.docker || counts.empty !== expected.empty ||
    counts.domain !== expected.domain || counts.release !== expected.release || counts.releaseApi !== expected.releaseApi ||
    counts.pass !== expected.pass || counts.fail !== expected.fail) {
  console.error(`Verifikation Summe: erwartet domain=${expected.domain} e2e=${expected.e2e} rotation=${expected.rotation} docker=${expected.docker} empty=${expected.empty} PASS=${expected.pass} FAIL=${expected.fail}`)
  failed = true
}
console.log(`SUMMARY  domain=${counts.domain} release=${counts.release} releaseApi=${counts.releaseApi} e2e=${counts.e2e} rotation=${counts.rotation}/${ROTATION_CASES.length} docker=${counts.docker}/${DOCKER_CASES.length} empty=${counts.empty}`)
console.log(`SUMMARY  PASS=${counts.pass} FAIL=${counts.fail}`)
process.exitCode = failed ? 1 : 0
