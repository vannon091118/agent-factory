# Parallelsicherheit der Testkette

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> Laufzeit und nicht mehr getrackt; die geprüften Kernzeilen stehen in
> `docs/audits/testkette/beleg/metrik-quelle.txt` und in der Historie (`cb495df`).


Stand: 2026-12-06. Scope: `factory/test/**`, `package.json`, `.githooks/pre-push`.
Methode: statische Hazard-Analyse plus Messläufe. Jede Aussage trägt eine
Referenz `pfad:zeile`; was nur aus dem Code folgt und nicht gleichzeitig
ausgeführt wurde, ist als **statisch** markiert. Die Rohlogs und
Messwertdateien liegen unter `docs/audits/testkette/experimente/`.

Kurzfassung: Die Kette ist **nicht** grundsätzlich seriell. Sie hat drei echte
geteilte Ressourcen — das Verzeichnis `factory/test/.tmp`, den TCP-Port 7814
und den Rotationszähler in SQLite. Alles andere ist pro Suite isoliert
(eigene Temp-Wurzel, eigener Port oder freier Port). Gemessen: sechs gemischte
Suiten 59,7 s seriell → 28,6 s parallel (2,08×), vier Daemon-Suiten 25,8 s →
11,4 s (2,27×), sechs reine Suiten 5,3 s → 3,6 s (1,46×).

## 1. Hazard-Klassen

### 1.1 Geteiltes Temp-Root `factory/test/.tmp`

`e2e.mjs` löscht das **ganze** Verzeichnis vor dem Lauf und noch einmal später:

- `factory/test/e2e.mjs:14` — `const TMP = 'factory/test/.tmp'`
- `factory/test/e2e.mjs:265` — `await rm(path.join(ROOT, TMP), { recursive: true, force: true })`
- `factory/test/e2e.mjs:1161` — dasselbe noch einmal

Unter diesem Root liegen weitere Suiten:

- `factory/test/patch-api.mjs:11` — `TMP = …/factory/test/.tmp/patch-api`, `:71` löscht nur den Unterordner
- `factory/test/pipeline-run.mjs:15` — `TMP = …/factory/test/.tmp`, schreibt `pipeline-report.json` (`:167`) und ein Log (`:178`)
- `factory/test/demo.mjs:9` — `TMP = 'factory/test/.tmp'`, `demo.db` (`:10`)
- `factory/test/docker-user-e2e.mjs:32` und `factory/test/docker-empty-workspace-e2e.mjs:21` — derselbe Root

Folge: **`e2e` und jeder andere `.tmp`-Nutzer dürfen sich nicht überlappen.**
`patch-api` ist im nativen Pflichtlauf; `pipeline-run`, `demo` und die
Docker-Fälle sind es nicht. `rotation.mjs` behauptet im Kopfkommentar noch,
es liege unter `.tmp` (`factory/test/rotation.mjs:4`), benutzt aber tatsächlich
`mkdtempSync(os.tmpdir())` (`:343`) und einen checkout-weiten State in
`os.tmpdir()` (`:17`). Der Kommentar ist veraltet; ein Schreibzugriff auf
`.tmp` war per `grep` nicht auffindbar.

### 1.2 Doppelt vergebener TCP-Port 7814

- `factory/test/delegation-loop.mjs:138` — `const PORT = 7814`
- `factory/test/release-api.mjs:10` — `const PORT = 7814`

Beide starten einen echten Daemon auf diesem Port
(`delegation-loop.mjs:438/467`, `release-api.mjs:37`). Weitere feste Ports sind
jeweils **einmal** vergeben und damit unkritisch, solange jede Suite genau
einmal läuft:

| Port | Suite | Referenz |
|---|---|---|
| 7718 | `demo` | `demo.mjs:8` |
| 7799 | `e2e` | `e2e.mjs:13` |
| 7803 | `pipeline-run` | `pipeline-run.mjs:13` |
| 7804 | `routing-live` | `routing-live.mjs:13` |
| 7806 | `session-api` | `session-api.mjs:11` |
| 7810 | persistenter Stub (nur `demo`) | `stub.mjs:5`, `demo.mjs:20` |
| 7814 | `delegation-loop`, `release-api` | siehe oben |
| 7821 | `contract-advance` | `contract-advance.mjs:13` |
| 7826 | `release-lock` | `release-lock.mjs:16` |

