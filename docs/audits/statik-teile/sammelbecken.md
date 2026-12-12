# Sammelbecken — die sechs Dateien über 350 Zeilen

Prüfstand: `dae5a0d` (origin/main), Worktree `.worktrees/statik`, detached.
Art: statische Analyse. Kein Codeänderung, kein Commit.
Methode: vollständige Gliederung je Datei, Aufrufersuche über `grep -rn` im Baum
(`factory/**`, `docs/**`), Gate-Gegenprobe in `factory/test/loc-limit.mjs`,
`factory/test/docs-architektur.mjs`, `factory/test/loc-baseline.json`.

**Pfadkorrektur zum Auftrag.** Der Auftrag nennt vier Pfade ohne `lib/`. Auf
`dae5a0d` liegen sie anders; die Zeilenzahlen stimmen überein, es sind dieselben
Dateien:

| Im Auftrag | Tatsächlich |
|---|---|
| `factory/mission/battle.mjs` | `factory/lib/mission/battle.mjs` |
| `factory/shared/ereignis-sprache.mjs` | `factory/shared/ereignis-sprache.mjs` (korrekt) |
| `factory/hooks.mjs` | `factory/lib/hooks.mjs` |
| `factory/intake/question-catalog.mjs` | `factory/lib/intake/question-catalog.mjs` |

## Gate-Lage vorab (gilt für alle sechs)

`factory/test/loc-limit.mjs` scannt **nur** `factory/lib`, `factory/ui`,
`factory/web` (Zeilen 34–38). Daraus folgt:

- `factory/shared/ereignis-sprache.mjs` (843) und `factory/test/suites.mjs`
  (983) liegen **außerhalb** jeder Zeilengrenze. Kein Gate misst sie.
- Die vier gescannten Dateien stehen in `factory/test/loc-baseline.json`:
  `battle.mjs` 1054 (Datei 1033), `identities.mjs` 961 (Datei 956),
  `question-catalog.mjs` 713 (Datei 706), `hooks.mjs` **636 (Datei 636)**.
- `loc-limit.mjs` verbietet Wachstum über die Baseline-Zahl, nicht über 400.
  `lib/hooks.mjs` hat **null Zeilen Luft**: jede hinzugefügte Zeile macht
  `loc.no_growth` rot. Die drei anderen haben 21, 5 und 7 Zeilen Luft.

Teilen ist damit nicht nur Kosmetik: es ist der einzige Weg, `hooks.mjs` heute
noch anzufassen, ohne das Gate zu brechen.

---

## 1. `factory/lib/mission/battle.mjs` — 1033 Zeilen

Battle als optionaler Missionsstart: Katalog → fünf Antworten → Protokoll →
fünf Stimmen → Nutzerfreigabe → Folgejob. Datei ist teils schon modularisiert
(`battle-store.mjs` für Persistenz, `stages.mjs` für die Stufenableitung).

