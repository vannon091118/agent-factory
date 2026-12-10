# Merge-Prüfung 10.12.2026 — was `main` nach PR #95 wirklich hält

Unabhängiger Review, nicht der bauende Agent. Geprüft wurde `origin/main` =
`2699166c28f39786fdf414b5d599722e417bdb9a` (Merge-Commit), Arbeitsbaum bei
Beginn clean. Umgebung: Linux-Container, Node v24.22.1, npm 11.19.1, `npm ci`
Exit 0 (27 Pakete), kein root. Kein Revert, keine History-Umschreibung, kein
Force-Push, keine fremde Branch angefasst (nur gelesen).

## 1. Läufe, mit Exit-Code

| Lauf | Exit | Zahl / Befund |
|---|---|---|
| `npm ci` | 0 | 27 Pakete, 0 Schwachstellen |
| `npm test` (Stand vor den Fixes) | 0 | `native_expected=535 PASS=535 FAIL=0` |
| `npm test` (nach den Fixes) | 0 | `native_expected=567 PASS=567 FAIL=0`, `time=30.8s` |
| `npm run test:docs` | 0 | Anker, Modulzahl, Banner, Screenshot-Manifest grün |
| `prompt-plan.mjs` (vor Fix) | **1** | 10 PASS, 1 FAIL: `prompt.baseline_sha256` |
| `prompt-plan.mjs` (nach Fix) | 0 | 11 Prüfungen, 0 Fehler |
| `auth-read-default.mjs` | 0 | 9 PASS, 44 GET-Routen, 2 Ausnahmen |
| `safe-env.mjs` | 0 | 11 PASS, reine Whitelist |
| `responsive-ui.mjs` | **1** | 0 PASS: Chromium startet nicht (`libglib-2.0.so.0`) |
| `agnes-flash.mjs` | 0 | 14 Prüfungen, 0 FAIL |
| `battle-path.mjs` | 0 | 17/17 |
| `identities.mjs` | 0 | 36/36 |
| `auth-routes.mjs` | 0 | 18 PASS |
| `patch-crash.mjs` | 0 | 5 PASS |
| `intake.mjs` / `model-pool.mjs` | 0 | grün |

Zusatzprobe gegen einen eigenen Daemon (Token, freier Port, Temp-DB):
`/api/missions/unbekannt`, `/api/catalogs/unbekannt`, `/api/jobs/unbekannt`
antworten **404** mit `code: not_found`.

Nicht gelaufen: `npm run test:deep` (83 Teile), E2E, Docker, jeder echte
Provider-Aufruf. `responsive-ui` ist damit `UNVERIFIED`, nicht „rot“.

## 2. Halten die fünf gemergten Commits ihre Behauptung?

| Commit | Behauptung | Ergebnis |
|---|---|---|
| `3d1a115` P9 | Persona-Shinon, Arbeitserlaubnis, Avatar-Zustandsbranch | **Teilweise.** Tabellen, Seed, Widerruf, Ablauf und Agentenbindung stehen und sind mit 36/36 geprüft. Aber `canPersonaWork`/`assertPersonaCanWork` haben außerhalb von `identities.mjs` **keinen Aufrufer**: keine Zuweisung prüft die Erlaubnis. „Die bloße Existenz vergibt keine Arbeit“ stimmt trivial, weil heute gar kein Pfad Personas für Arbeit auswählt. Befund P2 |
| `4c6d4f8` Agnes | Flash-only an jeder Tür | **Ja.** `isAgnesFlashModel` wirkt in `model-catalog.mjs` (105, 272, 314), `providers.mjs` (100, 181-185, 378, 386-387), `model-router.mjs` (131, 213), `provider-settings.mjs` (154) und `mission/battle.mjs` (194, 237, 335). 14/14. Offen ist nur der Key (live 401), nicht der Code |
| `773a26f` Team-Meeting | keine Stage bleibt `running` | **Ja.** `failTeamMeetingStage` ist idempotent und wird im Executor-`catch` **und** im `runJob`-`catch` (`orchestrator.mjs:1413`) gerufen; `markFailed` schreibt nur die Stage `team-meeting` in `starting`/`running`. 17/17, darunter „Pump: Fehler … lässt die Stage nicht running“ |
| `43ebc14` F3 | `catalogView` ohne Ausführungs-Scope | **Ja.** Rückgabe ist `id, goal, missionId, status, catalog, createdAt, updatedAt`; `sessionId`, `workspace`, `context` bleiben in der Zeile. Routen `agents.mjs:218/231/242` nutzen genau diese View |
| `ece8cbb` Docs | Architektur und Gate-Zahlen nachziehen | **Nein, an zwei Stellen falsch.** Der Prompt-Baseline-Hash war nie der Hash des 39-Rollen-Stands, und drei Suiten standen in keiner Registry. Beides ist mit diesem Turn korrigiert |

Der Kern der Sache: `prompt-plan` liefert auf `0bc8858` (vor dem Merge) und auf
`2699166` **denselben** Ist-Hash `7a6c4bd5…` und in beiden Läufen dieselbe rote
Assertion. Der Merge hat also nichts kaputt gemacht — die Zahl war vorher schon
falsch, und niemand merkte es, weil die Suite in keinem Gate hing.

