# Agent Factory — offene Arbeit

Stand: 2026-12-07. Dieses Dokument führt **offene** Arbeit und den aktuellen
Stand. Abgeschlossene Aufträge, Belege und die Chronologie stehen in
[`MILESTONES.md`](MILESTONES.md) — Archiv, keine Aufgabenliste.

## Mission 07.12.2026: Agentenbüro und adaptiver Eingang

Stand: 07.12.2026. Der Direktkanal ist keine Missionsmaschine mehr: die
Eingangsleiter entscheidet, ob Kuro antwortet, ein kurzer Job mit passender
Rolle läuft oder eine Mission startet.

| # | Aufgabe | Ort | Akzeptanz | Status |
|---|---|---|---|---|
| 1 | Adaptive Rolle | `factory/lib/intake/classify.mjs`, `factory/lib/intake.mjs` | Test-, Recherche-, Plan- und Editieraufträge wählen `test-agent`, `code-searcher`/`researcher`, `thinker` oder `editor`; explizite Rolle gewinnt | geprüft |
| 2 | Direktkanal | `factory/ui/store.js`, `factory/web/OrchestratorChatPanel.jsx`, `DockComposer.jsx` | `/api/intake` statt pauschalem `startMission`; Chat-Antwort erscheint als Kuro-Nachricht ohne Job | implementiert, Browser nicht durchgeklickt |
| 3 | Arbeitsform | `missions.work_shape`, `factory/lib/mission.mjs`, `mission/stages.mjs`, `MissionPanel.jsx` | `small`/`standard`/`deep` in jedem Stufenprompt; Plan bleibt Stufenwahrheit; Scope-Revision und Migration korrigieren lange `small`-Zeilen | geprüft (`test:intake` 52/52, `test:contract:plan` 26/26) |
| 4 | Büro-Sicht | `OrchestratorChatPanel.jsx`, `theme-base.css`, Rail/Dock-Label | Anwesende Agenten aus laufenden Jobs, Direktantworten ohne erfundene Aktivität | implementiert, UI-Build grün |
| 5 | Push-Wahrheit | `factory/lib/release/git.mjs` | Nach dem Push wird der Remote-Ref per `ls-remote` gegen `HEAD` geprüft; kein Erfolg aus Exit 0 allein, unverifizierte Alt-Einträge zählen nicht | geprüft (`test:release:local` 21/21, lokales Bare-Repo) |

## Mission 07.12.2026: Gilde und Team

Stand: 07.12.2026. Der Model-Pool ist eine Gilde: jede Provider/Modell-Kombination
hat eine Identität, das Team sind sechs daraus abgeleitete Slots.

| # | Aufgabe | Ort | Akzeptanz | Status |
|---|---|---|---|---|
| 1 | Gilden-Wahrheit | `factory/lib/guild.mjs`, `factory/lib/db/schema.mjs` | `guild_identities`, `guild_lines`, `guild_team`; stabile IDs, Name/Icon/Rolle/Ton/Skills; XP aus Ledger, Score aus `model_scores` | geprüft |
| 2 | Team-Auswahl | `factory/lib/guild.mjs` | Sechs Slots, Rollen-Vielfalt zuerst, dann Score aus XP, Router-Treue, sauberen Jobs und Frische; nachvollziehbarer `reason` | geprüft |
| 3 | Pool und Verdichtung | `factory/lib/guild.mjs` | Cap 100 pro Identität, deterministische Kompression, ein optionaler LLM-Outjob, CSV-Export | geprüft |
| 4 | HTTP | `factory/server.mjs` | `GET /api/guild`, `GET /api/guild/:id/pool`, `POST /api/guild/{compress,outjob}`; `guildRead` in `protectedRead` | geprüft |
| 5 | UI | `factory/web/GuildPanel.jsx`, `TeamGrowth.jsx`, `GuildLevelPopup.jsx`, `BuehnenText.jsx`, `Letters.jsx` | Sidebar mit Team und Pool, sechs Bühnen-Slots, echte Level-Aufstiege, Gilden-Texte zuerst | implementiert |
| 6 | Icons | `factory/shared/guild-icons.mjs`, `factory/web/GuildIcon.jsx` | 16 gemeinsame SVG-Pfade, kein Icon-Duplikat in der UI | geprüft |
| 7 | Test und Doku | `factory/test/guild.mjs`, `factory/test/suites.mjs`, `docs/ARCHITEKTUR.md` | `test:guild` 35/35, Gate-Suite, 105 Module und alle Anker grün | geprüft |

## Mission 07.12.2026: Identitäten, Bühne und B-Integration

Stand: 07.12.2026. Der Schnitt verbindet den Contract mit der Bühne: jede
abgeschlossene Rolle schreibt eine Identitätszeile, der Leitstand zeigt sie.

