# CHANGELOG

Abgeschlossene Arbeit, neueste Version oben. Erledigte Punkte aus `todo.md`
wandern im selben Turn hierher; offene Arbeit bleibt dort. Jede Version ist ein
Anker für das, was tatsächlich im Baum liegt — kein Commit-Zähler.

## Regeln

- **Cut bei 300 Zeilen.** Was hinten herausfällt, zieht unverändert nach
  [`docs/changelog/ARCHIV.md`](docs/changelog/ARCHIV.md). Das Archiv ist
  persistent und wird nie gekürzt.
- **Parallelität:** Kollidieren zwei Arbeiten auf derselben Version, behält die
  erste `x.y.zz`, die nächste bekommt `x.y.zzb`, dann `x.y.zzc`. Der Suffix ist
  Teil der Version und wird hier genannt. Niemand renumeriert im Nachhinein.
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-10):** 2.342 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.342 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.13k — 2026-12-10 — Eine Quelle fuer Rollen, ein Test fuer den Drift

**Der Anlass**

Eine Fremdpruefung behauptete, dieselbe Menge werde an mehreren Stellen von
Hand gefuehrt. Geprueft, nicht geglaubt — und in drei von vier Punkten bestaetigt:

- **Drei Pruefrollen-Listen.** `relation/base.mjs` fuehrte neun Rollen,
  `review-independence.mjs` sechs, `contracts/output.json` vier. `reviewer` und
  `auditor` standen nur in der zweiten Liste: keine Rollendatei, kein Sitz,
  keine Identitaet. Dieselbe Rolle war je nach Leser Pruefer oder nicht.
- **21 von 39 Rollen ohne Auftraggeber.** Der Baum hatte 18 erreichbare Rollen;
  unerreichbar waren unter anderem alle fuenf Legacy-Charaktere, `main` und
  `art-director` — Figuren mit Portraet und ohne Manager.
- **MCP-Beschreibung falsch.** `factory_enqueue` sagte "sequenziell, ein
  Worker". Der Daemon arbeitet mit `config.workers` (Default 3), gesenkt durch
  freie Provider-Slots und CPU-Last (`capacityWorkers`).
- **Der Pfad in der Behauptung war falsch:** `factory/lib/hierarchy.mjs` gibt es
  nicht; die Tabelle steht in `factory/lib/domain/hierarchy.mjs`.

**Was jetzt im Baum steht**

- **Eine Quelle** (`factory/lib/role-truth.mjs`): neun Pruefrollen, jede mit
  Rollendatei. `relation/base.mjs` und `review-independence.mjs` lesen daraus;
  `contracts/output.json` fuehrt die Liste leer und nennt die Quelle. Damit
  sagen `isReviewRole` (`model-router.mjs`, `orchestrator.mjs`) und die
  Buchfuehrung (`relation.mjs`, `relation/evidence.mjs`) dasselbe.
- **Jede Rolle hat einen Auftraggeber oder einen Grund.** 17 Rollen sind in den
  Baum gehaengt (`main`, `art-director` an den Orchestrator; die fuenf
  Legacy-Charaktere an den Abteilungsmanager; `basher`, `harden`, `distill`,
  `harvest`, `kontext`, `reason`, `synthesize`, `file-picker`, `export-mapper`,
  `function-mapper` an den Teamlead). `gate`, `preflight`, `post-commit` und
  `publish` stehen mit Grund in `EXTERNAL_ROLES`: sie brauchen ein externes
  Protokoll und wuerden im Baum `blocked` liefern. 39 = 35 erreichbar + 4 extern.
- **Sitze ohne Manager entfernt** (`guild/cast.mjs`): `gate`, `preflight` und
  `publish` haben keinen Gilden-Sitz mehr. 17 Sitze, 17 Charaktere.
- **Phantom-Rolle entfernt** (`routing-policy.mjs`): `ROLE_CLASSES` fuehrte
  `test` ohne Rollendatei; die Rolle heisst `test-agent`.
- **Der Drift-Test** (`factory/test/catalog-drift.mjs`, Gate-Suite
  `catalogDrift`, 11 Pruefungen) vergleicht Rollendateien, `HIERARCHY`,
  `EXTERNAL_ROLES`, Pruefrollen, `contracts/output.json`, Charaktere, Sitze,
  Cast-Tabelle, Rollenklassen und Spezialisierungen. Vier Pruefungen bauen
  absichtlich eine Abweichung ein und verlangen, dass sie mit Ort und Rolle
  benannt wird. Er hat sofort zwei eigene Funde gemacht: den Phantom-Schluessel
  `test` in `ROLE_CLASSES` und die Cast-Zeile `runner` ohne Rollendatei.
