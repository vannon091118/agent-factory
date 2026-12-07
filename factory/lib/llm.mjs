// Modellaufruf mit Werkzeugschleife, Key-Rotation, Provider-Fallback und harter Schrittgrenze.
import { pickKey, observe, contextFits, keyId, keyCount, rpmLimitFor } from './router.mjs'
import { toolDefsFor } from './tools.mjs'
import { trace } from './trace.mjs'
import { createAdvance, keyWaitCapMs, resolveRoutes } from './llm/keys.mjs'
import { buildRequest, errorBody, usageTokens } from './llm/request.mjs'
import { runToolCalls } from './llm/tool-calls.mjs'
import { chatResult } from './llm/result.mjs'
import { chooseReasoningEffort, recordReasoningChoice } from './reasoning.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Eine Quelle der Wahrheit fuer die Prompt-Groesse: UTF-8-Bytes des ganzen
// Nachrichten-Arrays, nicht Zeichen. `content.length` oder ein einmal vor der
// Schleife gemessener Wert sind eine Luege ueber den aktuellen Prompt: der
// waechst durch FINAL_PROMPT, stepHook-Notizen, Assistant-Antworten und jedes
// Tool-Ergebnis. Wer damit routet, schickt einen zu kleinen Kontext an das
// naechste Modell und stirbt am Provider statt an einer sauberen Umleitung.
export function promptBytesOf(messages) {
  return Buffer.byteLength(JSON.stringify(Array.isArray(messages) ? messages : []), 'utf8')
}

const FINAL_PROMPT = [
  'Das Werkzeugbudget ist erschoepft. Rufe keine Tools mehr auf.',
  'Fasse jetzt die bereits gelesenen Befunde als vollstaendigen Report zusammen',
  'und beende mit genau einem gueltigen CONTRACT-JSON-Block gemaess Vorgabe.',
  'Fehlende Belege werden als offen markiert, nicht geraten.',
].join(' ')

// Transportfehler sind keine Modellschritte. Netzfehler, abgelehnte Schluessel,
// Limits und Antworten, die kein JSON sind, sagen nichts ueber das Modell aus —
// sie duerfen ihm deshalb auch kein Werkzeugbudget wegnehmen. Nach drei
// Versuchen ohne eine einzige Modellantwort ist der Provider kaputt, nicht der
// Auftrag: dann bricht der Aufruf mit `provider_unavailable` ab, statt ein
// leeres Ergebnis mit „Budget erschoepft" zu liefern.
const MAX_TRANSPORT_FAILURES = 3
const providerDown = (reason, extra = {}) => Object.assign(
  new Error(`Provider nicht erreichbar (${reason})`),
  { code: 'provider_unavailable', reason, ...extra },
)

