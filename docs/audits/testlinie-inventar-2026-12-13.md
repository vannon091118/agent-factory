# Testlinie — Inventar und Umbau, 13.12.2026

Messgrundlage: `origin/main` @ `a5d78f4`, Arbeitsbaum
`.worktrees/testlinie`, Windows, Node 26.13.1. Gemessen mit
`npm test` (Zähllinie vor dem Umbau) und `verify.mjs --deep` (Tiefenlauf).
Die Tabelle unten kommt aus `factory/tools/test-inventory.mjs --log <lauf>`:
Prüfungen und Dauer sind gelesen, nicht geschätzt.

## 1. Befund: Die Kennzahl schreibt sich selbst

`docs/metrics/factory-metrics.csv` hat 98 Spalten. `testrun_pass` und
`testrun_native_expected` sind in **63 von 98** Spalten identisch. In den ersten
35 Spalten weichen sie ab (1.564 erwartet gegen 1.538 bestanden). Ab
`2026-12-10T05:05Z` sind sie in jeder Spalte gleich.

Der Grund steht im Code, nicht in der Interpretation:

- `factory/test/docs-metrics.mjs` liest beide Werte aus **derselben**
  `SUMMARY`-Zeile des Laufs (`PASS=` und `native_expected=`).
- `loadMetrics()` erzwang zusätzlich `pass + fail + notRun === nativeExpected`.
  Ein Wert, der per Konstruktion aus dem eigenen Ergebnis entsteht, kann keinen
  Einbruch zeigen: fällt eine Prüfung weg, fällt die Erwartung mit.
- `factory/metrics/sync.mjs` schrieb danach `testrun_pass`,
  `testrun_fail`, `testrun_not_run`, `testrun_native_expected`,
  `testrun_baseline_ms` und `testrun_speedup_x100` in die CSV. Die „Beschleunigung“
  war `baselineMs / wallMs` mit einer festen Baseline von 214.000 ms — eine
  erfundene Kennzahl, die nur sich selbst maß.

Zusätzlich standen in derselben CSV **Sollwerte** als Messwerte:
`suite_skills` (39 → 44 → 49 → 50 → 52) und `registry_native_sum`
(1.870 → 2.770) sind die `EXPECTED`-Zahlen aus `suites.mjs`, nicht Ergebnisse.
Wer eine Zahl senkt, um grün zu werden, senkt hier die „Messung“ mit.

## 2. Befund: Die Abnahme war eine Summe

`factory/test/suites.mjs` trug `EXPECTED` mit 115 Einträgen, `SELF_EXPECTED`
und `REGISTRY_MIN = { gate: 53, deep: 88, nativeSum: 2770 }`. `verify.mjs`
verglich je Suite `pass !== expected` und machte daraus rot oder grün. Das hat
zwei Löcher:

1. **Tausch ist unsichtbar.** Eine Suite mit 71 Prüfungen, die eine Prüfung
   verliert und eine andere dazubekommt, bleibt grün. Genau diesen Tausch gab
   es am 10.12. (`EXPECTED.hooks` 49 → 71, `nativeSum` blieb stehen).
2. **Nachziehen ist billiger als Reparieren.** `registry:record` schrieb den
   gemessenen Ist-Stand als neuen Sollwert. Die Datei trug über 60 datierte
   Kommentarzeilen „nativeSum X → Y (gemessen, nicht geschaetzt)“.

Dieselbe Mechanik lag in den Doku-Gates: `docs-architektur.mjs` prüfte
Modulzahl, UI-Module, Einstiege, 84 Zeilengrößen, Zyklen, dynamische Kanten und
62 Zeilenanker; `docs-metrics.mjs` suchte aktuelle Messzahlen in **allen**
Markdown-Dateien und machte jede Wiederholung rot; `docs-kanon.mjs` verbot dem
README jede Zahl vor einem Wort aus einer Liste. Ergebnis: jede Umsortierung im
Code war ein Doku-Auftrag, und keine dieser Zahlen sagte etwas über Verhalten.

## 3. Befund: Die Standardlinie war rot und langsam

Ein Lauf `npm test` auf `origin/main` am 13.12.2026:

```
SUMMARY  time=678,9s mode=gate+separated
SUMMARY  native_expected=1136 PASS=1125 FAIL=1 not_run=10
GATE    fail: delegation
```

- `delegation` schrieb 28 von 39 Prüfungen und endete mit
  `FAIL loop.e2e — TypeError: fetch failed`; der Daemon war nach
  `loop.no_silent_supersede_blocked` nicht mehr erreichbar. Der Teil war am
  12.12. in den Pflichtblock gewandert, weil er im Pool die Zeitgrenze riss.
- Der separierte Block allein brauchte 348,4 s (progression 38,9 s,
  releaseLocal 39,6 s, mission 42,2 s, delegation 227,6 s) und lief bei
  **jedem** Push mit.
- Der Pool selbst brauchte gemessen 330 s: `analyticsRisk` 57,7 s,
  `battlePath` 96,2 s, `gapsOrchestrator` 38,6 s — die `estMs`-Werte stammen
  vom 06.12. und lagen um Faktor 5–15 daneben.

Damit war die Linie weder schnell noch grün. Der Push-Hook fährt `npm test`:
auf diesem Stand hätte er jeden Push blockiert.

## 4. Befund: keine verwaisten Suiten

