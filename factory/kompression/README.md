# Kompressionsarchiv — Bewertung

Stand: 2026-12-05. Dieses Verzeichnis ist **kein aktueller Agent-Factory-Verlauf**.
Es ist ein historisches Kompressionsarchiv aus dem externen
Where-We-Are-/Raylib-Projekt.

## Inventar

- **134 Kompressionsdateien** (ohne diese Bewertung), **1.004.415 Bytes**,
  **22.805 Zeilen**.
- Zeitraum laut Dateinamen: **2026-12-03 04:15 bis 2026-12-04 04:09**.
- Muster: `JJJJ-MM-TT-HHMM-<thema>.md`; keine byte-identischen Duplikate.
- **129 automatische Auto-Logs** mit leerem `## Auftrag`, leerer
  Entscheidungsliste und leerem nächsten Schritt; **128** enthalten den kaputten
  Marker `Branch: function gitBranch() {`.
- **4 narrative Dateien** und **1 inhaltlich gefüllter Auto-Sonderfall**.
- In den **134 Kompressionsdateien** nennen **0** „Agent Factory“; **116**
  nennen `where-we-are`, **92** `raylib`, **105** `simcore`/`world`.

## Nutzbarkeit für Agent Factory

Nahezu null. Die Dateien enthalten keine belastbaren Aussagen zu
`factory/lib`, `factory/server.mjs`, `factory/ui`, SQLite-Schema, Contract-v1
oder Model-Router. Sie sind als historische WWA-Provenienz interessant, nicht
als Memory oder Testgrundlage.

Der bisherige Verweis in `factory/MEMORY.md` war deshalb irreführend.
`factory/roles/post-commit.txt` erwartet außerdem eine `rollup.md`, die es hier
nicht gibt.

## Kuratierte Auswahl

Diese fünf Dateien sind die einzigen mit eigenständigem Inhalt:

- `2026-12-03-0415-branch-sync-und-pipeline-analyse.md` — WWA-Branch-/Pipeline-Analyse.
- `2026-12-03-0500-24h-review-und-engine-reparatur.md` — Engine-Reparatur und Review.
- `2026-12-03-0545-kontext-kompression-workbench-und-baseline.md` — Kontext-Workbench und Baseline.
- `2026-12-03-0700-review-gate-feature-branch-und-plan.md` — Review-Gate/Feature-Branch-Plan.
- `2026-12-03-0826-t2-planet-wrap-abschluss.md` — T2 Planet-Wrap, `simcore`, Tests.

## Entscheidung

1. Das Archiv wird **nicht** als Agent-Factory-Memory verwendet.
2. Wegen fehlender exakter Duplikate und ungeklärter Provenienz wird nichts
   blind gelöscht. Die 129 leeren Auto-Logs sind Ballast, aber erst nach
   Sicherung der WWA-Originale verschiebbar.
3. Der nächste saubere Schritt ist ein externes WWA-Archiv oder eine
   Rückführung ins WWA-Repo; danach kann hier ein kurzer `rollup.md` mit den
   fünf kuratierten Dateien entstehen.
4. Die Schema-/Contract-v1-Umstellung wird aus diesem Archiv **nicht**
   abgeleitet.
