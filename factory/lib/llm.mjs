// Modellaufruf mit Werkzeugschleife, Key-Rotation, Provider-Fallback und harter Schrittgrenze.
import { pickKey, observe, contextFits, keyId, keyCount, rpmLimitFor } from './router.mjs'
import { toolDefsFor } from './tools.mjs'
import { contractOrNull, resolveCapabilities } from './tools/defs.mjs'
import { phaseForJob } from './tools/job-phase.mjs'
import { emitEvent } from './events/emit.mjs'
import { trace } from './trace.mjs'
import { createAdvance, keyWaitCapMs, resolveRoutes } from './llm/keys.mjs'
import { buildRequest, usageTokens } from './llm/request.mjs'
import { runToolCalls } from './llm/tool-calls.mjs'
import { guardRouteTools } from './llm/tool-guard.mjs'
import { chatResult } from './llm/result.mjs'
import { chooseReasoningEffort, recordReasoningChoice } from './reasoning.mjs'
import { compressTurnMessages, maybeCompressOnModelSwitch } from './context-compression.mjs'
import { badRequest, keyRejected, keysBusy, providerDown } from './llm/errors.mjs'
import { SERVER_RULE, attemptBudget, classifyStatus } from './llm/status.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Eine Zeile, damit llm.mjs und die Provider-Schicht dieselbe Auflosung sehen.
// `phase` kommt nicht vom Modell, sondern aus der Mission-Stage des Jobs;
// ohne Mission entscheidet der gespeicherte Contract.
function resolveCapabilitySet(role, contract, phase = null) {
  return resolveCapabilities({ role, contract, phase: phase || undefined })
}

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
export async function chat({ config, messages, model: wantedModel, providerId: pinnedProvider, allowGlobalBase = false, routes: routed = null, fallbackReason = null, maxSteps, limitRpm, role, jobId, agentId = null, contract = null, sessionId = null, workspaceRoot = null, workspaceName = null, workspaceReadOnly = false, stepHook }) {
  // maxSteps: 0 ist ein gueltiger Auftrag — genau ein Completion ohne
  // Werkzeuge. Vorher fiel die 0 auf den Config-Default zurueck, und die
  // Direktantwort bekam sechs Tool-Runden plus Abschlussfloskel.
  const steps = maxSteps === undefined || maxSteps === null
    ? Number(config.maxSteps || 6)
    : Math.max(0, Number(maxSteps) || 0)
  // Capability-Aufloesung: Rolle, tatsaechliche Mission-Stage (Fallback:
  // Contract) und Contract-Version. Dieselbe Funktion prueft execTool
  // serverseitig; sie ist die einzige Quelle.
  const jobContract = contractOrNull(contract)
  const actualPhase = jobId ? phaseForJob(jobId) : null
  const capability = resolveCapabilitySet(role, jobContract, actualPhase)
  const toolDefs = steps > 0 ? toolDefsFor(role, { contract: jobContract, phase: actualPhase || undefined }) : []
  if (steps > 0 && jobId) {
    emitEvent('capability.resolved', {
      jobId,
      role: capability.role,
      phase: capability.phase,
      contractVersion: capability.contractVersion,
      tools: capability.tools,
    }, { correlationId: sessionId || jobId })
  }
  // Die Router-Rangfolge ist die Wahrheit. Nur ein direkter Aufruf ohne Liste
  // bekommt den gepinnten Einzelfall.
  let routes = resolveRoutes(routed, pinnedProvider, wantedModel, allowGlobalBase)
  if (!routes.length) {
    const error = new Error('keine Schluessel konfiguriert')
    error.code = 'no_key'
    throw error
  }
  // Ein Turn mit Werkzeugen braucht eine Route, die sie aufrufen kann. Die
  // Pruefung sitzt vor dem ersten Request: danach waere sie eine Erklaerung,
  // kein Schutz. Ohne Werkzeugbedarf bleibt die Rangfolge unveraendert.
  routes = await guardRouteTools({ routes, needsTools: toolDefs.length > 0, role, jobId })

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
  // A2/O9: Warten ist endlich, aber ein Versuch reicht fuer eine Welle nicht.
  // Bei 100 Aufrufen je Minute treffen die ueberzaehligen Anfragen alle am
  // Fensterrand auf, und wer dort den Slot verliert, braucht einen zweiten
  // Versuch — kein neues Fenster. Deshalb ein Gesamtbudget (`keyWaitCapMs`)
  // statt eines einzelnen Versuchs; Versuchsanzahl und Budget halten den
  // Aufruf zusammen endlich.
  const KEY_WAIT_ATTEMPTS = 8
  let keyWaits = 0
  let keyWaitSpentMs = 0
  // Ein 429 ist eine Aussage des Providers: die Route ist gedrosselt und wird
  // nicht dadurch frei, dass man sie wiederholt anfragt. Dort bleibt es bei
  // einem Warteversuch und danach bei der naechsten Route. Mehrere Versuche
  // gelten fuer das volle Fenster vor dem Request (viele Wartende, ein Slot).
  let limitSeen = false
  const keyWaitMaxMs = keyWaitCapMs(config)
  const routeKey = (route) => `${route.providerId}/${route.model.id}`

  const failedAttempt = (route, status, started) => {
    // Auch hier keine eigene Statusliste: Rotation ist eine Tabellenaktion.
    const action = classifyStatus(status).action
    const rotated = action === 'rotate' || action === 'limit'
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

  const rawAdvance = createAdvance({ routes, state, jobId, role })
  // Vor jedem Wechsel auf eine andere Route wird der Kompressionsstatus der
  // Session gelesen: 0 = nicht anfassen, 1 = Agentenkontext verdichten. Das
  // passiert nur, wenn tatsaechlich ein naechstes Modell existiert. Der
  // Statuscheck und die Buchhaltung liegen in context-compression.mjs.
  const advance = async (from, reason) => {
    const next = routes[state.routeIndex + 1]
    if (next) {
      try {
        await maybeCompressOnModelSwitch({
          messages, sessionId, jobId, agentId, role,
          model: next.model, reason: String(reason || 'model_switch'),
        })
      } catch (error) {
        // Eine fehlgeschlagene Verdichtung darf den Wechsel nicht verhindern.
        await trace('compression.error', {
          jobId, role, sessionId: sessionId || null,
          wechsel: reason || null, fehler: error.message,
        })
      }
    }
    return rawAdvance(from, reason)
  }

  let step = 1
  let finalAsked = false
  // Ein Zaehler je Fehlercode, Budget aus der Tabelle. Vorher lagen zwei
  // getrennte Zaehler (`transportFailures`, `limitFailures`) und drei Zahlen
  // (3 Versuche, 250 ms, 150 ms) hier — die Tabelle besitzt beides.
  const attempts = {}
  // Abgelehnte Schluessel dieses Aufrufs (Key-ID -> Status/Body). Kein Zustand
  // ueber Aufrufe hinweg, keine zweite Wahrheit: 401/403 sagen etwas ueber den
  // Schluessel, `keys_busy` sagt etwas ueber das Fenster.
  const rejections = new Map()
  const bump = (rule) => {
    attempts[rule.code] = (attempts[rule.code] || 0) + 1
    return attempts[rule.code]
  }
  const noteTransportFailure = async (route, reason, status, detail = {}, rule = classifyStatus(status)) => {
    const versuch = bump(rule)
    const max = attemptBudget(rule, keyCount(route.providerId))
    await trace('llm.transport_fehler', {
      jobId,
      role,
      provider: route.providerId,
      modell: route.model.id,
      grund: reason,
      status,
      versuch,
      max,
      ...detail,
    })
    if (versuch >= max) {
      throw providerDown(reason, { status, versuche: versuch })
    }
  }
  // Sobald jeder Schluessel des Providers abgelehnt wurde, ist der Cooldown die
  // Folge und nicht die Ursache. Vorher endete ein 401 als `keys_busy (cool:<ms>)`
  // — der Providertext lag nur im Trace, und ein toter Key sah aus wie ein
  // volles RPM-Fenster. Live am 07.12.2026 genau so aufgetreten.
  // `requireAll: false` fuer den Cooldown-Fall: wenn gar kein Key mehr greift,
  // ist eine vorhandene Ablehnung die bessere Auskunft als "Fenster voll" —
  // sonst verliert eine Mischung aus 429 und 401 die Auth-Aussage.
  const rejectionFor = (route, { requireAll = true } = {}) => {
    const total = keyCount(route.providerId)
    if (!total) return null
    let last = null
    let found = 0
    for (let i = 0; i < total; i += 1) {
      const entry = rejections.get(keyId(route.providerId, i))
      if (entry) { found += 1; last = entry } else if (requireAll) return null
    }
    if (!found) return null
    return keyRejected(last.status, last.body, `${route.providerId}/${route.model.id}`)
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
    // Turn-Ebene: erst verdichten, dann messen. Die Turn-Schwelle liegt unter
    // der Agent-Schwelle; ein kurzer Prompt wird nicht angefasst. Der Status
    // der Session entscheidet, ob das ueberhaupt passieren darf.
    try {
      await compressTurnMessages({
        messages, sessionId, jobId, agentId, role,
        model: route.model, reason: 'turn_round',
      })
    } catch (error) {
      await trace('compression.error', {
        jobId, role, sessionId: sessionId || null,
        ebene: 'turn', fehler: error.message,
      })
    }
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
      if (error.code === 'keys_busy') {
        const rejected = rejectionFor(route, { requireAll: false })
        if (rejected) throw rejected
      }
      // A2: Ein gesperrter Key ist kein Urteil ueber das Modell. Ein kurzer
      // Cooldown ist aber auch kein Grund, die naechste Route zu verbrauchen:
      // erst abwarten, dann wechseln. Vorher zaehlte `advance('keys_busy')` den
      // Wechsel, bevor der Key wieder frei war — die Folgeroute bekam nie einen
      // Request, und der Job endete mit dem Limitfehler der ersten Route.
      // Nach einem HTTP-Fehler ist Warten keine Diagnose: sonst zieht der
      // Wartepfad die Kette auf Route 0 zurueck, der Transportzaehler kommt nie
      // auf drei und ein toter Provider endet als "alle Schluessel gesperrt".
      if (error.code === 'keys_busy' && keyWaits < (limitSeen ? 1 : KEY_WAIT_ATTEMPTS)) {
        const retryAfterMs = Math.max(50, Number(error.waitMs) || 1000)
        // Der Rest des Budgets ist die Obergrenze fuer diesen Versuch. Ist er
        // aufgebraucht, entscheidet der Fehler wie bisher.
        const waitMs = Math.min(retryAfterMs, keyWaitMaxMs - keyWaitSpentMs)
        if (waitMs >= 50) {
          keyWaits += 1
          keyWaitSpentMs += waitMs
          await trace('routing.key_wait', {
            jobId,
            role,
            provider: route.providerId,
            waitMs,
            retryAfterMs,
            capMs: keyWaitMaxMs,
            verbrauchtMs: keyWaitSpentMs,
            versuch: keyWaits,
            maxVersuche: KEY_WAIT_ATTEMPTS,
            grund: error.message,
          })
          await sleep(waitMs)
          // Kein Ruecksprung auf Route 0: der Wechsel war eine Entscheidung,
          // kein Zwischenstand. Ein Reset verwarf den Fortschritt und liess
          // denselben Aufruf nach dem Warten wieder auf der gedrosselten
          // ersten Route landen (belegt: 56,6 s Wartezeit auf ein 60-s-Fenster,
          // das der Provider laengst mit 429 beantwortet hatte).
          continue
        }
      }
      // `no_key` ist dauerhaft und wartet nicht: naechster Kandidat.
      if (await advance(route, error.code || 'no_key')) continue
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
    // Reasoning-Stufe pro Aufruf. Ohne belegte Capability bleibt das Feld leer:
    // ein unbekanntes Feld an einem Modell ohne Support ist ein Providerfehler.
    // Die Stufe wird am Job vermerkt, damit der Ledger sie spaeter vergleichen
    // kann statt sie zu raten.
    const lastUser = [...messages].reverse().find((msg) => msg.role === 'user')?.content || ''
    const reasoningEffort = chooseReasoningEffort({
      role,
      task: String(lastUser),
      provider: route.providerId,
      model: route.model.id,
      supportsThinking: route.model.capability?.supportsThinking === true,
      // Nennt die Capability erlaubte Stufen, wird darauf abgebildet: NVIDIA
      // fuehrt fuer mehrere Modelle `none|low|high`, `medium` waere dort ein 400.
      allowedEfforts: route.model.capability?.reasoningEfforts || null,
    })
    recordReasoningChoice(jobId, reasoningEffort)
    let response
    let status = 0
    try {
      const request = buildRequest({ route, keyIndex, messages, toolDefs, finalOnly, config, reasoningEffort })
      response = await fetch(request.url, request.init)
      status = response.status
    } catch (error) {
      // `park` kommt aus der Tabellenzeile: ein Netzfehler gehoert dem Provider,
      // nicht dem Schluessel — sonst parkt der Key und der zweite Versuch findet
      // keinen Schluessel statt einen zweiten Request.
      const netzRule = classifyStatus(0)
      await observe(route.providerId, keyIndex, { status: 0, ms: Date.now() - started, limit: limitRpm, park: netzRule.park })
      failedAttempt(route, 0, started)
      await trace('llm.fehler', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        fehler: error.message,
      })
      // Ein Netzfehler ist ein Transportproblem: kein `step += 1`.
      await sleep(netzRule.backoffMs)
      await noteTransportFailure(route, 'netz', 0, { fehler: error.message }, netzRule)
      continue
    }

    // Der Body wird genau einmal gelesen. Vorher las der 5xx-Zweig `errorBody`,
    // danach scheiterte `response.json()` am verbrauchten Stream und meldete
    // "kein JSON" — der Providerfehler war damit unlesbar.
    const rawBody = await response.text().catch(() => '')

    // Eine Tabelle entscheidet, was der Status bedeutet (`llm/status.mjs`).
    // Hier steht nur noch, was mit der Aktion zu tun ist — keine zweite
    // Klassifikation, kein zweites Exit-Mapping.
    const rule = classifyStatus(status)
    // Ein 429 ist eine Aussage ueber die Route. Ab hier hoechstens ein
    // Warteversuch, danach entscheidet die Rangfolge; der Cooldown des
    // Schluessels ist kein Grund, dieselbe gedrosselte Route zu wiederholen.
    if (rule.kind === 'limit') limitSeen = true
    if (rule.kind === 'auth' || rule.kind === 'limit') {
      // Der Providertext geht mit in den Key-Zustand: ohne ihn nennt `pickKey`
      // beim naechsten Mal nur "HTTP 401" und nicht "Invalid JWT". Ein Limit
      // hat keinen Keytext — dort bleibt es leer.
      await observe(route.providerId, keyIndex, {
        status,
        ms: Date.now() - started,
        limit: limitRpm,
        park: rule.park,
        body: rule.kind === 'limit' ? '' : rawBody.slice(0, 300),
      })
      failedAttempt(route, status, started)
      // Den Providertext sichern: er ist die einzige Auskunft, die ein toter
      // Key hergibt. 429 hat keinen Keytext — dort bleibt es beim Limitpfad.
      const rejectedBody = rule.kind === 'limit' ? '' : rawBody.slice(0, 300)
      await trace('routing.rotation', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        status,
        hinweis: rule.kind === 'limit' ? 'Limit erreicht, naechster Schluessel' : 'Schluessel abgelehnt',
        ...(rejectedBody ? { body: rejectedBody } : {}),
      })
      rotations += 1
      await sleep(rule.backoffMs)
      // Bei einem Limit ist die naechste Route der naechste sinnvolle Schritt,
      // nicht das Warten auf den eigenen Cooldown: der Grund im Trace bleibt
      // `rpm_limit`. Vorher galt das nur fuer einen einzelnen Schluessel; mit
      // mehreren Schluesseln wartete der Aufruf 3 s auf denselben gedrosselten
      // Provider, obwohl die Rangfolge bereits eine freie Route hatte.
      if (rule.kind === 'limit' && state.routeIndex + 1 < routes.length && await advance(route, 'rpm_limit')) {
        continue
      }
      // Sind danach alle Schluessel dieses Providers abgelehnt, ist der Fehler
      // die Ablehnung selbst: kein Transportfehler, kein Cooldown, kein Retry.
      // Vorher sammelten 401er Transportfehler, bis `provider_unavailable` kam —
      // ein toter Key sah aus wie ein kaputter Provider.
      if (rule.kind === 'auth') {
        rejections.set(usedKey, { status, body: rejectedBody })
        const rejected = rejectionFor(route)
        if (rejected) {
          if (state.routeIndex + 1 < routes.length && await advance(route, 'key_rejected')) continue
          throw rejected
        }
      }
      // 401/403/429 sind Schluessel- und Limitprobleme, keine Modellschritte.
      if (rule.kind === 'limit') {
        // Ein Umlauf je Schluessel, dann ist das Fenster die Auskunft. Vorher
        // zaehlte ein 429 als Transportfehler und endete als
        // `provider_unavailable (rpm_limit)` — ein Limit als Ausfall.
        if (bump(rule) > attemptBudget(rule, keyCount(route.providerId))) {
          throw keysBusy(`rpm_limit ${route.providerId}`)
        }
        continue
      }
      // Eine Ablehnung ist kein Transportfehler: der naechste Schluessel bekommt
      // seinen Versuch. Vorher zaehlte sie Richtung `provider_unavailable` und
      // ein 401 mit zwei Keys endete als "Provider nicht erreichbar".
      continue
    }

    if (!response.ok) {
      // `park: false`: ein 5xx gehoert dem Provider, nicht dem Schluessel. Ohne
      // das parkte der Key 1500 ms, `pickKey` warf `keys_busy`, und der Job
      // starb nach einem einzigen Request an einem transienten 503.
      await observe(route.providerId, keyIndex, { status, ms: Date.now() - started, limit: limitRpm, park: rule.park })
      failedAttempt(route, status, started)
      const body = rawBody.slice(0, 300)
      await trace('llm.fehler', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        status,
        body,
      })
      // 400/404/422: der Request ist falsch, nicht der Provider. Wiederholen
      // wiederholt nur den Fehler, und ein Cooldown macht daraus ein Limit —
      // genau die Verwechslung, die fuer 401 behoben wurde, eine Klasse daneben.
      if (rule.action === 'fail') {
        // Nicht jede Ablehnung ist ein 4xx: was die Tabelle nicht kennt (3xx, 1xx),
        // wirft `unexpected` mit Exit 99 — sonst behauptet der Aufruf
        // `bad_request` (89), waehrend die Tabelle 99 sagt.
        if (rule.code === 'bad_request') throw badRequest(status, body)
        throw Object.assign(
          new Error(`unerwarteter Status ${status}${body ? `: ${body}` : ''}`),
          { code: rule.code, status, body },
        )
      }
      // Ein 5xx ist kein Modellfehler, sondern ein kaputter Provider: mit einer
      // Alternative wird sofort gewechselt, ohne Alternative bleibt es beim
      // Retry — der zaehlt als Transportfehler, nicht als Modellschritt, und
      // nach drei Versuchen ohne Modellantwort bricht der Aufruf mit
      // `provider_unavailable` ab. Wichtig ist das `continue`: ein Fehlerbody
      // ist keine Antwort, sonst gilt ein gescheiterter Job als fertig.
      if (rule.action === 'retry' && state.routeIndex + 1 < routes.length && await advance(route, 'server_error')) continue
      await sleep(rule.backoffMs)
      await noteTransportFailure(route, `http_${status}`, status, {}, rule)
      continue
    }

    let data
    try {
      data = JSON.parse(rawBody)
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
      // Eine Antwort ohne JSON ist ein Providerproblem, kein "unbekannter
      // Status": desselben Budget wie 5xx, sonst kostet ein kaputter Body den
      // Job nach einem Versuch.
      const keinJson = SERVER_RULE
      await sleep(keinJson.backoffMs)
      await noteTransportFailure(route, 'kein_json', status, {}, keinJson)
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
