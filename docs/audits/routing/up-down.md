# Richtungsaudit UP→DOWN gegen DOWN→UP

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Jede Angabe `Datei:Zeile` meint den Baum des Commits vom
> 2026-12-07, nicht HEAD. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Datum 2026-12-06, Branch `feat/s1-single-router`. Zwei Agenten pro Sequenz, Agent B
(Evil Twin) nach jeder Sequenz gegen Agent A. Read-only, keine Änderungen während der
Analyse. Die zwei danach beauftragten Reparaturen sind unten als erledigt markiert.

> **Branch-Protokoll, keine Ist-Quelle für `main`.** Dieser Audit entstand auf
> `feat/s1-single-router`. Die Modularisierung (#18–#20) hat die Dateien seither
> geteilt; die Zeilenanker gelten für den damaligen Branch, nicht für den heutigen
> Baum. Aktuelle Längen (am 2026-12-07 auf `main` neu gemessen): `mission.mjs` **200**
> Zeilen, `orchestrator.mjs` **1305**, `domain/contract.mjs` **319**,
> `release-service.mjs` **388**. Damit sind alle Anker oberhalb dieser Grenzen
> **[historisch]** und nicht mehr prüfbar.
>
> Register der toten bzw. falschen Anker:
> `mission.mjs:476` [historisch], `mission.mjs:492–505` [historisch — `stageGate`
> liegt heute in `mission/gate.mjs`], `mission.mjs:590–607` [historisch],
> `mission.mjs:625–636` [historisch], `orchestrator.mjs:1038` [historisch],
> `orchestrator.mjs:1143` [historisch], `orchestrator.mjs:1541–1566` [historisch],
> `domain/contract.mjs:101` [falscher Anker — die Zeile ist ein Kommentar;
> `evidenceProblem()` ist eine Funktion, keine Zeilennummer].
> Die Befunde bleiben gültig, ihre Zeilennummern nicht. Wer heute prüft, liest
> `mission/gate.mjs`, `mission/markers.mjs` und `orchestrator/api.mjs`.

## 0. Vorbedingung: der Plan existiert nicht als Achse

Behauptet war ein DOWN→UP-Plan, dessen Reihenfolge man umkehren kann. Belegt ist:
es gibt kein Dokument mit einer Planrichtung (`grep` über alle `*.md`/`*.txt`: 0
Treffer für down-to-up/bottom-up/top-down), kein `docs/plans/`. Die einzige
Reihenfolge-Aussage ist `docs/audits/routing/S1.md:3` — „S1 → S2 → S3 → S4", also eine
Feature-Nummerierung derselben Schicht, keine Stapelrichtung. Konsequenz: „Scopes
umkehren" erzeugt bei diesem Plan eine andere **Bearbeitungsfolge**, keine andere
**Analyserichtung**. Für den Vergleich wurde die vertikale Achse deshalb explizit
definiert: Vision/Doku → Gate/Contract → Mission/Orchestrator → Router/Scores →
Provider/Keys → Server/API → UI/Pool → Deploy/Observability. UP→DOWN heißt: von jeder
Ebene aus fragen, ob sie **ihren Vertrag** erfüllt, nicht ob der Baustein funktioniert.

## 1. Gemeinsame Fakten (in beiden Richtungen belegt)

- Das Gate ist der einzige Übergang zwischen Stufen; `blocked` ist terminal bis zu
  einem expliziten Eingriff (`mission.mjs:476` setzt es an 7 Stellen, `:518–556` löst
  `resumeMission`, `:242–289` löst `updateMissionScope`).
- Die Rangfolge ist deterministisch: `sort((a,b) => b.score - a.score || providerId)`
  (`routing-policy.mjs:203`), kein `Math.random` in Router/Policy/Executor,
  `exploration` ist ein fester Bonus. Keine totale Ordnung: Modellgleichstand fällt
  auf Pool-Reihenfolge zurück.
- Genau ein Score pro Job: `recordJobOutcome` schreibt den **absoluten** Aggregatstand
  aus `jobs` (UPSERT, `model-router.mjs:347–389`), Retries sind neue Jobs
  (`replaces_job_id`). Idempotent, `rebuildModelScores` erzeugt denselben Wert.
- Contract-Advance ist konsistent: Queue dedupliziert per `provider:model`
  (`orchestrator.mjs:774–791`), Advance filtert alle Einträge der Route (`:1065–1090`),
  Stub-Zähler 1:1 (`docs/evidence/S4/contract-advance.log`).
- Pool-Pflege in der UI ist vertragskonform: `weight 0` pausiert doppelt abgesichert
  (`model-catalog.mjs:172–173` und `providers.mjs:21–23`), leeres Feld revertiert mit
  Toast statt still auf 0 (`ui/config.js:115–118`), keylose Provider sind als
  „lokal, kein Key noetig · Erreichbarkeit ungeprueft" beschriftet (`:175`).
- Auth existiert nicht: kein Token, kein Cookie (`grep` in `server.mjs`: 0 Treffer).
  Einziger Schutz ist `requireSameOrigin`, das bei fehlendem `Origin`-Header sofort
  zurückkehrt (`server.mjs:90`), global vor dem Routing (`:149`).

## 2. Widersprüche

| Behauptung | Gegenbeleg | Auflösung |
| --- | --- | --- |
| „Aus `blocked` führt genau ein Weg: resume" | `updateMissionScope` ist aus `blocked` erlaubt (`mission.mjs:249`), bricht den Stufenjob ab (`:279`), setzt Revision+1 und startet neu (`:283`), getestet (`idle-channel.mjs:254`) | **widerlegt.** Zwei Auswege, einer davon ohne eigenen Namen im Doku-Text. |
| „Rote Suiten sind vorbestehend und unabhängig" | Beide scheitern an `kein routbares Pool-Modell` (`orchestrator.mjs:763`), weil die Tests seit S1 nur `FACTORY_MODEL` setzen und keinen Pool-Eintrag (`session-api.mjs:134`, `delegation-loop.mjs:441`); `e2e` seedet (`e2e.mjs:340–345`) | **vorbestehend ja, unabhängig nein.** Fixture-Loch nach S1. |
| „5 schreibende Endpunkte ohne Test" | 4 von 5 sind getestet (`e2e.mjs:595,730–800`, `model-pool.mjs:401–469`, `patch-api.mjs:120–145`) | **widerlegt** bis auf `/api/board/:id/close` (0 Treffer). |
| „Synthetische Graph-Knoten werden als aktiv gezeichnet" | `agent.state` wird nicht gerendert; die Klasse `active` kommt aus `runningHere || finishedAt < 4 s` (`ui/graph.js:172–174`) | **teilweise:** Datenfeld `state:'active'` ist hart gesetzt, die Darstellung lügt nicht. |
| „`keys===0` filtert den Primärprovider nicht, Job endet Exit 3" | `keyCount` liefert für keylose Provider 1 (synthetischer Slot), Filter trifft nur leere Key-Sets (`model-router.mjs:163–172`) | **widerlegt**; der Exit-3-Teil ohnehin, siehe 3. |
| „`stageGate` = 459–467" | real `:459–469` (`return null` `:468`), Drift in allen fünf Stage-Contracts; Stufe 1 (`plan`) hat gar keinen Contract, ist aber ein echter Job (`mission.mjs:402`) | **teilweise:** halber Fix aus `3232a2d`, plus Abdeckungslücke. |
| „`llm.mjs` eskaliert nach derselben Regel" (`weighting.mjs:179`) | `llm.mjs` importiert `ESCALATION` nicht, schaltet bei `status >= 500` immer weiter (`:264`) | **Doku lügt.** |

## 3. Neu durch UP→DOWN (Vertragsfrage von oben)

1. **Zwei Referenzfehler in Produktionspfaden, beide aus dem S4-Refactor.**
   `attemptOutcomes` (`orchestrator.mjs:1038`) und `recordScores` (`:1143`) waren
   repo-weit undefiniert (1 bzw. 2 Treffer, keine Deklaration). Folge: der `catch` um
   `chat()` ersetzte die Fehlerbehandlung durch `ReferenceError`, `routing.retry_abort`
   wurde nie geschrieben, erschöpfte Ketten endeten mit Exit 99 und der Meldung
   `attemptOutcomes is not defined` statt Exit 3 mit „keine Schlüssel konfiguriert";
   jeder Manager-Turn mit Kindern schrieb `routing.score_error: recordScores is not
   defined`. **Behoben** (Commit mit `test:exhausted`, 8/8).
2. **Eine Mission kann ohne `blocked` für immer stehen.** Stirbt der Prozess zwischen
   Stufen-INSERT (`mission.mjs:388–400`) und `enqueueStage` (`:315` setzt `starting`),
   bleibt die Stufe `pending` ohne `job_id`; der Advance-Loop steigt mit
   `} else continue` aus (`:631`), `reportStall` steigt bei fehlendem `started_at`
   sofort aus (`:493`). Kein Block, kein Trace, keine Notiz — unsichtbar.
3. **Lock über blockierender git-I/O — korrigiert.** (Erstfassung behauptete Netz-I/O in
   `enqueueStage`; das ist in der Härtung widerlegt, siehe Abschnitt 8.) `advanceMissions`
   hält `missionLock` über den ganzen Loop (`:557`) und ruft beim Übergang in die
   `push`-Stufe `prepareMissionRelease` (`:661–667`); das ruft `snapshot()` mit sechs bis
   zehn `spawnSync('git', …)` auf (`release-service.mjs:162–191`), im `autonomous`-Modus
   zusätzlich `runGitPush` (`:539–544`). `spawnSync` blockiert den **Event-Loop** — auch den
   HTTP-Server — bis zu mehrere 30-s-Timeouts pro Mission.
4. **Gate-Asymmetrie und Evidenz als Längencheck — gehärtet (Batch P1).** Vorher:
   Wurzel verlangte Evidenz, Baum nicht; `evidence: ['x']` passierte jedes Gate;
   `complete_with_warnings` war bei Kindern erlaubt. Jetzt: `evidenceProblem()`
   (`domain/contract.mjs:101`) verlangt `datei`/`datei:zeile`, verbietet absolute Pfade
   und `../`-Ausbrüche und prüft die Existenz im Arbeitsbaum; `stageGate`
   (`mission.mjs:492–505`) und `treeState` (`:426`) nutzen dieselbe Regel für Wurzel
   **und** Kinder; Warnungen schlagen ab `harden`/`final-gate` nach oben durch
   (`WARNING_STRICT_STAGES`). `scope`/`acceptance` gelten für alle Rollen, **die
   delegieren** — Blätter nicht, weil `factory/contracts/output.json:requiredByRole` sie
   dort nicht fordert und `mission.child_role_gate` das ausdrücklich festschreibt.
   Belegt durch `contract-gate` **20/20**.
5. **`cancel` ist ein von außen setzbarer Endzustand, der Missionen blockiert, aber
   nie gescort wird.** `cancelJob` setzt `cancelled/98` (`orchestrator.mjs:1541–1566`),
   `mission.mjs:423` zählt das als `failedRows` → Mission `blocked`. `recordJobOutcome`
   hat nur zwei Aufrufstellen (`:1225`, `:1351`), `cancelJob` ist keine davon.
6. **Provenienz — behoben (Batch P1).** `routing.fallback` trägt den Grund vom Aufrufer
   (`routeReason`, `no_key` nur als Default); der Ein-Route-Fall schreibt
   `routing.contract_retry` mit `wechsel:false` und Grund statt gar nichts.
   Belegt: `route-provenance` **8/8**.
7. **`contractValidity` — Nenner korrigiert (Batch P1).** Jetzt `1 - rejected/contractsSeen`
   mit `0.5` bei null angekommenen Contracts; `contractRejectRate` bleibt
   `rejected/attempts` und wird aus den Zählern gelesen, nicht zurückgerechnet. Ein Modell
   ohne jeden Contract liegt damit bei 0.5 (neutral) und wird über
   `reliability`/`availability` bestraft. `cancelled` zählt nicht als Modellurteil.
   Belegt: `cancel-ledger` **8/8**, `job-ledger` **9/9**.
8. **Kennzahlen: Pipeline gebaut, Anzeige fehlt (Batch P1, teilweise).** `session.digest`
   wird jetzt je Job geschrieben (`orchestrator.mjs:900`, je Versuch), der Report rechnet
   `contextLossRate` daraus (0.4 bei 4/10 gedroppten Notizen, `n/a` ohne Events),
   `escalationLevel` hat Verbraucher, `weightCoverage` ist nicht mehr stale. **Offen:**
   keine der drei Zahlen in der UI (`grep` in `factory/ui`: 0 Treffer), `/api/routing`
   liefert nur `{provider, keys}` (`router.mjs:153–174`).

## 4. Neu durch DOWN→UP (Bausteinfrage von unten)

- 28 rote Prüfungen (9 `session-api`, 19 `delegation-loop`) plus alle 8 `DOCKER_CASES`
  (`verify.mjs:30–39`) haben **eine** Ursache: fehlender Pool-Eintrag. Der Docker-E2E
  setzt `FACTORY_MODEL: docker-stub-model`, seeded aber nie (`docker-user-e2e.mjs:889–925`),
  und frische DBs seeden nicht (`db.mjs:418–419`). Es gibt kein Docker-Log in
  `docs/evidence` — der Lauf ist nie belegt grün gewesen.
- `recordModelOutcome` (EWMA) lebt als zweite Schreibwahrheit weiter, wird nur von drei
  Tests benutzt (`routing-db.mjs:23`, `routing-fallback.mjs:74–76`, `rotation.mjs:41`)
  und wäre nach einem Rebuild weg.
- `weightCoverage` nennt `routing.pool` auf `partial` mit „Historie fehlte bis jetzt"
  (`weighting.mjs:208`), obwohl `weight_history` geschrieben (`model-catalog.mjs:208`)
  und gelesen wird (`report-weights.mjs:49`).

## 5. Aufgelöste Konflikte

- **Rote Suiten:** Fixture, nicht Routing, nicht API, nicht Timing (0 Timing-Fehler in
  der Klassifikation). Nach dem Seed: `session-api` **32/32**.
- **`delegation_loop`-Rest:** `37/1`. Der letzte Fehlschlag
  (`loop.restart_state_before_kill`) ist eine **Timing-Annahme** — er erwartet
  `RESTART-B` als `queued`, der echte Router hat den Job längst `complete`.
  Keine Assertion gelockert.
- **`loop.delegation_limit_agent_blocked`** war grün aus dem falschen Grund: die
  Zusammenfassung enthielt `attemptOutcomes is not defined`. Nach dem Fix muss die
  Prüfung „Delegationslimit" assertieren, nicht nur `failed`.
- **`blocked`-Exklusivität:** verworfen, zwei Auswege sind belegt und getestet.
- **Graph-Knoten:** Datenfeld ehrlich machen (`declared` statt `active`), Darstellung
  ist korrekt.

## 6. Verbleibende Unsicherheiten

1. **Docker:** Ursachenkette geschlossen, Ausführung hier unmöglich (kein Docker). 8
   Fälle bleiben unbelegt; ein Seed ist **VERMUTUNG** mit Belegkette.
2. **Mission-Hängepfad:** Fenster ist millisekundengroß (SIGKILL/OOM), nicht simuliert.
   Erreichbarkeit ist strukturell belegt, Eintritt nicht ausgeführt.
3. **Lock-Risiko:** hängt an der Endlichkeit des LLM-Timeouts; dass `enqueue` unbegrenzt
   hängt, ist **VERMUTUNG**.
4. **`restart_state_before_kill`:** ob die Prüfung deterministisch gemacht werden kann
   (Stub verzögern, bis der Snapshot steht), ohne sie abzuschwächen, ist offen.
5. **UI-Beschriftung** deklarierter Rollen: Designentscheidung, kein Defekt.

## 7. Konsolidierter Plan (robusteste Reihenfolge)

Robust ist **UP→DOWN für Verträge, DOWN→UP für Beweise**: erst die Ebenenfrage („erfüllt
diese Schicht ihren Vertrag?"), dann der Bausteintest. Umgekehrt hat S1→S4 vier
Bausteine grün gemacht und dabei zwei Referenzfehler und ein Gate-Loch übersehen, weil
kein Bausteintest die Vertragsfrage stellt. Die Reihenfolge unten folgt daraus.

1. **P0 — erledigt:** `attemptOutcomes`/`recordScores` reparieren, `test:exhausted` (8/8),
   `e2e` 80/80.
2. **P0 — erledigt:** Pool-Seed in `session-api`/`delegation-loop`; 32/32 bzw. 37/1.
3. **P0 — erledigt:** `loop.restart_state_before_kill` deterministisch (drei Blocker;
   Root gibt seinen Worker beim Warten frei), Erwartung unverändert.
4. **P0 — erledigt:** `loop.delegation_limit_agent_blocked` prüft `blocked` **und**
   `/Delegationslimit/`; Ursache des 99ers war der RPM-Deckel, nicht die Delegation.
5. **P0 — erledigt (Hängepfad), offen (Lock):** `pending` ohne `job_id` blockt mit
   `stage_without_job` + Trace. Der Lock-Umbau entfällt: `enqueueStage` macht keine
   Netz-I/O (Abschnitt 8). Stattdessen neu: `prepareMissionRelease`/`spawnSync` aus dem
   Lock holen.
6. **P1 — offen:** Gate härten: Evidenz muss als `datei:zeile` auflösbar sein;
   `complete_with_warnings` transitiv sperren; `scope`/`acceptance` für alle Rollen.
7. **P1 — offen:** `stage-1`-Contract anlegen; `459–467` → `459–469` in allen fünf
   Contracts und Evidence-Blöcken.
8. **P1 — offen:** `cancel` in das Ledger schreiben (oder explizit ausschließen und im
   Trace begründen).
9. **P1 — offen:** Trace-Provenienz: Contract-Advance darf nicht als `no_key` im
   Fallback erscheinen; Ein-Route-Retry braucht einen Trace.
10. **P1 — offen:** `contractValidity` umbenennen oder Versuche ohne Contract als Reject
    zählen.
11. **P2 — offen:** Kennzahlen sichtbar/aktiv machen: `session.digest`-Trace,
    Eskalation im Heartbeat, Anzeige im Routing-Panel, stale `weightCoverage`-Zeile.
12. **P2 — offen:** Auth für mutierende Routen (Token oder Origin-Pflicht ohne Ausstieg),
    Test für `/api/board/:id/close`.
13. **P2 — offen:** Doku: `weighting.mjs:179` korrigieren, Zeilennummern nachziehen.

## Audit (10 Kategorien, 0.00–10.0)

| # | Kategorie | Note | Begründung |
| --- | --- | --- | --- |
| 1 | Vision-Treue (P0-Zahlen-Doktrin) | 7.80 | Alle drei Kennzahlen in `/api/routing` und in der UI, ehrlich `n/a`; Durchsetzung bleibt freiwillig (kein Gate auf Eskalation). |
| 2 | Vertrag/Gate-Korrektheit | 8.70 | Evidenz auflösbar (Form + Existenz), Warnungen transitiv, Kinder und Wurzel gleich streng; Blätter bewusst ohne scope-Pflicht. |
| 3 | Lebenszyklus/Zustandssicherheit | 8.80 | Hängepfad geschlossen, Release atomar, `cancel` gescort, `blockMission` und `completeMission` mit CAS (Skip-Trace statt Überschreiben); offen: ms-genaue Zeitstempel. |
| 4 | Routing/Scores | 8.70 | Deterministisch, idempotent, Advance konsistent, `contractValidity` mit echtem Nenner, API-Rate nur über terminale Jobs. |
| 5 | Provider/Keys/Kapazität | 8.70 | Wartezeit aus dem gleitenden 60-s-Fenster, Deckel 60 s, kein Busy-Loop, Fenster-Override nur im Testmodus (Warnung + 60 s sonst); Kapazität bleibt weicher Bonus. |
| 6 | Testwahrheit | 8.50 | +18 Checks in P4 (Marker-CAS 13, Job-Input 15, RPM 12); Docker-Fälle seeded, aber **nie gelaufen**. |
| 7 | Beobachtbarkeit/Provenienz | 8.60 | Kennzahlen mit Level/Samples in API und UI, `session.digest` je Job, `release.conflict` im Trace, Budget-Abbruch mit Grund. |
| 8 | API/Auth/Validierung | 8.70 | `POST /api/jobs` prüft Task-Länge, Rolle (mit `feld`), Session-Existenz, `context`-Form; Token fail-closed, Wildcard-Origins 403; offen: interne `enqueue`-Aufrufer umgehen die Caps. |
| 9 | UI/Pool-Bedienung | 8.60 | Pool-Pflege vollständig, Kennzahlen mit `n/a` im Panel, deklarierte Rollen statt Pseudo-Agenten; **nicht im Browser gesehen**. |
| 10 | Doku-Wahrheit/Drift | 8.30 | Auth, Release-Budget, Metrik-Cache, RPM-Guard dokumentiert; Phantom-Funktionen im Audit korrigiert statt stehen gelassen. |

**Gesamt: 8.54 / 10.00** (nach Batch P4, Abschnitt 12). Merge-Schwelle 8.0 **erreicht** — eine Bedingung bleibt (Docker-Lauf), siehe Abschnitt 12. Das vorherige
S4-Audit (8.58) war zu großzügig in „Fehlerpfade": kein Test ließ `chat()` werfen,
deshalb blieben zwei Referenzfehler unsichtbar. Die zwei P0-Reparaturen heben die Note
nicht über die Schwelle, weil Auftrag 3–5 offen sind.

### Abnahmeaufträge

- **A (P0, blockierend):** `restart_state_before_kill` deterministisch, ohne
  Assertion-Änderung; `delegation_limit_agent_blocked` prüft den Grund. Danach
  `delegation-loop` 38/38 und `verify.mjs` auf 38 ziehen.
- **B (P0, blockierend):** Mission-Hängepfad + Lock: `pending` ohne `job_id` → `blocked`
  mit `grund:'stage_without_job'` und Trace; `enqueueStage` außerhalb des Locks. Test:
  Mission mit künstlich fehlendem `job_id` blockt im nächsten Advance.
- **C (P1):** Gate-Härtung (Evidenz auflösbar, Warnungen transitiv, alle Rollen) mit
  Test, der `evidence:['x']` ablehnt.
- **D (P1):** `stage-1`-Contract + Zeilen 459–469; `cancel` im Ledger; Trace-Provenienz.
- **E (P2):** Kennzahlen-Anzeige + `session.digest`; Auth-Pflicht; Doku-Drift.

Merge erst nach A+B+C, dann ist die Schwelle mit 8.2+ realistisch.

## 8. Härtungsbatch P0 — was der Twin umgeworfen hat

- **Widerlegt:** „`enqueueStage` macht Netz-I/O unter `missionLock`". `enqueueBatch`
  awaitet nur `ensureKnownRoles` (Rollenverzeichnis + DB) und `tx`-INSERTs; `pump()` läuft
  ohne `await` (`orchestrator.mjs:1448`), die Modellaufrufe starten danach
  (`:1312`). `trace()` ist `async`, schreibt aber synchron per better-sqlite3
  (`trace.mjs:13–25`). `PRAGMA busy_timeout = 5000` ist gesetzt (`db.mjs:40`), der Lock
  kann also nicht an einem DB-Schreiber beliebig hängen.
- **Stattdessen belegt (schlimmer):** `prepareMissionRelease` läuft im Heartbeat unter dem
  Lock und macht dort `spawnSync('git', …)` für `snapshot()` (`release-service.mjs:162–191`),
  im `autonomous`-Modus plus `runGitPush` (`:539–544`). `spawnSync` blockiert den
  **Event-Loop**, nicht nur Missionen: HTTP, UI und Heartbeat stehen still, bis zu
  mehrere 30-s-Timeouts pro Mission. Neues Ticket, nicht der alte Befund.
- **Hängepfad:** `mission.mjs:625–636` blockt `pending`-Stufen ohne `job_id` mit
  `stage_without_job` und Trace. `mission-orphan-stage` **7/7**; mit zurückgerolltem
  Patch 4 Prüfungen rot — der Test trägt.
- **Delegation:** `FACTORY_RPM_LIMIT=1000` im Test (Suite misst Delegation, nicht den
  Limiter), drei Blocker statt zwei, neuer Check `loop.restart_blockers_released`:
  **39/39**, `e2e` 80/80.
- **Neues Risiko aus dieser Runde:** eine legitime Welle >100 Aufrufe/Minute stirbt nach
  einem 5-s-Warteversuch mit Exit 3, obwohl das RPM-Fenster 60 s lang ist. Offen.

Laufende Zahlen nach dem Batch: `delegation-loop` 39/39, `session-api` 32/32,
`mission-orphan-stage` 7/7, `routing-exhausted` 8/8, `contract-advance` 8/8, `e2e` 80/80.

## 9. Batch P1 (Gate, Zustand, Provenienz, Observability)

**Scope-Disziplin:** drei parallele Agenten, disjunkte Dateien; ein vierter nur für die
Verdrahtung (`package.json`, `verify.mjs`, `orchestrator.mjs`-Digest, Testzähler). Kein
Doppel-Schreibrecht, kein Konflikt.

- **Gate:** `evidenceProblem()` in `domain/contract.mjs:101`, `stageGate` auf
  `mission.mjs:492–505`, `treeState` `:426` mit derselben Regel, Warnungssperre über
  `WARNING_STRICT_STAGES`. Blätter behalten ihre Rollenfreiheit, weil
  `output.json:requiredByRole` sie nicht fordert — der Agent hat das gegen die
  Schema-Quelle begründet, statt meine Vorgabe blind umzusetzen.
- **Contracts:** `stage-1-plan.contract.md` neu, fünf bestehende auf 481–493 und
  `"line": 492` gezogen.
- **Zustand:** `cancelJob` schreibt Ledger-Zeile und Score, `cancelled` zählt nicht als
  Contract-Reject; `llm.mjs` nimmt den Fallback-Grund vom Aufrufer; Ein-Route-Retry
  schreibt `routing.contract_retry`; `contractValidity` mit `contractsSeen`, 
  `contractRejectRate` aus den gespeicherten Zählern.
- **Observability:** `digestTracePayload`/`parseDigestEvents` in `session-repo.mjs`,
  `session.digest`-Trace je Job (`orchestrator.mjs:900`, je Versuch), `contextLossRate` aus den
  Events, `escalationLevel`-Verbraucher deklariert, `weightCoverage` nicht mehr stale,
  `weighting.mjs`-Lüge über `llm.mjs` entfernt und per Test gesichert.

**Neue Beweise:** `contract-gate` 20/20, `cancel-ledger` 8/8, `route-provenance` 8/8,
`weights` 40/40. Regression: `e2e` 80/80, `delegation-loop` 39/39, `session-api` 32/32,
`mission-orphan-stage` 7/7, `contract-advance` 8/8, `routing-exhausted` 8/8,
`job-ledger` 9/9, `routing-live` 13/13, `model-pool` 62/62, `model-pool-ui` 35/35.

**Bewusste Lücke im Test:** der `provenance.digest_trace`-Check läuft mit `dropped: 0`
weil dieser Job keine Session-Notizen schreibt; der echte `dropped > 0`-Fall ist nur
über den Temp-DB-Lauf des Observability-Agenten belegt, nicht über eine Assertion.

**Weiter blockierend für den Merge (in dieser Reihenfolge):**
1. `prepareMissionRelease` → `spawnSync('git', …)` im Heartbeat unter `missionLock`
   (`release-service.mjs:162–191`, Aufruf `mission.mjs:661–667`): Event-Loop-Stillstand
   bis zu mehrere 30-s-Timeouts, im `autonomous`-Modus plus `git push`.
2. Auth: `requireSameOrigin` steigt ohne `Origin`-Header aus (`server.mjs:90`);
   mutierende Routen inkl. `config/key` sind mit `curl` unbewacht.
3. Docker: 8 Fälle ohne Lauf, keine Belege in `docs/evidence`.
4. RPM-Fenster: Welle >100 Aufrufe/Minute stirbt nach 5 s Wartezeit mit Exit 3,
   obwohl das Fenster 60 s lang ist.

## 10. Batch P2 (Release, Auth, Kennzahlen, Docker)

- **Release entblockt:** `git()` nutzt `execFile` statt `spawnSync`, jeder Aufruf bekommt
  den Rest eines **Gesamtbudgets** (Default 20 s, `FACTORY_RELEASE_SNAPSHOT_MS`), nicht
  30 s pauschal; Budgetriss wirft `release_blocked` mit Klartext. `prepareMissionRelease`
  läuft nach der Lock-Freigabe (`mission.mjs:590–607`), der Zustand wird frisch gelesen.
- **Idempotenz atomar (Twin-Fund):** der erste Wurf war „lesen → 20 s Snapshot →
  insert" ohne Transaktion, zwei Heartbeats konnten zwei Releases bauen. Jetzt
  `UNIQUE(scope_type, scope_id)` + `CREATE UNIQUE INDEX IF NOT EXISTS` als Migration,
  `claimRelease()` mit `ON CONFLICT`-Semantik und Gewinner-Rückgabe; der Verlierer
  schreibt `release.conflict` und markiert nichts. `release-lock` **10/10**, inklusive
  `Promise.all`-Parallelfall, genau einer DB-Zeile und belegtem Konfliktpfad.
- **Auth fail-closed:** `FACTORY_TOKEN` erzwingt auf exponierter Bindung Bearer oder
  `x-factory-token` (zeitkonstant, Längenprüfung **vor** `timingSafeEqual`); ohne Token
  startet eine `0.0.0.0`-Bindung nicht mehr. Wildcard-Origins (`0.0.0.0`, `::`, leer)
  sind immer 403. Auf Loopback wird der Token nicht erzwungen, weil die UI keinen sendet
  — `FACTORY_TOKEN_REQUIRED=1` schaltet das lokal scharf. `auth-routes` **14/14**.
- **Kennzahlen sichtbar (Twin-Fund im Nenner):** `/api/routing` liefert `routeRegret`,
  `contractRejectRate`, `contextLossRate` als `{value, level, samples}`, `null` ohne
  Daten; die Rate zählt nur **terminale** Jobs (`0.4` bei 2/5 statt 2/13). UI zeigt
  Zahl, Level, Stichprobe und `n/a`; deklarierte Rollen heißen `declared`. Cache 3 s,
  im Code und in `docs/weights.md` dokumentiert. `routing-metrics` **12/12**.
- **Docker:** alle acht Fälle seeden jetzt ihren Pool (`lmstudio/docker-stub-model`,
  Fallback-Fälle zusätzlich `agnes/agnes-2.5-flash`), `FACTORY_ALLOW_INSECURE_BIND=1`
  nur im Wegwerf-Teststack. **Nicht ausgeführt** — kein Docker in dieser Umgebung.

**Regression:** `e2e` 80/80, `model-pool-ui` 35/35, `graph` 15/15, `mission` 20/20,
`contract-gate` 20/20, `delegation-loop` 39/39, `session-api` 32/32, `model-pool` 62/62.

**Bedingungen für den Merge (nicht verhandelbar):**
1. Die acht Docker-Fälle müssen einmal echt laufen und ein Log hinterlassen. Der Seed
   ist belegt, der Lauf nicht.
2. RPM-Fenster: Welle >100 Aufrufe/Minute stirbt nach 5 s Wartezeit bei 60-s-Fenster.
3. ~~`markMissionBlocked`/`markMissionWaiting` laufen lock-frei~~ — **Korrektur an der
   Korrektur:** beide Funktionen **existieren** (unexportiert, `release-service.mjs:375/384`,
   benutzt `:446–466`). Die Behauptung „existieren nicht" war ein Phantom, das selbst nie
   geprüft wurde. Echt und CAS-gehärtet ist `blockMission` (`mission.mjs:555`),
   `completeMission` (`:517`), siehe Abschnitt 12. Der echte offene Punkt: der Release-Pfad
   schreibt `stage_index = 6` blind (`release-service.mjs:380/389`), ohne `state`/`updated_at`
   im WHERE.

## 11. Batch P3 (RPM-Fenster)

**Defekt:** `keys_busy` führte zu genau einem Warteversuch mit `config.keyWaitMs`
(Default **5000**) und danach zu Exit 3 — bei einem Deckel, der über ein **60-s-Fenster**
gilt. Eine legitime Welle >100 Aufrufe/Minute starb nach 5 s, obwohl der Schlüssel nach
wenigen Sekunden wieder frei war. `delegation-loop` musste dafür `FACTORY_RPM_LIMIT=1000`
fahren — ein Test, der die Produktion entschärft, statt sie zu prüfen.

**Fix:** `keyFreeAt()`/`tpmFreeAt()` in `router.mjs` rechnen aus den Call-Zeitstempeln,
**wann** der Slot im gleitenden Fenster frei wird (inklusive inflight), `pickKey` liefert
`waitMs` statt einer geratenen 1000/60000, `waitFrom()` klemmt auf 250 ms bis ein Fenster.
`llm.mjs`: `keyWaitMs` ist jetzt eine **Obergrenze** (Default 60000, `FACTORY_KEY_WAIT_MS`),
Wartezeit = `min(retryAfterMs, cap)`; Trace `routing.key_wait` trägt `waitMs`,
`retryAfterMs`, `capMs`. Abweichung vom Auftrag: der Limiter liegt in `router.mjs`, nicht
`providers.mjs` — dort importiert `llm.mjs` `pickKey`.

**Beleg (`rpm-window` 10/10):** Welle über dem Deckel wartet **2108 ms** aus einem
2500-ms-Fenster und endet `complete/0` statt Exit 3, Stub-Zähler genau 2 (kein Busy-Loop);
mit Deckel 250 ms endet derselbe Fall `failed/3` mit „freiIn: 4627" und `waitMs: 250` —
der Deckel greift, der Grund steht im Text.

**Regression:** `routing-keyless` 7/7, `routing-cooldown` 4/4, `routing-exhausted` 8/8,
`routing-live` 13/13, `routing-policy` 8/8, `routing-matrix` 7/7, `routing-db` 7/7,
`e2e` 80/80, `delegation-loop` 39/39, `release-lock` 10/10, `auth-routes` 14/14.

**Bedingung für den Merge (offen):** die acht Docker-Fälle müssen einmal echt laufen und
ein Log hinterlassen. Alles andere aus den Abschnitten 8–10 ist erledigt oder bewusst
dokumentiert (Release schreibt `stage_index` ohne CAS; `POST /api/jobs` validiert intern weiterhin nicht).

**Restrisiko:** `FACTORY_RPM_WINDOW_MS` ist ein Testschalter; falsch gesetzt verkürzt er
im Betrieb das echte Fenster. Ein Guard dagegen fehlt (bewusst, um Tests nicht zu gängeln —
aber es steht hier, nicht im Kopf von jemandem).

## 12. Batch P4 (Mission-Marker, Job-Validierung, RPM-Guard)

**Korrektur zuerst — an der Korrektur:** Abschnitt 10 nannte
`markMissionBlocked`/`markMissionWaiting` als lock-frei. **Beide Funktionen existieren**
(unexportiert, `release-service.mjs:375/384`, benutzt `:446–466`). Die spätere Behauptung
„existieren nicht" war selbst ungeprüft — genau die Sorte Fehler, die diese Doku anderen
vorwirft. CAS-gehärtet sind `blockMission` (`mission.mjs:555`) und `completeMission`
(`:517`); Missionen kennen keinen Zustand `waiting`. **Der echte offene Punkt** ist der
Release-Marker: `release-service.mjs:380/389` schreibt `stage_index = 6` hart kodiert und
ohne `state`/`updated_at` im WHERE, also am CAS vorbei.

**Mission-Marker (CAS):** `blockMission` schreibt bedingt auf
`state='running' AND updated_at=<gelesen>`; greift es nicht, bleibt die Stufe unangetastet
und es gibt `mission.marker_skipped` mit erwartet/gefunden. Ohne verwertbaren Zeitstempel
wird **gar nicht** geschrieben (`grund: 'kein_zeitstempel'`) — der stille Fallback auf
`state` allein ist raus. Neu: `completeMission()` mit CAS **in einer Transaktion** für
Mission und Stufe, `mission.complete_skipped` statt blindem Überschreiben; `advanced`
wächst nur bei Erfolg, damit kein Release auf einer offenen Mission startet.
`mission-markers` **13/13**, darunter der Fall „Scope-Revision dazwischen".

**Job-Validierung:** `jobInputProblem()` prüft `task` (Pflicht, getrimmt, ≤100 000
Zeichen), `role` (bekannt, mit `feld:'role'`), `sessionId`/`session_id` (muss existieren
und aktiv sein → 404), `context` (String oder Objekt, Array/Zahl → 400, ≤20 000 Zeichen),
`model` wie bisher. Ablehnungen schreiben **keine** Job-Zeile. `job-input` **15/15**.

**RPM-Guard:** `resolveWindowMs()` verwirft Overrides <60 000 ohne `FACTORY_TEST_MODE=1`
oder `NODE_ENV=test` mit lauter Warnung (Wert + Restfenster) und nutzt 60 000. Alle
Fensterverwendungen laufen über diese eine Konstante (`router.mjs:23–41`), kein zweiter
Pfad. `rpm-window` **12/12**. `FACTORY_KEY_WAIT_MS` bleibt bewusst ungeblockt: eine
kleine Obergrenze ist eine Betreiberentscheidung und kann keine Provider-Limits verletzen.

**Regression:** `mission` 20/20, `mission-orphan-stage` 7/7, `release-lock` 10/10,
`e2e` 80/80, `delegation-loop` 39/39, `session-api` 32/32, `auth-routes` 14/14.

**Bleibt offen (dokumentiert, nicht behoben):**
1. **Docker-Lauf:** acht Fälle seeded, nie ausgeführt — die einzige Merge-Bedingung.
2. `updated_at` ist ms-genau; zwei Zustandswechsel in derselben Millisekunde passieren den
   CAS. Ein `state_version`-Zähler wäre exakt, braucht `db.mjs`.
3. `enqueue()` aus Mission/Manager/Swarm umgeht die Längen-Caps von `job-input`; die Tür
   ist bewacht, das Haus nicht.
4. `self-repair` startet Sandbox-Kinder mit `NODE_ENV=test`; die Env-Whitelist reicht
   `FACTORY_RPM_WINDOW_MS` heute nicht durch, aber wer sie ergänzt, öffnet den Guard still.
5. Nur **kleinere** Fenster werden abgefangen; ein größerer Override geht ohne Warnung
   durch (semantisch falsch, praktisch ungefährlich).

## 13. Nachprüfung 2026-12-07 auf `main` (HEAD `cb4deaa`)

Der Branch `feat/s1-single-router` ist gemergt (`a1a61ac`, #17 „Routing, Gate, UI und
Modularisierung auf belegten Stand"). Geprüft wurde der heutige Baum, nicht das
Branch-Protokoll. Die Zeilenanker oben bleiben **[historisch]**; hier stehen die
heutigen Belege.

| Offener Punkt aus §12 | Ist auf `main` | Beleg |
| --- | --- | --- |
| 1 Docker-Lauf (acht Fälle) | **offen** | kein Docker in dieser Umgebung; weiterhin keine Logs in `docs/evidence/` |
| 2 `updated_at` ist ms-genau | **offen** | `updated_at TEXT` (`db/schema.mjs:94,159,238`), kein `state_version` |
| 3 `enqueue()` umgeht die Caps von `job-input` | **erledigt** | `enqueueBatch()` prüft **innerhalb** derselben Transaktion `jobShapeProblem()` und `missionProblem()` (`job-queue.mjs:135-165`) |
| 4 `self-repair` reicht `FACTORY_RPM_WINDOW_MS` nicht durch | **offen** | `childEnv()` (`self-repair.mjs:38-61`) whitelistet gezielt; `FACTORY_RPM_WINDOW_MS` fehlt (unschädlich, solange es fehlt) |
| 5 größerer Fenster-Override passiert ohne Warnung | **offen** | `resolveWindowMs()` prüft nur `raw < DEFAULT_WINDOW_MS` (`router.mjs:33`) |
| Release-Marker schreibt `stage_index = 6` am CAS vorbei | **erledigt** | `release/markers.mjs:51` schreibt `stage_index` mit `WHERE id = ? AND state = ? AND updated_at = ?`; `stage_index` kommt in `release-service.mjs` nicht mehr vor (0 Treffer) |
| „Evidenz ist ein Längencheck" | **erledigt** | `evidenceProblem()` (`domain/contract.mjs:161`, Anker `:101` ist historisch) verlangt `datei:zeile`, prüft realpath, Baumgrenze und Dateilänge |
| RPM-Welle >100 Aufrufe/Minute stirbt nach 5 s | **erledigt** | `resolveWindowMs()` (`router.mjs:23-40`) plus `keyWaitMs` als Obergrenze 60000 (`llm/keys.mjs:35`); `node factory/test/rpm-window.mjs` → Exit 0 |

Eigene Läufe dieser Nachprüfung (ohne Netz, ohne `node_modules`):

| Befehl | Ergebnis |
| --- | --- |
| `node factory/test/mission.mjs` | Exit 0, **30/30** |
| `node factory/test/contract-gate.mjs` | Exit 0, **30/30** (dieser Audit nennt 20/20 — die Gates sind seither gewachsen) |
| `node factory/test/job-ledger.mjs` | Exit 0 |
| `node factory/test/rpm-window.mjs` | Exit 0 (`rpm.cap_binds` trägt `waitMs`/`retryAfterMs`/`capMs`) |
| `node factory/test/routing-cooldown.mjs` | Exit 0 |
| `node factory/test/routing-keyless.mjs` | Exit 0 |

**Nicht** erneut ausgeführt: `session-api`, `delegation-loop`, `e2e`, `verify.mjs`
(Daemon-/Netzpfade). Die Zahlen in §5 und §8 bleiben der Stand jener Läufe.

**Widerspruch im Messblock (nicht in diesem Scope korrigiert):**
`docs/audits/testkette/metrics.json` (Stand 2026-12-06) nennt
`gate: "fail: mission, mission.release_ready, mission.release_evidence"` und
`PASS=756 FAIL=5 not_run=18`. `node factory/test/mission.mjs` läuft am 2026-12-07
**30/30 grün** — der Messblock ist damit überholt und braucht einen neuen
`docs:metrics --from-log`-Lauf aus `docs/audits/testkette/`.
