// Das Schwarm-Modell: die eine Berechnung, die Bühne und Effektebene
// gemeinsam benutzen.
//
// Vorher lag die Knotenberechnung im Renderer (graph.js). Die Renderer-
// Logik wuchs mit der Buehne, die Effektebene brauchte dieselbe Wahrheit
// ein zweites Mal — und zwei Kopien derselben Sortierregel laufen
// auseinander, sobald sich eine Regel aendert. Deshalb: hier die Rechnung,
// dort nur noch die Zeichnung.
//
// Reine Funktionen, kein DOM, kein Zustand. Testbar wie graph-geometry.js.
import { SLOTS, computeDynamicLayout } from '/ui/graph-geometry.js'

// Zustellstufen des Forums. Der Wert ist eine Rangfolge, keine Farbe.
const RANK = { open: 4, fetched: 3, seen: 2, done: 1 }

// Ein Job laeuft, wenn sein Lifecycle das sagt. `status.running` ist nur der
// zweite Beleg fuer Altantworten ohne `state`; `status` selbst ist der
// Contract-Ausgang (complete, invalid_contract) und taugt dafuer nicht.
export function isRunningJob(job, status = {}) {
  if (!job) return false
  if (job.state === 'running') return true
  return !!status.running && job.id === status.running
}

// Der Ort eines Knotens im Buehnenraster. Slot 0 ist oben links, die Traube
// waechst nach rechts unten; die Reihenfolge der Knoten entscheidet den Ort,
// nicht die Rolle — so wandert eine Rolle mit ihrer Arbeit, statt zu springen.
export function slotOf(index) {
  return SLOTS[index % SLOTS.length]
}

// Wer arbeitet, kommt nach vorn. Gleichstand entscheidet die id, damit die
// Buehne nicht bei jedem Poll umsortiert und die Figuren springen.
export function swarmScene(status = {}, board = { threads: [] }) {
  const jobs = status.jobs || []
  const threads = board.threads || []

  const boardRoles = new Set()
  const pairs = new Map()
  const pingState = new Map()
  for (const t of threads) {
    const parts = new Set([
      t.author,
      ...(t.comments || []).map((c) => c.author),
      ...(t.pings || []).map((p) => p.role),
    ])
    parts.delete('main')
    parts.delete(null)
    parts.delete(undefined)
    for (const r of parts) boardRoles.add(r)
    for (const p of t.pings || []) {
      const st = RANK[p.state] ? p.state : 'done'
      if ((RANK[st] || 0) > (RANK[pingState.get(p.role)] || 0)) pingState.set(p.role, st)
    }
    const arr = [...parts]
    for (let i = 0; i < arr.length; i++) {
      for (let k = i + 1; k < arr.length; k++) {
        const key = [arr[i], arr[k]].sort().join('|')
        // Die Richtung, in der das Paar zuerst auftauchte, bleibt erhalten:
        // sonst nennt die Nachricht beide Rollen nur noch alphabetisch.
        const edge = pairs.get(key) || { count: 0, state: 'done', from: arr[i], to: arr[k] }
        edge.count += 1
        for (const p of t.pings || []) {
          if (p.role !== arr[i] && p.role !== arr[k]) continue
          const st = RANK[p.state] ? p.state : 'done'
          if (RANK[st] > RANK[edge.state]) edge.state = st
        }
        pairs.set(key, edge)
      }
    }
  }

  const roles = [...new Set([
    ...jobs.slice(0, 12).map((j) => j.role),
    ...boardRoles,
    ...(status.dynamic || []),
  ])].slice(0, 6)

  // Knoten sind Agenteninstanzen, nicht Rollen: mehrere Agenten duerfen
  // dieselbe Rolle tragen.
  const activeAgents = (status.agents || []).filter((a) => a.state === 'active')
  const runningIds = new Set()
  const runningRoles = new Set()
  for (const j of jobs) {
    if (!isRunningJob(j, status)) continue
    if (j.agentId) runningIds.add(j.agentId)
    if (j.role) runningRoles.add(j.role)
  }
  const workOf = (a) => runningIds.has(a.id) ? 4
    : runningRoles.has(a.role) ? 3
    : pingState.get(a.role) === 'open' ? 2
    : (a.jobs || 0) > 0 ? 1 : 0

  const nodes = activeAgents.slice()
    .sort((a, b) => workOf(b) - workOf(a)
      || (b.jobs || 0) - (a.jobs || 0)
      || (b.tokens || 0) - (a.tokens || 0)
      || String(a.id).localeCompare(String(b.id)))
    .slice(0, 6)

  // Ein laufender Job ohne aktive Instanz darf nicht von der Buehne fallen:
  // die Rolle bekommt einen synthetischen Knoten, ehrlich als role-<name>.
  const covered = new Set(nodes.map((a) => a.role))
  for (const role of runningRoles) {
    if (covered.has(role)) continue
    nodes.unshift({ id: 'role-' + role, role, owner: 'main', jobs: 0, tokens: 0, state: 'active' })
    covered.add(role)
  }
  if (nodes.length > 6) nodes.length = 6
  if (!nodes.length) {
    // Eine Rolle ohne Agent ist deklariert, nicht aktiv: sie sieht aus wie ein
    // Knoten, verrichtet aber keine Arbeit.
    for (const role of roles) {
      nodes.push({ id: 'role-' + role, role, owner: 'main', jobs: 0, tokens: 0, state: 'declared' })
    }
  }

  const currentJob = jobs.find((j) => isRunningJob(j, status) && j.id === status.running)
    || jobs.find((j) => isRunningJob(j, status)) || null
  const nodeOfRole = new Map()
  for (const node of nodes) if (!nodeOfRole.has(node.role)) nodeOfRole.set(node.role, node.id)
  const roleOfJob = new Map(jobs.map((job) => [job.id, job.role]))
  const layout = computeDynamicLayout({ nodes, jobs, pairs, runningRoles, pingState, roleOfJob, nodeOfRole })

  return {
    jobs,
    threads,
    nodes,
    pingState,
    pairs,
    roles,
    boardRoles,
    runningRoles,
    currentJob,
    posOf: layout.posOf,
    nodeTiers: layout.nodeTiers,
    nodeColumns: layout.nodeColumns,
    hierarchyActive: layout.hierarchyActive,
    nodeOfRole,
    roleOfJob,
    // Die Zahl der aktiven Agenten, nicht die Zahl der Knoten: die Buehne
    // zeigt hoechstens sechs, die Akte zaehlt alle.
    activeCount: activeAgents.length,
    recentJob: jobs.find((j) => j.finishedAt && Date.now() - new Date(j.finishedAt).getTime() < 8000) || null,
  }
}