| # | Aufgabe | Ort | Akzeptanz | Status |
|---|---|---|---|---|
| 1 | Identitäts-Wahrheit | `factory/lib/identities.mjs`, `factory/identities.csv`, SQLite | Neun Rollen, Ton-Templates, Status-Dialog, Idle-Satz, CSV-Export; `test:identities` 25/25 | geprüft |
| 2 | Contract-Feld und Hook | `factory/lib/domain/contract.mjs`, `factory/lib/orchestrator.mjs` | Optionales `stageText` (≤ 280) normalisiert; `recordTurnIdentity` nach `saveAgentStatus` bei `complete`/`complete_with_errors` | geprüft |
| 3 | Pool und Outjob | `factory/lib/identities.mjs` | Cap 100 pro Rolle, deterministische Kompression, ein LLM-Outjob; Redundanz runter, Variation rauf | geprüft |
| 4 | Vanilla-Bühne | `factory/ui/buehne.js`, `app.js`, `theme.css` | Stage-Karte an `#p-net`, Level-Popups aus `progression.roles`, Briefe aus Board-Kommentaren und `job.delegated` | implementiert |
| 5 | React-L4 | `factory/web/*.jsx`, `factory/ui/l4.html`, `factory/ui-dist/l4-app.js` | `BuehnenText`, `LevelPopup`, `Letters`; Build grün, L4 ist unter `/` Standard, `/klassik` bleibt erreichbar | implementiert |
| 6 | B kanonisch | `factory/contracts/stage-*`, `docs/ARCHITEKTUR.md` in B | Contracts mit Bühnen-Abschnitt; A's Architektur als kanonische Funktionsbeschreibung kopiert | geprüft |
| 7 | Doku im Baum | `docs/ARCHITEKTUR.md`, `README.md`, `factory/ui/DESIGN.md` | `docs-architektur` grün: 104 Module, 43 UI-Module, alle Anker | geprüft |
| 8 | Neues Design als Standard | `factory/server.mjs`, `factory/ui/l4.html`, `factory/ui-dist/l4-app.js` | `/` liefert L4; `/klassik` und `/index.html` bleiben als alter Leitstand erreichbar; im Browser geprüft (L4-Titel, Klassik lädt) | geprüft |
| 9 | Fehlende Funktionen | `factory/web/GithubPanel.jsx`, `TeamGrowth.jsx`, `factory/ui/l4-performance.js` | GitHub-Drawer mountet den bestehenden Konnektor (OAuth-Status korrekt), Team-Wachstum zeigt 9 Rollen, Puls zeigt FPS/Heap/Profil | geprüft |
| 10 | Mobile Ansichten | `factory/ui/theme-l4.css` | Unter 900/560 px: kein Body-Overflow, GitHub in der Sidebar, Bühnen-Karte und Teamliste lesbar; bei 390 px im Browser geprüft | geprüft |
| 11 | Einheitliche B-Optik | `factory/ui/theme-base.css`, `theme.css`, `theme-l4.css`, `fonts.css` | Klassik und L4 importieren dieselbe B-Basis und laden Cinzel, Plus Jakarta Sans, JetBrains Mono lokal als WOFF2; Klassik behält 4-Zonen-Raster, Dock und Bühne; responsive 390, 899, 900 und 1440 px grün | geprüft |

## Mission 07.12.2026: Blocker, Contracts, Projektion, Performance

Stand: 07.12.2026. Jede Zeile ist eine Aufgabe aus dem Auftrag, mit dem
Nachweis, an dem sie gemessen wird. Status wird beim Abschluss gesetzt:
`offen` → `in Arbeit` → `implementiert` → `geprüft`. „Geprüft“ heißt: ein
Befehl lief grün, nicht „sieht gut aus“.

| # | Aufgabe | Ort | Akzeptanz | Status |
|---|---|---|---|---|
| 1 | Push ohne Remote sauber überspringen | Release-Service, Stage 7 | Ohne Remote kein Fehlschlag der Mission; lokal committet, Push als übersprungen vermerkt | geprüft |
| 2 | Stage-Contracts angleichen | `factory/contracts/output.json`, `factory/lib/mission/stages.mjs` | Plan-Contract und Laufzeit nennen dieselben Stufen/Rollen; Test hält die Liste | geprüft |
| 3 | JSON-Templates für 5 Rollen | `factory/contracts/output.json`, `factory/lib/domain/contract.mjs` | Jede der 5 `requiredByRole`-Rollen hat ein maschinenlesbares Template mit Scope und Abnahme | geprüft |
| 4 | Decay/R7 entscheiden | `factory/lib/weighting.mjs` | Entweder implementiert (mit Test) oder als verbindliche Gap-Notiz dokumentiert — keine halbe Notiz | geprüft |
| 5 | Factory-Schreibpfade prüfen | `factory/lib/paths.mjs`, `factory/lib/tools.mjs` | Schreibpfade sind eine Quelle; blockierte Pfade liefern einen klaren Grund, keinen stillen Fehlschlag | geprüft |
| 6 | GitHub-OAuth im Leitstand | `factory/ui/github.js`, `factory/lib/github/*` | Verbinden, Repo, Worktree über die echten Routen; Token nie im Body; offene echte Rechte ehrlich benannt | geprüft |
| 7 | Projektion kalibrieren | `factory/ui/projection.js` | Vorhersage gegen reale Event-Sequenz geprüft; Abweichung benannt und behoben | geprüft |
| 8 | Performance-Profile unter Last | `factory/ui/performance.js` | AUTO/FULL/SPAR/NOT, Degradation, `reducedDurationMs`, `syncChildren()` bei Burst geprüft und nachjustiert | geprüft |

## UI-Polish 07.12.2026: Leitstand gegen main

Stand: 07.12.2026. Geprüft wurde die Verkabelung der Oberfläche auf
`feat/living-studio-ui` gegen `origin/main` (0 Rückstand). Die Sichtprüfung
lief in einem eigenen Daemon auf Port 7817, damit der laufende Leitstand auf
7717 unangetastet bleibt.

