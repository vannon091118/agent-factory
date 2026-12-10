# Belege S4 — Job-Ledger als Score-Wahrheit

Stand: 2026-12-06. Alle Läufe auf dem Arbeitsstand dieses Branches, lokale Stubs,
keine echten Provider-Credentials. `checksums.sha256` bindet die Rohlogs.

**Nachgemessen:** 2026-12-10 · **Status:** belegt. `sha256sum -c checksums.sha256`
laeuft im Ordner ohne Fehler durch (30/30 Dateien, Exit 0). Kein Log wurde
angefasst; diese README steht nicht in der Pruefsummenliste.

## Was bewiesen wird

| Datei | Kommando | Ergebnis | Beweis |
| --- | --- | --- | --- |
| `job-ledger.log` | `npm run test:ledger` | 9/9 (Stand S4; die Suite prüft inzwischen 10 Fälle, Log nicht neu gebunden) | `attempts` = Anzahl Jobs (nicht Route-Versuche); `quality` aus dem Job-Ergebnis; `contractRejectRate` 0.3333 und `vector.contractValidity` 0.6667 aus 2 sauberen + 1 Reject; gescheiterter Job → `quality 0`, aber `contractValidity 1`; Rebuild idempotent, entfernt Zeilen ohne Ledger-Basis; inkrementell nach neuem Job; Rangfolge bestraft Rejects bei gleicher Leistung |
| `routing-exhausted.log` | `npm run test:exhausted` | 8/8 | Erschöpfte Kette endet `failed`/3 mit echtem Grund, `routing.retry_abort` vorhanden, kein `attemptOutcomes`- oder `recordScores`-Referenzfehler |
| `contract-advance.log` | `npm run test:contract-advance` | 8/8 | Der erste Kandidat liefert Prosa ohne CONTRACT, der zweite einen gültigen: Job `complete/0` auf dem zweiten Modell, `routing.contract_advance` mit von/nach, Stub-Zähler 1:1 |
| `routing-fallback.log` | `npm run test:fallback` | 6/6 | S1-Rangfolge unverändert (Gewicht 10 verliert, Route 1 mit 500 → Route 2) |
| `routing-keyless.log` | `npm run test:keyless` | 7/7 | S2 unverändert: keylos im Scan und in der Ausführung |
| `routing-cooldown.log` | `npm run test:cooldown` | 4/4 | A2 unverändert: Cooldown führt zur nächsten Route oder zu einem Warteversuch |
| `routing-policy.log` | `node factory/test/routing-policy.mjs` | 8/8 | 6 Dimensionen, Scope-Gewichtssumme 1, Skaleninvarianz |
| `routing-db.log` | `node factory/test/routing-db.mjs` | 7/7 | Sample-Schreiber (Benchmark/Tests) unverändert funktionsfähig |
| `routing-matrix.log` | `node factory/test/routing-matrix.mjs` | 7/7 | Matrix-Annahmen unverändert |
| `weights.log` | `npm run test:weights` | 35/35 | Skalen, Eskalationsschwellen, `contractRejectRate`-Metrik unverändert |
| `model-pool.log` | `npm run test:models` | 62/62 | Pool/Katalog/Vertrag unverändert |
| `model-pool-ui.log` | `npm run test:models:ui` | 35/35 | **keine UI-Änderung** in S4; die Suite bleibt grün |
| `e2e.log` | `node factory/test/e2e.mjs` | 80/80 | Daemon-Pfad: Job-Scores, no_key, Pin-Konstanz, Resume, Fallback |
| `routing-live.log` | `node factory/test/routing-live.mjs` | 13/13 | 429 erzeugt einen Trace-Wechsel, aber **keinen** Job-Fehlschlag im Score |
| `session-api.log` | `node factory/test/session-api.mjs` | 18 PASS / 9 FAIL (Stand S4) | **vorbestehend**: `kein routbares Pool-Modell`. Nach dem Pool-Seed **32/32** — der gebundene Rohlog ist der alte Stand, siehe „Stand nach Härtungsbatch P0“ |
| `delegation-loop.log` | `node factory/test/delegation-loop.mjs` | 18 PASS / 20 FAIL (Stand S4) | **vorbestehend**: derselbe Grund, Kaskade der Delegationskette. Nach dem Seed **39/39**, siehe „Stand nach Härtungsbatch P0“ |

## Grenzen

