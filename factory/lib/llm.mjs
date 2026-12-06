// Modellaufruf mit Werkzeugschleife, Key-Rotation, Provider-Fallback und harter Schrittgrenze.
import { pickKey, observe, contextFits, keyValueFor, keyId, keyCount, rpmLimitFor } from './router.mjs'
import { authHeaders, getProvider, isRoutableModel, providerModel, routableProvider } from './providers.mjs'
import { toolDefsFor, execTool } from './tools.mjs'
import { trace } from './trace.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const FINAL_PROMPT = [
  'Das Werkzeugbudget ist erschoepft. Rufe keine Tools mehr auf.',
  'Fasse jetzt die bereits gelesenen Befunde als vollstaendigen Report zusammen',
  'und beende mit genau einem gueltigen CONTRACT-JSON-Block gemaess Vorgabe.',
  'Fehlende Belege werden als offen markiert, nicht geraten.',
].join(' ')

// S1: Der Executor waehlt nicht. Er bekommt die Rangfolge vom Router
// (`chooseRoute().routes`) und arbeitet sie der Reihe nach ab. Diese Funktion
// loest nur den Einzelfall ohne Router-Liste auf: ein gepinntes Modell, kein
// Fallback-Provider, keine zweite Sortierung nach Rohgewicht.
function pinnedRoute(providerId, wantedModel, allowGlobalBase = false) {
  const provider = getProvider(providerId)
  // Dieselbe Regel wie der Scan: keylos ist ausfuehrbar, keylos ohne Pool nicht.
  if (!routableProvider(provider)) return []
  let model = providerModel(provider, wantedModel || undefined, undefined, allowGlobalBase)
  // Ein unbekanntes Pin-Modell darf nicht still auf das Default-Modell
  // zurueckfallen, nur weil dieses im Pool liegt.
  if (wantedModel && (!model.valid || !isRoutableModel(model))) model = null
  if (!model?.id || !isRoutableModel(model)) return []
  return [{ providerId, model }]
}

