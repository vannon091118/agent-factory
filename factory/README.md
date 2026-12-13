# factory — lokaler Daemon

Ein Prozess, ein Worker-Pool (Default 3, bis 8) und eine SQLite-Datei. Rollen aus `factory/roles`, Skills aus `skill/`, dem persistenten Skill-Lernsystem (`factory/lib/skills.mjs`) und der Leistungs-Telemetrie (`factory/lib/skill-telemetry.mjs`),
Verträge aus `factory/contracts`; alles andere (AGENTS.md, Git, Checkpoints, Review-Queue)
ist nicht im Pfad. Keine Laufzeit-Abhängigkeiten außer Node ≥ 24.15 (`node:sqlite`);
für den Browser-E2E einmalig `npm install` und `npm run test:ui:install`.

Die Domänenlogik liegt nicht im HTTP-Server: `shared/domain.mjs` enthält die
browser- und serverseitig genutzten Regeln (Job-Zustand, Event-Klassen,
Schwarm-Policy), `lib/domain/contract.mjs` parst und validiert Contracts,
`lib/swarm-service.mjs` startet den hierarchischen oder flachen Schwarm und
bekommt die Queue als Port injiziert; `lib/provider-settings.mjs` kapselt
Provider-/Key-Schreiben und -Test, `lib/domain/errors.mjs` die Fehlercodes.
`server.mjs` bleibt Transport/HTTP; die UI ist React in `web/*.jsx` und
`web/ui/` (Registry, Manifest, Bühnenschnitt), gebaut nach `ui-dist/`.
Formatierung liegt in `ui/format.js`, die Szenenwahrheit der Bühne in
`ui/l4-scene.js`. Das Release-Gate liegt als reine Regelschicht in
`lib/domain/release.mjs` und als Runtime-Service in `lib/release-service.mjs`.

```bash
node factory/server.mjs --ensure   # startet detached und wartet auf /api/health
node factory/server.mjs            # im Vordergrund
node factory/mcp.mjs               # MCP-Server über stdio
node factory/test/e2e.mjs             # Prüfungen gegen lokalen Stub
npm run test:hooks                   # interne Guards, Rollenrechte, Job-Templates, IDE-Adapter
npm run test:routing                 # Routing-Matrix, Score-Persistenz, deterministischer Stub-Spread
npm run test:models                  # Modell-Pool: /models-Parsing, Overlay, Allowlist, Gewichtsrouting, HTTP
npm run test:fallback                # S1: eine Rangfolge, Fallback = zweitgerankter Kandidat
npm run evidence:s1                  # S1-Beleg über echte HTTP-API, schreibt docs/evidence/S1/api
npm run test:models:ui               # echter Entry-Path index.html/app.js/config.js per DOM-Shim gegen Daemon + /models-Stub
# `npm test` faehrt die Modell-Pruefungen mit; die Release-Teile brauchen zusaetzlich `gh` und Chromium-Systemlibs.
npm run test:sessions                # Budget, Gewichtung, HTTP-Session-API, Orchestrator
npm run test:hierarchy               # Delegationskette und Ebenensprung-Ablehnung
npm run test:domain                  # reine Domaenenregeln ohne HTTP/DB
npm run test:release                 # Release-Gate mit temporaerem Git-Repo/Bare-Remote
npm run test:release:api             # echter Daemon + Chromium: Modal oeffnen, Push-Klick, Assets
npm run pipeline:docker            # baut/startet Container, wartet auf Health, fährt Pipeline
node factory/test/demo.mjs            # Demo auf 7718 mit Stub (7810), DB in test/.tmp
```

`pipeline-docker.mjs` startet den Compose-Stack selbst per `up -d --build daemon` mit dem
Default-Projektnamen `agentfactory` und Port `127.0.0.1:7717`; `COMPOSE_PROJECT_NAME` und
`FACTORY_HOST_PORT` trennen zwei Checkouts. Ein gestoppter oder entfernter Stack wird ohne
vorgelagerten Compose-Befehl wieder aufgebaut. Jobs und Board bleiben im
Docker-Volume, die Auswertung geht nach stdout; lokal entsteht keine DB. API und interner
Fixture-Test benutzen dasselbe Compose-Projekt. Der Runner prüft die Fixture im Container mit
`node --test /project/factory/test/fixtures/pipeline-repo/test/*.test.mjs` und erwartet dort
Exit 1. Der Runner zählt für `MAX_PARALLEL` nur Jobs dieses Laufs, verlangt für alle sechs Jobs
einen Contract und behandelt einen `block`-Verdict des Abschluss-Crosschecks als Fehler. Der Test-Agent hat Lesewerkzeuge und das freigabepflichtige `run_test`; die Pipeline-Prüfung selbst
läuft weiterhin als externe Container-Prüfung, deren Exit 1 wegen des absichtlichen
Fixture-Defekts das PASS-Kriterium ist. `editor` darf schreiben; Projekt und `W` sind im
Container read-only, echte Änderungen brauchen `E`. Das Werkzeug meldet einen Fehler statt
eines scheinbaren Erfolgs.

Standard: `http://127.0.0.1:7717`, Datenbank `factory/data/factory.db`.

Die zentralen Schichten sind bewusst getrennt: `records.mjs` mappt DB-Zeilen,
`agent-state.mjs` besitzt Agentenstatus, `agent-repo.mjs` Agenteninstanzen,
`board-context.mjs` Board-Digest und Prompt, `board-repo.mjs` Board-Persistenz,
`keys.mjs` die Key-Normalisierung, `routing-policy.mjs` Aufgabenklasse/Ranking,
`model-capabilities.mjs` die aufgelösten Modell-Capabilities (Context, Input/Output,
Tokenizer, Denken, Embedding/Rerank, RPM/TPM, Quelle/Trust), `capability-store.mjs`
den persistenten Snapshot, `model-router.mjs` Provider-Spread, Reservierungen und Score-Lernen,
`session-repo.mjs` Sessions und den budgetierten Kontext-Digest sowie
`config-view.mjs` die Provider-/Key-Ansicht. Die UI hat **einen** Einstieg:
`ui/l4.html` lädt `ui/l4-boot.js` und `ui-dist/l4-app.js` (React, `web/*.jsx`);
Shell und Bühne kommen aus `web/ui/` (Registry, PNG-Manifest, `stage/`). Der
Server liefert UI-Dateien flach unter `/ui/*`; `/klassik` und `/ui.js` gibt es
nicht mehr. Der Leitstand
bezieht den Ereignisstrom primär über `/api/events` (SSE): Reconnect ab der
letzten ID, `/api/trace?since=` füllt Lücken, und das Sekunden-Polling bleibt als
Rückfall. Ein Ereignis hat eine Form — `{ id, t, type, ...data }`, live wie im
Replay; `schemaVersion` steht einmal im `ready`-Frame der Verbindung, nicht in
jedem Ereignis. Der Client dedupliziert über `id`, weil Replay und Live sich
überschneiden dürfen. Ein ruhiger Stream bleibt durch einen benannten
`heartbeat`-Frame alle 15 s „live“ — die Abwesenheit von Ereignissen ist kein
Beweis. Nach einem Reconnect replayt der Server in 500er-Blöcken bis 5000
Ereignisse; reicht das nicht, meldet er das mit einem eigenen
`truncated`-Frame (`limit`, `lastId`), und der Client bleibt auf „Veraltet“,
bis eine Nachladung über `/api/trace?since=` leer zurückkommt (ein voller
Batch beweist das Ende nicht, weil der Server jede Abfrage bei 2000 kappt).
Die Form der Ereignisse bleibt davon unberührt: das Signal ist ein Frame,
kein Feld an jedem Datensatz.

## Architektur

Die belastbare Landkarte des Ist-Zustands — wer welche Wahrheit besitzt, wer wen
importiert, wo die Nahtstellen liegen und welche Vertraege ein Umbau nicht
brechen darf — steht in [`docs/ARCHITEKTUR.md`](../docs/ARCHITEKTUR.md). Jede
Aussage dort traegt eine Datei-/Zeilenreferenz, unbelegte Bereiche sind
explizit als solche markiert. Die Modulliste oben ist die Kurzfassung, nicht die
Wahrheit.

Damit sie nicht verrottet, misst `npm run test:docs`
(`factory/test/docs-architektur.mjs`) Modulzahl, UI-Module, Zahl der Einstiege,
Zyklusfreiheit, jede `N Zeilen`-Angabe (Einstiegstabelle, Prosa,
Release-Zeile) und jeden Zeilenanker gegen den Baum und wird bei Abweichung
rot. Der Check ist
eigenständig und hängt bewusst nicht im Gate: die `EXPECTED`-Zahlen in
`test/verify.mjs` bleiben unverändert.

Der Prompt-Umbau hat einen eigenen Nachweis: `npm run test:prompt-plan`
(`factory/test/prompt-plan.mjs`) prüft, dass der Systemprompt ohne gesetztes
Budget byte-gleich zur Baseline bleibt (sha256 über alle Rollen) und dass ein
Budget über `FACTORY_PROMPT_BUDGET_TOKENS` zuerst P3, dann P2 (Skills)
verwirft, während P0 (Contract) stehen bleibt.

## Persistenz

Eine Datei, ein Schreiber, keine halben Zustände:

| Punkt | Umsetzung |
|---|---|
| Format | SQLite über `node:sqlite`, WAL, `synchronous=FULL` |
| Schreiben | alle Mehrzeilen-Änderungen in `BEGIN IMMEDIATE … COMMIT`, Rollback bei Fehler |
| Absturz | beim Start wird der halb gelaufene Job als `failed / exit 99` geschlossen, wartende Jobs laufen weiter; der offene Lauf bekommt `outcome=crash` |
| Integrität | `PRAGMA integrity_check` beim Start; kaputte DB verweigert den Dienst statt zu raten |
| Ende | `SIGINT`/`SIGTERM` schreiben `daemon.stop`, schließen den Run und checkpointen WAL |
| Volumen | Trace-Events werden auf 50.000 Einträge begrenzt |
| Pfade | `FACTORY_DB` (Datei) oder `FACTORY_DATA_DIR` (Verzeichnis), Default `factory/data` |

Tabellen: `jobs`, `agents`, `threads`, `comments`, `receipts`, `role_modes`, `role_extra`,
`routing`, `events`, `runs`, `meta`, `agent_status`, `model_scores`, `model_capabilities`,
`provider_models`, `sessions`, `session_notes`. Freigaben stehen als `jobs.approvals`, der Sessionbezug als
`jobs.session_id`; die Agenten tragen ihr Spawn-Modell in `agents.model/provider`.
Schema und Output-Contract sind global **v1**. Das Schema wird additiv erweitert
(`CREATE TABLE IF NOT EXISTS`, `ensureColumn`); eine versionierte Migrationskette gibt es
bewusst nicht. Belege sind **eine** Wahrheit (`receipts`); die Pings in
der API sind daraus abgeleitet, nicht separat gespeichert. `runs.source` unterscheidet
`host` und `docker`.

## Was es tut

- **Queue/Worker**: `config.workers` (1–8) startet Jobs parallel; jede Zeile wird atomar
  als `running` geclaimt, damit zwei Laeufe denselben Job nicht doppelt ausfuehren.
  `config.workerRoles` ist eine optionale Whitelist (leer = alle Rollen). Default ist 3,
  also bis zu drei gleichzeitige Jobs; parallele Jobs brauchen getrennte Agenten und Provider-Leases. Ein
  Queue-Job mit Rolle ausserhalb der Whitelist wird sichtbar als `blocked/98` beendet,
  statt still fuer immer zu warten.
