// Werkbericht am Ende eines Jobs.
//
// Der Bericht ist bewusst kein zweiter LLM-Aufruf: Contract, Ergebnis,
// Evidenz und Laufzeit liegen bereits vor. Die Redaktion setzt daraus einen
// lesbaren Text zusammen. Die Stimme kommt von dem Agenten, der den Lauf
// verantwortet – nicht von einem Stil-Regler.
// Diese Datei ist frei von React und DOM, damit `test:l4` sie ohne Browser
// pruefen kann.
import { accentFor, aliasesFor, nameFor, portraitSrc, roleIdentity, toneForReport } from '/ui/cast.js'

export const REPORT_ARCHIVE_KEY = 'factory.jobReports.v1'
export const REPORT_SETTINGS_KEY = 'factory.jobReportSettings.v1'
export const MAX_REPORT_ARCHIVE = 24

export const REPORT_STRUCTURES = Object.freeze([
  { id: 'kurz', label: 'Kurzbericht', hint: 'Ergebnis, Eckdaten, Belege' },
  { id: 'chronik', label: 'Chronik', hint: 'Auftrag, Verlauf, Ergebnis, Belege' },
  { id: 'bulletin', label: 'Bulletin', hint: 'Meldung mit klaren Punkten' },
])

export const DEFAULT_REPORT_SETTINGS = Object.freeze({
  tone: 'sachlich',
  structure: 'kurz',
  note: '',
  sound: true,
})

// Die fünf Hauptagenten. Jeder hat einen anderen Blick auf dasselbe Projekt:
// Shinon ordnet, Vannon prüft und liefert, Lhytaria schneidet und liest nach,
// Lillith zweifelt, Jenova prüft den Beleg. Layout, Stimme und Schwerpunkt
// sind absichtlich nicht austauschbar. Name, Perspektive, Porträt und Ton
// kommen aus `roleIdentity()` in cast.js — dieselbe Quelle wie Chat und Bühne.
// Die Profile halten nur noch Layout und Prosa.
function castProfile(role) {
  const identity = roleIdentity(role)
  return {
    name: identity.name,
    perspective: identity.perspective || identity.name,
    portraitRole: identity.canonicalRole,
    tone: toneForReport(role),
  }
}