| # | Befund | Ort | Nachweis |
|---|---|---|---|
| 1 | `hidden` war wirkungslos: `.panel { display:flex }` schlug das Attribut, die Werkbank hing als 3-px-Streifen im Raster | `factory/ui/theme.css` | sichtgeprüft (7817) |
| 2 | Werkbank (Taste 6) rief `get()` auf, das nur eine Methode des Rückgabeobjekts ist — stiller `ReferenceError`, das Panel blieb leer | `factory/ui/performance.js` | Test `workbench_paints_rows` + `workbench_stop_halts_ticks` |
| 3 | Team-Detail blieb beim Aufklappen leer, weil `paintTeam` nur bei geänderter Signatur schreibt; beim Wiederöffnen stand der alte Stand | `factory/ui/app.js` | sichtgeprüft (Aufklappen, Schließen, erneut Öffnen) |
| 4 | Freigaben ohne offene Freigabe: korrekt (Toast statt leerem Fenster) | `factory/ui/release.js` | sichtgeprüft (Toast) |
| 5 | Lane-Badge, Job-Akte und GitHub-Drawer: verkabelt | `factory/ui/app.js`, `drawer.js`, `github.js` | sichtgeprüft (Badge, Drawer, Status) |
| 6 | Werkbank bei 375 px: Breite aus `100vw` ließ das Overlay schief stehen (4 px links, 24 px rechts) | `factory/ui/theme.css` | sichtgeprüft (375 px: 14 px beidseitig, kein Overflow) |
| 7 | FPS-Zeile blinkte: jeder Sekundentick setzte sie auf „—“ zurück; die Probe crashte, wenn `requestAnimationFrame` während der Messung verschwand | `factory/ui/performance.js` | Tests `workbench_fps_shows_value`, `workbench_fps_stays_visible` |

Nachweis heißt: ein Befehl lief grün. Sichtgeprüft heißt: im eigenen Daemon
auf Port 7817 gesehen, nicht durch einen Befehl abgesichert.

## Nachweise

- `npm test` (Gate, inkl. `docs-architektur`)
- `npm run test:intake` (53)
- `npm run test:github` (30)
- Neue/erweiterte Suiten je Aufgabe; Namen stehen im Abschlussbericht.

## Grenzen, die vorher feststehen

- Echte GitHub-Rechte (privates Repo, OAuth-App) sind ohne Token nicht
  automatisierbar; der Test belegt den Flow gegen Stub/`file://`, die echte
  Rechteprüfung bleibt ein manueller Schritt und wird so benannt.
- Performance auf „schwächerer Hardware“ ist ohne Messgerät eine Behauptung;
  gemessen wird die Entscheidung der Profile (welche Effekte laufen), nicht
  eine FPS-Zahl.

## Aktueller Stand (2026-12-07)
`npm test` ist ein **60-Sekunden-Gate**: nur Suiten mit `gate: true` aus
`factory/test/suites.mjs` (Domain, Gewichte, Patch-Engine, Graph, Contract-Gate,
`run-all`-Selbsttest). Der Rest ist die manuelle Tiefenabnahme
`npm run test:deep`; nur Tiefenabnahme, Containerabnahme und Gewichts-Benchmark
dürfen länger als 60 s laufen. Die Gate-Probe prüft zusätzlich, dass ein
Budgetriss nie als Umgebungslücke durchgeht.

**E2E ist aus dem Tiefenlauf raus.** Er läuft als kontrollierter Benchmark
(`npm run test:e2e`) oder als manueller Test-Turn, dessen Log gelesen wird;
`npm run test:deep:e2e` (bzw. `--e2e`) nimmt ihn ausdrücklich mit. Die
Auswahl steht als reine Funktion in `suites.mjs` und wird von der Gate-Probe
geprüft, damit sie nicht still kippt.

Die Testkette ist zerlegt und parallelisiert: `factory/test/suites.mjs` trägt
Erwartungen, Fälle, Timeouts und Sperren; `factory/test/verify.mjs` fährt sie
mit begrenztem Worker-Pool; `factory/test/runner-gate.mjs` besitzt die
Grün/Rot-Entscheidung. Gemessen: 214 s → aktueller Stand im
[Messblock](docs/audits/testkette/runner-messung.md) (maschinenlesbar:
[`metrics.json`](docs/audits/testkette/metrics.json)). Der volle native Lauf (`npm run test:deep`) ist noch nicht neu gemessen; der
bekannte `mission`-Blocker am Release-Gate ohne Git-Remote ist behoben (lokal
committen, Push `skipped`, Mission `complete`; `test:release:local` 17/17).
Ein Lauf mit echtem GitHub-Remote bleibt unbelegt. `release`/`release-api`/`responsive` sind Umgebungslücken (`gh`/Chromium
fehlen).
`npm run test:docs` prüft den Messblock und die Drift-Regel.

Doku nachgezogen: Die ARCHITEKTUR-Landkarte führt Transitions, Inbox,
Eskalationen und Event-Outbox als Wahrheiten (Schicht-Zeile: Intake als
Lane-Front, Inbox/Eskalationen zur Domäne, Events zur Persistenz); die README nennt die
Intake-Lanes und die neuen Suiten. Belegt am 07.12.2026: `transitions` 15/15,
`inbox` 14/14, `events-pipeline`, `intake` und `github-connector` grün.

**Offener Code-Punkt (Inbox):** `classifyForJob` persistiert unklassifizierbare
Eingaben als `info` und emittiert `input.unclassified`, obwohl der Kommentar
„plus Fall mit Owner und naechster Aktion" eine Eskalation verspricht. Die Doku
sagt den Ist-Zustand; die Verdrahtung (Eskalation statt nur Event) bleibt offen.

