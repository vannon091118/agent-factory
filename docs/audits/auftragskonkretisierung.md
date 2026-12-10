# Audit: Auftragskonkretisierung und Provider-Pool

> **Historisch, Stand 2026-12-09, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: 2026-12-09. Read-only Analyse. Kein Code geaendert.
Quellen: Code unter `factory/lib`, Live-DB `factory/data/factory.db` (487 Jobs, 4779 Provider-Calls).

## 1. Befund in einem Satz

Jeder Auftrag, der weitergegeben wird, verliert sein Abnahmekriterium an drei Naehten.
Danach prueft jede Ebene einen Auftrag, der keine geschriebene Abnahme hat.
„Nicht konkret genug" ist deshalb kein Modellurteil, sondern der einzig moegliche Befund.

## 2. Die Bruchstellen der Kette

| # | Stelle | Datei:Zeile | Wirkung |
|---|---|---|---|
| 1 | Mission startet mit `acceptance: ''` | `factory/lib/mission.mjs:145` | Kein Definition-of-Done ab dem ersten Schritt. `scope` ist eine Kopie des Ziels (`mission.mjs:140-143`). |
| 2 | Abnahme-Gate kann nie feuern | `factory/lib/job-queue.mjs:174` | Bedingung `String(mission.acceptance \|\| '').trim() && ...` ist bei leerer Abnahme falsch. Der Check ist tot. |
| 3 | Werkzeugschema kennt keine Abnahme | `factory/lib/tools/defs.mjs:6-15` | `JOB_INPUT_SCHEMA` = `role, task, context, replaces_job_id`. Kein `acceptance`, kein `scope`, kein `expected_result`. |
| 4 | Dispatch verwirft Zusatzfelder | `factory/lib/dispatch.mjs:18-38` | `entriesFrom` behaelt nur `role/task/context`. Was das Modell an Abnahme schreibt, landet in Prosa oder wird verworfen. |
| 5 | Prompt verspricht, was das Werkzeug nicht kann | `factory/lib/tools/defs.mjs:324` | „Ziel, Scope, Abnahme noetig" ist Text, keine Pruefung. |
| 6 | Worker-Prompt rendert keine Abnahme | `factory/lib/board-context.mjs:47-50` | Der Prompt besteht aus `task` + `context`. `job.acceptance` wird nie gezeigt, auch wenn gesetzt. |
| 7 | Plan-Kriterien sterben | `factory/lib/mission/stages.mjs:66` | `promptFor()` bekommt den Plan-Schritt nicht. `plan.steps[].expected_result/acceptance` liegen vor (18/18 in DB) und werden nicht weitergereicht. |
| 8 | Contract-Pruefung ist nur Wahrheitswert | `factory/lib/domain/contract.mjs:128-130` | `scope`/`acceptance` muessen nur nicht-leere Strings sein. `acceptance: "ok"` ist gueltig. Das deklarierte `minLength` (`factory/contracts/output.json:104-105`) wird nie gelesen. |

## 3. Warum die Kritik folgenlos bleibt

- `factory/lib/mission/gate.mjs:119` prueft Status, Rolle, Evidenz und nicht-leere `scope`/`acceptance`. `verdict` und `findings` sind kein Gate.
- `factory/lib/orchestrator/manager.mjs:45-56` verwirft `verdict` und `findings` beim Handoff. Der Eltern-Job sieht Prosa, keine strukturierte Kritik.
- `factory/lib/orchestrator/manager.mjs:232-237` zaehlt nur `state`/`exit != 0`. Ein Review mit `verdict: block` und Exit 0 ist fuer den Manager ein Erfolg.
- `factory/lib/self-repair.mjs:224` repariert nur `isFailedJob`. Eine `required_correction` loest keinen Reparaturpfad aus.
- `factory/lib/relation.mjs:402-410` ist der einzige Leser von `findings` und schreibt nur Lernstatistik.

## 4. Lilith / Evil Twin ist nicht verdrahtet

Es gibt Rolle, Prompt, Identitaet, UI-Profil und Beispieljob - aber keinen Pfad, der sie erreicht:

