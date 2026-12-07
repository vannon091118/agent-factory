// Skill-Pool-, Lernimpuls- und Secret-Power-Fusionssystem.
// Baut evolutionaer auf progression_ledger, jobs, mission_stages und agents auf:
// jede abgeschlossene Arbeit erzeugt einen nachvollziehbaren Lernimpuls,
// waechst rollenspezifisch in einem gecappten Pool (4-6 Slots) und buendelt
// redundante oder synergetische Skills zu einer staerkeren "Secret Power".
import { all, get, run, tx } from './db.mjs'
import { nowIso, newId } from './store.mjs'

export const DOMAIN_META = Object.freeze({
  frontend: Object.freeze({ id: 'frontend', label: 'UI & Layout', short: 'UI', icon: '⊞' }),
  backend: Object.freeze({ id: 'backend', label: 'Backend & API', short: 'API', icon: '⬡' }),
  debugging: Object.freeze({ id: 'debugging', label: 'Debugging & Fix', short: 'Debug', icon: '⌖' }),
  testing: Object.freeze({ id: 'testing', label: 'Tests & Prüfung', short: 'Test', icon: '✓' }),
  planning: Object.freeze({ id: 'planning', label: 'Planung & Schnitt', short: 'Plan', icon: '❖' }),
  review: Object.freeze({ id: 'review', label: 'Review & Kritik', short: 'Review', icon: '✧' }),
  architecture: Object.freeze({ id: 'architecture', label: 'Architektur', short: 'Arch', icon: '◈' }),
  release: Object.freeze({ id: 'release', label: 'Release & Ops', short: 'Ops', icon: '★' }),
})

export const ROLE_AFFINITIES = Object.freeze({
  orchestrator: Object.freeze({ preferred: ['planning', 'architecture', 'review'], defaultDomain: 'planning', bonusMult: 1.35 }),
  'department-manager': Object.freeze({ preferred: ['planning', 'architecture', 'review'], defaultDomain: 'architecture', bonusMult: 1.35 }),
  'team-lead': Object.freeze({ preferred: ['planning', 'review', 'testing'], defaultDomain: 'planning', bonusMult: 1.3 }),
  thinker: Object.freeze({ preferred: ['planning', 'architecture', 'debugging'], defaultDomain: 'planning', bonusMult: 1.35 }),
  atomizer: Object.freeze({ preferred: ['planning', 'architecture', 'testing'], defaultDomain: 'planning', bonusMult: 1.35 }),
  editor: Object.freeze({ preferred: ['frontend', 'backend', 'debugging'], defaultDomain: 'frontend', bonusMult: 1.35 }),
  crosscheck: Object.freeze({ preferred: ['review', 'testing', 'debugging'], defaultDomain: 'review', bonusMult: 1.35 }),
  'static-analyst': Object.freeze({ preferred: ['testing', 'review', 'debugging'], defaultDomain: 'testing', bonusMult: 1.35 }),
  'test-agent': Object.freeze({ preferred: ['testing', 'debugging', 'frontend'], defaultDomain: 'testing', bonusMult: 1.4 }),
  'red-team': Object.freeze({ preferred: ['review', 'testing', 'debugging'], defaultDomain: 'review', bonusMult: 1.35 }),
  harden: Object.freeze({ preferred: ['debugging', 'testing', 'backend'], defaultDomain: 'debugging', bonusMult: 1.35 }),
  'code-researcher': Object.freeze({ preferred: ['architecture', 'debugging', 'backend'], defaultDomain: 'architecture', bonusMult: 1.3 }),
  'code-searcher': Object.freeze({ preferred: ['architecture', 'debugging', 'frontend'], defaultDomain: 'architecture', bonusMult: 1.3 }),
  basher: Object.freeze({ preferred: ['testing', 'release', 'debugging'], defaultDomain: 'testing', bonusMult: 1.3 }),
  distill: Object.freeze({ preferred: ['release', 'planning', 'review'], defaultDomain: 'release', bonusMult: 1.35 }),
  gate: Object.freeze({ preferred: ['release', 'testing', 'review'], defaultDomain: 'release', bonusMult: 1.35 }),
  publish: Object.freeze({ preferred: ['release', 'backend', 'testing'], defaultDomain: 'release', bonusMult: 1.35 }),
})

