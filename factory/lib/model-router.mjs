// Modell-Routing: verteilt Agenten auf Provider und lernt aus jedem Turn.
// Die Entscheidung ist provider-neutral; Key-Werte bleiben in router.mjs.
// Score-Ledger und Gewichte liegen in ./scoring/ und werden hier re-exportiert.
import { all } from './db.mjs'
import { effectiveEnv } from './env.mjs'
import { activeProviderId, getProvider, isRoutableModel, providerModel, providers, routableModels, routableProvider } from './providers.mjs'
import { keyCount, modelQuota, providerCapacity, rpmLimitFor } from './router.mjs'
import { capabilityInputBytes } from './model-capabilities.mjs'
import { classifyTask, rankCandidates, scoreKey } from './routing-policy.mjs'
import { loadScoresCached } from './scoring/ledger.mjs'
import { weightsFor } from './scoring/weights.mjs'

const assigned = new Map()

function runningByRoute() {
  const counts = {}
  for (const row of all(`SELECT provider, model, COUNT(*) AS n FROM jobs WHERE state = 'running' AND provider IS NOT NULL GROUP BY provider, model`)) {
    if (row.provider) counts[`${row.provider}:${row.model || ''}`] = Number(row.n) || 0
  }
  return counts
}

function activeAgentByRoute() {
  const counts = {}
  for (const row of all(`SELECT a.provider, a.model, COUNT(*) AS n FROM agents a
      JOIN agent_status s ON s.agent_id = a.id
      WHERE a.state = 'active' AND s.state = 'working' AND a.provider IS NOT NULL
      GROUP BY a.provider, a.model`)) {
    if (row.provider) counts[`${row.provider}:${row.model || ''}`] = Number(row.n) || 0
  }
  return counts
}

