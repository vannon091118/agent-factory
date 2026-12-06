// Atomare Patch-Schnittstelle fuer den Operator.
//
// Ein Patch ist eine JSON-Datenbeschreibung, kein Node-Skript. Das ist keine
// Geschmacksfrage: die Schnittstelle haengt an der HTTP-API des Daemons. Wuerde
// sie `node patches/Patch-00N.mjs` ausfuehren, waere sie eine Remote-Code-
// Ausfuehrung mit Schleife drumherum.
//
// Garantien, ehrlich benannt:
//   1. Geplant wird vollstaendig, bevor geschrieben wird. Ein Konflikt in
//      Datei 3 verhindert jeden Schreibzugriff auf Datei 1.
//   2. Jede geschriebene Datei entsteht per Temp-Datei + Rename, also nie halb.
//   3. Schlaegt ein Schreibvorgang fehl, werden alle bereits geschriebenen
//      Dateien aus dem Backup zurueckgeholt und gegen den Vor-Hash geprueft.
//   4. Ein Journal unter `.factory-patch/` haelt Vor-/Nach-Hash und Backup.
//      Ein spaeterer Rollback ist damit moeglich, auch nach einem Neustart.
//
// Was hier NICHT garantiert wird: Stromausfall mitten im Rename. Der
// Prozess-Crash ist abgedeckt, der Stromausfall nicht. Wer das anders darstellt,
// verkauft eine Luege.
import { createHash, randomBytes } from 'node:crypto'
import {
  closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmSync, statSync, unlinkSync, writeFileSync, writeSync,
} from 'node:fs'
import path from 'node:path'

export const JOURNAL_DIR = '.factory-patch'
export const PATCH_DIR = path.join('factory', 'patches')

const MAX_FILE_BYTES = 4 * 1024 * 1024
const MAX_FILES = 50
const MAX_EDITS = 60
const LOCK_STALE_MS = 5 * 60 * 1000
const BLOCKED_SEGMENTS = new Set(['.git', 'node_modules'])
const BLOCKED_PREFIXES = ['factory/data', 'factory/secrets', 'factory/state', JOURNAL_DIR]
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i
const IS_WIN = process.platform === 'win32'

const fail = (code, message, detail) => Object.assign(new Error(message), { code, detail })

export const sha256 = (value) => createHash('sha256').update(value).digest('hex')

// Windows vergleicht Pfade case-insensitiv. Eine Sperrliste, die das nicht tut,
// ist auf genau der Zielplattform ein loechriges Sieb.
const fold = (value) => (IS_WIN ? String(value).toLowerCase() : String(value))

function within(base, abs) {
  // Gleichheit ist innerhalb: ein noch nicht existierendes Ziel wird gegen den
  // tiefsten existierenden Vorfahren geprueft, und das kann der Root selbst sein.
  const rel = path.relative(fold(base), fold(abs))
  return !rel.startsWith('..') && !path.isAbsolute(rel)
}

// Der Root wird einmal real aufgeloest. Ein Symlink als Root ist damit kein
// Freifahrtschein fuer alles, was dahinter liegt.
export function canonicalRoot(root) {
  const abs = path.resolve(String(root || '.'))
  let stat
  try {
    stat = statSync(abs)
  } catch {
    throw fail('patch_invalid', 'Patch-Root nicht erreichbar')
  }
  if (!stat.isDirectory()) throw fail('patch_invalid', 'Patch-Root ist kein Verzeichnis')
  try {
    return realpathSync(abs)
  } catch {
    throw fail('patch_invalid', 'Patch-Root nicht erreichbar')
  }
}

