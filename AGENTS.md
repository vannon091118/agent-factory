# AGENTS.md — Einstieg für jeden Agenten

Dieser Einstieg gilt für Claude Code, Codex, Buffy und jeden weiteren Agenten.
Lies zuerst diese Datei. Alles Weitere ist fallweise Pflicht, nicht immer:

- **Review:** [Review Vector Matrix](0-REVIEW-VECTOR-MATRIX.md) und
  [Definitionen](docs/DEFINITIONEN.md) vor der ersten Bewertung lesen.
- **Dokumentation ändern:** [Doku-Kanon](docs/DOKU.md) ist die Landkarte
  (Besitz, Änderungsanlass, Gate je Dokument).
- **Rollen und Besetzung:** [`docs/agent-assets/CAST.md`](docs/agent-assets/CAST.md)
  besitzt Rolle/Figur/Identität, die Runtime-Liste steht in
  [`factory/identities.csv`](factory/identities.csv).

## Zwei Betriebsarten

Es gibt genau zwei. Ein Agent muss vor der ersten Zeile wissen, in welcher er
arbeitet; die Regeln sind nicht übertragbar.

| | **Werkbank** — dieses Repo | **Release** — anderer Account |
|---|---|---|
| Repo | `vannon091118/agent-factory` | eigener Account, eigenes Repo |
| CI | keine Workflows, kein Actions-Lauf | CI läuft und ist Pflicht |
| Gate | lokaler Hook: `.githooks/pre-push` fährt `npm test` und `npm run test:docs` | derselbe Lauf in CI, plus PR-Pflicht |
| Zustand | Experimente, Zwischenstände und offene Punkte erlaubt | nur Code, der nachweislich läuft |
| `--no-verify` | erlaubt, wenn der Grund im Commit-Body steht | verboten |
| Merge | `main` nach grünem `test:docs`; roter Lauf wird benannt, nicht verschwiegen | erst nach grünem CI-Lauf auf demselben Commit |

**Werkbank heißt:** Dieses Repo ist die Werkstatt, nicht die Auslieferung.
Ein fehlender CI-Lauf ist kein Release-Blocker, sondern der vereinbarte
Zustand. Der lokale Lauf ist der Nachweis. Unfertige Zweige, Experimente und
`WIP`-Commits sind hier normal.

**`--no-verify` in der Werkbank:** erlaubt, aber nicht still. Der Commit-Body
nennt den Grund und den Lauf, der die Abweichung deckt (`test:docs` Exit 0,
betroffene Suite und Ergebnis). Ohne diese zwei Sätze ist der Hook umgangen,
nicht benutzt.

**Release heißt:** Dort kommt nur an, was nachweislich läuft. Grüner CI-Lauf
auf demselben Commit, `test:docs` Exit 0, keine offenen P0, kein
`--no-verify`. Ein Werkbank-Zwischenstand ist kein Release-Kandidat.

## Gate

```bash
npm run test:docs   # Doku-Gate: Kanon, Architektur-Anker, Messstand, Banner, Screenshots
npm test            # Standardlinie; fährt test:docs über pretest vorweg
```

Der Pre-Push-Hook fährt `npm test`. Aktivieren: `npm run hooks:install`.

**Was beim Umzug in ein Release-Repo mitmuss:** derselbe Commit (kein
Handkopieren), die Hook-Kommandos als CI-Job (`npm ci`, `npm run test:docs`,
`npm test`), dieselben Sperren und Zeitgrenzen, Secrets als Repo-Secrets
statt Datei, und diese Tabelle mit umgestellter Moduszeile. Was der Hook
prüft, prüft die CI — sonst gibt es zwei Gates und eine Wahrheit zu viel.
