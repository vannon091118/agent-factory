# Handover: Push, PR und Merge

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> Laufzeit und nicht mehr getrackt; die geprüften Kernzeilen stehen in
> `docs/audits/testkette/beleg/metrik-quelle.txt` und in der Historie (`cb495df`).
> Der beschriebene PR #46 ist gemergt; der Text ist Prozessbeleg, keine Anleitung.

Stand: 2026-12-06. Branch `testkette/parallel-runner`, Zielrepo
`vannon091118/agent-factory` (privat), Basis `main`.

## Ausgangslage

- Der Branch war auf `ef9e6f3` basiert; `main` ist inzwischen bis `bb93235`
  weitergelaufen (15 Commits). Der Branch wurde vor dem Merge als `56cfeab`
  gepusht. Merge-Commit: `760b87c`.
- `main` wurde lokal in den Branch gemerged. Die Konflikte sind aufgelöst:
  `verify.mjs` behält die `suites.mjs`-Architektur und bekommt `responsive`
  aus `main`; `package.json` behält `pretest:native` und
  `test:native --docs-checked`, übernimmt aber die neuen Skripte;
  `todo.md` bleibt die offene Liste, die neuere Typografie-Evidenz aus `main`
  steht in `MILESTONES.md`; die Doku-Anker zeigen auf die neuen Zeilen in
  `suites.mjs`.
- `responsive` lief ohne Chromium in einen Stacktrace. Das ist jetzt ein
  benannter `FAIL responsive.chromium`; `GAPS` in `runner-gate.mjs` behandelt
  ihn als belegte Umgebungslücke, nicht als stillen Abbruch.

## Belegter Lauf nach dem Merge

- `node factory/test/verify.mjs --jobs 4`: **75.534 ms**,
  `native_expected=779 PASS=756 FAIL=5 not_run=18`, `rotation=9/9`.
- `GATE fail: mission, mission.release_ready, mission.release_evidence`.
  `release` (gh fehlt), `releaseApi` (Chromium fehlt) und `responsive`
  (Chromium fehlt) sind belegte Umgebungslücken.
- `npm run test:docs`: Exit 0 (Doku-Anker und Messblock).
- Docker-Fälle nicht gelaufen (`npm run test:docker:all` fehlt).

## Nachtrag Folge-Merge (2026-12-06)

- `075a8f8` hat `fix/responsive-cleanup` mit korrekter Identität
  `VANNON091118 <vannon.fs1993@gmail.com>` nach `main` gemerged. Der
  responsive-Test killt keine fremden PIDs mehr; ein lebender Eintrag auf
  Port 7819 ist ein lauter `FAIL responsive.stale` mit PID. Metriken,
  Messblock und `todo.md` sind auf dem Merge-Lauf. Weitere Sicherungen
  (Startfehler-Cleanup) folgen als eigene Merges mit derselben Identität.
- **Offene Identitätslast:** Der GitHub-Merge von PR #46 (`c2743d4`) wurde
  als `Vannon <Schneider.felix1993@gmail.com>` mit Committer `GitHub`
  erzeugt; 12 bereits vorher in `main` liegende Commits tragen einen
  Co-Autoren-Trailer auf `VANNON091118`. Beides verletzt
  die Vorgabe `VANNON091118 <vannon.fs1993@gmail.com>` und ist nur durch
  einen History-Rewrite mit Backup zu ändern. Es wurde kein Force-Push
  ausgeführt.

## Weg: aus diesem Arbeitsbaum in das echte Repo

```bash
git fetch https://github.com/vannon091118/agent-factory.git main --unshallow
git merge-base --is-ancestor ef9e6f3 FETCH_HEAD || { echo "Basis fehlt"; exit 1; }
git push https://github.com/vannon091118/agent-factory.git HEAD:refs/heads/testkette/parallel-runner
```

Danach PR gegen `main` mit Titel und Body unten. Merge-Methode `merge`
(die Historie nutzt Merge-Commits wie `(#30)`). Nach dem Merge:

```bash
git fetch https://github.com/vannon091118/agent-factory.git main
git log --oneline -3
npm run test:docs
```

## PR-Titel

`Testkette zerlegt und parallelisiert: Tabelle, Worker-Pool, Gate-Härtung`

## PR-URL

https://github.com/vannon091118/agent-factory/pull/46

## PR-Body

