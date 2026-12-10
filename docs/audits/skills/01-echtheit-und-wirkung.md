# Skill-Audit 01 — Echtheit, EP-Mechanik, Wirkung, Fusion, Autonomie

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Read-only Research am Arbeitsbaum vom 2026-12-07 (HEAD `c2602d2`). Kein Quellcode
geändert, kein Live-Modellaufruf, keine Provider-Messung. Alle Aussagen mit
Pfad:Zeile; Schätzungen sind als Schätzung markiert.

Vorgänger in diesem Bereich: `docs/audits/weights/03-skills-prompts.md`
(Token-Gewicht der statischen Skill-Dateien). Dieser Bericht überschreibt ihn
nicht, sondern prüft die Fragen, die dort offen blieben: Wirkt der Skill-Layer,
oder sieht er nur so aus?

## 0. Methode und Grenzen

Gelesen und gegengeprüft: `factory/lib/skills/*.mjs` (11 Module, 1.974 Zeilen),
`factory/lib/skill-telemetry.mjs`, `factory/lib/roles.mjs`,
`factory/lib/weighting.mjs`, `factory/lib/orchestrator.mjs`,
`factory/lib/orchestrator/prompt.mjs`, `factory/lib/self-repair.mjs`,
`factory/lib/release-service.mjs`, `factory/lib/release/store.mjs`,
`factory/lib/domain/release.mjs`, `factory/lib/mission/gate.mjs`,
`factory/lib/metrics.mjs`, `factory/test/{skills,skills-fusion,progression,prompt-plan}.mjs`,
`skill/*.md`, `todo.md`, `README.md`.

Nicht geprüft, weil ohne Provider/DB nicht prüfbar: der Live-Outjob-Pfad mit
echtem Modellcall (`todo.md:67-71` sagt dasselbe), die tatsächliche
`prompt_tokens`-Differenz mit und ohne Skill-Injekt, jede Wirkung auf
Ergebnisqualität im Sinne eines A/B-Vergleichs.

**Vorab-Korrektur an älteren Befunden**, damit dieser Bericht nicht mit
veralteten Zahlen argumentiert:

| Befund aus `03-skills-prompts.md` | Ist-Stand hier | Beleg |
| --- | --- | --- |
| Atomizer-Platzhalter escaped, Skillblock vor der Rollenidentität | behoben | `factory/roles/atomizer.txt:3` enthält `{{"Skillinhalt"}}` |
| `output-contract.md` ohne `board`, widerspricht dem Validator | behoben | `skill/output-contract.md:16-32` fordert `board` inkl. Arrays |
| `unified-diff.md` verbietet Schreibwerkzeuge, Editor lädt es | behoben | `skill/unified-diff.md:5` erlaubt dem Editor das Anwenden |
| Kein Prompt-Budget, nur Vollinjektion | Mechanik gebaut, **standardmäßig inaktiv** | `factory/lib/weighting.mjs:211-263`, `factory/lib/store.mjs:41` |

Der letzte Punkt ist der wichtigste und der einzige, der in diesem Bericht
wirklich weh tut: Es gibt eine Tier-Tabelle (P0 Contract, P1 Rolle, P2 Skills),
sie ist verdrahtet (`orchestrator.mjs:523-537`) und getestet
(`factory/test/prompt-plan.mjs`), aber ohne `FACTORY_PROMPT_BUDGET_TOKENS`
ist `budgetTokens = 0`, `selectPromptParts` setzt `budget = Infinity`
(`weighting.mjs:212-213`) und die Auswahl greift nie. Der Produktivpfad ist
weiterhin Vollinjektion.

## 1. Zwei Systeme, ein Wort — und sie reden nicht miteinander

„Skill“ bezeichnet im Repo zwei verschiedene Dinge:

**A — Statische Markdown-Skills (`skill/*.md`, 15 Dateien, 37.014 B).**
Eine Rolle nennt sie in Zeile 1 `SKILLS:`; `roles.mjs:74-92` liest die Dateien
und ersetzt `{{"Skillinhalt"}}` durch den vollständigen Text. Keine Auswahl,
keine Priorität, keine Dedupe. Fehlt eine Datei, wird still
`<!-- Skill fehlt: ref -->` injiziert (`roles.mjs:56-58`) — kein Fehler, kein
Trace, ein halber Auftrag läuft weiter. `output-contract.md` (2.061 B) steckt
in jeder der 28 Rollen.