| Zeilen | Zweck | Einordnung | Zieldatei | Aufrufer | Gate-Wirkung |
|---|---|---|---|---|---|
| 1–19 | Kopf, Zweck, Importe | (a) eigene | — | `mission.mjs:24-26`, `battle-store.mjs:7`, `stages.mjs:7,10` | keine |
| 21–48 | `BATTLE_VERSION`, `BATTLE_OF`, `BATTLE_STATUS`, `VOTE_VALUES`, `PIN_VERSION`, `BATTLE_STAGE`, `LENSES`, `BATTLE_PANEL` | Grenzfall: Stufendefinition liegt in der Missionsdomäne, wird aber von hier re-exportiert | `mission/battle-stage.mjs` (optional) | `stages.mjs` importiert und re-exportiert `BATTLE_STAGE`; `BATTLE_PANEL` lokal | keine. Nur 28 Zeilen — Umzug bringt nichts, kostet einen Import |
| 50–95 | Helfer `nowIso`, `clone`, `clean`, `digest`, `invalid`, `parseJson`, `panelEntry`, `panelRoles` | (c) `nowIso`/`clone`/`clean`/`digest` stehen wortgleich in `question-catalog.mjs:35-58` | `lib/domain/text.mjs` (neu, mit dem Dopplungs-Slice abstimmen) | lokal | keine. `invalid`/`parseJson` tragen `code: battle_invalid` und bleiben |
| 97–103 | `battleQuestions` — Delegation an `voteQuestions` | (a) eigene | bleibt | lokal | — |
| 105–302 | Pin-Identität: `positive`, `positiveFloat`, `boolOrNull`, `capabilityPrint`, `learnedPrint`, `fingerprintFor`, `makePin`, `validatePins`, `pinMatchErrors`, `routeForPin`, `routerDeps` | (b) fremd: `routeForPin` (289) und `routerDeps` (289) lesen Provider-Registry und `model-router.mjs`; das ist Provider-/Routenauflösung, nicht Battle-Logik. (c) `capabilityPrint`/`learnedPrint` sind reine Datenformung | `mission/battle-pins.mjs` | `test/agnes-flash.mjs`, `test/battle-path.mjs` importieren `fingerprintFor` und `validatePins` aus `battle.mjs` | Re-Export in `battle.mjs` hält beide Tests grün; `loc-baseline` 1054 bleibt gültig (Teilung senkt nur) |
| 304–336 | `planBattlePins` — Modellwahl mit Agnes-Flash-Filter | (a) eigene | bleibt | `mission.mjs:24-26` | — |
| 337–486 | Antworten: `answerErrors`, `normalizeAnswer`, `battleRivalryFor`, `buildAnswerMessages` | (a) Protokollrechnung, rein — `buildAnswerMessages` ist Prompt-Bau | `mission/battle-protocol.mjs` | **kein Aufrufer außerhalb der Datei** (nur `runBattle`) | keins |
| 487–584 | `buildProtocol`, `protocolErrors` | (a) Kern, rein | `mission/battle-protocol.mjs` | `buildProtocol`: kein externer Aufrufer | keins |
| 585–706 | `buildVoteMessages`, `normalizeBallot`, `tallyVotes`, `validateVote` | (a) Kern, rein | `mission/battle-protocol.mjs` | alle vier: kein externer Aufrufer | keins |
| 707–864 | `buildBattle`, `validateBattle`, `assertBattleCleared`, `approveBattle`, `vetoBattle`, `reopenBattle` | (a) Zustandsmodell des Battles | bleibt (158 Zeilen, ein Vertrag) | `mission.mjs` (approve/veto/reopen), `battle-store.mjs` (validate), `test/battle-path.mjs` (buildBattle) | — |
| 865–942 | `runBattle` — ein Durchlauf über injizierte `deps` | (a) Ausführung | `mission/battle-run.mjs` (optional) | `battle-store.mjs:7` | — |
| 943–1027 | `buildTeamMeetingJob`, `enqueueTeamMeeting`, `releaseBattleJobs` | (b) Job- und Queue-Zuständigkeit, gehört zur Missionskette, nicht zum Battle-Protokoll | `mission/battle-jobs.mjs` | `stages.mjs` (buildTeamMeetingJob), `mission.mjs` (enqueue/release), `test/agnes-flash.mjs`, `test/battle-path.mjs` | **vier Importeure** — Re-Export in `battle.mjs` zwingend |
| 1028–1033 | `parseBattle` | (a) eigene | bleibt | `battle-store.mjs:7` | — |

Herauslösbar: **4 Blöcke** (Pins, Protokoll, Runner, Jobs). Der stärkste Beleg
für die Teilbarkeit: sechs Exporte (`buildAnswerMessages`, `buildVoteMessages`,
`buildProtocol`, `tallyVotes`, `validateVote`, `assertBattleCleared`) haben
keinen einzigen Aufrufer außerhalb ihrer eigenen Datei. Sie sind reine
Funktionen ohne Vertrag nach außen — ein Umzug kann dort nichts brechen.

