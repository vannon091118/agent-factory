import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  REPORT_STRUCTURES,
  buildJobReport,
  playReportChime,
  reportToPlainText,
} from '/ui/job-report.js'
import { Avatar } from './Avatar.jsx'
import { useStoreSelector } from './useStoreSelector.js'

function FactoryIllustration({ accent = '#dcff4a', layout = 'notiz' }) {
  const label = layout === 'revue'
    ? 'Eine Werkstatt mit rotem Prüflicht und einem Riss im Boden'
    : layout === 'uhrwerk'
      ? 'Ein Messblatt mit Uhrwerk, Lineatur und Messmarken'
      : 'Die Werkstatt mit Schornsteinen, Funken und einer stillen Maschine'
  return (
    <svg className="jr-illustration" viewBox="0 0 360 150" role="img" aria-label={label}>
      <defs>
        <linearGradient id="jr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={layout === 'revue' ? '#56222a' : '#6e4428'} stopOpacity="0.65" />
          <stop offset="1" stopColor="#160e09" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="jr-glow" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={accent} stopOpacity="0.8" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="360" height="150" fill="url(#jr-sky)" />
      <circle cx="304" cy="34" r="18" fill={accent} opacity="0.13" />
      <path d="M0 122h360v28H0z" fill="#120c08" opacity="0.92" />
      <path d="M26 122V86h34v36M68 122V72h48v50M126 122V93h52v29M188 122V60h62v62M258 122V82h38v40M304 122V97h34v25" fill="#25170f" stroke="#4c3322" strokeWidth="1.5" />
      <path d="M34 86V78h18v8M76 72V64h32v8M198 60V51h42v9M266 82V74h22v8" fill="#5a3a24" opacity="0.85" />
      <path d="M46 78c-8-15 8-17 3-28m13 28c9-14-4-20 3-31m229 40c-7-12 7-16 3-25" fill="none" stroke="#bdb09c" strokeWidth="3" strokeLinecap="round" opacity="0.28" />
      <g fill={accent}>
        <circle cx="151" cy="108" r="2.2" opacity="0.8" />
        <circle cx="167" cy="118" r="1.5" opacity="0.6" />
        <circle cx="179" cy="103" r="1.8" opacity="0.7" />
        <circle cx="143" cy="121" r="1.2" opacity="0.5" />
      </g>
      <g stroke="#4c3322" strokeWidth="1">
        <path d="M94 105h18v17H94zM129 105h18v17h-18zM285 105h18v17h-18z" fill="#1a110b" />
        <path d="M98 105V97h10v8M133 105V97h10v8M289 105V97h10v8" fill="#1a110b" />
      </g>
      {layout === 'pruefblatt' ? (
        <g stroke={accent} strokeWidth="2" fill="none" opacity="0.55">
          <circle cx="52" cy="38" r="9" />
          <path d="M47 38l4 4 7-9" />
          <circle cx="90" cy="38" r="9" />
          <path d="M85 38l4 4 7-9" />
        </g>
      ) : null}
      {layout === 'revue' ? (
        <path d="M176 122l18-38 9 12 13-20 15 46" stroke="#ff6a78" strokeWidth="2" fill="none" opacity="0.7" />
      ) : null}
      <path d="M0 123h360" stroke={accent} strokeWidth="1" opacity="0.35" />
      <rect x="0" y="123" width="360" height="2" fill="url(#jr-glow)" opacity="0.5" />
    </svg>
  )
}

function Section({ section }) {
  return (
    <section className="jr-section">
      <h3>{section.title}</h3>
      {section.body ? <p className={section.id === 'verlauf' ? 'jr-digest' : undefined}>{section.body}</p> : null}
      {Array.isArray(section.facts) && section.facts.length ? (
        <dl className="jr-facts">
          {section.facts.map((fact) => (
            <React.Fragment key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </React.Fragment>
          ))}
        </dl>
      ) : null}
      {Array.isArray(section.bullets) && section.bullets.length ? (
        <ul className="jr-bullets">
          {section.bullets.map((bullet, index) => <li key={bullet + index}>{bullet}</li>)}
        </ul>
      ) : null}
    </section>
  )
}

function focusBody(model) {
  return model.sections.find((section) => section.id.startsWith('fokus-'))?.body || ''
}