**B — Gelernter EP-Layer (`agent_skills` in SQLite).**
Dynamisch aus abgeschlossenen Jobs erzeugt, pro Agent, mit Level/XP,
Triggern, Direktive und — für die UI — Animationsprofil.

Zwischen A und B gibt es **keine Verbindung**: Kein gelernter Skill wird je zu
einer Markdown-Datei, keine Markdown-Datei wird je durch Gelerntes ersetzt.
Der EP-Layer schreibt keinen Text in den 37-kB-Block; er hängt maximal drei
Zeilen an den **Nutzer**prompt (`orchestrator.mjs:587-590`).

Das ist keine Kleinigkeit. Wer „Skills“ im UI sieht, sieht B. Wer das
Verhalten der Rolle ändert, muss A anfassen. Zwei Systeme, ein Etikett.

## 2. Frage 1 — Sind die Skills echt oder Dekoration?

Getrennt beantworten, weil die Antworten auseinanderfallen.

### A: echt im Prompt, aber ungesteuert

Der Text kommt garantiert beim Modell an, byte-genau, ohne Auswahl. Das ist
„echt“ im trivialen Sinn und war schon immer so. Der Preis ist bekannt:
37 kB statischer Skilltext, der nach Rollenaffe nicht nach Aufgabenlast
skaliert, `output-contract` dreifach als Vertragsquelle (Skill, `contractReminder`,
`factory/contracts/output.json`).

### B: echt verdrahtet, aber im Prompt klein und als Erstes weg

Die Kette ist keine Attrappe — sie ist vollständig, idempotent und getestet:

1. terminaler Erfolgsjob → `syncSkillImpulses` (`skills/impulse.mjs:229-330`)
2. `classifyWorkDomain` + `selectSkillSpec` (`skills/classify.mjs:32-79`)
3. `applyLearningImpulseTx` schreibt XP/Level bzw. neuen Slot (`impulse.mjs:29-190`)
4. vor dem Modellcall: `matchAndInjectSkillsForJob` (`skills/match.mjs:11-160`)
5. Aktivierung in `skill_activations` + `jobs.activated_skills` (`match.mjs:105-140`)
6. Telemetrie bewertet den Lauf (`skill-telemetry.mjs:98-260`)

Nur: Was am Ende im Prompt steht, ist **eine Kopfzeile plus bis zu drei
Zeilen**, je `Fähigkeit aktiviert: <Name> (Lv.N, Trigger: …)` und einer
Direktive, hart auf 240 Zeichen gekürzt (`sanitize.mjs:63-67`). Das sind
typisch 500–900 Byte gegen 4.682 B Orchestrator-Systemprompt
(`03-skills-prompts.md:71`) — rund ein Sechstel, und davon ist die Hälfte
Hinweistext darüber, dass der Hinweis untrusted ist.

Und dann kommt `fitPromptText` (`orchestrator/prompt.mjs:78-88`): Der Injekt
wird **hinten** an den Nutzerprompt gehängt (`orchestrator.mjs:587-588`) und
die Kürzung schneidet **hinten** ab. Heißt: Bei Kontextdruck stirbt zuerst der
Skill, dann der Auftrag. Die Reihenfolge ist genau falsch herum für ein
System, dessen Verkaufsargument „Lernen“ ist.

**Urteil:** A ist echt und teuer. B ist echt und klein. „Dekoration“ ist die
falsche Beschreibung — die richtige ist: A ist ein statischer Vertragsblock
mit Tokenlast, B ist ein Hinweis von 600 Byte, der bei Platznot zuerst
gelöscht wird. Die UI zeigt B mit Animation und Level; der Prompt sieht davon
fast nichts.

## 3. Frage 2 — Wie funktioniert das EP-System in der Praxis?

Kette, Zahlen, Grenzen — alles aus dem Code, nicht aus der README.

### 3.1 XP-Vergabe

