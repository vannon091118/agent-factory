// Identitaeten: CSV-Seed, Ton, Status-Dialog, Idle-Satz, Buehnen-Text, Cap und
// Kompression. Eigene Temp-DB, kein Netz, kein Provider.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const dir = mkdtempSync(path.join(tmpdir(), 'factory-identities-'))
process.env.FACTORY_DATA_DIR = dir
process.env.FACTORY_DB = path.join(dir, 'identities.db')

const {
  POOL_CAP, applyIdentityOutjob, compressPool, composeIdle, composeStage, composeStatus,
  identityFor, identityPool, identitiesList, parseIdentityOutjobResponse, readIdentityCsv,
  recordLine, recordTurnIdentity, seedIdentities, updateIdentity,
} = await import('../lib/identities.mjs')
const { closeDb } = await import('../lib/db.mjs')

const results = []
const check = (name, faults, detail = '') => results.push({ name, ok: faults.length === 0, faults, detail })
const has = (text, needle) => String(text || '').includes(needle)

// 1. Seed aus der Cast-Quelle, CSV als Spiegel ------------------------------
const csv = readIdentityCsv()
check('seed.csv_rows', csv.length === 17 ? [] : [`csv=${csv.length}`], `${csv.length} Zeilen`)

const seeded = seedIdentities()
const shinon = seeded.find((entry) => entry.role === 'orchestrator')
check('seed.shinon', shinon && shinon.name === 'Shinon' && shinon.tone === 'trocken'
  ? [] : [`shinon=${JSON.stringify(shinon)}`], shinon ? `${shinon.name}/${shinon.tone}` : 'fehlt')
check('seed.all_named', seeded.every((entry) => entry.name && entry.tone)
  ? [] : seeded.filter((entry) => !entry.name || !entry.tone).map((entry) => entry.role))

// 2. Ton formt den Dialog, die Daten bleiben ------------------------------
const dry = composeStatus({ name: 'Shinon', tone: 'trocken', result: 'die Tests sind gruen', followUp: 'den Push freigeben' })
const warm = composeStatus({ name: 'Lhytaria', tone: 'bestimmt', result: 'die Tests sind gruen', followUp: 'den Push freigeben' })
check('status.content', has(dry, 'Shinon') && has(dry, 'die Tests sind gruen') && has(dry, 'den Push freigeben') ? [] : [dry])
check('status.tone_differs', dry !== warm ? [] : ['beide Toene liefern denselben Satz'])
const noFollow = composeStatus({ name: 'Jenova', tone: 'trocken', result: 'der Pool ist leer' })
check('status.no_followup', has(noFollow, 'Jenova') && has(noFollow, 'der Pool ist leer') ? [] : [noFollow])

// 3. Idle-Satz und Buehnen-Text --------------------------------------------
const idle = composeIdle({ name: 'Sora', tone: 'neugierig' })
check('idle.generic', idle.length > 20 && !has(idle, 'Job') ? [] : [idle])
const stage = composeStage({ name: 'Hana', tone: 'ruhig', summary: 'der Beleg ist geprueft' })
check('stage.compose', has(stage, 'Hana') && has(stage, 'der Beleg ist geprueft') ? [] : [stage])

// 4. Ein Turn schreibt Status, Idle und Buehne -----------------------------
const turn = recordTurnIdentity({
  role: 'editor',
  result: 'die Tests sind gruen',
  followUp: 'den Push freigeben',
  stageText: 'Lhytaria legt den Meissel an und tritt zurueck.',
  jobId: 'job-test-1',
})
check('turn.composed', turn && has(turn.status, 'Lhytaria') && has(turn.status, 'die Tests sind gruen') ? [] : [JSON.stringify(turn)])
check('turn.stage_from_contract', turn?.stage === 'Lhytaria legt den Meissel an und tritt zurueck.' ? [] : [turn?.stage])
const editorPool = identityPool('editor')
check('turn.pool_has_three', ['status', 'idle', 'stage'].every((kind) => editorPool.some((line) => line.kind === kind))
  ? [] : editorPool.map((line) => line.kind))

// 5. Wiederholung ist idempotent ------------------------------------------
recordTurnIdentity({
  role: 'editor',
  result: 'die Tests sind gruen',
  followUp: 'den Push freigeben',
  stageText: 'Lhytaria legt den Meissel an und tritt zurueck.',
  jobId: 'job-test-2',
})
const afterRepeat = identityPool('editor').length
check('turn.dedupe', afterRepeat === editorPool.length ? [] : [`vorher=${editorPool.length} nachher=${afterRepeat}`])

