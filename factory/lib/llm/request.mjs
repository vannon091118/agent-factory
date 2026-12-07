// HTTP-Aufbau und Antwort-Auswertung des Modellaufrufs. Reine Verschiebung aus
// `llm.mjs`: gleiche URL, gleiche Header, gleicher Body, gleiches Zeitlimit.
import { authHeaders } from '../providers.mjs'
import { keyValueFor } from '../router.mjs'

export function buildRequest({ route, keyIndex, messages, toolDefs, finalOnly, config, reasoningEffort = '' }) {
  return {
    url: `${route.model.baseUrl}/chat/completions`,
    init: {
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
        // Nur senden, wenn die Capability die Unterstuetzung belegt. Ein
        // unbekanntes Feld an einem Modell ohne Support ist ein Providerfehler,
        // keine Qualitaetsverbesserung.
        ...(reasoningEffort && route.model.capability?.supportsThinking === true
          ? { reasoning_effort: reasoningEffort }
          : {}),
      }),
      signal: AbortSignal.timeout(Number(config.requestTimeoutMs || 120000)),
    },
  }
}

// Fehlertexte von Providern werden gekappt, nie vollstaendig in den Trace
// geschrieben. Ein leerer Body ist ein leerer Body, kein Wurf.
export async function errorBody(response, max = 300) {
  const body = await response.text().catch(() => '')
  return body.slice(0, max)
}

export function usageTokens(usage) {
  return (usage?.prompt_tokens || 0) + (usage?.completion_tokens || 0)
}
