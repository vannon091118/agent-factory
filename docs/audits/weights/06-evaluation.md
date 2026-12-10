# Gewichte-Audit 06 — Evaluation, Eskalation, Beweise

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Read-only Recherche, Stand 2026-12-06. Keine Datei außer diesem Bericht geändert, kein Testlauf gestartet.
Alle Aussagen mit Pfad:Zeile; wo nur Prosa gilt, steht das ausdrücklich dabei.

> Split-Hinweis (2026-12-06): Die `todo.md:NNN`-Angaben unten beziehen sich auf den
> Stand **vor** dem TODO-Split. Die zitierten Abschnitte stehen jetzt in
> `MILESTONES.md` (Archiv); verbindlich für offene Arbeit ist `todo.md`.

> **Nachprüfung 2026-12-07 gegen `main` (HEAD `cb4deaa`).** Der Harness aus
> Abschnitt 4 ist inzwischen gebaut, der Bericht ist eine Research-Momentaufnahme vom
> 2026-12-06. Die Zeilenanker unten gelten für den damaligen Baum.
>
> | Aussage in diesem Bericht | Ist auf `main` | Beleg |
> | --- | --- | --- |
> | „kein Metrik-/Report-Modul" (Abschnitt 4, Auftrag 1/2) | erledigt | `metrics.mjs:8 routeRegret`, `:23 contractRejectRate`, `:30 contextLossRate`, `:48 tokensPerJob`, `:68 weightImpact`; `factory/report-weights.mjs`; Skript `weights:report` |
> | „`weight_history`/Vorher-Nachher fehlt" (Abschnitt 3) | erledigt | `model-catalog.mjs:208` schreibt, `report-weights.mjs:56` liest; der Report druckt `weightImpact` |
> | „`model_scores.vector` hat 5 Dimensionen" (Abschnitt 3) | überholt | 6 Dimensionen inkl. `contractValidity` (`routing-policy.mjs:10`) |
> | Risiko 1 „keine Qualitätsdrift-Schwelle" | **offen** | 0 Treffer für `routing.degraded` in `factory/` |
> | Risiko 2 „Routing-Regret wird nie bewertet" | erledigt | `routeRegret()` (`metrics.mjs:8`), verbraucht in `report-weights.mjs:15,84` |
> | Risiko 3 „Serienfehler über Jobs zählen nicht" | **offen** | 0 Treffer für `quality_drift` in `factory/` |
> | Risiko 6 „kein Kosten-/Token-Budget" | **offen** | `costOfJob()` fehlt (`metrics.mjs` exportiert 5 Funktionen, keine Kostenfunktion) |
> | Risiko 7 „Kontextverlust nirgends aggregiert" | erledigt | `session.digest` je Job (`session-repo.mjs:199`), `contextLossRate` aus den Events (`metrics.mjs:30`) |
> | Risiko 8 „Gewichtsänderung ohne Wirkungsnachweis" | teilweise | `weightImpact()` liefert Vorher/Nachher; kein Rollback |
> | „`evidence` wird nur auf Existenz geprüft" (Abschnitt 1) | überholt | `evidenceProblem()` (`domain/contract.mjs:161`) prüft `datei:zeile`, realpath, Baumgrenze und Dateilänge |
>
> **Zu Abschnitt 5:** die `todo.md:NNN`-Anker sind nach dem TODO-Split wertlos. Die
> Punkte sind unverändert offen und stehen dort in den Abschnitten „Offen aus
> abgeschlossenen Aufträgen", „Offene SPEC-Punkte", „Offene DESIGN-Punkte",
> „Offene CORRECTNESS-Punkte" und „Offene QUALITY-Punkte".

## 1. Was heute tatsächlich bewertet