// Kandidaten sind nur Provider, die fuer diesen Job ueberhaupt in Frage kommen.
// Ein explizites Modell oder eine leere Fallback-Liste bleibt bewusst pinned;
// nur der Spread-Modus verteilt parallel auf mehrere freie APIs.
export function chooseRoute({
  role,
  task = '',
  model = '',
  providerId = '',
  config = {},
  contextBytes = 0,
  preferredModel = '',
  preferredProvider = '',
  reserve = false,
  exclude = [],
  now = Date.now(),
} = {}) {
  const active = providerId || activeProviderId()
  // FACTORY_BASE_URL ist ein Override fuer den AKTIVEN Provider, nicht fuer
  // jeden Fallback. Diese Entscheidung gehoert hierher, nicht in den Executor.
  const envActive = activeProviderId()
  // Ein Job-Modell ist ein harter Pin, sofern es im Pool liegt. FACTORY_MODEL ist die Praeferenz des
  // aktiven Providers, kein stiller Pin: sonst wuerde jede Provider-Aktivierung
  // den Modell-Pool aushebeln. Nur routeStrategy=pinned stellt das alte
  // Verhalten wieder her; ein Job-Modell pinnt immer.
  const envModel = String(effectiveEnv().FACTORY_MODEL || '').trim()
  const jobModel = String(model || '').trim()
  const strategy = String(process.env.FACTORY_ROUTE_STRATEGY || config.routeStrategy || 'spread')
  const pinnedStrategy = strategy === 'pinned'
  const wantedModel = jobModel || (pinnedStrategy ? envModel : '')
  const preferredModelEnv = wantedModel ? '' : envModel
  const preferredProviderEnv = preferredModelEnv ? activeProviderId() : ''
  const explicitProvider = Boolean(providerId)
  // S1: Der Kandidatenvorrat ist der Pool verfuegbarer Provider, sonst nichts.
  // S2: Keylos ist kein Ausschlusskriterium; `routableProvider()` entscheidet
  // fuer Scan und Ausfuehrung gleich. Ein explizit gebundener Provider oder ein
  // Pin schliesst den Scan aus.
  const configuredProviders = !wantedModel && !explicitProvider && !pinnedStrategy
    ? providers().filter(routableProvider).map((p) => p.id)
    : []
  const spread = !wantedModel && !explicitProvider && !pinnedStrategy && configuredProviders.length > 0
  const ids = [...new Set([active, ...(spread ? configuredProviders : [])])].filter((id) => id && !exclude.includes(id))
  const scope = classifyTask(role, task)
  const scores = loadScoresCached(scope)
  const running = runningByRoute()
  const agentLoad = activeAgentByRoute()
  const assignedNow = {}
  const candidates = []
  // Ein blockierter aktiver Kandidat wird nur als letzter Ausweg behalten:
  // Dann kommt aus pickKey() der praezise Exit-3-Grund (Tageslimit/Stundenlimit)
  // statt eines generischen "kein routbares Pool-Modell". Andere Modelle und
  // Provider bleiben echte Alternativen.
  const blockedActive = []

  for (const id of ids) {
    const provider = getProvider(id)
    if (!provider || provider.retired) continue
    // Keylose Provider haben genau einen synthetischen Slot; `keyCount` liefert
    // fuer sie 1 (providerKeys: ['']). Der Filter unten trifft deshalb nur
    // Provider, denen ein echter Key fehlt.
    const keys = keyCount(id)
    const primary = id === active
    // Ein Provider ohne Key ist nur als explizit aktives Fallback-Ziel erlaubt;
    // dort erzeugt chat() den nachvollziehbaren no_key-/Fallback-Trace.
    if (keys === 0 && !primary) continue
    const limit = rpmLimitFor(id, Number(config.rpmLimit || 40))
    const capacity = providerCapacity(id, limit)
    // providerCapacity() rechnet laufende Jobs bereits providerweit. Nur die
    // lokalen Reservierungen dieses Prozesses fehlen dort noch; sie werden
    // providerweit abgezogen, damit mehrere Modelle den Pool nicht ueberziehen.
    let reserved = 0
    for (const [key, value] of assigned) {
      if (key === id || key.startsWith(`${id}:`)) reserved += Number(value) || 0
    }
    const freeSlots = Math.max(0, (Number(capacity.freeSlots) || 0) - reserved)
    // Ein volles TPM-Fenster ist ein harter Filter; der aktive Primaerprovider
    // bleibt sichtbar, damit sein Fehler/Trace nicht verschluckt wird.
    if (!primary && capacity.tpmSaturated) continue
    // Alle Pool-Modelle eines Providers sind Kandidaten; im pinned-Modus bleibt
    // genau das gewuenschte Modell uebrig. Nur die vom Nutzer ausgewaehlten
    // Modelle (pool=true, auch Templates nur nach Auswahl) mit Gewicht > 0
    // und ohne stale werden geroutet. Ein per /models gefundener Kandidat ist noch
    // keine Routing-Entscheidung. Ein explizit gepinntes Modell bleibt ein Pin,
    // muss aber ebenfalls im Pool liegen.
    // Auch ein expliziter Pin muss im Pool liegen. Sonst waere "pool ist die
    // Routing-Wahrheit" nur eine Behauptung fuer den Spread-Modus.
    const pinnedModel = primary && wantedModel ? providerModel(provider, wantedModel, undefined, id === envActive) : null
    // Nur ein expliziter Pin darf Kontext- und Quotenfilter umgehen. Frueher
    // hiess "primary" hier "alle Modelle des aktiven Providers", wodurch ein
    // zu kleines aktives Modell fuer einen grossen Auftrag durchrutschte.
    const pinnedRoute = Boolean(primary && wantedModel)
    const modelIds = primary && wantedModel
      ? (pinnedModel?.valid === true && isRoutableModel(pinnedModel) ? [pinnedModel.id] : [])
      : [...new Set(routableModels(provider).filter((m) => m && m.id).map((m) => m.id))]
    for (const modelId of modelIds) {
      const selected = providerModel(provider, modelId, undefined, id === envActive)
      if (!selected.id) continue
      // Capability-Registry statt einer zweiten Kontextformel: der Kandidat
      // muss den Input nach Abzug der Output-Reservierung wirklich aufnehmen
      // koennen. Ein unbekannter/abgelaufener Wert ist konservativ, nie Infinity.
      const capability = selected.capability
      const inputBytes = capability
        ? capabilityInputBytes(capability)
        : Number(selected.contextWindow || 0) * 4
      // Der Router soll nach dem BENOETIGTEN Kontext routen, nicht nur nach
      // "passt ueberhaupt". Dafuer rechnet der Kandidat Tokens und das harte
      // Eingabefenster aus; die Politik gewichtet den Anteil.
      const bytesPerToken = Number(capability?.bytesPerToken) || 4
      const contextNeedTokens = Math.max(0, Math.ceil(Number(contextBytes || 0) / bytesPerToken))
      const contextLimitTokens = capability
        ? Math.max(0, Number(capability.maxInputTokens) || 0)
        : Number(selected.contextWindow || 0)
      if (!pinnedRoute && contextBytes > inputBytes) continue
      const routeKey = `${id}:${selected.id}`
      // Free-Tier-Quote ist ein harter Filter, kein Hinweis: ein ausgeschoepftes
      // Stunden-/Tageslimit wuerde beim Anbieter nur in 402/429 enden. Der
      // aktive Kandidat bleibt als letzter Ausweg sichtbar, damit der Fehler
      // tracebar bleibt; Alternativen gewinnen solange es sie gibt.
      const quota = modelQuota(id, selected.id)
      const candidate = {
        quota,
        providerId: id,
        providerName: provider.name,
        model: selected,
        limit,
        keyCount: capacity.keyCount || keys,
        freeSlots,
        utilization: capacity.utilization,
        contextBytes,
        contextNeedTokens,
        contextLimitTokens,
        preferred: Boolean(
          (preferredProvider || preferredProviderEnv) === id &&
          (preferredModel || preferredModelEnv) &&
          selected.id === (preferredModel || preferredModelEnv),
        ),
      }
      if (!pinnedRoute && quota.blocked) {
        if (primary) blockedActive.push(candidate)
        continue
      }
      assignedNow[routeKey] = Math.max(running[routeKey] || 0, agentLoad[routeKey] || 0) + (assigned.get(routeKey) || 0)
      candidates.push(candidate)
    }
  }

  if (!candidates.length && blockedActive.length) candidates.push(blockedActive[0])
  const ranked = rankCandidates(candidates, { scope, scores, assigned: assignedNow, weights: weightsFor(scope) })
  if (!ranked.length) return null
  const winner = ranked[0]
  let release = null
  if (reserve) {
    const routeKey = `${winner.providerId}:${winner.model.id}`
    assigned.set(routeKey, (assigned.get(routeKey) || 0) + 1)
    release = () => {
      const next = Math.max(0, (assigned.get(routeKey) || 0) - 1)
      if (next) assigned.set(routeKey, next)
      else assigned.delete(routeKey)
    }
  }
  return {
    ...winner,
    scope,
    // S1: Die vollstaendige Rangfolge ist das Ergebnis, nicht nur der Sieger.
    // Der Executor konsumiert genau diese Liste und sortiert nicht nach.
    routes: ranked.map((candidate) => ({
      providerId: candidate.providerId,
      model: candidate.model,
      score: candidate.score,
    })),
    alternatives: ranked.slice(1, 5).map((candidate) => ({
      providerId: candidate.providerId,
      model: candidate.model.id,
      score: candidate.score,
    })),
    release,
    at: now,
  }
}

export function releaseRoute(selection) {
  try {
    selection?.release?.()
  } catch {}
}

// Die oeffentliche Flaeche bleibt an dieser Datei haengen, damit kein Aufrufer
// seinen Import aendern muss.
export { loadScores, recordModelOutcome, recordJobOutcome, refreshModelScore, rebuildModelScores, modelScores } from './scoring/ledger.mjs'
export { weightsFor } from './scoring/weights.mjs'
export { classifyTask, scoreKey }
