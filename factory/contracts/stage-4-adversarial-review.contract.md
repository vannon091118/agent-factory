# Contract-Entwurf: Mission Stufe 4 — Adversarial Review

## scope
Diese Stufe deckt den adversarialen Review der Implementierung und Tests ab. Die Prüfung wird an einen Abteilungsmanager delegiert; es erfolgt kein eigener Edit.

## acceptance
Der adversarial Review ist abgeschlossen, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist und ein gültiger Contract mit belegter Evidence vorliegt.

## evidence
- factory/lib/mission.mjs:23–26 — Stage-Definition `adversarial-review` mit Instruction für adversarialen Prüfung ohne eigenen Edit
- factory/lib/domain/contract.mjs:1 — Contract-Domaene für Validierung von scope, acceptance und evidence
- factory/lib/mission.mjs:481–493 — `stageGate` verlangt für `adversarial-review` auflösbare Evidenz (`datei:zeile`, Datei muss im Arbeitsbaum liegen)
- README.md:265–270 — Release-Gate Kontext: Mission steht nach erfolgreichem Baum auf `awaiting_release`
- todo.md:59–69 — Release-Gate: Push-Freigabe als persistente Runtime-Mechanik, kein Modelljob

## board
{
  "state": "working",
  "summary": "Adversarial-Review-Entwurf erstellt, keine Code-Änderung, kein Push.",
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
  "summary": "Contract-Entwurf für Mission Stufe 4 (Adversarial Review) erstellt mit scope, acceptance, evidence und board.",
  "evidence": [
    { "path": "factory/lib/mission.mjs", "line": 23, "note": "Stage-Definition adversarial-review" },
    { "path": "factory/lib/domain/contract.mjs", "line": 1, "note": "Contract-Domaene" },
    { "path": "factory/lib/mission.mjs", "line": 481, "note": "stageGate verlangt Evidence für adversarial-review" },
    { "path": "README.md", "line": 265, "note": "Release-Gate Kontext" },
    { "path": "todo.md", "line": 59, "note": "Release-Gate Push-Freigabe" }
  ],
  "board": {
    "state": "working",
    "summary": "Adversarial-Review-Entwurf erstellt, keine Code-Änderung, kein Push.",
    "openTasks": [],
    "knownIssues": [],
    "checked": ["crosscheck"],
    "handoff": "crosscheck prüft syntaktische und inhaltliche Korrektur nach factory/lib/domain/contract.mjs"
  }
}
```