const SKILL_CATALOG = Object.freeze({
  frontend: [
    { key: 'grid-balance', name: 'Grid-Balance', shortLabel: 'Grid', icon: '⊞', origin: 'UI-Layout', keywords: ['layout', 'grid', 'ui', 'css', 'panel', 'responsive', 'design', 'flex'] },
    { key: 'state-flow', name: 'State-Fluss', shortLabel: 'State', icon: '◈', origin: 'UI-Zustand', keywords: ['state', 'store', 'react', 'drawer', 'panel', 'modal', 'interakt', 'button'] },
    { key: 'stage-polish', name: 'Bühnen-Schliff', shortLabel: 'Bühne', icon: '✦', origin: 'Netzwerk-Bühne', keywords: ['svg', 'graph', 'node', 'bühne', 'canvas', 'visual', 'ring', 'avatar'] },
  ],
  backend: [
    { key: 'api-bridge', name: 'API-Brücke', shortLabel: 'API', icon: '⬡', origin: 'Server-Routen', keywords: ['api', 'route', 'server', 'http', 'endpoint', 'request', 'post', 'fetch'] },
    { key: 'schema-anchor', name: 'Schema-Anker', shortLabel: 'Schema', icon: '⬢', origin: 'Datenbank-Schema', keywords: ['sqlite', 'db', 'schema', 'table', 'sql', 'migrate', 'ledger', 'persist'] },
    { key: 'stream-pulse', name: 'Stream-Takt', shortLabel: 'Stream', icon: '◈', origin: 'Event-Pipeline', keywords: ['sse', 'event', 'stream', 'trace', 'worker', 'queue', 'daemon', 'pool'] },
  ],
  debugging: [
    { key: 'diff-focus', name: 'Diff-Fokus', shortLabel: 'Diff', icon: '⌖', origin: 'Code-Diagnose', keywords: ['diff', 'patch', 'fix', 'bug', 'repair', 'fehler', 'broken', 'glatt'] },
    { key: 'root-cause', name: 'Root-Cause-Spürsinn', shortLabel: 'Cause', icon: '⚙', origin: 'Ursachen-Analyse', keywords: ['root', 'cause', 'trace', 'crash', 'timeout', 'stack', 'warum', 'exit'] },
    { key: 'guard-rail', name: 'Störungs-Schild', shortLabel: 'Schild', icon: '◈', origin: 'Fehlertoleranz', keywords: ['guard', 'fallback', 'retry', 'harden', 'block', 'recover', 'safe'] },
  ],
  testing: [
    { key: 'test-net', name: 'Test-Netz', shortLabel: 'Test', icon: '✓', origin: 'Test-Suite', keywords: ['test', 'spec', 'assert', 'unit', 'suite', 'regression', 'coverage'] },
    { key: 'contract-lock', name: 'Contract-Siegel', shortLabel: 'Gate', icon: '⬢', origin: 'Contract-Prüfung', keywords: ['contract', 'gate', 'valid', 'abnahme', 'schema', 'verify', 'check'] },
    { key: 'smoke-probe', name: 'Rauch-Sonde', shortLabel: 'Probe', icon: '⌖', origin: 'Laufzeit-Prüfung', keywords: ['smoke', 'probe', 'e2e', 'health', 'live', 'browser', 'ssr'] },
  ],
  planning: [
    { key: 'plan-cut', name: 'Plan-Schnitt', shortLabel: 'Plan', icon: '❖', origin: 'Aufgaben-Planung', keywords: ['plan', 'zerlege', 'schritt', 'paket', 'atom', 'aufteil', 'roadmap'] },
    { key: 'delegation-pulse', name: 'Delegations-Takt', shortLabel: 'Deleg', icon: '⇄', origin: 'Orchestrierung', keywords: ['deleg', 'team', 'manager', 'schwarm', 'verteil', 'lead', 'orchestr'] },
    { key: 'scope-radar', name: 'Scope-Radar', shortLabel: 'Scope', icon: '◎', origin: 'Ziel-Ausrichtung', keywords: ['scope', 'ziel', 'priorit', 'mission', 'replan', 'anpass', 'fokus'] },
  ],
  review: [
    { key: 'review-edge', name: 'Review-Schärfe', shortLabel: 'Review', icon: '✧', origin: 'Code-Review', keywords: ['review', 'crosscheck', 'kritik', 'finding', 'prüf', 'inspect'] },
    { key: 'risk-scan', name: 'Risiko-Scanner', shortLabel: 'Risiko', icon: '△', origin: 'Risiko-Analyse', keywords: ['risk', 'risiko', 'security', 'adversarial', 'red-team', 'lücke', 'edge'] },
    { key: 'evidence-eye', name: 'Evidenz-Blick', shortLabel: 'Beleg', icon: '◈', origin: 'Beleg-Prüfung', keywords: ['evidenz', 'beleg', 'receipt', 'proof', 'audit', 'trace'] },
  ],
  architecture: [
    { key: 'module-seam', name: 'Modul-Naht', shortLabel: 'Modul', icon: '⬡', origin: 'System-Struktur', keywords: ['modul', 'architekt', 'komponent', 'struktur', 'refactor', 'evolution'] },
    { key: 'context-sieve', name: 'Kontext-Sieb', shortLabel: 'Kontext', icon: '❖', origin: 'Kontext-Pflege', keywords: ['kontext', 'context', 'kompress', 'digest', 'memory', 'token', 'suche'] },
    { key: 'signal-spine', name: 'Signal-Achse', shortLabel: 'Achse', icon: '◈', origin: 'Datenfluss', keywords: ['pipeline', 'flow', 'contract', 'bus', 'sync', 'modell'] },
  ],
  release: [
    { key: 'release-seal', name: 'Release-Härte', shortLabel: 'Rel', icon: '★', origin: 'Release-Freigabe', keywords: ['release', 'commit', 'push', 'pr', 'approve', 'branch', 'git'] },
    { key: 'distill-core', name: 'Destill-Kern', shortLabel: 'Dest', icon: '✦', origin: 'Self-Improvement', keywords: ['distill', 'self', 'improv', 'learn', 'konsolid', 'retro', 'note'] },
    { key: 'clean-sweep', name: 'Putz-Takt', shortLabel: 'Clean', icon: '✓', origin: 'System-Hygiene', keywords: ['clean', 'cleanup', 'prune', 'redundan', 'tidy', 'hygiene'] },
  ],
})

const CROSS_FUSION_RECIPES = [
  { domains: ['frontend', 'architecture'], key: 'sp-studio-architect', name: 'Studio-Architekt', shortLabel: 'Studio⚡', icon: '⚡', domain: 'frontend' },
  { domains: ['frontend', 'testing'], key: 'sp-pixel-guardian', name: 'Pixel-Wächter', shortLabel: 'Pixel⚡', icon: '⚡', domain: 'frontend' },
  { domains: ['frontend', 'debugging'], key: 'sp-ui-surgeon', name: 'UI-Chirurg', shortLabel: 'UI-Op⚡', icon: '⚡', domain: 'frontend' },
  { domains: ['backend', 'debugging'], key: 'sp-root-anchor', name: 'Root-Cause-Anker', shortLabel: 'Anker⚡', icon: '⚡', domain: 'backend' },
  { domains: ['backend', 'architecture'], key: 'sp-system-core', name: 'System-Kern', shortLabel: 'Kern⚡', icon: '⚡', domain: 'backend' },
  { domains: ['backend', 'release'], key: 'sp-zero-downtime', name: 'Null-Ausfall-Brücke', shortLabel: 'Brücke⚡', icon: '⚡', domain: 'backend' },
  { domains: ['testing', 'review'], key: 'sp-zero-gap-shield', name: 'Null-Lücken-Schild', shortLabel: 'Schild⚡', icon: '⚡', domain: 'testing' },
  { domains: ['planning', 'architecture'], key: 'sp-swarm-conductor', name: 'Schwarm-Dirigent', shortLabel: 'Dirig⚡', icon: '⚡', domain: 'planning' },
  { domains: ['planning', 'review'], key: 'sp-strategy-compass', name: 'Strategie-Kompass', shortLabel: 'Komp⚡', icon: '⚡', domain: 'planning' },
  { domains: ['debugging', 'testing'], key: 'sp-fault-immunity', name: 'Fehler-Immunisierung', shortLabel: 'Immun⚡', icon: '⚡', domain: 'debugging' },
  { domains: ['review', 'release'], key: 'sp-gate-crystal', name: 'Abnahme-Kristall', shortLabel: 'Krist⚡', icon: '⚡', domain: 'release' },
  { domains: ['planning', 'release'], key: 'sp-self-evolution', name: 'Evolutions-Takt', shortLabel: 'Evol⚡', icon: '⚡', domain: 'release' },
]

