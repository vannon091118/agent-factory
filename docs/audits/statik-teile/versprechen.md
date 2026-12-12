# Versprechen gegen Code, Missionskette — Teilbericht

**Prüfstand:** `dae5a0d` (= `origin/main`, #162), Worktree `.worktrees/statik`.
**Methode:** statische Analyse mit Pfad:Zeile und Aufrufstelle. Keine Laufzeitbehauptung.
**Grenze:** Im Worktree liegt kein `node_modules`; `npm test`, `npm run test:docs`,
`npm start` und jeder Missionslauf sind hier **nicht ausgeführt** und damit
`UNVERIFIED`. Zahlen sind aus dem Baum gelesen, nicht gemessen.

## Teil A — Zusage gegen Code

| Zusage (Quelle) | Ort in der Doku | Code-Beleg | Kategorie |
|---|---|---|---|
| Sieben Auftritte: Planung, Einwand, Werkbank, Gegenprobe, Härtung, Endabnahme, Übergabe | `README.md` „Sieben Auftritte“ | `factory/lib/mission/stages.mjs:14,19,27,32,37,42,49` — genau sieben Einträge; `stageDefinition()` `:61` | BELEGT |
| Mission anlegen per HTTP | `README.md` „POST /api/missions“ | `factory/server/routes/flow.mjs:323` → `startMission()` `factory/lib/mission.mjs:164`; Antwort `201` | BELEGT |
| Mission anlegen per MCP | `factory/README.md`, Startskript `mcp` | `factory/mcp.mjs:275` (`/api/missions`, POST) | BELEGT |
| Heartbeat schiebt die Stufen weiter | `factory/README.md:272` | `factory/lib/orchestrator/tick.mjs:34` → `advanceMissions()` `factory/lib/mission/advance.mjs:41` | BELEGT |
| Jede Stufe hat ein Gate | `docs/ROADMAP.md` „kein Abschluss ohne Contract“ | `factory/lib/mission/gate.mjs:178` `stageGate()`, gelesen `advance.mjs:301` | BELEGT |
| Abschluss nur mit Contract, Evidenz, ohne offene Kindjobs | `docs/ROADMAP.md` Zielbild | `gate.mjs:114` `treeState()` (`active/failed/gateFailed/warned`); Evidenz gegen Arbeitsbaum `gate.mjs:200` → `domain/contract.mjs:263` | BELEGT |
| Scope versioniert, `PATCH /api/missions/:id` | `docs/SYSTEMBESCHREIBUNG.md:240` | `mission.mjs:59` `updateMissionScope()`, `revision + 1` `:87` | BELEGT |
| Resume nach Blockade | `factory/README.md:291` | `mission.mjs` `resumeMission`; Route in `flow.mjs` | BELEGT |
| Falsifizierung ist Rückmeldung, kein Grabstein | `docs/ROADMAP.md` `0.0.17h` | `mission/falsification.mjs:41` Entscheidung, `:82` Rückfall auf `plan`, Deckel 2 Runden `:18` | BELEGT |
| Plan liegt in `mission_steps`, erst nach grünem Gate | `docs/ROADMAP.md` `0.0.17h` | `advance.mjs:103` Kandidat, Gate `:301`, Schreiben in `tx` `:331-334`; `mission/plan.mjs:170` `writePlan` | BELEGT |
| Push ist Gate-Stufe ohne Modelljob | `README.md` Auftritt sieben | `stages.mjs:51` `gate: true`; `advance.mjs:347`; `promptFor` `stages.mjs:149` liefert Gate-Text statt Prompt | BELEGT |
| SQLite-Persistenz | `README.md` „Persistenz: SQLite“ | `factory/lib/db.mjs:1`, `db/connection.mjs:9` (`node:sqlite`, WAL) | BELEGT |
| MCP über stdio | `README.md` „MCP über stdio“ | `factory/mcp.mjs` (18 Werkzeugnamen), Start über `npm run mcp` | BELEGT |
| GitHub nur lesend, bis Vertrauen erteilt | `README.md` „GitHub und die optionale Git-QA“ | `github/integration.mjs:450` wirft `github_trust_required` ohne `factory_trusted = 1`; Push nur auf `factory/integration/<branch>` `:400` | BELEGT |
| PR-Erzeugung | `README.md` „danach ein PR“ | `github/api.mjs:88`, `github/service.mjs:225`, Aufruf `integration.mjs:433` | BELEGT |
| Zwischenbericht nur bei Substanz, im Code geprüft | `README.md` „Zwischenberichte“ | `factory/lib/report-substance.mjs:50,78` (u. a. `failed_check`) | BELEGT |
| Docker als optionale Betriebsart | `docs/ROADMAP.md` Scope | `factory/Dockerfile`, `factory/docker-compose.yml`; `test:docker`/`test:docker:empty` zeigen auf existierende Dateien | BELEGT |
| Keine CI, keine Workflow-Datei | `README.md` FAQ, `AGENTS.md` | kein `.github/` im Baum | BELEGT |
| Jedes npm-Skript ruft eine existierende Datei | `package.json` | Prüfung aller 125 Skripte: **0 fehlende Zieldateien** (Ausnahmen ohne Datei: `vite`, `npm run`, `git config`, `playwright`) | BELEGT |
| Gate meldet `895 von 895` | `README.md:153` | Kein Beleg: `grep 895 docs/metrics/factory-metrics.csv` = 0 Treffer; `testrun_pass` = **2388**, Messung `2026-12-10` | NUR BEHAUPTET |
| Tiefenabnahme `2396 von 2396` | `README.md:153`, `docs/ROADMAP.md:60` | CSV kennt nur `testrun_pass=2388`; 2396 steht in keiner Messquelle | NUR BEHAUPTET |
| `npm test` Exit 0 mit `pass=895` am 11.12.2026 | `docs/ROADMAP.md:55` | Keine Messzeile mit 895; letzte CSV-Spalte `2026-12-12T23:29Z` trägt 2388 | NUR BEHAUPTET |
| `todo.md`-Kopf: Basis `origin/main @ 3abe3a8` | `todo.md:3` | `origin/main` ist `dae5a0d` (#162) | NUR BEHAUPTET (veraltet) |
| P1 „Missionskette endet in `plan-review`“, Ursache: Plan nicht persistiert | `todo.md` 2026-12-12 | Genannte Ursache im Code behoben: Gate `advance.mjs:301` vor Schreiben `:331`; `plan.mjs:170` schreibt. Durchlauf ohne Lauf offen | NUR BEHAUPTET (Ursache überholt) |
| „In wenigen Minuten ein laufender Leitstand“ | `docs/ROADMAP.md` Zielbild | Ohne `build:ui` liefert der Daemon 503 (`0.0.17f`); nicht ausgeführt | UNVERIFIED |
| Ein Kommando startet eine Mission („ein Auftrag rein“) | `README.md` Untertitel, „Starten“ | Kein CLI/npm-Skript legt eine Mission an. Nur HTTP, MCP-Werkzeug und UI (`ui/store.js:823`). `test:missions` und `demo` sind Tests | FEHLT |
| Missionsergebnis als Prozess-Exit | Auftrag Phase 3 („Ende mit Exit“) | Mission endet als DB-Zustand `complete`/`blocked` (`mission/markers.mjs:12,45`). Exits gibt es nur je Job (`job-exit.mjs:31,37,39`) | FEHLT |
| Artefakt je Mission | `docs/ROADMAP.md` „Evidenz“ | `mission/artifact.mjs` existiert; `GET /api/missions/:id` liefert Stufen, Jobs, Berichte (`flow.mjs:332`), kein Artefaktbündel | FEHLT (als Missions-Artefakt) |

### Zählung Teil A
**BELEGT 20 · NUR BEHAUPTET 5 · FEHLT 3**

## Teil B — Missionskette

Start: `POST /api/missions` (`flow.mjs:323`) → `startMission()` (`mission.mjs:164`)
→ Rechte-Preflight (`mission.mjs:235`) → `enqueueStage('plan')` (`mission.mjs:297`,
`schedule.mjs:47`) → Orchestrator-Job → Heartbeat `advanceMissions()`
(`tick.mjs:34`) → `stageGate` + `nextStage` (`advance.mjs:301-312`).

| # | Stufe | Datei:Zeile | Gate | Ergebnis ohne Provider-Schlüssel | Exit |
|---|---|---|---|---|---|
| 1 | `plan` | `stages.mjs:14` | `stageGate` (`gate.mjs:178`): Contract-Status, Rolle, `scope`+`acceptance` | Job läuft an, Modellaufruf scheitert an der Kapazität; `advance.mjs:303` blockt: „Stufe plan fehlgeschlagen (Job exit 3 …)“ | **3** (`job-exit.mjs:31`, kein Schlüssel) |
| 2 | `plan-review` | `stages.mjs:19` | zusätzlich Falsifizierung: `block` → neue Planrunde (`falsification.mjs:82`), ab Runde 3 Blockade (`:18`) | ohne Stufe 1 nicht erreichbar | 95 Contract, 96 Delegations-/Rundenlimit (`job-exit.mjs:37,39`) |
| 3 | `implement` | `stages.mjs:27` | Evidenzpflicht (`gate.mjs:200`) | – | 95/97 |
| 4 | `adversarial-review` | `stages.mjs:32` | Evidenzpflicht | – | 95/97 |
| 5 | `harden` | `stages.mjs:37` | offene `findings` blocken (`gate.mjs:192`), Warnung blockt (`:205`) | – | 95/96 |
| 6 | `final-gate` | `stages.mjs:42` | Warnung ist kein Pass (`gate.mjs:205`) | – | 95/96 |
| 7 | `push` | `stages.mjs:49`, `gate: true` `:51` | kein Modelljob: Release-Intent (`advance.mjs:347`), 3 Fehlversuche → Blockade (`:29`, `:93`) | – | kein Job-Exit; Missionszustand `blocked` |

**Wo die Kette ohne Schlüssel stirbt:** Stufe 1 `plan`, Job-Exit **3**,
Missionszustand `blocked` (`advance.mjs:303`, `markers.mjs:45`).
Mit Schlüssel, aber zu kleinem RPM-Fenster, derselbe Ort (Exit 3) — belegter
Lauf `mission-mxkahx2u-65fedc` in `todo.md` (`freiIn:49676`).
Ein keyless Provider trägt weiter: `docs/evidence/S2/e2e.log:71`
(`job.no_key_not_executed — complete/0`).

**Nur Hülle:** `push`. Kein Prompt, kein Job, nur Intent und Blockade nach drei
Versuchen. Das ist Absicht (`stages.mjs:51`, `advance.mjs:347`) — aber es ist
kein „siebter Auftritt“, sondern eine Zustandsmarke.

## Die drei krassesten Doku-Lügen

1. **`README.md:153` — „895 von 895 Prüfungen“.** Die CSV, laut `docs/DOKU.md`
   die einzige Zahlquelle, enthält 895 nicht; `testrun_pass` steht auf 2388
   (2026-12-10). Das README behauptet einen Messstand ohne Datei.
2. **`docs/ROADMAP.md:55-62` — „Ist-Stand am 11.12.2026, gemessen“.** Dieselbe
   Zahl, dieselbe fehlende Quelle — und der Block widerspricht dem eigenen Satz
   „Der Messstand steht im Messblock und in der CSV, nicht hier“.
3. **`todo.md:3` — „Basis `origin/main @ 3abe3a8`“.** `origin/main` ist
   `dae5a0d`; der P1 „Missionskette endet in `plan-review`“ nennt als Ursache
   die fehlende Plan-Persistenz, die `advance.mjs:301/331` und `plan.mjs:170`
   bereits behandeln.

## Offen / nicht geprüft

- Kein Lauf ausgeführt (kein `node_modules` im Worktree). Jede Exit-Aussage ist
  aus `job-exit.mjs` und `advance.mjs` gelesen, nicht beobachtet.
- `docs/SYSTEMBESCHREIBUNG.md` nur an den Zusagen geprüft, die README und
  Roadmap ebenfalls nennen; kein vollständiger Abgleich.
- Ob `docs-kanon.mjs` die README-Zahlen tatsächlich verbietet (die Datei behauptet
  es), ist nicht geprüft — der Gate-Lauf fehlt hier.