Der Kollisionsfall ist im Experiment **nicht** aufgefallen: im parallelen Lauf
band `release-api` den Port nach 4,1 s und war fertig, bevor der
Delegations-Daemon ihn brauchte; `delegation-loop` lief danach 40,1 s grün.
Das ist ein gewonnenes Rennen, keine Sicherheit. Beide Prozesse liegen im
selben Port-Namensraum; die Reihenfolge entscheidet, nicht das Design.

### 1.3 Rotationszähler

`factory/test/rotation.mjs:17` legt einen checkout-weiten SQLite-State ab,
`:285–300` liest und schreibt `idx`/`failed` in einer `BEGIN IMMEDIATE`-
Transaktion. Neun Fälle teilen sich diesen Zähler
(`ROTATION_CASES`, `factory/test/verify.mjs:19–29`). Die Fälle dürfen deshalb
**nie gleichzeitig** laufen, auch nicht als zwei Worker auf derselben Suite.
`rotation-state.mjs` ist davon getrennt: es setzt `FACTORY_TEST_STATE` auf eine
eigene Temp-Datei (`rotation-state.mjs:19–20`).

### 1.4 Repo-Root-Mutation durch `hierarchy.mjs`

`factory/test/hierarchy.mjs:94–99` schreibt `.env.self-repair-probe` in den
Repo-Root und löscht sie im `finally`. Das ist die einzige Root-Mutation eines
Tests. Sie kollidiert mit keinem nativen Lauf, weil der Env-Loader ausschließlich
`factory/.env` liest (`factory/lib/env.mjs:9` — `PROJECT_ENV =
path.join(WAREHOUSE, '.env')`), nicht `.env.*` im Root. Trotzdem: wer später
einen Test dazubaut, der `*.env*` im Root enumeriert, erbt hier eine Race.

### 1.5 Was **nicht** geteilt wird

- Keine Suite schreibt `factory/config.json`, `factory/data`, `factory/state`
  oder `.git`. Die Release-Suiten bauen eigene Repos unter ihren Temp-Roots
  (`releases.mjs:9–10`, `release-lock.mjs:15/40`, `release-approve.mjs:18`).
- Kein Test schreibt `factory/.env`; im Arbeitsbaum existiert keine
  (`ls` → nur `.env.example`/`.env.docker.example`).
- Jede Suite hat eine eigene Datenbank unter ihrer Temp-Wurzel, z. B.
  `.job-ledger/factory.db`, `.session-api/factory.db`, `.model-pool-test/…`.
- `hooks.mjs` arbeitet komplett in `mkdtemp(tmpdir())` (`hooks.mjs:12`).
- `patches.mjs` arbeitet in `mkdtemp(tmpdir())` (`patches.mjs:27`).
- `mission.mjs` ebenso (`mission.mjs:6`), `contract-gate.mjs` ebenso (`:9`).

## 2. Klassifikation je Suite

Legende: **frei** = eigene Ressourcen, ohne Lock parallel lauffähig;
**Lock** = parallel lauffähig, aber nur wenn die genannte Ressource exklusiv
gehalten wird; **seriell** = nicht überlappend. „dyn.“ = im Experiment
gleichzeitig mit anderen Suiten grün gelaufen (Logs unter `experimente/`).

