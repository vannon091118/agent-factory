// Eingangskontrolle: wie viel Maschine eine Anfrage bekommt.
//
// Bisher startete jeder Composer-Turn eine Mission mit sieben Stufen — auch
// "was ist das fuer ein Fehler?" und "benenne die Variable um". Das ist die
// falsche Line fuer die Frage und fuer den kleinen Auftrag. Diese Datei
// entscheidet vor der Queue, welche der drei Lines laeuft:
//
//   chat    — eine Modellantwort, kein Job, keine Mission, keine Tools.
//   quick   — ein einzelner Job (Default editor), kein Manager-Baum, keine Stufen.
//   mission — die bestehende siebenstufige Mission mit Delegation und Gates.
//
// Die Entscheidung ist deterministisch und ohne DB/Netz pruefbar. Der Nutzer
// kann sie mit `mode` ueberstimmen; Autonomie heisst Default, nicht Zwang.
import { chat } from './llm.mjs'
import { chooseRoute } from './model-router.mjs'
import { config } from './store.mjs'
import { enqueue } from './orchestrator.mjs'
import { startMission } from './mission.mjs'
import { createSession } from './session-repo.mjs'
import { trace } from './trace.mjs'
import { badRequest, conflict } from './domain/errors.mjs'

export const LANES = Object.freeze(['chat', 'quick', 'mission'])

// Ein Auftrag, der mehrere Schritte, Rollen oder eine Abnahme braucht. Die
// Woerter sind absichtlich konservativ: ein falsches "mission" kostet Zeit,
// ein falsches "quick" kostet Vertrauen.
const MISSION_WORDS = /\b(mission|stufen?|pipeline|mehrere|mehrschritt\w*|plan|architektur|refactor\w*|migrat\w*|deploy\w*|release|audit|komplett\w*|umfassend\w*|schwarm|agenten|ganze[srn]?)\b/i

// Code im Text heisst: die Antwort braucht Werkzeuge. Der Chat-Modus hat keine,
// also ist das ein kurzer Job und keine Direktantwort.
const FILE_HINT = /`|\.(?:mjs|js|json|md|ts|tsx|css|html|yml|yaml|sh)\b/i

const QUESTION_WORDS = /^(was|wer|wie|warum|wieso|weshalb|welche[srn]?|wo|wann|kannst du|kann man|gibt es|ist es|sind wir|erkl[äa]r\w*|zeig\w*|status|wie ?viel)\b/i
const ACTION_WORDS = /\b(fix\w*|reparier\w*|änder\w*|aender\w*|change|rename|update|aktualisier\w*|setz\w*|ergänz\w*|ergaenz\w*|add|hinzufüg\w*|entfern\w*|lösch\w*|loesch\w*|schreib\w*|bau\w*|implementier\w*|installier\w*|starte|stoppe|prüf\w*|pruef\w*|teste|commit|push)\b/i

// Reine Entscheidung. Wirft nur bei fehlendem Auftrag — alles andere ist eine
// gueltige Anfrage, auch wenn sie unsinnig ist.
export function classifyLane({ task, context = '', mode = '', role = '' } = {}) {
  const text = String(task || '').trim()
  if (!text) throw badRequest('Auftrag fehlt')
  const chosen = String(mode || '').trim().toLowerCase()
  if (chosen) {
    if (!LANES.includes(chosen)) {
      throw badRequest(`mode muss ${LANES.join(', ')} sein`)
    }
    return { lane: chosen, reason: 'explizit', signals: ['mode'] }
  }
  if (String(role || '').trim().toLowerCase() === 'orchestrator') {
    return { lane: 'mission', reason: 'Rolle orchestrator', signals: ['role'] }
  }
  const full = context ? `${text}\n${String(context)}` : text
  const signals = []
  if (full.length > 600 || full.split('\n').length > 5 || full.includes('```')) signals.push('umfang')
  const word = full.match(MISSION_WORDS)
  if (word) signals.push(`wort:${word[0].toLowerCase()}`)
  if (signals.length) return { lane: 'mission', reason: signals.join(', '), signals }

  if (FILE_HINT.test(full)) return { lane: 'quick', reason: 'Datei oder Code', signals: ['datei'] }

  const short = text.length <= 280
  if (short && (text.endsWith('?') || QUESTION_WORDS.test(text))) {
    return { lane: 'chat', reason: 'Frage', signals: ['frage'] }
  }
  if (short) {
    const action = text.match(ACTION_WORDS)
    return {
      lane: 'quick',
      reason: action ? `kurzer Auftrag (${action[0]})` : 'kurzer Auftrag',
      signals: ['kurz'],
    }
  }
  return { lane: 'mission', reason: 'Default: Umfang braucht Stufen', signals: ['default'] }
}