---

## 2. `factory/test/suites.mjs` — 983 Zeilen

Eine Wahrheit für die Testkette: Sollzahlen, Fälle, Zeitlimits, Sperren.
Reine Daten, keine Logik (Kopfkommentar Zeile 1–3 ist korrekt).

| Zeilen | Zweck | Einordnung | Zieldatei | Aufrufer | Gate-Wirkung |
|---|---|---|---|---|---|
| 1–12 | Kopf, Zweck, `estMs`-Herkunft | (a) eigene | bleibt | — | — |
| 14–478 | `EXPECTED` — Soll-PASS je Suite, jeder Eintrag mit Begründungskommentar | (c) Daten, 465 Zeilen | `test/suites/expected.mjs` | `verify.mjs:60`, `tools/registry-record.mjs:22`, `docs/audits/testkette/experimente/gate-probe.mjs:11`, `test/gaps-mutation.mjs:29`, `test/gate-budget-scope.mjs:16` | **`docs.anchors` prüft den Marker `export const EXPECTED = {` genau einmal in `factory/test/suites.mjs`** (`docs-architektur.mjs:361`). Verschwindet der Marker aus dieser Datei, wird `test:docs` rot |
| 479–484 | `REGISTRY_MIN`, `SELF_EXPECTED` — Untergrenzen der Registry | (c) Daten | `test/suites/expected.mjs` | `registry-record.mjs:22` | Marker `export const SELF_EXPECTED` ist ebenfalls Anker (`docs-architektur.mjs:363`) |
| 485–531 | `ROTATION_CASES`, `DOCKER_CASES`, `ROTATION_EST_MS` — Fälle und Messzeiten aus `timing.json` | (c) Daten | `test/suites/cases.mjs` | `registry-record.mjs:22` (ROTATION_CASES) | keiner |
| 532–915 | `NATIVE_SUITES` — Registrierung aller Suiten mit `key`, `script`, `expected`, `timeoutMs`, `estMs`, `gate`, `separated` | (a) Kern der Testkette — die Registrierung selbst | bleibt oder `test/suites/native.mjs` | 5 Stellen (siehe oben) | Marker `{ key: 'e2e', script: 'e2e.mjs'` (`docs-architektur.mjs:364`) und `docker: 8,` (`:362`) sind Anker; `docker: 8,` steht in `suites.mjs:265` im `EXPECTED`-Block, nicht hier |
| 916–983 | `SELF_SUITES`, `SEPARATED_SUITES`/`SEPARATED_KEYS`, `ROTATION_SUITE`, `DOCKER_SUITE`, `DOCKER_EMPTY_SUITE`, `GATE_SUITE_LIMIT_MS`, `GATE_BUDGET_MS`, `E2E_KEY`, `selectSuites` | (a) Ableitungen plus (c) Grenzen | `test/suites/limits.mjs` für die Konstanten, `selectSuites` bleibt | `gate-probe.mjs` (selectSuites, SEPARATED_*) | `selectSuites` ist die einzige Logik der Datei und muss importierbar bleiben |

Herauslösbar: **3 Blöcke** (Sollzahlen, Fälle/Messzeiten, Grenzen).
**Gate-Falle:** die vier Inhaltsmarker in `docs-architektur.mjs:361-364` lesen
ausschließlich `factory/test/suites.mjs`. Ein Split ohne gleichzeitigen Nachtrag
dieser Ankertabelle macht `docs.anchors` rot — nicht still, aber zwingend im
selben Commit. Das ist der Grund, warum diese Datei trotz 983 Zeilen **nicht**
der erste Kandidat ist.

---

## 3. `factory/lib/identities.mjs` — 956 Zeilen (Baseline 961, 5 Zeilen Luft)

Identität, Ton und Bühnen-Prosa plus Persona-Arbeitserlaubnis plus CSV-Spiegel
plus Outjob. Vier Zuständigkeiten in einer Datei.