// 6. Cap 100 und deterministische Kompression ------------------------------
for (let i = 0; i < 130; i += 1) {
  recordLine({ role: 'editor', kind: 'stage', text: `Lhytaria testet die Variante ${i} mit einem eigenen Satz.`, tone: 'bestimmt' })
}
const beforeCompress = identityPool('editor').length
check('pool.cap', beforeCompress <= POOL_CAP ? [] : [`pool=${beforeCompress}`], `${beforeCompress} Zeilen`)
const compressed = compressPool('editor')
check('pool.compress_report', compressed.roles[0]?.role === 'editor' && compressed.totalRemoved >= 0
  ? [] : [JSON.stringify(compressed)])
check('pool.after_compress', identityPool('editor').length <= POOL_CAP ? [] : ['ueber Cap'])

// 7. CSV-Export ------------------------------------------------------------
const exportFile = path.join(dir, 'agent-identities.csv')
check('csv.export_exists', existsSync(exportFile) ? [] : [exportFile])
const exported = existsSync(exportFile) ? readFileSync(exportFile, 'utf8') : ''
check('csv.export_content', has(exported, 'Shinon') && has(exported, 'orchestrator') ? [] : [exported.slice(0, 80)])
check('csv.header', exported.startsWith('role,name,tone,idle_line,stage_text') ? [] : [exported.slice(0, 40)])

// 8. Outjob-Parsing und Anwendung -----------------------------------------
const parsed = parseIdentityOutjobResponse('```json\n{"lines":[{"kind":"status","text":"Hey, ich bin Lhytaria."},{"kind":"idle","text":"Die Bank ist frei."},{"kind":"stage","text":"Lhytaria tritt vor."}]}\n```')
check('outjob.parse', parsed.length === 3 && parsed[0].kind === 'status' ? [] : [JSON.stringify(parsed)])
let parseFailed = false
try { parseIdentityOutjobResponse('kein json') } catch { parseFailed = true }
check('outjob.parse_rejects', parseFailed ? [] : ['kaputtes JSON akzeptiert'])
const applied = applyIdentityOutjob('editor', '{"lines":[{"kind":"status","text":"Hey, ich bin Lhytaria."},{"kind":"idle","text":"Die Bank ist frei."},{"kind":"stage","text":"Lhytaria tritt vor."}]}')
check('outjob.apply', applied.lines === 3 && identityPool('editor').length === 3 ? [] : [JSON.stringify(applied)])

// 9. Cast-Felder sind gesperrt, Prosa bleibt editierbar --------------------
let lockedTone = false
try { updateIdentity('editor', { tone: 'knapp' }) } catch (error) { lockedTone = error.code === 'cast_locked' }
check('identity.cast_locked_tone', lockedTone ? [] : ['Ton liess sich ueberschreiben'])
let lockedName = false
try { updateIdentity('orchestrator', { name: 'Kuro' }) } catch (error) { lockedName = error.code === 'cast_locked' }
check('identity.cast_locked_name', lockedName ? [] : ['Name liess sich ueberschreiben'])
const updated = updateIdentity('editor', { idleLine: 'Die Bank ist frei.' })
check('identity.update_prose', updated.idleLine === 'Die Bank ist frei.' ? [] : [updated.idleLine])
const afterUpdate = readFileSync(exportFile, 'utf8')
check('identity.csv_after_update', has(afterUpdate, 'editor,Lhytaria,bestimmt') ? [] : [afterUpdate.split('\n').find((line) => line.startsWith('editor')) || ''])
check('identity.unknown_null', identityFor('gibt-es-nicht') === null ? [] : ['unbekannte Rolle liefert eine Zeile'])

// 10. Kein zweiter Zustand: Liste und Einzelzugriff stimmen ----------------
const list = identitiesList()
check('identities.list', list.length === 17 ? [] : [`liste=${list.length}`])

const failed = results.filter((entry) => !entry.ok)
for (const entry of results) {
  console.log(`${entry.ok ? 'PASS' : 'FAIL'}  ${entry.name}${entry.detail ? ` — ${entry.detail}` : ''}`)
  if (!entry.ok) for (const fault of entry.faults) console.log(`      ${fault}`)
}
console.log(`\nIdentitaeten: ${results.length - failed.length}/${results.length} PASS`)

closeDb()
rmSync(dir, { recursive: true, force: true })
process.exit(failed.length ? 1 : 0)
