# AGENTS.md — Einstieg für jeden Agenten

**Zuerst: [`0-REVIEW-VECTOR-MATRIX.md`](0-REVIEW-VECTOR-MATRIX.md).**
Das ist das verbindliche Bewertungsmodell für jedes unabhängige Review.
Warum die Datei so heißt und wie sie gefunden wird, steht dort im Einstiegsblock.

Wer einen Review startet, liest die Matrix vor der ersten Bewertung.
Begriffe stehen in [`docs/DEFINITIONEN.md`](docs/DEFINITIONEN.md).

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

**Werkbank heißt:** Dieses Repo ist die Werkstatt, nicht die Auslieferung. Ein
fehlender CI-Lauf ist hier **kein Release-Blocker**, sondern der vereinbarte
Zustand: das Konto hat keine Actions, also gibt es keine Workflow-Datei und
keine Behauptung, die eine CI als Beleg ausgibt. Der lokale Lauf ist der
Nachweis. Unfertige Zweige, Experimente und `WIP`-Commits sind hier normal.

**`--no-verify` in der Werkbank:** erlaubt, aber nicht still. Der Commit-Body
nennt den Grund und den Lauf, der die Abweichung deckt (`test:docs` Exit 0,
betroffene Suite und Ergebnis). Ohne diese zwei Sätze ist der Hook umgangen,
nicht benutzt.

**Release heißt:** Dort kommt nur an, was nachweislich läuft. Grüner CI-Lauf
auf demselben Commit, `test:docs` Exit 0, keine offenen P0, kein `--no-verify`.
Ein Werkbank-Zwischenstand ist kein Release-Kandidat.

**Was beim Umzug mitmuss:** derselbe Commit (kein Handkopieren), die
Hook-Kommandos als CI-Job (`npm ci`, `npm run test:docs`, `npm test`), dieselben
Sperren und Zeitgrenzen, Secrets als Repo-Secrets statt Datei, und diese Tabelle
mit umgestellter Moduszeile. Was der Hook prüft, prüft die CI — sonst gibt es
zwei Gates und eine Wahrheit zu viel.

## Agenten (alphabetisch)

| Agent | Einstieg | Hinweis |
|---|---|---|
| Claude | `CLAUDE.md` | Claude Code liest `CLAUDE.md` automatisch |
| Codex | diese Datei | `AGENTS.md` ist die Konvention |
| jeder weitere Agent | diese Datei | gleiche Regeln, keine Ausnahme |

## Besetzung und Rollen

Welche Rolle, Figur und Identität zusammengehören, besitzt
[`docs/agent-assets/CAST.md`](docs/agent-assets/CAST.md). Die Runtime-Liste steht in
[`factory/identities.csv`](factory/identities.csv). Diese Datei wiederholt beides nicht.

## Welches Dokument was besitzt

[`docs/DOKU.md`](docs/DOKU.md) ist die Landkarte: Besitz, Änderungsanlass und Gate
je Dokument. Sie ist für jeden Agenten die erste Pflichtlektüre nach der Matrix.
