// Ausfuehrung der Eingangsentscheidung. Die Regeln stehen in
// `./intake/classify.mjs` und sind rein; hier liegen Session-Lebenszyklus,
// Queue/Mission und der direkte Modellaufruf.
//
// Bisher startete jeder Composer-Turn eine Mission mit sieben Stufen — auch
// "was ist das fuer ein Fehler?" und "benenne die Variable um". Diese Datei
// entscheidet nicht mehr selbst; sie setzt die Entscheidung um:
//
//   chat    — eine Modellantwort, kein Job, keine Mission, keine Tools.
//   quick   — ein einzelner Job (Default editor), kein Manager-Baum, keine Stufen.
//   mission — die bestehende siebenstufige Mission mit Delegation und Gates.
import { chat } from './llm.mjs'
import { chooseRoute } from './model-router.mjs'
import { config } from './store.mjs'
import { enqueue } from './orchestrator.mjs'
import { startMission } from './mission.mjs'
import { appendSessionMessage, closeSession, createSession } from './session-repo.mjs'
import { trace } from './trace.mjs'
import { conflict } from './domain/errors.mjs'
import { classifyLane } from './intake/classify.mjs'

export { CHAT_MAX, LANES, classifyLane, classifyMissionShape, shapeGuide, suggestRole } from './intake/classify.mjs'

const CHAT_SYSTEM = [
  'Du bist Kuro, der Orchestrator der Factory. Der Nutzer spricht im Direktkanal mit dir, nicht mit einem Job.',
  'Antworte in der Sprache der Frage, knapp und konkret. Kein Contract, kein JSON, keine Rollenfloskel.',
  'Du hast in diesem Modus keine Werkzeuge und siehst keine Dateien. Was du nicht weisst, sagst du; rate nicht.',
  'Kleine Aufgaben nennt die Runtime als kurzen Job, grosse als Mission. Du musst keine Struktur vortaeuschen.',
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
  const sessionId = input.sessionId || null
  const project = String(input.project || '').trim().slice(0, 240)
  const workspace = String(input.workspace || '').trim()
  await trace('intake.lane', {
    lane: decision.lane,
    reason: decision.reason,
    zeichen: task.length,
    sessionId,
  })

  if (decision.lane === 'chat') {
    // Der Direktkanal gehoert zur Session. Beide Nachrichten werden vor der
    // Antwort geschrieben, damit ein Providerfehler den Nutzertext nicht aus
    // dem Verlauf loescht; die Antwort folgt direkt danach.
    const persist = deps.appendSessionMessage || appendSessionMessage
    try {
      if (sessionId) persist({ sessionId, role: 'user', body: task, meta: { lane: 'chat', context } })
      const answer = await (deps.answer || answerDirect)({ task, context, sessionId })
      if (sessionId) {
        persist({
          sessionId,
          role: 'assistant',
          body: answer.reply,
          meta: { lane: 'chat', model: answer.model, provider: answer.provider, ms: answer.ms, usage: answer.usage },
        })
      }
      return { lane: 'chat', reason: decision.reason, ...answer }
    } catch (error) {
      // Kein stiller Halbzustand: der Nutzer sieht den Fehler, der Text bleibt
      // als gesendet im Verlauf, die Antwort fehlt sichtbar.
      throw error
    }
  }

  // Job und Mission brauchen eine Akte. Sie entsteht aus dem Auftrag — und
  // wenn das Einreihen scheitert, wird sie geschlossen statt als leere aktive
  // Session liegen zu bleiben.
  const withSession = async (run) => {
    if (sessionId) return await run(sessionId)
    const session = (deps.createSession || createSession)({ name: task.slice(0, 80), project, workspace })
    try {
      return await run(session.id)
    } catch (error) {
      try { (deps.closeSession || closeSession)(session.id) } catch {}
      throw error
    }
  }

  if (decision.lane === 'quick') {
    const job = await withSession((wantedSession) => (deps.enqueue || enqueue)({
      // Die Lane hat bereits eine passende Rolle vorgeschlagen; ein explizit
      // gesetzter role-Wert des Nutzers gewinnt weiterhin.
      role: String(input.role || '').trim() || decision.role || 'editor',
      task,
      context,
      sessionId: wantedSession,
      workspace,
    }))
    return { lane: 'quick', reason: decision.reason, job }
  }

  const started = await withSession((wantedSession) => (deps.startMission || startMission)({
    goal: [task, context].filter(Boolean).join('\n\n'),
    sessionId: wantedSession,
  }))
  return { lane: 'mission', reason: decision.reason, ...started }
}