| Stufe | Mechanik | Was durchgesetzt wird | Was nur Prosa ist |
|---|---|---|---|
| Contract-Schema | `factory/contracts/output.json:1-70` | Pflichtfelder `role/status/summary/evidence/board`; `verdict`+`findings` nur für `red-team`/`crosscheck`; `scope`+`acceptance` für Manager/thinker/atomizer | `evidence.minItems` ist **0** (`output.json:45`) — ein leeres Evidenz-Array ist formal gültig |
| Contract-Validierung | `factory/lib/domain/contract.mjs:59-93` | Rollengleichheit, Status-Enum, nicht-leere Summary, `evidence` ist Array, Board-Felder, bekannte `checked`-Rollen, scope/acceptance | Inhalt, Qualität oder Anzahl der Evidenz wird nicht geprüft; nur Existenz |
| Contract-Retry | `factory/lib/orchestrator.mjs:969-1064`, `factory/config.json:20` (`contractRetries: 2`) | 3 Versuche pro Job, danach `invalid_contract`/Exit 95 (`orchestrator.mjs:1150-1153`) | Kein Retry-Budget über Jobs hinweg, keine Eskalation bei Serienfehlern |
| Roter Faden red-team | `factory/roles/red-team.txt:7-24`, Rollen in `factory/lib/mission.mjs:56-62` | Contract verlangt `verdict`/`findings` (formal) | Ein `verdict: block` stoppt **nichts**: `stageGate` (`mission.mjs:458-468`) liest nur den Contract des Stufenjobs, `treeState` (`mission.mjs:416-456`) zählt Zustände, keine Findings |
| Crosscheck | `output.json:26-33`, `factory/lib/domain/contract.mjs:68-71` | `findings` muss Array sein | Severity, Anzahl und `required_correction` werden nie ausgewertet |
| Test-Agent | `factory/roles/test-agent.txt:3-26`, `factory/lib/tools.mjs` (`run_test`) | Nur `node-check`/`node-test`, nur mit `test-exec`-Freigabe, nur relative Testdatei | Kein Coverage-, kein Regressionsvergleich; ein nicht gelaufener Test bleibt `not_run` und blockiert nichts automatisch |
| Missions-Gate | `factory/lib/mission.mjs:458-468` | `complete`/`complete_with_warnings`, Rollengleichheit, Evidenz nicht leer für implement/adversarial-review/harden/final-gate, `final-gate` darf keine Warnung als Pass verkaufen, scope/acceptance | Semantische Abnahme fehlt; ein formal sauberer, inhaltlich leerer Contract passiert (deckungsgleich mit `todo.md:949-951`) |
| Release-Gate | `factory/lib/release-service.mjs:498-530` | geschützte Pfade, gekürzter Diff blockiert, Staging nur aus Snapshot, saubere Attribution (`domain/release.mjs:65`), Identität aus Config | Startet **keine** Tests; Background-Self-Improvement (`release-service.mjs:741-756`) zählt nur fehlgeschlagene Jobs und schreibt eine Notiz, keine Bewertung |
| Regressionsgate | `factory/test/verify.mjs:47-58` | Exakte PASS-Zahlen pro Teil (`hooks: 49`, `domain: 14`, `e2e: 80`, `models: 62`, …) | „Gleich viele PASS-Zeilen“ ist kein Qualitätsmaß; neue Checks erfordern manuelle Pflege der Zahlen |

Kurz: Die Kette prüft **Form und Zustand**, nicht **Wirkung**. Genau das ist die Lücke, in die ein Gewichtssystem fällt.

## 2. Eskalationspfade — und die Löcher

Vorhanden:

- Contract-Korrektur im selben Loop, 3 Versuche (`orchestrator.mjs:969`, `config.json:20`), danach Exit 95.
- `repair_job`: nur Managerrolle, nur direktes Kind, nur dieselbe Session, nur fehlgeschlagen; neuer Job mit `replaces_job_id` (`factory/lib/self-repair.mjs:206-233`). Kein stiller Retry.
- Statuspfad: `blocked`/96 (Delegationslimit, `orchestrator.mjs:1088`), `invalid_contract`/95, `cancelled`/98 (`orchestrator.mjs:1545`), `failed`/99 beim Daemon-Abbruch (`orchestrator.mjs:572`).
- 429/401/403: Key-Rotation und Provider-Fallback (`factory/lib/llm.mjs:213-270`, Trace `routing.fallback`).
- Scope-Revision bricht die Stufe kaskadierend ab und reiht neu ein (`mission.mjs:241-327`, README).
- Missionsbaum: Fehlversuch blockiert nur, solange kein späterer gleichrolliger `complete`-Job mit `replaces_job_id` ihn ersetzt (`mission.mjs:425-446`).

