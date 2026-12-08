// Gilden-Identitaeten: eine Identitaet pro Modell/Provider-Kombination.
//
// Die Gilde ist der Model-Pool, den der Nutzer im Router ausgewaehlt hat. Das
// Team ist die Buehnenauswahl: zuerst je eine Rolle (Rollen-Cast), dann nach
// XP und gelernten Router-Scores auffuellen. Der Router bleibt der volle Pool.
// Die Wahrheit fuer XP
// bleibt `progression_ledger`, die Wahrheit fuer Routing bleibt `model_scores`;
// hier werden nur Identitaet, Linien und die Team-Auswahl persistiert.
//
// Kein Dauerlaeufer, kein Netz beim Lesen: `guildSnapshot()` synchronisiert
// Ledger, Pool und Team und liefert danach die Projektion. Der optionale Outjob
// ist genau ein LLM-Aufruf und ersetzt danach den Linien-Pool.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { all, get, run, tx } from './db.mjs'
import { FACTORY_DIR, ROOT, config, newId, nowIso } from './store.mjs'
import { GUILD_ICON_NAMES } from '../shared/guild-icons.mjs'
import { providers } from './providers.mjs'
import { modelScores } from './model-router.mjs'
import { syncProgression, levelForXp, LEVEL_THRESHOLDS_BASE } from './progression.mjs'
import { composeStage, composeStatus, parseIdentityOutjobResponse } from './identities.mjs'
import { emitEvent } from './events/emit.mjs'

export const GUILD_CAP = 100
export const TEAM_SIZE = 6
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
})

