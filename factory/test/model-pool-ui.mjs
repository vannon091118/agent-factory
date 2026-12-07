// UI-Abnahme fuer den Modell-Pool: laedt die tatsaechlich ausgelieferte
// factory/ui/index.html, importiert app.js (echtes #config-Binding) und
// config.js gegen einen echten Daemon mit /models-Stub.
//
// Geprueft wird der Vertrag, der zuletzt gefehlt hat: ein Fetch fuellt nur den
// Katalog ("verfuegbar"), geroutet wird ausschliesslich die Nutzerauswahl im
// Pool. Dazu kommen Preis/Free, Gewicht, Entfernen, Stale und der Origin-Guard.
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

  // Echte DOM-Namen: der getestete UI-Code greift ueber beide zu
  // (`closest()` hoch, `parentNode` in Modulen, `children` runter).
  get parentNode() {
    return this.parent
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

  // Ein Anhaenge-Pfad fuer alle drei Varianten: Knoten bekommt einen Parent,
  // landet an der richtigen Stelle und die id-Registry wird neu indiziert.
  // Ohne das verhaelt sich der Shim anders als der Browser und UI-Module
  // scheitern am Bootstrap (Buehne, Drawer) statt an ihrer eigenen Logik.
  insertNode(node, index) {
    const child = node instanceof ShimElement ? node : String(node)
    if (child instanceof ShimElement) child.parent = this
    this.nodes.splice(index, 0, child)
    documentRef.reindex()
    return child
  }

  appendChild(node) {
    return this.insertNode(node, this.nodes.length)
  }

  append(...items) {
    for (const item of items) this.appendChild(item)
  }

  prepend(...items) {
    items.forEach((item, offset) => this.insertNode(item, offset))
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

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null
  }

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
const rowOf = (id) => documentRef.querySelectorAll('.pool-row')
  .find((element) => element.getAttribute('data-id') === id) || null
const sectionOf = (name) => documentRef.querySelectorAll('.pool-section')
  .find((element) => element.getAttribute('data-section') === name) || null
const groupOf = (section, label) => documentRef.querySelectorAll('.cfg-pool-group')
  .find((element) => element.getAttribute('data-section') === section && element.getAttribute('data-group') === label) || null
const statusOf = (id) => rowOf(id)?.querySelectorAll('.pool-state')[0]?.textContent.trim() || ''
const metaOf = (id) => rowOf(id)?.querySelectorAll('.pool-meta')[0]?.textContent.trim() || ''
const poolStateOf = (id) => rowOf(id)?.getAttribute('data-pool') || ''
const countText = () => documentRef.getElementById('cfg-pool-count')?.textContent.trim() || ''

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
  ok('ui.pool_sections', Boolean(sectionOf('pool')) && Boolean(sectionOf('available')) && Boolean(documentRef.getElementById('cfg-pool-list')), 'getrennte Zonen statt einer Sammelliste')
  // Template-Modelle sind normale Kandidaten: der echte +Pool- und der
  // Remove-Button muessen beide funktionieren, ohne Gewicht-0-Ersatz.
  ok('ui.template_candidate', poolStateOf('gpt-oss:20b') === '0', `Template gpt-oss:20b data-pool=${poolStateOf('gpt-oss:20b')}`)
  rowOf('gpt-oss:20b').querySelectorAll('button.pool-add')[0].dispatch('click')
  await waitFor('Template im Pool', () => poolStateOf('gpt-oss:20b') === '1')
  const templateAdded = poolModel(await configData(), 'gpt-oss:20b')
  rowOf('gpt-oss:20b').querySelectorAll('button.pool-remove')[0].dispatch('click')
  await waitFor('Template wieder raus', () => poolStateOf('gpt-oss:20b') === '0')
  const templateRemoved = poolModel(await configData(), 'gpt-oss:20b')
  ok('ui.template_add_remove', templateAdded?.pool === true && templateAdded?.enabled === true &&
    templateRemoved?.pool === false && templateRemoved?.enabled === false && templateRemoved?.weight === 1,
  JSON.stringify({ added: templateAdded?.pool, removed: templateRemoved?.pool, weight: templateRemoved?.weight }))

  // Fetch-Button: echte Handler-Funktion, echter Server, Stub-/models.
  documentRef.getElementById('cfg-models-fetch').dispatch('click')
  await waitFor('Kandidaten nach Fetch', () => poolStateOf('pool/free-chat') === '0' && poolStateOf('pool/paid-chat') === '0')
  ok('ui.fetch_candidates_only', poolStateOf('pool/free-chat') === '0' && poolStateOf('pool/paid-chat') === '0' && poolStateOf('pool/partial-price') === '0', JSON.stringify({ free: poolStateOf('pool/free-chat'), paid: poolStateOf('pool/paid-chat') }))
  ok('ui.pool_count_after_fetch', /0 im Pool · 4 verfügbar/.test(countText()), countText() + ' (Template + 3 Kandidaten, nichts vorausgewaehlt)')
  const freeGroup = groupOf('available', 'free')
  const paidGroup = groupOf('available', 'bezahlt / Preis unbekannt')
  ok('ui.fetch_free_group', Boolean(freeGroup) && freeGroup.textContent.includes('pool/free-chat') && metaOf('pool/free-chat').startsWith('free'), metaOf('pool/free-chat'))
  ok('ui.fetch_paid_group', Boolean(paidGroup) && paidGroup.textContent.includes('pool/paid-chat') && metaOf('pool/paid-chat').includes('$0.50 / $1.50 · 1M'), paidGroup?.textContent.slice(0, 160))
  ok('ui.partial_price', metaOf('pool/partial-price').startsWith('Preis n/a'), metaOf('pool/partial-price'))
  const fetchToast = documentRef.getElementById('toast').textContent
  ok('ui.fetch_toast_count', /· 0 im Pool$/.test(fetchToast) && /^0 im Pool/.test(countText()), JSON.stringify({ toast: fetchToast, count: countText() }))
  ok('ui.manual_form_visible', Boolean(documentRef.getElementById('cfg-new-model')?.closest('.cfg-add')) && !documentRef.getElementById('cfg-new-model')?.closest('details'), 'manuelles Hinzufuegen steht nicht mehr hinter details')
  ok('ui.groups_separate', !paidGroup.textContent.includes('pool/free-chat') && !freeGroup.textContent.includes('pool/paid-chat'), 'free und bezahlt sind disjunkt')
  const fetchedConfig = await configData()
  const fetchedFree = poolModel(fetchedConfig, 'pool/free-chat')
  ok('ui.fetch_not_routed', fetchedFree?.pool === false && fetchedFree?.enabled === false, JSON.stringify({ pool: fetchedFree?.pool, enabled: fetchedFree?.enabled }))

  // Beweis vor der Auswahl: der echte Router ignoriert den Kandidaten.
  const { chooseRoute } = await import('../lib/model-router.mjs')
  const { reloadProviders } = await import('../lib/providers.mjs')
  const beforeSelect = chooseRoute({
    role: 'editor',
    task: 'candidate must not route',
    providerId: 'ollama',
    contextBytes: 0,
    config: { routeStrategy: 'spread' },
  })
  ok('ui.candidate_not_routed', beforeSelect?.model?.id !== 'pool/free-chat', beforeSelect?.model?.id || 'kein Sieger')

  // Nutzerauswahl ueber den echten + Pool-Button.
  rowOf('pool/free-chat').querySelectorAll('button.pool-add')[0].dispatch('click')
  await waitFor('free im Pool', () => poolStateOf('pool/free-chat') === '1')
  const afterAdd = await configData()
  const selectedFree = poolModel(afterAdd, 'pool/free-chat')
  ok('ui.add_to_pool', selectedFree?.pool === true && selectedFree?.enabled === true && statusOf('pool/free-chat') === '1 · neutral', JSON.stringify({ pool: selectedFree?.pool, enabled: selectedFree?.enabled, status: statusOf('pool/free-chat') }))
  ok('ui.pool_groups', Boolean(groupOf('pool', 'free')) && !groupOf('available', 'free'), 'free ist im Pool eine eigene Gruppe')

  // Gewicht ueber das echte Input setzen (change-Handler).
  rowOf('pool/free-chat').querySelectorAll('input')[0].value = '10'
  rowOf('pool/free-chat').querySelectorAll('input')[0].dispatch('change')
  await waitFor('Gewicht 10', () => statusOf('pool/free-chat') === '10 · +0.27')
  const afterWeight = await configData()
  const savedWeight = poolModel(afterWeight, 'pool/free-chat')
  ok('ui.weight_saved', savedWeight?.weight === 10 && savedWeight?.enabled === true && savedWeight?.pool === true, JSON.stringify({ weight: savedWeight?.weight, enabled: savedWeight?.enabled }))

  // Ein geleertes Feld ist keine 0: Wert bleibt, Status bleibt, Toast sagt es.
  rowOf('pool/free-chat').querySelectorAll('input')[0].value = ''
  rowOf('pool/free-chat').querySelectorAll('input')[0].dispatch('change')
  await waitFor('leeres Gewicht abgefangen', () => documentRef.getElementById('toast').textContent.includes('unverändert'))
  const afterEmptyWeight = await configData()
  const stillWeighted = poolModel(afterEmptyWeight, 'pool/free-chat')
  ok('ui.weight_empty_keeps', stillWeighted?.weight === 10 && statusOf('pool/free-chat') === '10 · +0.27' && rowOf('pool/free-chat').querySelectorAll('input')[0].value === '10', JSON.stringify({ weight: stillWeighted?.weight, status: statusOf('pool/free-chat'), field: rowOf('pool/free-chat').querySelectorAll('input')[0].value }))

  // Beweis, dass der echte Router das UI-Modell tatsaechlich waehlt. Der
  // Testprozess hat einen eigenen Provider-Cache; nach der Aenderung im
  // Daemon muss er die SQLite-Wahrheit neu lesen.
  reloadProviders()
  const route = chooseRoute({
    role: 'editor',
    task: 'UI model pool proof',
    providerId: 'ollama',
    contextBytes: 0,
    config: { routeStrategy: 'spread' },
  })
  ok('ui.route_uses_model', route?.model?.id === 'pool/free-chat', JSON.stringify({ winner: route?.model?.id, alternatives: route?.alternatives?.slice(0, 3) }))

  // Manuell hinzufuegen ueber die echten Inputs/den echten Button.
  documentRef.getElementById('cfg-new-model').value = 'ui/weighted-chat'
  documentRef.getElementById('cfg-new-ctx').value = '65536'
  documentRef.getElementById('cfg-model-add').dispatch('click')
  await waitFor('manuelles Modell', () => Boolean(rowOf('ui/weighted-chat')))
  ok('ui.manual_add', poolStateOf('ui/weighted-chat') === '1' && statusOf('ui/weighted-chat') === '1 · neutral', JSON.stringify({ pool: poolStateOf('ui/weighted-chat'), status: statusOf('ui/weighted-chat') }))

  // Entfernen nimmt aus dem Pool, nicht aus dem Katalog.
  rowOf('ui/weighted-chat').querySelectorAll('button.pool-remove')[0].dispatch('click')
  await waitFor('Modell aus Pool', () => poolStateOf('ui/weighted-chat') === '0')
  const afterRemove = await configData()
  const removedManual = poolModel(afterRemove, 'ui/weighted-chat')
  ok('ui.remove_from_pool', removedManual?.pool === false && removedManual?.enabled === false && poolStateOf('ui/weighted-chat') === '0', JSON.stringify({ pool: removedManual?.pool, enabled: removedManual?.enabled }))
  ok('ui.remove_keeps_catalog', Boolean(rowOf('ui/weighted-chat')) && rowOf('ui/weighted-chat').textContent.includes('65536 ctx'), rowOf('ui/weighted-chat')?.textContent)

  // "aus" (Gewicht 0) bleibt im Pool, "stale" ist etwas anderes.
  rowOf('pool/free-chat').querySelectorAll('input')[0].value = '0'
  rowOf('pool/free-chat').querySelectorAll('input')[0].dispatch('change')
  await waitFor('free aus', () => statusOf('pool/free-chat') === 'aus')
  ok('ui.weight_zero_pauses', poolStateOf('pool/free-chat') === '1' && statusOf('pool/free-chat') === 'aus', JSON.stringify({ pool: poolStateOf('pool/free-chat'), status: statusOf('pool/free-chat') }))

  // Re-Add nach Pause: Gewicht 1, wieder routbar.
  rowOf('pool/free-chat').querySelectorAll('button.pool-remove')[0].dispatch('click')
  await waitFor('free aus Pool', () => poolStateOf('pool/free-chat') === '0')
  rowOf('pool/free-chat').querySelectorAll('button.pool-add')[0].dispatch('click')
  await waitFor('free wieder im Pool', () => poolStateOf('pool/free-chat') === '1')
  const afterReadd = await configData()
  const readded = poolModel(afterReadd, 'pool/free-chat')
  ok('ui.readd_routable', readded?.pool === true && readded?.weight === 1 && statusOf('pool/free-chat') === '1 · neutral', JSON.stringify({ pool: readded?.pool, weight: readded?.weight, status: statusOf('pool/free-chat') }))

  // Paid in den Pool, dann vom Stub entfernen: stale, sichtbar, nicht geloescht.
  rowOf('pool/paid-chat').querySelectorAll('button.pool-add')[0].dispatch('click')
  await waitFor('paid im Pool', () => poolStateOf('pool/paid-chat') === '1')
  stubModels.splice(stubModels.findIndex((model) => model.id === 'pool/paid-chat'), 1)
  documentRef.getElementById('cfg-models-fetch').dispatch('click')
  try {
    await waitFor('paid stale', () => statusOf('pool/paid-chat') === 'stale')
  } catch (error) {
    const diagnostic = await configData()
    console.log('STALE_DIAGNOSTIC', JSON.stringify(poolModel(diagnostic, 'pool/paid-chat')))
    console.log('ROWS_DIAGNOSTIC', JSON.stringify(documentRef.querySelectorAll('.pool-row').map((row) => ({
      id: row.getAttribute('data-id'),
      pool: row.getAttribute('data-pool'),
      spans: row.querySelectorAll('.pool-state').map((span) => span.textContent.trim()),
    }))))
    throw error
  }
  const staleToast = documentRef.getElementById('toast').textContent
  ok('ui.stale_vs_off', poolStateOf('pool/paid-chat') === '1' && statusOf('pool/paid-chat') === 'stale' && statusOf('pool/free-chat') !== 'stale', JSON.stringify({ paid: statusOf('pool/paid-chat'), free: statusOf('pool/free-chat'), toast: staleToast }))
  ok('ui.stale_toast', staleToast.includes('stale') && !staleToast.includes('(aus)'), staleToast)

  // Die Pool-POSTs laufen mit same-origin; ein fremder Origin muss 403 sein.
  const foreign = await nativeFetch(BASE + '/api/config/models', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' },
    body: JSON.stringify({ provider: 'ollama', model: 'evil/origin-model', pool: true }),
  })
  const afterForeign = await configData()
  ok('ui.origin_guard', foreign.status === 403 && !poolModel(afterForeign, 'evil/origin-model'), `HTTP ${foreign.status}`)

  // Filter nutzt die echte Render-Schleife des UI-Codes.
  documentRef.getElementById('cfg-model-filter').value = 'paid-chat'
  documentRef.getElementById('cfg-model-filter').dispatch('input')
  const visibleIds = documentRef.querySelectorAll('.pool-row').map((row) => row.getAttribute('data-id'))
  ok('ui.filter', visibleIds.length === 1 && visibleIds[0] === 'pool/paid-chat' && !rowOf('pool/free-chat') && !rowOf('gpt-oss:20b'), JSON.stringify(visibleIds))
  documentRef.getElementById('cfg-model-filter').value = ''
  documentRef.getElementById('cfg-model-filter').dispatch('input')
  ok('ui.filter_clear', Boolean(rowOf('gpt-oss:20b')) && Boolean(rowOf('pool/free-chat')) && Boolean(rowOf('pool/paid-chat')), 'alle Zeilen wieder sichtbar')

  // Re-Enable per Gewicht: stale -> 5x, Server stale=false.
  rowOf('pool/paid-chat').querySelectorAll('input')[0].value = '5'
  rowOf('pool/paid-chat').querySelectorAll('input')[0].dispatch('change')
  await waitFor('paid reaktiviert', () => statusOf('pool/paid-chat') === '5 · +0.12')
  const afterRevive = await configData()
  const revived = poolModel(afterRevive, 'pool/paid-chat')
  ok('ui.stale_revive', revived?.enabled === true && revived?.stale === false && revived?.weight === 5 && revived?.pool === true, JSON.stringify({ enabled: revived?.enabled, stale: revived?.stale, weight: revived?.weight }))

  const { closeDb } = await import('../lib/db.mjs')
  closeDb()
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
