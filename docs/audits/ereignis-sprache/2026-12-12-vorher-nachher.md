# Ereignis und sichtbare Zeile — Messung auf einem echten Lauf

Stand: 2026-12-12 · Zweig `feat/ereignis-sprache` · Basis `0ddcf95` · Datenbank `factory/test/.tmp/demo.db`
Erzeugt von `docs/audits/ereignis-sprache/messung.mjs`; die Zeilen sind Rohdaten aus `events`, keine Beispiele.

| Kennzahl | vorher | nachher |
|---|---:|---:|
| Ereignisse gelesen | 28 | 28 |
| Ereignistypen | 17 | 17 |
| Zeilen in Sprachform | 0 | 28 |
| Zeilen als Aufzaehlung | 28 | 0 |
| leere Zeilen | 7 | 0 |

## Je Ereignistyp

| Typ | vorher (echt) | vorher | nachher (echt) | nachher |
|---|---|---|---|---|
| `orchestrator.persistent` | orchestrator | Aufzaehlung | Shinon ist als fester Platz besetzt. | Sprache |
| `art_director.persistent` | *(leer)* | Aufzaehlung | Mira ist als fester Platz besetzt. | Sprache |
| `legacy.team` | *(leer)* | Aufzaehlung | Das feste Team ist mit 5 Rollen besetzt. | Sprache |
| `gitqa.team` | *(leer)* | Aufzaehlung | Das feste Team ist mit 4 Rollen besetzt. | Sprache |
| `daemon.start` | Schmiede-Daemon synchronisiert und einsatzbereit | Aufzaehlung | Die Fabrik ist gestartet und nimmt Arbeit an. | Sprache |
| `capabilities.sync` | Fähigkeits- & Modellregister abgeglichen | Aufzaehlung | Die Fabrik hat die Liste der Modelle und ihrer Fähigkeiten abgeglichen. 22 Einträge sind jetzt bekannt. | Sprache |
| `http.listen` | Leitstand lauscht am Takt — Werkbänke bereit | Aufzaehlung | Die Fabrik ist auf diesem Rechner erreichbar und bereit für Aufträge. | Sprache |
| `job.queued` | job-mxk28yf1-4d73da  Neuer Auftrag für thinker eingereiht | Aufzaehlung | Ein Auftrag für Sora ist eingegangen und wartet auf einen freien Platz. Erst wenn Arbeit frei wird, beginnt die Rolle. | Sprache |
| `stage.timing` | job-mxk28yf1-4d73da  thinker | Aufzaehlung | Sora hat den Abschnitt „Warten auf einen freien Platz“ beendet. | Sprache |
| `agent.run` | job-mxk28yf1-4d73da  thinker | Aufzaehlung | Sora hat den Auftrag übernommen und arbeitet daran. | Sprache |
| `job.end` | job-mxk28yf1-4d73da  Lauf beendet: failed (Exit 94) | Aufzaehlung | Sora hat den Auftrag abgebrochen, weil kein Modell verfügbar war. Ohne fertigen Auftrag fehlt dieser Schritt im Ergebnis. Ordne der Rolle ein Modell zu, dann kann der Auftrag neu starten. | Sprache |
| `event.dispatch` | *(leer)* | Aufzaehlung | Die Fabrik hat 1 Meldung zugestellt und 5 übersprungen, weil sie schon erledigt waren. | Sprache |
| `board.post` | thread-mxk28zdz-034b16  harvest eröffnet eine Frage im Forum | Aufzaehlung | Harvest hat eine Frage im Forum geöffnet. | Sprache |
| `board.delivered` | thread-mxk28zdz-034b16  crosscheck | Aufzaehlung | Harvest hat Jenova eine Frage geschickt. | Sprache |
| `board.comment` | thread-mxk28zdz-034b16  crosscheck antwortet im Forum | Aufzaehlung | Jenova hat im Forum geantwortet. Der Wortlaut ist „Reicht für den MVP: context + task sind unveränderlich im job.json“. | Sprache |
| `board.answered` | thread-mxk28zdz-034b16  crosscheck antwortet im Forum | Aufzaehlung | Jenova hat im Forum geantwortet. Der Wortlaut ist „Reicht für den MVP: context + task sind unveränderlich im job.json“. | Sprache |
| `manager.heartbeat` | *(leer)* | Aufzaehlung | Der Leitstand ist wach und hält 11 Meldungen im Blick. | Sprache |
