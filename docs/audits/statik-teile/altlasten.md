# Altlasten-Inventur — Stand `dae5a0d`

Messquelle: `origin/main` = `dae5a0d` (2026-12-12), detached Worktree `.worktrees/statik`.
Zählweise: Definitionen aus Produktivcode (`factory/lib`, `factory/server`, `factory/shared`,
`factory/tools`, `factory/ui*`), Nutzung im ganzen Baum inklusive `factory/test/**` und `docs/**`.
Kein Befund ohne Fundstelle. Wo die Prüfung nicht ausreicht, steht `UNVERIFIED` und nicht „tot“.

## Zählung

| Klasse | Anzahl belegter Befunde |
|---|---:|
| toter Export | 13 (10 bestätigt, 3 `UNVERIFIED`) |
| toter Code | 2 Sammelbefunde (221 + 124 Exporte) |
| doppelte Konstante | 5 |
| Kommentar (beschreibt altes Verhalten) | 2 |
| TODO / FIXME / XXX / HACK | 0 |
| Behelfsdatei | 3 |
| **Summe Zeilen** | **25** |

`TODO`, `FIXME`, `XXX`, `HACK`, `@deprecated` kommen im Produktivcode **nicht** vor
(`grep -rnE '\b(TODO|FIXME|XXX|HACK)\b|@deprecated' --include='*.mjs' factory` → 0 Treffer).
Die 60 Treffer auf `legacy` sind kein Rest: das ist das Legacy-Team
(`factory/lib/agent-repo.mjs:40`, `factory/identities.csv`). Sie werden hier nicht als Altlast geführt.

## Befunde

