# Handover: Push und PR (blockiert)

Stand: 2026-12-06. Die lokalen Commits liegen auf `testkette/parallel-runner`.
**Der Agent hat nicht gepusht und keinen PR geöffnet.** Belegte Gründe:

- Der Checkout ist shallow (`git rev-parse --is-shallow-repository` = `true`; der
  Parent von `ef9e6f3` fehlt lokal).
- Es gibt kein `git remote`; das verbundene GitHub-Konto `vannon-Art` hat
  `public_repos=0`, `owned_private_repos=0` und keine Organisationen.
- Das Secret `Vannon091118` ist vorhanden, GitHub `/user` antwortet aber mit
  **401** (Bearer und token, roh und gestrippt); ein gültiges Credential fehlt.
  `GITHUB_*`/`GH_*` sind leer, kein `credential.helper`, kein `gh`.

Ein Repo-Neubau, `git remote add` (das Git-Dir ist mit anderen Chats geteilt) oder
eine erfundene PR wären falsch. Deshalb endet dieser Schritt hier.

## Was der Betreiber liefern muss

- Repo-URL des echten Projekts und den Ziel-Base-Branch.
- Ein Push-Credential (PAT/SSH) **oder** die Ausführung der Befehle auf der
  Maschine, auf der das Repo liegt.

## Weg A: aus diesem Arbeitsbaum in das echte Repo

```bash
git fetch <REPO_URL> <BASE_BRANCH> --unshallow
git merge-base --is-ancestor ef9e6f3 FETCH_HEAD || { echo "Basis fehlt"; exit 1; }
git push <REPO_URL> HEAD:refs/heads/testkette/parallel-runner
```

Dann PR gegen `<BASE_BRANCH>` mit Titel und Body unten. Merge-Methode `merge`
(die Historie nutzt Merge-Commits wie `(#30)`). Nach dem Merge:

```bash
git fetch <REPO_URL> <BASE_BRANCH>
git log --oneline -3
npm run test:docs
```

## Weg B: Patches ohne Shared-Repo

```bash
git format-patch ef9e6f3..HEAD -o handover/
```

`git format-patch` erzeugt einen Patch je Commit; mit `git am` im echten Repo
anwenden. Alle tragen ihre Commit-Bodies und die Identität
`VANNON091118 <vannon.fs1993@gmail.com>`.

## PR-Titel

`Testkette zerlegt und parallelisiert: Tabelle, Worker-Pool, Gate-Härtung`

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

## Messung

- Alt: **214.000 ms** (historische Baseline).
- Aktuell: [Messblock](runner-messung.md) / [metrics.json](metrics.json).
- `npm run test:docs` Exit 0 (inkl. `docs-metrics --check`); die Gate-Probe läuft
  vor jedem `npm test`; Kill-Tree-Probe PASS.
- Der finale Stand wird im Review-Gate-Bericht `review-gate.md` geprüft. Die
  früheren Audits deckten den Stand `dfc87ce`, nicht die späteren Commits
  `13f24fd` (Gap-Untergrenze) und `d63ad75` (Rotation); für diese gilt der
  Review-Gate-Loop, nicht eine alte Freigabe.
- Belege: `docs/audits/testkette/` (Baseline, Messung, Review, Gate-Härtung).

## Bekannt rot (nicht durch diesen PR verursacht)

- `mission`: Das Release-Gate blockt ohne Git-Remote
  (`release-service.mjs:99-107`); ein Lauf mit echtem Remote ist nicht belegt.
- `release`/`release-api`: `gh` und Chromium fehlen (geprobte Umgebungslücken).
- Docker-Fälle nicht gelaufen (`npm run test:docker:all`).

## Nicht behauptet

Keine Suite-Level-Konsolidierung; 37 eigene `ok()`-Helfer, 20 eigene
Daemon-Spawns und `pipeline-run.mjs` ohne Aufrufer bleiben offen. Neun Suiten
liegen außerhalb des Gates. Es gibt kein CI; der Pre-Push-Hook führt `npm test`
aus und ist in dieser Umgebung nicht aktiviert.
```
