# Contract-Entwurf: Mission Stufe 3 — Implementation

## scope
Diese Stufe deckt die Implementierung der Arbeitspakete ab. Die Umsetzung wird an einen Abteilungsmanager delegiert; Teamleads führen Entwickler und QA. Die Editor-Rolle editiert nicht selbst.

## acceptance
Die Implementierung ist abgeschlossen, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist und ein gültiger Contract mit belegter Evidence vorliegt.

## evidence
- factory/lib/mission.mjs:43–47 — Stage-Definition `implement` mit Instruction für delegierte Implementierung ohne eigenen Edit
- factory/lib/domain/contract.mjs:1 — Contract-Domaene für Validierung von scope, acceptance und evidence
- factory/lib/mission.mjs:492–505 — `stageGate` verlangt für `implement` auflösbare Evidenz (`datei:zeile`, Datei muss im Arbeitsbaum liegen)
- README.md:79 — Release-Gate Kontext: Mission steht nach erfolgreichem Baum auf `awaiting_release`
- todo.md:413 — Release-Gate: Push-Freigabe als persistente Runtime-Mechanik, kein Modelljob

## board
{
  "state": "working",
  "summary": "Implementation-Entwurf erstellt, keine Code-Änderung, kein Push.",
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
  "summary": "Contract-Entwurf für Mission Stufe 3 (Implementation) erstellt mit scope, acceptance, evidence und board.",
  "evidence": [
    { "path": "factory/lib/mission.mjs", "line": 43, "note": "Stage-Definition implement" },
    { "path": "factory/lib/domain/contract.mjs", "line": 1, "note": "Contract-Domaene" },
    { "path": "factory/lib/mission.mjs", "line": 492, "note": "stageGate verlangt Evidence für implement" },
    { "path": "README.md", "line": 79, "note": "Release-Gate Kontext" },
    { "path": "todo.md", "line": 413, "note": "Release-Gate Push-Freigabe" }
  ],
  "board": {
    "state": "working",
    "summary": "Implementation-Entwurf erstellt, keine Code-Änderung, kein Push.",
    "openTasks": [],
    "knownIssues": [],
    "checked": ["crosscheck"],
    "handoff": "crosscheck prüft syntaktische und inhaltliche Korrektur nach factory/lib/domain/contract.mjs"
  }
}
```