- **Kontextrahmen aus dem Modell**: jeder Job trägt `role`, `task`, `context`; der Deckel
  folgt dem Kontextfenster des gepinnten Modells (Agnes 512K, NVIDIA bis 1M), nicht mehr
  einem pauschalen 120-KB-Limit. Nur bei absurder Größe wird gekürzt und `trimmed` gesetzt.
- **Werkzeugspur**: `read_file`, `list_dir`, `search_code` — nur lesend, Pfade außerhalb des
  Projekts und Secret-/DB-Pfade gesperrt. Nur `editor` erhält zusätzlich `write_file` und
  `replace_in_file`; beide prüfen Root, Symlinks und Secret-/DB-Pfade. Jeder Aufruf landet als
  `tool.call` im Trace, ein Schreibfehler als Fehler statt als Erfolg.
- **Vertragsprüfung**: `CONTRACT:`-Block gegen `factory/contracts/output.json` (v1);
  der Validator weist eine explizite andere Contract-Version ab. Fehlt das
  optionale Feld `version` im Job-Contract, bleibt der bestehende v1-Vertrag
  rückwärtskompatibel; ein explizites `version: 2` endet mit `exit 95`.
  Der Block darf als Codefence oder als blankes JSON folgen. Ungültig → bis zu zwei
  Korrekturversuche, danach `exit 95`.
- **Budget-Finalisierung**: nach `maxSteps` Tool-Runden folgt ein letzter Aufruf ohne
  Werkzeuge. Das Modell muss aus den bereits gelesenen Belegen den Report samt Contract
  schließen; sonst endet eine lange Recherche mit leerem Content und `exit 95`.
- **Rollen-Anpassung**: zwei ungültige Contracts in Folge → `strict`; drei gültige → `normal`;
  fünf gültige → `loose`. Mechanisch, ohne den Lauf zu unterbrechen.
- **Board**: Threads mit Kommentaren. `mentions` erzeugt Belege je Rolle. Zustellung, Abruf,
  Lesen und Antwort sind getrennt: `POST …/fetch` und `…/read` verlangen eine Zustellung.
  Jeder Job schreibt vor dem Start `agent_status=working` und am Ende den
  `CONTRACT.board`-Status (Summary, offene Aufgaben, bekannte Probleme, geprüfte Rollen,
  Handoff). Der nächste Prompt enthält diesen Status aller Agenten und die offenen Threads;
  ist das Board leer, steht das ausdrücklich im Prompt. Ohne `board` gibt es keinen
  gültigen Contract, nach zwei Retries `exit 95`. Existieren fremde Statuszeilen, muss
  `board.checked` mindestens eine fremde, auf dem Board bekannte Rolle nennen; „nur mich
  selbst“ und erfundene Rollen werden abgelehnt.
  Während eines Tool-Loops werden neue Board-Kommentare vor dem nächsten Modellschritt
  eingespielt. Maßgeblich ist ein Thread mit der Rolle oder eine Mention der Rolle; fremde
  Threads werden nicht in den Lauf gezogen. Ein einzelner Completion-Call ohne Folgeschritt
  ist nicht unterbrechbar.
- **Schwarm**: Agenten sind Instanzen mit Owner und Historie, nicht Rollen. `parallel:true`
  hält die bisherige Instanz aktiv; ein Wechsel pensioniert alle aktiven Instanzen der Rolle.
  Der Heartbeat läuft (Default 30 s, `heartbeatMs`) ohne zusätzlichen LLM-Call: er schreibt
  `meta.heartbeat`, prüft die Queue, hält die persistente Rolle `orchestrator` aktiv und
  schiebt autonome Missionen weiter. Denker und Atomizer bleiben optionale Rollen mit
  eigenem Modell. Unter Default B ist der Orchestrator der einzige UI-Einstieg.
- **Art-Director**: `art-director` (Mira) ist die feste Vision-Rolle. `chooseRoute`
  filtert für sie auf `isVisionModel`; ein Textmodell ist kein Ersatzkandidat.
  Der Agent wird beim Start angelegt und bei einem neuen Vision-Modell umgehängt.
  Im aktuellen Pool liest `nvidia/nemotron-3.5-super-vl-120b-a12b`.
- **Routing**: Key-Leases mit RPM-Fenster, Cooldown und gelernter Grenze (429 senkt sie,
  Erfolg an der Grenze hebt sie vorsichtig). Der Key-Pool ist die Vereinigung aus
  Prozess, Overlay, Projekt und Secret (dedupliziert, Deckel zehn); ein bewusst
  leerer Prozesswert bleibt eine sichtbare Sperre. Das RPM-Limit kommt aus der
  Capability (Agnes 20), nicht aus einem 40er-Deckel. Nach außen nur `provider#key#n`. Beim Spawn wählt
  der Smart Router ein Modell aus **allen** konfigurierten Modellen und verteilt parallele
  Agenten auf getrennte Provider-/Modell-Routen;
  RPM/TPM bleiben providerweit gemeinsam, damit mehrere Modelle desselben Keys den Pool
  nicht gemeinsam überreizen. Es gibt genau **eine** Rangfolge: `chooseRoute()` gibt sie als
  `routes[]` zurück, `llm.mjs` arbeitet sie der Reihe nach ab und sortiert nicht nach. Eine
  zweite Auswahl mit eigener Providerliste existiert nicht mehr; `fallbackProviders`,
  `routeAllProviders` und `FACTORY_ROUTE_ALL_PROVIDERS` sind entfallen.
  Ein explizites Job-Modell und `routeStrategy=pinned` bleiben gepinnt, solange das Modell im Pool liegt.
  Reicht RPM, Latenz oder ein 429 nicht, wechselt der Job auf den **nächsten gerankten**
  Kandidaten; ein gebundener Job bekommt die ungebundene Router-Rangfolge als Kette.
  Jeder Wechsel steht als `routing.fallback` im Trace; Provider und Modell des Ergebnisses
  werden am Job gespeichert.
- **Fremdpruefung**: Ein Review-Job (`crosscheck`, `red-team`, `static-analyst`,
  `evil-twin`) bekommt von der Runtime eine Route auf einem anderen Anbieter **und**
  einem anderen Modell als die Einreichung. Einreichung heisst: der Parent, seine
  Nicht-Review-Geschwister und alle frueheren Jobs derselben Mission. Die Zuweisung
  entscheidet `chooseRoute({ jobId })` in `factory/lib/model-router.mjs`; die Regel
  steht einmal in `factory/lib/review-independence.mjs` und ist damit Runtime-Zwang,
  keine Bitte im Prompt. Pinned und expliziter Provider bleiben Kandidaten, aber nur
  solange sie unabhaengig sind. Gibt es nur einen Anbieter oder nur eine unabhaengige
  Route oder gar keine Einreichung (freier Schwarm-Slice), laeuft der Job weiter:
  der Contract traegt `independence.note` (`single_provider`,
  `no_independent_candidate`, `no_submission`) und der Trace `review.independence`.
  Den Nachweis schreibt die Runtime in den Contract: `independence.reviewerModel`,
  `.reviewerProvider`, `.submitterModel`, `.submitterProvider`, `.diverse`. Fehlt er,
  weist `validateContract` den Contract als ungueltig ab (Exit 95).
- **Capability-Registry**: Jedes Provider-/Modell-Profil in
  `factory/providers/index.json` trägt Context, Output-Reservierung, Tokenizer-
  Methode, Thinking-, Embedding-/Rerank-Fähigkeit, Batch-/RPM-/TPM-/Inflight-
  Kapazität, Free-Tier und Quelle/Trust mit Ablaufdatum. Fehlende Felder sind
  `null` und werden als `unknownFields` mit konservativem Default benutzt, nie
  als Infinity oder „unlimited“. Abgelaufene Profile fallen sichtbar auf sichere
  Werte zurück. Die aufgelöste Capability steuert Kandidatenfilter, `max_tokens`,
  Prompt-Deckel und Session-Rebudget; die persistente Tabelle
  `model_capabilities` ist der Snapshot, `model_scores` bleibt separat für
  gelernte Qualität/Effizienz. Ein bekanntes TPM-Limit wird im gleitenden
  Minutenfenster tatsächlich als Kapazitätsgrenze geprüft; RPM, Inflight und
  TPM bleiben providerweit, damit mehrere Modelle denselben Key-Pool nicht
  überziehen.
- **Modell-Lernen**: Nach jedem Turn landet ein Vektor aus Qualität (gültiger Contract,
  Abschluss), Verfügbarkeit (429/Rotationen), Latenz und Tokenverbrauch in `model_scores`,
  gruppiert nach Aufgabenklasse, Provider und Modell. Der **Peak** je Turn wird zusätzlich
  als `peak_tokens` gespeichert, nicht nur der Durchschnitt. Die Werte werden per EWMA
  geglättet und beim nächsten Routing als Ranking verwendet; `GET /api/model-scores` macht
  sie sichtbar. Fehlerquote und Peak-Last senken den Score schon im Folge-Turn.
- **Sessions**: Ein Schwarmlauf gehört zu einer Session mit Name, Projekt und Byte-Budget.
  Jeder Lauf schreibt eine gewichtete Notiz; der Prompt bekommt nur einen gekappten Digest.
  `rebudgetSession()` senkt bei einem expliziten Rebudget das Budget auf die
  kleinere Modell-Capability (`maxInputTokens * bytesPerToken`) und verdrängt
  gewichtete Notizen sofort. Der normale Jobpfad kappt nur den Digest pro Turn
  gegen dieselbe Capability, damit ein kurzer kleiner Fallback die persistenten
  Notizen nicht dauerhaft löscht.
  `archiveSession()` setzt `archived_at` und die einzige Löschfrist `purge_after`
  (API-Alias `expiresAt`) auf 30 Tage. `close` ist nur noch ein Alias dafür;
  `restoreSession()` macht das Archiv wieder aktiv, `deleteSession()` entfernt
  Gespräch und Session-Zeile hart, ohne Workspace- oder Projektdateien
  anzufassen. Die Job-Zeilen bleiben als Archiv (`archived_at`): Ledger,
  Telemetrie und Kosten behalten ihren Bezug, die aktive Sicht `jobs_active`
  blendet sie aus. Fällige Archive werden
  beim Start, im Manager-Heartbeat und zusätzlich durch einen stündlichen
  Daemon-Sweep entfernt; ein nie terminal gewordener Legacy-Job hält den
  Sweep nicht auf.
  `config.batch` steuert die Aufteilung: viele kleine Kontextsammler, wenige Denker, kleine
  Editor-Slices und mehrere Reviewer. `POST /api/sessions/:id/swarm` legt diese Jobs an;
  mit `role:"orchestrator"`, `orchestrator:true` oder `hierarchical:true` wird stattdessen
  ein expliziter persistenter Orchestrator-Run als Wurzel angelegt. Ohne diesen Marker
  laufen die Jobs als unabhängige parallele Slices, nicht als verkettete Pipeline. Ein Job auf
  eine geschlossene Session wird abgewiesen, ein Schwarm liefert HTTP 409.
  Die Rolle `orchestrator` ist wählbar und wird als **eine** persistente Instanz geführt;
  `board.checked` akzeptiert sie, `orchestrator.mjs` wird als Alias kanonisiert.
