import React, { useMemo } from 'react'
import { duration } from '/ui/format.js'
import { jobState } from '/ui/domain.js'
import { phaseOfJob } from '/ui/l4-phases.js'
import { Avatar } from './Avatar.jsx'
import { useStoreSelector } from './useStoreSelector.js'
import { VirtualList } from './VirtualList.jsx'

export function LedgerPanel({ store }) {
  const { jobs, progression } = useStoreSelector(store, store.selectors.ledger)

  const impulseByJob = useMemo(() => {
    const map = new Map()
    for (const imp of progression?.recentImpulses || []) {
      if (imp?.jobId && !map.has(imp.jobId)) map.set(imp.jobId, imp)
    }
    return map
  }, [progression])

  return (
    <section className="panel ledger" id="p-ledger">
      <div className="phead">
        <h2>Vorgänge</h2>
        <div className="pact">
          <button
            className="ghost"
            id="jobtable-open"
            type="button"
            onClick={() => store.openJobTableDossier('jobtable-open')}
          >
            tabelle
          </button>
        </div>
        <span className="hint">Klick öffnet die Akte</span>
      </div>
      <VirtualList
        id="jobs"
        className="rows"
        items={jobs}
        itemHeight={46}
        threshold={40}
        getKey={(j) => j.id}
        empty={<div className="row"><span className="id">noch keine Vorgänge</span></div>}
        renderItem={(j) => {
          const st = jobState(j)
          const phase = phaseOfJob(j)
          const learn = impulseByJob.get(j.id) || (j.sourceJobId ? impulseByJob.get(j.sourceJobId) : null)
          return (
            <div
              className="row"
              role="button"
              tabIndex={0}
              data-job={j.id}
              onClick={() => store.openJobDossier(j.id).catch((err) => store.showToast('Akte nicht lesbar: ' + err.message))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  store.openJobDossier(j.id).catch((err) => store.showToast('Akte nicht lesbar: ' + err.message))
                }
              }}
            >
              <span className="who">
                <Avatar role={j.role} size={20} />
                <span className="role">{j.role}</span>
                <span className="ledger-step-tag" title={`Arbeitsschritt: ${phase.label}`}>{phase.label}</span>
                {String(j.jobKind || 'work') === 'skill_outjob' ? <span className="ledger-outjob-tag">⚒ Outjob</span> : null}
                {Array.isArray(j.activatedSkills) && j.activatedSkills.length ? (
                  <span className="ledger-act-tag">⚡ {j.activatedSkills.length} Fähigkeit aktiviert</span>
                ) : null}
              </span>
              <span className="id" title={learn?.summary || j.task || j.id}>
                {j.id}
                {learn?.summary ? <span className="ledger-learn-line">✦ {learn.summary}</span> : null}
              </span>
              <span className="time">{duration(j)}</span>
              <span className={`badge ${st}`}>
                {st}{j.exit === null || j.exit === undefined ? '' : ` ${j.exit}`}
              </span>
            </div>
          )
        }}
      />
      <div className="hints">
        <b>1</b> Netz · <b>c</b> Chat · <b>2</b> Vorgänge · <b>3</b> Forum · <b>4</b> Strom · <b>5</b> Schlüssel · <b>/</b> Auftrag · <b>p</b> Pause · <b>r</b> Neu
      </div>
    </section>
  )
}
