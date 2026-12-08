import React, { useCallback, useEffect } from 'react'
import { useStoreSelector } from './useStoreSelector.js'
import { Topbar } from './Topbar.jsx'
import { WorkspaceSidebar } from './WorkspaceSidebar.jsx'
import { StageIsland } from './StageIsland.jsx'
import { OrchestratorChatPanel } from './OrchestratorChatPanel.jsx'
import { SessionsPanel } from './SessionsPanel.jsx'
import { MissionPanel } from './MissionPanel.jsx'
import { LedgerPanel } from './LedgerPanel.jsx'
import { BoardPanel } from './BoardPanel.jsx'
import { TracePanel } from './TracePanel.jsx'
import { RoutesPanel } from './RoutesPanel.jsx'
import { DockComposer } from './DockComposer.jsx'
import { DrawerHost } from './DrawerHost.jsx'
import { ReleaseModal } from './ReleaseModal.jsx'
import { LevelPopup } from './LevelPopup.jsx'
import { GuildLevelPopup } from './GuildLevelPopup.jsx'

function ToastBar({ store }) {
  const toastState = useStoreSelector(store, store.selectors.toast)
  return (
    <div className={'toast' + (toastState.visible ? ' show' : '')} id="toast" role="status" aria-live="polite">
      {toastState.message}
    </div>
  )
}

