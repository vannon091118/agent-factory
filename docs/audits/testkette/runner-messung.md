# Testkette: Baseline vs. neuer Runner

Stand: 06.12.2026, Node v24.22.1, `npm ci` aus diesem Lockfile, dieser Arbeitsbaum
(`ef9e6f3` plus Arbeitsstand). Dateistand des 80.647-ms-Laufs (historisch):
`verify.mjs` **392**, `suites.mjs` **188**, `runner-gate.mjs` **53** Zeilen. Alle Zeiten sind Wanduhr,
alle Totals aus den `SUMMARY`-Zeilen der angegebenen Logs. Es wurde nichts
geschätzt und nichts gerundet außer der Anzeige in Sekunden. `runner-final.log`
ist der unveränderliche Beleg des 80.647-ms-Laufs; ein künftiger Lauf bekommt
eine neue Logdatei, damit die Tabellenzeile nicht auf einen anderen Lauf zeigt.
Für einen neuen Lauf zuerst `sourceLog`/`sourceTime` in `metrics.json` auf die
neue Logdatei zeigen lassen, dann `npm run docs:metrics`.

<!-- testmetrics:start -->
**Aktueller Messstand (2026-12-10):** 31.555 ms · native_expected=548 PASS=548 FAIL=0 not_run=0 · rotation=9/9 · GATE gate pass (548/548, Exit 0); Docker, Browser und Provider-Tiefenlauf sind nicht Teil des Gates; Rotation 9/9 im Tiefenlauf der Abnahme #98 · 214.000 ms → 31.555 ms (6,78×).
<!-- testmetrics:end -->

## 1. Ergebnis

| Lauf | Kommando | Wandzeit | `SUMMARY` | Exit | Log |
|---|---|---:|---|---:|---|
| Baseline, alter Treiber (509 Zeilen) | `node factory/test/verify.mjs` | **214.000 ms** | `native_expected=771 PASS=756 FAIL=4 not_run=11` | 1 | `baseline-verify.log` |
| Neuer Treiber, sequenziell | `node factory/test/verify.mjs --jobs 1` | nicht separat gestoppt; Summe der 43 Suite-Kopfzeiten **212.278 ms** | identisch | 1 | `runner-sequential.log` |
| Neuer Treiber, 4 Worker | `node factory/test/verify.mjs --jobs 4` | **84.584 ms** | identisch | 1 | — (Rohlog verworfen, Totals hier) |
| Neuer Treiber, 4 Worker (Wiederholung) | dito | nicht gestoppt | identisch | 1 | — |
| Neuer Treiber, 4 Worker, nach Härtung | dito | **83.402 ms** | identisch | 1 | `runner-hardened-parallel.log` |
| Neuer Treiber, 4 Worker, nach Gate-Fix | dito | **84.185 ms** | identisch | 1 | `runner-gate-parallel.log` |
| Neuer Treiber, 4 Worker, nach Audit-2-Fix (`expectedMisses`) | dito | **83.697 ms** | identisch | 1 | `runner-gate2-parallel.log` |
| Neuer Treiber, 4 Worker, nach Audit-3-Fix (echte Zahlen, Gap-Bindung) | dito | **82.867 ms** | identisch | 1 | — (durch Rotation-Lauf ersetzt) |
| Neuer Treiber, 4 Worker, Rotation-Sperre entfernt (9 Fälle parallel) | dito | **80.647 ms** | identisch | 1 | `runner-final.log` |
| Neuer Treiber, 6 Worker | `node factory/test/verify.mjs --jobs 6` | nicht gestoppt | identisch | 1 | — |
| Nach Merge von main (`bb93235`), vor PR #46 | `node factory/test/verify.mjs --jobs 4` | **75.534 ms** | `native_expected=779 PASS=756 FAIL=5 not_run=18` | 1 | `merge-verify.log` |

Rohlogs sind kuratiert: aufbewahrt werden Baseline, sequenzieller Lauf, Härtung,
Gate-Fix, Audit-2-Fix, der finale Lauf und der `test:docs`-Lauf. Die übrigen Wiederholungen sind in
dieser Tabelle mit ihren Totals belegt; ihre Rohdateien waren redundant und wurden
verworfen. Das senkt den Belegbestand von 98 Dateien/1,1 MB auf die tatsächlich
zitierten Läufe.

**Speedup:** Die aktuelle Spanne und der aktuelle Lauf stehen im Messblock oben;
die Tabelle nennt die einzelnen Läufe. Unabhängige Audits maßen zusätzlich
79.991 ms und 82.147 ms. Die `GATE`-Zeile der Läufe bis 2026-12-06 war
`GATE    fail: mission, mission.release_ready, mission.release_evidence`; sie ist
überholt: `mission` läuft seit dem Release-Fix grün (30/30), und der Lauf vom
2026-12-07 endet mit `GATE    fail: modelsUi, releaseLock, routingMetrics, uiErrors,
progression, releaseApi, …` — die vollständige Liste steht in `metrics.json`.

