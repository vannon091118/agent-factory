# Würfelspiel aus dem Daemon — Belege

Stand: 2026-12-12, Zweig `feat/dice-mission` von `516a8fc`.

## Was hier liegt

| Datei | Inhalt |
|---|---|
| `index.html` | das Spiel, so wie der Agent der Fabrik es geschrieben hat (Job `job-mxkb3w3e-163f34`) |
| `spiel-desktop-1440.png` | echte Chromium-Instanz, 1440 × 900, nach einem Wurf |
| `spiel-mobil-390.png` | echte Chromium-Instanz, 390 × 844, nach einem Wurf |
| `shots.json` | Viewports, sichtbarer Text, Knöpfe, Konsole und Seitenfehler beider Ansichten |

Der Screenshot zeigt Würfel, Ergebnis `4 + 4 = 8`, die Knöpfe „Würfeln" und
„Neustart". Konsole und Seitenfehler: 0 in beiden Ansichten.

## Der Job, der die Datei geschrieben hat

- Job: `job-mxkb3w3e-163f34`, Rolle `editor`, HTTP `202` über `POST /api/jobs`
- Freigabe: `POST /api/jobs/job-mxkb3w3e-163f34/release` mit `scope: edit`
- Provider und Modell: `nvidia`, `nvidia/nemotron-3.5-super-vl-120b-a12b`
- Tokens: 19.538, 4 Modellaufrufe, Exit 0
- Ergebnis: `index.html` im Workspace `dice`

## Die Missionskette und wo sie stehen blieb

- Mission: `mission-mxkahx2u-65fedc` (Lauf `lauf7`)
- Stufen: `plan` complete, danach `plan-review`; kein Weiterkommen
- Belegte Ausfälle in `plan-review`:
  - `job-mxkappcn-329ba5` `static-analyst` `complete_with_errors`, Exit 96
  - `job-mxkavhc6-a1d110` `evil-twin` `blocked`, Exit 96
  - `job-mxkay6dq-7892a3` `evil-twin` `complete_with_errors`, Exit 95,
    Fehler `CONTRACT-Block fehlt: weder "CONTRACT:" noch ein JSON-Block mit role/status/board`
- Ursache in der Stufe davor: der Planungsmanager legte Arbeit an, die in Stufe 1
  nicht ausführbar ist. `job-mxkabppx-1d5ecf` (`department-manager`, Exit 96):
  „Plan-Inhalt plan.steps[] des thinker-Jobs job-mxka3sa8-b7f4f5 nicht als Datei
  im Workspace und nicht über read_job_result einsehbar".
- Der Plan der Stufe wurde nie maschinenlesbar persistiert: `mission_steps` = 0.

Die Missionskette endet damit nach zwei von sieben Stufen. Der Job oben ist der
belegte Ausweichpfad über dieselbe HTTP-Tür, denselben Daemon und denselben
Provider — nicht die Mission.
