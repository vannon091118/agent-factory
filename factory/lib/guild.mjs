// Gilden-Identitaeten: eine Identitaet pro Modell/Provider-Kombination.
//
// Die Gilde ist der Model-Pool, den der Nutzer im Router ausgewaehlt hat. Das
// Team ist die Buehnenauswahl: zuerst je eine Rolle (Rollen-Cast), dann nach
// XP und gelernten Router-Scores auffuellen. Der Router bleibt der volle Pool.
// Die Wahrheit fuer XP
// bleibt `progression_ledger`, die Wahrheit fuer Routing bleibt `model_scores`;
// hier werden nur Identitaet, Linien und die Team-Auswahl persistiert.
//
// Kein Dauerlaeufer, kein blinder Vollsync beim Lesen: `guildSnapshot()`
// synchronisiert Pool und Team, den Ledger nur wenn ein terminaler Job noch
// keine Zeile hat. Der optionale Outjob ist genau ein LLM-Aufruf und ersetzt
// danach den Linien-Pool.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { all, get, run, tx } from './db.mjs'
import { FACTORY_DIR, ROOT, config, newId, nowIso } from './store.mjs'
import { GUILD_ICON_NAMES } from '../shared/guild-icons.mjs'
import { providers } from './providers.mjs'
import { splitGoal } from './atomizer.mjs'
import { modelScores } from './model-router.mjs'
import { isVisionModel } from './model-capabilities.mjs'
import { syncProgression, levelForXp, LEVEL_THRESHOLDS_BASE } from './progression.mjs'
import { composeStage, composeStatus, identityFor, parseIdentityOutjobResponse } from './identities.mjs'
import { emitEvent } from './events/emit.mjs'
import { refreshRivalries, rivalryDirective } from './relation.mjs'

// GUILD_CAP ist die harte Decke, GUILD_TARGET die Groesse, mit der eine neue
// Installation startet: 30 Personen, damit fuer jeden Scope geschultes
// Personal da ist. TEAM_SIZE ist die Room-Mannschaft (maximal 12).
export const GUILD_CAP = 100
export const GUILD_TARGET = 30
export const TEAM_SIZE = 12
export const GUILD_LINE_KINDS = Object.freeze(['status', 'idle', 'stage'])
export const GUILD_CSV_HEADER = 'id,identity_key,provider,model,name,icon,role,tone,skills,status_line,idle_line,stage_line,active,updated_at'

const DATA_DIR = process.env.FACTORY_DATA_DIR
  ? path.resolve(ROOT, process.env.FACTORY_DATA_DIR)
  : path.join(FACTORY_DIR, 'data')
const GUILD_CSV = path.join(DATA_DIR, 'guild-identities.csv')
const MAX_TEXT = 500
const NAME_ONSETS = Object.freeze([
  'Ael', 'Bren', 'Cael', 'Dorn', 'Esk', 'Fen', 'Gale', 'Hale', 'Iri', 'Jor',
  'Kae', 'Lys', 'Mor', 'Nyx', 'Orin', 'Pyr', 'Quin', 'Rune', 'Sael', 'Tor',
  'Ura', 'Vale', 'Wren', 'Xan', 'Yara', 'Zeph',
])
const NAME_ENDINGS = Object.freeze(['a', 'is', 'or', 'en', 'iel', 'wyn', 'ara', 'eth', 'ion', 'us', 'ae', 'ir'])
const NAME_BANK = Object.freeze(NAME_ONSETS.flatMap((onset) => NAME_ENDINGS.map((ending) => `${onset}${ending}`)))
const TONE_KEYS = Object.freeze(['trocken', 'bestimmt', 'knapp', 'neugierig', 'schnell', 'handwerklich', 'spoettisch', 'ruhig', 'spielerisch'])
const ROLE_IDS = Object.freeze([
  'orchestrator', 'department-manager', 'team-lead', 'thinker', 'atomizer',
  'editor', 'crosscheck', 'static-analyst', 'test-agent',
])

// Zusatzsitze decken auch die Runtime-Rollen ab, die kein eigenes Kernprofil
// haben. Reihum, damit 30 Sitze nicht 30 Editoren werden.
const SEAT_ROLES = Object.freeze([
  'editor', 'crosscheck', 'static-analyst', 'test-agent', 'thinker', 'atomizer',
  'orchestrator', 'department-manager', 'team-lead', 'code-researcher',
  'editor', 'export-mapper', 'function-mapper', 'red-team', 'evil-twin',
  'harden', 'preflight', 'gate', 'publish', 'basher',
])

const ROLE_PROFILES = Object.freeze({
  orchestrator: {
    label: 'Orchestrator',
    skills: [
      { key: 'lagebild', name: 'Lagebild', icon: 'compass', domain: 'planung' },
      { key: 'delegation', name: 'Delegation', icon: 'knot', domain: 'führung' },
      { key: 'prioritaet', name: 'Priorität', icon: 'crown', domain: 'planung' },
    ],
  },
  'department-manager': {
    label: 'Abteilungsleitung',
    skills: [
      { key: 'takt', name: 'Taktgefühl', icon: 'gear', domain: 'führung' },
      { key: 'schnitt', name: 'Schnittstelle', icon: 'knot', domain: 'koordination' },
      { key: 'vorrat', name: 'Vorratshaltung', icon: 'anvil', domain: 'planung' },
    ],
  },
  'team-lead': {
    label: 'Teamleitung',
    skills: [
      { key: 'linie', name: 'Linienführung', icon: 'tower', domain: 'führung' },
      { key: 'handoff', name: 'Übergabe', icon: 'quill', domain: 'koordination' },
      { key: 'fokus', name: 'Fokus', icon: 'lens', domain: 'führung' },
    ],
  },
  thinker: {
    label: 'Denker',
    skills: [
      { key: 'these', name: 'These', icon: 'spark', domain: 'analyse' },
      { key: 'gegenprobe', name: 'Gegenprobe', icon: 'flask', domain: 'analyse' },
      { key: 'muster', name: 'Musterlesen', icon: 'eye', domain: 'analyse' },
    ],
  },
  atomizer: {
    label: 'Zerleger',
    skills: [
      { key: 'scheibe', name: 'Scheibe', icon: 'anvil', domain: 'zerlegung' },
      { key: 'korn', name: 'Korn', icon: 'spark', domain: 'zerlegung' },
      { key: 'raster', name: 'Raster', icon: 'lens', domain: 'zerlegung' },
    ],
  },
  editor: {
    label: 'Editor',
    skills: [
      { key: 'meissel', name: 'Meissel', icon: 'anvil', domain: 'handwerk' },
      { key: 'schnittkante', name: 'Schnittkante', icon: 'bolt', domain: 'handwerk' },
      { key: 'politur', name: 'Politur', icon: 'spark', domain: 'handwerk' },
    ],
  },
  crosscheck: {
    label: 'Kreuzprüfer',
    skills: [
      { key: 'gegenlesen', name: 'Gegenlesen', icon: 'eye', domain: 'prüfung' },
      { key: 'kante', name: 'Kantenprüfung', icon: 'shield', domain: 'prüfung' },
      { key: 'einwand', name: 'Einwand', icon: 'quill', domain: 'prüfung' },
    ],
  },
  'static-analyst': {
    label: 'Analyst',
    skills: [
      { key: 'messung', name: 'Messung', icon: 'lens', domain: 'analyse' },
      { key: 'lineal', name: 'Lineal', icon: 'tower', domain: 'analyse' },
      { key: 'befund', name: 'Befund', icon: 'flask', domain: 'analyse' },
    ],
  },
  'test-agent': {
    label: 'Tester',
    skills: [
      { key: 'probe', name: 'Probe', icon: 'flask', domain: 'prüfung' },
      { key: 'kante', name: 'Kantenfall', icon: 'bolt', domain: 'prüfung' },
      { key: 'protokoll', name: 'Protokoll', icon: 'quill', domain: 'prüfung' },
    ],
  },
  main: {
    label: 'System-Maintainer',
    skills: [
      { key: 'vertrag', name: 'Vertragspruefung', icon: 'shield', domain: 'wartung' },
      { key: 'issue', name: 'Issue-Meldung', icon: 'quill', domain: 'wartung' },
      { key: 'fehler', name: 'Fehlererkennung', icon: 'lens', domain: 'wartung' },
    ],
  },
  'evil-twin': {
    label: 'Die Gegenprobe',
    skills: [
      { key: 'invers', name: 'Inverser Dialog', icon: 'quill', domain: 'gegenprobe' },
      { key: 'tonmetrik', name: 'Ton-zu-Metrik', icon: 'lens', domain: 'gegenprobe' },
      { key: 'gegenprobe', name: 'Gegenprobe', icon: 'flask', domain: 'gegenprobe' },
    ],
  },
  // Der Art-Director ist die feste Vision-Rolle der Buehne. Sein Modell kommt
  // ausschliesslich aus dem Vision-Pool; ein Textmodell ist hier kein Ersatz.
  'art-director': {
    label: 'Art-Director',
    skills: [
      { key: 'bildlesen', name: 'Bildlesen', icon: 'eye', domain: 'vision' },
      { key: 'stil', name: 'Stilrichtung', icon: 'lens', domain: 'vision' },
      { key: 'bildkritik', name: 'Bildkritik', icon: 'quill', domain: 'vision' },
    ],
  },
})