Control Plane und main sind zusammengeführt (main `0bc2a4e`, Merge folgt in
`factory/lib/orchestrator.mjs`). Ist-Stand der Gate-Kette: `verify.mjs` exit 0 mit
**313 erwarteten** und 313 grünen PASS; `release`/`releaseApi`/`responsive` sind
Umgebungslücken im Tiefenlauf (`gh`/Chromium). e2e 80/80; `scheduler` 25/25,
`recovery` 18/18, `delegation` 39/39, `control-plane-e2e` 13/13. Die Testkette bleibt
die aus #46 (`suites.mjs`), die neuen Suiten stehen als Einträge darin, nicht als
zweiter Runner. `mission` und `release-local` sind jetzt Gate-Suiten.

### Control Plane — Batch-Stand (Branch, lokal)

- **[x] B0–B3.3** Job-Vertrag, Outbox, Gate, Transition-Guards, Eskalationen.
  Belege: `test:job-contract` 17/17, `test:outbox` 15/15, `test:transitions` 15/15.
- **[x] B4.1–B4.3** Nutzereingaben klassifiziert, Scope-Invalidierung persistiert.
  Belege: `test:job-input` 18/18, `test:missions` 29/29.
- **[x] B5** Kontext-Herkunft, Drop-Marker, `archived_at`.
  Beleg: `test:context-lifecycle` 18/18.
- **[x] B6** Lease, Reconciler, persistente Release-Versuche.
  Belege: `test:recovery` 18/18, `test:pump-guard` 6/6.
- **[x] B7** Batches, `depends_on`, Priorität, Workspace-Locks, gemessene
  Kapazität. Belege: `test:scheduler` 25/25 (`workspace_locks` genau ein
  Schreiber, abgelaufene Lease wiederverwendbar), `delegation` 39/39 auf dem
  gemergten Stand, `verify` exit 0.
- **[x] B8.3** Missionspanel nennt Block-Grund, Owner, Aktion und Job-Verweis;
  Glossar und Umlaut-Check. `ui-errors` 7/7. **Kein Browser:** Render, Fokus,
  Klickverhalten ungeprüft (Chromium fehlt) — Dokumentation, nicht Abnahme.
- **[x] B8.4** Contract-Fehler mit Feldpfad/Ist/Soll, Parse-Position,
  Evidenz-Zeile gegen Dateilänge, toten `stage-*.contract.md` gelöscht,
  `used` zählt erzwungenen P0, Resume-Prompt mit Scope/Abnahme vor dem Bericht.
  `contract-gate` 30/30, `mission` 30/30, `prompt-plan` 12/12.
- **[x] B9.1** `control-plane-e2e` 13/13 auf eigener Temp-DB: Klassifikation,
  Replan, parallele Zweige, Eskalation, Recovery, verifizierter Abschluss.
- **[x] B9.2** Gate: alle Plan-Karten belegt, Audit 8.70 ≥ 8.0; `gh`/Chromium
  bleiben Umgebungslücken und sind als solche im GATE benannt.

Offen bleiben: neun Suiten außerhalb des Gates, 37 eigene `ok()`-Helfer,
20 eigene Daemon-Spawns, `pipeline-run.mjs` ohne Aufrufer, die Docker-Fälle
und ein Lauf mit echtem Git-Remote.

## Offen aus abgeschlossenen Aufträgen

Diese Punkte stammen aus den nach `MILESTONES.md` verschobenen Aufträgen. Sie
stehen dort weiterhin als historischer Stand; hier sind sie die handelbare
Liste. Herkunft jeweils über dem Block.

**Aus „Dieser Auftrag: Testkette zerlegt und parallelisiert (2026-12-06)“**

- [ ] **Offen (Abdeckung, nicht Redundanz):** neun Suiten mit 158 PASS laufen nur
  über npm-Skripte, nicht im Gate: `routing-policy/-matrix/-db/-live`,
  `capabilities` (34/37, drei vorbestehende Fehlschläge), `sessions`,
  `hierarchy`, `docs-architektur`, `prompt-plan`.
- [ ] **Offen (Testhygiene):** 37 eigene `ok()`-Helfer, 20 eigene
  Daemon-Spawns (`daemon-fixture.mjs` wird von zwei Suiten genutzt) und
  `pipeline-run.mjs` (191 LOC) ohne Aufrufer. Die sechs
  `daemon_health`-Prüfungen sind erledigt (echtes `waitFor`-Ergebnis).

**Aus „Dieser Auftrag: S1 — ein Router“**

- [ ] **Offen (S3):** benannte Pools mit eigenem Gewicht je (Pool, Modell).
- [ ] **Offen (S4):** `model_scores` zählt Provider-Versuche statt Job-Erfolge;
  erst danach Pool-UI und Kalibrierung.

**Aus „Dieser Auftrag: Gewichts-Benchmark und Kalibrierung“**

- [ ] **Grenze:** zwei Jobs pro Phase, ein Provider, ein Aufgabentyp. Das ist
  eine Routing-Probe, keine Modellstudie; Aussagen über andere Rollen oder
  Lastprofile sind damit nicht belegt.

**Aus „Dieser Auftrag: ein Gewichtssystem statt fünf Zahlenzoos“**

- [ ] **Offen und absichtlich nicht behauptet:** kein Circuit-Breaker je
  Modell, keine Lese-API für verworfene Notizen, `promptPlan` noch nicht im
  Rollenaufbau verdrahtet, keine Embeddings/Vektorsuche, keine gealterten
  Routing-Strafen, kein visueller Typografie-Nachweis (kein Chromium hier).