`computeWorkDifficulty` (`classify.mjs:91-110`):

| Lage | difficulty | baseXp |
| --- | --- | --- |
| < 900 Token, < 6.000 B Kontext, keine Stufe | 1 | 14 |
| ≥ 900 Token oder ≥ 6.000 B oder Stufe | 2 | 20 |
| ≥ 2.400 Token oder ≥ 16.000 B oder (Stufe + Contract) | 3 | 28 |

Zuschläge: `+4` bei gültigem Contract, `+6` bei Missionsstufe, Halbierung bei
`complete_with_errors`. Danach Rollen-Affinität: `×1.25` bis `×1.4`
(`catalog.mjs` `ROLE_AFFINITIES`, z. B. `test-agent 1.4`, `editor 1.35`).
Mindestens 4 XP (`impulse.mjs:41`).

Nur `state = complete`, `exit = 0`, ohne `contract_error` erzeugt einen Impuls
(`impulse.mjs:258-262`). Fehlschläge erzeugen keine Erfolgs-Skills — das ist
korrekt und getestet (`progression.mjs` Failure-Guard).

### 3.2 Level-Kurve

`skillNextXpForLevel(level) = 30 × level` (`classify.mjs:15-17`), Cap Level 9
(`fusion.mjs:114-119`). Kumuliert bis Level 9: `30 × (1+…+8) = 1.080 XP`.

Bei einem Editor mit Contract und Difficulty 3: `(28+4) × 1.35 ≈ 43 XP/Job`.
Level 9 nach ~25 erfolgreichen Jobs dieser Größe. Level 2 nach ein bis zwei
Jobs (Difficulty 1 mit Contract: 24 XP, Difficulty 2: 32 XP bei 30 nötig).

**Damit ist Level eine Job-Zählung, keine Fähigkeitsmessung.** Es gibt keinen
Meilenstein, keinen Nachweis, keine Prüfung — nur Menge. Ein Agent, der 25-mal
denselben trivialen Auftrag erfolgreich abschließt, steht auf Maximallevel.

### 3.3 Pool

`resolvePoolCapacity` (`classify.mjs:19-28`): 4 Slots (Agentenlevel 1–2),
5 (ab 3), 6 (ab 4). Agentenlevel kommt aus dem Ledger-Summenstand
(`impulse.mjs:47-49`: 40/140/320 XP → 2/3/4).

Ist der Pool voll und Auto-Fusion aus, bekommt ein **vorhandener** Skill 75 %
der XP (`impulse.mjs:158-190`). Ist Auto-Fusion an, wird zuerst fusioniert
(`impulse.mjs:89-100`). Beides ist deterministisch, beides ist eine
Produktentscheidung, keine Lernkurve.

### 3.4 Auswahl beim Job

`match.mjs:34-72` — reine Textsuche, keine Semantik:

| Signal | Punkte |
| --- | --- |
| Trigger im Auftrag/Kontext | +6 je Treffer |
| Skill-Name im Text | +5 |
| Domänen-Keyword | +2 |
| Skill-Domäne = Aufgabendomäne | +3 |
| Level | +0.5 je Level |
| Secret Power | +2.5 |
| gelernter Bonus (`eval_samples ≥ 2`) | −1.5 … +1.5 |

Höchstens 6 Kandidaten, beste Kombination aus maximal 3 Skills
(`match.mjs:76-100`), Combo-Bonus ±0.75 aus `skill_combo_stats`.

Zwei Dinge, die man wissen muss, wenn man das „Onyx-artig“ nennt:

1. **Ohne Texttreffer wird nichts injiziert** (`signalScore <= 0 → continue`,
   `match.mjs:66`). Ein Agent mit exzellenten Skills, dessen Auftrag die
   Triggerwörter nicht enthält, arbeitet ohne Skill. Kein Fallback, kein
   semantisches Matching.
2. **`power_value` entscheidet nichts.** Die Zahl wird berechnet, in der UI als
   „Macht“ angezeigt (`factory/ui/progression.js:337`) und in
   `match.mjs:16` nur als letzter `ORDER BY`-Tiebreaker benutzt. Die Fusion
   bläht genau diese Zahl auf — ohne Promptwirkung.

