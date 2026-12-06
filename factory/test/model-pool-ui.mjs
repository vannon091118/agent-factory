// UI-Abnahme fuer den Modell-Pool: laedt die tatsaechlich ausgelieferte
// factory/ui/index.html, importiert app.js (echtes #config-Binding) und
// config.js gegen einen echten Daemon mit /models-Stub.
//
// Warum DOM-Shim statt Browser: In dieser Umgebung fehlen die Chromium-
// Systemlibs und sudo ist durch no_new_privs blockiert. Der Shim ersetzt nur
// document/Element/fetch; der getestete Code ist die echte UI-Datei, kein
// Nachbau. Damit werden Selektoren und Handler rot, wenn sie brechen.
import http from 'node:http'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { mkdir, readFile, rm } from 'node:fs/promises'
import { register } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const TMP = path.join(ROOT, 'factory', 'test', '.model-pool-ui-test')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let failed = 0
const ok = (name, condition, detail = '') => {
  if (condition) console.log(`PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  else { failed += 1; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

// --- Mini-DOM -------------------------------------------------------------
const VOID_TAGS = new Set(['input', 'br', 'img', 'hr', 'meta', 'link'])
const decodeHtml = (value) => String(value ?? '')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&')

function parseAttributes(text) {
  const attrs = {}
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)(?:\s*=\s*"([^"]*)")?/g
  let match
  while ((match = re.exec(String(text || '')))) {
    if (match[1] === '/') continue
    attrs[match[1]] = match[2] === undefined ? '' : decodeHtml(match[2])
  }
  return attrs
}

class ShimElement {
  constructor(tagName, attrs = {}) {
    this.tagName = String(tagName).toUpperCase()
    this.attrs = attrs
    this.nodes = []
    this.listeners = new Map()
    this.style = {}
    this._value = attrs.value === undefined ? '' : attrs.value
    this._selectValue = undefined
    this.checked = Object.hasOwn(attrs, 'checked')
    this.disabled = Object.hasOwn(attrs, 'disabled')
    this.dataset = {}
    for (const [name, value] of Object.entries(attrs)) {
      if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase())] = value
    }
    this.parent = null
    const classes = String(attrs.class || '').split(/\s+/).filter(Boolean)
    const set = new Set(classes)
    this._classes = set
    this.classList = {
      add: (...names) => names.forEach((name) => set.add(name)),
      remove: (...names) => names.forEach((name) => set.delete(name)),
      contains: (name) => set.has(name),
      toggle: (name) => (set.has(name) ? (set.delete(name), false) : (set.add(name), true)),
    }
  }

  get children() {
    return this.nodes.filter((node) => node instanceof ShimElement)
  }

  get value() {
    if (this.tagName === 'SELECT') {
      if (this._selectValue !== undefined) return this._selectValue
      const selected = this.querySelectorAll('option').find((option) => Object.hasOwn(option.attrs, 'selected'))
      const first = this.querySelectorAll('option')[0]
      return selected?.attrs.value ?? first?.attrs.value ?? ''
    }
    return this._value
  }

  set value(value) {
    if (this.tagName === 'SELECT') this._selectValue = String(value)
    else this._value = String(value)
  }

  get options() {
    return this.querySelectorAll('option')
  }

  get className() {
    return [...this._classes].join(' ')
  }

  set className(value) {
    this._classes.clear()
    for (const name of String(value).split(/\s+/).filter(Boolean)) this._classes.add(name)
  }

  get textContent() {
    return this.nodes.map((node) => (typeof node === 'string' ? node : node.textContent)).join('')
  }

  set textContent(value) {
    this.nodes = [String(value)]
    documentRef.reindex()
  }

  set innerHTML(html) {
    this.nodes = parseHtml(String(html))
    this._selectValue = undefined
    documentRef.reindex()
  }

  get innerHTML() {
    return ''
  }

  setAttribute(name, value) {
    this.attrs[name] = String(value)
    if (name === 'id') documentRef.reindex()
  }

  getAttribute(name) {
    return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null
  }

  addEventListener(type, handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, [])
    this.listeners.get(type).push(handler)
  }

  dispatch(type) {
    for (const handler of this.listeners.get(type) || []) {
      const result = handler({ target: this, type })
      if (result && typeof result.catch === 'function') result.catch((error) => { throw error })
    }
  }

  prepend(...items) {
    this.nodes.unshift(...items)
  }

  get lastChild() {
    return this.nodes[this.nodes.length - 1] || null
  }

  remove() {
    if (!this.parent) return
    const index = this.parent.nodes.indexOf(this)
    if (index >= 0) this.parent.nodes.splice(index, 1)
  }

  contains(other) {
    return other === this || this.children.some((child) => child.contains(other))
  }

  matches(selector) {
    return matchesSelector(this, selector)
  }

  closest(selector) {
    let element = this
    while (element) {
      if (element.matches(selector)) return element
      element = element.parent
    }
    return null
  }

  focus() {}

  blur() {}

  scrollIntoView() {}

  querySelectorAll(selector) {
    const out = []
    const visit = (element) => {
      if (matchesSelector(element, selector)) out.push(element)
      for (const child of element.children) visit(child)
    }
    for (const child of this.children) visit(child)
    return out
  }
}

function matchesSelector(element, selector) {
  return String(selector || '').split(',').some((part) => {
    const text = part.trim()
    const tag = text.match(/^[A-Za-z][A-Za-z0-9-]*/)?.[0]
    if (tag && element.tagName !== tag.toUpperCase()) return false
    for (const className of text.match(/\.[A-Za-z0-9_-]+/g) || []) {
      if (!element.classList.contains(className.slice(1))) return false
    }
    const id = text.match(/#([A-Za-z0-9_-]+)/)?.[1]
    if (id && element.getAttribute('id') !== id) return false
    return Boolean(tag || id || /\.[A-Za-z0-9_-]+/.test(text))
  })
}

function parseHtml(html) {
  const root = { nodes: [] }
  const stack = [root]
  const tagRe = /<(\/?)([A-Za-z0-9-]+)((?:\s+[A-Za-z_:][-A-Za-z0-9_:.]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/g
  let lastIndex = 0
  const pushText = (text) => {
    if (text) stack[stack.length - 1].nodes.push(decodeHtml(text))
  }
  let match
  while ((match = tagRe.exec(html))) {
    pushText(html.slice(lastIndex, match.index))
    lastIndex = tagRe.lastIndex
    const closing = match[1] === '/'
    const tag = match[2]
    if (closing) {
      for (let i = stack.length - 1; i > 0; i -= 1) {
        if (stack[i].tagName === tag.toUpperCase()) {
          stack.length = i
          break
        }
      }
      continue
    }
    const element = new ShimElement(tag, parseAttributes(match[3]))
    const parent = stack[stack.length - 1]
    element.parent = parent instanceof ShimElement ? parent : null
    parent.nodes.push(element)
    if (!VOID_TAGS.has(tag.toLowerCase()) && !match[0].trimEnd().endsWith('/>')) stack.push(element)
  }
  pushText(html.slice(lastIndex))
  return root.nodes
}

const body = new ShimElement('body')
const indexHtml = await readFile(path.join(ROOT, 'factory', 'ui', 'index.html'), 'utf8')
const indexBody = indexHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] || indexHtml
body.nodes = parseHtml(indexBody)

const registry = new Map()
const documentRef = {
  body,
  activeElement: null,
  addEventListener: () => {},
  getElementById: (id) => registry.get(id) || null,
  querySelectorAll: (selector) => body.querySelectorAll(selector),
  querySelector: (selector) => body.querySelectorAll(selector)[0] || null,
  createElement: (tag) => new ShimElement(tag),
  reindex: () => {
    registry.clear()
    const visit = (element) => {
      const id = element.getAttribute('id')
      if (id) registry.set(id, element)
      for (const child of element.children) visit(child)
    }
    visit(body)
  },
}
documentRef.reindex()
globalThis.document = documentRef
globalThis.window = { document: documentRef }

// --- Test-Setup -----------------------------------------------------------
await rm(TMP, { recursive: true, force: true })
await mkdir(TMP, { recursive: true })

process.env.FACTORY_DATA_DIR = TMP
process.env.FACTORY_DB = path.join(TMP, 'factory.db')
process.env.FACTORY_PROVIDER = 'ollama'
process.env.OLLAMA_BASE_URL = '' // wird nach Portwahl gesetzt
delete process.env.FACTORY_MODEL
delete process.env.FACTORY_FALLBACK_PROVIDERS
delete process.env.FACTORY_ROUTE_ALL_PROVIDERS

const stubModels = [
  { id: 'pool/free-chat', context_length: 131072, pricing: { prompt: '0', completion: '0' } },
  { id: 'pool/paid-chat', context_length: 65536, pricing: { prompt: '0.0000005', completion: '0.0000015' } },
  // Halber Preis: die UI darf daraus kein erfundenes $0 machen.
  { id: 'pool/partial-price', context_length: 32768, pricing: { prompt: '0.000001' } },
]

const stub = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url.startsWith('/v1/models')) {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ data: stubModels }))
    return
  }
  res.writeHead(404)
  res.end()
})
await new Promise((resolve) => stub.listen(0, '127.0.0.1', resolve))
const stubPort = stub.address().port

const portProbe = http.createServer()
await new Promise((resolve) => portProbe.listen(0, '127.0.0.1', resolve))
const port = portProbe.address().port
await new Promise((resolve) => portProbe.close(resolve))
const BASE = `http://127.0.0.1:${port}`
process.env.OLLAMA_BASE_URL = `http://127.0.0.1:${stubPort}/v1`

const daemonEnv = {
  ...process.env,
  FACTORY_PORT: String(port),
  FACTORY_HOST: '127.0.0.1',
  FACTORY_DATA_DIR: TMP,
  FACTORY_DB: path.join(TMP, 'factory.db'),
  FACTORY_PROVIDER: 'ollama',
  OLLAMA_BASE_URL: `http://127.0.0.1:${stubPort}/v1`,
  FACTORY_FALLBACK_PROVIDERS: '',
  FACTORY_ROUTE_ALL_PROVIDERS: '0',
  FACTORY_RPM_LIMIT: '100',
  FACTORY_WORKERS: '0',
  FACTORY_API_KEY: '',
  NVIDIA_API_KEY: '',
  NVIDIA_API_KEYS: '',
  NVIDIA_NIM_API_KEY: '',
  AGENT_KEYS: '',
  AGENT_KEYS_FILE: '',
}
delete daemonEnv.FACTORY_MODEL

let daemonLog = ''
const daemon = spawn(process.execPath, [path.join(ROOT, 'factory', 'server.mjs')], {
  cwd: ROOT,
  env: daemonEnv,
  stdio: ['ignore', 'pipe', 'pipe'],
})
daemon.stdout.on('data', (chunk) => { daemonLog += chunk })
daemon.stderr.on('data', (chunk) => { daemonLog += chunk })

// Relative UI-API-Pfade wie im Browser auf die Daemon-Origin aufloesen.
const nativeFetch = globalThis.fetch.bind(globalThis)
globalThis.fetch = (input, init = {}) => {
  if (typeof input !== 'string' || !input.startsWith('/')) return nativeFetch(input, init)
  // Wie ein Browser auf der Daemon-Origin: requireSameOrigin sieht einen
  // echten, erlaubten Origin-Header statt eines keylosen Node-Requests.
  const headers = new Headers(init.headers || {})
  if (!headers.has('Origin')) headers.set('Origin', BASE)
  return nativeFetch(BASE + input, { ...init, headers })
}

const pageErrors = []
process.on('unhandledRejection', (error) => {
  pageErrors.push(error?.stack || String(error))
})

const waitFor = async (label, predicate, timeout = 10000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      if (await predicate()) return
    } catch {}
    await sleep(25)
  }
  throw new Error(`Timeout: ${label}`)
}