| Zeilen | Zweck | Einordnung | Zieldatei | Aufrufer | Gate-Wirkung |
|---|---|---|---|---|---|
| 1–20 | Kopf, Importe | (a) | — | 12 Importeure (u. a. `server/routes/agents.mjs:17`, `guild/*`, `orchestrator/init.mjs`, `orchestrator/turn/finish.mjs`) | — |
| 22–28 | `POOL_CAP`, `IDENTITY_KINDS` | (c) Daten | bleibt | lokal | — |
| 30–40 | `CAST_PERSONAS` (Shinon) | (a) Persona-Daten | `identities/personas.mjs` | `server/routes/agents.mjs` (via Fassade), Doku `ARCHITEKTUR.md:292` | Doku nennt `lib/identities.mjs` als Ort — Prosa bleibt wahr, wenn die Fassade re-exportiert |
| 41–53 | CSV-Pfade, `MAX_LINE` | (c) | `identities/csv.mjs` | lokal | — |
| 54–141 | `IDENTITY_LINES` (Prosa je Rolle), `DEFAULT_IDENTITIES` | (c) Daten, 88 Zeilen | `identities/lines-data.mjs` (optional) | `tools/cast-csv.mjs:7` (DEFAULT_IDENTITIES) | Re-Export nötig |
| 142–185 | `STATUS_TEMPLATES`, `STAGE_TEMPLATES` (Ton-Templates) | (c) Daten | `identities/templates.mjs` | lokal (`compose*`) | — |
| 186–249 | Helfer: `toneKey`, `cleanText`, `digest`, `normalized`, `tokenSet`, `similarity`, `csvCell`, `parseCsvLine` | (b) `csvCell`/`parseCsvLine` gehören zur CSV-Schicht | `identities/csv.mjs` | lokal | — |
| 250–282 | `readIdentityCsv`, `writeIdentityCsv` | (b) CSV-IO, fremde Zuständigkeit | `identities/csv.mjs` | `tools/cast-csv.mjs:7` (write), `test/cast-consistency.mjs`, `test/identities.mjs` (read) | Re-Export hält drei Aufrufer |
| 283–306 | `ensureIdentityTables` — Schema-Anlage | (b) Schema, fremde Zuständigkeit (`lib/db/schema.mjs`) | offen — Schema gehört nicht in die Identitätsdomäne | lokal + Fassade | Vorsicht: `ARCHITEKTUR.md:745` nennt `lib/db/schema.mjs` als Quelle; dieses Modul legt Tabellen selbst an. Widerspruch, nicht in diesem Slice aufzulösen |
| 307–351 | `identityRow`, `identitiesList`, `identityFor` — Lesesicht | (a) | bleibt | `guild/snapshot.mjs:7`, `server/routes/agents.mjs:17` | — |
| 352–580 | Persona und Arbeitserlaubnis: `personaError`, `personaRow`, `workPermitRow`, `personasList`, `personaById`, `seedPersonas`, `grantPersonaWorkPermit`, `revokePersonaWorkPermit`, `workPermitFor`, `canPersonaWork`, `assertPersonaCanWork`, `bindPersonaAgent`, `personaLearningScope`, `assertPersonaSkillOwner` | (a) eigene, aber **229 Zeilen** mit eigenem Lebenszyklus (Erlaubnis, Widerruf, Ablauf) | `identities/personas.mjs` | `tools/bootstrap.mjs:33` (personasList), `test/identities.mjs` (canPersonaWork, grant, …), `server/routes/agents.mjs` (Fassade) | Re-Export durch `identities.mjs`; `loc-baseline` 961 bleibt gültig |
| 581–717 | `identityPool`, `upsertIdentity`, `syncCastIdentities`, `seedIdentities`, `ensureIdentity`, `updateIdentity` | (a) | bleibt | `orchestrator/init.mjs:11`, `server/routes/agents.mjs:17`, `tools/bootstrap.mjs:33`, `test/cast-consistency.mjs` | — |
| 718–788 | `composeStatus`, `composeIdle`, `composeStage`, `recordLine`, `recordTurnIdentity` | (a) Prosa-Erzeugung | bleibt | `guild/{lines,pool,snapshot,turn}.mjs`, `orchestrator/turn/finish.mjs:8` | — |
| 789–823 | `compressPool` — deterministische Pool-Kompression | (a) | `identities/pool-compress.mjs` (optional) | `server/routes/agents.mjs:17`, `test/identities.mjs` | — |
| 824–841 | `syncIdentityCsv` — Spiegel schreiben | (b) CSV-IO | `identities/csv.mjs` | `test/cast-consistency.mjs` | — |
| 842–955 | Outjob: `identityOutjobMessages`, `parseIdentityOutjobResponse`, `applyIdentityOutjob`, `runIdentityOutjob` | (a) eigene, ein LLM-Aufruf | `identities/outjob.mjs` | `guild/outjob.mjs:7`, `server/routes/agents.mjs:17` | — |

