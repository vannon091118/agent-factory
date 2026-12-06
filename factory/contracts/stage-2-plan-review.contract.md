# Contract-Entwurf: Mission Stufe 2 — Plan-Review

## scope
Diese Stufe deckt den adversarialen Plan-Review ab. Der Plan wird auf Annahmen, Risiken und fehlende Abnahmekriterien geprüft. Es wird kein Code geschrieben und kein Edit vorgenommen. Die Planung wird an einen Abteilungsmanager delegiert.

## acceptance
Der Plan-Review ist abgeschlossen, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist und ein gültiger Contract mit scope und acceptance vorliegt.

## evidence
- factory/lib/mission.mjs:15–18 — Stage-Definition `plan-review` mit Instruction für adversarialen Prüfung ohne Code
- factory/lib/domain/contract.mjs:1 — Contract-Domaene für Parsen, Kanonisieren und Validieren des Modellvertrags
- factory/lib/mission.mjs:481–493 — `stageGate` prüft Contract-Status, Rolle, Evidenzauflösung und scope/acceptance vor Weitergabe
- README.md:265–270 — Release-Gate Kontext: Mission steht nach erfolgreichem Baum auf `awaiting_release` (Push-Stufe)
- todo.md:59–69 — Release-Gate: Push-Freigabe als persistente Runtime-Mechanik, kein Modelljob

## board
{
  "state": "working",
  "summary": "Plan-Review-Entwurf erstellt, keine Code-Änderung, kein Push.",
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
  "summary": "Contract-Entwurf für Mission Stufe 2 (Plan-Review) erstellt mit scope, acceptance, evidence und board.",
  "evidence": [
    { "path": "factory/lib/mission.mjs", "line": 15, "note": "Stage-Definition plan-review" },
    { "path": "factory/lib/domain/contract.mjs", "line": 1, "note": "Contract-Domaene" },
    { "path": "factory/lib/mission.mjs", "line": 481, "note": "stageGate Vertragsvalidierung" },
    { "path": "README.md", "line": 265, "note": "Release-Gate Kontext" },
    { "path": "todo.md", "line": 59, "note": "Release-Gate Push-Freigabe" }
  ],
  "board": {
    "state": "working",
    "summary": "Plan-Review-Entwurf erstellt, keine Code-Änderung, kein Push.",
    "openTasks": [],
    "knownIssues": [],
    "checked": ["crosscheck"],
    "handoff": "crosscheck prüft syntaktische und inhaltliche Korrektur nach factory/lib/domain/contract.mjs"
  }
}
```