- [ ] **Historisch (Stand jenes Batches, nicht der aktuelle Lauf):** `npm test`
  meldete nach dem UI-/Gate-/Ledger-Batch **Exit 0, 736 PASS / 2 FAIL** (native
  Erwartung 746, `not_run=8`; Details in `MILESTONES.md`, Abschnitt „Standardlauf
  nach UI-/Gate-Batch“). Die zwei FAILs
  sind **geprobte** Umgebungslücken (`gh` fehlt, Chromium/Playwright fehlt) und werden als
  `GATE pass_with_environment_gaps` ausgewiesen; ein Fehlschlag ohne gedeckte Ursache
  liefert weiterhin Exit 1 (`GATE fail: <Teile>`). Der frühere „Regressionsverdacht“ im
  429-Fall war falsch (kein `replaces_job_id`-Nachfolger, der 429 passiert im selben Job;
  die alte Score-Forderung widersprach S4). Die frühere Zahl `PASS=300 FAIL=8` ist überholt.

**Aus „Dieser Auftrag: Patch-Bundles, atomare Patch-Schnittstelle“**

- [ ] **Nicht geprueft:** ein Rollback nach echtem Prozess-Kill mitten im
  Rename (die Journal-Reihenfolge deckt den Fall ab, ein SIGKILL-Test fehlt),
  ein Parallel-Apply aus zwei Prozessen auf demselben Root (getestet ist nur,
  dass das Lock den zweiten Lauf ablehnt) und ein Apply im read-only Container
  gegen `E`.

**Aus „Dieser Auftrag: Idle-Kanal, Scope-Umsteuerung, Delegationsgraph“**

- [ ] **Nicht geprueft:** echter Provider-Lauf mit Scope-Korrektur mitten in einer
  Mission; UI-Panel *Mission* visuell (Chromium startet hier ohne `libglib` nicht).

**Aus „Schwarm-Auswahl und persistenter Orchestrator“**

- [ ] **Grenze:** Der Nachweis läuft mit dem lokalen Stub, nicht mit einem
  echten Modell; die autonome Delegationsentscheidung des Orchestrators ist
  damit nicht neu bewiesen. Kein Live-Key im Testlauf.

**Aus „Auftrag dieser Runde“**

- [ ] **Verbleibende Grenze, kein versteckter Erfolg.** Der Docker-Batch-Fall
  setzt `STUB_BATCH_ROLE` und erzwingt damit den `dispatch_jobs`-Aufruf; belegt
  sind Tool-Ausführung, Parent-/Session-Persistenz und Job-Erfolg, nicht die
  autonome Modellentscheidung. Ein Live-Modelllauf, der den Batch aus Prompt und
  Schema selbst wählt, fehlt weiterhin.

**Aus „Ein Standardlauf, ein Ergebnis (historisch, Stand vor S1)“**

- [x] Windows-Pfadfehler in `factory/test/mission.mjs` und `plan-lifecycle.mjs` behoben (`fileURLToPath`); `mission` läuft 30/30 und ist im Gate, `plan-lifecycle` 32/32 im Tiefenlauf. Offen bleiben `test:missions` (Diff des echten Repos) und `test:delegation` (Pool-Fixierung).

**Aus „Live-Instanz“**

- [ ] **`model_scores`-Planungszeilen bleiben bewusst stehen.**
  `planning/nvidia` (11/5/6, 64622 Tokens) und `planning/agnes`
  (6/2/4, 6670 Tokens) wurden exakt zur Testzeit aktualisiert, enthalten aber
  auch ältere echte Historie. Ihre Vektoren sind ohne Vorher-Snapshot nicht
  sauber um die Testdeltas rückrechenbar; ein pauschales Löschen würde echte
  Historie vernichten. Künftige Live-Flows laufen auf einem temporären
  DB-Volume.

**Aus „Richtungsaudit UP→DOWN (2026-12-06)“**

- [ ] **Neu, offen:** `prepareMissionRelease` läuft unter `missionLock` und macht dort
  `spawnSync('git', …)` (`release-service.mjs:162–191`, Aufruf `mission.mjs:661–667`).
  Blockiert den Event-Loop bis zu mehrere 30-s-Timeouts, im `autonomous`-Modus plus
  `git push`. Gehört aus dem Lock (oder `spawn` statt `spawnSync` mit Gesamtbudget).
- [ ] **Neu, offen:** RPM-Fenster. Eine legitime Delegationswelle >100 Aufrufe/Minute
  endet nach einem 5-s-Warteversuch mit Exit 3, obwohl das Fenster 60 s lang ist.
  Kein Test prüft das als eigenen Fall.
- [ ] Gate: Evidenz ist ein Längencheck (`evidence:['x']` passiert), Warnungssperre
  nicht transitiv, `scope`/`acceptance` nur für `SCOPE_ROLES` (`mission.mjs:445–469`).

**Aus „Dieser Auftrag: Leitstand-Bühne nach den Zielbildern“**

- [ ] **Offen (Umgebung):** `role.swap_job` und `cooldown.*` brauchen eine
  Provider-Kette mit zwei routbaren Zielen in der lokalen `.env`; solange nur
  ein Ziel routbar ist, bleibt der Lauf bei 443/447.

**Aus „Batch P2 (2026-12-06)“**