// Die neun Profile oben tragen die Kernrollen. Jede andere Runtime-Rolle
// bekommt ein verwandtes Basisprofil plus einen eigenen Rollen-Skill; der
// fruehere Fallback auf den Orchestrator machte aus jedem Rechercheur einen
// Delegierer. Das war falsch, nicht bloss unscharf.
const ROLE_LABELS = Object.freeze({
  main: 'System-Maintainer',
  'art-director': 'Art-Director',
  basher: 'Ausführer',
  'code-researcher': 'Code-Recherche',
  'code-searcher': 'Code-Suche',
  compress: 'Verdichter',
  distill: 'Destillat',
  'evil-twin': 'Gegenspieler',
  'export-mapper': 'Export-Kartograf',
  'file-picker': 'Dateiwähler',
  'function-mapper': 'Funktionskarte',
  gate: 'Gate',
  harden: 'Härtung',
  harvest: 'Ernte',
  kontext: 'Kontext',
  'post-commit': 'Nachlauf',
  preflight: 'Vorflug',
  publish: 'Veröffentlichung',
  reason: 'Begründung',
  'red-team': 'Rotteam',
  synthesize: 'Synthese',
})

const ROLE_PROFILE_ALIASES = Object.freeze({
  'code-researcher': 'static-analyst',
  'code-searcher': 'static-analyst',
  'file-picker': 'static-analyst',
  'function-mapper': 'static-analyst',
  'export-mapper': 'static-analyst',
  basher: 'editor',
  compress: 'atomizer',
  distill: 'atomizer',
  harvest: 'atomizer',
  synthesize: 'thinker',
  reason: 'thinker',
  kontext: 'thinker',
  gate: 'crosscheck',
  preflight: 'crosscheck',
  'post-commit': 'crosscheck',
  harden: 'crosscheck',
  'red-team': 'crosscheck',
  publish: 'editor',
})

function profileFor(role) {
  const id = String(role || '').trim()
  if (ROLE_PROFILES[id]) return ROLE_PROFILES[id]
  const base = ROLE_PROFILES[ROLE_PROFILE_ALIASES[id]] || ROLE_PROFILES.thinker
  return {
    label: ROLE_LABELS[id] || id || 'Spezialist',
    skills: base.skills,
    generic: true,
  }
}

function skillProfileFor(role) {
  const profile = profileFor(role)
  const skills = profile.skills.map((skill) => ({ ...skill }))
  if (profile.generic) {
    skills.unshift({
      key: `role:${role}`,
      name: profile.label,
      icon: 'compass',
      domain: 'rolle',
    })
  }
  return { ...profile, skills }
}

const TRAIT_SKILLS = Object.freeze({
  context: { key: 'trait:context', name: 'Langkontext', icon: 'eye', domain: 'modell' },
  free: { key: 'trait:free', name: 'Budgetwächter', icon: 'shield', domain: 'modell' },
  cheap: { key: 'trait:cheap', name: 'Sparsam', icon: 'leaf', domain: 'modell' },
  code: { key: 'trait:code', name: 'Code-Schmied', icon: 'anvil', domain: 'modell' },
  reasoning: { key: 'trait:reasoning', name: 'Tiefenprüfung', icon: 'flask', domain: 'modell' },
  vision: { key: 'trait:vision', name: 'Bildleser', icon: 'eye', domain: 'modell' },
  local: { key: 'trait:local', name: 'Lokaler Pfad', icon: 'tower', domain: 'modell' },
  tools: { key: 'trait:tools', name: 'Werkzeuggriff', icon: 'gear', domain: 'modell' },
})

const IDLE_TEMPLATES = Object.freeze({
  trocken: ({ name }) => `${name} steht bereit. Kein Auftrag, kein Theater.`,
  bestimmt: ({ name }) => `${name} hält die Linie. Sag an, wenn der nächste Zug beginnt.`,
  knapp: ({ name }) => `${name}: bereit. Nächster Zug?`,
  neugierig: ({ name }) => `${name} hat eine Frage im Kopf. Gib ihr nur einen guten Grund.`,
  schnell: ({ name }) => `${name} ist auf Temperatur. Kein Leerlauf, kein Warten.`,
  handwerklich: ({ name }) => `${name} hat die Werkbank aufgeräumt. Der nächste Schnitt kann kommen.`,
  spoettisch: ({ name }) => `${name} wartet. Überraschenderweise ohne Kommentar.`,
  ruhig: ({ name }) => `${name} bleibt leise. Die nächste Entscheidung darf reifen.`,
  spielerisch: ({ name }) => `${name} spielt mit einem Gedanken. Willst du mitspielen?`,
})

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT)
}

function digest(value) {
  return createHash('sha1').update(String(value)).digest('hex').slice(0, 20)
}

function hashInt(value) {
  return createHash('sha1').update(String(value)).digest().readUInt32BE(0)
}