export async function chat({ config, messages, model: wantedModel, providerId: pinnedProvider, allowGlobalBase = false, routes: routed = null, fallbackReason = null, maxSteps, limitRpm, role, jobId, sessionId = null, workspaceRoot = null, workspaceName = null, workspaceReadOnly = false, stepHook }) {
  // maxSteps: 0 ist ein gueltiger Auftrag — genau ein Completion ohne
  // Werkzeuge. Vorher fiel die 0 auf den Config-Default zurueck, und die
  // Direktantwort bekam sechs Tool-Runden plus Abschlussfloskel.
  const steps = maxSteps === undefined || maxSteps === null
    ? Number(config.maxSteps || 6)
    : Math.max(0, Number(maxSteps) || 0)
  const toolDefs = steps > 0 ? toolDefsFor(role) : []
  // Die Router-Rangfolge ist die Wahrheit. Nur ein direkter Aufruf ohne Liste
  // bekommt den gepinnten Einzelfall.
  const routes = resolveRoutes(routed, pinnedProvider, wantedModel, allowGlobalBase)
  if (!routes.length) {
    const error = new Error('keine Schluessel konfiguriert')
    error.code = 'no_key'
    throw error
  }

  if (routes[0].providerId !== pinnedProvider) {
    // Der Grund kommt vom Aufrufer: nach einem Contract-Advance ist die Route
    // gewechselt, weil das Modell keinen gueltigen Contract geliefert hat, und
    // nicht, weil ein Schluessel fehlt. Hartkodiertes 'no_key' war eine Luege
    // im Trace, kein Detail.
    await trace('routing.fallback', {
      jobId,
      role,
      von: pinnedProvider,
      nach: routes[0].providerId,
      grund: fallbackReason || 'no_key',
    })
  }

  const state = { routeIndex: 0, fallbacks: 0 }
  let content = ''
  let usage = null
  let usedKey = null
  let rotations = 0
  let lastProvider = routes[0].providerId
  let lastModel = routes[0].model
  // D2: Die Telemetrie gehoert zu dem Call, der rausging — nicht zu dem Array,
  // das danach noch Assistant-Antwort und Tool-Ergebnisse eingesammelt hat.
  // Deshalb wird die Groesse des letzten Requests gemerkt, nicht am Ende neu
  // gemessen und dem letzten Modell zugeordnet.
  let lastRequestBytes = null
  let lastSuccess = null
  const routeFailures = []
  const routeRotations = new Map()
  // A2: Ein Cooldown ist endlich. Genau ein Warteversuch, danach entscheidet
  // der Fehler; mehr waere ein haengender Job, kein geduldiger.
  let keyWaitUsed = false
  const keyWaitMaxMs = keyWaitCapMs(config)
  const routeKey = (route) => `${route.providerId}/${route.model.id}`

  const failedAttempt = (route, status, started) => {
    const rotated = status === 401 || status === 403 || status === 429
    routeFailures.push({
      provider: route.providerId,
      model: route.model.id,
      ok: false,
      status,
      ms: Date.now() - started,
      rotations: rotated ? 1 : 0,
      tokens: 0,
    })
    if (rotated) routeRotations.set(routeKey(route), (routeRotations.get(routeKey(route)) || 0) + 1)
  }

  const outcomesFor = (route, ok) => [
    ...routeFailures,
    ...(ok && lastSuccess
      ? [{
          provider: route.providerId,
          model: route.model.id,
          ok: true,
          status: 200,
          ms: lastSuccess.ms,
          tokens: lastSuccess.tokens,
          rotations: routeRotations.get(routeKey(route)) || 0,
        }]
      : []),
  ]

  const advance = createAdvance({ routes, state, jobId, role })

  let step = 1
  let finalAsked = false
  // Zaehlt Transportfehler, nicht Modellschritte. Getrennt von `step`, weil
  // `step` das Werkzeugbudget des Modells ist und ein 429 des Providers daran
  // nichts zu suchen hat.
  let transportFailures = 0
  const noteTransportFailure = async (route, reason, status, detail = {}) => {
    transportFailures += 1
    await trace('llm.transport_fehler', {
      jobId,
      role,
      provider: route.providerId,
      modell: route.model.id,
      grund: reason,
      status,
      versuch: transportFailures,
      max: MAX_TRANSPORT_FAILURES,
      ...detail,
    })
    if (transportFailures >= MAX_TRANSPORT_FAILURES) {
      throw providerDown(reason, { status, versuche: transportFailures })
    }
  }
  // Nach dem letzten Tool-Schritt bekommt das Modell genau eine Chance ohne
  // Tools. Sonst endet ein langer Rechercheauftrag mit leerem Content und
  // ohne CONTRACT, obwohl die Belege bereits im Kontext liegen.
  while (step <= steps + 1 && state.routeIndex < routes.length) {
    const finalOnly = step > steps
    if (finalOnly && !finalAsked && steps > 0 && messages.some((m) => m.role === 'tool')) {
      messages.push({ role: 'user', content: FINAL_PROMPT })
      finalAsked = true
      await trace('llm.finalize', { jobId, role, schritt: step })
    }
    // Mid-Turn: neue Board-Beitraege werden vor dem naechsten Modellschritt
    // eingespielt, nicht erst im naechsten Job. Ein einzelner Completion-Call
    // ohne Tool-Schritt kann naturgemaess nicht unterbrochen werden.
    if (stepHook) {
      const note = await stepHook()
      if (note) {
        messages.push({ role: 'user', content: note })
        await trace('board.midturn', { jobId, role, zeichen: note.length, schritt: step })
      }
    }
    const route = routes[state.routeIndex]
    // Frisch messen, nicht die Anfangshoehe: die Routing-Entscheidung gilt dem
    // Prompt, der jetzt rausgeht — mit allen Tool-Ergebnissen darin. Dieselbe
    // Zahl geht als `requestBytes` in den Request und in die Telemetrie.
    const requestBytes = promptBytesOf(messages)
    // Ohne Budget-Angabe kann `contextFits` nichts entscheiden: der Fallback
    // rechnet `bytes <= contextWindow * 4`, ohne Angabe also gegen 0. Ein
    // Modell ohne Daten wuerde damit jeden Prompt ablehnen; deshalb wird nur
    // geprueft, wenn es eine Angabe gibt.
    const hasBudget = Boolean(route.model?.capability) || Number(route.model?.contextWindow) > 0
    // Route 0 war frueher ausgenommen. [VERMUTUNG] Ob das Absicht war, steht
    // nirgends; beobachtbar war nur: der Prompt ging ungeprueft raus und der
    // Provider antwortete mit einem Fehler statt die Route zu wechseln. Geprueft
    // wird jetzt jede Route mit Budget-Angabe, jede Fallback-Route wie bisher.
    // Kleine Fallback-Kontexte duerfen den laufenden Job nicht zerschneiden:
    // die Rangfolge kennt kein Provider-Vorrecht.
    if ((hasBudget || state.routeIndex > 0) && !contextFits(route.model, requestBytes)) {
      if (!(await advance(route, 'context_too_small'))) break
      continue
    }

    let keyIndex
    try {
      keyIndex = await pickKey(rpmLimitFor(route.providerId, limitRpm), route.providerId)
    } catch (error) {
      // A2: Ein gesperrter Key ist kein Urteil ueber das Modell. Erst die
      // naechste Route der Rangfolge; ist die Kette erschoepft, einmal auf das
      // Ende des Cooldowns warten und die Kette erneut versuchen. `no_key` ist
      // dauerhaft und wartet nicht.
      if (await advance(route, error.code || 'no_key')) continue
      if (error.code === 'keys_busy' && !keyWaitUsed) {
        keyWaitUsed = true
        const retryAfterMs = Math.max(50, Number(error.waitMs) || 1000)
        const waitMs = Math.min(retryAfterMs, keyWaitMaxMs)
        await trace('routing.key_wait', {
          jobId,
          role,
          provider: route.providerId,
          waitMs,
          retryAfterMs,
          capMs: keyWaitMaxMs,
          grund: error.message,
        })
        await sleep(waitMs)
        state.routeIndex = 0
        continue
      }
      throw error
    }

    lastProvider = route.providerId
    lastModel = route.model
    usedKey = keyId(route.providerId, keyIndex)
    const started = Date.now()
    await trace('routing.pick', {
      jobId,
      role,
      key: usedKey,
      modell: route.model.id,
      provider: route.providerId,
      schritt: step,
    })

    lastRequestBytes = requestBytes
    let response
    let status = 0
    const lastUser = [...messages].reverse().find((msg) => msg.role === 'user')?.content || ''
    const reasoningEffort = chooseReasoningEffort({
      role,
      task: String(lastUser),
      provider: route.providerId,
      model: route.model.id,
      supportsThinking: route.model.capability?.supportsThinking === true,
    })
    recordReasoningChoice(jobId, reasoningEffort)
    try {
      const request = buildRequest({ route, keyIndex, messages, toolDefs, finalOnly, config, reasoningEffort })
      response = await fetch(request.url, request.init)
      status = response.status
    } catch (error) {
      await observe(route.providerId, keyIndex, { status: 0, ms: Date.now() - started, limit: limitRpm })
      failedAttempt(route, 0, started)
      await trace('llm.fehler', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        fehler: error.message,
      })
      // Ein Netzfehler ist ein Transportproblem: kein `step += 1`.
      await sleep(250)
      await noteTransportFailure(route, 'netz', 0, { fehler: error.message })
      continue
    }

    if (status === 401 || status === 403 || status === 429) {
      await observe(route.providerId, keyIndex, { status, ms: Date.now() - started, limit: limitRpm })
      failedAttempt(route, status, started)
      await trace('routing.rotation', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        status,
        hinweis: status === 429 ? 'Limit erreicht, naechster Schluessel' : 'Schluessel abgelehnt',
      })
      rotations += 1
      // Ein einzelner Key kann nicht rotieren. Dann ist der Fallback der
      // naechste sinnvolle Schritt, statt das RPM-Fenster leerlaufen zu lassen.
      // `advance` zaehlt den Wechsel aber, bevor es weiss, ob es eine naechste
      // Route gibt — ohne diese Pruefung stand `routeIndex` danach hinter dem
      // Ende der Liste und die Schleife brach still ab.
      if (keyCount(route.providerId) <= 1 && state.routeIndex + 1 < routes.length && await advance(route, status === 429 ? 'rpm_limit' : 'key_rejected')) {
        continue
      }
      await sleep(150)
      // 401/403/429 sind Schluessel- und Limitprobleme, keine Modellschritte.
      await noteTransportFailure(route, status === 429 ? 'rpm_limit' : 'key_rejected', status, { key: usedKey })
      continue
    }

    if (!response.ok) {
      await observe(route.providerId, keyIndex, { status, ms: Date.now() - started, limit: limitRpm })
      failedAttempt(route, status, started)
      const body = await errorBody(response)
      await trace('llm.fehler', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        status,
        body,
      })
      // Ein 5xx ist kein Modellfehler, sondern ein kaputter Provider. Er
      // eskaliert sofort auf die naechste Route, statt Schritte auf derselben
      // kaputten Route zu verbrennen. Ohne Alternative bleibt es beim Retry —
      // und der zaehlt als Transportfehler, nicht als Modellschritt.
      if (Number(status) >= 500 && state.routeIndex + 1 < routes.length && await advance(route, 'server_error')) continue
      await sleep(250)
      await noteTransportFailure(route, `http_${status}`, status)
    }

    let data
    try {
      data = await response.json()
    } catch {
      // Ohne observe bliebe der Inflight-Zaehler fuer immer stehen.
      await observe(route.providerId, keyIndex, { status, ms: Date.now() - started, limit: limitRpm })
      failedAttempt(route, status, started)
      await trace('llm.fehler', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        status,
        fehler: 'Antwort war kein JSON',
      })
      await sleep(150)
      await noteTransportFailure(route, 'kein_json', status)
      continue
    }
    usage = data.usage || usage
    const used = usageTokens(usage)
    lastSuccess = { route, ms: Date.now() - started, tokens: used }
    await observe(route.providerId, keyIndex, { status, ms: Date.now() - started, limit: limitRpm, tokens: used })
    await trace('routing.done', {
      jobId,
      role,
      key: usedKey,
      provider: route.providerId,
      modell: route.model.id,
      status,
      ms: Date.now() - started,
      tokens: used,
    })
    const message = data.choices?.[0]?.message || {}
    content = message.content || content
    const calls = message.tool_calls || []

    if (!calls.length) {
      return chatResult({
        content,
        usage,
        route,
        steps: step,
        key: usedKey,
        rotations,
        fallbacks: state.fallbacks,
        outcomes: outcomesFor(route, true),
      })
    }

    // Ein Provider darf trotz fehlender Tools Tool-Calls liefern. Dann nicht
    // ausfuehren: das Budget ist vorbei, der Contract bleibt ehrlich ungueltig.
    if (finalOnly) {
      return chatResult({
        content,
        usage,
        route,
        steps: step,
        key: usedKey,
        abgeschnitten: true,
        rotations,
        fallbacks: state.fallbacks,
        outcomes: outcomesFor(route, true),
      })
    }

    messages.push({ role: 'assistant', content: message.content || '', tool_calls: calls })

    await runToolCalls(calls, { messages, role, jobId, sessionId, workspaceRoot, workspaceName, workspaceReadOnly })
    step += 1
  }

  return chatResult({
    content,
    usage,
    route: { providerId: lastProvider, model: lastModel },
    steps,
    key: usedKey,
    abgeschnitten: true,
    rotations,
    fallbacks: state.fallbacks,
    outcomes: outcomesFor({ providerId: lastProvider, model: lastModel }, false),
    // D2: die Antwortgroesse in UTF-16-Zeichen sagt nichts ueber den Prompt.
    // Gemeldet wird die Groesse des letzten tatsaechlichen Requests. Nur wenn
    // kein Request rausging (Abbruch direkt an der Budget-Pruefung), gibt es
    // keinen Bezug und es wird der aktuelle Prompt gemessen.
    contextFits: contextFits(lastModel, lastRequestBytes === null ? promptBytesOf(messages) : lastRequestBytes),
  })
}