| Nr | Klasse | Ort (Datei:Zeile) | seit Commit | erreichbar? | Beweis | Aufwand | Risiko |
|---:|---|---|---|---|---|---|---|
| 1 | toter Export | `factory/lib/intake/question-catalog.mjs:447` `editQuestion` | `d9d275f` 2026-12-09 (WIP: P5–P8 sichern) | nein | Kein Treffer für den Namen außerhalb der Datei — auch nicht in `factory/test/**`, `docs/**`. Importeure der Datei holen nur `buildQuestionCatalog`, `validateCatalog`, `voteQuestions`, `assertCatalogApproved` (`factory/lib/intake.mjs:16`, `factory/lib/mission/battle.mjs:19`, `factory/lib/intake/catalog-store.mjs:11`) | klein | niedrig |
| 2 | toter Export | `factory/lib/intake/question-catalog.mjs:471` `addQuestion` | `d9d275f` 2026-12-09 | nein | wie Nr. 1; die Funktion ist 35 Zeilen reine Domänenlogik ohne Aufrufer | klein | niedrig |
| 3 | toter Export | `factory/lib/intake/question-catalog.mjs:497` `setQuestionStatus` | `d9d275f` 2026-12-09 | nein | wie Nr. 1 | klein | niedrig |
| 4 | toter Export | `factory/lib/intake/question-catalog.mjs:648` `proposeMissingQuestions` | `d9d275f` 2026-12-09 | nein | wie Nr. 1 | klein | niedrig |
| 5 | toter Export | `factory/lib/intake/question-catalog.mjs:679` `serializeCatalog` | `d9d275f` 2026-12-09 | nein | wie Nr. 1 | klein | niedrig |
| 6 | toter Export | `factory/shared/domain.mjs:109` `narrateXpEvent` | `895d157` 2026-12-10 („Cleanup: shared/narrative.mjs entfernt (null Importeure)“) | nein | Null Treffer im ganzen Baum. Der Commit-Body von `895d157` behauptet: „Die Funktionen liegen weiter in `shared/domain.mjs` und werden von dort gelesen.“ Genau das stimmt für fünf der neun `narrate*`-Funktionen nicht | klein | niedrig |
| 7 | toter Export | `factory/shared/domain.mjs:177` `narrateJobSuccessReason` | `895d157` 2026-12-10 | nein | wie Nr. 6 | klein | niedrig |
| 8 | toter Export | `factory/shared/domain.mjs:196` `narrateSkillImpulse` | `895d157` 2026-12-10 | nein | wie Nr. 6 | klein | niedrig |
| 9 | toter Export | `factory/shared/domain.mjs:314` `narrateAgentStateWord` | `895d157` 2026-12-10 | nein | wie Nr. 6 | klein | niedrig |
| 10 | toter Export | `factory/shared/domain.mjs:327` `narrateHandoffBanner` | `895d157` 2026-12-10 | nein | wie Nr. 6 | klein | niedrig |
| 11 | toter Export | `factory/test/gaps-mutation.mjs:643` `readReport`, `:650` `staleFiles` | nicht einzeln geprüft | nein | Kein Treffer für beide Namen außerhalb der Datei. Betrifft nur Testcode: kein Produktivrisiko, aber zwei Funktionen, die niemand aufruft | klein | niedrig |
| 12 | toter Export | `factory/test/browser.mjs:349` `closeAll` | nicht einzeln geprüft | nein | Kein Treffer außerhalb der Datei | klein | niedrig |
| 13 | toter Export | `factory/ui/job-report.js:198` `REPORT_VOICES`; `factory/ui/l4-performance.js:209` `renderPerformanceMarkup`; `factory/ui/phases.js:13` `PHASE_KEYS`, `:15` `PHASE_LABELS`, `:32` `jobPhases`; `factory/ui/cast.js:359` `castEntry`; `factory/web/ui/assets.js:79` `cutForPool` | nicht einzeln geprüft | `UNVERIFIED` | Namenssuche findet keine Nutzung. Aber: `factory/ui/**` wird als statisches Modul über den Vite-Alias `/ui/(.+)` geladen (`vite.config.js`, `resolve.alias`) und kann global oder per `<script>` greifen. Vor dem Löschen muss der Browserpfad geprüft werden. `factory/ui/core.js:2` `$` ist ein Fehltreffer der Suche (`\b` greift bei `$` nicht) | mittel | mittel |
| 14 | toter Code (unnoetiger Export) | 221 Exporte werden nur in der eigenen Datei benutzt. Beispiele: `factory/lib/identities.mjs:283` `ensureIdentityTables` (14× intern), `factory/lib/env.mjs:11` `ENV_FILE` (9×), `factory/lib/github/api.mjs:19` `githubRequest` (5×), `factory/lib/hooks.mjs:17` `MANAGER_TOOLS` / `:22` `TEST_TOOLS` / `:25` `FACTORY_TOOLS` (je 2×) | gemischt, seit `d9d275f` ff. | ja (intern) | Eigene Zählung über 1583 Exporte: 242 ohne externe Nutzung, davon 221 mit Nutzung in der eigenen Datei. Jeder `export` behauptet eine öffentliche Fläche, die es nicht gibt | mittel | niedrig |
| 15 | toter Code (Testnaht) | 124 Exporte werden **ausschließlich** von `factory/test/**` benutzt, z. B. `factory/lib/analytics/context-gamma.mjs:41` `rhoMaxForProvider`, `factory/lib/context-recovery.mjs:33` `resetContextRecovery`, `factory/lib/domain/project-contract.mjs:73` `validateJsonSchema` | gemischt | ja (nur Test) | Eigene Zählung. Das ist eine bewusste Testnaht, keine Altlast im engeren Sinn — aber 124 Exporte bedeuten, dass ein Drittel der getesteten Oberfläche keinen Produktivaufrufer hat. Als Vertragsfrage führen, nicht als Löschliste | mittel | niedrig |
| 16 | doppelte Konstante | `factory/lib/domain/hierarchy.mjs:77` `TERMINAL_STATES` (6 Zustände, `Set`) · `factory/lib/job-ledger.mjs:31` `TERMINAL_STATES` (7 Zustände, mit `invalid_contract`) · `factory/lib/release/common.mjs:14` `TERMINAL` (5 Zustände, ohne `cancelled` und `invalid_contract`) · `factory/lib/domain/transitions.mjs:12` und `:18` (Arrays derselben Menge) | `a1a61ac` 2026-12-06 (job-ledger), `5755616` 2026-12-06 (release/common) | ja, alle vier | Vier Namen für „entschieden“, drei verschiedene Mengen. Folge belegbar: `factory/lib/release-service.mjs:173` behandelt mit `!TERMINAL.has(job.state)` ein `cancelled`- und ein `invalid_contract`-Job als **aktiv**, während `factory/lib/routing/metrics.mjs:52` dieselben Jobs über `TERMINAL_STATES` aus `job-ledger` mitzählt. Ein abgebrochener Job ist damit für das Release offen und für die Quote entschieden | klein | **hoch** (Zahlenwiderspruch zwischen Release und Report) |
| 17 | doppelte Konstante | `factory/lib/weighting.mjs:73` `clamp01` · `factory/lib/routing-policy.mjs:117` `clamp01` · lokale Kopien in `factory/lib/analytics/context-gamma.mjs:37`, `factory/lib/analytics/gamma-calibration.mjs:28`, `factory/lib/analytics/risk.mjs:49` | `6947793` 2026-12-10 (Analytics-Kopien) | ja, alle fünf | Die zwei exportierten Fassungen sind zeichengleich. Die drei lokalen nutzen `Number(value) \|\| 0` statt `Number.isFinite`. Unterschied nur bei `Infinity`: exportiert → 0, lokal → 1. Aufrufer hängen an verschiedenen Fassungen: `factory/lib/job-ledger.mjs:6` an `routing-policy`, `factory/lib/metrics.mjs:4` und `factory/lib/scoring/ledger.mjs:10` an `weighting` | klein | niedrig |
| 18 | doppelte Konstante | `factory/lib/session/model.mjs:7` `DEFAULT_BUDGET = 64000` · `factory/lib/compression/levels.mjs:11` `DEFAULT_SESSION_BUDGET = 64000` · `factory/config.json:15` `sessionBudgetBytes: 64000` | `d61e332` 2026-12-12 (levels.mjs) | ja, alle drei | Derselbe Wert, drei Besitzer, zwei Namen. Ändert jemand `DEFAULT_BUDGET`, rechnet die Kompression weiter mit 64000 (`factory/lib/compression/store.mjs:48`). Die Obergrenze `256000` steht zusätzlich nur in `factory/lib/session/model.mjs:38` | klein | mittel |
| 19 | doppelte Konstante | Exit `95` fest verdrahtet in `factory/lib/job-ledger.mjs:51`, `factory/lib/metrics.mjs:20`, `factory/lib/skill-quality.mjs:145` und `:156`, `factory/lib/skill-telemetry.mjs:119`, `factory/lib/orchestrator/turn/finish.mjs:157` — Besitzer ist `factory/lib/job-exit.mjs:37` `contractInvalid: 95` | gemischt, `a1a61ac` ff. | ja, alle | `JOB_EXIT` existiert genau dafür („Die eine Wahrheit ueber Job-Exit-Codes“, `factory/lib/job-exit.mjs:1`), wird an diesen sechs Stellen aber nicht gelesen. Die andere Hälfte des Baums liest `JOB_EXIT` korrekt (`factory/lib/orchestrator/queue-guard.mjs:38`, `factory/lib/orchestrator/recovery.mjs:98`). Zwei Wege für dieselbe Zahl | klein | mittel |
| 20 | doppelte Konstante | `factory/config.json:21` `missionStageStallMs: 1200000` · `factory/lib/mission/report.mjs:167` `config.missionStageStallMs \|\| 20 * 60 * 1000` · Untergrenze `60000` daselbst | nicht einzeln geprüft | ja | Derselbe Standard an zwei Orten, plus eine dritte Zahl (Untergrenze), die in keiner Konfiguration steht. Fällt der Schlüssel aus `config.json`, ändert sich nichts — bis jemand nur eine der beiden Stellen anpasst | klein | niedrig |
| 21 | Kommentar | `factory/lib/job-exit.mjs:13-16` verweist für 95 auf `job-ledger.mjs:30` und `orchestrator.mjs` | `d9d275f` ff. | ja | `job-ledger.mjs:30` ist leer; die Prüfung steht in `:31` (`TERMINAL_STATES`) und `:51` (`exit === 95`). `factory/lib/orchestrator.mjs` schreibt **keinen** Exit (`grep -n 'exit' factory/lib/orchestrator.mjs` → 0 Treffer). Der echte Schreiber ist `factory/lib/orchestrator/turn/finish.mjs:157` und `factory/lib/orchestrator/turn/meeting.mjs:99`. Der Kommentar beschreibt einen Stand, den es nicht mehr gibt | klein | niedrig |
| 22 | Kommentar | 24 Fundstellen `// Bestand: …` in `factory/lib/**` (z. B. `factory/lib/atomizer/semantic.mjs:34`, `factory/lib/board-context.mjs:106`, `factory/lib/mission/gate.mjs:37`) | gemischt | ja | Jede Zeile behauptet einen konkreten Fehlerpfad („faellt auf die leere Liste“, „der naechste Kandidat zaehlt“). Stichprobe hält: `semantic.mjs:34` steht im `catch` vor dem nächsten Kandidaten, `board-context.mjs:106` fängt `JSON.parse`. Kein Fehler belegt, aber 24 ungeprüfte Behauptungen im Code sind eine Pflegelast | mittel | niedrig |
| 23 | Behelfsdatei | `docs/audits/testkette/experimente/kill-tree-probe.mjs`, `docs/audits/testkette/experimente/run-group.mjs`, `docs/audits/testkette/timing-harness.mjs` | nicht einzeln geprüft | ja (aufrufbar), aber niemand ruft | Keine der drei Dateien steht in `package.json`, keine wird in einer `.md` genannt. `experimente/gate-probe.mjs` dagegen ist Teil von `npm test` und damit legitim | klein | niedrig |
| 24 | Behelfsdatei | 9 × `docs/audits/testkette/experimente/result-*.json` (`result-daemon-parallel-p1.json` usw.) | nicht einzeln geprüft | `UNVERIFIED` | Messartefakte ohne Aufrufer im Baum. Ob ein Audit-Dokument sie zitiert, wurde nicht für jede Datei geprüft — deshalb kein Löschvorschlag | klein | mittel |
| 25 | Behelfsdatei | 65 Dateien unter `docs/evidence/**`, davon 60 `.log` mit 12 118 Zeilen; `docs/DOKU.md` nennt `docs/evidence` **nicht** | gemischt | ja | `grep -n 'evidence' docs/DOKU.md` → 0 Treffer. Die Landkarte beansprucht den Ordner nicht, also hat der Beleg keinen Besitzer und keine Änderungsregel. Als Doku-Lücke führen, nicht als Löschkandidat — das sind Belege, und Belege werden nicht gelöscht | mittel | niedrig |

