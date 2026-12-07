// Werkstueckphasen: wo ein Vorgang wirklich steht.
//
// Die Ledger-Zeile zeigte bis hierher ein Statuswort ("running", "blocked").
// Das sagt, dass etwas laeuft, aber nicht, wie weit. Fuer die Sichtbarkeit
// aller Vorgaenge braucht es eine Spur: angenommen, unterwegs, beantwortet,
// geprueft, fertig.
//
// Jede Phase wird aus einem Feld abgeleitet, das die API wirklich liefert.
// Was nicht belegt ist, wird nicht erfunden — ein Schritt bleibt "todo", auch
// wenn das plausibel klingt.
import { esc } from '/ui/core.js'

export const PHASE_KEYS = ['angenommen', 'unterwegs', 'beantwortet', 'geprueft', 'fertig']

export const PHASE_LABELS = {
  angenommen: 'angenommen',
  unterwegs: 'unterwegs',
  beantwortet: 'beantwortet',
  geprueft: 'geprueft',
  fertig: 'fertig',
}

// Zustaende, in denen der Daemon den Contract bewertet hat.
const VERDICT_STATES = new Set(['complete', 'blocked', 'failed', 'invalid_contract'])

// Kuerzel je Schrittzustand, fuer die Screenreader-Beschreibung der Spur.
const STEPS_ARIA = { done: 'erledigt', active: 'läuft', todo: 'offen', bad: 'gescheitert' }

// Die Spur eines Vorgangs. `steps` traegt je Schritt einen Zustand:
// done (erledigt), active (dort steht er gerade), todo (kommt noch),
// bad (dort ist er gescheitert).
export function jobPhases(job) {
  const j = job || {}
  const state = String(j.state || '')
  const finished = !!j.finishedAt
  const exit = j.exit === null || j.exit === undefined ? null : Number(j.exit)
  const failed = finished && exit !== null && exit !== 0
  const verdict = VERDICT_STATES.has(state)
  const queued = state === 'queued'
  const moving = state === 'running' || state === 'waiting'
  const answered = (Number(j.completion) || 0) > 0 || finished

  const steps = [
    // 1 angenommen: der Vorgang steht im Ledger. Ein gequeueeter Auftrag ist
    // noch nicht angenommen, sondern wartet auf einen Slot.
    { key: 'angenommen', state: queued ? 'active' : 'done' },
    // 2 unterwegs: ein Worker traegt ihn — belegt durch state oder agentId.
    { key: 'unterwegs', state: moving ? 'active' : (j.agentId || state !== 'queued' ? 'done' : 'todo') },
    // 3 beantwortet: das Modell hat geliefert (Completion-Token oder Ende).
    { key: 'beantwortet', state: moving ? 'todo' : (answered ? 'done' : 'todo') },
    // 4 geprueft: der Daemon hat den Contract bewertet.
    { key: 'geprueft', state: verdict ? (failed ? 'bad' : 'done') : 'todo' },
    // 5 fertig: beendet mit exit 0.
    { key: 'fertig', state: finished ? (failed ? 'bad' : 'done') : 'todo' },
  ]
  // Ein Fehlschlag zieht alle spaeteren Schritte mit: nach einem Abbruch
  // wird nicht weiter "geprueft".
  if (failed) {
    for (const step of steps) {
      if (step.key === 'fertig') break
      if (step.state === 'todo') step.state = 'bad'
    }
  }
  const index = steps.findIndex((s) => s.state === 'active')
  return {
    steps,
    index: index === -1
      ? (steps.every((s) => s.state === 'done') ? steps.length : steps.findIndex((s) => s.state === 'todo'))
      : index,
    failed,
    exit,
  }
}

// Warum wartet ein Vorgang? Die API liefert kein Wartefeld, aber sie liefert
// die Kandidaten: kein Provider, ein gebuchter Schluessel, ein laufender
// Auftrag, ein Abbruchwunsch. Was belegt ist, wird gesagt; was unbekannt ist,
// bleibt "wartet" — geraten wird nicht.
export function waitingReason(job, ctx = {}) {
  const j = job || {}
  const status = ctx.status || {}
  const routing = ctx.routing || {}
  const state = String(j.state || '')

  if (j.cancelRequested) return 'Abbruch angefordert'
  if (state === 'queued') {
    const behind = Number(status.queue) || 0
    return behind > 1 ? 'wartet in der Queue · ' + (behind - 1) + ' davor' : 'wartet in der Queue'
  }
  if (state === 'waiting') {
    if (j.key) {
      const key = (routing.keys || []).find((k) => k.key === j.key)
      if (key && key.cooldownMs) return 'wartet auf ' + j.key + ' · Cooldown ' + key.cooldownMs + ' ms'
      if (key) return 'wartet auf ' + j.key + ' · ' + key.rpm + '/' + key.learnedLimit + ' rpm'
      return 'wartet auf ' + j.key
    }
    if (!j.provider) return 'wartet auf Provider'
    return 'wartet auf Freigabe'
  }
  if (state === 'blocked' && j.error) return String(j.error).slice(0, 80)
  if (state === 'failed' && j.error) return String(j.error).slice(0, 80)
  if (state === 'invalid_contract') return j.error ? String(j.error).slice(0, 80) : 'Contract verletzt'
  return ''
}

// Die Spur als kleine Zeichnung: fuenf Segmente, ein Fill je Phase. Kein
// Text, kein Tooltip-Zwang — die Farbe und die Zahl der gefuellten Segmente
// reichen, um die Entfernung zur Fertigstellung zu sehen.
export function phaseTrack(job) {
  const { steps } = jobPhases(job)
  return '<span class="phases" role="img" aria-label="' +
    esc(PHASE_KEYS.map((k, i) => PHASE_LABELS[k] + ': ' + STEPS_ARIA[steps[i].state]).join(', ')) + '">' +
    steps.map((s) => '<i class="ph ' + s.state + '"></i>').join('') +
    '</span>'
}