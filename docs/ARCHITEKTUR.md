# Architektur — Ist-Zustand

Stand: `feat/living-studio-ui` nach den Modularisierungs-PRs (#18, #19, #20) und der lebenden Werkstatt. Dieses Dokument
beschreibt **was da ist**, nicht was sein sollte. Jede strukturelle Aussage
trägt eine Referenz `pfad:zeile` oder einen Zeilenbereich; alles, was am Baum
nicht geprüft werden konnte, steht in [Abschnitt 8](#8-nicht-belegt) als
„nicht belegt".

Zählbasis: 118 Module unter `factory/lib/**` (DFS über alle relativen
Import-Kanten — `from './…'` wie `import './…'` —, maschinell gezogen), 45 UI-Module unter `factory/ui/*.js`
(dazu `index.html`, `l4.html`, `theme.css` und `theme-l4.css`, die keine Module sind) und 8 ausführbare
Einstiege unter `factory/*.mjs`. Von denen tragen drei die Architektur
(`server.mjs`, `mcp.mjs`, `patch.mjs`); `benchmark-weights.mjs`, `benchmark-prompt.mjs`, `benchmark-stages.mjs`,
`benchmark-live.mjs` und `report-weights.mjs` sind Auswertungsskripte. Alle drei Zahlen misst
`npm run test:docs` gegen den Baum.

## 1. Einstiegspunkte

| Datei | Zeilen | Rolle |
|---|---|---|
| `factory/server.mjs` | 152 | Bootstrap, Auth-Gate, Dispatch — Routen in `factory/server/routes/*.mjs` |
| `factory/mcp.mjs` | 410 | MCP-Werkzeuge über stdio |
| `factory/patch.mjs` | 152 | CLI für die Patch-Bundles |

`server.mjs` bedient die UI aus demselben Prozess; die Asset-Route akzeptiert
nur flache Dateinamen — `factory/server/static.mjs:53`:
`/^([a-z0-9-]+)\.(js|css|html|jpg|jpeg|png|webp|svg|woff2)$/`. **Deshalb liegen alle
UI-Module flach in `factory/ui/`** (`graph-scene.js`, `jobform.js`, …). Ein
Unterordner wäre im Browser ein 404, nicht ein Stilfehler.

Route-Tabelle: `/api/health` `factory/server/routes/system.mjs:24`, `/api/runs`
`factory/server/routes/system.mjs:35`, `/api/status`
`factory/server/routes/system.mjs:40`, `/api/workspaces`
`factory/server/routes/system.mjs:45`, `/api/agents`
`factory/server/routes/agents.mjs:19`/`:24`, `/api/patches`
`factory/server/routes/flow.mjs:275`, `/api/routing`
`factory/server/routes/system.mjs:58`, `/api/model-scores`
`factory/server/routes/system.mjs:63`, `/api/capabilities`
`factory/server/routes/system.mjs:78`, `/api/sessions`
`factory/server/routes/system.mjs:91`; Intake (Lane-Wahl)
`factory/server/routes/agents.mjs:181`; GitHub-Konnektor ab
`factory/server/routes/github.mjs:31`; L4-Build unter `/ui-dist/*` ab
`factory/server/static.mjs:81`. Geschützte Lese-Routen:
`factory/server.mjs:47`.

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
2. **`factory/ui/canvas-edges.js` (1078 Zeilen) hat null Importeure** — kein
   Treffer in `factory/**` außer der Datei selbst, kein Testbezug. Das ist toter
   Code, kein fehlender Schnitt. Die Datei wurde **nicht** gelöscht und **nicht**
   umgebaut: Löschen oder bewusstes Verdrahten ist eine Produktentscheidung, und
   eine Zustands-Refaktorierung der `createCanvasEdges`-Closure wäre keine
   Modularisierung mehr.

Was der Schnitt **nicht** gelöst hat: die `createStore`-Closure in `store.js`
bleibt groß, weil Zustand dort als lokale Bindung lebt; ein weiterer Schnitt
bräuchte einen expliziten Zustandscontainer und damit eine Verhaltensänderung.

## 2. Schichten

```
Einstieg      server.mjs · mcp.mjs · patch.mjs · lib/intake.mjs (Lane-Front, von server.mjs gerufen)
                 │
Orchestrierung  lib/orchestrator.mjs  ── orchestration/{api,manager,heartbeat,prompt,role-mode,status}
                 │
Dienste         lib/{mission,release-service,patcher,llm,swarm-service,self-repair}.mjs · lib/github/{oauth,api,store,service}.mjs
                 │
Domäne          lib/{router,model-router,tools,job-queue,job-ledger,routing-policy,weighting,
                    model-catalog,model-capabilities,providers,provider-settings,capability-*,
                    session-repo,workspaces,agent-repo,board-repo,board-context,agent-state,
                    env,config-view,keycheck,metrics,hooks,dispatch,records,roles,
                    inbox,escalations} · lib/domain/{transitions,inbox,escalation}
                 │
Persistenz      lib/db.mjs ─ db/{connection,schema,migrate}.mjs · lib/store.mjs · lib/trace.mjs · lib/events/{emit,dispatcher,handlers}.mjs
```

Statische Kanten laufen nach unten — mit einer bewussten Ausnahme: der
Event-Handler `lib/events/handlers.mjs` holt `orchestration/manager.mjs`
für den verlorenen Weckruf. Das ist eine Nahtstelle, kein Rückimport der
Domäne in ihren Aufrufer; `trace` und `emit` liegen beide in der Persistenz.

Belegt maschinell über alle relativen Import-Kanten (`from './…'`,
`import './…'`, `export … from './…'`): **0 Zyklen** über 118 Knoten.

Nach oben geht es ausschließlich zur Laufzeit: **13 dynamische
`import('./…')`**-Kanten stehen im Funktionsrumpf — `dispatch.mjs`,
`mission.mjs`, `self-repair.mjs` und `mission/schedule.mjs` holen den
Orchestrator, `tools.mjs` die Mission und `session-repo.mjs`,
`release/markers.mjs` die Mission, `mission/markers.mjs` und
`mission/report.mjs` das Board-Repo, `mission/advance.mjs` den Release-Dienst;
`identities.mjs` holt `llm.mjs`, `model-router.mjs` und `domain/errors.mjs`
für den Outjob.
Das sind Lazy-Brüche gegen den statischen Zyklus, kein Freibrief: `npm run
test:docs` zählt statische Zyklen und dynamische Kanten getrennt.

Kantenzahl der schwersten Knoten (statische Kanten, inklusive `import './…'`):
`orchestrator.mjs` → 38 Ziele, `server.mjs` → 21, `mission.mjs` → 7 eigene
Untermodule plus 6 Fremdmodule, `model-router.mjs` → 8.

## 3. Wer besitzt welche Wahrheit

| Wahrheit | Datei | Beleg |
|---|---|---|
| Schema (DDL) | `lib/db/schema.mjs` | `applySchema` einziger Export, 656 Zeilen |
| Eingang | `lib/intake.mjs` | Lane-Ausführung (Session, Queue/Mission, Direktantwort); `chat` ist ein Completion ohne Werkzeuge |
| Eingangsregel | `lib/intake/classify.mjs` | reine Leiter chat/quick/mission; keine DB, kein Netz |
| Job-Eingabe (B4.1) | `lib/domain/job-input.mjs` | `JOB_TASK_MAX`/`JOB_CONTEXT_MAX` und `jobShapeProblem`; dieselbe Prüfung für HTTP und `enqueueBatch`; `test:job-input` 18/18 |
| Job-Vertrag (B0) | `lib/domain/contract.mjs` | `statusToExit`, `extractContract`, `validateContract`, `evidenceProblem`, `planProblem`, `normalizeContract`; von Mission, Plan und Orchestrator genutzt; `test:job-contract` 17/17 |
| Nutzereingaben (Inbox) | `lib/inbox.mjs` + `lib/domain/inbox.mjs` | Klasse ist Zustand (`job_inbox.kind`); `dedupe_key` macht Doppelzustellung harmlos; unklare Eingabe wird als `info` persistiert, über `input.unclassified` sichtbar und in `messageJob` (`orchestrator/api.mjs`) als Eskalation mit Owner und nächster Aktion angelegt, ein Fall je Nachricht (`cause` = `input_unclassified:<inboxId>`); Suite `inbox` 14/14 |
| Eskalationen | `lib/escalations.mjs` + `lib/domain/escalation.mjs` | ein offener Fall pro Mission und Ursache; Pflicht: Ursache, Evidenz, Owner, nächste Aktion; belegt im Control-Plane-E2E 13/13 |
| Migration/Backfill | `lib/db/migrate.mjs` | 169 Zeilen, `hasColumn`/`ensureColumn` |
| Verbindung, PRAGMAs | `lib/db/connection.mjs` | 44 Zeilen |
| DB-Fassade (`all/get/run/tx`) | `lib/db.mjs` | 73 Zeilen, 9 Exporte |
| Key-Pool, RPM-Fenster-Zustand | `lib/routing/keystore.mjs` | 12 Exporte, u. a. `memory`, `persist`, `flushRouting` |
| P0-Metriken | `lib/routing/metrics.mjs` | `routingMetrics`, 72 Zeilen |
| Key-Wahl + 429/Cooldown | `lib/router.mjs` | `rpmLimitFor:107`, `providerCapacity:127`, `pickKey:179`, `observe:236` |
| Gewichte (Vektor) | `lib/routing-policy.mjs` | `DEFAULT_WEIGHTS`, `SCOPE_WEIGHTS`, `resolveWeights`, `rankCandidates` |
| Reasoning-Stufe | `lib/reasoning.mjs` | `REASONING_EFFORTS`, `MIN_SAMPLES`, `heuristicEffort`, `chooseReasoningEffort`, `recordReasoningChoice`; Stichprobe nur terminal, Feld nur bei belegter Capability |
| Gewichts-Override aus `meta` | `lib/scoring/weights.mjs` | `weightsFor` einziger Export |
| Modell-Scores (EWMA) | `lib/scoring/ledger.mjs` | `recordModelOutcome`, `loadScores`, `modelScores` |
| Routenwahl | `lib/model-router.mjs` | `chooseRoute`, 192 Zeilen |
| Tool-Schemata | `lib/tools/defs.mjs` | `TOOL_DEFS`, `toolDefsFor` |
| Tool-Ausführung + Pfad-Guards | `lib/tools.mjs` | `execTool`, `assertWritableReal` |
| Hierarchie/Rollen/Status | `lib/domain/hierarchy.mjs` | `HIERARCHY`, `MANAGER_ROLES`, `WRITE_ROLES`, `TERMINAL_STATES` |
| Job-Queue/Enqueue | `lib/job-queue.mjs` | `enqueue`, `enqueueBatch`, `configureJobQueue:24` |
| Job-Zustand (Transition-Guard) | `lib/domain/transitions.mjs` | `transition` ist der einzige Schreiber: CAS auf `(state, state_version)`; terminale Zustände werden nicht wiederbelebt; Suite `transitions` 15/15 |
| Mission-Gate + Stufen | `lib/mission.mjs` + `lib/mission/{stages,gate}.mjs` | `MISSION_STAGES`, `treeState`, `stageGate` |
| Release-Orchestrierung | `lib/release-service.mjs` + `lib/release/{git,store,markers,background,common}.mjs` | 388 + 311/173/98/128/31 Zeilen |
| GitHub-Konnektor | `lib/github/{oauth,api,store,service}.mjs` | OAuth-Code-Tausch, REST-Aufrufe, Verbindungen/Repos, Klone + Worktrees; Token nur in der DB |
| Patch-Engine | `lib/patcher.mjs` + `lib/patcher/*` | `applyBundle` in `patcher/apply.mjs:14`, `verifyBundle` in `:157` |
| LLM-Aufruf | `lib/llm.mjs` | Exporte `chat` und `promptBytesOf` (UTF-8-Promptgröße, eine Quelle für Routing-Entscheidung und Telemetrie); `maxSteps: 0` = ein Completion ohne Werkzeuge. Zeilenzahl hier bewusst nicht gepinnt — sie wandert mit jedem Edit und war zuletzt schon falsch; die übrigen Zeilenzahlen in diesem Dokument sind maschinell geprüft (`docs.sizes`, `docs.orchestrator_size`) |
| Job-Exit-Codes | `lib/job-exit.mjs` | `JOB_EXIT`, `exitForError` — 3/93/94/95/96/97/98/99, siehe 6.1 |
| Trace | `lib/trace.mjs` | `trace:13` |
| Event-Outbox | `lib/events/{emit,dispatcher,handlers}.mjs` | `dedupe_key` + `correlation_id`; `processing` ist eine Lease, Retry über `next_at`; Handler idempotent; `test:events` 24/24 |
| Skill-Telemetrie | `lib/skill-telemetry.mjs` | bewertet terminale Jobs, aggregiert Skill-Qualität und verfolgt bewährte Kombinationen; ändert weder XP-Ledger noch Skill-Bestand |
| Progression (XP) | `lib/progression.mjs` | `progression_ledger` ist append-only, `source_key` macht den Replay-Sync idempotent. Zwei Zahlen mit zwei Rechenwegen: `swarm.totalXp` summiert **alle** Ledger-Zeilen (`:400`), `xp` je Agent summiert nur dessen Zeilen plus die rollenweiten Buchungen ohne `agent_id` (`:382–386`). Mehrere Agenten einer Rolle zählen die gemeinsamen Rollenbuchungen je Spalte mit, die Agentensumme ist also **keine** Partition von `swarm.totalXp`; maßgeblich ist die Ledger-Summe. `test:progression` prüft die API gegen die SQL-Summe des Ledgers |
| UI-Zustand | `factory/ui/app.js` | 416 Zeilen, hält den Zustand; Untermodule sind reine Zeichen-/Formularlogik. Die Runtime-Projektion (`factory/ui/projection.js`) normalisiert die API-Antworten und leitet daraus im Sekundentakt die Ereignis-Diffs ab; die Leistungsstufen (`factory/ui/performance.js`) setzen Sichtbarkeit, Bewegung und Dekor als Merkmale auf `<html>` und die Bühne |

### Runtime-Projektion und Leistungsstufen

Die UI hält keine zweite Wahrheit: `app.js` reicht jede API-Antwort durch
`createRuntimeProjection()` (`factory/ui/projection.js`). Dort wird sie
normalisiert (Listen sind immer Listen) und gegen den vorherigen Stand
diffverglichen — heraus kommen Ereignisse für neue Aufträge, Delegationen,
Statuswechsel, Forum-Beiträge, Belegwechsel, Missionsstufen und Routing-Änderungen,
nach Wichtigkeit sortiert. Nur diese Ereignisse steuern den Dekor-Puls der
Bühne (`studio.pulseDecor`); es gibt keinen Zufalls- oder Zeitfortschritt.

Die Leistungsstufen stehen in `factory/ui/performance.js`: Basisstufe nach
Kernzahl und Gerätespeicher (`full`/`spar`), Abstufung auf `not` bei
anhäufenden Long Tasks, dazu Sichtbarkeit des Tabs und
`prefers-reduced-motion`. Das Profil wird als `data-performance`,
`data-motion` und `data-visibility` auf `<html>` und die Graph-SVG
geschrieben; `theme.css` hält bei `spar` rein dekorative Loops an, bei `not`
alle Bewegungen, und der Paketlauf bleibt aus, solange Effekte aus sind.
Versteckte Tabs pausieren außerdem das Polling (`factory/ui/boot.js`),
nach der Rückkehr wird sofort nachgeladen.

Die Werkbank (Taste 6) ist das sichtbare Prüfpanel dieser Stufen: ein
Overlay über dem Dock, das Stufe, Tab-Sichtbarkeit, Bewegung, Long Tasks,
laufende Animationen, Heap und eine FPS-Probe zeigt. Sie zeichnet die ersten
sechs Zeilen beim Öffnen sofort: Taste 6 meldet sich synchron über
`werkbank:open`; die Bildrate wird nachgereicht, weil die Probe einen
sichtbaren Tab braucht, und nur beim Öffnen oder Sichtbarwerden gemessen —
eine Generation je Probe verhindert, dass ein altes Ergebnis in ein frisch
geöffnetes Panel fällt; `mountPanel` gibt eine Stop-Funktion zurück, damit
ein Remount keinen Tick hinterlässt. `hidden` ist global als `display:none`
festgenagelt — vorher überschrieb `.panel { display:flex }` das Attribut, und
die Werkbank hing als 3-px-Streifen in einer Rasterzeile, die es nicht gab.
Die Teamleiste füllt ihr aufgeklapptes Detail aus dem zuletzt gezeichneten
Status, statt auf den nächsten Poll zu warten.


## 4. Nahtstellen: Hooks statt Rückimporte

Der Orchestrator schiebt sich in seine Untermodule hinein, statt dass diese ihn
importieren — sonst entstünde ein Zyklus:

| Hook | definiert | gesetzt |
|---|---|---|
| `configureJobQueue` | `lib/job-queue.mjs:24` | `lib/orchestrator.mjs:50` |
| `configureManager` | `lib/orchestrator/manager.mjs` (erster von 20 Exporten) | `lib/orchestrator.mjs:85` |
| `configureRoleMode` | `lib/orchestrator/role-mode.mjs` | `lib/orchestrator.mjs:88` |
| `configureApi` | `lib/orchestrator/api.mjs:26` | `lib/orchestrator.mjs:89` |
| `statusFor` | `lib/orchestrator/status.mjs:16` | Wrapper `lib/orchestrator.mjs:1300` |

Diese fünf Aufrufe sind **Ladereihenfolge-abhängig**. Wer sie verschiebt,
verschiebt Verhalten, nicht Struktur.

## 5. Der verbleibende Monolith: `orchestrator.mjs`

1353 Zeilen, aufgeteilt in 6 Blöcke:

| Block | Zeilen | Umfang |
|---|---|---|
| `init()` | 91–184 | Bootstrap: Vertrag, Rollen, Wiederaufnahme |
| `heartbeat()` | 189–214 | Manager-Heartbeat, Missions-/Release-Advance, Reconciler |
| `runJob(job)` | 239–1090 | 852 Zeilen Job-Lebenszyklus |
| `pump()` | 1155–1331 | Worker-Pool, Scheduler-Regeln und Workspace-Locks |
| `status()` | 1336–1338 | Wrapper auf `statusFor(state)` |
| `shutdown()` | 1340–1353 | Prozessteardown: wartet auf laufende Jobs, Trace, `flushRouting`, `closeDb` |

**Warum `runJob` nicht geschnitten ist** (belegt, keine Meinung): der Block
teilt den Modulzustand `state.contractSchema` / `state.roleModes` /
`state.dynamicRoles` (`orchestrator.mjs:54–58`, gesetzt `:94/:100/:101`, gelesen
`:245/:255`) und ruft Modul-Helfer direkt (`trace`, `chooseRoute`,
`releaseRoute`, `fitPromptText`, `recordJobOutcome`, `markManagerIdle`,
`consumeInbox` u. a.), darunter **36 `await trace(…)`** innerhalb von 239–1046. Eine Extraktion bräuchte ein Kontextobjekt mit >15
Feldern **und** würde die Reihenfolge dieser Aufrufe anfassen. Das ist ein
Umbau mit eigener Baseline, kein Refactor.

### Baseline vor dem Prompt-Umbau (gemessen, nicht behauptet)

Der Systemprompt entstand bis PR #26 als `roleText + "\n" + contractReminder(role)`.
Gemessen am 2026-12-06 gegen **alle 28 Rollen** aus `factory/roles/*.txt`
(Modus `normal`, fester Auftragstext `BASELINE-AUFTRAG: pruefe nichts, schreibe nichts.`,
`workspaceRoot=/tmp/ws`):

- Summe der Systemprompt-Bytes: **168922**
- `sha256` über `rolle\0bytes\0sha256(prompt)`: **8799a543704de4e2e388426e1c47017f6b18684963a3687523b5448ac3fe8a95**

Derselbe Hash steht als `BASELINE_SHA256` in `factory/test/prompt-plan.mjs` und
wird bei jedem Lauf geprüft. Ohne gesetztes Budget muss er unverändert bleiben;
ein gesetztes Budget darf ihn ändern, weil dann Auswahl greift.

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

1. **Trace-Reihenfolge.** `lib/trace.mjs:34`; 36 Aufrufe in
   `orchestrator.mjs:239–1090`. Der Trace ist der einzige Zeuge für
   Job-Übergänge — Provenienz- und e2e-Suiten lesen ihn
   (`factory/test/suites.mjs` bindet `e2e.mjs` über den Eintrag
   `{ key: 'e2e', … }` ein). Umsortieren ist eine
   Verhaltensänderung.
2. **Geteilter Orchestrator-Zustand.** `orchestrator.mjs:54–58`. Ein Modul darf
   ihn nur über die Hooks aus Abschnitt 4 sehen, nie per Import.
3. **Status-Payload.** Feldnamen und -reihenfolge sind HTTP-Vertrag — steht als
   Kommentar in `lib/orchestrator/status.mjs:15–17`; gelesen von
   `factory/server/routes/system.mjs:40` und der UI.
4. **Gate-Erwartungen.** `factory/test/suites.mjs` (`EXPECTED` und
   `SELF_EXPECTED`). Diese Zahlen sind die Abnahmeschwelle. Wer sie
   senkt, um grün zu werden, hat nichts repariert. Seit dem 07.12.2026 stehen
   auch die Suiten im Tiefenlauf, die vorher nur über ein npm-Skript erreichbar
   waren (`identities`, `l4Selectors`, `uiIds`, `promptPlan`, `routingPolicy`,
   `routingMatrix`, `routingDb`, `routingLive`, `editApproval`, `exitCodes`,
   `capabilities`, `hierarchy`, `sessions`, `skills`) —
   jede ohne `gate: true`. Die Gate-Summe wächst nur dort, wo es bewusst
   entschieden wurde: `progression` läuft seit dem 07.12.2026 im 60-s-Gate
   (27 Prüfungen; die gemessene Laufzeit steht ausschließlich im Messblock
   `docs/audits/testkette/runner-messung.md` — `estMs` in `suites.mjs` ist
   eine Ordnungsschätzung für die Reihenfolge, kein Messwert), weil der
   Skill-/XP-Pfad sonst
   nur im Tiefenlauf blocken würde. Die Gate-Summe zählt ausschließlich, was
   über `verify.mjs` läuft; `l4-selectors.mjs` und `ui-ids.mjs` startet
   `npm test` zusätzlich als Direktskripte, sie sind in der Summe **nicht**
   enthalten und dürfen nicht als „mehr nicht geprüft" gelesen werden.
   `skills` bleibt Tiefenlauf, weil dort der
   Live-Outjob-Pfad mit echtem Modellaufruf bewusst nicht geprüft wird.
5. **Flache UI-Dateinamen.** `factory/server/static.mjs:53`; jede neue UI-Datei muss dem
   Muster `^[a-z0-9-]+\.js$` folgen.
6. **429-/P2-Doktrin.** `router.mjs:24/40/51/65/80/107/127/179/236`:
   Fenster, `keyFreeAt`, `tpmFreeAt`, `waitFrom`, `rpmLimitFor`,
   `providerCapacity`, `pickKey`, `observe`. `failures === 0` plus
   Fallback-Trace, Modell-Limit, inflight pro Key und RPM-Override sind
   Nutzerentscheidungen — nicht Refactor-Material.
7. **Patch-Bundles sind Zustandsbelege.** `factory/patches/*.json`, geprüft von
   `verifyBundle` (`lib/patcher/apply.mjs:157`, prüft `edit.replace` im heutigen
   Inhalt von `edit.path`). 24 von 28 Vor-Ankern existieren nach der
   Modularisierung nicht mehr; `verify --all` prüft Anwesenheit, nicht
   Replaybarkeit. Details im README-Abschnitt „Atomare Patch-Schnittstelle".
8. **`runJob` bleibt 239–1046.** Siehe Abschnitt 5. Ein Schnitt ist ein eigener
   Auftrag mit eigener Baseline.

### 6.1 Job-Exit-Codes — eine Zahl, eine Bedeutung

Bis PR #35 fiel alles, was nicht Kapazität war, auf **99** zusammen: Route-Erschöpfung, Kontextbudget, jeder unbehandelte Fehler. Eine Zahl mit vier Bedeutungen kann keine Stelle gezielt behandeln. Die Belegung steht in genau einer Datei, `factory/lib/job-exit.mjs`:

| Code | Bedeutung | Erzeuger |
|---|---|---|
| 3 | Kapazität: kein Schlüssel, alle gesperrt | `router.mjs:182` (`no_key`), `:202/:228` (`keys_busy`) |
| 89 | Anfrage falsch (400/404/422) | `llm.mjs` `bad_request` — kein Retry, kein Cooldown |
| 90 | Provider nicht erreichbar | `llm.mjs` `provider_unavailable` (Netz, 5xx, kein JSON) |
| 91 | Schlüssel abgewiesen | `llm.mjs` `key_rejected` (401/403, kein anderer Schlüssel frei) |
| 93 | Kontextbudget gesprengt | `orchestrator.mjs` `context_overflow` |
| 94 | Route erschöpft, kein routbarer Kandidat | `orchestrator.mjs` `no_pool_model` |
| 95 | Contract ungültig | `orchestrator.mjs` `contractError`; gezählt von `job-ledger.mjs:30`, `metrics.mjs:20` |
| 96 | Delegationslimit/Rundenlimit (blocked) | `orchestrator.mjs` Rundenlimit, `orchestrator/heartbeat.mjs:30` |
| 97 | Fehler im Job-Körper | `orchestrator.mjs` `JOB_EXIT.jobError` |
| 98 | vom Nutzer abgebrochen | `orchestrator.mjs`, `orchestrator/api.mjs:119` |
| 99 | unbehandelter Fehler **und** Crash-Recovery beim Daemon-Start | `exitForError()` Default, `orchestrator.mjs` Stale-Update |

**95 ist belegt und wird nicht recycelt**, auch nicht für das Budget: `job-ledger.mjs:30` und `metrics.mjs:20` zählen 95 als Contract-Reject; ein Budget-Overflow auf 95 würde die Reject-Rate verfälschen. Deshalb 93. Neue Codes kommen hinten dazu, bestehende werden nie umgedeutet.

**Nicht mehr offen:** `provider_unavailable`, `key_rejected` und `bad_request` sind gemappt (90/91/89). Vorher fielen alle drei auf **99** und waren im Ledger von einem unbehandelten Crash nicht zu unterscheiden — ein toter Schlüssel sah aus wie ein Absturz. `exitForError` kennt die Codes jetzt, `factory/test/exit-codes.mjs` prüft je einen.

### 6.2 Freigabe-Scopes — erteilbar heisst nicht beliebig

`RELEASE_SCOPES` (`lib/domain/hierarchy.mjs:31`) kennt drei Scopes, jeder an eine Rolle gebunden:

| Scope | Rolle | Wirkung |
|---|---|---|
| `test` | jede Rolle | allgemeine Freigabe, landet im Board-Kontext des Jobs |
| `test-exec` | nur `test-agent` | ohne diesen Scope fuehrt `run_test` nichts aus (`self-repair.mjs`), auch nicht im Sandkasten |
| `edit` | nur `editor` (`WRITE_ROLES`) | Schreibfreigabe des Editor-Jobs; erteilbar per `POST /api/jobs/:id/release {scope:"edit"}` und ueber das Manager-Tool `release_job` |

Erteilt wird ueber `releaseJob` (`orchestrator/api.mjs`): Whitelist aus `RELEASE_SCOPES`, Rollenpruefung pro Scope, `UPDATE jobs SET approvals`, Trace `job.release`. Beim Einreihen filtert `job-queue.mjs` dieselben Scopes — ein Client kann sich Schreib- oder Testfreigabe nicht selbst mitgeben.

**`edit` ist Pflicht, nicht Kuer.** `write_file` und `replace_in_file` verlangen den Scope `edit` im Job-Datensatz; der Guard `schreibfreigabe` (`lib/hooks.mjs`) liest ihn aus `jobs.approvals` ueber `lib/llm/tool-calls.mjs` — ein Modellaufruf kann sich seine Freigabe nicht selbst mitbringen. Rolle (`WRITE_ROLES`) und `workspaceReadOnly` bleiben vorgelagert: `edit` hebt keine der beiden Grenzen auf. Ausgenommen ist allein der IDE-Host (`role: 'host'` mit `hostAdapter: true`), der keinen Job-Kontext hat. Nachweis: `npm run test:edit-required` (12 Pruefungen, Stand 2026-12-07: Exit 0). Die Suite steht seit dem 07.12.2026 in `factory/test/suites.mjs` (`editRequired`, erwartet 13 PASS-Zeilen inklusive Fusszeile) und laeuft damit im Tiefenlauf — nicht im 60-Sekunden-Gate.

### 6.3 Kontext-Recovery vor Exit 93

Exit 93 ist keine Sackgasse mehr. Scheitert ein Prompt am Kontextbudget (`context_overflow`, `orchestrator.mjs`), halbiert `lib/context-recovery.mjs` den Job-Kontext einmal, setzt den Job auf `queued` zurueck und schreibt `context.recovery` mit Vorher-/Nachher-Bytes in den Trace; der naechste Pump-Lauf versucht es erneut. Erst wenn der Kontext unter 1500 Bytes liegt oder die eine Recovery verbraucht ist, endet der Job als `93`. Der Merker lebt im Prozess — nach einem Neustart ist genau ein weiterer Versuch moeglich, mehr nicht, weil die Untergrenze die Halbierung beendet. Nachweis: `npm run test:context-recovery` (9 Pruefungen, Stand 2026-12-07: Exit 0). Die Suite steht seit dem 07.12.2026 als `contextRecovery` in `factory/test/suites.mjs` (erwartet 10 PASS-Zeilen inklusive Fusszeile) und laeuft im Tiefenlauf, nicht im Gate. Der Anker `recovery.pump_wired` prueft die echte Kette statt einer Zeilenform: `planContextRecovery`, den Trace `context.recovery`, `transition(job.id, 'requeue', { context: recovery.context })` (`orchestrator.mjs:1279`) und das darauffolgende `job.state = 'queued'` (`:1255`) — in dieser Reihenfolge, damit der Nachweis nicht still falsch-negativ wird.

### 6.4 Reasoning-Stufe — Capability vor Wunsch

`reasoning_effort` geht nur raus, wenn die Capability `supportsThinking === true`
belegt; sonst bleibt das Feld leer und heisst „unbekannt“, nicht „kein Denken“.
Ein unbekanntes Feld an einem Modell ohne Support ist ein Providerfehler, keine
Qualitätsverbesserung. Der Startwert ist eine Heuristik (`heuristicEffort`),
überstimmt wird sie erst ab drei Jobs derselben Stufe (`MIN_SAMPLES`). Die
Stichprobe besteht ausschliesslich aus **terminalen** Jobs: ein laufender Job hat
die Stufe schon gesetzt, aber noch kein Ergebnis, und würde sonst genau die
Stufe, die er gerade benutzt, mit Qualität 0 belasten. Die tatsächlich gesendete
Stufe steht an `jobs.reasoning_effort` — sie ist der einzige Beleg, den der
Ledger später vergleichen kann. Leer heisst unbekannt, nicht „low“.

Nennt die Capability eine Liste erlaubter Stufen (`reasoningEfforts`), wird die
Wahl auf den nächsten kleineren erlaubten Wert abgebildet: NVIDIA führt für
mehrere Modelle `none|low|high`, ein `medium` wäre dort ein abgelehnter Request
statt einer Verbesserung. Ohne Liste gilt `none|low|high` — mehr Stufen
dokumentieren die Provider nicht, und `medium` wäre bei genau diesen Modellen ein
400. Ein 5xx parkt den Schlüssel nicht (`observe(..., park: false)`): sonst starb
der Job nach einem Request an einem transienten 503, und der Transportzähler
meldete drei „Versuche“ ohne drei Netzanfragen.

Die Capability kommt aus dem Katalog, nicht aus dem Test: `providers/index.json`
deklariert für `nvidia/nemotron-3.5-super-vl-120b-a12b`
`supportsThinking: true` und `reasoningEfforts: [none, low, high]` (Quelle:
NVIDIA-NIM-Referenz); `model-capabilities.mjs` normalisiert beides und reicht es
als `capability` an den Aufruf. Einziger Besitzer der Regel ist `reasoning.mjs`:
entscheidet es keine Stufe, geht kein Feld raus (`llm/request.mjs` sendet nur,
was gesetzt ist). Live geprüft mit echtem Key: der Request trug
`reasoning_effort: "high"` und kam mit HTTP 200 zurück.

Gelesen wird die Verteilung in `report-weights.mjs` (§7): `low/medium/high` und
`ohne Stufe`, gezählt nur über Jobs mit Modellantwort. Ohne diesen Leser wäre die
Spalte ein Tagebuch gewesen — jetzt ist "high wird seltener" belegbar.

Der Registry-Wächter in `factory/test/verify.mjs` hält dagegen, dass Suiten
verschwinden: Gate- und Tiefen-Teile haben einen Sollwert, der nur mit Absicht
sinkt (siehe §7).

### 6.5 Fehlerklassen des Modellaufrufs

Ein Job darf nicht raten müssen, warum kein Modell geantwortet hat. Vier Codes,
vier Ursachen:

| Code | Bedeutung | Behandlung |
|---|---|---|
| `no_key` | kein Schluessel konfiguriert | sofort, kein Warten |
| `key_rejected` | 401/403 fuer einen Schluessel, waehrend kein anderer frei ist | Providertext und Provider/Modell im Fehler; vorher Wechsel auf die naechste Route |
| `bad_request` | 400/404/422: Modellname falsch, Payload abgelehnt | sofortiger Fehler mit Providertext; **kein** Retry, **kein** Cooldown, **keine** Key-Rotation — Wiederholen wiederholt nur den Fehler |

Diese Tabelle ist **eine** Quelle (`factory/lib/llm/status.mjs`): Status → Code,
Aktion (`rotate`/`limit`/`fail`/`retry`), Park-Entscheidung und Exit-Code.
`llm.mjs` liest die Aktion, `job-exit.mjs` das Exit-Mapping (`exitForCode`).
Vorher stand dieselbe Klassifikation an sechs Ausstiegen und noch einmal im
Exit-Pfad; `factory/test/status-table.mjs` prüft die Werte und dass in den
Konsumenten keine Statusliterale zurückkehren.
| `keys_busy` | RPM-Fenster oder Cooldown voll | genau ein Warteversuch, danach Route wechseln |
| `provider_unavailable` | Netz, 5xx, Antwort ohne JSON | Transportfehler, zaehlt nicht als Modellschritt |

Ein 5xx mit Folgeroute wechselt sofort; ohne Folgeroute zaehlt er als
Transportfehler bis zur Transportgrenze (drei), danach
`provider_unavailable (http_5xx)`. Eine Fehlerantwort wird nie als Antwort
weiterverarbeitet, und ein Cooldown nach einem HTTP-Fehler zaehlt weiter als
Transportfehler statt als Limit — sonst stirbt ein toter Provider am
Cooldown-Text. Der Antwortbody wird
genau einmal gelesen — vorher verbrauchte der Fehlerpfad ihn, und der JSON-Parse
meldete „kein JSON“ statt des Providerfehlers.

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

### 6.6 Deployment-Aliase für Schlüssel

Secrets aus den Projektsettings heissen so, wie der Inhaber sie getippt hat:
`Nvidia`, `Agnes`. `keyEnv` führt dagegen die Variablennamen
(`NVIDIA_API_KEY`, `AGNES_API_KEY`, …). `providerKeys()` liest den Alias deshalb
zusätzlich — **nur** aus `process.env`, nie aus `.env` oder dem Overlay: eine
Datei mit dem Namen `Agnes` ist ein Tippfehler und darf nicht stillschweigend
als Schlüssel gelten. Ohne diesen Zweig meldet ein Lauf `no_key`, obwohl ein
Schlüssel hinterlegt ist — die Verwechslung "Key tot" / "Key heisst anders".

Messung 08.12.2026 mit den hinterlegten Secrets: NVIDIA → **200** mit
`reasoning_effort: "high"`; Agnes → **401 `Invalid token`** bei gefundenem
Schlüssel, also `key_rejected` mit Providertext. Der `Agnes`-Wert ist aber kein
toter Schlüssel: gegen OpenRouter validiert er (`GET /api/v1/key` → 200) und
liefert über `chat()` eine Antwort (`nvidia/nemotron-3.5-lightning:free`). Er
gehört zu OpenRouter; der `agnes`-Provider weist ihn zu Recht ab. Abhilfe:
Secret als `OPENROUTER_API_KEY` hinterlegen.

## 8. Nicht belegt

Diese Bereiche sind in diesem Baum **nicht** nachgewiesen und werden hier
ausdrücklich nicht als Fakt geführt:

- **UI-Rendering.** Der Responsive-Test fährt echtes Chromium: Klassik
  (`/klassik`) bei 390, 899, 900 und 1440 px und L4 (`/`) bei 390 und 844 px,
  inklusive Fokus-Layouts. Die L4 wurde zusätzlich im Preview geöffnet (GitHub, Puls,
  Team, echter Board-Brief); ein vollständiger Klick-Durchlauf und ein echter
  Level-Aufstieg fehlen weiterhin. Die DOM-Shims (`modelsUi`, `graph`) bleiben
  separate, schnellere Läufe.
- **Container-Betrieb.** Docker-Fälle laufen nicht: `docker=skip`,
  `empty=skip`, acht Fälle ohne Artefakt.
- **Release gegen GitHub.** `release 0/20` und `releaseApi 0/18` sind
  **ausgefallen**, nicht bestanden: `gh` fehlt. Chromium liegt nicht im Repo —
  es ist nur vorhanden, wo `npm run test:ui:install` gelaufen ist. Auf der
  Messmaschine lief der Responsive-Test deshalb; in einem nackten Checkout
  fällt er als Umgebungslücke aus. Ein bestandener Release-API-Lauf ist
  trotzdem nicht belegt.
- **GitHub-Checks.** Auf dem gemergten Stand existieren keine Check-Runs
  (`total_count = 0`). Ein grüner Haken ist damit nicht belegt.

## 9. Identitäten, Bühne und die L4-UI

Seit dem Identitäts-Schnitt ist die Bühne keine Dekoration: jeder abgeschlossene
Turn schreibt eine Zeile, und der Leitstand zeigt sie.

- **Wahrheit.** SQLite-Tabellen `agent_identities` und `identity_lines`
  (`lib/db/schema.mjs`), Seed `factory/identities.csv` (neun Rollen), Laufzeit-Export
  `factory/data/agent-identities.csv` (gitignored). `lib/identities.mjs` hält
  Ton-Templates, Status-Dialog (`hey <Name> …`), Idle-Satz, Stage-Composer,
  `POOL_CAP = 100`, `compressPool` und `runIdentityOutjob`.
- **Contract.** `normalizeContract` akzeptiert optionales `stageText` (höchstens
  280 Zeichen); `orchestrator.mjs` ruft `recordTurnIdentity` nach `saveAgentStatus`
  bei `complete` und `complete_with_errors`.
- **HTTP.** `GET /api/identities`, `GET /api/identities/:role/pool`,
  `POST /api/identities/compress`, `POST /api/identities/outjob`,
  `POST /api/identities/update`; `identityRead` liegt in `protectedRead`.
- **Vanilla-Leitstand.** `factory/ui/buehne.js` hängt eine Karte an `#p-net`
  (Stage-Text, Status-Zitat, Pool-Zähler), Level-Popups aus `progression.roles`,
  Briefe aus `board.threads`-Kommentaren und `job.delegated`.
- **L4 ist der Standard.** `/` liefert `factory/ui/l4.html`; der klassische
  Leitstand bleibt unter `/klassik` und `/index.html` erreichbar. `l4-boot.js`
  lädt `factory/ui-dist/l4-app.js` (Vite-Build aus `factory/web/*.jsx`, Eingang
  `factory/web/main.jsx`). `BuehnenText.jsx`, `LevelPopup.jsx`, `Letters.jsx` und
  `TeamGrowth.jsx` sind die React-Fassung; `StageIsland.jsx` zeichnet in
  `#bg-layer`/`#graph-layer`/`#fx-layer` über den vorhandenen Renderer.
  `GithubPanel.jsx` mountet den bestehenden Konnektor (`githubSection`,
  `wireGithub`), `l4-performance.js` liefert die echte Qualitäts-/Puls-Messung.
  `store-selectors.js` hält `shallowEqual` und `computeVisibleWindow` aus dem
  Store heraus, damit der L4-Bundle keine zweite Store-Instanz zieht.
  `l4-selectors.js` leitet Briefe und Level-Aufstiege rein ab; `test:l4` prüft sie.
- **B-Übernahme.** `factory/contracts/stage-1..7`, `factory/shared/narrative.mjs`,
  B's `domain.mjs` (Superset), `factory/web/*`, `store.js`, `swarm-health.js`,
  `smart-router-scene.js`, `canvas-edges.js`, `webgl-room.js`. (Nachtrag
  07.12.2026: `canvas-edges.js` ist uebernommen, hat aber heute keinen Importeur —
  siehe "Modularisierung" oben. Die Nennung hier ist Historie, keine Behauptung
  einer Verdrahtung.) Die L4-Varianten
  `l4-projection.js`, `l4-team.js`, `l4-scene.js`, `l4-phases.js` und
  `l4-performance.js` halten B's API aus A's neueren Modulen heraus.
- **Build.** `vite build` (Script `build:ui`), Ausgabe `factory/ui-dist/l4-app.js`
  (531,29 kB, gzip 134,28 kB). Der Build ist kein Browser-Nachweis; die L4-Seite
  wurde im Preview geöffnet, aber nicht vollständig durchgeklickt, und ein echtes
  Level-Popup wurde nicht ausgelöst.

### 6.7 Strukturierter Handoff — Text ist Darstellung, nicht Quelle

Der Manager bekommt Kind-Ergebnisse jetzt als **Envelope** aus der Runtime:
`buildHandoff(parentId, rows, budget)` in `lib/orchestrator/manager.mjs` liefert
`{version, parentId, entries, omitted}`; jeder Eintrag trägt `jobId`, `role`,
`state`, `status`, `exit`, `contractVersion`, `resultRef` (`job:<id>`), `evidence`
und `clipped`. Die Version steht als `HANDOFF_VERSION` im Modul und ist Teil des
Envelopes, nicht des Contracts — Runtime-Envelope und projektspezifischer
Contract bleiben getrennt.

`renderHandoff(bundle)` erzeugt daraus den Prompt-Text; `delegationReport()` ist
nur noch dieser Renderer über `delegationHandoff()`. Der Prompt-Weg verliert
damit keine Information mehr still: was nicht ins Budget passt, steht als
`omitted` im Envelope **und** im Text, der Volltext bleibt über `read_job_result`
am `resultRef` abrufbar. `clipped` markiert das 1600-Zeichen-Fenster.

Vor dem Aufbau der Prompt-Nachricht emittiert `runJob` das Event
`handoff.prepared` (Version, Anzahl Einträge, Anzahl ausgelassener Einträge,
Referenzliste) mit der Mission als Korrelation. Das ist dasselbe
Event-Backbone wie `job.*` und `routing.*` — SSE, Replay und der
UI-Scheduler konsumieren es ohne Sonderweg. Nachweis: `factory/test/mission.mjs`
prüft Envelope-Felder, Kappung, Budget-Auslassung und Renderer (6 Prüfungen).

Offen und bewusst nicht behauptet: Schema-Validierung beliebiger
Projekt-Contracts, ein Capability-Resolver vor `toolDefsFor`, parallele Reads
und eine gestaffelte Zeitmessung pro Stufe. Das steht als WIP in `todo.md`.

### 6.8 Capability-Resolver — Rolle, Phase, Contract

`resolveCapabilities({role, contract})` in `lib/tools/defs.mjs` ist die einzige
Auflösung für Tool-Definitionen **und** für die serverseitige Prüfung. Sie
liefert `{role, phase, capabilities, tools, contractVersion, reason}` mit
sortierten Namen — dieselbe Eingabe ergibt dieselbe Menge (`deterministisch`).

- **Rollen** vergeben `read` (alle), `write` (`WRITE_ROLES`), `test`
  (`test-agent`), `delegate` (`MANAGER_ROLES`, also alle Elternrollen im Baum).
- **Phasen** schneiden nur, sie erweitern nicht: `plan` → lesen/delegieren,
  `work` → lesen/schreiben/testen/delegieren, `review` → lesen/testen/delegieren.
  Die Phase kommt aus `contract.phase` oder aus `contract.status`
  (`planned`/`draft` → plan, `review`/`validated`/`complete` → review, sonst work).
- **Contract-Version** wandert als `contractVersion` durch; die Struktur bleibt
  beim Contract-Pfad. Ein kaputter Contract-String fällt auf `work` zurück, statt
  den Aufruf grundlos zu sperren (`contractOrNull`).

Der Prompt bekommt `toolDefsFor(role, { contract })`, also nur die aufgelöste
Menge; `execTool` prüft **dieselbe** Menge nach den bestehenden Rollen-Guards.
Ein Aufruf außerhalb der Menge endet mit `code: 'capability_denied'`, Trace
`capability.denied` und Event `capability.denied` (Tool, Rolle, Phase,
Contract-Version, Job als Korrelation) — die UI/Telemetrie liest das über den
normalen Event-Bus, kein Sonderweg. Die Auflösung selbst wird beim Modellaufruf
als `capability.resolved` emittiert. Die Rollen-Guards bleiben davor: sie
liefern die spezifischeren Meldungen (`hook_denied`), die Capability-Schicht
ergänzt die Phase.

Nachweis: `factory/test/tool-calls.mjs` (29 PASS-Zeilen) prüft Rollen-Zuschnitt,
Phasen-Gewährung/-Entzug, Determinismus, Contract-Version, die serverseitige
Sperre über einen echten Job-Contract in der DB und das `capability.denied`-Event.

### 6.9 Stufen-Zeitmessung — sieben Stufen, ein Event

`emitStage(stage, ms, context)` in `lib/events/emit.mjs` schreibt
`stage.timing` über `emitEvent` — dieselbe `events`-Tabelle, dieselbe
Korrelation (`sessionId`/`jobId`), derselbe SSE-/Replay-Pfad wie `job.*`.
Kein zweites Messsystem, keine separate Pipeline.

| Stufe | Ort |
|---|---|
| `queue_wait` | `pump()` vor dem Claim: Zeit seit `queued_at`/`created_at` |
| `prompt_build` | `runJob` um `routeUserPrompt`/`fitPromptText` (mit Bytes) |
| `provider_call` | `runJob` um `chat()` (Provider, Modell) |
| `tool` | `runToolCalls` je Aufruf (Werkzeug, ok) |
| `handoff` | `runJob` um `delegationHandoff` (Einträge, ausgelassene, Version) |
| `contract_resolve` | `runJob` um `normalizeContract` (Felder, Contract-Version) |
| `validation` | `runJob` um `validateContract` (ok, Problem) |

Reproduzierbar: `npm run benchmark:stages -- --db <pfad>` fährt einen echten
Job (Rolle `team-lead`, Status `queued`) durch `pump()`/`runJob`, mit einem
`fetch`-Stub in der Antwortform des Providers — `chat()` bleibt der einzige
Aufrufpunkt. Der Lauf erzeugt einen Werkzeugaufruf, einen Handoff-Envelope und
einen Contract; danach druckt das Skript alle sieben Stufen (Events, avg/max),
die Job-/Session-Korrelation und die Prompt-Tabelle. `--db` behält die DB,
damit `npm run benchmark:prompt -- --events <db>` dieselben Events erneut liest.
Voraussetzung: Node ≥ 20, keine Keys, kein Netz; der Router bekommt eine
`provider_models`-Zeile (`pool=1`) und `syncCapabilityRegistry()`, sonst gibt es
korrekt kein routbares Pool-Modell.

Gemessener Lauf 2026-12-08 (`--db /tmp/s5.db`, 1 Job, 2 Provider-Aufrufe):
Job **`state=complete`, exit 0** — der Stub liefert einen contract-konformen
Board-Envelope, die Validierung bleibt unangetastet. Alle sieben Stufen haben
Events: `queue_wait` 1/81 ms, `contract_resolve` 1/0,10 ms, `prompt_build`
1/0,19 ms, `provider_call` 1/58,50 ms, `tool` 1/2,30 ms, `handoff` 1/0,31 ms,
`validation` 1/0,47 ms — 7 Events, 7 davon mit Job **und** Session.
Gesamtdauer Submit bis Terminal: 373 ms bei 142,87 ms Summe der Stufen;
Provider-Verbrauch in diesem Lauf: 3445 Prompt- und 80 Completion-Tokens,
gezählt aus den echten Request-Bodies am `chat()`-Aufrufpunkt.

Abruf: Das Skript ruft `trace.stream(res, {since})` auf — dieselbe Funktion,
die die SSE-Route `/api/events` und damit das UI nutzt — und parst die
SSE-Frames. Ergebnis im selben Lauf: 23 Frames gelesen, **7 `stage.timing` für
`stage-parent`**; die gedruckte Tabelle beruht auf diesen SSE-Events, nicht auf
einer SQL-Abfrage. `res` ist der minimale Response-Ersatz (`writeHead`/`write`/
`on('close')`), kein zweiter Event-Pfad.

Prompt-Tabelle (N=500, Median aus 7 Staffeln, Rolle `editor`): 3024 Bytes /
0,007 ms je Aufbau (6 Tools) gegen 2130 Bytes / 0,005 ms (4 Tools) — 29,6 %
weniger Prompt, 31,7 % weniger Aufbauzeit. Die Zeitangabe schwankt zwischen
Läufen (CPU-Rauschen auf µs-Ebene); die Byte-Zahl ist die stabile Größe.

### Reallaeufe mit Provider: fünf je Variante

Auftrag (identisch in beiden Varianten, Definition in
`factory/benchmark-live.mjs`): Rolle `team-lead`, Modell
`nvidia/nemotron-3.5-lightning-30b-a3b`, ein bereits fertiger Kind-Job
(`editor`) als Fixture in derselben DB, Task: Kind-Ergebnis per
`read_job_result` lesen und den Contract liefern, nicht delegieren. Der
Kind-Job ist Fixture, keine Modellleistung; gemessen wird der Manager-Lauf.
Limits: 1 Worker, RPM 40, Contract-Retries 1, Delegationsrunden 3 (unbenutzt).
Kommando: `npm run benchmark:live -- --port <port> --run <id>`, Altstand mit
`--root <worktree 3aa68d5>`.

Ursache des frueheren Exit 96: Die Runtime verlangt von einem Manager
mindestens einen Kind-Job (`orchestrator.mjs`, Contract-Pruefung); das Modell
rief die fuer `team-lead` erlaubten `dispatch_job`/`dispatch_jobs` wiederholt
auf, die Kind-Baeume waren nach drei Runden nicht terminal, das
Delegationslimit griff. Das waren keine unautorisierten Aufrufe — die
Werkzeuge sind fuer die Rolle freigegeben; die Runtime hat den Lauf korrekt
mit `blocked`/96 beendet. Der begrenzte Auftrag mit fertigem Kind entfernt die
Delegationsnotwendigkeit, ohne Validierung oder Rechte zu aendern.

| Lauf neu | ms | Tokens | Stage-Events | korreliert | SSE-Stages | `job.end` |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| n2 | 55634 | 44210 | 16 | 16/16 | 16 | ja |
| n3 | 39466 | 34405 | 12 | 12/12 | 12 | ja |
| n4 | 114081 | 53252 | 16 | 16/16 | 16 | ja |
| n5 | 49708 | 35041 | 12 | 12/12 | 12 | ja |
| n6 | 58249 | 35768 | 12 | 12/12 | 12 | ja |

| Lauf Basis `3aa68d5` | ms | Tokens |
| --- | ---: | ---: |
| b1 | 77106 | 70083 |
| b2 | 8250 | 9357 |
| b3 | 42142 | 34240 |
| b4 | 50410 | 44434 |
| b5 | 52399 | 37020 |

Median neu: **55634 ms** (min 39466, max 114081), **35768 Tokens** (min
34405, max 53252). Median Basis: **50410 ms** (min 8250, max 77106), **37020
Tokens** (min 9357, max 70083). Alle fünf neuen Laeufe endeten `complete` mit
Exit 0; jeder hatte alle sieben Stufen (Queue, Contract, Prompt, Provider,
Tool, Handoff, Validierung), alle Stage-Events waren job- und
session-korreliert, und der SSE-Replay ueber `/api/events` enthielt `job.end`
sowie dieselben Stage-Events. Die Basis hat keine Stage-Instrumentierung.

Die Mediane zeigen **keine belegte Verbesserung**: Gesamtdauer +10,4 % (neu
langsamer), Tokens -3,4 %, beide Verteilungen ueberlappen vollstaendig
(Ausreisser: b2 mit 8,3 s, n4 mit 114,1 s). Bei n=5 und dieser Streuung ist
weder die Zeit- noch die Token-Differenz belastbar; die Zahlen stehen hier
als Messung, nicht als Versprechen.

Prüfung: `factory/test/stage-runtime.mjs` fährt den Benchmark als Kindprozess
und prüft Job-Status `complete`/exit 0, alle sieben Stufen mit Events > 0,
den SSE/Replay-Abruf (`7 stage.timing` für die Job-ID) und die Prompt-Tabelle.
`factory/test/tool-calls.mjs` prüft zusätzlich die Emission der Werkzeug-Stufe
und die Job-/Session-Korrelation am echten `execTool`-Pfad.