Fehlt vollständig:

1. **Qualitätsdrift im Routing.** `model_scores` wird geglättet (`model-router.mjs:216-279`, alpha 0.3), aber es gibt keine Schwelle, keinen Alarm und keine automatische Deaktivierung. Ein Modell mit 50 % Fehlern bleibt routbar; `errorPenalty` ist nur 0.10 (`routing-policy.mjs:120-126`).
2. **Routing-Regret.** `routing.model` protokolliert `alternatives` (`orchestrator.mjs:780-789`), aber nach dem Outcome wird nie verglichen, ob die gewählte Route schlechter war als die beste Alternative.
3. **Serienfehler über Jobs.** Jeder Job hat sein eigenes 3-Versuche-Budget; drei `invalid_contract` derselben Rolle in derselben Mission lösen nichts aus.
4. **Repair-Schleifen.** `repair_job` hat kein Kettenlimit und keinen Zähler; die Mission erkennt nur den exakt passenden Ersatzjob.
5. **Red-team-Blockade.** Ein `block`-Verdict ist ein Datenpunkt, kein Gate.
6. **Kosten- und Token-Budget.** Kein Session-/Job-Budget, keine Eskalation bei teurem Erfolg; `usage` wird gespeichert (`orchestrator.mjs:1172`), aber nie gegen Preis gerechnet.
7. **Kontextverlust.** `trimmed` wird pro Job gesetzt (`orchestrator.mjs:823-829`), aber nirgends aggregiert; niemand merkt, wenn eine Mission 60 % Kontext verliert.
8. **Gewichtsänderung selbst.** `config.model_saved` (`provider-settings.mjs:169`) protokolliert die Änderung, aber nicht ihre Wirkung; kein Vorher/Nachher, kein Rollback.

## 3. Welche Messdaten für eine Gewichtsänderung existieren

Vorhanden und abfragbar:

- `jobs` (`db.mjs:68-94`): `state`, `status`, `exit`, `error`, `usage` (JSON, Prompt-/Completion-Tokens), `contract`, `contract_error`, `trimmed`, `context_bytes`, `context_window`, `model`, `provider`, `parent_id`, `replaces_job_id`, `session_id`, `started_at`, `finished_at` — daraus sind Erfolgsquote, Dauer, Token pro Job und Reparaturketten ableitbar.
- `model_scores` (`db.mjs:155-170`): `attempts`, `valid`, `failures`, `total_ms`, `total_tokens`, `peak_tokens`, `vector` (5 Dimensionen) — pro Scope/Provider/Modell.
- `events` (`db.mjs:251-255`): `routing.model` inkl. `score` und `alternatives` (`orchestrator.mjs:780-789`), `routing.pick`/`routing.done` inkl. `ms`/`tokens`/`status` (`llm.mjs:178-195, 285-296`), `routing.fallback`, `routing.rotation`, `job.end`, `job.contract`, `orchestrator.adjust` (`context_trim`), `hook.deny`.
- `releases` (`db.mjs:305`): `job_count`, `file_count`, `diff_stat`, `state`.
- `session_notes` (`db.mjs:235-244`): `weight`, `bytes` — aber ohne Qualitätsbewertung der Notiz.
- Preise als Fakten: `provider_models.price_in/price_out` (`db.mjs:172-190`, `model-catalog.mjs:175-190`).

Fehlt:

