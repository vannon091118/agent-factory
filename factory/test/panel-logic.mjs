// Reine Ableitungen der Leitstand-Panels. Kein DOM, kein Store, kein Netz:
// der Test hält die Entscheidungen fest, die sonst nur in JSX stecken.
import assert from 'node:assert/strict'
import {
  bumpUnread,
  intakeActionHint,
  isNearBottom,
  matchesAllTokens,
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
check('label.fallback', () => assert.equal(primaryActionLabel({}), 'Senden'))
check('hint.quick', () => assert.equal(intakeActionHint('quick'), 'Ein einzelner Job'))
check('hint.leer', () => assert.equal(intakeActionHint(null), ''))

check('scroll.nah', () => assert.equal(isNearBottom({ scrollHeight: 1000, scrollTop: 904, clientHeight: 96 }), true))
check('scroll.fern', () => assert.equal(isNearBottom({ scrollHeight: 1000, scrollTop: 100, clientHeight: 600 }), false))
check('scroll.ohne_element', () => assert.equal(isNearBottom(null), true))

check('unread.addiert', () => assert.equal(bumpUnread(2, 3), 5))
check('unread.ignoriert_negativ', () => assert.equal(bumpUnread(2, -3), 2))

check('suche.token', () => {
  const tokens = tokenizeQuery('  Routing   Fehler ')
  assert.equal(tokens.length, 2)
  assert.equal(tokens[0], 'routing')
})
check('suche.und_treffer', () => assert.equal(matchesAllTokens('Ein Routing Fehler im Fallback', tokenizeQuery('routing fehler')), true))
check('suche.und_miss', () => assert.equal(matchesAllTokens('Routing ohne Problem', tokenizeQuery('routing fehler')), false))
check('suche.lower_treffer', () => assert.equal(matchesAllTokensLower('ein routing fehler', tokenizeQuery('routing fehler')), true))
check('suche.leer', () => assert.equal(matchesAllTokens('egal', []), true))

check('liste.alle', () => assert.equal(truncationLabel(false, 14), 'Alle anzeigen · 14'))
check('liste.weniger', () => assert.equal(truncationLabel(true, 14), 'Weniger anzeigen'))

console.log(`panel-logic: ${checks.length} Prüfungen grün`)
