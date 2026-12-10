# Phase Research — Skills, Rollen-Prompts, Job-Templates als gewichtete Token-Kosten

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Read-only. Kein Quellcode geändert, kein Commit. Messung am Arbeitsbaum vom 2026-12-06.

## 0. Methode und Grenzen

Gemessen wurde der **tatsächlich assemblierte** Prompt, nicht die Quelldatei:

- `loadRole(role)` inklusive injizierter Skills und `contractReminder(role)`.
- `toolDefsFor(role)` als JSON, also das, was pro Modellaufruf an Tool-Schema mitgeht
  (`factory/lib/llm.mjs:57-59`).
- Tokenzahl = **Bytes / 4**. Das ist eine Schätzung, kein Tokenizer. Es gibt im Repo
  keinen Tokenizer und keine echte Tokenmessung vor dem Provider-Call.
- Das Board-Digest ist datenabhängig und hier **nicht** eingerechnet; seine Größe wächst
  mit der Zahl der Agenten-Statuszeilen (siehe 2.4).
- Kein Provider-Call, kein Live-Lauf, keine DB. Die Zahlen sind statisch am Code belegt.

## 1. Messung

### 1.1 Alle 28 Rollen, assemblierter Systemprompt + Tool-Schema

`roleBytes` = Rollendatei, `skillBytes` = injizierte Skills, `systemBytes` = Rolle+Skills+
Contract-Reminder, `toolBytes` = JSON der Tool-Definitionen.

| Rolle | roleBytes | skillBytes | systemBytes | system≈tok | toolBytes | gesamtBytes | gesamt≈tok |
|---|---:|---:|---:|---:|---:|---:|---:|
| post-commit | 2836 | 6394 | 9540 | 2385 | 977 | 10517 | 2629 |
| test-agent | 1558 | 5964 | 7825 | 1956 | 1478 | 9303 | 2325 |
| distill | 1545 | 5464 | 7309 | 1827 | 977 | 8286 | 2071 |
| harden | 758 | 6112 | 7175 | 1794 | 977 | 8152 | 2038 |
| basher | 1698 | 3966 | 5993 | 1498 | 977 | 6970 | 1742 |
| red-team | 1163 | 4413 | 5907 | 1477 | 977 | 6884 | 1721 |
| crosscheck | 1031 | 4413 | 5777 | 1444 | 977 | 6754 | 1688 |
| atomizer | 1640 | 3579 | 5642 | 1411 | 977 | 6619 | 1654 |
| evil-twin | 803 | 4413 | 5548 | 1387 | 977 | 6525 | 1631 |
| gate | 1110 | 3966 | 5403 | 1351 | 977 | 6380 | 1595 |
| preflight | 1057 | 3966 | 5355 | 1339 | 977 | 6332 | 1583 |
| function-mapper | 727 | 4208 | 5277 | 1319 | 977 | 6254 | 1563 |
| kontext | 1289 | 3576 | 5202 | 1301 | 977 | 6179 | 1544 |
| thinker | 1410 | 3352 | 5163 | 1291 | 977 | 6140 | 1535 |
| publish | 672 | 4114 | 5122 | 1281 | 977 | 6099 | 1524 |
| editor | 1685 | 3093 | 5113 | 1278 | 1600 | 6713 | 1678 |
| reason | 657 | 4114 | 5106 | 1277 | 977 | 6083 | 1520 |
| code-searcher | 1221 | 3266 | 4830 | 1208 | 977 | 5807 | 1451 |
| export-mapper | 660 | 3731 | 4729 | 1182 | 977 | 5706 | 1426 |
| orchestrator | 2856 | 1394 | 4682 | 1171 | 4635 | 9317 | 2329 |
| code-researcher | 959 | 3352 | 4652 | 1163 | 977 | 5629 | 1407 |
| harvest | 712 | 3576 | 4625 | 1156 | 977 | 5602 | 1400 |
| compress | 598 | 3674 | 4602 | 1151 | 977 | 5579 | 1394 |
| synthesize | 659 | 3506 | 4494 | 1124 | 977 | 5471 | 1367 |
| static-analyst | 741 | 3352 | 4433 | 1108 | 977 | 5410 | 1352 |
| file-picker | 909 | 3017 | 4268 | 1067 | 977 | 5245 | 1311 |
| team-lead | 2093 | 1394 | 3916 | 979 | 4737 | 8653 | 2163 |
| department-manager | 1938 | 1394 | 3770 | 943 | 4631 | 8401 | 2100 |