| Suite | Klasse | Lock / Beleg | dyn. |
|---|---|---|---|
| `hooks.mjs` | frei | `mkdtemp` `hooks.mjs:12` | ja |
| `domain.mjs` | frei | liest nur `factory/contracts/output.json` `domain.mjs:32` | ja |
| `weights.mjs` | frei | reine Funktionen, kein Prozess/Port | ja |
| `patches.mjs` | frei | `mkdtemp` `patches.mjs:27` | ja |
| `graph.mjs` | frei | DOM-Shim, kein Listener | – |
| `contract-gate.mjs` | frei | `mkdtemp` `contract-gate.mjs:9` | ja |
| `job-ledger.mjs` | frei | eigene DB `.job-ledger` `:9` | ja |
| `session-api.mjs` | frei | Port 7806, eigene DB `.session-api` `:10–12` | ja |
| `model-pool.mjs` | frei | freier Port `:302–313` | ja |
| `model-pool-ui.mjs` | frei | freier Port `:298–310` | ja |
| `mission.mjs` | frei | `mkdtemp` `mission.mjs:6` | ja |
| `idle-channel.mjs` | frei | eigenes `.idle-channel-test` `:10` | ja |
| `auth-routes.mjs` | frei | freie Ports `:117`, eigene DBs `:43–44` | ja |
| `routing-metrics.mjs` | frei | freier Port `:62`, eigene DB `:14–15` | ja |
| `rpm-window.mjs` | frei | freie Ports `:63–68` | ja |
| `job-input.mjs` | frei | freier Port `:75` | ja |
| `cancel-ledger.mjs` | frei | freier Port `:69`, eigenes `.cancel-ledger` `:14` | – |
| `contract-advance.mjs` | frei | Port 7821 (einmalig), eigenes `.contract-advance` `:12` | – |
| `release-lock.mjs` | frei | Port 7826 (einmalig), eigenes `.release-lock` `:15` | – |
| `release-approve.mjs` | frei | freier Port `:109`, eigenes `.release-approve` `:18` | – |
| `route-provenance.mjs` | frei | freier Port `:112`, eigenes `.route-provenance` `:13` | – |
| `mission-markers.mjs` | frei | eigenes `.mission-markers-test` `:12` | – |
| `mission-orphan-stage.mjs` | frei | eigenes `.mission-orphan-test` `:11` | – |
| `releases.mjs` | frei | eigenes Temp-Repo `.release-test/repo` `:9–10` | – |
| `rotation-state.mjs` | frei | eigener State `:19–20` | – |
| `run-all-self.mjs` | frei | `mkdtemp` `:14` | – |
| `routing-policy.mjs` | frei | reine Policy, kein Listener | – |
| `routing-matrix.mjs` | frei | reine Matrix, kein Listener | – |
| `routing-db.mjs` | frei | eigene DB `.routing-check` `:8` | – |
| `routing-fallback.mjs` | frei | freier Stub-Port `:49` | – |
| `routing-keyless.mjs` | frei | freier Port `:46` | – |
| `routing-cooldown.mjs` | frei | freier Port `:50` | – |
| `routing-exhausted.mjs` | frei | freier Port `:60` | – |
| `routing-live.mjs` | frei | Port 7804 (einmalig) `:13` | – |
| `hierarchy.mjs` | frei* | eigenes `.hierarchy-test` `:8`; *Root-Probe `:94–99` | – |
| `sessions.mjs` | frei | eigenes `.sessions-test` `:9` | – |
| `capabilities.mjs` | frei | eigenes `.capabilities-test` `:9` | – |
| `docs-architektur.mjs` | frei | liest nur | – |
| `prompt-plan.mjs` | frei | liest nur | – |
| `evidence-s1.mjs` | frei* | schreibt `docs/evidence/S1` `:4`; nur ein Lauf gleichzeitig | – |
| `e2e.mjs` | Lock | `tmp-root` (`e2e.mjs:265`), Port 7799 | ja |
| `patch-api.mjs` | Lock | `tmp-root` (`.tmp/patch-api` `:11`) | – |
| `delegation-loop.mjs` | Lock | `port-7814` (`:138`) | ja |
| `release-api.mjs` | Lock | `port-7814` (`:10`) | ja |
| `rotation.mjs` (9 Fälle) | Lock | `rotation-block` (`:17`, `:285–300`) | – |
| `pipeline-run.mjs` | seriell | `tmp-root` + Port 7803 `:13–15` | – |
| `demo.mjs` | seriell | `tmp-root` + 7718/7810 `:8–10/20` | – |
| `pipeline-docker.mjs` | seriell | Docker-Compose + `tmp-root` `:16–18` | – |
| `docker-user-e2e.mjs` | seriell | Docker-Compose + `tmp-root` `:18/32` | – |
| `docker-empty-workspace-e2e.mjs` | seriell | Docker-Compose + `tmp-root` `:16/21` | – |

Zählung: **40 frei**, **5 mit Lock** (davon `rotation` als Neuner-Block),
**5 seriell**. Hilfsmodule ohne eigene Klasse: `daemon-fixture.mjs`,
`stub.mjs`, `docker-user-stub.mjs`, `ui-app-loader.mjs`, `cleanup-watch.mjs`,
`verify.mjs`, `run-all.mjs`.

## 3. Experimente