- `factory/lib/domain/hierarchy.mjs:14-20` - `evil-twin` steht in keiner `HIERARCHY`-Liste.
- `factory/lib/dispatch.mjs:43-44` - Dispatch weist jede Delegation an eine unbekannte Rolle ab.
- `factory/lib/hooks.mjs:15,64-65` - Dispatch-Werkzeuge haengen an `MANAGER_ROLES`; `evil-twin` ist keine Managerrolle.
- `factory/lib/mission/stages.mjs:44-52` - `STAGE_ROLES['plan-review']` = `red-team`, `static-analyst`.
- `factory/contracts/output.json:14-17` - `rolesWithFindings` = `red-team`, `crosscheck`. `evil-twin` kann strukturell kein Urteil abgeben.
- `factory/lib/mission/advance.mjs:98,276` - der Plan wird uebernommen, bevor `plan-review` laeuft.
- Live-DB: **0 Jobs mit Rolle `evil-twin`**. 13 Jobs nennen den Namen nur im Text.

Ein Falsifizierungs-Gate muesste in `advance.mjs` zwischen Gate und `nextStage` sitzen und `verdict`/`findings` lesen.

## 5. Messung (Live-DB)

- Jobs gesamt: **487**.
- Ergebnis-Text mit Vagheits-Markern (`konkret|vage|unklar|praezis|mehrdeutig|nachfrag|clarif|spezifizier`): **100 (20,5%)**. Davon 0 in `contract_error` oder `error` - **keine Pruefung lehnt je wegen Unschaerfe ab**.
- Nur **4 Jobs (0,8%)** kritisieren tatsaechlich den erhaltenen Auftrag.
- `acceptance` in `jobs`: **0 von 487** gefuellt. `mission.acceptance`: **0 von 19**.
- Aufgabenlaenge ist nicht das Problem: nur **17 von 487 (3,5%)** unter 200 Zeichen.
- Review-Jobs (268): 254 mit Contract, 152 mit `scope`, 152 mit `acceptance`, **0 mit Datei-/Pfadangabe**.
- **300 von 487 (61,6%)** Ergebnisse nennen offene oder unbelegte Punkte.
- Endzustaende: 262 `complete`, 80 `complete_with_errors`, 121 `blocked`, 19 `failed` - **45% enden nicht sauber**.
- `contract_error` 58-mal, davon **38-mal** „N Kind-Job(s) nicht erfolgreich" (team-lead 15, department-manager 14, orchestrator 9).
- Verteilung der Vagheits-Texte nach Rolle: code-researcher 24, team-lead 12, department-manager 11, code-searcher 11, static-analyst 10, orchestrator 7, thinker 7, crosscheck 6, atomizer 4, red-team 4.

## 6. Provider-Pool

Cross-Provider-Verteilung **laeuft**: agnes 54,1%, nvidia 43,0%, openrouter 1,9%, ollama 1,0%.

Was fehlt, ist ein einstellbarer Pool:

- Der Pool ist kein Objekt. Er ist die Summe der Katalogzeilen `(provider_id, model, pool=1)` in der DB. Gelesen wird er implizit in `factory/lib/model-router.mjs:71-76` (`providers().filter(routableProvider)`).
- Gepflegt wird er pro Provider: `factory/lib/providers.mjs` (`applyCatalog`, `isRoutableModel`) kennt nur Zeilen, nie eine provideruebergreifende Liste.
- Die Strategie `spread|pinned` ist **nur lesbar** (`model-router.mjs:60`, `config-view.mjs:56`). Es gibt keinen Schreiber: `writeEnvValue` wird nur fuer `FACTORY_PROVIDER`, `FACTORY_MODEL`, `FACTORY_BASE_URL` und Keys aufgerufen (`factory/lib/provider-settings.mjs:64-69`).
- `factory/lib/router.mjs:305` meldet `process.env.FACTORY_ROUTE_STRATEGY || 'spread'` und ignoriert `config.routeStrategy`. Steht in `config.json` `pinned`, zeigt die UI trotzdem `spread`.
- Ein Agent pinnt sich beim ersten Job auf ein Modell: `factory/lib/orchestrator.mjs:466-470` schreibt `agents.model`/`agents.provider`. Danach ist die Verteilung fuer diesen Agenten fest, der Pool wird nicht pro Job neu bewertet.