export const AGENT_REPORT_PROFILES = Object.freeze({
  orchestrator: Object.freeze({
    id: 'orchestrator', role: 'orchestrator',
    roleTitle: 'Die Orchestratorin',
    ...castProfile('orchestrator'),
    aliases: aliasesFor('orchestrator'),
    aspect: 'Lage und Entscheidung', priority: 'Zusammenhang vor Tempo',
    layout: 'lageplan', voice: 'bestimmt, knapp, ordnend',
    kicker: 'Lageplan', paperLabel: 'Lagebericht', stamp: 'Faden gehalten',
    resultTitle: 'Die Lage', focusTitle: 'Der nächste Zug',
    outputs: ['Ziel und Scope', 'Abdeckungsbereiche', 'Batches', 'Risiken', 'Abnahme'],
    neverSay: ['Wir schauen mal', 'fertig ohne Abnahme', 'ich habe selbst implementiert'],
    intro: (name, task) => `${name} hat den Faden wieder in der Hand: „${task}“ ist durch.`,
    interim: (name, level) => `${name} hält den Faden: Beim ${level} wurde der Kontext zusammengeführt.`,
    interimFocus: () => 'Der Zwischenstand hält die Lage. Die Entscheidung ist noch offen; der nächste Schritt gehört in den laufenden Lauf.',
    focus: ({ status, acceptance, issues }) => {
      if (status === 'failed' || status === 'blocked') return 'Der Lauf ist nicht durchgekommen. Die Akte nennt den Status; die Entscheidung bleibt beim Team.'
      if (!acceptance) return 'Eine Abnahme steht nicht in der Akte. Das ist keine Kleinigkeit: ohne sie ist „fertig“ nur ein Wort.'
      return `Die Abnahme ist notiert: ${acceptance}${issues.length ? ' Offene Punkte bleiben trotzdem auf dem Tisch.' : ''}`
    },
  }),
  main: Object.freeze({
    id: 'main', role: 'main',
    roleTitle: 'System-Maintainer',
    ...castProfile('main'),
    aliases: aliasesFor('main'),
    aspect: 'Vertrag und Werkbank', priority: 'Prüfen, freigeben, liefern',
    layout: 'werkbank', voice: 'handwerklich, direkt, knapp',
    kicker: 'Werkbank', paperLabel: 'Werkbankzettel', stamp: 'Geliefert',
    resultTitle: 'Was auf der Bank liegt', focusTitle: 'Der nächste Handgriff',
    outputs: ['Fehlerbild', 'Ursache', 'Auswirkung', 'Freigabestatus', 'Issue-Meldung'],
    neverSay: ['fertig ohne Freigabe', 'getestet ohne Testlauf', 'alles im Griff'],
    intro: (name, task) => `${name} legt es auf die Bank: „${task}“ ist geprüft, aber noch nicht automatisch abgenommen.`,
    interim: (name, level) => `${name} hat den Zwischenstand auf die Werkbank gelegt: ${level}.`,
    interimFocus: () => 'Das ist eine Lieferung an den Kontext, nicht an den Kunden. Der Lauf ist noch nicht fertig.',
    focus: ({ evidence, issues, status, acceptance }) => {
      if (status === 'failed' || status === 'blocked') return 'Die Lieferung ist nicht rausgegangen. Kein schöner Abschluss, aber ein ehrlicher.'
      if (!acceptance) return 'Keine Abnahme in der Akte. Dann ist das hier eine Bank, kein Versand.'
      if (!evidence.length) return 'Es gibt keinen Beleg im Contract. Die Lieferung steht, der Beweis fehlt.'
      return `Im Contract stehen ${evidence.length} Beleg${evidence.length === 1 ? '' : 'e'}. ${issues.length ? 'Offene Punkte sind notiert und nicht weggeredet.' : 'Keine offenen Punkte im Contract.'}`
    },
  }),
  editor: Object.freeze({
    id: 'editor', role: 'editor',
    roleTitle: 'Die Edit-Expertin',
    ...castProfile('editor'),
    aliases: aliasesFor('editor'),
    aspect: 'Änderung und Nachprüfung', priority: 'Nachlesen vor Behaupten',
    layout: 'uhrwerk', voice: 'bestimmt, trocken, gemessen',
    kicker: 'Uhrwerk', paperLabel: 'Messblatt', stamp: 'Nachgelesen',
    resultTitle: 'Der Schnitt', focusTitle: 'Die Naht',
    outputs: ['Änderung (Pfad)', 'Grund', 'Nachprüfung', 'Teststatus', 'Übergabe'],
    neverSay: ['getestet ohne Testlauf', 'alles geprüft', 'das klingt schön'],
    intro: (name, task) => `${name} hat den Schnitt gesetzt: „${task}“. Die Naht ist nachgelesen.`,
    interim: (name, level) => `${name} hat den Zwischenstand geschärft: ${level}.`,
    interimFocus: () => 'Die Form ist jetzt kürzer. Ob der Inhalt trägt, entscheidet der nächste Lauf, nicht diese Zusammenfassung.',
    focus: ({ acceptance, evidence }) => {
      if (!acceptance) return 'Die Abnahme fehlt. Ohne sie bleibt die Änderung eine Behauptung mit guter Typografie.'
      return `Die Abnahme lautet: ${acceptance}${evidence.length ? ' Die Belege stehen darunter, nicht im Kleingedruckten.' : ''}`
    },
  }),
  'evil-twin': Object.freeze({
    id: 'evil-twin', role: 'evil-twin',
    roleTitle: 'Der Evil Twin',
    ...castProfile('evil-twin'),
    aliases: aliasesFor('evil-twin'),
    aspect: 'Risiko und Gegenbeleg', priority: 'Gegenposition vor Ergebnis',
    layout: 'revue', voice: 'schneidend, trocken, präzise',
    kicker: 'Rote Revision', paperLabel: 'Revisionszettel', stamp: 'Zerlegt',
    resultTitle: 'Der Einwand', focusTitle: 'Was brechen kann',
    outputs: ['Gegenposition', 'Annahmen', 'Gegenbelege', 'billigster Test', 'Urteil'],
    neverSay: ['sieht gut aus', 'keine Risiken', 'vertrau mir'],
    intro: (name, task) => `${name} hat den Entwurf noch einmal auf den Tisch gelegt: „${task}“ ist durch, aber nicht ungeprüft.`,
    interim: (name, level) => `${name} hat den Zwischenstand zerlegt: ${level}.`,
    interimFocus: () => 'Eine Kompression ist kein Beweis. Sie kann Belege verlieren, wenn niemand sie nachliest.',
    focus: ({ issues }) => {
      if (!issues.length) return 'Kein belegter Einwand im Contract. Das ist kein Freispruch; es heißt nur, dass niemand einen Gegenbeleg eingetragen hat.'
      return `Der Einwand steht: ${issues.slice(0, 3).join(' · ')}.`
    },
  }),
  crosscheck: Object.freeze({
    id: 'crosscheck', role: 'crosscheck',
    roleTitle: 'Die Crosscheckerin',
    ...castProfile('crosscheck'),
    aliases: aliasesFor('crosscheck'),
    aspect: 'Beleg und Gegenprobe', priority: 'Beweis vor Behauptung',
    layout: 'pruefblatt', voice: 'misstrauisch, doppelspurig, prüfend',
    kicker: 'Prüfblatt', paperLabel: 'Prüfblatt', stamp: 'Gegengeprüft',
    resultTitle: 'Befund', focusTitle: 'Gegenprobe',
    outputs: ['Befund', 'Widersprüche', 'Lücken', 'Risiken', 'nächste Klärung'],
    neverSay: ['vertrau mir', 'passt schon', 'offensichtlich', 'ich erinnere mich genau'],
    intro: (name, task) => `${name} hat zwei Spuren gegengeprüft: „${task}“ ist beendet, der Befund liegt vor.`,
    interim: (name, level) => `${name} hat den Zwischenstand gegengeprüft: ${level}.`,
    interimFocus: ({ evidence }) => `Geprüft: ${evidence.length} Beleg${evidence.length === 1 ? '' : 'e'} im Zwischenstand. Was nicht darunter steht, ist nicht belegt.`,
    focus: ({ evidence, acceptance, issues }) => {
      const count = evidence.length
      const base = count
        ? `${count} Beleg${count === 1 ? '' : 'e'} im Contract.`
        : 'Kein Beleg im Contract. Damit ist der Befund nicht gedeckt.'
      return `${base}${acceptance ? ` Abnahme: ${acceptance}` : ' Eine Abnahme fehlt.'}${issues.length ? ` Offene Hinweise: ${issues.length}.` : ''}`
    },
  }),
})

