# Inventar der Testkette — Ist-Stand

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> weiter getrackt: die Hygiene-Branch (#99) hat sie ausdrücklich als Quelle
> eingetragen, weil fünf Dokumente sie zitieren. Die geprüften Kernzeilen des
> alten Laufs stehen zusätzlich in `docs/audits/testkette/beleg/metrik-quelle.txt`.


> **Hinweis (2026-12-06, nach dem Runner-Umbau):** Dieses Inventar beschreibt den
> **alten** 509-Zeilen-Runner. Die Zeilenverweise auf `verify.mjs` sind historisch;
> die aktuelle Kette steht in `factory/test/suites.mjs` + `factory/test/verify.mjs`
> (376 Zeilen) + `factory/test/runner-gate.mjs` (29 Zeilen), Messung in
> `runner-messung.md`. Die Zahl 762 in Abschnitt A/E war
> falsch (Rotation vergessen) und ist auf 771 korrigiert.

Stand: 2026-12-06, dieser Arbeitsbaum (`ef9e6f3`), Node v24.22.1, `npm ci` ausgeführt.
Zählbasis: `factory/test/*.mjs` = **58 Dateien**, **14.077 Zeilen** (`wc -l`).
Legende Voraussetzungen: `D` = startet `factory/server.mjs`, `S` = eigener HTTP-Stub
(`http.createServer`), `P` = `@playwright/test`, `G` = echtes `git`, `F` = nur
Dateisystem/Temp. Belege je Zeile: Spalte „Beleg“.

## A. Nativer Pflichtlauf (`npm test` → `factory/test/verify.mjs`)

`verify.mjs` war 509 Zeilen lang (alter Stand, vor dem Umbau) und ruft **32 Suiten**
über `run(name, script, env, timeout)` auf (`grep -c '^const .* = run(' = 32`), dazu `rotation.mjs` neunmal (eine
Fallnummer je Aufruf) und den SELF-Block (`rotation-state`, `run-all-self`). Das sind
**35 verschiedene Dateien** mit **10.290 Zeilen**.

| Suite | LOC | Aufruf in verify | Vorauss. | erwartete PASS | beweist (Kopfkommentar) |
|---|---:|---|---|---:|---|
| `hooks.mjs` | 216 | `:138` | F, `node`-Subprozess | 49 | Rollenmatrix, Pfadgrenzen, Runtime-Schutz, Freigaben, IDE-Adapter |
| `patches.mjs` | 398 | `:146` | F | 67 | Vertrag der atomaren Patch-Schnittstelle, Temp-Roots, kein Netz |
| `graph.mjs` | 207 | `:156` | F + DOM-Shim | 22 | echter `factory/ui/graph.js` gegen Mini-DOM, Delegationskanten |
| `patch-api.mjs` | 177 | `:166` | D, F | 22 | HTTP-Abnahme der Patch-Schnittstelle, Plan-Fingerabdruck, fremder Origin |
| `domain.mjs` | 50 | `:175` | F | 14 | reine Domänenregeln ohne HTTP/DB/Browser |
| `releases.mjs` | 217 | `:184` | F, G | 20 | Release-Gate mit temporärem Repo und Bare-Remote |
| `release-api.mjs` | 172 | `:192` | D, P, Port **7814** | 18 | Release-Daemon + Chromium |
| `e2e.mjs` | 1342 | `:201` | D, S, MCP-stdio, Port **7799** | 80 | Stub→Daemon→Job→Contract, Board/Ping/Rollenmodus/Routing/MCP |
| `model-pool.mjs` | 512 | `:212` | D, S | 62 | Pool-Normalisierung, Katalog vs. Auswahl, Gewicht, HTTP |
| `model-pool-ui.mjs` | 588 | `:219` | D, S, DOM-Shim | 35 | echter Drawer-Code (`app.js`, `config.js`) gegen `/models`-Stub |
| `weights.mjs` | 117 | `:229` | F | 40 | Skalen, Notizrang, Prompt-Budget, Eskalation, Kennzahlen |
| `routing-fallback.mjs` | 106 | `:239` | S | 6 | eine Rangfolge; Fallback = zweitgerankter Kandidat |
| `routing-keyless.mjs` | 135 | `:249` | S | 7 | `auth:'none'` ist gleichberechtigter Kandidat |
| `routing-cooldown.mjs` | 137 | `:256` | S | 4 | gesperrter Key beendet den Versuch nicht (A2) |
| `job-ledger.mjs` | 124 | `:265` | F, Temp-DB | 11 | `model_scores` abgeleitet, `contractRejectRate` als Dimension |
| `contract-advance.mjs` | 167 | `:274` | D, S, Port **7821** | 8 | erster `invalid_contract` verlässt die Kette |
| `contract-gate.mjs` | 140 | `:283` | F, Temp-DB | 26 | Evidenz auflösbar, Warnungen schlagen durch, Blatt-Regel |
| `routing-exhausted.mjs` | 146 | `:292` | D, Port aus freiem Port | 8 | kein Key = Exit 3, kein Codefehler |
| `mission-orphan-stage.mjs` | 109 | `:301` | F, Temp-DB | 7 | verwaiste Stufe blockt den nächsten Advance |
| `cancel-ledger.mjs` | 169 | `:310` | D, S | 8 | Abbruch terminal, Ledger-Eintrag, kein Modellwert daraus |
| `route-provenance.mjs` | 224 | `:319` | D, S | 8 | Trace nennt den echten Grund, auch ohne Wechsel |
| `release-lock.mjs` | 294 | `:328` | D, G-Shim, Port **7826** | 10 | Health antwortet während Snapshot, Budget bricht mit Grund ab |
| `auth-routes.mjs` | 238 | `:337` | D, Token | 17 | exponierter Bind ohne Token startet nicht, 403/201 |
| `routing-metrics.mjs` | 174 | `:346` | D | 12 | P0-Kennzahlen in `/api/routing` und UI |
| `rpm-window.mjs` | 284 | `:355` | D, S | 12 | Wartezeit folgt dem 60-s-Fenster, harte Grenze endet mit Exit 3 |
| `mission-markers.mjs` | 225 | `:364` | F, Temp-DB | 16 | Compare-and-Set in `blockMission()` |
| `job-input.mjs` | 264 | `:373` | D | 18 | Tür validiert (400/404 mit `feld`), keine Job-Zeile bei Reject |
| `release-approve.mjs` | 252 | `:382` | D, G | 13 | Approve-Handler über echtes HTTP, Bare-Remote-Push |
| `session-api.mjs` | 318 | `:391` | D, S, Port **7806** | 32 | Session-Manager über echte HTTP-API |
| `idle-channel.mjs` | 313 | `:400` | F, Temp-DB | 44 | Inbox, Wake, Abbruch-Kaskade, Scope-Replan |
| `mission.mjs` | 164 | `:409` | F, Temp-DB | 20 | Missionsstufen, Evidenz, Rollen-Gate, Abbruch |
| `delegation-loop.mjs` | 683 | `:418` | D, S, Port **7814** | 39 | Idle-Manager wird geweckt; vierstufige Kette über HTTP |
| `rotation.mjs` | 370 | `:430` (9 Fälle) | je Fall wechselnd, teils D/S | 9 | neun integrierte Fälle über DB/Routing/Session/Hierarchie/Mission |
| `rotation-state.mjs` | 84 | SELF `:441` | F, `node:sqlite` | 5 | Selbsttest der Rotation-Mechanik |
| `run-all-self.mjs` | 45 | SELF `:441` | F, Kindprozesse | 2 | Fehlerpfad von `run-all.mjs` (E2E rot, Rotation startet trotzdem) |

Summe der Erwartungen: **771** (`native_expected`, alter Stand `verify.mjs:486-488`:
764 aus `EXPECTED` ohne Docker/Leer-Katalog + 7 aus `SELF_EXPECTED`; die 9
Rotationsfälle stecken in `EXPECTED.rotation`).

### Docker-Block (nur `--docker` / `--docker-only`)

| Suite | LOC | Aufruf | Vorauss. | Erwartung |
|---|---:|---|---|---|
| `docker-user-e2e.mjs` | 1055 | `verify.mjs:459` (8 Fälle) | Docker, P, `docker-user-stub.mjs` | 8 |
| `docker-empty-workspace-e2e.mjs` | 203 | `verify.mjs:469` | Docker, P | 1 |

## B. Nur npm-Skript, **nicht** im Pflichtlauf

Gemessen in diesem Lauf (einmalig, sequenziell, `timeout 120`):

| Suite | LOC | Skript | Vorauss. | PASS/FAIL | ms | beweist |
|---|---:|---|---|---|---:|---|
| `routing-policy.mjs` | 119 | `test:routing` | F | 8/0 | 101 | Skaleninvarianz, Scope-Gewichte, Rang-Stabilität |
| `routing-matrix.mjs` | 115 | `test:routing` | F | 7/0 | 89 | statische Routing-Matrix, Arbeitsreihenfolgen |
| `routing-db.mjs` | 54 | `test:routing` | F, Temp-DB | 7/0 | 1377 | gelernte Modellbewertung mit isolierter DB |
| `routing-live.mjs` | 261 | `test:routing` | D, S, Port **7804** | 13/0 | 6417 | Routing-E2E gegen lokalen Stub (Spread, Contracts, Release-Kanal) |
| `capabilities.mjs` | 315 | `test:capabilities`, `test:sessions` | F, Temp-DB | **34/3** | 1529 | Capability-Registry, Expiry, Compression-Rebudget — **rot**: `capability.expired_fallback`, `capability.expired_no_infinity`, `capability.expired_visible_field` |
| `sessions.mjs` | 104 | `test:sessions` | F, Temp-DB | 16/0 | 1552 | Session-Kontext gewichtet, persistent, hart budgetiert |
| `hierarchy.mjs` | 302 | `test:hierarchy` | F, Temp-DB | 48/0 | 3191 | Orchestrator→Department→Teamlead, keine Ebene überspringen |
| `docs-architektur.mjs` | 403 | `test:docs` | F | 14/0 | 116 | Anker-Check `docs/ARCHITEKTUR.md` gegen den Baum |
| `prompt-plan.mjs` | 120 | `test:prompt-plan` | F | 11/0 | 70 | `promptPlan()` im Rollenaufbau, P0 nie gekürzt |

Summe dieser neun: **158 PASS, 3 FAIL, ~14,4 s**. Keine davon läuft in `npm test`.
Das ist keine Redundanz, sondern eine **Abdeckungslücke des Pflichtlaufs** — mit
Ausnahme von `capabilities.mjs`, dessen drei Fehlschläge vorbestehend und außerhalb
des Gates sind.

## C. Hilfsmodule und manuelle Skripte (keine eigenständigen Suiten)

| Datei | LOC | Rolle | Beleg |
|---|---:|---|---|
| `daemon-fixture.mjs` | 76 | Daemon-Lebenszyklus für Rotationsfälle, freier Port, Temp-Datenverzeichnis | `startDaemon` |
| `stub.mjs` | 74 | persistenter OpenAI-kompatibler Stub (Port 7810, `STUB_PORT`) | `:5` |
| `ui-app-loader.mjs` | 27 | ESM-Loader `/ui/*.js` → echte Dateien, kein Code kopiert | Kopf |
| `cleanup-watch.mjs` | 43 | Notfall-Cleanup des Docker-E2E, detached | `docker-user-e2e.mjs:20` |
| `docker-user-stub.mjs` | 180 | Stub für Container, `host.docker.internal` | Kopf |
| `rotation-429.mjs` | 173 | **kein** toter Test: wird dynamisch als Fall `429-fallback-persisted` importiert | `rotation.mjs:255` |
| `run-all.mjs` | 30 | E2E+Rotation-Runner, nur vom Selbsttest benutzt | `run-all-self.mjs` |
| `demo.mjs` | 100 | manuelles Demo-Seeding, Port 7718/7810 | `package.json:62` |
| `pipeline-docker.mjs` | 242 | manueller Docker-Smoke | `package.json:61` |
| `evidence-s1.mjs` | 220 | erzeugt `docs/evidence/S1/` | `package.json:42` |
| `pipeline-run.mjs` | 191 | reproduzierbarer Pipeline-Smoke (Port 7803) | siehe Waisen |

## D. Waisen

**`pipeline-run.mjs` (191 LOC)** — keine Referenz in `package.json`, `verify.mjs`
oder einer anderen `.mjs`-Datei (`grep -rn "pipeline-run" --include=*.mjs --include=*.json
--include=*.md .` → 0 Treffer). Einziger echter Waise im Baum. `[VERMUTUNG]` Er war
einmal als manueller Lauf gedacht; ohne Aufrufer ist er toter Ballast, der bei
API-Änderungen still verrottet.

Kein Waise: `rotation-429.mjs` (dynamischer Import in `rotation.mjs:255`),
`cleanup-watch.mjs` (Docker-Helfer), `run-all.mjs` (vom Selbsttest gefahren),
`docker-user-stub.mjs` (Container-Helfer).

## E. Widersprüche zwischen Doku und Code (Zahlen)

| Aussage | Quelle | tatsächlicher Code | Status |
|---|---|---|---|
| native Summe **742** | `README.md` (Test-Abschnitt, alt) | `native_expected = 771` (wird in `verify.mjs` aus `suites.mjs` berechnet) | korrigiert |
| native Erwartung **746** | `MILESTONES.md`, Abschnitt „Dieser Auftrag: ein Gewichtssystem statt fünf Zahlenzoos“ | dito 771 | korrigiert |
| native Erwartung **768** | `MILESTONES.md`, „Standardlauf nach UI-/Gate-Batch (2026-12-06)“ | dito 771 | korrigiert |
| 731 PASS / 3 FAIL, 222 s | `README.md` (alt) | gemessen 06.12.2026: 756 PASS / 4 FAIL, 214 s | überholt |
| 736 PASS / 2 FAIL, Exit 0 | `todo.md` (alt) | dito | überholt |

`[VERMUTUNG]` Die Zahlen sind nach dem letzten Suite-Zuwachs (`sessionApi=32`,
`idleChannel=44`, `delegation=39`, `rotation=9`) nicht nachgezogen worden. Belegen
lässt sich nur die Rechnung im Code, nicht der letzte Gesamtlauf.

## F. Offene Punkte (für Batch 2)

1. **[historisch, erledigt]** `npm test` fuhr 35 Dateien **sequenziell**; der neue
   Runner fährt sie parallel (`--jobs`, Default 4). Die neun Suiten aus Abschnitt B
   (158 Prüfungen) fehlen weiterhin im Gate — das ist Abdeckung, nicht Redundanz.
2. **[erledigt]** Sieben Suiten binden **feste Ports**: `e2e` 7799,
   `contract-advance` 7821, `delegation-loop` 7814, `release-api` 7814,
   `release-lock` 7826, `routing-live` 7804, `session-api` 7806 (dazu
   `pipeline-run` 7803 außerhalb des Gates und `demo` 7718/7810 manuell).
   `delegation-loop.mjs:138` und `release-api.mjs:10` teilen sich **7814** —
   der Runner sperrt sie über `port-7814`; `e2e`/`patch-api` über `tmp-root`,
   die neun Rotationen über `rotation`.
3. **[erledigt]** `verify.mjs` trug pro Suite einen 8–10-zeiligen
   Copy-Paste-Block (`run(...)` + Erwartungsvergleich + Zähler +
   `console.error`), 32 Blöcke, ~430 Zeilen. Die Tabelle steht jetzt in
   `suites.mjs`; ein `run()`-Block bleibt im Treiber.
4. `package.json` hat 55 Skripte, davon mehrere Ketten, die Einzelskripte
   duplizieren (`test:patches` ⊃ `test:graph`, `test:sessions` ⊃ `test:capabilities`,
   `test:native` = `test`). Keine dieser Ketten ist kaputt; sie sind nur eine
   zweite Wahrheit über denselben Lauf.