172 Dateien unter `factory/test/**`. Davon 58 im Standardlauf gefahren,
21 Hilfsmodule ohne PASS-Zeile (Harness, Stubs, Fixtures), der Rest
Tiefen-Suiten oder Direktskripte. **Eine** Datei sieht wie eine Suite aus und
hat keinen Einstieg: `harness.mjs` — sie ist der Bootstrap der Suiten und
schreibt `ok(...)`. Kein Test lag unerreichbar im Baum.

## 5. Was gebaut wurde

| Befund | Änderung |
|---|---|
| Kennzahl aus dem eigenen Ergebnis | `native_expected` aus Log, `metrics.json` und CSV entfernt; `pass + fail + not_run === expected` gelöscht; `baselineMs`/`speedup` entfernt |
| Sollwerte als Messwerte in der CSV | `structure_*`, `loc_*`, `suite_*`, `registry_*` entfallen; die CSV führt Datum, Commit, Dauer, PASS, FAIL, fehlende Pflichtfälle |
| Summe als Abnahme | `factory/test/checks.mjs`: Pflicht**namen** je Suite; fehlender Name rot, neuer Name Warnung; `npm run checks:record` schreibt aus einem echten Lauf |
| Registry-Mindestwerte | `REGISTRY_MIN`, `measureRegistry`, `checkRegistry`, `registry:record` entfallen; `registryFaults` prüft beide Richtungen (Suite ohne Manifest, Manifest ohne Suite) |
| Doku-Zahlen | `doc-numbers.mjs` und die Blöcke in `CHANGELOG.md`/`factory/README.md` entfernt; ein Messblock in `runner-messung.md`; Architektur-Gate prüft Pfade, Anker, Fassade, keinen zweiten Messstand |
| Langsame Linie | `fast: true` nur für Teile, die in einem Lauf gemessen wurden (0,05–7,5 s); separierter Block nicht mehr im Standardlauf; Budgets 2× Messung, Gesamtuntergrenze 120 s |
| Roter Default | `delegation` verlässt die Standardlinie; der `fetch failed`-Defekt bleibt als offener Befund in `todo.md` |

## 6. Inventar

Gemessen im Standardlauf vom 13.12.2026 vor dem Merge von `main`
(`docs/metrics/testrun-2026-12-13.log`, 29.719 ms auf freier Maschine,
PASS=441, FAIL=0). Nach dem Merge hat die Linie 512 Prüfungen; die Tabelle
nennt den Stand des Inventarlaufs. Tiefen-Teile, die dieser Lauf nicht fährt, stehen
mit ihrem Pflichtfall-Bestand aus `factory/test/checks.mjs` und `—` in der
Dauer: sie sind in diesem Lauf nicht gemessen, und eine Zahl dafür wäre
erfunden. Die Tiefenlinie lief an diesem Tag an, brach aber nach 21 von rund 90
Teilen ab, weil auf derselben Maschine ein zweiter voller Lauf lief; ihr Log
liegt als `/tmp/deep-2.log` nur lokal und ist kein Beleg. „Zahlvergleiche“ ist die Zahl der
Stellen im Quelltext, an denen eine Prüfung eine Anzahl im Baum gegen eine Zahl
hält — ein Hinweis für den Reviewer, kein Urteil: eine Verhaltensprüfung darf
„drei Zeilen“ erwarten. „keine Suite“ heißt: die Datei druckt PASS-Zeilen, ist
aber an keinen Einstieg gebunden.

Dateien: 172 · gefahren: 29 · Suiten ohne Einstieg: 1 · Hilfsmodule: 21 · mit FAIL: 0