// Pfade in Bundles sind relativ und POSIX-notiert. Alles andere ist ein Fehler,
// keine Normalisierung: ein `..` ist ein Hinweis auf einen kaputten Patch, den
// man nicht stillschweigend geradebiegen sollte.
export function safeRelativePath(value) {
  const raw = String(value ?? '').replace(/\\/g, '/')
  if (!raw || raw !== raw.trim()) throw fail('patch_invalid', `Pfad ungueltig: ${JSON.stringify(value)}`)
  if (raw.startsWith('/') || /^[A-Za-z]:/.test(raw)) {
    throw fail('path_blocked', `Absoluter Pfad nicht erlaubt: ${raw}`)
  }
  const parts = raw.split('/')
  if (parts.some((part) => part === '' || part === '.' || part === '..')) {
    throw fail('path_blocked', `Pfadsegmente nicht erlaubt: ${raw}`)
  }
  for (const part of parts) {
    const lower = part.toLowerCase()
    if (BLOCKED_SEGMENTS.has(lower)) throw fail('path_blocked', `Geschuetztes Pfadsegment: ${raw}`)
    // NTFS-ADS, reservierte Geraetenamen und Segmente mit Punkt/Leerzeichen am
    // Ende sind auf Windows ein anderer Pfad als er aussieht.
    if (part.includes(':')) throw fail('path_blocked', `Doppelpunkt im Pfadsegment: ${raw}`)
    if (WINDOWS_RESERVED.test(part)) throw fail('path_blocked', `Reservierter Geraetename: ${raw}`)
    if (/[. ]$/.test(part)) throw fail('path_blocked', `Segment endet mit Punkt oder Leerzeichen: ${raw}`)
    // Secrets und Historie sind kein Patchziel. Auch `.env.example` nicht: ein
    // Patcher hat keine Meinung zu Schluesseldateien. Case-insensitiv, weil
    // Windows `.ENV` genauso oeffnet.
    if (lower === '.env' || lower.startsWith('.env.')) {
      throw fail('path_blocked', `Env-Datei nicht erlaubt: ${raw}`)
    }
  }
  const rel = parts.join('/')
  const folded = rel.toLowerCase()
  if (BLOCKED_PREFIXES.some((prefix) => folded === prefix || folded.startsWith(`${prefix}/`))) {
    throw fail('path_blocked', `Geschuetzter Pfad: ${raw}`)
  }
  return rel
}

// String-Pruefung allein ist keine Grenze: ein Symlink im Root zeigt sonst
// munter nach draussen. Deshalb wird der tiefste existierende Vorfahre (und das
// Ziel selbst, falls vorhanden) real aufgeloest und erneut geprueft.
export function resolveInside(root, rel) {
  const base = canonicalRoot(root)
  const abs = path.resolve(base, ...rel.split('/'))
  if (!within(base, abs)) throw fail('path_blocked', `Pfad verlaesst den Root: ${rel}`)
  let probe = abs
  while (!existsSync(probe)) {
    const parent = path.dirname(probe)
    if (parent === probe) break
    probe = parent
  }
  let real
  try {
    real = realpathSync(probe)
  } catch {
    throw fail('path_blocked', `Pfad nicht aufloesbar: ${rel}`)
  }
  if (!within(base, real)) throw fail('path_blocked', `Symlink verlaesst den Root: ${rel}`)
  if (existsSync(abs)) {
    let target
    try {
      target = realpathSync(abs)
    } catch {
      throw fail('path_blocked', `Ziel nicht aufloesbar: ${rel}`)
    }
    if (!within(base, target)) throw fail('path_blocked', `Symlink verlaesst den Root: ${rel}`)
    // Auch ein Link, der im Root bleibt, darf nicht auf einen Sperrpfad zeigen.
    safeRelativePath(path.relative(base, target).split(path.sep).join('/'))
  }
  return abs
}

// Windows-Checkouts tragen CRLF. Anker in Bundles sind LF-notiert, sonst waere
// dieselbe Datei auf zwei Rechnern ein anderer String. Gemischte Zeilenenden
// werden abgelehnt statt still umgeschrieben: das waere ein Diff, den niemand
// bestellt hat.
function lineEnding(text, rel) {
  const crlf = text.includes('\r\n')
  const lf = text.replace(/\r\n/g, '').includes('\n')
  if (crlf && lf) throw fail('patch_conflict', `${rel}: gemischte Zeilenenden`)
  return crlf ? '\r\n' : '\n'
}

