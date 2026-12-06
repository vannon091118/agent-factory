// Composer und Steuerkanal: Job einreihen, Mission starten, Schwarm starten,
// Forum schreiben, laufenden Orchestrator steuern oder abbrechen. Alle Handler
// haengen an denselben DOM-IDs wie zuvor; geteilter Zustand kommt herein.
import { $, esc, toast, api } from '/ui/core.js'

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

  function selectedSwarmRole() {
    // Vor dem ersten /api/roles-Refresh kann das Select leer sein. Unter Default B
    // ist der Orchestrator der sichere Wurzelpfad; im externen Modus bleibt die
    // leere Rolle ein flacher Batch.
    return $('role').value || (isOrchestratorEntry() ? 'orchestrator' : '')
  }

  function wire() {
    $('jobform').addEventListener('submit', async (e) => {
      e.preventDefault()
      try {
        const role = $('role').value
        const workspace = $('workspace').value || ''
        const task = $('task').value.trim()
        if (!task) { toast('Auftrag fehlt'); $('task').focus(); return }
        // Jeder Turn gehoert zu einer Session. Fehlt die Auswahl, entsteht sie aus
        // dem Auftrag — kein Pflichtdialog, kein "erst Session anlegen".
        let sessionId
        try {
          sessionId = await ensureSession({ task })
        } catch (error) {
          toast(error.message)
          return
        }
        // Default B: Der Composer ist kein Job-Dispenser. Mit Session startet der
        // Orchestrator eine Mission; im externen Modus geht ein direkter Job raus.
        const mission = role === 'orchestrator' && isOrchestratorEntry()
        const created = mission
          ? await api('/api/missions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ goal: [task, $('context').value].filter(Boolean).join('\n\n'), sessionId }),
            })
          : await api('/api/jobs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ role, task, context: $('context').value, sessionId, workspace }),
            })
        $('task').value = ''
        $('context').value = ''
        toast((mission ? 'Mission gestartet · ' : 'eingereiht · ') + (mission ? created.job.id.slice(-10) : created.id.slice(-10)))
        refresh()
      } catch (error) { toast('Fehler: ' + error.message) }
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
      } catch (error) { toast('Fehler: ' + error.message) }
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
      } catch (error) { toast('Fehler: ' + error.message) }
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
      } catch (error) { toast('Fehler: ' + error.message) }
    })

    $('swarm').addEventListener('click', async () => {
      const goal = $('task').value.trim()
      if (!goal) { toast('Ziel in das Auftragsfeld schreiben'); $('task').focus(); return }
      let sessionId
      try {
        sessionId = await ensureSession({ task: goal })
      } catch (error) {
        toast(error.message)
        return
      }
      const selected = getSessions().find((s) => s.id === sessionId)
      if (selected?.state === 'closed') { toast('Session ist geschlossen'); return }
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
      } catch (error) { toast('Fehler: ' + error.message) }
    })

    $('close-session').addEventListener('click', async () => {
      const sessionId = $('session').value
      if (!sessionId) { toast('Keine Session ausgewaehlt'); return }
      if (!confirm('Session schliessen? Die Notizen bleiben erhalten.')) return
      try {
        await api('/api/sessions/' + encodeURIComponent(sessionId) + '/close', { method: 'POST' })
        toast('Session geschlossen')
        refresh()
      } catch (error) { toast('Fehler: ' + error.message) }
    })

    $('hierarchy').addEventListener('click', async () => {
      const goal = $('task').value.trim()
      if (!goal) { toast('Projektauftrag in das Auftragsfeld schreiben'); $('task').focus(); return }
      let sessionId
      try {
        sessionId = await ensureSession({ task: goal })
      } catch (error) {
        toast(error.message)
        return
      }
      const selected = getSessions().find((s) => s.id === sessionId)
      if (selected?.state === 'closed') { toast('Session ist geschlossen'); return }
      try {
        const started = await api('/api/missions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ goal, sessionId }),
        })
        $('task').value = ''
        toast('Mission gestartet · ' + started.job.id)
        refresh()
      } catch (error) { toast('Fehler: ' + error.message) }
    })
  }

  return { syncRoles, selectedSwarmRole, wire }
}
