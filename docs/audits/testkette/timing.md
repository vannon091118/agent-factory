# Testkette: Einzelzeiten (Ist-Stand)

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> Laufzeit und nicht mehr getrackt; die geprüften Kernzeilen stehen in
> `docs/audits/testkette/beleg/metrik-quelle.txt` und in der Historie (`cb495df`).


Stand: 2026-12-06, Arbeitsbaum `ef9e6f3` (unverändert), Node v24.22.1, Abhängigkeiten
per `npm ci` aus `package-lock.json`.

Methode: `timing-harness.mjs` startet jede Einheit **einzeln und sequentiell** mit
`spawnSync(process.execPath, [skript])` und demselben Timeout wie `verify.mjs`.
Gemessen wird Wanduhr inklusive Prozessstart; Rotation läuft als neun einzelne
`FACTORY_TEST_CASE`-Läufe. Keine Schätzung wird als Messwert ausgegeben.

Umgebung: `gh` fehlt, Chromium/Playwright fehlt. Deshalb sind `release` und
`release-api` als `env_gap` eingeordnet — Umgebungslücke, kein Testfehler.

## Summe

| Block | Einheiten | Summe Wanduhr |
|---|---:|---:|
| Pflichtkette (`verify.mjs`) | 43 | **208.593 ms** (208,6 s) |
| Außerhalb von `verify.mjs` (nur per npm-Skript) | 9 | 12.123 ms (12,1 s) |
| **Zusammen** | 52 | **220.716 ms** |

Die Top 10 der Pflichtkette stehen für **135.391 ms = 64,9 %** der Kettensumme.
Der Rest (33 Einheiten) teilt sich 73.202 ms.

Verteilung der 43 Einheiten: 5 unter 1 s,
27 zwischen 1 s und 5 s,
11 ab 5 s. Die drei längsten Einheiten
(`delegation`, `e2e`, `sessionApi`) allein: 75.093 ms
(36,0 %).

## Pflichtkette (`verify.mjs`), absteigend nach Wanduhr

| ms | Anteil | Status | Einheit | PASS/FAIL |
|---:|---:|---|---|---|
| 36.958 | 17,7 % | grün | `delegation` | 39/0 |
| 23.032 | 11,0 % | grün | `e2e` | 80/0 |
| 15.103 | 7,2 % | grün | `sessionApi` | 32/0 |
| 11.721 | 5,6 % | grün | `rotation-state` | 5/0 |
| 10.670 | 5,1 % | grün | `releaseLock` | 10/0 |
| 8.911 | 4,3 % | grün | `models` | 62/0 |
| 8.560 | 4,1 % | grün | `routingMetrics` | 12/0 |
| 8.474 | 4,1 % | grün | `rpmWindow` | 12/0 |
| 6.031 | 2,9 % | grün | `auth` | 17/0 |
| 5.931 | 2,8 % | grün | `cancelLedger` | 8/0 |
| 5.512 | 2,6 % | grün | `rotation:429-fallback-persisted` | 1/0 |
| 4.932 | 2,4 % | grün | `rotation:daemon-http-session-mission` | 1/0 |
| 4.543 | 2,2 % | grün | `idleChannel` | 44/0 |
| 4.186 | 2,0 % | env_gap | `release-api` | 6/0 |
| 3.902 | 1,9 % | grün | `routeProvenance` | 8/0 |
| 3.899 | 1,9 % | rot | `mission` | 18/2 |
| 3.540 | 1,7 % | grün | `patch-api` | 22/0 |
| 3.029 | 1,5 % | env_gap | `release` | 19/1 |
| 2.939 | 1,4 % | grün | `cooldown` | 4/0 |
| 2.824 | 1,4 % | grün | `models-ui` | 35/0 |
| 2.672 | 1,3 % | grün | `releaseApprove` | 13/0 |
| 2.463 | 1,2 % | grün | `missionMarkers` | 16/0 |
| 2.403 | 1,2 % | grün | `contractAdvance` | 8/0 |
| 2.286 | 1,1 % | grün | `hooks` | 49/0 |
| 2.265 | 1,1 % | grün | `jobInput` | 18/0 |
| 2.186 | 1,0 % | grün | `exhausted` | 8/0 |
| 2.096 | 1,0 % | grün | `rotation:compression-rebudget` | 1/0 |
| 1.864 | 0,9 % | grün | `rotation:mission-stage-handoff-and-gate` | 1/0 |
| 1.748 | 0,8 % | grün | `ledger` | 11/0 |
| 1.661 | 0,8 % | grün | `rotation:session-budget-rebudget` | 1/0 |
| 1.632 | 0,8 % | grün | `rotation:mission-blocked-child` | 1/0 |
| 1.559 | 0,7 % | grün | `missionOrphan` | 7/0 |
| 1.523 | 0,7 % | grün | `rotation:hierarchy-dedupe-second-level` | 1/0 |
| 1.512 | 0,7 % | grün | `rotation:routing-hot-peak-pinned` | 1/0 |
| 1.436 | 0,7 % | grün | `rotation:routing-provider-model-candidates` | 1/0 |
| 1.435 | 0,7 % | grün | `fallback` | 6/0 |
| 1.382 | 0,7 % | grün | `keyless` | 7/0 |
| 1.331 | 0,6 % | grün | `gate` | 26/0 |
| 151 | 0,1 % | grün | `run-all-self` | 2/0 |
| 95 | 0,0 % | grün | `graph` | 22/0 |
| 92 | 0,0 % | grün | `patches` | 67/0 |
| 69 | 0,0 % | grün | `weights` | 40/0 |
| 35 | 0,0 % | grün | `domain` | 14/0 |