function normalizeEol(text, eol) {
  return eol === '\r\n' ? text.replace(/\r\n/g, '\n') : text
}

function restoreEol(text, eol) {
  return eol === '\r\n' ? text.replace(/\n/g, '\r\n') : text
}

function countOccurrences(haystack, needle) {
  if (!needle) return 0
  let count = 0
  let at = haystack.indexOf(needle)
  while (at !== -1) {
    count += 1
    at = haystack.indexOf(needle, at + needle.length)
  }
  return count
}

export function validateBundle(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw fail('patch_invalid', 'Bundle ist kein Objekt')
  }
  const id = String(raw.id || '').trim()
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(id)) {
    throw fail('patch_invalid', `Bundle-ID ungueltig: ${JSON.stringify(raw.id)}`)
  }
  const files = raw.files
  if (!Array.isArray(files) || files.length === 0 || files.length > MAX_FILES) {
    throw fail('patch_invalid', `Bundle ${id}: files muss 1..${MAX_FILES} Eintraege haben`)
  }
  const seen = new Set()
  const normalized = files.map((file) => {
    if (!file || typeof file !== 'object' || Array.isArray(file)) {
      throw fail('patch_invalid', `Bundle ${id}: Dateieintrag ist kein Objekt`)
    }
    const rel = safeRelativePath(file.path)
    if (seen.has(rel)) throw fail('patch_invalid', `Bundle ${id}: Datei doppelt (${rel})`)
    seen.add(rel)
    const out = { path: rel }
    if (file.sha256 !== undefined && file.sha256 !== null) {
      const hash = String(file.sha256).toLowerCase()
      if (!/^[0-9a-f]{64}$/.test(hash)) throw fail('patch_invalid', `${rel}: sha256 ungueltig`)
      out.sha256 = hash
    }
    if (file.create !== undefined) {
      if (typeof file.create !== 'string') throw fail('patch_invalid', `${rel}: create muss Text sein`)
      if (file.edits !== undefined) throw fail('patch_invalid', `${rel}: create und edits schliessen sich aus`)
      if (out.sha256) throw fail('patch_invalid', `${rel}: sha256 gilt nur fuer edits, nicht fuer create`)
      out.create = file.create
      return out
    }
    if (!Array.isArray(file.edits) || file.edits.length === 0 || file.edits.length > MAX_EDITS) {
      throw fail('patch_invalid', `${rel}: edits muss 1..${MAX_EDITS} Eintraege haben`)
    }
    out.edits = file.edits.map((edit) => {
      if (!edit || typeof edit !== 'object') throw fail('patch_invalid', `${rel}: Edit ist kein Objekt`)
      if (typeof edit.find !== 'string' || !edit.find) throw fail('patch_invalid', `${rel}: find fehlt`)
      if (typeof edit.replace !== 'string') throw fail('patch_invalid', `${rel}: replace fehlt`)
      const count = edit.count === undefined ? 1 : Number(edit.count)
      if (!Number.isInteger(count) || count < 1 || count > 1000) {
        throw fail('patch_invalid', `${rel}: count ungueltig`)
      }
      return { find: edit.find, replace: edit.replace, count }
    })
    return out
  })
  return {
    id,
    title: String(raw.title || id).slice(0, 200),
    reason: typeof raw.reason === 'string' ? raw.reason : '',
    deviations: Array.isArray(raw.deviations) ? raw.deviations.map(String) : [],
    files: normalized,
  }
}

export function loadBundles(dir) {
  const base = path.resolve(dir)
  if (!existsSync(base) || !statSync(base).isDirectory()) {
    // Kein absoluter Pfad in der Meldung: die API gibt sie an den Browser aus.
    throw fail('patch_invalid', 'Patch-Verzeichnis fehlt')
  }
  return readdirSync(base)
    .filter((name) => /^[a-z0-9][a-z0-9._-]*\.json$/i.test(name))
    .sort()
    .map((name) => {
      const file = path.join(base, name)
      let raw
      try {
        raw = JSON.parse(readFileSync(file, 'utf8'))
      } catch (error) {
        throw fail('patch_invalid', `${name}: JSON ungueltig (${error.message})`)
      }
      return { ...validateBundle(raw), file }
    })
}

