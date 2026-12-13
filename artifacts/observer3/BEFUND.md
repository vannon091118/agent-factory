# Beobachter 3 — Befund

Laufumgebung, kein Umbau. Datum 2026-12-10, Beobachtung 01:29–02:56 UTC.

## Laufumgebung (eigener Port, eigene DB)

| Punkt | Wert |
|---|---|
| Port | `7911` (7717 nicht angefasst, keine Jobs dort) |
| DB (Hauptlauf) | `C:\Users\vanno\AppData\Local\Temp\obs3\run\factory.db` |
| DB (Gegenprobe) | `C:\Users\vanno\AppData\Local\Temp\obs3\run2\factory.db` |
| Log | `C:\Users\vanno\AppData\Local\Temp\obs3\daemon.log` |
| UI-Build | `npm run build:ui` → `factory/ui-dist/l4-app.js` 680,18 kB (gzip 173,82 kB), Exit 0 |
| Start | `node factory/server.mjs` (Vordergrundprozess, `--ensure` nicht benutzt) |
| Health | `{"ok":true,"pid":13124,"port":7911,"db":"…obs3\\run\\factory.db","source":"host"}` |
| Ausgelieferter Pfad | `/` → `factory/ui/l4.html` (statisch), das HTML lädt `/ui/l4-boot.js` und dieses `/ui-dist/l4-app.js` |

`npm run dev:ui` (= `vite`, Library-Build) liefert keine `index.html` und kein `/api`. Das ist bestätigt und kein Hindernis: der Daemon liefert die Oberfläche selbst aus (`factory/server/static.mjs:12-18`).

### Der Baum hat sich während der Beobachtung bewegt

Beim Start war `HEAD = debf27a` und der Baum schmutzig (CHANGELOG.md, docs/ROADMAP.md,
`factory/lib/github/integration.mjs`, `factory/test/github-connector.mjs`, todo.md).
Um **01:38:07 UTC** hat ein anderer Lauf auf der Maschine den Baum gewechselt:

```
git reflog: de9b… HEAD@{2026-12-10 02:38:07 +0100}: checkout … → main
            2699166 HEAD@{2026-12-10 02:38:08 +0100}: merge origin/main: Fast-forward
```

Damit gilt:

- Beobachtungen 01:29–01:38 UTC (Daemonstart, erster fehlgeschlagener Job, Pool-Aufnahme,
  erster erfolgreicher Job) liefen auf `debf27a` mit eigenem UI-Build.
- Ab 01:38 UTC lieferte der Daemon statische Dateien und das gebundelte
  `factory/ui-dist/l4-app.js` (mtime 02:38:08 +0100, identisch mit dem Commit) von `2699166`.
  Der laufende Prozess behielt seine geladenen Servermodule — also eine Mischung.
- Die tragenden Befunde sind deshalb **auf `2699166` gegengeprüft** (siehe „Gegenprobe“ unten):
  alle zitierten Code-Stellen existieren dort unverändert (`orchestrator.mjs:448`,
  `config.js:34-41`, `theme-base.css:2544`).

Gegenprobe auf `2699166`, frische DB, Port 7911:

```
POST /api/jobs {role:thinker} → job-mxgwr32s-51896e
  → failed exit=94 "kein routbares Pool-Modell: …"
Kopfzeile: #m-model = nvidia/nemotron-3.5-super-vl-120b-a12b (abgeschnitten, scrollW>clientW)
           #m-rpm = 0/80, „REQUESTS/MIN · 2 KEYS“
900 px:    .kpistrip .metric .k → WARTESCHLANGE w=0, BLOCKIERT w=0, ENTSCHEIDUNG w=0,
           BOARD-PINGS w=0 bei scrollWidth 68/96/50 → Text überlagert sich
```

Bilder: `shots/90-baseline-1440.png`, `shots/91-baseline-900.png`.

## Ablauf

1. Leere DB, erster Auftrag über `POST /api/jobs` (Rolle `thinker`).
2. Pool war leer → Auftrag scheiterte nach 682 ms.
3. Modell über die UI in den Pool gelegt (Modelle → „Modelle laden (live)“ → „+ Pool“).
4. Zweiter Auftrag lief durch: 35 s, `complete`, exit 0, echtes Modell
   `nvidia/nemotron-3.5-super-vl-120b-a12b`.
5. Zwei Missionen (`small`) gestartet, im Leitstand beobachtet.
6. Daemon hart beendet (taskkill), UI und DB geprüft, neu gestartet.
7. Wiederherstellung und Missionsstand geprüft.

Job-Bilanz der DB am Ende: 12 `complete`, 3 `complete_with_errors`, 3 `failed`, 2 `cancelled`.

## Die zehn Funktionen

