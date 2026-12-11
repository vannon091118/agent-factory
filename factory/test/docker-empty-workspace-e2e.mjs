// Echter Server-/UI-Test ohne Workspace-Registry: eigener, frisch gestarteter
// Docker-Stack mit leerem FACTORY_WORKSPACES. Kein Route-Mock, keine Rotation,
// ein eigenes agentfactory-e2e-* Projekt und ein eigener Port.
import assert from 'node:assert/strict'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { openBrowser, requireChromium } from './browser.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const COMPOSE = path.join(ROOT, 'factory', 'docker-compose.yml')
const WATCHDOG = path.join(HERE, 'cleanup-watch.mjs')
const CHECKOUT = createHash('sha1').update(ROOT).digest('hex').slice(0, 8)
const RUN_ID = createHash('sha1').update(`${Date.now()}:${Math.random()}`).digest('hex').slice(0, 8)
const PROJECT = `agentfactory-e2e-empty-${CHECKOUT}-${RUN_ID.slice(0, 6)}`
const TMP = path.join(ROOT, 'factory', 'test', '.tmp')
const OVERRIDE = path.join(TMP, `docker-empty-${CHECKOUT}-${RUN_ID}.yml`)
const KEEP = process.env.FACTORY_DOCKER_E2E_KEEP === '1'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

function compose(args, { hostPort = 1, timeout = 300000 } = {}) {
  return spawnSync('docker', ['compose', '-p', PROJECT, '-f', COMPOSE, '-f', OVERRIDE, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      FACTORY_HOST_PORT: String(hostPort),
      FACTORY_PROJECT_DIR: ROOT,
      COMPOSE_PROJECT_NAME: PROJECT,
      // Compose interpoliert den Bind auf dem Host; die Container-Umgebung
      // allein verschiebt den Mount nicht.
      FACTORY_EDIT_WORKSPACE_DIR: EDIT_DIR,
    },
    timeout,
  })
}

async function waitHealth(base) {
  let last = ''
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const response = await fetch(`${base}/api/health`)
      const data = await response.json()
      if (response.ok && data.ok && data.source === 'docker') return data
      last = `HTTP ${response.status} source=${data.source || '?'}`
    } catch (error) {
      last = error.message
    }
    await sleep(500)
  }
  throw new Error(`Leerer Workspace-Stack nicht healthy: ${last}`)
}

function assertBrowser() {
  try {
    requireChromium()
  } catch (error) {
    throw new Error(`${error.message} Vor dem Docker-Test \`npm run test:ui:install\` ausfuehren.`)
  }
}

const EDIT_DIR = path.join(TMP, 'workspace-edit')

function writeOverride() {
  mkdirSync(TMP, { recursive: true })
  // Compose bindet E mit create_host_path: false; das Verzeichnis muss vor dem
  // up existieren und liegt ausserhalb des Repos.
  mkdirSync(EDIT_DIR, { recursive: true })
  writeFileSync(OVERRIDE, `services:
  daemon:
    environment:
      FACTORY_WORKERS: "1"
      FACTORY_ROUTE_ALL_PROVIDERS: "0"
      FACTORY_FALLBACK_PROVIDERS: ""
      FACTORY_WORKSPACES: ""
      NVIDIA_API_KEY: ""
      NVIDIA_API_KEYS: ""
      NVIDIA_NIM_API_KEY: ""
      GROQ_API_KEY: ""
      AGNES_API_KEY: ""
      OPENROUTER_API_KEY: ""
`, { mode: 0o600 })
}

