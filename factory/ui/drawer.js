// Drawer-Ansichten: Akte eines Jobs, Akte eines Agenten, Thread und das
// Schliessen. Der geteilte Zustand (view, statusCache) kommt als Objekt herein;
// dieses Modul importiert app.js nicht und haelt keinen eigenen Zustand.
import { $, esc, toast, api, showError } from '/ui/core.js'
import { avatar, fmtNum, fmtTime } from '/ui/format.js'
import { nameFor } from '/ui/cast.js'
import { normalizeAnimSpec, renderProgressionAkteMarkup } from '/ui/progression.js'

// Eine Akte, die den Fehler nennt, aber nicht den naechsten Schritt, ist eine
// Diagnose ohne Bedienung. Die Klasse kommt aus dem Exit-Code, nicht aus Prosa.
const EXIT_LABEL = {
  3: 'Kapazität',
  93: 'Kontextbudget',
  94: 'Route',
  95: 'Contract',
  92: 'System-Stopp',
  96: 'Delegation',
  97: 'Job-Fehler',
  98: 'Abbruch',
  99: 'unbehandelt',
}

export function errorClass(job) {
  if (!job) return '—'
  if (job.contractError) return 'Contract'
  const exit = job.exit === null || job.exit === undefined ? null : Number(job.exit)
  if (job.error) return exit && EXIT_LABEL[exit] ? EXIT_LABEL[exit] : 'Job'
  if (exit && exit !== 0) return EXIT_LABEL[exit] || 'Job'
  return '—'
}

// Fehlende Daten werden benannt, nicht als leere Zeile verkauft. Ein „—" ist
// eine Anzeige, „nicht erfasst" ist eine Aussage ueber den Datenstand.
export const missing = (value) => {
  if (value === null || value === undefined) return 'nicht erfasst'
  const text = String(value).trim()
  return text ? text : 'nicht erfasst'
}

const jobLink = (id, label) =>
  '<span class="link" role="button" tabindex="0" data-job="' + esc(id) + '">' + esc(label) + '</span>'