## Was ausdrücklich **nicht** Altlast ist

- `legacy-shinon`, `team: 'legacy'`, `legacy_system`: das ist das Legacy-Team als Feature
  (`factory/lib/agent-repo.mjs:40`, `factory/lib/job-queue.mjs:34`, `factory/lib/identities.mjs:103`).
- Re-Exporte in `factory/lib/router.mjs:15-17`: bewusst, sie halten die öffentliche Fläche stabil.
- Barrel-Dateien und `factory/shared/domain.mjs:9` (`export { … } from './ereignis-sprache.mjs'`): bewusst.
- Die 124 Exporte mit ausschließlich Testnutzung: bewusste Testnaht, siehe Nr. 15.

## Löschkandidaten nach Sicherheit (nicht nach Größe)

1. `factory/shared/domain.mjs:109/177/196/314/327` — fünf tote `narrate*`-Funktionen.
   Null Aufrufer im ganzen Baum. Der eigene Cleanup-Commit `895d157` hat sie übersehen und
   behauptet im Body, sie würden gelesen. **Sicherster Kandidat.**
2. `factory/lib/intake/question-catalog.mjs:447/471/497/648/679` — fünf tote Katalogfunktionen,
   zusammen rund 150 Zeilen. Null Aufrufer, auch in Tests. Die Datei ist mit 706 Zeilen ohnehin
   ein Sammelbecken; hier lässt sich ohne Verhaltensänderung schneiden.
3. `factory/test/gaps-mutation.mjs:643/650` und `factory/test/browser.mjs:349` — drei tote
   Testfunktionen. Kein Produktivrisiko, aber sie täuschen Abdeckung vor.

Nicht als Erstes anfassen: Nr. 13 (UI, `UNVERIFIED`) und Nr. 16 (`TERMINAL_STATES`).
Nr. 16 ist der einzige Befund mit belegter Verhaltensfolge und braucht zuerst eine Entscheidung,
welche Menge gilt — nicht ein Zusammenlegen.
