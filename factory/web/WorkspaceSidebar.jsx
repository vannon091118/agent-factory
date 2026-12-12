import React, { useEffect, useMemo, useState } from 'react'
import { fmtArchive } from '/ui/format.js'
import { useStoreSelector } from './useStoreSelector.js'
import { GuildPanel } from './GuildPanel.jsx'
import { WorkspaceAdd } from './WorkspaceAdd.jsx'
import { usePendingDelete } from './usePendingDelete.jsx'
import { connectionLabel, truncationLabel } from './panel-logic.js'

const PROJECT_CAP = 6
const ACTIVE_CAP = 8

function droppedFolderPath(event) {
  const transfer = event.dataTransfer
  if (!transfer) return ''
  const uri = String(transfer.getData?.('text/uri-list') || '').split(/\r?\n/).find((line) => line.trim().startsWith('file:'))
  if (uri) {
    try {
      const url = new URL(uri.trim())
      let value = decodeURIComponent(url.pathname || '')
      if (/^\/[A-Za-z]:\//.test(value)) value = value.slice(1)
      if (url.host) value = `//${url.host}${value}`
      return value
    // Bestand: ein unbrauchbarer URL-Wert faellt auf den Rohwert; die Anzeige bleibt lesbar.
    } catch {}
  }
  const plain = String(transfer.getData?.('text/plain') || '').trim()
  if (/^(?:[A-Za-z]:[\\/]|\/)/.test(plain)) return plain
  return ''
}

function droppedFolderName(event) {
  const transfer = event.dataTransfer
  if (!transfer) return ''
  const item = transfer.items?.[0]
  return String(item?.webkitGetAsEntry?.()?.name || transfer.files?.[0]?.name || '')
}

function FolderIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M1.8 4.2A1.4 1.4 0 0 1 3.2 2.8h3l1.3 1.4h5.3a1.4 1.4 0 0 1 1.4 1.4v6.2a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V4.2Z" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
    </svg>
  )
}

function SessionIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.35" />
      <path d="M8 5v3l2 1.2" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function WorkspaceSidebar({ store }) {
  const {
    sessions,
    jobs,
    workspaces,
    selectedSessionId,
    selectedWorkspace,
    projectLabel,
    connection,
    qualityTier,
  } = useStoreSelector(store, (s) => ({
    sessions: s.sessions || [],
    jobs: s.status?.jobs || [],
    workspaces: s.workspaces || [],
    selectedSessionId: s.selectedSessionId || '',
    selectedWorkspace: s.selectedWorkspace || '',
    projectLabel: s.projectLabel || '',
    connection: s.connection || { state: 'reconnecting' },
    qualityTier: s.qualityTier || 'full',
  }))

  const projectEntries = useMemo(() => {
    const items = []
    const seen = new Set()

    for (const ws of workspaces) {
      const key = `ws:${ws.id}`
      if (seen.has(key)) continue
      seen.add(key)
      items.push({
        key,
        kind: 'workspace',
        id: ws.id,
        label: ws.label || ws.id,
        meta: ws.available ? (ws.readOnly ? 'read-only' : 'schreibbar') : 'inaktiv',
        active: selectedWorkspace === ws.id,
        source: ws.source || 'env',
        removable: Boolean(ws.removable),
        disabled: ws.available === false,
        reason: ws.reason || '',
      })
    }

    for (const s of sessions) {
      const proj = String(s.project || '').trim()
      if (!proj) continue
      const key = `proj:${proj.toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)
      items.push({
        key,
        kind: 'project',
        id: proj,
        label: proj,
        meta: s.workspace || '/project',
        active: projectLabel.toLowerCase() === proj.toLowerCase() && !selectedWorkspace,
      })
    }

    if (!items.length) {
      items.push({
        key: 'default-project',
        kind: 'default',
        id: '',
        label: projectLabel || 'Standard /project',
        meta: 'lokal',
        active: !selectedWorkspace,
      })
    }
    return items
  }, [workspaces, sessions, selectedWorkspace, projectLabel])

  const activeSessions = useMemo(
    () => sessions.filter((s) => s.state === 'active'),
    [sessions],
  )
  const archivedSessions = useMemo(
    // Die Chronik ist eine Verwaltungsliste, kein Teaser. Eine willkuerliche
    // Acht-Eintraege-Grenze wuerde aeltere Archive vor Restore/Delete
    // verstecken, obwohl die Frist weiterlaeuft.
    () => sessions.filter((s) => s.state !== 'active'),
    [sessions],
  )

  const [expanded, setExpanded] = useState({ projects: false, active: false })
  const visibleProjects = expanded.projects ? projectEntries : projectEntries.slice(0, PROJECT_CAP)
  const visibleActive = expanded.active ? activeSessions : activeSessions.slice(0, ACTIVE_CAP)
  const toggleList = (key) => setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))
  const moreButton = (key, total, cap) => (total > cap ? (
    <button
      type="button"
      className="sb-more"
      aria-expanded={expanded[key] ? 'true' : 'false'}
      onClick={() => toggleList(key)}
    >
      {truncationLabel(expanded[key], total)}
    </button>
  ) : null)

  const [dragOver, setDragOver] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [addSeed, setAddSeed] = useState({ path: '', name: '', notice: '' })
  const pendingDelete = usePendingDelete(store)

  useEffect(() => {
    if (!selectedWorkspace || !workspaces.length) return
    const bound = workspaces.find((ws) => ws.id === selectedWorkspace)
    if (bound && bound.available !== false) return
    store.setState({ selectedWorkspace: '', projectLabel: '' })
  }, [workspaces, selectedWorkspace, store])

  const openAdd = (seed = {}) => {
    setAddSeed({ path: seed.path || '', name: seed.name || '', notice: seed.notice || '' })
    setAddOpen(true)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragOver(false)
    const path = droppedFolderPath(event)
    const name = droppedFolderName(event)
    openAdd({
      path,
      name,
      notice: path
        ? 'Ordner erkannt. Prüfe Pfad und Modus und bestätige die Registrierung.'
        : 'Der Browser verrät beim Ziehen keinen absoluten Pfad. Wähle den Ordner im Baum; der Name ist bereits eingetragen.',
    })
  }

  const liveSessionIds = useMemo(() => {
    const set = new Set()
    for (const j of jobs) {
      if (j.sessionId && (j.state === 'running' || j.state === 'waiting' || j.state === 'queued')) {
        set.add(j.sessionId)
      }
    }
    return set
  }, [jobs])

  const focusNewSession = () => {    store.setMonitorTab('sessions')
    requestAnimationFrame(() => {
      document.getElementById('chat-name')?.focus()
    })
  }

  const selectEntry = (entry) => {
    if (entry.disabled) return
    if (entry.kind === 'workspace') {
      store.setState({ selectedWorkspace: entry.id })
      const match = sessions.find((s) => s.workspace === entry.id && s.state === 'active')
      if (match) store.selectSession(match.id)
    } else if (entry.kind === 'project') {
      store.setState({ projectLabel: entry.id, selectedWorkspace: '' })
      const match = sessions.find((s) => String(s.project || '').trim().toLowerCase() === entry.id.toLowerCase() && s.state === 'active')
      if (match) store.selectSession(match.id)
    } else {
      store.setState({ selectedWorkspace: '' })
    }
  }

  const connState = connection?.state || 'reconnecting'
  const barsActive = connState === 'live' ? (qualityTier === 'full' ? 4 : 3) : connState === 'stale' ? 2 : 1

  return (
    <aside className="sidebar" aria-label="Workspace und Sessions">
      <div className="sidebar-scroll">
        <div className="sb-section">
          <div className="sb-head">
            <span>PROJEKTE<small>Werkstatt · {projectEntries.length}</small></span>
            <button
              type="button"
              className="sb-plus"
              title="Workspace hinzufügen"
              onClick={() => openAdd()}
            >
              +
            </button>
          </div>
          <div
            className={'sb-drop' + (dragOver ? ' is-over' : '')}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => openAdd()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAdd() }
            }}
            title="Ordner hierher ziehen oder im Ordnerbaum wählen"
          >
            <span className="sb-drop-icon" aria-hidden="true">＋</span>
            <span>Workspace hinzufügen</span>
          </div>
          <div className="sb-list">
            {visibleProjects.map((entry) => (
              <div
                key={entry.key}
                className={'sb-item' + (entry.active ? ' is-active' : '') + (entry.disabled ? ' is-disabled' : '')}
                title={`${entry.label} (${entry.meta}${entry.reason ? ' · ' + entry.reason : ''})`}
              >
                <button
                  type="button"
                  className="sb-main"
                  disabled={entry.disabled}
                  aria-disabled={entry.disabled || undefined}
                  onClick={() => selectEntry(entry)}
                >
                  <span className="sb-icon"><FolderIcon /></span>
                  <span className="sb-text">
                    <span className="sb-title">{entry.label}</span>
                  </span>
                  {entry.active ? <span className="sb-spark" aria-hidden="true">✦</span> : null}
                </button>
                {entry.removable ? (
                  <span className="sb-session-actions">
                    <button
                      type="button"
                      className="sb-act is-danger"
                      title="Workspace aus der Registry entfernen (Ordner bleibt)"
                      aria-label={`${entry.label} aus der Registry entfernen`}
                      onClick={(e) => { e.stopPropagation(); pendingDelete.askWorkspace(entry) }}
                    >
                      ×
                    </button>
                  </span>
                ) : null}
              </div>
            ))}
            {moreButton('projects', projectEntries.length, PROJECT_CAP)}
          </div>
        </div>

        <GuildPanel store={store} />

        <div className="sb-section">
          <div className="sb-head">
            <span>SESSIONS<small>Kapitel · {activeSessions.length}</small></span>
            <button
              type="button"
              className="sb-plus"
              title="Neue Session anlegen"
              onClick={focusNewSession}
            >
              +
            </button>
          </div>
          <div className="sb-list">
            {visibleActive.length ? visibleActive.map((s) => {
              const isSelected = s.id === selectedSessionId
              const isLive = liveSessionIds.has(s.id)
              const jobCount = Number(s.jobs || 0)
              return (
                <div
                  key={s.id}
                  className={'sb-item sb-session' + (isSelected ? ' is-active' : '') + (isLive ? ' is-live' : '')}
                >
                  <button
                    type="button"
                    className="sb-main"
                    onClick={() => store.selectSession(s.id)}
                    title={`${s.name}${s.project ? ' · ' + s.project : ''}`}
                    aria-current={isSelected ? 'true' : undefined}
                  >
                    <span className="sb-icon"><SessionIcon /></span>
                    <span className="sb-text">
                      <span className="sb-title">{s.name}</span>
                      <span className="sb-sub">
                        {jobCount === 1 ? '1 Auftrag' : `${jobCount} Aufträge`}
                      </span>
                    </span>
                    {isLive ? (
                      <span className="sb-bars" aria-hidden="true">
                        <i /><i /><i />
                      </span>
                    ) : null}
                  </button>
                  <span className="sb-session-actions">
                    <button
                      type="button"
                      className="sb-act"
                      title={`Session archivieren (${s.retentionDays || 30} Tage wiederherstellbar)`}
                      aria-label={`${s.name} archivieren`}
                      onClick={(e) => {
                        e.stopPropagation()
                        store.archiveActiveSession(s.id)
                      }}
                    >
                      ⌄
                    </button>
                  </span>
                </div>
              )
            }) : (
              <div className="sb-empty">Keine aktive Session</div>
            )}
            {moreButton('active', activeSessions.length, ACTIVE_CAP)}
          </div>
        </div>

        <div className="sb-section">
          <div className="sb-head">
            <span>ARCHIV<small>Chronik · {archivedSessions.length}</small></span>
          </div>
          <div className="sb-list">
            {archivedSessions.length ? archivedSessions.map((s) => {
              const archive = fmtArchive(s)
              return (
              <div
                key={s.id}
                className={'sb-item sb-archiv' + (s.id === selectedSessionId ? ' is-active' : '')}
              >
                <button
                  type="button"
                  className="sb-main"
                  onClick={() => store.selectSession(s.id)}
                  title={`${s.name} · ${archive}`}
                  aria-current={s.id === selectedSessionId ? 'true' : undefined}
                >
                  <span className="sb-icon"><SessionIcon /></span>
                  <span className="sb-text">
                    <span className="sb-title">{s.name}</span>
                    <span className="sb-sub">
                      {archive}
                    </span>
                  </span>
                </button>
                <span className="sb-session-actions">
                  <button
                    type="button"
                    className="sb-act"
                    title="Wiederherstellen"
                    aria-label={`${s.name} wiederherstellen`}
                    onClick={(e) => {
                      e.stopPropagation()
                      store.restoreArchivedSession(s.id)
                    }}
                  >
                    ↺
                  </button>
                  <button
                    type="button"
                    className="sb-act is-danger"
                    title="Endgueltig loeschen (Workspace bleibt)"
                    aria-label={`${s.name} endgueltig loeschen`}
                    onClick={(e) => { e.stopPropagation(); pendingDelete.askSession(s) }}
                  >
                    ×
                  </button>
                </span>
              </div>
              )
            }) : (
              <div className="sb-empty">Archiv leer</div>
            )}
          </div>
        </div>
      </div>

      <WorkspaceAdd
        store={store}
        open={addOpen}
        initialPath={addSeed.path}
        initialName={addSeed.name}
        notice={addSeed.notice}
        onClose={() => setAddOpen(false)}
      />
      <button
        type="button"
        id="sb-github-open"
        className="sb-github"
        onClick={() => store.setState({ drawer: { open: true, kind: 'github', title: 'GitHub', payload: null, returnToId: 'sb-github-open' } })}
        title="GitHub verbinden und Worktrees verwalten"
      >
        <span className="sb-github-mark" aria-hidden="true">⌥</span>
        GitHub-Verbindung
      </button>
      <button
        type="button"
        id="sb-perf-open"
        className="sb-status-card"
        data-state={connState}
        onClick={() => store.openPerfDossier('sb-perf-open')}
        title="Verbindung zum Daemon · Gilden-Puls · Leistung & Qualitätsstufen öffnen"
      >
        <div className="sb-status-left">
          <span className="sb-status-kicker">Verbindung</span>
          <span className="sb-status-val">
            <i className="sb-status-dot" aria-hidden="true" />
            {connectionLabel(connState)}
          </span>
        </div>
        <div className="sb-signal" aria-hidden="true">
          {[1, 2, 3, 4].map((idx) => (
            <span key={idx} className={idx <= barsActive ? 'on' : ''} />
          ))}
        </div>
      </button>
      {pendingDelete.dialog}
    </aside>
  )
}