// Reine Funktion ohne DOM: damit ist die Akte testbar, ohne einen Browser zu
// behaupten, den diese Umgebung nicht hat.
export function renderJobDossier(job) {
  const children = Array.isArray(job.children) ? job.children : []
  const escalation = job.escalation || null
  const rows = [
    ['Status', (job.status || job.state) + (job.exit === undefined || job.exit === null ? '' : ' · exit ' + job.exit)],
    ['Fehlerklasse', errorClass(job)],
    ['Revision', missing(job.revision)],
    ['Acceptance', missing(job.acceptance)],
    ['Owner', missing(escalation?.owner)],
    ['Nächste Aktion', missing(escalation?.nextAction)],
    ['Modell', job.model || '—'],
    ['Erstellt', fmtTime(job.createdAt)],
    ['Beendet', fmtTime(job.finishedAt)],
    ...(job.error ? [['Fehler', job.error]] : []),
    ['Contract', job.contractError ? 'ungültig: ' + job.contractError : job.contract ? 'ok' : '—'],
    ['Agent', job.agentId || '—'],
    ['Session', job.sessionId || '—'],
    ['Workspace', job.workspace || '— (Standard /project)'],
    ['Key', job.key || '—'],
    ['Kontext', (job.contextBytes || 0) + ' B von ' + (job.contextWindow || 0) + ' tok'],
    ['Thread', job.threadId || '—'],
  ]
  // `raw` nur fuer bereits gebautes Markup (Links). Nutzdaten laufen immer
  // durch esc(); ein Link ist kein Nutzdatum.
  const kv = (list, raw = false) => '<div class="kv">' + list.map((r) =>
    '<span>' + esc(r[0]) + '</span><span' + (r[0] === 'Fehler' ? ' class="bad"' : '') + '>' +
    (raw ? r[1] : esc(r[1])) + '</span>').join('') + '</div>'
  const activatedSkills = Array.isArray(job.activatedSkills) ? job.activatedSkills : []
  const activatedMarkup = activatedSkills.length
    ? '<h2>Aktivierte Fähigkeiten</h2><div class="job-activated-list">' + activatedSkills.map((activation) => {
        const fx = normalizeAnimSpec(activation.animationSpec)
        return '<div class="job-activated-card" style="--fx-c1:' + esc(fx.primaryColor) + ';--fx-c2:' + esc(fx.secondaryColor) + '">' +
          '<div class="job-activated-head"><b>' + esc(activation.skillName || activation.skillKey || 'Skill') + '</b>' +
          '<span class="job-activated-pill">Lv.' + esc(String(activation.level || 1)) + (activation.isSecretPower ? ' · Secret Power' : '') + '</span></div>' +
          '<div class="meta">' + esc(activation.matchReason || 'Passender Aufgaben-Kontext') + '</div>' +
          (activation.directive ? '<div class="skill-card-directive">' + esc(activation.directive) + '</div>' : '') +
        '</div>'
      }).join('') + '</div>'
    : ''
  return (
    '<div class="dossier">' + avatar(job.role, 46) +
      '<div><span class="dossier-name">' + esc(nameFor(job.role)) + '</span>' +
      '<span class="dossier-role">' + esc(job.role) + (job.state ? ' · ' + esc(job.state) : '') + '</span></div></div>' +
    kv(rows) +
    activatedMarkup +
    '<h2>Beziehungen</h2>' + kv([
      ['Mission', job.mission ? jobLink(job.mission.id, job.mission.stage + ' · Rev ' + job.mission.revision) : missing(job.missionId)],
      ['Parent', job.parentId ? jobLink(job.parentId, job.parentId.slice(-10)) : 'nicht erfasst'],
      ['Kinder', children.length
        ? children.map((child) => jobLink(child.id, child.role + ' · ' + child.id.slice(-8) + ' · ' + child.state)).join('<br>')
        : 'keine'],
    ], true) +
    '<h2>Auftrag</h2><pre>' + esc(job.task || '') + '</pre>' +
    (job.context ? '<h2>Kontext</h2><pre>' + esc(job.context.slice(0, 4000)) + '</pre>' : '') +
    '<h2>Contract</h2><pre>' + esc(JSON.stringify(job.contract, null, 2) || 'null') + '</pre>' +
    '<h2>Ergebnis</h2><pre>' + esc(job.resultPreview || '(kein Ergebnis)') + '</pre>'
  )
}

