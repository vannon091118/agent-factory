# Contract-Entwurf: Mission Stufe 6 — Endabnahme

## scope
Diese Stufe deckt die Endabnahme mit Evidenz, Tests und offenen Grenzen ab. Die Endabnahme wird an einen Abteilungsmanager delegiert. `complete` wird nur mit belegter Abnahme gemeldet.

## acceptance
Die Endabnahme ist abgeschlossen, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist, der Contract-Status `complete` (nicht `complete_with_warnings`) ist und scope sowie acceptance belegt sind.

## evidence
- factory/lib/mission.mjs:58–62 — Stage-Definition `final-gate` mit Instruction für Endabnahme mit belegter Abnahme
- factory/lib/domain/contract.mjs:1 — Contract-Domaene für Validierung von scope, acceptance und evidence
- factory/lib/mission.mjs:492–505 — `stageGate` lehnt `final-gate` mit `complete_with_warnings` ab und verlangt auflösbare Evidenz
- README.md:79 — Release-Gate Kontext: Mission steht nach erfolgreichem Baum auf `awaiting_release`
- todo.md:413 — Release-Gate: Push-Freigabe als persistente Runtime-Mechanik, kein Modelljob

## board
{
  "state": "working",
  "summary": "Final-Gate-Entwurf erstellt, keine Code-Änderung, kein Push.",
  "openTasks": [],
  "knownIssues": [],
  "checked": ["crosscheck"],
  "handoff": "crosscheck prüft syntaktische und inhaltliche Korrektur nach factory/lib/domain/contract.mjs"
}

CONTRACT:
```json
{
  "role": "editor",
  "status": "complete",
  "summary": "Contract-Entwurf für Mission Stufe 6 (Endabnahme) erstellt mit scope, acceptance, evidence und board.",
  "evidence": [
    { "path": "factory/lib/mission.mjs", "line": 58, "note": "Stage-Definition final-gate" },
    { "path": "factory/lib/domain/contract.mjs", "line": 1, "note": "Contract-Domaene" },
    { "path": "factory/lib/mission.mjs", "line": 492, "note": "stageGate lehnt final-gate mit complete_with_warnings ab" },
    { "path": "README.md", "line": 79, "note": "Release-Gate Kontext" },
    { "path": "todo.md", "line": 413, "note": "Release-Gate Push-Freigabe" }
  ],
  "board": {
    "state": "working",
    "summary": "Final-Gate-Entwurf erstellt, keine Code-Änderung, kein Push.",
    "openTasks": [],
    "knownIssues": [],
    "checked": ["crosscheck"],
    "handoff": "crosscheck prüft syntaktische und inhaltliche Korrektur nach factory/lib/domain/contract.mjs"
  }
}
```
## Bühne

Der Abschluss schreibt die Identitätszeile: `stageText` (optional, höchstens 280 Zeichen) wird im Contract normalisiert, vom Orchestrator über `recordTurnIdentity` gespeichert und als live generierter Bühnen-Text im Leitstand angezeigt. Status-Dialog und Idle-Satz liegen in derselben SQLite-Wahrheit (`agent_identities`), der getrackte Seed steht in `factory/identities.csv`, der Laufzeit-Export in `factory/data/agent-identities.csv`. Der Pool ist pro Rolle auf 100 Bausteine begrenzt; die Kompression läuft als ein Outjob, der Redundanz senkt und Variation erhöht.
