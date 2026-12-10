# Gate-Härtung nach Audit 1

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> Laufzeit und nicht mehr getrackt; die geprüften Kernzeilen stehen in
> `docs/audits/testkette/beleg/metrik-quelle.txt` und in der Historie (`cb495df`).


Stand: 06.12.2026, dieser Arbeitsbaum. Belege sind die genannten Dateien und
Läufe; nichts hier ist aus dem Kopf.

## Befund

Der Runner konnte einen roten Lauf als `GATE pass_with_environment_gaps`
ausgeben, ohne dass eine Umgebungslücke vorlag. Ursache war die Kombination aus
zwei Stellen:

- `hooks` hatte keinen Key in `counts` (`verify.mjs`, Zählerobjekt) und trug in
  `suites.mjs` `count: false`. Ein PASS-Defizit wurde deshalb von `shortfalls`
  übersprungen.
- Die Downgrade-Bedingung prüfte nur `hardShortfalls` und `unexcused`. Ein
  Exit ≠ 0 ohne FAIL-Zeile (Timeout, Spawn-Fehler, Abbruch nach den letzten
  PASS-Zeilen) setzte `failed = true`, hinterließ aber keinen Namen in einer
  der beiden Listen. Das Gate stufte den Lauf daraufhin herunter.

Damit war die Meldung „nur externe Voraussetzungen fehlen“ auch dann möglich,
wenn keine externe Voraussetzung fehlte.

## Fix

- **Eigene Wahrheit für den Downgrade:** `factory/test/runner-gate.mjs` enthält
  `decideGate({failed, ranDocker, hardShortfalls, unexcused, hardExit, envGaps})`
  als reine Funktion. `verify.mjs` importiert sie; die Ausgabetexte bleiben
  unverändert (`GATE    pass_with_environment_gaps: …` / `GATE    fail: …`).
- **`hardExit`:** Timeout, Spawn-Fehler und Exit ≠ 0 werden pro Teil in einem
  Set geführt. Eine Suite mit belegtem Gap (`GAPS` in `runner-gate.mjs`:
  `release` ohne `gh`, `releaseApi`/`responsive` ohne Chromium) ist nur
  entschuldigt, wenn **jeder** ihrer FAILs zum Namen der Lücke gehört
  (`isExcusedGapFail`/`excusedGapExit`: `release.branch_binding`,
  `release.api.lauf` bzw. `responsive.chromium`). Ein zusätzlicher FAIL oder
  ein Abbruch ohne FAIL-Zeile bleibt hart; FAIL-Zeilen werden auf stdout und
  stderr gelesen.
- **Eine Gap-Tabelle:** `GAPS` hält Key, Grund, `missing`-Probe, FAIL-Namen und
  optionale PASS-Untergrenze. `gapReason`, `isExcusedGapFail`,
  `excusedGapExit` und `gapPassFloor` lesen nur diese Tabelle; `verify.mjs`
  führt keine eigene Key-/FAIL-Liste mehr.
- **Downgrade nur mit echter Lücke:** `!ranDocker && hardShortfalls leer &&
  unexcused leer && hardExit leer && envGaps.length > 0`. Ohne Umgebungslücke
  bleibt `failed` rot, auch wenn alle PASS-Zahlen stimmen.
- **`hooks` zählt mit:** Key in `counts`, `count: false` entfernt. Die
  SUMMARY-Zeile bleibt unverändert, weil `hooks` dort keine Spalte hat; ein
  Defizit ist jetzt aber ein Shortfall.
- **`SIGTERM`** wird wie `SIGINT` behandelt (Prozessgruppe killen, Exit 143).
- **Sechs Health-Prüfungen** in `routing-exhausted`, `routing-metrics`,
  `release-approve`, `release-lock`, `cancel-ledger`, `job-input` prüfen jetzt
  das Ergebnis von `waitFor(...)` statt Literal `true` — dasselbe Muster, das
  `contract-advance.mjs:115-116` bereits nutzte. Erwartete PASS-Zahlen
  unverändert.

## Beweise

- `docs/audits/testkette/experimente/gate-probe.mjs`: 6/6 PASS, Exit 0 (Stand
  Audit 1; nach Audit 2 auf 9/9, nach Audit 3 auf 16/16, nach der Gap-Tabelle
  auf 20/20 erweitert).
  Geprüft werden: `hooks` 48/49 + Exit 1 → fail; Exit 1 ohne FAIL-Zeile bei
  korrekten Zahlen → fail; nur `release`-Gap → `pass_with_environment_gaps`;
  sauberer Lauf → kein Gate-Text; `failed` ohne Ursachenliste und ohne Gap →
  fail (der alte Bug); Docker-Lauf → nie heruntergestuft; `GAPS`-Form und
  Eindeutigkeit, `gapReason`, `isExcusedGapFail` und der responsive-Vertrag.
- Voller Lauf `node factory/test/verify.mjs --jobs 4`:
  `docs/audits/testkette/runner-gate-parallel.log`, **84.185 ms**, 43
  Einheiten, `SUMMARY native_expected=771 PASS=756 FAIL=4 not_run=11`,
  `GATE fail: mission, mission.release_ready, mission.release_evidence`,
  Exit 1. `diff` der SUMMARY-Zeilen gegen
  `docs/audits/testkette/baseline-verify.log`: identisch.
- `npm run test:docs`: Exit 0, Log
  `docs/audits/testkette/test-docs-nach-gate.log`.
- `node --check` für alle geänderten Dateien: ok.

## Nachtrag nach Audit 2: der Self-Pfad

