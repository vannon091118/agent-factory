# AGENTS.md — Einstieg für jeden Agenten

**Zuerst: [`0-REVIEW-VECTOR-MATRIX.md`](0-REVIEW-VECTOR-MATRIX.md).**
Das ist das verbindliche Bewertungsmodell für jedes unabhängige Review.
Warum die Datei so heißt und wie sie gefunden wird, steht dort im Einstiegsblock.

Wer einen Review startet, liest die Matrix vor der ersten Bewertung.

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