Herauslösbar: **4 Blöcke** (Personas, CSV, Outjob, Pool-Kompression).
Persona ist mit 229 Zeilen der größte zusammenhängende Block mit eigenem
Vertrag — und der einzige, dessen Test (`test/identities.mjs`) schon getrennt
läuft.

---

## 4. `factory/shared/ereignis-sprache.mjs` — 843 Zeilen (von keinem Gate gemessen)

Ereignis → Satz. Davon sind **660 Zeilen (136–795) eine reine Regeltabelle**
ohne eine einzige Verzweigung über den Tabelleneintrag hinaus.

| Zeilen | Zweck | Einordnung | Zieldatei | Aufrufer | Gate-Wirkung |
|---|---|---|---|---|---|
| 1–13 | Kopf, Zweck, Quellenverweis | (a) | bleibt | — | — |
| 14–36 | `ROLE_NAMES`, `ROLE_ALIAS` | (c) Daten — **zweite Wahrheit** zur Besetzung in `factory/ui/cast.js` | `shared/ereignis-regeln.mjs` oder `cast.js` beziehen | lokal | `test/ereignis-sprache.mjs` vergleicht beide Listen (Zeilen 138–147), der Kommentar `:12-13` nennt genau das. Ein Zusammenlegen würde den Test gegenstandslos machen — Entscheidung nötig, nicht in diesem Slice |
| 37–64 | `roleName`, `actor`, `stageWord`, `text`-Helfer | (a) — `roleName` ist die meistbenutzte Funktion der Datei | bleibt | `forum/scribe.mjs`, `forum/voice.mjs`, `relation/rivalry.mjs`, `tools/defs.mjs`, `shared/domain.mjs:9` | **5 externe Nutzer** — `roleName` muss im Modul bleiben oder über die Fassade erreichbar sein |
| 65–135 | `STAGE_WORDS`, `TOOL_WORDS`, `OUTCOMES`, `STATUS_WORDS` | (c) Daten | `shared/ereignis-regeln.mjs` | lokal | — |
| 136–795 | `RULES` — 660 Zeilen, je eine Regel pro Ereignisfamilie | (c) Daten, eindeutig eigene Datei | `shared/ereignis-regeln.mjs` | lokal (`narrateEventParts:800`) | keins. `test/ereignis-sprache.mjs` liest nur über die Funktionen, nicht über `RULES` |
| 796–843 | `EVENT_FALLBACK`, `narrateEventParts`, `narrateTraceEvent`, `FORBIDDEN`, `eventLanguageFaults` | (a) Kern | bleibt | `shared/domain.mjs:8,9`, `test/ereignis-sprache.mjs`, `docs/audits/ereignis-sprache/messung.mjs:18` | `test/ereignis-sprache.mjs:158` prüft, dass `domain.mjs` den String `from './ereignis-sprache.mjs'` enthält — die Fassade bleibt, der Test bleibt grün |