- **Hierarchie**: `{goal, role:"orchestrator"}` (Alias `orchestrator:true` oder
  `hierarchical:true`) startet einen Orchestrator-Job statt eines
  flachen Batches. Der Orchestrator delegiert nur an `department-manager`, diese nur an
  `team-lead`, Teamleads an `code-researcher`, `editor`, `crosscheck` oder `test-agent`.
  Die Werkzeuge `dispatch_job` (einzeln) und `dispatch_jobs` (1–12 Jobs atomar) sind
  ausschließlich für diese drei Managerrollen sichtbar; Kind-Jobs tragen `parentId` und
  bleiben in derselben Session. `dispatch_jobs` validiert alle Einträge vor dem ersten
  Insert und schreibt den Batch über denselben `enqueueBatch`-Pfad wie der Nutzer-Schwarm.
  Ein fehlgeschlagenes direktes Kind wird nur durch einen Reparaturjob mit
  `replaces_job_id` ersetzt; gleiche Rolle allein reicht ausdrücklich nicht.
  Dedupe, Max-12 und Inserts laufen in einer `BEGIN IMMEDIATE`-Transaktion; auch zwei
  parallele Batches können den Deckel nicht gemeinsam überschreiten. Ein ungültiger
  Eintrag weist den ganzen Batch ab. Keine Rolle überspringt
  eine Ebene, keine Managerrolle schreibt selbst Code.
- **Autonome Mission**: `POST /api/missions` startet die feste Stufenfolge Planung →
  Plan-Review → Implementierung → Review → Härtung → Endabnahme → Push. Jede Stufe ist ein
  Orchestrator-Job; `advanceMissions()` im Heartbeat wartet auf den kompletten Job-Baum und
  prüft Contract, `scope`/`acceptance`, für Fachstufen `evidence` und die Kind-Contracts,
  bevor sie die nächste Stufe startet. Die Push-Stufe erzeugt ein persistentes Release mit
  Diff und Destill-Evidenz; die Mission steht `awaiting_release`, bis ein Mensch Commit/Push
  (optional PR/Merge) freigibt. Ohne Git-Repo oder bei geschützten Pfaden bleibt das
  Release `blocked`, niemals ein stiller Erfolg. Fehlt nur der **Remote**, blockiert es
  nicht: der Baum wird lokal committet, der Push als `skipped` mit Grund vermerkt, die
  Mission abgeschlossen — Stage 7 hat dann nichts zu tun, nicht versagt. Der lokale Commit
  läuft auch im `manual`-Modus: ohne Remote gibt es keinen Push, den ein Mensch freigeben
  könnte; die Alternative wäre ein Release, das auf einen Knopf wartet, den es nicht gibt.
  Nach menschlichem Push/PR laufen Destill,
  gewichtetes Self-Improvement und Cleanup/Tree-Validierung parallel im Hintergrund; ohne
  Tests. `manual` ist Default; `autonomous` pusht nur auf einem Arbeitsbranch und wartet
  danach auf den PR-Button.

  Der Scope ist versioniert: `PATCH /api/missions/:id` erhoeht `revision`, verwirft den
  aktiven Stufenjob samt Kindern und laesst `advanceMissions()` die Stufe unter der neuen
  Revision neu einordnen (`replan_pending`); ein laufender Provider-Call wird nicht
  abgeschnitten, der Job endet am naechsten Schritt als `cancelled`. Aus `blocked` heraus
  laeuft derselbe Weg, `POST /api/missions/:id/resume` setzt nur fort. Manager haben
  `report_progress`; Berichte stehen in `mission_reports` und in der Stufe, ein Watchdog
  meldet Stillstand nach `config.missionStageStallMs` (Default 20 Minuten).

  Der Release-Snapshot enthaelt HEAD, Branch/Remote und einen SHA-256-Hash ueber Status und
  Diff. `approve` prueft ihn vor dem Commit erneut; ein zwischenzeitlich veraenderter
  Arbeitsbaum wird blockiert statt ungesehen gepusht. Commits setzen die konfigurierte
  Identitaet `VANNON091118`; PR-Bodies enthalten Evidenz, Scope, Schritte und Diffstat.
  Der Header-Knopf `Freigaben` und die Queue im Modal holen offene Releases zurueck; ein
  abgebrochener Git-Lauf wird beim Neustart sichtbar `blocked`, nicht ewig `running`.
  Ein zweiter Schwarm in derselben Session bekommt nach einem abgeschlossenen Release ein
  neues Gate; ein laufendes/awaiting Release bleibt gesperrt.
- **Freigaben und Selbstreparatur**: `POST /api/jobs/:id/release` hängt eine Freigabe an den
  laufenden Job an. Manager können dasselbe für **direkte Kinder** mit `release_job` tun;
  `test-exec` ist nur für `test-agent` erlaubt. Der Test-Agent bekommt damit `run_test`,
  aber nur für `node-check` oder `node-test` mit relativer Datei. `node-test` läuft in einer
  Kopie ohne `.env`, Secrets, Git-Historie, Datenbank und `node_modules` und mit
  Node-Permission-Sandbox. Für fehlgeschlagene direkte Kinder legt `repair_job` einen neuen
  Job mit `replaces_job_id` an; der alte Fehler bleibt sichtbar. Es gibt keinen allgemeinen
  Shell-Zugriff und keinen stillen Retry. Die verbleibenden Grenzen stehen in `todo.md`.

## HTTP

| Route | Zweck |
|---|---|
| `GET /api/health` | Lebt der Daemon? Pfad der DB, Laufquelle |
| `GET /api/status` | Queue, Jobs, Agenten, Beleg-Zähler, Provider |
| `GET /api/runs` | Daemonläufe (`host`/`docker`) mit Start, Ende, Ergebnis (`ok`/`crash`), Jobzahl |
| `GET /api/agents` | Agenteninstanzen mit Owner, Status und Historie |
| `POST /api/agents` | `{role, owner?, parallel?}` — neue Instanz |
| `POST /api/agents/:id/retire` | Instanz aus dem aktiven Schwarm nehmen |
| `POST /api/jobs` | `{role, task, context?, model?, approvals?, sessionId?}` → 202 |
| `GET /api/jobs/:id` | Job samt Contract, Ergebnis und Fehler |
| `POST /api/jobs/:id/release` | `{approvals|scope, note?}` — Freigabe in den laufenden Job; `test-exec` nur für `test-agent` |
| `GET /api/model-scores?scope=` | gelernte Qualitäts-/Verfügbarkeitsvektoren je Provider/Modell |
| `GET /api/capabilities?provider=&model=` | persistenter Capability-Snapshot mit Quelle, Trust, Ablauf und Unknown-Feldern |
| `POST /api/capabilities/refresh` | `{provider}` — offizielle `/models`-Metadaten einlesen und nur gemeldete Felder persistieren |
| `GET/POST /api/sessions` | Sessions mit Projekt, Budget, Notiz-/Jobzahl, `archivedAt` und `expiresAt` / neue Session |
| `GET /api/sessions/:id` | Session plus aktueller, budgetierter Digest |
| `GET /api/sessions/retention` | Aufbewahrungsfrist in Tagen (`retentionDays`) |
| `POST /api/sessions/:id/close` | Session archivieren (Alias für `/archive`) |
| `POST /api/sessions/:id/archive` | Session mit `archivedAt`/`expiresAt` archivieren; aktive Jobs blockieren |
| `POST /api/sessions/:id/restore` | Archivierte Session wieder aktivieren und die Frist löschen |
| `DELETE /api/sessions/:id` | Session samt Verlauf, Notizen und Jobs endgültig löschen; Workspace bleibt |
| `POST /api/sessions/:id/swarm` | Batch aus `{goal, collectors?, thinkers?, editors?, reviewers?}` oder `{goal, role:"orchestrator"}` / `{goal, orchestrator:true}` / `{goal, hierarchical:true}` für den persistenten Orchestrator-Pfad |
| `GET/POST /api/missions` | autonome Missionen lesen / `{goal, sessionId}` starten |
| `GET /api/missions/:id` | Stufen, Job-IDs, Scope-Revision, Berichte und Release-Gate (`awaiting_release`) |
| `PATCH /api/missions/:id` | `{scope?, acceptance?, note?}` — Revision hochzaehlen, alte Arbeit verwerfen, Stufe neu einordnen |
| `POST /api/missions/:id/resume` | blockierte Mission unter dem aktuellen Scope fortsetzen |
| `POST /api/jobs/:id/message` | `{body}` — Nutzernachricht in die Inbox eines wartenden/laufenden Jobs |
| `POST /api/jobs/:id/cancel` | queued/waiting sofort `cancelled`, running per Abbruchflag (exit 98) |
| `POST /api/intake` | `{task, context?, mode?, role?, sessionId?, workspace?}` — Lane wählen und ausführen; `chat` antwortet direkt (200), `quick`/`mission` nehmen an (202) |
| `POST /api/intake/preview` | nur klassifizieren: `{lane, reason, signals}` für die Anzeige im Composer |
| `GET/POST /api/releases/config` | Release-Modus (`manual`/`autonomous`), Ton, Remote, Base, Cleanup |
| `GET /api/releases?limit=&state=` | persistente Releases (Liste ohne Diff) |
| `POST /api/releases/prepare` | `{scopeType, scopeId}` — Diff/Evidenz einfrieren (Session oder Mission) |
| `GET /api/releases/:id` | Release samt Diff, Evidenz, Operationen und Hintergrundstatus |
| `POST /api/releases/:id/approve` | `{actions:[commit,push,pr,merge], commitMessage?}` — explizite Git-Ausführung |
| `POST /api/releases/:id/tone` | `{tone}` — Evidenz neu destillieren (`sachlich`/`knapp`/`sarkastisch`) |
| `GET /api/board` / `POST /api/board` | Threads, Agenten-Status und Digest lesen / Beitrag mit `mentions` |
| `POST /api/board/:id/comments` | Antwort als Kommentar (setzt Antwort-Beleg) |
| `POST /api/board/:id/fetch` | `{role}` — Abruf festhalten (noch kein Lesen) |
| `POST /api/board/:id/read` | `{role}` — Lesebestätigung festhalten |
| `POST /api/board/:id/close` | Thread schließen |
| `GET /api/trace?limit=` | letzte Ereignisse |
| `GET /api/patches` | Patch-Bundles aus `factory/patches` und ihr Zielstatus; ohne `FACTORY_PATCH_ROOT` ehrlich `configured: false` |
| `POST /api/patches/plan` | `{id}` — vollstaendiger Plan ohne Schreibzugriff, inklusive `fingerprint` |
| `POST /api/patches/apply` | `{id, plan}` — wendet genau den geplanten Stand an; abweichender Fingerabdruck → `409 stale_plan` |
| `GET /api/events` | SSE-Livestream |
| `GET /api/routing` | RPM, effektives Limit, Cooldown, Latenz je Key; dazu Endpoint, `expectedLimit`, `freeSlots` und der Vision-Pool |
| `GET /api/workspaces` | erlaubte Workspaces aus Env und UI-Registry; nur Name/Label/Modus/Quelle, kein Host-Pfad |
| `GET /api/workspaces/browse?path=` | Ordnerbaum für die explizite Auswahl; liefert Verzeichnisnamen, keine Dateien |
| `POST /api/workspaces` | `{name, path, readOnly, confirm, confirmWritable?}` — realpath-validierte Registrierung; Default read-only |
| `DELETE /api/workspaces/:id` | entfernt nur einen Registry-Eintrag; Env-Einträge und Ordner bleiben unberührt |
| `GET /api/roles` | verfügbare Rollen, inklusive `atomizer` und `dynamic` |
| `POST /api/roles` | `{role, prompt?, from?}` — Rolle einwechseln (409 wenn vorhanden) |
| `DELETE /api/roles/:role` | dynamisch eingewechselte Rolle entfernen |
| `POST /api/roles/:role/mode` | `{mode: normal\|strict\|loose}` |
| `GET /api/config` | Provider, Key-Status (Quelle `process`/`data`/`project`/`secret`), aktive Modell- und Providerliste, Overlay-Pfad |
| `GET /api/providers` | Provider-Templates mit Verfügbarkeit, Key-Anzahl und Quelle |
| `POST /api/config/provider` | `{provider, model?, baseUrl?}` — Provider aktivieren; `baseUrl` nur bei `custom` |
| `POST /api/config/key` | `{name, value}` — schreibt nur ins Overlay, nie in `factory/.env` |
| `DELETE /api/config/key/:name` | Overlay-Eintrag entfernen |
| `POST /api/config/test` | `{provider?, name?, value?, model?}` — echter Test gegen genau diesen Provider: Modelle + 1 Completion-Token; `value` wird nicht gespeichert |
| `POST /api/config/models/fetch` | `{provider?}` — echte `${base}/models`-Abfrage; der erste Key wird gesendet, falls vorhanden, öffentliche Endpunkte brauchen keinen. Füllt den **Katalog** (Preis USD/1M und Free-Status, falls geliefert); nichts wird automatisch in den Pool gewählt |
| `POST /api/config/models` | `{provider?, model, contextWindow?, maxOutputTokens?, priceIn?, priceOut?, free?, weight?, pool?}` — Modell manuell anlegen, per `pool: true` in den Pool legen oder Gewicht aendern. Gewicht > 0 auf einem Kandidaten wählt ihn aus; Gewicht 0 pausiert ein Pool-Modell |
| `POST /api/config/models/remove` | `{provider?, model}` — nimmt aus dem Pool, der Katalog-Eintrag mit Preis/Kontext bleibt; auch ein Template-Modell wird normal entfernt und kann per `+ Pool` wieder ausgewaehlt werden |
| `GET /api/status` | enthält `heartbeatAt`, `heartbeatAgeMs` und `statuses` |
| `GET /api/github/status` | OAuth konfiguriert?, Login, verbundene Repositories (ohne Token, ohne Host-Pfade) |
| `POST /api/github/oauth/start` | Authorize-URL mit Single-Use-State; 409, wenn `GITHUB_CLIENT_ID`/`GITHUB_CLIENT_SECRET` fehlen |
| `GET /api/github/oauth/callback` | HTML-Seite; tauscht den Code serverseitig und speichert das Konto |
| `POST /api/github/logout` | Verbindung lösen (Klone und Worktrees bleiben) |
| `GET /api/github/repos` | Repositories des Kontos mit `connected`-Markierung; `truncated: true` ab 500 statt stillem Kappen |
| `POST /api/github/repos/connect` | `{fullName}` — klont nach `data/github/repos/<owner>__<repo>`, idempotent |
| `DELETE /api/github/repos/:id` | Verbindung lösen; `?remove=1` entfernt Klon und Worktrees (erst Dateien, dann die Zeile) |
| `GET /api/github/repos/:id/worktrees` | Worktrees des Klons (`git worktree list --porcelain`) |
| `POST /api/github/repos/:id/worktrees` | `{branch, create?}` — `git worktree add` unter `data/github/worktrees/...` |
| `DELETE /api/github/repos/:id/worktrees?path=` | Worktree entfernen, nur innerhalb des Worktree-Verzeichnisses |