## 3. Die fünf neuen Branches, eingeordnet

| Branch | Basis | Inhalt | Einordnung |
|---|---|---|---|
| `cleanup/nullrisiko` (`9998727`) | `4776aa5` | 4 Commits, 28 Dateien, +208/−521: 24 Exporte ohne Leser und `shared/narrative.mjs` entfernt | Reine Aufräumarbeit. Kein Feature. Zusammen mit `cut/monolithen` in **eine** Branch „struktur“ — gleiche Basis, gleiche Abnahme |
| `cut/monolithen` (`e8a31fc`) | `4776aa5` | 3 Commits, 24 Dateien, +3812/−3575: `guild.mjs`, DDL und `relation.mjs` in Module geteilt, Exporte unverändert | Verhaltensneutraler Refactor. Verwirft sich nicht mit der Doku, aber mit jedem weiteren Umbau derselben Dateien — früh rebasen oder verfallen lassen |
| `e2e/preview-first` (`3258cfc`) | `4776aa5` | 1 Commit, 12 Dateien: ein `chromium.launch` in `test/browser.mjs`, `proveTarget` prüft Health, `/api/status` und L4-Einstieg vor dem ersten Klick | **Zuerst stellen.** Das ist der Test-/Gate-Pfad, nicht Produkt. Berührt `factory/test/suites.mjs` und kollidiert damit mit dem heutigen Registry-Commit |
| `experiment/rpm-baseline` (`056e6f3`) | `4776aa5` | 1 Commit, 3 Dateien: Messung (Agnes 20 RPM/Key, NVIDIA 40, OpenRouter 21, Verbund 144/min) plus 282 Zeilen CSV-Umschreibung durch den pre-commit-Hook | **Verwerfen.** Die Zahlen sind Beleg für den offenen RPM-Punkt; die CSV-Churn ist ein Nebeneffekt und muss getrennt neu erzeugt werden |
| `lebendig/leitstand` (`689dbb9`) | `edad0dce` | 2 Commits, 16 Dateien: Forum-Chronik (`forum_posts`, `voice`, `scribe`), `progression.level_up` als echtes Ereignis, `GET /api/forum` | Produkt-Feature, eigene Branch. Braucht Rebase (ihr fehlen P9, Agnes, Team-Meeting, F3) und einen eigenen Review. Der `level_up`-Pfad ist unabhängig wertvoll |

Keine dieser Branches ist in `main` oder in einer gemeinsamen Feature-Branch.
Drei sitzen auf `4776aa5`, eine auf `edad0dce` — alle **vor** dem Merge.

## 4. Audit nach den zehn Kategorien

Maßstab: [`0-REVIEW-VECTOR-MATRIX.md`](../../../0-REVIEW-VECTOR-MATRIX.md).
Skala 0.00–10.00, Beleg vor Behauptung. 5.0 ist „gerade ausreichend“, kein Lob.

| # | Kategorie | Score | Beleg |
|---|---|---:|---|
| 1 | Kernabläufe | 7.50 | Intake → Katalog → Freigabe → `team_meeting` → Battle → Plan-Job läuft als Suite (17/17). `intake` 96, `mission` 52/52. Kein echter Provider-Lauf |
| 2 | Korrektheit | 7.00 | `transition` mit CAS, Katalog-Claim atomar, `failTeamMeetingStage` idempotent. Offen: Erlaubnis ohne Türe, Rollback ohne Lock/Hash |
| 3 | Tests | 7.00 | 567/567 im Gate, 22 Gate-Suiten, Registry-Sollwert auf Ist. Aber 83 Teile nur im Tiefenlauf, `responsive` unbewiesen, kein Zwei-Prozess-Patchtest |
| 4 | CI / Gate | 6.50 | Keine CI (bewusst, `docs/DOKU.md`); lokales Gate grün und registrygesichert. Drei Waisen-Suiten waren unsichtbar — das war der Kern des Fehlers, jetzt behoben |
| 5 | Doku-Wahrheit | 6.50 | Bis heute hatte der Changelog **keinen** Eintrag für fünf gemergte Commits, `ARCHITEKTUR.md` keine Zeile zu `personas`/`persona_work_permits`/Agnes-Politik, `todo.md` führte vier erledigte Punkte als offen. Jetzt nachgezogen; der Score bleibt mittelmäßig, weil das Nachziehen nötig war |
| 6 | Release-Reife | 5.50 | Version `0.0.12`, kein Release-Build in diesem Lauf, Rollback nicht geprüft, kein `test:deep`-Gesamtlauf |
| 7 | WIP-Hygiene | 6.00 | Fünf Branches ohne PR auf altem Stand, WIP `0.0.12` gegen Doku-Kanon `0.0.10` im Kopf. Jetzt eingeordnet, nicht aufgeräumt |
| 8 | Risiko / Grenzen | 6.00 | `safeEnv`-Whitelist und Leserecht-Gate sind jetzt im Gate. Offen: Persona-Erlaubnis ohne Durchsetzung, Patch-Lock, Windows-Runner-Enkel |
| 9 | Datenmodell | 7.50 | 1041 Zeilen Schema, stabile IDs, `persona_work_permits` mit Freigeber-Pflicht, Lern-Isolation per Trigger, Katalog-Claim mit CAS. Unbelegt: Verhalten unter echter Parallelität |
| 10 | Vision-Abdeckung | 5.50 | P0-Kern steht. Aus P1 fehlen benannte Pools mit eigenem Gewicht, Embeddings/Vektorsuche, Gilden-Handwahl im Leitstand und der Live-Beleg der Relation-Eskalation |