- **MCP** beschreibt den Default: bis zu `workers` Jobs gleichzeitig (Default 3).
- **`.mailmap`**: alle Autoren-Schreibweisen zeigen auf
  `VANNON091118 <vannon.fs1993@gmail.com>`. Vorher zaehlte `git shortlog -sne`
  fuenf Identitaeten (294/194/4/2/2), jetzt eine (496). Keine Historie
  umgeschrieben, kein Force-Push.

**Zur Umgehung `factory_enqueue`**

`factory_enqueue` und `POST /api/jobs` pruefen die Rolle gegen die Rollendateien
(`listRoles`), nicht gegen `HIERARCHY`. Der Baum regelt die **Delegation**
(`dispatch_job`), nicht den Einstieg. Die vier externen Rollen sind damit als
Top-Level-Job erreichbar — genau dafuer sind sie da — und als Kind-Job nicht.

**Geprueft**

- `npm test` — Exit 0, `pass=831 fail=0 skip=0 not_run=0`, `run=complete`,
  `GATE pass`.
- `npm run test:docs` — Exit 0.
- `npm run test:deep` — Exit 0, `run=complete`, `GATE pass`, kein Skip;
  `metrics.json` aus diesem Lauf adoptiert.
- `catalog-drift.mjs` 11/11, davon vier absichtliche Abweichungen erkannt.
- `hierarchy` 51/51, `guild` 36/36, `review-independence` 11/11,
  `contract-gate` 48/48, `contract-plan` 36/36, `contract-schema` 11/11,
  `routing-policy` 9 Pruefungen, `mcp-schemas` 16/16 unveraendert gruen.

**Was ausdruecklich nicht passiert ist**

- Keine Historie umgeschrieben, kein Force-Push, keine Suite abgeschaltet,
  keine Schwelle gesenkt, kein Charakter geloescht, der in einem Ablauf
  gebraucht wird (Legacy-Rollen sind zugeordnet, nicht entfernt).
- Keine Aenderung an Levelkurve, XP, Preisen oder Gewichtung.

## 0.0.13j — 2026-12-10 — Ein fremder Daemon ist kein Umgebungsfall

**Der Anlass**

Der Tiefenlauf meldete 29 rote Prüfungen: 20 in `delegation`, 9 in
`sessionApi` — alle als `Provider nicht erreichbar (netz)` gegen einen lokalen
Stub. `loop.stub_used` zählte dabei **null** Modellaufrufe: der Stub war da und
erreichbar, nur sprach niemand mit ihm. Ursache: `session-api.mjs` und
`delegation-loop.mjs` binden feste Ports (7806, 7814) und die Suiten hielten
jede `200` auf `/api/health` für ihren eigenen Daemon. Stand dort der Rest eines
abgebrochenen Laufs mit totem Stub, antwortete die API mit 200 und jeder Job
starb an `netz` — ein Fehler, der niemandem gehörte und deshalb allen gehörte.

**Die Praemisse im Auftrag war falsch.** Es waren nicht "25 `netz`-FAILs plus 4
andere": der Lauf schrieb 29 rote Zeilen, 9 in `sessionApi` und 20 in
`delegation`, und alle haengen an derselben Ursache. Eine eigene Klasse "4"
gab es nicht.

**Was jetzt im Baum steht**

- **Der eigene Daemon ist der eigene** (`factory/test/lib/daemon-identity.mjs`):
  `portHold(port)` belegt den Port vor dem Start, `assureOwnDaemon(base, pid)`
  vergleicht die `pid` aus `/api/health` mit dem gestarteten Kind. Ein fremder
  Daemon wird mit Port, fremder PID und DB benannt; aus einem fremden Prozess
  werden nicht neun Sammelfehler aus `netz`.
- **Wächter statt Vermutung**: Port-Sonde vor dem Start und PID-Abgleich danach
  in `session-api` und `delegation-loop`; PID-Abgleich nach dem Health-Poll in
  `routing-live`, `contract-advance`, `release-lock` und `events-pipeline`.
  `release-api` hatte den `ownOnly`-Zaun bereits.