export const MAIN_REPORT_PROFILES = Object.freeze(Object.values(AGENT_REPORT_PROFILES))

const FALLBACK_PROFILE = Object.freeze({
  id: 'generic', role: 'agent', name: 'Die Werkstatt',
  roleTitle: 'Agent der Werkstatt', perspective: 'Die Werkstatt',
  aliases: [], portraitRole: 'runner',
  aspect: 'Ausführung und Ergebnis', priority: 'sauber abschließen',
  layout: 'notiz', tone: 'sachlich', voice: 'sachlich, knapp',
  kicker: 'Werkbericht', paperLabel: 'Werkbericht', stamp: 'Abgelegt',
  resultTitle: 'Ergebnis', focusTitle: 'Was bleibt',
  outputs: ['Ergebnis', 'Belege', 'offene Punkte'],
  neverSay: ['unbelegte Fertigmeldung'],
  intro: (name, task) => `${name} hat den Auftrag „${task}“ beendet.`,
  interim: (name, level) => `${name} hat den Zwischenstand gesichert: ${level}.`,
  interimFocus: () => 'Der Zwischenstand ist eine Zwischenrechnung, kein Abschluss.',
  focus: ({ evidence, issues }) => `${evidence.length ? `${evidence.length} Belege im Contract.` : 'Kein Beleg im Contract.'}${issues.length ? ' Offene Hinweise bleiben stehen.' : ''}`,
})

