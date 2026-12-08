// Die klassische Shell hatte zwei Elemente mit id="workspace" (Main und
// Select). syncWorkspaces traf das Main und leerte es. Der Browser-Test fand
// das nur zufaellig; dieser Lauf verhindert die Klasse Fehler im Gate.
//
// Regel fuer alles hier: eine Zeile im Produktcode entfernen muss genau eine
// Zeile rot machen (Mutationslaeufe im Bericht vom 07.12.2026). Zaehler und
// Timer werden deshalb pro Fall frisch angelegt — kein Fall kippt den naechsten
// durch geteilten Zustand.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const checks = []
let failed = 0
const ok = (name, condition, detail = '') => {
  checks.push(name)
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

for (const file of ['factory/ui/index.html', 'factory/ui/l4.html']) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8')
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1])
  const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index)
  ok(`ui_ids.unique.${path.basename(file)}`, duplicates.length === 0, [...new Set(duplicates)].join(', ') || `${ids.length} IDs`)
}

const classic = fs.readFileSync(path.join(ROOT, 'factory/ui/index.html'), 'utf8')
ok('ui_ids.classic_main_and_select',
  /<main id="workspace"/.test(classic) && /id="workspace-select"/.test(classic) &&
  !/id="workspace"[^>]*aria-label="Workspace"/.test(classic))
const chats = fs.readFileSync(path.join(ROOT, 'factory/ui/chats.js'), 'utf8')
ok('ui_ids.consumers_use_select', !/\$\('workspace'\)/.test(chats))

// --- Tastatur, Fokus, Namen und Toast: reale Funktionen, kein Regex auf
// Quelltext. Die Stubs ersetzen nur document und Timer; die Logik ist die
// ausgelieferte aus boot.js und core.js.
const nodes = new Map()
const makeNode = () => ({
  addEventListener() {}, removeEventListener() {},
  classList: { add() {}, remove() {}, toggle() {}, contains() { return false } },
  setAttribute(key, value) { this[key] = value },
  getAttribute() { return null }, removeAttribute() {},
  appendChild() {}, style: {}, dataset: {}, hidden: false,
  textContent: '', focusOptions: null, scrolledIntoView: false,
  focus(options) { this.focusOptions = options || {} },
  blur() {}, scrollIntoView(options) { this.scrolledIntoView = true; this.scrollOptions = options },
  querySelector() { return null }, querySelectorAll() { return [] },
})
globalThis.document = globalThis.document || {
  getElementById: (id) => { if (!nodes.has(id)) nodes.set(id, makeNode()); return nodes.get(id) },
  addEventListener() {}, querySelector() { return null }, querySelectorAll() { return [] },
  visibilityState: 'visible', createElement: makeNode, body: makeNode(),
}

const timers = []
let timerSeq = 0
globalThis.setTimeout = (fn, ms) => { timerSeq += 1; timers.push({ id: timerSeq, fn, ms }); return timerSeq }
globalThis.clearTimeout = (id) => {
  const index = timers.findIndex((timer) => timer.id === id)
  if (index >= 0) timers.splice(index, 1)
}
const runNextTimer = () => { const timer = timers.shift(); if (timer) timer.fn() }
const runAllTimers = () => { while (timers.length) runNextTimer() }

const { register } = await import('node:module')
register(new URL('./ui-app-loader.mjs', import.meta.url))
const { handleGlobalKey, jumpToSection } = await import('../ui/boot.js')
const { toast, showError } = await import('../ui/core.js')

const selectorHits = (selector, names) => selector.split(',').some((part) => names.includes(part.trim()))
const plainTarget = { matches: () => false }
const calls = () => ({ refresh: 0, pause: 0, focusTask: 0, prevented: 0 })
const actions = (c) => ({
  refresh: () => { c.refresh += 1 },
  togglePause: () => { c.pause += 1 },
  focusTask: () => { c.focusTask += 1 },
  preventDefault() {},
})

// 1) Browser-Kuerzel gehoeren dem Browser: Ctrl/Meta/Alt duerfen die App nicht
//    ausloesen. Vorher lud Ctrl+R die Seite neu UND aktualisierte sie.
const guardCalls = calls()
const guarded = handleGlobalKey({ key: 'r', ctrlKey: true, target: plainTarget }, actions(guardCalls))
const metaR = handleGlobalKey({ key: 'r', metaKey: true, target: plainTarget }, actions(guardCalls))
const altR = handleGlobalKey({ key: 'r', altKey: true, target: plainTarget }, actions(guardCalls))
ok('ui_ids.shortcuts_modifier_guard',
  guarded === false && metaR === false && altR === false && guardCalls.refresh === 0,
  `ctrl=${guarded} meta=${metaR} alt=${altR} refresh=${guardCalls.refresh}`)