// Nur klassifizieren, nichts anlegen — fuer die Lane-Anzeige im Composer.
export function previewIntake(input = {}) {
  return classifyLane(input)
}

const CHAT_SYSTEM = [
  'Du bist die Direktantwort der Factory. Der Nutzer chattet mit dir, nicht mit einem Job.',
  'Antworte in der Sprache der Frage, knapp und konkret. Kein Contract, kein JSON, keine Rollenfloskel.',
  'Du hast in diesem Modus keine Werkzeuge und siehst keine Dateien. Was du nicht weisst, sagst du; rate nicht.',
  'Fuer Arbeit am Code verweist du auf einen Auftrag — der laeuft als kurzer Job oder Mission.',
].join(' ')

// Eine Modellantwort ohne Werkzeugschleife. Der Key-Router und die
// Provider-Fallbacks bleiben dieselben wie im Job; nur die Stufen entfallen.
async function answerDirect({ task, context, sessionId }) {
  const selection = chooseRoute({ role: 'assistant', task, config })
  const routes = selection?.routes || []
  if (!routes.length) throw conflict('Kein Modell mit Key fuer die Direktantwort')
  const started = Date.now()
  const response = await chat({
    config,
    messages: [
      { role: 'system', content: CHAT_SYSTEM },
      { role: 'user', content: context ? `${task}\n\nKontext:\n${context}` : task },
    ],
    routes,
    role: 'assistant',
    maxSteps: 0,
    limitRpm: Number(config.rpmLimit || 40),
    jobId: null,
    sessionId: sessionId || null,
  })
  const reply = String(response.content || '').trim()
  if (!reply) throw conflict('Modell lieferte eine leere Direktantwort')
  const ms = Date.now() - started
  await trace('intake.answered', { ms, model: response.model, provider: response.provider, zeichen: reply.length })
  return { reply, model: response.model, provider: response.provider, ms, usage: response.usage || null }
}

// Fuehrt die gewaehlte Line aus. `deps` existiert fuer Tests: die Verzweigung
// soll ohne Modell, Queue und Mission pruefbar sein.
export async function runIntake(input = {}, deps = {}) {
  const decision = classifyLane(input)
  const task = String(input.task || '').trim()
  const context = String(input.context || '').trim()
  let sessionId = input.sessionId || null
  // Chat braucht keine Akte. Job und Mission schon — und der Nutzer soll
  // dafuer kein Formular ausfuellen: die Session entsteht aus dem Auftrag.
  if (!sessionId && decision.lane !== 'chat') {
    sessionId = (deps.createSession || createSession)({ name: task.slice(0, 80) }).id
  }
  await trace('intake.lane', {
    lane: decision.lane,
    reason: decision.reason,
    zeichen: task.length,
    sessionId,
  })

  if (decision.lane === 'chat') {
    const answer = await (deps.answer || answerDirect)({ task, context, sessionId })
    return { lane: 'chat', reason: decision.reason, signals: decision.signals, ...answer }
  }

  if (decision.lane === 'quick') {
    const job = await (deps.enqueue || enqueue)({
      role: String(input.role || '').trim() || 'editor',
      task,
      context,
      sessionId,
      workspace: String(input.workspace || '').trim(),
    })
    return { lane: 'quick', reason: decision.reason, signals: decision.signals, job }
  }

  const started = await (deps.startMission || startMission)({
    goal: [task, context].filter(Boolean).join('\n\n'),
    sessionId,
  })
  return { lane: 'mission', reason: decision.reason, signals: decision.signals, ...started }
}
