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
**Letzter Teststand (2026-12-10):** 2.388 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.388 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.13o — 2026-12-10 — Fehlerklassen: der Verlauf bleibt, der Sitz stimmt

**Zweig `fix/fehlerklassen`**, abgezweigt von `main` @ `59917a7` (#122). Kein
Rebase, kein Force-Push; der PR folgt nach #122. Repariert sind die Funde aus
dem Suchlauf „Fehlerklassen von heute“.

- **Sitz statt ID, auch beim Aufrufer.** `TeamGrowth.jsx` reicht `slot` als
  `seat` durch, `assignPortraits` liest `seat ?? slot`; `portraits` 33 → 36
  (zwei `team-lead`-Instanzen, gedrehte IDs, Zeilen mit `slot`).
- **`session-api` 39 bleibt 39.** Der Capability-Refresh am offenen Stub ist
  strikt 200; der 502-Fall bleibt der eigene Fall nach geschlossenem Stub. Kein
  Oder mehr, kein echtes Netz (`NVIDIA_BASE_URL` zeigt auf den Stub).
- **`deleteSession` löscht keine Historie mehr.** `agent_work_telemetry.job_id`
  und `progression_ledger.ref_id` werden auf NULL gesetzt, die Zeilen bleiben.
  `job_id` ist in der DDL nullable; `migrate.mjs` baut Bestands-DBs per
  Tabellen-Rebuild um (ALTER TABLE kann NOT NULL nicht entfernen).
  `session-lifecycle` 29 → 30.
- **`agents_delete_skills` löscht nur noch `agent_skills`.** `skill_impulses`
  bleibt als Lernbeleg stehen.
- **`rebuildModelScores()` löscht keine `model_scores`-Zeile mehr.** `stale = 1`
  markiert eine Zeile ohne Ledger-Basis, `writeLedgerScore()` setzt `stale = 0`;
  `loadScores()` filtert `stale = 0` — dieselbe Rangfolge wie vorher.
- **Eine Ableitung für die Tiefenmenge.** `deepSuiteCount()` in `suites.mjs`,
  gelesen von `verify.mjs` und `metrics/sync.mjs`; der Floor steht auf der
  gemessenen 112 statt auf einer zweiten Formel (86).
- **`noteDropHigh` hat einen Leser.** Gezählt werden die echten verworfenen
  Hochgewichts-Notizen aus `session.digest` (`droppedHigh`) statt eines
  Literals `null`; `weights` 41 → 43.
- **Leere Kommazeile** in `suites.mjs` entfernt; `nativeSum` 2461 → 2464.
- **`portraits` ist Gate-Teil.** `EXPECTED.portraits = 36` (im Lauf gemessen),
  38. Gate-Suite, `nativeSum` 2464 → 2500; `npm test` läuft **890/890**. Vorher
  lief die Suite nur per npm-Skript und war in keinem Lauf.
- **`skill_impulses` bleiben beim Session-Delete** stehen und verlieren nur
  `job_id` — derselbe Weg wie Telemetrie und Ledger; `session-lifecycle` prüft
  die Zeile mit `job_id = NULL`.
- **Doku berichtigt:** README (intake 96 aus `EXPECTED.intake`, Gate-Zahl als
  Verweis statt Handzahl), `MILESTONES.md` (Anker `orchestrator.mjs:700`),
  `docs/audits/weights/01-routing.md` (kein Löschpfad mehr, `stale`),
  `docs/ROADMAP.md` (Registry-Zahlen historisch datiert), `docs/ARCHITEKTUR.md`
  (Zeilenzahlen).

**Belege:** `npm test` → `GATE pass`, 890/890, `test:docs` grün. `test:deep`:
2391/2391 PASS, 0 FAIL, `not_run` 0, Rotation vollständig — Exit 1 nur wegen vier
Chromium-Suiten (`responsive`, `releaseLock`, `poolUi`, `releaseApi`), denen in
dieser Umgebung Systembibliotheken fehlen (`libX11`, `libXcomposite`, `libXdamage`
u. a.). Das ist ein Umgebungs-Skip, kein Fehlschlag.

## 0.0.13n — 2026-12-10 — Die Basis ist nachgezogen, die Arbeit ist reviewbar

**Der Zweig stand seit dem Merge von #119 auf `c613131`.** #121 (`e46106b`)
war nicht drin. Jetzt ist `main` gemergt (kein Rebase, kein Force-Push):
`factory/test/suites.mjs` fuehrt `EXPECTED.hooks` mit **71** aus #121 (22 neue
Shell-Faelle), nicht mit den alten 49.

