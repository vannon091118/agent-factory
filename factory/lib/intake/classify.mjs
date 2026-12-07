// Eingangsentscheidung als reine Funktion: keine DB, kein Netz, kein Zustand.
//
// Die Regeln sind eine Leiter, keine Zahlenreihe. Jede Sprosse beantwortet
// genau eine Frage, in dieser Reihenfolge:
//
//   1. Hat der Nutzer die Line erzwungen?
//   2. Braucht der Auftrag mehr Kontext, als ein Prompt traegt?
//   3. Steht ein Missionswort im Auftrag?
//   4. Braucht die Antwort Werkzeuge (Datei/Code)?
//   5. Ist es eine Frage?
//   6. Ist es eine Handlung (Verb) — oder nur eine Nachricht?
//
// Was durchfaellt, ist eine Nachricht: Der Chat antwortet, statt einen Job zu
// starten. "Klein" ist damit keine Zeichenzahl mehr, sondern "keine Absicht,
// etwas zu aendern".
export const LANES = Object.freeze(['chat', 'quick', 'mission'])

// Eine Frage oder ein kleiner Auftrag darf so lang sein wie ein Prompt traegt.
// Darueber ist es ein Rechercheauftrag und braucht Werkzeuge.
export const CHAT_MAX = 600

// Ein Auftrag, der mehrere Schritte, Rollen oder eine Abnahme braucht. Die
// Woerter sind absichtlich konservativ: ein falsches "mission" kostet Zeit,
// ein falsches "quick" kostet Vertrauen.
const MISSION_WORDS = /\b(mission|stufen?|pipeline|mehrere|mehrschritt\w*|plan|architektur|refactor\w*|migrat\w*|deploy\w*|release|audit|komplett\w*|umfassend\w*|schwarm|agenten|ganze[srn]?)\b/i

// Code im Text heisst: die Antwort braucht Werkzeuge. Der Chat-Modus hat keine,
// also ist das ein kurzer Job und keine Direktantwort.
const FILE_HINT = /`|\.(?:mjs|js|json|md|ts|tsx|css|html|yml|yaml|sh)\b/i

const QUESTION_WORDS = /^(was|wer|wie|warum|wieso|weshalb|welche[srn]?|wo|wann|kannst du|kann man|gibt es|ist es|sind wir|erkl[äa]r\w*|zeig\w*|status|wie ?viel)\b/i
const ACTION_WORDS = /\b(fix\w*|reparier\w*|änder\w*|aender\w*|change|rename|update|aktualisier\w*|setz\w*|ergänz\w*|ergaenz\w*|add|hinzufüg\w*|entfern\w*|lösch\w*|loesch\w*|schreib\w*|bau\w*|implementier\w*|installier\w*|starte|stoppe|prüf\w*|pruef\w*|teste|commit|push|benenn\w*|umbenenn\w*|verschieb\w*|korrigier\w*)\b/i
// Auftragsabsicht ohne Imperativ: "bitte", "soll", "muss" sind keine Frage und
// keine Plauderei. Sie halten den kurzen Auftrag aus dem Chat.
const INTENT_WORDS = /\b(bitte|soll\w*|muss|möchte|moechte|brauche)\b/i

import { badRequest } from '../domain/errors.mjs'

export function classifyLane({ task, context = '', mode = '', role = '' } = {}) {
  const text = String(task || '').trim()
  if (!text) throw badRequest('Auftrag fehlt')
  const lines = text.split('\n').length
  const chosen = String(mode || '').trim().toLowerCase()
  if (chosen) {
    if (!LANES.includes(chosen)) throw badRequest(`mode muss ${LANES.join(', ')} sein`)
    // Ein erzwungener Chat ist immer noch ein Chat: ein 300-kB-Text geht
    // nicht als "kurze Frage" an den Provider.
    if (chosen === 'chat' && (text.length > CHAT_MAX || lines > 5)) {
      throw badRequest(`chat ist fuer kurze Fragen (max ${CHAT_MAX} Zeichen, 5 Zeilen)`)
    }
    return { lane: chosen, reason: 'explizit' }
  }
  if (String(role || '').trim().toLowerCase() === 'orchestrator') {
    return { lane: 'mission', reason: 'Rolle orchestrator' }
  }
  if (text.length > CHAT_MAX || lines > 5 || text.includes('```')) {
    return { lane: 'mission', reason: 'Umfang braucht Stufen' }
  }
  // Missionswoerter zaehlen nur im Auftrag. Der Kontext ist Rahmen; "der Plan
  // ist wichtig" macht aus "Was ist 2+2?" keine Mission.
  const word = text.match(MISSION_WORDS)
  if (word) return { lane: 'mission', reason: `Schluesselwort: ${word[0].toLowerCase()}` }

  const full = context ? `${text}\n${String(context)}` : text
  if (FILE_HINT.test(full)) return { lane: 'quick', reason: 'Datei oder Code' }

  if (text.endsWith('?') || QUESTION_WORDS.test(text)) return { lane: 'chat', reason: 'Frage' }

  const action = text.match(ACTION_WORDS)
  if (action) return { lane: 'quick', reason: `Auftrag (${action[0]})` }
  if (INTENT_WORDS.test(text)) return { lane: 'quick', reason: 'Auftragsabsicht' }

  return { lane: 'chat', reason: 'Nachricht ohne Auftrag' }
}