### 3.5 Telemetrie

`recordAgentWorkTelemetry` (`skill-telemetry.mjs:98-260`) bewertet terminale
Jobs. `qualityScore` ist ein Heuristikwert aus Zustand, Contract und
Evidence-Anzahl:

- clean + Contract + Evidence: 0.82 + 0.10 + 0.06 = **0.98**
- clean + Contract ohne Evidence, aber Ergebnis ≥ 80 Zeichen: 0.94
- `complete_with_errors`: 0.46, `blocked`: 0.20, Contract-Fehler: 0.12

`efficiencyScore` kommt aus Dauer (90 s Referenz) und Tokenzahl (6.000
Referenz) mit Trim-Penalty; `composite = 0.68·quality + 0.32·efficiency`.

Das ist eine **Formprüfung**, keine Qualitätsprüfung: Ein formal korrekter,
inhaltlich falscher Job bekommt 0.98. Genau das steht auch in
`docs/audits/weights/06-evaluation.md:57`: „Die Kette prüft Form und Zustand,
nicht Wirkung.“

## 4. Frage 3 — Wirkt das auf die Output-Qualität?

Kurz: **Es gibt keinen Beleg, und der vorhandene Mechanismus kann keinen
liefern.** Drei unabhängige Gründe, alle belegt.

### 4.1 Es gibt keine Kontrollgruppe

`impactDelta = compositeScore − median(priorScores des Agenten)`
(`skill-telemetry.mjs:167-170`). Verglichen wird also ein Job mit Skill gegen
die **eigenen früheren Jobs** — andere Aufgabe, anderes Modell, andere
Kontextlast. Ein leichter Auftrag mit Skill sieht besser aus als ein schwerer
ohne. `impact_weight` bewegt sich danach um `±delta × 0.35`, geklemmt auf
[0.5, 1.5] (`:213-220`), und wirkt erst ab `eval_samples ≥ 2` im Matching
(`match.mjs:59-61`). Ein Lauf genügt nicht, aber die Stichprobe bleibt
unverbunden.

### 4.2 Die Stichprobe ist selektiv per Konstruktion

Aktualisiert werden nur Skills, die in **diesem** Job aktiviert wurden
(`skill-telemetry.mjs:190-236`). Skills, die wegen fehlender Triggerwörter nie
aktiviert werden, bekommen nie Evidenz — und damit nie einen Lernwert. Das
System belohnt Sichtbarkeit, nicht Nutzen.

### 4.3 Kein Report konsumiert die Skill-Telemetrie

`factory/lib/metrics.mjs` exportiert fünf Funktionen: `routeRegret`,
`contractRejectRate`, `contextLossRate`, `tokensPerJob`, `weightImpact`. Keine
davon liest `agent_work_telemetry` oder `skill_combo_stats`.
`factory/report-weights.mjs` zählt statische Bytes aus `skill/*.md`
(`:112-122`) — also System A. Die empirische Schicht aus Frage 3 existiert in
der DB und im Job-Drawer, aber **in keiner aggregierten Kennzahl**. Es gibt
keine Zahl, die man vorher/nachher zeigen könnte, und keine Schwelle, die bei
Verschlechterung alarmiert.

### 4.4 Was tatsächlich belegt ist

| Behauptung | Status | Beleg |
| --- | --- | --- |
| Aktivierung wird persistiert und injiziert | **belegt** | `progression.mjs` `skill_activation_is_persisted_and_injected` |
| Prompt-Metadaten werden vor Injektion entschärft | **belegt** (stark) | `sanitize.mjs:8-58`, `progression.mjs` Guard-Test mit 9 Angriffssätzen |
| Level/XP/Pool deterministisch | **belegt** | `skills.mjs` 38 Prüfungen |
| Fusion transaktional, Slots kompakt | **belegt** | `skills-fusion.mjs` 19 Prüfungen, Mutationsbeweise in `todo.md:145-150` |
| Skills verbessern Ergebnisqualität | **nicht belegt, nicht messbar im Ist-Aufbau** | kein Report, keine Kontrolle |
| Outjob mit echtem Modell erzeugt brauchbare Skills | **nicht belegt** | `todo.md:67-71` |

