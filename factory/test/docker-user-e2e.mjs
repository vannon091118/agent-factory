// E2E wie ein Nutzer: echter Docker-Container, echter HTTP-Server, echte UI-
// Assets, Session-/Job-/Routing-Persistenz. Pro Lauf genau ein Nutzerfall;
// Faelle rotieren ueber eine kleine SQLite-Datei ausserhalb des Repos.
import assert from 'node:assert/strict'
import http from 'node:http'
import net from 'node:net'
import path from 'node:path'
import os from 'node:os'
import { spawn, spawnSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { openBrowser, requireChromium } from './browser.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const COMPOSE = path.join(ROOT, 'factory', 'docker-compose.yml')
const STUB = path.join(HERE, 'docker-user-stub.mjs')
const WATCHDOG = path.join(HERE, 'cleanup-watch.mjs')
const CHECKOUT = createHash('sha1').update(ROOT).digest('hex').slice(0, 8)
// Nie ein fremdes Compose-Projekt uebernehmen: der Test ruft am Ende down -v
// auf. Ein generierter Name pro Lauf ist test-owned und parallel sicher.
const RUN_ID = createHash('sha1').update(String(Date.now()) + String(Math.random())).digest('hex').slice(0, 8)
const PROJECT = `agentfactory-e2e-${CHECKOUT}-${RUN_ID.slice(0, 6)}`
const STATE = process.env.FACTORY_DOCKER_E2E_STATE || path.join(os.tmpdir(), `agent-factory-docker-e2e-${CHECKOUT}.db`)
const LOCK = path.join(os.tmpdir(), `agent-factory-docker-e2e-${CHECKOUT}.lock`)
const REQUESTED = process.env.FACTORY_DOCKER_E2E_CASE
const LIVE = process.env.FACTORY_DOCKER_E2E_LIVE === '1'
const KEEP = process.env.FACTORY_DOCKER_E2E_KEEP === '1'
const LIVE_MODEL = process.env.FACTORY_DOCKER_E2E_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b'
const TMP = path.join(ROOT, 'factory', 'test', '.tmp')
const OVERRIDE = path.join(TMP, `docker-e2e-${CHECKOUT}-${RUN_ID}.yml`)
const SCREENSHOT = path.join(TMP, `ui-e2e-${RUN_ID}.png`)
const WORKSPACE_DIR = path.join(TMP, `workspace-W-${RUN_ID}`)
// E ist im Betrieb der echte, schreibbare Workspace. Im Test wird er auf ein
// Temp-Verzeichnis gebunden: sonst landet ein Editor-Schreibvorgang im Repo
// (`factory/workspaces` ist nicht ignoriert) und ist von eigener Arbeit nicht
// zu unterscheiden. W und E bleiben getrennt, damit die Read-only-Pruefung
// nicht versehentlich schreibbar wird.
const EDIT_WORKSPACE_DIR = path.join(TMP, `workspace-edit-${RUN_ID}`)
mkdirSync(EDIT_WORKSPACE_DIR, { recursive: true })
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const CASES = [
  {
    id: 'docker-user-session-job-routing',
    label: 'Session anlegen, Job als Nutzer starten, Routing/Modell persistiert sehen',
    async run(ctx) {
      const health = await ctx.json('/api/health')
      assert.equal(health.source, 'docker', `Quelle ist ${health.source}`)
      const html = await ctx.text('/')
      assert.match(html, /<html/i, 'UI-HTML fehlt')
      assert.match(html, /\/ui\/l4-boot\.js/, 'UI-Boot fehlt')
      const modules = await Promise.all(['/ui/l4-boot.js', '/ui/core.js', '/ui/config.js'].map(async (url) => {
        const response = await fetch(`${ctx.base}${url}`)
        return { url, status: response.status, type: response.headers.get('content-type') || '', text: await response.text() }
      }))
      assert.ok(modules.every((m) => m.status === 200 && /javascript/i.test(m.type) && m.text.length > 20), 'UI-Module fehlen')

      const session = await ctx.json('/api/sessions', { method: 'POST', body: { name: 'Docker E2E Session', project: 'factory' } })
      const sessions = await ctx.json('/api/sessions')
      assert.ok(sessions.sessions.some((item) => item.id === session.id && item.project === 'factory'), 'Session nicht sichtbar')

      const queued = await ctx.json('/api/jobs', {
        method: 'POST',
        body: { role: 'thinker', task: `DOCKER-E2E ${session.id}: pruefe die Konfiguration.`, sessionId: session.id },
      })
      const job = await ctx.waitJob(queued.id)
      if (ctx.live) {
        assert.ok(job.contract, `Live-Job ohne Contract: ${job.state}/${job.exit}`)
        assert.ok(['complete', 'complete_with_warnings', 'partial'].includes(job.status), `Live-Job-Contract ${job.status}/${job.state}`)
        if (job.status === 'partial') assert.equal(job.state, 'complete_with_errors', 'partial muss als complete_with_errors enden')
        else assert.equal(job.exit, 0, `Live-Job exit ${job.exit}`)
      } else {
        assert.equal(job.state, 'complete', `Job ${job.state}/${job.exit}: ${job.error || job.contractError || ''}`)
        assert.equal(job.exit, 0, `Job exit ${job.exit}`)
      }
      assert.equal(job.contract?.role, 'thinker', 'Contract-Rolle falsch')
      assert.equal(job.sessionId, session.id, 'Job haengt nicht an der Session')
      assert.equal(job.provider, ctx.expectedProvider, `Provider ${job.provider}`)
      assert.equal(job.model, ctx.expectedModel, `Modell ${job.model}`)

      const trace = await ctx.json('/api/trace?limit=300')
      const routeEvent = trace.events.find((event) => event.type === 'routing.model' && event.jobId === queued.id)
      assert.ok(routeEvent, 'routing.model fehlt im Trace')
      assert.equal(routeEvent.provider, ctx.expectedProvider, 'Trace-Provider falsch')
      const scores = await ctx.json('/api/model-scores')
      assert.ok(scores.scores.some((score) => score.provider === ctx.expectedProvider && score.model === ctx.expectedModel && score.attempts >= 1), 'Model-Score fehlt')
      const board = await ctx.json('/api/board')
      assert.ok(board.statuses.some((status) => status.role === 'thinker'), 'Board-Status fehlt')
      const detail = await ctx.json(`/api/sessions/${encodeURIComponent(session.id)}`)
      assert.ok(detail.session.jobs >= 1 && detail.digest, 'Session-Detail ohne Job/Digest')
      const routing = await ctx.json('/api/routing')
      assert.equal(routing.provider, ctx.expectedProvider, `Routing-Provider ${routing.provider}`)
      return `session=${session.id.slice(-6)} job=${job.id.slice(-6)} provider=${job.provider} model=${job.model}`
    },
  },
  {
    id: 'docker-user-swarm-batch',
    label: 'Schwarm als Nutzer starten und alle Jobs in einer Session abschliessen',
    async run(ctx) {
      const session = await ctx.json('/api/sessions', { method: 'POST', body: { name: 'Docker E2E Schwarm', project: 'factory' } })
      const started = await ctx.json(`/api/sessions/${encodeURIComponent(session.id)}/swarm`, {
        method: 'POST',
        body: { goal: 'DOCKER-E2E Schwarm: pruefe Session und Routing.', collectors: 1, thinkers: 1, editors: 0, reviewers: 1 },
      })
      assert.equal(started.session.id, session.id, 'Schwarm ohne Session')
      assert.equal(started.jobs.length, 3, `Schwarm-Jobs ${started.jobs.length}`)
      const done = []
      for (const item of started.jobs) done.push(await ctx.waitJob(item.id))
      assert.ok(done.every((job) => job.state === 'complete' && job.exit === 0), `Schwarm nicht complete: ${done.map((j) => `${j.role}:${j.state}/${j.exit}`).join(', ')}`)
      assert.ok(done.every((job) => job.sessionId === session.id), 'Schwarm-Job ohne Session')
      assert.ok(done.every((job) => job.model === ctx.expectedModel), 'Schwarm-Modell nicht persistiert')
      const detail = await ctx.json(`/api/sessions/${encodeURIComponent(session.id)}`)
      assert.ok(detail.session.jobs >= 3, `Session-Jobs ${detail.session.jobs}`)
      const board = await ctx.json('/api/board')
      assert.ok(board.statuses.length > 0, 'Board leer')
      return `session=${session.id.slice(-6)} jobs=${done.map((j) => j.role).join('+')}`
    },
  },
  {
    id: 'docker-user-orchestrator-batch-tool',
    label: 'Orchestrator reiht zwei Kindjobs atomar per dispatch_jobs ein',
    manual: true,
    async run(ctx) {
      const session = await ctx.json('/api/sessions', { method: 'POST', body: { name: 'Docker E2E Tool-Batch', project: 'factory' } })
      const started = await ctx.json(`/api/sessions/${encodeURIComponent(session.id)}/swarm`, {
        method: 'POST',
        body: { goal: 'DOCKER-BATCH-TOOL: Delegiere zwei Slices atomar.', hierarchical: true },
      })
      assert.equal(started.jobs.length, 1, `Hierarchie-Jobs ${started.jobs.length}`)
      const root = started.jobs[0]
      assert.equal(root.role, 'orchestrator', `Root-Rolle ${root.role}`)
      const done = await ctx.waitJob(root.id)
      assert.equal(done.state, 'complete', `Orchestrator nicht complete: ${done.state}/${done.exit}`)

      // Der Status kuerzt task, aber die eindeutigen Marker bleiben lesbar.
      const status = await ctx.json('/api/status')
      const summaries = status.jobs.filter((job) => job.task.includes('BATCH-TOOL-CHILD-'))
      assert.equal(summaries.length, 2, `Batch-Kinder ${summaries.length}`)
      const kids = []
      for (const summary of summaries) kids.push(await ctx.waitJob(summary.id))
      assert.ok(kids.every((job) => job.parentId === root.id), `Parent falsch: ${kids.map((j) => j.parentId).join(',')}`)
      assert.ok(kids.every((job) => job.sessionId === session.id), 'Batch-Kind ohne Session')
      assert.ok(kids.every((job) => job.role === 'department-manager' && job.state === 'complete' && job.exit === 0), `Batch-Kinder nicht complete: ${kids.map((j) => `${j.role}:${j.state}/${j.exit}`).join(', ')}`)
      return `session=${session.id.slice(-6)} root=${root.id.slice(-6)} kinder=${kids.length}`
    },
  },
  {
    id: 'docker-user-ui-router',
    label: 'Neuer Nutzerfall: Session und Job über die sichtbare UI, Routing/Modell im Drawer und Strom',
    async run(ctx) {
      // Ein Ziel, ein Browser: Health, Token und L4-Einstieg sind bewiesen,
      // bevor der erste Klick passiert. Headless ist Standard.
      const browser = await openBrowser({ uiUrl: ctx.base, apiUrl: ctx.base, token: ctx.token, suite: 'docker-user-e2e' })
      const page = await browser.newPage({ width: 1440, height: 1000 })
      const consoleErrors = []
      const responses = []
      page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
      page.on('response', (response) => responses.push({ url: response.url(), status: response.status(), method: response.request().method() }))
      try {
        // Der Orchestrator-Contract braucht bei vorhandenem Board-Status eine
        // andere geprüfte Rolle. Ein echter Stub-Job erzeugt diesen Status.
        const warm = await ctx.json('/api/jobs', { method: 'POST', body: { role: 'thinker', task: 'UI-E2E Warmup fuer den Board-Status.' } })
        const warmDone = await ctx.waitJob(warm.id)
        if (ctx.live) assert.ok(warmDone.contract, `UI-Warmup ohne Contract: ${warmDone.state}/${warmDone.exit}`)
        else assert.equal(warmDone.state, 'complete', `UI-Warmup ${warmDone.state}/${warmDone.exit}`)
        await page.goto(ctx.base, { waitUntil: 'domcontentloaded', timeout: 20000 })
        await page.waitForSelector('#jobform', { timeout: 10000 })
        assert.equal(await page.locator('#chats').isVisible(), true, 'Session-Chat-Übersicht ist nicht sichtbar')
        const title = await page.title()
        assert.match(title, /factory/i, `UI-Titel ${title}`)

        // Sichtbarer Klickpfad: Projekt waehlen/eintragen, Auftrag senden; die
        // Session wird bei fehlender Auswahl automatisch aus dem Projektfeld
        // angelegt. Genau hier hing der Nutzer vorher fest.
        assert.equal(await page.locator('#role').inputValue(), 'orchestrator', 'UI-Einstieg ist nicht orchestrator')
        assert.equal(await page.locator('#swarm').isVisible(), true, 'Schwarm-Knopf ist nicht sichtbar')
        const selectableRoles = await page.locator('#role option').evaluateAll((options) => options.map((option) => option.value))
        assert.ok(selectableRoles.includes('orchestrator'), `Schwarm-Auswahl ohne Orchestrator: ${selectableRoles.join(',')}`)
        await page.fill('#project', 'factory')
        await page.fill('#task', 'UI-E2E: pruefe Modellwahl und Routing im sichtbaren Leitstand.')
        const posted = page.waitForResponse((response) => response.url().endsWith('/api/intake') && response.request().method() === 'POST', { timeout: 15000 })
        await page.locator('#jobform button[type="submit"]').click()
        const created = await posted
        assert.equal(created.status(), 202, `Intake-POST HTTP ${created.status()}`)
        const intake = await created.json()
        assert.equal(intake.lane, 'quick', `Intake-Lane ${intake.lane}`)
        const job = intake.job
        assert.ok(job?.id, 'Intake ohne Job')
        assert.ok(job.sessionId, 'Intake-Job ohne Session')
        const session = await ctx.json(`/api/sessions/${encodeURIComponent(job.sessionId)}`)
        assert.equal(session.session.project, 'factory', `Session-Projekt ${session.session.project}`)
        // Die automatisch angelegte Session muss als ausgewaehlte Chat-Karte
        // sichtbar sein, nicht nur im Dropdown existieren.
        await page.waitForFunction((sid) => Boolean(document.querySelector(`#chats [data-session="${sid}"]`)), job.sessionId, { timeout: 15000 })
        assert.equal(
          await page.locator(`#chats [data-session="${job.sessionId}"]`).evaluate((el) => el.classList.contains('on')),
          true,
          'Session-Karte des Intake-Jobs ist nicht ausgewaehlt',
        )
        const done = await ctx.waitJob(job.id)
        if (ctx.live) {
          assert.ok(done.contract, `UI-Live-Job ohne Contract: ${done.state}/${done.exit}`)
          assert.ok(['complete', 'complete_with_warnings', 'partial'].includes(done.status), `UI-Live-Contract ${done.status}/${done.state}`)
          if (done.status === 'partial') assert.equal(done.state, 'complete_with_errors', 'partial muss als complete_with_errors enden')
          else assert.equal(done.exit, 0, `UI-Live-Job exit ${done.exit}`)
        } else {
          assert.equal(done.state, 'complete', `UI-Job ${done.state}/${done.exit}: ${done.error || done.contractError || ''}`)
        }
        assert.equal(done.provider, ctx.expectedProvider, `UI-Provider ${done.provider}`)
        assert.equal(done.model, ctx.expectedModel, `UI-Modell ${done.model}`)

        // Der sichtbare Refresh muss den Job zeigen; Klick auf die Akte muss Modell und Status rendern.
        await page.waitForFunction((id) =>
          [...document.querySelectorAll('#jobs [data-job]')].some((row) => row.getAttribute('data-job') === id),
        job.id, { timeout: 20000 })
        await page.locator(`#jobs [data-job="${job.id}"]`).click()
        await page.waitForSelector('#drawer.open', { timeout: 10000 })
        const drawer = await page.locator('#drawer-body').innerText()
        assert.match(drawer, ctx.live ? /(complete|partial)/i : /complete/i, 'Akte zeigt keinen passenden Status')
        assert.ok(drawer.includes(ctx.expectedModel), `Akte zeigt Modell ${ctx.expectedModel} nicht`)

        // Routing/Modell muss nicht nur im Drawer, sondern im sichtbaren Strom stehen.
        await page.locator('#filters [data-f="routing"]').click()
        await page.waitForFunction(() => document.querySelector('#events')?.textContent.includes('routing.model'), null, { timeout: 15000 })
        const stream = await page.locator('#events').innerText()
        assert.match(stream, /routing\.model/, 'Routing-Event fehlt im Strom')
        assert.ok(responses.some((r) => r.url.endsWith('/api/intake') && r.method === 'POST' && r.status === 202), 'Kein sichtbarer Intake-POST im Netzwerk')
        assert.ok(responses.some((r) => r.url.includes('/api/trace') && r.status === 200), 'Kein /api/trace-Netzwerkverkehr')

        // Der Schwarm-Knopf nimmt das Ziel aus dem sichtbaren Auftragsfeld,
        // nicht aus einem Browser-Dialog. Geprueft wird der echte Klickpfad
        // samt gesendetem Goal-Text in der API-Antwort.
        const swarmSession = await page.locator('#session').inputValue()
        assert.ok(swarmSession, 'Schwarm-Klick ohne ausgewaehlte Session')
        // Den Race vor dem ersten Rollen-Refresh nachstellen: Der Handler muss
        // trotz leerem Select unter Default B den Orchestrator waehlen.
        await page.evaluate(() => { document.querySelector('#role').value = '' })
        assert.equal(await page.locator('#role').inputValue(), '', 'Rollen-Select liess sich nicht leeren')
        await page.fill('#task', 'UI-E2E: persistenter Orchestrator-Schwarm')
        const swarmPosted = page.waitForResponse((response) => response.url().includes('/swarm') && response.request().method() === 'POST', { timeout: 15000 })
        await page.locator('#swarm').click()
        const swarmResponse = await swarmPosted
        assert.equal(swarmResponse.status(), 202, `Schwarm-POST HTTP ${swarmResponse.status()}`)
        const swarmStarted = await swarmResponse.json()
        assert.equal(swarmResponse.request().postDataJSON()?.goal, 'UI-E2E: persistenter Orchestrator-Schwarm', 'Schwarm-Ziel nicht aus dem Auftragsfeld')
        assert.equal(swarmStarted.jobs?.length, 1, `Schwarm-Jobs ${swarmStarted.jobs?.length}`)
        assert.equal(swarmStarted.jobs[0]?.role, 'orchestrator', `Schwarm-Rolle ${swarmStarted.jobs[0]?.role}`)
        assert.equal(swarmStarted.policy?.orchestrator, true, 'Schwarm-Policy ohne Orchestrator')
        const swarmDone = await ctx.waitJob(swarmStarted.jobs[0].id)
        assert.equal(swarmDone.state, 'complete', `Schwarm-Orchestrator ${swarmDone.state}/${swarmDone.exit}`)
        assert.ok(swarmDone.agentId, 'Schwarm-Orchestrator ohne persistente agentId')
        assert.deepEqual(consoleErrors, [], `Browser-Konsole: ${consoleErrors.join(' | ')}`)
        mkdirSync(TMP, { recursive: true })
        await page.screenshot({ path: SCREENSHOT, fullPage: true })
        return `ui job=${job.id.slice(-6)} provider=${done.provider} model=${done.model} screenshot=${path.relative(ROOT, SCREENSHOT).replaceAll('\\', '/')}`
      } finally {
        await browser.close()
      }
    },
  },
  {
    id: 'docker-user-workspace-selection',
    label: 'Workspace W per Auswahl im Composer binden und im Job-Drawer nachweisen',
    async run(ctx) {
      const browser = await openBrowser({ uiUrl: ctx.base, apiUrl: ctx.base, token: ctx.token, suite: 'docker-user-e2e' })
      const page = await browser.newPage({ width: 1440, height: 1000 })
      const consoleErrors = []
      const responses = []
      page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
      page.on('response', (response) => responses.push({ url: response.url(), status: response.status(), method: response.request().method() }))
      try {
        // Die API ist die servergestuetzte Quelle. Kein Freitext-Input und kein
        // hardcodiertes W im Browser: der Test liest die angebotene Liste.
        const workspaceData = await ctx.json('/api/workspaces')
        const w = workspaceData.workspaces.find((item) => item.id === 'W')
        assert.ok(w, `W fehlt in /api/workspaces: ${JSON.stringify(workspaceData)}`)
        assert.equal(w.available, true, `W ist nicht nutzbar: ${w.reason || ''}`)
        assert.equal(w.readOnly, true, 'W ist nicht als read-only markiert')
        assert.doesNotMatch(JSON.stringify(workspaceData), /\/workspaces\/W/, 'API darf keinen Workspace-Root ausliefern')
        assert.ok(!Object.prototype.hasOwnProperty.call(w, 'root'), 'API darf keinen Host-/Root-Pfad ausliefern')
        for (const badWorkspace of ['../outside', '/workspaces/W', 'W/../../etc']) {
          let rejected = false
          try {
            await ctx.json('/api/sessions', { method: 'POST', body: { name: `bad ${badWorkspace}`, project: 'bad', workspace: badWorkspace } })
          } catch (error) {
            rejected = true
            assert.match(String(error.message), /workspace|pfad|erlaubt/i, `falscher Fehler fuer ${badWorkspace}: ${error.message}`)
          }
          assert.equal(rejected, true, `Workspace-Pfad ${badWorkspace} wurde akzeptiert`)
        }
        // Ehrlichkeit bei leerer Registry: Die echte UI darf ohne konfigurierten
        // Workspace kein W vortäuschen. Die API wird nur fuer diesen Browser
        // kurz gemockt; der eigentliche W-Pfad läuft danach wieder gegen den Stack.
        await page.route('**/api/workspaces', (route) => route.fulfill({ json: { workspaces: [], configured: false, defaultRoot: '/project' } }))
        await page.goto(ctx.base, { waitUntil: 'domcontentloaded', timeout: 20000 })
        await page.waitForSelector('#jobform', { timeout: 10000 })
        await page.waitForFunction(() => document.querySelector('#workspace-select')?.textContent.includes('kein zusätzlicher Workspace konfiguriert'), null, { timeout: 10000 })
        assert.equal(await page.locator('#workspace-select option').count(), 1, 'Leere Registry zeigt eine Fake-Auswahl')
        assert.equal(await page.locator('#workspace-select').inputValue(), '', 'Leere Registry waehlt still einen Workspace')
        assert.match(await page.locator('#workspace-select').getAttribute('title'), /Kein zusaetzlicher read-only Workspace/, 'Leere Registry hat einen irrefuehrenden Tooltip')
        await page.unroute('**/api/workspaces')
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 })
        await page.waitForSelector('#jobform', { timeout: 10000 })
        await page.waitForFunction(() => [...document.querySelectorAll('#workspace-select option')].some((option) => option.value === 'W'), null, { timeout: 10000 })
        assert.equal(await page.locator('#workspace-select').inputValue(), '', 'Workspace darf nicht vorausgewaehlt sein')
        // Echter Klick auf das native Dropdown, Auswahl per Tastatur. Kein
        // selectOption und kein Freitext: die Option muss im DOM existieren.
        await page.locator('#workspace-select').click()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        assert.equal(await page.locator('#workspace-select').inputValue(), 'W', 'Workspace-Auswahl per Klick fehlt')
        await page.fill('#task', 'WORKSPACE-E2E: pruefe die Bindung an W und den Model-Router.')

        const sessionPosted = page.waitForResponse((response) =>
          response.url().endsWith('/api/sessions') && response.request().method() === 'POST', { timeout: 15000 })
        const missionPosted = page.waitForResponse((response) =>
          response.url().endsWith('/api/missions') && response.request().method() === 'POST', { timeout: 15000 })
        await page.locator('#hierarchy').click()
        const sessionResponse = await sessionPosted
        assert.equal(sessionResponse.status(), 201, `Session-POST HTTP ${sessionResponse.status()}`)
        const sessionCreated = await sessionResponse.json()
        assert.equal(sessionCreated.workspace, 'W', `Automatische Session nicht an W gebunden: ${JSON.stringify(sessionCreated)}`)
        const missionResponse = await missionPosted
        assert.equal(missionResponse.status(), 201, `Mission-POST HTTP ${missionResponse.status()}`)
        const mission = await missionResponse.json()
        assert.equal(mission.mission.sessionId, sessionCreated.id, 'Mission nutzt nicht die automatisch angelegte Session')

        const session = await ctx.json(`/api/sessions/${encodeURIComponent(sessionCreated.id)}`)
        assert.equal(session.session.workspace, 'W', `Session-Detail Workspace ${session.session.workspace}`)
        const plainSession = await ctx.json('/api/sessions', {
          method: 'POST',
          body: { name: 'workspace-negative', project: 'negative' },
        })
        let mismatchRejected = false
        try {
          await ctx.json('/api/jobs', {
            method: 'POST',
            body: { role: 'thinker', task: 'NEGATIVE: W gegen eine Session ohne W.', sessionId: plainSession.id, workspace: 'W' },
          })
        } catch (error) {
          mismatchRejected = true
          assert.match(String(error.message), /widerspricht|Session-Bindung/i, `falscher Fehler: ${error.message}`)
        }
        assert.equal(mismatchRejected, true, 'W gegen eine Session ohne Workspace wurde still auf /project umgebogen')
        const deniedJob = await ctx.json('/api/jobs', {
          method: 'POST',
          body: { role: 'editor', task: 'WRITE-DENIED: pruefe den read-only Workspace.', sessionId: sessionCreated.id },
        })
        const deniedDone = await ctx.waitJob(deniedJob.id)
        assert.equal(deniedDone.workspace, 'W', `Editor-Job nicht an W gebunden: ${deniedDone.workspace}`)
        const job = await ctx.waitJob(mission.job.id)
        assert.equal(job.workspace, 'W', `Job Workspace ${job.workspace}`)
        assert.equal(job.sessionId, sessionCreated.id, 'Job haengt nicht an der Workspace-Session')
        assert.equal(job.provider, ctx.expectedProvider, `Job-Provider ${job.provider}`)
        assert.equal(job.model, ctx.expectedModel, `Job-Modell ${job.model}`)
        assert.ok(job.contract, `Workspace-Job ohne Contract: ${job.state}/${job.exit}`)
        assert.ok((job.contract.evidence || []).some((entry) => String(entry).includes('FACTORY_WORKSPACE=W')),
          `Contract belegt nicht den W-Marker: ${JSON.stringify(job.contract.evidence)}`)
        assert.match(job.contract.summary || '', /Workspace-Marker=W/, 'Contract-Summary nennt den W-Marker nicht')

        const trace = await ctx.json('/api/trace?limit=500')
        const binding = trace.events.find((event) => event.type === 'job.workspace' && event.jobId === job.id)
        assert.ok(binding, 'job.workspace fehlt im Trace')
        assert.equal(binding.workspace, 'W', `Trace-Workspace ${binding.workspace}`)
        assert.equal(binding.root, '/workspaces/W', `Trace-Root ${binding.root}`)
        assert.equal(binding.readOnly, true, 'Trace markiert W nicht als read-only')
        const routeEvent = trace.events.find((event) => event.type === 'routing.model' && event.jobId === job.id)
        assert.ok(routeEvent, 'routing.model fehlt fuer den Workspace-Job')
        assert.equal(routeEvent.provider, ctx.expectedProvider, 'Routing-Provider falsch')
        const writeEvent = trace.events.find((event) =>
          event.type === 'tool.call' && event.jobId === deniedJob.id && event.werkzeug === 'write_file')
        assert.ok(writeEvent, 'Editor-Write gegen W wurde nicht versucht')
        assert.equal(writeEvent.ok, false, `Editor-Write gegen W war erlaubt: ${JSON.stringify(writeEvent)}`)
        assert.match(String(writeEvent.fehler || ''), /read-only|gesperrt/i, `Schreibfehler nicht read-only: ${writeEvent.fehler}`)

        // Der sichtbare Pfad: Job ist in der UI, Drawer nennt Workspace und Modell.
        await page.waitForFunction((id) => [...document.querySelectorAll('#jobs [data-job]')].some((row) => row.getAttribute('data-job') === id), job.id, { timeout: 20000 })
        await page.locator(`#jobs [data-job="${job.id}"]`).click()
        await page.waitForSelector('#drawer.open', { timeout: 10000 })
        const drawer = await page.locator('#drawer-body').innerText()
        assert.match(drawer, /Workspace\s+W/, 'Drawer zeigt die Workspace-Bindung nicht')
        assert.match(drawer, /complete/i, 'Drawer zeigt keinen complete-Status')
        assert.ok(drawer.includes(ctx.expectedModel), `Drawer zeigt Modell ${ctx.expectedModel} nicht`)

        await page.locator('#filters [data-f="routing"]').click()
        await page.waitForFunction(() => document.querySelector('#events')?.textContent.includes('routing.model'), null, { timeout: 15000 })
        const stream = await page.locator('#events').innerText()
        assert.match(stream, /routing\.model/, 'Routing-Event fehlt im sichtbaren Strom')
        assert.ok(responses.some((r) => r.url.endsWith('/api/workspaces') && r.status === 200), 'Kein /api/workspaces-Netzwerkverkehr')
        assert.ok(responses.some((r) => r.url.endsWith('/api/missions') && r.method === 'POST' && r.status === 201), 'Kein Mission-POST im Netzwerk')
        assert.deepEqual(consoleErrors, [], `Browser-Konsole: ${consoleErrors.join(' | ')}`)
        mkdirSync(TMP, { recursive: true })
        await page.screenshot({ path: SCREENSHOT, fullPage: true })
        return `workspace=${job.workspace} root=${binding.root} job=${job.id.slice(-6)} provider=${job.provider} model=${job.model} screenshot=${path.relative(ROOT, SCREENSHOT).replaceAll('\\', '/')}`
      } finally {
        await browser.close()
      }
    },
  },
  {
    id: 'docker-user-mission-start',
    label: 'Mission als Nutzer starten und die echte Job-Hierarchie sehen',
    async run(ctx) {
      const session = await ctx.json('/api/sessions', { method: 'POST', body: { name: 'Docker E2E Mission', project: 'factory' } })
      const started = await ctx.json('/api/missions', {
        method: 'POST',
        body: { goal: 'DOCKER-E2E Mission: pruefe die sieben Stufen.', sessionId: session.id },
      })
      assert.equal(started.mission.sessionId, session.id, 'Mission ohne Session')
      assert.equal(started.mission.stage, 'plan', `Startstufe ${started.mission.stage}`)
      assert.equal(started.mission.stages.length, 7, 'Mission hat nicht sieben Stufen')
      const job = await ctx.waitJob(started.job.id)
      assert.equal(job.state, 'complete', `Missionsjob ${job.state}/${job.exit}: ${job.error || job.contractError || ''}`)
      assert.equal(job.contract?.role, 'orchestrator', 'Missionsjob ist nicht Orchestrator')
      const trace = await ctx.json('/api/trace?limit=400')
      const child = trace.events.find((event) => event.type === 'job.queued' && event.parentId === job.id)
      assert.ok(child, 'Kein delegierter Kindjob sichtbar')
      assert.equal(child.role, 'department-manager', `Kindrolle ${child.role}`)
      const mission = await ctx.json(`/api/missions/${encodeURIComponent(started.mission.id)}`)
      assert.equal(mission.sessionId, session.id, 'Mission-Detail ohne Session')
      const list = await ctx.json('/api/missions')
      assert.ok(list.missions.some((item) => item.id === started.mission.id), 'Mission nicht in Liste')
      return `mission=${started.mission.id.slice(-6)} job=${job.id.slice(-6)} child=${child.role}`
    },
  },
  {
    id: 'docker-user-contract-v1-v2-routing',
    manual: true,
    label: 'Contract v1 akzeptiert, v2 im echten Router-/UI-Lauf abgewiesen',
    async run(ctx) {
      const session = await ctx.json('/api/sessions', {
        method: 'POST',
        body: { name: 'Docker E2E Contract-Versionen', project: 'factory' },
      })
      const enqueue = (task) => ctx.json('/api/jobs', {
        method: 'POST',
        body: { role: 'thinker', task, sessionId: session.id },
      })
      const v1Queued = await enqueue('CONTRACT-V1: gueltige Version, normaler Abschluss.')
      const v1 = await ctx.waitJob(v1Queued.id)
      assert.equal(v1.state, 'complete', `v1 ${v1.state}/${v1.exit}: ${v1.error || v1.contractError || ''}`)
      assert.equal(v1.exit, 0, `v1 exit ${v1.exit}`)
      assert.equal(v1.contract?.version, 1, `v1 Contract-Version ${v1.contract?.version}`)
      assert.equal(v1.sessionId, session.id, 'v1 nicht an der Session')
      assert.equal(v1.provider, 'agnes', `v1 Provider ${v1.provider}`)
      assert.equal(v1.model, 'agnes-2.5-flash', `v1 Modell ${v1.model}`)

      const v2Queued = await enqueue('CONTRACT-V2: absichtlich falsche Version, muss abgewiesen werden.')
      const v2 = await ctx.waitJob(v2Queued.id)
      assert.equal(v2.state, 'complete_with_errors', `v2 state ${v2.state}`)
      assert.equal(v2.status, 'invalid_contract', `v2 status ${v2.status}`)
      assert.equal(v2.exit, 95, `v2 exit ${v2.exit}`)
      assert.equal(v2.contract?.version, 2, `v2 Contract-Version ${v2.contract?.version}`)
      assert.match(v2.contractError || '', /Contract-Version 2, erwartet 1/, `v2 Fehler ${v2.contractError}`)
      assert.equal(v2.sessionId, session.id, 'v2 nicht an derselben Session')
      assert.equal(v2.provider, 'agnes', `v2 Provider ${v2.provider}`)

      // Routing/Model-Router sichtbar machen: beide Jobs liefen ueber den
      // injizierten NVIDIA-429, der echte Router wechselte auf Agnes. Der
      // zweite Fall darf wegen des Key-Cooldowns mit keys_busy wechseln.
      const trace = await ctx.json('/api/trace?limit=500')
      const fallbackReasons = []
      for (const { label, id } of [{ label: 'v1', id: v1.id }, { label: 'v2', id: v2.id }]) {
        const events = trace.events.filter((event) => event.jobId === id)
        const model = events.find((event) => event.type === 'routing.model')
        const fallback = events.find((event) => event.type === 'routing.fallback')
        const picks = events.filter((event) => event.type === 'routing.pick')
        const done = events.find((event) => event.type === 'routing.done')
        assert.ok(model, `${label}: routing.model fehlt`)
        assert.equal(model.provider, 'nvidia', `${label}: bevorzugter Provider ${model.provider}`)
        assert.ok(fallback, `${label}: routing.fallback fehlt`)
        assert.equal(fallback.von, 'nvidia', `${label}: Fallback von ${fallback.von}`)
        assert.equal(fallback.nach, 'agnes', `${label}: Fallback nach ${fallback.nach}`)
        assert.ok(['rpm_limit', 'keys_busy'].includes(fallback.grund), `${label}: Fallback-Grund ${fallback.grund}`)
        assert.ok(picks.some((event) => event.provider === 'agnes'), `${label}: kein Agnes-Pick`)
        assert.equal(done?.provider, 'agnes', `${label}: Abschluss nicht bei Agnes`)
        assert.equal(done?.status, 200, `${label}: Routing-Abschluss ${done?.status}`)
        fallbackReasons.push(fallback.grund)
      }
      const detail = await ctx.json(`/api/sessions/${encodeURIComponent(session.id)}`)
      assert.ok(detail.session.jobs >= 2, `Session-Jobs ${detail.session.jobs}`)

      // Ein Ziel, ein Browser: Health, Token und L4-Einstieg sind bewiesen,
      // bevor der erste Klick passiert. Headless ist Standard.
      const browser = await openBrowser({ uiUrl: ctx.base, apiUrl: ctx.base, token: ctx.token, suite: 'docker-user-e2e' })
      const page = await browser.newPage({ width: 1440, height: 1000 })
      const consoleErrors = []
      page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
      try {
        await page.goto(ctx.base, { waitUntil: 'domcontentloaded', timeout: 20000 })
        await page.waitForSelector('#jobform', { timeout: 10000 })
        await page.waitForFunction(({ ids }) => ids.every((id) =>
          [...document.querySelectorAll('#jobs [data-job]')].some((row) => row.getAttribute('data-job') === id)),
        { ids: [v1.id, v2.id] }, { timeout: 20000 })

        await page.locator(`#jobs [data-job="${v1.id}"]`).click()
        await page.waitForSelector('#drawer.open', { timeout: 10000 })
        // Die id steht am Attribut, nicht mehr im sichtbaren Titel.
        await page.waitForFunction((id) => document.querySelector('#drawer')?.getAttribute('data-job-id') === id, v1.id, { timeout: 10000 })
        const v1Drawer = await page.locator('#drawer-body').innerText()
        assert.match(v1Drawer, /Contract\s+ok/, 'v1-Drawer zeigt Contract nicht als ok')
        assert.match(v1Drawer, /complete/i, 'v1-Drawer zeigt keinen complete-Status')

        await page.locator(`#jobs [data-job="${v2.id}"]`).click()
        await page.waitForSelector('#drawer.open', { timeout: 10000 })
        await page.waitForFunction((id) => document.querySelector('#drawer')?.getAttribute('data-job-id') === id, v2.id, { timeout: 10000 })
        const v2Drawer = await page.locator('#drawer-body').innerText()
        assert.match(v2Drawer, /invalid_contract/, 'v2-Drawer zeigt keinen invalid_contract-Status')
        assert.match(v2Drawer, /Contract\s+ungültig: Contract-Version 2,\s+erwartet 1/, 'v2-Drawer zeigt den Versionsfehler nicht')
        assert.ok(v2Drawer.includes(v1.model), `v2-Drawer zeigt Modell ${v1.model} nicht`)

        await page.locator('#filters [data-f="routing"]').click()
        await page.waitForFunction(({ ids }) => {
          const rows = [...document.querySelectorAll('#events .ev')]
          return ids.every((id) => rows.some((row) => row.textContent.includes(id) && row.textContent.includes('routing.fallback') && row.textContent.includes('nvidia->agnes')))
        }, { ids: [v1.id, v2.id] }, { timeout: 15000 })
        assert.deepEqual(consoleErrors, [], `Browser-Konsole: ${consoleErrors.join(' | ')}`)
        mkdirSync(TMP, { recursive: true })
        const shot = path.join(TMP, `ui-e2e-contract-${RUN_ID}.png`)
        await page.screenshot({ path: shot, fullPage: true })
        return `session=${session.id.slice(-6)} v1=${v1.id.slice(-6)} v2=${v2.id.slice(-6)} providers=nvidia->agnes reasons=${fallbackReasons.join('+')} exit=${v2.exit} screenshot=${path.relative(ROOT, shot).replaceAll('\\', '/')}`
      } finally {
        await browser.close()
      }
    },
  },
  {
    id: 'docker-user-multiturn-routing-fallback',
    manual: true,
    label: 'Zwei Turns derselben Session: Provider-429, echter Router-Fallback, beide abgeschlossen',
    async run(ctx) {
      const session = await ctx.json('/api/sessions', {
        method: 'POST',
        body: { name: 'Docker E2E Mehrturn-Routing', project: 'factory' },
      })
      const turn1 = await ctx.json('/api/jobs', {
        method: 'POST',
        body: {
          role: 'thinker',
          task: 'TURN-1: erster Teil des Mehrturn-Auftrags; der bevorzugte Provider faellt mit 429 aus.',
          sessionId: session.id,
        },
      })
      const done1 = await ctx.waitJob(turn1.id)
      assert.equal(done1.state, 'complete', `Turn 1 ${done1.state}/${done1.exit}: ${done1.error || done1.contractError || ''}`)
      assert.equal(done1.exit, 0, `Turn 1 exit ${done1.exit}`)
      assert.equal(done1.contract?.role, 'thinker', 'Turn 1 Contract-Rolle falsch')

      const turn2 = await ctx.json('/api/jobs', {
        method: 'POST',
        body: {
          role: 'thinker',
          task: 'TURN-2: zweiter Teil derselben Session; der Router muss wieder auf den Fallback wechseln.',
          sessionId: session.id,
        },
      })
      const done2 = await ctx.waitJob(turn2.id)
      assert.equal(done2.state, 'complete', `Turn 2 ${done2.state}/${done2.exit}: ${done2.error || done2.contractError || ''}`)
      assert.equal(done2.exit, 0, `Turn 2 exit ${done2.exit}`)
      assert.equal(done2.contract?.role, 'thinker', 'Turn 2 Contract-Rolle falsch')
      assert.equal(done1.sessionId, session.id, 'Turn 1 nicht an der Session')
      assert.equal(done2.sessionId, session.id, 'Turn 2 nicht an derselben Session')

      // Die eine echte API liefert pro Turn den kompletten Routing-Verlauf:
      // bevorzugter Pick, 429-Grund, Fallback-Pick und erfolgreicher Abschluss.
      const trace = await ctx.json('/api/trace?limit=500')
      const turns = [
        { turn: 1, id: turn1.id },
        { turn: 2, id: turn2.id },
      ]
      const fallbackReasons = []
      for (const { turn, id } of turns) {
        const events = trace.events.filter((event) => event.jobId === id)
        const model = events.find((event) => event.type === 'routing.model')
        const fallback = events.find((event) => event.type === 'routing.fallback')
        const rotation429 = events.find((event) => event.type === 'routing.rotation' && event.status === 429)
        const picks = events.filter((event) => event.type === 'routing.pick')
        const done = events.find((event) => event.type === 'routing.done')
        assert.ok(model, `Turn ${turn}: routing.model fehlt`)
        assert.equal(model.provider, 'nvidia', `Turn ${turn}: bevorzugter Provider ${model.provider}`)
        assert.ok(fallback, `Turn ${turn}: routing.fallback fehlt`)
        assert.equal(fallback.von, 'nvidia', `Turn ${turn}: Fallback von ${fallback.von}`)
        assert.equal(fallback.nach, 'agnes', `Turn ${turn}: Fallback nach ${fallback.nach}`)
        // Turn 1 trifft den injizierten 429 selbst; Turn 2 kann wegen des
        // Cooldowns bereits vor dem HTTP-Call als keys_busy umgeroutet werden.
        // Beides ist eine echte Router-Entscheidung, kein gemockter Router.
        assert.ok(['rpm_limit', 'keys_busy'].includes(fallback.grund), `Turn ${turn}: Fallback-Grund ${fallback.grund}`)
        fallbackReasons.push(fallback.grund)
        if (turn === 1) {
          assert.equal(fallback.grund, 'rpm_limit', `Turn 1: kein echter 429-Grund (${fallback.grund})`)
          assert.ok(rotation429, 'Turn 1: kein routing.rotation mit echtem HTTP-429')
          assert.equal(rotation429.provider, 'nvidia', `Turn 1: 429 bei ${rotation429.provider}`)
          assert.ok(picks.some((event) => event.provider === 'nvidia'), 'Turn 1: kein NVIDIA-Pick')
        }
        assert.ok(picks.some((event) => event.provider === 'agnes'), `Turn ${turn}: kein Agnes-Pick`)
        assert.equal(done?.provider, 'agnes', `Turn ${turn}: Abschluss nicht bei Agnes (${done?.provider})`)
        assert.equal(done?.status, 200, `Turn ${turn}: Routing-Abschluss ${done?.status}`)
      }

      // Dieselben Entscheidungen muessen im sichtbaren Routing-Strom stehen;
      // nicht nur im API-JSON, sondern als UI-Ereignis mit Grund.
      // Ein Ziel, ein Browser: Health, Token und L4-Einstieg sind bewiesen,
      // bevor der erste Klick passiert. Headless ist Standard.
      const browser = await openBrowser({ uiUrl: ctx.base, apiUrl: ctx.base, token: ctx.token, suite: 'docker-user-e2e' })
      const page = await browser.newPage({ width: 1440, height: 1000 })
      const consoleErrors = []
      page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) })
      try {
        await page.goto(ctx.base, { waitUntil: 'domcontentloaded', timeout: 20000 })
        await page.waitForSelector('#events', { timeout: 10000 })
        await page.locator('#filters [data-f="routing"]').click()
        const expectedUi = turns.map(({ turn, id }) => ({ id, reason: fallbackReasons[turn - 1] }))
        await page.waitForFunction(
          ({ expected }) => {
            const rows = [...document.querySelectorAll('#events .ev')]
            return expected.every(({ id, reason }) => rows.some((row) => {
              const type = row.querySelector('.type')?.textContent || ''
              const msg = row.querySelector('.msg')?.textContent || ''
              return type === 'routing.fallback' && msg.includes(id) && msg.includes('nvidia->agnes') && msg.includes(reason)
            }))
          },
          { expected: expectedUi },
          { timeout: 15000 },
        )
        const lines = await page.locator('#events .ev').evaluateAll((rows) => rows.map((row) => ({
          type: row.querySelector('.type')?.textContent || '',
          msg: row.querySelector('.msg')?.textContent || '',
        })))
        for (const { id, reason } of expectedUi) {
          assert.ok(
            lines.some((line) => line.type === 'routing.fallback' && line.msg.includes(id) && line.msg.includes('nvidia->agnes') && line.msg.includes(reason)),
            `Turn ${id}: Fallback ${reason} nicht in derselben UI-Zeile`,
          )
        }
        assert.deepEqual(consoleErrors, [], `Browser-Konsole: ${consoleErrors.join(' | ')}`)
        mkdirSync(TMP, { recursive: true })
        const shot = path.join(TMP, `ui-e2e-multiturn-${RUN_ID}.png`)
        await page.screenshot({ path: shot, fullPage: true })
        return `session=${session.id.slice(-6)} turns=2 providers=nvidia->agnes reasons=${fallbackReasons.join('+')} jobs=${done1.id.slice(-6)}+${done2.id.slice(-6)} screenshot=${path.relative(ROOT, shot).replaceAll('\\', '/')}`
      } finally {
        await browser.close()
      }
    },
  },
]
const ROTATING = CASES.filter((item) => !item.manual)

