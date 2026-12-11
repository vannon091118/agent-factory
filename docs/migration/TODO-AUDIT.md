# TODO-Audit gegen den echten Code

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

> **Historischer Stand 2026-12-07.** Das Audit prüfte damals eine `todo.md`,
> die es so nicht mehr gibt. Die CI-Zeilen sind seit dem 08.12.2026 überholt:
> die Workflow-Dateien sind entfernt, GitHub Actions ist gestrichen. Gültig ist
> der [`docs/DOKU.md`](../DOKU.md)-Kanon, nicht diese Momentaufnahme.

Stand: 2026-12-07, Arbeitsbaum `fix/l4-verification` mit uncommitted WIP.
Auftrag: `todo.md` gegen Code, Tests und Git-Wahrheit prüfen. **`todo.md` wurde
nicht geändert.** Dieses Dokument ist der bereinigte Aufgabenstand und die
Begründung für die nächste Todo-Revision.

## Kurzfassung

| Behauptung in `todo.md` | Ist-Stand | Bewertung |
|---|---|---|
| „37 eigene `ok()`-Helfer“ | 56 Deklarationen in `factory/test/*.mjs` (`rg` unten) | **falsch/veraltet** |
| „20 eigene Daemon-Spawns“ | mindestens 30 Treffer des engen `spawn(process.execPath, [...server.mjs])`-Musters plus zentrale Fixture | **falsch/veraltet** |
| „`daemon-fixture.mjs` wird von zwei Suiten genutzt“ | `rotation.mjs`, `rotation-429.mjs` | **richtig** |
| „`pipeline-run.mjs` ohne Aufrufer“ | keine Referenz außer Doku/Inventar | **richtig** |
| „S4: `model_scores` zählt Provider-Versuche“ | Produktion schreibt nur `recordJobOutcome` aus terminalen Jobs; `job-ledger` 11/11 grün | **falsch, S4-Kern erledigt** |
| „`prepareMissionRelease` unter `missionLock` + `spawnSync`“ | Release läuft nach Lock-Freigabe; Git ist `execFile`-async | **falsch, erledigt** |
| „RPM-Fenster: kein Test prüft das“ | `factory/test/rpm-window.mjs` existiert, ist aber **rot (5 FAIL)** | **falsch; Punkt bleibt offen, aber anders** |
| „Es gibt keine CI, `.github` existiert nicht“ | `.github/workflows/skill-progression.yml` ist getrackt; `origin/main` hat zusätzlich `gate.yml` | **falsch** |
| „acht Docker-Fälle einmal echt laufen“ | acht Fälle existieren; Docker-Daemon ist hier nicht erreichbar | **offen, ungeprüft** |
| „`test-agent` endet in Docker-Pipeline `blocked/96`“ | gilt nur für `pipeline-docker.mjs`, nicht für die acht User-Fälle; nicht ausgeführt | **teilweise wahr, ungeprüft** |
| „Contract-Gate: `evidence:['x']` passiert“ | `evidenceProblem` lehnt `x` ab; `contract-gate` 30/30 | **falsch, erledigt** |
| „neun Suiten mit 158 PASS außerhalb des Gates“ | neun genannte Suiten weiter außerhalb des Gates, aber Zahl/Status veraltet; `docs-architektur` ist Pretest und derzeit rot | **teilweise wahr, Zahl falsch** |

## Neue, harte WIP-Regression (historisch, inzwischen behoben)

**War ein P0-Blocker:** `applySchema()` führt `CREATE INDEX ... sessions(purge_after)` aus,
bevor `migrate()` die Spalte auf einer Bestandsdatenbank anlegen kann. Dadurch
startet ein Daemon mit alter DB nicht mehr:

```text
Error: no such column: purge_after
    at applySchema (factory/lib/db/schema.mjs:5:4)
    at factory/lib/db.mjs:10:1
```