## 7. Phase 1 — Umsetzung (2026-12-09)

Was jetzt anders ist:

- `factory/lib/router.mjs`: 401/403 setzt `authRejected` statt eines 1500-ms-Cooldowns. `pickKey` ueberspringt den Key. Sind alle Keys abgelehnt, kommt `key_rejected` (Exit 91) statt `keys_busy` (Exit 3). `providerCapacity` zaehlt einen abgelehnten Key nicht als freien Slot. Zurueck geht es nur ueber `reloadKeys()`.
- `factory/lib/routing/keystore.mjs`: `authRejected` liegt im persistierten Key-Zustand. Alte Zeilen ohne das Feld werden normalisiert, nicht als Sperre gelesen.
- `factory/lib/llm.mjs`: der Providertext des 401 geht in den Key-Zustand. `pickKey` kann ihn beim naechsten Mal nennen.
- `factory/lib/model-router.mjs`: `poolView()` zeigt den Pool ueber alle Provider.
- `factory/lib/provider-settings.mjs`: `setRouteStrategy()` schreibt `FACTORY_ROUTE_STRATEGY`, erlaubt nur `spread|pinned`.
- `factory/server/routes/system.mjs`: `POST /api/config/strategy`, `GET /api/pool`.
- `factory/lib/router.mjs` `routingMeta`: die Anzeige liest `config.routeStrategy`. Vorher las sie nur die Env und meldete `spread`, waehrend `pinned` lief.
- `factory/tools/latency-audit.mjs`: read-only Messwerkzeug, Aufruf `npm run audit:latency`.

### Messwerte (`latency-audit`, 09.12.2026)

- 4.874 Calls: p50 4.296 ms, p90 24.050 ms, max 118.583 ms, 620 Calls ueber 20 s.
- 448 Rotationen von 5.421 Picks (8,3 %), davon 415 x HTTP 401.
- 9,3 Picks je Job, 582 Jobs, 153 Jobs mit 11+ Picks.
- Vagheit 101/487 (20,7 %), davon 0 in `contract_error` oder `error`.
- `acceptance` 0/487 Jobs, 0/146 Manager, 0/448 Kinder, 0/19 Missions.

### Abnahme Phase 1

- `test:key-pool` gruen, `test:cooldown` gruen mit 4 neuen `auth.*`-Pruefungen, `test:models` gruen mit 9 neuen `pool.*`-Pruefungen.
- `test:auth` 17/18. `auth.denied_writes_not_persisted` ist auf HEAD dokumentiert rot (`docs/audits/relation/02-polish-haertung.md:57`).
- `test:exhausted` lokal rot, aber nicht durch diese Aenderung: `factory/.env` liefert einen Agnes-Key (`AGNES_API_KEY_2`), den der Test nicht leert. Der Trace zeigt `routing.pick`, `routing.done` und `tool.call` in einem Lauf, der „kein Schluessel" pruefen soll. Die Aenderung erzeugt keinen Key.

## 8. Phase 2 — Abnahme durch die Kette (2026-12-09)

- `JOB_INPUT_SCHEMA` kennt `acceptance` und verlangt es. `entriesFrom` reicht es durch. Ein Dispatch ohne Abnahme wird mit klarem Text abgewiesen (`dispatch.mjs`).
- `job-queue.mjs` verlangt eine Abnahme fuer delegierende Managerjobs. Die Kopplung an `mission.acceptance` ist weg; der Check kann jetzt feuern.
- Ein gekuerzter Auftrag nennt die Kuerzung statt still zu schneiden.
- `board-context.mjs` rendert `ABNAHME:`. `stages.mjs` und `schedule.mjs` geben den Plan-Schritt weiter (`PLAN-SCHRITT`, `ZWECK`, `ERWARTETES ERGEBNIS`, `ABNAHME`). Der Schritt gewinnt, die Mission ist der Fallback.
- `contract.mjs` liest `minLength` aus `contracts/output.json`. `acceptance: "ok"` faellt durch.
- `gate.mjs` liest `verdict` und `findings`. `manager.mjs` (Handoff v2) gibt beides strukturiert weiter und zaehlt `block` als Kindfehler. `self-repair.mjs` startet Reparaturen aus `required_correction`.