function liveKey() {
  if (process.env.NVIDIA_API_KEY) return process.env.NVIDIA_API_KEY
  const file = path.join(ROOT, 'factory', '.env')
  if (!existsSync(file)) throw new Error('Live-Modus braucht NVIDIA_API_KEY in der Umgebung oder factory/.env')
  const values = {}
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line || line.trimStart().startsWith('#') || !line.includes('=')) continue
    const at = line.indexOf('=')
    values[line.slice(0, at).trim()] = line.slice(at + 1).trim().replace(/^['"]|['"]$/g, '')
  }
  return values.NVIDIA_API_KEY || values.NVIDIA_API_KEYS?.split(',')[0]?.trim() || values.NVIDIA_API_KEY_2
}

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

// Chromium wird vor dem Stackstart geprueft: ein fehlender Browser ist eine
// Umgebungsluecke, kein Docker-Fehler.
function assertBrowser() {
  try {
    requireChromium()
  } catch (error) {
    throw new Error(`${error.message} Vor dem Docker-Build \`npm run test:ui:install\` ausfuehren.`)
  }
}

async function acquireLock() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const fd = openSync(LOCK, 'wx')
      writeFileSync(fd, String(process.pid))
      closeSync(fd)
      return () => rmSync(LOCK, { force: true })
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      try {
        const age = Date.now() - statSync(LOCK).mtimeMs
        const holder = Number(readFileSync(LOCK, 'utf8').trim())
        let alive = true
        try {
          process.kill(holder, 0)
        } catch (error) {
          // EPERM heisst, der Prozess existiert, wir duerfen ihn nur nicht
          // signalisieren. Nur ESRCH (und ein ungueltiger PID-Wert) ist tot.
          alive = error.code !== 'ESRCH' && error.code !== 'ERR_INVALID_ARG_TYPE'
        }
        // Ein Live-Lauf darf beliebig lange laufen. Nur ein nachweislich toter
        // Halter macht den Lock stale; das Alter allein ist kein Freibrief.
        if (!alive && age > 60 * 1000) rmSync(LOCK, { force: true })
      // Testaufbau: Fehler absichtlich ignoriert
      } catch {}
      await sleep(250)
    }
  }
  throw new Error(`Ein anderer Docker-E2E haelt ${LOCK}; bitte beenden und erneut starten`)
}