## Lanes: direkt, schnell, Mission

Der Composer fährt nicht mehr jede Anfrage durch die siebenstufige Mission.
`POST /api/intake` klassifiziert vor der Queue und wählt eine von drei Lines:

| Lane | Was läuft | Wann |
|---|---|---|
| `chat` | eine Modellantwort, kein Job, keine Mission, **keine Werkzeuge** | Frage (auch „Was ist der Plan?“) oder Nachricht ohne Auftrag bis 600 Zeichen; auch „Hi“/„Danke“ |
| `quick` | ein einzelner Job (Default `editor`), kein Manager-Baum | Handlung (Verb, auch Imperativ) oder Dateibezug bis 600 Zeichen |
| `mission` | die bestehende Mission mit Plan, Review, Härtung, Gate | > 600 Zeichen, > 5 Zeilen, Codeblock, starkes Wort (Refactor, Migration, Release, Audit …) oder schwaches Wort im Aussagesatz (Plan, Stufen, Agenten …) |

Vor der Leiter sitzt der **Werkzeug-Vorfilter** (`lib/intake/prefilter.mjs`).
Er erkennt rohe Kommandos (`git status`, `npm test`, `cat datei`, `curl url`)
und übersetzt sie in einen Auftrag, bevor ein Modell sie sieht. Lesen und
Suchen gehen als kurzer Job an `code-searcher`; Test und Build an `test-agent`;
Git-Eingriffe (`git pull`, `git push`, …) als Mission an den Orchestrator, der
Freigaben und Reihenfolge bestimmt. Der Nutzer muss also nie ein Kommando oder
einen Job-Namen nennen — er beschreibt, was er will.

Im React-Leitstand teilen sich Dock und Büro denselben Eingang: beide rufen
`sendOrchestratorChat`, und `POST /api/intake/preview` liefert das Label
(„Frage senden“, „Job senden“, „Mission starten“; bei laufendem Orchestrator
„Nachricht senden“). Läuft in der Session ein Orchestrator, geht jede Nachricht
dieses Eingangs an ihn — auch eine als Chat klassifizierte Frage; die Vorschau
entscheidet nur ohne aktiven Lauf. Eine zweite Mission ist ein eigener,
sichtbarer Knopf und verlangt bei laufender Mission eine Bestätigung. Ohne gewählte Session legt der
Intake für Quick/Mission eine an und übernimmt Projektlabel und Workspace aus
der Eingabe; eine Frage antwortet direkt. Der Chat übernimmt sie, statt in der Gesamtansicht zu bleiben.

Die Antwort enthält `lane` und `reason`; `POST /api/intake/preview` liefert nur
die Entscheidung für den Badge im Composer. `mode: "chat"|"quick"|"mission"`
überstimmt die Heuristik, `role: "orchestrator"` erzwingt die Mission
(bestehende Default-B-Semantik), eine explizit gewählte Rolle bleibt ein
einzelner Job. Ohne `sessionId` legt der Intake für `quick`/`mission` eine
Session aus dem Auftrag an; `chat` braucht keine.

`chat` ist ein einzelner Completion-Call über denselben Key-Router und dieselben
Provider-Fallbacks wie ein Job, aber mit `maxSteps: 0`: keine Werkzeuge, kein
Contract, keine Abschlussfloskel. Deshalb ist eine Frage mit Dateibezug keine
Direktantwort — sie sieht keine Datei und würde raten; sie geht als `quick` raus.

Der Umfang zählt aus dem Auftrag, nicht aus dem Kontextrahmen: sonst macht ein
langer Kontext aus „Was ist 2+2?“ eine Mission. Ein Dateibezug im Kontext
bleibt dagegen ein Werkzeugbedarf und geht als `quick` raus. `mode: "chat"`
ist auf dieselben 600 Zeichen/5 Zeilen gedeckelt — ein erzwungener Chat ist
kein Freibrief für einen 300-kB-Prompt.

Die Regeln sind eine Leiter, keine Zahlenreihe: erzwungene Lane → Umfang →
starkes Missionswort im Auftrag → Datei/Code → Frage → schwaches Missionswort
→ Handlung/„bitte“ → sonst Chat. Die Reihenfolge ist die Logik: ein starkes
Wort („Refactor die Auth-Schicht?“) schlägt die Frage, ein schwaches („Was ist
der Plan?“) nicht; ein Dateibezug schlägt beides, weil der Chat keine Datei
sieht. „Klein“ heißt „keine Absicht, etwas zu ändern“, nicht „unter 280
Zeichen“; ein 284-Zeichen-Auftrag mit Verb ist `quick`, eine 96-Zeichen-
Plauderei ist `chat`, „Mach das Fenster zu“ ist `quick`, „Der Baum ist groß“
nicht.

Grenze, ehrlich: Die Einordnung ist eine Heuristik auf Text, keine Semantik.
„Refactor“ in einer Frage landet in der Mission, eine Auftragsbeschreibung ohne
Verb bleibt Chat. Der Badge zeigt die Entscheidung vor dem Absenden, `mode`
korrigiert sie danach — ohne Rate-Runde. Badge und Submit laufen über dieselbe
Payload und dieselbe Klassifikation; der Test `route.preview_matches_submit`
hält das fest. Einen Dauer-/Token-Vergleich „quick gegen mission“ gibt es
nicht: belegt ist die Struktur (ein Job ohne Stufen, kein `missionId`), nicht
eine Stopwatch. Die Lane steht im Trace (`intake.lane`), nicht als Spalte in
`jobs` — nachträglich nach Lane auswerten lässt sich also noch nicht.

Belege: `npm run test:intake` (`EXPECTED.intake` = 96 Prüfungen: Leiter inklusive Imperativ/Nomen
und starkem/schwachem Wort, Grenze 600/601, Badge/Submit-Parität, Verzweigung,
Session-Aufräumen, Preview, Quick-Job ohne `missionId`, Mission, Direktantwort
gegen den lokalen Provider-Stub).

## GitHub-Konnektor

Der Daemon kann ein GitHub-Konto per OAuth verbinden, Repositories klonen und
daraus Worktrees anlegen. Alles bleibt lokal: Klone und Worktrees liegen unter
`factory/data/github/` (bzw. `FACTORY_DATA_DIR`), der Token steht in SQLite und
in keiner HTTP-Antwort. Jeder `git`-Aufruf ist ein `execFile` ohne Shell,
Branch- und Repo-Namen werden vorher gegen Pfad- und Ref-Tricks geprüft.

Konfiguration (Prozess, Overlay-Datei oder Docker-Secret):
`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, optional `GITHUB_REDIRECT_URI`
(Default `http://127.0.0.1:<port>/api/github/oauth/callback`) und
`GITHUB_OAUTH_SCOPES` (Default `read:user repo`). Ohne Client-ID/Secret
antwortet `POST /api/github/oauth/start` mit 409 statt mit einer toten URL.

Wer keine OAuth-App anlegen will, nutzt `POST /api/github/connect/gh`; der
Daemon liest die lokale `gh auth token`-Sitzung per `execFile` (ohne Shell),
prueft sie mit `whoami` und speichert sie serverseitig. Der Token erscheint
weder in der Antwort noch im Trace. `GET /api/github/status` nennt nur, ob gh
verfuegbar ist.

Ablauf: `POST /api/github/oauth/start` liefert die Authorize-URL, GitHub
schickt den Browser auf den Callback, der den Code serverseitig tauscht. Der
State ist Single-Use und läuft nach zehn Minuten ab. Danach klont
`POST /api/github/repos/connect` das Repo (private über einen
`http.extraheader`, damit der Token nicht in der Clone-URL und damit nicht in
`.git/config` landet). Ein bestehendes Verzeichnis am Zielpfad wird **nicht**
gelöscht: ist es kein Git-Repository, gibt es 409, und der Nutzer entscheidet.
Fehlt zu einer verbundenen Zeile der Klon, klont `connect` neu, statt eine tote
Verbindung zu melden. Der private Klon ist die eine Annahme, die dieser Stand
nicht selbst belegen kann: `http.extraheader` mit
`basic base64(x-access-token:<token>)` ist GitHubs dokumentierte Form für
App-Tokens; mit einem echten OAuth-Token und einem privaten Repo muss das
einmal von Hand bestätigt werden. Während des Klons steht der Token als
`-c http.extraheader=…` in der Prozessliste — auf einer Einzelnutzer-Maschine
tolerierbar, aber es ist ein Kanal, den man kennen muss; gespeichert wird er
dort nicht.