function planCreate(base, spec, overlay = null) {
  const abs = resolveInside(base, spec.path)
  const out = {
    path: spec.path,
    state: 'blocked',
    reason: '',
    beforeSha256: null,
    afterSha256: sha256(spec.create),
    bytesBefore: 0,
    bytesAfter: Buffer.byteLength(spec.create, 'utf8'),
  }
  const overlaid = overlay?.get(spec.path)
  if (overlaid !== undefined) {
    const existing = Buffer.from(overlaid, 'utf8')
    out.beforeSha256 = sha256(existing)
    out.bytesBefore = existing.length
    if (overlaid === spec.create) {
      out.state = 'already'
      out.afterSha256 = out.beforeSha256
      return out
    }
    out.reason = 'datei_existiert_abweichend'
    return out
  }
  if (!existsSync(abs)) {
    out.state = 'apply'
    return out
  }
  let stat
  try {
    stat = statSync(abs)
  } catch {
    out.reason = 'nicht_lesbar'
    return out
  }
  if (!stat.isFile()) {
    out.reason = 'kein_datei'
    return out
  }
  if (stat.size > MAX_FILE_BYTES) {
    out.reason = 'zu_gross'
    return out
  }
  const buffer = readFileSync(abs)
  out.beforeSha256 = sha256(buffer)
  out.bytesBefore = buffer.length
  if (buffer.toString('utf8') === spec.create) {
    out.state = 'already'
    out.afterSha256 = out.beforeSha256
    return out
  }
  out.reason = 'datei_existiert_abweichend'
  return out
}

function planEdits(base, spec, overlay = null) {
  const abs = resolveInside(base, spec.path)
  const out = {
    path: spec.path,
    state: 'blocked',
    reason: '',
    beforeSha256: null,
    afterSha256: null,
    bytesBefore: 0,
    bytesAfter: 0,
  }
  const overlaid = overlay?.get(spec.path)
  let buffer = null
  if (overlaid !== undefined) {
    // Sequenz-Planung: der simulierte Stand ersetzt die Datei auf der Platte.
    buffer = Buffer.from(overlaid, 'utf8')
  } else {
    if (!existsSync(abs)) {
      out.reason = 'datei_fehlt'
      return out
    }
    let stat
    try {
      stat = statSync(abs)
    } catch {
      out.reason = 'nicht_lesbar'
      return out
    }
    if (!stat.isFile()) {
      out.reason = 'kein_datei'
      return out
    }
    if (stat.size > MAX_FILE_BYTES) {
      out.reason = 'zu_gross'
      return out
    }
    buffer = readFileSync(abs)
  }
  out.beforeSha256 = sha256(buffer)
  out.bytesBefore = buffer.length
  const text = buffer.toString('utf8')
  if (Buffer.byteLength(text, 'utf8') !== buffer.length) {
    out.reason = 'kein_utf8'
    return out
  }
  const eol = lineEnding(text, spec.path)
  let content = normalizeEol(text, eol)
  let applied = 0
  for (const edit of spec.edits) {
    // Der Post-Text ist der Beweis, nicht der Anker: bei Einfuegungen bleibt
    // der Anker stehen. Wer nur auf `find` schaut, fuegt beim zweiten Lauf
    // denselben Block noch einmal ein.
    if (edit.replace && content.includes(edit.replace)) {
      applied += 1
      continue
    }
    const hits = countOccurrences(content, edit.find)
    if (hits === 0) {
      out.reason = 'anker_fehlt'
      return out
    }
    if (hits !== edit.count) {
      out.reason = `anker_${hits}x_statt_${edit.count}x`
      return out
    }
    content = content.split(edit.find).join(edit.replace)
  }
  if (applied === spec.edits.length) {
    out.state = 'already'
    out.afterSha256 = out.beforeSha256
    out.bytesAfter = out.bytesBefore
    return out
  }
  if (applied > 0) {
    out.reason = 'teilweise_angewendet'
    return out
  }
  if (content === text) {
    // Defensiv: keine Aenderung ist kein Schreibauftrag.
    out.state = 'already'
    out.afterSha256 = out.beforeSha256
    out.bytesAfter = out.bytesBefore
    return out
  }
  // Der Vor-Hash ist zeilenenden-neutral: Anker werden LF-notiert verglichen,
  // also muss auch die Vorbedingung den LF-Stand hashen. Sonst kann ein Bundle
  // je nach Checkout (CRLF/LF) nie auf beiden Seiten zugleich passen.
  const canonicalBefore = sha256(Buffer.from(normalizeEol(text, eol), 'utf8'))
  if (spec.sha256 && spec.sha256 !== canonicalBefore) {
    out.reason = 'stand_abweichend'
    return out
  }
  const next = Buffer.from(restoreEol(content, eol), 'utf8')
  if (next.length > MAX_FILE_BYTES) {
    out.reason = 'zu_gross'
    return out
  }
  out.state = 'apply'
  out.afterSha256 = sha256(next)
  out.bytesAfter = next.length
  return out
}