### 1.2 Summen

| Kennzahl | Wert |
|---|---:|
| Rollendateien gesamt | 34.985 B |
| Skill-Dateien gesamt (16 Stück) | 37.167 B |
| Assemblierte Systemprompts, alle 28 Rollen | **151.458 B** (~37.865 tok) |
| Tool-Schemas, alle 28 Rollen | **39.552 B** (~9.888 tok) |
| Summe Prompt+Schema, jede Rolle einmal | **191.010 B** (~47.753 tok) |
| `skill/output-contract.md` (28× injiziert) | 1.361 B × 28 = **38.108 B** |
| Anteil Contract-Skill am assemblierten Systemprompt | **25,2 %** |
| Systemprompt der 15 im Delegationsgraph **nicht erreichbaren** Rollen | **85.146 B** (56,2 %) |

### 1.3 Wiederholte Aufrufe pro Job

`llm.mjs:57-59` baut die Tool-Definitionen einmal pro `chat()`-Aufruf; das `messages`-Array
inklusive `system` wird bei **jedem Schritt** erneut gesendet (`orchestrator.mjs:934-936`,
`llm.mjs:145-155`, `llm.mjs:330-361`). `maxSteps` ist 6 (`factory/config.json:10`), plus ein
Final-Call ohne Tools (`llm.mjs:142-147`).

Für einen Orchestrator-Stufenjob ohne Tool-Ergebnisse:

- 1 Schritt: 4.682 B System + 4.635 B Schema = **9.317 B ≈ 2.329 tok**
- 6 Tool-Schritte + 1 Final-Call: **~65 KB ≈ 16.300 tok** reiner Prompt-/Schema-Boilerplate
- 7 Missionsstufen (`mission.mjs:19-55`): **~114.000 tok** Boilerplate pro Mission, bevor
  ein einziges Arbeitsergebnis entsteht.

Das ist Arithmetik aus den gemessenen Bytes, keine Provider-Messung. Die tatsächlichen
`prompt_tokens` stehen nach dem Call in `routing.done` (`llm.mjs:288-296`), werden aber
nicht pro Rolle/Promptteil ausgewertet.

## 2. Wie der Prompt pro Job entsteht

### 2.1 Rollen + Skills

`factory/lib/roles.mjs:64-100`:

1. Zeile 1 `SKILLS:` wird gelesen und entfernt (`roles.mjs:78-84`).
2. Jede Referenz wird über `skillFile()` aufgelöst: **zuerst `skill/<basename>`**, dann
   `path.resolve(ROOT, ref)` (`roles.mjs:45-62`).
3. Fehlt eine Skill-Datei, wird **kein Fehler** geworfen, sondern
   `<!-- Skill fehlt: ref -->` injiziert (`roles.mjs:59`). Der Job läuft mit fehlender Regel.
4. `{{"Skillinhalt"}}` wird per `replaceAll` ersetzt (`roles.mjs:85-87`); fehlt der
   Platzhalter, werden die Skills **vor** den Rollentext gesetzt (`roles.mjs:88`).
5. `MODE_SUFFIX` (strict/loose) kommt danach (`roles.mjs:93-96`).

Es gibt **keine** Priorität, **kein** Byte-Budget, **keine** Deduplizierung und **keine**
rollenabhängige Auswahl. Die Rolle bekommt immer alle genannten Skills vollständig.

### 2.2 Rollentext + Task + Contract

`factory/lib/orchestrator.mjs:838-848`:

- `taskText = task + context`, dann werden `{{auftrag}}`, `{{frage}}`, `{{befehl}}` usw.
  ersetzt (`:839-846`).
- `systemContent = roleText + contractReminder(role)` (`:847`).
- `systemBytes = Buffer.byteLength(systemContent)` (`:848`).
- `promptLimit = max(512, hardLimit - systemBytes)` (`:849`).

Der Systemprompt wird also **vom Kontextbudget abgezogen**, aber selbst **nicht begrenzt**.
Ein aufgeblähter Rollenprompt frisst das Task-Budget; die einzige harte Grenze ist
`contextMaxBytes = 4.000.000` (`factory/config.json:8`) bzw. das Modellfenster
(`orchestrator.mjs:811-820`). Praktisch ist der Systemprompt ungedeckelt.

