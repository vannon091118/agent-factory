// Composer und Steuerkanal: Job einreihen, Mission starten, Schwarm starten,
// Forum schreiben, laufenden Orchestrator steuern oder abbrechen. Alle Handler
// haengen an denselben DOM-IDs wie zuvor; geteilter Zustand kommt herein.
import { $, esc, toast, api, showError } from '/ui/core.js'

export function createJobForm({ refresh, ensureSession, getSessions, isOrchestratorEntry }) {
  function syncRoles(roles) {
    const sel = $('role')
    // Default B: Der Nutzer waehlt nur den Orchestrator. Alle anderen Rollen
    // entstehen als Kinder-Jobs aus seiner Delegation, nicht aus der UI.
    const selectable = isOrchestratorEntry() && roles.includes('orchestrator') ? ['orchestrator'] : roles
    const current = sel.value
    const same = sel.options.length === selectable.length && selectable.every((r, i) => sel.options[i]?.value === r)
    if (!same) {
      sel.innerHTML = selectable.map((r) => '<option>' + esc(r) + '</option>').join('')
      if (selectable.includes(current)) sel.value = current
      else if (selectable.includes('orchestrator')) sel.value = 'orchestrator'
    }
    const swarm = $('swarm')
    // Der Schwarm-Knopf bleibt sichtbar: Unter Default B ist der Orchestrator
    // die gewaehlte Rolle und wird als persistenter Wurzel-Run gestartet; im
    // externen Modus kann die Auswahl auch einen flachen Batch starten.
    if (swarm) swarm.hidden = false
    const hierarchy = $('hierarchy')
    if (hierarchy) hierarchy.textContent = isOrchestratorEntry() ? 'orchestrator' : 'mission'
  }

  function hideAnswer() {
    const box = $('intake-answer')
    if (!box) return
    box.hidden = true
    box.textContent = ''
  }

  // Die Direktantwort ist eine Antwort, kein Job. Sie steht ueber dem Composer,
  // damit der naechste Turn nicht durch eine Job-Karte ersetzt wird.
  function showAnswer(result) {
    const box = $('intake-answer')
    if (!box) return
    box.hidden = false
    box.dataset.lane = 'chat'
    box.innerHTML = '<div class="ia-head"><b>direkt</b><span class="meta">'
      + esc(result.model || '') + ' · ' + Number(result.ms || 0) + ' ms · keine Mission</span></div>'
    const pre = document.createElement('pre')
    pre.textContent = String(result.reply || '')
    box.appendChild(pre)
  }

  function selectedSwarmRole() {
    // Vor dem ersten /api/roles-Refresh kann das Select leer sein. Unter Default B
    // ist der Orchestrator der sichere Wurzelpfad; im externen Modus bleibt die
    // leere Rolle ein flacher Batch.
    return $('role').value || (isOrchestratorEntry() ? 'orchestrator' : '')
  }

  function wire() {
    // Eine Payload fuer Badge und Submit. Zwei Payloads waren zwei
    // Wahrheiten: der Badge sah die Default-Rolle, der Submit nicht.
    const intakePayload = (task) => {
      const role = $('role').value
      const mode = role && role !== 'orchestrator' ? 'quick' : ''
      return {
        task,
        context: $('context').value,
        workspace: $('workspace-select').value || '',
        role: mode ? role : '',
        mode,
      }
    }

    // Lane-Vorschau: dieselbe Klassifikation wie der Submit, nur ohne Folgen.
    // Der Badge ist eine Anzeige, keine zweite Wahrheit — der Server entscheidet.
    let laneTimer = null
    let laneSeq = 0
    const previewLane = () => {
      const badge = $('lane-badge')
      const task = $('task').value.trim()
      if (!badge) return
      if (!task) {
        // Auch das Leeren ist eine Entscheidung: eine noch laufende Vorschau
        // darf danach keine alte Lane malen.
        laneSeq += 1
        badge.dataset.lane = 'auto'
        badge.textContent = 'auto'
        badge.title = 'Die Line wird beim Tippen bestimmt'
        return
      }
      const seq = ++laneSeq
      clearTimeout(laneTimer)
      laneTimer = setTimeout(async () => {
        try {
          const data = await api('/api/intake/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(intakePayload(task)),
          })
          if (seq !== laneSeq) return
          badge.dataset.lane = data.lane
          badge.textContent = data.lane === 'chat' ? 'direkt' : data.lane === 'quick' ? 'schnell' : 'mission'
          badge.title = data.reason || ''
        } catch {
          // Die Vorschau ist Zierde. Der Submit entscheidet ohnehin.
        }
      }, 180)
    }
    $('task').addEventListener('input', previewLane)
    $('role').addEventListener('change', previewLane)

    $('jobform').addEventListener('submit', async (e) => {
      e.preventDefault()
      try {
        const task = $('task').value.trim()
        if (!task) { toast('Auftrag fehlt'); $('task').focus(); return }
        // Erst die Lane, dann die Akte: eine Direktantwort braucht keine
        // Session, und ein Chat darf keine leere Session in der Liste
        // hinterlassen. Job und Mission bekommen ihre Akte wie bisher.
        let sessionId = null
        try {
          const preview = await api('/api/intake/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(intakePayload(task)),
          })
          if (preview.lane !== 'chat') sessionId = await ensureSession({ task })
        } catch (error) {
          showError(error, 'Session')
          return
        }
        // Ein Eingang, drei Lines: der Server entscheidet (und sagt warum).
        // Eine explizit gewaehlte Rolle bleibt ein einzelner Job; der
        // Orchestrator startet weiter die Mission.
        const created = await api('/api/intake', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...intakePayload(task), sessionId }),
        })
        $('task').value = ''
        $('context').value = ''
        if (created.lane === 'chat') {
          showAnswer(created)
          $('task').dispatchEvent(new Event('input'))
        } else {
          hideAnswer()
          toast((created.lane === 'mission' ? 'Mission gestartet · ' : 'Job eingereiht · ') + String(created.job?.id || '').slice(-10))
          refresh()
        }
      } catch (error) { showError(error) }
    })

    $('boardform').addEventListener('submit', async (e) => {
      e.preventDefault()
      try {
        await api('/api/board', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            author: 'main',
            body: $('body').value,
            mentions: $('mentions').value.split(',').map((s) => s.trim()).filter(Boolean),
          }),
        })
        $('body').value = ''
        $('mentions').value = ''
        toast('ins Forum geschrieben')
        refresh()
      } catch (error) { showError(error) }
    })

    // Steuerkanal aus dem Leitstand in den laufenden Manager. Die Ziel-Job-ID setzt
    // renderMission() auf das Panel; ohne aktiven Orchestrator bleiben die Knoepfe
    // aus, statt ins Leere zu schreiben.
    $('mission-control').addEventListener('submit', async (e) => {
      e.preventDefault()
      const jobId = $('p-mission')?.dataset?.job
      const input = $('mission-message')
      const body = input.value.trim()
      if (!jobId) { toast('Kein aktiver Orchestrator'); return }
      if (!body) { input.focus(); return }
      try {
        const sent = await api('/api/jobs/' + encodeURIComponent(jobId) + '/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body }),
        })
        input.value = ''
        toast(sent.woken ? 'zugestellt · Manager geweckt' : 'zugestellt · wird beim Aufwachen gelesen')
        refresh()
      } catch (error) { showError(error) }
    })

    $('mission-cancel').addEventListener('click', async () => {
      const jobId = $('p-mission')?.dataset?.job
      if (!jobId) { toast('Kein aktiver Orchestrator'); return }
      if (!confirm('Laufenden Orchestrator abbrechen? Die Kind-Jobs bleiben sichtbar.')) return
      try {
        await api('/api/jobs/' + encodeURIComponent(jobId) + '/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: 'Abbruch im Leitstand' }),
        })
        toast('abgebrochen')
        refresh()
      } catch (error) { showError(error) }
    })

    $('swarm').addEventListener('click', async () => {
      const goal = $('task').value.trim()
      if (!goal) { toast('Ziel in das Auftragsfeld schreiben'); $('task').focus(); return }
      let sessionId
      try {
        sessionId = await ensureSession({ task: goal })
      } catch (error) {
        showError(error, 'Session')
        return
      }
      const selected = getSessions().find((s) => s.id === sessionId)
      if (['archived', 'closed'].includes(selected?.state)) { toast('Session ist archiviert'); return }
      try {
        const role = selectedSwarmRole()
        const started = await api('/api/sessions/' + encodeURIComponent(sessionId) + '/swarm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goal, role }),
        })
        $('task').value = ''
        toast((started.policy?.orchestrator ? 'Orchestrator-Run gestartet · ' : 'Schwarm gestartet · ') + started.jobs.length + ' Jobs')
        refresh()
      } catch (error) { showError(error) }
    })

    $('close-session').addEventListener('click', async () => {
      const sessionId = $('session').value
      if (!sessionId) { toast('Keine Session ausgewählt'); return }
      if (!confirm('Session archivieren? Sie bleibt 30 Tage wiederherstellbar; die Notizen bleiben erhalten.')) return
      try {
        await api('/api/sessions/' + encodeURIComponent(sessionId) + '/close', { method: 'POST' })
        toast('Session archiviert')
        refresh()
      } catch (error) { showError(error) }
    })

    $('hierarchy').addEventListener('click', async () => {
      const goal = $('task').value.trim()
      if (!goal) { toast('Projektauftrag in das Auftragsfeld schreiben'); $('task').focus(); return }
      let sessionId
      try {
        sessionId = await ensureSession({ task: goal })
      } catch (error) {
        showError(error, 'Session')
        return
      }
      const selected = getSessions().find((s) => s.id === sessionId)
      if (['archived', 'closed'].includes(selected?.state)) { toast('Session ist archiviert'); return }
      try {
        const started = await api('/api/missions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goal, sessionId }),
        })
        $('task').value = ''
        toast('Mission gestartet · ' + started.job.id)
        refresh()
      } catch (error) { showError(error) }
    })
  }

  return { syncRoles, selectedSwarmRole, wire }
}