- [ ] Offen: acht Docker-Fälle einmal echt laufen; RPM-Fenster (5 s Wartezeit vs. 60 s);
  `markMissionBlocked/Waiting` lock-frei; `POST /api/jobs` validiert weiter wenig.

**Aus „Batch P4 (2026-12-06)“**

- [ ] Offen: Docker-Lauf (einzige Merge-Bedingung); ms-genaue CAS-Kollision;
  `enqueue` aus Mission/Manager/Swarm umgeht die Caps; `self-repair` mit `NODE_ENV=test`.

## Offene SPEC-Punkte

- [ ] **Live-Mission mit echtem Modell und echten Kindern.** Der Standardlauf
  nutzt den deterministischen Docker-Stub; ein kompletter Sieben-Stufen-Lauf
  gegen ein echtes Modell mit echten Kindjobs ist nicht belegt. Nicht gefixt,
  weil er einen echten Provider, Budget und eine belastbare Fehler-/Kostenkontrolle
  braucht.
- [ ] **Mission-Push und PR.** Die Mission endet ohne Freigabe korrekt `blocked`;
  ein echter Push/PR mit Review-Body ist nicht ausgeführt. Nicht gefixt, weil
  dieser Commit keinen Mission-/PR-Push enthält und das Remote-/Freigabemodell
  noch fehlt.
- [ ] **Externer Agent kann den persistenten Orchestrator nicht
  claimen/ersetzen.** Sessions und Missionen sind startbar, aber ohne
  Auth-/Ownership-Schicht gibt es keinen sicheren Claim-Pfad. Nicht gefixt, weil
  das eine Sicherheitsarchitektur ist, nicht ein Testdetail.
- [ ] **Mission 3/4: adaptive Compression, Embedding/Rerank und persistente
  Office-/Projektionsschicht.** Nur Roadmap, keine Implementierung und keine
  Golden-/E2E-Nachweise. Nicht gefixt, weil das neue Domänenlogik wäre.
- [ ] **`test-agent` endet in der Docker-Pipeline weiterhin `blocked/96`.**
  Die Fähigkeit `run_test` existiert jetzt, aber der Pipeline-Stub erteilt
  keine `test-exec`-Freigabe und kein Manager ist an diesem Pfad beteiligt.
  Der Docker-Fall belegt damit weiterhin keinen echten Reparaturlauf.
- [ ] **Kein echter Provider/Key im Container-Standardlauf.** Routing,
  Persistenz und Fallback sind mit Stub deterministisch belegt, nicht die
  Qualität eines echten Modells. Nicht gefixt, weil echte Keys und Kosten nicht
  in den Testlauf gehören.
- [ ] **Post-Commit-Prompt wurde nicht mit einer echten Post-Commit-Rolle
  ausgeführt.** Der korrigierte Prompt liest den kuratierten Index statt des
  Roharchivs; dieser Commit wird manuell erstellt, ein echter Post-Commit-Agent-
  Lauf mit dem Hook wurde nicht beobachtet. Nicht gefixt, weil dafür ein
  separater Hook-/Rollenlauf nötig wäre.

## Offene DESIGN-Punkte

- [x] **Gemeinsame Domänenschicht:** `factory/shared/domain.mjs` bündelt
  Job-Zustand, Event-Klassen und Schwarm-Policy für Server und UI;
  `factory/lib/domain/contract.mjs` kapselt Contract-Parsing/-Validierung;
  `factory/lib/swarm-service.mjs` startet den Schwarm ohne HTTP und bekommt
  die Queue als Port injiziert. Der Server
  verliert die Schwarm- und Clamp-Logik, der Orchestrator das Contract-Parsing.
  `ui/app.js` besteht weiterhin aus Komposition und Interaktion; Netzansicht
  (`ui/graph.js`), Formatierung (`ui/format.js`) und die stabilen Panels
  (`ui/panels.js`) sind separat. Ein
  `test:domain`-Lauf sichert die reine Schicht.
- [x] **Domänen-Verifikation:** `npm run test:domain` Exit 0
  (Job-Zustand, Event-Klassen, Schwarm-Policy/-Tasks, Contract-Extraktion,
  Normalisierung, Validierung, Exit-Mapping). `node factory/test/e2e.mjs` grün;
  `npm test` grün, Docker im separaten Lauf. `test:sessions` prüft
  zusätzlich `session.api.closed_before_body` (kaputtes JSON auf geschlossener
  Session → HTTP 409, kein Body-Parse davor). Die UI lädt `/ui/domain.js` aus derselben
  Quelle wie der Server, ohne Kopie.
- [ ] **UI-App bleibt der größte Einzelbaustein.** Nach Graph-/Format-/Panel-Split
  ist es noch ein einzelner Kompositionsbaustein für Sessions, Drawer und Formulare.
  Eine weitere Slice-Extraktion braucht eigene UI-Regressionstests und ist
  nicht in diesem Schnitt erfolgt.
- [ ] **Doppelte Bindungsregel Server vs. UI:** `syncWorkspaceForSession()`
  bildet die serverseitige Session-/Workspace-Regel separat ab. Zwei Owner können
  auseinanderlaufen; nicht gefixt, weil zuerst ein gemeinsamer Vertrag/Test für
  beide Seiten nötig ist.
- [ ] **Duplizierter Browser-/Docker-Harness:** Browserstart, Console-/Response-
  Sammler und Teardown sind zwischen den UI-Fällen kopiert;
  `docker-empty-workspace-e2e.mjs` dupliziert zusätzlich Compose-/Watchdog-/
  Health-/Cleanup-Boilerplate. Nicht gefixt, weil ein gemeinsamer Helper die
  bestehende Fünf-Fall-Rotation und die getrennten Projekte in diesem Turn nicht
  gefährden sollte.