Harness: `docs/audits/testkette/experimente/run-group.mjs`. Er startet die
Suiten mit `node factory/test/<suite>.mjs`, sammelt stdout/stderr je Kind und
misst die Wandzeit. Kein `stdio: 'inherit'`, damit die Ausgaben nicht
interleaven. Reproduktion:

```bash
node docs/audits/testkette/experimente/run-group.mjs --group=<isolated|daemon|heavy|ports> --mode=<serial|parallel> --tag=<name>
```

### 3.1 Reine Suiten (`isolated`)

`hooks, domain, weights, job-ledger, contract-gate, patches` — 207 Prüfungen.

| Lauf | Wandzeit | Ergebnis |
|---|---|---|
| seriell | 5.329 ms | 6/6 Exit 0, 207 PASS |
| parallel 1 | 3.648 ms | 6/6 Exit 0, 207 PASS |
| parallel 2 | 3.641 ms | 6/6 Exit 0, 207 PASS |
| parallel 3 | 3.834 ms | 6/6 Exit 0, 207 PASS |

Speedup 1,46×. Die Gruppe ist zu klein und zu schnell, um den Deckel zu
heben; `hooks.mjs` (2,3 s) dominiert.

### 3.2 Daemon-Suiten mit freien Ports (`daemon`)

`routing-metrics, rpm-window, job-input, auth-routes` — 59 Prüfungen.

| Lauf | Wandzeit | Ergebnis |
|---|---|---|
| seriell | 25.810 ms | 4/4 Exit 0, 59 PASS |
| parallel 1 | 12.005 ms | 4/4 Exit 0, 59 PASS |
| parallel 2 | 11.386 ms | 4/4 Exit 0, 59 PASS |
| parallel 3 | 11.669 ms | 4/4 Exit 0, 59 PASS |

Speedup **2,27×** (bester Lauf), stabil über drei Läufe. Das ist der Beleg,
dass unabhängige Daemon-Suiten mit freien Ports sauber parallel laufen.

### 3.3 Schwere Suiten (`heavy`)

`e2e, model-pool, model-pool-ui, session-api, mission, idle-channel` —
273 Prüfungen, darunter `e2e` mit dem `.tmp`-Lock.

| Lauf | Wandzeit | Ergebnis |
|---|---|---|
| seriell | 59.674 ms | 5/6 Exit 0, `mission` 18 PASS/2 FAIL |
| parallel 1 | 28.641 ms | identisch: `mission` 18/2, sonst Exit 0 |
| parallel 2 | 29.235 ms | identisch: `mission` 18/2, sonst Exit 0 |

Speedup **2,08×**. Die zwei `mission`-FAILs sind vorbestehend und in beiden
Modi identisch (`mission.release_ready` blocked/blocked/blocked;
`mission.release_evidence` Evidenz leer) — kein Parallelartefakt. `e2e` liefert
in beiden Parallelläufen exakt 80/80; kein anderer Teilnehmer benutzt `.tmp`.

### 3.4 Portkollision (`ports`)

`delegation-loop` + `release-api` gleichzeitig:

- `delegation-loop`: Exit 0, 39 PASS, 40.141 ms
- `release-api`: Exit 1 nach 6 PASS, 4.107 ms — Ursache im Log ist die fehlende
  Chromium-Binary, **nicht** der Port. Der Daemon meldete
  `PASS release.api.daemon — port 7814`, weil er vor dem Delegations-Daemon
  band.

Damit ist die Kollision **statisch belegt** (gleicher Port, beide binden), aber
in diesem Lauf nicht eingetreten. Sie bleibt ein Rennen.

## 4. Empfehlung für den Runner

1. **Vier Worker** (gemessener Deckel; sechs wären ungeprüft). Jede Suite
   genau einmal, Ausgabe je Kind puffern und erst nach Abschluss ausgeben.
2. **Drei benannte Locks** statt einer globalen Seriell-Spur:
   - `tmp-root`: `e2e`, `patch-api` (nativ); `pipeline-run`, `demo`,
     `docker-*` nur außerhalb des nativen Laufs.
   - `port-7814`: `delegation-loop`, `release-api`.
   - `rotation` (in dieser Analyse zuerst `rotation-block` genannt): die neun
     `rotation.mjs`-Fälle als **eine** serielle Einheit; sie zählen im Summary
     weiter als neun Fälle.