- Kein echter Provider-Call: alle Läufe nutzen `127.0.0.1`-Stubs. Live-Verhalten
  (echte 429, Latenz, Tageslimits) ist nicht belegt.
- `session-api` und `delegation-loop` waren zu S4 rot (Fixture ohne Pool-Eintrag). Inzwischen 32/32 bzw. 39/39; die Rohlogs oben sind der alte Stand, die Zählung unten der neue.
- Der Rebuild (`rebuildModelScores()`) wird nicht beim Daemon-Start aufgerufen: er ist
  Reparatur- und Beweispfad. Der Laufzeitpfad ist `recordJobOutcome(job.id)` nach dem
  terminalen Job; beide schreiben absolute Ledger-Werte.
- `recordModelOutcome()` bleibt als Sample-Schreiber für Benchmark und Tests. Er ist
  **nicht** der Produktionspfad; Produktion leitet aus `jobs` ab.
- Keine Pool-UI angefasst: S3/Pool-UI bleibt gesperrt, bis S4 abgenommen ist.

## Prüfsummen

`sha256sum *.log > checksums.sha256` nach dem letzten Lauf.

## Stand nach Härtungsbatch P0 (2026-12-06)

| Log | Kommando | Ergebnis |
| --- | --- | --- |
| `mission-orphan-stage.log` | `npm run test:mission-orphan` | 7/7 — Stufe `pending` ohne `job_id` blockt mit `stage_without_job`, genau ein Trace-Event, kein Doppelblock |
| `delegation-loop.log` | `node factory/test/delegation-loop.mjs` | 39/39 — drei Blocker, Root gibt Worker beim Warten frei, neuer Check `loop.restart_blockers_released` |
| `session-api.log` | `node factory/test/session-api.mjs` | 32/32 nach Pool-Seed |
| `routing-exhausted.log` | `npm run test:exhausted` | 8/8 — erschoepfte Kette Exit 3 mit echtem Grund |

## Stand nach Batch P1 (2026-12-06)

| Log | Kommando | Ergebnis |
| --- | --- | --- |
| `contract-gate.log` | `npm run test:gate` | 20/20 — Evidenz auflösbar, Warnungen transitiv, Kind-Regel = Wurzel-Regel |
| `cancel-ledger.log` | `npm run test:cancel-ledger` | 8/8 — Cancel schreibt Ledger-Zeile, kein Contract-Reject |
| `route-provenance.log` | `npm run test:route-provenance` | 8/8 — Fallback-Grund ehrlich, Ein-Route-Retry mit Trace, `session.digest` je Job |
| `weights.log` | `node factory/test/weights.mjs` | 40/40 — `contextLossRate` aus Events, Escalation-Verbraucher deklariert |

## Stand nach Batch P2 (2026-12-06)

| Log | Kommando | Ergebnis |
| --- | --- | --- |
| `release-lock.log` | `npm run test:release-lock` | 10/10 — kein Event-Loop-Block, ein Release bei parallelen Prepares, Budgetriss mit Grund |
| `auth-routes.log` | `npm run test:auth` | 14/14 — Token fail-closed, Wildcard-Origin 403, keine Persistenz abgewiesener Writes |
| `routing-metrics.log` | `npm run test:routing-metrics` | **11/12** — drei Kennzahlen, `null`+`samples:0` ohne Daten, nur terminale Jobs. Der gebundene Log zeigt `FAIL metrics.ui_no_fake_active`; die Suite läuft heute 12/12, der Log wurde **nicht** neu gebunden. Frühere Angabe „12/12“ war falsch. |

## Stand nach Batch P3 (2026-12-06)

| Log | Kommando | Ergebnis |
| --- | --- | --- |
| `rpm-window.log` | `npm run test:rpm-window` | 10/10 — Wartezeit 2108 ms aus 2500-ms-Fenster statt Exit 3, Stub-Zähler 2, Deckel greift bei 250 ms |

## Stand nach Batch P4 (2026-12-06)

| Log | Kommando | Ergebnis |
| --- | --- | --- |
| `mission-markers.log` | `npm run test:mission-markers` | 13/13 — CAS auf `state`+`updated_at`, Skip-Trace, Abschluss nur bei frischem Stand |
| `job-input.log` | `npm run test:job-input` | 15/15 — Task-Länge, Rolle mit `feld`, Session, `context`; keine Zeile bei Ablehnung |