Beleg: Kopie von `factory/data/factory.db` in ein Temp-Verzeichnis, dann Import
von `factory/lib/db.mjs`; die echte DB hat aktuell
`id,name,project,state,budget_bytes,created_at,updated_at,workspace,release_armed,skill_outjob`,
aber weder `archived_at` noch `purge_after`.

Folgen:
- `npm run test:routing` endet rot: `FAIL live.lauf — no such column: purge_after`.
- `factory/test/routing-live.mjs` importiert `execTool` im Testprozess; damit
  wird die echte `factory/data/factory.db` geöffnet und die Migration scheitert.
- Ein laufender Daemon auf `127.0.0.1:7717` (PID 9980) war alt; ein Neustart
  scheiterte damals an derselben Stelle.
- Der Index entsteht inzwischen nach `ensureColumn('sessions', 'purge_after TEXT')`
  in `migrate()`; Session-Tests und der Gate-Lauf starten wieder mit Bestands-DBs.
  Der Befund bleibt als Zeitdokument stehen, ist aber **kein offener Blocker**.

## Detailprüfung der angeforderten Punkte

### 1. Testhygiene

Belege:

```text
rg -l "const ok = \(name, condition|function ok\(name" factory/test/*.mjs | wc -l
# 56
rg -n "spawn\(process\.execPath, \[path\.join\((ROOT|root), 'factory', 'server\.mjs'\)" factory/test/*.mjs | wc -l
# 30
rg -l "daemon-fixture" factory/test/*.mjs
# rotation.mjs, rotation-429.mjs
rg -n "pipeline-run" --glob '!node_modules/**' --glob '!*.log'
# nur MILESTONES.md, todo.md, docs/audits/testkette/*
```

Damit ist der Punkt **weiter offen**, aber die Zahlen sind zu ersetzen:
`56 ok()`-Deklarationen, mindestens `30` direkte Server-Spawns (enges Muster;
Wrapper und Import-Varianten können die Zahl erhöhen), eine Fixture für zwei
Suiten, `pipeline-run.mjs` weiter ohne Aufrufer. Die Aussage zu den sechs
`daemon_health`-Prüfungen ist nicht widerlegt, aber für die Aufgabenliste
irrelevant; sie gehört in die Chronik, nicht in die offene Liste.

Empfehlung: eine Assertion-Fassade (`factory/test/lib/assert.mjs`) und eine
Daemon-Fixture mit Ownership-/Portprüfung. Letzteres ist wichtig, weil ein
fremder alter Daemon auf einem festen Testport sonst als „bereit“ gilt; genau
das kann den obigen `purge_after`-Fehler als scheinbaren Testfehler tarnen.

### 2. S4 / `model_scores`

Belege:

- `factory/lib/job-ledger.mjs:1-4`: Job-Ergebnisse, nicht Provider-Versuche.
- `factory/lib/job-ledger.mjs:30-50`: genau ein Outcome pro terminalem Job.
- `factory/lib/scoring/ledger.mjs:172-180`: `recordJobOutcome` liest den Job
  und bildet den Score neu.
- Produktionsaufrufe: `factory/lib/orchestrator/turn/settle.mjs:65`,
  `factory/lib/orchestrator/pool.mjs:169`,
  `factory/lib/orchestrator/api/jobs.mjs:154`.
- `recordModelOutcome` wird nur noch von Tests (`routing-fallback.mjs`,
  `routing-db.mjs`, `rotation.mjs`) und als Export benutzt.
- `node factory/test/job-ledger.mjs` → **11/11 grün**; Ausgabe:
  `Ledger-Pruefungen gruen (S4: Job-Ergebnisse sind die Score-Wahrheit)`.

Urteil: **S4-Kern erledigt.** Der offene Punkt ist falsch. Zwei Folgearbeiten
bleiben legitim und sollten getrennt stehen:
1. `recordModelOutcome` entfernen oder ausdrücklich als Test-/Legacy-API
   markieren, damit kein zweiter Schreibpfad zurückkommt.
2. Pool-UI/Kalibrierung nur dann als offen führen, wenn sie wirklich noch
   fehlen; sie sind keine S4-Grundlage mehr.

