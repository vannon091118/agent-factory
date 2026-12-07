// Die eine Wahrheit ueber Job-Exit-Codes. Vorher fiel alles, was nicht
// Kapazitaet war, auf 99 zusammen: Route-Erschoepfung, Kontextbudget, jeder
// unbehandelte Fehler. Eine Zahl mit vier Bedeutungen kann keine Stelle
// gezielt behandeln — also gibt jeder Grund seinen eigenen Code.
//
// Belegung (Aenderungen brauchen einen neuen Code, keine Umdeutung):
//   3   Kapazitaet: kein Schluessel (`no_key`) oder alle gesperrt (`keys_busy`)
//   93  Kontextbudget: `context_overflow` — der Prompt passt nicht mehr
//   94  Route erschoepft: `no_pool_model` — kein routbarer Kandidat im Pool
//   95  Contract ungueltig — BESTEHEND, nicht recyceln: `job-ledger.mjs:30` und
//       `metrics.mjs:20` zaehlen 95 als Contract-Reject, `orchestrator.mjs`
//       schreibt es bei `contractError`. Eine Umdeutung auf das Budget wuerde
//       die Reject-Rate verfaelschen.
//   92  nicht gestartet: Guard/Queue (stale Revision, terminaler Parent,
//       Rollen-Whitelist). 98 bleibt aussschliesslich der Nutzerabbruch —
//       eine Zahl mit zwei Bedeutungen kann die UI nicht klassifizieren.
//   96  Delegationslimit/Rundenlimit (blocked)
//   97  Fehler im Job-Koerper (runJob-Fehlerpfad)
//   98  vom Nutzer abgebrochen
//   99  unbehandelter Fehler — und derselbe Code bei der Crash-Recovery beim
//       Daemon-Start (`orchestrator.mjs`), damit "abgebrochen" und "unerwartet"
//       nicht wie Erfolg aussehen.
export const JOB_EXIT = Object.freeze({
  capacity: 3,
  contextOverflow: 93,
  routeExhausted: 94,
  contractInvalid: 95,
  blockedBeforeStart: 92,
  delegationLimit: 96,
  jobError: 97,
  cancelled: 98,
  unexpected: 99,
})

// Klassifikation an genau einer Stelle. Der Aufrufer soll nicht raten, welche
// error.code zu welchem Exit gehoert.
export function exitForError(error) {
  switch (error?.code) {
    case 'no_key':
    case 'keys_busy':
      return JOB_EXIT.capacity
    case 'context_overflow':
      return JOB_EXIT.contextOverflow
    case 'no_pool_model':
      return JOB_EXIT.routeExhausted
    default:
      return JOB_EXIT.unexpected
  }
}