// 2) Ohne Modifier muessen die normalen Tasten weiter funktionieren.
const plainCalls = calls()
let prevented = 0
const plainR = handleGlobalKey({ key: 'r', target: plainTarget }, actions(plainCalls))
const plainP = handleGlobalKey({ key: 'p', target: plainTarget }, actions(plainCalls))
const slash = handleGlobalKey(
  { key: '/', target: plainTarget, preventDefault: () => { prevented += 1 } },
  actions(plainCalls),
)
ok('ui_ids.shortcuts_plain_keys',
  plainR === true && plainP === true && slash === true &&
  plainCalls.refresh === 1 && plainCalls.pause === 1 && plainCalls.focusTask === 1 && prevented === 1,
  `refresh=${plainCalls.refresh} pause=${plainCalls.pause} task=${plainCalls.focusTask}`)

// 3) Fokus im Eingabefeld: Taste gehoert dem Feld, nicht der App.
const inputCalls = calls()
const inputTarget = {
  matches: (selector) => selectorHits(selector, ['input']),
  closest: () => null,
  isContentEditable: false,
}
const fieldR = handleGlobalKey({ key: 'r', target: inputTarget }, actions(inputCalls))
ok('ui_ids.field_keys_stay_in_field',
  fieldR === true && inputCalls.refresh === 0,
  `handled=${fieldR} refresh=${inputCalls.refresh}`)

// 4) role="textbox" ohne Input-Tag.
const roleCalls = calls()
const roleTarget = {
  matches: () => false,
  closest: (selector) => (selector.includes('[role="textbox"]') ? {} : null),
  isContentEditable: false,
}
const roleHandled = handleGlobalKey({ key: 'r', target: roleTarget }, actions(roleCalls))
ok('ui_ids.textbox_role_stays_in_field',
  roleHandled === true && roleCalls.refresh === 0,
  `handled=${roleHandled} refresh=${roleCalls.refresh}`)

// 5) contenteditable erkennt der Browser am Property — nicht am Attribut.
//    Ohne diesen Zweig frisst "r" im Editor den Text des Nutzers.
const propCalls = calls()
const contentEditableTarget = { matches: () => false, closest: () => null, isContentEditable: true }
const propHandled = handleGlobalKey({ key: 'r', target: contentEditableTarget }, actions(propCalls))
ok('ui_ids.contenteditable_stays_in_field',
  propHandled === true && propCalls.refresh === 0,
  `handled=${propHandled} refresh=${propCalls.refresh} (isContentEditable=true)`)

// 6) Dieselbe Sperre fuer den Attributweg (Kindelement eines Editors, dessen
//    Property am Ziel selbst false ist).
const attrCalls = calls()
const editableAttrTarget = {
  matches: () => false,
  isContentEditable: false,
  closest: (selector) => (selector.includes('[contenteditable="true"]') ? {} : null),
}
const attrHandled = handleGlobalKey({ key: 'r', target: editableAttrTarget }, actions(attrCalls))
ok('ui_ids.contenteditable_attr_stays_in_field',
  attrHandled === true && attrCalls.refresh === 0,
  `handled=${attrHandled} refresh=${attrCalls.refresh} (closest [contenteditable="true"])`)

// 7) Alle Sprungziele muessen programmatisch fokussierbar sein — nicht nur die
//    fuenf aus der Tastaturtabelle. Frueher fehlten p-chats, p-mission, p-perf.
const html = fs.readFileSync(path.join(ROOT, 'factory/ui/index.html'), 'utf8')
const jumpSections = ['p-net', 'p-chats', 'p-mission', 'p-ledger', 'p-board', 'p-trace', 'p-routes', 'p-perf']
const missingTabindex = jumpSections.filter(
  (id) => !new RegExp(`<section[^>]*id="${id}"[^>]*tabindex="-1"`).test(html),
)
ok('ui_ids.jump_targets_focusable',
  missingTabindex.length === 0 && /class="skip" href="#p-net"/.test(html),
  missingTabindex.length ? `tabindex fehlt: ${missingTabindex.join(', ')}` : `${jumpSections.length} Sektionen mit tabindex=-1`)

// 8) Der Sprung setzt Fokus UND Scroll — nicht nur Scroll.
nodes.delete('p-net')
const jumped = jumpToSection('p-net')
const sectionNode = nodes.get('p-net')
ok('ui_ids.jump_sets_focus_and_scroll',
  jumped === true && sectionNode?.focusOptions?.preventScroll === true && sectionNode?.scrolledIntoView === true,
  `fokus=${JSON.stringify(sectionNode?.focusOptions)} scroll=${sectionNode?.scrolledIntoView}`)