Worktrees entstehen mit `git worktree add` unter
`data/github/worktrees/<owner>__<repo>/<branch>`, wobei `/` im Branch als
`%2F` im Ordnernamen landet — `feature/x` und `feature__x` bleiben damit zwei
Verzeichnisse. `DELETE .../worktrees?path=` entfernt nur Pfade innerhalb
dieses Verzeichnisses; `DELETE .../repos/:id?remove=1` räumt Klon **und**
Worktree-Verzeichnis.

### Branch-, Diff- und PR-Übersicht

`POST .../sync` ist der einzige Remote-Schreibpfad (`git fetch --prune`).
`GET .../overview` liest danach lokal: Basis, ahead/behind, geänderte und
gelöschte Dateien, Konfliktstatus, letzten Commit und offene PRs. `POST
.../pulls` öffnet einen PR; der Konnektor merged nicht und löscht keine
Branches. Ein lokaler Branch ohne `origin`-Gegenstück bleibt sichtbar, ist
aber kein Git-QA-Material.

### Optionale Git-QA

Die Pipeline ist pro Repository opt-in (`factory_trusted`). Ohne Opt-in bleibt
sie beim Plan. Mit Opt-in rebased sie höchstens drei Branches pro Welle in
Wegwerf-Worktrees und pusht nur neue `factory/integration/<branch>`-Refs plus
PRs. `main` wird nie gemerged, kein fremder Branch force-gepusht. Vor Stufe 3
prüft ein Modell den Plan; ohne gültige Freigabe wird nicht gepusht. Ein
Konflikt und eine Löschung mit unklarer Richtung blockieren und erzeugen eine
Team-Eskalation. Eine Dateilöschung allein blockiert nicht, weil `main`
unangetastet bleibt. Die vier Agenten
`git-scout`, `git-rebaser`, `git-conflict-thinker` und `git-integrator` haben
stabile Keys im Team `gitqa`.

## Atomare Patch-Schnittstelle

Patches sind **Daten**, kein Code: eine JSON-Datei beschreibt pro Ziel einen
relativen Pfad, optional den erwarteten SHA-256 und die Edits (`find`,
`replace`, `count`); neue Dateien kommen ueber `create`. Die Runtime fuehrt kein
Patch-Skript aus. Genau deshalb darf die Schnittstelle ueberhaupt an der
HTTP-API haengen — sonst waere sie eine Remote-Code-Ausfuehrung mit Schleife
drumherum.

```bash
node factory/patch.mjs list              # Bundles und Zieldateien
node factory/patch.mjs plan --all        # Zielzustand rechnen (sequenziell), nichts schreiben
node factory/patch.mjs apply --all       # anwenden, sequenziell in ID-Reihenfolge
node factory/patch.mjs verify --all      # steht der Baum auf dem Post-Stand?
node factory/patch.mjs journals          # angewendet / rolled_back
node factory/patch.mjs rollback --last   # letztes Journal zurueckrollen
```

Ablauf: `plan` liest alle Dateien und rechnet den vollstaendigen Zielzustand,
schreibt aber nichts. Bei `plan --all` ist die Sicht sequenziell: Bundle N+1
wird gegen den simulierten Stand nach N geprueft, nicht gegen die unveraenderte
Platte. Sonst meldet ein Trockenlauf bei aufeinander aufbauenden Vor-Hashes
Konflikte, die es beim echten `apply --all` nie gibt. `apply` prueft zusaetzlich den Vor-Hash, sichert jede
Datei unter `.factory-patch/<bundle>-<zeit>/files/`, schreibt per Temp-Datei +
Rename und prueft danach jeden Nach-Hash. Ein Fehler beim zweiten
Schreibvorgang rollt den ersten zurueck. Das Journal haelt Vor-/Nach-Hash und
Backup und erlaubt `rollback` auch nach einem Neustart. Ein Lock verhindert
zwei parallele Laeufe auf demselben Root.

Ueber HTTP ist der Ablauf derselbe: `POST /api/patches/plan` liefert den
`fingerprint`, `POST /api/patches/apply` verlangt ihn. Ein zwischenzeitlich
veraenderter Arbeitsbaum wird mit `409 stale_plan` abgewiesen, nicht blind
ueberschrieben. Den Ziel-Root bestimmt ausschliesslich `FACTORY_PATCH_ROOT`;
ohne diese Variable ist die API ehrlich `configured: false` und verweigert
Plan/Apply, statt das laufende Repo zu bearbeiten. Ein Rewrite der
Runtime-Dateien wirkt erst nach einem Daemon-Neustart.

Durchgesetzt: relative Pfade ohne `..` oder Laufwerksbuchstaben; gesperrt sind
`.git`, `node_modules`, alle `.env*`, `factory/data`, `factory/secrets`,
`factory/state` und `.factory-patch`; UTF-8-Pflicht, maximal 4 MiB pro Datei,
50 Dateien und 60 Edits pro Bundle; gemischte Zeilenenden werden abgelehnt,
CRLF-Checkouts bleiben CRLF. Vor-Hashes werden LF-normalisiert verglichen:
derselbe Bundle-Hash trifft einen LF- und einen CRLF-Checkout, sonst waere die
Schnittstelle an die Zeilenenden genau dieses Arbeitsbaums gebunden. Das
Journal vermerkt `wrote` vor dem Rename, damit ein Abbruch zwischen Rename und
zweitem Journal-Schreiben beim Rollback nicht als "nicht geschrieben"
durchfaellt. Nicht garantiert ist Atomaritaet gegen einen Stromausfall mitten
im Rename — nur gegen Prozessfehler, Anker- und Hash-Konflikte.

Die drei ausgelieferten Bundles `001-cozy-runtime`, `002-routing-gewichte` und
`003-routing-hotpath` sind angewendet; `plan --all` und `verify --all` melden sie
im heutigen Baum als `already` / `ok`. Sie sind Zustandsbelege, keine
replaybaren Patches: nach der Modularisierung existieren 24 von 28
`find`-Ankern im heutigen Baum nicht mehr (001 11/13, 002 12/13, 003 1/2), ein
`apply` auf einem zurueckgerollten Baum wuerde deshalb `anker_fehlt` oder
`stand_abweichend` melden. Sie bleiben die Vorlage fuer neue Bundles: ID, Grund,
Abweichungen und Vor-Hashes stehen in der Datei selbst.

Der MCP-Pfad ist bewusst enger als die CLI: `factory_patches` darf `list` und
`plan`, aber `apply` nur mit `FACTORY_PATCH_MCP_APPLY=1`. Ein gesetzter
`FACTORY_PATCH_ROOT` allein macht aus einem Modellwerkzeug keinen Schreiber.
Die HTTP-API bleibt der Betreiberpfad mit Plan-Fingerabdruck.

## MCP

```json
{ "mcpServers": { "factory": { "command": "node", "args": ["<projekt>/factory/mcp.mjs"] } } }
```

18 Tools: `factory_status`, `factory_enqueue`, `factory_mission`, `factory_missions`, `factory_session`, `factory_job`, `factory_board_read` (Abruf),
`factory_board_ack` (Lesebestätigung), `factory_board_post`, `factory_board_comment`,
`factory_agents`, `factory_agent_spawn`, `factory_agent_retire`, `factory_role_swap`,
`factory_trace`, `factory_route`, `factory_runs`, `factory_patches` (`{action: list|plan|apply}`). Ist der Daemon nicht erreichbar, startet
der MCP-Server ihn über `server.mjs --ensure` selbst.

## Provider-Templates

`factory/providers/index.json` ist die Default-Quelle für Provider-Auswahl, Base-URL,
Default-Modell, Kontextfenster, Key-Namen und Auth; die Modell-Allowlist ist ein Overlay
aus Template plus `provider_models` (siehe Modell-Pool). Das Schema steht in
`factory/providers/README.md`. `factory/lib/providers.mjs` liest die Registry;
`FACTORY_PROVIDER` wählt den aktiven Eintrag (Default `nvidia`). Ein unbekannter Wert fällt
auf NVIDIA zurück. Die Auswahl liegt im Overlay (`DATA_DIR/env`), nie in `config.json`.

| ID | Free? | Default-Modell | Key-Variablen |
|---|---|---|---|
| `nvidia` | ja, ~40 RPM | `nvidia/nemotron-3.5-super-vl-120b-a12b` | `NVIDIA_API_KEY`, `NVIDIA_API_KEYS`, `NVIDIA_NIM_API_KEY`, `FACTORY_API_KEY`, `AGENT_KEYS` |
| `agnes` | ja, dynamisch ~20-30 RPM | `agnes-2.5-flash` (512K) | `AGNES_API_KEY`, `AGNES_API_KEY_2` |
| `openrouter` | ja, nur `:free` | `nvidia/nemotron-3.5-lightning:free` | `OPENROUTER_API_KEY` |
| `groq` | ja | `openai/gpt-oss-20b` | `GROQ_API_KEY` |
| `mistral` | nein | `mistral-large-latest` | `MISTRAL_API_KEY` |
| `gemini` | ja, projektabhängig | `gemini-3.5-flash-lite` | `GEMINI_API_KEY`, `GOOGLE_API_KEY` |
| `cerebras` | nein, 30-Tage-Trial | `qwen-3.8-27b` | `CEREBRAS_API_KEY` |
| `github` | retired, nicht aktivierbar | `openai/gpt-4o` | `GITHUB_TOKEN`, `GH_TOKEN` |
| `together` | nein | `MiniMaxAI/MiniMax-M3.1-Flash` | `TOGETHER_API_KEY` |
| `ollama` | lokal, keylos | `gpt-oss:20b` | — |
| `lmstudio` | lokal, keylos | beim Aktivieren aus `/v1/models` | — |
| `custom` | nein | eigene Modell-ID | `OPENAI_API_KEY` |

Die Spalte „Free?“ ist ein Hinweis, kein Capability-Versprechen. Maßgeblich sind
die versionierten `capabilities`-Profile mit `source`, `trust`, `expiresAt` und
`unknownFields`; ein fehlender Tageswert bleibt `null`, statt als unbegrenzt zu gelten.

## Testmatrix

`npm run test:docker` ist der echte Nutzer-E2E: Das Image wird gebaut, der Container
startet mit `FACTORY_WORKERS=1`, der Host-Stub wird über `host.docker.internal` erreicht,
und pro Lauf läuft genau einer von fünf rotierenden Fällen: Session+Job+Routing/Modell,
Schwarm-Batch, Mission mit Kindjob, den Playwright-UI-Pfad mit Projektfeld oder den
Workspace-Pfad mit echter W-Auswahl, Session-Bindung und Routing-Strom. Der sechste
Fall (Mehrturn-Fallback mit injiziertem Provider-429), der siebte Fall
(Contract v1/v2 mit echtem Router-Fallback) und der neue achte Fall
(Orchestrator-Tool-Batch mit zwei Kindern) sind bewusst nicht Teil der ungepinnten
Fünf-Fall-Rotation; der Standardlauf pinnt alle drei, direkt per ID sind sie ebenfalls
startbar. Der Lauf prüft
Health, UI/Module, Session-, Job-, Board-, Trace- und Model-Score-Persistenz; im
Stub-Modus sind echte Provider-Keys im Compose-Override leer. Der test-eigene Stack wird
im `finally` mit `down -v` entfernt; ein detached Watchdog raeumt auch nach einem harten
Prozessende auf. Ein gesetztes `COMPOSE_PROJECT_NAME` wird nicht uebernommen. `npm run test:docker:all`
fuehrt alle **neun** Rotationsfaelle, alle **acht** Docker-Faelle und danach den echten
Leer-Katalog-Fall aus; ein direkter Einzellauf bleibt ueber `FACTORY_DOCKER_E2E_CASE=0..7`
oder eine Fall-ID moeglich. `npm test` laeuft nativ: ohne Docker druckt der Lauf
`SKIP docker_e2e`; gruen ist er ohne offenen echten Fehlschlag (der Gate-Stand
steht im `SUMMARY` des Laufs und in `docs/metrics/`, nicht als Handzahl hier;
`mission` eingeschlossen: ohne Git-Remote wird lokal committet und der Push als
`skipped` vermerkt; ein Lauf mit echtem GitHub-Remote bleibt unbelegt). `release` /
`release-api` / `responsive` brauchen `gh`/Chromium und bleiben Umgebungsluecken. `FACTORY_DOCKER_E2E=0` laesst die Docker-Abnahme aus
(sie laeuft nur mit `--docker` bzw. `FACTORY_DOCKER_E2E=1`), und nichts erzwingt sie. Der
Rotationszähler liegt in `os.tmpdir()`.

