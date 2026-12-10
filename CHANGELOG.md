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
**Letzter Teststand (2026-12-10):** 2.325 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.325 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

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

## 0.0.13h — 2026-12-10 — Risiko sichtbar, Tail gemessen, Kalibrierung als Werkzeug

**Der Anlass**

Der Snapshot lieferte `risk` seit `0.0.13g`, die Oberfläche zeigte nichts davon.
Ein Wert, den niemand sieht, ist keine Kennzahl. Dazu zwei Zahlen ohne Beleg:
`CVAR_MIN_SAMPLES = 20` war eine runde Setzung, und für `rho_max` gab es eine
leere Override-Tabelle, aber keinen Weg, sie zu füllen.

**Was jetzt im Baum steht**

- **Risiko in der Teamzeile** (`factory/web/TeamGrowth.jsx`, `panel-logic.js`):
  `CVaR 15 % · Wilson 49 % · n 24` unter Name und Rolle, an derselben Stelle, an
  der Rang und Gilden-Score schon stehen. Kein neues Panel, keine neue Seite.
  Fehlt die Stichprobe, steht der Grund als Text da: `CVaR zu wenig Messungen
  (5/36)`, `Wilson keine Jobs` — nie `0 %`, nie ein leeres Feld, nie `–`. Prozente
  sind ganzzahlig; `Number(null)` ist 0, deshalb wird `null` ausdrücklich als
  fehlend behandelt. Das Risk-Objekt trägt dafür `wilsonLower` (vorher `wilson`)
  und `cvarMinSamples` mit.
- **Tail-Beweis** (`factory/test/analytics-tail.mjs`): 40 Zeilen durch den echten
  Buchungspfad (`recordAgentWorkTelemetry`), nicht per INSERT — gesperrt ohne
  Contract, gesperrt mit Contract-Feldern, fehlgeschlagen, dazu gute Läufe mit
  einem und mit vier Evidence-Einträgen. Ergebnis: `cvar = 0.095` gegen
  `median = 0.92`, Wilson-Untergrenze `0.5981` gegen rohe Quote `0.75`,
  Tail = 4 von 40. Synthetische Läufe durch den echten Pfad; das steht im
  Testkopf, und die Zahl steht im Audit, nicht als Betriebsmessung in der Doku.
- **Mindeststichprobe gemessen** (`factory/tools/cvar-sample-size.mjs`,
  `docs/audits/analytics/cvar-stichprobe.md`): 40 gemischte Läufe, je n der
  Abstand zum vorherigen `cvar`, Schwelle `CVAR_STABILITY_EPSILON = 0.01`. Stabil
  ab n = 36. `CVAR_MIN_SAMPLES` folgt der Messung (20 → 36); die Formel ist
  unberührt, die gewichtete Summe liest den Wert weiter nicht. Die Tabelle wird
  vom Werkzeug erzeugt, nicht abgeschrieben.
- **Gamma-Kalibrierung als Werkzeug** (`factory/lib/analytics/gamma-calibration.mjs`,
  `factory/tools/gamma-calibration.mjs`): zieht `atom_id`, `position_x` und
  `format_flags` je Provider aus der Telemetrie und schätzt `rho_max` als die
  Stelle im Raster 0 … 0.2, an der Gamma den gebuchten `quality_score` am besten
  trifft. Ausgabe mit Fallzahl, RMSE, SSE. Unter
  `GAMMA_CALIBRATION_MIN_CASES = 30` Fällen `null` mit Grund. Die Override-Tabelle
  `GAMMA_PROVIDER_RHO_MAX` bleibt leer; das Werkzeug schreibt nie hinein.
- **Register**: zwei neue Gate-Suiten (`analyticsTail`, `gammaCalibration`),
  `REGISTRY_MIN` steht auf 31 Gate-Suiten und 2364 nativen Prüfungen.

**Was ausdrücklich nicht passiert ist**

- Keine Levelkurve geändert, kein negativer XP, kein SPRT/BOCPD, keine Preise,
  keine Gewichtung in `guild/ranking.mjs`.
- Kein Backfill. Bestandszeilen behalten ihren Wert.
- Keine Kalibrierung behauptet: der Lauf gegen den Bestand fand keine Provider
  mit gemessenen Abschnitten, also bleibt der Default 0.03.
- Keine Zahlen in der Doku, die nicht aus einem Lauf kommen.

**Geprüft**

- `npm test`: Exit 0, 780 von 780, inklusive der neuen Gate-Teile.
- `npm run test:docs`: Exit 0 (173 Module, 26 UI-Module, 8 Einstiege, Anker grün).
- `npm run test:deep`: **rot in dieser Umgebung**, 2264 PASS, 4 FAIL, 23 nicht
  gelaufen (erwartet 2291). Die vier FAILs sind Umgebungsgrenzen, nicht dieser
  Umbau: `release.branch_binding` (kein `gh`), `releaseApi`, `responsive` und
  `poolUi` (kein Chromium, kein Vite-Build). `metrics.json` bleibt deshalb auf
  dem letzten grünen Stand; der rote Lauf ist verworfen, nicht übernommen.

