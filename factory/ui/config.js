// Provider-/Key-Konfiguration: eigener UI-Baustein.
import { $, esc, api, toast } from './core.js'
import { preferenceLabel } from '/ui/weights.js'

function money(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return '?'
  if (number === 0) return '$0'
  return '$' + (number < 0.01 ? number.toFixed(4) : number.toFixed(2))
}

// Preis nur anzeigen, wenn der Provider ihn wirklich gemeldet hat. Ein
// fehlender Preis ist kein "$0" und free ist eine eigene Kategorie.
function priceLabel(model) {
  if (model.free) return 'free'
  // Ein halber Preis ist kein Preis. Ohne beide Werte keine Zahl erfinden.
  if (model.priceIn === null || model.priceIn === undefined ||
      model.priceOut === null || model.priceOut === undefined) return 'Preis n/a'
  return money(model.priceIn) + ' / ' + money(model.priceOut) + ' · 1M'
}

function weightOf(model) {
  const number = Number(model.weight)
  return Number.isFinite(number) ? number : 1
}

export async function openConfig(focusProvider) {
  try {
    const cfg = await api('/api/config')
    const providers = cfg.providers || []
    const selected = providers.find((p) => p.id === (focusProvider || cfg.provider?.id)) || providers[0] || {}
    const models = selected.models || []
    const selectedModel = (cfg.provider?.id === selected.id ? cfg.model : selected.defaultModel) || models[0]?.id || ''
    const selectedModelCtx = models.find((m) => m.id === selectedModel)?.contextWindow
    const selectedBase = selected.id === cfg.provider?.id ? (cfg.provider?.baseUrl || selected.baseUrl) : selected.baseUrl
    // Budget-Overrides: Provider-weit ('*') und modellspezifisch sind zwei
    // getrennte Scopes. Im Feld steht NUR der Modell-Override; ein aktiver
    // Provider-Override erscheint als Placeholder und wird nicht beim Speichern
    // still in den Modell-Scope kopiert. null = unbegrenzt, fehlend = Template.
    const budgetModel = selectedModel || '*'
    const providerBudgets = (cfg.budgets || {})[selected.id] || {}
    const providerBudget = providerBudgets['*'] || {}
    const budget = budgetModel === '*' ? providerBudget : (providerBudgets[budgetModel] || {})
    const selectedModelCapability = models.find((model) => model.id === selectedModel)?.capability
    const capability = selectedModelCapability || selected.capability || {}
    const effectiveFree = capability.freeTier || {}
    const budgetNumber = (field) => budget[field] === undefined || budget[field] === null ? '' : String(budget[field])
    const budgetPlaceholder = (field, fallback) => {
      const value = budget[field] !== undefined
        ? budget[field]
        : providerBudget[field] !== undefined ? providerBudget[field] : fallback
      return value === null || value === undefined ? '∞' : String(value)
    }
    const providerScopeNote = budgetModel !== '*' && Object.keys(providerBudget).length
      ? 'Provider-Override (*): ' + Object.entries(providerBudget).map(([field, value]) => field + '=' + (value === null ? '∞' : value)).join(', ')
      : ''
    // Nur Keys des gewaehlten Providers anbieten; fremde Keys gehoeren nicht
    // an dessen Base-URL und werden auch serverseitig abgewiesen.
    const keyNames = [...new Set(selected.keyEnv || [])]
    const defaultKey = (selected.keyEnv || []).find((name) => cfg.keys.some((k) => k.name === name && k.set)) || ''
    const options = '<option value=""' + (defaultKey ? '' : ' selected') + '>ohne Key (lokal)</option>' + keyNames.map((name) => {
      const k = cfg.keys.find((x) => x.name === name) || { name, set: false, count: 0 }
      return '<option value="' + esc(name) + '"' + (name === defaultKey ? ' selected' : '') + '>' + esc(name) + ' · ' + (k.set ? esc(k.source || 'gesetzt') : 'leer') + '</option>'
    }).join('')
    // Der Datalist wird beim Pool-Paint neu gefuellt; sonst fehlt ein frisch
    // gefundenes Modell im aktiven Modellfeld bis zum erneuten Oeffnen.
    const modelList = '<datalist id="cfg-model-list"></datalist>'
    // Ein Pool-Modell traegt Gewicht und Entfernen; ein Kandidat nur "+ Pool".
    const poolRow = (model, inPool) => {
      const weight = weightOf(model)
      const stale = model.stale === true
      const off = stale || weight <= 0
      const label = preferenceLabel(weight)
      const stateLabel = !inPool ? '—' : stale ? 'stale' : label.off ? 'aus' : label.label
      const context = model.contextWindow ? model.contextWindow + ' ctx' : 'ctx n/a'
      return '<div class="pool-row' + (inPool && off ? ' is-off' : '') + '" data-id="' + esc(model.id) + '" data-pool="' + (inPool ? '1' : '0') + '">' +
        '<span class="pool-main"><b class="pool-id" title="' + esc(model.id) + '">' + esc(model.id) + '</b>' +
        '<span class="pool-meta">' + esc(priceLabel(model)) + ' · ' + esc(context) + '</span></span>' +
        '<span class="pool-state' + (stale ? ' is-stale' : off ? ' is-off' : '') + '"' + (stale ? ' title="vom Provider nicht mehr gemeldet; + Pool mit Gewicht reaktiviert"' : '') + '>' + esc(stateLabel) + '</span>' +
        '<span class="pool-act">' + (inPool
          ? '<input class="pool-weight" data-model="' + esc(model.id) + '" type="number" min="0" max="10" step="0.5" value="' + esc(String(weight)) + '" aria-label="Gewicht ' + esc(model.id) + '">' +
            '<button class="ghost pool-remove" data-model="' + esc(model.id) + '" title="aus dem Pool nehmen">×</button>'
          : '<button class="ghost pool-add" data-model="' + esc(model.id) + '" title="in den Pool aufnehmen">+ Pool</button>') +
        '</span></div>'
    }
    // Free bleibt eine eigene Kategorie, in beiden Zonen.
    const poolGroup = (section, label, list) => list.length
      ? '<div class="cfg-pool-group" data-section="' + section + '" data-group="' + esc(label) + '">' +
        '<div class="pool-group-label">' + esc(label) + ' · ' + list.length + '</div>' +
        list.map((model) => poolRow(model, section === 'pool')).join('') + '</div>'
      : ''
    const poolSection = (section, title, list) => {
      const free = list.filter((model) => model.free)
      const paid = list.filter((model) => !model.free)
      return '<section class="pool-section" data-section="' + section + '">' +
        '<h3 class="pool-title">' + esc(title) + ' <span>' + list.length + '</span></h3>' +
        (list.length
          ? poolGroup(section, 'free', free) + poolGroup(section, 'bezahlt / Preis unbekannt', paid)
          : '<div class="meta">nichts</div>') +
        '</section>'
    }
    const state = { models, filter: '' }
    const providerModels = (view) => ((view.providers || []).find((p) => p.id === selected.id) || {}).models || []
    const matchesFilter = (model) => {
      const query = state.filter.trim().toLowerCase()
      if (!query) return true
      return model.id.toLowerCase().includes(query) ||
        priceLabel(model).toLowerCase().includes(query) ||
        (model.free && 'free'.includes(query))
    }
    const request = (path, payload) => api(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: selected.id, ...payload }),
    })
    const saveModels = async (payload, message) => {
      try {
        const result = await request('/api/config/models', payload)
        state.models = providerModels(result)
        paintPool()
        toast(message)
        return true
      } catch (error) {
        toast('Modell: ' + error.message)
        return false
      }
    }
    function bindPool() {
      document.querySelectorAll('.pool-weight').forEach((input) => {
        input.addEventListener('change', async () => {
          const model = input.getAttribute('data-model')
          const raw = input.value.trim()
          // Nur echte Dezimalzahlen: Number() frisst sonst '0x5' als 5 und
          // '1e1' als 10, und das Feld zeigt danach eine Zahl, die niemand
          // eingegeben hat.
          const weight = /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : NaN
          // Ein geleertes Feld ist keine 0. Sonst pausiert ein versehentlicher
          // Blur das Modell und der Toast behauptet noch Erfolg.
          if (!Number.isFinite(weight) || weight < 0 || weight > 10) {
            input.value = String(weightOf(state.models.find((entry) => entry.id === model)))
            toast('Gewicht unverändert (0–10): ' + model)
            return
          }
          const saved = await saveModels({ model, weight }, 'Gewicht gespeichert: ' + model)
          // Ein Fehlschlag darf keine Zahl im Feld lassen, die der Server nie
          // hatte. state.models ist nach dem Fehler unveraendert.
          if (!saved) input.value = String(weightOf(state.models.find((entry) => entry.id === model)))
        })
      })
      document.querySelectorAll('.pool-add').forEach((button) => {
        button.addEventListener('click', async () => {
          const model = button.getAttribute('data-model')
          await saveModels({ model, pool: true }, 'im Pool: ' + model)
        })
      })
      document.querySelectorAll('.pool-remove').forEach((button) => {
        button.addEventListener('click', async () => {
          const model = button.getAttribute('data-model')
          try {
            const result = await request('/api/config/models/remove', { model })
            state.models = providerModels(result)
            paintPool()
            toast('aus dem Pool: ' + model)
          } catch (error) {
            toast('Entfernen: ' + error.message)
          }
        })
      })
    }
    function paintModelList() {
      const datalist = $('cfg-model-list')
      if (!datalist) return
      datalist.innerHTML = state.models.map((model) => {
        const hint = [priceLabel(model), model.contextWindow ? model.contextWindow + ' ctx' : ''].filter(Boolean).join(' · ')
        return '<option value="' + esc(model.id) + '">' + esc(hint) + '</option>'
      }).join('')
    }
    function paintPool() {
      const poolModels = state.models.filter((model) => model.pool === true)
      const candidates = state.models.filter((model) => model.pool !== true)
      $('cfg-pool-list').innerHTML =
        poolSection('pool', 'im Pool', poolModels.filter(matchesFilter)) +
        poolSection('available', 'verfügbar', candidates.filter(matchesFilter))
      const freeCount = state.models.filter((model) => model.free).length
      $('cfg-pool-count').textContent = poolModels.length + ' im Pool · ' + candidates.length + ' verfügbar · ' + freeCount + ' free'
      paintModelList()
      bindPool()
    }
    $('drawer-title').textContent = 'Konfiguration'
    $('drawer-body').innerHTML =
      '<div class="kv">' +
        '<span>Provider</span><span>' + esc(selected.name || '—') + (selected.free ? ' · free' : '') + '</span>' +
        '<span>Modell</span><span>' + esc(selectedModel) + '</span>' +
        '<span>Endpunkt</span><span>' + esc(cfg.baseUrlHost) + '</span>' +
        '<span>Keys aktiv</span><span>' + esc(String(cfg.effective)) + '</span>' +
        '<span>Overlay</span><span>' + esc(cfg.envFile) + '</span>' +
      '</div>' +
      '<h2>Provider</h2>' +
      '<div class="cfgbox">' +
        '<select id="cfg-provider" aria-label="Provider">' + providers.map((p) =>
          '<option value="' + esc(p.id) + '"' + (p.id === selected.id ? ' selected' : '') + (p.retired ? ' disabled' : '') + '>' + esc(p.name) +
          (p.retired ? ' · retired' : p.auth === 'none' ? ' · lokal' : p.available ? ' · Key' : ' · kein Key') + '</option>').join('') + '</select>' +
        '<input id="cfg-model" list="cfg-model-list" value="' + esc(selectedModel) + '" placeholder="Modell-ID">' + modelList +
        '<input id="cfg-base" value="' + esc(selectedBase || '') + '" placeholder="Base-URL (nur custom)"' + (selected.id === 'custom' ? '' : ' readonly') + '>' +
        '<div class="cfgrow"><button class="primary" id="cfg-provider-save"' + (selected.retired ? ' disabled' : '') + '>aktivieren</button></div>' +
        '<div class="meta">' + (selected.retired ? 'retired, nicht aktivierbar' : selected.auth === 'none' ? 'lokal, kein Key noetig · Erreichbarkeit ungeprueft' : selected.available ? 'Key vorhanden' : 'kein Key hinterlegt') +
        ' · ' + (selected.free ? 'free tier' : 'kostenpflichtig') + ' · ' + esc(String(selectedModelCtx ?? selected.contextWindow ?? '?')) + ' ctx' +
        (selected.source ? ' · Quelle ' + esc(selected.source) : '') + '</div>' +
        '<div class="meta">' + esc(selected.notes || '') + '</div>' +
        (cfg.modelValid === false && selected.id === cfg.provider?.id ? '<div class="meta">Modell nicht im Pool; aktiv ist ' + esc(cfg.model) + '</div>' : '') +
      '</div>' +
      '<h2>Modell-Pool</h2>' +
      '<div class="cfgbox">' +
        '<div class="cfgrow"><button class="primary" id="cfg-models-fetch"' + (selected.retired ? ' disabled' : '') + '>Modelle laden (live)</button>' +
        '<span class="meta" id="cfg-pool-count">' + esc(String(models.length)) + ' im Katalog</span></div>' +
        '<p class="meta">Fetch fragt die echte <code>/models</code>-API ab und füllt nur „verfügbar“. In den Pool kommt ein Modell erst über <b>+ Pool</b>. Gewicht 0 pausiert, 1 ist neutral, 10 ist maximal <b>+0.27</b> Score — kein Faktor 10. Geroutet wird nur, was im Pool liegt und Gewicht &gt; 0 hat. Preise erscheinen, wenn der Provider sie liefert; free ist eine eigene Kategorie.</p>' +
        '<p class="meta">Router: ' + esc(cfg.routeStrategy || 'spread') + ' · das Modell oben ist Präferenz; ein Job-Modell pinnt weiterhin</p>' +
        '<div class="cfg-add">' +
          '<div class="pool-group-label">Modell manuell hinzufügen</div>' +
          '<input id="cfg-new-model" placeholder="Modell-ID (vendor/model oder model:free)" autocomplete="off">' +
          '<input id="cfg-new-ctx" type="number" min="1" placeholder="Kontextfenster (optional)">' +
          '<label class="meta"><input id="cfg-new-free" type="checkbox"> free</label>' +
          '<div class="cfgrow"><button class="ghost" id="cfg-model-add">hinzufügen</button></div>' +
        '</div>' +
        '<input id="cfg-model-filter" placeholder="Pool filtern (ID, Preis, free)" autocomplete="off">' +
        '<div id="cfg-pool-list" class="pool-list"></div>' +
      '</div>' +
      '<h2>Schlüssel</h2>' +
      '<div class="hist">' + cfg.keys.map((k) =>
        '<div class="hist-row"><b>' + esc(k.name) + '</b><span>' + (k.set ? 'gesetzt' : k.blocked ? 'blockiert' : 'leer') + '</span><span>' +
        esc(k.source || '—') + '</span><span>' + esc(String(k.count)) + '</span></div>').join('') + '</div>' +
      '<h2>Setzen</h2>' +
      '<div class="cfgbox">' +
        '<select id="cfg-name" aria-label="Schlüsselname">' + options + '</select>' +
        '<input id="cfg-value" type="password" autocomplete="off" placeholder="Key oder key1,key2">' +
        '<div class="cfgrow"><button class="primary" id="cfg-save">speichern</button>' +
        '<button class="ghost" id="cfg-test">testen</button>' +
        '<button class="ghost" id="cfg-del">entfernen</button></div>' +
        '<pre id="cfg-out" class="meta"></pre>' +
      '</div>' +
      '<div class="meta" style="margin-top:10px">Test ist ein echter Aufruf: Modelle + 1 Completion-Token, Prompt zaehlt mit; bei Listen der erste Key. Das Feld wird direkt geprueft und nicht gespeichert. Werte werden nie angezeigt.</div>' +
      '<h2>Free-Tier-Budgets</h2>' +
      '<div class="cfgbox">' +
        '<p class="meta">Laufzeit-Override, sofort aktiv: Zahl = harter Deckel, leer = Template, <b>unbegrenzt</b> = <code>null</code>. Das Template selbst bleibt unveraendert; der passende Loeschknopf stellt es wieder her. RPM gilt pro Route, die uebrigen Werte pro Modell bzw. <code>*</code>.</p>' +
        '<input id="cfg-budget-model" value="' + esc(budgetModel) + '" placeholder="Modell-ID oder * fuer alle">' +
        (providerScopeNote ? '<div class="meta">' + esc(providerScopeNote) + ' · Felder leer = dieser Wert</div>' : '') +
        '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:8px 0">' +
          '<label class="meta">RPM<input id="cfg-budget-rpm" type="number" min="1" max="10000000" value="' + esc(budgetNumber('rpmLimit')) + '" placeholder="' + esc(budgetPlaceholder('rpmLimit', capability.rpmLimit)) + '"></label>' +
          '<label class="meta">Anfragen/Stunde<input id="cfg-budget-hour" type="number" min="1" max="10000000" value="' + esc(budgetNumber('requestsPerHour')) + '" placeholder="' + esc(budgetPlaceholder('requestsPerHour', effectiveFree.requestsPerHour)) + '"></label>' +
          '<label class="meta">Anfragen/Tag<input id="cfg-budget-day" type="number" min="1" max="10000000" value="' + esc(budgetNumber('requestsPerDay')) + '" placeholder="' + esc(budgetPlaceholder('requestsPerDay', effectiveFree.requestsPerDay)) + '"></label>' +
          '<label class="meta">Tokens/Tag<input id="cfg-budget-tokens" type="number" min="1" max="10000000" value="' + esc(budgetNumber('tokensPerDay')) + '" placeholder="' + esc(budgetPlaceholder('tokensPerDay', effectiveFree.tokensPerDay)) + '"></label>' +
          '<label class="meta">parallel<input id="cfg-budget-inflight" type="number" min="1" max="10000000" value="' + esc(budgetNumber('inflightLimit')) + '" placeholder="' + esc(budgetPlaceholder('inflightLimit', capability.inflightLimit)) + '"></label>' +
        '</div>' +
        '<label class="meta"><input id="cfg-budget-unlimited" type="checkbox"> Quoten + Parallelitaet unbegrenzt (null)</label>' +
        '<div class="cfgrow"><button class="primary" id="cfg-budget-save">Budget speichern</button>' +
        '<button class="ghost" id="cfg-budget-reset">' + (budgetModel === '*' ? 'Provider-Override (*) löschen' : 'Modell-Override löschen') + '</button>' +
        (budgetModel === '*' ? '' : '<button class="ghost" id="cfg-budget-reset-all">Provider-Override (*) löschen</button>') + '</div>' +
        '<pre id="cfg-budget-out" class="meta"></pre>' +
        '<div class="meta">Belegt: ' + esc(effectiveFree.note || 'kein Free-Tier-Vermerk im Template') + '</div>' +
      '</div>' +
      '<h2>Key-Prüfung</h2>' +
      '<div class="cfgbox">' +
        '<div class="cfgrow"><button class="ghost" id="cfg-test-all">alle Keys prüfen</button>' +
        '<button class="ghost" id="cfg-checks">Prüfungen anzeigen</button>' +
        '<span class="meta" id="cfg-checks-count"></span></div>' +
        '<p class="meta">Optional und explizit: prüft jeden gespeicherten Key <b>einzeln</b> gegen seinen Anbieter (echter Chat-Call, kein Vertrauen in <code>/models</code>) und legt Zeitstempel, Fingerprint und Urteil in SQLite ab. Der Wert selbst wird nie gespeichert oder angezeigt; der Fingerprint erkennt denselben Key auch nach Monaten wieder, ein neuer Key in derselben Variable erbt keine alte Historie.</p>' +
        '<pre id="cfg-audit-out" class="meta"></pre>' +
        '<div id="cfg-checks-list" class="hist"></div>' +
      '</div>'
    $('drawer').classList.add('open')
    $('drawer').setAttribute('aria-hidden', 'false')
    paintPool()
    const out = $('cfg-out')
    const paintChecks = (report) => {
      const rows = report.validity?.keys || []
      $('cfg-checks-count').textContent = rows.length + ' Keys · ' + (report.validity?.total || rows.length) + ' geprüft'
      $('cfg-checks-list').innerHTML = rows.map((row) =>
        '<div class="hist-row"><b>' + esc(String(row.fingerprint || '').slice(7, 15)) + '</b><span>' +
        esc(row.provider + '/' + row.keyName) + '</span><span>' + esc(row.current) + '</span><span>' +
        esc(row.lastCheckedAt || '—') + '</span><span>' + esc(row.validCount + '/' + row.checks) + '</span></div>').join('')
    }
    const loadChecks = async () => {
      try {
        paintChecks(await api('/api/config/keys/checks?limit=300'))
      } catch (error) {
        toast('Prüfungen: ' + error.message)
      }
    }
    $('cfg-checks').addEventListener('click', loadChecks)
    $('cfg-test-all').addEventListener('click', async () => {
      const button = $('cfg-test-all')
      button.disabled = true
      button.textContent = 'prüfe …'
      $('cfg-audit-out').textContent = ''
      try {
        const result = await api('/api/config/keys/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
        $('cfg-audit-out').textContent = (result.results || []).map((row) =>
          row.provider + '/' + row.keyName + ' #' + row.keyIndex + '  ' + row.verdict + '  ' + row.checkedAt + '  ' + (row.fingerprint || '')).join('\n') || 'keine Keys hinterlegt'
        toast('Key-Prüfung: ' + result.summary.valid + ' gültig · ' + result.summary.invalid + ' ungültig · ' + result.summary.unreachable + ' nicht erreichbar')
        await loadChecks()
      } catch (error) {
        $('cfg-audit-out').textContent = 'Prüfung: ' + error.message
      } finally {
        button.disabled = false
        button.textContent = 'alle Keys prüfen'
      }
    })
    const budgetInputs = {
      rpmLimit: 'cfg-budget-rpm',
      requestsPerHour: 'cfg-budget-hour',
      requestsPerDay: 'cfg-budget-day',
      tokensPerDay: 'cfg-budget-tokens',
      inflightLimit: 'cfg-budget-inflight',
    }
    const budgetPayload = () => {
      const fields = {}
      for (const [field, id] of Object.entries(budgetInputs)) {
        const raw = $(id).value.trim()
        if (!raw) continue
        const number = Number(raw)
        if (!Number.isFinite(number) || number < 1) {
          toast('Budget: ' + field + ' braucht eine Zahl >= 1 (leer = Template)')
          return null
        }
        fields[field] = Math.trunc(number)
      }
      if ($('cfg-budget-unlimited').checked) {
        // rpm bleibt aussen vor: null faellt dort auf den 40-RPM-Default
        // zurueck und waere ein stilles Versprechen ohne Deckung.
        for (const field of ['requestsPerHour', 'requestsPerDay', 'tokensPerDay', 'inflightLimit']) fields[field] = null
      }
      return fields
    }
    $('cfg-budget-save').addEventListener('click', async () => {
      const fields = budgetPayload()
      if (fields === null) return
      if (!Object.keys(fields).length) { toast('Budget: kein Feld gesetzt'); return }
      const model = $('cfg-budget-model').value.trim() || '*'
      try {
        const result = await api('/api/config/budgets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: selected.id, model, ...fields }) })
        toast('Budget gespeichert: ' + result.provider + '/' + result.model)
        openConfig(selected.id)
      } catch (error) {
        $('cfg-budget-out').textContent = 'Budget: ' + error.message
      }
    })
    const resetBudget = async (model) => {
      try {
        const result = await api('/api/config/budgets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider: selected.id, model, reset: true }) })
        toast(result.removed ? 'Override gelöscht: ' + result.provider + '/' + result.model : 'Kein Override für ' + result.provider + '/' + result.model)
        openConfig(selected.id)
      } catch (error) {
        $('cfg-budget-out').textContent = 'Budget: ' + error.message
      }
    }
    $('cfg-budget-reset').addEventListener('click', () => resetBudget($('cfg-budget-model').value.trim() || '*'))
    if ($('cfg-budget-reset-all')) {
      $('cfg-budget-reset-all').addEventListener('click', () => resetBudget('*'))
    }
    $('cfg-provider').addEventListener('change', () => openConfig($('cfg-provider').value))
    $('cfg-provider-save').addEventListener('click', async () => {
      const provider = $('cfg-provider').value
      const model = $('cfg-model').value.trim()
      const baseUrl = $('cfg-base').value.trim()
      try {
        const result = await api('/api/config/provider', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider, model, baseUrl: provider === 'custom' ? baseUrl : '' }) })
        toast(result.blocked
          ? 'Overlay geschrieben, aber Prozesswert aktiv: ' + result.active
          : result.routable === false
            ? 'Provider aktiv, Modell aber pausiert (Gewicht 0): ' + result.active
            : 'Provider aktiv: ' + result.active)
        openConfig(provider)
      } catch (error) {
        toast('Provider: ' + error.message)
      }
    })
    $('cfg-models-fetch').addEventListener('click', async () => {
      const button = $('cfg-models-fetch')
      button.disabled = true
      button.textContent = 'lade /models …'
      try {
        const result = await request('/api/config/models/fetch')
        state.models = providerModels(result)
        paintPool()
        const fetched = result.fetched
        const stale = fetched.stale ? ', ' + fetched.stale + ' stale' : ''
        toast('Live: ' + fetched.total + ' gemeldet (' + fetched.added + ' neu, ' + fetched.updated + ' aktualisiert' + stale + ') · ' + fetched.pool + ' im Pool')
      } catch (error) {
        toast('Fetch: ' + error.message)
      } finally {
        button.disabled = false
        button.textContent = 'Modelle laden (live)'
      }
    })
    $('cfg-model-add').addEventListener('click', async () => {
      const model = $('cfg-new-model').value.trim()
      if (!model) { toast('Modell-ID fehlt'); return }
      const contextWindow = Number($('cfg-new-ctx').value)
      const saved = await saveModels({
        model,
        pool: true,
        ...(Number.isFinite(contextWindow) && contextWindow > 0 ? { contextWindow } : {}),
        free: $('cfg-new-free').checked,
      }, 'im Pool: ' + model)
      if (saved) $('cfg-new-model').value = ''
    })
    $('cfg-model-filter').addEventListener('input', () => {
      state.filter = $('cfg-model-filter').value
      paintPool()
    })
    $('cfg-save').addEventListener('click', async () => {
      const name = $('cfg-name').value
      if (!name) { toast('Kein Key-Name ausgewaehlt'); return }
      const value = $('cfg-value').value.trim()
      if (!value) { toast('Wert fehlt'); return }
      try {
        const result = await api('/api/config/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, value }) })
        const entry = (result.keys || []).find((k) => k.name === name)
        $('cfg-value').value = ''
        toast(entry?.blocked ? 'gespeichert, aber leere Prozessvariable blockiert: ' + name : 'gespeichert: ' + name)
        openConfig()
      } catch (error) {
        toast('Speichern: ' + error.message)
      }
    })
    $('cfg-test').addEventListener('click', async () => {
      const name = $('cfg-name').value
      out.textContent = 'teste ' + name + ' …'
      try {
        const value = $('cfg-value').value.trim()
        const payload = { name, provider: selected.id, model: $('cfg-model').value.trim() }
        if (value) payload.value = value
        const result = await api('/api/config/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        out.textContent = 'Verdikt: ' + result.verdict + (result.source ? ' (' + result.source + ')' : '') + '\n' + result.checks.map((c) =>
          c.check + '  ' + (c.status || '—') + '  ' + c.ms + 'ms  ' + (c.ok ? 'ok' : 'FEHLER') + '  ' + (c.detail || '')).join('\n')
      } catch (error) {
        out.textContent = 'Test: ' + error.message
      }
    })
    $('cfg-del').addEventListener('click', async () => {
      const name = $('cfg-name').value
      if (!name) { toast('Kein Key-Name ausgewaehlt'); return }
      try {
        await api('/api/config/key/' + encodeURIComponent(name), { method: 'DELETE' })
        toast('entfernt: ' + name)
        openConfig()
      } catch (error) {
        toast('Entfernen: ' + error.message)
      }
    })
  } catch (error) {
    toast('Konfiguration nicht lesbar: ' + error.message)
  }
}