Herauslösbar: **1 großer Block** (die Regeltabelle plus die vier Worttabellen).
Gewinn: die einzige Datei, in der 660 Zeilen Daten die 40 Zeilen Logik
verdecken. Risiko: sehr klein, weil kein Aufrufer die Tabelle direkt liest und
kein Gate die Datei misst.

---

## 5. `factory/lib/hooks.mjs` — 636 Zeilen (Baseline **636**, null Luft)

Interne Guards vor jedem Modellwerkzeug-Aufruf. Der untere Teil ist kein Guard,
sondern ein Shell-Parser.

| Zeilen | Zweck | Einordnung | Zieldatei | Aufrufer | Gate-Wirkung |
|---|---|---|---|---|---|
| 1–11 | Kopf, Importe | (a) | bleibt | `lib/tools.mjs:13`, `hooks/freebuff-hooks.mjs:9`, `lib/factory-tool.mjs:8`, vier Tests | — |
| 12–43 | Werkzeugmengen `READ_TOOLS`, `WRITE_TOOLS`, `MANAGER_TOOLS`, `TEST_TOOLS`, `FACTORY_TOOLS`, `READ_SESSION_TOOLS`, `ARTIFACT_TOOLS`, `KNOWN_TOOLS`, `PATH_TOOLS` | (c) Daten — die Rechteklassen selbst liegen in `mission/tool-rights.mjs` | `hooks/tools.mjs` (optional) | `READ_TOOLS`/`MANAGER_TOOLS`: nur lokal; `WRITE_TOOLS`: `test/edit-required.mjs:8` | Re-Export für `WRITE_TOOLS` |
| 44–60 | `allow`, `deny`, `inside`, `toolPath` | (a) | bleibt | lokal | — |
| 61–208 | `rightsDb`, `rightsVerdict` — Rechte-Preflight-Entscheidung (148 Zeilen): Mission lesen, `mission_rights` lesen, Prompt-Block parsen, Rangfolge, Pfadbereich | (a) eigene, aber klar abgrenzbar | `hooks/rights.mjs` | lokal (nur `PRE_GUARDS[4]`) | Doku `ARCHITEKTUR.md:674` sagt „Guard `rechte-preflight` (`lib/hooks.mjs`, letzter Pre-Guard)“. Der Guard muss in `hooks.mjs` bleiben, nur die Leseroutine darf wandern |
| 209–319 | `PRE_GUARDS` — `rolle-werkzeug` (211), `pfad-grenze` (230), `schreibfreigabe` (254), `freigabe-scope` (280), `rechte-preflight` (295) | (a) Kern | bleibt | `preToolUse` | — |
| 320–339 | `POST_GUARDS` — `schreibziel-nachpruefung` | (a) Kern | bleibt | `postToolUse` | — |
| 340–383 | `runGuards`, `preToolUse`, `postToolUse` | (a) Fassade der Schicht | bleibt | **8 Stellen** (`lib/tools.mjs`, `hooks/freebuff-hooks.mjs`, 4 Tests) | keins |
| 384–636 | **253 Zeilen Shell-Auflösung**: `OPERATOR_CHARS`, `shellWords`, `shellSegments`, `PUBLISH_SUBCOMMANDS`, `SHELL_NAMES`, `MAX_SHELL_DEPTH`, `programName`, `substitutionsOf`, `verbOfSegment`, `publishVerbOf`, `gitPublishVerb` | (b) fremd: eine Shell-Zerlegung ist keine Guard-Zuständigkeit. Reine Funktionen, kein DB, kein Zustand | `hooks/shell.mjs` | `hooks/freebuff-hooks.mjs:9,75` und `lib/factory-tool.mjs:8,254` (nur `gitPublishVerb`), `test/hooks.mjs:226,242`; `shellWords`/`shellSegments` haben **keinen** externen Aufrufer | `loc-baseline` nennt 636 = Ist-Stand. Nach dem Umzug bleibt `hooks.mjs` bei ~383 Zeilen, fällt unter 400 und der Baseline-Eintrag darf gelöscht werden. Re-Export `gitPublishVerb` hält die drei Aufrufer |

