# Archiv — Routing, Migration und Evidence (2026-12-06 bis 2026-12-12)

Verdichtete Fassung von 15 Audit- und Evidence-Dateien aus `docs/audits/routing/`,
`docs/migration/`, `docs/agent-assets/` und `docs/evidence/`. Jeder Abschnitt nennt
Datum, Frage, belegte Kernzahlen, den übernommenen Mechanismus mit Dateipfad und den
offenen Rest. Die Langfassungen sind mit diesem Schnitt entfallen; verbindlich sind
Code, `todo.md` und `docs/SYSTEMBESCHREIBUNG.md`.

Zwei Dateien bleiben liegen, weil laufender Code sie als Pflichtziel nennt:
`docs/audits/routing/up-down.md` (Evidenz in
`factory/contracts/stage-1-plan.contract.md`) und `docs/entscheidungen/decay-r7.md`
(`factory/test/weights-decay.mjs` prüft Existenz, Datum und Entscheidungssatz).

## docs/audits/routing/S1.md

Datum 2026-12-06, Branch `feat/weights-calibration`, Score 7.90, gemergt als `a1a61ac` (#17).
Frage: eine Kandidatenquelle, eine Rangfolge, Fallback über die Router-Liste.
Belegt: `chooseRoute()` liefert `routes[]`, `llm.chat()` arbeitet sie ohne Nachsortieren
ab; alle drei Hardcoding-Kopien (`config.json`, `model-router.mjs`, `llm.mjs`) sowie
`routeOptions()` und die `FACTORY_*_PROVIDERS`-Schalter sind entfernt; `test:fallback`
6/6, `e2e` 80/80. Mechanismus heute: `factory/lib/model-router.mjs` und
`factory/lib/llm.mjs`. Offen geblieben und inzwischen erledigt: keylose Kandidaten (S2),
Job-Ledger (S4). Weiterhin offen: benannte Pools (S3) — siehe `todo.md`.

## docs/audits/routing/S2.md

Datum 2026-12-06, Score 8.51, gemergt mit S1. Frage: keylose Provider im Scan und ein
gesperrter Key als Routenwechsel statt Jobabbruch. Belegt: `routableProvider()` in
`factory/lib/providers.mjs` ist die eine Regel für Discovery und Ausführung;
`keyWaitMs` ist eine Obergrenze, `no_key` wartet nicht; `routing-keyless` 7/7,
`routing-cooldown` 4/4, `e2e` 80/80. Offen aus diesem Audit: Keyless-Health-Probe vor
der Auswahl und Kapazität aus Capability statt Dummy-Key-Slot. Beides steht als
offener Punkt in `todo.md`, nicht als erledigt.

## docs/audits/routing/S4.md

Datum 2026-12-06, Score 8.58, nach dem Contract-Advance-Nachtrag 8.64, gemergt mit S1.
Frage: `model_scores` aus Job-Ergebnissen statt aus Provider-Versuchen. Belegt:
`factory/lib/job-ledger.mjs` und `factory/lib/scoring/ledger.mjs` schreiben pro
terminalem Job genau ein Ergebnis; `contractValidity` ist die sechste Score-Dimension;
`factory/test/job-ledger.mjs` neun von neun, `contract-advance` acht von acht über die echte API
(erstes Modell Prosa, zweites gültiger Contract, Stub-Zähler 1:1). Offen: `rebuildModelScores()`
läuft nicht automatisch beim Start; S3 bleibt gesperrt.

## docs/audits/routing/agnes-flash-only.md

Datum 2026-12-10. Frage: Agnes nahm jede Modell-ID an. Regel: nur
`agnes-<version>-flash` ist gültig. `factory/lib/model-policy.mjs` ist die eine Quelle
und greift an jeder Tür (Katalog, `/models`-Merge, Template, Pool, Route,
`planBattlePins`, `validatePins`). Beleg: `factory/test/agnes-flash.mjs` 14/14,
Gate-Suite `agnesFlash`. Offen und nicht im Code lösbar: der Agnes-Key antwortet live
mit HTTP 401; `/models` liefert auch bei ungültigem Token 200 und ist damit kein
Key-Beweis. Die Secret-Lücke steht in `todo.md`.

## docs/audits/routing/up-down.md (bleibt)

Datum 2026-12-06, Branch `feat/s1-single-router`, Endstand 8.54. Die Langfassung bleibt
liegen, weil `factory/contracts/stage-1-plan.contract.md` sie als Evidenz zitiert; ihre
Zeilenanker sind nach der Modularisierung historisch, ihre Befunde nicht. Die dort
belegte Mechanik steht heute in `docs/SYSTEMBESCHREIBUNG.md`: CAS-Marker
(`blockMission`, `completeMission`), Release nach Lock-Freigabe, fail-closed Auth,
versionierte Mission-Revision, Fenster-Guard `resolveWindowMs()` und
`jobInputProblem()`. Offen: acht Docker-Fälle ohne Lauf, Release-Marker ohne CAS,
semantische Evidenzprüfung.

## docs/audits/routing/rpm-baseline.md

Datum 2026-12-10, eigener Messprozess ohne Daemon. Frage: gilt das Provider-Limit pro
Konto oder pro Key? Belegt: pro Key. Agnes 20/min je Key (429 beim 21. Call, zwei Keys
einzeln), NVIDIA 40 Calls in 59 s je lebendem Key ohne 429, OpenRouter 21 Calls in 48 s;
kein Cross-429 zwischen NVIDIA und Agnes; kein Anbieter liefert Rate-Limit-Header.
Sicher nutzbar: NVIDIA 2 lebende Keys = 48/min, Agnes 7 = 84/min, OpenRouter 1 = 12/min,
zusammen 144/min. Die alten Slot-Zahlen (5 × 40 = 200/min) sind um Faktor 4 zu hoch.
Übernommene Politik: Arbeitsobergrenzen NVIDIA 24, Agnes 12, OpenRouter 12 pro Minute;
tote Keys zählen nicht als Kapazität. Offen: exakte NVIDIA-Obergrenze, Tageszähler für
OpenRouter, 429-Pause von 60 s ist eine Annahme.

## docs/migration/TODO-AUDIT.md

Datum 2026-12-07, Arbeitsbaum `fix/l4-verification`, `todo.md` bewusst nicht geändert.
Das Audit prüfte die damalige Aufgabenliste gegen den Code. Belegt: `model_scores` schreibt
nur `recordJobOutcome` aus terminalen Jobs; `prepareMissionRelease` läuft nach der
Lock-Freigabe mit asynchronem Git; `evidence:['x']` wird von `evidenceProblem()` abgelehnt
(`contract-gate` 30/30); 56 eigene `ok()`-Helfer und mindestens 30 direkte
Server-Spawns in `factory/test/*.mjs`. Der damals gemeldete P0-Blocker
(`CREATE INDEX` auf `sessions(purge_after)` vor `ensureColumn`) war ein echter
Startfehler mit Bestands-DB und ist behoben; die Migration liegt in
`factory/lib/db/migrate.mjs`. Die CI-Aussage dieses Audits ist überholt: es gibt keine
Workflow-Datei, der lokale Gate-Lauf ist der Nachweis.

## docs/migration/LEGACY-INVENTORY.md

Datum 2026-12-07, rein lesender Vergleich des Alt-Repos
`Google-test-repo-factory--main` gegen den damaligen Stand. Ergebnis: keine pauschale
Übernahme, der aktuelle Baum ist in Sessions, Contracts, Intake, Reasoning, Gilde und
L4-UI weiter. Vier echte Lücken wurden benannt: Skill-Eskalation bei Stagnation
(`evaluateAndEscalateAgentSkills`, Spalte `agent_skills.is_workstyle`, `escalation_count`),
persistenter Fehlermuster-Bias (`agent_pattern_bias`, `deriveTaskPattern`,
`agentBiasPromptBlock`, Redemption-Bonus), Key-Präzedenz (Overlay gegen Prozess) und die
zugehörigen Regressionstests. Portiert und belegt: Einzel-Key-Routen, leerer
Overlay-Wert als Löschsperre, Cap 10, `resetKeyStates()` bei `reloadKeys`
(`factory/lib/provider-settings.mjs`, `factory/lib/routing/keystore.mjs`). Bewusst nicht
übernommen: alter Event-Envelope mit `refs`/`schemaVersion` pro Event, die Monolithen
`studio.js`/`graph-scene.js`/`app.js` und alte Stage-Contracts.

## docs/agent-assets/AUDIT.md bis AUDIT-5.md

Fünf Phasen vom 2026-12-08 zur Bühnenbesetzung, Gesamtnnoten 8.20, 8.60, 8.37, 8.79, 9.19.
Kern: 30 Porträts mit je drei eigenen Merkmalen (`PORTRAIT_MARKS` in `factory/ui/cast.js`,
Lesefassung `docs/agent-assets/CAST.md`), Gattungen statt zitierten Figuren, deterministische
Zuordnung Rolle vor Reserve. Danach: 30 Zustandsbilder im neuen Cast, sechs Raumsituationen
aus einem Grundbild, Freisteller mit vereinigtem Alpha, sechs animierte Requisiten;
die Raumbühne wurde in der laufenden UI verdrahtet (`factory/web/ui/stage/RoomStage.jsx`,
Pfadwahrheit `factory/web/ui/assets.js`) mit Rückfall auf die gemalten Wäschen.
Belege: `test:portraits`, `test:scene` 15/15, `test:l4`, Screenshots mit Datum.
Offen aus den fünf Audits und weiter in `todo.md`: Produktions-UI nicht in jedem Lauf im
Browser geprüft, Zustandsweg dreifach bedienbar (Matrix, Kopf-Chips, Emotions-Chips),
fehlende Suche und Filter im Pool, `test:scene` ohne Alpha-Deckung und Sheet-`frameRect`,
Gesichts-Duplikat ab 31 gleichzeitig sichtbaren Agenten.

## docs/evidence/ap-a-konsolidierung.md

Datum 2026-12-07. Frage: welche Mechaniken der Skill- und Prompt-Erzeugung sind belegt?
Belegt: `scheduleSkillOutjob`, `identityOutjob` und `synthesize.json` erzeugen Skills und
Prompts modellunabhängig; die Token-Zerlegung ist eine Schätzung über
`estimateTokens` (Bytes/4, keine echte Tokenizer-Bibliothek). Zwei Lücken: K5b
Agent-Need-Optimierung und K6 Web-Search/Deep-Research haben null Treffer im Baum.
Phantom geklärt: `db/ledger.mjs` existiert nicht, gemeint ist `scoring/ledger.mjs`.

## docs/evidence/ap-c-plan-final.md und ap-c-plan-reference.md

Datum 2026-12-07, Board-Referenz `job-mxdusqdf`, Referenz-String `MD-PLAN-AP-C`.
Inhalt: zehn Arbeitspakete AP-001 bis AP-010 im Pflichtformat, DAG mit fünf Kanten und
null Zyklen, Abbruchkapitel mit fünf Kriterien, 500-LOC-Prinzip, Beleg-Index mit zwölf
Pfad:Zeile-Einträgen. Die referenzierten Pfade (`paths.mjs`, `model-capabilities.mjs`,
`gate.mjs`, `weighting.mjs`, `model-router.mjs`) sind auflösbar; die Aussage
„500 LOC pro Modul" ist eine Planungsregel, keine geprüfte Invariante des Baums.
`ap-c-plan-reference.md` war nur der Kopf dieser Notiz und ist hier vollständig aufgegangen.

## docs/entscheidungen/decay-r7.md (bleibt)

Datum 2026-12-07, Status entschieden. **R7: `session_notes.weight` bekommt keinen
persistenten Decay.** Rezenz und Evidenz wirken nur im Lese-Rang `noteScore()`, nie in
der Spalte. Die Datei bleibt liegen: `factory/test/weights-decay.mjs` prüft Existenz,
Datum, Entscheidungssatz und Neubewertungsbedingung; `weightCoverage()` verweist auf sie
als `decision`.
