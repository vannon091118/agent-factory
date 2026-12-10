# Evil-Twin-Review: Testketten-Runner gegen HEAD

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> Laufzeit und nicht mehr getrackt; die geprüften Kernzeilen stehen in
> `docs/audits/testkette/beleg/metrik-quelle.txt` und in der Historie (`cb495df`).


Stand: 06.12.2026, Arbeitsbaum `ef9e6f3` + Arbeitsstand. Prüfgegenstand:
`factory/test/verify.mjs` (343 Zeilen zum Review-Stand; nach Audit-2-Fix 376
Zeilen), `factory/test/suites.mjs` (187 Zeilen) gegen
`git show HEAD:factory/test/verify.mjs` (509 Zeilen). Alle
Suiten-Dateien sind unverändert (`git status` nennt nur `verify.mjs` und die neue
`suites.mjs`). Beweise: `baseline-verify.log`, `runner-sequential.log`,
`runner-hardened-parallel.log`, `runner-gate-parallel.log`,
`runner-gate2-parallel.log`, `runner-final.log`, `runner-messung.md`.

## Urteil

**Runner-Kern: GO.** Die Gate-Semantik ist blockweise übernommen, die Zahlen sind
identisch, fünf volle Läufe liefern dieselben Totals. **Merge: NO** bis `B1` und `M2` behoben sind — beide sind Doku-/Testfolgen des Umbaus, keine Runner-Fehler. **(Review-Stand; durch den Nachtrag am Ende überholt: JA, mit dokumentierten Grenzen.)**
Ein während dieser Review beobachteter Zahlenfehler in `todo.md` (34 statt 35
`EXPECTED`-Keys) wurde vom laufenden Umbau noch selbst korrigiert und ist kein
offener Befund mehr.

## 1. Semantik-Vergleich (bestanden)

| Prüfung | Ergebnis | Beleg |
|---|---|---|
| `EXPECTED`, 35 Keys | identisch; `rotation`/`docker` von Ausdruck (`ROTATION_CASES.length`) auf Literal `9`/`8` umgestellt, gleicher Wert | HEAD `verify.mjs:43-77` vs. `suites.mjs` (`EXPECTED`); maschineller Key-für-Key-Vergleich: keine Differenz außer diesen zwei Schlüsseln |
| `SELF_EXPECTED` | identisch `{rotation-state:5, run-all-self:2}` | HEAD `:84` vs. `suites.mjs` (`SELF_EXPECTED`) |
| `ROTATION_CASES` / `DOCKER_CASES` | 9 / 8, gleiche IDs, gleiche Reihenfolge | maschineller Listenvergleich: `true`/`true` |
| Timeouts | 32 Suiten + Rotation + 2 Selbsttests + Docker/Leerfall: Wert für Wert identisch (60/90/120/180/240/300/600 s) | HEAD `run(...)`-Aufrufe vs. `suites.mjs` `timeoutMs` |
| Reihenfolge `--jobs 1` | `hooks … delegation` (32), dann 9 Rotationen, dann 2 Selbsttests — exakt die alte Reihenfolge | HEAD `const X = run(...)`-Sequenz vs. `NATIVE_SUITES` + `nativeUnits()` |
| `native_expected` | **771** = 764 (EXPECTED ohne Docker/Leer) + 7 (SELF); unabhängig nachgerechnet | Lauf-Ausgabe `SUMMARY native_expected=771` |
| Suite-Keys ↔ `EXPECTED` | deckungsgleich (32 native Keys; `rotation`/`docker`/`empty` separat) | `node`-Vergleich der Key-Mengen |
| Gate-Code | `gapFor`, `gh`/Chromium-Probes, `^FAIL  (\S+)`, `status!==0 && fail===0 → +1 FAIL`, e2e-`(\d+)/(\d+) Prüfungen grün`, `part()` bei `--docker-only`, `SKIP docker_e2e`, SUMMARY-Format und -Reihenfolge, `pass_with_environment_gaps`, Exit-Code: 1:1 übernommen | `verify.mjs:57-199, 308-343` |
| Docker | 8 Fälle + Leerfall, seriell (`runPool(units, 1)`), `counts.docker`-Vergleich danach | `verify.mjs:284-308` |
| Env | `FACTORY_TEST_CASE` je Index, `FACTORY_TEST_CASE_ID` gelöscht, `FACTORY_DOCKER_E2E`, `FACTORY_TEST_JOBS` | `verify.mjs:35, 262-275` |