| # | Funktion | Zustand | Beleg | Bild | Code-Stelle |
|---|---|---|---|---|---|
| 1 | Auftrag → Zerlegung → Delegation → Ausführung → Prüfung → Abnahme | **sichtbar und falsch** (nur bis Stufe 2/7 gesehen; Abnahme nie erreicht) | Kette orchestrator → department-manager → team-lead → code-searcher/code-researcher in `events`: `job.queued`, `tool.call dispatch_job` (#430, #431), Rollen in `/api/jobs`; Missionsstufen `plan:complete` (9 m 52 s), `plan-review:blocked` | `shots/40-mission-01-t6s.png`, `shots/74-blocked-forum.png` | `factory/lib/mission.mjs:126` (startMission), `MISSION_STAGES` |
| 2 | Kein Abschluss ohne Contract, Evidenz, offene Kindjobs | **sichtbar und richtig** (Gate feuert) | `events` #39 `job.end … "contractOk":true`; Gegenprobe: job-mxgwdiyl endet `INVALID_CONTRACT` (326 s) in der Vorgänge-Tabelle | `shots/75-blocked-vorgaenge.png` | `contract`-Objekt in `/api/jobs/<id>` (role/status/summary/evidence/scope/acceptance/plan/board) |
| 3 | Leitstand zeigt laufenden Betrieb | **sichtbar und richtig** | KPI „IM WERK thinker · aa80ae“, Dock „läuft: Sora · …“, Team-Status AKTIV, Bühnenfigur mit Aktivität; `manager.heartbeat`, `routing.pick/done` im Strom | `shots/22-job-t12s.png`, `shots/50-gilde-1440.png` | `factory/web/Topbar.jsx:20-35`, `StageIsland` |
| 4 | Freigaben: Antrag sichtbar, Entscheidung wirkt, ohne Freigabe kein Terminal-Job | **nicht erreichbar** | Klick auf „Freigaben“ → Toast `Keine offene Freigabe.`; in der ganzen Laufzeit entstand kein sichtbarer Freigabe-Antrag (`permission_requests` leer). Entscheidung wirkt nur per API: `POST /api/jobs/<id>/release {scope:"edit"}` setzt `approvals:["edit"]` | `shots/56-freigaben-klick.png` | `factory/ui/store.js:1530` (openLatestRelease), `factory/server/routes/flow.mjs:257` |
| 5 | Forum als Chronologie aus der Event-Kette | **sichtbar und falsch** | Thread `thread-mxgwep4b-75ffd0` Autor `vannon` existiert, `board.post` #981; in der Ansicht sind Chips kurz inkonsistent („1 THREADS · 1 OFFEN“ bei „ALLE 0“), und der Missionsbericht-Text liegt über dem Stufen-Text | `shots/60-forum-thread-1440.png`, `shots/80-forum-offen.png` | `factory/web/BoardPanel.jsx:105-120`, `factory/web/MissionPanel.jsx:132-155` |
| 6 | Gilden-/Cast-Seite: eine Identität je Rolle, XP, Rivalität | **sichtbar und falsch** | Sidebar „Pool 30 · Team 12/12“ mit 12 Namen und EP; im selben Bild Forum „TEAM-STATUS 20 Rollen aktiv“ mit anderer Namensliste (Kuro, git-integrator … Jenova); Cast-Modal meldet für Shinon „Kein Ausführungsmodell im Pool; Legacy-Jobs warten auf eine Route“, während Jobs mit Modell liefen | `shots/50-gilde-1440.png`, `shots/53-freigaben-1440.png` | `factory/web/GuildPanel.jsx:95-126`, `factory/web/GuildHall.jsx:166` |
| 7 | Modelle/Routing: Pool je Provider, Keys trennbar, Routing begründbar | **sichtbar und falsch** | `/api/pool` meldet korrekt `totals {models:1, enabled:1, providers:1}`; der Drawer zeigt gleichzeitig „IM POOL 1“ und „Pool gesamt: 0 / 0 Modelle routbar · 0 Provider · 0 free“. Routing selbst ist belegt: `routing.pick`/`routing.done` je Key (`nvidia#key#0/#1`) mit Latenz und Modell | `shots/21-modelle-pool.png`, `shots/51-routing-1440.png` | `factory/ui/config.js:34-41` (poolLine einmal berechnet, paintPool aktualisiert sie nicht) |
| 8 | Fehler sichtbar: Key, toter Provider, hängender Job, Absturz | **sichtbar und richtig** (mit Lücke) | Leerer Pool: Job `failed` mit „kein routbares Pool-Modell …“ in Vorgänge-WARTEGRUND (682 ms). Absturz: nach `taskkill` zwei Jobs `failed` mit „Daemon abgebrochen“, KPI „BLOCKIERT 2 / ENTSCHEIDUNG 2“. Lücke: `/api/github/repos` 401 nur in der Browser-Konsole, nicht in der Oberfläche | `shots/12-vorgaenge-tabelle.png`, `shots/73-nach-neustart.png`, `shots/74-blocked-forum.png` | `factory/lib/orchestrator.mjs:448` (Fehlertext), `daemon.recover` #1082 |
| 9 | 1440 und 900 px lesbar, kein abgeschnittener Text | **sichtbar und falsch** | 1440: Modellname in der Kopfzeile abgeschnitten (`scrollW 232 / clientW 87` → „nvidia/nemotr…“); Missionsberichte liegen über dem Stufen-Text. 900: KPI-Beschriftungen „WARTESCHLANGE / BLOCKIERT / ENTSCHEIDUNG“ liegen übereinander, Missions-Eingabe kollabiert („Nac…“), Knöpfe „senden/fortsetzen/abbrechen“ überlappen | `shots/01-start-1440.png`, `shots/54-gilde-900.png`, `shots/81-forum-offen-900.png` | `factory/ui/theme-base.css:2544-2546` (Breakpoint `max-width: 899px`, Kommentar: „bei exakt 900 px gilt der Desktop-Stand“), `.kpistrip` `overflow:hidden` Zeile 159 |
| 10 | Neuer Betreiber in wenigen Minuten zu laufendem Leitstand | **sichtbar und falsch** | Nach `npm run build:ui` und Start ist die Oberfläche in ~5 s da (2 s Daemon, 3 s Seite). Aber: erster Auftrag scheitert sofort, obwohl die Kopfzeile ein Modell und „2 KEYS“ anzeigt und der Drawer „2 verfügbar“ meldet; erst nach Modelle → laden → „+ Pool“ läuft Arbeit (735 s nach Start) | `shots/10-nach-failed-start.png`, `shots/21-modelle-pool.png` | `factory/lib/orchestrator.mjs:448`, Pool-Auswahl `factory/lib/model-catalog.mjs` |

## Der Absturz, mit Zeit

- 01:49:40 zwei Jobs `running` (orchestrator, department-manager).
- 01:51:0x `taskkill /F` auf die Daemon-PID. Browser: `ERR_CONNECTION_REFUSED`, keine Seite (die Oberfläche kommt vom Daemon selbst).
- 01:51:16 Neustart, `daemon.recover {"jobs":2}`, `recovery.observed`.
- Beide laufenden Jobs: `failed`, Fehler „Daemon abgebrochen“. Beide Missionen: `blocked`
  (Stufe 2/7 mit „Job exit 95, Baumfehler 1, Gatefehler 0“).
- Der Absturz ist in der Oberfläche sichtbar (BLOCKIERT 2, ENTSCHEIDUNG 2, Stufe BLOCKED mit Grund,
  Knopf „fortsetzen“). Er heilt sich aber nicht selbst: Wiederaufnahme ist eine Handentscheidung.

Hänger: keiner. Langsam ja — die Planungsstufe einer `small`-Mission brauchte 9 m 52 s und erzeugte
zehn Jobs (orchestrator, 2× department-manager, 3× team-lead, 2× code-searcher, code-researcher, thinker).

## Drei Stellen, die einen Fremden zuerst wegschicken

1. **Der erste Auftrag scheitert, während die Kopfzeile ein Modell zeigt.** „MODELL nvidia/…“
   neben „REQUESTS/MIN · 2 KEYS“, Pool leer, Job nach 682 ms tot mit „kein routbares Pool-Modell“.
   Das ist ein Widerspruch auf dem ersten Bildschirm. Beleg: `shots/10-nach-failed-start.png`,
   `shots/12-vorgaenge-tabelle.png`.
2. **Der Leitstand ist bei 900 px unlesbar.** KPI-Beschriftungen übereinander, Missionsberichte
   über dem Stufen-Text, zusammengequetschte Knöpfe. Der CSS-Kommentar behauptet das Gegenteil.
   Beleg: `shots/54-gilde-900.png`, `shots/81-forum-offen-900.png`.
3. **`small` heißt nicht klein.** Eine Auftragszeile „Prüfe, ob README existiert“ erzeugt zehn Jobs,
   kostet ~10 Minuten pro Stufe und wird beim ersten Daemon-Abbruch zur blockierten Mission.
   Beleg: Job-Liste oben, `shots/74-blocked-forum.png`.

## Grenzen dieses Berichts

- Kein Test mit abgelehntem Key oder abgeschaltetem Provider: dafür hätte ich `factory/.env`
  oder die Key-Dateien ändern müssen. Das ist hier verboten. Status: **UNVERIFIED**.
- Keine Freigabe über die Oberfläche erteilt (es gab keinen Antrag). Nur der API-Weg ist belegt.
- Kein Docker, kein `npm test`, kein `test:deep`.
- Der Daemon auf 7911 wurde nach der Beobachtung beendet; DB, Logs und Bilder bleiben
  unter `C:\Users\vanno\AppData\Local\Temp\obs3\` bzw. `artifacts/observer3/shots/`.