const STATUS_WORDS = Object.freeze({
  complete: 'abgeschlossen',
  done: 'abgeschlossen',
  blocked: 'blockiert',
  failed: 'fehlgeschlagen',
  error: 'fehlgeschlagen',
  cancelled: 'abgebrochen',
  canceled: 'abgebrochen',
  invalid_contract: 'Contract ungültig',
  complete_with_warnings: 'abgeschlossen, mit Hinweisen',
})

export function agentProfileFor(role) {
  const key = String(role || '').toLowerCase()
  if (AGENT_REPORT_PROFILES[key]) return AGENT_REPORT_PROFILES[key]
  for (const profile of MAIN_REPORT_PROFILES) {
    if (Array.isArray(profile.aliases) && profile.aliases.includes(key)) return profile
  }
  return FALLBACK_PROFILE
}

function reportStamp(profile, job, status, acceptance) {
  if (job.compression) return 'Zwischenstand'
  if (profile.id === 'main') {
    if (status === 'failed' || status === 'blocked' || status === 'cancelled') return 'Nicht abgenommen'
    return acceptance ? 'Geliefert' : 'Nicht abgenommen'
  }
  return profile.stamp
}

export function normalizeReportSettings(input = {}) {
  const structures = new Set(REPORT_STRUCTURES.map((entry) => entry.id))
  const tones = new Set(['sachlich', 'knapp', 'warm', 'sarkastisch'])
  return {
    // `tone` bleibt im gespeicherten Vertrag, wird aber beim Bauen von der
    // Stimme des Agenten überschrieben. So bleiben alte lokale Einstellungen
    // lesbar, ohne den Agenten zu übertönen.
    tone: tones.has(input.tone) ? input.tone : DEFAULT_REPORT_SETTINGS.tone,
    structure: structures.has(input.structure) ? input.structure : DEFAULT_REPORT_SETTINGS.structure,
    note: String(input.note || '').replace(/\s+/g, ' ').trim().slice(0, 320),
    sound: input.sound === undefined ? DEFAULT_REPORT_SETTINGS.sound : Boolean(input.sound),
  }
}