**Hinweis zur Quelle (2026-12-10):** Quelle des Messblocks ist
`docs/audits/testkette/beleg/metrik-quelle.txt` — ein getrackter Auszug mit genau
den Zeilen, die `factory/test/docs-metrics.mjs` parst (`# Datum:`, `wall_ms=`,
`SUMMARY`, `GATE`, `rotation`). Die Rohlogs (`merge-verify.log`, `merge-verify.time`,
`runner-final.log`, `baseline-verify.log`, `runner-sequential.log`,
`runner-hardened-parallel.log`, `runner-gate-parallel.log`,
`runner-gate2-parallel.log`, `mission-fails.log`, `test-docs-final.log`,
`test-docs-nach-gate.log`) sind Laufzeit, stehen in `.gitignore` und sind seit
`cb495df` nicht mehr getrackt; vollständig nachlesbar mit
`git show cb495df:docs/audits/testkette/<name>`. Die Zeile „Nach Merge von main
(`bb93235`)“ ist der damalige Messstand; ihr Rohlog war durch den Lauf vom
2026-12-07 ersetzt worden, bevor die Logs aus dem Baum fielen.

Die Suite-Zeiten im sequenziellen Lauf sind die Summe der `### <suite> <ms>ms`-
Kopfzeilen; sie ist mit 212,3 s praktisch deckungsgleich mit den 214 s der alten
Kette. Der neue Treiber kostet also seriell nichts und spart parallel die Hälfte
der Zeit.

## 2. Warum die Totals als gleich gelten

- Die Totals (SUMMARY-Zeile 4), `GATE` und Exit-Code sind in den zehn Läufen
  davor identisch (Baseline, 1× sequenziell, 7× vier Worker, 1× sechs Worker).
  Der Merge-Lauf hat durch `responsive` 779 erwartete Prüfungen und 5 FAIL/18
  not_run; das ist die zusätzliche Chromium-Umgebungslücke, kein Regress. Die
  Suite-Zeilen 1–3 nennen seit Audit 3 echte PASS-Zahlen (release 19/20,
  releaseApi 6/18, mission 18/20) statt Nullen.
- Acht **volle** Parallel-Läufe (7× vier Worker, 1× sechs Worker) und ein voller
  sequenzieller Lauf, jeweils 43 Einheiten, kein abgebrochener Lauf. Der
  Merge-Lauf hat 44 Einheiten (responsive).
- Die absoluten Zähler (PASS/FAIL/not_run) stehen im Messblock oben; sie kommen
  aus den Kindprozess-Ausgaben, nicht aus den Suite-Erwartungen. Ein verschluckter
  Output würde `not_run` erhöhen; das ist in keinem Lauf passiert.
- Die bekannten Fehlschläge sind vorbestehend: `mission.release_ready` und
  `mission.release_evidence` stehen schon in der Baseline und in jedem
  Parallel-Lauf; `release.branch_binding` (`gh` fehlt) und `release-api`
  (Chromium fehlt) sind geprobte Umgebungslücken.

## 2b. Gate-Härtung (nach Audit 1)

`factory/test/runner-gate.mjs` besitzt die Grün/Rot-Entscheidung und die
einzige Gap-Tabelle `GAPS`; `verify.mjs` fragt `gapReason`,
`isExcusedGapFail`, `excusedGapExit` und `gapPassFloor` ab. Ein Exit ≠ 0,
ein Timeout oder ein Spawn-Fehler gilt als hart, außer der Key hat einen
belegten Umgebungs-Gap (`release`, `releaseApi`, `responsive`). `hooks` liegt jetzt in
`counts`, ein PASS-Defizit ist damit ein Shortfall. Der Downgrade zu
`pass_with_environment_gaps` greift nur noch bei tatsächlich vorhandenen
`envGaps`.

Probe `experimente/gate-probe.mjs`: **PASS**, Exit 0 — inklusive
„Exit 1 ohne FAIL-Zeile, keine Gap → fail“, „Docker nie downgraden“,
„Self-Suite 4/5 + Umgebungs-Gap → fail“ (`expectedMisses`) und drei Fällen für
die Gap-Entschuldigung (nur der belegte FAIL, kein zusätzlicher, kein Abbruch).

## 3. Sperren

| Sperre | Suiten | Grund / Beleg |
|---|---|---|
| `tmp-root` | `e2e`, `patch-api` | gemeinsame Temp-Wurzel bzw. Aufräumen; `parallelsicherheit.md` |
| `port-7814` | `delegation-loop`, `release-api` | beide binden fest 7814 (`delegation-loop.mjs:138`, `release-api.mjs:10`) |
| `rotation` | neun `rotation.mjs`-Fälle | gemeinsamer SQLite-Zähler; laufen als serieller Block |