3. Alles andere in den Pool. `hierarchy` und `evidence-s1` bleiben frei, aber
   `evidence-s1` nie doppelt starten.
4. Feste Ports (7718/7799/7803/7804/7806/7810/7821/7826) nicht dynamisch
   vergeben; sie sind Teil des Vertrags der jeweiligen Suite. Ein
   Preflight-`EADDRINUSE` als klare Fehlermeldung ist billiger als ein
   Health-Timeout.
5. Der Runner darf die `EXPECTED`-Zahlen nicht aus dem Parallelmodus ableiten:
   je Suite bleibt die Zahl aus `suites.mjs` (`EXPECTED`) verbindlich. Ein
   PASS-Zähler pro Kind, kein globaler Deckel.

## 5. Zeitersparnis — Rechnung mit ausgewiesenem Restrisiko

Gemessene Stichprobe (16 Suiten, 539 Prüfungen): seriell
5,329 + 25,810 + 59,674 = **90,813 s**; parallel (beste Läufe)
3,648 + 11,386 + 28,641 = **43,675 s**. Das sind **2,08×** auf der Stichprobe.

**Prognose vor dem Umbau:** Der damals dokumentierte Gesamtlauf lag bei 222 s
für 742 erwartete Prüfungen (`README.md`, alter Stand; in diesem Lauf **nicht**
am Stück gemessen). Die Stichprobe deckte davon rund 91 s ab. Der kritische Pfad
war nach den Messwerten `delegation-loop` mit 40,1 s; `e2e` mit 22,1 s; der
Rotationsblock läuft seriell daneben.

**[VERMUTUNG, damaliger Stand]** Bei vier Workern und den drei Locks wurde der
native Lauf grob bei **120–150 s** erwartet, also **70–100 s** weniger pro Lauf.

**Gemessen nach dem Umbau (06.12.2026):** Baseline **214 s** bei
`native_expected=771`; mit vier Workern **83,402 s** (`runner-hardened-parallel.log`)
bzw. **84,185 s** (`runner-gate-parallel.log`), identische `SUMMARY`/`GATE`.
Die Prognose war also zu pessimistisch. Belege und Einzelzeiten:
`runner-messung.md`. Nicht in der Rechnung: Docker-Fälle (eigener Befehl),
`gh`/Chromium-Lücken (beide in dieser Umgebung nicht vorhanden).

## 6. Offene Risiken / nicht belegt

- **Voll-Lauf inzwischen gemessen.** Fünf volle Kettenläufe (1× sequenziell,
  4× parallel) mit je 43 Einheiten und identischen Totals; siehe
  `runner-messung.md`. Die zuvor nur statisch klassifizierten Suiten sind damit
  im Verbund gelaufen, nicht jede einzeln isoliert.
- **Lastverhalten über 4 Worker hinaus ungeprüft.** Bei 6 gleichzeitigen
  Suiten können Health-Polls (80 × 100 ms in `daemon-fixture.mjs:44–54`) und
  Suite-Timeouts unter CPU-Druck kippen. Nicht getestet.
- **Reale `.env` eines Entwicklers.** In diesem Baum existiert keine
  `factory/.env`; alle gemessenen Läufe waren key-frei. Mit einer echten `.env`
  erhöht Parallelität die Zahl möglicher Live-Provider-Aufrufe. `todo.md`
  dokumentiert zwei frühere Leaks (`role.swap_job`, `cooldown.*`), die durch
  explizites Leeren der Key-Slots gefixt wurden. Ob **alle** Suiten so
  isoliert sind, ist nicht systematisch geprüft.
- **Windows/macOS.** Symlink-Verhalten (`e2e.mjs:39`), `sh`-Shim
  (`release-lock.mjs:58`) und `chmod` sind plattformabhängig; alle Messungen
  liefen auf Linux.
- **Restverzeichnisse.** `.gitignore` ignoriert nur `.tmp/`,
  `.idle-channel-test/`, `.hierarchy-test/` (`.gitignore:12–14`). Bricht ein
  paralleler Lauf ab, bleiben die übrigen `factory/test/.*`-Reste liegen; ein
  Aufräumschritt fehlt.
- **`hierarchy`-Root-Probe** ist nur deshalb unkritisch, weil der Env-Loader
  `factory/.env` liest. Ein künftiger Test, der Root-`.env*` scannt, macht
  daraus eine echte Race.