// Der Zustand eines Knotens als Wort. Die Buehne (SVG), die Effektebene und
// die Teamleiste lesen dieselbe Tabelle: ein Status kann nicht an der einen
// Stelle "arbeitet" heissen und an der anderen "bereit".
export function nodeStatus(agent, ctx = {}) {
  const { nodes = [], currentJob = null, jobs = [], now = Date.now(), runningRoles = new Set(), pingState = new Map() } = ctx
  const role = agent.role
  const onDuty = !!currentJob && (
    (!!currentJob.agentId && currentJob.agentId === agent.id) ||
    (!currentJob.agentId && currentJob.role === role) ||
    agent.id === 'role-' + role
  )
  // Ein gerade beendeter Job ist Arbeit, aber keine laufende: exit 0 heisst
  // fertig, alles andere gescheitert. "arbeitet" bleibt dem Laufenden.
  const done = jobs
    .filter((j) => j.role === role && j.finishedAt && now - new Date(j.finishedAt).getTime() < 4000)
    .sort((a, b) => new Date(b.finishedAt) - new Date(a.finishedAt))[0]
  const active = onDuty || runningRoles.has(role)
  const justDone = !active && !!done
  const tokens = jobs.find((j) => j.role === role)?.tokens || 0
  const st = pingState.get(role)
  const jobCount = jobs.filter((j) => j.role === role).length
  const word = st === 'open' ? 'wartet'
    : active ? 'arbeitet'
    : done ? (done.exit === 0 ? 'fertig' : 'gescheitert')
    : 'bereit'
  const wordCol = st === 'open' ? 'var(--warn)'
    : active ? 'var(--signal)'
    : done ? (done.exit === 0 ? 'var(--signal)' : 'var(--bad)')
    : 'var(--dim)'
  return {
    role,
    onDuty,
    runningHere: !!onDuty,
    active,
    justDone,
    done: done || null,
    tokens,
    st: st || null,
    jobCount,
    word,
    wordCol,
    doppelt: nodes.filter((n) => n.role === role).length > 1,
  }
}