export async function chat({ config, messages, model: wantedModel, providerId: pinnedProvider, allowGlobalBase = false, routes: routed = null, fallbackReason = null, maxSteps, limitRpm, role, jobId, sessionId = null, workspaceRoot = null, workspaceName = null, workspaceReadOnly = false, stepHook }) {
  const steps = Number(maxSteps || config.maxSteps || 6)
  const toolDefs = toolDefsFor(role)
  // Die Router-Rangfolge ist die Wahrheit. Nur ein direkter Aufruf ohne Liste
  // bekommt den gepinnten Einzelfall.
  const routes = Array.isArray(routed) && routed.length
    ? routed
    : pinnedRoute(pinnedProvider, wantedModel, allowGlobalBase)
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

  const promptBytes = Buffer.byteLength(JSON.stringify(messages), 'utf8')
  let routeIndex = 0
  let content = ''
  let usage = null
  let usedKey = null
  let rotations = 0
  let fallbacks = 0
  let lastProvider = routes[0].providerId
  let lastModel = routes[0].model
  let lastSuccess = null
  const routeFailures = []
  const routeRotations = new Map()
  // A2: Ein Cooldown ist endlich. Genau ein Warteversuch, danach entscheidet
  // der Fehler; mehr waere ein haengender Job, kein geduldiger.
  let keyWaitUsed = false
  // Der Deckel ist eine Obergrenze, nicht die Wartezeit. Die konkrete Dauer
  // kommt aus dem RPM-Fenster (`error.waitMs`); eine feste 5000ms-Zahl ist keine
  // Aussage ueber ein 60-s-Fenster und laesst legitime Wellen mit Exit 3 sterben.
  // `FACTORY_KEY_WAIT_MS` ist der Betriebs-/Test-Schalter fuer die Obergrenze.
  const keyWaitMaxMs = Math.max(50, Number(process.env.FACTORY_KEY_WAIT_MS || config.keyWaitMs || 60000))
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

  const advance = async (from, reason) => {
    routeIndex += 1
    const next = routes[routeIndex]
    if (!next) return false
    fallbacks += 1
    await trace('routing.fallback', {
      jobId,
      role,
      von: from.providerId,
      nach: next.providerId,
      vonModell: from.model.id,
      nachModell: next.model.id,
      grund: reason,
    })
    return true
  }

  let step = 1
  let finalAsked = false
  // Nach dem letzten Tool-Schritt bekommt das Modell genau eine Chance ohne
  // Tools. Sonst endet ein langer Rechercheauftrag mit leerem Content und
  // ohne CONTRACT, obwohl die Belege bereits im Kontext liegen.
  while (step <= steps + 1 && routeIndex < routes.length) {
    const finalOnly = step > steps
    if (finalOnly && !finalAsked) {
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
    const route = routes[routeIndex]
    // Kleine Fallback-Kontexte duerfen den laufenden Job nicht zerschneiden.
    // Das gilt fuer jede Route nach der ersten, auch innerhalb desselben
    // Providers: die Rangfolge kennt kein Provider-Vorrecht.
    if (routeIndex > 0 && !contextFits(route.model, promptBytes)) {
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
        routeIndex = 0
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

    let response
    let status = 0
    try {
      response = await fetch(`${route.model.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(route.model.auth, keyValueFor(route.providerId, keyIndex), route.model.headers),
        },
        body: JSON.stringify({
          model: route.model.id,
          messages,
          ...(finalOnly || route.model.supportsTools === false ? {} : { tools: toolDefs, tool_choice: 'auto' }),
          // Die Registry reserviert Output innerhalb des Kontextfensters;
          // maxOutputTokens allein kann bei kleinen lokalen Fenstern zu gross
          // sein. max_tokens ist die tatsaechliche Reservierung.
          max_tokens: Number(route.model.capability?.outputReservation) > 0
            ? Math.trunc(Number(route.model.capability.outputReservation))
            : route.model.maxTokens || 8192,
        }),
        signal: AbortSignal.timeout(Number(config.requestTimeoutMs || 120000)),
      })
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
      step += 1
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
      if (keyCount(route.providerId) <= 1 && await advance(route, status === 429 ? 'rpm_limit' : 'key_rejected')) {
        continue
      }
      await sleep(150)
      step += 1
      continue
    }

    if (!response.ok) {
      await observe(route.providerId, keyIndex, { status, ms: Date.now() - started, limit: limitRpm })
      failedAttempt(route, status, started)
      const body = await response.text().catch(() => '')
      await trace('llm.fehler', {
        jobId,
        role,
        key: usedKey,
        provider: route.providerId,
        status,
        body: body.slice(0, 300),
      })
      // Ein 5xx ist kein Modellfehler, sondern ein kaputter Provider. Er
      // eskaliert sofort auf die naechste Route, statt Schritte auf derselben
      // kaputten Route zu verbrennen. Ohne Alternative bleibt es beim Retry.
      if (Number(status) >= 500 && await advance(route, 'server_error')) continue
      await sleep(250)
      step += 1
      continue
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
      step += 1
      continue
    }
    usage = data.usage || usage
    const used = (usage?.prompt_tokens || 0) + (usage?.completion_tokens || 0)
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
      return {
        content,
        usage,
        model: route.model.id,
        provider: route.providerId,
        steps: step,
        key: usedKey,
        rotations,
        fallbacks,
        outcomes: outcomesFor(route, true),
      }
    }

    // Ein Provider darf trotz fehlender Tools Tool-Calls liefern. Dann nicht
    // ausfuehren: das Budget ist vorbei, der Contract bleibt ehrlich ungueltig.
    if (finalOnly) {
      return {
        content,
        usage,
        model: route.model.id,
        provider: route.providerId,
        steps: step,
        key: usedKey,
        abgeschnitten: true,
        rotations,
        fallbacks,
        outcomes: outcomesFor(route, true),
      }
    }

    messages.push({ role: 'assistant', content: message.content || '', tool_calls: calls })

    for (const call of calls) {
      const name = call.function?.name
      let args = {}
      try {
        args = JSON.parse(call.function?.arguments || '{}')
      } catch {
        args = {}
      }
      let result
      try {
        result = await execTool(name, args, { role, jobId, sessionId, workspaceRoot, workspaceName, workspaceReadOnly })
        await trace('tool.call', {
          jobId,
          role,
          werkzeug: name,
          ziel: args.path || args.pattern || '',
          ok: true,
        })
      } catch (error) {
        result = { fehler: error.message }
        await trace('tool.call', {
          jobId,
          role,
          werkzeug: name,
          ziel: args.path || args.pattern || '',
          ok: false,
          fehler: error.message,
        })
      }
      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result).slice(0, 30000),
      })
    }
    step += 1
  }

  return {
    content,
    usage,
    model: lastModel.id,
    provider: lastProvider,
    steps,
    key: usedKey,
    abgeschnitten: true,
    rotations,
    fallbacks,
    outcomes: outcomesFor({ providerId: lastProvider, model: lastModel }, false),
    contextFits: contextFits(lastModel, content.length),
  }
}
