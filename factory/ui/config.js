// Provider-/Key-Konfiguration: eigener UI-Baustein.
import { $, esc, api, toast } from './core.js'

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
    const freeCount = models.filter((model) => model.free).length
    const selectedModel = (cfg.provider?.id === selected.id ? cfg.model : selected.defaultModel) || models[0]?.id || ''
    const selectedModelCtx = models.find((m) => m.id === selectedModel)?.contextWindow
    const selectedBase = selected.id === cfg.provider?.id ? (cfg.provider?.baseUrl || selected.baseUrl) : selected.baseUrl
    // Nur Keys des gewaehlten Providers anbieten; fremde Keys gehoeren nicht
    // an dessen Base-URL und werden auch serverseitig abgewiesen.
    const keyNames = [...new Set(selected.keyEnv || [])]
    const defaultKey = (selected.keyEnv || []).find((name) => cfg.keys.some((k) => k.name === name && k.set)) || ''
    const options = '<option value=""' + (defaultKey ? '' : ' selected') + '>ohne Key (lokal)</option>' + keyNames.map((name) => {
      const k = cfg.keys.find((x) => x.name === name) || { name, set: false, count: 0 }
      return '<option value="' + esc(name) + '"' + (name === defaultKey ? ' selected' : '') + '>' + esc(name) + ' · ' + (k.set ? esc(k.source || 'gesetzt') : 'leer') + '</option>'
    }).join('')
    const modelList = '<datalist id="cfg-model-list">' + models.map((m) => {
      const hint = [priceLabel(m), m.contextWindow ? m.contextWindow + ' ctx' : ''].filter(Boolean).join(' · ')
      return '<option value="' + esc(m.id) + '">' + esc(hint) + '</option>'
    }).join('') + '</datalist>'
    const modelRow = (model) => {
      const weight = weightOf(model)
      const stale = model.stale === true
      const disabled = weight <= 0 || model.enabled === false
      const status = stale ? 'stale' : disabled ? 'aus' : esc(String(weight)) + '×'
      const source = model.catalogSource && model.catalogSource !== 'template' ? ' · ' + model.catalogSource : ''
      return '<div class="hist-row cfg-pool-row" data-id="' + esc(model.id) + '" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) 46px auto;align-items:center">' +
        '<b title="' + esc(model.id) + '" style="overflow:hidden;text-overflow:ellipsis">' + esc(model.id) + '</b>' +
        '<span>' + esc(priceLabel(model) + source) + '</span>' +
        '<span title="' + (stale ? 'vom Provider nicht mehr gemeldet; Gewicht > 0 reaktiviert' : '') + '">' + status + '</span>' +
        '<span><input class="cfg-weight" data-model="' + esc(model.id) + '" type="number" min="0" max="10" step="0.5" value="' + esc(String(weight)) + '" aria-label="Gewicht ' + esc(model.id) + '" style="width:62px">' +
        (model.catalogSource ? ' <button class="ghost cfg-model-remove" data-model="' + esc(model.id) + '" title="aus dem Pool entfernen">×</button>' : '') +
        '</span></div>'
    }
    const modelGroup = (label, list) => list.length
      ? '<div class="cfg-pool-group" data-group="' + esc(label) + '"><div class="meta" style="padding:6px 0 2px">' + esc(label) + ' (' + list.length + ')</div>' + list.map(modelRow).join('') + '</div>'
      : ''
    // Free ist eine eigene Kategorie, kein Suffix in einer flachen Liste.
    const modelRows = modelGroup('free', models.filter((model) => model.free)) +
      modelGroup('bezahlt / Preis unbekannt', models.filter((model) => !model.free))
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
        '<div class="cfgrow"><button class="primary" id="cfg-models-fetch"' + (selected.retired ? ' disabled' : '') + '>Modelle laden (live)</button></div>' +
        '<div class="meta">Echte Abfrage von <code>/models</code>; der erste Key wird gesendet, falls vorhanden, oeffentliche Endpunkte brauchen keinen. Preis erscheint, wenn der Provider ihn liefert; free ist eine eigene Kategorie. Ein Fetch ueberschreibt kein Gewicht.</div>' +
        '<div class="meta">' + esc(String(models.length)) + ' Modelle im Pool · ' + esc(String(freeCount)) + ' free · Gewicht 0 = aus, 1 = neutral, 10 = stark bevorzugt</div>' +
        '<div class="meta">Router: ' + esc(cfg.routeStrategy || 'spread') + ' · das Modell oben ist Praeferenz; bei spread entscheidet das Gewicht, ein Job-Modell pinnt weiterhin</div>' +
        '<input id="cfg-model-filter" placeholder="Pool filtern (ID oder Preis)">' +
        '<div class="hist">' + (modelRows || '<div class="meta">leer</div>') + '</div>' +
        '<input id="cfg-new-model" placeholder="Modell-ID hinzufuegen (vendor/model oder model:free)">' +
        '<input id="cfg-new-ctx" type="number" min="1" placeholder="Kontextfenster (optional)">' +
        '<label class="meta"><input id="cfg-new-free" type="checkbox"> free</label>' +
        '<div class="cfgrow"><button class="ghost" id="cfg-model-add">hinzufuegen</button></div>' +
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
      '<div class="meta" style="margin-top:10px">Test ist ein echter Aufruf: Modelle + 1 Completion-Token, Prompt zaehlt mit; bei Listen der erste Key. Das Feld wird direkt geprueft und nicht gespeichert. Werte werden nie angezeigt.</div>'
    $('drawer').classList.add('open')
    $('drawer').setAttribute('aria-hidden', 'false')
    const out = $('cfg-out')
    const request = (path, payload) => api(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: selected.id, ...payload }),
    })
    $('cfg-provider').addEventListener('change', () => openConfig($('cfg-provider').value))
    $('cfg-provider-save').addEventListener('click', async () => {
      const provider = $('cfg-provider').value
      const model = $('cfg-model').value.trim()
      const baseUrl = $('cfg-base').value.trim()
      try {
        const result = await api('/api/config/provider', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ provider, model, baseUrl: provider === 'custom' ? baseUrl : '' }) })
        toast(result.blocked ? 'Overlay geschrieben, aber Prozesswert aktiv: ' + result.active : 'Provider aktiv: ' + result.active)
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
        const stale = result.fetched.stale ? ', ' + result.fetched.stale + ' nicht mehr gemeldet (stale)' : ''
        toast('Pool: ' + result.fetched.total + ' Modelle (' + result.fetched.added + ' neu, ' + result.fetched.updated + ' aktualisiert' + stale + ')')
        openConfig(selected.id)
      } catch (error) {
        button.disabled = false
        button.textContent = 'Modelle laden (live)'
        toast('Fetch: ' + error.message)
      }
    })
    $('cfg-model-add').addEventListener('click', async () => {
      const model = $('cfg-new-model').value.trim()
      if (!model) { toast('Modell-ID fehlt'); return }
      const contextWindow = Number($('cfg-new-ctx').value)
      try {
        const result = await request('/api/config/models', {
          model,
          ...(Number.isFinite(contextWindow) && contextWindow > 0 ? { contextWindow } : {}),
          free: $('cfg-new-free').checked,
        })
        toast('im Pool: ' + result.model)
        openConfig(selected.id)
      } catch (error) {
        toast('Modell: ' + error.message)
      }
    })
    $('cfg-model-filter').addEventListener('input', () => {
      const query = $('cfg-model-filter').value.trim().toLowerCase()
      document.querySelectorAll('.cfg-pool-group').forEach((group) => {
        let visible = 0
        group.querySelectorAll('.cfg-pool-row').forEach((row) => {
          const hit = !query || String(row.getAttribute('data-id') || '').toLowerCase().includes(query) || row.textContent.toLowerCase().includes(query)
          row.style.display = hit ? '' : 'none'
          if (hit) visible += 1
        })
        group.style.display = visible ? '' : 'none'
      })
    })
    document.querySelectorAll('.cfg-weight').forEach((input) => {
      input.addEventListener('change', async () => {
        const model = input.getAttribute('data-model')
        try {
          await request('/api/config/models', { model, weight: Number(input.value) })
          toast('Gewicht gespeichert: ' + model)
          openConfig(selected.id)
        } catch (error) {
          toast('Gewicht: ' + error.message)
        }
      })
    })
    document.querySelectorAll('.cfg-model-remove').forEach((button) => {
      button.addEventListener('click', async () => {
        const model = button.getAttribute('data-model')
        try {
          const result = await request('/api/config/models/remove', { model })
          toast(result.template ? 'Override entfernt; Template-Modell bleibt (Gewicht 0 deaktiviert)' : 'entfernt: ' + model)
          openConfig(selected.id)
        } catch (error) {
          toast('Entfernen: ' + error.message)
        }
      })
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