### 3. `prepareMissionRelease` / Lock / `spawnSync`

Belege:

- `factory/lib/mission/advance.mjs:37-53`: `advanceMissions()` läuft im
  `withMissionLock`; die Release-Intents werden **im `.then()` nach der
  Lock-Freigabe** abgearbeitet. Kommentar 47-50 nennt genau den Grund.
- `factory/lib/release-service.mjs:98-104`: `snapshot()` läuft in
  `prepareMissionRelease`, nicht unter `withMissionLock`.
- `factory/lib/release/git.mjs:2` und `:16`: Git ist absichtlich async über
  `execFile`; `spawnSync` kommt in `release-service.mjs`/`mission.mjs` nicht
  mehr vor (`rg` leer).
- `factory/test/release-lock.mjs` existiert als eigener Regressionstest.

Urteil: **erledigt, Todo-Zeilen 272-275 sind falsch.** Die dort genannten
Zeilennummern (`release-service.mjs:162–191`, `mission.mjs:661–667`) existieren
so nicht mehr. Offen bleibt höchstens die allgemeine Beobachtung, dass ein
Snapshot weiterhin Sekunden kosten kann; er blockiert aber nicht mehr den
Mission-Lock/Heartbeat.

### 4. RPM-Fenster

Belege:

- `factory/lib/router.mjs:31-42`: Fenster ist konfigurierbar, aber nur mit
  `FACTORY_TEST_MODE=1`; sonst 60 s und Warnung.
- `factory/lib/router.mjs:201-228`: `waitMs` kommt aus dem gleitenden
  RPM-/TPM-Fenster, `keys_busy` trägt `waitMs`.
- `factory/test/rpm-window.mjs:1-5` beschreibt genau den alten 5-s-Fehler und
  den neuen Test; der Test ist in `package.json` als `test:rpm-window` und in
  `suites.mjs` als `rpmWindow` eingetragen (nicht Gate).
- Tatsächlicher Lauf:
  `node factory/test/rpm-window.mjs` → **5 FAIL**:
  `rpm.wait_from_window`, `rpm.retry_after_reported`, `rpm.cap_exit_3`,
  `rpm.cap_reason`, `rpm.cap_binds`. Die zweite Phase endet `complete/0`
  statt `failed/3`; der erwartete Trace `routing.key_wait` fehlt.

Urteil: **„kein Test“ ist falsch.** Der Punkt bleibt **offen**, aber präzise:
Der Test existiert und ist rot. Entweder ist die Wartespur nicht persistiert
oder die Testphase serialisiert die Jobs so, dass der Cap nicht greift. Das
muss mit Trace/Log belegt und der Test darf nicht als grün behauptet werden.

### 5. CI-Behauptung

Belege:

- `git ls-files .github` → `.github/workflows/skill-progression.yml`.
- `.github/workflows/skill-progression.yml` ist ein echter GitHub-Actions-
  Workflow (`npm ci`, `npm run test:progression`, Node 24).
- `origin/main` enthält zusätzlich `gate.yml`:
  `npm run test:docs`, danach `npm test`, auf Push/PR gegen `main`.
- `README.md:468` beschreibt genau diesen Skill-Workflow; nur `todo.md:433-435`
  behauptet weiter „keine CI“ und „`.github` existiert nicht“.

Urteil: **falsch und muss komplett raus.** Der fruehere lokale Branch lag hinter
`origin/main`; `gate.yml` fehlte nur deshalb im Arbeitsbaum. Nach dem Merge auf
`main` liegt `.github/workflows/gate.yml` im Baum. Die Aussage
„kein Lint-/Typecheck-Job“ kann bleiben, die Aussage „keine CI“ nicht.

### 6. Docker

Belege:

- `factory/test/suites.mjs:44-54` bzw. `DOCKER_CASES`: acht Fälle.
- `factory/test/docker-user-e2e.mjs:1-40` beschreibt den echten
  Container-/HTTP-/UI-Lauf und die Rotation.