// 9) Jedes Eingabefeld braucht einen zugänglichen Namen.
const namedFields = ['task', 'project', 'context', 'chat-name', 'mission-message', 'body', 'mentions']
const unnamed = namedFields.filter((id) => {
  const tag = html.match(new RegExp(`<(?:input|textarea|select)[^>]*id="${id}"[^>]*>`))?.[0] || ''
  return !/aria-label="[^"]+"/.test(tag) && !new RegExp(`<label[^>]*for="${id}"`).test(html)
})
ok('ui_ids.fields_have_accessible_names', unnamed.length === 0, unnamed.join(', ') || `${namedFields.length} Felder benannt`)

// 10) Sichtbare Labels ohne `for` sind nur halb assoziiert: der Name kommt
//     dann zufaellig aus dem Umschluss, nicht aus einer Bindung.
const unboundLabels = [['Ton', 'release-tone'], ['Modus', 'release-mode']].filter(
  ([, id]) => !new RegExp(`<label[^>]*for="${id}"`).test(html) || !new RegExp(`id="${id}"`).test(html),
)
ok('ui_ids.labels_bound_to_controls',
  unboundLabels.length === 0,
  unboundLabels.length ? `ohne for: ${unboundLabels.map(([, id]) => id).join(', ')}` : 'Ton/Modus mit for gebunden')

// 11) Kopfmetriken vor der ersten Messung: "—" ist unbekannt, "0" ist eine
//     Messung. Eine Null, die nie gemessen wurde, ist eine Luege.
ok('ui_ids.metrics_unknown_before_first_run',
  /id="m-queue">—</.test(html) && /id="m-pings">—</.test(html) && /id="m-rpm">—</.test(html) &&
  /id="metrics" aria-live="polite"/.test(html),
  'Queue/Pings/rpm starten mit —, #metrics aria-live=polite')

// --- Toast-Kanal ---------------------------------------------------------
const toastNode = document.getElementById('toast')

// 12) Anderer Text ersetzt sofort (keine Warteschlange, keine Verzoegerung).
timers.length = 0
const firstText = toast('erste Meldung')
const firstSeen = { text: toastNode.textContent, role: toastNode.role, live: toastNode['aria-live'] }
toast('zweite Meldung')
const replaced = { text: toastNode.textContent, role: toastNode.role }
ok('ui_ids.toast_replaces_different_message',
  firstText === 'erste Meldung' && firstSeen.text === 'erste Meldung' && firstSeen.role === 'status' &&
  firstSeen.live === 'polite' && replaced.text === 'zweite Meldung' && timers.length === 1,
  `erst=${JSON.stringify(firstSeen.text)} dann=${JSON.stringify(replaced.text)} timer=${timers.length}`)

// 13) Derselbe Text ein zweites Mal: Feld leeren, in kurzer Frist
//     wiederherstellen, damit der Screenreader erneut ansagt.
timers.length = 0
toast('zweite Meldung')
const blanked = toastNode.textContent
runNextTimer()
const reannounced = toastNode.textContent
ok('ui_ids.toast_same_text_reannounced',
  blanked === '' && reannounced === 'zweite Meldung',
  `leer=${JSON.stringify(blanked)} wieder=${JSON.stringify(reannounced)}`)

// 14) Fehler bekommen die dringende Rolle, Hinweise bleiben polite.
timers.length = 0
const errorText = showError({ message: 'Server nicht erreichbar', nextAction: 'Daemon starten' })
ok('ui_ids.toast_error_role',
  toastNode.textContent === errorText &&
  toastNode.role === 'alert' && toastNode['aria-live'] === 'assertive' && toastNode['data-severity'] === 'error',
  `role=${toastNode.role} live=${toastNode['aria-live']} severity=${toastNode['data-severity']}`)

// 15) Dauer skaliert mit der Laenge, Mindestdauer bleibt.
timers.length = 0
const longMessage = 'x'.repeat(80)
toast(longMessage)
ok('ui_ids.toast_duration_scales_with_length',
  toastNode.textContent === longMessage && timers.length === 1 && timers[0]?.ms === 80 * 45,
  `ms=${timers[0]?.ms} erwartet=${80 * 45}`)

