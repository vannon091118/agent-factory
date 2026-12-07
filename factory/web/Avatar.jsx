import React from 'react'
import { accentFor, portraitSrc } from '/ui/cast.js'

export function Avatar({ role, size = 22 }) {
  const key = String(role ?? '')
  const ring = accentFor(key)
  return (
    <span
      className={'avatar' + (size < 22 ? ' sm' : '')}
      style={{ '--ring': ring, width: `${size}px`, height: `${size}px` }}
      title={key}
    >
      <img src={portraitSrc(key)} alt="" width={size} height={size} loading="lazy" decoding="async" />
    </span>
  )
}