function normalized(value) {
  return String(value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

function tokenSet(value) {
  return new Set(normalized(value).split(' ').filter(Boolean))
}

function similarity(a, b) {
  const left = tokenSet(a)
  const right = tokenSet(b)
  if (!left.size && !right.size) return 1
  let shared = 0
  for (const token of left) if (right.has(token)) shared += 1
  return shared / (left.size + right.size - shared || 1)
}

function toneKey(value) {
  return TONE_KEYS.includes(String(value || '')) ? String(value) : 'trocken'
}

export function identityKey(provider, model, seat = 1) {
  const p = cleanText(provider)
  const m = cleanText(model)
  if (!p || !m) return ''
  const index = Math.max(1, Math.min(GUILD_CAP, Math.floor(Number(seat) || 1)))
  return index > 1 ? `${p}::${m}#${index}` : `${p}::${m}`
}

export function identityIdFor(provider, model, seat = 1) {
  const key = identityKey(provider, model, seat)
  return key ? `gld_${digest(key).slice(0, 12)}` : ''
}

/**
 * Sitzplan: jedes Pool-Modell bekommt Sitz 1 (der alte, stabile Key), danach
 * werden reihum weitere Sitze bis GUILD_TARGET angelegt. Der Plan ist rein
 * aus Pool und Bestand abgeleitet; vorhandene Sitze behalten Key, Name und
 * Rolle, auch wenn das Modell kurz aus dem Pool fiel.
 */
function seatPlan(existingRows = []) {
  const poolModels = []
  for (const provider of providers().filter((entry) => !entry.retired)) {
    for (const model of provider.models || []) {
      if (model.pool === true) poolModels.push({ provider, model })
    }
  }
  if (!poolModels.length) return []
  const maxSeat = new Map()
  for (const row of existingRows) {
    const base = `${row.provider}\u0000${row.model}`
    maxSeat.set(base, Math.max(Number(row.seat) || 1, maxSeat.get(base) || 1))
  }
  const seats = []
  // Bestehende Sitze zuerst uebernehmen: ein zweiter Sync darf keine neuen
  // Sitznummern erfinden, sonst waechst die Gilde bei jedem Poll.
  for (const { provider, model } of poolModels) {
    const base = `${provider.id}\u0000${model.id}`
    const highest = Math.max(1, maxSeat.get(base) || 1)
    for (let seat = 1; seat <= highest; seat += 1) {
      seats.push({
        provider, model, seat,
        seatRole: SEAT_ROLES[Math.max(0, seat - 2) % SEAT_ROLES.length],
      })
    }
  }
  let additions = 0
  while (seats.length < GUILD_TARGET && additions < GUILD_CAP) {
    const modelIndex = additions % poolModels.length
    const { provider, model } = poolModels[modelIndex]
    const base = `${provider.id}\u0000${model.id}`
    const seat = (maxSeat.get(base) || 1) + 1
    maxSeat.set(base, seat)
    seats.push({
      provider, model, seat,
      seatRole: SEAT_ROLES[Math.max(0, seat - 2) % SEAT_ROLES.length],
    })
    additions += 1
  }
  return seats
}

function roleForHash(key) {
  return ROLE_IDS[hashInt(key) % ROLE_IDS.length]
}

function iconForHash(key) {
  return GUILD_ICON_NAMES[hashInt(`${key}:icon`) % GUILD_ICON_NAMES.length]
}

function toneForHash(key) {
  return TONE_KEYS[hashInt(`${key}:tone`) % TONE_KEYS.length]
}

function nextName(key, taken) {
  const start = hashInt(`${key}:name`) % NAME_BANK.length
  for (let offset = 0; offset < NAME_BANK.length; offset += 1) {
    const candidate = NAME_BANK[(start + offset) % NAME_BANK.length]
    if (!taken.has(candidate)) return candidate
  }
  const base = NAME_BANK[start]
  let suffix = 2
  while (taken.has(`${base} ${suffix}`)) suffix += 1
  return `${base} ${suffix}`
}

function skillDefsFor(role, provider, model) {
  const profile = skillProfileFor(role)
  const out = profile.skills.map((skill) => ({ ...skill }))
  const add = (skill) => {
    if (skill && !out.some((entry) => entry.key === skill.key)) out.push({ ...skill })
  }
  const modelId = String(model?.id || model?.model || '').toLowerCase()
  const context = Number(model?.contextWindow || model?.context_window || 0)
  if (context >= 128000) add(TRAIT_SKILLS.context)
  if (model?.free === true) add(TRAIT_SKILLS.free)
  if (model?.priceIn !== null && model?.priceIn !== undefined && Number(model.priceIn) <= 1) add(TRAIT_SKILLS.cheap)
  if (/(code|coder|dev|swe)/.test(modelId)) add(TRAIT_SKILLS.code)
  if (/(reason|think|o1|r1|deep)/.test(modelId)) add(TRAIT_SKILLS.reasoning)
  if (isVisionModel(model)) add(TRAIT_SKILLS.vision)
  if (['ollama', 'lmstudio'].includes(provider)) add(TRAIT_SKILLS.local)
  if (model?.capabilities?.supportsTools !== false) add(TRAIT_SKILLS.tools)
  return out.slice(0, 6)
}

function skillsForRow(row, xp) {
  let defs = []
  try {
    const parsed = JSON.parse(row.skills || '[]')
    if (Array.isArray(parsed)) defs = parsed.filter((entry) => entry && entry.key && entry.name)
  } catch {}
  if (!defs.length) defs = skillDefsFor(row.role, row.provider, { id: row.model })
  const share = Math.max(0, Math.round((Number(xp) || 0) / Math.max(1, defs.length)))
  return defs.map((skill, index) => {
    const level = 1 + Math.min(4, Math.floor(share / 40))
    return {
      key: skill.key,
      name: skill.name,
      icon: GUILD_ICON_NAMES.includes(skill.icon) ? skill.icon : 'spark',
      domain: skill.domain || 'allgemein',
      level,
      xp: share % 40,
      nextXp: 40,
      progressPct: Math.round(((share % 40) / 40) * 100),
      isSecretPower: level >= 5,
      slot: index,
    }
  })
}

function composeIdleFor(name, tone) {
  const template = IDLE_TEMPLATES[toneKey(tone)] || IDLE_TEMPLATES.trocken
  return template({ name: cleanText(name) || 'Diese Identität' })
}

function csvCell(value) {
  const text = String(value ?? '')
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function parseJson(value, fallback = {}) {
  try {
    const parsed = JSON.parse(value || '')
    return parsed && typeof parsed === 'object' ? parsed : fallback
  } catch {
    return fallback
  }
}

export function ensureGuildTables() {
  // Eine Schema-Wahrheit: db/schema.mjs. Diese Funktion prueft nur, dass
  // applySchema gelaufen ist, statt die DDL ein zweites Mal zu pflegen.
  const row = get("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'guild_identities'")
  if (!row) throw new Error('guild_identities fehlt: applySchema wurde nicht ausgefuehrt')
}

function latestGuildLine(identityId, kind) {
  return get(
    'SELECT text FROM guild_lines WHERE identity_id = ? AND kind = ? ORDER BY created_at DESC, rowid DESC LIMIT 1',
    identityId, kind,
  )?.text || ''
}

function guildLineCounts(identityId) {
  const out = { total: 0, status: 0, idle: 0, stage: 0 }
  for (const row of all('SELECT kind, COUNT(*) AS n FROM guild_lines WHERE identity_id = ? GROUP BY kind', identityId)) {
    const n = Number(row.n) || 0
    out.total += n
    if (out[row.kind] !== undefined) out[row.kind] = n
  }
  return out
}

export function guildCsvPath() {
  return GUILD_CSV
}

export function syncGuildCsv() {
  ensureGuildTables()
  const rows = all('SELECT * FROM guild_identities ORDER BY active DESC, provider ASC, model ASC')
  const body = rows.map((row) => {
    const statusLine = latestGuildLine(row.id, 'status')
    const idleLine = latestGuildLine(row.id, 'idle') || row.idle_line
    const stageLine = latestGuildLine(row.id, 'stage') || row.stage_text
    return [
      row.id, row.identity_key, row.provider, row.model, row.name, row.icon,
      row.role, row.tone, row.skills, statusLine, idleLine, stageLine, row.active, row.updated_at,
    ].map(csvCell).join(',')
  }).join('\n')
  try {
    mkdirSync(path.dirname(GUILD_CSV), { recursive: true })
    writeFileSync(GUILD_CSV, `${GUILD_CSV_HEADER}\n${body}${body ? '\n' : ''}`, 'utf8')
  } catch {
    // Der Export ist eine Sicht. Ein schreibgeschuetzter Datenordner darf den
    // Turn nicht kippen; die SQLite-Zeile bleibt die Wahrheit.
  }
  return GUILD_CSV
}

function insertGuildLine({ identityId, kind, text, source = 'runtime', jobId = null }) {
  const cleanKind = String(kind || '')
  const clean = cleanText(text)
  if (!identityId || !GUILD_LINE_KINDS.includes(cleanKind) || !clean) return null
  const total = get('SELECT COUNT(*) AS n FROM guild_lines WHERE identity_id = ?', identityId)?.n || 0
  if (total >= GUILD_CAP) compressGuildPool(identityId)
  const after = get('SELECT COUNT(*) AS n FROM guild_lines WHERE identity_id = ?', identityId)?.n || 0
  if (after >= GUILD_CAP) {
    const oldest = get(
      'SELECT id FROM guild_lines WHERE identity_id = ? AND kind = ? ORDER BY created_at ASC, rowid ASC LIMIT 1',
      identityId, cleanKind,
    )
    if (oldest?.id) run('DELETE FROM guild_lines WHERE id = ?', oldest.id)
  }
  const key = digest(`${identityId}\u0000${cleanKind}\u0000${normalized(clean)}`)
  run(
    `INSERT OR IGNORE INTO guild_lines(id, identity_id, kind, text, source, job_id, dedupe_key, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    newId('gln'), identityId, cleanKind, clean, cleanText(source), jobId, key, nowIso(),
  )
  return get('SELECT * FROM guild_lines WHERE dedupe_key = ?', key) || null
}

function seedGuildLines(row) {
  const idle = row.idle_line || composeIdleFor(row.name, row.tone)
  const stage = row.stage_text || composeStage({
    name: row.name,
    tone: row.tone,
    summary: `${profileFor(row.role).label} ist für ${row.provider}/${row.model} bereit.`,
  })
  const status = `${row.name} ist als ${profileFor(row.role).label} bereit.`
  insertGuildLine({ identityId: row.id, kind: 'status', text: status, source: 'seed' })
  insertGuildLine({ identityId: row.id, kind: 'idle', text: idle, source: 'seed' })
  insertGuildLine({ identityId: row.id, kind: 'stage', text: stage, source: 'seed' })
  run(
    'UPDATE guild_identities SET idle_line = ?, stage_text = ?, updated_at = ? WHERE id = ?',
    idle, stage, nowIso(), row.id,
  )
}

function dominantRoles() {
  const out = new Map()
  const rows = all(
    `SELECT provider, model, role, COUNT(*) AS n
     FROM jobs
     WHERE provider IS NOT NULL AND model IS NOT NULL AND role IS NOT NULL
       AND COALESCE(job_kind, 'work') != 'skill_outjob'
     GROUP BY provider, model, role
     ORDER BY n DESC, role ASC`,
  )
  for (const row of rows) {
    const key = identityKey(row.provider, row.model)
    if (key && !out.has(key)) out.set(key, row.role)
  }
  return out
}

/**
 * Liest den aktuellen Model-Pool und legt fuer jedes ausgewaehlte Modell eine
 * Identitaet an. Entfernte Modelle werden deaktiviert, nicht geloescht: Name,
 * Linien und Historie bleiben fuer ein spaeteres Re-Add erhalten.
 */
export function syncGuild() {
  ensureGuildTables()
  const existingRows = all('SELECT * FROM guild_identities ORDER BY created_at ASC, rowid ASC')
  const existing = new Map(existingRows.map((row) => [row.identity_key, row]))
  const taken = new Set(existingRows.map((row) => row.name))
  const dominant = dominantRoles()
  const seats = seatPlan(existingRows)
  const seen = new Set()
  let created = 0
  let updated = 0
  let archived = 0

  // Eine Transaktion fuer den ganzen Sync. Eine frische Gilde legt bis zu
  // GUILD_TARGET Identitaeten mit je drei Seed-Zeilen an. Jede Zeile einzeln
  // committet heisst mit `synchronous = FULL`: ein fsync pro Zeile, alles auf
  // dem Event-Loop des Daemons. Gemessen auf diesem Host: ~6 s Blockade, in
  // der kein HTTP-Client bedient wird — Node schliesst dabei sogar die
  // keep-alive-Verbindung eines wartenden Lesers. Ein Commit statt neunzig.
  tx(() => {
  for (const { provider, model, seat, seatRole } of seats) {
      const baseKey = identityKey(provider.id, model.id)
      const key = identityKey(provider.id, model.id, seat)
      if (!key) continue
      seen.add(key)
      const current = existing.get(key)
      const role = seat === 1
        ? (dominant.get(baseKey) || current?.role || roleForHash(baseKey))
        : (current?.role || seatRole || roleForHash(key))
      const name = current?.name || nextName(key, taken)
      taken.add(name)
      const icon = current && GUILD_ICON_NAMES.includes(current.icon) ? current.icon : iconForHash(key)
      const tone = toneKey(current?.tone || toneForHash(key))
      const skills = JSON.stringify(skillDefsFor(role, provider.id, model))
      const at = nowIso()

      if (!current) {
        const row = {
          id: identityIdFor(provider.id, model.id, seat),
          identity_key: key,
          provider: provider.id,
          model: model.id,
          name,
          icon,
          role,
          tone,
          seat,
          idle_line: '',
          stage_text: '',
          skills,
          active: 1,
          created_at: at,
          updated_at: at,
        }
        run(
          `INSERT INTO guild_identities(id, identity_key, provider, model, name, icon, role, tone, seat, idle_line, stage_text, skills, active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, 1, ?, ?)`,
          row.id, row.identity_key, row.provider, row.model, row.name, row.icon,
          row.role, row.tone, row.seat, row.skills, row.created_at, row.updated_at,
        )
        seedGuildLines(row)
        created += 1
        continue
      }

      const roleChanged = current.role !== role || current.tone !== tone
      let nextIdle = current.idle_line || composeIdleFor(name, tone)
      let nextStage = current.stage_text || composeStage({
        name,
        tone,
        summary: `${profileFor(role).label} ist für ${provider.id}/${model.id} bereit.`,
      })
      if (roleChanged) {
        // Seed-Zeilen duerfen nicht die alte Rolle weitererzaehlen. Autoren-
        // Zeilen (turn/outjob) bleiben unangetastet.
        run("DELETE FROM guild_lines WHERE identity_id = ? AND source = 'seed' AND kind IN ('idle','stage')", current.id)
        nextIdle = composeIdleFor(name, tone)
        nextStage = composeStage({
          name,
          tone,
          summary: `${profileFor(role).label} ist für ${provider.id}/${model.id} bereit.`,
        })
        insertGuildLine({ identityId: current.id, kind: 'idle', text: nextIdle, source: 'seed' })
        const authoredStage = get(
          "SELECT id FROM guild_lines WHERE identity_id = ? AND kind = 'stage' AND source IN ('turn','outjob') LIMIT 1",
          current.id,
        )
        if (!authoredStage) insertGuildLine({ identityId: current.id, kind: 'stage', text: nextStage, source: 'seed' })
      }
      // Alte Seed-Texte duerfen nicht weiterleben, wenn Rolle, Ton oder
      // Vorlagen sich geaendert haben. Autoren-Zeilen (turn/outjob) bleiben
      // die sichtbare Wahrheit; Seeds daneben sind nur tote Historie.
      const expectedIdle = composeIdleFor(name, tone)
      const expectedStage = composeStage({
        name,
        tone,
        summary: `${profileFor(role).label} ist für ${provider.id}/${model.id} bereit.`,
      })
      const latestSeedIdle = get(
        "SELECT text FROM guild_lines WHERE identity_id = ? AND kind = 'idle' AND source = 'seed' ORDER BY created_at DESC, rowid DESC LIMIT 1",
        current.id,
      )
      if (!latestSeedIdle || latestSeedIdle.text !== expectedIdle) {
        run("DELETE FROM guild_lines WHERE identity_id = ? AND kind = 'idle' AND source = 'seed'", current.id)
        insertGuildLine({ identityId: current.id, kind: 'idle', text: expectedIdle, source: 'seed' })
        nextIdle = expectedIdle
      }
      const authoredStage = get(
        "SELECT id FROM guild_lines WHERE identity_id = ? AND kind = 'stage' AND source IN ('turn','outjob') LIMIT 1",
        current.id,
      )
      if (authoredStage) {
        run("DELETE FROM guild_lines WHERE identity_id = ? AND kind = 'stage' AND source = 'seed'", current.id)
      } else {
        const latestSeedStage = get(
          "SELECT text FROM guild_lines WHERE identity_id = ? AND kind = 'stage' AND source = 'seed' ORDER BY created_at DESC, rowid DESC LIMIT 1",
          current.id,
        )
        if (!latestSeedStage || latestSeedStage.text !== expectedStage) {
          run("DELETE FROM guild_lines WHERE identity_id = ? AND kind = 'stage' AND source = 'seed'", current.id)
          insertGuildLine({ identityId: current.id, kind: 'stage', text: expectedStage, source: 'seed' })
          nextStage = expectedStage
        }
      }
      const changed = current.active !== 1 ||
        current.icon !== icon ||
        current.role !== role ||
        current.tone !== tone ||
        current.skills !== skills ||
        current.name !== name ||
        current.idle_line !== nextIdle ||
        current.stage_text !== nextStage
      if (changed) {
        run(
          `UPDATE guild_identities
           SET name = ?, icon = ?, role = ?, tone = ?, idle_line = ?, stage_text = ?, skills = ?, active = 1, updated_at = ?
           WHERE id = ?`,
          name, icon, role, tone, nextIdle, nextStage, skills, at, current.id,
        )
        updated += 1
      }
      if (!get('SELECT id FROM guild_lines WHERE identity_id = ? LIMIT 1', current.id)) {
        seedGuildLines({ ...current, role, tone, name, idle_line: nextIdle, stage_text: nextStage })
        updated += 1
      } else {
        const authoredStatus = get(
          "SELECT id FROM guild_lines WHERE identity_id = ? AND kind = 'status' AND source IN ('turn','outjob') LIMIT 1",
          current.id,
        )
        if (authoredStatus) {
          run("DELETE FROM guild_lines WHERE identity_id = ? AND kind = 'status' AND source = 'seed'", current.id)
        } else {
          const expectedStatus = `${name} ist als ${profileFor(role).label} bereit.`
          const latestSeedStatus = get(
            "SELECT text FROM guild_lines WHERE identity_id = ? AND kind = 'status' AND source = 'seed' ORDER BY created_at DESC, rowid DESC LIMIT 1",
            current.id,
          )
          if (!latestSeedStatus || latestSeedStatus.text !== expectedStatus) {
            run("DELETE FROM guild_lines WHERE identity_id = ? AND kind = 'status' AND source = 'seed'", current.id)
            insertGuildLine({ identityId: current.id, kind: 'status', text: expectedStatus, source: 'seed' })
            updated += 1
          }
        }
      }
  }

  for (const row of existingRows) {
    if (row.active !== 1 || seen.has(row.identity_key)) continue
    run('UPDATE guild_identities SET active = 0, updated_at = ? WHERE id = ?', nowIso(), row.id)
    archived += 1
  }
  })
  return { created, updated, archived, active: seen.size, total: existingRows.length + created }
}

function blankMetric() {
  return {
    jobs: 0,
    completed: 0,
    failed: 0,
    tokens: 0,
    lastAt: null,
    roles: {},
    xp: 0,
    cleanJobs: 0,
    warnJobs: 0,
    router: { attempts: 0, valid: 0, failures: 0, contractRejects: 0, score: 0, reliability: 0 },
    competence: { samples: 0, quality: 0, efficiency: 0, composite: 0, domains: {} },
    relation: { reported: 0, confirmed: 0, unconfirmed: 0, falseAlarms: 0, lastAt: null },
    cost: { tokens: 0, perJob: 0 },
  }
}

function medianOf(values) {
  const list = values.map((value) => Number(value) || 0).sort((a, b) => a - b)
  if (!list.length) return 0
  const middle = Math.floor(list.length / 2)
  return list.length % 2 ? list[middle] : (list[middle - 1] + list[middle]) / 2
}

/**
 * Messwerte je Persona. Die Bindung laeuft ueber `jobs.guild_identity_id`;
 * Altbestand ohne Bindung faellt auf Sitz 1 seines Modells zurueck. Die
 * Modell-Router-Scores bleiben die des Modells — sie werden nicht in eine
 * zweite Routing-Wahrheit umgerechnet.
 */
function metricsForIdentities(rows = []) {
  const out = new Map()
  const legacyByBase = new Map()
  for (const row of rows) {
    out.set(row.id, blankMetric())
    if ((Number(row.seat) || 1) === 1) legacyByBase.set(identityKey(row.provider, row.model), row.id)
  }
  const metricFor = (row) => {
    const id = row.guild_identity_id || legacyByBase.get(identityKey(row.provider, row.model))
    return id ? out.get(id) || null : null
  }
  const composites = new Map()
  const qualities = new Map()
  const efficiencies = new Map()
  const push = (map, key, value) => {
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(value)
  }

  const jobs = all(
    `SELECT id, provider, model, guild_identity_id, role, state, status, exit, usage, finished_at, contract_error
     FROM jobs
     WHERE provider IS NOT NULL AND model IS NOT NULL
       AND COALESCE(job_kind, 'work') != 'skill_outjob'`,
  )
  for (const job of jobs) {
    const metric = metricFor(job)
    if (!metric) continue
    metric.jobs += 1
    if (job.state === 'complete' && Number(job.exit) === 0 && !job.contract_error) metric.completed += 1
    if (job.state === 'failed' || job.state === 'cancelled' || job.state === 'blocked' ||
      (job.state === 'complete' && (Number(job.exit) !== 0 || job.contract_error))) metric.failed += 1
    const usage = parseJson(job.usage, {})
    metric.tokens += Number(usage.prompt_tokens || 0) + Number(usage.completion_tokens || 0)
    if (job.finished_at && (!metric.lastAt || String(job.finished_at) > metric.lastAt)) metric.lastAt = String(job.finished_at)
    if (job.role) metric.roles[job.role] = (metric.roles[job.role] || 0) + 1
  }

  const xpRows = all(
    `SELECT j.provider, j.model, j.guild_identity_id, l.category, l.xp_delta
     FROM progression_ledger l
     JOIN jobs j ON j.id = l.ref_id
     WHERE l.xp_delta > 0 AND l.role = j.role
       AND l.category IN ('job_success', 'job_warn')`,
  )
  for (const row of xpRows) {
    const metric = metricFor(row)
    if (!metric) continue
    metric.xp += Number(row.xp_delta) || 0
    if (row.category === 'job_success') metric.cleanJobs += 1
    if (row.category === 'job_warn') metric.warnJobs += 1
  }

  const telemetry = all(
    `SELECT t.composite_score, t.quality_score, t.efficiency_score, t.task_domain,
            j.provider, j.model, j.guild_identity_id
     FROM agent_work_telemetry t
     JOIN jobs j ON j.id = t.job_id`,
  )
  for (const row of telemetry) {
    const metric = metricFor(row)
    if (!metric) continue
    const key = row.guild_identity_id || legacyByBase.get(identityKey(row.provider, row.model))
    metric.competence.samples += 1
    push(composites, key, row.composite_score)
    push(qualities, key, row.quality_score)
    push(efficiencies, key, row.efficiency_score)
    if (row.task_domain) metric.competence.domains[row.task_domain] = (metric.competence.domains[row.task_domain] || 0) + 1
  }

  const relations = all(
    `SELECT target_id, SUM(reported) AS reported, SUM(confirmed) AS confirmed,
            SUM(false_alarms) AS false_alarms, MAX(updated_at) AS last_at
     FROM agent_relation_stats GROUP BY target_id`,
  )
  for (const row of relations) {
    const metric = out.get(row.target_id)
    if (!metric) continue
    metric.relation.reported = Number(row.reported) || 0
    metric.relation.confirmed = Number(row.confirmed) || 0
    metric.relation.unconfirmed = Math.max(0, metric.relation.reported - metric.relation.confirmed)
    metric.relation.falseAlarms = Number(row.false_alarms) || 0
    metric.relation.lastAt = row.last_at || null
  }

  for (const score of modelScores()) {
    for (const row of rows) {
      if (row.provider !== score.provider || row.model !== score.model) continue
      const metric = out.get(row.id)
      if (!metric) continue
      const attempts = Number(score.attempts) || 0
      metric.router.attempts += attempts
      metric.router.valid += Number(score.valid) || 0
      metric.router.failures += Number(score.failures) || 0
      metric.router.contractRejects += Number(score.contractRejects) || 0
      metric.router.score += (Number(score.score) || 0) * attempts
    }
  }
  for (const [id, metric] of out) {
    const attempts = metric.router.attempts
    metric.router.score = attempts ? Number((metric.router.score / attempts).toFixed(4)) : 0
    metric.router.reliability = attempts ? Number((metric.router.valid / attempts).toFixed(4)) : 0
    metric.competence.composite = Number(medianOf(composites.get(id) || []).toFixed(4))
    metric.competence.quality = Number(medianOf(qualities.get(id) || []).toFixed(4))
    metric.competence.efficiency = Number(medianOf(efficiencies.get(id) || []).toFixed(4))
    metric.cost.tokens = metric.tokens
    metric.cost.perJob = metric.jobs ? Math.round(metric.tokens / metric.jobs) : 0
  }
  return out
}

function scorePart(value) {
  return Math.max(0, Math.min(1, Number(value) || 0))
}

const RELATION_RISK_HALF_LIFE_DAYS = 30

/**
 * Bestaetigte Fremdbefunde verlieren mit der Zeit an Gewicht. Der Faktor
 * halbiert sich alle 30 Tage; ohne Datum bleibt der alte Wert stehen, statt
 * eine Frische zu erfinden. `confirmed` ist die Anzahl, nicht die Quote.
 */
export function decayedRelationRisk(confirmed, lastAt = null, now = Date.now()) {
  const count = Math.max(0, Number(confirmed) || 0)
  if (!count) return 0
  const updated = lastAt instanceof Date ? lastAt.getTime() : Date.parse(lastAt || '')
  const at = now instanceof Date ? now.getTime()
    : typeof now === 'number' ? now
      : now ? Date.parse(now) : Date.now()
  const ageDays = Number.isFinite(updated) && Number.isFinite(at)
    ? Math.max(0, (at - updated) / 86400000)
    : 0
  const factor = Math.pow(0.5, ageDays / RELATION_RISK_HALF_LIFE_DAYS)
  return Number(Math.max(0, Math.min(1, (count * factor) / 4)).toFixed(4))
}

/**
 * Gewichte der Gilde. Der Router bleibt unveraendert; hier waechst nur der
 * Anteil echter Arbeitsmessung (Kompetenz, Relation) mit der Evidenzmenge.
 * Ohne Messdaten entscheiden XP/Router, mit Messdaten das Ergebnis.
 */
export function guildWeights(identities = []) {
  const list = Array.isArray(identities) ? identities : []
  const samples = list.reduce((sum, entry) => sum + Number(entry.competence?.samples || 0), 0)
  const relationReported = list.reduce((sum, entry) => sum + Number(entry.relation?.reported || 0), 0)
  const competence = Number((0.06 + Math.min(1, samples / 120) * 0.14).toFixed(4))
  const relationRisk = Number((0.01 + Math.min(1, relationReported / 40) * 0.05).toFixed(4))
  const efficiency = 0.04
  const cost = 0.06
  const base = { xp: 0.34, router: 0.22, reliability: 0.14, jobs: 0.08, fresh: 0.04 }
  const scale = (1 - competence - relationRisk - efficiency - cost) / 0.82
  return {
    xp: Number((base.xp * scale).toFixed(4)),
    router: Number((base.router * scale).toFixed(4)),
    reliability: Number((base.reliability * scale).toFixed(4)),
    jobs: Number((base.jobs * scale).toFixed(4)),
    fresh: Number((base.fresh * scale).toFixed(4)),
    competence,
    efficiency,
    cost,
    relationRisk,
    role: 0,
    basis: { samples, relationReported, source: 'Evidenzmenge: Kompetenz/Relation wachsen, Router bleibt unveraendert' },
  }
}

/**
 * Rangfolge ohne DB. Neben XP/Router/Verlaesslichkeit/Frische zaehlen jetzt
 * die gemessene Kompetenz, Effizienz (Kosten je Job) und das Risiko aus
 * bestaetigten Fremdbefunden. `role` gewichtet die Passung fuer eine konkrete
 * Aufgabe, ohne die Basisgewichte zu verfaelschen.
 */
export function rankGuild(identities, { weights = null, role = '', taskDomain = '' } = {}) {
  const list = Array.isArray(identities) ? identities : []
  const baseWeights = weights || guildWeights(list)
  const use = { ...baseWeights }
  if (role) {
    for (const key of ['xp', 'router', 'reliability', 'jobs', 'fresh', 'competence', 'efficiency', 'cost', 'relationRisk']) {
      use[key] = Number((Number(use[key] || 0) * 0.9).toFixed(4))
    }
    use.role = 0.1
  }
  const maxXp = Math.max(1, ...list.map((entry) => Number(entry.xp) || 0))
  const maxCompleted = Math.max(1, ...list.map((entry) => Number(entry.stats?.completed) || 0))
  const freshCut = Date.now() - 14 * 24 * 60 * 60 * 1000
  return list.map((entry) => {
    const xpNorm = scorePart((Number(entry.xp) || 0) / maxXp)
    const routerNorm = scorePart(entry.router?.score)
    const reliability = scorePart(entry.router?.reliability)
    const jobsNorm = scorePart((Number(entry.stats?.completed) || 0) / maxCompleted)
    const last = Date.parse(entry.stats?.lastAt || '')
    const fresh = Number.isFinite(last) && last >= freshCut ? 1 : 0
    const samples = Number(entry.competence?.samples) || 0
    const competence = samples ? scorePart(entry.competence?.composite) : 0
    const efficiency = samples ? scorePart(entry.competence?.efficiency) : 0
    const perJob = Number(entry.cost?.perJob) || 0
    const costScore = Number(entry.stats?.jobs) ? scorePart(1 - Math.min(1, perJob / 12000)) : 0.5
    const relationRisk = decayedRelationRisk(entry.relation?.confirmed, entry.relation?.lastAt)
    const roleFit = role ? (entry.role === role ? 1 : 0.35) : 0
    const domainSamples = taskDomain ? Number(entry.competence?.domains?.[taskDomain] || 0) : 0
    const taskBonus = taskDomain ? Math.min(0.06, domainSamples * 0.01) : 0
    const score = Number((
      xpNorm * use.xp +
      routerNorm * use.router +
      reliability * use.reliability +
      jobsNorm * use.jobs +
      fresh * use.fresh +
      competence * use.competence +
      efficiency * use.efficiency +
      costScore * use.cost +
      roleFit * (use.role || 0) +
      taskBonus -
      relationRisk * use.relationRisk
    ).toFixed(4))
    const parts = []
    if (entry.xp > 0) parts.push(`XP ${entry.xp}`)
    if (entry.router?.attempts > 0) parts.push(`Router ${entry.router.valid}/${entry.router.attempts} (${Math.round(reliability * 100)}%)`)
    if (entry.stats?.completed > 0) parts.push(`${entry.stats.completed} sauber`)
    if (samples > 0) parts.push(`${samples} Messläufe · ${Math.round(competence * 100)}%`)
    if (entry.relation?.confirmed > 0) parts.push(`${entry.relation.confirmed} bestätigte Befunde`)
    if (role && entry.role === role) parts.push(`Rolle ${role}`)
    if (!parts.length) parts.push('Noch keine Messdaten · Rolle als Tie-Break')
    return {
      ...entry,
      score,
      scoreParts: {
        xp: Number(xpNorm.toFixed(4)),
        router: Number(routerNorm.toFixed(4)),
        reliability,
        jobs: Number(jobsNorm.toFixed(4)),
        fresh,
        competence: Number(competence.toFixed(4)),
        efficiency: Number(efficiency.toFixed(4)),
        cost: Number(costScore.toFixed(4)),
        relationRisk: Number(relationRisk.toFixed(4)),
        roleFit: Number(roleFit.toFixed(4)),
        taskBonus: Number(taskBonus.toFixed(4)),
      },
      reason: parts.join(' · '),
      weights: use,
    }
  }).sort((a, b) => b.score - a.score || b.xp - a.xp || String(a.key).localeCompare(String(b.key)))
}

/**
 * Room-Mannschaft: erst die Handwahl, dann je Rolle der Beste, dann auffuellen.
 * Maximal TEAM_SIZE (12). Die frueheren sechs Slots waren eine Buehnenregel,
 * keine Kapazitaetsgrenze.
 */
export function selectGuildTeam(ranked, sizeOrOptions = TEAM_SIZE) {
  const options = sizeOrOptions && typeof sizeOrOptions === 'object'
    ? sizeOrOptions
    : { size: sizeOrOptions }
  const size = Math.max(1, Math.min(TEAM_SIZE, Number(options.size) || TEAM_SIZE))
  const pins = options.pins instanceof Map ? options.pins : new Map(Object.entries(options.pins || {}))
  const list = Array.isArray(ranked) ? ranked : []
  const selected = []
  const roles = new Set()
  const add = (entry) => {
    if (!entry || selected.length >= size || selected.includes(entry)) return
    selected.push(entry)
    if (entry.role) roles.add(entry.role)
  }
  for (const identityId of pins.values()) {
    add(list.find((entry) => entry.id === identityId || entry.key === identityId))
  }
  for (const entry of list) {
    if (selected.length >= size) break
    if (!entry.role || roles.has(entry.role)) continue
    add(entry)
  }
  for (const entry of list) {
    if (selected.length >= size) break
    add(entry)
  }
  return selected.slice(0, size).map((entry, index) => ({ ...entry, slot: index + 1 }))
}

function persistTeam(team) {
  const previous = all('SELECT * FROM guild_team ORDER BY slot')
  const previousBySlot = new Map(previous.map((row) => [row.slot, row]))
  const signature = team.map((entry) => `${entry.slot}:${entry.key}`).join('|')
  const previousSignature = previous.map((entry) => `${entry.slot}:${entry.identity_key}`).join('|')
  const changed = signature !== previousSignature
  const at = nowIso()
  const updates = []
  if (!changed) {
    for (const entry of team) {
      const before = previousBySlot.get(entry.slot)
      const same = before &&
        before.identity_key === entry.key &&
        Number(before.score) === Number(entry.score) &&
        Number(before.xp) === Number(entry.xp) &&
        Number(before.router_score) === Number(entry.router?.score || 0) &&
        Number(before.router_attempts) === Number(entry.router?.attempts || 0) &&
        String(before.reason || '') === String(entry.reason || '')
      if (!same) updates.push(entry)
    }
  }
  if (changed || updates.length) {
    tx(() => {
      if (changed) {
        run('DELETE FROM guild_team')
        for (const entry of team) {
          run(
            `INSERT INTO guild_team(slot, identity_id, identity_key, score, xp, router_score, router_attempts, reason, selected_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            entry.slot, entry.id, entry.key, entry.score, entry.xp,
            entry.router?.score || 0, entry.router?.attempts || 0, entry.reason || '', at,
          )
        }
      } else {
        for (const entry of updates) {
          run(
            `UPDATE guild_team SET score = ?, xp = ?, router_score = ?, router_attempts = ?, reason = ?
             WHERE slot = ? AND identity_key = ?`,
            entry.score, entry.xp, entry.router?.score || 0, entry.router?.attempts || 0,
            entry.reason || '', entry.slot, entry.key,
          )
        }
      }
    })
  }
  if (changed) {
    emitEvent('guild.team.changed', {
      signature,
      previousSignature,
      slots: team.map((entry) => ({ slot: entry.slot, id: entry.id, key: entry.key, role: entry.role, score: entry.score })),
    }, {
      dedupeKey: `evt:guild.team.changed:${digest(`${previousSignature}=>${signature}`)}`,
      correlationId: 'guild:team',
    })
  }
  return { changed, signature }
}

