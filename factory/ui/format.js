// Praesentationsformatierung der UI. Keine API, kein Zustand: nur stabile
// Umrechnungen, die auch der Graph und die Drawer gemeinsam verwenden.
import { esc } from '/ui/core.js'

const pad = (n) => String(n).padStart(2, '0')

export const clock = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) }

export const fmtTime = (iso) => {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
}

export const fmtNum = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n || 0))

export function elapsed(iso) {
  if (!iso) return ''
  const ms = Date.now() - new Date(iso).getTime()
  if (!Number.isFinite(ms) || ms < 0) return ''
  const s = Math.floor(ms / 1000)
  if (s < 60) return s + 's'
  const m = Math.floor(s / 60)
  if (m < 60) return m + 'm'
  return Math.floor(m / 60) + 'h'
}

export function duration(job) {
  if (!job.finishedAt) return elapsed(job.createdAt)
  const ms = new Date(job.finishedAt).getTime() - new Date(job.createdAt).getTime()
  if (!Number.isFinite(ms) || ms < 0) return ''
  return ms < 1000 ? Math.round(ms) + 'ms' : Math.round(ms / 1000) + 's'
}

export function hue(name) {
  let h = 0
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 360
}

export function avatar(name, size = 22) {
  const initials = String(name).replace(/[^a-z0-9]/gi, '').slice(0, 2).toUpperCase() || '??'
  return '<span class="avatar' + (size < 22 ? ' sm' : '') + '" style="--h:' + hue(name) + ';width:' + size + 'px;height:' + size + 'px">' + esc(initials) + '</span>'
}