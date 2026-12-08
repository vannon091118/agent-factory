import React, { useEffect, useRef } from 'react'
import { shallowEqual } from '/ui/store-selectors.js'
import { narrateActivityPulse } from '/ui/domain.js'
import { identity } from '/ui/characters.js'
import { shortTask } from '/ui/graph-geometry.js'
import { phaseOfJob } from '/ui/l4-phases.js'
import { buildScene } from '/ui/l4-scene.js'
import { HEALTH_STATES } from '/ui/swarm-health.js'
import { deriveSwarmProgress } from '/ui/progression.js'
import { useStoreSelector } from './useStoreSelector.js'
import { SmartRouterGraph } from './SmartRouterGraph.jsx'
import { BuehnenText } from './BuehnenText.jsx'
import { Letters } from './Letters.jsx'
import { TeamGrowth } from './TeamGrowth.jsx'

function LegendCounters({ store }) {
  const board = useStoreSelector(store, (s) => s.status?.board || {})
  return (
    <div className="legend" aria-label="Zustände der Zustellung">
      <span><i className="open" />zugestellt <b id="lg-delivered">{board.delivered || 0}</b></span>
      <span><i className="fetched" />abgerufen <b id="lg-fetched">{board.fetched || 0}</b></span>
      <span><i className="seen" />gelesen <b id="lg-seen">{board.seen || 0}</b></span>
      <span><i className="done" />geantwortet <b id="lg-done">{board.done || 0}</b></span>
    </div>
  )
}

function LiveActivityChip({ store }) {
  const { jobs, runningJobs, recentEvents } = useStoreSelector(store, (s) => ({
    jobs: s.status?.jobs || [],
    runningJobs: s.status?.runningJobs || [],
    recentEvents: s.recentEvents || [],
  }))

  const activeJob = runningJobs.length
    ? jobs.find((j) => j.id === runningJobs[0].id) || runningJobs[0]
    : jobs.find((j) => j.state === 'running' || j.state === 'waiting') || null

  const latestEvent = recentEvents.length ? recentEvents[recentEvents.length - 1] : null
  const recentCompleted = !activeJob ? jobs.find((j) => j.state === 'complete' || j.state === 'failed') : null

  const isRunning = Boolean(activeJob)
  const actorRole = activeJob?.role || latestEvent?.role || recentCompleted?.role || ''
  const actor = actorRole ? identity(actorRole) : null
  const evType = String(latestEvent?.type || '')
  const phase = activeJob ? phaseOfJob(activeJob) : null
  const pulse = narrateActivityPulse({
    activeJob,
    latestEvent,
    recentCompleted,
    actorName: actor?.name || actorRole,
    phaseLabel: phase?.label || '',
    taskShort: shortTask((activeJob || recentCompleted)?.task, 34),
    nowMs: Date.now(),
  })
  const tagText = pulse.tagText
  const tagTone = evType.startsWith('routing.') ? ' is-warn' : isRunning ? ' is-live' : ''
  const summary = pulse.summary

  const handleOpen = () => {
    if (activeJob?.id) {
      store.openJobDossier(activeJob.id).catch(() => {})
    } else if (recentCompleted?.id) {
      store.openJobDossier(recentCompleted.id).catch(() => {})
    } else {
      store.setMonitorTab('trace')
    }
  }

  return (
    <button
      type="button"
      className={'live-activity-card' + (isRunning ? ' is-live' : '')}
      onClick={handleOpen}
      title={summary}
    >
      <span className="la-orb" aria-hidden="true" />
      <span className="la-copy">
        <span className="la-kicker">
          Live-Aktivität
          <span className={'la-pill' + tagTone}>{tagText}</span>
        </span>
        <span className="la-text">{summary}</span>
      </span>
      <span className="la-bars" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
    </button>
  )
}