function acceptanceOf(model) {
  return model.facts.find((fact) => fact.label === 'Abnahme')?.value || ''
}

function bytesShort(value) {
  const bytes = Math.max(0, Number(value) || 0)
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1).replace('.', ',')} kB`
}

// Jeder Hauptagent bekommt einen anderen Aushang. Das ist keine Farbvariante:
// Der Aufbau folgt dem, was dieser Agent im Projekt zuerst ansieht.
function ProfilePanel({ model }) {
  const focus = focusBody(model)
  const acceptance = acceptanceOf(model)
  if (model.layout === 'lageplan') {
    return (
      <div className="jr-profile jr-profile-lageplan">
        <div className="jr-profile-kicker">Schwerpunkt · {model.priority}</div>
        <div className="jr-route" aria-label="Lage in drei Schritten">
          <span className="jr-route-step"><i>1</i>Auftrag</span>
          <span className="jr-route-line" aria-hidden="true" />
          <span className="jr-route-step is-now"><i>2</i>{model.focusTitle}</span>
          <span className="jr-route-line" aria-hidden="true" />
          <span className="jr-route-step"><i>3</i>Belege</span>
        </div>
        <p>{focus}</p>
      </div>
    )
  }
  if (model.layout === 'werkbank') {
    return (
      <div className="jr-profile jr-profile-werkbank">
        <span className="jr-stamp">{model.stamp}</span>
        <div>
          <div className="jr-profile-kicker">Schwerpunkt · {model.priority}</div>
          <p>{focus}</p>
        </div>
        <div className="jr-delivery">
          <b>{model.evidence.length}</b>
          <span>{model.kind === 'compression' ? 'Belege im Zwischenstand' : 'Belege im Contract'}</span>
        </div>
      </div>
    )
  }
  if (model.layout === 'uhrwerk') {
    return (
      <div className="jr-profile jr-profile-uhrwerk">
        <div className="jr-margin-note">
          <span>Nachgelesen</span>
          <p>{focus}</p>
        </div>
        <div className="jr-uhrwerk-mark" aria-hidden="true">◷</div>
      </div>
    )
  }
  if (model.layout === 'revue') {
    return (
      <div className="jr-profile jr-profile-revue">
        <div className="jr-objection-head">
          <span className="jr-objection-mark" aria-hidden="true">!</span>
          <b>{model.focusTitle}</b>
          <span>{model.priority}</span>
        </div>
        {model.issues.length ? (
          <ul className="jr-objection-list">
            {model.issues.slice(0, 4).map((issue, index) => <li key={issue + index}>{issue}</li>)}
          </ul>
        ) : <p>{focus}</p>}
      </div>
    )
  }
  if (model.layout === 'pruefblatt') {
    const compression = model.compression
    return (
      <div className="jr-profile jr-profile-pruefblatt">
        <div className="jr-profile-kicker">Gegenprobe · {model.priority}</div>
        <div className="jr-checks">
          <div className={model.evidence.length ? 'is-ok' : 'is-bad'}>
            <i aria-hidden="true">{model.evidence.length ? '✓' : '!'}</i>
            <span>Belege</span>
            <b>{model.evidence.length ? `${model.evidence.length} im ${model.kind === 'compression' ? 'Zwischenstand' : 'Contract'}` : 'fehlen'}</b>
          </div>
          {compression ? (
            <div className={compression.savedBytes > 0 ? 'is-ok' : 'is-bad'}>
              <i aria-hidden="true">{compression.savedBytes > 0 ? '↓' : '!'}</i>
              <span>Verdichtung</span>
              <b>{bytesShort(compression.beforeBytes)} → {bytesShort(compression.afterBytes)}</b>
            </div>
          ) : (
            <div className={acceptance ? 'is-ok' : 'is-bad'}>
              <i aria-hidden="true">{acceptance ? '✓' : '!'}</i>
              <span>Abnahme</span>
              <b>{acceptance ? 'notiert' : 'fehlt'}</b>
            </div>
          )}
          <div className={model.issues.length ? 'is-warn' : 'is-ok'}>
            <i aria-hidden="true">{model.issues.length ? '•' : '✓'}</i>
            <span>Offene Punkte</span>
            <b>{model.issues.length || 'keine'}</b>
          </div>
        </div>
        <p>{focus}</p>
      </div>
    )
  }
  return null
}

export function JobReportPopup({ store }) {
  const report = useStoreSelector(store, store.selectors.report)
  const [noteDraft, setNoteDraft] = useState('')
  const [copied, setCopied] = useState(false)
  const closeRef = useRef(null)
  const scrollRef = useRef(null)
  const returnRef = useRef(null)
  const wasOpenRef = useRef(false)
  const soundJobRef = useRef('')

  const job = report?.job || null
  const settings = report?.settings || {}
  const liveSettings = useMemo(() => ({ ...settings, note: noteDraft }), [settings, noteDraft])
  const model = useMemo(() => (job ? buildJobReport(job, liveSettings) : null), [job, liveSettings])
  const isInterim = Boolean(model?.compression)
  const queueCount = Array.isArray(report?.queue) ? report.queue.length : 0

  useEffect(() => {
    if (job?.id) setNoteDraft(String(settings.note || ''))
  }, [job?.id, settings.note])

  useEffect(() => {
    if (!report?.open || !job?.id) return
    // Ein neuer Bericht beginnt oben. Der Drawer darunter darf seine
    // Scrollposition nicht in das Overlay tragen.
    scrollRef.current?.scrollTo?.({ top: 0, behavior: 'auto' })
  }, [report?.open, job?.id])

  useEffect(() => {
    const wasOpen = wasOpenRef.current
    if (!wasOpen && report?.open) {
      const trigger = report.returnToId ? document.getElementById(report.returnToId) : document.activeElement
      returnRef.current = trigger && trigger !== document.body && typeof trigger.focus === 'function' ? trigger : null
      if (!job && !report.loading) closeRef.current?.focus?.()
    } else if (wasOpen && !report?.open) {
      const back = returnRef.current && document.contains(returnRef.current) ? returnRef.current : null
      returnRef.current = null
      if (back) back.focus?.()
    }
    wasOpenRef.current = Boolean(report?.open)
  }, [report?.open, report?.loading, report?.returnToId, job])

  useEffect(() => {
    if (!report?.open || !job?.id) return
    const key = `${report.kind || 'job'}:${report.id || job.id}:${report.settings?.sound ? 'on' : 'off'}`
    if (soundJobRef.current === key) return
    soundJobRef.current = key
    if (report.settings?.sound) playReportChime(true)
  }, [report?.open, report?.settings?.sound, job?.id])

  useEffect(() => {
    if (!report?.open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        store.closeJobReport()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [report?.open, store])

  if (!report?.open) return null

  const close = () => store.closeJobReport()
  const retry = () => {
    const id = report.id || job?.id
    if (!id) return null
    return report.kind === 'compression' ? store.openInterimReport?.(id) : store.openJobReport?.(id)
  }
  const copy = async () => {
    if (!model) return
    try {
      await navigator.clipboard?.writeText?.(reportToPlainText(model))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      store.showToast?.('Kopieren nicht erlaubt')
    }
  }

  return (
    <div
      className="jr-overlay is-open"
      id="job-report"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}
    >
      <article
        className={`jr-window is-${model?.statusTone || 'ok'} is-layout-${model?.layout || 'notiz'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="jr-title"
      >
        <div className="jr-alertbar">
          <span className="jr-beacon" aria-hidden="true" />
          <span className="jr-alert-label">{isInterim ? 'Zwischenbericht' : 'Werkbericht'}</span>
          {model ? <span className="jr-profile-tag">{model.kicker}</span> : null}
          {queueCount ? <span className="jr-queue">{queueCount} {queueCount === 1 ? 'weiterer wartet' : 'weitere warten'}</span> : null}
          <button ref={closeRef} type="button" className="ghost jr-close" id="job-report-close" onClick={close}>
            schließen
          </button>
        </div>

        <div className="jr-scroll" ref={scrollRef}>
          {report.loading ? (
            <div className="jr-loading" role="status">
              <span className="jr-loading-orb" aria-hidden="true" />
              <b>Der Bericht wird aus der Akte geholt …</b>
              <span>Contract, Ergebnis und Belege werden gelesen.</span>
            </div>
          ) : null}

          {report.error ? (
            <div className="jr-error" role="alert">
              <b>Der Bericht ist nicht lesbar.</b>
              <span>{report.error}</span>
              <button type="button" className="ghost" onClick={retry}>erneut versuchen</button>
            </div>
          ) : null}

          {model ? (
            <>
              <header className="jr-hero">
                <FactoryIllustration accent={model.accent} layout={model.layout} />
                <div className="jr-hero-copy">
                  <span className="jr-kicker">{model.kicker} · {model.stamp}</span>
                  <h2 id="jr-title">{model.title}</h2>
                  <p>{model.name} · {model.roleTitle || model.aspect}</p>
                  <div className="jr-hero-foot">
                    <span>{model.statusLabel}</span>
                    <span>{model.priority}</span>
                  </div>
                </div>
                <div className="jr-avatar-frame" style={{ '--jr-accent': model.accent }}>
                  <Avatar role={model.avatarRole || model.role} size={76} />
                  <span className="jr-avatar-label">{model.name}</span>
                </div>
              </header>

              <div className="jr-speech">
                <div className="jr-speech-avatar"><Avatar role={model.avatarRole || model.role} size={42} /></div>
                <div className="jr-bubble">
                  <span>{model.name} · {model.voice}</span>
                  <p>„{model.quote}“</p>
                </div>
              </div>

              <div className="jr-controls">
                <div className="jr-voice">
                  <span>Stimme</span>
                  <b>{model.name}</b>
                  <small>{model.voice} · fest vom Agenten</small>
                </div>
                <label>
                  <span>Struktur</span>
                  <select
                    id="job-report-structure"
                    value={settings.structure || 'kurz'}
                    onChange={(event) => store.setReportSettings({ structure: event.target.value })}
                  >
                    {REPORT_STRUCTURES.map((structure) => <option key={structure.id} value={structure.id}>{structure.label}</option>)}
                  </select>
                </label>
                <label className="jr-sound">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.sound)}
                    onChange={(event) => store.setReportSettings({ sound: event.target.checked })}
                  />
                  <span>Klang</span>
                </label>
              </div>

              <label className="jr-note">
                <span>Zusatz für diese Ausgabe <em>optional</em></span>
                <textarea
                  id="job-report-note"
                  maxLength={320}
                  rows={2}
                  value={noteDraft}
                  placeholder="Zum Beispiel: „Für das Team kurz erklären, was als Nächstes passiert.“"
                  onChange={(event) => setNoteDraft(event.target.value)}
                  onBlur={() => store.setReportSettings({ note: noteDraft })}
                />
              </label>

              <ProfilePanel model={model} />

              <div className="jr-role-profile">
                <span>Rolle</span>
                <b>{model.roleTitle || model.aspect}</b>
                <small>Blick: {model.aspect}{model.outputs?.length ? ` · Ausgabe: ${model.outputs.join(' · ')}` : ''}</small>
                {model.neverSay?.length ? (
                  <small className="jr-never">Nicht sagen: „{model.neverSay.join('“ · „')}“</small>
                ) : null}
              </div>

              <div className={`jr-sheet is-${model.layout}`}>
                <div className="jr-sheet-head">
                  <span>{model.paperLabel} · {model.name}</span>
                  <span>{isInterim ? 'Verdichtung' : 'Bericht'} {String(isInterim ? model.compressionId : model.jobId || '').slice(-8) || '—'}</span>
                </div>
                {model.lead ? <p className="jr-lead">{model.lead}</p> : null}
                <div className="jr-sections">
                  {model.sections.map((section) => <Section key={section.id} section={section} />)}
                </div>
                <div className="jr-signature">
                  <span className="jr-sign-line" />
                  <b>{model.name}</b>
                  <span>{model.aspect}</span>
                  <span>·</span>
                  <span>{model.finishedAt ? new Date(model.finishedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : 'Zeit nicht erfasst'}</span>
                </div>
              </div>

              <footer className="jr-footer">
                <span className="jr-shelf-note">Im Büro abgelegt · {isInterim ? 'Zwischenstand bleibt sichtbar' : 'bleibt als Aushang sichtbar'}</span>
                <div className="jr-footer-actions">
                  <button type="button" className="ghost" onClick={copy}>{copied ? 'kopiert' : 'Text kopieren'}</button>
                  <button type="button" className="primary" onClick={close}>
                    {queueCount ? 'nächster Bericht' : isInterim ? 'weiter im Lauf' : 'zurück ins Büro'}
                  </button>
                </div>
              </footer>
            </>
          ) : null}
        </div>
      </article>
    </div>
  )
}