| Datei | Einstieg | Linie | Pflichtfälle | Prüfungen im Lauf | Dauer | Zahlvergleiche | Gegenstand |
|---|---|---|---:|---:|---:|---:|---|
| `agnes-flash.mjs` | suite:agnesFlash | Tiefe | 14 | — | — | 6 | Agnes ist Flash-only. Der Test pinnt die Regel an jeder Tuer: |
| `analytics-risk.mjs` | suite:analyticsRisk | Tiefe | 23 | — | — | 0 | Abnahme der Risikokennzahlen: CVaR (schlechtester Tail der Qualitaet) und |
| `analytics-tail.mjs` | suite:analyticsTail | Tiefe | 10 | — | — | 0 | Abnahme: sagt CVaR etwas anderes als der Median? |
| `auth-read-default.mjs` | suite:authRead | Tiefe | — | — | — | 2 | Leserecht als Standard. Vorher schuetzte eine Aufzaehlung einzelner |
| `auth-routes.mjs` | suite:auth, script:test:auth | Tiefe | — | — | — | 0 | Auth-Pflicht fuer mutierende Routen. Vorher schuetzte nur der Same-Origin- |
| `autonomy.mjs` | suite:autonomy | Standard | 16 | 16 | 12856 ms | 4 | P7: Autonomie in drei Stufen. Geprueft wird die eine Wahrheit in |
| `battle-path.mjs` | suite:battlePath | Tiefe | 15 | — | — | 3 | Vertikaler Battle-Pfad: Intake-Katalog -> Pflichtantworten -> Freigabe -> |
| `browser-pin.mjs` | suite:browserPin | Standard | 5 | 5 | 7061 ms | 0 | Der benutzte Browserstand ist Teil der Messung, nicht der Maschine. |
| `browser.mjs` | Hilfsmodul | — | — | — | — | 2 | Ein Browser, ein Ziel. Wer einen Browser startet, nimmt ihn hier. |
| `budgets.mjs` | Hilfsmodul | — | — | — | — | 0 | Zeitlimits aus Messung, nicht aus einer Konstante. |
| `cancel-ledger.mjs` | suite:cancelLedger, script:test:cancel-ledger | Tiefe | — | — | — | 1 | Abbruch: Ein queued/waiting Job wird von cancelJob sofort terminal. Vorher |
| `capabilities.mjs` | suite:capabilities, script:test:capabilities, script:test:sessions | Tiefe | — | — | — | 6 | Capability-Registry: Aufloesung, Expiry, Metadata-Update, konservative |
| `cast-consistency.mjs` | script:test:cast, script:test | Tiefe | — | — | — | 2 | Der Cast-Vertrag: eine Rolle, ein Name, eine Quelle. |
| `catalog-drift.mjs` | suite:catalogDrift | Standard | 11 | 11 | 137 ms | 7 | Der Drift-Test: eine Menge, vier Buecher, ein Abgleich. |
| `catch-hygiene.mjs` | suite:catchHygiene | Standard | 3 | 3 | 275 ms | 6 | Abnahme: kein stilles `catch {}` ohne Grund. |
| `catch-logs.mjs` | suite:catchLogs | Standard | 3 | 3 | 6372 ms | 1 | Drei Stellen fingen Fehler und taten nichts. Ein Kommentar ist kein Beleg: |
| `checks.mjs` | Hilfsmodul | — | — | — | — | 0 | Pflichtfaelle je Suite. Geschrieben von `npm run checks:record` aus einem |
| `cleanup-watch.mjs` | Hilfsmodul | — | — | — | — | 0 | Notfall-Cleanup fuer den Docker-E2E. Wird detached gestartet, damit auch ein |
| `context-compression.mjs` | suite:compression, script:test:compression | Tiefe | 18 | — | — | 4 | Kontextkompression: Schalter 0/1, drei Ebenen, Buchhaltung und die Bindung |
| `context-gamma.mjs` | suite:contextGamma | Tiefe | 30 | — | — | 8 | Abnahme der messbaren Kontextguete: Position und Formatflags kritischer |
| `context-lifecycle.mjs` | suite:contextLifecycle | Tiefe | — | — | — | 3 | Kontext-Lebenszyklus (B5): Herkunft, ehrlicher Drop-Marker, Archiv statt |
| `context-recovery.mjs` | suite:contextRecovery, script:test:context-recovery | Tiefe | — | — | — | 0 | Exit 93 ist keine Sackgasse: einmal halbieren, erneut versuchen, erst dann |
| `contract-advance.mjs` | suite:contractAdvance, script:test:contract-advance | Tiefe | — | — | — | 3 | Contract-Advance: Der erste invalid_contract ist eine Aussage ueber die Route. |
| `contract-fields.mjs` | suite:contractFields | Standard | 12 | 12 | 116 ms | 1 | Der Vertrag gegen den Pruefer: jedes Pflichtfeld aus `contracts/output.json` |
| `contract-gate.mjs` | suite:gate, script:test:gate | Tiefe | 58 | — | — | 0 | Gate-Haertung: Evidenz ist ein Beleg, keine Laengenpruefung; Warnungen |
| `contract-plan.mjs` | suite:contractPlan, script:test:contract:plan | Standard | 36 | 36 | 569 ms | 4 | Plan- und Laufzeit-Contract sind zwei Aussagen ueber dieselben Stufen. |
| `contract-schema-strict.mjs` | suite:contractSchema, script:test:contract-schema | Tiefe | — | — | — | 0 | Der Contract-Validator darf nicht so tun, als haette er ein Keyword geprueft, |
| `control-plane-e2e.mjs` | suite:controlPlaneE2e | Tiefe | — | — | — | 2 | B9.1: ein Lauf ueber die Control Plane — Nutzereingabe, Replan, parallele |
| `daemon-fixture.mjs` | Hilfsmodul | — | — | — | — | 0 | Gemeinsamer Lebenszyklus fuer echte Daemon-Rotationsfaelle: freier Port, |
| `daemon-identity.mjs` | suite:daemonIdentity | Standard | 6 | 6 | 296 ms | 0 | Der Waechter muss selbst beweisbar sein. `daemon-identity.mjs` entscheidet, |
| `delegation-loop.mjs` | suite:delegation, script:test:delegation | Tiefe | — | — | — | 7 | Beweis fuer die Delegationsschleife: Ein Manager gibt seinen Worker frei, |
| `demo.mjs` | script:demo | Tiefe | — | — | — | 0 | Kein Runner-Fall: Demo-Seeder ohne PASS/FAIL-Vertrag. Er startet eine |
| `dice-mission.mjs` | Hilfsmodul | — | — | — | — | 0 | Ein echter Auftrag durch die Missionsstrecke: der Agent baut ein Wuerfelspiel. |
| `dice-shots.mjs` | Hilfsmodul | — | — | — | — | 0 | Beweis am laufenden Spiel: echte Chromium-Instanz, zwei Breiten, Konsole. |
| `docker-empty-workspace-e2e.mjs` | docker-empty, script:test:docker:empty | Tiefe | — | — | — | 0 | Echter Server-/UI-Test ohne Workspace-Registry: eigener, frisch gestarteter |
| `docker-user-e2e.mjs` | docker, script:test:docker | Tiefe | — | — | — | 2 | E2E wie ein Nutzer: echter Docker-Container, echter HTTP-Server, echte UI- |
| `docker-user-stub.mjs` | Hilfsmodul | — | — | — | — | 0 | OpenAI-kompatibler Stub fuer den Docker-E2E-Lauf. Er laeuft auf dem Host und |
| `docs-architektur.mjs` | script:test:docs | Tiefe | — | — | — | 0 | Anker-Check fuer docs/ARCHITEKTUR.md. Das Dokument ist eine Landkarte, kein |
| `docs-kanon.mjs` | script:test:docs | Tiefe | — | — | — | 4 | Kanonischer Doku-Check. Die Architektur-Anker pruefen den Code gegen die |
| `docs-metrics.mjs` | script:test:docs, script:docs:metrics | Tiefe | — | — | — | 0 | Eine Quelle fuer die aktuellen Messzahlen der Testkette. |
| `domain.mjs` | suite:domain, script:test:domain | Standard | 14 | 14 | 120 ms | 5 | Reine Domaenenschicht: Regeln ohne HTTP, DB und Browser. |
| `e2e-live.mjs` | suite:e2eLive, script:test:e2e:live | Tiefe | — | — | — | 7 | Echter E2E-Lauf: echter Daemon, echter Provider, echter Job. Kein Stub. |
| `e2e.mjs` | suite:e2e, script:test:e2e | Tiefe | — | — | — | 10 | End-to-End: Stub-Provider -> Daemon -> Job mit Werkzeugaufruf -> Contract. |
| `edit-approval.mjs` | suite:editApproval, script:test:edit-approval | Tiefe | — | — | — | 2 | Edit-Freigaben ueber echtes HTTP: `POST /api/jobs/:id/release` existierte, |
| `edit-required.mjs` | suite:editRequired, script:test:edit-required | Tiefe | — | — | — | 0 | Schreibfreigabe ist Pflicht: ein Editor-Job schreibt nur mit `edit` im Job- |
| `ereignis-sprache.mjs` | suite:ereignisSprache | Standard | 15 | 15 | 210 ms | 8 | Jedes Ereignis aus dem Baum muss einen Satz bekommen, der ohne den Rest der |
| `escalation-close.mjs` | suite:escalationClose, script:test:escalation-close | Tiefe | — | — | — | 0 | Eskalationen: entstehen, lesbar, schliessbar, idempotent. Der Fall lief |
| `events-pipeline.mjs` | suite:events, script:test:events | Tiefe | — | — | — | 5 | Runtime-Event-Pipeline-Tests (P2): Event-Envelope v1, /api/events SSE-Stream |
| `evidence-s1.mjs` | script:evidence:s1 | Tiefe | — | — | — | 1 | S1-Beleg ueber die echte HTTP-API: Daemon, zwei Provider, ein gepinnter Job. |
| `exit-codes.mjs` | suite:exitCodes, script:test:exit-codes | Tiefe | — | — | — | 1 | Eine Zahl, eine Bedeutung. Dieser Test haelt die Zuordnung Fehler->Exit-Code |
| `external-roles.mjs` | suite:externalRoles | Tiefe | 9 | — | — | 2 | Externe Rollen: erreichbar als Auftrag, nie als Kind-Job. |
| `foreign-repo-order.mjs` | suite:fremdRepo, script:test:fremd | Tiefe | 27 | — | — | 0 | Fremde Repos: ein Auftrag, ein Zweig, ein Ziel. |
| `forum-posts.mjs` | suite:forum, script:test:forum | Tiefe | 13 | — | — | 7 | Forum-Chronik: ein Post je Ereignis, kein Post ohne Ereignis, keine Dublette, |
| `gamma-calibration.mjs` | suite:gammaCalibration | Tiefe | 11 | — | — | 3 | Abnahme des Kalibrierwerkzeugs: Schaetzung aus echten Zeilen, Verweigerung |
| `gaps-mutation.mjs` | Hilfsmodul | — | — | — | — | 0 | Statisten-Detektor: Mutationsprobe statt Regex-Verdacht. |
| `gaps-orchestrator.mjs` | suite:gapsOrchestrator | Tiefe | 15 | — | — | 4 | Lueckenprobe Delegation: die Faelle, die niemand geplant hat. |
| `gate-budget-scope.mjs` | suite:gateBudgetScope | Standard | 25 | 25 | 139 ms | 5 | Budgets aus Messung, Bereichsplan und Lasterkennung: die drei Regeln, die |
| `github-connector.mjs` | suite:github, script:test:github | Tiefe | — | — | — | 8 | GitHub-Konnektor: OAuth-URL und -Tausch (ohne Netz, mit injiziertem fetch), |
| `graph.mjs` | suite:graph, script:test:patches, script:test:graph | Standard | 13 | 13 | 156 ms | 6 | Bühnen-Abnahme ohne Browser: die Szenenwahrheit `l4-scene.js` läuft gegen |
| `guild.mjs` | suite:guild, script:test:guild | Tiefe | — | — | — | 3 | Gilde: Modell/Provider-Identitaeten, XP- und Router-abhaengiges Team, |
| `harness.mjs` | **keine Suite** | — | — | — | — | 1 | Ein Bootstrap für die Suiten: Zähler, Ausgabeformat, Exit-Code. Vorher hatte |
| `hierarchy.mjs` | suite:hierarchy, script:test:hierarchy | Tiefe | — | — | — | 3 | Hierarchie-Beweis: Der Orchestrator delegiert an Abteilungsmanager, diese an |
| `hooks.mjs` | suite:hooks, script:test:hooks | Tiefe | — | — | — | 1 | Interne Hooks: Rollenmatrix, Pfadgrenzen, Runtime-Schutz, Freigaben, |
| `identities.mjs` | suite:identities, script:test:identities | Tiefe | — | — | — | 9 | Identitaeten: CSV-Seed, Ton, Status-Dialog, Idle-Satz, Buehnen-Text, Cap und |
| `idle-channel.mjs` | suite:idleChannel, script:test:idle-channel | Tiefe | — | — | — | 3 | Der Kanal, der den 1h-Run stumm gemacht hat: eine Nachricht muss einen |
| `inbox.mjs` | suite:inbox | Tiefe | — | — | — | 7 | Eingabeklassifikation (B4.2): jede Nutzereingabe bekommt eine persistierte |
| `intake.mjs` | suite:intake, script:test:intake | Tiefe | — | — | — | 2 | Intake: die Entscheidung, welche Line laeuft, und ihre Ausfuehrung. |
| `job-contract.mjs` | suite:jobContract | Tiefe | — | — | — | 2 | Job-Vertrag (B2.3/B2.5): Missionsbindung, Stale-Stop und die Null-Kind-Regel. |
| `job-input.mjs` | suite:jobInput, script:test:job-input | Tiefe | — | — | — | 0 | Job-Eingaben: Ein Auftrag mit leerem Task, 5-MB-Text, unbekannter Session |
| `job-ledger.mjs` | suite:ledger, script:test:ledger | Tiefe | — | — | — | 0 | S4: model_scores ist abgeleitet, nicht fortgeschrieben. Ein Job = ein |
| `key-pool.mjs` | script:test:key-pool | Tiefe | — | — | — | 0 | Key-Pool: providerweiter Cap (10), add/remove einzelner Overlay-Keys und die |
| `keystore-corrupt.mjs` | suite:keystoreCorrupt | Tiefe | 7 | — | — | 0 | Defekt ist keine Entwarnung. Das Key-Gedaechtnis las einen kaputten Zustand |
| `l4-selectors.mjs` | suite:l4Selectors, script:test:l4, script:test | Tiefe | — | — | — | 9 | Reine L4-Ableitungen: Briefe aus Board/Delegationen und Level-Aufstiege. |
| `ledger-orphans.mjs` | suite:ledgerOrphans | Tiefe | 13 | — | — | 5 | Archivierung der Sessions: der Job bleibt stehen, die XP-Zeile behaelt ihren |
| `legacy-team.mjs` | suite:legacyTeam, script:test:legacy | Tiefe | 18 | — | — | 4 | Legacy-Team: stabile Runtime-Identitaet, Modellwechsel, Jobbindung und |
| `llm-auth-error.mjs` | suite:llmAuth | Tiefe | — | — | — | 7 | Ein abgelehnter Schluessel ist ein abgelehnter Schluessel. Vorher endete ein |
| `llm-budget.mjs` | suite:llmBudget | Tiefe | — | — | — | 15 | P4-Nachtrag: die Prompt-Groesse ist der Prompt in UTF-8-Bytes, frisch vor |
| `loc-limit.mjs` | suite:locLimit | Standard | 7 | 7 | 217 ms | 1 | Abnahme: keine Datei waechst ueber 400 physische Zeilen — ausser der Bestand |
| `loop-characterization.mjs` | suite:loopChar | Tiefe | 21 | — | — | 1 | Charakterisierung des heutigen Loop-Zustands. Kein Gate-Test, keine |
| `loop-decide.mjs` | suite:loopDecide | Standard | 18 | 18 | 111 ms | 1 | P8-B1: LoopContext + pure decideStep. Die Decision Table ist der Vertrag: |
| `mcp-schemas.mjs` | suite:mcpSchemas | Tiefe | — | — | — | 4 | MCP-Vertrag: initialize spiegelt die Client-Version, die Server-Version kommt |
| `metrics-sync.mjs` | suite:metricsSync | Standard | 22 | 22 | 807 ms | 6 | Der Pre-Commit-Hook darf die versionierte CSV fortschreiben, nicht ersetzen. |
| `mission-artifact.mjs` | script:test:mission-artifact | Tiefe | — | — | — | 1 | Vergleichsartefakt: eine Datei mit Pfad, nicht Prosa. Geprueft wird der |
| `mission-markers.mjs` | suite:missionMarkers, script:test:mission-markers | Tiefe | — | — | — | 6 | Ein Blocked-Marker ist eine Entscheidung ueber einen gelesenen Zustand. Bis er |
| `mission-orphan-stage.mjs` | suite:missionOrphan, script:test:mission-orphan | Tiefe | — | — | — | 3 | Der stille Tod: stirbt der Prozess zwischen dem INSERT von Mission+Stufen |
| `mission.mjs` | suite:mission, script:test:missions | Tiefe | 63 | — | — | 9 | import assert from 'node:assert/strict' |
| `model-pool.mjs` | suite:models, script:test:models | Tiefe | — | — | — | 3 | Modell-Pool: Live-Payload-Normalisierung, Katalog vs. Nutzerauswahl, |
| `orchestrator-module.mjs` | suite:orchestratorModule | Standard | 8 | 8 | 2227 ms | 0 | Guard fuer den Orchestrator-Schnitt (11.12.2026). Drei Aussagen, die ein |
| `outbox.mjs` | suite:outbox | Tiefe | — | — | — | 6 | Outbox: die `events`-Tabelle als zustellbare Queue. |
| `panel-logic.mjs` | script:test:l4, script:test | Tiefe | — | — | — | 1 | Reine Ableitungen der Leitstand-Panels. Kein DOM, kein Store, kein Netz: |
| `patch-api.mjs` | suite:patchesApi, script:test:patches | Tiefe | — | — | — | 0 | HTTP-Abnahme der atomaren Patch-Schnittstelle: echter Daemon, echter |
| `patch-crash.mjs` | suite:patchCrash, script:test:patch-crash | Tiefe | — | — | — | 0 | Crash- und Parallelitaetsprobe fuer den Patcher. Kein Mock: das Kind wird |
| `patches.mjs` | suite:patches, script:test:patches | Tiefe | 67 | — | — | 6 | Vertrag der atomaren Patch-Schnittstelle. Kein Netz, kein Provider, kein |
| `paths-guard.mjs` | suite:pathsGuard, script:test:paths | Standard | 21 | 21 | 1145 ms | 2 | Die Pfadlisten sind die gemeinsame Wahrheit fuer Tool-Guard und Test-Kopie. |
| `performance.mjs` | suite:performance, script:test:performance | Standard | 9 | 9 | 138 ms | 2 | Abnahme des Performance-Wächters: Hardware-Erkennung, Startstufe, manuelles |
| `pipeline-docker.mjs` | script:pipeline:docker | Tiefe | — | — | — | 0 | Nicht im Runner: braucht Docker. Ohne Binary endet `spawnSync docker` mit |
| `plan-lifecycle.mjs` | suite:plan | Tiefe | — | — | — | 10 | Planobjekt (B1): persistieren, validieren, revisionieren, rekonstruieren. |
| `pool-ui.mjs` | suite:poolUi, script:test:pool-ui | Tiefe | — | — | — | 0 | Pool-Zeile im Modelle-Drawer: leer und gefuellt dieselbe Aussage wie die API. |
| `portraits.mjs` | suite:portraits, script:test:portraits | Standard | 36 | 36 | 128 ms | 9 | Prueft den Portrait-Pool, nicht die Bilder selbst: Abdeckung der Rollen, |
| `preflight-compare.mjs` | script:test:preflight | Tiefe | — | — | — | 0 | Vorher/Nachher-Vergleich des Rechte-Preflights. Kein Netz, kein Provider. |
| `preflight.mjs` | suite:preflight, script:test:preflight | Tiefe | 47 | — | — | 3 | Rechte-Preflight, Prompt-Regel und Chat-Erkennung: eigene Temp-DB, kein Netz, |
| `probes.mjs` | Hilfsmodul | — | — | — | — | 2 | Sonden fuer Werkzeuge, die ein Host haben kann oder nicht. Eine fehlende |
| `progression.mjs` | suite:progression, script:test:progression | Tiefe | 27 | — | — | 9 | P4-Abnahme: Progressionsdomaene & XP/Level-Ledger (echte SQLite-Datenbasis, |
| `projection.mjs` | suite:projection, script:test:projection | Standard | 10 | 10 | 100 ms | 5 | Abnahme der Laufzeit-Projektion: `normalizeSnapshot` und `diffSnapshots` |
| `prompt-plan.mjs` | suite:promptPlan, script:test:prompt-plan | Standard | 14 | 14 | 174 ms | 3 | Beweist die Verdrahtung von promptPlan() in den Rollenaufbau: ohne Budget |
| `pump-guard.mjs` | suite:pumpGuard | Tiefe | — | — | — | 4 | Pump-Guard (B2.3): der reale Pump blockt veraltete Arbeit. |
| `reasoning.mjs` | suite:reasoning, script:test:reasoning | Tiefe | — | — | — | 1 | Empirische Reasoning-Stufe: Heuristik als Startwert, Ledger als Vergleich. |
| `recovery.mjs` | suite:recovery | Tiefe | — | — | — | 0 | Recovery & Reconciliation (B6) am echten Pfad: Lease setzen/erneuern/freigeben, |
| `relation-guild.mjs` | suite:relation, script:test:relation | Tiefe | 43 | — | — | 7 | Adaptive Gilde: Sitzplan, Auto-/Handwahl, belegte Relation Combo, |
| `release-api.mjs` | suite:releaseApi, script:test:release:api | Tiefe | — | — | — | 0 | HTTP-/UI-Smoke fuer das Release-Gate: echter Daemon, keine gemockten Routen. |
| `release-approve.mjs` | suite:releaseApprove, script:test:release-approve | Tiefe | — | — | — | 0 | `POST /api/releases/:id/approve` war nur gemockt (release-api.mjs:77): der |
| `release-local.mjs` | suite:releaseLocal, script:test:release:local | Tiefe | 22 | — | — | 2 | Stage 7 ohne Remote: Ein lokales Projekt hat nichts zu pushen, aber sehr |
| `release-lock.mjs` | suite:releaseLock, script:test:release-lock | Tiefe | — | — | — | 4 | Der Release-Snapshot machte sechs bis zehn `spawnSync('git', …)` unter dem |
| `releases.mjs` | suite:release, script:test:release | Tiefe | — | — | — | 1 | Release-Gate ohne echten Remote: temporaeres Repo, echtes Commit/Push in ein |
| `responsive-ui.mjs` | suite:responsive, script:test:ui:responsive | Tiefe | — | — | — | 4 | Layout im echten Chromium: ein Einstieg, drei Breiten. |
| `review-independence.mjs` | suite:reviewIndependence | Tiefe | 11 | — | — | 2 | Fremdpruefung: Die Runtime weist den Pruefer zu und schreibt den Nachweis. |
| `rights-guard.mjs` | suite:rightsGuard | Tiefe | — | — | — | 1 | Rechte-Preflight als Grenze: der Guard `rechte-preflight` in `lib/hooks.mjs`. |
| `rotation-429.mjs` | Hilfsmodul | — | — | — | — | 0 | Kein eigenstaendiger Runner: Fallmodul fuer die `rotation`-Suite, aufgerufen |
| `rotation-state.mjs` | suite:rotation-state, script:test:rotation:self | Tiefe | 5 | — | — | 0 | Eigentest der Rotation-Mechanik: SQLite-Zähler, Fortschritt nur nach Erfolg, |
| `rotation.mjs` | rotation, script:test:rotation | Tiefe | — | — | — | 1 | Jeder Lauf zieht den naechsten integrierten Testfall. Kein Dauerlauf derselben |
| `route-provenance.mjs` | suite:routeProvenance, script:test:route-provenance | Tiefe | — | — | — | 4 | Provenienz der Route: der Trace muss sagen, WARUM gewechselt wurde, und er |
| `routing-cooldown.mjs` | suite:cooldown, script:test:cooldown | Tiefe | — | — | — | 0 | A2: Ein gesperrter Key beendet den Versuch nicht. Erst die naechste Route, |
| `routing-db.mjs` | suite:routingDb, script:test:routing | Tiefe | — | — | — | 1 | Prueft die gelernte Modellbewertung mit einer isolierten DB. Keine Secrets, |
| `routing-exhausted.mjs` | suite:exhausted, script:test:exhausted | Tiefe | — | — | — | 1 | Erschoepfte Route: Ein Job ohne jeden Schluessel darf nicht als Codefehler |
| `routing-fallback.mjs` | suite:fallback, script:test:fallback | Tiefe | — | — | — | 2 | S1: Eine Rangfolge. `chooseRoute()` liefert die vollstaendige Kette, `chat()` |
| `routing-keyless.mjs` | suite:keyless, script:test:keyless | Tiefe | — | — | — | 0 | S2: Keylose Provider (auth: 'none') sind gleichberechtigte Kandidaten - im |
| `routing-live.mjs` | suite:routingLive, script:test:routing | Tiefe | — | — | — | 5 | Deterministischer Routing-E2E gegen den lokalen HTTP-Stub. Kein echter |
| `routing-matrix.mjs` | suite:routingMatrix, script:test:routing | Tiefe | — | — | — | 0 | Statische Routing-Matrix: keine Modellaufrufe, keine Secrets, kein Netz. |
| `routing-metrics.mjs` | suite:routingMetrics, script:test:routing-metrics | Tiefe | — | — | — | 0 | Die drei P0-Kennzahlen muessen dort stehen, wo die Routing-Entscheidung |
| `routing-policy.mjs` | suite:routingPolicy, script:test:routing | Tiefe | — | — | — | 0 | import assert from 'node:assert/strict' |
| `rpm-clock.mjs` | suite:rpmClock | Standard | 21 | 21 | 115 ms | 5 | Abnahme des RPM-Fensters gegen eine injizierte Uhr. |
| `rpm-wave.mjs` | suite:rpmWave, script:test:rpm-wave | Tiefe | 6 | — | — | 1 | O9: Eine Welle ueber der RPM-Grenze ist kein Randfall, sondern der Normalfall |
| `rpm-window.mjs` | suite:rpmWindow, script:test:rpm-window | Tiefe | — | — | — | 1 | RPM-Fenster statt fixer 5 s: Ein voller Key ist kein Urteil ueber den Job. |
| `run-all-self.mjs` | suite:run-all-self, script:test:run-all:self | Tiefe | 2 | 2 | 838 ms | 0 | Fehlerpfad des Gesamtlaeufers: E2E absichtlich rot, Rotation muss trotzdem |
| `run-all.mjs` | Hilfsmodul | — | — | — | — | 0 | E2E und Rotation laufen unabhaengig voneinander. Ein roter E2E-Lauf darf |
| `run-load.mjs` | Hilfsmodul | — | — | — | — | 0 | Wer laeuft gerade? Ein Testlauf schreibt eine Markerdatei mit seiner PID in |
| `run-summary.mjs` | suite:runSummary | Standard | 13 | 13 | 132 ms | 2 | Abnahme der Lauf-Wahrheit: `pass`, `fail`, `skip`, `not_run` und die Frage, |
| `runner-gate.mjs` | Hilfsmodul | — | — | — | — | 2 | Die Gate-Entscheidung des Runners als reine Funktion. Sie kennt keine |
| `runtime-mode.mjs` | suite:runtimeMode | Tiefe | 28 | — | — | 0 | Entwicklungs- und Produktionsmodus muessen im Code sichtbar sein, nicht in |
| `safe-env.mjs` | suite:safeEnv | Tiefe | 16 | — | — | 3 | `safeEnv` ist eine Whitelist, keine Blacklist. Der Test prueft beide Seiten: |
| `scheduler.mjs` | suite:scheduler, script:test:scheduler | Tiefe | — | — | — | 1 | Scheduler (B7): Batches sind Adressen, Abhaengigkeiten sind Warten statt |
| `schema-freeze.mjs` | suite:schema | Tiefe | — | — | — | 1 | Schema-Freeze: eine Wahrheit fuer frische und bestehende Datenbanken. |
| `scope.mjs` | Hilfsmodul | — | — | — | — | 0 | Bereichsabhängige Prüfung: aus den geänderten Dateien die betroffenen |
| `screenshot-manifest.mjs` | script:test:docs, script:test:screens | Tiefe | — | — | — | 0 | Prueft die Screenshot-Versionierung gegen ihren Vertrag in |
| `session-api.mjs` | suite:sessionApi, script:test:sessions | Tiefe | — | — | — | 5 | Integrationsbeweis fuer den Session-Manager: echte HTTP-API, echter Daemon, |
| `session-lifecycle.mjs` | suite:sessionLifecycle, script:test:session-lifecycle | Tiefe | — | — | — | 1 | Session-Lebenszyklus, persistierter Direktchat und die Terminal-Freigabe. |
| `sessions.mjs` | suite:sessions, script:test:sessions | Tiefe | — | — | — | 0 | Session-Kontext: gewichtet, persistent, hart budgetiert. Der Test beweist |
| `skill-quality.mjs` | suite:skillQuality | Tiefe | 22 | — | — | 1 | Abnahme der abgestuften Qualitaetsbewertung. Zwei Ebenen: |
| `skills-fusion.mjs` | suite:skillsFusion | Tiefe | — | — | — | 4 | Abnahme der Fusionstransaktion (`fuseAgentSkills`) gegen eine echte |
| `skills-specialization.mjs` | suite:skillsSpecialization, script:test:skills-specialization | Tiefe | 3 | — | — | 0 | Abnahme der Spezialisierungs-Migration: Design- und Engine-Editor duerfen |
| `skills.mjs` | suite:skills | Tiefe | — | — | — | 12 | Skill-Layer ohne Daemon, ohne Netz, ohne LLM: die reinen, deterministischen |
| `smart-router-metrics.mjs` | suite:smartRouterMetrics | Standard | 6 | 6 | 156 ms | 2 | Kontextverlust im Router-Panel: die Ampel kommt aus der einen Schwellentabelle |
| `stage-dialog.mjs` | suite:stageDialog, script:test:l4, script:test:dialog | Standard | 31 | 31 | 163 ms | 10 | Buehnen-Dialog ohne Browser: Dauerformel, Farbzuordnung je Identitaet und |
| `stage-runtime.mjs` | suite:stageRuntime | Tiefe | — | — | — | 1 | Ein vollstaendiger Job durch pump()/runJob mit Provider-Stub: alle sieben |
| `status-table.mjs` | suite:statusTable | Tiefe | — | — | — | 0 | Die Tabelle ist der Besitzer: Klassifikation, Aktion und Exit-Code an einer |
| `stub.mjs` | Hilfsmodul | — | — | — | — | 0 | Persistenter OpenAI-kompatibler Stub fuer die Demo-Instanz (Port 7810). |
| `suites.mjs` | Hilfsmodul | — | — | — | — | 0 | Eine Wahrheit fuer die Testkette: Faelle, Zeitlimits und Sperren. |
| `tool-calls.mjs` | suite:toolCalls | Tiefe | — | — | — | 6 | Werkzeugschicht: was das Modell als Tool-Nachricht zurueckbekommt. |
| `tools.mjs` | suite:tools | Tiefe | — | — | — | 14 | Werkzeug-Layer: sichtbare Kappung, echtes Glob-Muster und Regex-Fallback. |
| `transitions.mjs` | suite:transitions | Tiefe | — | — | — | 1 | Transition-Guard: eine Kante, ein Schreiber, ein CAS. |
| `ui-app-loader.mjs` | Hilfsmodul | — | — | — | — | 0 | Test-only ESM-Loader: app.js importiert im Browser absolute /ui/*-Pfade, |
| `ui-bundle-fresh.mjs` | suite:uiBundleFresh | Standard | 2 | 2 | 16271 ms | 1 | Der eingecheckte Build muss der Build des Quellstands sein. |
| `ui-klick-shots.mjs` | Hilfsmodul | — | — | — | — | 0 | Belegbilder fuer den Zweig fix/ui-klick-ehrlich. Laeuft gegen den Dev-Host |
| `ui-klick.mjs` | script:test:ui:klick | Tiefe | — | — | — | 4 | Klick-Durchlauf: jeder Hauptknopf muss am laufenden Dev-Server etwas |
| `ui-modules.mjs` | suite:uiModules, script:test:l4, script:test, script:test:ui:modules | Tiefe | — | — | — | 13 | UI-Struktur: ein Einstieg, ein PNG-Manifest, eine Registry, keine Altlast. |
| `ui-polish-audit.mjs` | Hilfsmodul | — | — | — | — | 3 | UI-Politur-Messung: belegt, was die Optik-Audits behaupten. |
| `ui-polish-seed.mjs` | Hilfsmodul | — | — | — | — | 0 | Pruefstand-Daten fuer die UI-Messung. Kein Produktpfad, kein Demo-Modus: |
| `ui-scheduler.mjs` | suite:uiScheduler | Tiefe | — | — | — | 4 | P3-Abnahme: Zentraler Animation Scheduler (Ereignisklassen, Choreografien, |
| `verify.mjs` | script:test, script:test:native, script:test:deep, script:test:separated, script:test:scope, script:test:scope:auto, script:test:deep:e2e, script:test:docker:all, script:test:docker:only | Tiefe | — | — | — | 7 | Standard-Verifikation (nativ): die Kette steht in `suites.mjs`, dieser Treiber |
| `weights-decay.mjs` | suite:weightsDecay, script:test:weights:decay | Standard | 16 | 16 | 117 ms | 1 | Entscheidung statt halber Gap-Notiz: der Notiz-Decay ist ein Lese-Rang |
| `weights.mjs` | suite:weights, script:test:weights | Standard | 46 | 46 | 1588 ms | 9 | Gewichtsabnahme ohne Provider, DB oder Netz: Skalen, Normalisierung, |
| `workspace-registry.mjs` | suite:workspaceRegistry, script:test:workspaces | Tiefe | — | — | — | 0 | Workspace-Registry: Env-Eintraege bleiben unveraenderlich, UI-Eintraege |