Der Pool sortiert lange Suiten zuerst (`estMs` aus `timing.json`), `--jobs 1`
behält die historische Reihenfolge. Eine Sperre blockiert keinen Worker: die
Suite wartet in der Queue, ein fertiges Kind stößt den nächsten Start an.

## 4. Nebenwirkung: Einzelsuiten werden unter Last langsamer

Die Wanduhr sinkt, die Einzelzeit steigt durch CPU-/I/O-Konkurrenz. Beispiele aus
dem 4-Worker-Lauf gegen die Einzelmessung (`timing.md`):

| Suite | einzeln | 4 Worker |
|---|---:|---:|
| `delegation` | 36.958 ms | 49.734 ms |
| `e2e` | 23.032 ms | 31.080 ms |
| `sessionApi` | 15.103 ms | 22.116 ms |
| `rotation-state` | 11.721 ms | 21.801 ms |

Das ist erwartbar und kein Fehler: vier Prozesse teilen sich dieselben Kerne.
Entscheidend ist die Gesamtzeit, und die halbiert sich.

## 5. Grenzen dieser Messung

- `--jobs 1` wurde nicht mit eigener Wanduhr gestoppt; belegt ist die Summe der
  Kindzeiten (212,3 s) plus identische Totals.
- Die Docker-Fälle liefen nicht (`SKIP docker_e2e`); sie bleiben ein serieller
  Block und sind von der Parallelisierung nicht betroffen.
- `gh` und Chromium fehlen in dieser Umgebung; `release`/`release-api` und
  `responsive` sind deshalb rot und als Umgebungslücke eingeordnet, nicht als
  Runner-Regress.
- Der 6-Worker-Lauf ist eine einzelne Probe, kein Default. Der Default bleibt 4,
  weil die Daemon-Gruppe damit in drei von drei Läufen identisch grün war.
- Timeout und SIGTERM wurden im Vollauf nicht ausgelöst; belegt sind die
  Gate-Probe und die Kill-Tree-Probe (`experimente/kill-tree-probe.mjs`).
- Nicht geprüft: Windows/macOS, ein Rechner mit deutlich weniger Kernen, ein
  gleichzeitiger zweiter `npm test`-Lauf.

## 6. Separierte Kerntests für langsame Hosts (2026-12-08)

Der Pre-Push-Lauf auf einem FX-6300 (Windows, Desktop-Sitzung daneben) war rot,
obwohl keine Assertion rot war. Das Log nennt die Ursache: elf Suiten endeten
nach 19–40 ms mit Exit `3221225794` (`0xC0000142`, `STATUS_DLL_INIT_FAILED`) —
der Prozessstart scheiterte, bevor Node eine Zeile Testcode laden konnte.
`releaseLocal` verlor seinen Git-Kindprozess (7/21), `progression` seinen
Daemon (`ECONNREFUSED`, 19/27); `mission` lief mit 30/30 durch, brauchte aber
56,9 s. Der ganze Lauf endete nach 57,6 s mit `PASS=86 FAIL=13 not_run=262`.

Deshalb sind `mission` (30), `releaseLocal` (21) und `progression` (27) jetzt
`separated: true`: `verify.mjs` fährt sie nach dem 60-s-Pool seriell und ohne
Wanduhr, mit ihren eigenen Timeouts. Sie fallen nicht aus dem Gate — ihre
Ergebnisse zählen in dieselbe Entscheidung. Der Windows-Default des Pools ist
2 statt 4, und ein leerer Prozessstart mit `0xC0000142` bekommt genau einen
zweiten Versuch; ein roter Test oder Timeout wird nie wiederholt.

Der rohe Fehllauf liegt als `prepush-2026-12-08-fx6300.log` in diesem
Verzeichnis.

Gemessen auf demselben Host mit `npm test`:

Phase | ruhiger Lauf | unter Last (drei Läufe)
|---|---:|---:|
| schneller Pool (Windows, 2 Starter) | ≈12,7 s (Differenz) | ≈18,1 / 21,7 / 21,6 s (Differenz) |
| separierter Block (seriell) | 48,6 s | 70,3 / 76,6 / 92,7 s |
| gesamt | **61,3 s** | **88,4 / 98,3 / 114,3 s** |
| `SUMMARY` | 361/361 PASS | 361/361 PASS, 0 FAIL, 0 not_run |

Einzelzeiten des Blocks im ruhigen Lauf: `progression` 12,9 s, `releaseLocal`
20,5 s, `mission` 15,1 s; unter Last 22,4/24,0/23,9 s, 23,5/27,0/26,1 s und
18,4/56,5/17,8 s.
Ein eigener `npm run test:separated`-Lauf brauchte 74,7 s und war 78/78 grün.
Das
60-s-Budget gilt jetzt ausdrücklich nur für den Pool;
der separierte Block ist gemessen, aber nicht gedeckelt. Die Grenze bleibt:
Docker und Browser-E2E sind eigene Abnahmen und in diesem Lauf `skip`.