const SAME_DOMAIN_FUSION = Object.freeze({
  frontend: { key: 'sp-ui-mastery', name: 'UI-Meisterschaft', shortLabel: 'UI-Max⚡', icon: '⚡' },
  backend: { key: 'sp-server-mastery', name: 'Server-Meisterschaft', shortLabel: 'API-Max⚡', icon: '⚡' },
  debugging: { key: 'sp-debug-mastery', name: 'Diagnose-Meisterschaft', shortLabel: 'Dbg-Max⚡', icon: '⚡' },
  testing: { key: 'sp-test-mastery', name: 'Prüf-Meisterschaft', shortLabel: 'Tst-Max⚡', icon: '⚡' },
  planning: { key: 'sp-plan-mastery', name: 'Taktik-Meisterschaft', shortLabel: 'Pln-Max⚡', icon: '⚡' },
  review: { key: 'sp-review-mastery', name: 'Audit-Meisterschaft', shortLabel: 'Rev-Max⚡', icon: '⚡' },
  architecture: { key: 'sp-arch-mastery', name: 'Struktur-Meisterschaft', shortLabel: 'Arc-Max⚡', icon: '⚡' },
  release: { key: 'sp-ops-mastery', name: 'Betriebs-Meisterschaft', shortLabel: 'Ops-Max⚡', icon: '⚡' },
})

const DOMAIN_KEYWORDS = Object.freeze({
  frontend: ['ui', 'layout', 'css', 'svg', 'react', 'jsx', 'drawer', 'panel', 'grid', 'design', 'bühne', 'graph', 'node', 'badge', 'visual', 'frontend', 'komponente'],
  backend: ['api', 'server', 'sqlite', 'db', 'route', 'endpoint', 'http', 'sse', 'stream', 'worker', 'daemon', 'token', 'auth', 'backend', 'schema', 'query'],
  debugging: ['bug', 'fix', 'fehler', 'error', 'debug', 'diagnose', 'crash', 'timeout', 'repair', 'glatt', 'patch', 'diff', 'exit', 'broken'],
  testing: ['test', 'spec', 'assert', 'verify', 'check', 'audit', 'smoke', 'gate', 'contract', 'prüf', 'abnahme'],
  planning: ['plan', 'zerlege', 'scope', 'atom', 'roadmap', 'strategie', 'deleg', 'mission', 'schritt', 'koordin'],
  review: ['review', 'crosscheck', 'kritik', 'adversarial', 'red-team', 'finding', 'risiko', 'inspect'],
  architecture: ['architekt', 'struktur', 'modul', 'refactor', 'evolution', 'pipeline', 'system', 'kontext', 'kompress', 'search', 'research'],
  release: ['release', 'git', 'commit', 'push', 'pr', 'distill', 'cleanup', 'self-improvement', 'self improvement', 'publish', 'merge'],
})

