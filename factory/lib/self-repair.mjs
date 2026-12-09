// Selbstreparatur ist eine explizite, freigabepflichtige Faehigkeit. Kein
// Modell bekommt hier eine allgemeine Shell: Tests laufen nur als feste
// Node-Pruefungen in einem Workspace, und Manager duerfen nur ihre direkten
// Kinder freigeben oder reparieren. Die DB-Freigabe wird bei jedem Aufruf neu
// gelesen, damit ein Mid-Turn-Release nicht erst im naechsten Job wirkt.
import path from 'node:path'
import { spawn } from 'node:child_process'
import { cp, lstat, mkdtemp, realpath, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { all, get } from './db.mjs'
import { MANAGER_ROLES, dispatchJobs } from './dispatch.mjs'
import { isCopySkipped } from './paths.mjs'
import { HIERARCHY, RELEASE_SCOPES, WRITE_ROLES, isFailedJob } from './domain/hierarchy.mjs'
import { blockingFindings } from './domain/contract.mjs'
import { trace } from './trace.mjs'

const MAX_OUTPUT = 16000
const TIMEOUT_MS = 120000
const TEST_SCOPES = new Set(['node-check', 'node-test'])

function inside(root, full) {
  const rel = path.relative(root, full)
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))
}

function approvedFor(jobId) {
  const row = get('SELECT role, state, approvals FROM jobs WHERE id = ?', jobId)
  if (!row) throw new Error(`Job ${jobId} unbekannt`)
  let approvals = []
  try { approvals = JSON.parse(row.approvals || '[]') } catch { approvals = [] }
  if (!Array.isArray(approvals)) approvals = []
  return { row, approvals: approvals.map((item) => String(item || '').trim()).filter(Boolean) }
}

function clip(text) {
  return text.length > MAX_OUTPUT ? `${text.slice(0, MAX_OUTPUT)}\n[... gekuerzt, ${text.length} Zeichen]` : text
}

function childEnv(sandboxDir) {
  // Keine Provider-Keys, Tokens oder Secrets an einen Testprozess vererben.
  const env = {
    PATH: process.env.PATH || '',
    PATHEXT: process.env.PATHEXT || '',
    SystemRoot: process.env.SystemRoot || '',
    WINDIR: process.env.WINDIR || '',
    ComSpec: process.env.ComSpec || '',
    HOME: sandboxDir,
    USERPROFILE: sandboxDir,
    TMPDIR: sandboxDir,
    TEMP: sandboxDir,
    TMP: sandboxDir,
    NODE_ENV: 'test',
    CI: '1',
  }
  return Object.fromEntries(Object.entries(env).filter(([, value]) => value))
}

async function copyWorkspace(root, target) {
  // Der Testlauf sieht eine Kopie ohne Secrets, Git-Historie, Datenbank und
  // node_modules. Damit kann auch ein Test, der absichtlich `factory/.env`
  // liest, keinen Schluessel aus dem Hostworkspace ziehen. Abhaengigkeiten
  // ausserhalb von node_modules muessen im Testfall fehlen und werden als
  // ehrlicher Fehler sichtbar.
  await cp(root, target, {
    recursive: true,
    dereference: false,
    filter: async (source) => {
      const rel = path.relative(root, source).split(path.sep).join('/')
      if (!rel) return true
      if (isCopySkipped(rel)) return false
      try {
        if ((await lstat(source)).isSymbolicLink()) return false
      } catch {
        return false
      }
      return true
    },
  })
}

async function execute(file, args, cwd, sandboxDir) {
  const started = Date.now()
  let stdout = ''
  let stderr = ''
  let timedOut = false
  let spawnError = null
  const child = spawn(process.execPath, args, {
    cwd,
    env: childEnv(sandboxDir),
    shell: false,
    windowsHide: true,
  })
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (chunk) => { stdout = clip(`${stdout}${chunk}`) })
  child.stderr.on('data', (chunk) => { stderr = clip(`${stderr}${chunk}`) })
  child.on('error', (error) => { spawnError = error })
  const timer = setTimeout(() => {
    timedOut = true
    child.kill('SIGKILL')
  }, TIMEOUT_MS)
  const closed = await new Promise((resolve) => {
    child.on('close', (code, signal) => resolve({ code, signal }))
  })
  clearTimeout(timer)
  if (spawnError) throw spawnError
  return {
    file,
    exit: closed.code,
    signal: closed.signal || null,
    ms: Date.now() - started,
    timedOut,
    stdout,
    stderr,
  }
}