// 16) Regression: A, A, B -> nach dem Wechsel darf A's offene Wiederansage
//     nicht mehr feuern. Ohne Clear im else-Zweig schreibt der 60-ms-Timer
//     den alten Text zurueck (belegt: afterRepeatFires "A").
timers.length = 0
toast('A')
toast('A')
toast('B')
const pendingMs = timers.map((timer) => timer.ms)
const afterThird = toastNode.textContent
runAllTimers()
ok('ui_ids.toast_new_text_cancels_pending_repeat',
  afterThird === 'B' && toastNode.textContent === 'B' &&
  pendingMs.length === 1 && pendingMs[0] === Math.max(2400, 1 * 45),
  `nach=${JSON.stringify(afterThird)} ende=${JSON.stringify(toastNode.textContent)} timer=${pendingMs.join(',') || 'keine'}`)

// 17) Der Store selbst muss starten. `factory/ui/l4-boot.js` ruft `createStore()`
//     als erstes; ein Re-Export bindet lokal nichts, und wer im Closure-Koerper
//     weiter `resolveUiMode`/`visibleEvent` benutzt, bekommt erst beim Aufruf
//     einen ReferenceError. Deshalb wird hier nicht der Quelltext geprueft,
//     sondern der Aufruf ausgefuehrt (Mutationslauf: Import-Bindung entfernen
//     macht genau diese Zeile rot).
// Der /ui/*-Loader ist oben (Zeile 67) bereits registriert.
const { createStore } = await import('../ui/store.js')
const expectedSelectorKeys = [
  'topbar', 'stage', 'sessions', 'mission', 'ledger', 'board', 'trace',
  'stageView', 'routes', 'composer', 'orchestratorChat', 'layout', 'drawer',
  'release', 'toast',
]
let storeError = null
let store = null
try {
  store = createStore({ apiFn: async () => ({}), env: {} })
} catch (error) {
  storeError = error
}
const selectorKeys = store ? Object.keys(store.selectors || {}) : []
const missingSelectorKeys = expectedSelectorKeys.filter((key) => !selectorKeys.includes(key))
ok('ui_ids.store_boots_and_exposes_selectors',
  !storeError &&
  store?.getState?.().uiMode === 'react' &&
  missingSelectorKeys.length === 0 &&
  typeof store.selectors?.topbar === 'function' &&
  typeof store.selectors?.topbar(store.getState()) === 'object',
  storeError
    ? `${storeError.name}: ${storeError.message}`
    : `modus=${store?.getState?.().uiMode} selektoren=${selectorKeys.length}${missingSelectorKeys.length ? ` fehlt=${missingSelectorKeys.join(',')}` : ''}`)

// 18) Beide Shells muessen dieselbe B-Basis und dieselben lokal gelieferten
//     Schriften laden. Sonst laeuft die Optik wieder auseinander, ohne dass ein
//     bestehender Layout-Test das merkt.
const fontsCss = fs.readFileSync(path.join(ROOT, 'factory/ui/fonts.css'), 'utf8')
for (const [label, file] of [['cinzel', 'factory/ui/cinzel.woff2'], ['jakarta', 'factory/ui/plus-jakarta-sans.woff2'], ['jetbrains', 'factory/ui/jetbrains-mono.woff2']]) {
  const filePath = path.join(ROOT, file)
  const head = fs.existsSync(filePath) ? fs.readFileSync(filePath).subarray(0, 4).toString('latin1') : ''
  ok(`ui_fonts.asset.${label}`, head === 'wOF2' && fontsCss.includes(`/ui/${path.basename(file)}`), file)
}
for (const file of ['factory/ui/index.html', 'factory/ui/l4.html']) {
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8')
  ok(`ui_fonts.link.${path.basename(file)}`, /<link[^>]+href="\/ui\/fonts\.css"/.test(html), '/ui/fonts.css')
}
for (const file of ['factory/ui/theme.css', 'factory/ui/theme-l4.css']) {
  const css = fs.readFileSync(path.join(ROOT, file), 'utf8')
  ok(`ui_theme.base.${path.basename(file)}`, css.startsWith('@import url("/ui/theme-base.css");'), 'theme-base.css')
}
const baseCss = fs.readFileSync(path.join(ROOT, 'factory/ui/theme-base.css'), 'utf8')
ok('ui_theme.base_tokens', /--void:\s*#0d0805/.test(baseCss) && /--signal:\s*#dcff4a/.test(baseCss), 'B-Tokens')

if (failed) {
  console.log(`UI-ID-Pruefungen rot: ${failed} von ${checks.length} FAIL`)
  process.exitCode = 1
} else {
  console.log(`UI-ID-Pruefungen gruen (${checks.length} Pruefungen)`)
}
