// UI-Fehlervertrag (B8.1): Der Client darf code/feld/nextAction nicht
// wegwerfen, und ein Fehlschlag muss als Ursache + naechster Schritt sichtbar
// sein. Kein Browser: fetch und Toast-DOM sind Attrappen, die Module selbst
// sind die echten Dateien aus `factory/ui`.
import { readFileSync, readdirSync } from 'node:fs'
import { register } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// panels.js importiert die absoluten /ui/*-Pfade des Daemons; derselbe
// Test-Loader wie in ui-drawer macht sie fuer Node aufloesbar.
register(new URL('./ui-app-loader.mjs', import.meta.url))

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const uiSource = (name) => readFileSync(path.join(root, 'ui', name), 'utf8')

// Minimales Toast-DOM: `toast()` setzt textContent und toggelt eine Klasse.
const toastEl = { textContent: '', classList: { add() {}, remove() {} } }
globalThis.document = { getElementById: (id) => (id === 'toast' ? toastEl : null) }

const core = await import('../ui/core.js')
const panels = await import('../ui/panels.js')
const results = []
const check = (name, faults, detail = '') => results.push({ name, ok: faults.length === 0, faults, detail })

const respond = (status, body) => async () => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
})

// --- 1. Serverfelder landen am Error, nextAction des Servers gewinnt -------
globalThis.fetch = respond(400, { error: 'body fehlt', code: 'bad_request', feld: 'body', nextAction: 'Feld body ausfuellen' })
let caught = null
try { await core.api('/api/x') } catch (error) { caught = error }
check('ui.api_fields', [
  ...(caught?.status === 400 ? [] : [`status=${caught?.status}`]),
  ...(caught?.code === 'bad_request' ? [] : [`code=${caught?.code}`]),
  ...(caught?.feld === 'body' ? [] : [`feld=${caught?.feld}`]),
  ...(caught?.nextAction === 'Feld body ausfuellen' ? [] : [`next=${caught?.nextAction}`]),
])

// --- 2. Ohne Server-nextAction greift die lokale Zuordnung -----------------
globalThis.fetch = respond(403, { error: 'verboten', code: 'forbidden' })
caught = null
try { await core.api('/api/y') } catch (error) { caught = error }
check('ui.api_local_next_action', [
  ...(caught?.status === 403 ? [] : [`status=${caught?.status}`]),
  ...(String(caught?.nextAction || '').includes('Token') ? [] : [`next=${caught?.nextAction}`]),
])

// --- 3. showError rendert Ursache + Feld + naechsten Schritt ---------------
toastEl.textContent = ''
const shown = core.showError(
  core.apiError('body fehlt', { status: 400, code: 'bad_request', feld: 'body', nextAction: 'Feld body ausfuellen' }),
  'Akte',
)
check('ui.show_error_renders', [
  ...(shown.includes('Akte: body fehlt') ? [] : [`shown=${shown}`]),
  ...(shown.includes('Feld: body') ? [] : ['Feld fehlt']),
  ...(shown.includes('Feld body ausfuellen') ? [] : ['nextAction fehlt']),
  ...(toastEl.textContent === shown ? [] : [`toast=${toastEl.textContent}`]),
])

// --- 4. Kein roher Fehler-Toast in *irgendeiner* UI-Datei ------------------
// Der erste Scan sah nur `catch (x) { toast(` in zwei Dateien — history.js
// rutschte durch. Jetzt: alle ui/*.js, jeder catch-Block bis 300 Zeichen.
// Nur innerhalb des catch-Blocks suchen: ein Fenster von 300 Zeichen zog
// spaetere Erfolgs-Toasts mit herein (config.js) und log.
const rawErrorToast = (source) => {
  let from = 0
  while (true) {
    const at = source.indexOf('catch', from)
    if (at === -1) return false
    from = at + 5
    const open = source.indexOf('{', at)
    if (open === -1) return false
    let depth = 0
    let end = -1
    for (let i = open; i < source.length; i += 1) {
      if (source[i] === '{') depth += 1
      else if (source[i] === '}') { depth -= 1; if (depth === 0) { end = i; break } }
    }
    if (end === -1) return false
    const block = source.slice(open, end + 1)
    if (/toast\([^)]*(?:error|\.message)/.test(block)) return true
  }
}
const uiFiles = readdirSync(path.join(root, 'ui')).filter((name) => name.endsWith('.js'))
const offenders = uiFiles.filter((name) => rawErrorToast(uiSource(name)))
check('ui.no_raw_error_toast', [
  ...(offenders.length === 0 ? [] : [`rohe Fehler-Toasts: ${offenders.join(',')}`]),
  ...(uiSource('chats.js').includes('showError') ? [] : ['chats.js nutzt showError nicht']),
  ...(uiSource('release.js').includes('showError') ? [] : ['release.js nutzt showError nicht']),
  ...(uiSource('history.js').includes('showError') ? [] : ['history.js nutzt showError nicht']),
])

