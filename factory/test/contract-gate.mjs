// Gate-Haertung: Evidenz ist ein Beleg, keine Laengenpruefung; Warnungen
// schlagen ab den Abnahme-Stufen nach oben durch; wer delegiert, muss Scope
// und Abnahme definieren. Reine Funktionen plus ein Temp-DB-Baum, kein Daemon.
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { removeTree } from './lib/tmp-cleanup.mjs'

const dir = mkdtempSync(path.join(os.tmpdir(), 'factory-gate-'))
process.env.FACTORY_DB = path.join(dir, 'gate.db')
process.env.FACTORY_WORKERS = '0'

const { evidenceProblem, validateContract, extractContractResult } = await import('../lib/domain/contract.mjs')
const { stageGate, treeState } = await import('../lib/mission.mjs')
const { run, closeDb } = await import('../lib/db.mjs')

const results = []
const ok = (name, condition, detail = '') => {
  results.push({ name, ok: Boolean(condition) })
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`)
}

const workspace = path.join(dir, 'ws')
mkdirSync(workspace, { recursive: true })
writeFileSync(path.join(workspace, 'beleg.txt'), 'eins\nzwei\ndrei\n')
writeFileSync(path.join(dir, 'aussen.txt'), 'ausserhalb\n')
// Ein Beleg im Baum, ein Ausbruch per Symlink, ein Verzeichnis statt Datei.
symlinkSync(path.join(dir, 'aussen.txt'), path.join(workspace, 'link.txt'))
mkdirSync(path.join(workspace, 'ordner'), { recursive: true })

const board = { state: 'idle', summary: 'ok', openTasks: [], knownIssues: [], checked: ['orchestrator'], handoff: 'keine' }
const contract = (extra = {}) => ({
  role: 'orchestrator',
  status: 'complete',
  summary: 'Beleg',
  evidence: ['beleg.txt:1'],
  scope: 'Nur der Gate-Test.',
  acceptance: 'Jede Pruefung hat einen Beleg.',
  board,
  ...extra,
})
const job = (extra = {}) => ({ role: 'orchestrator', contract: JSON.stringify(contract(extra)) })

try {
  ok('evidence.word_rejected', /kein datei:zeile|fehlt/.test(String(evidenceProblem({ evidence: ['x'] }, workspace))), String(evidenceProblem({ evidence: ['x'] }, workspace)))
  ok('evidence.line_accepted', evidenceProblem({ evidence: ['beleg.txt:3'] }, workspace) === null)
  ok('evidence.missing_file_rejected', /Evidenz-Datei fehlt/.test(String(evidenceProblem({ evidence: ['fehlt.txt:1'] }, workspace))), String(evidenceProblem({ evidence: ['fehlt.txt:1'] }, workspace)))
  ok('evidence.object_accepted', evidenceProblem({ evidence: [{ path: 'beleg.txt', line: 2, note: 'Zeile' }] }, workspace) === null)
  // Mit Zeile, damit hier wirklich der Ausbruch geprueft wird und nicht die Form.
  ok('evidence.escape_rejected', /verlaesst den Arbeitsbaum/.test(String(evidenceProblem({ evidence: ['../aussen.txt:1'] }, workspace))), String(evidenceProblem({ evidence: ['../aussen.txt:1'] }, workspace)))
  // Ohne Arbeitsbaum ist eine Datei nicht pruefbar. Frueher passierte hier die
  // reine Form — genau der Weg, auf dem "x" als Beleg durchkam.
  ok('evidence.no_root_rejected', /kein Arbeitsbaum/.test(String(evidenceProblem({ evidence: ['beleg.txt:3'] }, null))), String(evidenceProblem({ evidence: ['beleg.txt:3'] }, null)))
  ok('evidence.line_required', /kein datei:zeile/.test(String(evidenceProblem({ evidence: ['beleg.txt'] }, workspace))), String(evidenceProblem({ evidence: ['beleg.txt'] }, workspace)))
  ok('evidence.object_line_required', /ohne Zeile/.test(String(evidenceProblem({ evidence: [{ path: 'beleg.txt' }] }, workspace))), String(evidenceProblem({ evidence: [{ path: 'beleg.txt' }] }, workspace)))
  ok('evidence.symlink_escape_rejected', /verlaesst den Arbeitsbaum/.test(String(evidenceProblem({ evidence: ['link.txt:1'] }, workspace))), String(evidenceProblem({ evidence: ['link.txt:1'] }, workspace)))
  ok('evidence.directory_rejected', /keine Datei/.test(String(evidenceProblem({ evidence: ['ordner:1'] }, workspace))), String(evidenceProblem({ evidence: ['ordner:1'] }, workspace)))
  // Eine Zeilennummer ist nur dann Evidenz, wenn die Datei sie hat:
  // `mission.mjs:99999` hat vorher jede Pruefung passiert.
  ok('evidence.line_beyond_file_rejected', /ausserhalb/.test(String(evidenceProblem({ evidence: ['beleg.txt:99999'] }, workspace))), String(evidenceProblem({ evidence: ['beleg.txt:99999'] }, workspace)))
  ok('evidence.range_beyond_file_rejected', /ausserhalb/.test(String(evidenceProblem({ evidence: ['beleg.txt:1-99'] }, workspace))), String(evidenceProblem({ evidence: ['beleg.txt:1-99'] }, workspace)))

  const statusSchema = { version: 1, allowedStatus: ['complete', 'blocked'], boardStates: ['done', 'idle'], requiredByRole: {} }
  const badStatus = validateContract(statusSchema, 'orchestrator', contract({ status: 'fertig' }), [])
  ok('contract.status_names_actual_and_allowed', /"fertig"/.test(badStatus) && /complete, blocked/.test(badStatus), badStatus)
  const parse = extractContractResult('CONTRACT:\n```json\n{"role":"orchestrator",\n```\n')
  ok('contract.parse_names_position', parse.contract === null && /Position/.test(parse.problem), String(parse.problem))

  ok('stage.evidence_placeholder_rejected', String(stageGate(job({ evidence: ['x'] }), 'implement', workspace)).includes('Evidenz'), String(stageGate(job({ evidence: ['x'] }), 'implement', workspace)))
  ok('stage.evidence_valid_accepted', stageGate(job(), 'implement', workspace) === null)
  ok('stage.final_gate_warning_rejected', stageGate(job({ status: 'complete_with_warnings' }), 'final-gate', workspace) === 'Endabnahme darf keine Warnungen als Pass verkaufen')
  ok('stage.harden_warning_rejected', /keine Abnahme/.test(String(stageGate(job({ status: 'complete_with_warnings' }), 'harden', workspace))), String(stageGate(job({ status: 'complete_with_warnings' }), 'harden', workspace)))
  ok('stage.no_root_blocks_evidence', /kein Arbeitsbaum/.test(String(stageGate(job(), 'implement', null))), String(stageGate(job(), 'implement', null)))
  ok('stage.plan_needs_no_evidence', stageGate(job({ evidence: [] }), 'plan', workspace) === null)

  const at = new Date().toISOString()
  const insert = (id, role, state, exit, extra = {}) => run(
    `INSERT INTO jobs(id, role, task, state, exit, contract, parent_id, replaces_job_id, created_at)
     VALUES (?, ?, 'Gate-Test', ?, ?, ?, ?, ?, ?)`,
    id, role, state, exit, extra.contract ?? null, extra.parent ?? null, extra.replaces ?? null, at,
  )

  insert('gate-root', 'orchestrator', 'running', null)
  insert('gate-warn-child', 'department-manager', 'complete', 0, {
    parent: 'gate-root',
    contract: JSON.stringify(contract({ role: 'department-manager', status: 'complete_with_warnings' })),
  })
  const strict = treeState('gate-root', 'final-gate', workspace)
  const loose = treeState('gate-root', 'plan')
  ok('tree.warning_blocks_final_gate', strict.gateFailed === 1, `gateFailed=${strict.gateFailed}`)
  insert('gate-ok-root', 'orchestrator', 'running', null)
  insert('gate-ok-child', 'department-manager', 'complete', 0, {
    parent: 'gate-ok-root',
    contract: JSON.stringify(contract({ role: 'department-manager' })),
  })
  ok('tree.child_evidence_valid_accepted', treeState('gate-ok-root', 'implement', workspace).gateFailed === 0, `gateFailed=${treeState('gate-ok-root', 'implement', workspace).gateFailed}`)
  ok('tree.warning_ignored_before_acceptance', loose.gateFailed === 0, `gateFailed=${loose.gateFailed}`)

  insert('gate-leaf-root', 'orchestrator', 'running', null)
  insert('gate-leaf', 'code-researcher', 'complete', 0, {
    parent: 'gate-leaf-root',
    contract: JSON.stringify({ role: 'code-researcher', status: 'complete', summary: 'Datei gelesen.', evidence: [], board }),
  })
  ok('tree.leaf_without_scope_allowed', treeState('gate-leaf-root', 'plan').gateFailed === 0, 'Blatt braucht laut Schema kein scope/acceptance')
  insert('gate-leaf2-root', 'orchestrator', 'running', null)
  insert('gate-leaf2', 'code-researcher', 'complete', 0, {
    parent: 'gate-leaf2-root',
    contract: JSON.stringify({ role: 'code-researcher', status: 'complete', summary: 'Datei gelesen.', evidence: ['beleg.txt:1'], board }),
  })
  ok('tree.leaf_with_evidence_no_scope_accepted', treeState('gate-leaf2-root', 'implement', workspace).gateFailed === 0, 'Blatt mit Beleg, ohne scope/acceptance')
  insert('gate-leaf3-root', 'orchestrator', 'running', null)
  insert('gate-leaf3', 'code-researcher', 'complete', 0, {
    parent: 'gate-leaf3-root',
    contract: JSON.stringify({ role: 'code-researcher', status: 'complete', summary: 'Datei gelesen.', evidence: [], board }),
  })
  ok('tree.leaf_without_evidence_rejected', treeState('gate-leaf3-root', 'implement', workspace).gateFailed === 1, 'Evidence-Pflicht gilt auch für Blätter')

  insert('gate-delegating-root', 'orchestrator', 'running', null)
  insert('gate-manager', 'department-manager', 'complete', 0, {
    parent: 'gate-delegating-root',
    contract: JSON.stringify({ role: 'department-manager', status: 'complete', summary: 'delegiert', evidence: ['beleg.txt:1'], board }),
  })
  insert('gate-manager-child', 'team-lead', 'complete', 0, {
    parent: 'gate-manager',
    contract: JSON.stringify(contract({ role: 'team-lead' })),
  })
  ok('tree.delegating_role_needs_scope', treeState('gate-delegating-root', 'final-gate', workspace).gateFailed === 1, `gateFailed=${treeState('gate-delegating-root', 'final-gate', workspace).gateFailed}`)

  insert('gate-fake-evidence-root', 'orchestrator', 'running', null)
  insert('gate-fake-evidence-child', 'department-manager', 'complete', 0, {
    parent: 'gate-fake-evidence-root',
    contract: JSON.stringify(contract({ role: 'department-manager', evidence: ['x'] })),
  })
  ok('tree.child_fake_evidence_rejected', treeState('gate-fake-evidence-root', 'implement', workspace).gateFailed === 1, `gateFailed=${treeState('gate-fake-evidence-root', 'implement', workspace).gateFailed}`)
  ok('tree.child_fake_evidence_open_at_plan', treeState('gate-fake-evidence-root', 'plan', workspace).gateFailed === 0, 'plan verlangt keine Evidenz')

  insert('gate-repair-root', 'orchestrator', 'running', null)
  insert('gate-old', 'department-manager', 'failed', 1, { parent: 'gate-repair-root' })
  insert('gate-new', 'department-manager', 'complete', 0, {
    parent: 'gate-repair-root',
    replaces: 'gate-old',
    contract: JSON.stringify(contract({ role: 'department-manager' })),
  })
  ok('tree.repair_still_counts_as_done', treeState('gate-repair-root', 'final-gate').failed === 0, 'replaces_job_id bleibt Reparatur')
} finally {
  // Ohne Close haelt SQLite die Datei; unter Windows/OneDrive scheitert das
  // Loeschen dann mit EBUSY, und das Gate wird zufaellig rot.
  closeDb()
  await removeTree(dir)
}

const failed = results.filter((entry) => !entry.ok).length
console.log(`\nContract-Gate-Pruefungen: ${results.length - failed}/${results.length} gruen`)
process.exit(failed ? 1 : 0)