export async function runApprovedTest(args = {}, context = {}) {
  if (String(context.role || '').toLowerCase() !== 'test-agent') {
    throw new Error('run_test ist nur fuer test-agent erlaubt')
  }
  const jobId = String(context.jobId || '').trim()
  if (!jobId) throw new Error('run_test braucht einen Job-Kontext')
  const { row, approvals } = approvedFor(jobId)
  if (String(row.role || '').toLowerCase() !== 'test-agent') throw new Error('run_test: Job ist kein test-agent')
  if (!['queued', 'running'].includes(String(row.state || ''))) {
    throw new Error(`run_test: Job ist nicht aktiv (${row.state})`)
  }
  if (!approvals.includes('test-exec')) {
    throw new Error('run_test: Freigabe test-exec fehlt; keine Ausfuehrung ohne explizite Manager-/Main-Freigabe')
  }

  const suite = String(args.suite || '').trim()
  if (!TEST_SCOPES.has(suite)) throw new Error('run_test: suite muss node-check oder node-test sein')
  const requested = String(args.path || '').trim()
  if (!requested) throw new Error('run_test: path fehlt')
  const root = path.resolve(context.workspaceRoot || process.cwd())
  const lexical = path.resolve(root, requested)
  if (!inside(root, lexical)) throw new Error('run_test: Pfad ausserhalb des Workspaces')
  let full
  try { full = await realpath(lexical) } catch { throw new Error('run_test: Datei nicht gefunden') }
  if (!inside(root, full)) throw new Error('run_test: Pfad ausserhalb des Workspaces (Symlink)')
  if (!(await stat(full)).isFile()) throw new Error('run_test: Pfad ist keine Datei')
  const rel = path.relative(root, full).split(path.sep).join('/')
  if (!/\.(mjs|cjs|js)$/i.test(rel)) throw new Error('run_test: nur JavaScript-Testdateien')
  if (suite === 'node-test' && !(/(^|\/)tests?\//i.test(rel) || /\.(test|spec)\.(mjs|cjs|js)$/i.test(rel))) {
    throw new Error('run_test: node-test nur fuer Dateien unter test/ bzw. *.test.*')
  }

  const sandboxDir = await mkdtemp(path.join(tmpdir(), 'factory-test-'))
  const sandboxRoot = await mkdtemp(path.join(tmpdir(), 'factory-copy-'))
  let result
  try {
    if (suite === 'node-test') {
      if (!process.allowedNodeEnvironmentFlags?.has('--permission')) {
        throw new Error('run_test: Node-Permission-Sandbox nicht verfuegbar; node-test verweigert')
      }
      await copyWorkspace(root, sandboxRoot)
      const sandboxFile = path.join(sandboxRoot, rel)
      const permission = [
        '--permission',
        `--allow-fs-read=${sandboxRoot}`,
        `--allow-fs-write=${sandboxDir}`,
        sandboxFile,
      ]
      result = await execute(sandboxFile, permission, sandboxRoot, sandboxDir)
    } else {
      result = await execute(full, ['--check', full], root, sandboxDir)
    }
  } finally {
    await rm(sandboxDir, { recursive: true, force: true }).catch(() => {})
    await rm(sandboxRoot, { recursive: true, force: true }).catch(() => {})
  }
  return {
    suite,
    path: rel,
    command: suite === 'node-test' ? `node --permission <test> ${rel}` : `node --check ${rel}`,
    sandbox: suite === 'node-test' ? 'node-permission' : 'syntax-only',
    ...result,
    file: rel,
  }
}

export async function releaseChild(args = {}, context = {}) {
  const role = String(context.role || '').toLowerCase()
  if (!MANAGER_ROLES.has(role)) throw new Error('release_job ist nur fuer Managerrollen erlaubt')
  const id = String(args.job_id || '').trim()
  if (!id) throw new Error('release_job: job_id fehlt')
  const target = get('SELECT id, role, parent_id, session_id, state FROM jobs WHERE id = ?', id)
  if (!target) throw new Error(`release_job: Job ${id} unbekannt`)
  if (String(target.parent_id || '') !== String(context.jobId || '')) {
    throw new Error('release_job: nur direkte Kinder duerfen freigegeben werden')
  }
  if (String(target.session_id || '') !== String(context.sessionId || '')) {
    throw new Error('release_job: Kind gehoert nicht zu dieser Session')
  }
  if (!['queued', 'running'].includes(String(target.state || ''))) {
    throw new Error(`release_job: Kind ist nicht aktiv (${target.state})`)
  }
  const scope = String(args.scope || 'test-exec').trim()
  if (!RELEASE_SCOPES.has(scope)) throw new Error(`release_job: Scope ${scope} nicht erlaubt`)
  if (scope === 'test-exec' && String(target.role || '').toLowerCase() !== 'test-agent') {
    throw new Error('release_job: test-exec nur fuer test-agent')
  }
  if (scope === 'edit' && !WRITE_ROLES.has(String(target.role || '').toLowerCase())) {
    throw new Error('release_job: edit nur fuer die Schreibrolle')
  }
  const { releaseJob } = await import('./orchestrator.mjs')
  const job = await releaseJob(id, { scope, note: String(args.note || `Manager ${context.jobId}`).slice(0, 300) })
  return { jobId: id, scope, approvals: job.approvals, state: job.state }
}

// Ein blockierender Review ("verdict: block") ist `complete`, nicht `failed`.
// `dispatch.validateReplacements` akzeptiert als Vorgaenger nur `isFailedJob`;
// deshalb laeuft genau dieser Fall ueber die Queue. Dieselben Felder, dieselbe
// Kennung: `replaces_job_id` zeigt auf den blockierten Job, der Reparaturjob
// haengt unter demselben Parent. Kein zweites Reparatur-Vokabular.
async function createRepair(target, context, text) {
  if (isFailedJob(target)) {
    const job = await dispatchJobs(context, {
      role: target.role,
      task: text.task,
      context: text.context,
      replaces_job_id: target.id,
    })
    return { ...job, replacesJobId: target.id }
  }
  const parent = get('SELECT id, role, session_id, mission_id, revision FROM jobs WHERE id = ?', context.jobId)
  const { enqueue } = await import('./job-queue.mjs')
  const job = await enqueue({
    role: target.role,
    task: text.task,
    context: text.context,
    sessionId: context.sessionId,
    parentId: context.jobId,
    replacesJobId: target.id,
    missionId: parent?.mission_id || null,
    revision: parent?.mission_id ? Number(parent.revision) || 1 : null,
  })
  return { ...job, replacesJobId: target.id }
}

// Die offenen Punkte eines Blocks, als Auftrag. Genau eine Reparatur pro
// Weckruf und genau eine pro blockiertem Kind: sobald ein spaeterer Job es
// ersetzt, ist der Punkt erledigt und wird nicht erneut beauftragt.
export async function queueBlockedRepairs(parentId, { source = 'child_end' } = {}) {
  const parent = get('SELECT id, role, state, session_id, cancel_requested FROM jobs WHERE id = ?', parentId)
  if (!parent || String(parent.state || '') !== 'waiting') return null
  if (Number(parent.cancel_requested) === 1) return null
  if (!parent.session_id) return null
  const managerRole = String(parent.role || '').toLowerCase()
  if (!MANAGER_ROLES.has(managerRole)) return null
  // ALLE Kinder lesen, nicht nur die terminalen: die bereits eingeordnete
  // Reparatur ist `queued` und muss ihren Vorgaenger trotzdem als erledigt
  // markieren. Sonst legt jeder Weckruf eine weitere Reparatur an.
  const children = all(
    `SELECT id, role, state, exit, contract, replaces_job_id FROM jobs
      WHERE parent_id = ? ORDER BY rowid ASC`,
    parentId,
  )
  const replaced = new Set(children.map((row) => String(row.replaces_job_id || '')).filter(Boolean))
  const blocked = children.filter((row) => {
    if (['queued', 'running', 'waiting'].includes(row.state)) return false
    if (replaced.has(row.id)) return false
    let contract = null
    try { contract = JSON.parse(row.contract || 'null') } catch { contract = null }
    return blockingFindings(contract).length > 0
  })
  const child = blocked[0]
  if (!child) return null
  // Dieselbe Grenze wie dispatch: nur Rollen, die dieser Manager beauftragen darf.
  if (!HIERARCHY[managerRole]?.includes(child.role)) return null
  let contract = null
  try { contract = JSON.parse(child.contract || 'null') } catch { contract = null }
  const findings = blockingFindings(contract)
  const fixes = findings.map((finding) => finding.required_correction || finding.problem).filter(Boolean)
  const task = [
    `Reparatur der blockierten Abnahme ${child.id} (${child.role}).`,
    'Der Review hat den Auftrag mit `verdict: block` abgelehnt. Behebe genau die offenen Punkte und liefere einen neuen Contract mit Evidenz.',
    ...fixes.map((fix, index) => `${index + 1}. ${fix}`),
    'Punkte, die du nicht beheben kannst, bleiben offen und werden benannt — nicht als erledigt gefuehrt.',
  ].join('\n').slice(0, 8000)
  const job = await createRepair(child, { jobId: parentId, role: parent.role, sessionId: parent.session_id }, {
    task,
    context: [`Blockierter Vorgaenger ${child.id}.`, 'Befunde:', ...fixes.map((fix) => `- ${fix}`)].join('\n').slice(0, 20000),
  })
  await trace('repair.blocking_queued', {
    jobId: parentId,
    role: parent.role,
    repariert: job.id,
    ersetzt: child.id,
    befunde: findings.length,
    quelle: source,
  })
  return job
}

export async function repairChild(args = {}, context = {}) {
  const role = String(context.role || '').toLowerCase()
  if (!MANAGER_ROLES.has(role)) throw new Error('repair_job ist nur fuer Managerrollen erlaubt')
  const id = String(args.job_id || '').trim()
  if (!id) throw new Error('repair_job: job_id fehlt')
  const target = get('SELECT id, role, task, parent_id, session_id, state, exit, contract FROM jobs WHERE id = ?', id)
  if (!target) throw new Error(`repair_job: Job ${id} unbekannt`)
  if (String(target.parent_id || '') !== String(context.jobId || '')) {
    throw new Error('repair_job: nur direkte Kinder duerfen repariert werden')
  }
  if (String(target.session_id || '') !== String(context.sessionId || '')) {
    throw new Error('repair_job: Kind gehoert nicht zu dieser Session')
  }
  let contract = null
  try { contract = JSON.parse(target.contract || 'null') } catch { contract = null }
  const findings = blockingFindings(contract)
  const failed = isFailedJob(target)
  // Ein blockierender Befund ist ein Reparaturgrund wie ein Fehlschlag. Vorher
  // verlangte dieser Pfad `isFailedJob` und ein Review mit `block` fiel durch.
  if (!failed && !findings.length) {
    throw new Error(`repair_job: Kind ist nicht fehlgeschlagen (${target.state}/${target.exit ?? '-'}) und hat keinen blockierenden Befund`)
  }
  const extra = String(args.task || '').trim()
  const fix = String(args.finding ?? '').trim() || findings[0]?.required_correction || ''
  const task = (extra || (fix
    ? `Reparatur von ${target.id}: ${fix}`
    : `Reparatur von ${target.id}: ${target.task}`)).slice(0, 8000)
  const repairContext = String(args.context || (failed
    ? `Fehlversuch ${target.id}: ${target.state}/${target.exit ?? '-'}`
    : `Blockierte Abnahme ${target.id}: ${findings.map((finding) => finding.required_correction || finding.problem).join(' | ')}`)).slice(0, 20000)
  const job = await createRepair(target, context, { task, context: repairContext })
  return { ...job, replacesJobId: target.id }
}