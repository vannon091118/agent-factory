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
**Letzter Teststand (2026-12-10):** 2.201 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.201 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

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

## 0.0.13f — 2026-12-10 — Messquelle versioniert, drei Waisen ins Gate

**Der Anlass**

Die Messzahlen des Gates kamen aus einem Log, das in `.gitignore` als Laufzeit
stand; `docs-metrics` pruefte damit einen Block gegen sich selbst. Drei Suiten
standen in keiner Registry oder nur im Tiefenlauf, und die Prompt-Baseline trug
einen Hash, der nie zum 39-Rollen-Stand gehoerte.

**Was jetzt im Baum steht**

- `metrics.source_tracked` prueft `metrics.json`, `sourceLog` und `sourceTime`
  gegen `git ls-files`: eine Messquelle, die nicht im Baum steht, ist keine
  Messung. Fehlt `.git`, entfaellt die Pruefung statt falsch rot zu werden.
- `promptPlan`, `authReadDefault` und `safeEnv` sind Gate-Suiten. Die Registry
  steht auf 23 Gate-Suiten und 2165 nativen Pruefungen, nachgerechnet aus
  `EXPECTED`.
- `docs/audits/testkette/ci-blocker.md` ist als historisch markiert; die
  Branches liegen als Reihenfolge mit Konfliktdateien und Abnahme vor.

**Geprueft**

- `npm test` Exit 0, `npm run test:docs` Exit 0, `metrics.source_tracked` PASS.
- Die Details der Vorgeschichte stehen in
  [`docs/changelog/ARCHIV.md`](docs/changelog/ARCHIV.md) unter `0.0.12f`.

## 0.0.13e — 2026-12-10 — Integration: alle offenen Zweige auf main

**Der Anlass**

