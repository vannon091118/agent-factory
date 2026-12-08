import React, { useEffect, useState } from 'react'
import { clock } from '/ui/format.js'
import { useStoreSelector } from './useStoreSelector.js'

const CONN_LABELS = {
  live: 'live',
  stale: 'veraltet',
  reconnecting: 'verbinde',
  offline: 'offline',
}

function activeJobsFrom(status = {}) {
  const running = (status.runningJobs || (status.running ? [{ id: status.running, role: status.runningRole }] : []))
    .map((job) => ({ ...job, role: job.role || 'gefährte', waiting: false }))
  const waiting = (status.waitingJobs || [])
    .map((job) => ({ ...job, role: (job.role || 'gefährte') + ' (harrt)', waiting: true }))
  return [...running, ...waiting]
}

export function Topbar({ store }) {
  const { status, routing, rpmHist, connection } = useStoreSelector(store, store.selectors.topbar)
  const [nowText, setNowText] = useState(() => clock())

  useEffect(() => {
    const t = setInterval(() => setNowText(clock()), 1000)
    return () => clearInterval(t)
  }, [])

  const liveAll = activeJobsFrom(status)
  const keys = routing?.keys || []
  const totalRpm = keys.reduce((sum, k) => sum + k.rpm, 0)
  const maxSpark = Math.max(1, ...(rpmHist.length ? rpmHist : [1]))
  const sparkPoints = rpmHist.map((v, i) =>
    `${(i * (128 / Math.max(1, rpmHist.length - 1))).toFixed(1)},${(26 - (v / maxSpark) * 22).toFixed(1)}`,
  ).join(' ')
  const dotClass = connection?.state === 'offline' ? 'dot dead' : liveAll.length ? 'dot live' : 'dot'

  return (
    <header className="top">
      <div className="brand">
        <span className={dotClass} id="dot" aria-hidden="true" />
        <span className="word">FACTORY</span>
        <span className="sub" title="Gildenhalle">Leitstand</span>
      </div>

      <div className="kpistrip">
        <div className="metric">
          <span className="k">Wartend</span>
          <span className="v" id="m-queue">{status?.queue || 0}</span>
        </div>
        <div className="metric wide">
          <span className="k">Im Werk</span>
          <span className="v sm" id="m-running">
            {connection?.state === 'offline'
              ? 'stille'
              : liveAll.length
                ? liveAll.map((j) => `${j.role} · ${String(j.id || '—').slice(-6)}`).join(' · ')
                : '—'}
          </span>
        </div>
        <div className="metric">
          <span className="k">Rufe</span>
          <span className="v" id="m-pings">{status?.board?.pings || 0}</span>
        </div>
        <div className="metric rpm">
          <span className="k" title="Schmiede-Atem">Requests/Min</span>
          <div className="rpmrow">
            <div className="bars" id="m-bars">
              {keys.length ? keys.map((k) => {
                const ratio = Math.max(0, Math.min(1, k.rpm / Math.max(1, k.learnedLimit)))
                const h = Math.max(3, Math.round(ratio * 26))
                const cls = k.cooldownMs ? 'cool' : ratio > 0.7 ? 'warm' : 'hot'
                return <span key={k.key} className={`bar ${cls}`} style={{ height: `${h}px` }} title={k.key} />
              }) : <span className="k">keine Schlüssel</span>}
            </div>
            <span className="v sm num" id="m-rpm">{totalRpm}</span>
            <div className="spark">
              <svg id="spark" viewBox="0 0 128 28" preserveAspectRatio="none" aria-hidden="true">
                <polyline points={sparkPoints} />
              </svg>
            </div>
          </div>
        </div>
        <div className="metric model">
          <span className="k" title="Stimme">Modell</span>
          <span className="v sm" id="m-model">{status?.modell || '—'}</span>
        </div>
      </div>

      <div className="clock">
        <span
          className="conn-badge"
          id="conn-state"
          data-state={connection?.state || 'reconnecting'}
          title={connection?.error || ''}
        >
          {CONN_LABELS[connection?.state] || connection?.state || 'rufe'}
        </span>
        <span id="clock">{nowText}</span>
      </div>
      <button
        className="ghost rel"
        id="release-open"
        type="button"
        onClick={() => {
          store.openLatestRelease('release-open').catch((err) => store.showToast('Freigaben nicht lesbar: ' + err.message))
        }}
      >
        Freigaben
      </button>
    </header>
  )
}
