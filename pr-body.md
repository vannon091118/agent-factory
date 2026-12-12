# Fremde Repos: ein Auftrag, ein Zweig, ein Ziel

Version `0.0.17c`, Basis `main` @ `ec14fbf`. Suffix `c`, weil `0.0.17b`
inzwischen #148 traegt; niemand renumeriert fremde Arbeit.

## Was sich aendert

- **Repo-Auswahl klont in die Fabrik.** `connectRepo` legt den Klon unter
  `<DATA_DIR>/github/repos/<owner__repo>` an (Pfad aus `REPOS_ROOT`, nicht aus
  dem CWD) und checkt `Factory-Branch` aus. Existiert der Zweig, wird er
  ausgecheckt und per `--ff-only` auf den Remote-Stand gebracht; lokaler Stand
  bleibt stehen und wird als `localAhead` benannt.
- **Ein Push-Ziel.** `pushTarget`/`setPushTarget` speichern das Ziel sichtbar
  (`meta github.push.<id>`), Standard ist `Factory-Branch`. `pushTargetFor`
  lehnt `main` ohne ausdrueckliche Vorgabe ab (`push_target_main`),
  `pushRepoBranch` verlangt `confirm`.
- **Basis je Phase.** `mission/baseline.mjs` merkt `origin/main` beim Start,
  prueft vor jeder Phase, uebernimmt den bewegten Stand und blockt benannt
  (`ziel_weg`, `funktion_umbenannt`, `ziel_erledigt`). Pruef-Zeitpunkt und
  Commit stehen im Ledger (`mission.baseline*`), der Stufenprompt nennt die
  Basis.
- **Loeschen fragt nach.** `DeleteDialog` (React) und `askDelete` (Drawer) mit
  nicht vorausgewaehltem Haekchen "Arbeitsbaum mit entfernen"; die Routen
  verlangen `confirm=1`, der Repo-Loeschpfad zusaetzlich `remove=1`.
- **Schreib-Guard.** `lib/write-guard.mjs` erlaubt Schreiben nur im
  Fabrik-Arbeitsbaum des Auftrags (`missions.repo_id` +
  `github_repos.local_path`, gebunden in `turn/setup.mjs`). `..`, absolute
  Pfade und Symlinks nach draussen werden abgelehnt; jede Ablehnung landet in
  `write_denials`.

## Schnittstellen fuer den Verbinden-Chat

- `factory/lib/github/service.mjs`: `connectRepo` (Klon-Ablauf, Zielordner,
  `ensureFactoryBranch`-Aufruf), `removeRepoFiles`, Worktrees. Hier wird nur
  ergaenzt, was fehlt (Klon ohne `.git/config`, Projektkarte).
- `factory/lib/github/store.mjs`: `REPOS_ROOT` (`<DATA_DIR>/github/repos`),
  `repoSlug` (`owner__repo`), `FACTORY_BRANCH`, `pushTarget`/`setPushTarget`,
  `repoForPath`.
- `factory/lib/github/push.mjs`: `ensureFactoryBranch`, `pushTargetFor`,
  `pushRepoBranch`; `factory/lib/github/git.mjs` ist der gemeinsame git-Aufruf.
- Neu in diesem Zweig: `factory/lib/write-guard.mjs`,
  `factory/lib/mission/baseline.mjs`, `factory/lib/mission/baseline-note.mjs`,
  `factory/ui/github-common.js`, `factory/web/DeleteDialog.jsx`,
  `factory/web/usePendingDelete.jsx`.
- `factory/lib/orchestrator.mjs` bleibt Fassade; die Bindung sitzt in
  `orchestrator/turn/setup.mjs`.

## Nebenbefund, mitrepariert

`docs/metrics/factory-metrics.csv` kam aus dem Merge `38e2578` mit einem
doppelten Block (178 Kennzahlen, danach dieselben Namen noch einmal mit 72
Zellen gegen 71 Kopfzellen). `test:docs` war damit rot. Der Block ist entfernt;
jetzt 179 Kennzahlen, Spalten konsistent.

## Tests

- `factory/test/foreign-repo-order.mjs` (`npm run test:fremd`): acht
  Betriebsfaelle, 24 Pruefungen, gruen.
- `npm test` allein; Zahl und Uhrzeit stehen in der Antwort zum PR.
- `test:docs` gruen (248 Module, 27 UI-Module, Changelog 6 Versionen,
  Screenshot v0.0.17).
- UI neu gebaut; `ui-dist` entspricht dem Quellstand.

## Nicht gebaut

Kein Merge, kein Force, kein Squash. Keine Aenderung an `REGISTRY_MIN` oder
`registry:record`. Kein neuer Screenshot: `docs/screenshots/v0.0.17/` bleibt
der Beleg von #147.