## Top 10

1. `delegation` — 36.958 ms (17,7 %), 39/0, grün
2. `e2e` — 23.032 ms (11,0 %), 80/0, grün
3. `sessionApi` — 15.103 ms (7,2 %), 32/0, grün
4. `rotation-state` — 11.721 ms (5,6 %), 5/0, grün
5. `releaseLock` — 10.670 ms (5,1 %), 10/0, grün
6. `models` — 8.911 ms (4,3 %), 62/0, grün
7. `routingMetrics` — 8.560 ms (4,1 %), 12/0, grün
8. `rpmWindow` — 8.474 ms (4,1 %), 12/0, grün
9. `auth` — 6.031 ms (2,9 %), 17/0, grün
10. `cancelLedger` — 5.931 ms (2,8 %), 8/0, grün

## Außerhalb von `verify.mjs` (nur per npm-Skript erreichbar)

| ms | Anteil | Status | Einheit | PASS/FAIL |
|---:|---:|---|---|---|
| 4.667 | — | grün | `routing-live` | 13/0 |
| 3.018 | — | grün | `hierarchy` | 48/0 |
| 1.606 | — | grün | `sessions` | 16/0 |
| 1.389 | — | rot | `capabilities` | 34/3 |
| 1.191 | — | grün | `routing-db` | 7/0 |
| 83 | — | grün | `prompt-plan` | 11/0 |
| 75 | — | grün | `docs-architektur` | 14/0 |
| 58 | — | grün | `routing-matrix` | 7/0 |
| 36 | — | grün | `routing-policy` | 8/0 |

## Nicht gemessen

| Einheit | Grund |
|---|---|
| `docker-user-e2e.mjs` (8 Fälle) | braucht Docker; eigener Befehl `npm run test:docker:all` |
| `docker-empty-workspace-e2e.mjs` | braucht Docker |
| `pipeline-docker.mjs`, `pipeline-run.mjs` | Container-/Pipeline-Lauf, kein nativer Test |
| `verify.mjs` | der Runner selbst; seine Kosten sind die Summe der Einheiten |
| `run-all.mjs` | zweiter Runner (e2e + rotation), wird von `run-all-self` geprüft |
| `demo.mjs` | Demo, kein Test mit PASS/FAIL-Vertrag |
| `evidence-s1.mjs` | Evidenz-Skript, braucht Provider-/Daemon-Setup |
| `stub.mjs`, `daemon-fixture.mjs`, `ui-app-loader.mjs`, `docker-user-stub.mjs` | Hilfsmodule, keine eigenständigen Suiten |
| `cleanup-watch.mjs` | kein Test: verlangt Argv (Projekt, Compose, PIDs); ohne Args Exit ≠ 0 |
| `rotation-429.mjs` | läuft 59 ms, schreibt **keine** PASS/FAIL-Zeile; von keinem Runner referenziert (siehe Auffälligkeiten) |

## Auffälligkeiten (jeweils mit Beleg)

1. **`mission` ist rot, nicht langsam:** 18 PASS / 2 FAIL, Exit 1 — deterministisch in
   zwei Wiederholungen am unveränderten Baum. `mission.release_ready`
   (`blocked/blocked/blocked`) und `mission.release_evidence` (7 Schritte, 0 Dateien).
   Das widerspricht dem Doku-Stand „`mission` 20/20“ in `todo.md`; die Doku ist an
   dieser Stelle überholt. Rohlog: `docs/audits/testkette/mission-fails.log`.
2. **`capabilities` ist außerhalb der Pflichtkette rot:** 34 PASS / 3 FAIL, Exit 1,
   in zwei Läufen identisch: `capability.expired_fallback`,
   `capability.expired_no_infinity`, `capability.expired_visible_field`. Die Suite
   läuft nur über `npm run test:capabilities` / `test:sessions`, nicht über `npm test`.
3. **`release` / `release-api`:** 19/1 und 6/0 PASS bei fehlendem `gh` bzw.
   Chromium; als Umgebungslücke eingeordnet, nicht als Testfehler.
4. **`rotation-429.mjs`:** 59 ms, Exit 0, **keine** PASS/FAIL-Zeile. Kein Treffer in
   `package.json` oder `verify.mjs`; die Datei ist damit toter Ballast im Testordner.
5. **`verify.mjs`-Overhead:** Kettensumme 208.593 ms, vom Harness gemessene
   Gesamtlaufzeit 208.616 ms — die Differenz von
   23 ms ist Start-/Messoverhead der Messung, kein Testanteil.