export function createDrawer({ view, statusCache, renderGraph, refresh }) {
  // Akte und Vorgang tragen denselben Kopf: Gesicht, Name, Rolle, Owner, Status.
  // Zwei Stellen, eine Funktion — sonst laufen die zwei Ansichten auseinander.
  function agentHead(role, owner, state) {
    return '<div class="dossier">' + avatar(role, 46) +
      '<div><span class="dossier-name">' + esc(nameFor(role)) + '</span>' +
      '<span class="dossier-role">' + esc(role) +
      (owner ? ' · ' + esc(owner) : '') + (state ? ' · ' + esc(state) : '') + '</span></div></div>'
  }

  async function openJob(id) {
    try {
      const job = await api('/api/jobs/' + encodeURIComponent(id))
      $('drawer-title').textContent = job.role + ' · ' + job.id.slice(-10)
      $('drawer-body').innerHTML = renderJobDossier(job)
      view.focusAgent = job.agentId || null
      view.focusKey = job.key || null
      if (statusCache.status) renderGraph(statusCache.status, statusCache.routing, statusCache.board, view)
      $('drawer').classList.add('open')
      $('drawer').setAttribute('aria-hidden', 'false')
    } catch (error) {
      showError(error, 'Akte nicht lesbar')
    }
  }

  async function openAgent(id) {
    try {
      const [data, progression] = await Promise.all([
        api('/api/agents'),
        api('/api/agents/' + encodeURIComponent(id) + '/progression').catch(() => null),
      ])
      const agent = (data.agents || []).find((a) => a.id === id)
      if (!agent) { toast('Agent unbekannt'); return }
      const history = (data.agents || []).filter((a) => a.role === agent.role)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
      const rows = [
        ['Rolle', agent.role],
        ['Owner', agent.owner],
        ['Status', agent.state],
        ['Instanz', agent.id],
        ['Seit', fmtTime(agent.createdAt)],
        ['Ruhe seit', fmtTime(agent.retiredAt)],
        ['Aufträge', String(agent.jobs || 0)],
        ['Tokens', fmtNum(agent.tokens || 0)],
      ]
      const latestSkillJob = (statusCache.jobs || [])
        .filter((job) => job.agentId === agent.id && job.jobKind !== 'skill_outjob' && job.state === 'complete' && Number(job.exit) === 0 && !job.contractError)
        .sort((a, b) => Date.parse(b.finishedAt || '') - Date.parse(a.finishedAt || ''))[0] || null
      const skillOutjobMarkup = latestSkillJob
        ? '<div class="skill-outjob-control"><button type="button" class="ghost skill-outjob-btn" data-skill-outjob="' + esc(latestSkillJob.id) + '">✦ Skill aus letzter Arbeit veredeln</button><div class="meta">Ein eigener, nachvollziehbarer Outjob. Keine automatische Zusatzanfrage pro Auftrag.</div></div>'
        : '<div class="meta">Skill-Outjob wird nach einem erfolgreich abgeschlossenen Auftrag verfügbar.</div>'
      $('drawer-title').textContent = agent.role + ' · ' + agent.id.slice(-6)
      $('drawer-body').innerHTML =
        agentHead(agent.role, agent.owner, agent.state) +
        '<div class="kv">' + rows.map((r) => '<span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span>').join('') + '</div>' +
        renderProgressionAkteMarkup(progression) + skillOutjobMarkup +
        '<h2>Übergaben</h2><div class="meta" style="margin-bottom:4px">main → ' + esc(agent.role) + ' · letzte Aufträge</div>' +
        '<div class="hist">' + (statusCache.jobs || []).filter((j) => j.agentId === agent.id).slice(0, 6).map((j) =>
          '<div class="hist-row"><b title="' + esc(j.task || '') + '">' + esc((j.task || '').slice(0, 22) || '—') + '</b><span>' + esc((j.status || j.state) + '') + '</span><span>' +
          fmtNum(j.tokens || 0) + ' tok</span><span>' + Math.round((j.contextWindow || 0) / 1024) + 'k · ' +
          Math.round((j.contextBytes || 0) / 1024) + 'k ctx</span></div>').join('') + '</div>' +
        '<h2>Owner-History</h2>' +
        '<div class="hist">' + history.map((h) =>
          '<div class="hist-row"><b>' + esc(h.owner) + '</b><span>' + fmtTime(h.createdAt) + '</span><span>' +
          (h.retiredAt ? 'bis ' + fmtTime(h.retiredAt) : 'aktiv') + '</span><span>' + (h.jobs || 0) + ' jobs</span></div>').join('') + '</div>' +
        '<h2>Instanz</h2><pre>' + esc(agent.id) + '</pre>'
      $('drawer').classList.add('open')
      $('drawer').setAttribute('aria-hidden', 'false')

      const bodyEl = $('drawer-body')
      bodyEl?.querySelectorAll?.('.skill-fuse-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const aid = btn.getAttribute('data-agent-fuse')
          const rawIds = btn.getAttribute('data-skill-ids') || ''
          const skillIds = rawIds.split(',').map((value) => value.trim()).filter(Boolean)
          btn.disabled = true
          try {
            const result = await api('/api/agents/' + encodeURIComponent(aid) + '/skills/fuse', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ skillIds }),
            })
            toast(result.skill ? '⚡ Secret Power: ' + result.skill.name : 'Fusion abgeschlossen')
            await refresh()
            await openAgent(aid)
          } catch (error) {
            btn.disabled = false
            toast('Fusion fehlgeschlagen: ' + error.message)
          }
        })
      })
      bodyEl?.querySelectorAll?.('.skill-outjob-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const sourceJobId = btn.getAttribute('data-skill-outjob')
          if (!sourceJobId) return
          btn.disabled = true
          try {
            const result = await api('/api/jobs/' + encodeURIComponent(sourceJobId) + '/skill-outjob', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ force: false }),
            })
            toast(result.alreadyExists ? 'Skill-Outjob läuft bereits oder wurde erledigt' : 'Skill-Schmiede eingereiht')
            await refresh()
            await openAgent(agent.id)
          } catch (error) {
            btn.disabled = false
            toast('Skill-Outjob fehlgeschlagen: ' + error.message)
          }
        })
      })
      bodyEl?.querySelectorAll?.('.skill-autofuse-toggle').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const aid = btn.getAttribute('data-agent-autofuse')
          const enabled = btn.getAttribute('data-next') === '1'
          btn.disabled = true
          try {
            await api('/api/agents/' + encodeURIComponent(aid) + '/skills/auto-fuse', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ autoFuse: enabled }),
            })
            toast(enabled ? 'Auto-Fusion aktiviert' : 'Auto-Fusion deaktiviert')
            await refresh()
            await openAgent(aid)
          } catch (error) {
            btn.disabled = false
            toast('Auto-Fusion fehlgeschlagen: ' + error.message)
          }
        })
      })
    } catch (error) {
      showError(error, 'Agent nicht lesbar')
    }
  }

  function closeDrawer() {
    // Fokus vor dem Verstecken loesen; sonst blockiert der Browser aria-hidden.
    if (document.activeElement && $('drawer').contains(document.activeElement)) document.activeElement.blur()
    $('drawer').classList.remove('open')
    $('drawer').setAttribute('aria-hidden', 'true')
    view.focusAgent = null
    view.focusKey = null
    if (statusCache.status) renderGraph(statusCache.status, statusCache.routing, statusCache.board, view)
  }

  async function openThread(id) {
    try {
      const board = await api('/api/board')
      const thread = (board.threads || []).find((t) => t.id === id)
      if (!thread) { toast('Thread unbekannt'); return }
      $('drawer-title').textContent = 'Thread · ' + id.slice(-6)
      $('drawer-body').innerHTML =
        '<h2>' + esc(thread.title) + '</h2>' +
        '<div class="meta" style="margin-bottom:10px">' + esc(thread.author) + ' · ' + fmtTime(thread.createdAt) + ' · ' + esc(thread.status) + '</div>' +
        thread.comments.map((c) => '<div class="comment">' + avatar(c.author, 18) +
          '<span class="txt"><b>' + esc(c.author) + '</b>' + esc(c.body) + '</span></div>').join('') +
        '<h2 style="margin-top:14px">Belege</h2>' +
        '<div class="hist">' + Object.entries(thread.receipts || {}).map(([role, r]) =>
          '<div class="hist-row"><b>' + esc(role) + '</b><span>' + (r.fetchedAt ? 'abgerufen' : 'zugestellt') +
          '</span><span>' + (r.seenAt ? 'gelesen' : '—') + '</span><span>' + (r.answeredAt ? 'geantwortet' : '—') + '</span></div>').join('') + '</div>' +
        '<h2>Antwort als main</h2><textarea id="reply" rows="4" placeholder="Antwort schreiben" style="width:100%"></textarea>' +
        '<div style="margin-top:8px"><button class="primary" id="reply-send">senden</button></div>'
      $('drawer').classList.add('open')
      $('drawer').setAttribute('aria-hidden', 'false')
      const send = async () => {
        const body = $('reply').value.trim()
        if (!body) return
        try {
          await api('/api/board/' + encodeURIComponent(id) + '/comments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ author: 'main', body }),
          })
          toast('Antwort geschrieben')
          closeDrawer()
          refresh()
        } catch (error) { showError(error) }
      }
      $('reply-send').addEventListener('click', send)
    } catch (error) {
      showError(error, 'Thread nicht lesbar')
    }
  }

  return { openJob, openAgent, openThread, closeDrawer, agentHead }
}