`npm run test:docker:empty` ist bewusst **nicht** Teil dieser Rotation: eigener
`agentfactory-e2e-empty-*`-Stack, `FACTORY_WORKSPACES=""`, echte leere API und
deaktivierte UI-Option im Browser. So bleibt die Fünf-Fall-Rotation unverändert; der
`npm run test:docker:all` führt ihn nach den acht Docker-Fällen separat aus;
`npm run test:docker:only` fährt nur die Containerfälle, ohne den nativen Block zu
wiederholen.

Workspaces haben zwei Quellen: `FACTORY_WORKSPACES` (Name=Container-Pfad,
newline/semicolon-getrennt) und die UI-Registry. Env-Einträge sind unveränderlich;
ohne Suffix gelten sie als read-only und werden nur aktiviert, wenn der Mount
nachweislich read-only ist. Fehlt diese Nachweisquelle auf dem Host, bleibt der Eintrag
inaktiv, statt still schreibbar zu werden. Mit `|rw` gilt er als explizit schreibbar. Der Default `W`
wird über `${FACTORY_WORKSPACE_W_DIR:-./workspaces/W}` read-only nach `/workspaces/W`
gemountet; `E` über `${FACTORY_EDIT_WORKSPACE_DIR:-./workspaces/edit}` schreibbar nach
`/workspaces/edit` und mit `|rw` registriert. Auf Windows gibt es keine
`/proc/self/mountinfo`; dort gilt für read-only Env-Einträge die logische
`readOnly`-Grenze, ein explizit beschreibbarer Mount wird weiterhin abgelehnt.

Die Sidebar öffnet für neue Workspaces einen serverseitigen Ordnerbaum. Auswahl und
Registrierung sind zwei Schritte: erst Ordner wählen, dann Name und Modus bestätigen.
Der Server löst den Pfad per `realpath` auf, verlangt ein existierendes Verzeichnis,
lehnt Dateisystemwurzel, geschützte interne Pfade und einen bereits unter anderem Namen
registrierten realen Ordner ab und schreibt die Registry in `meta`
(`workspaces.registry.v1`). Der Ordnerbaum wird asynchron gelesen, damit langsame Netz-
oder OneDrive-Pfade den Daemon-Eventloop nicht blockieren. Die Root-Prüfung für Listen
und Jobs ist kurz gecacht, damit Status-Polls dieselben Pfade nicht ständig neu
auflösen; ein kalter toter Netzwerkpfad kann den ersten Aufruf weiterhin blockieren.
`readOnly` ist der Default;
Schreibzugriff muss gesondert bestätigt werden und wird bei einem nachgewiesenen
read-only-Mount abgelehnt. Die Modi gelten pro Workspace, nicht hierarchisch: ein
schreibbarer Eltern-Root bleibt für seine eigene Session schreibbar, auch wenn darunter
ein read-only Workspace registriert ist. Wer den Baum schützen will, registriert keinen
schreibbaren Eltern-Root.
Ein Drag-and-drop-Ordner kann je nach Browser nur den Namen liefern; dann öffnet die
UI den Ordnerbaum, statt einen Host-Pfad zu erfinden. Ein `file://`-Pfad wird übernommen,
wenn der Browser ihn liefert.
`GET /api/workspaces` liefert bei leerer Konfiguration den festen, host-pfadfreien
`reasonCode: "keine_konfiguration"`; nicht nutzbare Einzeleintraege tragen ihren
eigenen festen Grund (`nicht_erreichbar`, `nicht_read_only` usw.). Registrierte Einträge
tragen `source: "registry"` und `removable: true`; Env-Einträge bleiben `source: "env"`.
Die Listen-API gibt weiterhin keinen Root aus.
`FACTORY_DOCKER_E2E_LIVE=1` nutzt NVIDIA aus `factory/.env`; der Key geht nur über die
Compose-Prozessumgebung, nicht in die Override-Datei. Akzeptiert wird im Live-Modus ein
formal gültiger `partial`-Contract; der UI-Fall braucht
`@playwright/test` und einmalig `npm run test:ui:install` (Chromium).

Ein frisches `docker compose -f factory/docker-compose.yml up -d --build daemon` nutzt
das Default-Projekt `agentfactory`; der E2E-Runner erzeugt dagegen immer ein eigenes
`agentfactory-e2e-*`-Projekt und ruft nur dort `down -v` auf.

`npm run test:routing` fährt vier Schichten: die reine Policy (Hot-Peak, Fehlerdruck, alle
Modelle als Kandidaten), die statische Matrix mit neun Szenarien
(drei Pipeline-Reihenfolgen × Worker 1/3/6) samt Provider-Spread und 429-Risiko, einen
DB-Test für Persistenz und EWMA der Score-Vektoren sowie einen echten Daemon im
**deterministischen Local-Stub-Modus** (`routing-e2e/local-stub`, keine echten
Provider-Credentials). Drei parallele Jobs werden über mindestens zwei der
konfigurierten Provider verteilt; der Test pinnt kein Modell, das seiner eigenen
Spread-Behauptung widerspricht. Scores werden gelernt, eine Freigabe wird in einen
laufenden Job geschoben, und nur der `editor` darf schreiben. Ein injizierter 429 auf
NVIDIA belegt den Fallback auf Agnes; der Score muss NVIDIA als fehlgeschlagen und
Agnes als erfolgreich verbuchen, nicht umgekehrt. Der Modus wird im Testlauf sichtbar
ausgegeben; es gibt in diesem Lauf keine unausgeführte Live-Behauptung.

`npm run test:sessions` prüft zusätzlich das harte Session-Budget, die Gewichtung der
Notizen (wichtige überleben), den harten Prompt-Deckel und dass `orchestrator` als Rolle
existiert sowie Pfad-/Dateinamen auf `orchestrator` kanonisiert werden. Danach startet
`session-api.mjs` einen echten Daemon und prüft Session-CRUD, Digest, Batch-Start,
Job-Zuordnung, geschlossene Sessions (400/409) und die Notiz nach dem Lauf per HTTP.
`npm run test:session-lifecycle` prüft den Lifecycle direkt: `closed`-Metadaten,
30-Tage-Frist, Restore, aktive-Job-Sperre, Altbestands-Reparatur,
Hart-Löschung ohne Workspace-Anfassen, Legacy-Job-Sperre, Frist- und
Datumswert-Reparatur, Restore-Trace und Hart-Purge eines faelligen Archivs mit haengendem Legacy-Job (28 Checks).

`npm run test:capabilities` prüft die Registry separat: bekannte Context-/Output-
Werte, Input-Ableitung, `unknown`/`null` statt Infinity, abgelaufene Profile,
Provider-Metadaten-Merge, den persistenten Snapshot, den Runtime-Vorrang eines
Metadata-Updates, dessen Überleben eines erneuten Syncs, den `/models`-Refresh
und das Compression-Rebudget mit `modelCapability`. Die Matrix wird aus
`providers/index.json` erzeugt: **jeder** Provider und **jedes** konfigurierte
Modell muss mit Context, Output-Reservierung, Trust/Quelle, Profilversion,
Ablaufstatus und `unknownFields` exakt übereinstimmen — sowohl im persistenten
Snapshot als auch über den Runtime-Pfad `providerModel()`. Die erwarteten
`unknownFields` werden unabhängig aus den Profilfeldern abgeleitet; bloße
Zeilenzahl oder `stored[0]` reichen nicht als Nachweis.

`npm run test:hierarchy` prüft die Delegationskette und die harten Grenzen:
Orchestrator → Abteilungsmanager → Teamlead, inklusive `parentId`, Session-Pflicht,
abgelehnter Ebenensprünge und fehlendem Delegationswerkzeug für Editoren.

`npm run test:missions` prüft die autonome Stufenfolge ohne LLM: Planung bis Endabnahme,
das Release-Gate mit Diff/Evidenz und dass kein `publish`-Job erfunden wird.

`npm run test:patches` prueft die Schnittstelle ohne Netzzugriff: `patches.mjs`
sichert Plan ohne Schreibzugriff, alles-oder-nichts-Apply, Rollback nach
injiziertem Schreibfehler, Stale-Hashes, Symlink-/Case-/TOCTOU-Grenzen und
Idempotenz; `graph.mjs` faehrt den echten Graphen im DOM-Shim (Delegationskanten,
Rollen-Identitaet, escaping); `patch-api.mjs` startet einen Daemon mit Temp-DB
und zweitem Checkout und prueft Plan, stale-Plan, Apply und fremden Origin.
Kein Netz, keine Provider-Keys.

`npm run test:release` legt ein temporäres Repo mit Bare-Remote an und prüft Diff,
Evidenz/Ton, expliziten Commit/Push, die parallele Hintergrundarbeit, Autonomie auf
Arbeitsbranch und `main`-Schutz sowie den ehrlichen Blocked-Pfad bei fehlendem Remote.

`npm test` ist das **Push-Gate**. `verify.mjs` fährt aus der Tabelle
`factory/test/suites.mjs` zuerst die Suiten mit `gate: true` — Domain, Gewichte,
Patch-Engine, Graph, Contract-Gate und der `run-all`-Selbsttest — in einem
begrenzten Worker-Pool, Default 4 (`--jobs N`, `--jobs 1` = historische
Reihenfolge, Env `FACTORY_TEST_JOBS`). Unter Windows sind es Default 2, weil
vier gleichzeitige Node-Kinder dort unter Last mit `STATUS_DLL_INIT_FAILED`
(0xC0000142) abbrechen können, bevor Testcode läuft; ein solcher leerer
Prozessstart bekommt genau einen zweiten Versuch, ein roter Test oder Timeout
nie. Jeder Pool-Teil und der Pool selbst
haben 60 s (`GATE_SUITE_LIMIT_MS`/`GATE_BUDGET_MS`); ein Riss ist ein
namentlicher FAIL (`GATE fail: testzeit`), kein stilles Kürzen und kein größerer
Timeout per Aufruf. Was nicht ins Gate gehört, wird im `SUMMARY` als `skip`
genannt, nicht als 0 verkauft. Danach laufen die als `separated` markierten
Kerntests — `mission` (30), `releaseLocal` (21), `progression` (27),
`delegation` (39, seit 13.12.2026: im Pool reichte die Zeitgrenze auf einem
langsamen Host nicht) — seriell und ohne Wanduhr; ihre Ergebnisse zählen in
dasselbe Gate.
`npm run test:separated` fährt genau diesen Block allein. Ein abgebrochener
Lauf hinterlässt eine Marke im System-Temp; der nächste Lauf nennt ihn, statt
bei null anzufangen.

Alles andere ist die ausdrücklich manuelle Tiefenabnahme `npm run test:deep`
(`verify.mjs --deep`): Modell-Pool inkl. Drawer-Code, die neun Rotationsfälle,
Release-/Auth-/Session-/Delegationsstrecken, `hooks`, Missions-/Idle-Suiten,
`job-input` und der Rotations-State-Selbsttest. Sie dauert Minuten und ist
genau deshalb kein Gate.