Ergebnis der Tests: `test:job-input`, `test:delegation` (im Gate), `test:gate`, `test:contract-schema`, `test:progression`, `test:missions` gruen. `test:contract-advance` lokal rot, weil es einen Live-Provider braucht (`fetch failed`).

## 9. Phase 3 — Lilith und Vergleichsartefakt (2026-12-09)

- `hierarchy.mjs`: `evil-twin` ist Kind von `department-manager` und `team-lead` und hat eine eigene Ebene mit drei Lesekindern. Erst dadurch steht die Rolle in `MANAGER_ROLES` und bekommt das Dispatch-Werkzeug.
- `stages.mjs`: `plan-review` heisst jetzt Falsifizierung und laeuft mit `evil-twin`, `red-team` und `static-analyst`.
- `contracts/output.json`: `evil-twin` steht in `rolesWithFindings`. Erst damit kann die Rolle ein Urteil abgeben.
- `hooks.mjs`: `write_comparison_artifact` ist im Guard bekannt.
- `advance.mjs`: der Plan wird erst nach `plan-review` uebernommen. Ein `block` schreibt `mission.falsification_block`, setzt `replan_pending` und schickt die offenen Punkte ueber die bestehende Stufenhistorie zurueck. Zwei Runden, dann stoppt die Mission.
- Schalter: `planFalsification` in `factory/config.json`. `false` schaltet die Replan-Schleife ab. Ein `block` bleibt trotzdem ein Befund — die Luege waere, ihn zu ignorieren.
- `mission/artifact.mjs`: temporaeres Vergleichsartefakt unter `factory/workspaces/tmp/artifacts/<jobId>/<slug>.md`, Werkzeug `write_comparison_artifact` nur fuer `red-team`, `crosscheck`, `evil-twin`. Der Baum ist in `.gitignore`.

### Zurueckgestellt: Tempo

Der Plan nannte Speed-Gewicht, Latenz bei der Key-Wahl und Streaming. Nicht gebaut, mit Grund:

- Die Latenz steht in der Key-Wahl schon als zweites Sortierkriterium (`candidates.sort`).
- Ein hoeheres Speed-Gewicht und ein Modell-Deckel aendern die Rangfolge fuer alle Rollen. Ohne 30-Job-Messung waere das geraten. Messbasis liegt mit `npm run audit:latency` bereit.
- Streaming aendert den Provider-Vertrag in `llm/request.mjs` und die Antwortauswertung in `llm.mjs`. Das ist ein eigener Auftrag, kein Beifang.

## 10. Kleinste Reparatur, in dieser Reihenfolge

1. `acceptance` in `JOB_INPUT_SCHEMA` aufnehmen (`tools/defs.mjs:6-15`) und in `entriesFrom` durchreichen (`dispatch.mjs:18-38`).
2. `acceptance` im Worker-Prompt rendern (`board-context.mjs:47-50`).
3. Den toten Check in `job-queue.mjs:174` scharf stellen: Abnahme fuer delegierende Rollen einfordern, nicht an `mission.acceptance` koppeln.
4. `minLength` aus `contracts/output.json` in `contract.mjs` durchsetzen.
5. `verdict`/`findings` in den Handoff (`manager.mjs:45-56`) und in `childFailureReason` (`manager.mjs:232-237`) aufnehmen.
6. Lilith verdrahten: `HIERARCHY` + `STAGE_ROLES['plan-review']` + `rolesWithFindings`, Gate in `advance.mjs` vor der Plan-Abnahme.
7. Pool-Schalter schreibbar machen und `router.mjs:305` auf `config.routeStrategy` umstellen.