### 2.3 Board-Digest in jedem Job

`board-context.mjs:9-38`: Jeder Prompt bekommt das Board als Text angehängt
(`routeUserPrompt`, `:41-61`, Aufruf `orchestrator.mjs:850`). Das Digest enthält:

- bis zu 20 Agenten-Statuszeilen (`board-context.mjs:22-27`), jede mit frei formuliertem
  `summary`, `openTasks`, `knownIssues`, `checked` — **ohne Längenbegrenzung**,
- bis zu 8 offene Threads mit je 3 Kommentaren (`:29-37`).

Es gibt keine Byte-Grenze für dieses Digest. Es wächst mit dem Schwarm und wird in jeden
Job kopiert. Der Trim (`fitPromptText`, `orchestrator.mjs:674-702`) schneidet den Prompt
hart am Ende ab und markiert das; das Board steht am Ende und ist damit als Erstes betroffen.

### 2.4 Missionsstufen

`mission.mjs:66-101` baut pro Stufe einen eigenen Prompt mit wiederholten Regeln:
Delegationspflicht, `scope`/`acceptance`, `report_progress`, Scope-Korrektur,
`read_job_result`, „kein Push". Das dupliziert `orchestrator.txt:1-60` und wird siebenmal
pro Mission gesendet. Gemessen: der Stufenblock ist ~1.500 B, zusätzlich zum 4.682-B-
Orchestrator-Systemprompt.

### 2.5 Tool-Schemas

`toolDefsFor(role)` (`factory/lib/tools.mjs:204-244`):

| Rollenklasse | Tools | Bytes |
|---|---|---:|
| Leserollen | read_file, list_dir, search_code | 977 |
| Editor | + write_file, replace_in_file | 1.600 |
| test-agent | + run_test | 1.478 |
| Manager (orchestrator, department-manager, team-lead) | + dispatch_job(s), release_job, repair_job, report_progress, read_job_result | 4.631–4.737 |

Die Manager-Schemas sind **49 %** des jeweiligen Prompt-Gesamtgewichts vor Task. Sie werden
in jedem Schritt erneut gesendet. Eine stufenabhängige Tool-Auswahl gibt es nicht.

## 3. Duplikate, Widersprüche, Drift

### 3.1 P0-Widerspruch: Editor darf schreiben, sein Skill verbietet es

- `factory/roles/editor.txt:5`: „Du darfst die angeforderte Datei aendern"
- `factory/roles/editor.txt:17-19`: „Nutze `replace_in_file` … `write_file`"
- `skill/unified-diff.md:4`: „Du wendest sie nicht selbst an."
- `skill/unified-diff.md:14`: „Keine Schreibwerkzeuge und keine Dateiveränderung."
- `skill/unified-diff.md:17`: „Keine vollständigen Dateien statt Diffs ausgeben."

Der Editor lädt genau diesen Skill in Zeile 1 (`editor.txt:1`). Das Modell bekommt zwei
unvereinbare Aufträge. Ergebnis ist modellabhängig: entweder ein Diff statt einer Änderung
oder eine verweigerte Änderung mit Verweis auf den Skill.

### 3.2 P0-Widerspruch: Der Contract-Skill beschreibt ein unvollständiges Pflichtformat

- `skill/output-contract.md:8-30` definiert „Pflichtformat" mit `role`, `status`, `summary`,
  `evidence` — **ohne `board`**.
- `factory/lib/domain/contract.mjs:72-84` verlangt zwingend `board`, `board.state`,
  `board.summary`, `openTasks`, `knownIssues`, `checked`, `handoff`.
- `roles.mjs:102-113` hängt zusätzlich einen `contractReminder` an, der `board` verlangt.

Damit stehen zwei Formate mit dem Etikett „Pflicht" im selben Prompt. Wer dem Skill folgt,
produziert `invalid_contract` (Exit 95). Das ist kein theoretisches Risiko: der Validator
weist es hart ab.

### 3.3 Drift: Zahl der Format-Reparaturen

- `skill/output-contract.md:36`: „korrigiert die Runtime **genau einmal**"
- `factory/config.json:21`: `"contractRetries": 2`
- `factory/lib/orchestrator.mjs:969`: `attempt <= Number(config.contractRetries || 1)` →
  Initialversuch + 2 Reparaturen = **3 Versuche**.

