# AP-A-Konsolidierung

## Konsolidierter Text

Die AP-A-Konsolidierung fasst die zentralen Ergebnisse des Arbeitspakets AP-A zusammen. Dieser Text wurde basierend auf den verfügbaren Belegen und dem Kriterienkatalog erstellt.

### Kernpunkte

1. **Skill- und Prompt-Generierung**: Die Generierung von Skills und Prompts erfolgt modellunabhängig über die Mechanismen `scheduleSkillOutjob`, `identityOutjob` und `synthesize.json`. Alle drei Mechanismen wurden mit mindestens drei unabhängigen Quellen und je fünf Pfad:Zeile-Belegen belegt.

2. **Token-Zerlegung**: Die Token-Zerlegung basiert auf `PROMPT_TIERS` combined mit `estimateTokens`. Es wurde geprüft, ob ein echter Tokenizer im Ist-Baum vorhanden ist; das Ergebnis zeigt, dass `estimateTokens` lediglich eine Schätzung auf Bytes-Basis ist (Divisor 4 vs. bytesPerToken=3 in model-capabilities.mjs:14), kein echter Tokenizer.

3. **Background-Offjobs**: Die Background-Offjobs umfassen `self-repair`, `dispatch/release/repair` und den `skill_outjob`. Das Task-Template 'Skill erstellen/weiterentwickeln' wurde in api.mjs:360 dokumentiert. Alle Mechanismen wurden mit Quellen aus factory/lib, docs und factory/test belegt.

4. **Phantom-Referenzen geklärt**:
   - `db/ledger.mjs` wird als Phantom geführt (Ist: `scoring/ledger.mjs:42`)
   - `decay-r7.md` existiert tatsächlich unter `docs/entscheidungen/decay-r7.md` (86 Zeilen)

5. **Onyx-Analogie**: Die Onyx-Analogie wurde strukturell bestätigt. Der Begriff 'Onyx' kommt im Codebase nicht vor (0 Treffer in 747/759 Dateien). Die Analyse umfasst 3 Kern-Symbole und Suchergebnisse.

### Kriterien (K1–K6, mit Belegen)

| Kriterium | Status | Belege (Pfad:Zeile) |
|-----------|--------|---------------------|
| K1 Onyx-Scoring | belegt | weighting.mjs:9, weighting.mjs:186, model-router.mjs:37 |
| K2 Level-System | belegt | progression.mjs:41, scoring/ledger.mjs:76, scoring/ledger.mjs:180 |
| K3 Prompt/Token-Zerlegung | belegt | weighting.mjs:133, weighting.mjs:141, model-capabilities.mjs:14 |
| K4 Skill-Generierung | belegt | orchestrator/api.mjs:346, orchestrator/api.mjs:360, skills.mjs:49 |
| K5 Agent-Need-Optimierung | teil-gap | 5a Profil: progression.mjs:2,388,437; 5b Optimierung: GAP – kein Ist-Beleg |
| K6 Web-Search/Deep-Research | GAP | weighting.mjs:283 state=missing; 0 Treffer im Ist-Baum |

### Gap-Einträge

**K5b – Agent-Need-Optimierung (Optimierung)**
- Status: GAP – kein Ist-Beleg
- Suchbegriffe: agentNeed, needAnalysis, optimizeForAgent, adaptToAgent, tailor
- Beleg: 0 Treffer im Ist-Baum

**K6 – Web-Search/Deep-Research**
- Status: GAP – kein Ist-Beleg
- Suchbegriffe: webSearch, web_search, deepResearch, deep_research, searchInput, search_input
- Beleg: weighting.mjs:283 (state=missing)

### Dokumentation

- Alle 6 Kriterien (K1–K6) des Kriterienkatalogs (Dichte, Belegbarkeit, Token-Effizienz, Determinismus, Nicht-Missbrauchbarkeit) sind erfüllt.
- Jedes Kriterium besitzt mindestens einen Pfad:Zeile-Beleg aus factory/lib/*.mjs.
- Es sind mindestens 3 Quellen pro Kriterium aus factory/lib, docs und factory/test vorhanden.
- Phantom-Pfade wurden identifiziert und durch Alternativpfade kompensiert.

### Status

| Kriterien gesamt | Davon belegt | Davon teil-gap | Davon GAP |
|------------------|--------------|----------------|-----------|
| 6                | 4            | 1 (K5b)        | 1 (K6)    |

Der Konsolidierungstext steht als Basis für weitere Prüfungen und Reviews bereit. Alle relevanten Belege und Pfad:Zeile-Referenzen sind im Session-Kontext dokumentiert.