- **Der echte Fehler steht im Detail**: `job_complete` und `root_terminal`
  nennen `done.error` statt nur `failed/90`.
- **Der Waechter prueft sich selbst** (`factory/test/daemon-identity.mjs`, 6
  Pruefungen, Gate-Suite `daemonIdentity`): Port frei, Port belegt, eigener
  Daemon, fremder Daemon, kein Daemon. Ohne diese Faelle waere "fremder Daemon
  erkannt" eine Behauptung.
- **Ein Wurf ist eine Zeile, kein Stacktrace** (`events-pipeline.mjs`): der
  Waechter steht im `try`, ein neuer `catch` schreibt `FAIL events.lauf`, das
  `finally` raeumt den Server ab. Vorher lief ein Wurf am Cleanup vorbei.
- **Chromium und `gh` ohne root**: `npx playwright install chromium` und
  `node factory/tools/browser-libs.mjs --deep` holen 44 Pakete nach
  `factory/test/.browser-libs` und `gh 2.106.1` nach `~/.local/bin`; die
  Startprobe meldet `Google Chrome for Testing 156.0.8078.4`. Kein `apt`,
  kein root, kein Systemverzeichnis beschrieben.

**Geprüft**

- Reproduktion vor dem Fix: fremder Daemon auf 7806 gegen `session-api` →
  24 PASS/9 FAIL, Zeilen identisch mit dem Tiefenlauf; Port frei → 38/38.
  Fremder Daemon auf 7814 gegen `delegation-loop` → `FAIL loop.port`; Port frei
  → 39/39. `routing-live` 13/13, `contract-advance` 8/8, `events-pipeline`
  29/29 unverändert grün.
- Die vier vorher übersprungenen Suiten liefen echt: `releaseApi` 12/12,
  `responsive` 11/11, `releaseLock` 10/10, `poolUi` 3/3.
- `npm run test:deep` — Exit 0, `run=complete`, `GATE pass`, kein Skip und
  kein `not_run`. Die Zahlen und die Wandzeit stehen im Messblock und in
  `docs/audits/testkette/metrics.json`; der Lauf hat `metrics.json` adoptiert.
- **Ein Befund bleibt offen und wird nicht weggerechnet:** `routingLive`
  scheiterte in einem Pool-Lauf an `live.fallback` (12/13, Job blieb auf der
  gedrosselten Nvidia-Route), in drei Einzellaeufen danach 13/13 und im zweiten
  vollstaendigen Tiefenlauf gruen. Der Fall ist nicht behoben, sondern beobachtet:
  die Assertion haengt am 429-Pfad des Stubs, nicht an dieser Aenderung.

**Was ausdrücklich nicht passiert ist**

- Keine Suite abgeschaltet, keine Schwelle gesenkt, kein Test gelöscht, kein
  `try/catch` um einen echten Fehler.
- Keine Änderung an Levelkurve, XP, Preisen oder Gewichtung.

**Was offen bleibt**

- Echte Provider-Kalibrierung `rho_max` (mindestens 30 gebuchte Fälle je
  Provider). Steht mit Beleg in `todo.md`.
- Docker-Fälle (`docker=skip`, `empty=skip`) bleiben eigene Abnahme.

## 0.0.13i — 2026-12-10 — Der Tiefenlauf sagt jetzt die Wahrheit

**Der Anlass**

Der Tiefenlauf war viermal rot, und keiner der vier Gründe hatte mit dem Code
zu tun: kein `gh`, kein Chromium, kein Vite-Build. Statt eines ehrlichen
„nicht geprüft" gab es dafür eine Zeile `GATE pass_with_environment_gaps` — ein
grüner Haken für einen Lauf mit vier nie gestarteten Teilen. Dazu ein Test, der
an der Wanduhr hing: `rpm.cap_exit_3` scheiterte einmal mit 9049 ms statt
8000 ms, weil der Host unter Last stand, nicht weil das Verhalten falsch war.

**Was jetzt im Baum steht**

- **Sonden statt Ausreden** (`factory/test/probes.mjs`): `gh --version`, ein
  echter Chromium-Start mit leerem Kontext, `process.platform`. Jede Sonde
  liefert `ok`, `command`, `detail` und `missing`. `suites.mjs` trägt je Suite
  ein `requires` (`gh`, `chromium`, `posix`); `verify.mjs` fragt die Sonde vor
  dem Start. Fehlt das Werkzeug, ist es `skip` mit Grund und Sonde. Ist es da
  und die Suite scheitert, ist es `fail`. Werkzeug da, aber kaputt: ebenfalls
  `fail`, kein Skip.
