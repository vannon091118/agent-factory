# AGENTS.md — Einstieg für jeden Agenten

**Zuerst: [`0-REVIEW-VECTOR-MATRIX.md`](0-REVIEW-VECTOR-MATRIX.md).**
Das ist das verbindliche Bewertungsmodell für jedes unabhängige Review.
Warum die Datei so heißt und wie sie gefunden wird, steht dort im Einstiegsblock.

Wer einen Review startet, liest die Matrix vor der ersten Bewertung.
Begriffe stehen in [`docs/DEFINITIONEN.md`](docs/DEFINITIONEN.md).

## Umgebungen

Es gibt genau zwei, und sie haben genau einen Namen:

| Name | Was gemeint ist | Schreibweise |
|---|---|---|
| **BUFFY B** | diese Cloud-Umgebung (Linux, Agent-Workspace, Port 3003) | immer ohne Suffix |
| **BUFFY A** | jede Instanz auf einem Windows-Gerät | je Gerät durchnummeriert: `BUFFY A`, `BUFFY A-2` |

Keine Synonyme, keine Umschreibung: „lokal", „diese Maschine", „hier" und
„dieser Rechner" sind keine Umgebungsnamen. Wer eine Umgebung meint, schreibt
`BUFFY A` oder `BUFFY B` und in Klammern die Kennzeichnung, wenn es mehrere
Instanzen gibt. Festlegung und Grenzen:
[`docs/DEFINITIONEN.md`](docs/DEFINITIONEN.md), Abschnitt „Umgebungen".

**Betriebsart ist kein Umgebungsname.** `Werkbank` meint dieses Repo, `Release`
das Zielkonto; beides kann in BUFFY A und in BUFFY B laufen. Wer ein Gerät
meint, schreibt den Umgebungsnamen, nicht die Betriebsart.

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
keine Behauptung, die eine CI als Beleg ausgibt. Der Gate-Lauf in BUFFY B oder
BUFFY A ist der Nachweis, und der Commit-Body nennt die Umgebung. Unfertige
Zweige, Experimente und `WIP`-Commits sind hier normal.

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

## Doku ändern

Die Form ist verbindlich, weil zwei Agents sonst zwei Wahrheiten schreiben:

- **Kürzen statt ergänzen.** Eine neue Aussage ersetzt die alte an ihrer einen
  Stelle. Keine zweite Fassung daneben, keine Zahl in drei Dateien.
- **Anhänge unten.** Ein neuer Abschnitt hängt am Ende seines Dokuments an einem
  benannten Anker, nie mitten zwischen bestehende Abschnitte.
- **Nicht umnummerieren, nicht überschreiben.** Bestehende Einträge behalten
  Nummer und Wortlaut; ein gemergter Abschnitt wird nicht neu geschrieben.
- **Eine Heimat pro Aussage.** Welches Dokument was besitzt, steht in
  [`docs/DOKU.md`](docs/DOKU.md).
- **10 MB für `docs/` ohne `docs/archiv/`.** Über der Grenze wandert das Älteste
  unverändert ins Archiv. Gate: `kanon.archivgrenze` in `npm run test:docs`.

## Pull Request

Der Body nennt den Basis-Commit, die angefassten Dateien und je Konflikt eine
Zeile, wie er gelöst ist. Kein Konflikt wird stillschweigend verworfen: in der
Regel bleiben beide Änderungen, und der Body sagt, welche Stelle welche Fassung
trägt. Commits tragen die Identität des Repo-Inhabers, keinen Co-Author und
keinen Generator-Vermerk.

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