export function planBundle(root, bundleInput, options = {}) {
  const bundle = validateBundle(bundleInput)
  const base = canonicalRoot(root)
  const overlay = options.overlay instanceof Map ? options.overlay : null
  const files = bundle.files.map((spec) =>
    spec.create !== undefined ? planCreate(base, spec, overlay) : planEdits(base, spec, overlay))
  const blocked = files.filter((file) => file.state === 'blocked')
  const status = blocked.length
    ? 'conflict'
    : files.every((file) => file.state === 'already') ? 'applied' : 'clean'
  const fingerprint = sha256(JSON.stringify({
    id: bundle.id,
    files: files.map((file) => [file.path, file.state, file.beforeSha256, file.afterSha256]),
  }))
  return {
    id: bundle.id,
    title: bundle.title,
    status,
    fingerprint,
    files,
    blocked: blocked.map(({ path: blockedPath, reason }) => ({ path: blockedPath, reason })),
  }
}

// Plan fuer eine Patch-Reihe: Bundle N+1 wird gegen den in Erinnerung
// simulierten Stand nach N geprueft. Ohne das meldet `plan --all` bei
// aufeinander aufbauenden Vor-Hashes faelschlich Konflikte.
export function planSeries(root, bundles) {
  const base = canonicalRoot(root)
  const overlay = new Map()
  const plans = []
  for (const input of bundles) {
    // Validieren, bevor simuliert wird: die Rohform hat noch kein normiertes
    // `count`, und applyEditsToText wuerde daran scheitern.
    const bundle = validateBundle(input)
    const plan = planBundle(base, bundle, { overlay })
    plans.push(plan)
    if (plan.status !== 'clean') continue
    for (const file of plan.files) {
      if (file.state !== 'apply') continue
      const spec = bundle.files.find((entry) => entry.path === file.path)
      if (!spec) continue
      if (spec.create !== undefined) {
        overlay.set(file.path, spec.create)
        continue
      }
      const previous = overlay.has(file.path)
        ? overlay.get(file.path)
        : readFileSync(resolveInside(base, file.path), 'utf8')
      overlay.set(file.path, applyEditsToText(previous, spec))
    }
  }
  return { sequential: true, plans }
}

function applyEditsToText(text, spec) {
  const eol = lineEnding(text, spec.path)
  let content = normalizeEol(text, eol)
  for (const edit of spec.edits) {
    if (countOccurrences(content, edit.find) !== edit.count) {
      throw fail('patch_conflict', `${spec.path}: Anker hat sich zwischen Plan und Apply geaendert`)
    }
    content = content.split(edit.find).join(edit.replace)
  }
  return restoreEol(content, eol)
}

export function writeFileAtomic(abs, content) {
  const dir = path.dirname(abs)
  const tmp = path.join(dir, `.factory-patch-tmp-${process.pid}-${randomBytes(4).toString('hex')}`)
  try {
    writeFileSync(tmp, content)
    renameSync(tmp, abs)
  } catch (error) {
    try { unlinkSync(tmp) } catch {}
    throw error
  }
}