Herauslösbar: **2 Blöcke** (Shell 253 Zeilen, Rechte-Leser 148 Zeilen).
Das ist der einzige Fall, in dem die Zerlegung ein **hartes Gate entspannt**
statt nur Lesbarkeit zu verbessern.

---

## 6. `factory/lib/intake/question-catalog.mjs` — 706 Zeilen (Baseline 713, 7 Zeilen Luft)

Fragenkatalog Stufe 0. Enthält fünf Aufgaben: Intent-Erkennung, Options-Bau,
Validierung, Mutationen und den einen Thinker-Aufruf.

| Zeilen | Zweck | Einordnung | Zieldatei | Aufrufer | Gate-Wirkung |
|---|---|---|---|---|---|
| 1–16 | Kopf, Importe (`classify.mjs`, `prefilter.mjs`) | (a) | bleibt | `intake.mjs:16`, `mission.mjs:23`, `mission/battle.mjs:19`, `intake/catalog-store.mjs:11` | — |
| 17–27 | `CATALOG_VERSION`, `QUESTION_SOURCES`, `QUESTION_STATUS`, `ANSWER_KINDS`, `MAX_QUESTIONS`, `MAX_OPTIONS`, `MAX_THINKER_QUESTIONS` | (c) Daten | bleibt (klein) | `battle.mjs` liest `MAX_*` nicht, nur `voteQuestions` | — |
| 29–33 | `FILE_HINT`, `READ_INTENT`, `EDIT_INTENT`, `RELEASE_INTENT`, `TEST_INTENT` | (b) fremd: Intent-Erkennung liegt schon in `intake/classify.mjs` und `intake/prefilter.mjs` | `intake/intent.mjs` (mit dem Dopplungs-Slice abstimmen) | lokal (`goalOptions`, `permissionOptions`) | keins |
| 35–100 | Helfer `nowIso`, `clone`, `clean`, `normalized`, `digest`, `slug`, `unique`, `optionId`, `normalizeOption(s)`, `makeQuestion` | (c) `nowIso`/`clone`/`clean`/`digest` doppelt zu `battle.mjs:50-66` | `lib/domain/text.mjs` (neu) | lokal | keins |
| 101–201 | `fileHints`, `goalOptions`, `scopeOptions`, `acceptanceOptions`, `permissionOptions`, `constraintOptions`, `priorityOptions` — 100 Zeilen Optionstexte | (c) Daten plus kleiner Ableiter | `intake/catalog-options.mjs` | lokal (`buildQuestionCatalog`) | keins |
| 202–284 | `buildQuestionCatalog` — deterministischer Katalog | (a) Kern | bleibt | `intake.mjs:16` | — |
| 285–410 | `validateOption`, `validateCatalog`, `invalidCatalog`, `assertCatalogApproved` | (a) Vertrag | `intake/catalog-rules.mjs` (optional) | `assertCatalogApproved`: `mission.mjs:23`, `battle.mjs:19` | Re-Export nötig |
| 411–526 | `approveCatalog`, `reopenCatalog`, `editQuestion`, `addQuestion`, `setQuestionStatus`, `answerQuestion` | (a) Zustandsänderungen | bleibt | `catalog-store.mjs:11` | — |
| 527–609 | `thinkerQuestion`, `applyThinkerQuestions`, `buildThinkerMessages` | (a) der eine Modellschritt | `intake/catalog-thinker.mjs` | `applyThinkerQuestions`, `proposeMissingQuestions`: **kein Aufrufer außerhalb** | keins |
| 610–678 | `proposeMissingQuestions` — der einzige Netzpfad, `deps`-injiziert | (a) | `intake/catalog-thinker.mjs` | kein externer Aufrufer (wird über `catalog-store`/Route erwartet — hier prüfen) | — |
| 679–706 | `serializeCatalog`, `parseCatalog`, `voteQuestions` | (a) | bleibt | `session-repo`/`catalog-store` via Fassade | — |