## 5. Frage 4 — Ist die Fusion mehr als die Summe ihrer Teile?

Nein. Sie ist eine **Umbuchung mit Zahlenkosmetik**. Die Transaktion ist
sauber gebaut (Löschen, Slot-Kompaktierung, XP-Übertrag, Herkunft in
`fused_from`), aber der „neue“ Skill enthält nichts, was die Teile nicht
hatten:

| Feld des Fusionsziels | Herkunft | Beleg |
| --- | --- | --- |
| `name`, `key`, `icon` | kuratiertes Rezept aus einer Tabelle | `catalog.mjs:82-101` |
| `directive` | **Konkatenation** der Quelldirektiven mit ` · ` | `fusion.mjs:247-250` |
| `triggers` | Vereinigung der Quelltrigger + 4 Domänen-Keywords, max 12 | `fusion.mjs:238-246` |
| `level` | `max(level) + 1`, Cap 9 | `fusion.mjs:232` |
| `power_value` | `round(sum × 1.45) + 6` (gleiche Domäne, bis 3 Skills), `round((a+b) × 1.5) + 8` (kuratiertes Paar), `round((a+b) × 1.4) + 6` (Fallback) | `fusion.mjs:127-140, 148-158, 186-196` |
| `impact_weight`, `utility_score`, `avg_quality` | mit `eval_samples` gewichteter Mittelwert der Quellen | `fusion.mjs:214-228` |
| XP | 50 % des Rests, gedeckelt | `fusion.mjs:230-233` |

Eine verlängerte Direktive mit zwei Anweisungen in einem 240-Zeichen-Fenster
ist keine neue Fähigkeit; sie ist eine gekürzte. Der Effekt auf den Prompt ist
maximal „eine Zeile statt zwei“ — bei einer festen Obergrenze von drei
aktivierten Skills (`match.mjs:79`) sogar oft **weniger** Information als
vorher, weil zwei Skills zu einem Slot werden und der dritte Slot von einem
anderen Skill belegt wird.

Was die Fusion wirklich leistet: Sie hält den Pool unter der Kapazität und
macht aus zwei Einträgen einen. Das ist **Hygiene, nicht Emergenz** — und in
`impulse.mjs:158-190` ist der eigentliche Grund sichtbar: Ist der Pool voll,
gibt es sonst nur 75 % XP auf einen beliebigen vorhandenen Skill.

Zwei offene Widersprüche, die im Code stehen und nicht weggeredet werden:

1. **Secret + Secret.** Der kuratierte Paarpfad überspringt zwei Secret Powers
   (`fusion.mjs:145`), der Pool-Konsolidierungs-Fallback paart sie danach
   trotzdem (`fusion.mjs:161-200`, `targetKey: sp-combo-<domain>`,
   `isRedundant: false`). `skills.mjs` hält den Ist-Zustand fest
   (`skills.fusion_secret_pair_fallback_only`), `todo.md:221-228` nennt es eine
   Produktentscheidung. Es ist eine.
2. **`candidate.resultingLevel`** wird an vier Stellen berechnet und nirgends
   gelesen; die Transaktion rechnet selbst (`todo.md:153-158`). Totes Feld.

## 6. Frage 5 — Wie weit trägt die Autonomie?

Autonomie ist im Repo **eng und bewusst eng**. Das ist die gute Nachricht.
Die schlechte: Sie endet genau dort, wo ein fundamentaler Fehler anfängt.

### 6.1 Was ohne Mensch läuft