function pidAlive(pid) {
  const n = Number(pid)
  if (!Number.isInteger(n) || n <= 0) return false
  try {
    process.kill(n, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

function acquireLock(journalDir, bundleId, now = Date.now()) {
  const file = path.join(journalDir, 'lock')
  const payload = JSON.stringify({ pid: process.pid, bundle: bundleId, at: new Date(now).toISOString() })
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const fd = openSync(file, 'wx')
      try {
        writeSync(fd, payload)
      } finally {
        closeSync(fd)
      }
      return { file }
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      let stale = false
      try {
        const held = JSON.parse(readFileSync(file, 'utf8'))
        const age = now - new Date(held.at).getTime()
        stale = !Number.isFinite(age) || age > LOCK_STALE_MS || !pidAlive(held.pid)
      } catch {
        stale = true
      }
      if (!stale) throw fail('patch_locked', 'Patch-Lock aktiv')
      try { unlinkSync(file) } catch {}
    }
  }
  throw fail('patch_locked', 'Patch-Lock konnte nicht uebernommen werden')
}

function releaseLock(lock) {
  try { unlinkSync(lock.file) } catch {}
}

export function applyBundle(root, bundleInput, opts = {}) {
  const bundle = validateBundle(bundleInput)
  const base = canonicalRoot(root)
  const plan = planBundle(base, bundle)
  if (plan.status === 'conflict') {
    throw fail(
      'patch_conflict',
      `Patch ${bundle.id} passt nicht: ${plan.blocked.map((entry) => `${entry.path}: ${entry.reason}`).join(', ')}`,
      plan,
    )
  }
  if (plan.status === 'applied') {
    return { ...plan, status: 'already', written: [], journal: null }
  }
  const expected = opts.expectFingerprint ? String(opts.expectFingerprint) : ''
  if (expected && expected !== plan.fingerprint) {
    throw fail('stale_plan', 'Plan-Fingerabdruck passt nicht zum aktuellen Stand', {
      expected,
      current: plan.fingerprint,
    })
  }

  const now = Number(opts.now || Date.now())
  const stamp = new Date(now).toISOString().replace(/[:.]/g, '-')
  const journalDir = path.join(base, JOURNAL_DIR)
  mkdirSync(journalDir, { recursive: true })
  // Lock zuerst: ein abgelehnter Lauf darf kein leeres Journal-Verzeichnis
  // hinterlassen, das wie ein halber Apply aussieht.
  const lock = acquireLock(journalDir, bundle.id, now)
  let runDir = null
  let journalFile = null
  const journal = {
    id: bundle.id,
    at: new Date(now).toISOString(),
    state: 'applying',
    files: [],
  }
  const written = []
  try {
    runDir = path.join(journalDir, `${bundle.id}-${stamp}`)
    mkdirSync(path.join(runDir, 'files'), { recursive: true })
    journalFile = path.join(runDir, 'journal.json')
    const planned = plan.files.filter((file) => file.state === 'apply')
    const staged = planned.map((file, index) => {
      const spec = bundle.files.find((entry) => entry.path === file.path)
      if (!spec) throw fail('patch_invalid', `${file.path}: Spezifikation fehlt`)
      const abs = resolveInside(base, file.path)
      const current = spec.create !== undefined ? null : readFileSync(abs)
      if (current && sha256(current) !== file.beforeSha256) {
        throw fail('patch_conflict', `${file.path}: Datei hat sich zwischen Plan und Apply geaendert`)
      }
      const content = spec.create !== undefined
        ? spec.create
        : applyEditsToText(current.toString('utf8'), spec)
      const backupName = `${String(index).padStart(3, '0')}-${path.basename(file.path)}.bak`
      const backup = current ? path.join(runDir, 'files', backupName) : null
      if (current) copyFileSync(abs, backup)
      return { file, abs, content, backup }
    })

    for (const entry of staged) {
      journal.files.push({
        path: entry.file.path,
        beforeSha256: entry.file.beforeSha256,
        afterSha256: entry.file.afterSha256,
        backup: entry.backup ? path.relative(runDir, entry.backup).split(path.sep).join('/') : null,
        wrote: false,
      })
    }
    writeFileSync(journalFile, JSON.stringify(journal, null, 2))

    const write = typeof opts.write === 'function' ? opts.write : writeFileAtomic
    for (const [index, entry] of staged.entries()) {
      // Zwischen Staging und Schreiben liegt Zeit. Genau dort lag die Luecke:
      // eine fremd geaenderte Datei wurde still ueberschrieben. Vor jedem
      // Rename wird der Vor-Hash erneut gelesen und der Symlink-Status erneut
      // geprueft.
      resolveInside(base, entry.file.path)
      if (entry.file.beforeSha256) {
        let actual = null
        try {
          actual = sha256(readFileSync(resolveInside(base, entry.file.path)))
        } catch {
          actual = null
        }
        if (actual !== entry.file.beforeSha256) {
          throw fail('patch_conflict', `${entry.file.path}: Datei wurde waehrend des Apply geaendert`)
        }
      } else if (existsSync(entry.abs)) {
        throw fail('patch_conflict', `${entry.file.path}: Datei ist waehrend des Apply entstanden`)
      }
      // Vor dem Rename im Journal vermerken: ein SIGKILL dazwischen darf
      // nicht als "nicht geschrieben" gelten. Die Wiederherstellung aus dem
      // Backup ist idempotent, auch wenn das Rename nie stattfand.
      journal.files[index].wrote = true
      journal.files[index].writingAt = new Date().toISOString()
      writeFileSync(journalFile, JSON.stringify(journal, null, 2))
      write(entry.abs, entry.content)
      journal.files[index].writtenAt = new Date().toISOString()
      writeFileSync(journalFile, JSON.stringify(journal, null, 2))
      written.push(entry.file.path)
      if (typeof opts.afterWrite === 'function') {
        opts.afterWrite({ path: entry.file.path, index, root: base })
      }
    }

    for (const entry of staged) {
      const actual = sha256(readFileSync(entry.abs))
      if (actual !== entry.file.afterSha256) {
        throw fail('patch_conflict', `${entry.file.path}: Nach-Hash weicht ab`)
      }
    }

    journal.state = 'applied'
    journal.finishedAt = new Date().toISOString()
    writeFileSync(journalFile, JSON.stringify(journal, null, 2))
    // Der zurueckgegebene Plan beschreibt den Zustand NACH dem Apply. Sonst
    // liest ein Client `state: apply` aus einer erfolgreichen Antwort.
    for (const entry of staged) {
      const file = plan.files.find((candidate) => candidate.path === entry.file.path)
      if (file) file.state = 'applied'
    }
    return { ...plan, status: 'applied', written, journal: journalFile }
  } catch (error) {
    const rollback = runDir ? rollbackFromRun(base, runDir, journal) : { restored: [], errors: [] }
    journal.state = 'rolled_back'
    journal.error = error.message
    journal.rolledBack = rollback.restored
    journal.rollbackErrors = rollback.errors
    if (journalFile) {
      try { writeFileSync(journalFile, JSON.stringify(journal, null, 2)) } catch {}
    }
    if (error.code) throw error
    throw fail('patch_failed', `Patch ${bundle.id} fehlgeschlagen: ${error.message}`, {
      rolledBack: rollback.restored,
      errors: rollback.errors,
    })
  } finally {
    releaseLock(lock)
  }
}

function rollbackFromRun(base, runDir, journal) {
  const restored = []
  const errors = []
  for (const entry of journal.files) {
    if (!entry.wrote) continue
    try {
      const target = resolveInside(base, entry.path)
      if (entry.backup) {
        const backup = path.join(runDir, ...entry.backup.split('/'))
        if (!existsSync(backup)) throw new Error('backup fehlt')
        const buffer = readFileSync(backup)
        if (entry.beforeSha256 && sha256(buffer) !== entry.beforeSha256) {
          throw new Error('backup-hash weicht ab')
        }
        writeFileAtomic(target, buffer)
        if (entry.beforeSha256 && sha256(readFileSync(target)) !== entry.beforeSha256) {
          throw new Error('wiederhergestellte datei weicht ab')
        }
      } else if (existsSync(target)) {
        // Neu angelegte Datei: Rollback heisst entfernen.
        unlinkSync(target)
      }
      restored.push(entry.path)
    } catch (error) {
      errors.push(`${entry.path}: ${error.message}`)
    }
  }
  return { restored, errors }
}

export function verifyBundle(root, bundleInput) {
  const bundle = validateBundle(bundleInput)
  const base = canonicalRoot(root)
  const files = bundle.files.map((spec) => {
    const abs = resolveInside(base, spec.path)
    if (!existsSync(abs)) return { path: spec.path, ok: false, reason: 'datei_fehlt' }
    const text = readFileSync(abs, 'utf8')
    if (spec.create !== undefined) {
      const ok = text === spec.create || text === restoreEol(spec.create, lineEnding(text, spec.path))
      return { path: spec.path, ok, reason: ok ? '' : 'inhalt_abweichend' }
    }
    const normalized = normalizeEol(text, lineEnding(text, spec.path))
    const clean = spec.edits.every((edit) =>
      edit.replace ? normalized.includes(edit.replace) : countOccurrences(normalized, edit.find) === 0)
    return { path: spec.path, ok: clean, reason: clean ? '' : 'nicht_angewendet' }
  })
  return { id: bundle.id, ok: files.every((file) => file.ok), files }
}

export function configuredPatchRoot(env = process.env) {
  const raw = String(env.FACTORY_PATCH_ROOT || '').trim()
  if (!raw) return { configured: false, root: null, reasonCode: 'keine_konfiguration' }
  const root = path.resolve(raw)
  try {
    if (!statSync(root).isDirectory()) return { configured: true, root, reasonCode: 'nicht_verzeichnis' }
    const real = realpathSync(root)
    if (real === path.parse(real).root) return { configured: true, root, reasonCode: 'dateisystemwurzel' }
    return { configured: true, root: real, reasonCode: '' }
  } catch {
    return { configured: true, root, reasonCode: 'nicht_erreichbar' }
  }
}

export function listJournals(root) {
  const dir = path.join(canonicalRoot(root), JOURNAL_DIR)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => {
      try {
        return statSync(path.join(dir, name)).isDirectory()
      } catch {
        return false
      }
    })
    .sort()
    .reverse()
    .map((name) => {
      const file = path.join(dir, name, 'journal.json')
      let state = 'unbekannt'
      let at = null
      try {
        const parsed = JSON.parse(readFileSync(file, 'utf8'))
        state = String(parsed.state || state)
        at = parsed.at || null
      } catch {}
      return { id: name, file, state, at }
    })
}

export function rollbackJournal(root, journalFile) {
  const base = canonicalRoot(root)
  const file = path.resolve(journalFile)
  if (!within(base, file)) throw fail('path_blocked', 'Journal liegt ausserhalb des Patch-Roots')
  if (!existsSync(file)) throw fail('patch_invalid', 'Journal fehlt')
  let journal
  try {
    journal = JSON.parse(readFileSync(file, 'utf8'))
  } catch (error) {
    throw fail('patch_invalid', `Journal unlesbar: ${error.message}`)
  }
  const runDir = path.dirname(file)
  const result = rollbackFromRun(base, runDir, journal)
  journal.state = 'rolled_back'
  journal.rolledBack = result.restored
  journal.rollbackErrors = result.errors
  journal.rolledBackAt = new Date().toISOString()
  writeFileSync(file, JSON.stringify(journal, null, 2))
  if (result.errors.length) {
    throw fail('patch_failed', `Rollback unvollstaendig: ${result.errors.join('; ')}`, result)
  }
  return { id: journal.id, restored: result.restored, journal: file }
}

export function removeJournalDir(root) {
  const dir = path.join(path.resolve(root), JOURNAL_DIR)
  rmSync(dir, { recursive: true, force: true })
}
