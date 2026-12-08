// Team-Wachstum aus der Gilden-Auswahl: sechs Modell-/Provider-Identitaeten,
// gewaehlt aus XP und internen Router-Scores. Keine erfundenen Mitglieder.
import React from 'react'
import { useStoreSelector } from './useStoreSelector.js'
import { GuildIcon } from './GuildIcon.jsx'

function skillNames(entry) {
  return (entry?.skills || []).map((skill) => skill?.name).filter(Boolean).join(', ')
}

export function TeamGrowth({ store }) {
  const guild = useStoreSelector(store, (state) => state.guild)
  const team = guild?.team || []
  const total = Number(guild?.pool?.total || guild?.identities?.length || 0)
  if (!guild) return null
  return (
    <details className="l4-team-growth">
      <summary>
        Team · {team.length} aus {total}
        <span> · XP + Router</span>
      </summary>
      <div className="l4-tg-list">
        {team.map((member) => (
          <div
            className="l4-tg-row is-guild"
            key={member.id}
            title={[member.reason, skillNames(member) ? `Skills: ${skillNames(member)}` : '', member.latest?.status]
              .filter(Boolean).join('\n')}
          >
            <span className="l4-tg-name">
              <GuildIcon name={member.icon} size={13} />
              <b>{member.name}</b>
              <small>{member.roleLabel || member.role}</small>
            </span>
            <span>Lv {member.level || 1}</span>
            <span>{member.xp || 0} EP</span>
            <em>{Math.round(Number(member.score || 0) * 100)}</em>
          </div>
        ))}
        {!team.length ? (
          <div className="l4-tg-empty">
            Kein Modell im Pool. Unter „Modelle“ (Rüstkammer) auswählen; die Gilde bildet daraus Identitäten.
          </div>
        ) : null}
      </div>
    </details>
  )
}
