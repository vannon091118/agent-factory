// Gilden-Panel in der Sidebar: sechs aktive Team-Slots plus der komplette
// Model-Pool. Die Daten kommen ausschliesslich aus /api/guild; die Sidebar
// erfindet weder Mitglieder noch Level.
import React, { useMemo } from 'react'
import { useStoreSelector } from './useStoreSelector.js'
import { assignPortraits, portraitById } from '/ui/cast.js'

function shortLine(value, max = 78) {
  const text = String(value || '').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

function skillNames(entry) {
  return (entry?.skills || []).map((skill) => skill?.name).filter(Boolean).join(', ')
}

export function GuildPanel({ store }) {
  const guild = useStoreSelector(store, (state) => state.guild)
  const pool = guild?.identities || []
  const team = guild?.team || []
  // Jede Identitaet bekommt ein eigenes Gesicht; die Zuweisung laeuft ueber
  // den ganzen Pool und ist bei gleicher Liste stabil.
  const faces = useMemo(() => assignPortraits(pool.map((entry) => ({ id: entry.id, role: entry.role }))), [pool])
  if (!guild) return null

  if (!pool.length) {
    return (
      <div className="sb-section sb-guild">
        <div className="sb-head">
          <span>TEAM<small>Gilde</small></span>
          <span className="sb-guild-count">0</span>
        </div>
        <p className="sb-guild-empty">
          Kein Modell im Pool. Unter „Modelle“ (Rüstkammer) auswählen, dann bekommt jedes Modell/Provider-Paar seine Identität.
        </p>
      </div>
    )
  }

  return (
    <div className="sb-section sb-guild">
      <div className="sb-head">
        <span>GILDE</span>
        <span className="sb-guild-count">{pool.length} · Team {team.length}/{guild.teamSize || 6}</span>
      </div>
      <div className="sb-guild-team" aria-label="Gilden-Team">
        {team.map((member) => (
          <div
            className="sb-guild-member"
            key={member.id}
            title={[
              `${member.name} · ${member.roleLabel || member.role}`,
              `XP ${member.xp} · Level ${member.level}`,
              `Router ${member.router?.valid || 0}/${member.router?.attempts || 0}`,
              skillNames(member) ? `Skills: ${skillNames(member)}` : '',
              member.latest?.status || member.idle || '',
            ].filter(Boolean).join('\n')}
          >
            <span className="sb-guild-face"><img src={portraitById(faces.get(member.id) || 'runner')} alt="" width={17} height={17} loading="lazy" decoding="async" /></span>
            <span className="sb-guild-copy">
              <b>{member.name}</b>
              <small>{shortLine(member.roleLabel || member.role, 22)} · Lv {member.level}</small>
            </span>
            <span className="sb-guild-xp">{member.xp} EP</span>
          </div>
        ))}
        {!team.length ? <p className="sb-guild-empty">Noch keine Team-Slots. Der Pool wächst, sobald Modelle ausgewählt sind.</p> : null}
      </div>
      <details className="sb-guild-pool">
        <summary>Model-Pool · {pool.length}</summary>
        <div className="sb-guild-list">
          {pool.map((entry) => (
            <div
              className={'sb-guild-row' + (entry.team ? ' is-team' : '')}
              key={entry.id}
              title={[
                `${entry.provider}/${entry.model}`,
                `Rolle ${entry.roleLabel || entry.role} · Ton ${entry.toneLabel || entry.tone}`,
                `XP ${entry.xp} · Router ${entry.router?.valid || 0}/${entry.router?.attempts || 0}`,
                `${entry.stats?.completed || 0} sauber · ${entry.stats?.jobs || 0} Aufträge`,
                skillNames(entry) ? `Skills: ${skillNames(entry)}` : '',
                entry.latest?.stage || entry.stage || '',
              ].filter(Boolean).join('\n')}
            >
              <span className="sb-guild-face"><img src={portraitById(faces.get(entry.id) || 'runner')} alt="" width={17} height={17} loading="lazy" decoding="async" /></span>
              <span className="sb-guild-copy">
                <b>{entry.name}</b>
                <small>{shortLine(entry.provider + ' / ' + entry.model, 30)}</small>
              </span>
              <span className="sb-guild-state">{entry.team ? 'Team' : `Lv ${entry.level}`}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}
