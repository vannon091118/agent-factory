// Session-/Chat-Darstellung: Auswahl, Anlage, Workspace-Bindung und die
// Chat-Liste. Der Session-Cache liegt hier, weil nur diese Ansicht ihn
// schreibt; app.js reicht die Liste ueber setSessions() herein.
import { $, esc, toast, api, showError } from '/ui/core.js'
import { fmtTime } from '/ui/format.js'
import { sessionTurnState } from '/ui/domain.js'

let sessionCache = []
let sessionTouched = false
let initialSessionPicked = false

export function setSessions(list) { sessionCache = Array.isArray(list) ? list : [] }
export function getSessions() { return sessionCache }

export function createChats({ statusCache, refresh, openJob }) {
  function syncProjects(sessions) {
    const list = $('project-list')
    if (!list) return
    const values = [...new Set(sessions.map((s) => String(s.project || '').trim()).filter(Boolean))]
    const signature = values.join('|')
    if (list.dataset.signature !== signature) {
      list.dataset.signature = signature
      list.innerHTML = values.map((value) => '<option value="' + esc(value) + '"></option>').join('')
    }
    const input = $('project')
    if (input && !input.value && values.length) input.value = values[0]
  }

  function syncWorkspaces(workspaces) {
    const sel = $('workspace-select')
    if (!sel) return
    const usable = workspaces.filter((item) => item.available)
    const options = workspaces.length
      ? [{ id: '', label: '— Standard /project —' }, ...workspaces.map((item) => ({
          id: item.id,
          label: `${item.label}${item.readOnly ? ' · read-only' : ' · schreibbar'}${item.available ? '' : ' · nicht verfügbar'}`,
          disabled: !item.available,
        }))]
      : [{ id: '', label: 'kein zusätzlicher Workspace konfiguriert', disabled: true }]
    const signature = options.map((o) => `${o.id}|${o.label}|${o.disabled ? 1 : 0}`).join('~')
    if (sel.dataset.signature !== signature) {
      sel.dataset.signature = signature
      const current = sel.value
      sel.innerHTML = options.map((o) => '<option value="' + esc(o.id) + '"' + (o.disabled ? ' disabled' : '') + '>' + esc(o.label) + '</option>').join('')
      if (options.some((o) => o.id === current && !o.disabled)) sel.value = current
      else sel.value = ''
    }
    sel.dataset.noWorkspace = usable.length ? '0' : '1'
    sel.title = usable.length
      ? 'Workspace für neue Sessions; read-only oder explizit schreibbar je Eintrag. Bestehende Sessions behalten ihre Bindung.'
      : 'Kein zusätzlicher Workspace konfiguriert; neue Sessions laufen gegen /project.'
  }

  function syncWorkspaceForSession(sessions = sessionCache) {
    const sessionId = $('session').value
    const session = sessions.find((item) => item.id === sessionId)
    const sel = $('workspace-select')
    if (!sel) return
    if (session) {
      // Eine bestehende Session ist bereits gebunden. Die Auswahl darf nicht
      // suggerieren, dass ein Wechsel den laufenden Vertrag umbiegt.
      sel.value = session.workspace || ''
      sel.disabled = true
      sel.title = session.workspace
        ? `Session ist an Workspace ${session.workspace} gebunden.`
        : 'Session hat keinen zusätzlichen Workspace; Bindung bleibt /project.'
    } else {
      sel.disabled = false
      sel.title = sel.dataset.noWorkspace === '1'
        ? 'Kein zusätzlicher read-only Workspace konfiguriert; neue Sessions laufen gegen /project.'
        : 'Read-only Workspace für neue Sessions; bestehende Sessions behalten ihre Bindung.'
    }
  }

  function syncSessions(sessions) {
    const sel = $('session')
    const current = sel.value
    const options = [{ id: '', label: 'ohne Session' }, ...sessions.map((s) => ({
      id: s.id,
      label: `${s.name}${s.project ? ' · ' + s.project : ''}${s.workspace ? ' · ' + s.workspace : ''} (${s.bytes}/${s.budgetBytes} B)${['archived', 'closed'].includes(s.state) ? ' · archiviert' : ''}`,
    }))]
    const signature = options.map((o) => o.id + o.label).join('|')
    if (sel.dataset.signature !== signature) {
      sel.dataset.signature = signature
      sel.innerHTML = options.map((o) => '<option value="' + esc(o.id) + '">' + esc(o.label) + '</option>').join('')
      if (options.some((o) => o.id === current)) sel.value = current
    }
    // Chat-Einstieg: ohne explizite Auswahl die letzte aktive Session oeffnen,
    // damit ein Turn nicht in einer neuen Wegwerf-Session landet.
    if (!sessionTouched && !initialSessionPicked && !sel.value && sessions.length) {
      const active = sessions.find((s) => s.state === 'active')
      if (active) sel.value = active.id
      initialSessionPicked = true
    }
  }

  function selectSession(id) {
    const sel = $('session')
    if (sel.value !== id) sel.value = id
    sessionTouched = true
    syncWorkspaceForSession()
    renderChats()
  }

  async function ensureSession({ task = '' } = {}) {
    const current = $('session').value
    if (current) {
      const selected = sessionCache.find((s) => s.id === current)
      if (['archived', 'closed'].includes(selected?.state)) throw new Error('Session ist archiviert')
      return current
    }
    const cleaned = String(task || '').replace(/\s+/g, ' ').trim()
    const name = cleaned.slice(0, 60) || `Chat ${new Date().toLocaleTimeString('de-DE')}`
    const created = await api('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, project: $('project').value.trim(), workspace: $('workspace-select').value || '' }),
    })
    await refresh()
    selectSession(created.id)
    toast('Session angelegt · ' + created.name)
    return created.id
  }

  function renderChats(sessions = sessionCache) {
    const box = $('chats')
    if (!box) return
    const selected = $('session').value
    const turnsOf = (id) => (statusCache.jobs || []).filter((job) => job.sessionId === id).slice(0, 4)
    const signature = JSON.stringify([
      selected,
      sessions.map((s) => [s.id, s.name, s.project, s.state, s.jobs, s.bytes, s.budgetBytes, s.updatedAt,
        turnsOf(s.id).map((j) => [j.id, sessionTurnState(j), j.exit, j.task])]),
    ])
    if (box.dataset.signature === signature) return
    box.dataset.signature = signature
    $('chat-count').textContent = sessions.length + ' · ' + sessions.filter((s) => s.state === 'active').length + ' aktiv'
    if (!sessions.length) {
      box.innerHTML = '<div class="chat-empty">Noch keine Session. Unten eine anlegen oder einfach einen Auftrag senden — die Session entsteht automatisch.</div>'
      return
    }
    box.innerHTML = sessions.map((s) => {
      const turns = turnsOf(s.id)
      const hidden = Math.max(0, Number(s.jobs || 0) - turns.length)
      return '<div class="chat' + (s.id === selected ? ' on' : '') + '" data-session="' + esc(s.id) + '" role="button" tabindex="0">' +
        '<div class="chat-top"><span class="chat-name">' + esc(s.name) + '</span><span class="chat-meta">' + esc(['archived', 'closed'].includes(s.state) ? 'archiviert' : 'aktiv') + '</span></div>' +
        '<div class="chat-meta">' + esc(s.project || 'ohne Projekt') + ' · ' + Number(s.jobs || 0) + ' Turns · ' + fmtTime(s.updatedAt) + '</div>' +
        (turns.length
          ? '<div class="chat-turns">' + turns.map((job) => '<div class="chat-turn" data-turn="' + esc(job.id) + '" role="button" tabindex="0">' +
              '<span class="role">' + esc(job.role) + '</span>' +
              '<span class="task">' + esc(String(job.task || '').replace(/\s+/g, ' ').slice(0, 64) || '—') + '</span>' +
              '<span class="state">' + esc(sessionTurnState(job) + (job.exit === null || job.exit === undefined ? '' : ' ' + job.exit)) + '</span></div>').join('') + '</div>'
          : '') +
        (hidden ? '<div class="chat-meta">+' + hidden + ' ältere Turns</div>' : '') +
        '</div>'
    }).join('')
  }

  // Die Listener gehoeren zu dieser Ansicht; sie werden von app.js in derselben
  // Reihenfolge verdrahtet wie vorher beim Import.
  function wire() {
    $('chats').addEventListener('click', (e) => {
      const turn = e.target.closest('[data-turn]')
      if (turn) { e.stopPropagation(); openJob(turn.dataset.turn); return }
      const card = e.target.closest('[data-session]')
      if (card) selectSession(card.dataset.session)
    })

    $('chats').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      const turn = e.target.closest('[data-turn]')
      if (turn) { e.preventDefault(); openJob(turn.dataset.turn); return }
      const card = e.target.closest('[data-session]')
      if (card) { e.preventDefault(); selectSession(card.dataset.session) }
    })

    $('chat-new').addEventListener('submit', async (e) => {
      e.preventDefault()
      const name = $('chat-name').value.trim()
      if (!name) { $('chat-name').focus(); return }
      try {
        const created = await api('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, project: $('project').value.trim(), workspace: $('workspace-select').value || '' }),
        })
        $('chat-name').value = ''
        await refresh()
        selectSession(created.id)
        toast('Session angelegt · ' + created.name)
      } catch (error) { showError(error, 'Session') }
    })

    $('session').addEventListener('change', () => {
      sessionTouched = true
      syncWorkspaceForSession()
      renderChats()
    })

    $('new-session').addEventListener('click', () => {
      $('chat-name').focus()
      $('chat-name').scrollIntoView({ block: 'nearest' })
    })
  }

  return {
    wire, renderChats, syncProjects, syncWorkspaces, syncWorkspaceForSession,
    syncSessions, selectSession, ensureSession,
  }
}