- **Kosten:** Es gibt Preise und Tokens, aber keine gespeicherte oder berechnete Kostenspalte.
- **Retry-Zähler:** Nur `replaces_job_id`-Ketten, kein Feld „wie oft wurde dieser Auftrag schon versucht“.
- **Regret:** Alternatives werden geloggt, nie gegen das Ergebnis bewertet.
- **Prompt-/Skill-Token:** `context.prompt`/`context.overflow` existieren (`orchestrator.mjs:910-921`), aber ohne Gewichtungsbezug; Skill- und Rollen-Tokenkosten werden nirgends gemessen.
- **Zeitreihe:** `model_scores` ist ein gleitender Zustand, keine Historie; ein Vorher/Nachher einer Gewichtsänderung ist daraus nicht rekonstruierbar.
- **Aggregat/Report:** Keine API, kein CLI, keine Abfrage, die „hat das Gewicht geholfen?“ beantwortet.
- **Semantische Qualität:** Kein Label außer Contract-Status; `todo.md:949-951` nennt das selbst als offen.

## 4. Minimaler Evaluations-Harness (Vorschlag, nicht implementiert)

Ziel: eine deterministische, DB-lesende Auswertung, die eine Gewichtsänderung vorher/nachher vergleichbar macht — ohne Modellaufruf, ohne Netz.

1. **Reine Metrik-Funktionen** in `factory/lib/metrics.mjs` (kein DB-Import, damit testbar):
   - `routeRegret(rows)`: Mittel über erfolgreiche Jobs von `bestAlternativeScore - chosenScore`; Quelle `routing.model`-Events, Join über `jobId` auf `jobs.exit === 0`. Höher = schlechteres Routing.
   - `contractRejectRate(jobs)`: `status === 'invalid_contract'` / terminale Jobs, gruppiert nach `scope` (aus `classifyTask`) und Rolle.
   - `contextLossRate(jobs)`: `trimmed === 1` / Jobs mit `context_bytes > 0`.
   - `tokenEfficiency(jobs)`: Tokens pro akzeptiertem Job (`exit === 0`).
   - `costOfJob(usage, priceIn, priceOut)`: `(prompt/1e6)*priceIn + (completion/1e6)*priceOut`; `null`, wenn Preis unbekannt — nie 0 als Ersatz.
   - `weightImpact(before, after)`: Delta der obigen Werte plus `samples`, `minSamplesMet`.
2. **Report-CLI** `factory/report-weights.mjs` (nutzt `lib/db.mjs`, read-only Queries) mit `--since`, `--scope`, `--json`; Ausgabe als Markdown-Tabelle plus JSON. npm-Skript `"weights:report"`.
3. **Test** `factory/test/weights-report.mjs`: Fixture-DB mit drei Jobs (Erfolg mit Regret, `invalid_contract`, `trimmed`) und zwei `routing.model`-Events; exakte Zahlen assertion. Eintrag in `verify.mjs` (`EXPECTED.weights`) und in `npm test`.
4. **Abnahmeschwellen** (initial, im Doku-Teil zu begründen):
   - Regret ≤ 0.05 Score-Punkte über ≥ 30 erfolgreiche Jobs pro Scope; unter 20 Samples **keine** Aussage.
   - `invalid_contract`-Rate max. Baseline + 2 Prozentpunkte pro Scope.
   - `contextLossRate` max. Baseline + 1 Prozentpunkt.
   - Tokens pro akzeptiertem Job max. +10 % Median.
   - Kosten pro akzeptiertem Job max. +5 %, nur wenn Preise für alle beteiligten Modelle bekannt sind.
   - Vergleichsfenster: letzte 200 terminale Jobs **oder** 7 Tage, beides ausweisen; eine einzelne Mission ist kein Beweis.
5. **Eskalation, die daraus folgt** (bewusst klein): `routing.degraded`-Trace + Score-Deckel, wenn `failures/attempts > 0.5` bei `attempts >= 5`; `mission.quality_drift`-Report, wenn 3 `invalid_contract` derselben Rolle in einer Mission auftreten. Kein automatischer Requeue — die Entscheidung bleibt beim Manager, wie bei `repair_job`.

## 5. Offene Punkte, die ein Gewichts-PR nicht als erledigt behaupten darf

Aus `todo.md` (jeweils wörtlich offen, nicht „historisch“):