| Fähigkeit | Grenze | Beleg |
| --- | --- | --- |
| Missionsablauf (7 Stufen, deterministisch) | Stufen, nicht Inhalt; Mensch ist „CEO“ | `mission.mjs:1-8`, `mission/stages.mjs` |
| Delegation | `maxDelegationRounds: 10`, `maxSteps: 6` | `config.json` |
| Contract-Reparatur | 3 Versuche (Initial + 2), dann Exit 95 | `config.json` `contractRetries: 2`, `orchestrator.mjs:969` |
| `repair_job` | nur Managerrolle, nur **direktes** Kind, nur gleiche Session, nur fehlgeschlagen | `self-repair.mjs:213-233` |
| `run_test` | nur `node-check`/`node-test`, Sandbox-Kopie ohne Secrets/`.env`/DB/`node_modules`, Env auf `PATH`/`HOME`/`TMP` reduziert | `self-repair.mjs:17, 38-55, 132` |
| Skill-Outjob | read-only, zählt nicht als Agentenleistung, **standardmäßig aus** (`FACTORY_SKILL_OUTJOB=1` oder Session-Flag) | `README.md:204`, `orchestrator.mjs:966-970` |
| Release | Default `manual`; `autonomous` pusht **nie** auf den Basisbranch, der PR-Button bleibt die letzte Freigabe | `domain/release.mjs:5-13`, `release-service.mjs:149-153, 208` |

Das ist mehr Disziplin, als die meisten „autonomen“ Systeme haben. Die
Sandbox für Testläufe ist echt (keine Keys, kein Git, keine DB), die
Identität für Commits ist fest auf den Repo-Inhaber gesetzt
(`domain/release.mjs:10-11`).

### 6.2 Wo die Autonomie aufhört — und warum das die eigentliche Antwort ist

**Ein fundamentaler Fehler wird von diesem System nicht erkannt.** Nicht „nicht
behoben“ — nicht erkannt. Drei Belege:

1. **Der Contract prüft Form.** `domain/contract.mjs` validiert Rolle, Status,
   nicht-leere Summary, Evidence-Array, Board-Felder. `evidence.minItems` ist
   0; ein leeres Evidenz-Array ist formal gültig
   (`06-evaluation.md`, Abschnitt 1). Ein inhaltlich falscher, formal sauberer
   Job bekommt 0.98 Qualität (siehe 3.5).
2. **Ein Veto stoppt nichts.** `red-team`/`crosscheck` müssen `verdict` und
   `findings` liefern, aber `mission/gate.mjs` enthält **keinen** Treffer für
   `verdict` oder `findings` (`grep`: 0 Treffer). `verdict: block` ist ein
   Datenfeld, kein Gate.
3. **Reparatur setzt Fehlschlag voraus.** `repair_job` verlangt
   `isFailedJob(target)` (`self-repair.mjs:225`). Ein Lauf, der „complete“
   sagt und falsch ist, ist für die Reparatur unsichtbar.

Damit ist die Antwort auf „kann Kuro bei fundamentalen Fehlern ohne
menschliche Freigabe selbst korrigieren?“: **Nein — und zwar nicht, weil ihm
die Freigabe fehlt, sondern weil ihm der Sensor fehlt.** Autonomie ohne
semantische Abnahme ist keine Selbstkorrektur, das ist Selbstbestätigung: Das
System kann seinen eigenen Erfolg nur an der Form ablesen, die es selbst
vorschreibt.

Was es autonom kann: einen fehlgeschlagenen Job desselben Typs neu starten,
einen Contract nachbessern lassen, eine Mission blockieren, eine Stufe
eskalieren, einen Testlauf in der Sandbox wiederholen. Was es nicht kann:
erkennen, dass der Plan falsch war.

## 7. Die zehn Kategorien (0.00–10.0)

Bewertet gegen Scope und Produktvision dieses Auftrags (Echtheit, Mechanik,
Wirkung, Fusion, Autonomie), nicht gegen „läuft der Test“.