Die Doku im Prompt ist falsch. `skill/README.md:60` sagt dagegen „Bis zu zwei" — die beiden
Skill-Dokumente widersprechen sich zusätzlich.

### 3.4 P1-Bug: Atomizer-Platzhalter ist escaped

- `factory/roles/atomizer.txt:3` enthält `{{\"Skillinhalt\"}}` (mit Backslashes).
- `roles.mjs:86` prüft exakt `{{"Skillinhalt"}}`.
- Folge: Der Platzhalter wird **nicht** ersetzt. Die Skills werden nach dem Fallback
  `roles.mjs:88` **vor** den Rollentext gesetzt, der literale Platzhalter bleibt im Prompt.

Nachgewiesen mit `loadRole('atomizer')`: `text.includes('Skillinhalt') === true`, der Text
beginnt mit `<!-- skill/context-map.md -->`, nicht mit „Du bist der Atomizer". Der Agent
liest zuerst zwei Skills und danach die Rolle; die gedachte Injektionsstelle ist kaputt.
Kosten: die Rollenidentität steht hinter 3.579 B Skilltext statt an erster Stelle.

### 3.5 Duplikation von Regeln

Gezählt über `factory/roles/*.txt` und `skill/*.md`:

| Regel | Rollen mit Nennung | Skills mit Nennung |
|---|---:|---:|
| `CONTRACT` | 28 | 4 |
| „Deutsch" | 22 | 0 |
| „Pfad:Zeile" | 15 | 0 |
| „erfinde/erfunden" | 6 | 4 |
| `board` | 6 | 1 |

`skill/output-contract.md` wird in **alle 28** Rollen injiziert (1.361 B, 25,2 % des
assemblierten Systemprompts). Dieselbe Contract-Pflicht steht zusätzlich in
`roles.mjs:102-113` und in `factory/contracts/output.json`. Drei Quellen, ein Vertrag.

### 3.6 Rollen ohne erreichbaren Pfad

`factory/lib/domain/hierarchy.mjs:12-17` enthält 13 erreichbare Rollen. Von 28 Rollen auf
Platte sind **15 nicht im Delegationsgraphen**:

- bewusst ausgeschlossen laut Kommentar `hierarchy.mjs:7-10`: `gate`, `preflight`,
  `publish`, `harden`,
- nur über direkten API-/Batch-Aufruf erreichbar, nicht über den Orchestrator: `basher`,
  `distill`, `evil-twin`, `export-mapper`, `file-picker`, `function-mapper`, `harvest`,
  `kontext`, `post-commit`, `reason`, `synthesize`.

Diese 15 Rollen tragen **85.146 B** Systemprompt (56,2 % des Gesamtgewichts), die im
orchestrierten Missionspfad nie geladen werden. `post-commit` (10.517 B gesamt) ist die
teuerste Rolle im Repo und wird von keiner Delegation erreicht. Das ist kein Fehler der
Rollen, aber ein Gewichtungsproblem: Aufwand und Erreichbarkeit sind entkoppelt.

### 3.7 Fehlende Skills werden still verschluckt

`roles.mjs:59` macht aus einer fehlenden Skill-Referenz einen HTML-Kommentar. Kein Fehler,
kein Trace, kein Exit-Code. Eine Rolle verliert ihre halbe Arbeitsanweisung und niemand
merkt es, bis das Modell den Vertrag nicht erfüllt.

### 3.8 Weitere Drift (nicht blockierend)

- `skill/execution-evidence.md:10-11` beschreibt das Ausführen eines Befehls, wenn ein
  freigegebenes Werkzeug vorliegt; `basher.txt:4-6` sagt „kein Ausführungswerkzeug". Der
  Skill ist für test-agent/gate/preflight korrekt, für basher conditional toter Text.
- `skill/unified-diff.md:17` verbietet vollständige Dateien; `editor.txt:18-19` erlaubt
  `write_file` für neue Dateien. Zweiter Teilwiderspruch im selben Skill.
- `roles.mjs:45-52` löst `skill/<basename>` zuerst auf. Eine Referenz
  `skill/unterordner/foo.md` würde still `skill/foo.md` laden. Aktuell nutzt das niemand,
  die Semantik ist aber falsch.

## 4. Failure Modes