- `todo.md:37-38` — echter Provider-Lauf mit Scope-Korrektur fehlt; Mission-Panel visuell ungeprüft.
- `todo.md:421-423` — Orchestrator-Delegationsentscheidung nur mit Stub belegt.
- `todo.md:455-457` — Docker-Batch erzwingt `dispatch_jobs` per `STUB_BATCH_ROLE`.
- `todo.md:534` — `test:missions` liest den Diff des echten Repos; `test:delegation` kann unter Kontingent mit Exit 99 enden.
- `todo.md:798-800` — `model_scores`-Planungszeilen bleiben bewusst stehen (Testartefakt, kein Live-Beweis).
- `todo.md:865-867` — keine Live-Mission mit echtem Modell und echten Kindern.
- `todo.md:870-872` — Mission-Push/PR nicht ausgeführt.
- `todo.md:874-876` — kein sicherer Claim-Pfad für externen Orchestrator.
- `todo.md:878-880` — **adaptive Compression, Embedding/Rerank und Projektionsschicht sind nur Roadmap.** Wer „Vektorisierung“ baut, darf das nicht als vorhanden verkaufen.
- `todo.md:881-883` — `test-agent` endet in der Docker-Pipeline `blocked/96`.
- `todo.md:885-887` — kein echter Provider/Key im Container-Standardlauf.
- `todo.md:889-891` — Post-Commit-Prompt ohne echte Post-Commit-Rolle.
- `todo.md:914-944` — UI-Monolith, doppelte Bindungsregel, duplizierter Harness/Runner, vier Versions-träger, Contract-Guard-Duplikat.
- `todo.md:949-951` — Contract-Gate prüft formale Felder, nicht semantische Evidenz.

Zusätzlich README: `PASS=184 FAIL=2` war ein Lauf mit fehlendem `gh` und Chromium; der komplette Lauf „am Stück“ ist dort ausdrücklich nicht behauptet. Kein PR-Text darf „alle Tests grün“ schreiben.

## Audit (Phase Research)

### User-Aufgabe
Gewichtssystem untersuchen: was wie gewichtet wird, welchen Sinn es hat, wie Verbesserungen sichtbar werden, was übersehen wird, wie eskaliert und wonach bewertet wird; Skills/Prompts tokenbasiert und Typographie-Muster als Gewichtungsquellen prüfen; Spots finden, an denen das System verbessert werden kann.

### Ergebnis letztes Audit
Keines — dies ist die erste Phase (Research).

### 10 Kategorien

1. **Scope-Treue — 8.50.** Die Untersuchung trifft die gestellte Frage und trennt Routing-, Session- und Prompt-Gewichte. Sie bewertet jedoch den Ist-Zustand, nicht die noch fehlende Umsetzung.
2. **Code-/Faktenlage — 9.00.** Jede Behauptung ist mit Pfad:Zeile belegt; nur die dynamische Contract-Retry-Schleife ist aus `config.json:20` plus `orchestrator.mjs:969` kombiniert und nicht durch einen Lauf bestätigt.
3. **Gewichtungs-Konsistenz — 4.00.** Es existieren mindestens fünf unverbundene Skalen: Vektor-Gewichte (`routing-policy.mjs:12-18`), Pool-Gewicht 0–10 (`routing-policy.mjs:110-112`), Notizgewicht (`session_notes.weight`), Kontextbudget in Bytes und Contract-Retries. Keine gemeinsame Definition, keine Normalisierung über Skalen hinweg.
4. **Messbarkeit — 3.50.** Daten sind da (`jobs`, `model_scores`, `events`), aber es gibt keine abgeleitete Metrik, keinen Report, keinen Kostenwert und keinen Regret. „Hat das Gewicht geholfen?“ ist heute nicht beantwortbar.
5. **Risiko/Regression — 5.00.** Eine Gewichtsänderung wirkt still auf jede Routing-Entscheidung; es gibt kein A/B, keinen Rollback und keine Schwelle. Der einzige Schutz ist die exakte PASS-Zahl in `verify.mjs`.
6. **Doku-Aktualität — 7.00.** README und `todo.md` sind ungewöhnlich ehrlich und trennen belegt von historisch. Eine Dokumentation des Gewichtssystems selbst fehlt vollständig.
7. **Testbarkeit — 5.50.** Routing-, Pool- und Missionspfade sind gut testbar und getestet; ein Metrik-/Report-Modul existiert nicht, also ist auch die Wirkung nicht testbar.
8. **Betriebsnutzen — 5.00.** Der Betreiber sieht Traces und Scores, aber keine Antwort auf die einzige Frage, die zählt: wurde es durch die Gewichte besser oder nur anders?
9. **Wartbarkeit — 5.50.** Bewertung ist über `mission.mjs`, `release-service.mjs` und `contract.mjs` verteilt; bekannte Duplikate (`todo.md:932-934`, `:949-951`) erhöhen das Risiko, dass eine Gewichtsänderung an drei Stellen nachgezogen werden muss.
10. **Produktvision — 6.50.** Die Vision „Belege statt Behauptungen“ ist im Contract- und Release-Gate sichtbar, aber Gewichte sind der einzige große Mechanismus ohne Belegpflicht. Genau hier kippt die Vision ins Selbstlob.