Der Browser-E2E-Lauf ist **kein** Teil der Tiefenabnahme: er schreibt seine
eigene Zusammenfassung, fährt einen ganzen Arbeitsfluss gegen den echten Daemon
und belegt als kontrollierter Benchmark (`npm run test:e2e`) mehr als eine Zeile
zwischen vierzig anderen. Alternativ fährt ihn ein manueller Test-Turn und der
Lauf wird am Log beurteilt. `npm run test:deep:e2e` (oder `--e2e`) nimmt ihn
ausdrücklich in die Tiefenabnahme; im `SUMMARY` steht dann `e2e=80/80` statt
`skip`. Dort laufen die Rotationsfälle
isoliert ohne Sperre, weil jeder Fall per `FACTORY_TEST_CASE` eigenen State,
eigene DB und einen freien Port bekommt; Sperren verhindern Kollisionen
(`e2e`+`patch-api` teilen eine Temp-Wurzel, `delegation-loop`+`release-api`
beide Port 7814). Der Volllauf-Messstand steht im
[Messblock](../docs/audits/testkette/runner-messung.md) bzw. in
[`metrics.json`](../docs/audits/testkette/metrics.json).

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-10):** 2.388 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.388 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end --> Nur der separierte
Block, die Tiefenabnahme, die Containerabnahme und der Gewichts-Benchmark
dürfen länger als 60 s laufen. Die Docker-Fälle laufen nur mit
`--docker` bzw. `FACTORY_DOCKER_E2E=1` (`npm run test:docker:all`, wenn Docker da ist)
als serieller Block. Ein roter E2E-Lauf
verhindert den Rotationsfall nicht. Die Rotation zieht bei jedem Lauf einen von neun
integrierten Fällen: Hot-Peak plus Provider-Pin,
Provider-Pin mit zweitem Modell plus Job-Persistenz, Hierarchie-Dedupe über zwei Ebenen,
Missions-Handoff mit Contract-Gate (inklusive Negativfall), ein echter Daemon mit
HTTP-Session/Mission, Session-Budget/Rebudget, Compression/Rebudget mit Modellfenster,
ein echter 429-Fallback über Stub und Daemon sowie ein blockiertes Kind. Kein Fall ist eine
isolierte Einzelassertion; jeder berührt mindestens zwei Schichten, und Router-Entscheidungen
landen im Job. Der Zustand liegt außerhalb des Testverzeichnisses in einer kleinen SQLite-Datei,
damit das Aufräumen von `factory/test/.tmp` ihn nicht zurücksetzt; Checkout-Hash trennt
Arbeitsbäume, `BEGIN IMMEDIATE` serialisiert parallele Läufe. Der Zähler rückt erst nach
einem grünen Fall weiter, `FACTORY_TEST_CASE=0..8` erzwingt einen bestimmten Fall für die
Reproduktion; `FACTORY_TEST_CASE_ID` pinnt ihn ohne Indexkopplung. `test:rotation:self` prüft Zählerfortschritt, Override, absichtlichen roten
Fall, kaputten State und den Fehler-Hook. `test:run-all:self` prüft den Fehlerpfad des
Gesamtläufers: E2E rot, Rotation startet trotzdem, Gesamt-Exit ungleich null.

Das Template ist kein Versprechen über Kontingente: OpenRouter begrenzt `:free` auf
20 RPM und 50 Requests/Tag ohne Guthaben (1000/Tag ab 10 Credits), Groq auf 30 RPM,
1000 Requests/Tag und 8000 TPM. Cerebras hat kein dauerhaftes Free-Tier. Mistral verlangt
Abrechnung und Prepaid; Together hat keinen Free-Trial (einzelne Modelle sind kostenlos).
GitHub Models ist seit 30.07.2026 vollständig retired und bleibt mit `retired: true`
gesperrt. Werte stehen in `providers/index.json` und in der UI, nicht hartcodiert im Router.

Ein Providerwechsel setzt `FACTORY_PROVIDER` und `FACTORY_MODEL` im Overlay und lädt die
Key-Pools neu. `loadKeys()` geht über `providerKeys()` und liest die `keyEnv` des aktiven
Providers; NVIDIAs `AGENT_KEYS_FILE` wird nur für NVIDIA addiert. Jeder Provider hat einen eigenen
Pool im Router; der beim Jobstart gewählte Provider bleibt die Präferenz, damit ein UI-Wechsel
während des Laufs weder Key-Pool noch Modell verschiebt. Nur der Smart Router darf bei leerem
Pool oder RPM-Klemmung auf einen expliziten Fallback wechseln; ein globales `FACTORY_BASE_URL`
gilt ausschließlich für den gepinnten Provider, nie für Fallback-Routen. Nach außen heißt ein Key
`provider#key#n`, nicht nur `key#n`. `ollama` und `lmstudio` bekommen einen leeren
Dummy-Slot, damit Routing und Job-Code keine zwei Sonderpfade brauchen; `auth: none`
sendet keinen `Authorization`-Header. Seit S2 sind keylose Provider
**gleichberechtigte Kandidaten**: `routableProvider()` entscheidet für Scan und
Ausführung gleich (nicht retired und `auth: none` oder Key vorhanden), der keylose
Provider konkurriert mit seiner Capability statt mit einer Key-Anzahl. Ein
gesperrter Key beendet den Versuch nicht (A2): erst die nächste Route der
Rangfolge, bei erschöpfter Kette begrenzte Warteversuche innerhalb eines
Gesamtbudgets (`config.keyWaitMs`, Default 60000 ms), danach der Fehler. Mehr
als ein Versuch ist Absicht: eine Welle über der RPM-Grenze verliert am
Fensterrand den Slot und braucht den nächsten, kein neues Fenster. Auth ist `bearer`, `x-api-key` oder `none`.
Gelernt wird seit S4 aus dem Job-Ledger, nicht aus Provider-Versuchen: `jobs` ist
die Quelle, `model_scores` die Ableitung (`factory/lib/job-ledger.mjs`,
`recordJobOutcome()`, `rebuildModelScores()`). `quality` kommt aus dem
Job-Ergebnis, `contractValidity` (1 − Anteil Jobs ohne gültigen Contract) ist die
sechste Vektor-Dimension; `contractRejectRate` wird daraus abgeleitet und nicht
gespeichert. Ein ungültiger Contract ist auch eine Aussage über die Route: nach dem
ersten Fehlschlag verlässt sie die Kette (`routing.contract_advance` im Trace), der
nächste Versuch geht auf den nächsten Kandidaten. Bleibt nur eine Route übrig, läuft
der Format-Retry auf ihr — ein kaputter JSON-Block ist dort reparierbar, ein
strukturell unfähiges Modell nicht.
`max_tokens`, Tool-Support und Kontextfenster kommen aus dem Template; optionale Header
(z. B. OpenRouter `X-Title`) stehen im Template. Die Modell-Allowlist ist ein Overlay:
`factory/providers/index.json` liefert die Default-Modelle, `provider_models` in SQLite
ergaenzt live per `POST /api/config/models/fetch` entdeckte und manuell gepflegte Modelle.
`modelIsValid()` akzeptiert beide Quellen; ein Modell, das in keiner steht, bleibt
abgelehnt. `allowAnyModel` gilt weiterhin nur für lokale/custom Ziele. `OLLAMA_BASE_URL`
und `LMSTUDIO_BASE_URL` überschreiben die Template-URL gezielt; im Container zeigt
`host.docker.internal` auf den Host (Compose setzt `extra_hosts` und die beiden Default-URLs;
`OLLAMA_BASE_URL`/`LMSTUDIO_BASE_URL` in `.env.docker` ueberschreiben sie). Ein aktives Custom-Ziel
schreibt `CUSTOM_BASE_URL`/`CUSTOM_MODEL` ins Overlay; beim Wechsel auf einen anderen
Provider bleiben diese Werte erhalten und werden beim naechsten Aktivieren wiederverwendet.
Der Modell-Pool trennt **Katalog** und **Nutzerauswahl**. Der Katalog (`provider_models`)
enthaelt pro Eintrag Quelle (`fetch`/`manual`; ein Template-Modell ohne Overlay-Zeile hat
keine Zeile), Kontext, Output-Limit, Preis in USD je 1M Tokens (nur wenn der Provider ihn
meldet), Free-Status und `stale`. Die Auswahl ist `pool` (0/1): nur `pool = 1` mit
Gewicht > 0 und ohne `stale` wird geroutet; Template-Modelle ohne Katalogzeile sind
Kandidaten mit `pool = 0` und werden wie Fetch-Modelle per `+ Pool` oder positivem
Gewicht ausgewaehlt. Eine frische DB startet leer; eine bestehende Installation
bekommt die frueher impliziten Template-Modelle einmalig ueber den Meta-Marker
`template_pool_seed` als normale, danach abwaehlbare Katalogzeilen materialisiert. `enabled` ist daraus abgeleitet (`pool && !stale &&
weight > 0`) und keine zweite Wahrheit. Free wird bei neu gemeldeten Preisen
zurueckgestuft und nie dauerhaft konserviert; Template-Modelle mit `:free`-ID sind auch
ohne Pool-Zeile free.
Ein Fetch fuellt ausschliesslich den Katalog: neue Modelle starten als Kandidat mit
`pool = 0`, Gewicht 1 und `enabled = 0`. Er ueberschreibt weder Pool-Auswahl noch
Gewicht; gemeldete Preise/Kontexte werden aktualisiert, fehlende bleiben stehen. Ein
Kandidat, den der Provider nicht mehr meldet, verschwindet aus dem Katalog; ein
Pool-Modell wird `stale` (`enabled = 0`), aber nie ein Template-Modell und nie bei
paginierten Antworten. Gewicht > 0 oder `pool: true` reaktiviert und adoptiert ein
stale Modell als `manual`, damit der naechste Fetch es nicht sofort wieder abschaltet.
`modelIsValid()` akzeptiert Template plus Katalog (auch Kandidaten), damit ein Modell
per ID aktiviert werden kann; geroutet wird trotzdem nur der Pool. Eine
Provider-Aktivierung legt das gewaehlte Modell in den Pool, auch ein Template-Modell;
sonst waere "aktiv" eine Anzeige ohne Routing. Ein pausiertes Pool-Modell meldet die
Antwort als `routable: false`. Der Orchestrator faellt ohne Pool-Treffer nicht mehr still auf
das Default-Modell zurueck: ohne Pool-Treffer endet der Job mit `kein routbares
Pool-Modell`; ein `job.model` pinnt nur ein ausgewaehltes Pool-Modell, sonst gilt
derselbe Fehler. Auch der Fallback nimmt nur einen gerankten, routbaren Pool-Kandidaten aus
der Router-Kette; ein Provider ohne Key ist gar nicht erst Kandidat. Die `fetched.pool`-Zahl zaehlt dieselbe Sicht wie die UI, also nur
tatsaechlich ausgewaehlte Pool-Modelle.
Der Smart Router rankt alle aktiven Pool-Modelle des Providers; das Gewicht geht als
`weightBonus = (Gewicht − 1) × 0.03` in den Score ein, Free-Modelle behalten ihren
Bonus. `FACTORY_MODEL` ist die Praeferenz des aktiven Providers (Bonus), kein harter
Pin; `FACTORY_ROUTE_STRATEGY=pinned` pinnt es nur, wenn es im Pool liegt, und ein
explizites `job.model` pinnt ebenfalls nur ein ausgewaehltes Pool-Modell. Ein Fetch markiert frueher entdeckte, nicht mehr gemeldete Modelle als
deaktiviert (`stale`), statt sie weiter zu routen. Preise sind Anzeige und
Entscheidungshilfe, keine erfundene Kostenrechnung.
Base-URLs werden
vor dem Aufruf von Trailing-Slashes befreit. `lmstudio` (und ein leeres `ollama`) fragen
beim Aktivieren einmal `${baseUrl}/models` ab, weil es dort kein universelles Default-Modell
gibt; ohne erreichbaren lokalen Server gibt es einen klaren 400er statt eines Jobs mit
leerer Modell-ID. Datei-Keys aus `AGENT_KEYS_FILE` zählen in `keyCount` und `effective`
gleich, damit UI und Router dieselbe Zahl zeigen.

