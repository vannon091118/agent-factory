# AGENTS.md — Einstieg für jeden Agenten

**Zuerst: [`0-REVIEW-VECTOR-MATRIX.md`](0-REVIEW-VECTOR-MATRIX.md).**
Das ist das verbindliche Bewertungsmodell für jedes unabhängige Review.
Warum die Datei so heißt und wie sie gefunden wird, steht dort im Einstiegsblock.

Wer einen Review startet, liest die Matrix vor der ersten Bewertung.

## Agenten (alphabetisch)

| Agent | Einstieg | Hinweis |
|---|---|---|
| Buffy | diese Datei | Projektvorgabe; Freebuff lädt sie nicht automatisch |
| Claude | `CLAUDE.md` | Claude Code liest `CLAUDE.md` automatisch |
| Codex | diese Datei | `AGENTS.md` ist die Konvention |
| jeder weitere Agent | diese Datei | gleiche Regeln, keine Ausnahme |

## Review-Rollen im Baum

Diese Rollen bewerten im Betrieb. Ihre Prompts nennen die Matrix in der ersten
Zeile nach dem Skillinhalt; `factory/test/prompt-plan.mjs` hält den Prompt-Stand.

| Rolle | Figur | Aufgabe |
|---|---|---|
| `crosscheck` | Jenova | Gegenprüfung, Spiegel der Aussagen |
| `evil-twin` | Lillith | Falsifizierung vor der Plan-Abnahme |
| `gate` | Torwächter | Abnahme gegen den Contract |
| `red-team` | Schattenassassine | adversarialer Angriff auf Annahmen |
| `static-analyst` | Runenleserin | statische Analyse und Belegprüfung |

Vollständige Besetzung: [`docs/agent-assets/CAST.md`](docs/agent-assets/CAST.md).

## Pflichtdokumente

1. [`0-REVIEW-VECTOR-MATRIX.md`](0-REVIEW-VECTOR-MATRIX.md) — Bewertung
2. [`docs/SYSTEMBESCHREIBUNG.md`](docs/SYSTEMBESCHREIBUNG.md) — Mechanik und Tests
3. [`docs/ARCHITEKTUR.md`](docs/ARCHITEKTUR.md) — Ist-Zustand des Codes
4. [`docs/DOKU.md`](docs/DOKU.md) — welches Dokument was besitzt