- [ ] **`verify.mjs` führt die Fall-IDs als eigene Liste.** Die Liste ist aktuell
  korrekt und wird pro Fall exakt geprüft, dupliziert aber die IDs aus
  `rotation.mjs` und `docker-user-e2e.mjs`. Nicht gefixt, weil eine exportierte
  gemeinsame Fallliste die bestehenden Runner-APIs ändern würde.
- [ ] **Vier Träger derselben Version.** `factory/contracts/output.json:2`,
  `factory/lib/db.mjs:221`, der Bootstrap-/Guard-Test in `factory/test/e2e.mjs`
  und die Laufzeitprüfung in `factory/lib/orchestrator.mjs` halten v1 bzw.
  „fehlend = Legacy-v1“ getrennt; ein gemeinsamer Code-Anker existiert nicht.
  Nicht gefixt, weil die JSON-Datei bewusst unabhängig lesbar bleiben soll und
  der Test eine externe Erwartung bleiben muss.
- [ ] **Docker-Runner und lokaler Runner duplizieren Client-/Szenariologik.**
  Eine gemeinsame Schicht fehlt; nicht gefixt, weil die Runner unterschiedliche
  Prozess-/Compose-Lebenszyklen haben und der Umbau eigener Regressionstests
  bedarf.
- [ ] **Der lokale `contract.v1_accept_v2_reject`-Guard dupliziert den
  Docker-Fall.** Er bleibt bewusst, weil der lokale Daemon einen schnellen,
  isolierten Fehlersignalpfad liefert; der Docker-Fall bleibt der echte
  UI-/Router-Beleg.

## Offene CORRECTNESS-Punkte

- [ ] **Contract-Gate prüft formale Felder, nicht semantische Evidenz.** Ein
  formal gültiger, inhaltlich schwacher Contract passiert. Nicht gefixt, weil
  semantische Bewertung ein eigenes Modell-/Bewertungsdesign braucht.
- [ ] **Missionstests nutzen SQL-Scaffolding statt echter Worker.** Sie belegen
  die Stufenmaschine, nicht das Verhalten eines realen Modells unter Last. Nicht
  gefixt, weil der echte Modelllauf oben als SPEC-Punkt offen ist.
- [ ] **Provider-Fallback passiert erst in `chat()`, nachdem der Prompt gebaut
  wurde.** Eine Neubudgetierung auf das Ersatzmodell ist nicht möglich. Nicht
  gefixt, weil das eine Änderung der Budget-/Prompt-Pipeline wäre.
- [ ] **Absturz zwischen `state='starting'` und Enqueue** kann eine Stufe
  dauerhaft in `starting` lassen; Orphan-Recovery deckt nur `running`-Jobs ab.
  Nicht gefixt, weil ein transaktionaler Zustandsübergang mit Recovery-Test nötig
  ist.
- [ ] **Docker-Pipeline bleibt modellabhängig/stochastisch.** Ein Modell kann
  Pflichtfelder auslassen und Exit 95 liefern; ein grüner Lauf garantiert den
  nächsten nicht. Nicht gefixt, weil das echte Modellverhalten nicht
  deterministisch garantiert werden kann.
- [ ] **`test:routing` kann unter Parallelast mit `live.lauf — fetch failed`
  flaken.** Es gibt keinen Retry-/Isolationsbeweis. Nicht gefixt, weil ein Retry
  die Fehlerursache verdecken könnte.
- [ ] **Der Pre-Push-Hook hat einen legitimen Push einmal blockiert
  (`rotation=8/9`, `PASS=142 FAIL=1`), danach lief er sechs Laeufe lang gruen
  (vier `test:rotation`, zwei volle `npm test`, ein Push).** Der Fehlschlag ist
  beobachtet, aber nicht reproduziert; ohne Reproduktion gibt es keine Ursache
  und keinen Fix. Der Hook bleibt scharf statt auf Retry gestellt — ein Retry
  wuerde genau den Flake verstecken, den man sehen will.
- [ ] **Lokaler `e2e.mjs` hat keinen Hard-Kill-Watchdog.** `finally` räumt normale
  Fehler, aber bei `SIGKILL` können Temp-Symlink-Root und lokaler Daemon liegen
  bleiben; der Docker-Pfad hat `cleanup-watch.mjs`, der lokale nicht. Nicht
  gefixt, weil der lokale Runner keinen detached Prozess besitzt.
- [ ] **Der Symlink-Test prüft den echten W-Hostpfad nur über das Editor-Flag,
  nicht über den Container-Mount.** Den Mount deckt der Docker-Workspace-Fall
  separat ab; ein echter Symlink im Container-Mount wird bewusst nicht angelegt.
  Nicht gefixt, weil das den read-only Mount während des Tests verändern würde.
- [ ] **Turn 2 des neuen Falls prüft den Cooldown-Grund `keys_busy`, nicht einen
  zweiten injizierten HTTP-429.** Der Router wird dadurch nicht gemockt, aber
  der Test belegt für Turn 2 keinen erneuten Provider-HTTP-Fehler. Nicht gefixt,
  weil ein künstliches Zurücksetzen des Key-Cooldowns den Router-Zustand
  manipulieren würde; Turn 1 belegt den echten 429.
