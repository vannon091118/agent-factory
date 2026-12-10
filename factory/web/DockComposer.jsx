import React, { useEffect, useRef, useState } from 'react'
import { useStoreSelector } from './useStoreSelector.js'
import { composeIntakeText, intakeActionHint, primaryActionLabel } from './panel-logic.js'
import { nameFor } from '/ui/cast.js'

const ORCHESTRATOR_NAME = nameFor('orchestrator')
import { findLiveOrchestrator } from '/ui/store-selectors.js'

export function DockComposer({ store, onDockMeasure }) {
  const {
    entryMode,
    roles,
    sessions,
    workspaces,
    selectedSessionId,
    selectedWorkspace,
    projectLabel,
    jobs,
    intakePreview,
  } = useStoreSelector(store, store.selectors.composer)
  const { activeRailTab, activeMonitorTab, stageView } = useStoreSelector(store, store.selectors.layout)

  const dockRef = useRef(null)
  const busyRef = useRef(false)
  const [expanded, setExpanded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [task, setTask] = useState('')
  const [context, setContext] = useState('')
  const [role, setRole] = useState('orchestrator')
  const [boardBody, setBoardBody] = useState('')
  const [mentions, setMentions] = useState('')

  const isOrch = entryMode === 'orchestrator'
  const selectableRoles = isOrch && roles.includes('orchestrator') ? ['orchestrator'] : roles

  useEffect(() => {
    if (!selectableRoles.includes(role)) {
      if (selectableRoles.includes('orchestrator')) setRole('orchestrator')
      else if (selectableRoles.length) setRole(selectableRoles[0])
    }
  }, [selectableRoles, role])

  // Dieselbe Vorschau wie im Chat: das Label sagt vor dem Absenden, ob der
  // Text eine Antwort, ein Job oder eine Mission wird. Der Kontext gehört in
  // die Vorschau, weil er mitgesendet wird und die Lane kippen kann.
  const previewText = composeIntakeText(task, context)
  useEffect(() => {
    if (!isOrch) return
    store.previewIntake?.(previewText)
  }, [isOrch, previewText, store])

  useEffect(() => {
    onDockMeasure?.(dockRef.current)
    if (typeof ResizeObserver === 'function' && dockRef.current) {
      const obs = new ResizeObserver(() => onDockMeasure?.(dockRef.current))
      obs.observe(dockRef.current)
      return () => obs.disconnect()
    }
    return undefined
  }, [onDockMeasure, expanded])

  const selectedSession = sessions.find((s) => s.id === selectedSessionId)
  const liveOrch = isOrch ? findLiveOrchestrator(jobs, selectedSessionId) : null
  const previewLane = intakePreview?.text === previewText ? intakePreview.lane : undefined
  const actionLabel = isOrch ? primaryActionLabel({ lane: previewLane, live: Boolean(liveOrch) }) : 'Einreihen'
  const laneHint = isOrch ? intakeActionHint(previewLane, ORCHESTRATOR_NAME) : ''
  const usableWorkspaces = workspaces.filter((w) => w.available)
  const projectSuggestions = [...new Set(sessions.map((s) => String(s.project || '').trim()).filter(Boolean))]

  const handleJobSubmit = async (e) => {
    e.preventDefault()
    if (busyRef.current) return
    if (!task.trim()) {
      store.showToast('Auftrag fehlt')
      document.getElementById('task')?.focus()
      return
    }
    busyRef.current = true
    setBusy(true)
    try {
      if (role === 'orchestrator') {
        const result = await store.sendOrchestratorChat(previewText)
        if (result?.lane === 'chat') store.setRailTab?.('chat')
        if (!result) return
      } else {
        const created = await store.submitJob({ role, task, context })
        if (!created) return
      }
      setTask('')
      setContext('')
    } catch (error) {
      store.showToast('Fehler: ' + error.message)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const handleSwarm = async () => {
    if (busyRef.current) return
    if (!task.trim()) {
      store.showToast('Ziel in das Auftragsfeld schreiben')
      document.getElementById('task')?.focus()
      return
    }
    busyRef.current = true
    setBusy(true)
    try {
      const started = await store.startSwarm({ goal: task, role: role || (isOrch ? 'orchestrator' : '') })
      if (started) setTask('')
    } catch (error) {
      store.showToast('Fehler: ' + error.message)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  // Der bewusste Zweiteingang: eine neue Mission, auch wenn bereits eine
  // läuft. Der Kontext gehört mit, sonst startet sie blind.
  const handleHierarchy = async () => {
    if (busyRef.current) return
    const goal = composeIntakeText(task, context)
    if (!goal) {
      store.showToast('Ziel in das Auftragsfeld schreiben')
      document.getElementById('task')?.focus()
      return
    }
    if (liveOrch && !globalThis.confirm?.('In dieser Session läuft bereits ein Orchestrator. Trotzdem eine zweite Mission starten?')) return
    busyRef.current = true
    setBusy(true)
    try {
      const started = await store.startMission({ goal })
      if (started) {
        setTask('')
        setContext('')
      }
    } catch (error) {
      store.showToast('Fehler: ' + error.message)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  const handleCloseSession = async () => {
    if (!selectedSessionId) { store.showToast('Keine Session ausgewaehlt'); return }
    const retention = Number(selectedSession?.retentionDays) || 30
    if (!globalThis.confirm?.(`Session archivieren? Sie bleibt ${retention} Tage wiederherstellbar; die Notizen bleiben erhalten.`)) return
    try {
      await store.closeActiveSession()
    } catch (error) {
      store.showToast('Fehler: ' + error.message)
    }
  }

  const handleBoardSubmit = async (e) => {
    e.preventDefault()
    try {
      await store.postBoard({ body: boardBody, mentions })
      setBoardBody('')
      setMentions('')
    } catch (error) {
      store.showToast('Fehler: ' + error.message)
    }
  }

  return (
    <div className="dock" ref={dockRef}>
      <nav className="tabs" aria-label="Bereiche">
        <a href="#p-net" onClick={() => store.setStageView?.('swarm')}>Schwarm</a>
        <a href="#p-orch-chat" onClick={() => store.setRailTab('chat')}>Büro</a>
        <a href="#p-ledger" onClick={() => store.setMonitorTab('ledger')}>Vorgänge</a>
        <a href="#p-board" onClick={() => store.setRailTab('mission')}>Forum</a>
        <a href="#p-trace" onClick={() => store.setMonitorTab('trace')}>Strom</a>
        <a href="#p-net" onClick={() => store.setStageView?.('router')}>Routing</a>
      </nav>

      <div className="dock-bar">
        <nav className="dock-nav" aria-label="Werkzeuge">
          <button
            type="button"
            className={'dock-nav-btn' + (stageView === 'swarm' ? ' on' : '')}
            onClick={() => {
              store.setStageView?.('swarm')
              store.setState({ focusAgent: null })
              document.getElementById('p-net')?.scrollIntoView({ block: 'nearest' })
            }}
          >
            Bühne
          </button>
          <button
            type="button"
            className={'dock-nav-btn' + (activeRailTab === 'chat' ? ' on' : '')}
            onClick={() => store.setRailTab('chat')}
          >
            Büro
          </button>
          <button
            type="button"
            className={'dock-nav-btn' + (activeRailTab === 'mission' ? ' on' : '')}
            onClick={() => store.setRailTab('mission')}
          >
            Forum
          </button>
          <button
            type="button"
            className={'dock-nav-btn' + (activeRailTab === 'monitor' && activeMonitorTab === 'ledger' ? ' on' : '')}
            onClick={() => store.setMonitorTab('ledger')}
          >
            Vorgänge
          </button>
          <button
            type="button"
            className={'dock-nav-btn' + (activeRailTab === 'monitor' && activeMonitorTab === 'trace' ? ' on' : '')}
            onClick={() => store.setMonitorTab('trace')}
          >
            Strom
          </button>
          <button
            type="button"
            className={'dock-nav-btn' + (stageView === 'router' ? ' on' : '')}
            onClick={() => store.setStageView?.('router')}
          >
            Routing
          </button>
          <button
            type="button"
            className={'dock-nav-btn' + (activeRailTab === 'monitor' && activeMonitorTab === 'sessions' ? ' on' : '')}
            onClick={() => store.setMonitorTab('sessions')}
          >
            Sessions
          </button>
        </nav>

        <div className={'composer' + (expanded ? ' expanded' : '')}>
          <form id="jobform" className={expanded ? 'expanded' : ''} onSubmit={handleJobSubmit}>
            <div className="crow">
              <input
                id="task"
                placeholder={isOrch
                  ? (liveOrch ? 'Nachricht an den laufenden Orchestrator …' : 'Auftrag, Frage oder Mission …')
                  : 'Schnellauftrag — / fokussiert'}
                autoComplete="off"
                required
                value={task}
                onChange={(e) => setTask(e.target.value)}
              />
              <button
                className="primary"
                type="submit"
                disabled={busy}
                aria-busy={busy ? 'true' : 'false'}
                title={isOrch
                  ? (liveOrch ? 'Sendet eine Nachricht an den laufenden Orchestrator.' : `${ORCHESTRATOR_NAME} entscheidet: Direktantwort, einzelner Job oder Mission.`)
                  : 'Reiht einen einzelnen Job ein.'}
              >
                {actionLabel}
              </button>
              <button
                className="ghost more"
                type="button"
                id="composer-more"
                aria-expanded={expanded ? 'true' : 'false'}
                aria-controls="jobform"
                onClick={() => setExpanded((prev) => !prev)}
              >
                {expanded ? 'Weniger' : 'Optionen'}
              </button>
            </div>
            {isOrch ? (
              <div className="crow-secondary">
                <span className="dock-mode">
                  {liveOrch
                    ? 'Laufende Mission · Sendet an den Orchestrator'
                    : laneHint
                      ? `Nächster Schritt: ${laneHint}`
                      : `Neuer Auftrag · ${ORCHESTRATOR_NAME} entscheidet über die Lane`}
                </span>
                <button
                  className="ghost dock-second-mission"
                  type="button"
                  id="hierarchy"
                  disabled={busy}
                  title="Startet bewusst eine zweite Mission — auch während eine läuft."
                  onClick={handleHierarchy}
                >
                  Neue Mission
                </button>
              </div>
            ) : null}
            <div className="cadv">
              <select
                id="role"
                aria-label="Rolle"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {selectableRoles.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <select
                id="session"
                aria-label="Session"
                value={selectedSessionId}
                onChange={(e) => store.selectSession(e.target.value)}
              >
                <option value="">ohne Session</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {`${s.name}${s.project ? ' · ' + s.project : ''}${s.workspace ? ' · ' + s.workspace : ''} (${s.bytes}/${s.budgetBytes} B)${s.state === 'active' ? '' : ` · Archiv (${s.daysLeft ?? 0} T)`}`}
                  </option>
                ))}
              </select>
              <select
                id="workspace"
                aria-label="Workspace"
                disabled={Boolean(selectedSession)}
                value={selectedSession ? (selectedSession.workspace || '') : selectedWorkspace}
                onChange={(e) => store.setState({ selectedWorkspace: e.target.value })}
                title={selectedSession
                  ? (selectedSession.workspace ? `Session ist an Workspace ${selectedSession.workspace} gebunden.` : 'Session hat keinen zusaetzlichen Workspace; Bindung bleibt /project.')
                  : usableWorkspaces.length
                    ? 'Workspace fuer neue Sessions; read-only oder explizit schreibbar je Eintrag. Bestehende Sessions behalten ihre Bindung.'
                    : 'Kein zusaetzlicher Workspace konfiguriert; neue Sessions laufen gegen /project.'}
              >
                {workspaces.length ? (
                  <>
                    <option value="">— Standard /project —</option>
                    {workspaces.map((item) => (
                      <option key={item.id} value={item.id} disabled={!item.available}>
                        {`${item.label}${item.readOnly ? ' · read-only' : ' · schreibbar'}${item.available ? '' : ' · nicht verfügbar'}`}
                      </option>
                    ))}
                  </>
                ) : (
                  <option value="" disabled>kein zusätzlicher Workspace konfiguriert</option>
                )}
              </select>
              <input
                id="project"
                list="project-list"
                placeholder="Projekt / Label"
                autoComplete="off"
                title="Projektlabel fuer die Session; der Workspace wird oben ausgewaehlt (ohne Auswahl /project)."
                value={projectLabel}
                onChange={(e) => store.setState({ projectLabel: e.target.value })}
              />
              <datalist id="project-list">
                {projectSuggestions.map((val) => <option key={val} value={val} />)}
              </datalist>
              <input
                id="context"
                placeholder="Kontextrahmen (optional)"
                autoComplete="off"
                value={context}
                onChange={(e) => setContext(e.target.value)}
              />
              <button
                className="ghost"
                type="button"
                id="new-session"
                onClick={() => {
                  store.setMonitorTab('sessions')
                  requestAnimationFrame(() => {
                    const input = document.getElementById('chat-name')
                    input?.focus()
                    input?.scrollIntoView?.({ block: 'nearest' })
                  })
                }}
              >
                Session
              </button>
              <button className="ghost" type="button" id="close-session" onClick={handleCloseSession}>Archivieren</button>
              <button className="ghost" type="button" id="swarm" disabled={busy} onClick={handleSwarm}>Schwarm</button>
            </div>
          </form>
          <form id="boardform" onSubmit={handleBoardSubmit}>
            <input
              id="body"
              placeholder="Offener Punkt ins Forum"
              autoComplete="off"
              required
              value={boardBody}
              onChange={(e) => setBoardBody(e.target.value)}
            />
            <input
              id="mentions"
              placeholder="pings: crosscheck, editor"
              autoComplete="off"
              value={mentions}
              onChange={(e) => setMentions(e.target.value)}
            />
            <button type="submit">Posten</button>
          </form>
        </div>
      </div>
    </div>
  )
}
