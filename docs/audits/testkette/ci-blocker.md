# CI-Blocker: GitHub Actions startet in diesem Repo keinen Job

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument
> beschreibt den Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und
> keine Aussage über heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.
>
> Seit dem Doku-Kanon gilt: kein GitHub Actions, keine Workflow-Datei, der
> lokale Gate-Lauf ist der Nachweis (`docs/DOKU.md`, Regel 5). Der Befund
> erklärt, **warum** so entschieden wurde — er beschreibt keinen offenen
> Punkt und wird von keinem Gate gelesen. Die damals genannten
> Workflow-Pfade (`.github/workflows/`) existieren nicht mehr.

Stand 2026-12-07. Belegt über die GitHub-REST-API, nicht geschätzt.

## Befund

Für dieses Repository endet **jeder** Workflow-Lauf als `startup_failure`
(`path: "BuildFailed"`, `name: ""`), es entstehen null Jobs und null Check-Runs.
Der Zustand ist unabhängig vom Inhalt der Workflow-Datei.

| Beleg | Wert |
|---|---|
| Läufe insgesamt | 91 |
| Läufe mit `conclusion: success` (`status=success`, Repo-weit) | **0** |
| Jobs des Laufs `47830835864` (`workflow_dispatch`, neu geschriebene Datei) | `jobs: [], total_count: 0` |
| Check-Runs für `54f0532` und für `ref=ci/repair-actions` | `check_runs: [], total_count: 0` |
| Lauf `47830631367` (Push, alter Dateiinhalt) | `startup_failure`, `run_started_at` 13:26:46Z, `updated_at` 13:26:46Z |
| Lauf `47830835864` (Dispatch, neuer Dateiinhalt) | `startup_failure`, 13:27:55Z → 13:27:57Z |
| Lauf `47831039218` (Dispatch nach `GITHUB_ENABLE_A_WORKFLOW`) | `startup_failure`, `run_number: 2` |
| `GITHUB_LIST_REPOSITORY_WORKFLOWS` | `state: "active"`, id `443935459` |
| `GITHUB_ENABLE_A_WORKFLOW` | „Action executed successfully" (Zustand war nicht deaktiviert) |
| `GITHUB_CREATE_A_WORKFLOW_DISPATCH_EVENT` `gate.yml` vor dem Merge | „Workflow 'gate.yml' not found" — neue Dateien werden erst ab Registrierung auf dem Default-Branch dispatchbar |
| Lauf `47831519658` — `gate.yml` nach dem Merge auf `main` dispatcht (workflow_id `444189794`, `run_number: 1`) | `startup_failure`, 13:31:38Z → 13:31:40Z |

## Was ausgeschlossen ist

- **YAML-Syntax und Dateiinhalt:** drei inhaltlich verschiedene Fassungen
  (62 Zeilen vorher, 41 Zeilen nachher ohne Inline-Arrays und ohne
  `paths`-Bäume, dazu die neue `gate.yml`) erzeugen dasselbe Ergebnis, inklusive
  manuell ausgelöster Läufe vor und nach dem Merge. Ein Parse- oder
  Validierungsfehler würde außerdem beim Anlegen als Fehlermeldung erscheinen,
  nicht als Lauf ohne Job.
- **Fehlendes Skript oder Lockfile:** `npm run test:progression` endet lokal mit
  Exit 0 („Progressions-Pruefungen gruen"), `npm ci --dry-run` mit Exit 0,
  lokale Node-Version `v24.22.1` entspricht dem `node-version: '24'` des
  Workflows.
- **Deaktivierter Workflow:** `state: "active"`, `ENABLE` meldet Erfolg, der
  nächste Dispatch-Lauf scheitert identisch.
- **Reusable-Workflow-/`uses:`-Problem:** beide Fassungen referenzieren nur
  `actions/checkout@v4` und `actions/setup-node@v4`, keine lokalen Workflows;
  `referenced_workflows: []`.

## Was der Befund bedeutet

Die Ursache liegt in der Actions-Konfiguration des Repos bzw. des Kontos
(private Repository, keine startfähigen Actions-Minuten/kein hinterlegtes
Abrechnungsziel oder eine serverseitig gesperrte Actions-Ausführung) — nicht in
der Workflow-Definition. Diese Ebene ist über die hier verfügbare API nicht
änderbar; sie braucht den Repo-Inhaber in der GitHub-Oberfläche
(Settings → Actions → General, und Abrechnung/Actions-Minuten).

**Nicht behauptet:** dass die Workflows grün laufen. Sie sind inhaltlich
korrekt und würden beim ersten startfähigen Lauf `npm ci`, `npm run test:docs`,
`npm test` und `npm run test:progression` ausführen; ein Lauf mit Job-Log
existiert aber nicht.

## Stand der Dateien

- `.github/workflows/skill-progression.yml` — aufgeräumt, gleiche Aufgabe wie
  vorher (Progressionsregression auf Node 24).
- `.github/workflows/gate.yml` — neu, fährt das dokumentierte Gate
  (`test:docs` und `npm test`), das in CI bisher gar nicht vorkam.

Beide ohne `continue-on-error`, ohne `|| true`, mit `npm ci` aus dem Lockfile.