- `docker version` scheitert hier:
  `failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine`.
- `rg "test-agent|blocked/96" factory/test/docker-user-e2e.mjs` liefert
  **keinen** Treffer. Die Aussage in `todo.md:316` bezieht sich auf
  `factory/test/pipeline-docker.mjs:195` (Prompt: Test-Agent hat absichtlich
  kein Ausführungswerkzeug und meldet `blocked/96`), nicht auf die acht
  User-Fälle.

Urteil: Der Docker-Lauf bleibt **offen/unverifiziert**, weil die Umgebung
fehlt. Die `test-agent`-Behauptung ist **zu verallgemeinert**: Sie gilt nur für
den separaten Pipeline-Smoke, nicht für die acht Docker-User-Fälle. Beide
Punkte getrennt führen.

### 7. Contract-Gate

Belege:

- `factory/lib/domain/contract.mjs`: `evidenceProblem` verlangt
  `datei:zeile`, prüft Existenz, Zeilenbereich, Symlink-Realpath und
  Arbeitsbaum; `evidence:['x']` wird mit „kein datei:zeile“ abgelehnt.
- `factory/lib/mission/gate.mjs:20-23`: Warnungen sind ab `harden`/`final-gate`
  strikt; `treeState` vererbt das über den Baum.
- `factory/lib/mission/gate.mjs:103-120`: `stageGate` prüft Evidenz, Warnungen
  und `scope`/`acceptance` für den Stufenjob.
- `node factory/test/contract-gate.mjs` → **30/30 grün**, inklusive
  `evidence.word_rejected`, `evidence.line_beyond_file_rejected`,
  `tree.child_fake_evidence_rejected`, `stage.final_gate_warning_rejected`.

Urteil: `todo.md:279` ist in den konkreten Teilen **falsch**:
`evidence:['x']` passiert nicht, und die Warnungssperre ist implementiert und
getestet. Bei `scope`/`acceptance` ist die Aussage zu grob: `stageGate` prüft
beide für den Stufenjob immer; `treeState` nimmt Blattrollen aus, die nicht
delegieren — das ist eine bewusste Regel, keine fehlende Prüfung. Was bleibt,
ist die allgemeine Grenze aus `todo.md:384-386`: Das Gate prüft formale
Auflösbarkeit, nicht semantische Relevanz der Evidenz. Diesen Punkt präzise als
**semantische Evidenzbewertung fehlt** führen, nicht als „Längencheck“.

### 8. Neun Suiten außerhalb des Gates

Belege:

- `selectSuites()` in `factory/test/suites.mjs:289-292`: Gate nimmt nur
  `suite.gate === true`.
- Aktueller Stand: **14 Gate-Suiten, 417 erwartete PASS; 44 Nicht-Gate-Suiten,
  879 erwartete PASS** (kleines Node-Skript gegen `NATIVE_SUITES`).
- Die neun genannten Skripte sind weiter nicht als Gate-Suiten eingetragen:
  `routing-policy/-matrix/-db/-live`, `capabilities`, `sessions`, `hierarchy`,
  `docs-architektur`, `prompt-plan`; einige laufen nur über npm-Skripte.
- `test:docs` ist allerdings `pretest` von `npm test`; `docs-architektur`
  läuft damit vor dem Gate und ist derzeit **6 Prüfungen rot**.
- `capabilities` ist derzeit **3 FAIL** (u. a. `capability.expired_fallback`,
  `capability.expired_no_infinity`, `capability.expired_visible_field`);
  `prompt-plan` ist **1 FAIL** (`prompt.baseline_sha256`).
- `test:sessions` bricht wegen `capabilities` ab; die Session-Suite selbst
  wurde dadurch in diesem Lauf nicht erreicht.