- [ ] **Fehlende Contract-Version wird weiterhin als v1 akzeptiert.**
  `contract.version ?? schema.version` hält bestehende Jobs ohne Feld
  rückwärtskompatibel; der lokale E2E-Job ohne Feld belegt genau diese
  Akzeptanz. Eine strenge Pflichtfeld-Policy (fehlende Version = Fehler) gibt es
  nicht. Nicht gefixt, weil das eine Contract-Schema-/Migrationsentscheidung für
  alle bestehenden Jobs wäre.

## Offene QUALITY-Punkte

- [ ] **Keine Lint-/Typecheck-Stufe.** Geprüft wird mit `node --check` und den
  Testskripten; ein eigener Lint-/Typecheck-Job fehlt. **Es gibt keine CI:** `.github`
  existiert nicht (`ls -a .github`), die frühere Behauptung eines
  `.github/workflows/verify.yml` war erfunden. Pflichtgate ist der Pre-Push-Hook
  `.githooks/pre-push` (führt `npm test`), aktiviert mit `npm run hooks:install`.
  Nicht gefixt, weil dieser Turn keine neue CI-Infrastruktur einführen sollte.
- [ ] **Kein Per-Turn-Hook.** `npm test` startet den vollständigen Lauf, aber kein
  Turn-/Commit-Hook erzwingt ihn. Nicht gefixt, weil ein Hook eine eigene
  Infrastrukturentscheidung ist.
- [ ] **Screenshot-/Artefakt-Retention fehlt.** Der neue Fall schreibt einen
  Screenshot nach `factory/test/.tmp/`; nach diesem Lauf wurde der Ordner manuell
  entfernt, aber alte Läufe werden nicht automatisch rotiert oder aufbewahrt.
  Nicht gefixt, weil Retention eine Aufbewahrungsrichtlinie und Cleanup-Logik
  braucht.
- [x] **W-Fixture-Bootstrap für frische Checkouts.** Die Dateien sind mit dem
  veröffentlichten Stand versioniert; `git status` ist clean. Ein frischer
  Checkout hat den Default-Mount damit direkt.
- [ ] **Empty-Cleanup-Fehlerpfad nicht absichtlich rot ausgeführt.**
  `process.exitCode=1` ist bei fehlgeschlagenem `docker compose down -v`
  verdrahtet, aber kein Test simuliert einen Docker-Cleanup-Ausfall;
  `cleanup-watch.mjs` ignoriert den Exit-Status seines Notfall-`down`. Nicht
  gefixt, weil ein künstlicher Docker-Ausfall schwer isoliert und leicht
  falsch-positiv ist. Dasselbe gilt für den neuen `failed=true`-Pfad des
  generischen Docker-Runners: Er ist implementiert, aber nicht absichtlich rot
  ausgeführt.
- [ ] **Property-/Fuzz-Tests fehlen** für Router, Contracts und
  Missionstransitionen. Nicht gefixt, weil sie eigene Generatoren und stabile
  Fehlerorakel benötigen.
- [ ] **Rotation ist eine feste Liste von neun Fällen, kein Vollbeweis.** Sie
  deckt nicht alle Rollen-/Provider-/Fehlerkombinationen ab. Nicht gefixt, weil
  ein generativer Vollraum eigene Testfallgenerierung und Laufzeitbudget braucht.
- [ ] **429-, Contract-v1/v2- und Mehrturn-Fall nutzen Stub-Provider;
  Session-/Compression-Rebudget prüfen Funktion und Digest, nicht semantische
  LLM-Kompression oder echte Provider-Tokenzählung.** Der Live-v1/v2-Flow lief
  ebenfalls über einen temporären Stub, nicht über ein reales Modell. Nicht
  gefixt, weil dafür echte Provider, Kosten und deterministische
  Kostenkontrolle nötig sind.
- [ ] **Doku-Check ist nicht automatisiert.** READMEs und dieses Todo sind
  aktuell, können aber bei der nächsten Änderung wieder auseinanderlaufen. Nicht
  gefixt, weil ein Doku-/Zahlen-Gate zur CI-Stufe gehört.
- [ ] **Live-DB-Bereinigung ist nicht als Skript kodifiziert.** Der Eingriff
  wurde einmalig mit Assertions und Backup ausgeführt; ein getestetes
  Dry-Run-/Cleanup-Werkzeug für künftige Läufe fehlt. Nicht gefixt, weil ein
  solches Werkzeug selbst getestet werden müsste und der nächste Live-Flow
  zuerst auf ein temporäres DB-Volume gehört.
- [ ] **Kompressionsarchiv physisch nicht getrennt.** Die Archivdateien liegen
  weiter unter `factory/kompression`; ein Verschieben/Löschen ohne Sicherung der
  WWA-Originale wäre riskant. Nicht gefixt, weil zuerst das externe WWA-Archiv
  bzw. die Rückführung geklärt werden muss; danach ist ein kurzer `rollup.md`
  mit den fünf kuratierten Dateien sinnvoll.
- [ ] **Live-Test hinterlässt zwei aggregierte `model_scores`-Zeilen.**
  Die Testjob-/Session-/Status-Spuren und die Agentenzähler sind bereinigt
  (Backup und Belege oben), aber `planning/nvidia` und `planning/agnes`
  enthalten Testdeltas in derselben Zeile wie ältere echte Historie; die
  Vektoren sind ohne Vorher-Snapshot nicht exakt separierbar. Nicht gelöscht,
  weil das echte Historie überschreiben würde; künftig gehört der Live-Flow
  auf ein temporäres DB-Volume.