Herauslösbar: **3 Blöcke** (Optionen+Intent, Validierung, Thinker).

---

## Rangfolge: größter Gewinn bei kleinstem Risiko

1. **`hooks.mjs` 384–636 → `lib/hooks/shell.mjs`.** 253 Zeilen reine
   Funktionen ohne DB, ein einziger nach außen benutzter Export
   (`gitPublishVerb`, drei Aufrufer) — und die einzige Datei mit **null Zeilen
   Luft** im `loc-limit`-Baseline. Die Teilung entspannt ein laufendes Gate und
   ist durch Re-Export rückwärtskompatibel. Risiko: klein.
2. **`ereignis-sprache.mjs` 65–795 → `shared/ereignis-regeln.mjs`.** 660 Zeilen
   Regeltabelle, kein Aufrufer liest sie direkt, kein Gate misst die Datei.
   Größter Lesbarkeitsgewinn im Baum. Risiko: klein (Fassade + `roleName` bleibt).
3. **`hooks.mjs` 61–208 → `lib/hooks/rights.mjs`.** 148 Zeilen mit einem
   Aufrufer (`PRE_GUARDS[4]`). Nur sinnvoll **nach** Schritt 1, weil sonst zwei
   Umbauten am selben Guard-Block aufeinandertreffen. Risiko: klein.
4. **`question-catalog.mjs` 101–201 + 29–33 → `intake/catalog-options.mjs`.**
   105 Zeilen Optionstexte und Intent-Regexe; die Regexe sind allerdings schon
   eine zweite Wahrheit zu `classify.mjs`/`prefilter.mjs` — erst dort
   zusammenführen, dann verschieben. Risiko: mittel (Dopplung berührt).
5. **`identities.mjs` 352–580 → `identities/personas.mjs`.** 229 Zeilen mit
   eigenem Lebenszyklus und eigener Suite. Nur 5 Zeilen Baseline-Luft, also
   heute schon fast gesperrt. Risiko: mittel (viele Re-Exporte).
6. **`battle.mjs` 337–706 + 105–302 → `battle-protocol.mjs` /
   `battle-pins.mjs`.** Sechs Exporte ohne externen Aufrufer machen die Teilung
   technisch trivial, aber die Datei hat 21 Zeilen Luft und kein Gate drückt.
   Reiner Ordnungsgewinn, deshalb hinten. Risiko: klein, Nutzen: klein.
7. **`suites.mjs` 14–531 → `test/suites/*.mjs`.** Größter Gewinn für die
   Lesbarkeit der Testkette, aber **vier Inhaltsmarker** in
   `docs-architektur.mjs:361-364` lesen ausschließlich diese Datei. Der Split
   ist nur zusammen mit dem Nachtrag der Ankertabelle richtig und berührt damit
   `test:docs`. Risiko: mittel, Aufwand: mittel.

## Nicht geprüft

- Kein Testlauf in diesem Worktree: `node_modules` fehlt dort. Alle
  Gate-Aussagen sind aus `loc-limit.mjs`, `docs-architektur.mjs` und
  `loc-baseline.json` gelesen, nicht durch einen Lauf bestätigt (E1, nicht E2).
- `proposeMissingQuestions` (610–678) hat keinen Aufrufer im Baum gefunden. Ob
  das ein toter Export ist oder über eine Route dynamisch erreicht wird, ist
  hier offen — das gehört in den Altlasten-Slice.
- Die Persona-Erlaubnis (`assertPersonaCanWork`) wird laut
  `ARCHITEKTUR.md:292` von keiner Zuweisung aufgerufen. Nicht gegengeprüft.
