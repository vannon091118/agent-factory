# Testkette — Redundanzanalyse

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> weiter getrackt: die Hygiene-Branch (#99) hat sie ausdrücklich als Quelle
> eingetragen, weil fünf Dokumente sie zitieren. Die geprüften Kernzeilen des
> alten Laufs stehen zusätzlich in `docs/audits/testkette/beleg/metrik-quelle.txt`.


Stand: 2026-12-06, Arbeitsbaum `freebuff/e1ba1496e17a1420bf591515`.
Scope: `factory/test/**`, `package.json`, `README.md`, `todo.md`. Keine Quellcode-Änderung.
Jede Zahl unten ist am Baum gezählt; jede Behauptung trägt `pfad:zeile` oder ist als
`[VERMUTUNG]` markiert. Wo eine Prüfung nur *so aussieht* wie ein Duplikat, steht sie in
Abschnitt 6 — nicht in der Streichliste.

## 0. Kurzbefund

Die „Testkette“ ist kein System, sondern eine 509-Zeilen-Datei mit 32 kopierten
`spawnSync`-Blöcken (`factory/test/verify.mjs:1-509`). Daneben liegen zehn npm-Skripte,
die dieselben Suiten noch einmal anders zusammenschnüren, und ein zweiter Runner
(`run-all.mjs`), den außer seinem eigenen Selbsttest niemand aufruft. Der eigentliche
Effizienzhebel ist nicht „Tests löschen“, sondern **die 32-fache Kopie durch eine Tabelle
ersetzen** und die 37-fache Kopie des `ok()`-Helpers durch einen Import. Dazu kommen 20 eigene Server-Spawns in
19 Dateien, obwohl `daemon-fixture.mjs` genau dafür existiert und von genau zwei Suiten
(`rotation.mjs`, `rotation-429.mjs`) benutzt wird.

## 1. Kettenlandkarte (was `npm test` wirklich fährt)

`npm test` → `node factory/test/verify.mjs` (`package.json:11`). `verify.mjs` startet
**32 Kindprozesse** nacheinander (`grep -c "^const .* = run(" → 32`), alle mit
`spawnSync` (`verify.mjs:108-121`), kein einziger parallel. Erwartet werden **34
EXPECTED-Einträge** (`verify.mjs:43-79`), 69 Stellen lesen daraus (`grep -c "EXPECTED\." →
69`). Die berechnete native Summe ist heute **764 + 7 Selbsttests = 771** — nicht 742
(README) und nicht 746/768 (todo). Siehe Abschnitt 5.

Was **nicht** in `npm test` läuft, obwohl es Testdateien sind (Beleg: kein Treffer in
`verify.mjs`):

| Suite | Prüfungen | einziger Aufrufer | Gate-Relevanz |
|---|---|---|---|
| `routing-policy.mjs` | 11 + 15 asserts | `test:routing` (`package.json:24`) | nein |
| `routing-matrix.mjs` | 7 | `test:routing` | nein |
| `routing-db.mjs` | 7 | `test:routing` | nein |
| `routing-live.mjs` | 13 | `test:routing` | nein |
| `capabilities.mjs` | 37 | `test:sessions` (`package.json:53`) | nein |
| `sessions.mjs` | 16 | `test:sessions` | nein |
| `hierarchy.mjs` | 32 | `test:hierarchy` | nein |
| `docs-architektur.mjs` | Doku-Drift | `test:docs` (`package.json:12`) | nein |
| `prompt-plan.mjs` | 11 | `test:prompt-plan` (`package.json:13`) | nein |
| `evidence-s1.mjs` | 10 | `evidence:s1` | nein (Beweislauf) |
| `demo.mjs`, `pipeline-run.mjs`, `pipeline-docker.mjs` | Demo/Pipeline | eigene Skripte | nein |

Der Pre-Push-Hook fährt ausschließlich `npm test` (`.githooks/pre-push:6`). Damit sind
**~150 Prüfungen außerhalb des Gates**, darunter die Architektur-Zählung
(`routing-policy`, `routing-matrix`, `routing-db`) und die komplette
Delegations-/Hierarchie-Suite. Das ist keine Redundanz, sondern ein Loch — und der
Grund, warum „die Kette ist grün“ und „der Push ist erlaubt“ nicht dasselbe sind.

## 2. R1 — Ketten-Definitionen, die niemand braucht (oder die doppelt sind)

| Fund | Beleg | Bewertung |
|---|---|---|
| `test` und `test:native` sind byte-identisch | `package.json:11` vs `:14` | 0 zusätzliche Coverage, 1 Alias zu viel |
| `test:patches` wiederholt exakt die drei Spawns aus `verify.mjs` | `package.json:43` vs `verify.mjs:146-176` | zwei Definitionen derselben Kette; `graph`-Erwartung ist bereits gedriftet (todo `15` vs `EXPECTED.graph: 22`) |
| `test:sessions` bündelt drei Suiten, von denen `verify` nur `session-api` fährt | `package.json:53`, `verify.mjs:391` | Mini-Kette mit anderem Umfang als das Gate |
| `test:routing` bündelt vier Suiten, die `verify` gar nicht kennt | `package.json:24` | vierte Definition von „routing testen“ neben `test:fallback`, `test:keyless`, `test:cooldown`, `test:exhausted` |
| `test:docker:all` / `test:docker:only` sind nur Flags desselben Runners | `package.json:15-16` | legitim, aber ein weiterer Einstieg in dieselbe Datei |
| `run-all.mjs` (30 Zeilen) wird **nur** von `run-all-self.mjs:22` gestartet | keine Referenz in `package.json`, README-Aufruf, Hook | ein Runner als Fixture für seinen eigenen Test; sein Versprechen („zweiter Teil läuft auch bei rotem erstem“) erfüllt `verify.mjs` strukturell selbst: `run()` setzt `failed = true` und kehrt zurück (`verify.mjs:126-133`), `process.exit` gibt es nur am Dateiende (`:509`) |

**Konsolidierung:** eine Tabelle als einzige Wahrheit, `verify.mjs --only patches,graph,patch-api`
statt drei npm-Mini-Ketten. `run-all.mjs` + `run-all-self.mjs` (75 LOC, 2 PASS) in einen
Selbsttest des echten Runners überführen. Coverage-Verlust: nein, *wenn* die zwei
Aussagen (Kind 2 startet nach rotem Kind 1; Gesamt-Exit ≠ 0) gegen `verify`'s `run()`
neu formuliert werden. Risiko: mittel, weil die Gate-Summe angefasst wird.

## 3. R2 — Bootstrap-Kopien (der größte LOC-Block)

| Muster | Vorkommen | Beleg | Ersatz |
|---|---|---|---|
| identischer `ok()`-Helper (6–7 Zeilen) | **37 Dateien** (35× `const ok = (name, condition, detail = '')`, 2× `function ok(...)`) | z. B. `routing-fallback.mjs:25-31`, `job-ledger.mjs:19-25`, `mission-markers.mjs:20-23` | `import { ok } from './lib/assert.mjs'` |
| TMP-Verzeichnis + `FACTORY_DATA_DIR`/`FACTORY_DB` + `rm`/`mkdir` | **32 Dateien** | `routing-fallback.mjs:13-17`, `routing-keyless.mjs:11-15`, `job-ledger.mjs:10-14` | `prepareTmp('name')` |
| eigener `freePort()` | **11 Dateien** | `routing-exhausted.mjs:33-39`; `daemon-fixture.mjs:9-18` exportiert ihn bereits | Import statt Kopie |
| handgerollter Daemon-Lebenszyklus (spawn + Health-Poll + SIGTERM/SIGKILL) | **19 Dateien** mit eigenem `spawn(process.execPath, [... 'server.mjs'])**, 20 Spawns (e2e dreimal) | `auth-routes:64`, `cancel-ledger:112`, `contract-advance:84`, `delegation-loop:467`, `e2e:329/1192/1264`, `evidence-s1:111`, `job-input:80`, `model-pool-ui:328`, `model-pool:56/108`, `patch-api`, `release-api`, `release-approve`, `release-lock`, `route-provenance`, `routing-exhausted`, `routing-live`, `routing-metrics`, `rpm-window`, `session-api` | `daemon-fixture.mjs:20-74` wird nur von `rotation.mjs` und `rotation-429.mjs` benutzt (`grep -l daemon-fixture` → 2) | `startDaemon()` überall |
| Pool-Seeding über `POST /api/config/models` | **16 Dateien** | `grep -rl "config/models"` | `seedPool(base, [...])` |
| `*.daemon_health`-Prüfung als eigener PASS | **7 Dateien**, davon **6× `ok(…, true)`** ohne jede Bedingung | `cancel-ledger.mjs:122`, `job-input.mjs:102`, `release-approve.mjs:181`, `release-lock.mjs:175`, `routing-exhausted.mjs:87`, `routing-metrics.mjs:89`; nur `contract-advance.mjs:116` prüft `healthy` | Fixture pollt bereits `/api/health` (`daemon-fixture.mjs:44-53`); sechs „Tests“, die `true` behaupten, sind keine |
| `json()`-Fetch-Wrapper | mehrere | `routing-exhausted.mjs:41-45`, `routing-metrics.mjs` | `fetchJson()` |

Gezählte Ersparnis, konservativ:

- `ok()`: 37 × 6 Zeilen ≈ **220 LOC** → 37 Importe (0 netto) = ~220
- TMP/Env: 32 × 3 Zeilen ≈ **95 LOC**
- `freePort`: 11 × 7 ≈ **75 LOC** → 1 Import = ~70
- Daemon-Lifecycle: 8 Suiten × ~35 Zeilen ≈ **280 LOC**
- Seeding/JSON: 16 × ~6 ≈ **95 LOC**

Summe ≈ **760 LOC** von 14.077 Testzeilen (5,4 %), ohne eine einzige Assertion anzufassen.
Das ist die Sorte Aufräumen, die der Nutzer meint: ein paar Zeilen ersetzen viele.

## 4. R3 — Assertions, die dieselbe Invariante mehrfach prüfen

| Invariante | Prüfungen | Beleg | Urteil |
|---|---|---|---|
| Daemon antwortet auf `/api/health` | 7× eigener PASS, davon 6× hart `true` | siehe R2 | **keine Prüfung, sondern Dekoration**: `ok('…daemon_health', true, …)` kann nicht rot werden. Streichen kostet 0 Coverage und 6 Schein-PASS in der Summe |
| „kein Key ⇒ Exit 3, kein Codefehler“ | `exhausted.exit_3` **und** `rpm.state/exit` | `routing-exhausted.mjs:112`, `rpm-window.mjs:254` | **kein Duplikat**: verschiedene Ursachen (leere Kette vs. RPM-Fenster). Stehen lassen |
| Session-Digest-Budget | `session.digest_bounded`, `session.digest_tiny_header`, `session.rebudget*` **und** `session.api.digest_budget`, `session.api.digest_content` **und** `capability.compression_rebudget` | `sessions.mjs`, `session-api.mjs`, `capabilities.mjs` | teilweise redundant, aber drei Layer (Domain, HTTP, Capability). Zusammenlegen würde Transportprüfung verlieren → **nicht empfohlen** |
| Route-Trace-Grund | `provenance.advance_reason`, `retry_reason`, `fallback_trace` **und** `advance.*` **und** `live.fallback_trace` | `route-provenance.mjs:120-180`, `contract-advance.mjs:120-160`, `routing-live.mjs` | Setup doppelt (Daemon + Stub + Pool), Aussagen verschieden. **Merge der Suiten** sinnvoll, nicht der Assertions |
| Pool-Gewicht wirkt | `pool.weight_selects` **und** `ui.route_uses_model` / `ui.weight_saved` | `model-pool.mjs`, `model-pool-ui.mjs` | Layer-Duplikat (HTTP vs. DOM). Behalten; UI-Drawer ist ein eigener Bruchpunkt |
| Missions-CAS vs. Orphan-Stage | `marker.*` (16) **und** `orphan.*` (7) | `mission-markers.mjs`, `mission-orphan-stage.mjs` | identischer Bootstrap (`init()` + `startMission`), verschiedene Zeitpunkte. **Ein Prozess statt zwei** möglich |

Konkreter Merge-Kandidat mit Rechnung: `mission-markers.mjs` (225 Zeilen, 16 PASS) +
`mission-orphan-stage.mjs` (109 Zeilen, 7 PASS) teilen sich Env-Block und
Orchestrator-Init. Ein gemeinsames `mission-invariants.mjs` spart ~30 Setup-Zeilen und
einen Prozessstart (~0,5–1 s, gemessen: `mission-orphan-stage` 1,76 s gesamt).

**Technische Warnung gegen vorschnelles Zusammenlegen der Routing-Mikrosuiten:**
`routing-fallback`, `routing-keyless`, `job-ledger` und Co. setzen `process.env` *vor*
dem dynamischen Import der Libs (`routing-fallback.mjs:15-17` vs `:55-58`). Ein Merge in
eine Datei würde den Modul-Cache und die DB-Verbindung teilen — die Fälle würden sich
gegenseitig verseuchen. Diese Suiten sind pro Prozess isoliert **by design**. Der
richtige Hebel ist Parallelität im Runner, nicht Datei-Merging. `[VERMUTUNG]` für den
genauen Kollisionseffekt; belegt ist nur das Import-Zeit-Muster.

## 5. R4 — Dieselbe Zahl an vier Stellen, drei verschiedene Wahrheiten

| Ort | Zahl | Beleg |
|---|---|---|
| Baum, berechnet | `native_expected = 764`, mit Selbsttests **771** | `verify.mjs:43-79`, 34 Einträge; `ROTATION_CASES.length = 9` |
| README | „erwartete native Summe **742**“ | `README.md:288` |
| Archiv (Gewichtssystem) | „native Erwartung **746**“ | `MILESTONES.md`, Abschnitt „Dieser Auftrag: ein Gewichtssystem statt fünf Zahlenzoos“ |
| Archiv (Standardlauf) | „native Erwartung **768**“ | `MILESTONES.md`, Abschnitt „Standardlauf nach UI-/Gate-Batch (2026-12-06)“ |
| Archiv (Patch-Bundles) | `graph` **15** PASS | `MILESTONES.md`, Abschnitt „Dieser Auftrag: Patch-Bundles, atomare Patch-Schnittstelle“ — `EXPECTED.graph` ist **22** (`suites.mjs`) |

Das ist der teuerste Redundanzposten, weil er nicht nur Platz kostet, sondern
Vertrauen: drei Dokumente behaupten drei verschiedene Wahrheiten über denselben Lauf.
`EXPECTED` ist die einzige berechnete Quelle (`verify.mjs:486-492`) — der eigene Kommentar
in `verify.mjs:80-82` behauptet genau das („nicht in Prosa vier Zahlen“), während genau
das passiert; README und todo
sollten die Zahl **nicht** nacherzählen, sondern auf die SUMMARY-Zeile verweisen.

## 6. Sieht doppelt aus, ist es nicht (nicht anfassen)

- `exhausted.exit_3` vs. `rpm-window` Exit 3 — verschiedene Ursachen, siehe oben.
- `patches.mjs` (Engine) vs. `patch-api.mjs` (HTTP) — gleiche Begriffe, andere Schicht;
  die API-Suite prüft Origin-Guard, Fingerprint und Idempotenz über echtes HTTP.
- `model-pool.mjs` vs. `model-pool-ui.mjs` — Server vs. Drawer-Code; ein gebrochener
  Selektor ist kein Serverfehler.
- `releases.mjs` vs. `release-approve.mjs` vs. `release-lock.mjs` — Gate, Freigabe-Handler
  und Sperr-Snapshot sind drei verschiedene Bruchpunkte.
- `e2e.mjs` vs. `routing-live.mjs` — `e2e` prüft den Daemon end-to-end, `routing-live`
  den Live-Pfad mit Stub und Trace. Überlappung bei `spawn_model`/`trace_route`, aber
  `routing-live` läuft gar nicht im Gate; erst ins Gate holen, dann über Streichen reden.

## 7. Konsolidierungsliste (priorisiert nach Zeit/LOC, nicht nach Geschmack)

| # | Ersetzt | Durch | LOC − | Zeit − | Coverage-Verlust | Risiko |
|---|---|---|---|---|---|---|
| 1 | 32× `run()`+`EXPECTED`-Block in `verify.mjs` (~416 Zeilen) | eine `suites`-Tabelle + 25-Zeilen-Loop, `--only`/`--jobs` | ~330 | Parallelität erst dadurch möglich | nein | mittel |
| 2 | 37× `ok()` | `test/lib/assert.mjs` | ~220 | ~0 | nein | niedrig |
| 3 | 32× TMP/Env-Block | `prepareTmp()` | ~95 | ~0 | nein | niedrig |
| 4 | 8 stark handgerollte Daemon-Lifecycles (19 Dateien spawnen selbst) | `daemon-fixture.startDaemon()` | ~280 | ~0 direkt, aber weniger Hänger | nein* | mittel |
| 5 | 32 Prozessstarts (1,4–2,2 s jeder, gemessen) | begrenzter Worker-Pool im Runner | 0 | **~45–60 s** `[VERMUTUNG]` | nein | mittel |
| 6 | `test:patches`/`test:sessions`/`test:routing` | `verify --only …` | ~0 | 0 | nein | niedrig |
| 7 | `test:native` | löschen (Alias) | 1 | 0 | nein | niedrig |
| 8 | `run-all.mjs` + `run-all-self.mjs` | Selbsttest gegen `verify.run()` | ~60 | ~0,5–1 s | nein, wenn 2 Checks portiert | mittel |
| 9 | 7× `daemon_health` | eine Fixture-Prüfung | ~10 | 0 | nein (Diagnose bleibt) | niedrig |
| 10 | `mission-markers` + `mission-orphan-stage` | ein `mission-invariants.mjs` | ~30 | ~0,5–1 s | nein | mittel |

\* Fixture muss die Optionen der handgerollten Starts abdecken (eigene `env`, Neustart,
`stdio`-Log). Das ist Arbeit, keine Magie — aber sie existiert schon zu 80 %.

Messbasis für Zeile 5: `routing-fallback` 1.482 ms, `job-ledger` 1.478 ms,
`mission-orphan-stage` 1.756 ms, `routing-exhausted` 2.159 ms (je 6–11 PASS, einzeln
gemessen). Ein Lauf mit 32 solchen Starts hat allein ~45–60 s Prozess- und
Init-Overhead; die 222 s aus `README.md:287` sind damit zu ~25 % reine Startzeit.
Ob Parallelität die Suite wirklich verkürzt, muss der Runner-Lauf zeigen — hier ist es
eine Rechnung, kein gemessener Gewinn.

## 8. Offene Punkte / nicht belegt

- Die 222 s aus dem README sind **nicht** in diesem Lauf nachgemessen; die
  Einzelmessungen oben sind es. `[nicht belegt]` ist die Gesamtlaufzeit des aktuellen
  Baums.
- Ob `factory/test/.<name>`-Verzeichnisse bei parallelen Suiten kollidieren, ist hier
  nicht geprüft; die Namen sind pro Suite verschieden, aber `patch-api` und `patches`
  arbeiten zusätzlich mit Temp-Roots außerhalb. `[VERMUTUNG]`: unkritisch, muss der
  Parallel-Safety-Batch belegen.
- `capabilities.mjs`/`sessions.mjs`/`hierarchy.mjs` liegen außerhalb des Gates. Ob das
  Absicht ist, steht nirgends begründet; `README.md:260-300` listet sie als
  „Bevor du die Roboter losschickst“-Befehle, der Hook fährt sie nicht.
- `run-all.mjs` könnte absichtlich als Minimal-Fixture bleiben (dann Kommentar
  „Fixture, kein Produktionsrunner“). Diese Entscheidung ist eine Produktfrage, keine
  Testfrage.