Keine Assertion gelockert, keine Suite gelöscht, kein Timeout gesenkt.

## 2. Beweislage (bestanden)

- Fünf volle Läufe mit je **43 Einheiten** (sequenziell und vier Parallel-Läufe).
  Die Rohlogs der Wiederholungen waren redundant und sind in `runner-messung.md`
  mit ihren Totals belegt; aufbewahrt sind Baseline, `runner-sequential`,
  `runner-hardened-parallel`, `runner-gate-parallel` und `runner-gate2-parallel`.
  Je Suite sind **PASS, FAIL und Exit-Code identisch** zum sequenziellen Lauf;
  Abweichungen: **keine** (maschineller Segment-Vergleich).
- Die Totals und `GATE` sind **byte-identisch** zur Baseline:
  `native_expected=771 PASS=756 FAIL=4 not_run=11`, `GATE fail: mission,
  mission.release_ready, mission.release_evidence`, Exit 1. Die Suite-Zeilen
  nennen seit Audit 3 echte PASS-Zahlen roter Suiten (release 19/20,
  releaseApi 6/18, mission 18/20); die fünf Läufe dieser Review schrieben dort
  noch Nullen.
- Zeit: Baseline **214,0 s**; `--jobs 1` Summe der 43 Kopfzeiten **212,3 s**
  (Wanduhr nicht separat gestoppt); `--jobs 4` **84,584 s** = **2,53×**.
- `mission` ist **18 PASS / 2 FAIL** (Exit 1) in allen Läufen, vorbestehend:
  `mission.release_ready`, `mission.release_evidence`. `release`/`release-api`
  sind `gh`-/Chromium-Lücken, keine Runner-Regression.
- Unter Last steigen Einzelzeiten (`delegation` 38,8 → 49,7 s, `e2e` 21,8 → 31,1 s);
  die Gesamtzeit halbiert sich. `rpm-window` blieb in allen vier Parallel-Läufen
  12/12 grün — Risiko benannt, nicht eingetreten.

## 3. Findings

### B1 — BLOCKER: `npm run test:docs` ist rot (4 Anker zeigen auf alte Zeilen)

`factory/test/docs-architektur.mjs:337-340` verankert `verify.mjs:43/77/84/201`.
Der neue Treiber hat dort andere Inhalte; der Check endet Exit 1:

```
FAIL  docs.anchors — 4 Verletzung(en)
  · factory/test/verify.mjs:43: erwartet "const EXPECTED = {", dort steht "if (!Number.isFinite(parsed)…"
  · factory/test/verify.mjs:77: leer oder ausserhalb (343 Zeilen)
  · factory/test/verify.mjs:84: erwartet "const SELF_EXPECTED", dort steht ""import { chromium }…"
  · factory/test/verify.mjs:201: erwartet "'e2e'", dort steht "if (unit.summary) {"
```

Vor dem Umbau war der Check grün (HEAD-Zeilen 43/77/84/201 trafen genau die
Sollinhalte). Fix: die vier Anker auf die neue Wahrheit ziehen —
`['factory/test/suites.mjs', 14, 'export const EXPECTED = {']`,
`['factory/test/suites.mjs', 48, 'docker: 8,']`,
`['factory/test/suites.mjs', 54, 'export const SELF_EXPECTED']`,
`['factory/test/suites.mjs', 116, "script: 'e2e.mjs'"]`. Danach
`npm run test:docs` erneut fahren (erwartet 14/14).

