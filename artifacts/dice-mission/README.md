# Würfelspiel aus dem Daemon — Belege

Stand: 2026-12-13, `main` ab `9acc153`. Der Code des Zweigs `feat/dice-mission`
(`a15e7da`) ist nicht uebernommen; die Protokolle der Missionslaeufe sind es.
Der Grund steht unten unter „Was aus dem Zweig nicht mitkam“.

## Was hier liegt

| Datei | Inhalt |
|---|---|
| `index.html` | das Spiel aus Job `job-mxkb3w3e-163f34`, nachträglich von Hand nachgebessert (siehe unten) |
| `spiel-desktop-1440.png` | echte Chromium-Instanz, 1440 × 900, nach einem Wurf |
| `spiel-mobil-390.png` | echte Chromium-Instanz, 390 × 844, nach einem Wurf |
| `shots.json` | Viewports, sichtbarer Text, Knöpfe, Konsole und Seitenfehler beider Ansichten |
| `protokoll-mission-mxkrkuj0-356398.json` | Lauf 12: Mission, Stufen, Jobs, Trace, Ende `blocked` in `plan` |
| `protokoll-mission-mxks7wtg-5dd976.json` | Lauf 13: derselbe Weg, Ende `blocked` mit Contract-Status `partial` |
| `protokoll-mission-mxku8rkr-f8756c.json` | Lauf 16: `plan` complete, `plan-review` liest `.factory/mission-plan.json` Revision 2 |

Der Screenshot zeigt Würfel, Ergebnis `4 + 4 = 8`, die Knöpfe „Würfeln" und
„Neustart". Konsole und Seitenfehler: 0 in beiden Ansichten.

## Nachbesserung von Hand (2026-12-13)

Die Screenshots zeigen den Stand des Agenten. Danach wurden drei belegte Mängel
im Spiel behoben, gemessen im gerenderten Zustand in Chromium:

| Punkt | vorher | nachher |
|---|---|---|
| Kontrast „Neustart" ruhend | `#888` auf weiß, 3,54:1 | `#555` auf weiß, 7,46:1 |
| Kontrast „Neustart" bei Hover | `#aaa`, 2,32:1 | `#444`, 9,74:1 |
| Startzustand der Würfel | beide `⚀` (sah wie eine Eins aus) | `–` als Platzhalter, 4,54:1 |
| Vorlesesoftware | kein `aria`-Attribut | `role="status"` + `aria-live="polite"` am Ergebnis, `role="img"` mit Augenzahl an jedem Würfel |
| `button:disabled` | Regel ohne Einsatzstelle | sperrt beide Knöpfe für 300 ms während der Wurf-Animation, 8,11:1 |

Nachgemessen mit Playwright: Wurf, Neustart, Tab und Enter laufen; Konsole und
Seitenfehler 0. Der Vorlesebaum kommt als `status: Würfeln Sie!` und
`img "Würfel 1: noch nicht gewürfelt"` an. Eine echte Sprachausgabe wurde nicht
gefahren.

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

## Die Missionsläufe 12, 13 und 16

Drei Protokolle, je aus der Lauf-DB gezogen. Sie tragen Ziel, Abnahme,
Workspace, Session, Modell-Pool, alle sieben Stufen, die Jobs des Laufs und den
Trace. Keine absoluten Pfade, keine Schlüssel, keine Zugangsdaten: `workspace`
ist der Name (`dice`), die Pfade darin beginnen bei `factory/workspaces/tmp/`,
die Daemon-Zeile nennt `127.0.0.1` und eine Temp-DB.

| Lauf | Mission | Ende | Was der Trace sagt |
|---|---|---|---|
| 12 | `mission-mxkrkuj0-356398` | `blocked` in `plan`, Exit 2 | Stufe `plan` mit Exit 96, ein Baumfehler |
| 13 | `mission-mxks7wtg-5dd976` | `blocked` in `plan`, Exit 2 | `Contract-Status partial ist keine Abnahme` |
| 16 | `mission-mxku8rkr-f8756c` | Treiber mit Ctrl+C beendet, Exit 130 | `plan` complete, `plan-review` laeuft und liest den Plan als Datei |

<!-- journal:beginn (erzeugt von journal-auswertung.mjs — nicht von Hand aendern) -->
Aus den Journalen gelesen (nicht von Hand gepflegt):

- lauf7 (Log) (`mission-mxkahx2u-65fedc`, mission-lauf7.log): running/plan → running/plan-review.
- lauf12 (`mission-mxkrkuj0-356398`, protokoll-mission-mxkrkuj0-356398.json): running/plan → running/plan-review → running/plan → blocked/plan, `plan-review` um 2026-12-12 18:48 Uhr.
- lauf13 (`mission-mxks7wtg-5dd976`, protokoll-mission-mxks7wtg-5dd976.json): running/plan → blocked/plan.
- lauf16 (`mission-mxku8rkr-f8756c`, protokoll-mission-mxku8rkr-f8756c.json): kein Journal im Protokoll — daraus ist keine Stufen-Aussage ableitbar.

Laufe in `plan-review` laut Journal: lauf7 (Log) (`mission-mxkahx2u-65fedc`), lauf12 (`mission-mxkrkuj0-356398`). Damit ist jeder aeltere Satz, der einen einzigen dieser Lauufe nennt, falsch; massgeblich ist diese Liste.
<!-- journal:ende -->

## Was aus dem Zweig nicht mitkam

Der Plan fällt auf `main` erst nach grünem Gate in `mission_steps`
(`factory/lib/mission/advance.mjs:98`, `:104`, `:336`); der Prüfer liest ihn als
JSON im Prompt (`factory/lib/mission/schedule.mjs:82`), nicht als Datei. Das ist
die Entscheidung aus `0.0.17h` und bleibt. Die Protokolle belegen den Lauf, der
Code bleibt draußen.