/**
 * Die eine Lese-Schnittstelle fuer UI und API. Sie synchronisiert den Pool,
 * ergaenzt Job-/Router-Fakten und waehlt genau sechs aktive Mitglieder.
 */
function activeGuildRows() {
  return all('SELECT * FROM guild_identities WHERE active = 1 ORDER BY provider ASC, model ASC, seat ASC')
}

function latestFocus(identityId) {
  const row = get(
    `SELECT focus, threshold, markers, maker_ticks, ticker_ticks, turns, summary, updated_at
     FROM agent_context_state WHERE actor_id = ?`,
    identityId,
  )
  return row ? {
    focus: Number(row.focus) || 0,
    threshold: Number(row.threshold) || 0.15,
    markers: Number(row.markers) || 0,
    makerTicks: Number(row.maker_ticks) || 0,
    tickerTicks: Number(row.ticker_ticks) || 0,
    turns: Number(row.turns) || 0,
    summary: row.summary || '',
    updatedAt: row.updated_at,
  } : null
}

function projectIdentities(rows, metrics) {
  return rows.map((row) => {
    const metric = metrics.get(row.id) || blankMetric()
    const lvl = levelForXp(metric.xp, LEVEL_THRESHOLDS_BASE)
    const idle = latestGuildLine(row.id, 'idle') || row.idle_line || composeIdleFor(row.name, row.tone)
    const stage = latestGuildLine(row.id, 'stage') || row.stage_text || composeStage({
      name: row.name,
      tone: row.tone,
      summary: `${profileFor(row.role).label} ist bereit.`,
    })
    return {
      id: row.id,
      key: row.identity_key,
      provider: row.provider,
      model: row.model,
      seat: Number(row.seat) || 1,
      name: row.name,
      icon: row.icon,
      role: row.role,
      roleLabel: profileFor(row.role).label,
      tone: row.tone,
      toneLabel: row.tone,
      idle,
      stage,
      latest: {
        status: latestGuildLine(row.id, 'status'),
        idle,
        stage,
      },
      lines: guildLineCounts(row.id),
      skills: skillsForRow(row, metric.xp),
      xp: metric.xp,
      level: lvl.level,
      currentFloor: lvl.currentFloor,
      nextThreshold: lvl.nextThreshold,
      progressPct: lvl.progressPct,
      stats: {
        jobs: metric.jobs,
        completed: metric.completed,
        failed: metric.failed,
        tokens: metric.tokens,
        lastAt: metric.lastAt,
        roles: metric.roles,
      },
      router: metric.router,
      competence: metric.competence,
      relation: metric.relation,
      cost: metric.cost,
      focus: latestFocus(row.id),
      active: true,
      updatedAt: row.updated_at,
    }
  })
}

