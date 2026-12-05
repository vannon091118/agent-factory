// Provider-/Key-Konfiguration: eigener UI-Baustein.
import { $, esc, api, toast } from './core.js'

export async function openConfig(focusProvider) {
  try {
    const cfg = await api('/api/config')
    const providers = cfg.providers || []
    const selected = providers.find((p) => p.id === (focusProvider || cfg.provider?.id)) || providers[0] || {}
    const models = selected.models || []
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
    const modelList = '<datalist id="cfg-model-list">' + models.map((m) => '<option value="' + esc(m.id) + '">' + esc(m.contextWindow || '') + '</option>').join('') + '</datalist>'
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
        (cfg.modelValid === false && selected.id === cfg.provider?.id ? '<div class="meta">Modell nicht im Template; aktiv ist ' + esc(cfg.model) + '</div>' : '') +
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