**Was offen bleibt**

- Der volle Tiefenlauf mit `gh` und Chromium (siehe `todo.md`).
- Die echte Provider-Kalibrierung: je Provider 30 gebuchte Fälle aus echten
  Modell-Läufen; ohne API-Key gibt es sie hier nicht.
- Die Schwelle 36 liegt am Rand der 40er-Messung. Mehr Zeilen können sie
  verschieben; dann läuft das Werkzeug neu und die Konstante folgt ihm.

## 0.0.13g — 2026-12-10 — Messbare Qualität, messbarer Kontext

**Der Anlass**

Die „Qualität" eines Jobs war ein Eimer aus sieben if-Zweigen: 0.82 clean,
+0.10 Contract, +0.06 Evidence, 0.46 warn, 0.20 blocked, 0.12 Contract-Fehler,
0.08 Rest. Auf dieser Basis war jede Risikorechnung Theater, denn ein Job ohne
Contract war nur ein bisschen schlechter als ein sauberer. Die Kontextgüte
eines Prompts war gar nicht messbar: `agent_work_telemetry` kannte weder die
Position eines kritischen Abschnitts noch eine Formatveränderung.

**Was jetzt im Baum steht**

- `factory/lib/skill-quality.mjs`: abgestufte Bewertung aus Signalen. Zustand
  (clean/warn/blocked/Contract-Fehler/sonst), Contract-Gültigkeit und
  -Struktur (role/status/summary), Anzahl der Evidence-Einträge, Vielfalt der
  Evidence-Arten (path/command/test/claim/object) und ob ein Nachweis einen
  Pfad oder Begriff des Auftrags nennt. Jeder Anteil ist eine Konstante mit
  Kommentar; die Signale werden als `quality_signals` neben dem Wert gebucht.
  Monotonie ist getestet: gleicher Zustand mit mehr Evidenz ergibt nie einen
  kleineren Wert.
- `factory/lib/analytics/risk.mjs`: CVaR zum Niveau 0.10 über
  `quality_score` je Agent (Mindeststichprobe 20, darunter `null` plus Grund)
  und Wilson-Untergrenze (z = 1.96) aus `completed`/`failed`. Beides steht als
  `risk` in der Rangliste und im Snapshot; die gewichtete Summe liest es nicht.
- `factory/lib/analytics/context-gamma.mjs`: der Prompt-Bauer verortet je
  kritischem Abschnitt `atom_id`, `position_x` (0..1 relativ zur Promptlänge)
  und `format_flags` (Whitespace zusammengezogen, Casing geändert). Gamma =
  exp(-Σ priorität · rho(position) · tau(format)) mit rho(x) = rho_max·4x(1-x)
  und rho_max = 0.03, je Provider überschreibbar. Der Override ist leer: keine
  Kalibrierung ohne Messung.
- `agent_work_telemetry` trägt vier neue Spalten (`quality_signals`,
  `context_atoms`, `context_gamma`, `context_gamma_reason`), im DDL für frische
  Datenbanken und in `db/migrate.mjs` für Bestandsdateien.
- Drei Gate-Suiten: `skill-quality.mjs`, `analytics-risk.mjs`,
  `context-gamma.mjs`. Registry 29 Gate-Suiten, native Summe 2343
  (`REGISTRY_MIN`, im Gate geprüft).

**Was ausdrücklich nicht passiert ist**

- Kein Backfill. Bestandszeilen behalten ihren Wert; die alten Signale stehen in
  keiner Spalte und wären nur teilweise aus `jobs.contract` rekonstruierbar.
  Eine rückwirkende Neubewertung wäre eine Schätzung, keine Messung.
- Keine Levelkurve geändert, kein negativer XP, kein SPRT/BOCPD.
- Keine Preistabelle. Kosten bleiben Token, nicht Geld.
- Keine providerspezifischen Gamma-Werte erfunden; das ist offene Kalibrierung
  und steht so in `todo.md` und in der Systembeschreibung.

**Geprüft**

- `npm test`: Exit 0, 759 von 759, inklusive der drei neuen Suiten.
- `npm run test:docs`: Exit 0 (Architektur-Anker, Kanon, Kennzahlen).
- `npm run test:deep`: **rot in dieser Umgebung**, 2243 PASS, 4 FAIL, 23 nicht
  gelaufen. Die FAILs sind Umgebungsgrenzen, nicht dieser Umbau:
  `release.branch_binding` (kein `gh`), `releaseApi`, `responsive`, `poolUi`
  (kein Chromium, kein Vite-Build). `metrics.json` bleibt deshalb auf dem
  letzten grünen Messstand; der rote Lauf ist verworfen, nicht übernommen.
  Die drei neuen Suiten laufen auch im Tiefenlauf grün.

**Was offen bleibt**

- Gamma-Kalibrierung je Provider (Default 0.03 ist eine Setzung).
- Die Mindeststichprobe 20 für CVaR ist gesetzt, nicht gemessen.
- Der volle Tiefenlauf mit `gh` und Chromium fehlt weiter (siehe `todo.md`).
