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
**Letzter Teststand (2026-12-10):** 2.365 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.365 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.13m — 2026-12-10 — Rechte sind jetzt eine Grenze, nicht eine Ermahnung

**Der Preflight wirkte nur im Prompt**

- **Der Rechteblock stand im Prompt und in `mission_rights`, aber kein
  Werkzeug wurde daran gemessen.** Ein Modell, das seinen Rechteblock
  ignorierte, schrieb weiter: die Guards prueften Rolle, Pfad, Freigabe — nie
  die Rechte des Auftrags. Jetzt entscheidet `rechte-preflight`
  (`lib/hooks.mjs`) je Aufruf anhand der Mission des Jobs: erlaubt, gesperrt,
  offen und widerrufen sind Deny mit Grund; `write`, `test` und `artifact`
  brauchen zusaetzlich einen Pfad im erlaubten Bereich.
- **Der Widerruf war eine Pause.** Neu galt im Prompt die freundlichste Zeile,
  und ein neuer Preflight (resume, Scope-Revision) gab ein widerrufenes Recht
  zurueck. Rangfolge und Pfadpruefung stehen jetzt einmal in
  `lib/mission/tool-rights.mjs`; `revoked` schlaegt `granted`, und
  `applyPreflight` laesst einen Widerruf stehen. Der Guard liest die Zeilen bei
  jedem Aufruf — kein Neuaufbau des Laufs noetig.
- **Altbestand bleibt, ist aber sichtbar.** Ein Job ohne Mission oder eine
  Mission ohne Rechteblock behaelt das bisherige Verhalten; der Trace schreibt
  einmal je Auftrag `hook.rights_absent`. Ein Job mit Mission-ID ohne
  Missionszeile ist eine unklare Bindung und wird verweigert.
- **Ein Recht hebt keine andere Grenze auf.** Rolle, Pfadgrenze und
  `edit`-Freigabe kommen zuerst; das Deny nennt deren Grund. Lesen traegt
  bewusst keinen Pfadbereich: der Lesezaun bleibt `PROTECTED_PATHS`.
- Nachweis: `factory/test/rights-guard.mjs` (20 Pruefungen, 21 PASS-Zeilen,
  Exit 0; Tiefenlauf, nicht Gate), `hooks` 71 PASS, `preflight` 42 PASS,
  `paths-guard`, `edit-approval` 8 PASS, `tool-calls` 39 PASS,
  `docs-architektur` gruen.

**Drei rote Stellen am Gate, die nicht von dieser Arbeit kamen — aber den
Push blockierten** (jeweils auf e46106b nachgestellt):

- `promptPlan`: der Sollwert `878dab4b…` stimmte an keiner Stelle der
  Geschichte. Nachgemessen an 1210358 (dem Commit, der ihn setzte), e33b22a und
  e46106b: alle drei `3af3cc50…`. Kein Drift, ein falsch eingetragener Wert;
  neu gemessen, nicht abgesenkt.
- Registry: `nativeSum` stand auf 2438, die Summe ueber `EXPECTED` ohne
  `docker`/`empty` war am Integrationsstand 2460. `verify.mjs` verlangt
  Gleichheit. Jetzt 2481 (2460 + 21 fuer `rightsGuard`).
- `externalRoles`: neun gruene Pruefungen, dann EPERM im Aufraeumen. Ursache
  war die eigene offene DB-Verbindung des Tests (`dispatch.mjs` → `db.mjs`),
  nicht der Daemon; `closeDb()` vor dem Loeschen behebt es. Auf POSIX faellt
  das nicht auf.

## 0.0.13l — 2026-12-10 — Der Vertrag wird geprueft, das Netz ist eine Zutat

**Drei Behauptungen, drei Belege**

- **`purpose` war im Vertrag Pflicht und im Pruefer unbekannt.**
  `contracts/output.json` fuehrt `plan.step.purpose`; `planProblem` prueft
  `id`, `title`, `depends_on`, `expected_result`, `acceptance`. Ein
  Plan-Schritt ohne Zweck bestand jede Abnahme. Jetzt liest der Pruefer die
  Feldliste aus dem Katalog: `planStepFields()`. Ein neues Feld im Vertrag ist
  damit sofort Pflicht — belegt mit einem erfundenen Feld `rollback`.
- **Der Test rief echt nach draussen.** `refreshCapabilityMetadata` nimmt den
  Transport als Parameter (`fetchImpl`), die Route gab ihn aber nicht her und
  der Fehler kam als nacktes 500 `fetch failed` an. Reproduziert: ALT
  `message="fetch failed"`, `code` leer; NEU `code=capabilities.unreachable`,
  `message="NVIDIA NIM: /models nicht erreichbar (ENETUNREACH)"`. Die Route
  uebersetzt: 502 fuer `capabilities.unreachable` und `provider_error`, 409
  `no_key`, 404 `not_found`, 400 `bad_request`. Unbekannte Fehler bleiben 500.
  In `session-api` haengen 36 Pruefungen an diesem Aufruf (`post()` brach ab).
- **`runner` stand nur in Listen.** Die Cast-Tabelle war gestrichen, in der UI
  war `runner` aber Reserveplatz, Portraet und Rueckfall. Jetzt ist `runner`
  eine Rolle: `factory/roles/runner.txt`, Manager `team-lead`, Gilden-Sitz,
  Identitaet `Fenn`, Zeile in `identities.csv` und `CAST.md`.

**Weitere Vertragsluecken, gleicher Weg**

- `findingFields` war Vokabular, niemand prueft es. Neu: `findingRequired:
  ["problem"]` im Katalog, geprueft in `validateContract` (`findings[i].problem
  fehlt`).
- `required` wird generisch gelesen: ein neues Pflichtfeld im Katalog ist
  sofort Pflicht, statt bis zum naechsten Handgriff Dekoration zu sein.
- `planStages` und `stagePlan[].id` sind zwei Listen derselben Stufen; die
  Suite vergleicht beide.
- Die Zeilenzahlen in `prompt-plan.mjs` und `identities.mjs` fuehrten 39 bzw.
  17 als Zahl. Jetzt: 40 Rollen (neuer Rollentext) und `DEFAULT_IDENTITIES.length`
  statt einer Kopie.

**Neue Gate-Suiten**

- `contract-fields` (11): `purpose` fehlt/leer/gesetzt, jedes Katalogfeld
  geprueft, neues Feld geprueft, Befund ohne Problem, zwei Stufenlisten.
- `external-roles` (9): alle vier externen Rollen haben Dateien und keinen
  Manager, `dispatch_job` weist sie ab, `factory_enqueue` (MCP) und
  `POST /api/jobs` nehmen sie oben an, eine Rolle ohne Datei wird mit 400
  `feld: role` abgewiesen. Gate 35 -> 37, nativeSum 2415 -> 2435.

**Geprueft**

- `npm test`: Exit 0, `pass=851 fail=0 skip=0 not_run=0`, `run=complete`,
  `GATE pass`.
- `npm run test:docs`: Exit 0. `npm run test:deep`: Exit 0, `run=complete`,
  `GATE pass`, kein Skip; `metrics.json` aus diesem Lauf adoptiert.
- Zur Entscheidung Sonde: **keine**. Der Stub-Transport deckt den Store
  (`capabilities.mjs`, ENETUNREACH), der geschlossene Port deckt die Route
  (`session-api`, `lmstudio` -> 502 `capabilities.unreachable`).

**Nicht angefasst:** Level, XP, Preise, Gewichtung; keine Suite abgeschaltet,
keine Schwelle gesenkt, kein `try/catch` um einen echten Fehler.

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
