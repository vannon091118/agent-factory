// Die Ueberbrung: was passiert, wenn nichts passiert.
//
// Ein Leitstand wartet viel. Ein Auftrag geht an ein Modell, das braucht
// Sekunden; ein Worker belegt seinen Slot; ein Schluessel hat Cooldown. In
// dieser Zeit war die Oberfläche stumm — die Anzeige blieb stehen und der
// Eindruck war: abgestuerzt.
//
// Zwei Sorten von Text, strikt getrennt:
//
//   1. ECHTE Meldungen. Abgeleitet aus dem Status: Warteschlüssel, Queue,
//      Provider, Cooldown, Blocker, Heartbeat. Sie sagen, was wirklich
//      wartet, und stehen in derselben Schrift wie der Strom.
//
//   2. ATMOSPHAERE. Eine erfundene Handlung, damit die Werkstatt lebt,
//      wenn wirklich nichts laeuft. Sie ist als Atmosphaere markiert, sie
//      nennt keine Kennung und sie verschwindet, sobald echte Arbeit
//      eintrifft. Sie behauptet nie, dass etwas passiert.
//
// Die Reihenfolge ist Absicht: erst die echte Meldung, dann die Atmosphaere.
import { waitingReason } from '/ui/phases.js'
import { nameFor } from '/ui/cast.js'

// Wie lange eine Atmosphaere-Zeile stehen darf, bevor die naechste kommt.
const AIR_MS = 7600
// Ab wann eine echte Pause als Pause gilt (statt: der Daemon liefert noch).
const IDLE_MS = 4200
// Ab wann der Manager-Herb als tot gilt. Der Takt selbst liegt bei 30 s
// (config.heartbeatMs) — eine Grenze darunter wuerde den gesunden Leerlauf
// als Ausfall melden.
const HEARTBEAT_DEAD_MS = 75000
// Wie lange ein Fehler als aktuelle Meldung gilt.
const FRESH_MS = 45000

// Die Atmosphaere-Zeilen. Sie reden ueber die Figuren, nicht ueber den
// Betrieb: die Kiste sortieren, den Tee eingiessen, die Brille putzen.
// Keine erfundenen Kennungen, keine erfundenen Ergebnisse.
const AIR = [
  { role: 'orchestrator', text: 'Kuro sortiert die Werkzeugkiste an der Wand.' },
  { role: 'editor', text: 'Yui streicht einen Plan auf der Pinnwand glatt.' },
  { role: 'thinker', text: 'Sora zaehlt Sterne am Fenster.' },
  { role: 'atomizer', text: 'Mio teilt einen grossen Auftrag in kleine Schritte.' },
  { role: 'crosscheck', text: 'Nao vergleicht zwei Notizen Seite fuer Seite.' },
  { role: 'static-analyst', text: 'Hana zaehlt die Kerzen im Regal.' },
  { role: 'team-lead', text: 'Ren stapelt Kisten im Magazin.' },
  { role: 'test-agent', text: 'Rin putzt die Brille auf und setzt sich wieder.' },
  { role: 'department-manager', text: 'Aoi prueft den Wochenplan.' },
  { role: 'editor', text: 'Yui giesst Tee fuer die naechste Schicht ein.' },
  { role: 'orchestrator', text: 'Kuro laesst die Lampe ueber dem Tisch stehen.' },
  { role: 'team-lead', text: 'Ren schiebt eine Kiste zur naechsten Wand.' },
]

// Echte Meldungen, nach Dringlichkeit. Jede Meldung nennt eine Rolle, damit
// die Buehne sie einer Figur zuordnen kann, und einen Grund, damit sie nicht
// nur "wartet" sagt.
function realNotices({ status = {}, routing = {} }) {
  const out = []
  const jobs = status.jobs || []

  // Nur frische Fehler zaehlen als Meldung. Ein Fehler von vor einer
  // Stunde ist Historie — er steht im Strom und in der Akte, aber die
  // Ueberbrung soll den Moment beschreiben, nicht das Protokoll. Sonst
  // blockiert die aelteste Stoerung jede Atmosphaere fuer immer.
  const fresh = Date.now() - FRESH_MS
  for (const job of jobs) {
    const state = String(job.state || '')
    if (state !== 'blocked' && state !== 'failed' && state !== 'invalid_contract') continue
    const at = job.finishedAt ? new Date(job.finishedAt).getTime() : 0
    if (!at || at < fresh) continue
    out.push({
      kind: 'bad',
      role: job.role,
      text: (nameFor(job.role) || job.role) + ': ' + (job.error || state).toString().slice(0, 90),
      jobId: job.id,
    })
  }
  for (const job of jobs) {
    if (String(job.state || '') !== 'waiting') continue
    const reason = waitingReason(job, { status, routing })
    if (reason) {
      out.push({ kind: 'warn', role: job.role, text: (nameFor(job.role) || job.role) + ' · ' + reason, jobId: job.id })
    }
  }

  const beat = status.heartbeatAgeMs
  if (typeof beat === 'number' && beat > HEARTBEAT_DEAD_MS) {
    out.push({ kind: 'bad', role: 'orchestrator', text: 'Der Manager-Herb schlägt seit ' + Math.round(beat / 1000) + ' s nicht.' })
  }

  const cooling = (routing.keys || []).filter((k) => k.cooldownMs)
  for (const key of cooling) {
    out.push({ kind: 'warn', role: null, text: 'Schluessel ' + key.key + ' im Cooldown (' + key.cooldownMs + ' ms).' })
  }

  const queue = Number(status.queue) || 0
  if (queue > 0) {
    out.push({ kind: 'warn', role: null, text: queue + (queue === 1 ? ' Auftrag' : ' Auftraege') + ' in der Queue.' })
  }

  const running = (status.runningJobs || []).length
  if (running > 0) {
    const job = jobs.find((j) => j.id === status.runningJobs[0].id)
    out.push({
      kind: 'live',
      role: job ? job.role : status.runningJobs[0].role,
      text: (nameFor((job && job.role) || status.runningJobs[0].role) || 'Agent') +
        ' arbeitet an ' + String((job && job.id) || status.runningJobs[0].id).slice(-8) +
        ((job && job.contextBytes) ? ' · ' + Math.round(job.contextBytes / 1024) + 'k Kontext' : ''),
      jobId: job ? job.id : status.runningJobs[0].id,
    })
  }

  return out
}

// Der Zustand der Ueberbrung: echte Meldungen, und — nur wenn nichts
// Wahres laeuft — eine Atmosphaere-Zeile, die regelmaessig weiterwandert.
export function createAmbient() {
  let notices = []
  let air = null
  let airAt = 0
  let airIndex = 0
  let lastRealAt = 0

  function update(input) {
    const found = realNotices(input)
    notices = found
    if (found.length) {
      lastRealAt = Date.now()
      air = null
      return
    }
    const now = Date.now()
    // Nach einer echten Pause darf die Atmosphaere erst wieder aufziehen,
    // wenn die Stille auch wirklich eingekehrt ist.
    if (now - lastRealAt < IDLE_MS) {
      air = null
      return
    }
    if (!air || now - airAt > AIR_MS) {
      air = AIR[airIndex % AIR.length]
      airIndex += 1
      airAt = now
    }
  }

  return {
    update,
    get notices() { return notices },
    get air() { return air },
    // Ein Fluestern gehoert an eine Figur. Findet sich keine passende auf
    // der Buehne, bleibt es trotzdem — nur ohne Anker.
    whisper() {
      if (!air) return null
      return { role: air.role, text: air.text, name: nameFor(air.role) || air.role }
    },
  }
}