// Reine Ableitungen der Leitstand-Panels. Kein DOM, kein Store, kein Netz:
// der Test hält die Entscheidungen fest, die sonst nur in JSX stecken.
import assert from 'node:assert/strict'
import {
  bumpUnread,
  composeIntakeText,
  connectionLabel,
  formatRisk,
  intakeActionHint,
  isNearBottom,
  matchesAllTokensLower,
  primaryActionLabel,
  tokenizeQuery,
  truncationLabel,
} from '../web/panel-logic.js'

const checks = []

function check(name, fn) {
  fn()
  checks.push(name)
}

check('label.mission', () => assert.equal(primaryActionLabel({ lane: 'mission' }), 'Mission starten'))
check('label.chat', () => assert.equal(primaryActionLabel({ lane: 'chat' }), 'Frage senden'))
check('label.quick', () => assert.equal(primaryActionLabel({ lane: 'quick' }), 'Job senden'))
check('label.live_gewinnt', () => assert.equal(primaryActionLabel({ lane: 'mission', live: true }), 'Nachricht senden'))
check('label.fallback', () => assert.equal(primaryActionLabel({}), 'Mission starten'))
check('hint.quick', () => assert.equal(intakeActionHint('quick'), 'Ein einzelner Job'))
check('hint.leer', () => assert.equal(intakeActionHint(null), ''))

check('scroll.nah', () => assert.equal(isNearBottom({ scrollHeight: 1000, scrollTop: 904, clientHeight: 96 }), true))
check('scroll.fern', () => assert.equal(isNearBottom({ scrollHeight: 1000, scrollTop: 100, clientHeight: 600 }), false))
check('scroll.ohne_element', () => assert.equal(isNearBottom(null), true))

check('unread.addiert', () => assert.equal(bumpUnread(2, 3), 5))
check('unread.ignoriert_negativ', () => assert.equal(bumpUnread(2, -3), 2))

check('text.task', () => assert.equal(composeIntakeText('  Auftrag  ', ''), 'Auftrag'))
check('text.kontext', () => assert.equal(composeIntakeText('Auftrag', '  Datei X  '), 'Auftrag\n\nKontext: Datei X'))
check('text.leer', () => assert.equal(composeIntakeText('', '   '), ''))

check('suche.token', () => {
  const tokens = tokenizeQuery('  Routing   Fehler ')
  assert.equal(tokens.length, 2)
  assert.equal(tokens[0], 'routing')
})
check('suche.und_treffer', () => assert.equal(matchesAllTokensLower('ein routing fehler im fallback', tokenizeQuery('routing fehler')), true))
check('suche.und_miss', () => assert.equal(matchesAllTokensLower('routing ohne problem', tokenizeQuery('routing fehler')), false))
check('suche.leer', () => assert.equal(matchesAllTokensLower('egal', []), true))

check('liste.alle', () => assert.equal(truncationLabel(false, 14), 'Alle anzeigen · 14'))
check('liste.weniger', () => assert.equal(truncationLabel(true, 14), 'Weniger anzeigen'))

check('conn.kurz', () => assert.equal(connectionLabel('live', { short: true }), 'live'))
check('conn.lang', () => assert.equal(connectionLabel('live'), 'Verbunden'))
check('conn.leer', () => assert.equal(connectionLabel('', { short: true }), 'rufe'))
check('conn.unbekannt', () => assert.equal(connectionLabel('wartet'), 'wartet'))

// Risiko in der Teamzeile: eine fehlende Zahl ist kein Messwert. Bei zu kleiner
// Stichprobe steht die Menge gegen die Mindestmenge, niemals "0 %".
check('risiko.zu_wenig', () => {
  const risk = formatRisk({
    cvar: null, cvarReason: 'n=5 < 37', cvarSamples: 5, cvarMinSamples: 37,
    wilsonLower: null, wilsonReason: 'keine abgeschlossenen oder fehlgeschlagenen Jobs', wilsonSamples: 0,
  })
  assert.match(risk.text, /zu wenig Messungen \(5\/37\)/)
  assert.doesNotMatch(risk.text, /0 %/)
  assert.equal(risk.measured, false)
})
check('risiko.messwert', () => {
  const risk = formatRisk({ cvar: 0.1543, cvarSamples: 24, cvarMinSamples: 37, cvarAlpha: 0.1, wilsonLower: 0.4902, wilsonReason: null, wilsonSamples: 10 })
  assert.match(risk.text, /CVaR 15 %/)
  assert.match(risk.text, /Wilson 49 %/)
  assert.match(risk.text, /n 24/)
})
check('risiko.wilson_leer', () => {
  const risk = formatRisk({ cvar: 0.2, cvarSamples: 21, cvarMinSamples: 37, wilsonLower: null, wilsonReason: 'keine abgeschlossenen oder fehlgeschlagenen Jobs', wilsonSamples: 0 })
  assert.match(risk.text, /Wilson keine Jobs/)
})
check('risiko.ohne_wert', () => assert.equal(formatRisk(null).text, 'Risiko nicht gemessen'))
// Ein alter Snapshot ohne `cvarMinSamples` faellt auf dieselbe Schwelle zurueck,
// die der Server misst (37). 36 war die alte, zirkulaere Zahl.
check('risiko.fallback_ist_serverwert', () => {
  const risk = formatRisk({ cvar: null, cvarSamples: 0, wilsonLower: null })
  assert.match(risk.text, /\(0\/37\)/)
})
check('risiko.keine_nachkommastellen', () => {
  const texts = [
    formatRisk({ cvar: null, cvarSamples: 5, cvarMinSamples: 20, wilsonLower: null }).text,
    formatRisk({ cvar: 0.1543, cvarSamples: 24, cvarMinSamples: 37, wilsonLower: 0.4902 }).text,
  ]
  for (const text of texts) assert.doesNotMatch(text, /\d+[.,]\d/)
})
check('risiko.titel_nennt_grund', () => {
  const risk = formatRisk({ cvar: null, cvarReason: 'n=3 < 37', cvarSamples: 3, cvarMinSamples: 37, wilsonLower: null, wilsonReason: 'keine abgeschlossenen oder fehlgeschlagenen Jobs' })
  assert.match(risk.title, /n=3 < 37/)
})

console.log(`panel-logic: ${checks.length} Prüfungen grün`)