### M1 — MAJOR: Timeout/SIGINT killt nur das direkte Kind, nicht dessen Prozessgruppe

`verify.mjs:96-98, 118-120` senden `SIGKILL` an `child`. Die Suiten starten aber
eigene Daemons/Stubs (`daemon-fixture.mjs`, `stub.mjs`); bei `SIGKILL` läuft kein
`finally`, die Enkel bleiben stehen. Seriell war der Schaden lokal; parallel kann
ein hängendes `delegation-loop` (Port 7814) den nächsten Lock-Nutzer
`release-api` blockieren, obwohl der Pool die Sperre schon freigegeben hat.
Kein beobachteter Fehlschlag in fünf Läufen, aber der Hazard ist neu.
Fix: Kinder mit `detached: true` starten und bei Timeout/SIGINT
`process.kill(-child.pid, 'SIGKILL')` senden; zusätzlich im Timeout-Pfad eine
kurze Meldung, welche Suite betroffen war (steht bereits).

### M2 — MAJOR: `docs/ARCHITEKTUR.md` verweist weiter auf alte `verify.mjs`-Zeilen

`docs/ARCHITEKTUR.md:170` (`verify.mjs:201` bindet `e2e.mjs` ein), `:177`
(`verify.mjs:43–77 EXPECTED` und `:84 SELF_EXPECTED`), `:215`
(`factory/test/verify.mjs und seine EXPECTED-Zahlen`). Das ist nach dem Umbau
falsch. Fix: `:170` → `suites.mjs` (`rotation`); `:177` → `suites.mjs`
(`EXPECTED`) und `SELF_EXPECTED`;
`:215` → `factory/test/suites.mjs`. `:230` bleibt korrekt (`gapFor` lebt in
`verify.mjs`).

### Während des Reviews erledigt (kein offener Befund)

`todo.md` nannte zunächst „`EXPECTED` (34 Keys)“; `Object.keys(EXPECTED).length`
ist **35** (32 Suiten + `rotation` + `docker` + `empty`). Der laufende Umbau hat
die Stelle noch während dieser Review auf 35 korrigiert (`MILESTONES.md`, Abschnitt
„Dieser Auftrag: Testkette zerlegt und parallelisiert (2026-12-06)“), geprüft
gegen den importierten Wert.

### MINOR

- `verify.mjs:220-247`: `solo`-Pfad ist toter Code; keine Suite setzt `solo`.
  Entweder entfernen oder als bewusstes Reserve-Feature kommentieren.
- `docs/ARCHITEKTUR.md:230`: „`releaseApi 0/15`“ ist vorbestehend falsch
  (`EXPECTED.releaseApi=18`); beim Doku-Patch mitziehen.
- Timing-sensitive Suiten unter Last: `rpmWindow` misst Fenster; vier
  Parallel-Läufe grün, aber Headroom unbelegt. `--jobs 1` ist dokumentiert und
  bleibt der Ausweg, falls ein Rechner mit wenigen Kernen flakig wird.

### NIT

- Output wird unbegrenzt gepuffert (alter `spawnSync` hatte 1-MiB-`maxBuffer`);
  bei einer Amok laufenden Suite ist das ein Speicher-, kein Gate-Risiko.
- `GATE`-Reihenfolge der `failNames` folgt dem Abschluss-Zeitpunkt; bei mehreren
  unabhängigen Fehlschlägen ist die Nennreihenfolge nicht deterministisch
  (Inhalt schon).

## 4. Merge-Empfehlung

**NO** bis `B1` (docs-Test grün) und `M2` (Doku-Wahrheit) behoben sind.
`M1` ist kein Merge-Blocker, sollte aber vor dem nächsten echten Hänger gefixt
oder ausdrücklich als bekannte Grenze dokumentiert werden. Der Runner selbst
ist semantisch deckungsgleich und messbar schneller.