- **`release` braucht kein `gh` mehr** (`factory/lib/release/git.mjs`): die
  Branch-Bindung wird geprüft, *bevor* `ghAvailable()` gefragt wird. Vorher kam
  `gh fehlt` vor der Bindung — ein falscher Branch wurde als fehlende Umgebung
  gemeldet. Jetzt laufen alle 20 Prüfungen ohne `gh`; die Suite wird nicht mehr
  übersprungen und die Abdeckung ist größer als vorher, nicht kleiner.
- **Vier Zahlen statt einer** (`factory/lib/run-summary.mjs`): `pass`, `fail`,
  `skip`, `not_run`, dazu `run=complete|incomplete`. `verify.mjs` schreibt
  `SUMMARY  status …` und `SUMMARY  skips=… ;` ein Lauf mit Skip endet mit
  `GATE incomplete` und Exit 1. `decideGate` hat keinen Downgrade mehr: eine
  fehlende Umgebung ist ein Skip, kein grüner Lauf.
- **Keine Messung aus einem halben Lauf**
  (`factory/tools/metrics-record.mjs`): `metrics.json` wird nur bei
  `fail = 0` **und** `skip = 0` **und** `not_run = 0` ersetzt. Sonst bleibt der
  alte Stand, und daneben entsteht
  `docs/metrics/testrun-<datum>-incomplete.md` mit Datum, Zahlen und
  Skip-Liste. `docs-metrics --from-log` verweigert ein Log ohne Statuszeile
  oder mit Skips.
- **Eine Uhr, die der Test stellt** (`factory/lib/routing/window.mjs`):
  `keyFreeAt`, `waitFrom` und `rpmPlan` bekommen `now` übergeben und lesen
  keine Uhr. Der Router liest `Date.now()` einmal pro Entscheidung.
  `factory/test/rpm-clock.mjs` schiebt die Zeit selbst vor (21 Prüfungen,
  Freigabe, Wartezeit, Deckel, 20-mal dieselbe Antwort). `rpm-window.mjs` prüft
  danach nur noch, dass der Daemon die Rechnung benutzt; der Deckel-Fall läuft
  mit einem Fenster, das den Test überdauert, statt mit 5 s.
- **Register**: `runSummary` (13) und `rpmClock` (21) sind Gate-Suiten;
  `REGISTRY_MIN` steht auf 33 Gate-Suiten und 2398 nativen Prüfungen.

**Was ausdrücklich nicht passiert ist**

- Keine Suite abgeschaltet, keine Schwelle gesenkt, kein `try/catch` um einen
  Fehler, der ein Fehler ist.
- Keine Änderung an Levelkurve, XP, Preisen oder Gewichtung in `ranking.mjs`.
- Der rote Tiefenlauf wird **nicht** adoptiert: `metrics.json` bleibt auf dem
  letzten vollständigen Stand.

**Geprüft**

- `npm test`: Exit 0, `pass=814 fail=0 skip=0 not_run=0`, `run=complete`,
  `GATE pass`.
- `npm run test:docs`: Exit 0 (175 Module, 26 UI-Module, 50 Anker).
- `npm run test:deep`: Exit 1, **ehrlich unvollständig**:
  `native_expected=2289 PASS=2255 FAIL=29 skip=4 not_run=5`,
  `GATE fail: sessionApi, delegation`. Die vier Skips nennen ihre Sonde:
  `Playwright ist nicht installiert (npm ci)` für `releaseApi`, `responsive`,
  `releaseLock`, `poolUi`. Die 25 FAILs in `sessionApi` und `delegation`
  (`Provider nicht erreichbar (netz)`) sind nicht von dieser Änderung: sie
  reproduzieren auf `b7bc1cd` in einem eigenen Worktree identisch.
- `rpm-window.mjs` zwanzigmal hintereinander: 20 von 20 Exit 0, 0 Abweichungen.

**Was offen bleibt**

- Voller Tiefenlauf auf einem Host mit `gh` und Chromium (siehe `todo.md`).
- Echte Provider-Kalibrierung für `rho_max`; die Override-Tabelle bleibt leer.
- Die Sichtprüfung der Risikozeile im Gilden-Panel macht der Auftraggeber.