/**
 * Ein GET darf keinen kompletten Ledger-Sync fahren. Er braucht ihn nur, wenn
 * ein terminaler Job noch keine Ledger-Zeile hat — der Normalfall nach einem
 * Jobende ist bereits synchronisiert.
 */
function progressionNeedsSync() {
  try {
    return Boolean(get(
      `SELECT 1 AS pending FROM jobs j
       WHERE j.state IN ('complete', 'failed', 'cancelled', 'blocked')
         AND COALESCE(j.job_kind, 'work') != 'skill_outjob'
         AND NOT EXISTS (SELECT 1 FROM progression_ledger l WHERE l.source_key = 'job:' || j.id)
       LIMIT 1`,
    ))
  } catch {
    return false
  }
}

function persistGuildWeights(weights) {
  try {
    const next = { ...weights, computedAt: nowIso() }
    const before = get("SELECT value FROM meta WHERE key = 'guild_weights'")
    if (before?.value) {
      try {
        const previous = JSON.parse(before.value)
        const strip = (value) => JSON.stringify(Object.fromEntries(
          Object.entries(value || {}).filter(([key]) => key !== 'computedAt'),
        ))
        if (strip(previous) === strip(next)) return
      } catch {
        // Kaputter Altbestand wird ueberschrieben, nicht als Vergleich benutzt.
      }
    }
    run(
      "INSERT INTO meta(key, value) VALUES ('guild_weights', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      JSON.stringify(next),
    )
  } catch {
    // Die Gewichte sind eine abgeleitete Sicht; ein schreibgeschuetztes Meta
    // darf den Snapshot nicht kippen.
  }
}