| # | Kategorie | Score | Begründung |
| --- | --- | --- | --- |
| 1 | Scope-Treue | **8.50** | Genau die fünf Fragen, keine Router-/UI-Bewertung; alte Befunde vorher gegen den Baum geprüft, drei davon als erledigt korrigiert |
| 2 | Code-/Faktenlage | **9.00** | Jede Aussage mit Pfad:Zeile; Rechnungen (1.080 XP, 43 XP/Job, 0.98 Quality) nachvollziehbar; keine Provider-Behauptung |
| 3 | System-Konsistenz | **3.50** | Zwei getrennte Skill-Systeme mit einem Namen; P2-Budget gebaut und standardmäßig aus; Secret-Paar widersprüchlich; `resultingLevel` tot; `power_value` ohne Wirkung |
| 4 | Messbarkeit der Wirkung | **2.00** | Telemetrie existiert, aber ohne Kontrollgruppe, ohne Report, ohne Schwelle; `metrics.mjs` kennt Skills nicht; kein Vorher/Nachher belegbar |
| 5 | Risiko/Regression | **5.00** | Prompt-Injektion stark abgesichert (Sanitizer + Guard + Tests); Risiko liegt woanders: Injekt wird bei Kontextdruck zuerst gekürzt, Contract-Form kann inhaltlich falsch „grün“ sein |
| 6 | Doku-Aktualität | **6.50** | README beschreibt die Mechanik korrekt; `todo.md` führt Testlücken ehrlich; aber weder README noch Doku sagen, dass das P2-Budget inaktiv ist und `power_value` nichts steuert |
| 7 | Testbarkeit | **6.50** | 38 + 19 Prüfungen mit Mutationsbeweisen (`skills`, `skills-fusion`), `progression` im Gate; Live-Outjob und Wirkungsvergleich fehlen |
| 8 | Betriebsnutzen | **5.00** | Fusion als Pool-Hygiene nützlich; Level/Animation als Motivation legitim; als Qualitätshebel derzeit nicht wirksam |
| 9 | Wartbarkeit | **7.50** | Barrel + 11 Domänenmodule, klare Grenzen, Sanitizer zentral; zwei parallele Skill-Welten erhöhen die Pflegefläche |
| 10 | Abnahme-Reife (Vision) | **3.00** | Die Vision „Agenten lernen aus Arbeit“ ist im Code angelegt, aber der Beweis (bessere Ergebnisse mit Skill) fehlt vollständig — und der Aufbau kann ihn derzeit nicht liefern |

**Gesamt: 5.70 / 10.00** (ungewichtetes Mittel). Kein Merge-Blocker für den
Ist-Stand — der Code ist ehrlich gebaut und getestet. Aber die zentrale
Produktbehauptung ist unbelegt, und zwei Mechaniken (Budget, Machtwert) sind
Attrappen im Betrieb, obwohl sie im Code und in der UI wie Funktionen
aussehen. Genau das ist die Sorte „fertig aber unsichtbar“, die dieses Repo
sonst konsequent benennt.

## 8. Umsetzungsaufträge zur Abnahme

Alle Aufträge sind so formuliert, dass sie ohne Provider prüfbar sind, außer
dem ausdrücklich markierten A5.

**A1 — Wirkungsnachweis statt Wirkungsbehauptung (P0).**
Neues Modul `factory/lib/skill-impact.mjs`: für jeden Agenten Vergleich
`skill_combo_stats` gegen eine **explizite Kontrollgruppe** (`composite` der
Läufe ohne Aktivierung, gleiche Rolle, gleiche Domäne, gleiches Modell). Ausgabe
`{ withSkill, withoutSkill, samples, delta, confidence }`. Kein neues
Belohnungssystem: reine Auswertung über `agent_work_telemetry`. Test
`factory/test/skill-impact.mjs` mit Fixture-DB: Delta 0 bei identischen
Verteilungen, positives Delta nur bei echter Trennung, `samples < 5` →
`insufficient`. Anschließend `report-weights.mjs` um den Block „Skill-Wirkung“
erweitern. **Abnahme:** Report druckt für mindestens einen Agenten eine Zahl
mit `samples` und `confidence`; ohne Daten steht dort `insufficient`, nicht 0.

**A2 — Injektionsreihenfolge korrigieren (P0).**
`orchestrator.mjs:587-590`: Der Skill-Injekt darf nicht als letzter Block in
`combinedUserPrompt` liegen, den `fitPromptText` von hinten kürzt. Entweder
Injekt vor dem Board-Digest einsortieren oder ein eigenes, garantiertes Budget
reservieren (`min(900 B, 15 % von promptLimit)`) und bei Kürzung einen Marker
`[SKILL GEKUERZT]` setzen. Test in `factory/test/llm-budget.mjs`: ein Auftrag
über dem Limit behält den Skill-Block und kürzt den Digest, nicht umgekehrt.
**Abnahme:** Rot-Beweis — alte Reihenfolge im Klon lässt den Test fallen.