function readState() {
  try {
    const db = new DatabaseSync(STATE)
    db.exec('CREATE TABLE IF NOT EXISTS docker_e2e (id INTEGER PRIMARY KEY CHECK (id = 1), idx INTEGER NOT NULL, failed INTEGER)')
    const row = db.prepare('SELECT idx, failed FROM docker_e2e WHERE id = 1').get()
    if (!row) {
      db.prepare('INSERT INTO docker_e2e(id, idx, failed) VALUES (1, 0, NULL)').run()
      return { db, idx: 0, failed: null }
    }
    return { db, idx: Number(row.idx) || 0, failed: row.failed === null ? null : Number(row.failed) }
  } catch (error) {
    throw new Error(`Docker-E2E-State unlesbar (${STATE}): ${error.message}`)
  }
}

function chooseCase(state) {
  if (REQUESTED === undefined) {
    const rotatingIndex = ((state.failed ?? state.idx) % ROTATING.length + ROTATING.length) % ROTATING.length
    return { index: CASES.indexOf(ROTATING[rotatingIndex]), pinned: false }
  }
  const byId = CASES.findIndex((item) => item.id === REQUESTED)
  const index = byId >= 0 ? byId : Number(REQUESTED)
  if (!Number.isInteger(index) || index < 0 || index >= CASES.length) {
    throw new Error(`FACTORY_DOCKER_E2E_CASE muss 0..${CASES.length - 1} oder eine Fall-ID sein`)
  }
  return { index, pinned: true }
}

