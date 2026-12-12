# CLAUDE.md

**Zuerst lesen: [`0-REVIEW-VECTOR-MATRIX.md`](0-REVIEW-VECTOR-MATRIX.md).**

Diese Datei ist nur der Einstieg für Claude Code, weil Claude Code `AGENTS.md`
nicht automatisch liest. Die Regeln stehen nicht hier, sondern in der Matrix:
Analyse-Gate, zehn Bewertungsvektoren, Evidenzstufen, Priorisierung,
Score-Obergrenzen und das Finding-Format.

Der gemeinsame Einstieg für alle Agenten steht in [`AGENTS.md`](AGENTS.md):
dort stehen die zwei Betriebsarten (Werkbank und Release) und die Regel, wann
`--no-verify` erlaubt ist. Die Begriffe Gate, Probe, Beweis, `belegt`,
`UNVERIFIED`, `behoben`, `entschieden`, `Eigentümer`, `akzeptiert` und
Release-Score legt [`docs/DEFINITIONEN.md`](docs/DEFINITIONEN.md) fest, ebenso
die zwei Umgebungen `BUFFY A` (Windows-Gerät) und `BUFFY B` (diese Cloud).
Die Doku-Regeln (kürzen statt ergänzen, Anhang unten, 10 MiB für `docs/`) und
die PR-Body-Pflicht stehen in `AGENTS.md`.