1. **Kosten skalieren mit der Rolle, nicht mit der Aufgabe.** `post-commit` trägt 10.517 B
   für einen Leseauftrag; `compress` 5.579 B. Es gibt keine Regel, die einen 600-B-Task
   einen 6.000-B-Skillblock rechtfertigen lässt.
2. **Widersprüchliche Anweisungen** (3.1, 3.2) machen das Ergebnis modellabhängig. Der
   Editor kann eine korrekte Änderung verweigern, weil sein Skill „keine Schreibwerkzeuge"
   sagt.
3. **Board-Digest ist ungedeckelt und wächst mit dem Schwarm.** 20 Statuszeilen mit freien
   Texten + 8 Threads sind in jedem Job; bei langen Summaries verdrängt das den Task.
   Kein Gewicht, keine Priorität, nur ein harter Schnitt am Prompt-Ende.
4. **Manager-Schemas verdoppeln den Prompt.** 4.631–4.737 B Tool-JSON pro Schritt, davon
   `release_job`/`repair_job`/`read_job_result` in jedem Schritt, obwohl die meisten
   Schritte nur `dispatch_job(s)` brauchen.
5. **Missionsprompt dupliziert den Rollenprompt** siebenmal pro Mission (2.4).
6. **Unerreichbare Rollen** (3.6) binden Pflegeaufwand und suggerieren Fähigkeiten, die der
   Orchestrator nicht aufrufen kann.
7. **Keine Messbarkeit der Verbesserung.** `context.prompt` loggt `systemBytes`, `bytes`,
   `totalBytes`, `limit` (`orchestrator.mjs:911-919`), aber keine Aufteilung nach
   Rolle/Skill/Tier. `routing.done` loggt `tokens` pro Call (`llm.mjs:288-296`), aber keine
   Aggregation pro Rolle. Es gibt keine Baseline und keinen Delta-Vergleich. „Gewicht
   verbessert" ist heute eine Behauptung, keine Zahl.

## 5. Vorschlag: token-budgetiertes Prompt-/Skill-Gewicht

### 5.1 Gewichtsklassen statt Vollinjektion

| Tier | Inhalt | Regel |
|---|---|---|
| **P0 — Invariante** | Contract-Schema, Sicherheits-/Schreibgrenzen, `not_run`-Regel | immer, max. 2.500 B, aus `factory/contracts/output.json` generiert |
| **P1 — Rollenauftrag** | Rollenidentität, Vorgehen, Ausgabeformat | immer, max. 3.000 B |
| **P2 — Referenz-Skill** | Arbeitsweise des Skills | nur solange Budget; nach Gewicht sortiert; Auslassung markiert |
| **P3 — Beispiel/Historie** | Missions-Vorphase, Board-Digest | budgetiert, verdichtet, nicht dupliziert |

Gewicht eines Skills: 1–5 (5 = invariant, 3 = Standard, 1 = optional). Keine neue Syntax in
`SKILLS:` nötig; die Tabelle lebt in einem reinen Modul. Das hält den Diff klein und ist
ohne Provider testbar. Wenn eine Rolle mehr braucht, ist das ein Rollenfehler, kein
Budgetfall.

### 5.2 Budget und Auswahl

- `promptBudgetBytes` pro Rollenklasse: Manager 5.000, Leser/Worker 6.000, Spezialisten
  8.000. Default 8.000, konfigurierbar.
- `maxSystemShare = 0.25` des Modell-Input-Budgets. Heute ist der Anteil unbegrenzt.
- Auswahl: P0 + P1 immer; P2 nach `(tier, weight, roleAffinity)` bis Budget; P3 zuletzt.
- Jede Auslassung erzeugt einen Marker `<!-- SKILL AUSGELASSEN: pfad grund=budget -->`.
  Das ist dieselbe Regel wie beim Kontext-Trim: kein stiller Verlust.
- Dedupe: Contract-Block genau einmal, generiert aus `output.json`; `contractReminder`
  entfällt als vierte Quelle.

### 5.3 Messbarkeit („wie sieht man Verbesserung")

Drei Zahlen, alle aus vorhandenen Daten:

1. **Bytes pro Rolle/Promptteil** aus `context.prompt.parts` (neu) — deterministisch,
   vor/nach im Test.
2. **Median `prompt_tokens` pro Rolle** aus `routing.done` (`llm.mjs:288-296`), aggregiert
   über die letzten N Jobs. Delta vor/nach der Umstellung.