function SwarmHealthCard({ store }) {
  const { status, routing, board, connection, healthFilter } = useStoreSelector(
    store,
    (s) => ({
      status: s.status,
      routing: s.routing,
      board: s.board,
      connection: s.connection,
      healthFilter: s.healthFilter,
    }),
    shallowEqual,
  )

  const scene = buildScene(status || { jobs: [], agents: [] }, routing || { keys: [] }, board || { threads: [] }, { connection })
  const health = scene.swarmHealth

  return (
    <div className="swarm-health-card" id="swarm-health-hud" data-overall={health.overall} aria-label="Team-Status">
      <div className="sh-head">
        <span className={'sh-orb sh-' + health.overall} aria-hidden="true" />
        <span className="sh-title">Team-Status</span>
        <span className={'sh-overall sh-' + health.overall}>{health.overallLabel}</span>
        {healthFilter ? (
          <button
            type="button"
            className="sh-filter-reset"
            onClick={() => store.setHealthFilter(healthFilter)}
            title="Hervorhebung zurücksetzen"
          >
            Alle
          </button>
        ) : null}
        <span className="sh-score">{health.score}%</span>
      </div>
      <div className="sh-states" role="group" aria-label="Zustände der Gefährten">
        {HEALTH_STATES.map((st) => {
          const count = health.counts[st.id] || 0
          const active = healthFilter === st.id
          return (
            <button
              key={st.id}
              type="button"
              className={'sh-chip sh-state-' + st.id + (active ? ' is-on' : '') + (count === 0 ? ' is-empty' : '')}
              aria-pressed={active}
              onClick={() => store.setHealthFilter(st.id)}
              title={`${st.label}: ${count} Gefährte${count === 1 ? '' : 'n'} (Klick zum Hervorheben)`}
            >
              <span className={'sh-pulse-dot sh-state-' + st.id} aria-hidden="true" />
              <span className="sh-chip-label">{st.label}</span>
              <b className="sh-chip-count">{count}</b>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// Imperative Renderer-Insel (L1 WebGL + L2 Canvas + L3 SVG + Studio FX):
// React.memo(() => true) verhindert jedes React-Re-Render des Stage-Viewports waehrend
// 60fps Canvas-/WebGL-Frames. Snapshot-Updates laufen gezielt ueber das Store-Abo.
const StageViewport = React.memo(function StageViewport({ store, stageBridge }) {
  const svgRef = useRef(null)
  const graphViewRef = useRef({ graphSig: '', lastFxBatchKey: '' })

  useEffect(() => {
    const svg = svgRef.current
    if (!svg || !stageBridge) return undefined

    stageBridge.resetGraphDiffCache?.()
    const paint = (snap) => {
      const view = {
        ...graphViewRef.current,
        focusAgent: snap.focusAgent,
        focusKey: snap.focusKey,
        healthFilter: snap.healthFilter,
        qualityTier: snap.qualityTier,
        reducedMotion: snap.reducedMotion,
        connection: snap.connection,
        recentEvents: snap.recentEvents,
        projectionHints: snap.projectionHints,
        projectionBatchKey: snap.projectionBatchKey,
        teamSlots: snap.teamSlots,
        progression: snap.progression,
        schedulerActive: snap.schedulerActive,
      }
      stageBridge.renderGraph(snap.status || { jobs: [], agents: [] }, snap.routing || { keys: [] }, snap.board || { threads: [] }, view)
      graphViewRef.current.graphSig = view.graphSig
      graphViewRef.current.lastFxBatchKey = view.lastFxBatchKey
    }

    paint(store.selectors.stage(store.getState()))

    const unsubscribe = store.subscribeSelector(
      store.selectors.stage,
      (nextStage) => paint(nextStage),
      shallowEqual,
    )

    const onClick = (e) => {
      const routerNode = e.target.closest?.('[data-open-router]')
      if (routerNode) {
        store.setStageView?.('router')
        return
      }
      const node = e.target.closest?.('[data-agent]')
      if (node) {
        store.openAgentDossier(node.dataset.agent, null).catch((err) => store.showToast('Agent nicht lesbar: ' + err.message))
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        stageBridge.setPointerTarget?.(null)
        return
      }
      if (e.key !== 'Enter' && e.key !== ' ') return
      const routerNode = e.target.closest?.('[data-open-router]')
      if (routerNode) {
        e.preventDefault()
        store.setStageView?.('router')
        return
      }
      const node = e.target.closest?.('[data-agent]')
      if (node) {
        e.preventDefault()
        store.openAgentDossier(node.dataset.agent, null).catch((err) => store.showToast('Agent nicht lesbar: ' + err.message))
      }
    }
    const onPointerOver = (e) => {
      const node = e.target.closest?.('[data-agent]')
      if (node) stageBridge.setPointerTarget?.(node.dataset.agent)
    }
    const onPointerOut = (e) => {
      const node = e.target.closest?.('[data-agent]')
      if (!node) return
      const nextNode = e.relatedTarget?.closest?.('[data-agent]')
      if (nextNode === node) return
      stageBridge.setPointerTarget?.(null)
    }
    const onPointerLeave = () => {
      stageBridge.setPointerTarget?.(null)
    }
    const onFocusIn = (e) => {
      const node = e.target.closest?.('[data-agent]')
      if (node) stageBridge.setPointerTarget?.(node.dataset.agent)
    }
    const onFocusOut = (e) => {
      const node = e.target.closest?.('[data-agent]')
      if (!node) return
      const nextNode = e.relatedTarget?.closest?.('[data-agent]')
      if (nextNode === node) return
      stageBridge.setPointerTarget?.(null)
    }

    svg.addEventListener('click', onClick)
    svg.addEventListener('keydown', onKeyDown)
    svg.addEventListener('pointerover', onPointerOver)
    svg.addEventListener('pointerout', onPointerOut)
    svg.addEventListener('pointerleave', onPointerLeave)
    svg.addEventListener('focusin', onFocusIn)
    svg.addEventListener('focusout', onFocusOut)

    return () => {
      unsubscribe()
      stageBridge.setPointerTarget?.(null)
      svg.removeEventListener('click', onClick)
      svg.removeEventListener('keydown', onKeyDown)
      svg.removeEventListener('pointerover', onPointerOver)
      svg.removeEventListener('pointerout', onPointerOut)
      svg.removeEventListener('pointerleave', onPointerLeave)
      svg.removeEventListener('focusin', onFocusIn)
      svg.removeEventListener('focusout', onFocusOut)
    }
  }, [store, stageBridge])

  return (
    <div className="netwrap">
      <svg
        ref={svgRef}
        id="graph"
        viewBox="0 0 1060 560"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Netzwerk aus Agenten, Daemon und Provider"
      >
        <g id="bg-layer" />
        <g id="graph-layer" />
        <g id="fx-layer" />
      </svg>
      <Letters store={store} />
    </div>
  )
}, () => true)

function SwarmSkillHud({ store }) {
  const { progression, teamSlots } = useStoreSelector(
    store,
    (s) => ({ progression: s.progression, teamSlots: s.teamSlots }),
    shallowEqual,
  )
  const sp = deriveSwarmProgress(progression, teamSlots)
  // Nur bekannte Kalibrierungen bekommen ein Etikett; alles andere wird nicht
  // als "Gilde P7" ausgegeben. Der title folgt demselben Wert.
  const basis = {
    calibrated_baseline: { label: 'Basis: Geeicht', title: 'Geeichte Baseline aktiv' },
    default_baseline: { label: 'Basis: lokal', title: 'Lokale Baseline aktiv' },
  }[sp.calibrationBasis] || { label: 'Basis: unbekannt', title: 'Baseline unbekannt' }
  const basisLabel = basis.label

  return (
    <div
      className="stage-skill-hud"
      id="swarm-skill-hud"
      title={`Schwellen: ${(sp.thresholds || []).join(' / ')} · ${basis.title}`}
    >
      <span className="baseline-pill">{basisLabel}</span>
      <span>Talente <b>{sp.skillsCount}</b></span>
      <span>⚡ Meisterkräfte <b>{sp.secretPowers}</b></span>
      {sp.xpPenalties > 0 || sp.redemptionBonuses > 0 ? (
        <span>
          {sp.xpPenalties > 0 ? <>−EP <b>{sp.xpPenalties}</b></> : null}
          {sp.xpPenalties > 0 && sp.redemptionBonuses > 0 ? ' · ' : null}
          {sp.redemptionBonuses > 0 ? <>+Bonus <b>{sp.redemptionBonuses}</b></> : null}
        </span>
      ) : null}
      {sp.fusionReadyAgents > 0 ? (
        <span className="is-fuse-hot">⚡ <b>{sp.fusionReadyAgents}</b> verschmelzbar</span>
      ) : null}
    </div>
  )
}

function StageViewSwitch({ store, stageView }) {
  return (
    <div className="stage-view-switch" role="tablist" aria-label="Bühnenansicht">
      <button
        type="button"
        id="stage-view-swarm"
        role="tab"
        aria-selected={stageView === 'swarm'}
        className={'stage-view-btn' + (stageView === 'swarm' ? ' on' : '')}
        onClick={() => store.setStageView?.('swarm')}
      >
        Gilde
      </button>
      <button
        type="button"
        id="stage-view-router"
        role="tab"
        aria-selected={stageView === 'router'}
        className={'stage-view-btn' + (stageView === 'router' ? ' on' : '')}
        onClick={() => store.setStageView?.('router')}
      >
        Routing
      </button>
    </div>
  )
}

export function StageIsland({ store, stageBridge }) {
  const stageView = useStoreSelector(store, (s) => s.stageView || 'swarm')

  useEffect(() => {
    if (stageView !== 'swarm') stageBridge?.setPointerTarget?.(null)
  }, [stageView, stageBridge])

  return (
    <section className="panel net" id="p-net">
      <div className="phead stage-hud">
        <div className="stage-hud-left">
          <div className="stage-title-pill">
            <span className="stage-title-dot" aria-hidden="true" />
            <h2>{stageView === 'router' ? 'Routing' : 'Bühne'}</h2>
          </div>
          <StageViewSwitch store={store} stageView={stageView} />
        </div>
        {stageView === 'swarm' ? <LegendCounters store={store} /> : null}
        <div className="stage-hud-right">
          <div className="pact">
            <button
              className="ghost"
              id="config"
              type="button"
              title="Rüstkammer: Provider und Modelle konfigurieren"
              onClick={() => store.openConfigDossier(null, 'config').catch((err) => store.showToast('Modelle nicht lesbar: ' + err.message))}
            >
              Modelle
            </button>
            <button
              className="ghost"
              id="hist"
              type="button"
              title="Veteranen: Chronik der Läufe"
              onClick={() => store.openHistoryDossier('hist').catch((err) => store.showToast('Verlauf nicht lesbar: ' + err.message))}
            >
              Verlauf
            </button>
            <button
              className="ghost"
              id="perf-open"
              type="button"
              title="Puls: Leistung und Qualitätsstufen"
              onClick={() => store.openPerfDossier('perf-open')}
            >
              Leistung
            </button>
          </div>
          <span className="hint"><span id="net-hint">bereit</span></span>
        </div>
      </div>
      <div className={'stage-pane' + (stageView === 'swarm' ? '' : ' is-hidden')}>
        <StageViewport store={store} stageBridge={stageBridge} />
      </div>
      {stageView === 'router' ? (
        <div className="stage-pane">
          <SmartRouterGraph store={store} />
        </div>
      ) : null}
      {stageView === 'swarm' ? (
        <div className="stage-bottom-hud">
          <div className="stage-bottom-meta">
            <LiveActivityChip store={store} />
            <SwarmSkillHud store={store} />
          </div>
          <SwarmHealthCard store={store} />
          <TeamGrowth store={store} />
        </div>
      ) : null}
      <BuehnenText store={store} />
    </section>
  )
}
