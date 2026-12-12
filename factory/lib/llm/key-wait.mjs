// Warten auf einen freien Schluessel: endlich, aber mehr als ein Versuch.
//
// A2/O9: Warten ist endlich, aber ein Versuch reicht fuer eine Welle nicht.
// Bei 100 Aufrufen je Minute treffen die ueberzaehligen Anfragen alle am
// Fensterrand auf, und wer dort den Slot verliert, braucht einen zweiten
// Versuch — kein neues Fenster. Deshalb ein Gesamtbudget (`keyWaitCapMs`)
// statt eines einzelnen Versuchs; Versuchsanzahl und Budget halten den Aufruf
// zusammen endlich.
import { trace } from '../trace.mjs'
import { keyWaitCapMs } from './keys.mjs'

const KEY_WAIT_ATTEMPTS = 8
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function createKeyWaiter({ config, jobId, role }) {
  let keyWaits = 0
  let keyWaitSpentMs = 0
  const capMs = keyWaitCapMs(config)
  // Ein 429 ist eine Aussage des Providers: die Route ist gedrosselt und wird
  // nicht dadurch frei, dass man sie wiederholt anfragt. Dort bleibt es bei
  // einem Warteversuch und danach bei der naechsten Route. Mehrere Versuche
  // gelten fuer das volle Fenster vor dem Request (viele Wartende, ein Slot).
  return async function waitForSlot({ error, route, limitSeen }) {
    if (keyWaits >= (limitSeen ? 1 : KEY_WAIT_ATTEMPTS)) return false
    const retryAfterMs = Math.max(50, Number(error.waitMs) || 1000)
    // Der Rest des Budgets ist die Obergrenze fuer diesen Versuch. Ist er
    // aufgebraucht, entscheidet der Fehler wie bisher.
    const waitMs = Math.min(retryAfterMs, capMs - keyWaitSpentMs)
    if (waitMs < 50) return false
    keyWaits += 1
    keyWaitSpentMs += waitMs
    await trace('routing.key_wait', {
      jobId,
      role,
      provider: route.providerId,
      waitMs,
      retryAfterMs,
      capMs,
      verbrauchtMs: keyWaitSpentMs,
      versuch: keyWaits,
      maxVersuche: KEY_WAIT_ATTEMPTS,
      grund: error.message,
    })
    await sleep(waitMs)
    // Kein Ruecksprung auf Route 0: der Wechsel war eine Entscheidung,
    // kein Zwischenstand. Ein Reset verwarf den Fortschritt und liess
    // denselben Aufruf nach dem Warten wieder auf der gedrosselten
    // ersten Route landen (belegt: 56,6 s Wartezeit auf ein 60-s-Fenster,
    // das der Provider laengst mit 429 beantwortet hatte).
    return true
  }
}