Agnes ist der Kontext-Fallback: 512K Fenster, `max_tokens` 65.536, beide Slots werden als
eigener Pool genutzt. Eine bevorzugte Provider-Reihenfolge gibt es nicht: der Router rankt
alle Pool-Modelle aller Provider mit eigenem Key und nimmt bei 429 oder leerem Primärpool den
nächsten Kandidaten dieser Rangfolge. Ein Fallback erbt nie das Primärmodell; jedes
Pool-Modell läuft mit seiner eigenen ID, Base-URL und Auth-Art zu seinem Provider.

Während eines laufenden Tool-Loops liest der Router vor jedem weiteren Modellschritt neue
Board-Kommentare, die den Job betreffen, und haengt sie als User-Nachtrag an. Ein reiner
Completion-Aufruf ohne weiteren Schritt kann nicht unterbrochen werden; Mid-Turn-Korrekturen
brauchen also mindestens einen Tool-Zyklus.

## Schlüssel

Quellen in dieser Reihenfolge: `process` → `data` (Overlay `DATA_DIR/env`) → `project`
(`factory/.env`) → `secret` (`/run/secrets/<ENV_NAME>`). Ein gesetzter Prozesswert gewinnt,
auch als leerer Wert — die UI markiert das als `blockiert`. `FACTORY_SECRETS_DIR` ändert
den Secret-Pfad; Dateiname ist exakt der Variablenname. Werte werden nie zurückgegeben
oder getract; nach außen sichtbar sind nur Name, Quelle, Anzahl und `provider#key#n`.

Mehrere Schlüssel gehören kommagetrennt in die jeweilige Variable (`NVIDIA_API_KEYS`,
`NVIDIA_API_KEY_2` allein wird nicht gelesen). `AGENT_KEYS_FILE` ist NVIDIA-Altbestand:
eine Datei mit einem `nvapi-`/`sk-`-Key pro Zeile, relativ zur Projektwurzel. Der Key-Test
ruft `GET /models` und `POST /chat/completions` mit `max_tokens: 1` gegen den gewählten
Provider auf; das begrenzt nur die Completion, Prompt-Tokens zählen mit. Bei NVIDIA ist
`/models` öffentlich — `200` dort beweist nichts; `401/403` im Chat ergibt `invalid`,
`200` im Chat `valid`, `429` gilt als erreichbar. Bei einer kommagetrennten Liste wird
der erste Key getestet. Der Test mit `value` schreibt nichts ins Overlay. Ein Test darf
nur einen Key-Namen aus dem `keyEnv` des gewählten Providers verwenden; fremde Namen
werden mit 400 abgewiesen, bevor ein NVIDIA-Key an eine Groq-URL geht.

## Docker

| Punkt | Umsetzung |
|---|---|
| Image | `node:24-alpine`, Code unter `/app`, Nutzer `node`; Build-Kontext ist die Projektwurzel |
| Projekt | Bind-Mount `${FACTORY_PROJECT_DIR:-..}:/project:ro`; der Pipeline-Runner setzt fest `COMPOSE_PROJECT_NAME=agentfactory` und Host-Port `7717` |
| Daten | Named Volume `factory-data:/data` (`FACTORY_DATA_DIR=/data`) |
| Härtung | `read_only: true`, `tmpfs /tmp`, `cap_drop: ALL`, `no-new-privileges` |
| Netz | Daemon nur `127.0.0.1:${FACTORY_HOST_PORT:-7717}`; MCP teilt den Namespace des Daemons |
| Keys | `factory/.env.docker` (optional), `factory/.env` aus dem Mount oder Docker-Secrets unter `/run/secrets`; Compose mountet `factory/secrets` read-only |

```bash
npm run pipeline:docker
COMPOSE_PROJECT_NAME=agentfactory docker compose -f factory/docker-compose.yml --profile mcp run --rm -T mcp
```

Im Container zeigt `FACTORY_PROJECT_DIR` auf `/project`; Rollen, Verträge und Werkzeuge lesen
von dort. Der Container schreibt ausschließlich nach `/data`, nie in den Projektbaum.

## Exit-Codes

| Code | Bedeutung |
|---|---|
| 0 | Contract gültig, Status `complete` oder `complete_with_warnings` |
| 95 | Contract fehlt oder ungültig (nach zwei Korrekturversuchen) |
| 96 | Contract gültig, aber Status `blocked` / `partial` / `invalid_*` |
| 97 | Rolle unbekannt |
| 99 | Laufzeitfehler im Job oder Daemon beim Start abgebrochen |
| 3 | keine Schlüssel im Primär- und keinem Fallback-Pool (Job endet als Fehler, `error` nennt den Grund) |

## Grenzen

- Nur Loopback, keine Authentifizierung. Nicht ins Netz stellen.
- Ein Schreiber: der Daemon. Die UI redet nur HTTP. Der MCP-Server redet HTTP und startet im Hostbetrieb bei Bedarf den Daemon (`--ensure`); dessen Imports öffnen die DB. Im Container ist der Autostart per `FACTORY_NO_AUTOSTART=1` aus.
- Werkzeuge sind standardmäßig read-only; nur `editor` darf mit `write_file`/`replace_in_file` schreiben. Im Container sind Projekt und `W` read-only gemountet; echte Änderungen brauchen die explizite Session-Bindung an `E`. Ein Schreibversuch gegen einen read-only Pfad scheitert mit Fehler statt mit einem scheinbaren Erfolg.
- Die Patch-Schnittstelle ist ein Operator-Pfad, kein Modellwerkzeug und kein Shell-Ersatz: Ziel-Root nur per `FACTORY_PATCH_ROOT`, JSON-Daten statt Skripten, Rollback-Journal statt stillem Halbzustand. Gegen Stromausfall mitten im Rename ist sie nicht atomar.
- Kein Streaming der Modellantwort — der Job ist asynchron, die UI liest den Trace.
- SQLite reicht für einen Einzelplatz, nicht für Mehrbenutzerbetrieb.

**Sicherheit und Release-Budget (P2):** Auf einer exponierten Bindung (`FACTORY_HOST`
nicht Loopback) startet der Daemon nur mit `FACTORY_TOKEN`; alle mutierenden `/api/`-Routen
verlangen dann `Authorization: Bearer <token>` oder `x-factory-token`, zeitkonstant
verglichen. Wildcard-Origins (`0.0.0.0`, `::`, leer) werden immer abgewiesen. Auf Loopback
gilt der Token nicht automatisch, weil die UI keinen sendet — `FACTORY_TOKEN_REQUIRED=1`
schaltet ihn lokal scharf, `FACTORY_ALLOW_INSECURE_BIND=1` ist ausdrücklich nur für
Wegwerf-Teststacks. `prepareMissionRelease` läuft nach der Lock-Freigabe mit einem
Gesamtbudget (`FACTORY_RELEASE_SNAPSHOT_MS`, Default 20000) statt 30 s pro git-Aufruf;
ein Budgetriss blockt die Mission mit Grund, statt den Event-Loop stillzulegen.

**RPM-Wartezeit (P3):** Ein gesperrter Schlüssel sagt jetzt, **wann** er wieder frei ist
(`retryAfterMs` aus dem gleitenden Fenster, inklusive inflight). Der Wartepfad nimmt
`min(retryAfterMs, keyWaitMs)` — `keyWaitMs` ist eine Obergrenze (Default 60000,
`FACTORY_KEY_WAIT_MS`), keine fixe 5 s mehr. Danach geht es zur nächsten Route, erst
danach Exit 3 mit Grund. Das Fenster ist `FACTORY_RPM_WINDOW_MS` (Default 60000) und
existiert nur, damit Tests ein kurzes Fenster fahren können — im Betrieb nicht setzen.

**Fenster-Override (P4):** `FACTORY_RPM_WINDOW_MS` wirkt nur mit `FACTORY_TEST_MODE=1`
oder `NODE_ENV=test`; sonst wird der Wert verworfen, eine Warnung mit Wert und Restfenster
geloggt und mit 60000 gerechnet. `FACTORY_KEY_WAIT_MS` bleibt frei einstellbar — eine
kleine Obergrenze ist eine Betreiberentscheidung, sie führt nur früher zu Exit 3.


## Skill-Lernen, Aktivierung und Skill-Outjobs

Die Skill-Schicht baut auf der bestehenden Progression auf. Sauber abgeschlossene
Jobs und verifizierte Missions-Stufen erzeugen idempotente Lernimpulse. Daraus
entstehen pro Agent Skill-Slots mit Level, XP, Triggern, einer kurzen Direktive
und einem eigenen Animationsprofil. Fehlgeschlagene, abgebrochene und blockierte
Arbeit erzeugt keine Erfolgs-Skills.

Vor einem normalen Modellaufruf vergleicht die Runtime Aufgabe und Kontext mit
den gespeicherten Skill-Triggern. Bis zu drei passende Fähigkeiten werden vor
dem bestehenden Prompt-Budgeting in den Prompt injiziert. Jede Aktivierung
wird unter `skill_activations` gespeichert, am Agenten im Graph animiert und
im Job-Drawer mit Match-Grund und Direktive ausgewiesen. Die Aktivierungsdaten
sind über `GET /api/skills/activations?limit=30` abrufbar; optional filtern
`jobId` oder `agentId` den Datensatz.

Ein Skill-Outjob ist ein eigener, mit dem Ursprungsjob verknüpfter Queue-Job.
Er liest dessen Auftrag, Ergebnis, Agenten-Ledger, Skills und Session-Notizen
und kann genau einen Skill samt Triggern, Direktive und Animation erstellen
oder verbessern. Der Lauf ist read-only und wird nicht als normale Agenten-
oder Modellleistung gewertet. Er zählt weder als regulärer Agentenauftrag noch
gibt er normale XP. Standardmäßig ist die automatische Auslösung **aus**:
ein fertiger Agentenauftrag kann bewusst über **„Skill aus letzter Arbeit
veredeln“** im Agenten-Drawer an die Skill-Schmiede geschickt werden.

Die Automatisierung hat drei Stufen (`autonomy` in `factory/config.json`,
Default 1): Stufe 1 ist manuell, Stufe 2 startet den vorhandenen Outjob nach
einem sauberen Auftrag, Stufe 3 erlaubt darin zusätzlich Fusion. Alle Stufen
nutzen denselben Outjob und denselben Sanitizer; das Release bleibt manuell.
Ein explizites `FACTORY_SKILL_OUTJOB=1` oder ein Session-Flag `skillOutjob: true`
überschreibt die Stufe. Die manuelle Route lautet
`POST /api/jobs/:jobId/skill-outjob`; sie akzeptiert `{"force":true}`, um
einen bereits abgeschlossenen Skill-Outjob bewusst erneut anzustoßen. Eine
laufende oder bereits erledigte Outjob-Anfrage wird ohne `force` nicht
dupliziert. Die Fusion bleibt zusätzlich über die Agentenakte steuerbar;
Auto-Fusion kann auch vor dem ersten kompatiblen Skill-Paar aktiviert werden.