const api = async (url, options) => {
  const response = await nativeFetch(BASE + url, options)
  const data = await response.json().catch(() => ({}))
  return { status: response.status, data }
}
const configData = async () => (await api('/api/config')).data
const poolModel = (cfg, id) => (cfg.provider?.models || []).find((model) => model.id === id)
const rowOf = (id) => documentRef.querySelectorAll('.cfg-pool-row')
  .find((element) => element.getAttribute('data-id') === id) || null
const statusOf = (id) => {
  const row = rowOf(id)
  return row ? row.querySelectorAll('span')[1]?.textContent.trim() : ''
}
const priceOf = (id) => rowOf(id)?.querySelectorAll('span')[0]?.textContent.trim() || ''
const groupOf = (label) => documentRef.querySelectorAll('.cfg-pool-group')
  .find((element) => element.getAttribute('data-group') === label) || null

async function startDaemon() {
  for (let i = 0; i < 100; i += 1) {
    try {
      if ((await nativeFetch(`${BASE}/api/health`)).ok) return
    } catch {}
    await sleep(100)
  }
  throw new Error('Daemon nicht erreichbar:\n' + daemonLog.slice(-2000))
}

try {
  await startDaemon()
  ok('ui.daemon', true, `port ${port}`)

  // Echter Entry-Path: index.html-IDs + app.js-Bindung, kein direkter Import
  // von openConfig. Der Loader mappt nur die absoluten /ui/*-Specifier.
  register(new URL('./ui-app-loader.mjs', import.meta.url))
  await import('../ui/app.js')
  const configButton = documentRef.getElementById('config')
  ok('ui.index_html', Boolean(configButton && documentRef.getElementById('drawer') && documentRef.getElementById('drawer-body') && documentRef.getElementById('toast')), 'echte index.html-IDs')
  ok('ui.app_binding', typeof configButton?.listeners.get('click')?.[0] === 'function', 'app.js #config -> openConfig')
  await waitFor('App-Shell-Refresh', () => {
    const model = documentRef.getElementById('m-model')?.textContent.trim()
    return Boolean(model) && model !== '—'
  })
  ok('ui.app_shell_boot', documentRef.getElementById('m-model').textContent.trim() !== '—', documentRef.getElementById('m-model').textContent.trim())
  configButton.dispatch('click')
  await waitFor('Drawer offen', () => documentRef.getElementById('drawer').classList.contains('open') && Boolean(documentRef.getElementById('cfg-models-fetch')))
  ok('ui.drawer_opens', true, 'echter Klick auf #config, Drawer offen')

  // Fetch-Button: echte Handler-Funktion, echter Server, Stub-/models.
  documentRef.getElementById('cfg-models-fetch').dispatch('click')
  await waitFor('free-Gruppe nach Fetch', () => Boolean(groupOf('free')))
  const freeGroup = groupOf('free')
  const paidGroup = documentRef.querySelectorAll('.cfg-pool-group').find((group) => group !== freeGroup)
  ok('ui.fetch_free_group', Boolean(freeGroup) && freeGroup.textContent.includes('pool/free-chat') && priceOf('pool/free-chat') === 'free · fetch', freeGroup?.textContent.slice(0, 120))
  ok('ui.fetch_paid_group', Boolean(paidGroup) && paidGroup.textContent.includes('pool/paid-chat') && paidGroup.textContent.includes('$0.50 / $1.50 · 1M'), paidGroup?.textContent.slice(0, 160))
  ok('ui.partial_price', priceOf('pool/partial-price') === 'Preis n/a · fetch', priceOf('pool/partial-price'))
  ok('ui.groups_separate', !paidGroup.textContent.includes('pool/free-chat') && !freeGroup.textContent.includes('pool/paid-chat'), 'free und bezahlt sind disjunkt')

  // Manuell hinzufuegen ueber die echten Inputs/den echten Button.
  documentRef.getElementById('cfg-new-model').value = 'ui/weighted-chat'
  documentRef.getElementById('cfg-new-ctx').value = '65536'
  documentRef.getElementById('cfg-model-add').dispatch('click')
  await waitFor('manuelles Modell', () => Boolean(rowOf('ui/weighted-chat')))
  ok('ui.manual_add', statusOf('ui/weighted-chat') === '1×', JSON.stringify({ status: statusOf('ui/weighted-chat'), row: rowOf('ui/weighted-chat')?.textContent }))

  // Gewicht ueber das echte Input setzen (change-Handler).
  let weightInput = rowOf('ui/weighted-chat').querySelectorAll('input')[0]
  weightInput.value = '10'
  weightInput.dispatch('change')
  await waitFor('Gewicht 10', () => statusOf('ui/weighted-chat') === '10×')
  const afterWeight = await configData()
  const savedWeight = poolModel(afterWeight, 'ui/weighted-chat')
  ok('ui.weight_saved', savedWeight?.weight === 10 && savedWeight?.enabled === true, JSON.stringify({ weight: savedWeight?.weight, enabled: savedWeight?.enabled }))

  // Beweis, dass der echte Router das UI-Modell tatsaechlich waehlt.
  const { chooseRoute } = await import('../lib/model-router.mjs')
  const route = chooseRoute({
    role: 'editor',
    task: 'UI model pool proof',
    providerId: 'ollama',
    contextBytes: 0,
    config: { fallbackProviders: [], routeStrategy: 'spread' },
  })
  ok('ui.route_uses_model', route?.model?.id === 'ui/weighted-chat', JSON.stringify({ winner: route?.model?.id, alternatives: route?.alternatives?.slice(0, 3) }))
  const { closeDb } = await import('../lib/db.mjs')
  closeDb()

  // Entfernen ueber den echten x-Button.
  rowOf('ui/weighted-chat').querySelectorAll('button.cfg-model-remove')[0].dispatch('click')
  await waitFor('Modell entfernt', () => !rowOf('ui/weighted-chat'))
  const afterRemove = await configData()
  ok('ui.remove', !poolModel(afterRemove, 'ui/weighted-chat'), 'nicht mehr im /api/config-Pool')

  // "aus" (Gewicht 0) und "stale" (Provider meldet nicht mehr) sind getrennt.
  weightInput = rowOf('pool/free-chat').querySelectorAll('input')[0]
  weightInput.value = '0'
  weightInput.dispatch('change')
  await waitFor('free aus', () => statusOf('pool/free-chat') === 'aus')
  stubModels.splice(stubModels.findIndex((model) => model.id === 'pool/paid-chat'), 1)
  documentRef.getElementById('cfg-models-fetch').dispatch('click')
  try {
    await waitFor('paid stale', () => statusOf('pool/paid-chat') === 'stale')
  } catch (error) {
    const diagnostic = await configData()
    console.log('STALE_DIAGNOSTIC', JSON.stringify(poolModel(diagnostic, 'pool/paid-chat')))
    console.log('ROWS_DIAGNOSTIC', JSON.stringify(documentRef.querySelectorAll('.cfg-pool-row').map((row) => ({
      id: row.getAttribute('data-id'),
      spans: row.querySelectorAll('span').map((span) => span.textContent.trim()),
    }))))
    throw error
  }
  const staleToast = documentRef.getElementById('toast').textContent
  ok('ui.stale_vs_off', statusOf('pool/free-chat') === 'aus' && statusOf('pool/paid-chat') === 'stale', JSON.stringify({ free: statusOf('pool/free-chat'), paid: statusOf('pool/paid-chat'), toast: staleToast }))
  ok('ui.stale_toast', staleToast.includes('(stale)') && !staleToast.includes('(aus)'), staleToast)

  // Die Pool-POSTs laufen mit same-origin; ein fremder Origin muss 403 sein.
  const foreign = await nativeFetch(BASE + '/api/config/models', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' },
    body: JSON.stringify({ provider: 'ollama', model: 'evil/origin-model', weight: 1 }),
  })
  const afterForeign = await configData()
  ok('ui.origin_guard', foreign.status === 403 && !poolModel(afterForeign, 'evil/origin-model'), `HTTP ${foreign.status}`)

  // Filter nutzt die echte querySelectorAll-Schleife des UI-Codes.
  documentRef.getElementById('cfg-model-filter').value = 'paid-chat'
  documentRef.getElementById('cfg-model-filter').dispatch('input')
  ok('ui.filter', groupOf('free').style.display === 'none' && groupOf('bezahlt / Preis unbekannt').style.display === '' && rowOf('pool/paid-chat').style.display === '' && rowOf('gpt-oss:20b').style.display === 'none', JSON.stringify({ free: groupOf('free').style.display, paid: groupOf('bezahlt / Preis unbekannt').style.display, hit: rowOf('pool/paid-chat').style.display, miss: rowOf('gpt-oss:20b').style.display }))
  documentRef.getElementById('cfg-model-filter').value = ''
  documentRef.getElementById('cfg-model-filter').dispatch('input')
  ok('ui.filter_clear', groupOf('free').style.display === '' && groupOf('bezahlt / Preis unbekannt').style.display === '' && rowOf('gpt-oss:20b').style.display === '', JSON.stringify({ free: groupOf('free').style.display, paid: groupOf('bezahlt / Preis unbekannt').style.display }))

  // Re-Enable per Gewicht: stale -> 5x, Server stale=false.
  weightInput = rowOf('pool/paid-chat').querySelectorAll('input')[0]
  weightInput.value = '5'
  weightInput.dispatch('change')
  await waitFor('paid reaktiviert', () => statusOf('pool/paid-chat') === '5×')
  const afterRevive = await configData()
  const revived = poolModel(afterRevive, 'pool/paid-chat')
  ok('ui.stale_revive', revived?.enabled === true && revived?.stale === false && revived?.weight === 5, JSON.stringify({ enabled: revived?.enabled, stale: revived?.stale, weight: revived?.weight }))

  ok('ui.no_page_errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '))
} catch (error) {
  failed += 1
  console.log('FAIL  ui.flow — ' + (error.stack || error.message))
  console.log('DRAWER:', documentRef.getElementById('drawer-body')?.textContent.slice(0, 1200))
  console.log('TOAST:', documentRef.getElementById('toast')?.textContent)
  console.log('DAEMON:', daemonLog.slice(-1200))
  if (pageErrors.length) console.log('PAGE_ERRORS:', pageErrors.slice(0, 3).join(' | '))
} finally {
  if (daemon.exitCode === null) {
    const exited = new Promise((resolve) => daemon.once('exit', resolve))
    daemon.kill('SIGKILL')
    await exited
  }
  stub.close()
  await rm(TMP, { recursive: true, force: true })
}

process.exit(failed ? 1 : 0)