/**
 * Die eine Lese-Schnittstelle fuer UI und API. Sie synchronisiert den Pool,
 * ergaenzt Job-/Router-/Telemetrie-Fakten und waehlt die Room-Mannschaft
 * (maximal 12). Die Gewichte werden mit der Evidenzmenge nachgezogen; der
 * Modell-Router selbst bleibt unveraendert.
 */
export function guildSnapshot({ role = '', taskDomain = '' } = {}) {
  ensureGuildTables()
  // Kein blinder Ledger-Vollsync in einem GET: nur wenn ein terminaler Job
  // noch keine Ledger-Zeile hat. Der Normalfall ist am Jobende synchronisiert.
  if (progressionNeedsSync()) {
    try {
      syncProgression()
    } catch {
      // Ein kaputter Ledger darf den Snapshot nicht kippen.
    }
  }
  // Rollen- und Poolwechsel (Modell entfernt, neue Rolle dominant) muessen
  // auch nach dem Erststart ankommen. `syncGuild` schreibt nur bei Aenderung.
  const sync = syncGuild()
  const rows = activeGuildRows()
  const metrics = metricsForIdentities(rows)
  const identities = projectIdentities(rows, metrics)
  const weights = guildWeights(identities)
  persistGuildWeights(weights)
  const ranked = rankGuild(identities, { weights, role, taskDomain })
  const pins = Object.fromEntries(
    all('SELECT role, identity_id FROM guild_pins ORDER BY role').map((row) => [row.role, row.identity_id]),
  )
  const team = selectGuildTeam(ranked, { size: TEAM_SIZE, pins })
  const persisted = persistTeam(team)
  const rivalries = refreshRivalries(ranked)
  const rivalry = rivalries.find((entry) => entry.role === 'editor') || rivalries[0] || null
  const rivalryById = new Map()
  for (const pair of rivalries) {
    rivalryById.set(pair.a.id, { ...pair, me: 'a', rivalId: pair.b.id, rivalName: pair.b.name, wins: pair.a.wins, losses: pair.b.wins })
    rivalryById.set(pair.b.id, { ...pair, me: 'b', rivalId: pair.a.id, rivalName: pair.a.name, wins: pair.b.wins, losses: pair.a.wins })
  }
  const teamByKey = new Map(team.map((entry) => [entry.key, entry]))
  const output = ranked.map((entry) => {
    const member = teamByKey.get(entry.key)
    return {
      ...entry,
      team: Boolean(member),
      slot: member?.slot || null,
      reason: member?.reason || entry.reason,
      pinnedRole: pins[entry.role] === entry.id,
      rivalry: rivalryById.get(entry.id) || null,
    }
  })
  const teamOutput = team.map((entry) => ({
    ...output.find((candidate) => candidate.key === entry.key),
    slot: entry.slot,
    team: true,
    reason: entry.reason,
  }))
  const changed = sync.created > 0 || sync.updated > 0 || sync.archived > 0 || persisted.changed
  if (changed || !existsSync(GUILD_CSV)) syncGuildCsv()
  const linesTotal = output.reduce((sum, entry) => sum + Number(entry.lines?.total || 0), 0)
  const routerAttempts = output.reduce((sum, entry) => sum + Number(entry.router?.attempts || 0), 0)
  const evidenceSamples = output.reduce((sum, entry) => sum + Number(entry.competence?.samples || 0), 0)
  // Die fuenf Legacy-Agenten sind keine Modellsitze. Sie kommen aus der
  // Agentenregistrierung und werden getrennt von den 30 Projektplaetzen
  // ausgeliefert; die UI darf sie nicht ueber eine Rolle suchen.
  const legacy = all(
    `SELECT id, agent_key, team, role, state, model, provider, jobs, tokens, created_at, updated_at
     FROM agents WHERE team = 'legacy' AND state != 'retired'
     ORDER BY created_at ASC, rowid ASC`,
  ).map((row) => {
    const identity = identityFor(row.role)
    const status = get('SELECT state, summary FROM agent_status WHERE agent_id = ?', row.id)
    return {
      id: row.id,
      agentKey: row.agent_key,
      team: 'legacy',
      name: identity?.name || row.role,
      role: row.role,
      roleLabel: 'Legacy-Systemauftrag',
      model: row.model || null,
      provider: row.provider || null,
      state: row.state,
      status: status?.summary || '',
      statusState: status?.state || null,
      jobs: Number(row.jobs || 0),
      tokens: Number(row.tokens || 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at || null,
    }
  })
  return {
    ok: true,
    cap: GUILD_CAP,
    target: GUILD_TARGET,
    teamSize: TEAM_SIZE,
    identities: output,
    team: teamOutput,
    legacy,
    legacyCount: legacy.length,
    rivalry,
    rivalries,
    selection: {
      mode: Object.keys(pins).length ? 'mixed' : 'auto',
      pins,
    },
    teamSignature: persisted.signature,
    pool: {
      total: output.length,
      providers: new Set(output.map((entry) => entry.provider)).size,
      xpTotal: output.reduce((sum, entry) => sum + Number(entry.xp || 0), 0),
      linesTotal,
      routerAttempts,
      evidenceSamples,
    },
    basis: {
      weights,
      source: 'progression_ledger + model_scores + jobs + agent_work_telemetry + agent_relation_stats',
      generatedAt: nowIso(),
      csv: 'guild-identities.csv',
    },
    updatedAt: nowIso(),
  }
}

/**
 * Leichte Fassung fuer die Auswahl: keine Linien, Skills oder Buehnentexte.
 * Die Auswahl laeuft bei jedem Jobstart; teure UI-Projektion gehoert in den
 * Snapshot, nicht in den heissen Pfad.
 */
function measureIdentities(rows, metrics) {
  return rows.map((row) => {
    const metric = metrics.get(row.id) || blankMetric()
    const lvl = levelForXp(metric.xp, LEVEL_THRESHOLDS_BASE)
    return {
      id: row.id,
      key: row.identity_key,
      provider: row.provider,
      model: row.model,
      seat: Number(row.seat) || 1,
      name: row.name,
      role: row.role,
      roleLabel: profileFor(row.role).label,
      xp: metric.xp,
      level: lvl.level,
      stats: {
        jobs: metric.jobs,
        completed: metric.completed,
        failed: metric.failed,
        tokens: metric.tokens,
        lastAt: metric.lastAt,
        roles: metric.roles,
      },
      router: metric.router,
      competence: metric.competence,
      relation: metric.relation,
      cost: metric.cost,
      reason: '',
      active: true,
    }
  })
}

function selectableIdentity(entry, reason) {
  return {
    id: entry.id,
    key: entry.key,
    name: entry.name,
    provider: entry.provider,
    model: entry.model,
    role: entry.role,
    seat: Number(entry.seat) || 1,
    score: entry.score,
    reason: `${reason} · ${entry.reason}`,
  }
}

/**
 * Auto- oder Handwahl fuer einen Job. Ein Pin schlaegt alles; sonst wird die
 * beste Rollen-Persona aus den naechsten vier Kandidaten deterministisch
 * rotiert. Die Rotation ist die Exploration: ohne sie bekaeme Sitz 1 jeder
 * Rolle jede Messung und der Rest des Pools bliebe ungeschult.
 */
export function selectGuildIdentityForRole(role, { taskDomain = '', jobId = '' } = {}) {
  ensureGuildTables()
  const wanted = String(role || '').trim()
  if (!wanted) return null
  const pin = get('SELECT identity_id FROM guild_pins WHERE role = ?', wanted)
  const rows = activeGuildRows()
  const metrics = metricsForIdentities(rows)
  const identities = measureIdentities(rows, metrics)
  if (pin?.identity_id) {
    const pinned = identities.find((entry) => entry.id === pin.identity_id)
    if (pinned) return selectableIdentity(pinned, 'manuell gepinnt')
  }
  const ranked = rankGuild(identities, { role: wanted, taskDomain })
  const matching = ranked.filter((entry) => entry.role === wanted)
  const pool = matching.length ? matching : ranked
  if (!pool.length) return null
  const best = Number(pool[0].score) || 0
  const near = pool.filter((entry) => Number(entry.score) >= best - 0.12).slice(0, 4)
  const picked = near[hashInt(`${jobId}:${wanted}:${taskDomain}`) % near.length]
  return selectableIdentity(picked, matching.length ? 'beste Rolle' : 'bester Ersatz')
}

export function bindJobIdentity(jobId, identityId) {
  const id = String(identityId || '').trim()
  if (!jobId || !id) return null
  run('UPDATE jobs SET guild_identity_id = ? WHERE id = ?', id, String(jobId))
  return id
}

/**
 * Handwahl: `identityId` setzt den Pin, `null` gibt die Rolle an die Automatik
 * zurueck. Eine fremde Rolle wird abgelehnt statt still umgebogen.
 */
export function setGuildSelection({ role, identityId = null } = {}) {
  ensureGuildTables()
  const cleanRole = String(role || '').trim()
  if (!cleanRole) throw Object.assign(new Error('role fehlt'), { code: 'bad_request', feld: 'role' })
  const id = String(identityId || '').trim()
  if (!id) {
    run('DELETE FROM guild_pins WHERE role = ?', cleanRole)
    return { role: cleanRole, identityId: null, mode: 'auto' }
  }
  const row = get('SELECT * FROM guild_identities WHERE id = ? AND active = 1', id)
  if (!row) throw Object.assign(new Error(`Gilden-Identitaet unbekannt: ${id}`), { code: 'not_found', feld: 'identityId' })
  if (row.role !== cleanRole) {
    throw Object.assign(
      new Error(`Identitaet ${row.name} ist ${row.role}, nicht ${cleanRole}`),
      { code: 'bad_request', feld: 'identityId' },
    )
  }
  run(
    `INSERT INTO guild_pins(role, identity_id, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(role) DO UPDATE SET identity_id = excluded.identity_id, updated_at = excluded.updated_at`,
    cleanRole, id, nowIso(),
  )
  return {
    role: cleanRole,
    identityId: id,
    mode: 'manual',
    identity: { id: row.id, name: row.name, role: row.role, seat: Number(row.seat) || 1 },
  }
}

export function guildRivalryDirective(actorId) {
  return rivalryDirective(actorId)
}

export function guildIdentityFor(idOrKey) {
  ensureGuildTables()
  const wanted = String(idOrKey || '').trim()
  if (!wanted) return null
  return get('SELECT * FROM guild_identities WHERE id = ? OR identity_key = ?', wanted, wanted) || null
}

export function guildLinesFor(idOrKey) {
  ensureGuildTables()
  const identity = guildIdentityFor(idOrKey)
  if (!identity) return { identity: null, lines: [] }
  let skills = []
  try {
    const parsed = JSON.parse(identity.skills || '[]')
    if (Array.isArray(parsed)) skills = parsed
  } catch {}
  return {
    identity: { ...identity, skills },
    lines: all(
      'SELECT id, identity_id, kind, text, source, job_id, created_at FROM guild_lines WHERE identity_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?',
      identity.id, GUILD_CAP,
    ),
  }
}

function guildRowForTurn({ provider, model, role, identityId }) {
  const explicit = String(identityId || '').trim()
  if (explicit) {
    const pinned = get('SELECT * FROM guild_identities WHERE id = ? AND active = 1', explicit)
    if (pinned) return pinned
  }
  const key = identityKey(provider, model)
  if (!key) return null
  return get('SELECT * FROM guild_identities WHERE identity_key = ? AND active = 1 AND role = ?', key, String(role || '')) ||
    get('SELECT * FROM guild_identities WHERE identity_key = ? AND active = 1 ORDER BY seat ASC LIMIT 1', key)
}

export function recordGuildTurn({ provider, model, role, identityId = null, result, followUp = '', stageText = '', jobId = null } = {}) {
  ensureGuildTables()
  const key = identityKey(provider, model)
  if (!key) return null
  let row = guildRowForTurn({ provider, model, role, identityId })
  if (!row) {
    // Headless-Turn vor dem ersten UI-Poll: Identitaet jetzt anlegen, statt
    // den Turn still zu verwerfen.
    syncGuild()
    row = guildRowForTurn({ provider, model, role, identityId })
  }
  if (!row) return null
  const status = composeStatus({ name: row.name, tone: row.tone, result, followUp })
  const idle = latestGuildLine(row.id, 'idle') || row.idle_line || composeIdleFor(row.name, row.tone)
  const stage = cleanText(stageText) || composeStage({
    name: row.name,
    tone: row.tone,
    summary: result || `${role || row.role} hat den Turn abgeschlossen.`,
  })
  insertGuildLine({ identityId: row.id, kind: 'status', text: status, source: 'turn', jobId })
  insertGuildLine({ identityId: row.id, kind: 'idle', text: idle, source: 'seed', jobId })
  insertGuildLine({ identityId: row.id, kind: 'stage', text: stage, source: 'turn', jobId })
  run(
    'UPDATE guild_identities SET idle_line = ?, stage_text = ?, updated_at = ? WHERE id = ?',
    idle, stage, nowIso(), row.id,
  )
  syncGuildCsv()
  const turnKey = row.identity_key || key
  emitEvent('guild.turn', {
    id: row.id,
    key: turnKey,
    provider: row.provider,
    model: row.model,
    role: row.role,
    name: row.name,
    status,
    stage,
    jobId,
  }, {
    dedupeKey: `evt:guild.turn:${digest(`${turnKey}:${jobId || status}`)}`,
    correlationId: `guild:${row.id}`,
  })
  return { id: row.id, key: turnKey, status, idle, stage }
}

/**
 * Deterministische Kompression: gleiche Art plus hohe Wortueberlappung fliegt
 * raus. Der optionale Outjob darf danach formulieren, aber der Deckel haengt
 * nie an einem Netzaufruf.
 */
export function compressGuildPool(identityId = null) {
  ensureGuildTables()
  const resolved = identityId ? guildIdentityFor(identityId) : null
  if (identityId && !resolved) {
    throw Object.assign(new Error(`Gilden-Identitaet unbekannt: ${identityId}`), { code: 'not_found' })
  }
  const identities = resolved
    ? [resolved.id]
    : all('SELECT id FROM guild_identities ORDER BY provider ASC, model ASC').map((row) => row.id)
  const report = []
  for (const current of identities) {
    const rows = all('SELECT * FROM guild_lines WHERE identity_id = ? ORDER BY created_at ASC, rowid ASC', current)
    const kept = []
    const removed = []
    for (const row of rows) {
      const duplicate = kept.some((entry) => entry.kind === row.kind && similarity(entry.text, row.text) >= 0.82)
      if (duplicate || kept.length >= GUILD_CAP) removed.push(row)
      else kept.push(row)
    }
    if (removed.length) {
      tx(() => {
        for (const row of removed) run('DELETE FROM guild_lines WHERE id = ?', row.id)
      })
    }
    report.push({ id: current, before: rows.length, after: kept.length, removed: removed.length })
  }
  const totalRemoved = report.reduce((sum, entry) => sum + entry.removed, 0)
  if (totalRemoved) {
    emitEvent('guild.pool.compressed', { identities: report }, {
      dedupeKey: `evt:guild.pool.compressed:${digest(JSON.stringify(report))}`,
      correlationId: 'guild:pool',
    })
  }
  return { cap: GUILD_CAP, totalRemoved, identities: report }
}

export function guildOutjobMessages(idOrKey) {
  ensureGuildTables()
  const identity = guildIdentityFor(idOrKey)
  if (!identity) throw Object.assign(new Error(`Gilden-Identitaet unbekannt: ${idOrKey}`), { code: 'not_found' })
  const lines = all(
    'SELECT kind, text FROM guild_lines WHERE identity_id = ? ORDER BY created_at ASC, rowid ASC LIMIT ?',
    identity.id, GUILD_CAP,
  )
  const system = [
    'Du bist der Stimmen-Kompressor der Gilde.',
    'Aufgabe: Verdichte den Textpool einer Modell-/Provider-Identitaet.',
    'Minimiere Redundanz, maximiere Variation, behalte Ton und Rolle der Identitaet.',
    'Behalte hoechstens 100 Zeilen, verteilt auf status, idle und stage.',
    'Keine neuen Fakten, keine Namen erfinden, keine Erklaerung.',
    'Antworte NUR mit JSON: {"lines":[{"kind":"status|idle|stage","text":"..."}]}',
  ].join(' ')
  return {
    messages: [
      { role: 'system', content: system },
      {
        role: 'user',
        content: JSON.stringify({
          id: identity.id,
          key: identity.identity_key,
          name: identity.name,
          role: identity.role,
          tone: identity.tone,
          provider: identity.provider,
          model: identity.model,
          cap: GUILD_CAP,
          lines,
        }),
      },
    ],
    count: lines.length,
    identity,
  }
}

export function applyGuildOutjob(idOrKey, raw = '') {
  ensureGuildTables()
  const identity = guildIdentityFor(idOrKey)
  if (!identity) throw new Error(`Gilden-Identitaet unbekannt: ${idOrKey}`)
  const lines = parseIdentityOutjobResponse(raw)
  const kinds = new Set(lines.map((line) => line.kind))
  tx(() => {
    // Nur die Arten ersetzen, die der Outjob wirklich liefert. Sonst loescht
    // ein gueltiger Outjob ohne status-Zeile den letzten Status.
    for (const kind of GUILD_LINE_KINDS) {
      if (kinds.has(kind)) run('DELETE FROM guild_lines WHERE identity_id = ? AND kind = ?', identity.id, kind)
    }
    for (const line of lines) {
      const key = digest(`${identity.id}\u0000${line.kind}\u0000${normalized(line.text)}`)
      run(
        `INSERT OR IGNORE INTO guild_lines(id, identity_id, kind, text, source, job_id, dedupe_key, created_at)
         VALUES (?, ?, ?, ?, 'outjob', NULL, ?, ?)`,
        newId('gln'), identity.id, line.kind, line.text, key, nowIso(),
      )
    }
    const latestStage = lines.filter((line) => line.kind === 'stage').at(-1)
    const latestIdle = lines.filter((line) => line.kind === 'idle').at(-1)
    run(
      'UPDATE guild_identities SET stage_text = COALESCE(?, stage_text), idle_line = COALESCE(?, idle_line), updated_at = ? WHERE id = ?',
      latestStage?.text || null, latestIdle?.text || null, nowIso(), identity.id,
    )
  })
  syncGuildCsv()
  emitEvent('guild.outjob.applied', { id: identity.id, key: identity.identity_key, lines: lines.length }, {
    dedupeKey: `evt:guild.outjob.applied:${identity.id}:${digest(lines.map((line) => line.text).join('|'))}`,
    correlationId: `guild:${identity.id}`,
  })
  return { id: identity.id, key: identity.identity_key, lines: lines.length, cap: GUILD_CAP }
}

// Ein Outjob, kein Dauerlaeufer. Ohne Route gibt es einen klaren Fehler statt
// eines stillen Fallbacks auf einen anderen Provider.
async function loadLlmDeps() {
  const [{ chat }, { chooseRoute }, { badRequest }] = await Promise.all([
    import('./llm.mjs'),
    import('./model-router.mjs'),
    import('./domain/errors.mjs'),
  ])
  return { chat, chooseRoute, badRequest }
}

export async function runGuildOutjob(idOrKey) {
  const { messages, count, identity } = guildOutjobMessages(idOrKey)
  if (count < 2) throw Object.assign(new Error('Pool ist zu klein fuer einen Outjob'), { code: 'bad_request' })
  const { chat, chooseRoute, badRequest } = await loadLlmDeps()
  const selection = chooseRoute({
    role: 'orchestrator',
    task: `Gilden-Identitaet ${identity.name} komprimieren`,
    config,
  })
  const routes = selection?.routes || []
  if (!routes.length) throw badRequest('Kein Modell mit Key fuer den Gilden-Outjob')
  const response = await chat({
    config,
    messages,
    routes,
    role: 'orchestrator',
    maxSteps: 0,
    limitRpm: Number(config.rpmLimit || 40),
  })
  const applied = applyGuildOutjob(identity.id, String(response.content || ''))
  return { ...applied, model: response.model || null, provider: response.provider || null }
}

// Der Atomizer ist zweischichtig: `splitGoal` prueft mechanisch ohne Modell.
// Nur wenn das nicht reicht und ein Budget da ist, laedt der semantische
// Adapter `chat` und den Router. Das Runtime-Modul bleibt frei von LLM und DB.
export async function atomizeGoal({
  goal, context = '', budget = null, config: settings = config, deps = {},
} = {}) {
  const semantic = deps.semantic || (async ({ messages }) => {
    const { chat, chooseRoute } = await loadLlmDeps()
    const selection = chooseRoute({
      role: 'atomizer',
      task: String(goal || ''),
      config: settings,
    })
    const routes = selection?.routes || []
    if (!routes.length) {
      throw Object.assign(new Error('Kein Modell fuer den Atomizer'), { code: 'bad_request' })
    }
    return chat({
      config: settings,
      messages,
      routes,
      role: 'atomizer',
      maxSteps: 0,
      limitRpm: Number(settings.rpmLimit || 40),
    })
  })
  return splitGoal({ goal, context, budget, semantic, maxSteps: deps.maxSteps })
}

// Test- und UI-Hilfe: Icon-Namen bleiben in einer Quelle, auch wenn die
// konkreten Pfade nur die UI kennt.
export function guildIconNames() {
  return [...GUILD_ICON_NAMES]
}


export { LEVEL_THRESHOLDS_BASE }
