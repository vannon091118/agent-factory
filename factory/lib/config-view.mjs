// Eine Ansicht fuer UI/API: Provider, Modell, Base und Key-Zahlen.
import { activeProvider, providerStatus, allKeyNames } from './providers.mjs'
import { envSource, envStatus, envFileLabel } from './env.mjs'
import { modelConfig } from './router.mjs'
import { config } from './store.mjs'
import { allBudgets } from './provider-budgets.mjs'

export function configView() {
  const provider = activeProvider()
  const model = modelConfig()
  const providers = providerStatus()
  const p = providers.find((item) => item.id === provider.id)
  if (!p) throw new Error(`Provider nicht gefunden: ${provider.id}`)
  let host = model.baseUrl
  try {
    host = new URL(model.baseUrl).host
  } catch {}
  return {
    provider: {
      id: p.id,
      name: p.name,
      free: p.free,
      retired: p.retired,
      auth: p.auth,
      docs: p.docs,
      notes: p.notes,
      // Die aufgeloeste Base, nicht das leere Custom-Template. Sonst geht die
      // eingegebene URL beim erneuten Oeffnen der Konfiguration verloren.
      baseUrl: model.baseUrl,
      models: p.models,
      contextWindow: model.contextWindow,
      capability: model.capability || null,
      keyCount: p.keyCount,
      source: envSource('FACTORY_PROVIDER'),
    },
    model: model.id,
    modelValid: model.valid,
    modelRequested: model.requested,
    routeStrategy: String(process.env.FACTORY_ROUTE_STRATEGY || config.routeStrategy || 'spread'),
    baseUrlHost: host,
    envFile: envFileLabel(),
    keys: envStatus(allKeyNames()),
    providers,
    budgets: allBudgets(),
    effective: p.keyCount,
  }
}