export function App({ store, stageBridge }) {
  const { activeRailTab, activeMonitorTab } = useStoreSelector(store, store.selectors.layout)
  const counts = useStoreSelector(store, (s) => ({
    openPings: s.status?.board?.pings || 0,
    jobsTotal: (s.status?.jobs || []).length,
    liveCount: (s.status?.runningJobs || []).length,
  }))

  const syncDockHeight = useCallback((dockEl) => {
    const dock = dockEl || document.querySelector('.dock')
    const root = document.documentElement
    if (!dock || !root?.style?.setProperty) return
    const rect = dock.getBoundingClientRect ? dock.getBoundingClientRect() : null
    const h = Math.round(Number(dock.offsetHeight) || Number(rect?.height) || 0)
    if (h > 0) root.style.setProperty('--dock-h', `${h}px`)
  }, [])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.matches?.('input, textarea, select') || e.target?.isContentEditable) {
        if (e.key === 'Escape' && !store.closeReleaseModal()) e.target.blur()
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '/') {
        e.preventDefault()
        document.getElementById('task')?.focus()
      } else if (e.key === 'c') {
        e.preventDefault()
        store.setRailTab('chat')
        requestAnimationFrame(() => document.getElementById('orch-chat-input')?.focus())
      } else if (e.key === 'Escape') {
        store.closeDrawer()
        store.closeReleaseModal()
      } else if (e.key === 'r') {
        store.refreshAll().catch(() => {})
      } else if (e.key === 'p') {
        document.getElementById('pause')?.click()
      } else if (e.key === '1') {
        store.setStageView?.('swarm')
        requestAnimationFrame(() => document.getElementById('p-net')?.scrollIntoView({ block: 'start' }))
      } else if (e.key === '2') {
        store.setMonitorTab('ledger')
        requestAnimationFrame(() => document.getElementById('p-ledger')?.scrollIntoView({ block: 'start' }))
      } else if (e.key === '3') {
        store.setRailTab('mission')
        requestAnimationFrame(() => document.getElementById('p-board')?.scrollIntoView({ block: 'start' }))
      } else if (e.key === '4') {
        store.setMonitorTab('trace')
        requestAnimationFrame(() => document.getElementById('p-trace')?.scrollIntoView({ block: 'start' }))
      } else if (e.key === '5') {
        store.setMonitorTab('routes')
        requestAnimationFrame(() => document.getElementById('p-routes')?.scrollIntoView({ block: 'start' }))
      }
    }
    const onResize = () => syncDockHeight()
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    syncDockHeight()
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
    }
  }, [store, syncDockHeight])

  return (
    <div id="l4-root">
      <a className="skip" href="#p-net">zum Schwarm springen</a>
      <Topbar store={store} />
      <main>
        <WorkspaceSidebar store={store} />
        <StageIsland store={store} stageBridge={stageBridge} />

        <div className="workspace-rail" aria-label="Arbeitsbereich">
          <div className="rail-nav" role="tablist" aria-label="Ansichten">
            <button
              type="button"
              role="tab"
              aria-selected={activeRailTab === 'chat'}
              className={'rail-tab' + (activeRailTab === 'chat' ? ' on' : '')}
              onClick={() => store.setRailTab('chat')}
            >
              Büro
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeRailTab === 'mission'}
              className={'rail-tab' + (activeRailTab === 'mission' ? ' on' : '')}
              onClick={() => store.setRailTab('mission')}
            >
              Forum{counts.openPings ? ` · ${counts.openPings}` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeRailTab === 'monitor'}
              className={'rail-tab' + (activeRailTab === 'monitor' ? ' on' : '')}
              onClick={() => store.setRailTab('monitor')}
            >
              Verlauf{counts.liveCount ? ` · ${counts.liveCount}` : counts.jobsTotal ? ` · ${counts.jobsTotal}` : ''}
            </button>
          </div>

          {activeRailTab === 'monitor' ? (
            <div className="monitor-subnav" role="tablist" aria-label="Monitor-Unteransichten">
              <button
                type="button"
                className={'monitor-subtab' + (activeMonitorTab === 'ledger' ? ' on' : '')}
                onClick={() => store.setMonitorTab('ledger')}
              >
                Vorgänge
              </button>
              <button
                type="button"
                className={'monitor-subtab' + (activeMonitorTab === 'trace' ? ' on' : '')}
                onClick={() => store.setMonitorTab('trace')}
              >
                Strom
              </button>
              <button
                type="button"
                className={'monitor-subtab' + (activeMonitorTab === 'routes' ? ' on' : '')}
                onClick={() => store.setMonitorTab('routes')}
              >
                Schlüssel
              </button>
              <button
                type="button"
                className={'monitor-subtab' + (activeMonitorTab === 'sessions' ? ' on' : '')}
                onClick={() => store.setMonitorTab('sessions')}
              >
                Sessions
              </button>
            </div>
          ) : null}

          <div className={'rail-pane rail-pane-full' + (activeRailTab !== 'chat' ? ' is-hidden' : '')}>
            <OrchestratorChatPanel store={store} />
          </div>

          <div className={'rail-pane rail-split' + (activeRailTab !== 'mission' ? ' is-hidden' : '')}>
            <MissionPanel store={store} />
            <BoardPanel store={store} />
          </div>

          <div className={'rail-pane rail-pane-full' + (activeRailTab !== 'monitor' ? ' is-hidden' : '')}>
            <div className={'monitor-pane' + (activeMonitorTab !== 'ledger' ? ' is-hidden' : '')}>
              <LedgerPanel store={store} />
            </div>
            <div className={'monitor-pane' + (activeMonitorTab !== 'trace' ? ' is-hidden' : '')}>
              <TracePanel store={store} stageBridge={stageBridge} />
            </div>
            <div className={'monitor-pane' + (activeMonitorTab !== 'routes' ? ' is-hidden' : '')}>
              <RoutesPanel store={store} />
            </div>
            <div className={'monitor-pane' + (activeMonitorTab !== 'sessions' ? ' is-hidden' : '')}>
              <SessionsPanel store={store} />
            </div>
          </div>
        </div>
      </main>
      <DockComposer store={store} onDockMeasure={syncDockHeight} />
      <DrawerHost store={store} stageBridge={stageBridge} />
      <ReleaseModal store={store} />
      <LevelPopup store={store} />
      <GuildLevelPopup store={store} />
      <ToastBar store={store} />
    </div>
  )
}
