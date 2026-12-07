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
  if (value.startsWith('skill.')) return 'skill'
  if (value.startsWith('progression.')) return 'progression'
  if (value.startsWith('job.') || value.startsWith('llm.')) return 'job'
  return 'system'
}

export const CAST_ROLE_NAMES = Object.freeze({
  orchestrator: 'Kuro',
  'department-manager': 'Aoi',
  'team-lead': 'Ren',
  thinker: 'Sora',
  atomizer: 'Mio',
  editor: 'Yui',
  crosscheck: 'Nao',
  'static-analyst': 'Hana',
  'test-agent': 'Rin',
})

export function castNameForRole(role) {
  const key = String(role || '')
  return CAST_ROLE_NAMES[key] || key || 'Gefährte'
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

const INFRA_ERROR_RE = /daemon abgebrochen|daemon neu gestartet|vorheriger lauf abgebrochen|worker abgebrochen|process.*killed|sigterm|sigkill|\b429\b|rate[_ -]?limit|rpm[_ -]?limit|\brpm\b.*limit|too many requests|cooldown|all_keys_busy|alle schluessel|alle schlüssel|route_exhausted|route_stability|pfad-\/antwortabbruch|provider.*(timeout|error|unavailable|busy|limit|429)|upstream.*(timeout|error)|kapazitaet|kapazität|econnreset|etimedout|econnrefused|socket hang up|network error|fetch failed/i
const CONTRACT_INFRA_RE = /daemon abgebrochen|all_keys_busy|alle schluessel|alle schlüssel|rate[_ -]?limit|rpm[_ -]?limit|\b429\b|too many requests|route_exhausted/i

// Trennt echte Modell-/Arbeitsweise-Fehler von Infrastruktur-, Daemon- und RPM-Abbruechen.
export function isInfraOrExternalFailure(job = {}) {
  if (!job || typeof job !== 'object') return { infra: false, reasonCode: '', label: '' }
  const state = String(job.state || '').toLowerCase()
  const status = String(job.status || '').toLowerCase()
  const exit = job.exit !== null && job.exit !== undefined && job.exit !== '' ? Number(job.exit) : null
  const err = String(job.error || '')
  const preview = String(job.result_preview || job.resultPreview || '')
  const contractErr = String(job.contract_error || job.contractError || '')

  if (/daemon abgebrochen|daemon neu gestartet|vorheriger lauf abgebrochen|worker abgebrochen/i.test(`${err} ${status} ${preview}`)) {
    return { infra: true, reasonCode: 'daemon_abort', label: 'Daemon abgebrochen' }
  }
  if (state === 'cancelled' || status === 'cancelled' || exit === 98) {
    return { infra: true, reasonCode: 'cancelled', label: 'Auftrag abgebrochen' }
  }
  const errStatusText = `${err} ${status}`
  if (
    exit === 3 ||
    exit === 94 ||
    INFRA_ERROR_RE.test(errStatusText) ||
    CONTRACT_INFRA_RE.test(contractErr)
  ) {
    const isRate = /\b429\b|rate[_ -]?limit|rpm|too many requests|cooldown|all_keys_busy|alle schluessel|alle schlüssel|kapazitaet|kapazität/i.test(`${errStatusText} ${contractErr}`)
    return {
      infra: true,
      reasonCode: isRate ? 'rate_limit' : 'infra_route',
      label: isRate ? 'RPM-/Rate-Limit (extern)' : 'Provider-/Pfadabbruch (extern)',
    }
  }
  return { infra: false, reasonCode: '', label: '' }
}

// Deterministisch-variante Textgenerierung fuer Laufzeit-Events, XP-Dialoge,
// Skill-Impulse, Schmiede-Puls und Buehnenzustaende (ohne feste Einheitsphrasen).

export function hashSeed(input) {
  const s = String(input ?? '')
  let h = 2166136261
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function pickVariant(variants, seed) {
  if (!Array.isArray(variants) || variants.length === 0) return ''
  const idx = hashSeed(seed) % variants.length
  return variants[idx]
}

const ROLE_FLAIR = Object.freeze({
  orchestrator: { title: 'Gildenmeister', toolNoun: 'Leitstab', roomVerb: 'koordiniert' },
  'department-manager': { title: 'Sektor-Vogt', toolNoun: 'Sektor-Tafel', roomVerb: 'steuert' },
  'team-lead': { title: 'Taktik-Hauptmann', toolNoun: 'Marschplan', roomVerb: 'taktet' },
  thinker: { title: 'Runen-Denker', toolNoun: 'Architektur-Karte', roomVerb: 'durchdenkt' },
  atomizer: { title: 'Werkstück-Teiler', toolNoun: 'Trennkeil', roomVerb: 'schneidet' },
  editor: { title: 'Code-Schmied', toolNoun: 'Amboss', roomVerb: 'schmiedet' },
  crosscheck: { title: 'Prüf-Klinge', toolNoun: 'Prüfmaß', roomVerb: 'durchleuchtet' },
  'static-analyst': { title: 'Siegel-Wächter', toolNoun: 'Prüfsiegel', roomVerb: 'prüft' },
  'test-agent': { title: 'Prüf-Gefährte', toolNoun: 'Prüfstand', roomVerb: 'verifiziert' },
  'red-team': { title: 'Schatten-Späher', toolNoun: 'Schwachstellen-Linse', roomVerb: 'sondiert' },
  harden: { title: 'Bollwerk-Schmied', toolNoun: 'Schutzwall', roomVerb: 'härtet' },
  compress: { title: 'Sieb-Meister', toolNoun: 'Feinsieb', roomVerb: 'verdichtet' },
  distill: { title: 'Alchemist', toolNoun: 'Destille', roomVerb: 'destilliert' },
})

function flairFor(role) {
  const key = String(role || '').toLowerCase()
  return ROLE_FLAIR[key] || { title: key || 'Gefährte', toolNoun: 'Werkbank', roomVerb: 'bearbeitet' }
}

export function narrateXpEvent({
  kind = 'redemption_bonus',
  agentName = 'Gefährte',
  role = '',
  patternLabel = 'Arbeitsmuster',
  xpDelta = 0,
  streak = 1,
  priorFails = 1,
  reasonCode = '',
  seed = '',
} = {}) {
  const flair = flairFor(role)
  const fullSeed = `${kind}|${role}|${patternLabel}|${xpDelta}|${streak}|${seed}`

  if (kind === 'redemption_bonus') {
    const abs = Math.abs(Number(xpDelta || 0))
    return pickVariant([
      `${agentName} knackt "${patternLabel}" nach ${priorFails}× Reibung sauber (+${abs} Bonus-XP)`,
      `${agentName} dreht das Muster "${patternLabel}" am ${flair.toolNoun} ins Reine (+${abs} Bonus-XP)`,
      `Saubere Kehrtwende von ${agentName}: "${patternLabel}" sitzt fehlerfrei (+${abs} Bonus-XP)`,
      `${agentName} räumt "${patternLabel}" nach ${priorFails}× Vorfehler ab (+${abs} Bonus-XP)`,
      `Stark gelöst, ${agentName} — "${patternLabel}" läuft jetzt glatt (+${abs} Bonus-XP)`,
    ], fullSeed)
  }

  if (kind === 'repeat_penalty') {
    return pickVariant([
      `${agentName}, du hast schonwieder "${patternLabel}" in der ${streak}. Folge nicht sauber gehalten (${xpDelta} XP)`,
      `${agentName}, du hast schonwieder bei "${patternLabel}" denselben Knick drin — Serie ×${streak} (${xpDelta} XP)`,
      `Achtung ${agentName}: du hast schonwieder "${patternLabel}" übersehen (${xpDelta} XP · ×${streak})`,
      `${agentName}, am ${flair.toolNoun} hakt es erneut — du hast schonwieder "${patternLabel}" offen gelassen (${xpDelta} XP)`,
      `${agentName}, du hast schonwieder "${patternLabel}" verfehlt — Arbeitsweise nachschärfen (${xpDelta} XP)`,
    ], fullSeed)
  }

  if (kind === 'first_penalty') {
    return pickVariant([
      `${agentName}, "${patternLabel}" braucht eine präzisere Runde am ${flair.toolNoun} (${xpDelta} XP)`,
      `${agentName}: Bei "${patternLabel}" stimmt das Ergebnis noch nicht — Nachbesserung nötig (${xpDelta} XP)`,
      `${agentName} stolpert über "${patternLabel}" — Scope & Belege vor Abschluss enger prüfen (${xpDelta} XP)`,
      `Rückschlag für ${agentName} bei "${patternLabel}": Arbeitsweise nachjustieren (${xpDelta} XP)`,
    ], fullSeed)
  }

  if (kind === 'infra_neutral') {
    if (reasonCode === 'daemon_abort') {
      return pickVariant([
        `Daemon-Neustart unterbrach den Lauf von ${agentName} — kein XP-Abzug`,
        `Laufzeit-Unterbrechung am Daemon: ${agentName} bleibt XP-neutral`,
        `Externer Daemon-Abbruch erkannt — Arbeitsbilanz von ${agentName} bleibt unberührt`,
      ], fullSeed)
    }
    if (reasonCode === 'rate_limit' || reasonCode === 'infra_route') {
      return pickVariant([
        `RPM-/Pfadlimit bremste ${agentName} aus — kein Modellfehler, 0 XP-Abzug`,
        `Warteschleife durch Provider-/Schlüssel-Limit für ${agentName} — XP bleibt geschützt`,
        `Kapazitätsgrenze auf dem Pfad (429/Route) — ${agentName} trägt dafür keinen XP-Malus`,
      ], fullSeed)
    }
    return pickVariant([
      `Lauf abgebrochen — verbucht als neutrale Erfahrung für ${agentName}`,
      `Manueller/sauberer Abbruch bei ${agentName} ohne XP-Abzug`,
    ], fullSeed)
  }

  return `${agentName}: ${patternLabel}`
}

export function narrateJobSuccessReason({ jobId = '', role = '', taskEssence = '', hasBonus = false } = {}) {
  const shortId = String(jobId || '').slice(-8)
  const flair = flairFor(role)
  const topic = taskEssence && taskEssence !== 'Auftragsausführung' ? ` („${taskEssence}“)` : ''
  if (hasBonus) {
    return pickVariant([
      `Sauberes Ergebnis${topic} mit validem Contract-Beleg (${shortId})`,
      `Auftrag${topic} verifiziert am ${flair.toolNoun} abgeschlossen (${shortId})`,
      `Ergebnis & Nachweis für „${taskEssence || role}“ lückenlos geliefert (${shortId})`,
      `Contract & Output-Qualität bestätigt${topic} (${shortId})`,
    ], `${jobId}|bonus`)
  }
  return pickVariant([
    `Auftrag${topic} sauber abgeschlossen (${shortId})`,
    `Werkstück${topic} stabil zu Ende geführt (${shortId})`,
    `${flair.title}-Lauf${topic} ordentlich beendet (${shortId})`,
  ], `${jobId}|clean`)
}

export function narrateSkillImpulse({
  action = 'learned',
  role = '',
  domainLabel = '',
  skillName = 'Skill',
  prevLevel = 1,
  newLevel = 1,
  xpGain = 0,
  medianPct = 50,
  trendDelta = 0,
  utilityPct = 30,
  weight = 1.0,
  seed = '',
} = {}) {
  const fullSeed = `${action}|${role}|${skillName}|${prevLevel}|${newLevel}|${seed}`
  if (action === 'learned') {
    return pickVariant([
      `Neues Handwerk im Bereich ${domainLabel || 'Praxis'}: ‚${skillName}‘ geschmiedet (+${xpGain} EP)`,
      `Erfahrung aus ${domainLabel || 'dem Lauf'} verdichtet sich zu ‚${skillName}‘ Lv.${newLevel} (+${xpGain} EP)`,
      `${flairFor(role).title} formt neues Talent ‚${skillName}‘ für ${domainLabel || 'künftige Aufgaben'} (+${xpGain} EP)`,
      `Praxis-Impuls setzt ‚${skillName}‘ (Lv.${newLevel}) neu in den Pool (+${xpGain} EP)`,
    ], fullSeed)
  }
  if (action === 'upgraded') {
    return pickVariant([
      `‚${skillName}‘ reift auf Lv.${newLevel} (${domainLabel || 'Praxis'} · +${xpGain} EP)`,
      `Durchschlag am ${flairFor(role).toolNoun}: ‚${skillName}‘ steigt von Lv.${prevLevel} auf Lv.${newLevel}`,
      `Routine zahlt sich aus — ‚${skillName}‘ erreicht Lv.${newLevel} (+${xpGain} EP)`,
    ], fullSeed)
  }
  if (action === 'xp') {
    return pickVariant([
      `‚${skillName}‘ gewinnt +${xpGain} EP durch Praxiseinsatz in ${domainLabel || 'Aufträgen'}`,
      `Feinschliff an ‚${skillName}‘ (+${xpGain} EP in ${domainLabel || 'Arbeit'})`,
      `Spürbarer Praxis-Impuls für ‚${skillName}‘ (+${xpGain} EP)`,
    ], fullSeed)
  }
  if (action === 'escalated') {
    return pickVariant([
      `Arbeitsweise-Eskalation (Median ${medianPct}%, Tendenz ${trendDelta}) → Neuer Skill ‚${skillName}‘ geschmiedet`,
      `Kurskorrektur in der Methodik (Median ${medianPct}%) → ‚${skillName}‘ zur Stabilisierung geschmiedet`,
      `Arbeitsstil nachgeschärft (Tendenz ${trendDelta}) → neues Arbeitsweise-Talent ‚${skillName}‘`,
    ], fullSeed)
  }
  if (action === 'forgotten') {
    return pickVariant([
      `Brauchbarkeit zu gering (${utilityPct}% Nutzen · Gewicht ${weight}) → Skill ‚${skillName}‘ vergessen`,
      `Pool entlastet: ‚${skillName}‘ (${utilityPct}% Nutzen, Gewicht ${weight}) räumt Platz für Besseres`,
    ], fullSeed)
  }
  return `${skillName} (${action})`
}

export function narrateTraceEvent(ev = {}) {
  const payload = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
  const refs = ev.refs && typeof ev.refs === 'object' ? ev.refs : ev
  const type = String(ev.type || '')
  const seed = `${ev.id ?? ''}|${ev.t ?? ''}|${type}`
  const role = refs.role || payload.role || payload.author || ''
  const name = role ? flairFor(role).title : ''
  const whoRef = refs.jobId || ev.jobId || refs.threadId || ev.threadId || ''
  const prefix = whoRef ? `${whoRef}  ` : ''

  if (type === 'skill.activated') {
    const sk = payload.skillName || 'Skill'
    const reason = payload.matchReason ? ` (${payload.matchReason})` : ''
    return prefix + `⚡ Fähigkeit aktiviert: ${sk}${reason}`
  }
  if (type.startsWith('skill.outjob.')) {
    if (payload.summary) return prefix + payload.summary
    const target = payload.skillName || payload.sourceJobId || role
    return prefix + pickVariant([
      `⚒ Skill-Schmiede Outjob für ${target}`,
      `⚒ Talentschmiede prüft Praxisfunde (${target})`,
      `⚒ Outjob feilt an der Fähigkeit (${target})`,
    ], seed)
  }
  if (type.startsWith('skill.')) {
    if (payload.summary) return prefix + payload.summary
    return prefix + pickVariant([
      `${role || 'Agent'} veredelt ‚${payload.skillName || 'Talent'}‘${payload.level ? ` · Lv.${payload.level}` : ''}`,
      `Talentbewegung bei ${role || 'Gilde'}: ‚${payload.skillName || 'Talent'}‘`,
    ], seed)
  }
  if (type.startsWith('progression.')) {
    if (payload.dialogue || payload.summary) return prefix + (payload.dialogue || payload.summary)
    return prefix + pickVariant([
      `Erfahrungs-Update für ${payload.agentName || role || 'Gefährte'} (${payload.xpDelta > 0 ? '+' : ''}${payload.xpDelta || 0} XP)`,
      `Fortschritts-Eintrag: ${payload.agentName || role || 'Gefährte'}`,
    ], seed)
  }
  if (type.startsWith('routing.')) {
    const route = payload.von && payload.nach ? `${payload.von} → ${payload.nach}` : (payload.provider || 'Pfad')
    const base = [route, payload.modell, payload.grund || payload.hinweis, payload.status].filter(Boolean).join(' · ')
    return prefix + pickVariant([
      `Pfad-Wechsel: ${base}`,
      `Schlüssel-/Modellrouting: ${base}`,
      `Verbindungs-Signal: ${base}`,
    ], seed)
  }
  if (type.startsWith('mission.')) {
    const msg = [payload.stage, payload.bericht, payload.hinweis, ev.source || payload.source].filter(Boolean).join(' · ')
    return prefix + pickVariant([
      `Missions-Takt: ${msg || type}`,
      `Etappe gemeldet: ${msg || type}`,
      `Fortschritt im Auftrag: ${msg || type}`,
    ], seed)
  }
  if (type === 'llm.request') {
    const m = payload.modell || payload.model || ''
    return prefix + pickVariant([
      `${name || 'Gefährte'} befragt Modell${m ? ` (${m})` : ''}`,
      `Denkanstoß an ${m || 'Modell'} durch ${role || 'Agent'}`,
      `Modellanfrage läuft${m ? ` · ${m}` : ''}`,
    ], seed)
  }
  if (type === 'llm.response' || type === 'llm.done') {
    return prefix + pickVariant([
      `Antwort eingetroffen für ${role || 'Agent'}`,
      `Modell liefert Resultat an ${name || role || 'Werkbank'}`,
    ], seed)
  }
  if (type.startsWith('tool.')) {
    const tool = payload.werkzeug || payload.tool || payload.art || 'Werkzeug'
    return prefix + pickVariant([
      `${role || 'Agent'} greift zu ${tool}`,
      `Werkzeug-Einsatz: ${tool}${role ? ` (${role})` : ''}`,
      `Klingenschlag mit ${tool}`,
    ], seed)
  }
  if (type === 'job.queued' || type === 'job.added') {
    return prefix + pickVariant([
      `Neuer Auftrag für ${role || 'Gilde'} eingereiht`,
      `Arbeitsauftrag an ${name || role || 'Werkbank'} übergeben`,
      `Aufnahme in die Schmiede (${role || 'offen'})`,
    ], seed)
  }
  if (type === 'job.end' || type === 'job.finished') {
    const ex = payload.exit
    if (ex === 0) {
      return prefix + pickVariant([
        `${name || role || 'Gefährte'} meldet sauberen Abschluss (Exit 0)`,
        `Werkstück fertiggestellt durch ${role || 'Agent'} (Exit 0)`,
        `Auftrag rund abgeschlossen (${role || 'Agent'} · Exit 0)`,
      ], seed)
    }
    return prefix + pickVariant([
      `${name || role || 'Agent'} bricht mit Exit ${ex ?? '?'} ab`,
      `Lauf beendet: ${payload.status || 'Fehler'} (Exit ${ex ?? '?'})`,
    ], seed)
  }
  if (type.startsWith('board.')) {
    const actor = payload.author || payload.role || refs.role || 'Team'
    if (type === 'board.post') return prefix + pickVariant([`${actor} eröffnet eine Frage im Forum`, `Neuer Forums-Faden von ${actor}`], seed)
    if (type === 'board.seen' || type === 'board.fetch') return prefix + pickVariant([`${actor} liest den Forums-Ping`, `${actor} holt Rückfrage ab`], seed)
    if (type === 'board.answered' || type === 'board.comment') return prefix + pickVariant([`${actor} antwortet im Forum`, `Rückmeldung von ${actor} eingegangen`], seed)
  }
  if (type === 'daemon.recover' || type === 'daemon.start' || type === 'http.listen') {
    return prefix + pickVariant([
      'Schmiede-Daemon synchronisiert und einsatzbereit',
      'Leitstand lauscht am Takt — Werkbänke bereit',
      'Daemon-Wache hochgefahren',
    ], seed)
  }
  if (type === 'capabilities.sync') {
    return prefix + pickVariant([
      'Fähigkeits- & Modellregister abgeglichen',
      'Werkzeug- und Rollenprofil synchronisiert',
    ], seed)
  }
  if (type === 'job.start' || type === 'job.claim') {
    return prefix + pickVariant([
      `${name || role || 'Gefährte'} nimmt Arbeit am ${flairFor(role).toolNoun} auf`,
      `Lauf gestartet für ${role || 'Agent'}`,
    ], seed)
  }

  const fallback = payload.werkzeug || payload.art || payload.status || refs.role || payload.role || payload.author || payload.hinweis || ''
  return prefix + fallback
}

export function narrateActivityPulse({
  activeJob = null,
  latestEvent = null,
  recentCompleted = null,
  actorName = '',
  phaseLabel = '',
  taskShort = '',
  nowMs = 0,
} = {}) {
  const minuteSeed = Math.floor((nowMs || 0) / 45000)
  if (activeJob) {
    const role = activeJob.role || ''
    const flair = flairFor(role)
    const name = actorName || role
    const task = taskShort || activeJob.state
    const tagText = phaseLabel || pickVariant(['Im Takt', 'Am Werk', 'Wacht'], `${activeJob.id}|tag`)
    const summary = pickVariant([
      `${name} ${flair.roomVerb}: ${task}`,
      `${name} am ${flair.toolNoun} — ${task}`,
      `${tagText}: ${name} · ${task}`,
    ], `${activeJob.id}|${activeJob.state}|${task}`)
    return { tagText, summary }
  }
  if (latestEvent) {
    const evType = String(latestEvent.type || '')
    const rawSummary = narrateTraceEvent(latestEvent).replace(/^[a-z0-9_-]+\s{2}/i, '').trim()
    const cleanActor = String(actorName || '').trim()
    const alreadyStartsWithActor = cleanActor && rawSummary.toLowerCase().startsWith(cleanActor.toLowerCase())
    const summary = rawSummary
      ? (cleanActor && !alreadyStartsWithActor && rawSummary.toLowerCase() !== cleanActor.toLowerCase()
          ? `${cleanActor} · ${rawSummary}`
          : rawSummary)
      : `${cleanActor ? `${cleanActor} · ` : ''}${evType}`
    const tagText = evType.startsWith('llm.') ? 'Stimme'
      : evType.startsWith('tool.') ? (latestEvent.werkzeug || latestEvent.payload?.werkzeug || 'Klinge')
      : evType.startsWith('routing.') ? 'Pfad'
      : evType.startsWith('skill.') ? 'Talent'
      : evType.startsWith('progression.') ? 'Erfahrung'
      : 'Impuls'
    return { tagText, summary }
  }
  if (recentCompleted) {
    const name = actorName || recentCompleted.role || 'Gilde'
    return {
      tagText: recentCompleted.exit === 0 ? 'Vollendet' : 'Geprüft',
      summary: pickVariant([
        `${name} legte ab: ${taskShort || 'Auftrag'}`,
        `Zuletzt am Amboss (${name}): ${taskShort || 'Auftrag'}`,
      ], `${recentCompleted.id}|done`),
    }
  }
  return {
    tagText: pickVariant(['Wacht', 'Ruht', 'Bereit'], `idle-tag|${minuteSeed}`),
    summary: pickVariant([
      'Gilde bereit — Wache am Feuer',
      'Werkbänke geordnet — wartet auf den nächsten Funken',
      'Ruhige Halle — die Schmiede hält den Takt bereit',
      'Alle Plätze aufmerksam — bereit für neue Aufträge',
    ], `idle-sum|${minuteSeed}`),
  }
}

export function narrateAgentStateWord({ role = '', ping = '', active = false, done = null, nowMs = 0 } = {}) {
  const bucket = Math.floor((nowMs || 0) / 30000)
  const seed = `${role}|${ping}|${active ? 1 : 0}|${done?.id || ''}|${bucket}`
  if (ping === 'open') return pickVariant(['wartet', 'horcht', 'fragt nach'], seed)
  if (active) return pickVariant(['arbeitet', 'schmiedet', 'wirkt'], seed)
  if (done) {
    return done.exit === 0
      ? pickVariant(['fertig', 'rund', 'geliefert'], seed)
      : pickVariant(['gescheitert', 'hakt', 'gestoppt'], seed)
  }
  return pickVariant(['bereit', 'wach', 'klar'], seed)
}

export function narrateHandoffBanner({ role = '', jobId = '', task = '' } = {}) {
  const flair = flairFor(role)
  return pickVariant([
    'Pfad aktiv · im Fokus',
    `Fokus am ${flair.toolNoun}`,
    'Faden unter Strom',
  ], `${role}|${jobId}|${task}`)
}