**Gesamtnote: 6.50** (ungewichtetes Mittel der zehn Kategorien).

Angewendete Obergrenzen der Matrix: `responsive` ist zur Laufzeit nicht
verifiziert und `test:deep` fehlt → Deckel 6.99. Die Note 6.50 liegt darunter
und bleibt damit stehen. Bewertungsabdeckung 100 % der Kategorien, aber
Vertrauen **MITTEL** (E1/E2, ein kritischer Browserpfad ist E0).

**Release-Urteil: NUR MIT AUFLAGEN / QUARANTÄNE.** Kein bestätigter P0 in
diesem Lauf, aber ein unverifizierter Browserpfad und ein Persona-Recht ohne
Durchsetzungspunkt. Version-Bump: **KEIN BUMP** in diesem Turn.

Offene Punkte der früheren Audits, gegengerechnet: von den P0-Punkten aus
`offene-arbeit-2026-12-08.md` sind Leserecht (`auth-read-default` 44 Routen),
`safeEnv`-Whitelist (11/11), der 500er auf unbekannte Missionen (jetzt 404) und
`auth` 18/18 **erledigt**. Offen bleiben Tiefen-Gate, Patch-Parallelität,
S3-Vorbedingungen, Skill-Injektion/Budget/Veto, Skill-Eskalation, Pointer-Beleg
und der Windows-Runner.

### Umsetzungsaufträge zur Abnahme

1. **Persona-Erlaubnis durchsetzen.** `assertPersonaCanWork` in der Zuweisung
   aufrufen, die Personas für Arbeit auswählt; Test: Job ohne Erlaubnis wird
   abgewiesen, Job mit Erlaubnis läuft. Abnahme: neue Assertion in `identities`,
   Suite bleibt grün.
2. **`responsive` messen.** Auf einem Host mit Chromium (oder nach
   `apt-get install libglib2.0-0`) `responsive-ui.mjs` fahren. Abnahme: Exit 0,
   Sollwert 8 bestätigt.
3. **`test:deep` einmal vollständig.** Abnahme: Exit 0, gezählte Zahl =
   `REGISTRY_MIN.nativeSum`.
4. **Patch-Parallelität.** Zwei `apply`-Prozesse auf einem Root: genau ein
   `applied`, ein `patch_locked`, keine Temp-Reste. Abnahme: `patch-crash`
   wächst um diese Fälle.
5. **Branches ordnen.** „struktur“ (cleanup + cut), `e2e/preview-first` rebasen,
   `experiment/rpm-baseline` verwerfen, `lebendig/leitstand` rebasen und
   reviewen.

### Merge-Schwelle für künftige PRs

Ich gebe einer PR und einem Merge zu, wenn **alle** Bedingungen erfüllt sind:
Gesamtnote ≥ 7.00; kein offener P0; höchstens ein P2 außerhalb des Kernpfads;
`npm test` und `npm run test:docs` mit Exit 0 im PR-Kopf; und jede neue Suite
steht mit Sollwert in `suites.mjs`. Für Doku- und Gate-Commits gilt die Ausnahme,
dass sie nur Evidenz schließen und kein Verhalten ändern — genau das ist dieser
Turn.

## 5. Was dieser Turn geändert hat

- `factory/test/prompt-plan.mjs`: Baseline-Hash auf den gemessenen Wert, mit
  Begründung im Kopf der Datei.
- `factory/test/suites.mjs`: `authReadDefault` (9), `safeEnv` (11) neu,
  `responsive` 9 → 8, `promptPlan`/`authReadDefault`/`safeEnv` als Gate-Teil,
  Registry auf 22/83/2106.
- `factory/test/verify.mjs`: veralteter Zahlenkommentar richtiggestellt.
- `docs/ARCHITEKTUR.md`: Zeilen zu Persona (P9) und Agnes-Modellpolitik.
- `CHANGELOG.md`: `0.0.12f`.
- `todo.md`: erledigte P0-Punkte raus, offene ehrlich rein, Branches eingeordnet.

## 6. Was nicht geprüft ist

- `test:deep` als Ganzes, E2E, Docker, Rotation unter Last.
- Jeder echte Provider-Aufruf und damit jede Kosten-/Latenzaussage.
- `responsive` zur Laufzeit (Chromium fehlt die Systembibliothek).
- Die fünf fremden Branches getestet — nur gelesen.
- Der Stand des zweiten Geräts; er war zum Prüfzeitpunkt nicht auf `origin`.