Audit 2 hat denselben Falschgrün-Typ an einer zweiten Stelle reproduziert:
`SELF_SUITES` (`rotation-state` 5, `run-all-self` 2) haben keinen
`EXPECTED`- und keinen `counts`-Key. Schreibt eine davon 4/5 bzw. 1/2 PASS und
endet mit Exit 0, setzt `account()` zwar `failed = true`, aber `shortfalls`
überspringt sie und `hardExit` bleibt leer. In dieser Umgebung ist `envGaps`
durch `release`/`releaseApi`/`responsive` immer nicht-leer — das Gate hätte den Lauf
erneut als `pass_with_environment_gaps` ausgegeben.

**Fix:** `decideGate` kennt jetzt `expectedMisses`; `verify.mjs` sammelt jede
Erwartungsverletzung ohne belegten `gapFor` (generische Suiten, e2e-Summary,
Self-, Rotations- und Docker-Zweig). Der Downgrade verlangt zusätzlich
`expectedMisses.length === 0`, und `GATE fail:` nennt die Namen. Im e2e-Zweig
zählt außerdem `fail !== 0` jetzt als Fehler, nicht nur eine falsche Summary.

**Probe:** `gate-probe.mjs` deckt den reproduzierten Fall ab
(`self_shortfall_with_gap` → fail, `self_clean` → kein Gate,
`expected_miss_with_gap` → fail), drei Fälle für die Gap-Entschuldigung
  (genauer FAIL → entschuldigt, zusätzlicher FAIL → hart, Abbruch ohne FAIL →
  hart), zwei Fälle für die PASS-Untergrenze (19/20 mit belegtem Gap-FAIL →
  entschuldigt, 18/20 → hart) und ein hartes Exit in einer Gap-Suite → fail.
  Läuft mit **16/16 PASS**, Exit 0 (Stand Audit 2; nach der Gap-Tabelle
  20/20, siehe Nachtrag unten).

**Lauf:** `docs/audits/testkette/runner-gate2-parallel.log`, **83.697 ms**,
43 Einheiten, `SUMMARY native_expected=771 PASS=756 FAIL=4 not_run=11`,
`GATE fail: mission, mission.release_ready, mission.release_evidence`,
Exit 1. `npm run test:docs`: Exit 0.

## Grenzen

- Ein echter Timeout und ein echtes `SIGTERM` wurden im Vollauf nicht
  ausgelöst. Belegt ist die Gate-Entscheidung über die Probe und die
  Kill-Mechanik über `docs/audits/testkette/experimente/kill-tree-probe.mjs`;
  der Signal-Handler selbst ist nur gelesen, nicht gefahren.
- `GAPS`/`gapFor` entschuldigt weiterhin den ganzen Key, nicht den konkreten
  Fehler: Ein echter `release`-Defekt auf einer Maschine ohne `gh` bleibt eine
  Umgebungslücke. Das ist die bestehende, dokumentierte Grenze.
- Die vier Doku-Anker in `docs-architektur.mjs` zeigen auf Zeilennummern in
  `suites.mjs` (14/48/54/116). Die Zeilengeometrie wurde nach der
  Kommentar-Korrektur bewusst wiederhergestellt; ein künftiger Einschub
  verschiebt sie und `npm run test:docs` wird rot. Das ist die bestehende
  Konvention des Dokuments, keine neue Schuld.
- `mission` bleibt mit 18/20 rot (`mission.release_ready`,
  `mission.release_evidence`). Das ist vorbestehend und nicht Teil dieses
  Fixes; der Runner meldet es weiterhin ehrlich als Gate-Fehler.

## Nachtrag Merge (2026-12-06)

- `responsive-ui.mjs` aus `main` ist als `responsive` in `suites.mjs`
  eingetragen. Ohne Chromium meldet die Suite `FAIL  responsive.chromium`;
  `gapFor` und `GAP_FAILS` behandelten damals genau diesen Namen als belegte
  Umgebungslücke. Ein Abbruch ohne FAIL-Zeile bleibt hart.
- Voller Lauf nach dem Merge: `node factory/test/verify.mjs --jobs 4`,
  **75.534 ms**, `native_expected=779 PASS=756 FAIL=5 not_run=18`,
  `rotation=9/9`, `GATE fail: mission, mission.release_ready,
  mission.release_evidence`. `release` (gh), `release_api` und `responsive`
  (Chromium) sind Umgebungslücken; Docker nicht gelaufen.
- `npm run test:docs` Exit 0; `node --check` für die geänderten Dateien.

## Nachtrag Gap-Tabelle (2026-12-06)

- Geliefert als PR #48 (`https://github.com/vannon091118/agent-factory/pull/48`),
  gemerged als `89b03a3`; Branch `refactor/gap-table` bei `e13ef96`.
- `factory/test/runner-gate.mjs` exportiert `GAPS` als einzige Gap-Tabelle:
  `release` (`gh` fehlt, `release.branch_binding`, Untergrenze `expected - 1`),
  `releaseApi` (`release.api.lauf`) und `responsive`
  (`responsive.chromium`, beide Chromium). Grund, Probe und FAIL-Name stehen
  im selben Eintrag.
- `gapReason`, `isExcusedGapFail`, `excusedGapExit` und `gapPassFloor` lesen
  nur diese Tabelle. `verify.mjs` hat die lokale `gapFor`-Liste und die
  `unexcused`-Sonderfälle verloren; `gapFor` ist nur noch ein Aufruf von
  `gapReason`.
- `docs/audits/testkette/experimente/gate-probe.mjs` prüft Tabellenform,
  Reason, FAIL-Zuordnung und den responsive-Vertrag: **20/20 PASS**, Exit 0.
- Gap-Namen, Gate-Texte und Laufverhalten bleiben unverändert; der Refactor
  verschiebt nur die Wahrheit an eine Stelle.