3. **`invalid_contract`-Rate pro Rolle** (Exit 95, `orchestrator.mjs:1046`). Sinkt sie,
   hat die Kürzung nicht geschadet; steigt sie, war das Budget zu klein. Das ist der
   eigentliche Qualitätsindikator, nicht die Bytezahl.

Ergänzend: Anteil doppelter Regeln (3.5) als statischer Test.

### 5.4 Minimaler, testbarer Schnitt

1. `factory/lib/prompt-budget.mjs` (neu, rein): `PROMPT_TIERS`, `SKILL_WEIGHTS`,
   `planPrompt({role, skillRefs, budgetBytes})` → `{text, parts, dropped}`,
   `measurePrompt(text)`. Keine DB-, keine Netzabhängigkeit.
2. `roles.mjs` nutzt `planPrompt`; fehlende Skill-Datei wird `unknown_skill` (Exit 97) oder
   mindestens getract, nicht kommentiert.
3. `contractReminder` aus `factory/contracts/output.json` generieren.
4. `editor.txt` lädt `skill/write-edit.md` (neu, Schreibmodus) statt `unified-diff.md`;
   `unified-diff.md` bleibt für Vorschlagsrollen.
5. `atomizer.txt:3` auf `{{"Skillinhalt"}}` korrigieren.
6. Board-Digest bekommt ein Byte-Budget (z. B. 1.500 B) und eine Rangfolge: eigene Rolle,
   offene Threads der Rolle, dann Rest.
7. Tests: (a) jede Rolle ≤ Budget, (b) kein `{{` im fertigen Prompt, (c) Contract-Felder
   des Skills ⊇ Validator-Felder, (d) Editor-Prompt enthält kein „Keine Schreibwerkzeuge",
   (e) Atomizer beginnt mit Rollenidentität, (f) Auslassungsmarker vorhanden.
8. Doku: `skill/README.md`, `factory/README.md` Prompt-Abschnitt, `todo.md` WIP-Eintrag.

## Audit (Phase Research)

### User-Aufgabe

Gewichtungssystem untersuchen: was wird wie gewichtet, wo fehlt Gewicht, wie werden
Verbesserungen sichtbar, was wird übersehen, wie eskaliert/bewertet man — Teilbereich
Skills, Rollen-Prompts, Job-Templates als tokenbasierte Kosten.

### Ergebnis letztes Audit

Keins. Dies ist der erste Research-Audit dieses Bereichs; die Dateien
`docs/audits/weights/04-typography-ui.md` und `05-vectors.md` betreffen andere Teilbereiche.

### 10 Kategorien (0.00–10.0)

1. **Scope-Treue — 8.5.** Genau der beauftragte Bereich (Skills/Prompts/Templates), keine
   Router- oder UI-Bewertung; Messung am assemblierten Prompt statt an Quelldateien.
2. **Code-/Faktenlage — 9.0.** Alle Aussagen mit Pfad:Zeile belegt; Bytes gemessen, nicht
   geschätzt; Tokenwert ausdrücklich als Bytes/4-Schätzung markiert.
3. **Gewichtungs-Konsistenz — 2.5.** Es gibt heute kein Gewicht: Vollinjektion, keine
   Priorität, keine Dedupe, drei konkurrierende Contract-Quellen, ein escaped Platzhalter.
4. **Messbarkeit — 5.0.** Bytes und `prompt_tokens` werden geloggt, aber nicht pro Rolle
   oder Promptteil ausgewertet; keine Baseline, keine Delta-Anzeige.
5. **Risiko/Regression — 4.0.** Der Editor-Widerspruch und das unvollständige
   Contract-Skill sind akute Fehlbedienungsrisiken; jede Budget-Kürzung kann
   `invalid_contract` erzeugen, wenn sie ohne Marker und Tests kommt.
6. **Doku-Aktualität — 4.5.** `skill/README.md` beschreibt die Mechanik korrekt, aber
   `output-contract.md` ist gegenüber dem Validator veraltet, `contractRetries` ist falsch
   dokumentiert, und die Skill-Sammlung ist teils auf Rollen zugeschnitten, die es so nicht
   mehr gibt.
7. **Testbarkeit — 5.5.** `hierarchy.mjs:43-50` prüft einzelne Prompt-Aussagen; es fehlen
   Budget-, Platzhalter-, Contract-Feld- und Erreichbarkeits-Tests.
