// UI-Fehlervertrag (B8.1): Der Client darf code/feld/nextAction nicht
// wegwerfen, und ein Fehlschlag muss als Ursache + naechster Schritt sichtbar
// sein. Kein Browser: fetch und Toast-DOM sind Attrappen, die Module selbst
// sind die echten Dateien aus `factory/ui`.
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const uiSource = (name) => readFileSync(path.join(root, 'ui', name), 'utf8')

// Minimales Toast-DOM: `toast()` setzt textContent und toggelt eine Klasse.
const toastEl = { textContent: '', classList: { add() {}, remove() {} } }
globalThis.document = { getElementById: (id) => (id === 'toast' ? toastEl : null) }

const core = await import('../ui/core.js')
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
