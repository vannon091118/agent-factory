import React, { useEffect, useMemo, useRef, useState } from 'react'
import { identity } from '/ui/characters.js'
import { shortTask } from '/ui/graph-geometry.js'
import { phaseOfJob } from '/ui/l4-phases.js'
import { Avatar } from './Avatar.jsx'
import { useStoreSelector } from './useStoreSelector.js'

const LIVE_STATES = new Set(['queued', 'running', 'waiting'])

const STARTER_PROMPTS = [
  'Status & offene Aufgaben im Projekt zusammenfassen',
  'Codebase auf Risiken prüfen und Review delegieren',
  'Nächsten Umsetzungsschritt planen und verteilen',
]

function timeLabel(iso) {
  const s = String(iso || '')
  return s.length >= 16 ? s.slice(11, 16) : 'jetzt'
}

export function OrchestratorChatPanel({ store }) {
  const {
    jobs,
    missions,
    events,
    recentEvents,
    sessions,
    selectedSessionId,
    optimisticChat,
    progression,
  } = useStoreSelector(store, store.selectors.orchestratorChat)

  const [draft, setDraft] = useState('')
  const [contextNote, setContextNote] = useState('')
  const [showContext, setShowContext] = useState(false)
  const [sending, setSending] = useState(false)
  const [approvals, setApprovals] = useState({ pending: [], grants: [], contracts: [] })
  const feedRef = useRef(null)

  const loadApprovals = async () => {
    if (!selectedSessionId) { setApprovals({ pending: [], grants: [], contracts: [] }); return }
    try {
      const query = '?sessionId=' + encodeURIComponent(selectedSessionId)
      const [perm, contract] = await Promise.all([
        store.api('/api/permissions' + query).catch(() => ({ pending: [], grants: [] })),
        store.api('/api/contract-requests' + query).catch(() => ({ requests: [] })),
      ])
      setApprovals({
        pending: perm.pending || [],
        grants: perm.grants || [],
        contracts: (contract.requests || []).filter((entry) => entry.status === 'pending'),
      })
    } catch {}
  }

  useEffect(() => {
    void loadApprovals()
    if (!selectedSessionId) return undefined
    const timer = setInterval(() => { void loadApprovals() }, 6000)
    return () => clearInterval(timer)
  }, [selectedSessionId])

  const decide = async (id, decision, scope = 'once') => {
    try {
      await store.api('/api/permissions/' + encodeURIComponent(id) + '/decision', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, scope }),
      })
      store.showToast(decision === 'allow' ? (scope === 'always' ? 'dauerhaft erlaubt' : 'einmal erlaubt') : 'abgelehnt')
      await loadApprovals()
    } catch (error) { store.showToast('Freigabe fehlgeschlagen: ' + error.message) }
  }

  const decideContract = async (id, decision) => {
    try {
      await store.api('/api/contract-requests/' + encodeURIComponent(id) + '/decision', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision }),
      })
      store.showToast(decision === 'allow' ? 'Arbeitsregel angepasst' : 'Anpassung abgelehnt')
      await store.refreshAll()
      await loadApprovals()
    } catch (error) { store.showToast('Entscheidung fehlgeschlagen: ' + error.message) }
  }

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || null
  const scopedJobs = useMemo(
    () => (selectedSessionId ? jobs.filter((j) => j.sessionId === selectedSessionId) : jobs),
    [jobs, selectedSessionId],
  )
  const orchJobs = useMemo(
    () => scopedJobs.filter((j) => j.role === 'orchestrator' && String(j.jobKind || 'work') !== 'skill_outjob').slice(0, 14).reverse(),
    [scopedJobs],
  )
  const standaloneJobs = useMemo(
    () => scopedJobs.filter((j) => j.role !== 'orchestrator' && !j.parentId && String(j.jobKind || 'work') !== 'skill_outjob').slice(0, 8).reverse(),
    [scopedJobs],
  )
  const liveOrch = useMemo(
    () => scopedJobs.find((j) => j.role === 'orchestrator' && String(j.jobKind || 'work') !== 'skill_outjob' && LIVE_STATES.has(j.state)) || null,
    [scopedJobs],
  )
  const currentMission = missions?.current && (!selectedSessionId || missions.current.sessionId === selectedSessionId)
    ? missions.current
    : null
  const presence = useMemo(() => {
    const byRole = new Map()
    for (const job of scopedJobs) {
      if (!LIVE_STATES.has(job.state) || String(job.jobKind || 'work') === 'skill_outjob') continue
      if (!byRole.has(job.role)) byRole.set(job.role, job)
    }
    return [...byRole.values()].slice(0, 6)
  }, [scopedJobs])

  const missionProgress = useMemo(() => {
    if (!currentMission) return { pct: 0, label: 'Bereit', goal: 'Direktkanal zu Kuro bereit — Auftrag oder Frage senden.' }
    const stages = currentMission.stages || []
    const done = stages.filter((s) => s.state === 'complete').length
    const running = stages.some((s) => s.state === 'running')
    const pct = stages.length
      ? Math.round(((done + (running ? 0.5 : 0)) / stages.length) * 100)
      : (currentMission.state === 'complete' ? 100 : 18)
    const label = currentMission.state === 'blocked'
      ? 'Blockiert'
      : currentMission.state === 'complete'
        ? 'Fertig'
        : 'Aktiv'
    return {
      pct: Math.max(0, Math.min(100, pct)),
      label,
      goal: String(currentMission.goal || '').replace(/\s+/g, ' ').trim() || 'Mission aktiv',
    }
  }, [currentMission])

  // Kinder pro Orchestrator-Job gruppieren, damit Delegationen direkt im Chat mit eigenem Avatar erscheinen
  const childrenByParent = useMemo(() => {
    const map = new Map()
    for (const j of jobs) {
      if (!j.parentId || String(j.jobKind || 'work') === 'skill_outjob') continue
      const arr = map.get(j.parentId) || []
      arr.push(j)
      map.set(j.parentId, arr)
    }
    return map
  }, [jobs])

  const outjobBySourceJob = useMemo(() => {
    const map = new Map()
    for (const j of jobs) {
      if (String(j.jobKind || 'work') !== 'skill_outjob' || !j.sourceJobId) continue
      if (!map.has(j.sourceJobId)) map.set(j.sourceJobId, j)
    }
    return map
  }, [jobs])

  const impulseByJob = useMemo(() => {
    const map = new Map()
    for (const imp of progression?.recentImpulses || []) {
      if (imp?.jobId && !map.has(imp.jobId)) map.set(imp.jobId, imp)
    }
    for (const ev of [...recentEvents, ...events]) {
      if (!String(ev?.type || '').startsWith('skill.')) continue
      if (ev.type === 'skill.activated' || ev.type === 'skill.outjob.start' || ev.type === 'skill.outjob.queued') continue
      const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
      if (p.jobId && p.summary && !map.has(p.jobId)) {
        map.set(p.jobId, { jobId: p.jobId, summary: p.summary, action: ev.type.replace('skill.', ''), skillName: p.skillName })
      }
    }
    return map
  }, [progression, recentEvents, events])

  const activatedByJob = useMemo(() => {
    const map = new Map()
    for (const j of jobs) {
      if (Array.isArray(j.activatedSkills) && j.activatedSkills.length) {
        map.set(j.id, j.activatedSkills)
      }
    }
    for (const ev of [...recentEvents, ...events]) {
      if (ev?.type !== 'skill.activated') continue
      const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
      if (!p.jobId || !p.skillName) continue
      const prev = map.get(p.jobId) || []
      if (!prev.some((x) => x.skillName === p.skillName)) {
        map.set(p.jobId, [...prev, p])
      }
    }
    return map
  }, [jobs, recentEvents, events])

  // Chronologische Nachrichtenliste aus echten Jobs, delegierten Fachagenten, Berichten und Benutzereingaben
  const messages = useMemo(() => {
    const items = []
    const seenUserKeys = new Set()

    for (const j of orchJobs) {
      const createdAt = j.createdAt || ''
      const taskText = String(j.task || '').trim()
      if (taskText) {
        seenUserKeys.add(taskText.toLowerCase())
        items.push({
          id: `u-${j.id}`,
          who: 'user',
          text: taskText,
          time: timeLabel(createdAt),
          sortKey: createdAt || j.id,
          jobId: j.id,
        })
      }

      const kids = childrenByParent.get(j.id) || []
      const isLive = LIVE_STATES.has(j.state)
      const summary = String(
        j.resultPreview ||
        j.contract?.summary ||
        j.error ||
        (isLive ? 'Koordiniert den Auftrag.' : 'Kein Ergebnisbericht.'),
      ).trim()
      const kuroLearn = !isLive ? impulseByJob.get(j.id) || null : null
      const kuroOutjob = outjobBySourceJob.get(j.id) || null
      const kuroActs = activatedByJob.get(j.id) || []

        items.push({
        id: `k-${j.id}`,
        who: 'kuro',
        role: 'orchestrator',
        authorName: 'Kuro',
        authorRole: 'Orchestrator',
        tag: phaseOfJob(j).label,
        text: summary,
        learningNote: kuroLearn?.summary || (kuroOutjob?.state === 'running' ? '⚒ Skill-Schmiede Outjob läuft…' : null),
        activatedSkills: kuroActs,
        state: j.state || 'queued',
        exit: j.exit,
        time: timeLabel(j.finishedAt || j.createdAt),
        sortKey: (j.finishedAt || createdAt || j.id) + '~1',
        jobId: j.id,
      })

      // Delegierte Worker als echte Zwischenstimmen im Team-Chat zeigen
      for (const child of kids.slice(0, 4)) {
        const chId = identity(child.role)
        // Die Aufgabe eines Kindes ist kein Ergebnis. Sie hier als "Antwort"
        // anzuzeigen spiegelte den Nutzertext zurueck und sah wie ein Echo aus.
        const childText = String(
          child.resultPreview ||
          child.contract?.summary ||
          child.error ||
          (LIVE_STATES.has(child.state) ? 'Noch kein Zwischenbericht.' : 'Ohne Ergebnisbericht.'),
        ).trim()
        const childLearn = child.state === 'complete' ? impulseByJob.get(child.id) || null : null
        const childOutjob = outjobBySourceJob.get(child.id) || null
        const childActs = activatedByJob.get(child.id) || []
        items.push({
          id: `c-${child.id}`,
          who: 'agent',
          role: child.role,
          authorName: chId.name,
          authorRole: chId.role,
          tag: phaseOfJob(child).label,
          text: childText,
          learningNote: childLearn?.summary || (childOutjob?.state === 'running' ? '⚒ Skill-Schmiede Outjob läuft…' : null),
          activatedSkills: childActs,
          state: child.state || 'queued',
          time: timeLabel(child.finishedAt || child.createdAt),
          sortKey: (child.finishedAt || child.createdAt || j.id) + '~2',
          jobId: child.id,
        })
      }
    }

    for (const sj of standaloneJobs) {
      const sId = identity(sj.role)
      const sLearn = sj.state === 'complete' ? impulseByJob.get(sj.id) || null : null
      const sOutjob = outjobBySourceJob.get(sj.id) || null
      const sActs = activatedByJob.get(sj.id) || []
      items.push({
        id: `s-${sj.id}`,
        who: 'agent',
        role: sj.role,
        authorName: sId.name,
        authorRole: sId.role,
        tag: phaseOfJob(sj).label,
        text: String(sj.resultPreview || sj.contract?.summary || sj.error || sj.task || 'Auftrag').trim(),
        learningNote: sLearn?.summary || (sOutjob?.state === 'running' ? '⚒ Skill-Schmiede Outjob läuft…' : null),
        activatedSkills: sActs,
        state: sj.state || 'queued',
        time: timeLabel(sj.finishedAt || sj.createdAt),
        sortKey: (sj.finishedAt || sj.createdAt || sj.id) + '~1',
        jobId: sj.id,
      })
    }

    // Direkte Nachfragen / User-Messages aus Trace-Events
    const allEv = [...recentEvents, ...events]
    const seenEvIds = new Set()
    for (const ev of allEv) {
      if (!ev || seenEvIds.has(ev.id)) continue
      seenEvIds.add(ev.id)
      const type = String(ev.type || '')
      const payload = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
      if (type === 'user.message' && (payload.body || payload.message || payload.text)) {
        const body = String(payload.body || payload.message || payload.text).trim()
        if (!body || seenUserKeys.has(body.toLowerCase())) continue
        seenUserKeys.add(body.toLowerCase())
        items.push({
          id: `ev-u-${ev.id}`,
          who: 'user',
          text: body,
          time: timeLabel(ev.t),
          sortKey: ev.t || String(ev.id),
          jobId: ev.jobId || payload.jobId || null,
        })
      }
    }

    // Aktuelle Zwischenberichte der laufenden Mission einweben
    const reports = currentMission?.reports || []
    for (const rep of reports.slice(-6)) {
      if (!rep?.body) continue
      items.push({
        id: `rep-${rep.id || rep.createdAt || rep.stage}`,
        who: 'kuro',
        role: 'orchestrator',
        authorName: 'Kuro',
        authorRole: 'Orchestrator',
        text: rep.body,
        tag: rep.stage ? `Stufe ${rep.stage}` : 'Bericht',
        state: 'running',
        time: timeLabel(rep.createdAt),
        sortKey: rep.createdAt || '',
      })
    }

    // Runtime XP-Strafen & Bonus-Dialoge einweben (inkl. technischem Fehlermuster innerhalb des Dialogs)
    const seenDialogueKeys = new Set()
    const pushXpDialogue = (d) => {
      if (!d || !d.dialogue) return
      const key = `${d.jobId || d.refId || ''}:${d.patternKey || ''}:${d.xpDelta || 0}`
      if (seenDialogueKeys.has(key)) return
      seenDialogueKeys.add(key)
      const isPenalty = Number(d.xpDelta || 0) < 0
      const targetId = identity(d.role || 'editor')
      const speakerRole = isPenalty ? 'orchestrator' : (d.role || 'orchestrator')
      const speakerId = identity(speakerRole)
      items.push({
        id: `xpd-${d.id || key}`,
        who: speakerRole === 'orchestrator' ? 'kuro' : 'agent',
        role: speakerRole,
        authorName: isPenalty ? 'Kuro' : targetId.name,
        authorRole: isPenalty ? `Rüge an ${targetId.name}` : speakerId.role,
        tag: isPenalty ? `${d.xpDelta} XP` : `+${d.xpDelta} Bonus-XP`,
        text: d.dialogue,
        xpKind: isPenalty ? 'penalty' : 'bonus',
        xpTech: `${d.patternLabel || d.patternKey || 'Muster'}${d.streak ? ` · Serie ×${d.streak}` : ''}`,
        time: timeLabel(d.createdAt),
        sortKey: (d.createdAt || 'zzzz') + '~3',
        jobId: d.jobId || d.refId || null,
      })
    }

    for (const d of progression?.recentDialogues || []) {
      pushXpDialogue(d)
    }
    for (const ev of [...recentEvents, ...events]) {
      const t = String(ev?.type || '')
      if (t === 'progression.xp_penalty' || t === 'progression.xp_bonus') {
        const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
        pushXpDialogue({
          id: `ev-${ev.id}`,
          role: p.role,
          xpDelta: p.xpDelta,
          dialogue: p.dialogue || p.summary,
          patternKey: p.patternKey,
          patternLabel: p.patternLabel,
          streak: p.streak,
          jobId: p.jobId || ev.jobId,
          createdAt: ev.t,
        })
      } else if (t === 'skill.escalated' || t === 'skill.forgotten') {
        const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : ev
        const targetId = identity(p.role || 'editor')
        const isForgotten = t === 'skill.forgotten'
        items.push({
          id: `ske-${ev.id}`,
          who: isForgotten ? 'kuro' : 'agent',
          role: isForgotten ? 'orchestrator' : (p.role || 'editor'),
          authorName: isForgotten ? 'Kuro' : targetId.name,
          authorRole: isForgotten ? `Skill-Prüfung · ${targetId.name}` : targetId.role,
          tag: isForgotten ? 'Skill vergessen' : 'Skill-Eskalation',
          text: p.summary || `${targetId.name}: ${p.skillName || 'Skill'}`,
          xpKind: isForgotten ? 'penalty' : 'bonus',
          time: timeLabel(ev.t),
          sortKey: (ev.t || 'zzzz') + '~4',
          jobId: p.jobId || ev.jobId || null,
        })
      }
    }

    // Optimistische Benutzernachrichten und direkte Kuro-Antworten. Die
    // Antwort ist kein Job und wird deshalb nicht aus der Jobliste erfunden.
    for (const opt of optimisticChat) {
      if (!opt?.body) continue
      if (opt.who === 'kuro') {
        items.push({
          id: opt.id,
          who: 'kuro',
          role: 'orchestrator',
          authorName: 'Kuro',
          authorRole: 'Orchestrator',
          tag: 'Direkt',
          text: opt.body,
          state: 'complete',
          time: timeLabel(opt.createdAt),
          sortKey: opt.createdAt || 'zzzz',
        })
        continue
      }
      if (opt.status === 'sent' && seenUserKeys.has(opt.body.toLowerCase())) continue
      items.push({
        id: opt.id,
        who: 'user',
        text: opt.body,
        time: timeLabel(opt.createdAt),
        sortKey: opt.createdAt || 'zzzz',
        pending: opt.status === 'sending',
        error: opt.error || null,
      })
    }

    return items.sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)))
  }, [orchJobs, standaloneJobs, childrenByParent, outjobBySourceJob, activatedByJob, recentEvents, events, currentMission, optimisticChat, impulseByJob, progression])

  useEffect(() => {
    const el = feedRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, liveOrch?.state])

  const submitMessage = async (textToSend) => {
    const clean = String(textToSend || '').trim()
    if (!clean || sending) return
    const payload = contextNote.trim() ? `${clean}\n\nKontext: ${contextNote.trim()}` : clean
    setSending(true)
    setDraft('')
    setContextNote('')
    setShowContext(false)
    try {
      await store.sendOrchestratorChat(payload)
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await submitMessage(draft)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void submitMessage(draft)
    }
  }

  const handleCancel = async () => {
    if (!liveOrch) return
    if (!globalThis.confirm?.('Laufenden Orchestrator abbrechen?')) return
    try {
      await store.cancelMissionJob(liveOrch.id)
    } catch (error) {
      store.showToast('Fehler: ' + error.message)
    }
  }

  return (
    <section className="panel orch-chat" id="p-orch-chat" aria-label="Direkt-Chat mit dem Orchestrator">
      <div className="orch-mission-pin">
        <div className="orch-pin-top">
          <span className="orch-pin-star" aria-hidden="true">★</span>
          <h2 className="orch-pin-title">
            {currentMission
              ? `Mission: ${shortTask(currentMission.scope || currentMission.goal, 80)}`
              : 'Orchestrator · Kuro'}
          </h2>
          <span
            className={'orch-pin-badge' + (currentMission?.state === 'blocked' ? ' is-bad' : liveOrch ? ' is-live' : '')}
            id="orch-chat-status"
          >
            {liveOrch
              ? `Aktiv · ${selectedSession ? shortTask(selectedSession.name, 14) : 'läuft'}`
              : missionProgress.label}
          </span>
          {liveOrch ? (
            <button className="ghost orch-stop-btn" type="button" onClick={handleCancel}>Stopp</button>
          ) : null}
        </div>
        <div className="orch-pin-goal" title={missionProgress.goal}>
          Ziel: {shortTask(missionProgress.goal, 170)}
        </div>
        <div className="orch-presence" aria-label="Anwesende Agenten">
          {presence.length ? presence.map((job) => {
            const person = identity(job.role)
            return (
              <span className="orch-presence-chip" key={job.id} title={`${person.name} · ${job.task || job.role}`}>
                <Avatar role={job.role} size={20} />
                <b>{person.name}</b>
                <em>{phaseOfJob(job).label}</em>
              </span>
            )
          }) : <span className="orch-presence-empty">Büro still · Kuro wartet auf den nächsten Auftrag</span>}
        </div>
        <div className="orch-pin-track" aria-label={`Fortschritt ${missionProgress.pct}%`}>
          <i style={{ width: `${Math.max(currentMission ? 10 : 0, missionProgress.pct)}%` }} />
        </div>
      </div>

      <div className="orch-feed" ref={feedRef} id="orch-feed">
        {!messages.length ? (
          <div className="orch-welcome">
            <p className="orch-welcome-lead">
              Direktkanal zu <strong>Kuro</strong>. Eine Frage wird direkt beantwortet, ein kleiner Auftrag geht als einzelner Job raus, und nur echter Strukturbedarf startet eine Mission. Kuro sagt dir, was er daraus macht.
            </p>
            <div className="orch-starters">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="ghost orch-starter"
                  onClick={() => setDraft(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`orch-row is-${msg.who}${msg.xpKind ? ` is-xp-dialogue is-${msg.xpKind}` : ''}`}>
              <div className="orch-row-avatar">
                {msg.who === 'user' ? (
                  <span className="orch-user-av" aria-hidden="true">Du</span>
                ) : (
                  <Avatar role={msg.role || 'orchestrator'} size={34} />
                )}
              </div>
              <div className="orch-row-main">
                <div className="orch-msg-head">
                  <span className="orch-msg-author">
                    {msg.who === 'user' ? 'Du' : msg.authorName}
                  </span>
                  {msg.authorRole ? <span className="orch-msg-subrole">· {msg.authorRole}</span> : null}
                  {msg.tag ? <span className="orch-msg-tag">{msg.tag}</span> : null}
                  <span className="orch-msg-time">{msg.time}</span>
                </div>
                <div className={`orch-bubble is-${msg.who}${msg.xpKind ? ` is-xp-${msg.xpKind}` : ''}`}>
                  <div className="orch-msg-body">{msg.text}</div>
                  {msg.xpTech ? (
                    <div className="orch-xp-callout">
                      <span className="orch-xp-tech">{msg.xpTech}</span>
                    </div>
                  ) : null}
                  {Array.isArray(msg.activatedSkills) && msg.activatedSkills.length ? (
                    <div
                      className="orch-skill-activated"
                      style={{ '--fx-c1': msg.activatedSkills[0]?.animationSpec?.primaryColor || '#38bdf8' }}
                    >
                      ⚡ Fähigkeit aktiviert: {msg.activatedSkills.map((a) => `${a.skillName} (Lv.${a.level || 1})`).join(' · ')}
                    </div>
                  ) : null}
                  {msg.learningNote ? (
                    <div className="orch-skill-outcome">✦ {msg.learningNote}</div>
                  ) : null}
                  {msg.error ? <div className="orch-msg-err">{msg.error}</div> : null}
                  {msg.jobId && msg.who !== 'user' ? (
                    <button
                      type="button"
                      className="orch-dossier-link"
                      onClick={() => store.openJobDossier(msg.jobId, 'orch-chat-input').catch(() => {})}
                    >
                      Akte öffnen · {msg.jobId.slice(-6)}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ))
        )}

        {liveOrch ? (
          <div className="orch-typing" aria-live="polite">
            <span className="orch-typing-dot" />
            <span>Kuro arbeitet aktiv — Antworten erscheinen live</span>
          </div>
        ) : null}
      </div>

      <form className="orch-compose" id="orch-chat-form" onSubmit={handleSubmit}>
        {approvals.pending.length || approvals.contracts.length ? (
          <div className="orch-approvals">
            {approvals.pending.map((entry) => (
              <div key={entry.id} className="orch-approval">
                <div className="orch-approval-head">
                  <b>Zugriff nötig</b>
                  <span>{entry.workspace || '/project'} · {entry.commandKey}</span>
                </div>
                <p>{entry.reason || 'Ich brauche diesen Befehl, um den nächsten Schritt auszuführen.'}</p>
                <details><summary>Befehl anzeigen</summary><code>{entry.command}</code></details>
                <div className="orch-approval-actions">
                  <button type="button" className="primary" onClick={() => decide(entry.id, 'allow', 'once')}>Einmal erlauben</button>
                  <button type="button" onClick={() => decide(entry.id, 'allow', 'always')}>Dauerhaft für {entry.commandKey}</button>
                  <button type="button" className="danger" onClick={() => decide(entry.id, 'deny')}>Ablehnen</button>
                </div>
              </div>
            ))}
            {approvals.contracts.map((entry) => (
              <div key={entry.id} className="orch-approval is-contract">
                <div className="orch-approval-head"><b>Arbeitsregel anpassen?</b><span>{entry.impact?.workShape || 'Mission'}</span></div>
                <p>{entry.reason}</p>
                <div className="orch-approval-actions">
                  <button type="button" className="primary" onClick={() => decideContract(entry.id, 'allow')}>Anpassung erlauben</button>
                  <button type="button" className="danger" onClick={() => decideContract(entry.id, 'deny')}>Ablehnen</button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {showContext ? (
          <input
            type="text"
            className="orch-context-input"
            placeholder="Optionaler Kontext / Datei-Hinweis …"
            value={contextNote}
            onChange={(e) => setContextNote(e.target.value)}
          />
        ) : null}
        <textarea
          id="orch-chat-input"
          rows={2}
          maxLength={4000}
          placeholder={liveOrch
            ? 'Direkt an Kuro senden (Scope anpassen, nachfragen) …'
            : 'Nachricht oder Auftrag …'}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={selectedSession?.state !== undefined && selectedSession.state !== 'active'}
        />
        <div className="orch-compose-bar">
          <button
            type="button"
            className={'orch-ctx-btn' + (showContext ? ' on' : '')}
            onClick={() => setShowContext((v) => !v)}
          >
            Kontext {showContext ? '▴' : '▾'}
          </button>
          <span className="orch-compose-hint">
            {liveOrch ? 'Sendet direkt in die laufende Mission' : 'Enter startet · Shift+Enter Umbruch'}
          </span>
          <button
            className="primary orch-send-btn"
            type="submit"
            id="orch-chat-send"
            disabled={sending || !draft.trim()}
            aria-label={liveOrch ? 'Senden' : 'Starten'}
            title={liveOrch ? 'Nachricht senden' : 'Auftrag starten'}
          >
            <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M15.8 2.2 7.6 10.4M15.8 2.2l-4.6 13.6-3.6-5.4L2.2 6.8l13.6-4.6Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </form>
    </section>
  )
}
