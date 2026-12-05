// Gemeinsame, reine Domaenenlogik fuer Server, UI und Tests. Keine Node-API,
// keine Datenbank und kein HTTP: hier stehen nur benannte Regeln, die sonst
// dreimal in server.mjs, app.js und dem Orchestrator liegen.

export function clampCount(value, fallback, min, max) {
  const n = Number(value ?? fallback)
  return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.trunc(n))) : fallback
}

export function jobState(job) {
  return job?.status || job?.state || 'queued'
}

export function eventKind(type) {
  const value = String(type || '')
  if (value.startsWith('tool.')) return 'tool'
  if (value.startsWith('routing.')) return 'routing'
  if (value.startsWith('board.')) return 'board'
  if (value.startsWith('orchestrator.')) return 'adjust'
  if (value.startsWith('job.') || value.startsWith('llm.')) return 'job'
  return 'system'
}

export function sessionTurnState(job) {
  return jobState(job)
}

export function wantsOrchestrator(body = {}) {
  return body.orchestrator === true || body.orchestrator === 'true' ||
    String(body.role || '').toLowerCase() === 'orchestrator' ||
    body.hierarchical === true || body.hierarchical === 'true'
}

export function swarmPolicy(input = {}, defaults = {}) {
  return {
    collectors: clampCount(input.collectors, defaults.collectors ?? 4, 1, 12),
    thinkers: clampCount(input.thinkers, defaults.thinkers ?? 1, 0, 2),
    editors: clampCount(input.editors, defaults.editors ?? 2, 0, 6),
    reviewers: clampCount(input.reviewers, defaults.reviewers ?? 3, 1, 8),
  }
}

export function buildFlatSwarmTasks(goal, policy) {
  const tasks = []
  for (let i = 1; i <= policy.collectors; i++) {
    tasks.push({ role: 'code-researcher', task: `Bereich ${i}/${policy.collectors} sammeln: ${goal}. Lies nur diesen Ausschnitt, belege Pfad:Zeile, kein Vollbaum.` })
  }
  for (let i = 1; i <= policy.thinkers; i++) {
    tasks.push({ role: 'thinker', task: `Gesamtplan ${i}/${policy.thinkers}: ${goal}. Die Sammler laufen parallel; nutze den Session-Digest und markiere fehlende Befunde als offen. Scope und Abnahme knapp halten.` })
  }
  for (let i = 1; i <= policy.editors; i++) {
    tasks.push({ role: 'editor', task: `Kleiner Edit ${i}/${policy.editors}: ${goal}. Nur den zugewiesenen Bereich aendern, keine Sammelrefactors. Fehlt ein belegter Plan, blockiere statt zu raten.` })
  }
  for (let i = 1; i <= policy.reviewers; i++) {
    tasks.push({ role: 'crosscheck', task: `Review ${i}/${policy.reviewers}: ${goal}. Pruefe den aktuellen Stand adversarial, markiere offene Edits als findings.` })
  }
  return tasks
}