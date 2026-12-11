# CHANGELOG

Abgeschlossene Arbeit, neueste Version oben. Erledigte Punkte aus `todo.md`
wandern im selben Turn hierher; offene Arbeit bleibt dort. Jede Version ist ein
Anker für das, was tatsächlich im Baum liegt — kein Commit-Zähler.

## Regeln

- **Cut bei 300 Zeilen.** Was hinten herausfällt, zieht unverändert nach
  [`docs/changelog/ARCHIV.md`](docs/changelog/ARCHIV.md). Das Archiv ist
  persistent und wird nie gekürzt.
- **Parallelität:** Kollidieren zwei Arbeiten auf derselben Version, behält die
  erste `x.y.zz`, die nächste bekommt `x.y.zzb`, dann `x.y.zzc`. Der Suffix ist
  Teil der Version und wird hier genannt. Niemand renumeriert im Nachhinein.
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-10):** 2.388 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.388 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.13r — 2026-12-11 — Delegationslücke gemessen statt behauptet

**Zweig `test/anti-happy-path-r2`**, abgezweigt von `main` @ `1c3677f` (#126).
Kein Rebase, kein Push, kein Merge. Eigener Arbeitsbaum.

- **Die Probe war für den Delegationspfad blind.** `closure(start, graph, 3)`
  endete an `orchestrator/turn/run.mjs`; `turn/route.mjs`, `turn/exchange.mjs`,
  `turn/finish.mjs` und `turn/budget.mjs` liegen eine Kante tiefer und hatten
  damit keinen zuständigen Zeugen. Tiefe 6, benannt im Code als Grund. Der
  Bereichsfilter (`--scope`, `GAPS_SCOPE`) zieht die Probe auf einen Teilbaum,
  ohne die Kandidatenwahl zu ändern; der Bericht trägt den Bereich mit (`scope`).
  Die Abdeckungsmessung bekommt 45 s statt 20 s: eine Suite, die unter
  `NODE_V8_COVERAGE` länger braucht, lieferte vorher `0 %` und damit einen
  Hotzone-Wert, der aus einem Timeout entstand.
- **Neue Gate-Suite `gapsOrchestrator` (12 Prüfungen).** Die Frage ist nicht,
  ob `runJob` läuft, sondern ob die Stufe 1 delegieren kann und ob ein Manager
  ohne Kind als Fehler gilt. Erwartung jeweils vor dem Lauf notiert: Werkzeuge
  der Phase `plan` (Delegieren, kein Schreiben), ein `complete` ohne Kind ist
  keine Abnahme (95, Grund „keinen Kind-Job delegiert"), ein erlaubter
  Rollenname legt genau ein Kind an, die Stufe steht danach auf `waiting`,
  fremde Rolle und fehlende Abnahme werden abgelehnt, derselbe Auftrag zweimal
  ergibt ein Kind, und ein Setup-Fehler endet als 97 ohne halben Zustand.
- **Befund zum offenen Delegationsfehler: so nicht reproduzierbar.** Anfrage
  und Werkzeugliste der Stufe 1 wurden abgefangen (`1c3677f`): der Request
  trägt 11 Werkzeuge, darunter `dispatch_job` und `dispatch_jobs`; ein Aufruf
  legt ein Kind an, die Stufe parkt in `waiting`. Die Werkzeugliste wird auf
  diesem Stand nicht leer. `partial` mit Exit 96 kommt aus
  `statusToExit("partial")` — das ist die Aussage des Modells im Contract,
  nicht ein fehlendes Werkzeug. Was bleibt, ist ein stiller Pfad: ein Modell
  mit `supportsTools: false` verliert die Werkzeugliste ohne Trace
  (`llm/request.mjs`), und keine Route prüft das vor dem Aufruf.
- **Registry nachgerechnet, nicht fortgeschrieben:** `gapsOrchestrator` ist die
  39. Gate-Suite, `REGISTRY_MIN` 38 → 39 und 2505 → 2517 (2505 + 12).
- **Mutationsprobe auf `factory/lib/orchestrator/**`:** 13 Mutanten in fünf
  Dateien, 0 überlebt, 0 übersprungen. Repro: `node
  factory/test/gaps-mutation.mjs --scope factory/lib/orchestrator/` (Bereichslauf);
  der beigelegte Bericht ist der gezielte Lauf auf die fünf neuen Module.
  `setup.mjs` 3/3 direkt durch `gapsOrchestrator`; `route.mjs` (4),
  `exchange.mjs` (2), `finish.mjs` (2) und `budget.mjs` (2) nur mittelbar —
  die schnelle Suite blieb grün, erst `workspace-registry.mjs` starb. Das ist
  ein Beleg für eine Abhängigkeit, keine Zusicherung über das Verhalten; die
  Stelle steht deshalb als offener Punkt in `todo.md`, nicht als erledigt.

**Belege:** `gaps-orchestrator` 12/12 PASS, Exit 0. Probe 13 Mutanten,
`survived 0`, `skipped 0`, 93 s, Bericht
`docs/audits/testkette/gaps-mutation.json`. `node --check` auf alle drei
geänderten Testdateien. **Nicht gelaufen:** `npm test`, `test:deep`, Browser.

## 0.0.13q — 2026-12-11 — Fokus-Schwelle hört auf, sich selbst zu bestätigen

**Zweig `fix/fokus-schwelle`** (PR gegen `main`), abgezweigt von
`fix/fehlerklassen` @ `96203a1`; kein Rebase, kein Force-Push.
Repariert sind die Funde aus der Fremdprüfung der Relation-Schwelle.

- **Der Anker ist ein eigener Wert.** `agent_context_state.threshold_base` hält
  den Grundwert; `threshold` bleibt die gelernte Ableitung für Anzeige und
  Leser. Vorher war `threshold` beides — Vorlage und Ergebnis. Die Schwelle
  hörte damit ihr eigenes Echo, und jeder Aufruf ohne neue Daten drehte sie
  weiter in Richtung Pool. Bestandszeilen bekommen den Anker in `migrate.mjs`
  einmalig aus `threshold` (nullable, idempotent, kein Umbau bei zweitem Start).
- **Ein Reviewer ist nicht seine eigene Vergleichsmasse.** `poolBaseline`
  schließt `observer_id = ?` aus. Gibt es keinen Pool, wird keine Quote
  erfunden: `null` statt Default 0,15.
- **Schrumpfung statt roher Quote.** `rate = (confirmed + k · poolQuote) /
  (reported + k)` mit `k = 13`. Herleitung im Code-Kommentar: eine Meldung mit
  einem Treffer, Schwere 5, Pool-Quote 0,15 ergibt `k = 13` → `focus 0,838`
  (Stufe 0), `k = 5` → `1,529` (Stufe 1), `k = 0` → `4` (Stufe 3).
- **Duplikate bewegen nichts.** `refreshObserverFocus` läuft erst nach
  `if (recorded.length)`. Ein Lauf, der nur Wiederholungen liefert, liest den
  gespeicherten Stand und schreibt ihn nicht neu.
- **Fünf Prüfungen halten das fest** (`relation` 38 → 43):
  `focus.pool_excludes_observer`, `focus.single_observation`,
  `focus.stable_repeat`, `focus.anchor_stable`, `focus.duplicate_no_drift`.
  `nativeSum` 2500 → 2505 (`npm run registry:record`).
- **Fremdprofil entfernt.** `factory/memory/user-profile.md` beschrieb ein
  anderes Projekt (Siedlungsspiel, C11/raylib, fremde Hardware). Kein Code liest
  die Datei; der Verweis in `factory/MEMORY.md` ist mitgelöscht. Die Historie
  bleibt unverändert.
- **Zwei Wahrheiten zusammengeführt.** README sagte „Tiefenabnahme nicht grün“,
  der Changelog meldete PASS-Zahlen. Beide nennen jetzt den Stand dieses Laufs,
  samt vier Umgebungs-Skips. `docs/ARCHITEKTUR.md` trägt die neuen
  Zeilenzahlen.

**Belege:** `npm test` → `GATE pass`, 895/895, `test:docs` Exit 0. `test:deep`:
2396/2396 PASS, 0 FAIL, `not_run` 0, 185,2 s — **Exit 1**, weil
`skip=4` und damit `run=incomplete`; es fehlt ein Chromium-Binary, nicht ein
Prüfergebnis. Die vier Teile (`responsive`, `releaseLock`, `poolUi`,
`releaseApi`) sind deshalb als offen geführt, nicht als grün.

## 0.0.13p — 2026-12-10 — Fehlerklassen: der Verlauf bleibt, der Sitz stimmt

**Zweig `fix/fehlerklassen`** (PR #124), abgezweigt von `main` @ `59917a7`
(#122); #123 ist als Merge nachgezogen, kein Rebase, kein Force-Push.
Repariert sind die Funde aus dem Suchlauf „Fehlerklassen von heute“.

- **Sitz statt ID, auch beim Aufrufer.** `TeamGrowth.jsx` reicht `slot` als
  `seat` durch, `assignPortraits` liest `seat ?? slot`; `portraits` 33 → 36
  (zwei `team-lead`-Instanzen, gedrehte IDs, Zeilen mit `slot`).
- **`session-api` 39 bleibt 39.** Der Capability-Refresh am offenen Stub ist
  strikt 200; der 502-Fall bleibt der eigene Fall nach geschlossenem Stub. Kein
  Oder mehr, kein echtes Netz (`NVIDIA_BASE_URL` zeigt auf den Stub).
- **`deleteSession` löscht keine Historie mehr.** `agent_work_telemetry.job_id`
  und `progression_ledger.ref_id` werden auf NULL gesetzt, die Zeilen bleiben.
  `job_id` ist in der DDL nullable; `migrate.mjs` baut Bestands-DBs per
  Tabellen-Rebuild um (ALTER TABLE kann NOT NULL nicht entfernen).
  `session-lifecycle` 29 → 30.
- **`agents_delete_skills` löscht nur noch `agent_skills`.** `skill_impulses`
  bleibt als Lernbeleg stehen.
- **`rebuildModelScores()` löscht keine `model_scores`-Zeile mehr.** `stale = 1`
  markiert eine Zeile ohne Ledger-Basis, `writeLedgerScore()` setzt `stale = 0`;
  `loadScores()` filtert `stale = 0` — dieselbe Rangfolge wie vorher.
- **Eine Ableitung für die Tiefenmenge.** `metrics/sync.mjs` las 112 (alle
  Tiefen-Suiten), der Wächter 86 (Nicht-Gate + Rotation + 1). Nach dem Merge
  von #123 gibt es genau eine Formel: `measureRegistry` in `runner-gate.mjs`,
  gelesen von Wächter, `registry:record` und `metrics/sync.mjs`.
- **`noteDropHigh` hat einen Leser.** Gezählt werden die echten verworfenen
  Hochgewichts-Notizen aus `session.digest` (`droppedHigh`) statt eines
  Literals `null`; `weights` 41 → 43.
- **Leere Kommazeile** in `suites.mjs` entfernt; `nativeSum` 2461 → 2464.
- **`portraits` ist Gate-Teil.** `EXPECTED.portraits = 36` (im Lauf gemessen),
  38. Gate-Suite, `nativeSum` 2464 → 2500; `npm test` läuft **890/890**. Vorher
  lief die Suite nur per npm-Skript und war in keinem Lauf.
- **`skill_impulses` bleiben beim Session-Delete** stehen und verlieren nur
  `job_id` — derselbe Weg wie Telemetrie und Ledger; `session-lifecycle` prüft
  die Zeile mit `job_id = NULL`.
- **Doku berichtigt:** README (intake 96 aus `EXPECTED.intake`, Gate-Zahl als
  Verweis statt Handzahl), `MILESTONES.md` (Anker `orchestrator.mjs:700`),
  `docs/audits/weights/01-routing.md` (kein Löschpfad mehr, `stale`),
  `docs/ROADMAP.md` (Registry-Zahlen historisch datiert), `docs/ARCHITEKTUR.md`
  (Zeilenzahlen).

**Belege:** `npm test` → `GATE pass`, 890/890, `test:docs` grün. `test:deep`:
2391/2391 PASS, 0 FAIL, `not_run` 0, Rotation vollständig — Exit 1 nur wegen vier
Chromium-Suiten (`responsive`, `releaseLock`, `poolUi`, `releaseApi`), denen in
dieser Umgebung Systembibliotheken fehlen (`libX11`, `libXcomposite`, `libXdamage`
u. a.). Das ist ein Umgebungs-Skip, kein Fehlschlag.
## 0.0.13o — 2026-12-10 — Der Waechter unterscheidet Verlust und Zuwachs

**Der Befund:** `factory/test/verify.mjs:662` verglich die gemessene Summe mit
`nativeSum !== REGISTRY_MIN.nativeSum`. Wuchs der Baum um Pruefungen, war die
Pruefung rot und der Text sagte „eine Suite oder ihre Pruefungen sind
verschwunden" — obwohl nichts verschwunden war. Auf `main` nach #121 gemessen:
**2460** gegen Soll 2438, also `FAIL registry.shrunk` und `GATE fail` in einem
Lauf, der 851/851 gruen war.

**Die neue Regel** (`factory/test/runner-gate.mjs`, `checkRegistry`):

| Richtung | Antwort |
|---|---|
| unter dem Soll | echter Verlust: Gate rot, `FAIL registry.shrunk` mit der Differenz in Pruefungen (bzw. Suiten bei `gate`/`deep`) |
| ueber dem Soll | kein Fehler: Lauf gruen, `WARN registry.stale` mit alter und neuer Zahl und dem Hinweis `npm run registry:record` |

Die Registry fuehrt nur Summen, keine Pruefzahl je Suite. Der Fehlertext nennt
deshalb den Hinweis, der ohne Einzelzahl traegt: faellt nur die Summe, prueft
eine vorhandene Suite weniger; faellt auch `gate` oder `deep`, fehlt ein
Registry-Eintrag.

**Ein Werkzeug statt Handarbeit:** `npm run registry:record`
(`factory/tools/registry-record.mjs`) rechnet den Stand mit `measureRegistry`
und schreibt ihn nach `REGISTRY_MIN` in `factory/test/suites.mjs`, dazu eine
Kommentarzeile mit Datum, alter und neuer Zahl. Die Kommentarhistorie bleibt
stehen und wird nur ergaenzt. Ohne Unterschied schreibt das Werkzeug nichts.

**Zwei Faelle in der Registry-Suite** (`gate-probe.mjs`, jetzt 18 statt 16):
`gate.registry_shortfall_is_red` (2455 gegen 2461 -> rot, `registry.shrunk`,
„6 Pruefungen" genannt; 36 Gate-Suiten -> „fehlt ein Registry-Eintrag") und
`gate.registry_growth_warns_only` (2470 gegen 2461 -> gruen, eine
`registry.stale`-Zeile mit beiden Zahlen). Die Probe laeuft vor jedem Gate- und
Tiefenlauf und zaehlt nicht in `EXPECTED`; die Summe bleibt bei 2461.

## 0.0.13n — 2026-12-10 — Die Basis ist nachgezogen, die Arbeit ist reviewbar

**Der Zweig stand seit dem Merge von #119 auf `c613131`.** #121 (`e46106b`)
war nicht drin. Jetzt ist `main` gemergt (kein Rebase, kein Force-Push):
`factory/test/suites.mjs` fuehrt `EXPECTED.hooks` mit **71** aus #121 (22 neue
Shell-Faelle), nicht mit den alten 49.

**Zwei Kollisionen, beide von Hand aufgeloest.** Git hat `suites.mjs`
textlich sauber zusammengefuehrt; kollidiert hat der Inhalt:

| Stelle | vorher (Zweig) | #121 / `main` | jetzt |
|---|---|---|---|
| `EXPECTED.hooks` | 49 | 71 | **71** (von `main`) |
| `REGISTRY_MIN.nativeSum` | 2439 | 2438 (stale) | **2461** (gemessen) |

`main` hat `EXPECTED.hooks` auf 71 gezogen, `nativeSum` aber bei 2438 gelassen.
Der Waechter meldet dort 2460 gemessen gegen 2438 erwartet. Hier steht die
Summe aus dem Gate-Lauf nach dem Merge: 2439 (eigene Nachtraege) + 22
(Shell-Faelle) = 2461. Kein Deckel, keine Senkung.

**Gates auf dem neuen Stand:** `npm test` 852/852, `GATE pass`; `test:deep`
2388/2388, `run=complete`; `test:docs` Exit 0. `factory/lib/hooks.mjs` und
`factory-tool.mjs` sind aus #121 uebernommen, nicht angefasst.

## 0.0.13m — 2026-12-10 — Die Oberflaeche wird angesehen, der Sollwert kommt aus dem Baum

**Vier Auflagen aus dem Audit, vier Belege**

- **Das Gilden-Panel ist mit echtem Daemon angesehen.** Wegwerf-DB, ein
  Pool-Modell: 30 Sitze, 17 Rollen. Jeder Sitz traegt Rolle und Portraet, kein
  Sitz ist leer, und 30 Sitze haben 30 verschiedene Namen und 30 verschiedene
  Bilder. `runner` sitzt auf Sitz 19 (`Zephiel`, `/ui/agent-runner.png`).
  Belege: `docs/audits/ui/2026-12-10-1210358-guild-panel.png`,
  `…-guild-full.png`, `…-runner-seat.png`.
- **Zwei Sitze trugen das falsche Gesicht — in der Datenschicht.**
  `assignPortraits` sortierte nach Identitaets-ID. Damit bekam eine zweite
  Instanz derselben Rolle das Rollengesicht, und der niedrigste Sitz bekam ein
  fremdes. Jetzt sortiert die Zuweisung nach Sitz. Die Rolle `runner` hatte
  ausserdem kein Profil und zeigte den nackten Rollennamen; sie hat jetzt das
  Profil `Reserve`.
- **`prompt-plan` rechnet den Sollwert aus dem Baum.** Anzahl und Hash standen
  als Handwert im Test (zuletzt 40 Rollen, `878dab4b…`). Jetzt liegt der
  Sollwert je Rolle in `factory/test/prompt-baseline.json`, berechnet von
  `factory/tools/prompt-baseline.mjs` (`npm run prompt:baseline`); ein
  Fehlschlag nennt die Rolle statt einer Zahl.
- **Der 502-Test nimmt keinen fremden Port mehr.** Er lief gegen `lmstudio`
  (127.0.0.1:1234). Bei geschlossenem Port holte er in Wahrheit die echten
  `/models` von `api.nvidia.com` — der Endpunkt ist oeffentlich, der Test
  bewies also nichts. Jetzt zeigt `NVIDIA_BASE_URL` auf den Stub der Suite;
  die Suite schliesst den Stub, kappt alle Verbindungen, und die Route
  antwortet `502 capabilities.unreachable` mit `ECONNREFUSED` auf einem Port,
  den die Suite selbst hielt.
- **`planStepFields` ist im Prozess invalidierbar.** Der Katalog-Cache hing an
  nichts; jetzt an Pfad, Groesse und mtime (Nanosekunden).
  `plan.catalog_cache_invalidates` schreibt den Katalog um und liest die neue
  Feldliste im selben Lauf.
- **Die Pool-Zeile nennt jetzt die Rolle.** Vorher stand dort nur Provider und
  Modell; die Rolle lag im Tooltip, „jeder Sitz mit Rolle“ war im Bild also
  nicht belegt. `portraits` prueft zusaetzlich, dass der niedrigste Sitz je
  Rolle das Rollengesicht traegt und kein Sitz ein Gesicht teilt (33).

Gate 37 Suiten, 852/852, `GATE pass`; `test:deep` 2366/2366, `run=complete`.
`factory/lib/hooks.mjs` und `factory-tool.mjs` bleiben unberuehrt (fremde
Arbeit auf `fix/git-filter-tokens`).
