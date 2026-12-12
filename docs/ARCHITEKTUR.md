# Architektur — Ist-Zustand

Stand: `main` @ `844d7e2` (`0.0.16`), geprüft am 12.12.2026. Dieses Dokument
beschreibt **was da ist**, nicht was sein sollte. Jede strukturelle Aussage
trägt eine Referenz `pfad:zeile` oder einen Zeilenbereich; alles, was am Baum
nicht geprüft werden konnte, steht in [Abschnitt 8](#8-nicht-belegt) als
„nicht belegt".


Zählbasis: 248 Module unter `factory/lib/**` (DFS über alle relativen

Import-Kanten — `from './…'` wie `import './…'` —, maschinell gezogen), 27 UI-Module unter `factory/ui/*.js`
(dazu `l4.html` sowie `fonts.css`, `theme-base.css`, `theme-l4.css` und `stage-room.css`, die keine Module
sind) und 8 ausführbare
Einstiege unter `factory/*.mjs`. Von denen tragen drei die Architektur
(`server.mjs`, `mcp.mjs`, `patch.mjs`); `benchmark-weights.mjs`, `benchmark-prompt.mjs`,
`benchmark-stages.mjs`, `benchmark-live.mjs` und `report-weights.mjs` sind Auswertungsskripte. Alle drei Zahlen misst
`npm run test:docs` gegen den Baum.

## 1. Einstiegspunkte

| Datei | Zeilen | Rolle |
|---|---|---|
| `factory/server.mjs` | 217 | Bootstrap, Auth-Gate (Host + Token + Origin), Dispatch — Routen in `factory/server/routes/*.mjs` |
| `factory/mcp.mjs` | 415 | MCP-Werkzeuge über stdio |
| `factory/patch.mjs` | 152 | CLI für die Patch-Bundles |

`server.mjs` bedient die UI aus demselben Prozess; die Asset-Route akzeptiert
nur flache Dateinamen — `factory/server/static.mjs:52`:
`/^([a-z0-9-]+)\.(js|css|html|jpg|jpeg|png|webp|svg|woff2)$/`. **Deshalb liegen alle
UI-Module flach in `factory/ui/`** (`store.js`, `l4-scene.js`, `cast.js`, …). Ein
Unterordner wäre im Browser ein 404, nicht ein Stilfehler.

Route-Tabelle: `/api/health` `factory/server/routes/system.mjs:27`, `/api/runs`
`factory/server/routes/system.mjs:38`, `/api/status`
`factory/server/routes/system.mjs:43`, `/api/workspaces` (GET) und die
Registry-Routen `POST /api/workspaces`, `GET /api/workspaces/browse`,
`DELETE /api/workspaces/:id` `factory/server/routes/system.mjs:52`,
`/api/agents` `factory/server/routes/agents.mjs:19`/`:24`, `/api/patches`
`factory/server/routes/flow.mjs:410`, `/api/routing`
`factory/server/routes/system.mjs:65`, `/api/model-scores`
`factory/server/routes/system.mjs:104`, `/api/capabilities`
`factory/server/routes/system.mjs:117`, `/api/sessions`
`factory/server/routes/system.mjs:131`, `/api/guild`
`factory/server/routes/system.mjs:145`; Intake (Lane-Wahl)
`factory/server/routes/agents.mjs:181`; GitHub-Konnektor ab
`factory/server/routes/github.mjs:31`; L4-Build unter `/ui-dist/*` ab
`factory/server/static.mjs:81`. Jede `/api/*`-Route inklusive Session-Digest und
Chatverlauf verlangt den Token: `factory/server.mjs:66`.

`mcp.mjs` importiert aus `lib/` ausschließlich `./lib/store.mjs` und erreicht die
Domäne über den Orchestrator, nicht über eigene SQL-Zugriffe.

### Modularisierung 07.12.2026

Drei Monolithen sind geschnitten, ohne die öffentliche Fläche zu ändern. Das
Muster ist überall dasselbe: die alte Datei bleibt als **Barrel** stehen und
re-exportiert, was sie vorher exportierte; kein Aufrufer musste angefasst
werden. Die Exportlisten wurden vor und nach dem Schnitt verglichen, der Diff
war leer.

| Paket | vorher | nachher | Schnitt |
|---|---|---|---|
| `factory/lib/skills.mjs` | vorher: 1915 | Barrel, 68 | `lib/skills/{catalog,sanitize,classify,fusion,impulse,consolidation,activations,outjob-context,outjob-apply,match,shared}.mjs` — Katalog, Sanitizer, Klassifikation, Fusion, Impulse/XP, Telemetrie, Outjob-Kontext, Outjob-Anwendung, Match |
| `factory/server.mjs` | vorher: 1054 | Bootstrap, 152 | `server/{shared,static}.mjs` + `server/routes/{system,agents,flow,github}.mjs` — Auth-Gate und Dispatch bleiben im Einstieg, die Routen sind nach Gruppe getrennt |
| `factory/ui/store.js` | vorher: 1265 | Barrel mit flachen Nachbarn, 1135 | `ui/store-mode.js` (Modus- und Event-Auflösung), `ui/store-selectors-map.js` (die reinen Selektoren-Projektionen) |

Stand 12.12.2026 hat `factory/ui/store.js` 1762 Zeilen. Die 1135 in der Tabelle
sind der Stand direkt nach dem Schnitt, kein heutiger Messwert; das Wachstum
kommt aus Session-Chat, Intake-Vorschau, Scope-Filter und der lokalen
Werkbericht-Ablage.

**B5 (09.12.2026): `self-repair` move-only geteilt.** `lib/self-repair.mjs`
behaelt Freigabe und Reparatur; die Test-Sandbox (`run_test`) liegt in
`lib/self-repair/test-exec.mjs`. `runApprovedTest` wird aus `self-repair.mjs`
unveraendert re-exportiert; keine Signatur, keine Logik, kein Verhalten
geaendert. Die verschobenen Bloecke sind zeilengleich, nur der Datei-Header
und die Importpfade sind neu.

**Der UI-Schnitt hat im ersten Anlauf die Standardseite lahmgelegt.** `store.js`
re-exportierte `resolveUiMode` und `visibleEvent` und benutzte beide im
Closure-Koerper; ein Re-Export bindet keinen lokalen Namen, `createStore()` starb
mit `ReferenceError`, `/` startete nicht. Vier gruene UI-Suiten merkten es nicht,
weil keine von ihnen `createStore()` aufrief. Behoben durch zusaetzliche lokale
Importbindung (Re-Export bleibt), und `factory/test/ui-ids.mjs` ruft
`createStore()` jetzt wirklich auf (`ui_ids.store_boots_and_exposes_selectors`:
`uiMode` gesetzt, 15 Selectoren vorhanden). Mutationsprobe: lokale Bindung
entfernt → genau eine Zeile rot (`ReferenceError`), Restore gruen.

Zwei Grenzen sind dabei sichtbar geworden und stehen hier, damit sie niemand
wegrefaktoriert:

1. **UI-Unterordner sind verboten.** Die Asset-Route erlaubt nur flache
   Dateinamen; der Loader im Test prüft dasselbe Muster. Deshalb heißen die
   neuen UI-Module `store-mode.js` und `store-selectors-map.js` statt in einem
   Unterverzeichnis zu liegen. Wer das ändert, bricht die Auslieferung, nicht
   den Stil.
2. **Der klassische Leitstand ist am 08.12.2026 entfernt.** `app.js`, `panels.js`,
   `studio.js`, `graph.js`, `graph-scene.js`, `canvas-edges.js`, `buehne.js` und
   die zugehörigen Tests sind gelöscht, nicht eingefroren: ein zweiter Renderer
   für dieselbe Szene war die Ursache der auseinandergelaufenen Ansichten. Die
   Struktur, die ihn ersetzt, steht in Abschnitt 9.

Was der Schnitt **nicht** gelöst hat: die `createStore`-Closure in `store.js`
bleibt groß, weil Zustand dort als lokale Bindung lebt; ein weiterer Schnitt
bräuchte einen expliziten Zustandscontainer und damit eine Verhaltensänderung.

## 2. Schichten

```
Einstieg      server.mjs · mcp.mjs · patch.mjs · lib/intake.mjs (Lane-Front, von server.mjs gerufen)
                 │
Orchestrierung  lib/orchestrator.mjs (Fassade)
                 └─ lib/orchestrator/{state,init,tick,lifecycle,pool,queue-guard,status,recovery,
                    scheduler,role-mode,prompt,heartbeat,heartbeat-steps}.mjs
                    · api/* · manager/* · turn/*
                 │
Dienste         lib/{mission,release-service,patcher,llm,swarm-service,self-repair}.mjs · lib/self-repair/test-exec.mjs · lib/github/{oauth,api,store,service}.mjs
                 │
Domäne          lib/{router,model-router,tools,job-queue,job-ledger,routing-policy,weighting,
                    model-catalog,model-capabilities,providers,provider-settings,capability-*,
                    session-repo,workspaces,agent-repo,board-repo,board-context,agent-state,
                    env,config-view,keycheck,metrics,hooks,dispatch,loop,records,roles,
                    inbox,escalations} · lib/domain/{transitions,inbox,escalation}
                 │
Persistenz      lib/db.mjs ─ db/{connection,schema,migrate}.mjs · db/migrations/* · lib/store.mjs · lib/trace.mjs · lib/events/{emit,dispatcher,handlers}.mjs
```

Statische Kanten laufen nach unten — mit einer bewussten Ausnahme: der
Event-Handler `lib/events/handlers.mjs` holt `orchestration/manager.mjs`
für den Wake-Pfad. `job.end` und `manager.wait` werden über die Outbox
zugestellt; der Heartbeat weckt nur noch bei Timeout und nach einem Neustart.
Das ist eine Nahtstelle, kein Rückimport der Domäne in ihren Aufrufer; `trace`
und `emit` liegen beide in der Persistenz.

Belegt maschinell über alle relativen Import-Kanten (`from './…'`,

`import './…'`, `export … from './…'`): **0 Zyklen** über 248 Knoten.


Nach oben geht es ausschließlich zur Laufzeit: **34 dynamische
`import('./…')`**-Kanten stehen im Funktionsrumpf — `dispatch.mjs`,
`mission.mjs`, `self-repair.mjs` und `mission/schedule.mjs` holen den
Orchestrator, `tools.mjs` die Mission und `session-repo.mjs`,
`release/markers.mjs` die Mission, `mission/markers.mjs` und
`mission/report.mjs` das Board-Repo, `mission/advance.mjs` den Release-Dienst;
`identities.mjs` und `guild/outjob.mjs` holen `llm.mjs`, `model-router.mjs` und
`domain/errors.mjs` für Outjob und Atomizer-Split; `factory-tool.mjs` holt `mission.mjs`;
`intake/question-catalog.mjs` holt `llm.mjs`, `model-router.mjs` und
`store.mjs` für den Thinker-Call; `mission/battle.mjs` holt dieselben drei
plus `trace.mjs`, `job-queue.mjs` und `relation.mjs` für den Battle- und Folgejob-Pfad;
`orchestrator.mjs` holt `mission/battle-store.mjs` im Team-Meeting-Pfad.
Das sind Lazy-Brüche gegen den statischen Zyklus, kein Freibrief: `npm run
test:docs` zählt statische Zyklen und dynamische Kanten getrennt.

Kantenzahl der schwersten Knoten (statische Kanten, inklusive `import './…'`):
`orchestrator.mjs` → 14 Ziele, `server.mjs` → 22, `mission.mjs` → 7 eigene
Untermodule plus 6 Fremdmodule, `model-router.mjs` → 8.

### Wo der Gilden-Code liegt (Schnitt vom 10.12.2026)

`lib/guild.mjs` ist nur noch Fassade: gleiche Exportnamen, Körper in
`lib/guild/*`. Jeder Block wurde zeilengleich verschoben, kein Verhalten
geändert. Die Zeilenzahlen prüft `docs.sizes` gegen den Baum.

| Modul | Zeilen | Inhalt |
|---|---|---|
| `factory/lib/guild.mjs` | 39 | Fassade: Re-Exporte, `guildRivalryDirective`, `guildIconNames` |
| `factory/lib/guild/base.mjs` | 60 | Konstanten, Datenpfad, Text-Helfer (`cleanText`, `digest`, `similarity`) |
| `factory/lib/guild/cast.mjs` | 336 | Rollenprofile (inkl. `runner`/Reserve), Namen/Ton/Icons, Skill-Definitionen, `identityKey` |
| `factory/lib/guild/lines.mjs` | 183 | Zeilenpool, CSV-Export, deterministische Kompression |
| `factory/lib/guild/pool.mjs` | 255 | Sitzplan, dominante Rollen, `syncGuild` |
| `factory/lib/guild/ranking.mjs` | 387 | Messwerte, Gewichte, Rangfolge, Teamwahl |
| `factory/lib/guild/selection.mjs` | 91 | Auswahl je Rolle, Pin, Job-Bindung |
| `factory/lib/guild/snapshot.mjs` | 314 | Projektion für UI/API, Team-Persistenz, `guildSnapshot` |
| `factory/lib/guild/turn.mjs` | 68 | `recordGuildTurn` |
| `factory/lib/guild/outjob.mjs` | 147 | Outjob-Texte, LLM-Aufruf, `atomizeGoal` |

### Wo die DDL liegt (Schnitt vom 10.12.2026)

`lib/db/schema.mjs` hält nur noch `applySchema`: Transaktion, Reihenfolge und
der Release-Index. Die Statements liegen als Textblöcke in `lib/db/ddl/*`;
sie werden in derselben Reihenfolge zu einem `db.exec` verkettet. Jeder Block
ist zeilengleich aus der alten Datei gezogen.

| Modul | Zeilen | Inhalt |
|---|---|---|
| `factory/lib/db/ddl/core.mjs` | 391 | meta, runs, agents, jobs, sessions, Permissionen, Routing |
| `factory/lib/db/ddl/events.mjs` | 33 | `events`, `agent_status` |
| `factory/lib/db/ddl/mission.mjs` | 237 | Missions, Stages, Releases, Steps, Batches, Locks, Recoveries, `write_denials` |
| `factory/lib/db/ddl/skills.mjs` | 165 | `progression_ledger`, Skills, Telemetrie, Combos |
| `factory/lib/db/ddl/github.mjs` | 64 | GitHub-Verbindung, Repos, Integration-Runs, Branches |
| `factory/lib/db/ddl/guild.mjs` | 250 | Gilden-Pool, Relation, Kontextzustand, Rivalität |

### Wo die Persistenz liegt (Schnitt vom 12.12.2026)

`lib/session-repo.mjs`, `lib/progression.mjs` und `lib/db/migrate.mjs` sind
Fassaden: gleiche Exportnamen wie vorher (21, 8 und 1), Koerper nach
Verantwortung in `lib/session/*`, `lib/progression/*` und `lib/db/migrations/*`.
Kein Block wurde umsortiert; die Migrationsschritte laufen in der bisherigen
Reihenfolge, `jobs_active` entsteht weiter nach den Job-Spalten.

| Modul | Zeilen | Inhalt |
|---|---|---|
| `factory/lib/session-repo.mjs` | 39 | Fassade: 21 Exporte, keine Koerper |
| `factory/lib/session/model.mjs` | 78 | Grenzen, Fristrechnung, `sessionFromRow`, Audit-Helfer |
| `factory/lib/session/lifecycle.mjs` | 250 | Anlegen, Lesen, Guard, Archiv, Restore, Delete, Purge |
| `factory/lib/session/notes.mjs` | 117 | Notiz schreiben, per `noteScore` verdraengen, nachlesen |
| `factory/lib/session/digest.mjs` | 164 | Digest mit Drop-Marker, Trace-Payload, Rebudgetierung |
| `factory/lib/session/messages.mjs` | 37 | Direktkanal: Nachricht anhaengen und lesen |
| `factory/lib/progression.mjs` | 16 | Fassade: 8 Exporte, keine Koerper |
| `factory/lib/progression/rules.mjs` | 89 | `XP_RULES`, Levelschwellen, Meilensteine, Kalibrierung |
| `factory/lib/progression/ledger.mjs` | 257 | `syncProgression` und Levelaufstiege (einziger Ledger-Schreiber) |
| `factory/lib/progression/snapshot.mjs` | 176 | Sicht je Rolle und Agent, `agentProgression` |
| `factory/lib/db/migrate.mjs` | 43 | Fassade: `hasColumn`/`ensureColumn` plus Schrittfolge, Schema-Anker |
| `factory/lib/db/migrations/jobs-and-sessions.mjs` | 65 | Rechte-Tabelle, Job-Spalten, Sicht `jobs_active`, Session-Spalten |
| `factory/lib/db/migrations/github-and-grants.mjs` | 59 | GitHub-Integrationstabellen, Grant-Schluessel, Skill-Spalten |
| `factory/lib/db/migrations/missions-and-inbox.mjs` | 44 | Missions-Scope, Revision, Planfelder, Inbox-Klassifikation, `repo_id`, `write_denials` |
| `factory/lib/db/migrations/guild-tables.mjs` | 102 | Gilden-, Relations- und Identitaetstabellen |
| `factory/lib/db/migrations/columns-and-backfill.mjs` | 52 | Nachtragsspalten, Indizes, Archiv-Backfill |
| `factory/lib/db/migrations/agents-and-models.mjs` | 60 | Releases, Agenten, Modellwerte, Pool-Startauswahl |
| `factory/lib/db/migrations/control-plane.mjs` | 29 | Control-Plane-Spalten und Outbox-Indizes |
| `factory/lib/db/migrations/telemetry-rebuild.mjs` | 57 | Rebuild von `agent_work_telemetry` ohne `NOT NULL` auf `job_id` |

### Fremde Repos (Schnitt vom 12.12.2026)

| Modul | Zeilen | Inhalt |
|---|---|---|
| `factory/lib/write-guard.mjs` | 129 | Schreibgrenze: nur im Fabrik-Arbeitsbaum, lexikalisch und real; `write_denials` als Rechtfertigungsprotokoll |
| `factory/lib/mission/baseline.mjs` | 231 | Basis je Phase: `origin/main` vergleichen, Stand uebernehmen, benannt abbrechen, Ledger-Eintrag |
| `factory/lib/mission/baseline-note.mjs` | 28 | Meta-Schluessel und die Basis-Zeile im Stufenprompt (ohne Marker-Import, damit kein Zyklus entsteht) |
| `factory/lib/github/git.mjs` | 31 | Der eine git-Aufruf des Konnektors: execFile ohne Shell, festes Zeitbudget |
| `factory/lib/github/push.mjs` | 86 | `Factory-Branch` anlegen/auschecken, Push-Ziel lesen und setzen, Push nur mit Bestaetigung |
| `factory/ui/github-common.js` | 89 | Anzeige-Bausteine des Drawers und der Loeschdialog mit Arbeitsbaum-Haekchen |

### Wo die Relation liegt (Schnitt vom 10.12.2026)

`lib/relation.mjs` behält die Lese-Fassade (`relationComboForAgent`,
`relationSnapshot`) und re-exportiert den Rest aus `lib/relation/*`. Jeder
Block ist zeilengleich verschoben; die Reihenfolge der Kanten läuft nur nach
unten (base → focus → evidence → turn).

| Modul | Zeilen | Inhalt |
|---|---|---|
| `factory/lib/relation.mjs` | 140 | Fassade: Combo, Snapshot, Re-Exporte |
| `factory/lib/relation/base.mjs` | 230 | Rollen, Fehlerklassen, Befundklassifikation, Akteure, Erinnerungstext |
| `factory/lib/relation/focus.mjs` | 242 | Kontextzustand, Fokus, Eskalation, `contextDirective`, Fokus-Schwelle |
| `factory/lib/relation/evidence.mjs` | 164 | `agent_relation_stats`, `recordRelationEvidence`, `relationStatsFor` |
| `factory/lib/relation/rivalry.mjs` | 317 | Rivalität aus gepaarten Telemetrieläufen, Bias-Puffer mit Decay |
| `factory/lib/relation/turn.mjs` | 76 | `lessonFromContract`, `finalizeTurn` |

## 3. Wer besitzt welche Wahrheit

| Wahrheit | Datei | Beleg |
|---|---|---|
| Schema (DDL) | `lib/db/schema.mjs` | `applySchema` einziger Export; DDL-Text in `lib/db/ddl/*` (sechs Bloecke) |
| Forum-Chronik | `lib/forum/scribe.mjs` + `lib/forum/voice.mjs` | `writeForumPost` ist der einzige `INSERT INTO forum_posts`; `event_seq` und `fact_key` sind unique, also hoechstens ein Post je Ereignis und je Fakt; `forumChronology` liest mit Cursor; Route `GET /api/forum`; Suite `forum` 13/13 |
| Eingang | `lib/intake.mjs` | Lane-Ausführung (Session, Queue/Mission, Direktantwort); `chat` ist ein Completion ohne Werkzeuge |
| Eingangsregel | `lib/intake/classify.mjs` | reine Leiter chat/quick/mission; keine DB, kein Netz |
| Job-Eingabe (B4.1) | `lib/domain/job-input.mjs` | `JOB_TASK_MAX`/`JOB_CONTEXT_MAX` und `jobShapeProblem`; dieselbe Prüfung für HTTP und `enqueueBatch`; `test:job-input` 18/18 |
| Job-Vertrag (B0) | `lib/domain/contract.mjs` | `statusToExit`, `extractContract`, `validateContract`, `evidenceProblem`, `planProblem`, `normalizeContract`; von Mission, Plan und Orchestrator genutzt; `test:job-contract` 17/17 |
| Nutzereingaben (Inbox) | `lib/inbox.mjs` + `lib/domain/inbox.mjs` | Klasse ist Zustand (`job_inbox.kind`); `dedupe_key` macht Doppelzustellung harmlos; unklare Eingabe wird als `info` persistiert, über `input.unclassified` sichtbar und in `messageJob` (`orchestrator/api/jobs.mjs`) als Eskalation mit Owner und nächster Aktion angelegt, ein Fall je Nachricht (`cause` = `input_unclassified:<inboxId>`); Suite `inbox` 14/14 |
| Eskalationen | `lib/escalations.mjs` + `lib/domain/escalation.mjs` | `escalate` ist der einzige Schreiber: ein offener Fall pro Mission oder Job und Ursache; Pflicht: Ursache, Evidenz, Owner, nächste Aktion. Lesen per `GET /api/escalations`, schließen per `POST /api/escalations/:id/resolve` (CAS auf `open`, doppeltes Schließen idempotent, fremde Origin abgewiesen); belegt in Suite `mission` 52/52, Control-Plane-E2E 14/14 und `escalation-close` mit 9 Pruefungen |
| Migration/Backfill | `lib/db/migrate.mjs` | 43 Zeilen Fassade; die additiven Schritte liegen in `lib/db/migrations/*` in unveraenderter Reihenfolge (`hasColumn`/`ensureColumn`, Tabellen-Rebuild für `agent_work_telemetry.job_id`, Sicht `jobs_active` als erster Schritt) |
| Verbindung, PRAGMAs | `lib/db/connection.mjs` | 44 Zeilen |
| DB-Fassade (`all/get/run/tx`) | `lib/db.mjs` | 76 Zeilen, 9 Exporte |
| Key-Pool, RPM-Fenster-Zustand | `lib/routing/keystore.mjs` | 12 Exporte, u. a. `memory`, `persist`, `flushRouting` |
| P0-Metriken | `lib/routing/metrics.mjs` | `routingMetrics`, 72 Zeilen |
| Key-Wahl + 429/Cooldown | `lib/router.mjs` + `lib/routing/window.mjs` | `rpmLimitFor:77`, `providerCapacity:99`, `pickKey:153`, `observe:230`; Fenster/Deckel in `window.mjs` (`keyFreeAt:41`, `waitFrom:56`, `rpmPlan:65`) |
| Gewichte (Vektor) | `lib/routing-policy.mjs` | `DEFAULT_WEIGHTS`, `SCOPE_WEIGHTS`, `resolveWeights`, `rankCandidates` |
| Gewichts-Override aus `meta` | `lib/scoring/weights.mjs` | `weightsFor` einziger Export |
| Modell-Scores (EWMA) | `lib/scoring/ledger.mjs` | `recordModelOutcome`, `loadScores`, `modelScores` |
| Routenwahl | `lib/model-router.mjs` | `chooseRoute`, `poolView`, `families` als View, 289 Zeilen |
| Tool-Schemata | `lib/tools/defs.mjs` | `TOOL_DEFS`, `toolDefsFor` |
| Tool-Ausführung + Pfad-Guards | `lib/tools.mjs` + `lib/paths.mjs` | `execTool`, `assertWritableReal`; `WRITE_PROTECTED_PATHS` sperrt den Werkzeug-/Freigabekern, die Missionslogik (`lib/mission.mjs`, `lib/mission/`, inklusive Plan, Gate und Abbruch) und die Gewichtung (`lib/weighting.mjs`) gegen Agenten-Schreibzugriff — wer die Grenze umschreibt, hebt die Grenze auf |
| Werkzeugfreigaben (Factory_tool) | `lib/factory-tool.mjs` | `requestPermission`/`decidePermission`, dauerhafte Grants an Session + Workspace + `commandKey`, Contract-Anträge mit Nutzerentscheidung; Terminal nur nach Freigabe, Publish bleibt im Release-Service |
| Session-Lebenszyklus | `lib/session-repo.mjs` (Fassade, Koerper in `lib/session/*`) | `archiveSession`/`restoreSession`/`deleteSession` mit `archived_at` und `purge_after` (`expiresAt`) für 30 Tage, Reparatur alter `closed`-Zeilen, `session_messages` für den Direktkanal, `purgeExpiredSessions` beim Start, im Heartbeat und im stündlichen Daemon-Sweep, auch bei hängendem Legacy-Job; ein `deleteSession` archiviert die Job-Zeilen (`jobs.archived_at`), die Sicht `jobs_active` ist die einzige aktive Lesemenge, Punktabfragen nach id sehen die Historie; Workspace-Dateien bleiben unberührt |
| Workspace-Registry | `lib/workspaces.mjs` | Env-Einträge plus persistierte UI-Registry in `meta`; `registerWorkspace` validiert absoluten Pfad, `realpath`, Verzeichnis, Wurzel, geschützten Pfad und Schreibfreigabe und lehnt doppelte reale Roots ab; `browseWorkspaceDirectories` liest asynchron; `removeWorkspace` entfernt nur Registry-Einträge; die Listen-API liefert keinen Root |
| Reasoning-Stufe | `lib/reasoning.mjs` | LEDGER aus terminalen Ergebnissen, adaptive Auswahl erst ab drei Stichproben je Stufe, Overthinking-Strafe bei gleicher Qualität und mehr Tokens; `reasoning_effort` nur bei Modellen mit Thinking-Capability |
| Hierarchie/Rollen/Status | `lib/domain/hierarchy.mjs` | `HIERARCHY` (4 Manager, 35 erreichbare Rollen), `EXTERNAL_ROLES` (4 Rollen mit Grund), `MANAGER_ROLES`, `WRITE_ROLES`, `TERMINAL_STATES` |
| Vertrag gegen Pruefer | `lib/domain/contract.mjs` | `planProblem` liest die Schritt-Felder aus `contracts/output.json` (`planStepFields`), `validateContract` prueft `findingRequired` und liest `required` generisch; Suite `contractFields` 11 |
| Capability-Abruf | `lib/capability-store.mjs` + `server/routes/system.mjs` | `refreshCapabilityMetadata(providerId, { fetchImpl })`; Fehler typisiert (`capabilities.unreachable`, `provider_error`), Route antwortet 502/409/404/400 mit `code` statt 500; Suite `capabilities` (Stub-Transport) und `session-api` (geschlossener Port) |
| Externe Rollen | `lib/domain/hierarchy.mjs` + `test/external-roles.mjs` | `EXTERNAL_ROLES` (gate, preflight, post-commit, publish): als Top-Level-Job erreichbar, als Kind-Job abgewiesen; Rolle ohne Datei -> 400 `feld: role` |
| Pruefrollen (eine Quelle) | `lib/role-truth.mjs` | `REVIEW_ROLES` (9, jede mit Rollendatei), `isReviewRole`; gelesen von `relation/base.mjs`, `review-independence.mjs`, `model-router.mjs`, `orchestrator/turn/exchange.mjs`; `contracts/output.json` fuehrt die Liste leer |
| Job-Queue/Enqueue | `lib/job-queue.mjs` | `enqueue`, `enqueueBatch`, `configureJobQueue:24`; Job-Arten `work`, `skill_outjob`, `legacy_system`, `team_meeting` |
| Job-Zustand (Transition-Guard) | `lib/domain/transitions.mjs` | `transition` ist der einzige Schreiber: CAS auf `(state, state_version)`; terminale Zustände werden nicht wiederbelebt; Suite `transitions` 15/15 |
| Delegations-Loop | `lib/loop.mjs` | `createLoopContext` + `decideStep`: reine Decision Table für Wake-Guard, Manager-Wait und Rundenlimit; zwei Entscheidungsstellen lesen sie: `orchestrator/turn/finish.mjs` (`decideManagerOutcome`) und `orchestrator/manager/wake.mjs` (`wakeParent`, gerufen aus `events/handlers.mjs`, `orchestrator/api/jobs.mjs` und `orchestrator/heartbeat-steps.mjs`); Suite `loopDecide` 18/18 |
| Mission-Gate + Stufen | `lib/mission.mjs` + `lib/mission/{stages,gate}.mjs` | `MISSION_STAGES`, `treeState`, `stageGate` |
| Team-Meeting/Battle (optional) | `lib/intake/question-catalog.mjs` + `lib/intake/catalog-store.mjs` + `lib/mission/battle.mjs` + `lib/mission/battle-store.mjs` + `lib/mission/stages.mjs` | Katalogentwurf mit Pflichtfragen wird persistiert; `catalogView` liefert nur `id`, `goal`, `missionId`, `status`, `catalog` und Zeitstempel, keinen Session-, Workspace- oder Rohkontext; `POST /api/catalogs/:id/approve` startet erst nach Antworten und Freigabe eine blockierte Mission und den Job `team_meeting`; `runJob` führt das Battle aus und speichert es in `battles`; fünf unabhängige Antworten auf den freigegebenen Fragenkatalog, je eigenes gepinntes Modell mit SHA-256-Fingerprint aus Modell, Provider, deklarierter Capability und gelerntem Vektor; Overlay mit n/5 und Differenzen, fünf Stimmen, Nutzer-Veto und -Freigabe; `approveBattleForMission` ruft `releaseBattleJobs` als einzigen Folgepfad auf und ordnet den Plan-Job ein; Veto/Reopen bleiben vor dem Plan-Job; ein fehlgeschlagenes Team-Meeting ist ueber `POST /api/missions/:id/team-meeting/retry` wiederholbar, ein Claim ohne Mission wird mit derselben Missions-ID fortgesetzt; eigener `job_kind = 'team_meeting'`; die Mission uebernimmt die Abnahme aus der Katalog-Pflichtfrage `acceptance`, ein Battle ohne Abnahme startet nicht; ein Fehler vor oder im Battle-Executor setzt die Stage `failed` und den Job terminal `failed`, statt `blocked` + `running` zu hinterlassen; ein Providerfehler im Battle behaelt seinen Exit (91), eine ungueltige Modellantwort endet als Contract-Fehler 95 |
| Atomizer-Split | `lib/atomizer.mjs` (Fassade) + `lib/atomizer/{config,mechanical,semantic}.mjs` + `lib/guild.mjs` (`atomizeGoal`) + `lib/mission/stages.mjs` (Plan) | mechanisch deterministisch (Listen, Dateien, Sätze) ohne Modell; semantisch nur mit Budget und nur wenn mechanisch nicht reicht; der Plan-Prompt trägt den mechanischen Split. Die Fassade hält nur die Exportliste, `mechanical.mjs` ist rein (kein Modell, keine DB, keine Zeit), `semantic.mjs` prüft Adapter und Budget |
| Release-Orchestrierung | `lib/release-service.mjs` + `lib/release/{git,store,markers,background,common}.mjs` | 395 + 345/174/100/138/31 Zeilen |
| GitHub-Konnektor | `lib/github/{oauth,gh,api,store,service,integration}.mjs` | OAuth-Code-Tausch und lokaler gh-Import, REST-Aufrufe, Verbindungen/Repos, Klone + Worktrees, Branch-/Diff-Übersicht, PR-Erzeugung und optionale Git-QA; Token nur in der DB |
| Patch-Engine | `lib/patcher.mjs` + `lib/patcher/*` | `applyBundle` in `patcher/apply.mjs:14`, `verifyBundle` in `:161` |
| LLM-Aufruf | `lib/llm.mjs` (Schleife) + `lib/llm/{prompt,setup,attempts,key-wait,outcomes,http-error,compression-hooks}.mjs` | Exporte `chat` und `promptBytesOf` (UTF-8-Promptgröße, eine Quelle für Routing-Entscheidung und Telemetrie); `maxSteps: 0` = ein Completion ohne Werkzeuge. `setup.mjs` entscheidet Stufen, Capability, Werkzeuge und Rangfolge, `attempts.mjs` führt Fehlversuche und Ablehnungen je Aufruf, `key-wait.mjs` hält das Warten endlich, `http-error.mjs` klassifiziert eine Fehlerantwort. Zeilenzahl hier bewusst nicht gepinnt — sie wandert mit jedem Edit und war zuletzt schon falsch; die übrigen Zeilenzahlen in diesem Dokument sind maschinell geprüft (`docs.sizes`, `docs.orchestrator_size`) |
| Job-Exit-Codes | `lib/job-exit.mjs` | `JOB_EXIT`, `exitForError`; die vollständige Belegung steht in 6.1, die HTTP→Code-Tabelle in `llm/status.mjs` |
| Trace | `lib/trace.mjs` | `trace:13` |
| Event-Outbox | `lib/events/{emit,dispatcher,handlers}.mjs` | `dedupe_key` + `correlation_id`; `processing` ist eine Lease, Retry über `next_at`; Handler idempotent; `job.end`/`manager.wait` sind der einzige Kind-End-Wake, `dispatchOutbox` für Wait und Neustart; `test:events` 29/29 |
| Kind-Pfad/Delegation | `lib/dispatch.mjs` + `lib/self-repair.mjs` | `dispatchJobs` ist der einzige Pfad für Kind-Jobs: `acceptance`, `dedupe_key`, `parent_id`, max. 12 Kinder, atomarer Batch; blockierte Reviews laufen als Reparatur über denselben Pfad; `enqueueBatch` weist direkte `parentId`-Inserts ab; `test:jobContract` 22/22 |
| Skill-Telemetrie | `lib/skill-telemetry.mjs` | bewertet terminale Jobs, aggregiert Skill-Qualität und verfolgt bewährte Kombinationen; ändert weder XP-Ledger noch Skill-Bestand |
| Gilde (adaptiv) | `factory/lib/guild.mjs` | 30 Sitze als Startgröße (hart gedeckelt bei 100), bis zu 12 Personen je Room, Persona-Bindung je Job (`jobs.guild_identity_id`); Rangfolge aus XP, Router-Score, Verläßlichkeit, gemessener Kompetenz, Kosten je Job und bestätigten Fremdbefunden |
| Relation Combo | `lib/relation.mjs` + `lib/relation/*` | belegte Agent-zu-Agent-Erfahrung (`relation_evidence`), Maker/Ticker/Marker, Fokus-Schwelle und Eskalation 0–3; persistenter Kontext je Persona; Rivalität je Rolle aus gepaarten Telemetrieläufen, Bias-Puffer je Rolle/Frage mit Decay, im Battle-Input gelesen; ersetzt keine Skill-Slots und kein XP-Ledger |
| Progression (XP) | `lib/progression.mjs` | `progression_ledger` ist append-only, `source_key` macht den Replay-Sync idempotent. Zwei Zahlen mit zwei Rechenwegen: `swarm.totalXp` summiert **alle** Ledger-Zeilen (`lib/progression/snapshot.mjs:121`), `xp` je Agent summiert nur dessen Zeilen plus die rollenweiten Buchungen ohne `agent_id` (`lib/progression/snapshot.mjs:107–108`). Mehrere Agenten einer Rolle zählen die gemeinsamen Rollenbuchungen je Spalte mit, die Agentensumme ist also **keine** Partition von `swarm.totalXp`; maßgeblich ist die Ledger-Summe. `test:progression` prüft die API gegen die SQL-Summe des Ledgers |
| Persona (P9) | `lib/identities.mjs` + `lib/db/schema.mjs` | `CAST_PERSONAS` führt genau eine Figur (Shinon, Rolle `orchestrator`) und spiegelt sie idempotent in `personas`; `persona_work_permits` trägt Erlaubnis je `(persona, role)` mit Pflicht-Freigeber, Widerruf und Ablauf. Der Seed vergibt **keine** Arbeit. `canPersonaWork`/`assertPersonaCanWork` sind der vorgesehene Prüfpfad — heute ruft ihn keine Zuweisung, ein Job ohne Erlaubnis ist deshalb nicht abweisbar; Suite `identities` 36/36 prüft Seed, fehlende Erlaubnis, falsche Rolle, Widerruf, Ablauf und Agentenbindung |
| Modell-Politik (Agnes) | `lib/model-policy.mjs` | `AGNES_FLASH_RE` ist die einzige Regel (`agnes-<version>-flash`); durchgesetzt in `model-catalog.mjs` (Katalog, `/models`, Altzeilen), `providers.mjs` (Provider-Load, `/models`-Normalisierung, Default), `model-router.mjs` (`chooseRoute`, `poolView`), `provider-settings.mjs` und `mission/battle.mjs` (`planBattlePins`, `makePin`, `validatePins`); Suite `agnesFlash` 14/14. Der Provider-Key selbst liefert live HTTP 401 — Lücke beim Schlüssel, nicht im Code |
| UI-Zustand | `factory/ui/store.js` | Ein Store, eine Wahrheit; die Projektion (`l4-projection.js`) normalisiert die API-Antworten und leitet daraus im Sekundentakt die Ereignis-Diffs ab. Die Shell `factory/web/App.jsx` kennt keine Panels, nur Registry-Bereiche (`factory/web/ui/registry.js`, `panels.jsx`); die Bühne (`factory/web/ui/stage/`) zeichnet PNG-Raum, Requisiten und Figuren |

### Key-Pool, RPM und Anzeige (08.12.2026)

Der Key-Pool ist die **Vereinigung** aller Schichten (Prozess, Overlay, Projekt,
Secret), dedupliziert und auf `MAX_PROVIDER_KEYS` gedeckelt. Ein bewusst leerer
Prozesswert bleibt eine sichtbare Sperre. Vorher gewann genau eine Schicht; ein
Prozesswert mit zwei Keys verdeckte sieben im Overlay, und die UI zeigte zwei.

`rpmLimitFor` gibt den echten Capability-Wert zurueck (kein Deckel auf 40); nur
wenn weder Capability noch Provider einen Wert liefern, gilt der Fallback 40.
`routingSnapshot` liefert daraus `rpmLimit`, `expectedLimit = Key-Anzahl ×
rpmLimit`, `endpoint`, `freeSlots` und den Vision-Pool. Die UI rechnet diese
Werte nicht nach: Topbar, Routing-Buehne und RoutesPanel lesen den Snapshot.

### Familie als View, Latenz als Grenze (09.12.2026)

`modelFamily()` leitet die Familie aus dem ersten Namensteil der Modell-ID ab
(`agnes-2.5-flash` → `agnes`, `nvidia/nemotron-3.5-super-vl:free` → `nemotron`).
`providerStatus()` und `poolView()` zeigen sie; `poolView().families` gruppiert
den Pool. Sie ist keine Spalte, kein Kandidat und kein Score — das Routing
bleibt unveraendert. Latenz ist kein Term in `rankCandidates()`: `pickKey()`
nutzt die gemessene Key-Latenz nur als Tiebreaker nach dem RPM-Fenster. Das ist
die bekannte Grenze, nicht ein zweiter Rangwert.

### Pool-Zahl im Drawer (10.12.2026)

`GET /api/config` liefert `poolTotals` aus derselben Zählung wie `/api/pool`
(`poolView().totals` plus `activeProviderPool` für den aktiven Provider). Der
Modelle-Drawer schreibt Kopfzeile und Abschnitt in `paintPool()` aus dieser
Antwort; nach `+ Pool`, Gewicht oder Entfernen wird beides neu gesetzt. Vorher
stand die Kopfzeile einmal beim Öffnen im DOM und zeigte nach einer Aufnahme
weiter „Pool gesamt: 0 / 0“, während die Liste „1 im Pool“ sagte.

### Agnes ist Flash-only (10.12.2026)

`factory/lib/model-policy.mjs` ist die eine Regel: Eine Agnes-Modell-ID muss
`agnes-<version>-flash` sein. `model-catalog.mjs` weist jede andere ID beim
Schreiben ab und verwirft sie bei `/models`; `providers.mjs` blendet Altzeilen
aus, `model-router.mjs` haelt sie aus `poolView()` und dem Routing, `battle.mjs`
weist sie als Pin ab und ueberspringt sie in `planBattlePins`. Der Agnes-Anteil
des Pools und jedes Battle-Pins ist damit ausschliesslich Flash. Die Gate-Suite
`agnesFlash` prueft 14 Faelle, inklusive gemischtem Router-Input.

Offen ist der Key, nicht der Code: `agnes-2.5-flash` und `agnes-3.0-flash`
antworten live mit HTTP 401; `/models` antwortet auch mit ungueltigem Token 200
und ist kein Key-Beweis. Ein gueltiger Flash-Key als Projekt-Secret `Agnes`
fehlt. Das ist eine Secret-/Nutzer-Lücke, keine Code-Aufgabe.

### Werk- und Zwischenberichte an jeder Kompression (09.12.2026)

Jede Kontextkompression erzeugt einen Zwischenbericht, ohne einen zweiten
Modellaufruf. `factory/ui/job-report.js` liest `compression.detail.digest`,
Evidenz, Byte-Bilanz und Laufzeit und baut daraus Prosa, Fakten und Abschnitte.
Der Store triggert nur bei frischen `compression.applied`-Ereignissen; ein
Replay öffnet kein Fenster. `job.end` öffnet keinen Bericht automatisch, der
Abschlussbericht bleibt über Job-Drawer und Archiv erreichbar. Treffen mehrere
Kompressionen gleichzeitig ein, wartet die nächste in einer Queue. Berichte
werden lokal unter `factory.jobReports.v1` abgelegt und bleiben als
Shelf-Karten im Büro sichtbar. Die Buchhaltung bleibt in
`context_compressions`; `GET /api/compressions/:id` liefert dieselbe Zeile als
Bericht, statt ein zweites HTML-Duplikat zu erzeugen.

Die fünf Hauptagenten schreiben nicht mit derselben Stimme. Das Profil kommt
aus `AGENT_REPORT_PROFILES`, ist an die Rolle gebunden und nennt Rolle, Blick,
Ausgabe und Sätze, die der Agent nicht sagt:

| Rolle | Figur | Aufbau | Schwerpunkt | Ausgabe |
|---|---|---|---|---|
| `orchestrator` | Shinon · Die Orchestratorin | Lageplan | Lage und Entscheidung | Ziel, Scope, Abdeckung, Batches, Risiken, Abnahme |
| `main` | Vannon · System-Maintainer | Werkbank | Vertrag und Werkbank | Fehlerbild, Ursache, Auswirkung, Freigabe, Issue-Meldung |
| `editor` | Lhytaria · Die Edit-Expertin | Uhrwerk | Änderung und Nachprüfung | Änderung, Grund, Nachprüfung, Teststatus, Übergabe |
| `evil-twin` | Lillith · Der Evil Twin | Rote Revision | Risiko und Gegenbeleg | Gegenposition, Annahmen, Gegenbelege, billigster Test, Urteil |
| `crosscheck` | Jenova · Die Crosscheckerin | Prüfblatt | Beleg und Gegenprobe | Befund, Widersprüche, Lücken, Risiken, nächste Klärung |

Die Stimme ist kein Regler: der verantwortliche Agent gibt den Ton vor. Der
Leser wählt weiterhin Struktur (Kurzbericht, Chronik, Bulletin), Klang und
einen kurzen Zusatz. Die Layouts unterscheiden sich in Reihenfolge, Papier,
Akzent und Aufhänger, nicht nur in der Farbe. Fließtext bleibt Serif oder
Sans; Monospace bleibt den technischen Trace-Ansichten vorbehalten. Popup und
Archiv liegen in `factory/web/JobReportPopup.jsx` und
`factory/web/ReportShelf.jsx`.

### Git-QA und Eskalationsstufen

`GET /api/github/repos/:id/overview` ist lesend. Nur `POST .../sync` ruft
`git fetch --prune origin`; nur `POST .../pulls` spricht die GitHub-PR-API an.
Die Übersicht nennt pro Branch ahead/behind, geänderte und gelöschte Dateien,
Konfliktstatus, letzten Commit und offenen PR. Ein lokaler Branch ohne
`origin`-Gegenstück bleibt sichtbar, ist aber kein Pipeline-Material. Der
L4-Drawer (`web/GithubPanel.jsx`, `ui/github.js`) lädt diese Übersicht beim
Öffnen, trennt Konto, Repository, Branch-Tabelle, offene PRs und QA-Verdikt
und öffnet PR-Titel in einem Inline-Formular statt in `window.prompt`.

Die Pipeline in `lib/github/integration.mjs` ist pro Repository opt-in
(`github_repos.factory_trusted`). Ohne Opt-in wird nur geplant. Mit Opt-in
laufen höchstens drei Branches pro Welle in Wegwerf-Worktrees; der Quellbranch
bleibt unangetastet. Gepusht wird ausschließlich der Ref
`factory/integration/<branch>`: normal, solange er neu ist; mit
`--force-with-lease` nur, wenn ein vorhandener Remote-Ref vorher namentlich
freigegeben wurde (`POST /api/github/integration/:id/force` mit `branch`).
Fehlt diese Zustimmung, bleibt der Lauf in `needs_approval`, nennt
`origin/factory/integration/<branch>` im Klartext und startet keinen Branch.
Danach wird ein PR geöffnet. `main` wird nie gemerged, kein Remote-Branch
gelöscht und kein fremder Branch force-gepusht.

Die sechs Stufen sind: 0 lesen, 1 analysieren, 2 Rebase im Wegwerf-Worktree,
3 Integrationsbranch + PR, 4 Merge/Force/Löschen (nie automatisch) und
5 unvermeidbarer Datenverlust mit unklarer Richtung. Vor Stufe 3 prüft ein
Modell den Plan und antwortet als JSON mit `approved`; fehlende Route,
Zeitüberschreitung oder ungültiges JSON gelten als Ablehnung. Stufe 4/5
blockieren; Stufe 5 und jeder Konflikt erzeugen eine Team-Eskalation
(`owner: team`), keine geratene Auflösung. Eine Dateilöschung im Quellbranch
ist allein kein Datenverlust: `main` bleibt unangetastet, der PR wartet auf
den Menschen. Erst Löschung plus Konflikt ergibt Stufe 5. Die vier
Git-QA-Agenten (`git-scout`, `git-rebaser`, `git-conflict-thinker`,
`git-integrator`) haben stabile Keys im Team `gitqa`, eigene Rollenprompts
und das Skillset `git-qa`.

### Kontextkompression

`lib/context-compression.mjs` (Fassade) prüft vor jedem Modellwechsel den
Session-Schalter `compress_enabled` (0 = aus, 1 = an); die Teile liegen in
`lib/compression/{levels,messages,store,report}.mjs`. Bei 1 verdichtet der
Agenten-Level den Prompt nach einem API-Fehler, der Turn-Level vor einer
Orchestrationsrunde, der Session-Level erzeugt einen HTML-Bericht. Jede
Verdichtung schreibt Level, Methode, Grund, Budget, Vorher/Nachher, Ergebnis
und Job nach `context_compressions`; `session_reports` wächst pro terminalem
Lauf. `deleteSession` entfernt beide Tabellen mit der Session. Ein
ausgeschalteter Schalter erzeugt keine Zeile, nur einen Skip-Trace.

### Runtime-Projektion und Leistungsstufen

Die UI hält keine zweite Wahrheit: `store.js` reicht jede API-Antwort durch
die Projektion (`factory/ui/l4-projection.js`). Dort wird sie normalisiert
(Listen sind immer Listen) und gegen den vorherigen Stand diffverglichen —
heraus kommen Ereignisse für neue Aufträge, Delegationen, Statuswechsel,
Forum-Beiträge, Belegwechsel, Missionsstufen und Routing-Änderungen, nach
Wichtigkeit sortiert. Nur diese Ereignisse steuern den Dekor-Puls; es gibt
keinen Zufalls- oder Zeitfortschritt.

Die Leistungsstufen stehen in `factory/ui/l4-performance.js`: Basisstufe nach
Kernzahl und Gerätespeicher (`full`/`spar`), Abstufung auf `not` bei
anhäufenden Long Tasks, dazu Sichtbarkeit des Tabs und
`prefers-reduced-motion`. Das Profil wird als `data-performance`,
`data-motion` und `data-visibility` auf `<html>` geschrieben;
`theme-base.css` hält bei `spar` rein dekorative Loops an, bei `not` alle
Bewegungen. Die PNG-Bühne respektiert `prefers-reduced-motion` zusätzlich
selbst: ohne Bewegung bleiben Raum und Figuren stehen, nur der Wipe fällt aus.
Die frühere Werkbank (Taste 6) ist mit dem klassischen Leitstand entfallen;
Leistung zeigt sich im Drawer „Leistung“ der Bühne.


## 4. Nahtstellen: Hooks statt Rückimporte

Der Orchestrator schiebt sich in seine Untermodule hinein, statt dass diese ihn
importieren — sonst entstünde ein Zyklus:

| Hook | definiert | gesetzt |
|---|---|---|

| `configureJobQueue` | `lib/job-queue.mjs:24` | `lib/orchestrator.mjs:23` |
| `configureManager` | `lib/orchestrator/manager/hooks.mjs` (Fassade `manager.mjs`, 25 Exporte) | `lib/orchestrator.mjs:27` |
| `configureRoleMode` | `lib/orchestrator/role-mode.mjs` | `lib/orchestrator.mjs:28` |
| `configureApi` | `lib/orchestrator/api/state.mjs:5` | `lib/orchestrator.mjs:29` |
| `statusFor` | `lib/orchestrator/status.mjs:16` | Wrapper `lib/orchestrator/lifecycle.mjs:11` |


Diese fünf Aufrufe sind **Ladereihenfolge-abhängig**. Wer sie verschiebt,
verschiebt Verhalten, nicht Struktur.

## 5. Der Orchestrator: Fassade und Modulbaum (Schnitt 11.12.2026)


Die Fassade hat 40 Zeilen, aufgeteilt in Importe, vier Hook-Aufrufe und
explizite Re-Exporte. Sie haelt **34 Exportnamen** (vorher und nachher
identisch, `factory/test/orchestrator-module.mjs` friert die Liste ein) und
schreibt selbst nichts. Der Kern liegt nach Verantwortung geschnitten in
`factory/lib/orchestrator/`; keine Datei ueber 300 Zeilen, keine Funktion ueber
60, kein statischer Zyklus, kein `export *`.


| Modul | Zeilen | Inhalt |
|---|---|---|

| `factory/lib/orchestrator.mjs` | 40 | Fassade: Hooks setzen, 34 Namen halten |
| `factory/lib/orchestrator/state.mjs` | 19 | geteilter Zustand (`state`, `work`) |
| `factory/lib/orchestrator/init.mjs` | 158 | Start: Integritaet, Katalog, Rollen, Crash-Sweep, Wiederaufnahme |
| `factory/lib/orchestrator/tick.mjs` | 71 | Heartbeat: Keepalive, Missions-/Release-Advance, Reconciler |
| `factory/lib/orchestrator/lifecycle.mjs` | 28 | `status()`-Wrapper und `shutdown()` |
| `factory/lib/orchestrator/pool.mjs` | 206 | Worker-Pool: Kapazitaet, Claim, Recovery nach Fehler |
| `factory/lib/orchestrator/queue-guard.mjs` | 100 | Start-Gate: `jobRunnableProblem`, Block, Eskalation, Whitelist |
| `factory/lib/orchestrator/scheduler.mjs` | 108 | Kandidaten, Abhaengigkeiten, Workspace-Lock, Kapazitaetsformel |
| `factory/lib/orchestrator/recovery.mjs` | 181 | Lease und Reconciler (vier Sweep-Regeln) |
| `factory/lib/orchestrator/heartbeat.mjs` | 69 | Manager-Heartbeat und Outbox-Zustellung |
| `factory/lib/orchestrator/heartbeat-steps.mjs` | 179 | Warte-Timeout, idle-Refresh, Board-Wake-Zustellung |
| `factory/lib/orchestrator/prompt.mjs` | 108 | Job-Zeilen-Helfer, Kontextkuerzung, Prompt-Fit, blockierte Schreibaufrufe |
| `factory/lib/orchestrator/role-mode.mjs` | 49 | Rollen-Modus und Rollen-Anpassung |
| `factory/lib/orchestrator/status.mjs` | 195 | Status-Payload (`statusFor`) |
| `factory/lib/orchestrator/manager.mjs` | 14 | Manager-Fassade, 25 Exporte |
| `factory/lib/orchestrator/manager/hooks.mjs` | 19 | `configureManager` und Hook-Zustand |
| `factory/lib/orchestrator/manager/handoff.mjs` | 111 | Uebergabe-Envelope, `resumeNote` |
| `factory/lib/orchestrator/manager/wake.mjs` | 133 | `wakeParent`, Runden-/Wartezeitgrenzen, `markManagerIdle` |
| `factory/lib/orchestrator/manager/inbox.mjs` | 46 | Nutzerkanal in einen wartenden Job |
| `factory/lib/orchestrator/manager/children.mjs` | 49 | Kind-Fehlschlag und blockierende Abnahme |
| `factory/lib/orchestrator/manager/activity.mjs` | 82 | Board-Aktivitaet, Autorenpruefung, Weckregel |
| `factory/lib/orchestrator/manager/board-wakes.mjs` | 81 | Pending-Liste und Zustellung der Board-Pings |
| `factory/lib/orchestrator/api.mjs` | 10 | API-Fassade, 17 Exporte |
| `factory/lib/orchestrator/api/state.mjs` | 11 | `configureApi` und Zustandsreferenz |
| `factory/lib/orchestrator/api/release.mjs` | 34 | `releaseJob` (Freigabe-Scopes) |
| `factory/lib/orchestrator/api/jobs.mjs` | 173 | `messageJob`, `cancelJob` und Helfer |
| `factory/lib/orchestrator/api/roles.mjs` | 93 | Rollen-Overlay zur Laufzeit |
| `factory/lib/orchestrator/api/agents.mjs` | 10 | Agentenliste, Retirement, Spawn |
| `factory/lib/orchestrator/api/board.mjs` | 123 | Board, Runs, Job-Akte, Skill-Outjob |
| `factory/lib/orchestrator/turn/run.mjs` | 76 | Reihenfolge eines Turns |
| `factory/lib/orchestrator/turn/setup.mjs` | 201 | Workspace, Vertrag, Rolle, Agent, Fabrik-Arbeitsbaum, Start-Traces |
| `factory/lib/orchestrator/turn/route.mjs` | 150 | Routenwahl, Route-Kette, harter Kontextdeckel |
| `factory/lib/orchestrator/turn/context.mjs` | 156 | Systemprompt (P0/P1/P2), Session-Digest, Skill-Injekt |
| `factory/lib/orchestrator/turn/budget.mjs` | 172 | Inbox, Handoff, Resume, Overflow-Abbruch, Messages |
| `factory/lib/orchestrator/turn/step-hook.mjs` | 38 | Lebenszeichen, Board-Notiz, Abbruchwunsch mid-turn |
| `factory/lib/orchestrator/turn/exchange.mjs` | 246 | Modellschleife, Contract-Pruefung, Contract-Advance |
| `factory/lib/orchestrator/turn/finish.mjs` | 205 | Manager-Entscheid, terminaler Zustand |
| `factory/lib/orchestrator/turn/settle.mjs` | 149 | Score, Folgejob, Progression, Session-Bericht |
| `factory/lib/orchestrator/turn/outjob.mjs` | 122 | Skill-Outjob-Turn |
| `factory/lib/orchestrator/turn/meeting.mjs` | 143 | Team-Meeting/Battle als Job |

**Warum `runJob` jetzt geschnitten ist** (belegt, keine Meinung): der Block
teilte den Modulzustand `state.contractSchema` / `state.roleModes` /
`state.dynamicRoles` und rief Modul-Helfer direkt. Der Schnitt loest das nicht
mit einem Kontextobjekt mit >15 Feldern, sondern mit einem **Turn-Objekt**: es
wird in `factory/lib/orchestrator/turn/run.mjs:39` gebaut und traegt Job, Agent, Route, Prompt und
Ergebnis durch die Schritte. Die Reihenfolge der Schritte und der Traces ist
unveraendert; die Fassade liest den Zustand aus `orchestrator/state.mjs`,
statt ihn zu besitzen. Frueher war hier "kein Refactor"; das ist mit diesem
Schnitt erledigt und durch `orchestratorModule` im Gate abgesichert.


### Baseline vor dem Prompt-Umbau (gemessen, nicht behauptet)

Der Systemprompt entstand bis PR #26 als `roleText + "\n" + contractReminder(role)`.
Gemessen am 2026-12-06 gegen **28 Rollen** aus `factory/roles/*.txt` (der Baum
hält am 10.12.2026 **39** — die Zahl oben ist der Messstand von damals, kein
Ist-Wert)
(Modus `normal`, fester Auftragstext `BASELINE-AUFTRAG: pruefe nichts, schreibe nichts.`,
`workspaceRoot=/tmp/ws`):

- Summe der Systemprompt-Bytes: **168922**
- `sha256` über `rolle\0bytes\0sha256(prompt)`: **8799a543704de4e2e388426e1c47017f6b18684963a3687523b5448ac3fe8a95**

Derselbe Hash steht als `BASELINE_SHA256` in `factory/test/prompt-plan.mjs` und
wird bei jedem Lauf geprüft. Ohne gesetztes Budget muss er unverändert bleiben;
ein gesetztes Budget darf ihn ändern, weil dann Auswahl greift.

**Dieser Anker ist am 10.12.2026 rot.** `npm run test:deep` meldet
`FAIL prompt.baseline_sha256 — 7a6c4bd5aa11…`; die Rollen sind seit der Messung
von 28 auf 39 gewachsen, die Baseline nicht. Die Bytes und der Hash oben sind
deshalb ein historischer Messstand, keine heutige Zusage. Offen in `todo.md`.

Der Rollenaufbau läuft seit PR #26 über `planSystemPrompt()`
(`lib/weighting.mjs`): **P0 Contract, P1 Rollenauftrag, P2 Skills**, Auswahl und
Reihenfolge über `promptPlan()`. Budget über `config.promptBudgetTokens`
(`FACTORY_PROMPT_BUDGET_TOKENS`); ungesetzt heißt unbegrenzt, dann verwirft der
Plan nichts. **Board- und Session-Kontext sind keine Prompt-Tier:** sie liegen im
User-Prompt und werden dort über `sessionDigest`-Bytes und
`capabilityInputBytes` gegen das Modell-Input-Budget gekappt. Eine vierte
(`P3`) Tier dafür wäre ein zweites Budget für dieselbe Größe — sie wurde
**gestrichen**, nicht scheinbar verdrahtet; `PROMPT_TIERS` hat drei Ebenen
(P0 35 %, P1 35 %, P2 30 %).

Deshalb führt `weightCoverage()` `prompt.budget` als **`connected`**: P0–P2
laufen über `planSystemPrompt`/`promptPlan`, Kontext über den Digest. Der
Quelltext-Test (`factory/test/prompt-plan.mjs`) leitet den Status aus
`planSystemPrompt` ab und ist auf diesen Drei-Ebenen-Vertrag gezogen; er wird
rot, sobald Behauptung und Code auseinanderlaufen.

## 6. Verträge, die ein Umbau nicht brechen darf

1. **Trace-Reihenfolge.** `lib/trace.mjs:31`; die Aufrufe liegen in
   `orchestrator/turn/*` und `orchestrator/pool.mjs`. Der Trace ist der einzige Zeuge für
   Job-Übergänge — Provenienz- und e2e-Suiten lesen ihn
   (`factory/test/suites.mjs` bindet `e2e.mjs` über den Eintrag
   `{ key: 'e2e', … }` ein). Umsortieren ist eine
   Verhaltensänderung.
2. **Geteilter Orchestrator-Zustand.** `orchestrator/state.mjs:7`. Ein Modul
   liest ihn dort oder über die Hooks aus Abschnitt 4 — nie per Rückimport aus
   der Fassade.
3. **Status-Payload.** Feldnamen und -reihenfolge sind HTTP-Vertrag — steht als
   Kommentar in `lib/orchestrator/status.mjs:15–17`; gelesen von
   `factory/server/routes/system.mjs:40` und der UI.
4. **Katalog-Drift.** `factory/test/catalog-drift.mjs`. Eine Menge, vier
   Buecher: Rollendateien, `HIERARCHY`/`EXTERNAL_ROLES`, Pruefrollen, Vertrag,
   Charaktere, Gilden-Sitze, Cast-Tabelle, Rollenklassen und Spezialisierungen.
   Die Prueffunktion `driftProblems` ist rein; vier Faelle schieben eine
   absichtliche Abweichung hinein und verlangen Ort und Rolle im FAIL.
5. **Daemon-Identität.** `factory/test/lib/daemon-identity.mjs`. Ein fester
   Testport (7806 in `session-api`, 7814 in `delegation-loop`, 7804, 7821,
   7826, 7827) gehört der Suite: `portHold` belegt ihn vor dem Start,
   `assureOwnDaemon` vergleicht die `pid` aus `/api/health` mit dem gestarteten
   Kind. Vorher galt jede `200` als Beweis; ein fremder Daemon mit totem Stub
   machte aus einem Umgebungsrest 25 `netz`-FAILs, die niemandem gehörten.
   Ein fremder Prozess ist jetzt ein namentlicher FAIL mit Port, PID und DB.
6. **Gate-Erwartungen.** `factory/test/suites.mjs` (`EXPECTED` und
   `SELF_EXPECTED`). Diese Zahlen sind die Abnahmeschwelle. Wer sie
   senkt, um grün zu werden, hat nichts repariert. Seit dem 07.12.2026 stehen
   auch die Suiten im Tiefenlauf, die vorher nur über ein npm-Skript erreichbar
   waren (`identities`, `l4Selectors`, `uiIds`, `promptPlan`, `routingPolicy`,
   `routingMatrix`, `routingDb`, `routingLive`, `editApproval`, `exitCodes`,
   `capabilities`, `hierarchy`, `sessions`, `skills`) —
   jede ohne `gate: true`. Die Gate-Summe wächst nur dort, wo es bewusst
   entschieden wurde; die drei schweren Kerntests
   `mission`, `releaseLocal` und `progression` sind **separiert**:
   sie laufen bei jedem `npm test` nach dem 60-s-Pool seriell und ohne
   Wanduhr, und ihre Ergebnisse zählen in dasselbe Gate. Der Grund ist der
   Host, nicht die Assertion — auf einem langsamen Windows-Rechner kippen sie
   im Pool an Prozessstarts und Wandzeit; die Mission war grün, aber zu
   langsam, Release und Progression verloren ihre Kindprozesse. Die Laufzeit
   steht ausschließlich im Messblock
   `docs/audits/testkette/runner-messung.md` — `estMs` in `suites.mjs` ist
   eine Ordnungsschätzung für die Reihenfolge, kein Messwert. Die Gate-Summe
   zählt ausschließlich, was
   über `verify.mjs` läuft; `l4-selectors.mjs` und `ui-ids.mjs` startet
   `npm test` zusätzlich als Direktskripte, sie sind in der Summe **nicht**
   enthalten und dürfen nicht als „mehr nicht geprüft" gelesen werden.
   `skills` bleibt Tiefenlauf, weil dort der
   Live-Outjob-Pfad mit echtem Modellaufruf bewusst nicht geprüft wird.
5. **Flache UI-Dateinamen.** `factory/server/static.mjs:52`; jede neue UI-Datei muss dem
   Muster `^[a-z0-9-]+\.js$` folgen.
6. **429-/P2-Doktrin.** `router.mjs:29/38/77/99/153/230` und `routing/window.mjs:19/41/56/65`:
   Fenster, `keyFreeAt`, `tpmFreeAt`, `waitFrom`, `rpmLimitFor`,
   `providerCapacity`, `pickKey`, `observe`. `failures === 0` plus
   Fallback-Trace, Modell-Limit, inflight pro Key und RPM-Override sind
   Nutzerentscheidungen — nicht Refactor-Material.
7. **Patch-Bundles sind Zustandsbelege.** `factory/patches/*.json`, geprüft von
   `verifyBundle` (`lib/patcher/apply.mjs:161`, prüft `edit.replace` im heutigen
   Inhalt von `edit.path`). 24 von 28 Vor-Ankern existieren nach der
   Modularisierung nicht mehr; `verify --all` prüft Anwesenheit, nicht
   Replaybarkeit. Details im README-Abschnitt „Atomare Patch-Schnittstelle".
8. **`runJob` hält die Reihenfolge.** Siehe Abschnitt 5. Der Schnitt liegt in
   `orchestrator/turn/*`; ein Umsortieren der Schritte ist eine
   Verhaltensänderung, keine Struktur.

### 6.1 Job-Exit-Codes — eine Zahl, eine Bedeutung

Bis PR #35 fiel alles, was nicht Kapazität war, auf **99** zusammen: Route-Erschöpfung, Kontextbudget, jeder unbehandelte Fehler. Eine Zahl mit vier Bedeutungen kann keine Stelle gezielt behandeln. Die Belegung hat **zwei Dateien mit klarer Rollentrennung**: die HTTP→Code-Tabelle steht in `factory/lib/llm/status.mjs`, die Codes ohne HTTP-Status in `factory/lib/job-exit.mjs`. `job-exit.mjs` liest die Tabelle über `exitForCode()` und pflegt keine zweite.

| Code | Bedeutung | Quelle |
|---|---|---|
| 3 | Kapazität: kein Schlüssel, alle gesperrt | `status.mjs` `no_key`/`keys_busy`, gesetzt in `router.mjs` |
| 89 | Anfrage falsch (400/404/422), kein Retry, kein Cooldown | `status.mjs` `bad_request` |
| 90 | Provider nicht erreichbar (Netz, 5xx, kein JSON) | `status.mjs` `provider_unavailable` |
| 91 | Schlüssel abgewiesen (401/403) | `status.mjs` `key_rejected` |
| 92 | nicht gestartet: Guard/Queue (stale Revision, terminaler Parent, Rollen-Whitelist) | `job-exit.mjs` `blockedBeforeStart` |
| 93 | Kontextbudget gesprengt | `orchestrator/turn/budget.mjs` `context_overflow` |
| 94 | Route erschöpft, kein routbarer Kandidat | `orchestrator/turn/route.mjs` `no_pool_model` |
| 95 | Contract ungültig | `orchestrator/turn/finish.mjs` `contractError`; gezählt von `job-ledger.mjs:30`, `metrics.mjs:20` |
| 96 | Delegationslimit/Rundenlimit (blocked) | `orchestrator/turn/finish.mjs` Rundenlimit, `orchestrator/heartbeat-steps.mjs` Warte-Timeout |
| 97 | Fehler im Job-Körper | `orchestrator/turn/setup.mjs` `JOB_EXIT.jobError` |
| 98 | vom Nutzer abgebrochen | `orchestrator/turn/finish.mjs`, `orchestrator/api/jobs.mjs` |
| 99 | unbehandelter Fehler **und** Crash-Recovery beim Daemon-Start | `exitForError()` Default, `orchestrator/init.mjs` Stale-Update |

**95 ist belegt und wird nicht recycelt**, auch nicht für das Budget: `job-ledger.mjs:30` und `metrics.mjs:20` zählen 95 als Contract-Reject; ein Budget-Overflow auf 95 würde die Reject-Rate verfälschen. Deshalb 93. Neue Codes kommen hinten dazu, bestehende werden nie umgedeutet.

**Korrektur (10.12.2026):** Hier stand, `provider_unavailable` sei nicht gemappt, `grep -c provider` liefere 0 und der Fall ende auf 99. Das war falsch: `factory/lib/job-exit.mjs:33` mappt `providerUnavailable`, `factory/lib/llm/status.mjs:65` liefert dafür **90**. Ebenso fehlten 89, 91 und 92 in der alten Tabelle. Beleg: `node -e "import('./factory/lib/job-exit.mjs').then(m=>console.log(m.JOB_EXIT))"`.

### 6.2 Freigabe-Scopes — erteilbar heisst nicht beliebig

`RELEASE_SCOPES` (`lib/domain/hierarchy.mjs:31`) kennt drei Scopes, jeder an eine Rolle gebunden:

| Scope | Rolle | Wirkung |
|---|---|---|
| `test` | jede Rolle | allgemeine Freigabe, landet im Board-Kontext des Jobs |
| `test-exec` | nur `test-agent` | ohne diesen Scope fuehrt `run_test` nichts aus (`self-repair/test-exec.mjs`), auch nicht im Sandkasten |
| `edit` | nur `editor` (`WRITE_ROLES`) | Schreibfreigabe des Editor-Jobs; erteilbar per `POST /api/jobs/:id/release {scope:"edit"}` und ueber das Manager-Tool `release_job` |

Erteilt wird ueber `releaseJob` (`orchestrator/api.mjs`): Whitelist aus `RELEASE_SCOPES`, Rollenpruefung pro Scope, `UPDATE jobs SET approvals`, Trace `job.release`. Beim Einreihen filtert `job-queue.mjs` dieselben Scopes — ein Client kann sich Schreib- oder Testfreigabe nicht selbst mitgeben.

**`edit` ist Pflicht, nicht Kuer.** `write_file` und `replace_in_file` verlangen den Scope `edit` im Job-Datensatz; der Guard `schreibfreigabe` (`lib/hooks.mjs`) liest ihn aus `jobs.approvals` ueber `lib/llm/tool-calls.mjs` — ein Modellaufruf kann sich seine Freigabe nicht selbst mitbringen. Rolle (`WRITE_ROLES`) und `workspaceReadOnly` bleiben vorgelagert: `edit` hebt keine der beiden Grenzen auf. Ausgenommen ist allein der IDE-Host (`role: 'host'` mit `hostAdapter: true`), der keinen Job-Kontext hat. Nachweis: `npm run test:edit-required` (12 Pruefungen, Stand 2026-12-07: Exit 0). Die Suite steht seit dem 07.12.2026 in `factory/test/suites.mjs` (`editRequired`, erwartet 13 PASS-Zeilen inklusive Fusszeile) und laeuft damit im Tiefenlauf — nicht im 60-Sekunden-Gate.

### 6.2a Rechte des Auftrags als Grenze

Der Preflight (#107) schreibt die Rechte eines Laufs als Fakt in den Prompt und als Zeile in `mission_rights`. Erzwungen werden sie seit dem 10.12.2026 im Guard `rechte-preflight` (`lib/hooks.mjs`, letzter Pre-Guard): je Aufruf liest er die Mission des Jobs (`jobs.mission_id`, sonst `context.missionId`), die Zeilen aus `mission_rights` und — falls keine Zeilen existieren — den Prompt-Block aus `missions.rights`. Das Werkzeug braucht eine `granted`-Zeile seiner Klasse; `write`, `test` und `artifact` brauchen zusaetzlich einen Pfad im erlaubten Bereich (`lib/mission/tool-rights.mjs`, Verzeichnis, `*`/`**`-Muster oder konkrete Datei). `pending`, `denied` und `revoked` sind Deny mit Grund im Trace `hook.deny`.

Die Rangfolge der Entscheidung steht genau einmal: `revoked` vor `granted` vor `pending` vor `denied` (`RIGHT_PRIORITY`). Prompt-Renderer und Guard lesen dieselbe Funktion; vorher galt im Prompt die freundlichste Zeile, und ein Widerruf verschwand, sobald ein neuer Preflight eine `granted`-Zeile nachlegte. `applyPreflight` gibt ein widerrufenes Recht deshalb nicht zurueck — `resume` und Scope-Revision sind keine verdeckte Wiedereinschaltung.

Fail-closed, aber ohne Bestand zu brechen: ein Job ohne Mission oder eine Mission ohne Rechteblock behaelt das bisherige Verhalten und wird einmal je Auftrag als `hook.rights_absent` markiert. Ein Job mit Mission-ID ohne Missionszeile ist eine unklare Bindung und wird verweigert. Ein Recht hebt keine andere Grenze auf: Rolle, Pfadgrenze und `edit`-Freigabe kommen vorher, das Deny nennt also weiterhin deren Grund. Lesen traegt bewusst keinen Pfadbereich — der Bereich im Leserecht beschreibt die Arbeitsflaeche, nicht den Lesezaun; der bleibt `PROTECTED_PATHS`. Nachweis: `factory/test/rights-guard.mjs` (`rightsGuard`, 21 PASS-Zeilen inklusive Fusszeile, Tiefenlauf).

### 6.3 Kontext-Recovery vor Exit 93

Exit 93 ist keine Sackgasse mehr. Scheitert ein Prompt am Kontextbudget (`context_overflow`, `orchestrator/turn/budget.mjs`), halbiert `lib/context-recovery.mjs` den Job-Kontext einmal, setzt den Job auf `queued` zurueck und schreibt `context.recovery` mit Vorher-/Nachher-Bytes in den Trace; der naechste Pump-Lauf versucht es erneut. Erst wenn der Kontext unter 1500 Bytes liegt oder die eine Recovery verbraucht ist, endet der Job als `93`. Der Merker lebt im Prozess — nach einem Neustart ist genau ein weiterer Versuch moeglich, mehr nicht, weil die Untergrenze die Halbierung beendet. Nachweis: `npm run test:context-recovery` (9 Pruefungen, Stand 2026-12-07: Exit 0). Die Suite steht seit dem 07.12.2026 als `contextRecovery` in `factory/test/suites.mjs` (erwartet 10 PASS-Zeilen inklusive Fusszeile) und laeuft im Tiefenlauf, nicht im Gate. Der Anker `recovery.pump_wired` prueft die echte Kette statt einer Zeilenform: `planContextRecovery`, den Trace `context.recovery`, `transition(job.id, 'requeue', { context: recovery.context })` (`orchestrator/pool.mjs:157`) und das darauffolgende `job.state = 'queued'` (`:163`) — in dieser Reihenfolge, damit der Nachweis nicht still falsch-negativ wird.

## 7. Änderungsregeln für den nächsten Umbau

1. Eine Wahrheit, eine Datei. Wird eine Tabelle, ein Gewicht oder eine
   Statusmenge an zwei Stellen gepflegt, ist das ein Fehler, kein Feature.
2. Kein Rückimport. Geteilter Zustand kommt als Hook oder Parameter herein.
   Nachweis vor dem PR: DFS über alle relativen Import-Kanten (`from './…'`
   und `import './…'`), 0 Zyklen.
3. Neue UI-Dateien flach und kleingeschrieben (Abschnitt 6.5).
4. Reine Extraktion ändert keine Signatur, keinen Payload und keine
   Trace-Reihenfolge — und keine Assertion in `factory/test/**`.
5. Gate-Zahlen werden reproduziert, nicht angepasst. `not_run` darf nicht
   wachsen.
6. Doku im selben PR wie der Code. Dieses Dokument ist Teil des Baums, nicht
   Begleitmaterial.
7. Dieses Dokument wird gemessen, nicht geglaubt. `npm run test:docs`
   (`factory/test/docs-architektur.mjs`) prüft Modulzahl, UI-Module, Zahl der
   Einstiege, Zyklusfreiheit, jede `N Zeilen`-Angabe (Einstiegstabelle,
   Prosa, Release-Zeile), die Blocktabelle des Monolithen (Startzeile,
   Endzeile, Anzahl) und jeden Zeilenanker gegen den Baum. Rot heißt: das Dokument
   ist veraltet, nicht: der Code ist kaputt. Der Check hängt bewusst nicht im
   Gate herum — `pretest` ruft ihn vor `factory/test/verify.mjs`; dessen
   `EXPECTED`-Zahlen bleiben unangetastet.

## 8. Nicht belegt

Diese Bereiche sind in diesem Baum **nicht** nachgewiesen und werden hier
ausdrücklich nicht als Fakt geführt:

- **UI-Rendering.** Der Responsive-Test fährt echtes Chromium gegen den einen
  Einstieg `/` bei 390, 900 und 1440 px: kein horizontaler Overflow, Bühne und
  Register sichtbar, Dock im Viewport, Raum-PNG geladen. Die Sichtprüfung der
  neuen Bühne lief im Preview (Screenshots 40–42 unter `artifacts/ui-review/`).
  Ein vollständiger Klick-Durchlauf (Drawer, Release-Fenster, Level-Popup) und
  ein echter Level-Aufstieg fehlen weiterhin; der DOM-Shim des klassischen
  Drawers ist mit dem Klassiker entfallen.
- **Container-Betrieb.** Docker-Fälle laufen nicht: `docker=skip`,
  `empty=skip`, acht Fälle ohne Artefakt.
- **Release gegen GitHub.** Am 10.12.2026 liefert `npm run test:deep` mit
eingerichteter Umgebung `release 20/20` und `releaseApi 12/12`, dazu
`responsive 11/11`, `releaseLock 10/10` und `poolUi 3/3`. Die Werkzeuge liegen
im Nutzerbereich, nicht im Repo: `npm run test:ui:libs` holt die
Chromium-Bibliotheken nach `factory/test/.browser-libs` und `gh` nach
`~/.local/bin`, ohne root und ohne Systeminstallation; der Browser selbst kommt
aus `npm run test:ui:install` (`Google Chrome for Testing 156.0.8078.4`). Die
Sonde vor dem Lauf ist damit grün, es gibt keinen Skip mehr. Ein echter PR
gegen ein fremdes Repository und ein Check-Run bleiben außerhalb dieses
Laufs — die Suiten prüfen den Pfad, nicht GitHubs Antwort.
- **Release gegen GitHub (Wahrheitsgehalt).** Die Release-Teile prüfen die
  Sperren, den lokalen Push und den PR-Pfad gegen ein temporäres Repo, nicht
  einen echten PR gegen GitHub: es gibt keinen Push auf ein fremdes Repository
  und keinen Check-Run.
- **GitHub-Checks.** Auf dem gemergten Stand existieren keine Check-Runs
  (`total_count = 0`). Ein grüner Haken ist damit nicht belegt.

## 9. Identitäten, Bühne und die L4-UI

Seit dem Identitäts-Schnitt ist die Bühne keine Dekoration: jeder abgeschlossene
Turn schreibt eine Zeile, und der Leitstand zeigt sie.

- **Wahrheit.** `factory/ui/cast.js` ist die einzige Cast-Quelle: je Rolle Name,
  Ton, Akzent, Porträt und Perspektive (`roleIdentity()`). SQLite-Tabellen
  `agent_identities` und `identity_lines` (`lib/db/schema.mjs`) leiten daraus ab;
  `factory/identities.csv` (17 Rollen, erzeugt von `npm run cast:csv`) ist ein
  Spiegel, der Laufzeit-Export liegt in `factory/data/agent-identities.csv`
  (gitignored). `lib/identities.mjs` hält nur die Prosa, Ton-Templates,
  Status-Dialog (`hey <Name> …`), Idle-Satz, Stage-Composer, `POOL_CAP = 100`,
  `compressPool` und `runIdentityOutjob`. Existiert eine ältere Zeile mit „Kuro“,
  „Yui“ oder „Nao“, repariert `syncCastIdentities()` Name, Ton und Anzeigezeilen
  beim Start; `POST /api/identities/update` lehnt Name und Ton mit `cast_locked`
  ab, Prosa bleibt editierbar. Ein Durchlauf, der Widersprüche hart fängt:
  `node factory/test/cast-consistency.mjs`.
- **Art-Director.** `art-director` ist die feste Vision-Rolle (Mira). `chooseRoute`
  filtert fuer sie auf `isVisionModel`; ein Textmodell ist kein Ersatzkandidat.
  Das Modell kommt aus dem Vision-Pool des Snapshots (`vision.artDirector`), im
  aktuellen Pool `nvidia/nemotron-3.5-super-vl-120b-a12b`. Der Agent wird beim
  Start angelegt (`ensureAgent('art-director')`) und bei einem neuen Vision-Modell
  umgehaengt; fehlt ein Vision-Modell, bleibt `model` sichtbar `null`.
- **Legacy-Team.** Shinon, Vannon, Lhytaria, Lillith und Jenova sind fünf
  Runtime-Agenten mit stabilem `agent_key` und `team = 'legacy'`
  (`lib/agent-repo.mjs`); `ensureLegacyTeam` legt sie beim Start an und hängt
  nur die Modellbindung um. `jobs.target_agent_key` plus
  `job_kind = 'legacy_system'` bindet Systemauftraege hart an einen Key;
  Projektjobs und die HTTP-Tuer koennen keinen Legacy-Agenten greifen, Spawn
  und Retirement liefern `legacy_guard`. `legacy-*` ist ein Alias derselben
  Person: derselbe Name, dasselbe Porträt, dieselbe Perspektive wie die
  Kernrolle; die eigene Zeile trägt nur Laufzeithistorie.
- **Contract.** `normalizeContract` akzeptiert optionales `stageText` (höchstens
  280 Zeichen); `orchestrator/turn/finish.mjs` ruft `recordTurnIdentity` nach `saveAgentStatus`
  bei `complete` und `complete_with_errors`.
- **HTTP.** `GET /api/identities`, `GET /api/identities/:role/pool`,
  `POST /api/identities/compress`, `POST /api/identities/outjob`,
  `POST /api/identities/update`. Eine Regel statt einer Leseliste: jede
  `/api/*`-Route verlangt den Token, frei bleiben nur `/api/health` und der
  OAuth-Callback (`factory/server.mjs:61`).
- **Ein Einstieg.** Seit dem 08.12.2026 gibt es nur noch `/`. `factory/server/static.mjs`
  liefert dort `factory/ui/l4.html`; `/klassik` und `/index.html` sind ein 302 auf `/`.
  Der zweite (Vanilla-)Leitstand samt `app.js`, `studio.js`, `graph.js` und
  `buehne.js` ist gelöscht — die Bühnen-Karte, Level-Popups und Briefe leben als
  `BuehnenText.jsx`, `LevelPopup.jsx` und `Letters.jsx` weiter.
- **Die Shell ist registry-getrieben.** `factory/web/App.jsx` kennt keine Panels:
  sie fragt `createUi()` aus `factory/web/ui/panels.jsx` nach Register, Monitor,
  Bühne und Overlays. `factory/web/ui/registry.js` weist doppelte IDs und
  unbekannte Bereiche ab; ein Tausch ist ein Eintrag, kein Umbau. `StageIsland.jsx`
  mountet die aktive Bühnenansicht aus derselben Registry.
  Die Bühne (`factory/web/ui/stage/SwarmStage.jsx`, `RoomStage.jsx`) ist PNG-first:
  Raum, Requisiten und Figuren sind Bilder, Kanten sind SVG. `factory/web/ui/assets.js`
  ist die einzige Pfadwahrheit; `factory/test/ui-modules.mjs` prüft jede Datei daraus.
  `GithubPanel.jsx` mountet den bestehenden Konnektor (`githubSection`,
  `wireGithub`), `l4-performance.js` liefert die echte Qualitäts-/Puls-Messung.
  `store-selectors.js` hält `shallowEqual` und `computeVisibleWindow` aus dem
  Store heraus, damit der L4-Bundle keine zweite Store-Instanz zieht.
  `l4-selectors.js` leitet Briefe, Level-Aufstiege und den Bühnen-Dialog rein ab
  (`deriveDialogues`, `readingMs`, `colorForIdentity`); `test:l4` und `test:dialog`
  prüfen sie.
  `l4-boot.js` benutzt den gemeinsamen `scheduler.js`,
  filtert `event.replay` und haengt die Laufzeitklassen (`stage.timing`,
  `capability.resolved`, `capability.denied`, `handoff.prepared`, `validation`)
  an echte DOM-/SVG-Knoten; `theme-l4.css` traegt die Effekte, `TracePanel.jsx`
  die `data-event-id`-Zeilen. `test:ui-scheduler` prueft die Klassen und den
  L4-Marker; der Live-Beleg liegt als `benchmarks/live-2026-12-08-final/ui-event-proof.png`.
- **B-Übernahme.** `factory/contracts/stage-1..7`, B's `domain.mjs` (Superset), `factory/web/*`, `store.js`, `swarm-health.js`,
  `smart-router-scene.js`. `canvas-edges.js` und `webgl-room.js` sind mit dem
  klassischen Leitstand entfallen; eine übernommene Datei ohne Importeur war
  toter Code, kein Feature. `factory/shared/narrative.mjs` ist am 10.12.2026
  entfallen: reiner Re-Export, null Importeure. Die L4-Varianten
  `l4-projection.js`, `l4-team.js`, `l4-scene.js`, `l4-phases.js` und
  `l4-performance.js` halten B's API aus A's neueren Modulen heraus.
- **Build.** `vite build` (Script `build:ui`), Ausgabe `factory/ui-dist/l4-app.js`.
  Die Bytes stehen in der CSV (`bytes_ui_bundle`), nicht hier — drei Zahlen für
dieselbe Datei waren der Grund für diesen Schnitt. Der Build ist kein Browser-Nachweis; die neue
  Bühne wurde im Preview geöffnet und per Screenshot geprüft
  (`artifacts/ui-review/42-rework-desktop.png`). Drawer, Release-Fenster und
  Level-Popup wurden in dieser Runde nicht durchgeklickt.

### 9.1 Projekt-Contracts und Runtime-Envelope

Der Projekt-Adapter `factory/lib/domain/project-contract.mjs` sucht pro Workspace
zuerst `<workspace>/contracts/project.contract.json`, liest `schemaVersion` und
validiert den Katalog gegen das angegebene versionierte JSON-Schema
(`./schemas/project.v1.schema.json` bzw. `v2`). Erst wenn keine Projektdatei
existiert, faellt er auf den Factory-Katalog `factory/contracts/output.json`
zurueck; Legacy-`contracts/output.json` wird ueber denselben Adapter als
Katalog gelesen. Der Runtime-Envelope (`role`, `status`, `summary`, `evidence`,
`board`) bleibt davon getrennt und wird in `contract.mjs` semantisch geprueft.
`contract_resolve` traegt `source`, `schemaVersion`, `fallback` und
`resolveError`; unbekannte Version, unbekanntes Schema und ungueltige Daten
enden in einem eindeutigen Fehler. Fixtures mit zwei Projekten und
verschiedenen Schema-Versionen: `factory/test/fixtures/contracts/project-a`
(v1) und `project-b` (v2); `test:contract:plan` 36/36.

### Reallaeufe mit Provider: 20 je Variante (2026-12-08)

Auftrag (identisch in beiden Varianten, Definition in
`factory/benchmark-live.mjs`): Rolle `team-lead`, Modell
`nvidia/nemotron-3.5-lightning-30b-a3b`, ein bereits fertiger Kind-Job
(`editor`) als Fixture in derselben DB. Der Auftrag verlangt genau einen
`read_job_result`-Aufruf und keine Delegation; der Kind-Job ist Fixture, keine
Modellleistung. Limits: 1 Worker, RPM 40, Contract-Retries 1. Basis:
`/tmp/base-wt` auf `3aa68d5`. Kommando:
`node factory/benchmark-live.mjs --port <port> --run <id>` bzw. mit
`--root /tmp/base-wt`.

Die Manager-Variante deckt alle sieben Stufen ab. Laeufe, die trotz Auftrag
delegieren, enden im Altstand als `waiting` und sind keine Messung; das ist
selbst ein Verhaltensunterschied des alten Prompts, keine nachtraegliche
Bereinigung. Von 24 Basis-Versuchen waren 23 `complete`; die ersten 20
gueltigen Laeufe stehen in `base.jsonl`, der `waiting`-Versuch in
`base-attempts.jsonl`. Neu: 20/20 `complete`, alle sieben `stage.timing`-
Stufen, SSE/Replay bis `job.end`; die Rohlogs liegen in
`factory/benchmarks/live-2026-12-08-final/`. Die Messung ist vom 08.12.2026 und
damit älter als der Orchestrator-Schnitt vom 11.12.2026 (#126,
`orchestrator.mjs` 1739 → 40 Zeilen Fassade): sie belegt keinen Lauf gegen den
heutigen Orchestrator.

| Metrik | Neu Median (IQR, min–max) | Basis Median (IQR, min–max) | Median-Differenz | 95%-CI der Differenz | Ausserhalb der Streuung? |
| --- | ---: | ---: | ---: | ---: | --- |
| Dauer ms | 28.431,5 (20.657,5–40.173; 11.750–73.445) | 37.052,5 (29.009–46.512,5; 10.996–112.588) | 8.621,0 ms (−23,3 %) | [−2.510; 19.255] | nein |
| Tokens | 11.525,5 (10.856,25–15.351,75; 9.871–45.383) | 13.092 (12.201–27.412,25; 10.084–45.034) | 1.566,5 (−12,0 %) | [−853; 13.728] | nein |

Damit ist die End-to-End-Verbesserung bei **Tokens und Dauer nicht belegt**:
beide 95%-Intervalle enthalten 0, die Ausreisser (neue Laeufe mit 7–9 Calls,
Basis bis 112,6 s) ziehen die Streuung auseinander. Die Tabelle behauptet
deshalb keine Verbesserung. Deterministisch belegt ist dagegen der
Prompt-Aufbau: `benchmark:prompt --role editor` (N=500) misst 2.100 auf
1.512 Bytes (−28,0 %); fuer `team-lead` misst
`--role team-lead --baseline /tmp/base-prompt` 6.770 auf 5.610 Bytes
(−17,1 %). Die Aufbauzeit-Differenz fuer `team-lead` (1,3 %) liegt innerhalb
des Rauschens und ist keine behauptete Verbesserung. Diese
Einsparung ist die Ursache des geringeren Prompt-Anteils, nicht ein
behaupteter End-to-End-Sieg.

Die Basis hat keine Stage-Instrumentierung. Fuer den neuen Stand sind alle
sieben Stufen (Queue, Contract, Prompt, Provider, Tool, Handoff, Validierung)
separat in den Rohlogs; `factory/test/stage-runtime.mjs` prueft denselben
Pfad mit Provider-Stub (6/6 PASS-Zeilen, inklusive SSE/Replay). Der frueher
hier dokumentierte 5-Lauf-Vergleich (Median 55.634 ms/35.768 Tokens gegen
50.410 ms/37.020 Tokens) ist damit ersetzt und bleibt nur als Historie im
PR-Text.