### Bewertung + Schwellenwert für PR/Merge
**Gesamt: 5.90 / 10.00.** Kein PR, kein Merge in diesem Zustand. Freigabeschwelle: **Messbarkeit ≥ 8.00** und **Gewichtungs-Konsistenz ≥ 8.00**, dazu keine offenen P0-Punkte aus Abschnitt 5. Beides ist derzeit klar verfehlt; ein PR über Gewichte ohne Metrik-Report wäre eine Behauptung mit hübscher JSON-Hülle.

### Umsetzungsaufträge zur Abnahme

1. `factory/lib/metrics.mjs` neu: reine Funktionen `routeRegret`, `contractRejectRate`, `contextLossRate`, `tokenEfficiency`, `costOfJob`, `weightImpact`; keine DB-, Netz- oder Secret-Abhängigkeit.
2. `factory/report-weights.mjs` neu: CLI mit `--since`, `--scope`, `--json`, liest ausschließlich `jobs`, `model_scores`, `events`, `provider_models`; Ausgabe Markdown + JSON, unbekannte Preise als `null` ausweisen.
3. `factory/test/weights-report.mjs` neu: Fixture-DB mit Erfolg/Regret, `invalid_contract`, `trimmed`; exakte Zahlen; `EXPECTED.weights` in `factory/test/verify.mjs` und Aufnahme in `npm test`.
4. `package.json`: Skripte `weights:report` und `test:weights`; keine neue Dependency.
5. `factory/lib/routing-policy.mjs`: eine dokumentierte Gewichtsdefinition (Vektor, Pool, Penalty) mit derselben 0–1-Normalisierung oder expliziter Begründung der Ausnahme; `DEFAULT_WEIGHTS` und `weightBonus` im selben Doc-Kommentar erklären.
6. `factory/lib/orchestrator.mjs`: `routing.degraded`-Trace und Score-Deckel bei `failures/attempts > 0.5` und `attempts >= 5`; kein automatischer Requeue.
7. `factory/lib/mission.mjs`: `mission.quality_drift`-Report nach drei `invalid_contract` derselben Rolle; Report, keine stille Blockade.
8. `docs/weights.md` neu: P0-Vision, P1-Mechanik, P2-Status mit den Schwellen aus Abschnitt 4 und den offenen Grenzen aus Abschnitt 5; Verlinkung aus `README.md` und `factory/README.md`.
9. `todo.md`: neuer Abschnitt mit den Belegen des Report-Laufs; alle `[ ]`-Punkte aus Abschnitt 5 bleiben ausdrücklich offen und werden nicht umformuliert.
10. Abnahme: `npm run test:weights` grün, `npm test` grün (oder die zwei bekannten Umgebungsausfälle explizit benannt), Report auf der echten DB einmal gelaufen und als Datei beigelegt; erst dann PR.