// Die neun Profile oben tragen die Kernrollen. Jede andere Runtime-Rolle
// bekommt ein verwandtes Basisprofil plus einen eigenen Rollen-Skill; der
// fruehere Fallback auf den Orchestrator machte aus jedem Rechercheur einen
// Delegierer. Das war falsch, nicht bloss unscharf.
const ROLE_LABELS = Object.freeze({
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
  'evil-twin': 'crosscheck',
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

export function identityKey(provider, model) {
  const p = cleanText(provider)
  const m = cleanText(model)
  return p && m ? `${p}::${m}` : ''
}

export function identityIdFor(provider, model) {
  const key = identityKey(provider, model)
  return key ? `gld_${digest(key).slice(0, 12)}` : ''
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
  if (/(vision|vl|image|multimodal)/.test(modelId)) add(TRAIT_SKILLS.vision)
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
  const seen = new Set()
  let created = 0
  let updated = 0

  for (const provider of providers().filter((entry) => !entry.retired)) {
    for (const model of provider.models || []) {
      if (model.pool !== true) continue
      const key = identityKey(provider.id, model.id)
      if (!key) continue
      seen.add(key)
      const current = existing.get(key)
      const role = dominant.get(key) || current?.role || roleForHash(key)
      const name = current?.name || nextName(key, taken)
      taken.add(name)
      const icon = current && GUILD_ICON_NAMES.includes(current.icon) ? current.icon : iconForHash(key)
      const tone = toneKey(current?.tone || toneForHash(key))
      const skills = JSON.stringify(skillDefsFor(role, provider.id, model))
      const at = nowIso()

      if (!current) {
        const row = {
          id: identityIdFor(provider.id, model.id),
          identity_key: key,
          provider: provider.id,
          model: model.id,
          name,
          icon,
          role,
          tone,
          idle_line: '',
          stage_text: '',
          skills,
          active: 1,
          created_at: at,
          updated_at: at,
        }
        run(
          `INSERT INTO guild_identities(id, identity_key, provider, model, name, icon, role, tone, idle_line, stage_text, skills, active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, 1, ?, ?)`,
          row.id, row.identity_key, row.provider, row.model, row.name, row.icon,
          row.role, row.tone, row.skills, row.created_at, row.updated_at,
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
  }

  let archived = 0
  for (const row of existingRows) {
    if (row.active !== 1 || seen.has(row.identity_key)) continue
    run('UPDATE guild_identities SET active = 0, updated_at = ? WHERE id = ?', nowIso(), row.id)
    archived += 1
  }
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
  }
}

function metricsForIdentities() {
  const out = new Map()
  const at = (provider, model) => {
    const key = identityKey(provider, model)
    if (!key) return null
    if (!out.has(key)) out.set(key, blankMetric())
    return out.get(key)
  }

  const jobs = all(
    `SELECT provider, model, role, state, status, exit, usage, finished_at, contract_error
     FROM jobs
     WHERE provider IS NOT NULL AND model IS NOT NULL
       AND COALESCE(job_kind, 'work') != 'skill_outjob'`,
  )
  for (const job of jobs) {
    const metric = at(job.provider, job.model)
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
    `SELECT j.provider, j.model, l.category, l.xp_delta
     FROM progression_ledger l
     JOIN jobs j ON j.id = l.ref_id
     WHERE l.xp_delta > 0 AND l.role = j.role
       AND l.category IN ('job_success', 'job_warn')`,
  )
  for (const row of xpRows) {
    const metric = at(row.provider, row.model)
    if (!metric) continue
    metric.xp += Number(row.xp_delta) || 0
    if (row.category === 'job_success') metric.cleanJobs += 1
    if (row.category === 'job_warn') metric.warnJobs += 1
  }

  for (const score of modelScores()) {
    const metric = at(score.provider, score.model)
    if (!metric) continue
    const attempts = Number(score.attempts) || 0
    metric.router.attempts += attempts
    metric.router.valid += Number(score.valid) || 0
    metric.router.failures += Number(score.failures) || 0
    metric.router.contractRejects += Number(score.contractRejects) || 0
    metric.router.score += (Number(score.score) || 0) * attempts
  }
  for (const metric of out.values()) {
    const attempts = metric.router.attempts
    metric.router.score = attempts ? Number((metric.router.score / attempts).toFixed(4)) : 0
    metric.router.reliability = attempts ? Number((metric.router.valid / attempts).toFixed(4)) : 0
  }
  return out
}

function scorePart(value) {
  return Math.max(0, Math.min(1, Number(value) || 0))
}

/**
 * Reine Rangfolge ohne DB: XP, Router-Score, Verlaesslichkeit, saubere Jobs
 * und Frische. Die Gewichte stehen im API-Payload, damit die Team-Auswahl
 * nachpruefbar bleibt. Ohne Messdaten bleibt der Score 0; dann entscheidet
 * die stabile Identitaets-ID und die Rollen-Vielfalt, nicht ein Zufallsgenerator.
 */
export function rankGuild(identities) {
  const list = Array.isArray(identities) ? identities : []
  const maxXp = Math.max(1, ...list.map((entry) => Number(entry.xp) || 0))
  const maxCompleted = Math.max(1, ...list.map((entry) => Number(entry.stats?.completed) || 0))
  const freshCut = Date.now() - 14 * 24 * 60 * 60 * 1000
  const weights = { xp: 0.45, router: 0.25, reliability: 0.15, jobs: 0.1, fresh: 0.05 }
  return list.map((entry) => {
    const xpNorm = scorePart((Number(entry.xp) || 0) / maxXp)
    const routerNorm = scorePart(entry.router?.score)
    const reliability = scorePart(entry.router?.reliability)
    const jobsNorm = scorePart((Number(entry.stats?.completed) || 0) / maxCompleted)
    const last = Date.parse(entry.stats?.lastAt || '')
    const fresh = Number.isFinite(last) && last >= freshCut ? 1 : 0
    const score = Number((
      xpNorm * weights.xp +
      routerNorm * weights.router +
      reliability * weights.reliability +
      jobsNorm * weights.jobs +
      fresh * weights.fresh
    ).toFixed(4))
    const parts = []
    if (entry.xp > 0) parts.push(`XP ${entry.xp}`)
    if (entry.router?.attempts > 0) parts.push(`Router ${entry.router.valid}/${entry.router.attempts} (${Math.round(reliability * 100)}%)`)
    if (entry.stats?.completed > 0) parts.push(`${entry.stats.completed} sauber`)
    if (!parts.length) parts.push('Noch keine Messdaten · Rolle als Tie-Break')
    return {
      ...entry,
      score,
      scoreParts: { xp: Number(xpNorm.toFixed(4)), router: Number(routerNorm.toFixed(4)), reliability, jobs: Number(jobsNorm.toFixed(4)), fresh },
      reason: parts.join(' · '),
      weights,
    }
  }).sort((a, b) => b.score - a.score || b.xp - a.xp || String(a.key).localeCompare(String(b.key)))
}

export function selectGuildTeam(ranked, size = TEAM_SIZE) {
  const list = Array.isArray(ranked) ? ranked : []
  const selected = []
  const roles = new Set()
  for (const entry of list) {
    if (selected.length >= size) break
    const role = String(entry.role || '')
    if (!role || roles.has(role)) continue
    selected.push(entry)
    roles.add(role)
  }
  for (const entry of list) {
    if (selected.length >= size) break
    if (!selected.includes(entry)) selected.push(entry)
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
export function guildSnapshot() {
  ensureGuildTables()
  let progressionSynced = true
  try {
    syncProgression()
  } catch {
    progressionSynced = false
  }
  const sync = syncGuild()
  const rows = all('SELECT * FROM guild_identities WHERE active = 1 ORDER BY provider ASC, model ASC')
  const metrics = metricsForIdentities()
  const identities = rows.map((row) => {
    const metric = metrics.get(row.identity_key) || blankMetric()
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
      active: true,
      updatedAt: row.updated_at,
    }
  })
  const ranked = rankGuild(identities)
  const team = selectGuildTeam(ranked)
  const persisted = persistTeam(team)
  const teamByKey = new Map(team.map((entry) => [entry.key, entry]))
  const output = ranked.map((entry) => {
    const member = teamByKey.get(entry.key)
    return {
      ...entry,
      team: Boolean(member),
      slot: member?.slot || null,
      reason: member?.reason || entry.reason,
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
  return {
    ok: true,
    cap: GUILD_CAP,
    teamSize: TEAM_SIZE,
    identities: output,
    team: teamOutput,
    teamSignature: persisted.signature,
    pool: {
      total: output.length,
      providers: new Set(output.map((entry) => entry.provider)).size,
      xpTotal: output.reduce((sum, entry) => sum + Number(entry.xp || 0), 0),
      linesTotal,
      routerAttempts,
    },
    basis: {
      progressionSynced,
      weights: ranked[0]?.weights || { xp: 0.45, router: 0.25, reliability: 0.15, jobs: 0.1, fresh: 0.05 },
      source: 'progression_ledger + model_scores + jobs',
      generatedAt: nowIso(),
      csv: 'guild-identities.csv',
    },
    updatedAt: nowIso(),
  }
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

export function recordGuildTurn({ provider, model, role, result, followUp = '', stageText = '', jobId = null } = {}) {
  ensureGuildTables()
  const key = identityKey(provider, model)
  if (!key) return null
  let row = get('SELECT * FROM guild_identities WHERE identity_key = ? AND active = 1', key)
  if (!row) {
    // Headless-Turn vor dem ersten UI-Poll: Identitaet jetzt anlegen, statt
    // den Turn still zu verwerfen.
    syncGuild()
    row = get('SELECT * FROM guild_identities WHERE identity_key = ? AND active = 1', key)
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
  emitEvent('guild.turn', {
    id: row.id,
    key,
    provider: row.provider,
    model: row.model,
    role: row.role,
    name: row.name,
    status,
    stage,
    jobId,
  }, {
    dedupeKey: `evt:guild.turn:${digest(`${key}:${jobId || status}`)}`,
    correlationId: `guild:${row.id}`,
  })
  return { id: row.id, key, status, idle, stage }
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
export async function runGuildOutjob(idOrKey) {
  const { messages, count, identity } = guildOutjobMessages(idOrKey)
  if (count < 2) throw Object.assign(new Error('Pool ist zu klein fuer einen Outjob'), { code: 'bad_request' })
  const [{ chat }, { chooseRoute }, { badRequest }] = await Promise.all([
    import('./llm.mjs'),
    import('./model-router.mjs'),
    import('./domain/errors.mjs'),
  ])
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

// Test- und UI-Hilfe: Icon-Namen bleiben in einer Quelle, auch wenn die
// konkreten Pfade nur die UI kennt.
export function guildIconNames() {
  return [...GUILD_ICON_NAMES]
}


export { LEVEL_THRESHOLDS_BASE }
