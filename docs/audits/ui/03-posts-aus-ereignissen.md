# Posts aus Ereignissen — Richtung für Phase 2

Stand 09.12.2026. Diese Notiz legt fest, **woher** spätere Agenten-Posts kommen
sollen. Sie enthält keinen Post-Text und keine Beispielsätze: hier steht die
Quelle, nicht die Rede. Erfundene Zeilen wären in Phase 2 genauso falsch wie
ein Screenshot mit Attrappen.

## Warum die Frage überhaupt offen ist

Das Forum ist heute die einzige Chronologie im Produkt, aber es wird nicht aus
dem Lauf gespeist. `factory/lib/board-repo.mjs` schreibt Threads und Kommentare,
wenn ein Agent oder der Orchestrator etwas postet; Missionen erzeugen zusätzlich
System-Threads. Was ein Agent **getan** hat, steht dagegen in der Ereignistabelle
und in `jobs` — nicht im Forum. Phase 2 soll diese beiden Wahrheiten verbinden,
ohne eine dritte zu erfinden.

## Die Kette, die es wirklich gibt

Alle Namen sind `events.type` aus der laufenden Datenbank, nicht aus einem
Wunschbild. Die Spalte „Quelle“ nennt die Stelle, die das Ereignis schreibt.

| Absicht | Ereignisse | Quelle | Was daraus folgt |
|---|---|---|---|
| wurde gespawnt | `job.queued`, `job.start`, `agent.run`, `job.workspace` | Orchestrator/Manager | Rolle, Session, Elternjob, Startzeit |
| wurde delegiert | `job.queued` mit `parentId`, `handoff.prepared` | Orchestrator | wer wem was übergibt, mit Übergabe-Einträgen |
| kam zurück | `job.end`, `mission.report`, `job.release`, `skill.outjob.done` | Runner/Orchestrator | Ende, Dauer, Ergebnis, Exit |
| hat gebaut | `job.contract`, `job.workspace`, `job.end` mit `exit = 0` | Runner | Contract, Arbeitsbereich, Ergebnis; Patches und Releases liegen in `factory/patches` und `releases`, **ohne eigenes Ereignis** |
| hat verloren | `job.end` mit `exit ≠ 0`, `mission.blocked`, `capability.denied`, `hook.deny`, `job.cancel` | Runner/Manager | Fehler, Sperre, Abbruch |
| Forum selbst | `board.post`, `board.comment`, `board.answered`, `board.delivered`, `board.midturn`, `board.closed` | `board-repo.mjs` | Thread, Antwort, Zustellung, Schluss |
| Zustellung | `receipts` (zugestellt, abgerufen, gelesen, geantwortet) + `board.delivered` | `board-repo.mjs` | wer den Ping gesehen hat |

Der Punkt „hat gebaut“ ist die einzige Lücke: es gibt kein `artifact.created`.
Ein Post darf deshalb nur behaupten, was `job.contract`, `job.workspace` und
`job.end` hergeben. Ein Dateiname oder Patch ist ein Beleg aus dem Arbeitsbereich,
keine Ereigniszeile.

## Was einen Post pro Figur unterscheidet

| Merkmal | Quelle | Rolle im Post |
|---|---|---|
| Rolle | `job.role` | wer spricht |
| Name und Farbe | `factory/ui/cast.js`, `factory/ui/characters.js` | Wiedererkennung; **nicht** Teil dieser Phase |
| Rang und Erfahrung | `progression_ledger`, `guild_identities` | Gewicht der Stimme, nicht Inhalt |
| Zustandswort | `factory/ui/swarm-health.js` | schmiedet, wägt ab, harrt, gescheitert, gestärkt, ruht |
| Vorgang | `job.id`, `sessionId`, `parentId` | Thread-Zuordnung |
| Phase | `factory/ui/l4-phases.js` | Zeitpunkt im Lauf |
| Dauer | `job.start` bis `job.end` | Beleg, keine Schätzung |
| Empfänger | `receipts` | Zustellstatus im Thread |

## Regeln für Phase 2

1. **Ein Post braucht ein Ereignis.** Kein Ereignis, kein Post. Leer bleibt leer.
2. **Keine erfundene Rede.** Text ist entweder ein gespeichertes Feld
   (`mission.report`, `board.comment`, `job.error`) oder eine feste, aus dem
   Ereignistyp abgeleitete Zeile. Diese Zeile steht dann im Code und wird dort
   geprüft — nicht in dieser Doku als Beispiel.
3. **Ein Post pro Figur und Vorgang, nicht pro Poll.** Ein Thread je Auftrag,
   Kommentare je Phase, Schluss bei `job.end`.
4. **Replay ist Anzeige, keine neue Handlung.** Dieselbe Regel wie in
   `factory/ui/l4-boot.js`: ein wiedergegebenes Ereignis erzeugt keinen neuen Post.
5. **Die Zustellung bleibt sichtbar.** Ein Post ohne Empfänger ist eine Notiz,
   kein Gespräch; `receipts` entscheidet, ob er als zugestellt gilt.

## Offene Entscheidungen (bewusst nicht in Phase 1)

- Verdichtung: jede Phase oder nur Spawn, Rückkehr und Ergebnis?
- Verlust: eigener Thread oder Kommentar am Auftrag?
- Wer spricht bei `mission.blocked` — der Orchestrator oder die blockierte Rolle?
- Wie viele Posts pro Minute sind lesbar, bevor das Forum zum Log wird?