**A3 — P2-Budget standardmäßig scharf schalten oder ehrlich abschalten (P0).**
Entweder `promptBudgetTokens` mit einem Default in `factory/config.json`
belegen (Vorschlag: Manager 5.000, Worker 6.000, Spezialisten 8.000) und im
Report ausweisen, oder den Tier-Pfad als „inaktiv, nur per Env“ dokumentieren.
Kein dritter Zustand. **Abnahme:** `prompt-plan.mjs` prüft zusätzlich, dass im
Produktivpfad `budgetTokens > 0` gilt, oder README/`docs/ARCHITEKTUR.md` sagen
den Inaktiv-Zustand mit Pfad:Zeile.

**A4 — Fusion entzaubern oder aufwerten (P1).**
Produktentscheidung, eine von zwei: (a) `power_value` aus der UI entfernen oder
als „Anzeige, nicht wirksam“ labeln und die Fusionsformel auf `level` +
`eval_samples` reduzieren; oder (b) `power_value` wirklich an das Matching
binden (Gewicht im Score) und die Fusion damit wirksam machen. Zusätzlich:
Secret-Paar-Fusion entscheiden (`todo.md:221-228`) und `candidate.resultingLevel`
löschen oder benutzen (`todo.md:153-158`). **Abnahme:** `skills-fusion.mjs` und
`skills.mjs` prüfen die Entscheidung scharf, nicht den Ist-Zustand.

**A5 — Ein echter A/B-Lauf, einmal, mit Beleg (P1, braucht Provider).**
Derselbe Auftrag, dasselbe Modell, einmal mit `activated_skills` und einmal mit
leerem Pool (`agent_skills` für einen Wegwerf-Agenten). Zehn Läufe je Arm,
Ergebnis in `docs/benchmarks/skill-ab.md` mit Contract-Rate, `invalid_contract`,
Token und Dauer. Ohne diesen Lauf bleibt jede Aussage über Wirkung Prosa.
**Abnahme:** Datei existiert mit n, Armen, Rohwerten und einer klaren Aussage
„Effekt beobachtet / kein Effekt beobachtet / Stichprobe zu klein“.

**A6 — Semantisches Veto-Gate (P1).**
`mission/gate.mjs`: `verdict: block` oder ein `finding` mit `severity: critical`
aus `red-team`/`crosscheck` muss die Stufe blockieren, solange kein
gleichrolliger `complete`-Job mit `replaces_job_id` es ersetzt. Test in
`factory/test/mission.mjs`: Contract mit `verdict: block` → Mission `blocked`,
nicht `running`. **Abnahme:** Rot-Beweis, dass der alte Gate-Zustand
durchläuft.

**A7 — Doku nachziehen (P2).**
`README.md` Abschnitt 6: P2-Budget-Status, Injektionsgröße in Byte, „bei
Kontextdruck zuerst gekürzt“, `power_value` ohne Steuerwirkung, „Level = Anzahl
erfolgreicher Jobs, keine Fähigkeitsmessung“. `skill/README.md`: Abgrenzung
System A (statisch) gegen System B (gelernt) explizit. **Abnahme:**
`npm run test:docs` grün, und die genannten Sätze stehen dort.

## 9. Was dieser Bericht nicht behauptet

- Nicht, dass Skills wirkungslos sind. Behauptet wird: **die Wirkung ist nicht
  gemessen**, und der Aufbau (Running-Median als Baseline, kein Report,
  selektive Stichprobe) kann sie nicht messen.
- Nicht, dass die Fusion schädlich ist. Sie ist Pool-Hygiene mit aufgeblähter
  Anzeigezahl.
- Nicht, dass die Autonomie zu weit geht. Sie geht zu **kurz** — nicht bei den
  Rechten, sondern bei der Wahrnehmung.
- Nicht, dass die Tests Attrappen sind. `skills`, `skills-fusion` und
  `progression` sind echte Abnahmen mit Mutationsbeweisen; sie prüfen nur
  Mechanik, nicht Wirkung.