Sieben Zweige standen offen und keiner war auf `main`: Werkzeug fuer Chromium
und `gh` ohne root, Modustrennung, zwei Rotationsfaelle, die Fremdpruefung,
der Schnitt der drei Monolithen, die Buehnen-Dialoge und die Zwischenberichte
(#102). Jeder einzelne war gruen auf seinem Stand; zusammen waren sie es
nicht, weil vier von ihnen dieselben Sollwerte, dieselben Doku-Abschnitte und
dieselben Build-Artefakte beanspruchten.

**Reihenfolge und Entscheidungen**

- `fix/chromium-gh-no-root` zuerst: es ist die Obermenge von
  `fix/chromium-browser-libs` (je Datei nur Zuwachs, `gh-bin.mjs` zusaetzlich).
  Zwei Zweige zu stapeln haette dieselbe Datei zweimal erfunden; der kleinere
  ist als Teilmenge belegt und nicht separat gemergt.
- `freebuff/baa5cda…` (Modustrennung) danach: neue Gate-Suite `runtimeMode`.
- `freebuff/3269438a…` (Rotation): `hierarchy-dedupe-second-level` prueft jetzt
  die Pflicht-Abnahme, `429-fallback-persisted` fängt den Poll-Timeout. Im
  Konflikt um `rotation-429.mjs` gilt main, weil dort echte Fehler weiter
  geworfen werden und nicht jede Ausnahme als verpasster Versuch zaehlt.
- `freebuff/cc16159e…` (Fremdpruefung): Zuweisung und Nachweis getrennt, neue
  Gate-Suite `reviewIndependence`.
- `cut/monolithen`: Relation in fuenf, DDL in sechs, Gilde in neun Module. Die
  Dateien bleiben Fassade, kein Aufrufer aendert sich. Was main waehrenddessen
  an Verhalten aenderte, ist in die neuen Module portiert, nicht verworfen:
  `tx()` um `syncGuild`, „Die Gegenprobe“ statt „Porsa“, `forum_posts`,
  `personas`, `persona_work_permits` und die zwei Trigger.
- `freebuff/3b3a904d…` (Buehnen-Dialoge): zwei Sprecher, Brief, Reduced-Motion;
  neue Gate-Suite `stageDialog`.
- `feat/berichte-stimmen` (#102): Zwischenbericht nur bei Substanz, geprueft in
  `lib/report-substance.mjs`; die README-Aussage der Verdichtung folgt der
  spaeteren Entscheidung.
- `freebuff/7240634cf6c28b8cccfd62d3` bleibt draussen: Inhalt ist ueber die
  `-r2`-Zweige schon auf main.

**Was dabei geradegezogen wurde**

- `factory/test/suites.mjs` fuehrt weiter den einen Sollwert. Jede neue Suite
  ist nachgerechnet ueber `EXPECTED` ohne Docker und Leer-Katalog, nicht
  uebernommen; drei Zweige rechneten von einem Stand vor der Tiefenabnahme.
- `factory/ui-dist/l4-app.js` ist nach jedem UI-Zweig mit `npm run build:ui`
  neu gebaut und nicht zeilenweise gemischt.
- Die Messkette ist geschlossen: `verify.mjs` endet jetzt in jedem Lauf mit
  einer `GATE`-Zeile und im Tiefenlauf mit dem Rotationsstand. Vorher existierte
  auf einem gruenen Lauf keine dieser Zeilen, deshalb konnte
  `docs-metrics.mjs --from-log` keinen Lauf einlesen — der dokumentierte Weg
  zur Messquelle war tot.
- `docs/ARCHITEKTUR.md` nennt nach dem letzten Merge die gemessene Zaehlbasis
  (164 Module, 0 Zyklen) und die Groessen der geschnittenen Module.

**Grenzen**

- Chromium und `gh` sind in dieser Umgebung nicht eingerichtet; `release`,
  `releaseApi` und `responsive` bleiben Umgebungsglauben, nicht Beleg. Der Weg
  dafuer ist `npm run test:ui:libs`.
- Docker laeuft nicht und bleibt `SKIP`; kein Gate verlangt es.

## 0.0.13d — 2026-12-10 — Tiefenabnahme als Wahrheit übernommen

**Der Anlass**

Dieser Doku-Schnitt entstand vor der Tiefenabnahme (#98) und beschrieb
deren roten Stand als aktuellen: `test:deep` Exit 1 mit
`native_expected=2053 PASS=1971 FAIL=20 not_run=62`, Rotation bei Fall 2
blockiert. Nach dem Merge gilt der gemessene Stand der Abnahme.

**Was jetzt gilt**

- `npm run test:deep` endet mit Exit 0: `native_expected=2059 PASS=2054
  FAIL=0 not_run=5`, `GATE pass_with_environment_gaps: patchCrash`. Die fünf
  nicht gelaufenen Prüfungen sind die SIGKILL-Fälle von `patchCrash`; Windows
  kann kein POSIX-Signal senden, die Suite meldet das selbst per `SKIP`.
- Die Rotation ist nicht mehr blockiert. Der Fall `hierarchy-dedupe-second-level` war rot,
  weil der Stub `acceptance` nicht mitschickte; die Abnahme hat die Ursache
  behoben, nicht den Zähler.
- `metrics.json` führt den Rotationsstand auf dem Wert des Tiefenlaufs und nennt die Quelle im
  `gate`-Feld. Wandzeit und PASS-Zahl bleiben der Gate-Lauf vom 10.12.2026,
  der in `docs/metrics/testrun-2026-12-10.log` getrackt ist.
- Drei P0-Punkte sind aus [`todo.md`](todo.md) entfernt, weil der Lauf sie
  widerlegt: die rote `prompt.baseline_sha256` (`prompt-plan` 11/11, Exit 0
  auf diesem Baum), die fehlende Trennung von Umgebung und Befund (kein
  FAIL mehr im Tiefenlauf) und die blockierte Rotation.

**Grenzen**

- Der Tiefenlauf lief auf Windows. `patchCrash` bleibt dort ungeprüft; auf
  POSIX muss er seine fünf Prüfungen liefern.
- `e2e`, `docker` und `empty` sind nicht Teil des Tiefenlaufs und haben
  eigene Kommandos.
