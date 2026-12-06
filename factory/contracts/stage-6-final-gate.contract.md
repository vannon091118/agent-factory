# Contract-Entwurf: Mission Stufe 6 — Endabnahme

## scope
Diese Stufe deckt die Endabnahme mit Evidenz, Tests und offenen Grenzen ab. Die Endabnahme wird an einen Abteilungsmanager delegiert. `complete` wird nur mit belegter Abnahme gemeldet.

## acceptance
Die Endabnahme ist abgeschlossen, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist, der Contract-Status `complete` (nicht `complete_with_warnings`) ist und scope sowie acceptance belegt sind.

## evidence
- factory/lib/mission.mjs:30–33 — Stage-Definition `final-gate` mit Instruction für Endabnahme mit belegter Abnahme
- factory/lib/domain/contract.mjs:1 — Contract-Domaene für Validierung von scope, acceptance und evidence
- factory/lib/mission.mjs:481–493 — `stageGate` lehnt `final-gate` mit `complete_with_warnings` ab und verlangt auflösbare Evidenz
- README.md:265–270 — Release-Gate Kontext: Mission steht nach erfolgreichem Baum auf `awaiting_release`
- todo.md:59–69 — Release-Gate: Push-Freigabe als persistente Runtime-Mechanik, kein Modelljob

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
    { "path": "factory/lib/mission.mjs", "line": 30, "note": "Stage-Definition final-gate" },
    { "path": "factory/lib/domain/contract.mjs", "line": 1, "note": "Contract-Domaene" },
    { "path": "factory/lib/mission.mjs", "line": 481, "note": "stageGate lehnt final-gate mit complete_with_warnings ab" },
    { "path": "README.md", "line": 265, "note": "Release-Gate Kontext" },
    { "path": "todo.md", "line": 59, "note": "Release-Gate Push-Freigabe" }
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