**Zwei Kollisionen, beide von Hand aufgeloest.** Git hat `suites.mjs`
textlich sauber zusammengefuehrt; kollidiert hat der Inhalt:

| Stelle | vorher (Zweig) | #121 / `main` | jetzt |
|---|---|---|---|
| `EXPECTED.hooks` | 49 | 71 | **71** (von `main`) |
| `REGISTRY_MIN.nativeSum` | 2439 | 2438 (stale) | **2461** (gemessen) |

`main` hat `EXPECTED.hooks` auf 71 gezogen, `nativeSum` aber bei 2438 gelassen.
Der Waechter meldet dort 2460 gemessen gegen 2438 erwartet. Hier steht die
Summe aus dem Gate-Lauf nach dem Merge: 2439 (eigene Nachtraege) + 22
(Shell-Faelle) = 2461. Kein Deckel, keine Senkung.

**Gates auf dem neuen Stand:** `npm test` 852/852, `GATE pass`; `test:deep`
2388/2388, `run=complete`; `test:docs` Exit 0. `factory/lib/hooks.mjs` und
`factory-tool.mjs` sind aus #121 uebernommen, nicht angefasst.

## 0.0.13m — 2026-12-10 — Die Oberflaeche wird angesehen, der Sollwert kommt aus dem Baum

**Vier Auflagen aus dem Audit, vier Belege**

- **Das Gilden-Panel ist mit echtem Daemon angesehen.** Wegwerf-DB, ein
  Pool-Modell: 30 Sitze, 17 Rollen. Jeder Sitz traegt Rolle und Portraet, kein
  Sitz ist leer, und 30 Sitze haben 30 verschiedene Namen und 30 verschiedene
  Bilder. `runner` sitzt auf Sitz 19 (`Zephiel`, `/ui/agent-runner.png`).
  Belege: `docs/audits/ui/2026-12-10-1210358-guild-panel.png`,
  `…-guild-full.png`, `…-runner-seat.png`.
- **Zwei Sitze trugen das falsche Gesicht — in der Datenschicht.**
  `assignPortraits` sortierte nach Identitaets-ID. Damit bekam eine zweite
  Instanz derselben Rolle das Rollengesicht, und der niedrigste Sitz bekam ein
  fremdes. Jetzt sortiert die Zuweisung nach Sitz. Die Rolle `runner` hatte
  ausserdem kein Profil und zeigte den nackten Rollennamen; sie hat jetzt das
  Profil `Reserve`.
- **`prompt-plan` rechnet den Sollwert aus dem Baum.** Anzahl und Hash standen
  als Handwert im Test (zuletzt 40 Rollen, `878dab4b…`). Jetzt liegt der
  Sollwert je Rolle in `factory/test/prompt-baseline.json`, berechnet von
  `factory/tools/prompt-baseline.mjs` (`npm run prompt:baseline`); ein
  Fehlschlag nennt die Rolle statt einer Zahl.
- **Der 502-Test nimmt keinen fremden Port mehr.** Er lief gegen `lmstudio`
  (127.0.0.1:1234). Bei geschlossenem Port holte er in Wahrheit die echten
  `/models` von `api.nvidia.com` — der Endpunkt ist oeffentlich, der Test
  bewies also nichts. Jetzt zeigt `NVIDIA_BASE_URL` auf den Stub der Suite;
  die Suite schliesst den Stub, kappt alle Verbindungen, und die Route
  antwortet `502 capabilities.unreachable` mit `ECONNREFUSED` auf einem Port,
  den die Suite selbst hielt.
- **`planStepFields` ist im Prozess invalidierbar.** Der Katalog-Cache hing an
  nichts; jetzt an Pfad, Groesse und mtime (Nanosekunden).
  `plan.catalog_cache_invalidates` schreibt den Katalog um und liest die neue
  Feldliste im selben Lauf.
- **Die Pool-Zeile nennt jetzt die Rolle.** Vorher stand dort nur Provider und
  Modell; die Rolle lag im Tooltip, „jeder Sitz mit Rolle“ war im Bild also
  nicht belegt. `portraits` prueft zusaetzlich, dass der niedrigste Sitz je
  Rolle das Rollengesicht traegt und kein Sitz ein Gesicht teilt (33).

Gate 37 Suiten, 852/852, `GATE pass`; `test:deep` 2366/2366, `run=complete`.
`factory/lib/hooks.mjs` und `factory-tool.mjs` bleiben unberuehrt (fremde
Arbeit auf `fix/git-filter-tokens`).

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