export function parseContract(job = {}) {
  const raw = job.contract
  if (!raw) return {}
  if (typeof raw === 'object') return raw
  const text = String(raw)
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return {}
  try {
    const parsed = JSON.parse(text.slice(start, end + 1))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function reportStatus(job = {}) {
  const state = String(job.state || job.status || '').toLowerCase()
  if (state === 'blocked') return 'blocked'
  if (state === 'cancelled' || state === 'canceled') return 'cancelled'
  if (state === 'failed' || state === 'error' || state === 'invalid_contract') return 'failed'
  if (state === 'complete' || state === 'done' || state === 'complete_with_warnings') return 'complete'
  const exit = Number(job.exit)
  if (Number.isFinite(exit) && exit > 0) return 'failed'
  return state || 'complete'
}

export function reportStatusLabel(job = {}) {
  const status = reportStatus(job)
  return STATUS_WORDS[status] || status || 'unbekannt'
}

export function reportStatusTone(job = {}) {
  const status = reportStatus(job)
  if (status === 'failed' || status === 'blocked' || status === 'cancelled') return 'bad'
  if (String(job.state || job.status || '').toLowerCase() === 'complete_with_warnings') return 'warn'
  return 'ok'
}

function cleanMarkdown(text) {
  return String(text || '')
    .replace(/\\n/g, '\n')
    .replace(/(^|\n)\s*CONTRACT\s*:[\s\S]*$/i, ' ')
    .replace(/^```[a-z0-9_-]*\s*$/gim, '')
    .replace(/```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function cutAtSentence(text, max) {
  const clean = String(text || '').trim()
  if (clean.length <= max) return clean
  const slice = clean.slice(0, max)
  const stop = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
    slice.lastIndexOf('; '),
    slice.lastIndexOf('\n'),
  )
  const cut = stop >= Math.floor(max * 0.45) ? slice.slice(0, stop + 1) : slice.replace(/\s+\S*$/, '')
  return cut.trim() + ' …'
}

export function cleanProse(value, max = 900) {
  return cutAtSentence(cleanMarkdown(value).replace(/\s+/g, ' '), max)
}

// Der Digest lebt von seinen Zeilen: Beleg, Beleg, Grenze. Ihn in einen
// einzigen Absatz zu quetschen macht den Zwischenbericht unlesbar.
function cleanDigest(value, max = 2400) {
  const readable = Object.entries(METHOD_WORDS).reduce(
    (text, [raw, label]) => text.replaceAll(raw, label),
    cleanMarkdown(value),
  )
  return readable
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, max)
}

function sentence(value) {
  const text = String(value || '').trim()
  if (!text) return ''
  const upper = text.replace(/^([a-zäöüß])/, (char) => char.toUpperCase())
  return /[.!?…:]$/.test(upper) ? upper : upper + '.'
}

function shortTask(value, max = 68) {
  const text = cleanMarkdown(value).replace(/\s+/g, ' ').trim()
  if (!text) return 'Auftrag'
  return text.length > max ? text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : text
}

export function reportSummary(job = {}) {
  const contract = parseContract(job)
  const candidates = [
    contract.summary,
    contract.board?.summary,
    job.summary,
    job.resultPreview,
    job.result,
    job.error,
  ]
  for (const candidate of candidates) {
    const text = cleanProse(candidate, 720)
    if (text && !/^\{/.test(text)) return text
  }
  return reportStatus(job) === 'complete'
    ? 'Der Lauf ist beendet. Ein ausformuliertes Ergebnis liegt nicht vor.'
    : `Der Lauf wurde mit dem Status „${reportStatusLabel(job)}“ beendet. Ein Ergebnisbericht liegt nicht vor.`
}

export function reportTitle(job = {}) {
  if (job.compression) return `Zwischenbericht · ${job.compression.levelLabel || 'Verdichtung'}`
  return shortTask(job.task || job.title || 'Auftrag ohne Titel')
}

export function reportDuration(job = {}) {
  const start = Date.parse(job.startedAt || job.createdAt || '')
  const end = Date.parse(job.finishedAt || '')
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return 'nicht erfasst'
  const total = Math.round((end - start) / 1000)
  if (total < 60) return `${total} s`
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  if (minutes < 60) return `${minutes}:${String(seconds).padStart(2, '0')} min`
  const hours = Math.floor(minutes / 60)
  return `${hours} h ${String(minutes % 60).padStart(2, '0')} min`
}

function formatBytes(value) {
  const bytes = Math.max(0, Number(value) || 0)
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1).replace('.', ',')} kB`
}

const METHOD_WORDS = Object.freeze({
  'evidence-sieve': 'Belegsieb',
  'contract-anchor': 'Vertragsanchor',
  'tail-window': 'Endfenster',
})
const REASON_WORDS = Object.freeze({
  turn_round: 'Rundenwechsel',
  model_switch: 'Modellwechsel',
  contract_advance: 'Vertragswechsel',
  agent: 'Agentenlauf',
  manual: 'manuell',
})

function methodLabel(value) {
  return METHOD_WORDS[String(value || '')] || value || 'nicht erfasst'
}

function reasonLabel(value) {
  return REASON_WORDS[String(value || '')] || value || 'nächste Runde'
}

function compressionFacts(job = {}) {
  const compression = job.compression || {}
  return [
    { label: 'Ebene', value: compression.levelLabel || 'Zwischenstand' },
    { label: 'Methode', value: methodLabel(compression.method) },
    { label: 'Vorher', value: formatBytes(compression.beforeBytes) },
    { label: 'Nachher', value: formatBytes(compression.afterBytes) },
    { label: 'Gespart', value: formatBytes(compression.savedBytes) },
    { label: 'Grund', value: cleanProse(reasonLabel(compression.reason), 120) },
    { label: 'Auftrag', value: shortTask(job.task || 'Zwischenstand', 90) },
  ]
}

function reportFacts(job = {}) {
  if (job.compression) return compressionFacts(job)
  const contract = parseContract(job)
  const facts = [
    { label: 'Status', value: reportStatusLabel(job) },
    { label: 'Dauer', value: reportDuration(job) },
    { label: 'Modell', value: job.model || 'nicht erfasst' },
  ]
  const tokens = Number(job.usage?.prompt_tokens || 0) + Number(job.usage?.completion_tokens || 0)
  if (tokens > 0) facts.push({ label: 'Tokens', value: `${tokens.toLocaleString('de-DE')} · ${Number(job.usage?.prompt_tokens || 0).toLocaleString('de-DE')} rein / ${Number(job.usage?.completion_tokens || 0).toLocaleString('de-DE')} raus` })
  if (job.finishedAt) {
    const date = new Date(job.finishedAt)
    if (!Number.isNaN(date.getTime())) {
      facts.push({ label: 'Beendet', value: date.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) })
    }
  }
  if (contract.acceptance) facts.push({ label: 'Abnahme', value: cleanProse(contract.acceptance, 180) })
  return facts
}

function reportEvidence(job = {}) {
  if (job.compression) {
    const listed = Array.isArray(job.compression.evidence) ? job.compression.evidence : []
    const fromDigest = String(job.compression.digest || '')
      .split(/\r?\n/)
      .filter((line) => line.startsWith('- '))
      .map((line) => line.slice(2))
    return [...fromDigest, ...listed]
      .map((item) => cleanProse(item, 220))
      .filter((item, index, all) => item && !all.slice(0, index).some((prev) => (
        prev === item || prev.startsWith(item) || item.startsWith(prev)
      )))
      .slice(0, 7)
  }
  const contract = parseContract(job)
  const list = []
  const add = (value) => {
    const text = cleanProse(value, 220)
    if (text && !list.includes(text)) list.push(text)
  }
  for (const item of Array.isArray(contract.evidence) ? contract.evidence : []) add(item)
  for (const item of Array.isArray(contract.board?.checked) ? contract.board.checked : []) add('geprüft: ' + item)
  for (const item of Array.isArray(contract.board?.knownIssues) ? contract.board.knownIssues : []) add('Hinweis: ' + item)
  for (const item of Array.isArray(contract.board?.openTasks) ? contract.board.openTasks : []) add('offen: ' + item)
  return list.slice(0, 7)
}

function reportIssues(job = {}) {
  const contract = parseContract(job)
  return [
    ...(Array.isArray(contract.board?.knownIssues) ? contract.board.knownIssues : []),
    ...(Array.isArray(contract.board?.openTasks) ? contract.board.openTasks : []),
  ].map((item) => cleanProse(item, 160)).filter(Boolean)
}

function profileOrder(profile, settings, sections) {
  const { result, facts, evidence, note, interim } = sections
  // Der Digest ist der Grund des Zwischenberichts. Er darf nicht von der
  // gewaehlten Struktur verschluckt werden; sonst zeigt der Bericht nur den
  // Auftrag und schweigt ueber das, was tatsaechlich zusammengefuehrt wurde.
  const digestSection = interim
    ? { id: 'verlauf', title: 'Was zusammengeführt wurde', body: sections.digest }
    : null
  if (settings.structure === 'chronik') {
    return [
      { id: 'auftrag', title: interim ? 'Auftrag im Lauf' : 'Auftrag', body: sections.task },
      digestSection || { id: 'verlauf', title: 'Verlauf', body: null, facts },
      ...(interim ? [] : [result]),
      { id: `fokus-${profile.id}`, title: profile.focusTitle, body: sections.focus },
      evidence,
      note,
    ]
  }
  if (settings.structure === 'bulletin') {
    return [
      { id: `fokus-${profile.id}`, title: profile.focusTitle, body: sections.focus },
      result,
      digestSection,
      { id: 'eckdaten', title: interim ? 'Eckdaten der Verdichtung' : 'Was zählt', facts },
      evidence,
      note,
    ]
  }
  return [
    result,
    { id: `fokus-${profile.id}`, title: profile.focusTitle, body: sections.focus },
    digestSection,
    { id: 'eckdaten', title: interim ? 'Eckdaten der Verdichtung' : 'Eckdaten', facts },
    evidence,
    note,
  ]
}

export function buildJobReport(job = {}, settingsInput = {}) {
  const profile = agentProfileFor(job.role)
  const inputSettings = normalizeReportSettings(settingsInput)
  // Die Stimme ist kein Regler: der Agent, der den Lauf verantwortet, gibt
  // den Ton vor. Die Struktur darf der Leser wählen.
  const settings = { ...inputSettings, tone: profile.tone }
  const compression = job.compression || null
  const interim = Boolean(compression)
  const task = shortTask(job.task)
  const summary = reportSummary(job)
  const status = interim ? 'running' : reportStatus(job)
  const toneValue = interim ? 'info' : reportStatusTone(job)
  const contract = parseContract(job)
  const evidence = reportEvidence(job)
  const issues = reportIssues(job)
  const acceptance = cleanProse(contract.acceptance, 180)
  const name = profile.name || nameFor(job.role || 'agent')
  const intro = interim
    ? profile.interim(name, compression.levelLabel || 'Kompression')
    : profile.intro(name, task)
  const warning = interim
    ? ' Das ist ein Zwischenstand, kein Abschluss; der Lauf geht weiter.'
    : toneValue === 'bad'
      ? ` Der Lauf ist nicht sauber durchgekommen; der Status lautet „${reportStatusLabel(job)}“.`
      : toneValue === 'warn'
        ? ' Der Lauf ist abgeschlossen, aber es gibt offene Hinweise.'
        : ''
  const lead = sentence(`${intro}${warning}`.replace(/\s+/g, ' ').trim())
  const quote = sentence(cleanProse(summary, 210))
  const focus = interim
    ? profile.interimFocus({ evidence, compression, summary })
    : profile.focus({ status, acceptance, evidence, issues, summary })
  const facts = reportFacts(job)
  const resultTitle = interim ? 'Zwischenstand' : profile.resultTitle
  const resultSection = { id: 'ergebnis', title: resultTitle, body: sentence(summary) }
  const sections = profileOrder(profile, settings, {
    task: sentence(task),
    result: resultSection,
    facts,
    focus: sentence(focus),
    interim,
    digest: interim ? cleanDigest(compression.digest || summary, 2400) : null,
    evidence: evidence.length ? {
      id: 'belege',
      title: interim ? 'Belege im Zwischenstand' : 'Belege',
      bullets: evidence,
    } : null,
    note: inputSettings.note ? { id: 'notiz', title: 'Zusatz aus dem Büro', body: inputSettings.note } : null,
  }).filter(Boolean)

  return {
    jobId: job.id || '',
    compressionId: compression?.id || null,
    kind: interim ? 'compression' : 'job',
    compression,
    role: job.role || 'agent',
    name,
    profileId: profile.id,
    profile,
    layout: profile.layout,
    aspect: profile.aspect,
    priority: profile.priority,
    voice: profile.voice,
    stamp: reportStamp(profile, job, status, acceptance),
    paperLabel: interim ? 'Zwischenbericht' : profile.paperLabel,
    accent: accentFor(job.role || 'agent'),
    roleTitle: profile.roleTitle || profile.aspect,
    perspective: profile.perspective || profile.aspect,
    outputs: Array.isArray(profile.outputs) ? profile.outputs : [],
    neverSay: Array.isArray(profile.neverSay) ? profile.neverSay : [],
    avatarRole: profile.portraitRole || job.role || 'agent',
    portrait: portraitSrc(profile.portraitRole || job.role || 'agent'),
    kicker: profile.kicker,
    title: reportTitle(job),
    substitute: task,
    lead,
    quote,
    status,
    statusLabel: interim ? `Zwischenstand · ${compression.levelLabel || 'Kompression'}` : reportStatusLabel(job),
    statusTone: toneValue,
    facts,
    evidence,
    issues,
    note: inputSettings.note,
    settings,
    sections,
    finishedAt: job.finishedAt || null,
    createdAt: job.createdAt || null,
    model: job.model || '',
    job,
  }
}

export function reportToPlainText(report) {
  if (!report) return ''
  const role = [
    `${report.name} · ${report.roleTitle || report.aspect}`,
    report.perspective && report.perspective !== report.roleTitle ? `Blick: ${report.perspective}` : '',
    report.outputs?.length ? `Ausgabe: ${report.outputs.join(' · ')}` : '',
  ].filter(Boolean)
  const lines = [`${report.kicker}: ${report.title}`, ...role, '', report.lead]
  for (const section of report.sections || []) {
    lines.push('', section.title)
    if (section.body) lines.push(section.body)
    for (const bullet of section.bullets || []) lines.push('• ' + bullet)
    for (const fact of section.facts || []) lines.push(`• ${fact.label}: ${fact.value}`)
  }
  if (report.note) lines.push('', 'Zusatz aus dem Büro', report.note)
  return lines.join('\n').trim()
}

// Ein kurzer Dreiklang, kein Alarm. Der Browser darf Autoplay verweigern;
// dann bleibt der Bericht sichtbar und es gibt keinen zweiten Fehler.
export function playReportChime(enabled = true) {
  if (!enabled) return false
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext
  if (typeof Ctor !== 'function') return false
  try {
    const ctx = new Ctor()
    const now = ctx.currentTime
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, now)
    master.gain.exponentialRampToValueAtTime(0.11, now + 0.025)
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.05)
    master.connect(ctx.destination)
    ;[523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = now + index * 0.14
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, start)
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.8, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55)
      oscillator.connect(gain)
      gain.connect(master)
      oscillator.start(start)
      oscillator.stop(start + 0.6)
    })
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    globalThis.setTimeout?.(() => { try { void ctx.close() } catch {} }, 1600)
    return true
  } catch {
    return false
  }
}

export function reportSettingsFromStorage(storage) {
  try {
    const raw = storage?.getItem?.(REPORT_SETTINGS_KEY)
    return normalizeReportSettings(raw ? JSON.parse(raw) : {})
  } catch {
    return { ...DEFAULT_REPORT_SETTINGS }
  }
}

export function reportArchiveFromStorage(storage) {
  try {
    const raw = storage?.getItem?.(REPORT_ARCHIVE_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter((entry) => entry && entry.id).slice(0, MAX_REPORT_ARCHIVE) : []
  } catch {
    return []
  }
}