function compose(args, options = {}) {
  return spawnSync('docker', [
    'compose', '-p', PROJECT, '-f', COMPOSE, '-f', OVERRIDE, ...args,
  ], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      COMPOSE_PROJECT_NAME: PROJECT,
      FACTORY_HOST_PORT: String(options.hostPort || 0),
      FACTORY_PROJECT_DIR: ROOT,
      // Compose interpoliert den Bind auf dem Host; die Container-Umgebung
      // allein verschiebt den Mount nicht.
      FACTORY_EDIT_WORKSPACE_DIR: options.editDir || EDIT_WORKSPACE_DIR,
      // Compose interpoliert den Bind auf dem Host; die Container-Umgebung
      // allein verschiebt den Mount nicht.
      FACTORY_WORKSPACE_W_DIR: options.workspaceDir || path.join(ROOT, 'factory', 'workspaces', 'W'),
      NVIDIA_API_KEY: options.liveKey || '',
    },
    timeout: options.timeout,
  })
}

function startStub(caseId) {
  const child = spawn(process.execPath, [STUB], {
    cwd: ROOT,
    env: {
      ...process.env,
      STUB_HOST: '0.0.0.0',
      STUB_PORT: '0',
      STUB_MODEL: 'docker-stub-model',
      STUB_DELAY_MS: '25',
      STUB_ORCHESTRATOR_CHECK: caseId === 'docker-user-ui-router' ? 'thinker' : '',
      STUB_READ_PATH: caseId === 'docker-user-workspace-selection' ? 'WORKSPACE_MARKER.txt' : 'factory/config.json',
      STUB_WRITE_PATH: caseId === 'docker-user-workspace-selection' ? 'WRITE_DENIED.txt' : '',
      STUB_FAIL_AUTH: ['docker-user-multiturn-routing-fallback', 'docker-user-contract-v1-v2-routing'].includes(caseId) ? 'nvapi-multiturn-fail' : '',
      STUB_FAIL_STATUS: '429',
      STUB_BATCH_ROLE: caseId === 'docker-user-orchestrator-batch-tool' ? 'orchestrator' : '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let log = ''
  child.stdout.on('data', (chunk) => { log += chunk })
  child.stderr.on('data', (chunk) => { log += chunk })
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Docker-E2E-Stub startet nicht: ${log.slice(-800)}`)), 15000)
    const check = () => {
      const match = log.match(/DOCKER_E2E_STUB=(\d+)/)
      if (match) {
        clearTimeout(timer)
        resolve({ child, port: Number(match[1]), log: () => log })
      } else setTimeout(check, 50)
    }
    child.once('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`Docker-E2E-Stub beendet (${code}): ${log.slice(-800)}`))
    })
    check()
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
  throw new Error(`Docker-E2E-Health fehlgeschlagen: ${last}`)
}

async function main() {
  let state = null
  let stub = null
  let watchdog = null
  let hostPort = null
  let base = null
  let workspaceDir = null
  let stackTouched = false
  let lockRelease = null
  let cleaned = false
  let failed = false
  let index = 0

  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    try {
      if (stackTouched && !KEEP) {
        const down = compose(['down', '-v', '--remove-orphans'], { hostPort: hostPort || 1, timeout: 120000, workspaceDir })
        if (down.status !== 0) {
          failed = true
          console.error(`Docker-E2E-Cleanup: Exit ${down.status}: ${(down.stderr || down.stdout || '').slice(-500)}`)
        }
      }
    } catch (error) {
      failed = true
      console.error(`Docker-E2E-Cleanup nicht ausfuehrbar: ${error.message}`)
    }
    // Testaufbau: Fehler absichtlich ignoriert
    try { watchdog?.kill('SIGTERM') } catch {}
    // Testaufbau: Fehler absichtlich ignoriert
    try { stub?.child?.kill('SIGTERM') } catch {}
    // Testaufbau: Fehler absichtlich ignoriert
    try { state?.db?.close() } catch {}
    // Testaufbau: Fehler absichtlich ignoriert
    try { rmSync(OVERRIDE, { force: true }) } catch {}
    if (!KEEP && workspaceDir) {
      // Testaufbau: Fehler absichtlich ignoriert
      try { rmSync(workspaceDir, { recursive: true, force: true }) } catch {}
    }
    // Testaufbau: Fehler absichtlich ignoriert
    try { lockRelease?.() } catch {}
  }
  const onSignal = (signal) => {
    console.error(`Docker-E2E abgebrochen (${signal}); raeume nur ${PROJECT} auf.`)
    cleanup()
    process.exit(signal === 'SIGINT' ? 130 : 143)
  }
  process.once('SIGINT', onSignal)
  process.once('SIGTERM', onSignal)

  try {
    lockRelease = await acquireLock()
    state = readState()
    const chosen = chooseCase(state)
    index = chosen.index
    if (['docker-user-ui-router', 'docker-user-workspace-selection', 'docker-user-multiturn-routing-fallback', 'docker-user-contract-v1-v2-routing'].includes(CASES[index].id)) assertBrowser()
    if (CASES[index].id === 'docker-user-workspace-selection') {
      workspaceDir = WORKSPACE_DIR
      mkdirSync(workspaceDir, { recursive: true })
      writeFileSync(path.join(workspaceDir, 'WORKSPACE_MARKER.txt'), 'FACTORY_WORKSPACE=W\nDocker-E2E read-only fixture for workspace W.\n')
    }
    hostPort = await freePort()
    const live = LIVE ? liveKey() : null
    if (LIVE && !['docker-user-session-job-routing', 'docker-user-ui-router'].includes(CASES[index].id)) {
      throw new Error('Live-Modus ist fuer die beiden Einzelpfade gedacht; bitte FACTORY_DOCKER_E2E_CASE=docker-user-session-job-routing oder docker-user-ui-router setzen')
    }
    stub = LIVE ? null : await startStub(CASES[index].id)
    const stubUrl = stub ? `http://host.docker.internal:${stub.port}/v1` : null
    const fallbackCase = ['docker-user-multiturn-routing-fallback', 'docker-user-contract-v1-v2-routing'].includes(CASES[index].id)
    const providerBlock = LIVE
      ? `      FACTORY_PROVIDER: "nvidia"
      FACTORY_MODEL: ${JSON.stringify(LIVE_MODEL)}
      FACTORY_BASE_URL: "https://integrate.api.nvidia.com/v1"
      NVIDIA_API_KEY: \${NVIDIA_API_KEY}
      FACTORY_RPM_LIMIT: "40"`
      : fallbackCase
        ? `      FACTORY_PROVIDER: "nvidia"
      FACTORY_MODEL: "nvidia/nemotron-3.5-lightning-30b-a3b"
      FACTORY_BASE_URL: "${stubUrl}"
      NVIDIA_BASE_URL: "${stubUrl}"
      AGNES_BASE_URL: "${stubUrl}"
      FACTORY_RPM_LIMIT: "100"
      NVIDIA_API_KEY: "nvapi-multiturn-fail"
      NVIDIA_API_KEYS: ""
      NVIDIA_NIM_API_KEY: ""
      AGNES_API_KEY: "agnes-multiturn-ok"
      AGNES_API_KEY_2: ""
      OPENROUTER_API_KEY: ""
      GROQ_API_KEY: ""
      FACTORY_API_KEY: ""
      AGENT_KEYS: ""
      AGENT_KEYS_FILE: ""
      `
      : `      FACTORY_PROVIDER: "lmstudio"
      FACTORY_MODEL: "docker-stub-model"
      FACTORY_BASE_URL: "${stubUrl}"
      LMSTUDIO_BASE_URL: "${stubUrl}"
      FACTORY_RPM_LIMIT: "100"
      NVIDIA_API_KEY: ""
      NVIDIA_API_KEYS: ""
      NVIDIA_NIM_API_KEY: ""
      AGNES_API_KEY: ""
      AGNES_API_KEY_2: ""
      OPENROUTER_API_KEY: ""
      GROQ_API_KEY: ""
      FACTORY_API_KEY: ""
      AGENT_KEYS: ""
      AGENT_KEYS_FILE: ""`
    mkdirSync(TMP, { recursive: true })
    // Der Container bindet auf 0.0.0.0 (docker-compose.yml). Seit der Auth-Pflicht
    // bricht der Daemon dort ohne FACTORY_TOKEN beim Start ab. Ein Token waere hier
    // ein Umbau aller Request-Helfer in einem Lauf, der ohne Docker nicht pruefbar
    // ist; deshalb der ausdrueckliche Test-Schalter. Der Port ist nur an
    // 127.0.0.1:hostPort gemappt, der Stack ist wegwerfbar — NIE Produktion.
    writeFileSync(OVERRIDE, `services:
  daemon:
    environment:
${providerBlock}
      FACTORY_ALLOW_INSECURE_BIND: "1"
      FACTORY_WORKERS: "1"
      FACTORY_WORKSPACES: "W=/workspaces/W"
`, { mode: 0o600 })
    if (LIVE) assert.ok(!readFileSync(OVERRIDE, 'utf8').includes(live), 'Live-Key darf nicht in der Override-Datei stehen')
    watchdog = spawn(process.execPath, [
      WATCHDOG,
      PROJECT,
      COMPOSE,
      OVERRIDE,
      String(process.pid),
      KEEP ? '1' : '0',
      workspaceDir || '',
      String(stub?.child?.pid || ''),
      LOCK,
    ], { detached: true, stdio: 'ignore' })
    watchdog.unref()
    console.log(`DOCKER_E2E_PROJECT=${PROJECT} PORT=${hostPort} CASE=${CASES[index].id} MODE=${LIVE ? 'live' : 'stub'}`)
    stackTouched = true
    const up = compose(['up', '-d', '--build', 'daemon'], { hostPort, timeout: 600000, liveKey: live, workspaceDir })
    if (up.error) throw new Error(`docker compose up nicht startbar: ${up.error.message}`)
    if (up.status !== 0) throw new Error(`docker compose up Exit ${up.status}\n${(up.stderr || up.stdout || '').slice(-2500)}`)
    const mapped = compose(['port', 'daemon', '7717'], { hostPort })
    const mapping = `${mapped.stdout || ''}${mapped.stderr || ''}`.trim()
    if (mapped.status !== 0 || !mapping.includes(`127.0.0.1:${hostPort}`)) throw new Error(`Portmapping fehlt: ${mapping || 'leer'}`)
    base = `http://127.0.0.1:${hostPort}`
    await waitHealth(base)
    // Der Pool ist die Routing-Wahrheit: eine frische DB seedet nicht
    // (`db.mjs:418–419`), und das Env-Modell ist seit S1 nur Praeferenz
    // (`model-router.mjs:139–143`). Ohne Eintrag bleibt `routableModels` leer,
    // `selection.model` null und `orchestrator.mjs:763` wirft "kein routbares
    // Pool-Modell" — alle acht Faelle starben daran, nicht am Docker-Setup.
    const seededModels = LIVE
      ? [{ provider: 'nvidia', model: LIVE_MODEL }]
      : fallbackCase
        // Beide Fallback-Faelle routen nvidia (429/keys_busy) nach agnes; ohne
        // den Agnes-Eintrag gaebe es kein Ziel fuer den echten Fallback.
        ? [
            { provider: 'nvidia', model: 'nvidia/nemotron-3.5-lightning-30b-a3b' },
            { provider: 'agnes', model: 'agnes-2.5-flash' },
          ]
        : [{ provider: 'lmstudio', model: 'docker-stub-model' }]
    for (const entry of seededModels) {
      const seeded = await fetch(`${base}/api/config/models`, {
        method: 'POST',
        headers: { Origin: base, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...entry, pool: true }),
        signal: AbortSignal.timeout(30000),
      })
      const saved = await seeded.json().catch(() => ({}))
      if (!seeded.ok || !saved.saved) {
        throw new Error(`Pool-Seed ${entry.provider}/${entry.model} fehlgeschlagen: HTTP ${seeded.status} ${JSON.stringify(saved).slice(0, 200)}`)
      }
    }
    if (process.env.FACTORY_DOCKER_E2E_SELF_SIGNAL) {
      const signal = process.env.FACTORY_DOCKER_E2E_SELF_SIGNAL === 'kill' ? 'SIGKILL' : 'SIGINT'
      process.kill(process.pid, signal)
      await sleep(5000)
      throw new Error(`Signal-Handler hat den Prozess nicht beendet (${signal})`)
    }

    const headers = { Origin: base }
    const ctx = {
      base,
      // Derselbe Token, den der Stack bekommt; der Browser traegt ihn per
      // Header. Die UI selbst sendet keinen.
      token: String(process.env.FACTORY_TOKEN || '').trim(),
      live: LIVE,
      expectedProvider: LIVE ? 'nvidia' : 'lmstudio',
      expectedModel: LIVE ? LIVE_MODEL : 'docker-stub-model',
      async json(route, { method = 'GET', body } = {}) {
        const response = await fetch(`${base}${route}`, {
          method,
          headers: { ...headers, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(30000),
        })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(`${method} ${route} -> HTTP ${response.status}: ${data.error || ''}`)
        return data
      },
      async text(route) {
        const response = await fetch(`${base}${route}`, { signal: AbortSignal.timeout(10000) })
        assert.equal(response.status, 200, `${route} HTTP ${response.status}`)
        return response.text()
      },
      async waitJob(id) {
        let last = null
        for (let attempt = 0; attempt < (LIVE ? 1800 : 300); attempt += 1) {
          last = await this.json(`/api/jobs/${encodeURIComponent(id)}`)
          if (!['running', 'queued', 'waiting'].includes(last.state)) return last
          await sleep(LIVE ? 250 : 100)
        }
        throw new Error(`Docker-Job ${id} haengt: ${last?.state}`)
      },
    }
    const detail = await CASES[index].run(ctx)
    if (!chosen.pinned) {
      state.db.prepare('UPDATE docker_e2e SET idx = ?, failed = NULL WHERE id = 1').run((index + 1) % ROTATING.length)
    }
    console.log(`PASS  docker_e2e.${CASES[index].id} — ${detail}`)
    console.log(`      Fall ${index + 1}/${chosen.pinned ? CASES.length : ROTATING.length} · ${CASES[index].label}`)
    if (KEEP) console.log(`DOCKER_E2E_URL=${base}`)
  } catch (error) {
    failed = true
    console.error(`FAIL  docker_e2e.${CASES[index]?.id || index} — ${error.message}`)
    try {
      if (state) state.db.prepare('UPDATE docker_e2e SET failed = ? WHERE id = 1').run(index)
    // Testaufbau: Fehler absichtlich ignoriert
    } catch {}
  } finally {
    cleanup()
    process.removeListener('SIGINT', onSignal)
    process.removeListener('SIGTERM', onSignal)
  }
  process.exitCode = failed ? 1 : 0
}

main().catch((error) => {
  console.error(error.stack || error.message)
  process.exitCode = 1
})