8. **Betriebsnutzen — 6.0.** Die Prompts sind inhaltlich überwiegend gut und konkret; der
   Nutzen wird durch Redundanz und Widersprüche teilweise wieder aufgefressen.
9. **Wartbarkeit — 3.5.** 28 Rollen, 16 Skills, 3 Contract-Quellen, 15 unerreichbare Rollen,
   versteckte Fehler bei fehlenden Skills. Jede Änderung muss an mehreren Stellen
   nachgezogen werden.
10. **Produktvision — 5.0.** „Beweise statt Behauptungen" ist im Prompt angekommen, aber
    das Prompt-System selbst hat keine Beweise über seine Kosten und Wirkung.

### Bewertung + Schwellenwert für PR/Merge

**Gesamt: 5,35 / 10.** Kein Merge freigegeben.

Schwelle: **≥ 7,5 Durchschnitt, keine Kategorie < 6,0**, plus alle P0-Aufträge (A1–A5)
abgeschlossen und mit Test belegt. Aktuell blockieren Kategorie 3, 5, 6, 9 und 10 den Merge.

### Umsetzungsaufträge zur Abnahme

**A1 — Contract entdoppeln (P0).** Eine Quelle: `factory/contracts/output.json`. `roles.mjs`
generiert den Reminder daraus; `skill/output-contract.md` enthält nur noch Format und
Beispiele, keine Feldliste. Abnahme: Test vergleicht Skill-Felder mit
`validateContract`-Anforderungen; `output-contract.md` nennt `board` vollständig.

**A2 — Editor-Widerspruch entfernen (P0).** `editor.txt:1` lädt `skill/write-edit.md` (neu)
oder `unified-diff.md` wird auf Schreibmodus umgeschrieben. Abnahme: Test
`editor_prompt_has_write_mode` — der Editor-Prompt enthält „schreiben/ändern" und kein
„Keine Schreibwerkzeuge"; `unified-diff.md` wird von keiner Schreibrolle mehr geladen.

**A3 — Atomizer-Platzhalter korrigieren (P0).** `atomizer.txt:3` auf `{{"Skillinhalt"}}`.
Abnahme: Test, dass `loadRole('atomizer').text` mit „Du bist der Atomizer" beginnt und
`Skillinhalt` nicht mehr enthält; alle 28 Rollen auf unersetzte `{{` prüfen.

**A4 — Budget-Mechanik (P1).** `factory/lib/prompt-budget.mjs` mit `planPrompt`,
`PROMPT_TIERS`, `SKILL_WEIGHTS`; `roles.mjs` nutzt sie; Auslassungsmarker; `context.prompt`
trägt `parts`. Abnahme: jede Rolle ≤ Klassengrenze, Marker bei Kürzung, Test ohne Provider.

**A5 — Fehlende Skills nicht verschlucken (P1).** `roles.mjs:59` wirft `unknown_skill` oder
tract mindestens `prompt.skill_missing` und markiert den Prompt. Abnahme: Test mit
absichtlich fehlender Referenz.

**A6 — Erreichbarkeit explizit machen (P1).** `MANUAL_ROLES` in `domain/hierarchy.mjs` oder
`config`: 15 Rollen mit Zweck und Aufrufweg. Abnahme: Test, dass jede Rolle entweder im
Graph oder in `MANUAL_ROLES` steht; Doku nennt die 15.

**A7 — Board-Digest budgetieren (P2).** `board-context.mjs` bekommt `boardDigestBytes`
(Default 1.500), Priorität eigene Rolle → offene Threads → Rest, Marker bei Kürzung.
Abnahme: Test mit 20 langen Statuszeilen; Output ≤ Budget und Marker vorhanden.

**A8 — Messung (P2).** `/api/config` oder ein CLI-Report zeigt pro Rolle:
systemBytes, toolBytes, letzte mediane `prompt_tokens`, `invalid_contract`-Rate. Abnahme:
Report gegen DB mit mindestens zwei Läufen; Delta vor/nach A4 sichtbar.

**A9 — Doku (P2).** `skill/README.md`, `factory/README.md`, `todo.md`: Gewichtsklassen,
Budgetwerte, Auslassungsmarker, Messgrößen. Abnahme: Doku nennt die tatsächlichen
Defaultwerte aus dem Code, nicht Wunschwerte.
