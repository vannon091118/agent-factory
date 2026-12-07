// Gemeinsame UI-Helfer. Kein Zustand, keine Renderlogik.
export const $ = (id) => document.getElementById(id)

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// Retry-Verdrahtung als reine Funktion: der Test kann echte Events ausloesen,
// statt einen Quelltext-Regex zu glauben.
export function wireRetry(el, again) {
  if (!el) return
  el.style.cursor = 'pointer'
  el.title = 'Status neu laden'
  el.setAttribute?.('role', 'button')
  el.setAttribute?.('tabindex', '0')
  el.addEventListener('click', again)
  el.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault?.(); again() }
  })
}

export function toast(message) {
  const t = $('toast')
  t.textContent = message
  t.classList.add('show')
  clearTimeout(toast.timer)
  toast.timer = setTimeout(() => t.classList.remove('show'), 2400)
}

// Ein Fehler ohne naechsten Schritt ist eine Diagnose, keine Bedienung. Die
// Zuordnung steht hier genau einmal; die Aufrufer sollen nicht raten, ob 403
// ein Token- oder ein Origin-Problem ist.
const NEXT_ACTION_BY_STATUS = {
  400: 'Eingabe pruefen',
  401: 'Token setzen (FACTORY_TOKEN)',
  403: 'Token oder erlaubte Origin pruefen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)',
  404: 'ID oder Route pruefen',
  409: 'Zustand neu laden, dann erneut versuchen',
  413: 'Eingabe verkleinern',
  429: 'kurz warten, dann erneut versuchen',
}
const NEXT_ACTION_BY_CODE = {
  forbidden: 'Token oder erlaubte Origin pruefen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)',
  not_found: 'ID oder Route pruefen',
  unknown_role: 'Rolle aus /api/roles waehlen',
  session_required: 'Session anlegen oder auswaehlen',
  session_closed: 'andere Session waehlen',
  too_large: 'Eingabe verkleinern',
  patch_disabled: 'Patch-Schnittstelle ist deaktiviert',
}

function nextActionFor(status, code, feld) {
  if (feld) return `Feld "${feld}" korrigieren`
  return NEXT_ACTION_BY_CODE[code] || NEXT_ACTION_BY_STATUS[status] ||
    (status >= 500 ? 'erneut versuchen; sonst Log pruefen' : '')
}

// Fehler mit Status, Code, Feld und naechster Aktion. `status` ist 0, wenn der
// Server gar nicht geantwortet hat (fetch geworfen).
export function apiError(message, { status = 0, code = null, feld = null, nextAction = '' } = {}) {
  const error = new Error(message)
  error.status = status
  error.code = code
  error.feld = feld
  error.nextAction = nextAction || nextActionFor(status, code, feld)
  return error
}

export async function api(path, options) {
  let res
  try {
    res = await fetch(path, options)
  } catch {
    throw apiError('Server nicht erreichbar', { nextAction: 'Daemon starten oder Verbindung pruefen' })
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Der Server liefert {error, code, feld?, nextAction?}; ohne JSON-Body
    // bleibt wenigstens der Status und damit eine ehrliche Klasse.
    throw apiError(data.error || ('HTTP ' + res.status), {
      status: res.status,
      code: data.code || ('http_' + res.status),
      feld: data.feld || null,
      nextAction: data.nextAction || '',
    })
  }
  return data
}

// Eine Meldung, drei Teile: Kontext, Ursache, naechster Schritt. `prefix` haelt
// den Ort ("Akte", "Modell"), damit der Toast nicht bei jedem Aufrufer anders
// klingt. Rueckgabe ist der angezeigte Text (fuer Tests und Aufrufer).
export function showError(error, prefix = '') {
  const head = (prefix ? prefix + ': ' : '') + (error?.message || 'Unbekannter Fehler')
  // Ein Feldfehler ohne Feldnamen schickt den Nutzer suchen. Das Feld gehoert
  // in dieselbe Meldung wie Ursache und naechster Schritt.
  const feld = error?.feld ? ' [Feld: ' + error.feld + ']' : ''
  const next = error?.nextAction ? ' — ' + error.nextAction : ''
  const message = head + feld + next
  toast(message)
  return message
}