async function main() {
  let base = null
  let hostPort = null
  let watchdog = null
  let stackTouched = false
  let cleaned = false
  let browser = null

  const cleanupFailure = (message) => {
    console.error(`Leerer-Workspace-Cleanup: ${message}`)
    // Ein haengender Stack oder eine liegen bleibende Override-Datei darf nicht
    // als gruener Test durchgehen, nur weil die Assertions vorher passten.
    process.exitCode = 1
  }

  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    try {
      if (stackTouched && !KEEP) {
        const down = compose(['down', '-v', '--remove-orphans'], { hostPort: hostPort || 1, timeout: 120000 })
        if (down.status !== 0) cleanupFailure((down.stderr || down.stdout || '').slice(-500))
      }
    } catch (error) {
      cleanupFailure(error.message)
    }
    // Testaufbau: Fehler absichtlich ignoriert
    try { watchdog?.kill('SIGTERM') } catch {}
    // Testaufbau: Fehler absichtlich ignoriert
    try { browser?.close() } catch {}
    try { rmSync(OVERRIDE, { force: true }) } catch (error) { cleanupFailure(error.message) }
  }

  process.once('SIGINT', () => { cleanup(); process.exit(130) })
  process.once('SIGTERM', () => { cleanup(); process.exit(143) })

  try {
    assertBrowser()
    hostPort = await freePort()
    writeOverride()
    watchdog = spawn(process.execPath, [WATCHDOG, PROJECT, COMPOSE, OVERRIDE, String(process.pid), KEEP ? '1' : '0', '', '', ''], {
      detached: true,
      stdio: 'ignore',
    })
    watchdog.unref()
    stackTouched = true
    const up = compose(['up', '-d', '--build', 'daemon'], { hostPort, timeout: 600000 })
    if (up.error) throw new Error(`docker compose up nicht startbar: ${up.error.message}`)
    if (up.status !== 0) throw new Error(`docker compose up Exit ${up.status}\n${(up.stderr || up.stdout || '').slice(-2500)}`)
    const mapped = compose(['port', 'daemon', '7717'], { hostPort })
    const mapping = `${mapped.stdout || ''}${mapped.stderr || ''}`.trim()
    if (mapped.status !== 0 || !mapping.includes(`127.0.0.1:${hostPort}`)) throw new Error(`Portmapping fehlt: ${mapping || 'leer'}`)
    base = `http://127.0.0.1:${hostPort}`
    await waitHealth(base)

    const workspacesResponse = await fetch(`${base}/api/workspaces`)
    const workspaces = await workspacesResponse.json()
    assert.equal(workspacesResponse.status, 200, `Workspaces HTTP ${workspacesResponse.status}`)
    assert.equal(Array.isArray(workspaces.workspaces), true, 'Workspaces ist keine Liste')
    assert.equal(workspaces.workspaces.length, 0, `Leerer Katalog enthaelt ${workspaces.workspaces.length} Eintraege`)
    assert.equal(workspaces.configured, false, 'Leerer Katalog meldet configured=true')
    assert.equal(workspaces.reasonCode, 'keine_konfiguration', 'Leerer Katalog hat keinen festen Grund')
    assert.doesNotMatch(JSON.stringify(workspaces), /\/workspaces\/|\/home\/|\\workspaces\\/, 'API leakt einen Workspace-Root')
    assert.ok(!JSON.stringify(workspaces).includes('W'), 'API bietet ohne Konfiguration ein W an')

    // Erst das Ziel beweisen, dann der Browser. Ohne lebenden Daemon bricht der
    // Lauf ab, statt eine leere Seite zu pruefen.
    browser = await openBrowser({ uiUrl: base, apiUrl: base, token: String(process.env.FACTORY_TOKEN || '').trim(), suite: 'docker-empty-e2e' })
    const page = await browser.newPage()
    await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 20000 })
    await page.waitForSelector('#jobform', { timeout: 10000 })
    await page.waitForFunction(() => document.querySelector('#workspace-select')?.textContent.includes('kein zusätzlicher Workspace konfiguriert'), null, { timeout: 10000 })
    const ui = await page.evaluate(() => {
      const select = document.querySelector('#workspace-select')
      return {
        tag: select?.tagName || '',
        value: select?.value || '',
        options: [...(select?.options || [])].map((option) => ({ value: option.value, text: option.textContent, disabled: option.disabled })),
        title: select?.title || '',
        projectTitle: document.querySelector('#project')?.title || '',
      }
    })
    assert.equal(ui.tag, 'SELECT', 'Workspace ist kein echtes Dropdown')
    assert.equal(ui.value, '', 'Leerer Katalog waehlt still einen Workspace')
    assert.equal(ui.options.length, 1, `Leerer Katalog zeigt ${ui.options.length} Optionen`)
    assert.equal(ui.options[0].disabled, true, 'Leere Option ist nicht deaktiviert')
    assert.match(ui.options[0].text, /kein zusätzlicher Workspace konfiguriert/i, 'Leere Option ist nicht ehrlich benannt')
    assert.doesNotMatch(ui.options[0].text, /W · read-only/, 'Leerer Katalog zeigt W')
    assert.match(ui.title, /Kein zusaetzlicher read-only Workspace/i, 'Leerer-Katalog-Tooltip ist irrefuehrend')
    assert.match(ui.projectTitle, /Workspace wird oben ausgewaehlt/i, 'Projektfeld behauptet weiterhin eine feste Workspace-Bindung')
    assert.equal(await page.locator('#workspace-select').inputValue(), '', 'Workspace-Feld hat einen Wert')
    assert.equal(await page.locator('#workspace-select option').count(), 1, 'DOM zeigt eine zweite Workspace-Option')
    await browser.close()
    browser = null
    console.log(`PASS  docker_e2e.docker-user-workspace-empty — workspaces=[] configured=false reason=${workspaces.reasonCode} tag=${ui.tag} optionen=${ui.options.length} disabled=${ui.options[0].disabled} value=${ui.value || '<leer>'} wOption=${ui.options.some((option) => option.value === 'W')} freitext=${ui.tag !== 'SELECT'}`)
  } finally {
    // Testaufbau: Fehler absichtlich ignoriert
    try { await browser?.close() } catch {}
    browser = null
    cleanup()
  }
}

main().catch((error) => {
  console.error(`FAIL  docker_e2e.docker-user-workspace-empty — ${error.message}`)
  process.exitCode = 1
})