## 5. Nachtrag nach Gate-Fix (2026-12-06)

Dieser Nachtrag ersetzt die Merge-Empfehlung oben; der Review-Stand bleibt als
historischer Befund stehen.

- **B1 behoben.** Die vier Anker in `factory/test/docs-architektur.mjs` zeigen
  jetzt auf `factory/test/suites.mjs` über Inhaltsmarker (`EXPECTED`, `docker: 8`,
  `SELF_EXPECTED`, `key: 'e2e'`) — die Zeilennummern dieses Audits sind der
  Stand jener Runde, heute prüft der Anker den Inhalt, nicht die Zeile. `npm run test:docs`: **Exit 0**, 56 Anker,
  25 Text-Anker, `docs.runjob_traces` 25.
- **M2 behoben.** `docs/ARCHITEKTUR.md` verweist in 6.1/6.4 auf `suites.mjs`
  statt auf alte `verify.mjs`-Zeilen; 6.8 nennt `releaseApi 0/18`.
- **M1 behoben.** Der Runner startet Kinder auf POSIX mit eigener
  Prozessgruppe (`detached: true`) und killt bei Timeout/SIGINT/SIGTERM die
  Gruppe (`process.kill(-pid)`), mit Einzel-Kill-Fallback auf Windows. Beleg:
  `docs/audits/testkette/experimente/kill-tree-probe.mjs` (Enkel lebt vor dem
  Kill, ist danach tot) und `runner-hardened-parallel.log`.
- **MINOR `solo` entfernt.** Kein toter Pool-Pfad mehr.
- **Nach Audit 1 zusätzlich behoben (falsches Grün):** `runner-gate.mjs` trennt
  harte Fehler (Timeout, Spawn-Fehler, Exit ≠ 0 ohne belegten Umgebungs-Gap) von
  Umgebungslücken; `hooks` hat einen `counts`-Key, ein PASS-Defizit ist damit
  ein Shortfall. Downgrade zu `pass_with_environment_gaps` nur noch bei
  tatsächlicher `envGaps`-Menge. Probe:
  `docs/audits/testkette/experimente/gate-probe.mjs` **6/6 PASS**, Exit 0
  (Stand Audit 1, unten auf 9/9 erweitert); Befund in `gate-haertung.md`.
- **Nach Audit 2 zusätzlich behoben:** `expectedMisses` deckt auch die
  Self-Suiten (`rotation-state`, `run-all-self`) ab, die keinen `EXPECTED`-Key
  haben; der e2e-Zweig failt jetzt auch bei `fail !== 0`. Probe **9/9 PASS**
  (`self_shortfall_with_gap` → fail), Lauf `runner-gate2-parallel.log`
  **83.697 ms**, identische Totals.
- **Testhygiene:** sechs `daemon_health`-PASS-Zeilen prüfen jetzt das echte
  `waitFor`-Ergebnis (kanonisches Muster aus `contract-advance.mjs:115-116`)
  statt Literal `true`. PASS-Zahlen unverändert.
- **Läufe danach:** `runner-gate2-parallel.log` 83.697 ms, davor
  `runner-gate-parallel.log` 84.185 ms und `runner-hardened-parallel.log`
  83.402 ms — alle `SUMMARY native_expected=771 PASS=756 FAIL=4 not_run=11`,
  `GATE fail: mission, mission.release_ready, mission.release_evidence`,
  Exit 1. Baseline 214 s. Aktuelle Dateien: `verify.mjs` 376, `suites.mjs` 187,
  `runner-gate.mjs` 29 Zeilen.

**Merge-Empfehlung: JA, mit dokumentierten Grenzen** — `mission` bleibt
vorbestehend rot, Docker lief nicht, Windows/macOS sind ungetestet, ein echter
Timeout/SIGTERM wurde nur über die Kill-Tree-Probe belegt, nicht im Vollauf
ausgelöst.
