// Regeln des Preflights: reine Heuristik auf Auftrag, Scope, Fragenkatalog und
// vorhandenen Freigaben. Kein Modell, keine DB, kein Zustand.
//
// Die Regeln sind absichtlich eng: eine falsche Freigabe ist teurer als eine
// Rueckfrage. Was hier nicht erkannt wird, bleibt im Lauf gesperrt.
import { normalizeIntentText } from '../chat/intent.mjs'

const WRITE_INTENT = /\b(fix\w*|reparier\w*|aender\w*|ander\w*|change|rename|update|anpass\w*|bearbeit\w*|optimier\w*|verbesser\w*|erweiter\w*|aktualisier\w*|setz\w*|ergaenz\w*|hinzufueg\w*|entfern\w*|loesch\w*|schreib\w*|bau\w*|baue|implementier\w*|installier\w*|umbenenn\w*|benenn\w*|verschieb\w*|korrigier\w*|beheb\w*|erstell\w*|editier\w*|refactor\w*|migrier\w*)\b/
const TEST_INTENT = /\b(test\w*|pruef\w*|verifizier\w*|abnahme|review|audit|lint|build)\b/
const RELEASE_INTENT = /\b(push|deploy|release|veroeffentlich\w*|merge)\b/
const ARTIFACT_INTENT = /\b(falsifizier\w*|widerleg\w*|gegenbeleg\w*|review)\b/

const FILE_HINT = /(?:[\w.-]+\/)+[\w.-]+\.[a-z0-9]{1,8}\b/g
const AREA_HINT = /\b((?:factory|docs|ui|test|tools|server|lib|web|src|scripts)\/[\w./-]*[\w])\b/g

function dirOf(entry) {
  const text = String(entry || '').trim().replace(/\\/g, '/')
  if (!text || text.startsWith('/') || /^[a-z]:\//i.test(text) || text.includes('..')) return ''
  const parts = text.split('/').filter(Boolean)
  if (parts.length <= 1) return ''
  return parts.slice(0, -1).join('/')
}

function unique(values, limit = 8) {
  return [...new Set(values.map((value) => String(value || '').trim()).filter(Boolean))].slice(0, limit)
}

/** Pfadbereiche aus Dateinennungen und Bereichsnamen. */
export function inferAreas(text) {
  const raw = String(text || '')
  const files = raw.match(FILE_HINT) || []
  const dirs = files.map(dirOf).filter(Boolean)
  const areas = (raw.match(AREA_HINT) || []).map((entry) => entry.replace(/[.,;:]+$/, ''))
  return unique([...dirs, ...areas])
}

/** Antworten des Fragenkatalogs als Text, ohne Schema-Kenntnis. */
export function catalogAnswerText(catalog, key) {
  const question = (catalog?.questions || []).find((entry) => entry?.key === key)
  if (!question) return ''
  const ids = Array.isArray(question.answer) ? question.answer : []
  return ids
    .map((id) => question.options?.find((option) => option.id === id)?.label || '')
    .filter(Boolean)
    .join('; ')
}

/** Die erste Option, wenn der Nutzer nichts gewaehlt hat: kein stilles Ja. */
export function catalogPermission(catalog) {
  const text = catalogAnswerText(catalog, 'permission').toLowerCase()
  if (!text) return { write: false, release: false, read: true, explicit: false }
  return {
    read: /lesen|analys/.test(text) || /schreiben|release/.test(text),
    write: /schreiben/.test(text),
    release: /release|push/.test(text),
    explicit: true,
  }
}

/**
 * Bewertet den Auftrag. Ergebnis sind Absichten, keine Freigaben.
 *
 * @param {{goal?: string, scope?: string, approvals?: string[], catalog?: object|null}} input
 */
export function scoreRights({ goal = '', scope = '', approvals = [], catalog = null } = {}) {
  const text = normalizeIntentText(`${goal}\n${scope}`)
  const raw = `${goal}\n${scope}`
  const permission = catalogPermission(catalog)
  const approvalList = (Array.isArray(approvals) ? approvals : []).map((entry) => String(entry).trim().toLowerCase())
  const testApprovals = approvalList.filter((entry) => entry === 'test' || entry === 'test-exec')

  const writeIntent = WRITE_INTENT.test(text) && !/\b(nur|erst)\b.{0,24}\b(lesen|analys|pruef)/.test(text)
  const writeAnswer = permission.write
  const write = writeIntent && (writeAnswer || !permission.explicit)
  const areas = inferAreas(raw)
  const writeAreas = write ? areas : []
  const writeSource = writeAnswer ? 'fragenkatalog' : 'runtime'

  const test = TEST_INTENT.test(text)
  const acceptance = catalogAnswerText(catalog, 'acceptance').toLowerCase()
  const testGranted = testApprovals.length > 0 || /tests und build/.test(acceptance)
  const testSource = testApprovals.length ? 'freigabe' : /tests und build/.test(acceptance) ? 'fragenkatalog' : ''
  const testAreas = areas.filter((area) => /test|spec|suite/.test(area))

  return {
    write,
    writeAreas,
    writeSource,
    test,
    testGranted,
    testSource,
    testAreas,
    delegate: true,
    artifact: ARTIFACT_INTENT.test(text),
    releaseIntent: RELEASE_INTENT.test(text),
    releaseAllowed: permission.release,
    readonlyOrder: /lesen|analys/.test(catalogAnswerText(catalog, 'permission').toLowerCase()),
    areas,
  }
}
