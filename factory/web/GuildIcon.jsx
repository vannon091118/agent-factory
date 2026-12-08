// Icon-Renderer fuer Gilden-Identitaeten. Die Formen liegen in derselben
// Shared-Datei wie die Icon-Namen des Servers; hier wird nur gezeichnet.
import React from 'react'
import { GUILD_ICONS } from '/ui/guild-icons.js'

export function GuildIcon({ name, size = 16, className = '', title = '' }) {
  const paths = GUILD_ICONS[name] || GUILD_ICONS.spark
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {paths.map((d, index) => <path key={index} d={d} />)}
    </svg>
  )
}
