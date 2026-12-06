// Agenten sind Instanzen, nicht Rollen. Diese Datei besitzt ihre Persistenz.
import { all, get, run, tx } from './db.mjs'
import { config, nowIso, newId } from './store.mjs'
import { listRoles } from './roles.mjs'
import { trace } from './trace.mjs'
import { agentFromRow, agentStatusFromRow } from './records.mjs'
import { saveAgentStatus } from './agent-state.mjs'
import { chooseRoute } from './model-router.mjs'

function spawnRoute(role) {
  const selected = chooseRoute({ role, task: 'spawn', config, reserve: false })
  return selected
    ? { model: selected.model.id, provider: selected.providerId }
    : { model: null, provider: null }
}

export function ensureAgent(role, owner = 'main', exclusive = false) {
  const active = role === 'orchestrator'
    ? get(
        `SELECT * FROM agents WHERE role = 'orchestrator' AND state = 'active'
         ORDER BY created_at ASC LIMIT 1`,
      )
    : exclusive
    ? get(
        `SELECT * FROM agents a WHERE a.role = ? AND a.state = 'active'
         AND NOT EXISTS (SELECT 1 FROM jobs j WHERE j.agent_id = a.id AND j.state IN ('running', 'waiting'))
         ORDER BY a.jobs ASC, a.created_at ASC LIMIT 1`,
        role,
      )
    : get(
        'SELECT * FROM agents WHERE role = ? AND state = ? ORDER BY jobs ASC, created_at ASC LIMIT 1',
        role,
        'active',
      )
  if (active) return agentFromRow(active)
  const route = spawnRoute(role)
  const created = insertAgent(role, owner, route.model, route.provider)
  if (role === 'orchestrator') {
    saveAgentStatus(created, {
      state: 'idle',
      summary: 'Persistenter Orchestrator; wartet auf Auftraege.',
      openTasks: '[]',
      knownIssues: '[]',
      checked: '[]',
      handoff: 'Default-Einstieg B: Nutzer spricht nur mit dem Orchestrator.',
    })
  }
  return created
}

export function insertAgent(role, owner = 'main', model = null, provider = null) {
  const agent = {
    id: newId('agent'),
    role,
    owner,
    state: 'active',
    createdAt: nowIso(),
    retiredAt: null,
    jobs: 0,
    tokens: 0,
    model,
    provider,
  }
  run(
    'INSERT INTO agents(id, role, owner, state, created_at, model, provider) VALUES (?, ?, ?, ?, ?, ?, ?)',
    agent.id,
    role,
    owner,
    'active',
    agent.createdAt,
    model,
    provider,
  )
  return agent
}

export function agentsList() {
  const agents = all('SELECT * FROM agents ORDER BY created_at ASC, rowid ASC').map((row) => ({
    ...agentFromRow(row),
    status: agentStatusFromRow(get('SELECT * FROM agent_status WHERE agent_id = ?', row.id)),
  }))
  return {
    agents,
    aktiv: agents.filter((a) => a.state === 'active').length,
    // Historie heisst pensioniert, nicht "nicht gerade aktiv". `idle`-Agenten
    // sind lebendig und gehoeren nicht in den Ruhestand.
    historie: agents.filter((a) => a.state === 'retired').length,
  }
}

// Agent-Swap: neue Instanz uebernimmt die Rolle, die alte bleibt in der Historie.
export async function spawnAgentIn({ role, owner = 'main', parallel = false } = {}, dynamicRoles = {}) {
  const name = String(role || '').trim().toLowerCase()
  const known = await listRoles(dynamicRoles)
  if (!known.includes(name)) {
    throw Object.assign(new Error(`Rolle unbekannt: ${name}`), { code: 'unknown_role' })
  }
  // Der Orchestrator ist die persistente Verbindung zwischen Nutzer und
  // Schwarm. Mehrere aktive Instanzen wuerden genau diese Verbindung spalten.
  if (name === 'orchestrator') parallel = false
  const retired = []
  const agent = tx(() => {
    if (!parallel) {
      const alte = all('SELECT * FROM agents WHERE role = ? AND state = ?', name, 'active')
      for (const prev of alte) {
        run('UPDATE agents SET state = ?, retired_at = ? WHERE id = ?', 'retired', nowIso(), prev.id)
        saveAgentStatus(agentFromRow(prev), {
          state: 'retired',
          summary: 'Durch Agent-Swap pensioniert',
          openTasks: '[]',
          knownIssues: '[]',
          checked: '[]',
          handoff: 'Nicht mehr aktiv; Instanz nur noch Historie.',
        })
        retired.push(prev.id)
        run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', nowIso(), 'agent.retired', JSON.stringify({ agentId: prev.id, role: name, grund: 'swap' }))
      }
    }
    const route = spawnRoute(name)
    const created = insertAgent(name, owner, route.model, route.provider)
    saveAgentStatus(created, {
      state: 'idle',
      summary: `Instanz gespawnt (${owner})`,
      openTasks: '[]',
      knownIssues: '[]',
      checked: '[]',
      handoff: 'Neu; noch kein Job.',
    })
    run('INSERT INTO events(at, type, data) VALUES (?, ?, ?)', nowIso(), 'agent.spawn', JSON.stringify({
      agentId: created.id,
      role: name,
      owner,
      parallel,
      model: created.model,
      provider: created.provider,
      vorgaenger: retired.join(',') || null,
    }))
    return created
  })
  return agent
}

export async function retireAgentIn(id) {
  const row = get('SELECT * FROM agents WHERE id = ?', id)
  if (!row) throw Object.assign(new Error('Agent unbekannt'), { code: 'not_found' })
  if (row.state === 'retired') return agentFromRow(row)
  run('UPDATE agents SET state = ?, retired_at = ? WHERE id = ?', 'retired', nowIso(), id)
  saveAgentStatus(agentFromRow(row), {
    state: 'retired',
    summary: 'Instanz pensioniert',
    openTasks: '[]',
    knownIssues: '[]',
    checked: '[]',
    handoff: 'Nicht mehr aktiv; Status bleibt fuer den naechsten Agenten lesbar.',
  })
  await trace('agent.retired', { agentId: id, role: row.role, grund: 'manuell' })
  return agentFromRow(get('SELECT * FROM agents WHERE id = ?', id))
}