Urteil: Die Grundaussage „diese neun sind nicht im Gate“ bleibt **wahr**, aber
die Zahl „158 PASS“ ist nicht mehr belegt und `docs-architektur` ist kein
reiner npm-Sonderfall, sondern Pretest. Die Aufgabenzeile muss auf die
tatsächlichen Suiten und aktuellen Fehlschläge umgeschrieben werden.

## Bereinigte offene Aufgabenliste (Vorschlag für `todo.md`)

### P0 — sofort, blockiert Neustart und Session-Lifecycle

- [ ] **Schema-/Migrationsreihenfolge reparieren:** `CREATE INDEX
  sessions_purge` darf nicht vor `ensureColumn('sessions','purge_after')`
  laufen. Bestands-DB muss ohne `no such column` starten; Test mit Kopie von
  `factory/data/factory.db` und frischem Temp-Root. Beleg: `factory/lib/db/schema.mjs:5`,
  `factory/lib/db/migrate.mjs:103-104`, Reproduktion oben.
- [ ] **RPM-Test reparieren oder Code nachweisen:** `rpm-window.mjs` ist rot
  (5 FAIL); Trace `routing.key_wait` fehlt, Cap-Phase endet `complete/0`.
  Nicht als grün markieren, solange der Lauf rot ist.

### P1 — echte offene Punkte

- [ ] **Testhygiene:** 56 eigene `ok()`-Deklarationen, 30 direkte
  Server-Spawns, `pipeline-run.mjs` ohne Aufrufer. Fixture für zwei Suiten ist
  vorhanden; gemeinsame Assertion-Fassade und Daemon-Ownership fehlen.
- [ ] **Neun Suiten außerhalb des Gates:** konkrete Liste behalten, Zahlen neu
  messen; `capabilities` 3 FAIL, `prompt-plan` 1 FAIL, `docs-architektur` 6
  FAIL. `docs-architektur` ist Pretest, nicht nur npm-Sonderskript.
- [ ] **Docker:** acht User-Fälle existieren, Docker-Daemon in dieser Umgebung
  nicht erreichbar; nicht als gelaufen behaupten. `test-agent blocked/96` nur
  für `pipeline-docker.mjs` führen, nicht für die acht Fälle.
- [ ] **Semantische Evidenz:** Gate prüft Datei/Zeile/Realpath, nicht ob die
  zitierte Zeile den Contract stützt. Das ist die verbleibende Contract-Gate-
  Lücke; die alten konkreten Behauptungen (`evidence:['x']`, Warnungssperre,
  `scope` nur `SCOPE_ROLES`) sind erledigt.
- [ ] **S3:** benannte Pools mit eigenem Gewicht je (Pool, Modell) — bleibt
  offen, ist unabhängig von S4.
- [ ] **S4-Rest:** `recordModelOutcome` als Legacy-/Test-API entfernen oder
  eindeutig kennzeichnen; kein zweiter Score-Schreibpfad. S4 selbst ist
  erledigt (`job-ledger` 11/11, Produktion nur `recordJobOutcome`).

### P2 — Qualität/Roadmap, nicht als akuter Fehler tarnen

- [ ] Lint-/Typecheck-Stufe fehlt weiterhin. **CI existiert**:
  `.github/workflows/skill-progression.yml` und auf `origin/main`
  `.github/workflows/gate.yml` (Docs + `npm test`). Die alte „keine CI“-Zeile
  komplett entfernen.
- [ ] Echter Provider-/Live-Modelllauf, echte GitHub-Rechte, Docker-Cleanup-
  Fehlerpfad, Property-/Fuzz-Tests: unverändert offen, aber nicht mit dem
  falschen CI- oder S4-Kontext vermischen.
- [ ] `prepareMissionRelease` ist **nicht** mehr offen: Release läuft nach
  Lock-Freigabe, Git ist async. Höchstens Snapshot-Dauer beobachten.

## Nicht geändert

- `todo.md` wurde nicht angefasst (Auftrag).
- Keine Git-Befehle, keine Commits, keine Push-/Merge-Aktion.
- Keine Codeänderung; der P0-Blocker ist bewusst nur belegt, nicht gefixt.