```markdown
## Was

- Die Testkette aus `factory/test/verify.mjs` in eine Wahrheit
  (`factory/test/suites.mjs`) und einen Worker-Pool zerlegt: 32 kopierte
  `run()`-Blöcke ersetzt, `--jobs N` (Default 4), `--jobs 1` sequenziell.
- Zwei Sperren gegen gemeinsamen Zustand: `tmp-root` (`e2e`/`patch-api`) und
  `port-7814` (`delegation-loop`/`release-api`). Die neun Rotationsfälle laufen
  im Gate ohne Sperre, weil jeder Fall per `FACTORY_TEST_CASE` eigenen State,
  eigene DB und einen freien Port bekommt.
- Grün/Rot-Entscheidung in `factory/test/runner-gate.mjs`; drei Falschgrün-Pfade
  geschlossen (`hooks` ohne `counts`-Key, Self-Suiten ohne Shortfall-Key,
  pauschale Gap-Entschuldigung einer ganzen Suite).
  Timeout, Spawn-Fehler und `SIGINT`/`SIGTERM` killen die Prozessgruppe.
- Sechs `daemon_health`-Prüfungen prüfen das echte `waitFor`-Ergebnis statt
  Literal `true`.
- Doku und Belege aktualisiert. `todo.md` führt nur noch offene Arbeit;
  `MILESTONES.md` ist das Archiv der abgeschlossenen Aufträge.

## Merge mit main

- Basierend auf `ef9e6f3`; `main` stand vor dem Merge auf `bb93235`.
- `factory/test/verify.mjs`: die `suites.mjs`-Architektur bleibt; die neue
  `responsive-ui.mjs` aus `main` ist als `responsive` in `suites.mjs`
  eingetragen.
- `factory/test/responsive-ui.mjs` meldet ohne installierten Browser
  `FAIL responsive.chromium`; `GAPS` in `runner-gate.mjs` behandelt das als
  belegte Umgebungslücke. Ein Abbruch ohne FAIL-Zeile bleibt hart.
- `package.json`: `pretest:native` und `test:native --docs-checked` bleiben;
  die neuen Skripte aus `main` (`test:exit-codes`, `test:edit-approval`,
  `test:edit-required`, `test:context-recovery`) sind übernommen.
- `todo.md`: offene Liste bleibt; die neuere Typografie-Evidenz aus `main`
  steht in `MILESTONES.md`.
- `docs/ARCHITEKTUR.md` und `factory/test/docs-architektur.mjs`: Anker auf
  `suites.mjs` (u. a. `e2e` auf Zeile 122) nachgezogen.

## Messung

- Alt: **214.000 ms** (historische Baseline).
- Vor dem Merge: [Messblock](https://github.com/vannon091118/agent-factory/blob/testkette/parallel-runner/docs/audits/testkette/runner-messung.md)
  / [metrics.json](https://github.com/vannon091118/agent-factory/blob/testkette/parallel-runner/docs/audits/testkette/metrics.json).
- Nach dem Merge: **75.534 ms**, `native_expected=779 PASS=756 FAIL=5
  not_run=18`, `rotation=9/9`.
- `npm run test:docs` Exit 0 (inkl. `docs-metrics --check`); die Gate-Probe läuft
  vor jedem `npm test`; Kill-Tree-Probe PASS.
- Der finale Stand wird im Review-Gate-Bericht `review-gate.md` geprüft. A hat
  die Korrekturen bestätigt; die B-Bestätigung steht noch aus. Der PR ist
  deshalb nicht als freigegeben markiert.
- Belege: `docs/audits/testkette/` (Baseline, Messung, Review, Gate-Härtung).

## Bekannt rot (nicht durch diesen PR verursacht)

- `mission`: Das Release-Gate blockt ohne Git-Remote
  (`release-service.mjs:99-107`); ein Lauf mit echtem Remote ist nicht belegt.
- `release`: `gh` fehlt; `release-api`: Chromium fehlt.
- `responsive`: Chromium/Playwright fehlt; der Lauf ist als benannte
  Umgebungslücke ausgewiesen.
- Docker-Fälle nicht gelaufen (`npm run test:docker:all`).

## Nicht behauptet

Keine Suite-Level-Konsolidierung; 37 eigene `ok()`-Helfer, 20 eigene
Daemon-Spawns und `pipeline-run.mjs` ohne Aufrufer bleiben offen. Neun Suiten
liegen außerhalb des Gates. Es gibt kein CI; der Pre-Push-Hook führt `npm test`
aus und ist in dieser Umgebung nicht aktiviert.
```
