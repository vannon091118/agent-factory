// Die Handler der Outbox. Bewusst wenige, und keiner erfindet Zustand:
//
// - `job.end` ist das Sicherheitsnetz fuer einen verlorenen Weckruf. Der
//   schnelle Pfad (runJob -> wakeParent) und der Heartbeat bleiben die
//   Primaerquelle; hier wird nur ein Job eingesammelt, dessen Ende laenger
//   zurueckliegt und dessen Parent immer noch wartet. Ohne die Altersgrenze
//   wuerde der Handler dem Heartbeat die Provenienz wegziehen und in Tests
//   (und im Betrieb) als zweiter Wecker auftreten.
// - `daemon.recover` zaehlt nach einem Neustart, was tatsaechlich noch laeuft.
//   Es schreibt keinen Job-Zustand; das ist B6 (Reconciliation).
//
// Board-Pings haben absichtlich keinen Handler: sie werden ueber den
// Activity-Cursor zugestellt (siehe manager.drainBoardWakes). Zwei Wege fuer
// dieselbe Zustellung waeren genau die parallele Wahrheit, die der Plan
// verbietet. Sie werden vom Dispatcher als `ignored` geschlossen.
import { all, get } from '../db.mjs'
import { trace } from '../trace.mjs'
import { wakeParent } from '../orchestrator/manager.mjs'
import { registerHandler } from './dispatcher.mjs'

// Ein Job-Ende, das aelter ist als das hier, gilt als "Weckruf verloren".
// Darunter hat der Heartbeat den Parent laengst selbst geweckt.
export const ORPHAN_WAKE_MS = 60_000

registerHandler('job.end', async (event) => {
  const jobId = event.data?.jobId
  if (!jobId) return { skipped: 'kein jobId' }
  const job = get('SELECT id, parent_id, state, finished_at FROM jobs WHERE id = ?', jobId)
  if (!job) return { skipped: 'job unbekannt' }
  if (!job.parent_id) return { skipped: 'wurzel' }
  const parent = get('SELECT id, state FROM jobs WHERE id = ?', job.parent_id)
  if (!parent || parent.state !== 'waiting') return { skipped: 'parent nicht wartend' }
  const finished = job.finished_at ? new Date(job.finished_at).getTime() : 0
  if (finished && Date.now() - finished < ORPHAN_WAKE_MS) {
    return { skipped: 'frisch — Heartbeat ist zustaendig' }
  }
  const woken = await wakeParent(job.parent_id, 'event.job.end')
  return { woken }
})

registerHandler('daemon.recover', async (event) => {
  const running = Number(all(`SELECT id FROM jobs WHERE state = 'running'`).length)
  const waiting = Number(all(`SELECT id FROM jobs WHERE state = 'waiting'`).length)
  await trace('recovery.observed', {
    seq: event.seq,
    vom_start: Number(event.data?.jobs) || 0,
    running,
    waiting,
  })
  return { running, waiting }
})
