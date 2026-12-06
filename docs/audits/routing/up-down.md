# Richtungsaudit UP→DOWN gegen DOWN→UP

Datum 2026-12-06, Branch `feat/s1-single-router`. Zwei Agenten pro Sequenz, Agent B
(Evil Twin) nach jeder Sequenz gegen Agent A. Read-only, keine Änderungen während der
Analyse. Die zwei danach beauftragten Reparaturen sind unten als erledigt markiert.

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
4. **Gate-Asymmetrie und nicht-transitive Warnungssperre.** Wurzelgate verlangt
   Evidenz für `implement|adversarial-review|harden|final-gate` und verbietet
   `complete_with_warnings` bei `final-gate` (`:459–469`); das Baumgate verlangt keine
   Evidenz, erlaubt Kind-Warnungen (`:445–457`) und prüft `scope`/`acceptance` nur für
   `SCOPE_ROLES` (`:12`, `:453`) — für `developer`, `qa`, `basher` bleibt nur
   Status+Rolle. Evidenzprüfung selbst ist ein Längencheck: `evidence: ['x']` passiert.
5. **`cancel` ist ein von außen setzbarer Endzustand, der Missionen blockiert, aber
   nie gescort wird.** `cancelJob` setzt `cancelled/98` (`orchestrator.mjs:1541–1566`),
   `mission.mjs:423` zählt das als `failedRows` → Mission `blocked`. `recordJobOutcome`
   hat nur zwei Aufrufstellen (`:1225`, `:1351`), `cancelJob` ist keine davon.
6. **Provenienz lügt nach einem Advance.** Der Fallback-Trace nach `contract_advance`
   schreibt `grund: 'no_key'` (`llm.mjs:46–55`), obwohl der Grund der Contract war.
   Bleibt nur eine Route, unterbleibt der Advance **ohne** Trace (`:1072–1076`).
7. **`contractValidity` misst nicht, was der Name sagt.** `job-ledger.mjs:100`:
   `1 - rejected/attempts`, `:25` zählt nur `invalid_contract`/Exit 95. Ein Modell, das
   jedes Mal per Timeout oder Exit 99 scheitert, hat `contractValidity 1.0`.
8. **Keine der drei P0-Kennzahlen ist in der UI sichtbar** (`grep` in `factory/ui`: 0
   Treffer); `/api/routing` liefert nur `{provider, keys}` (`router.mjs:153–174`).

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
| 1 | Vision-Treue (P0-Zahlen-Doktrin) | 6.50 | Anspruch wörtlich, Durchsetzung null; keine Kennzahl in der UI. |
| 2 | Vertrag/Gate-Korrektheit | 7.00 | Gate existiert und blockt, aber Evidenz = Längencheck, Warnungssperre nicht transitiv, Kinder-Regel rollenabhängig. |
| 3 | Lebenszyklus/Zustandssicherheit | 7.20 | Hängepfad geschlossen und getestet; zwei `blocked`-Auswege; `cancel` ohne Score; offen: `spawnSync`-git unter dem Lock. |
| 4 | Routing/Scores | 8.50 | Deterministisch, idempotent, Advance konsistent; `contractValidity` semantisch zu eng. |
| 5 | Provider/Keys/Kapazität | 8.00 | Keylos-Logik korrekt, Kapazität nur weich; Exit-Codes waren falsch (behoben). |
| 6 | Testwahrheit | 7.50 | 28 rote Prüfungen auf Fixture zurückgeführt und genesen; zwei grüne Prüfungen aus falschem Grund; Docker unbelegt. |
| 7 | Beobachtbarkeit/Provenienz | 6.50 | Trace lügt bei Fallback-Grund und verschweigt Ein-Route-Retry; `contextLossRate` ohne Daten. |
| 8 | API/Auth/Validierung | 6.00 | Keine Auth, Origin-Ausstieg, `POST /api/jobs` validiert zwei Dinge, `cancel` umgeht das Gate. |
| 9 | UI/Pool-Bedienung | 8.50 | Pool-Pflege vollständig, `weight 0` doppelt gesichert, keylos korrekt; Kennzahlen fehlen. |
| 10 | Doku-Wahrheit/Drift | 6.50 | Halber Zeilenfix, Stage-1-Contract fehlt, `weighting.mjs:179` falsch, stale Coverage-Zeile. |

**Gesamt: 7.62 / 10.00** (nach Härtungsbatch, Abschnitt 8). Merge-Schwelle 8.0 **nicht erreicht**. Das vorherige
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