// --- 5. Retry verhaelt sich: Klick/Enter loesen den Rueckruf wirklich aus ---
// Kein Quelltext-Regex: ein Fake-Element sammelt die Listener, der Test feuert
// die Events und zaehlt die Aufrufe.
{
  const listeners = new Map()
  const el = {
    style: {},
    title: '',
    attrs: {},
    setAttribute(name, value) { this.attrs[name] = value },
    addEventListener(type, fn) { listeners.set(type, fn) },
  }
  let calls = 0
  core.wireRetry(el, () => { calls += 1 })
  listeners.get('click')?.({})
  listeners.get('keydown')?.({ key: 'Enter', preventDefault() {} })
  const afterKeys = calls
  listeners.get('keydown')?.({ key: 'x', preventDefault() {} })
  check('ui.retry_resets', [
    ...(calls === 2 && afterKeys === 2 ? [] : [`calls=${calls}/${afterKeys}`]),
    ...(el.attrs.role === 'button' && el.attrs.tabindex === '0' ? [] : ['kein Button-Attribut']),
    ...(el.title.includes('neu laden') ? [] : ['kein Retry-Titel']),
    ...(/wireRetry\(\$\('dot'\)/.test(uiSource('app.js')) ? [] : ['app.js nutzt wireRetry nicht']),
  ])
}

// --- 6. Umlaute in sichtbaren Texten, nicht in Schluesseln ----------------
// Nur Strings mit Leerzeichen sind Anzeigetext; `queued`, `value`, `source`
// und CSS-Klassen sind Schluessel und werden nicht angefasst. Findet die
// Transliteration (ae/oe/ue) in einem Satz, ist das ein Tippfehler in der UI.
// `ae|oe|ue` pauschal zu suchen ist Unsinn: "Quelle", "neue" und "Steuer"
// sind korrektes Deutsch. Geprueft werden die Stammformen, bei denen die
// Transliteration nachweislich falsch ist — endlich und nachvollziehbar.
const TRANSLITERATIONS = [
  'fuer', 'ueber', 'naechst', 'zusaetz', 'ungeprueft', 'noetig', 'ausgewaehlt',
  'pruef', 'ungueltig', 'gueltig', 'moeglich', 'aendern', 'loesch', 'groesse',
  'erhoeht', 'schluessel', 'waehl', 'zurueck', 'auftraege', 'traegt',
]
const copyOffenders = []
for (const name of uiFiles) {
  const source = uiSource(name)
  for (const match of source.matchAll(/(['"`])((?:\\.|(?!\1).){3,})\1/g)) {
    const text = match[2]
    if (!/[\s]/.test(text)) continue
    const hit = TRANSLITERATIONS.find((stem) => text.toLowerCase().includes(stem))
    if (!hit) continue
    copyOffenders.push(`${name}: ${hit} in "${text.slice(0, 50)}"`)
  }
}
check('ui.umlauts_consistent', copyOffenders.slice(0, 6).map((entry) => entry))

// --- 7. Missionspanel nennt Grund, Owner, Aktion und Job -------------------
{
  const blocked = panels.blockedLine({
    state: 'blocked',
    stageIndex: 1,
    stages: [{ stage: 'plan', state: 'complete' }, { stage: 'edit', state: 'blocked', jobId: 'job-123', error: 'Scope verletzt' }],
    escalation: { owner: 'orchestrator', nextAction: 'Scope klaeren', cause: 'scope_conflict' },
  })
  check('ui.mission_block_details', [
    ...(blocked.includes('scope_conflict') ? [] : ['Block-Grund fehlt']),
    ...(blocked.includes('orchestrator') ? [] : ['Owner fehlt']),
    ...(blocked.includes('Scope klaeren') ? [] : ['Aktion fehlt']),
    ...(blocked.includes('job-123') && blocked.includes('data-job="job-123"') ? [] : ['Job-Verweis fehlt']),
    ...(panels.blockedLine({ state: 'blocked', stages: [], escalation: null }).includes('kein Block-Grund erfasst') ? [] : ['leerer Grund luegt']),
    ...(uiSource('panels.js').includes('Auftrag = Job') ? [] : ['Glossar fehlt']),
  ])
}

let failed = 0
for (const result of results) {
  if (result.ok) console.log(`PASS  ${result.name}${result.detail ? ` — ${result.detail}` : ''}`)
  else {
    failed += 1
    console.log(`FAIL  ${result.name}`)
    for (const fault of result.faults) console.log(`      ${fault}`)
  }
}
console.log(`\nUI-Fehler: ${results.length - failed}/${results.length} PASS`)
process.exit(failed === 0 ? 0 : 1)
