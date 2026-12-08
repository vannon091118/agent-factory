import React from 'react'
import { createUiRegistry } from './registry.js'
import { Topbar } from '../Topbar.jsx'
import { WorkspaceSidebar } from '../WorkspaceSidebar.jsx'
import { OrchestratorChatPanel } from '../OrchestratorChatPanel.jsx'
import { SessionsPanel } from '../SessionsPanel.jsx'
import { MissionPanel } from '../MissionPanel.jsx'
import { BoardPanel } from '../BoardPanel.jsx'
import { LedgerPanel } from '../LedgerPanel.jsx'
import { TracePanel } from '../TracePanel.jsx'
import { RoutesPanel } from '../RoutesPanel.jsx'
import { DockComposer } from '../DockComposer.jsx'
import { DrawerHost } from '../DrawerHost.jsx'
import { ReleaseModal } from '../ReleaseModal.jsx'
import { LevelPopup } from '../LevelPopup.jsx'
import { GuildLevelPopup } from '../GuildLevelPopup.jsx'
import { SmartRouterGraph } from '../SmartRouterGraph.jsx'
import { SwarmStage } from './stage/SwarmStage.jsx'

function ToastBar({ store }) {
  const toastState = store.selectors.toast(store.getState())
  return (
    <div className={'toast' + (toastState.visible ? ' show' : '')} id="toast" role="status" aria-live="polite">
      {toastState.message}
    </div>
  )
}

// Die eine Stelle, an der die Oberflaeche zusammengesetzt wird. Jede Zeile ist
// ein austauschbarer Baustein: Panel raus, Panel rein, Reihenfolge aendern —
// ohne App.jsx anzufassen. Die ids bleiben die alten, weil der Store seine
// Auswahl (`activeRailTab`, `activeMonitorTab`, `stageView`) daran haengt.
export function createUi() {
  const ui = createUiRegistry()

  ui.set('topbar', { id: 'topbar', mount: ({ store }) => <Topbar store={store} /> })
  ui.set('sidebar', { id: 'sidebar', mount: ({ store }) => <WorkspaceSidebar store={store} /> })

  ui.add('rail', {
    id: 'chat',
    label: 'Büro',
    order: 10,
    pane: 'full',
    anchor: 'p-chats',
    mount: ({ store }) => <OrchestratorChatPanel store={store} />,
  })
  ui.add('rail', {
    id: 'mission',
    label: 'Forum',
    order: 20,
    pane: 'split',
    anchor: 'p-board',
    badge: ({ openPings }) => openPings,
    mount: ({ store }) => (
      <>
        <MissionPanel store={store} />
        <BoardPanel store={store} />
      </>
    ),
  })
  ui.add('rail', {
    id: 'monitor',
    label: 'Verlauf',
    order: 30,
    pane: 'monitor',
    anchor: 'p-ledger',
    subnav: true,
    group: true,
    badge: ({ liveCount, jobsTotal }) => liveCount || jobsTotal,
  })

  ui.add('monitor', {
    id: 'ledger',
    label: 'Vorgänge',
    order: 10,
    anchor: 'p-ledger',
    mount: ({ store }) => <LedgerPanel store={store} />,
  })
  ui.add('monitor', {
    id: 'trace',
    label: 'Strom',
    order: 20,
    anchor: 'p-trace',
    mount: ({ store, stageBridge }) => <TracePanel store={store} stageBridge={stageBridge} />,
  })
  ui.add('monitor', {
    id: 'routes',
    label: 'Schlüssel',
    order: 30,
    anchor: 'p-routes',
    mount: ({ store }) => <RoutesPanel store={store} />,
  })
  ui.add('monitor', {
    id: 'sessions',
    label: 'Sessions',
    order: 40,
    anchor: 'p-sessions',
    mount: ({ store }) => <SessionsPanel store={store} />,
  })

  ui.add('stage', {
    id: 'swarm',
    label: 'Gilde',
    order: 10,
    mount: ({ store, stageBridge }) => <SwarmStage store={store} stageBridge={stageBridge} />,
  })
  ui.add('stage', {
    id: 'router',
    label: 'Routing',
    order: 20,
    mount: ({ store }) => <SmartRouterGraph store={store} />,
  })

  ui.add('overlay', { id: 'drawer', order: 10, mount: ({ store, stageBridge }) => <DrawerHost store={store} stageBridge={stageBridge} /> })
  ui.add('overlay', { id: 'release', order: 20, mount: ({ store }) => <ReleaseModal store={store} /> })
  ui.add('overlay', { id: 'level', order: 30, mount: ({ store }) => <LevelPopup store={store} /> })
  ui.add('overlay', { id: 'guild-level', order: 40, mount: ({ store }) => <GuildLevelPopup store={store} /> })
  ui.add('overlay', { id: 'toast', order: 50, mount: ({ store }) => <ToastBar store={store} /> })

  return ui
}

export { DockComposer }
