# Offenstands-Prüfung 08.12.2026 — was wirklich offen ist

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Read-only. Kein Quellcode geändert, kein Commit, kein Push, kein Provider-Aufruf.
Grundlage: `main` = `e142d54` (Squash von PR #69), Arbeitsbaum clean. Sechs
unabhängige Sub-Agenten haben je einen Slice gegen den Baum geprüft; die
GitHub-Lage und die beiden roten Suiten wurden im Hauptlauf selbst nachgeprüft.

Quellenkürzel: **H** = im Hauptlauf selbst ausgeführt/gesehen, **S1–S6** =
Sub-Agent-Befund mit `path:line`-Beleg.

## 0. User Aufgabe

Systematisch prüfen, **was alles offen ist** — nicht, was `todo.md` behauptet.
Sechs Slices: (1) Router/Pools/Scores/RPM, (2) Release/Lock/Freigaben,
(3) Patch-Engine/Runner/Testmechanik, (4) Skills/Kontext/Vektoren/Projektion,
(5) UI/Browser/Pointerpfad, (6) Doku/WIP/CI. Jeder Slice musste je Befund
`OPEN / DONE / PARTIAL / DOC-WRONG` mit Beleg und Abnahmebeweis liefern.

## 1. Ergebnis der letzten Audits (und was davon offen blieb)

| Audit | Gesamt | Offene Aufträge, die heute noch wirken |
|---|---|---|
| `docs/audits/routing/S1.md` | 7.90 | S3 benannte Pools: **0 % umgesetzt** (kein Schema, keine Route, kein Test) |
| `docs/audits/routing/S2.md` | 8.51 | Keyless-Health fehlt; keyloser Provider zählt einen synthetischen Leer-Key als Slot (`providers.mjs:247`), kein Test |
| `docs/audits/routing/S4.md` | 8.64 | Score-Rebuild beim Start fehlt; Recovery schreibt keinen Score |
| `docs/audits/routing/up-down.md` | 8.54 | RPM-Welle: Doku behauptet erledigt, Code belegt nur den 2-Job-Fall |
| `docs/audits/pr/60-review.md` | 3.00 | B4 erledigt, B7 mit Schlupf, **B5 `safeEnv` offen**, B3 anders erledigt |
| `docs/audits/skills/01-…` | 5.70 | **A1, A2, A5, A6, A7 offen**; A3/A4 teilweise |
| `docs/audits/weights/02-context.md` | 5.40 | Teilstück-Kürzung, HTTP-Readback, Rang-Erklärung fehlen |
| `docs/audits/weights/05-vectors.md` | 8.30 | Vorschlag vollständig, **nichts davon gebaut** |
| `docs/audits/weights/04-typography-ui.md` | 8.55 | A5 (`.pool-weightbar`) und A6 (`/api/model-scores` im UI) offen |
| `docs/audits/testkette/*` | GO damals | Runner-/Doku-Auflagen neu gerissen (Registry-Floor, SUMMARY, Deep rot) |
| #69-Commit-Audit | 7.65 | vier Doku-Aussagen behoben; Kopfzeile danach erneut veraltet |

Der rote Faden: **die Audits sind nicht das Problem, ihre Abarbeitung ist es.**
Von 15 prüfbaren P0/P1-Aufträgen der letzten drei Audits sind zwei erledigt.

## 2. Externe Lage (GitHub, H)

| Punkt | Stand |
|---|---|
| Offene Pull Requests | **0** |
| Offene Issues | **0** |
| Branches | nur `main` (`e142d54`) |
| Workflow-Läufe | **163** insgesamt |
| Letzter Lauf auf `main` (`e142d54`) | **`startup_failure`** (Event `push`, 06:58Z) |
| Letzter Lauf auf dem PR-Branch | **`startup_failure`** (Event `pull_request`, 06:58Z) |
| `docs/audits/testkette/ci-blocker.md` | behauptet 91 Läufe / 0 Erfolg — Stand 07.12., inzwischen 163 |

`startup_failure` heißt: GitHub kann den Workflow nicht einmal starten. Das ist
kein roter Test, das ist ein Workflow, der nie anfängt. Solange das so bleibt,
ist jede CI-Aussage im Repo Prosa. `ci-blocker.md` ist als Befund richtig, als
Stand veraltet.

## 3. Bestätigt erledigt (waren in `todo.md` offen oder falsch geführt)

| Punkt | Beleg |
|---|---|
| `model_scores` zählt terminale **Job-Ergebnisse**, nicht Provider-Versuche | `recordJobOutcome` in `orchestrator.mjs:1041`, `:1340`, `orchestrator/api.mjs:184`; `recordModelOutcome` nur in Tests (**H**: grep) |
| `prepareMissionRelease` blockiert **nicht** unter `missionLock` | Release-Intents laufen nach Lock-Freigabe (`mission/advance.mjs:37-53`); Snapshot vor dem Lock (`release-service.mjs:98-103`); Git asynchron (`release/git.mjs:2,16`) (**H**) |
| RPM-Wartezeit kommt aus dem 60-s-Fenster, nicht aus 5 s | `rpm-window` 12/12 Exit 0 (**H** via S1); `keyWaitCapMs` Default 60000 |
| Release-Lock/Event-Loop | `release-lock` 10/10, Health < 500 ms bei ~2 s Snapshot (S2) |
| WIP-Block (Handoff, Capability-Resolver, Projekt-Contracts, parallele Reads, `stage.timing`, UI-Event-Klassen, 20+20-Benchmark) | sieben Checkboxen halten der Code-/Artefaktprüfung stand (S6); Benchmark-CIs deckungsgleich mit `stats.mjs` |
| Modulzahlen 124 / 45 / 8 / 57 Anker | `npm run test:docs` Exit 0 (S6, H) |
| Kein Merge-Rest, clean state | nur `main`, 0 PRs, lokaler Baum clean (**H**) |

## 4. Bestätigt offen

### P0 — blockiert jede Abnahme

| # | Befund | Status | Beleg | Abnahme |
|---|---|---|---|---|
| O1 | **Tiefen-Gate auf `main` rot**: `prompt-plan` scheitert an `BASELINE_SHA256` | OPEN | **H**: `node factory/test/prompt-plan.mjs` → Exit 1, `FAIL prompt.baseline_sha256 edcb2b…`, 10 PASS / 1 FAIL | Baseline neu messen; Testkonstante **und** `docs/ARCHITEKTUR.md:262` auf denselben Wert; Doku-Check prüft alle drei Stellen |
| O2 | **`ui-errors` rot**: transliterierte Umlaute | OPEN | **H**: Exit 1, 6/7; Treffer in `factory/ui/store.js` („Loeschen fehlgeschlagen“, „endgueltig loesc…“, „geloescht“, „gueltig“) und `factory/ui/config.js` | Copy auf Umlaute; 7/7; `test:deep` ohne `expectedMisses` |
| O3 | **`responsive`-Sollwert unmöglich**: 15 Checks gegen `EXPECTED.responsive = 13` | OPEN | **H**: `grep -c "ok("` = 15; `suites.mjs:19` = 13 | Sollwert = echte Zahl; auf Chromium-Host 15/15 |
| O4 | **Registry-Floor zu niedrig**: `deep: 85`, Ist 86 | OPEN | **H**: `REGISTRY_MIN` `suites.mjs:138`; `selectSuites({deep:true})` = **86** | Floor = Ist; `gate-probe` prüft Gleichheit; eine entfernte Suite wird rot |
| O5 | **CI startet nicht** | OPEN | **H**: GitHub-API, `startup_failure` auf `main` und PR | Workflow reparieren; Lauf auf `main` mit `conclusion: success`; `ci-blocker.md` mit Datum/Stand |
| O6 | **Patch-Crash/Parallelität nicht belegt** — und zwei Löcher größer als dokumentiert | OPEN | S3: `journal.json` nicht atomar (`apply.mjs:84,111,114,130`); `rollbackJournal` ohne Lock und ohne Ist-Hash-Prüfung (`journal.mjs:112-135`); kein Prozess-Test, nur In-Process (`patches.mjs:249-265`); Temp-Reste nach Kill (`text.mjs:50-58`) | SIGKILL-Harness mit Vor-Hash-Assertion; Journal atomar/append-only; Rollback nimmt Lock und respektiert Fremdänderung; zwei echte `apply`-Prozesse → einer `patch_locked` |
| O7 | **S3-Vorbedingungen der eigenen Audits fehlen**: Keyless-Health, echte keylose Kapazität, Score-Rebuild | OPEN | **H**: 0 Treffer `health`/`probe` in `providers.mjs`/`router.mjs`/`llm/keys.mjs`; `auth:'none'` → `providerKeys()` liefert `['']` (`providers.mjs:247`); `rebuildModelScores` nur aus `test/job-ledger.mjs`; `recovery.mjs:89-121` schreibt keinen Score | Probe mit Timeout+Cache; Kapazität ohne Phantom-Slot; Rebuild beim Start und nach Recovery — je ein Test |

### P1 — Produkt

| # | Befund | Status | Beleg | Abnahme |
|---|---|---|---|---|
| O8 | **S3 benannte Pools** mit Gewicht je `(Pool, Modell)` | OPEN | S1: 0 Treffer `model_pools`; Schema nur `provider_models.weight` (`db/schema.mjs:151,168`); keine Route, kein Test | Migration + Router + API + Test mit zwei Pools, Gewicht 8 vs. 3 kippt die Rangfolge |
| O9 | **RPM-Welle > 100 Aufrufe/Minute** | OPEN | S1: genau **ein** Wartefenster pro `chat()` (`llm.mjs:111,256,275-277`); Welle über ein Fenster stirbt mit `keys_busy`/Exit 3; Test deckt nur 2 Jobs/cap 1; Suite nicht `gate` | Gesamtbudget statt ein Versuch; 6 Jobs, cap 2, Fenster 2 s → alle `complete` |
| O10 | **`safeEnv` ist eine Blacklist** | OPEN | S2: `factory-tool.mjs:122-131` filtert nur `KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL`; `DATABASE_URL`, `FACTORY_*`, Proxy erben | Whitelist + Test, dass `DATABASE_URL`/`FACTORY_DB` im Kind fehlen |
| O11 | **Skill-Injektion wird zuerst gekürzt; P2-Budget inaktiv** | OPEN | S4: `orchestrator.mjs:608-611` hängt den Skill **hinten** an; `fitPromptText` schneidet hinten (`orchestrator/prompt.mjs:78-95`); `promptBudgetTokens` fehlt in `config.json` | Skill-Block vor Digest oder garantiertes Budget + Marker; A3 entscheiden |
| O12 | **Wirkungsnachweis der Skills fehlt** (A1/A5) | OPEN | S4: kein `skill-impact.mjs`, kein Report-Block, kein `docs/benchmarks/skill-ab.md` | Kontrollgruppen-Auswertung mit `insufficient`-Fall **oder** A1 ausdrücklich streichen |
| O13 | **Semantisches Veto fehlt** (A6) | OPEN | S4: `mission/gate.mjs` ohne Treffer `verdict`/`findings`; `verdict:block` ist ein Datenfeld | Block-Contract → Mission `blocked`; Rot-Beweis |
| O14 | **Skill-Eskalation/Pattern-Bias fehlen; toter UI-Zweig** | OPEN | S4: keine Spalte `is_workstyle`, `agent_pattern_bias` 0 Treffer; `skillFrequencyBoost` ohne Konsument; `DrawerHost.jsx:268` liest ein Feld, das nie gesetzt wird | Portieren **oder** Entscheidungsdatei + toten Zweig löschen |
| O15 | **Outjob-Livepfad ungetestet** | PARTIAL | S4: `collectAgentSkillOutjobContext`/`buildSkillOutjobMessages` ohne Test; nur `applyOutjobSkillResult` mit Fixtures | Fixture-Test + ein dokumentierter Live-Lauf mit Kosten |
| O16 | **Kein Pointer-Beleg für Restore/Delete; Browserbelege lückenhaft** | OPEN | S5: 0 Testdateien importieren `WorkspaceSidebar`/Store-DOM; `deleteArchivedSession` hängt an `confirm` (`store.js:812`), das Playwright standardmäßig dismissiert; Screenshots existieren für Bühne/Events, nicht für Drawer/Mobil/Aktionen | Playwright-Klick mit `dialog.accept()`, API- und DOM-Assertion, Screenshot; Drawer/Mobil nachziehen |
| O17 | **Windows-Runner-Enkelprozess** | OPEN | S3: `killTree` nur bei Timeout/Signal (`verify.mjs:213-225`), bei normalem `close` bleibt der Enkel; kein Job Object im Baum | Reste-Check im Runner + Job-Object-Wrapper oder belegte Grenze |
| O18 | **Embeddings/Vektorsuche/Rerank fehlen** | OPEN | S4: keine Vektortabelle, kein Embedding-Aufruf; `weighting.mjs:283` meldet `missing` (ehrlich) | `semantic.mjs` + `text_vectors` + Golden-Test **oder** Roadmap ohne Implementierungsanspruch |
| O19 | **Adaptive Compression fehlt über der Basismechanik** | PARTIAL | S4: Rang/Drop-IDs/Archiv/Tool-Readback real (`session-repo.mjs:325-390`); Teilstück-Kürzung, `explain`, semantische Kompression fehlen | Teilstück + Rangliste + Test „hochwertige Note bleibt teilweise“ |

### P2 — Doku, Status, Aufräumen

| # | Befund | Status | Beleg |
|---|---|---|---|
| O20 | `todo.md`-Kopf nennt `main = de12614` und einen gelöschten Arbeitsbranch | DOC-WRONG | **H**: `todo.md:3-5`; Ist `e142d54` |
| O21 | `WIP` nennt `nativeSum 1819` und `tool-calls (39 Zeilen)` | DOC-WRONG | **H**: `todo.md:213,238`; Ist 1870 und 40 |
| O22 | `docs/weights.md` behauptet zwei erledigte Dinge als offen (Lese-API, Prompt-Kürzung) | DOC-WRONG | S4: `weights.md:203-206` vs. `read_session_note`/`prompt-plan` |
| O23 | Drei verschiedene Prompt-Baseline-Hashes | DOC-WRONG | **H**: Test `edcb2b…`, `ARCHITEKTUR.md:262` `8799a5…` |
| O24 | `DESIGN.md:164` behauptet, `/index.html` liefere L4 | DOC-WRONG | S5: `server/static.mjs:9-11` liefert dort den Klassik-Leitstand; README sagt es korrekt |
| O25 | `l4-boot.js:148` behauptet, der Vanilla-Leitstand liege unter `/` | DOC-WRONG | S5: er liegt unter `/klassik` |
| O26 | Versionsloch: `package.json` 0.2.0, Doku führt 0.0.1–0.0.9, keine Erklärung | DOC-GAP | S6: `package.json:3`, `mcp.mjs:197` |
| O27 | `ARCHITEKTUR.md:3` nennt einen nicht existierenden Branch als Stand | DOC-WRONG | S6 |
| O28 | `MILESTONES.md:30/35` behauptet Gegenwart („identisch mit lokalem Kopf“) für `de12614` | historisch, irreführend | S6 |
| O29 | Commit-Historie: 28 Bodies mit Co-Autor-Trailer, 144 Commits mit fremder Mail — gegen die eigene Regel | OPEN | S6 |
| O30 | Unregistrierte Testdateien (`key-pool.mjs`, `rotation-429.mjs`, `cleanup-watch.mjs`, `ui-app-loader.mjs`) | OPEN | S4 |

## 5. Zehn Kategorien (0.00–10.0)

Bewertet gegen Scope und Produktvision („Fertig ist ein Status, kein Beweis“),
nicht gegen „läuft ein Test“.

| # | Kategorie | Score | Begründung |
|---|---|---|---|
| 1 | Vision-Treue | **7.50** | Die Runtime trennt Status, Contract und Evidenz konsequent; genau deshalb wiegen die roten Belege schwer |
| 2 | Runtime-Durchsetzung (Guards, Capabilities, Contracts) | **8.00** | Rollenrechte, Pfadguards, Publish-Sperre, exakte Befehlsfreigabe sind echt und getestet |
| 3 | Semantische Abnahme (Veto, Wirkung, Evidenz) | **2.50** | `verdict:block` stoppt nichts, Skill-Wirkung ungemessen, Contract prüft Form |
| 4 | Routing & Modell-Pools | **4.00** | Scores zählen jetzt Jobs (gut), aber S3 fehlt, Wellenfall offen, Keyless-Health fehlt |
| 5 | Skills & Lernen | **3.50** | Injektion wird zuerst gekürzt, Budget inaktiv, Eskalation fehlt, Outjob ohne Live-Beleg |
| 6 | Kontext / Vektoren / Kompression | **4.00** | Digest, Drop-Marker und Readback real; Vektoren und adaptive Kompression fehlen |
| 7 | Crash-/Parallelitäts-/Prozessrobustheit | **3.50** | Journal nicht atomar, Rollback ungeschützt, kein Prozess-Test, Windows-Enkel offen |
| 8 | Test-/Gate-/CI-Wahrheit | **2.50** | Deep rot, Sollwert-Drift, Registry-Floor zu niedrig, CI startet nicht |
| 9 | Doku-/Status-Wahrheit | **2.50** | Kopf veraltet, drei Baseline-Hashes, zwei erledigte P1-Punkte als offen, eine erledigte RPM-Zeile als offen |
| 10 | Abnahme-/Release-Reife | **2.50** | Kein Merge-Kandidat: erst O1–O7, dann O8–O19 |

**Gesamt: 4.00 / 10.00** (ungewichtetes Mittel).

**Schwelle für PR-/Merge-Freigabe:** Gesamt ≥ **7.50**, **keine** Kategorie
< **5.00**, kein offener P0, `npm test` **und** `npm run test:deep` grün auf dem
Merge-Ergebnis, CI-Lauf mit `success`. Stand jetzt: **BLOCK** — fünf Kategorien
liegen unter 5.00, sechs P0 sind offen.

## 6. Umsetzungsaufträge zur Abnahme

**O1 (P0) — Deep-Gate reparieren.** Baseline neu messen, Testkonstante und
`ARCHITEKTUR.md` auf denselben Hash, Doku-Check auf alle drei Stellen.
`prompt-plan` Exit 0. **Rot-Beweis:** alte Konstante lässt den Test fallen.

**O2 (P0) — Umlaut-Copy.** `store.js`/`config.js` auf echte Umlaute;
`ui-errors` 7/7 Exit 0.

**O3 (P0) — Sollwerte synchron.** `EXPECTED.responsive = 15` (oder Suite auf
Summenzeile); `REGISTRY_MIN.deep = 86`; `gate-probe` prüft
`deepParts === REGISTRY_MIN.deep`; eine entfernte Suite wird rot.

**O4 (P0) — CI zum Laufen bringen.** Workflow-Fehler beheben; Lauf auf `main`
mit `conclusion: success`; `ci-blocker.md` auf den echten Stand (163 Läufe).

**O5 (P0) — Patch-Crash und Parallelität.** Journal atomar; SIGKILL-Harness;
Rollback nimmt Lock und prüft `afterSha256`; zwei echte `apply`-Prozesse →
genau ein `applied`, ein `patch_locked`; keine Temp-Reste.

**O6 (P0) — S3-Vorbedingungen.** Keyless-Health (`/models`, ≤ 1 s, 60 s Cache);
`providerCapacity` ohne Phantom-Slot; `rebuildModelScores()` beim Start und nach
Recovery-`block`. Je ein Test mit Dead-Port, keylosem Provider und
Score-loser Job-Zeile.

**O7 (P1) — S3 benannte Pools.** `model_pools` + `model_pool_members`; Router
löst Gewicht über den Pool; `GET/POST /api/pools`; Test mit zwei Pools und
gekippter Rangfolge.

**O8 (P1) — RPM-Welle.** Gesamtbudget statt eines Versuchs; Test mit 6 Jobs,
cap 2, Fenster 2 s; Suite ins Gate oder ausdrücklich als Deep-Abnahme.

**O9 (P1) — `safeEnv` als Whitelist.** Test: `DATABASE_URL`, `FACTORY_DB`,
`HTTPS_PROXY` fehlen, `PATH` bleibt.

**O10 (P1) — Skill-Injektion und Budget.** Injekt vor Digest oder garantiertes
Budget; `promptBudgetTokens` mit Default **oder** eine einzige Doku-Aussage
„inaktiv“; `README.md:210` korrigieren.

**O11 (P1) — Semantisches Veto.** `verdict:block` / `severity:critical` blockiert
die Stufe, bis ein gleichrolliger `complete`-Job mit `replaces_job_id` ersetzt.
Test in `mission.mjs` plus Rot-Beweis.

**O12 (P1) — Skill-Wirkung entscheiden.** `skill-impact.mjs` mit Kontrollgruppe
und `insufficient` **oder** A1 streichen. Dazu A5 (echter A/B-Lauf) oder
ausdrücklicher Verzicht.

**O13 (P1) — Skill-Eskalation entscheiden.** `is_workstyle` +
`agent_pattern_bias` portieren **oder** Entscheidungsdatei und den toten
`isWorkstyle`-Zweig entfernen.

**O14 (P1) — Pointer-Beleg.** Playwright: archivierte Session per API,
`↺`-Klick, Zustand `active`; danach `×` mit `dialog.accept()`, hart gelöscht;
Screenshot + Log unter `docs/evidence/`. Rot-Beweis ohne Dialog-Handler.

**O15 (P1) — Runner-Reste und Windows-Enkel.** Nach dem Pool bekannte Wurzeln
und Port 7814 prüfen, Treffer namentlich failen; Job Object oder belegte
Grenze.

**O16 (P2) — Vektoren/Kompression konsolidieren.** Ein Todo-Eintrag, ein
minimaler `hash-v1`-Pfad oder klare Roadmap ohne Implementierungsanspruch.

**O17 (P2) — Doku-Wahrheit.** `todo.md`-Kopf und WIP-Zahlen (in dieser Änderung
erledigt); `weights.md:203-206`, `DESIGN.md:164`, `l4-boot.js:148`,
`ARCHITEKTUR.md:3,262`, `MILESTONES.md:30/35`, Versionserklärung 0.2.0.

**O18 (P2) — Commit-Historie.** Entscheidung: Regel an die GitHub-Realität
anpassen **oder** Rewrite nur mit ausdrücklicher Freigabe und Backup. Neue
Commits halten die Regel bereits ein.

**O19 (P2) — Testdateien ohne Registrierung.** Orphan-Check in `verify.mjs`
oder registrieren/löschen.

## 7. Was diese Prüfung nicht behauptet

- Kein voller `npm test` und kein vollständiger `npm run test:deep` — die
  Deep-Rot-Aussage stützt sich auf zwei isoliert gelaufene Suiten plus
  `selectSuites({deep:true})`.
- Kein Chromium, kein Docker, kein echter Provider-/Embedding-Aufruf.
- GitHub-Lage aus der API (0 PRs, 0 Issues, 1 Branch, 163 Läufe); die
  Workflow-**Ursache** des `startup_failure` wurde nicht im Log gelesen.
- S3/Patch/Runner-Befunde sind Code-Lesung plus gezielte Einzelsuiten, keine
  Reproduktion der fehlenden Fälle — die existieren als Test nicht.