function safeParse(raw, fallback = {}) {
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

export function roleAffinity(role) {
  const key = String(role || '').toLowerCase()
  return ROLE_AFFINITIES[key] || { preferred: ['planning', 'debugging', 'testing'], defaultDomain: 'planning', bonusMult: 1.25 }
}

export function preferredDirectionLabels(role) {
  const aff = roleAffinity(role)
  return aff.preferred.map((d) => DOMAIN_META[d]?.label || d)
}

export function skillNextXpForLevel(level) {
  const lvl = Math.max(1, Number(level) || 1)
  return 30 * lvl
}

export function resolvePoolCapacity(agentLevel = 1, prefRow = null) {
  if (prefRow && Number(prefRow.max_slots) >= 4) {
    return Math.max(4, Math.min(6, Number(prefRow.max_slots)))
  }
  const lvl = Math.max(1, Number(agentLevel) || 1)
  if (lvl >= 4) return 6
  if (lvl >= 3) return 5
  return 4
}

export function classifyWorkDomain({ task = '', context = '', contract = null, role = '', stage = '' } = {}) {
  if (stage) {
    const st = String(stage).toLowerCase()
    if (st === 'plan') return 'planning'
    if (st === 'plan-review' || st === 'adversarial-review') return 'review'
    if (st === 'implement') return 'frontend'
    if (st === 'harden') return 'debugging'
    if (st === 'final-gate') return 'testing'
    if (st === 'push') return 'release'
  }
  const contractText = contract && typeof contract === 'object'
    ? [contract.summary, ...(Array.isArray(contract.evidence) ? contract.evidence : [])].filter(Boolean).join(' ')
    : ''
  const haystack = `${task} ${context} ${contractText}`.toLowerCase()

  let bestDomain = null
  let bestScore = 0
  for (const [domain, words] of Object.entries(DOMAIN_KEYWORDS)) {
    let score = 0
    for (const w of words) {
      if (haystack.includes(w)) score += 1
    }
    if (score > bestScore) {
      bestScore = score
      bestDomain = domain
    }
  }
  if (bestDomain && bestScore > 0) return bestDomain
  return roleAffinity(role).defaultDomain
}

export function selectSkillSpec(domain, { task = '', context = '', contract = null } = {}) {
  const list = SKILL_CATALOG[domain] || SKILL_CATALOG.planning
  const haystack = `${task} ${context} ${contract?.summary || ''}`.toLowerCase()
  let best = list[0]
  let bestScore = -1
  for (const item of list) {
    let score = 0
    for (const kw of item.keywords) {
      if (haystack.includes(kw)) score += 1
    }
    if (score > bestScore) {
      bestScore = score
      best = item
    }
  }
  // Deterministischer Tie-Breaker anhand der Auftragslaenge, damit verschiedene
  // Aufgaben im selben Bereich unterschiedliche Skills praegen koennen.
  if (bestScore <= 0 && haystack.trim()) {
    let h = 0
    for (let i = 0; i < Math.min(haystack.length, 64); i += 1) h = (h * 31 + haystack.charCodeAt(i)) | 0
    best = list[Math.abs(h) % list.length]
  }
  return best
}

export function computeWorkDifficulty(job = {}, { isStage = false } = {}) {
  const usage = typeof job.usage === 'string' ? safeParse(job.usage, {}) : (job.usage || {})
  const totalTok = Number(usage.prompt_tokens || 0) + Number(usage.completion_tokens || 0)
  const ctxBytes = Number(job.context_bytes || job.contextBytes || 0)
  const hasContract = Boolean(job.contract && !job.contract_error && !job.contractError)
  const isWarn = job.status === 'complete_with_errors'

  let difficulty = 1
  if (totalTok >= 900 || ctxBytes >= 6000 || isStage) difficulty = 2
  if (totalTok >= 2400 || ctxBytes >= 16000 || (isStage && hasContract)) difficulty = 3

  let baseXp = difficulty === 3 ? 28 : difficulty === 2 ? 20 : 14
  if (hasContract) baseXp += 4
  if (isStage) baseXp += 6
  if (isWarn) baseXp = Math.max(6, Math.round(baseXp * 0.5))

  return { difficulty, baseXp, totalTok, hasContract }
}

function hydrateSkillRow(row) {
  return {
    id: row.id,
    agentId: row.agent_id,
    role: row.role,
    skillKey: row.skill_key,
    name: row.name,
    shortLabel: row.short_label,
    icon: row.icon || '◆',
    domain: row.domain,
    domainLabel: DOMAIN_META[row.domain]?.label || row.domain,
    originWork: row.origin_work,
    level: Number(row.level || 1),
    xp: Number(row.xp || 0),
    nextXp: Number(row.next_xp || 30),
    progressPct: Math.max(0, Math.min(100, Math.round((Number(row.xp || 0) / Math.max(1, Number(row.next_xp || 30))) * 100))),
    isSecretPower: Number(row.is_secret_power) === 1,
    powerValue: Number(row.power_value || 10),
    fusedFrom: safeParse(row.fused_from, []),
    slotIndex: Number(row.slot_index || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function hydrateImpulseRow(row) {
  return {
    id: Number(row.id),
    sourceKey: row.source_key,
    eventId: row.event_id !== null && row.event_id !== undefined ? Number(row.event_id) : null,
    jobId: row.job_id || null,
    missionId: row.mission_id || null,
    agentId: row.agent_id || null,
    role: row.role,
    domain: row.domain,
    domainLabel: DOMAIN_META[row.domain]?.label || row.domain,
    difficulty: Number(row.difficulty || 1),
    xpGain: Number(row.xp_gain || 0),
    skillKey: row.skill_key,
    skillName: row.skill_name,
    action: row.action,
    prevLevel: Number(row.prev_level || 1),
    newLevel: Number(row.new_level || 1),
    isSecretPower: Number(row.is_secret_power) === 1,
    summary: row.summary,
    createdAt: row.created_at,
  }
}

function recipeForPair(a, b) {
  if (!a || !b || a.id === b.id) return null
  if (a.domain === b.domain) {
    const base = SAME_DOMAIN_FUSION[a.domain] || SAME_DOMAIN_FUSION.planning
    return {
      key: `${base.key}-${a.domain}`,
      name: base.name,
      shortLabel: base.shortLabel,
      icon: base.icon,
      domain: a.domain,
      reason: `Redundanz-Abbau (${DOMAIN_META[a.domain]?.label || a.domain})`,
      isRedundant: true,
    }
  }
  const pairSet = new Set([a.domain, b.domain])
  for (const r of CROSS_FUSION_RECIPES) {
    if (pairSet.has(r.domains[0]) && pairSet.has(r.domains[1])) {
      return {
        key: r.key,
        name: r.name,
        shortLabel: r.shortLabel,
        icon: r.icon,
        domain: r.domain,
        reason: `Synergie ${DOMAIN_META[a.domain]?.short || a.domain} + ${DOMAIN_META[b.domain]?.short || b.domain}`,
        isRedundant: false,
      }
    }
  }
  return null
}

export function findFusionCandidates(skills = []) {
  const list = skills.map((s) => (s.skillKey ? s : hydrateSkillRow(s)))
  const candidates = []
  const seenPairs = new Set()

  // 1. Gleiche Domaene -> Redundanzen zuerst erkennen (kann 2 oder 3 Skills buendeln)
  const byDomain = new Map()
  for (const s of list) {
    if (!byDomain.has(s.domain)) byDomain.set(s.domain, [])
    byDomain.get(s.domain).push(s)
  }
  for (const [domain, group] of byDomain.entries()) {
    if (group.length < 2) continue
    const bundle = group.slice(0, 3)
    const spec = SAME_DOMAIN_FUSION[domain] || SAME_DOMAIN_FUSION.planning
    const ids = bundle.map((x) => x.id)
    const sig = [...ids].sort().join('|')
    seenPairs.add(sig)
    const maxLvl = Math.max(...bundle.map((x) => x.level))
    const sumPower = bundle.reduce((acc, x) => acc + x.powerValue, 0)
    candidates.push({
      id: `fuse-${sig}`,
      skillIds: ids,
      sourceNames: bundle.map((x) => x.name),
      targetKey: `${spec.key}`,
      targetName: spec.name,
      targetShort: spec.shortLabel,
      targetIcon: spec.icon,
      targetDomain: domain,
      resultingLevel: Math.min(9, maxLvl + 1),
      resultingPower: Math.round(sumPower * 1.45) + 6,
      reason: `Redundanz-Abbau (${DOMAIN_META[domain]?.label || domain})`,
      isRedundant: true,
      freedSlots: bundle.length - 1,
    })
  }

  // 2. Kuratierte Synergie-Paare ueber komplementaere Domaenen
  for (let i = 0; i < list.length; i += 1) {
    for (let k = i + 1; k < list.length; k += 1) {
      const a = list[i]
      const b = list[k]
      if (a.isSecretPower && b.isSecretPower) continue
      const recipe = recipeForPair(a, b)
      if (!recipe || recipe.isRedundant) continue
      const ids = [a.id, b.id]
      const sig = [...ids].sort().join('|')
      if (seenPairs.has(sig)) continue
      seenPairs.add(sig)
      candidates.push({
        id: `fuse-${sig}`,
        skillIds: ids,
        sourceNames: [a.name, b.name],
        targetKey: recipe.key,
        targetName: recipe.name,
        targetShort: recipe.shortLabel,
        targetIcon: recipe.icon,
        targetDomain: recipe.domain,
        resultingLevel: Math.min(9, Math.max(a.level, b.level) + 1),
        resultingPower: Math.round((a.powerValue + b.powerValue) * 1.5) + 8,
        reason: recipe.reason,
        isRedundant: false,
        freedSlots: 1,
      })
    }
  }

  // Fallback bei vollem Pool ohne kuratiertes Paar: zwei reguläre Skills konsolidieren
  if (!candidates.length && list.length >= 2) {
    const normals = list.filter((s) => !s.isSecretPower)
    const pair = normals.length >= 2 ? normals.slice(0, 2) : list.slice(0, 2)
    const [a, b] = pair
    const primaryDomain = a.domain
    const base = SAME_DOMAIN_FUSION[primaryDomain] || SAME_DOMAIN_FUSION.planning
    const ids = [a.id, b.id]
    candidates.push({
      id: `fuse-${ids.slice().sort().join('|')}`,
      skillIds: ids,
      sourceNames: [a.name, b.name],
      targetKey: `sp-combo-${primaryDomain}`,
      targetName: `${DOMAIN_META[primaryDomain]?.short || primaryDomain}-Synthese`,
      targetShort: `${DOMAIN_META[primaryDomain]?.short || 'Syn'}⚡`,
      targetIcon: '⚡',
      targetDomain: primaryDomain,
      resultingLevel: Math.min(9, Math.max(a.level, b.level) + 1),
      resultingPower: Math.round((a.powerValue + b.powerValue) * 1.4) + 6,
      reason: `Pool-Konsolidierung (${a.shortLabel} + ${b.shortLabel})`,
      isRedundant: false,
      freedSlots: 1,
    })
  }

  return candidates.sort((a, b) => Number(b.isRedundant) - Number(a.isRedundant) || b.resultingPower - a.resultingPower)
}

function compactAgentSlots(agentId) {
  const rows = all('SELECT id FROM agent_skills WHERE agent_id = ? ORDER BY is_secret_power DESC, slot_index ASC, created_at ASC', agentId)
  rows.forEach((r, idx) => {
    run('UPDATE agent_skills SET slot_index = ? WHERE id = ?', idx, r.id)
  })
}

function addXpToSkillRow(row, xpGain, now) {
  let level = Number(row.level || 1)
  let xp = Number(row.xp || 0) + Math.max(0, Number(xpGain) || 0)
  let nextXp = Number(row.next_xp || skillNextXpForLevel(level))
  const prevLevel = level

  while (xp >= nextXp && level < 9) {
    xp -= nextXp
    level += 1
    nextXp = skillNextXpForLevel(level)
  }

  const isSecret = Number(row.is_secret_power) === 1
  const powerValue = (isSecret ? 20 : 8) + level * (isSecret ? 9 : 4) + Math.floor(xp / 10)
  run(
    'UPDATE agent_skills SET level = ?, xp = ?, next_xp = ?, power_value = ?, updated_at = ? WHERE id = ?',
    level, xp, nextXp, powerValue, now, row.id,
  )
  return { prevLevel, newLevel: level, upgraded: level > prevLevel }
}

function performFusionTx(agentId, role, candidate, { sourceKey = null, trigger = 'manual', createdAt = nowIso() } = {}) {
  const rows = all('SELECT * FROM agent_skills WHERE agent_id = ?', agentId)
  const byId = new Map(rows.map((r) => [r.id, r]))
  const selected = candidate.skillIds.map((id) => byId.get(id)).filter(Boolean)
  if (selected.length < 2) return null

  const existingTarget = rows.find((r) => r.skill_key === candidate.targetKey && !candidate.skillIds.includes(r.id))
  const combinedFusedFrom = [
    ...(existingTarget ? safeParse(existingTarget.fused_from, []) : []),
    ...selected.flatMap((s) => {
      const inner = safeParse(s.fused_from, [])
      return inner.length ? inner : [s.name]
    }),
  ]
  const uniqueSources = [...new Set(combinedFusedFrom)].slice(0, 8)
  const carryXp = selected.reduce((sum, s) => sum + Number(s.xp || 0), 0)
  const prevMaxLevel = Math.max(...selected.map((s) => Number(s.level || 1)), Number(existingTarget?.level || 0))
  const newLevel = Math.min(9, prevMaxLevel + 1)
  const nextXp = skillNextXpForLevel(newLevel)
  const xpRemainder = Math.min(nextXp - 1, Math.round(carryXp * 0.5))
  const powerValue = Math.max(
    candidate.resultingPower,
    selected.reduce((sum, s) => sum + Number(s.power_value || 10), 0) + 10,
  )
  const originWork = `Fusion (${uniqueSources.join(' + ')})`.slice(0, 120)

  for (const s of selected) {
    run('DELETE FROM agent_skills WHERE id = ?', s.id)
  }

  let targetId
  if (existingTarget) {
    targetId = existingTarget.id
    run(
      `UPDATE agent_skills
       SET level = ?, xp = ?, next_xp = ?, power_value = ?, origin_work = ?, fused_from = ?, is_secret_power = 1, updated_at = ?
       WHERE id = ?`,
      newLevel, xpRemainder, nextXp, powerValue, originWork, JSON.stringify(uniqueSources), createdAt, targetId,
    )
  } else {
    targetId = newId('skill')
    const firstSlot = Math.min(...selected.map((s) => Number(s.slot_index || 0)))
    run(
      `INSERT INTO agent_skills
       (id, agent_id, role, skill_key, name, short_label, icon, domain, origin_work, level, xp, next_xp, is_secret_power, power_value, fused_from, slot_index, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`,
      targetId,
      agentId,
      role,
      candidate.targetKey,
      candidate.targetName,
      candidate.targetShort,
      candidate.targetIcon || '⚡',
      candidate.targetDomain,
      originWork,
      newLevel,
      xpRemainder,
      nextXp,
      powerValue,
      JSON.stringify(uniqueSources),
      firstSlot,
      createdAt,
      createdAt,
    )
  }

  compactAgentSlots(agentId)

  const impKey = sourceKey || `skill_fuse:${agentId}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`
  const summary = `⚡ Secret Power ‚${candidate.targetName}‘ (Lv.${newLevel}) aus ${selected.map((s) => s.name).join(' + ')} fusioniert (${trigger === 'auto' ? 'Auto-Fusion' : trigger === 'self_improvement' ? 'Self-Improvement' : 'Manuell'})`
  run(
    `INSERT OR IGNORE INTO skill_impulses
     (source_key, event_id, job_id, mission_id, agent_id, role, domain, difficulty, xp_gain, skill_key, skill_name, action, prev_level, new_level, is_secret_power, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    impKey,
    null,
    null,
    null,
    agentId,
    role,
    candidate.targetDomain,
    3,
    0,
    candidate.targetKey,
    candidate.targetName,
    'fused',
    prevMaxLevel,
    newLevel,
    1,
    summary,
    createdAt,
  )

  return {
    skill: hydrateSkillRow(get('SELECT * FROM agent_skills WHERE id = ?', targetId)),
    fusedNames: selected.map((s) => s.name),
    freedSlots: selected.length - (existingTarget ? 0 : 1),
    summary,
  }
}

function resolveAgentForWork(jobAgentId, role) {
  if (jobAgentId) {
    const exact = get('SELECT id, role FROM agents WHERE id = ?', jobAgentId)
    if (exact) return exact
  }
  const active = get(`SELECT id, role FROM agents WHERE role = ? AND state = 'active' ORDER BY created_at ASC LIMIT 1`, role)
  if (active) return active
  const any = get('SELECT id, role FROM agents WHERE role = ? ORDER BY created_at ASC LIMIT 1', role)
  if (any) return any
  return { id: `role-${role}`, role }
}

function applyLearningImpulseTx({
  sourceKey,
  eventId = null,
  jobId = null,
  missionId = null,
  agentId,
  role,
  domain,
  spec,
  difficulty,
  baseXp,
  createdAt,
}) {
  const already = get('SELECT id FROM skill_impulses WHERE source_key = ?', sourceKey)
  if (already) return null

  const aff = roleAffinity(role)
  const isPreferred = aff.preferred.includes(domain)
  const mult = isPreferred ? aff.bonusMult : 1.0
  const xpGain = Math.max(4, Math.round(baseXp * mult))

  const prefRow = get('SELECT * FROM agent_skill_prefs WHERE agent_id = ?', agentId)
  const ledgerSum = get('SELECT COALESCE(SUM(xp_delta), 0) AS xp FROM progression_ledger WHERE agent_id = ? OR (agent_id IS NULL AND role = ?)', agentId, role)
  const approxLvl = Number(ledgerSum?.xp || 0) >= 320 ? 4 : Number(ledgerSum?.xp || 0) >= 140 ? 3 : Number(ledgerSum?.xp || 0) >= 40 ? 2 : 1
  const capacity = resolvePoolCapacity(approxLvl, prefRow)
  const autoFuse = Number(prefRow?.auto_fuse || 0) === 1

  const existingRow = get('SELECT * FROM agent_skills WHERE agent_id = ? AND skill_key = ?', agentId, spec.key)
  const workLabel = DOMAIN_META[domain]?.label || domain
  const originLabel = `${workLabel} · ${spec.origin}`

  if (existingRow) {
    const res = addXpToSkillRow(existingRow, xpGain, createdAt)
    const action = res.upgraded ? 'upgraded' : 'xp'
    const summary = res.upgraded
      ? `Arbeit an ${workLabel} abgeschlossen → Skill ‚${existingRow.name}‘ auf Lv.${res.newLevel} gesteigert`
      : `Arbeit an ${workLabel} abgeschlossen → Skill ‚${existingRow.name}‘ (+${xpGain} Skill-XP)`
    run(
      `INSERT OR IGNORE INTO skill_impulses
       (source_key, event_id, job_id, mission_id, agent_id, role, domain, difficulty, xp_gain, skill_key, skill_name, action, prev_level, new_level, is_secret_power, summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      sourceKey, eventId, jobId, missionId, agentId, role, domain, difficulty, xpGain,
      existingRow.skill_key, existingRow.name, action, res.prevLevel, res.newLevel, Number(existingRow.is_secret_power) || 0, summary, createdAt,
    )
    return {
      action,
      agentId,
      role,
      domain,
      skillKey: existingRow.skill_key,
      skillName: existingRow.name,
      prevLevel: res.prevLevel,
      newLevel: res.newLevel,
      xpGain,
      summary,
      autoFused: null,
    }
  }

  let currentSkills = all('SELECT * FROM agent_skills WHERE agent_id = ? ORDER BY slot_index ASC', agentId)
  let autoFused = null

  // Wenn der Pool voll ist und Auto-Fusion aktiv ist, erst kompatible Skills konsolidieren.
  if (currentSkills.length >= capacity && autoFuse) {
    const candidates = findFusionCandidates(currentSkills)
    if (candidates.length) {
      autoFused = performFusionTx(agentId, role, candidates[0], {
        sourceKey: `${sourceKey}:autofuse`,
        trigger: 'auto',
        createdAt,
      })
      currentSkills = all('SELECT * FROM agent_skills WHERE agent_id = ? ORDER BY slot_index ASC', agentId)
    }
  }

  if (currentSkills.length < capacity) {
    const skillId = newId('skill')
    const initNext = skillNextXpForLevel(1)
    let initLevel = 1
    let initXp = xpGain
    let nextXp = initNext
    while (initXp >= nextXp && initLevel < 9) {
      initXp -= nextXp
      initLevel += 1
      nextXp = skillNextXpForLevel(initLevel)
    }
    const powerValue = 8 + initLevel * 4 + Math.floor(initXp / 10)
    run(
      `INSERT INTO agent_skills
       (id, agent_id, role, skill_key, name, short_label, icon, domain, origin_work, level, xp, next_xp, is_secret_power, power_value, fused_from, slot_index, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, '[]', ?, ?, ?)`,
      skillId, agentId, role, spec.key, spec.name, spec.shortLabel, spec.icon, domain, originLabel,
      initLevel, initXp, nextXp, powerValue, currentSkills.length, createdAt, createdAt,
    )
    const summary = `Arbeit an ${workLabel} abgeschlossen → Neuer Skill ‚${spec.name}‘ (Lv.${initLevel}) erlernt`
    run(
      `INSERT OR IGNORE INTO skill_impulses
       (source_key, event_id, job_id, mission_id, agent_id, role, domain, difficulty, xp_gain, skill_key, skill_name, action, prev_level, new_level, is_secret_power, summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      sourceKey, eventId, jobId, missionId, agentId, role, domain, difficulty, xpGain,
      spec.key, spec.name, 'learned', 0, initLevel, 0, summary, createdAt,
    )
    return {
      action: 'learned',
      agentId,
      role,
      domain,
      skillKey: spec.key,
      skillName: spec.name,
      prevLevel: 0,
      newLevel: initLevel,
      xpGain,
      summary,
      autoFused,
    }
  }

  // Pool ist voll (Auto-Fusion aus): verwandten Skill im Pool staerken,
  // waehrend das Fusionssignal auf dem Node/Drawer aktiv bleibt.
  const recipient = currentSkills.find((s) => s.domain === domain) || currentSkills[0]
  const res = addXpToSkillRow(recipient, Math.max(4, Math.round(xpGain * 0.75)), createdAt)
  const action = res.upgraded ? 'upgraded' : 'xp'
  const summary = res.upgraded
    ? `Pool voll · Arbeit an ${workLabel} → ‚${recipient.name}‘ auf Lv.${res.newLevel} gesteigert (Fusion bereit)`
    : `Pool voll · Arbeit an ${workLabel} → ‚${recipient.name}‘ (+${Math.max(4, Math.round(xpGain * 0.75))} XP, Fusion bereit)`
  run(
    `INSERT OR IGNORE INTO skill_impulses
     (source_key, event_id, job_id, mission_id, agent_id, role, domain, difficulty, xp_gain, skill_key, skill_name, action, prev_level, new_level, is_secret_power, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    sourceKey, eventId, jobId, missionId, agentId, role, domain, difficulty, Math.max(4, Math.round(xpGain * 0.75)),
    recipient.skill_key, recipient.name, action, res.prevLevel, res.newLevel, Number(recipient.is_secret_power) || 0, summary, createdAt,
  )
  return {
    action,
    agentId,
    role,
    domain,
    skillKey: recipient.skill_key,
    skillName: recipient.name,
    prevLevel: res.prevLevel,
    newLevel: res.newLevel,
    xpGain: Math.max(4, Math.round(xpGain * 0.75)),
    summary,
    autoFused: null,
    poolFull: true,
  }
}

export function syncSkillImpulses({ jobs: providedJobs = null, stages: providedStages = null, endEvents: providedEndEvents = null } = {}) {
  // progression.mjs gibt dieselben Snapshot-Daten weiter. Der Poll liest
  // Jobs, Missions-Stufen und Job-Events dadurch nicht ein zweites Mal.
  const jobs = Array.isArray(providedJobs) ? providedJobs : all('SELECT * FROM jobs ORDER BY created_at ASC')
  const jobById = new Map(jobs.map((j) => [j.id, j]))
  const stages = Array.isArray(providedStages) ? providedStages : all('SELECT * FROM mission_stages ORDER BY updated_at ASC')

  let endEvents = providedEndEvents instanceof Map ? providedEndEvents : new Map()
  if (!(providedEndEvents instanceof Map)) {
    const eventRows = all(`SELECT seq, type, data FROM events WHERE type = 'job.end' ORDER BY seq DESC LIMIT 1000`)
    for (const r of eventRows) {
      const d = safeParse(r.data, {})
      if (d.jobId && !endEvents.has(d.jobId)) endEvents.set(String(d.jobId), Number(r.seq))
    }
  }

  const emitted = []
  tx(() => {
    for (const job of jobs) {
      if (job.state !== 'complete' || Number(job.exit) !== 0 || job.contract_error) continue
      const sourceKey = `skill_job:${job.id}`
      if (get('SELECT id FROM skill_impulses WHERE source_key = ?', sourceKey)) continue

      const targetAgent = resolveAgentForWork(job.agent_id, job.role)
      const contract = safeParse(job.contract, null)
      const domain = classifyWorkDomain({ task: job.task, context: job.context, contract, role: job.role })
      const spec = selectSkillSpec(domain, { task: job.task, context: job.context, contract })
      const { difficulty, baseXp } = computeWorkDifficulty(job, { isStage: false })
      const createdAt = job.finished_at || job.created_at || nowIso()

      const res = applyLearningImpulseTx({
        sourceKey,
        eventId: endEvents.get(job.id) ?? null,
        jobId: job.id,
        missionId: null,
        agentId: targetAgent.id,
        role: job.role,
        domain,
        spec,
        difficulty,
        baseXp,
        createdAt,
      })
      if (res) emitted.push(res)
    }

    for (const st of stages) {
      if (st.state !== 'complete' || !st.job_id) continue
      const job = jobById.get(st.job_id)
      if (!job || job.state !== 'complete' || Number(job.exit) !== 0 || job.contract_error) continue
      const sourceKey = `skill_stage:${st.mission_id}:${st.stage}:${st.job_id}`
      if (get('SELECT id FROM skill_impulses WHERE source_key = ?', sourceKey)) continue

      const targetAgent = resolveAgentForWork(job.agent_id, job.role)
      const contract = safeParse(job.contract, null)
      const domain = classifyWorkDomain({ task: job.task, context: job.context, contract, role: job.role, stage: st.stage })
      const spec = selectSkillSpec(domain, { task: job.task, context: job.context, contract })
      const { difficulty, baseXp } = computeWorkDifficulty(job, { isStage: true })
      const createdAt = st.updated_at || nowIso()

      const res = applyLearningImpulseTx({
        sourceKey,
        eventId: endEvents.get(job.id) ?? null,
        jobId: st.job_id,
        missionId: st.mission_id,
        agentId: targetAgent.id,
        role: job.role,
        domain,
        spec,
        difficulty,
        baseXp,
        createdAt,
      })
      if (res) emitted.push(res)
    }
  })

  return { inserted: emitted.length, impulses: emitted }
}

export function buildSkillPoolView(agentId, role, agentLevel = 1) {
  const prefRow = get('SELECT * FROM agent_skill_prefs WHERE agent_id = ?', agentId)
  const capacity = resolvePoolCapacity(agentLevel, prefRow)
  const autoFuse = Number(prefRow?.auto_fuse || 0) === 1
  const skillRows = all('SELECT * FROM agent_skills WHERE agent_id = ? ORDER BY slot_index ASC, created_at ASC', agentId)
  const skills = skillRows.map(hydrateSkillRow)
  const fusionCandidates = findFusionCandidates(skills)
  const isFull = skills.length >= capacity
  const hasRedundancy = fusionCandidates.some((c) => c.isRedundant)
  const fusionReady = (isFull && fusionCandidates.length > 0) || hasRedundancy

  const recentImpulses = all(
    'SELECT * FROM skill_impulses WHERE agent_id = ? ORDER BY created_at DESC, id DESC LIMIT 12',
    agentId,
  ).map(hydrateImpulseRow)

  return {
    agentId,
    role,
    capacity,
    used: skills.length,
    isFull,
    autoFuse,
    fusionReady,
    preferredDirections: roleAffinity(role).preferred.map((d) => ({
      id: d,
      label: DOMAIN_META[d]?.label || d,
      short: DOMAIN_META[d]?.short || d,
      icon: DOMAIN_META[d]?.icon || '◆',
    })),
    skills,
    fusionCandidates,
    recentImpulses,
    latestImpulse: recentImpulses[0] || null,
  }
}

export function fuseAgentSkills(agentId, { skillIds = null, trigger = 'manual' } = {}) {
  const agent = get('SELECT id, role FROM agents WHERE id = ?', agentId)
  const fallbackRole = agent?.role || get('SELECT role FROM agent_skills WHERE agent_id = ? LIMIT 1', agentId)?.role
  if (!agent && !fallbackRole) {
    throw Object.assign(new Error('Agent unbekannt'), { code: 'not_found' })
  }
  const role = agent?.role || fallbackRole

  const outcome = tx(() => {
    const rows = all('SELECT * FROM agent_skills WHERE agent_id = ? ORDER BY slot_index ASC', agentId)
    const skills = rows.map(hydrateSkillRow)
    if (skills.length < 2) {
      throw Object.assign(new Error('Mindestens zwei Skills fuer eine Fusion noetig'), { code: 'bad_request' })
    }

    let candidate = null
    const candidates = findFusionCandidates(skills)
    if (Array.isArray(skillIds) && skillIds.length >= 2) {
      const wanted = new Set(skillIds.map(String))
      candidate = candidates.find((c) => c.skillIds.every((id) => wanted.has(id)) && wanted.size === c.skillIds.length)
      if (!candidate) {
        const picked = skills.filter((s) => wanted.has(s.id))
        if (picked.length < 2) throw Object.assign(new Error('Ausgewaehlte Skills nicht gefunden'), { code: 'bad_request' })
        const [a, b] = picked
        const recipe = recipeForPair(a, b) || {
          key: `sp-custom-${a.domain}`,
          name: `${DOMAIN_META[a.domain]?.short || a.domain}-Synthese`,
          shortLabel: `${DOMAIN_META[a.domain]?.short || 'Syn'}⚡`,
          icon: '⚡',
          domain: a.domain,
          reason: 'Manuelle Konsolidierung',
          isRedundant: a.domain === b.domain,
        }
        candidate = {
          id: 'manual',
          skillIds: picked.map((s) => s.id),
          sourceNames: picked.map((s) => s.name),
          targetKey: recipe.key,
          targetName: recipe.name,
          targetShort: recipe.shortLabel,
          targetIcon: recipe.icon,
          targetDomain: recipe.domain,
          resultingLevel: Math.min(9, Math.max(...picked.map((s) => s.level)) + 1),
          resultingPower: Math.round(picked.reduce((sum, s) => sum + s.powerValue, 0) * 1.45) + 8,
          reason: recipe.reason,
          isRedundant: Boolean(recipe.isRedundant),
          freedSlots: picked.length - 1,
        }
      }
    } else {
      candidate = candidates[0] || null
    }

    if (!candidate) {
      throw Object.assign(new Error('Keine kompatiblen Skills zur Fusion verfuegbar'), { code: 'bad_request' })
    }
    return performFusionTx(agentId, role, candidate, { trigger })
  })

  if (!outcome) {
    throw Object.assign(new Error('Fusion konnte nicht durchgefuehrt werden'), { code: 'bad_request' })
  }
  return {
    ok: true,
    ...outcome,
    skillPool: buildSkillPoolView(agentId, role),
  }
}

export function setAgentAutoFuse(agentId, enabled) {
  const agent = get('SELECT id, role FROM agents WHERE id = ?', agentId)
  if (!agent) {
    throw Object.assign(new Error('Agent unbekannt'), { code: 'not_found' })
  }
  const flag = enabled ? 1 : 0
  const now = nowIso()
  run(
    `INSERT INTO agent_skill_prefs (agent_id, auto_fuse, max_slots, updated_at)
     VALUES (?, ?, 4, ?)
     ON CONFLICT(agent_id) DO UPDATE SET auto_fuse = excluded.auto_fuse, updated_at = excluded.updated_at`,
    agentId, flag, now,
  )
  return {
    ok: true,
    agentId,
    autoFuse: flag === 1,
    skillPool: buildSkillPoolView(agentId, agent.role),
  }
}

// Hintergrund-Konsolidierung fuer Self-Improvement (nach Release oder Periodik):
// Synchronisiert offene Jobs der Session, fuehrt faellige Fusionen bei Auto-Fusion
// oder redundanten vollen Pools durch und gibt konkrete Befunde zurueck.
export function consolidateSelfImprovementSkills(sessionId = null) {
  const synced = syncSkillImpulses()
  const sessionJobs = sessionId
    ? all(`SELECT DISTINCT agent_id, role FROM jobs WHERE session_id = ? AND agent_id IS NOT NULL`, sessionId)
    : all(`SELECT id AS agent_id, role FROM agents WHERE state = 'active'`)

  const consolidated = []
  const fusionReady = []

  for (const row of sessionJobs) {
    const agentId = row.agent_id
    if (!agentId) continue
    const pool = buildSkillPoolView(agentId, row.role)
    if (!pool.fusionCandidates.length) continue
    const shouldAuto = pool.autoFuse || (pool.isFull && pool.fusionCandidates.some((c) => c.isRedundant))
    if (shouldAuto) {
      try {
        const res = fuseAgentSkills(agentId, { skillIds: pool.fusionCandidates[0].skillIds, trigger: 'self_improvement' })
        consolidated.push({
          agentId,
          role: row.role,
          skillName: res.skill.name,
          level: res.skill.level,
          fusedNames: res.fusedNames,
          summary: res.summary,
        })
      } catch {}
    } else if (pool.fusionReady) {
      fusionReady.push({
        agentId,
        role: row.role,
        candidate: pool.fusionCandidates[0].targetName,
      })
    }
  }

  return {
    impulsesSynced: synced.inserted,
    consolidated,
    fusionReady,
  }
}

export function recentSkillImpulses(limit = 30) {
  return all('SELECT * FROM skill_impulses ORDER BY created_at DESC, id DESC LIMIT ?', Math.max(1, Math.min(100, Number(limit) || 30)))
    .map(hydrateImpulseRow)
}
