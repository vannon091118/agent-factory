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

## 0.0.13s — 2026-12-11 — Leere Catches brauchen einen Grund

**Zweig `fix/schlagwort-und-cvar`** (PR #127), aufbauend auf `03c0e25`.

- **Neuer Gate-Test `catch-hygiene.mjs`.** Scannt `.mjs`/`.js`/`.jsx` ohne
  `factory/ui-dist/` (Build-Ausgabe), findet 215 leere `catch {}` und
  `catch (e) {}` und verlangt in derselben Zeile oder der Zeile darüber einen
  Kommentar mit Grund. Rot nennt Datei und Zeile. Suite `catchHygiene`,
  `EXPECTED` 2, Gate 39 → 40.
- **Triage.** 87 Produktivstellen, 125 in `factory/test/`, 3 im
  Doku-Experimentcode; 1 Produktiv- und 8 Teststellen hatten schon einen Grund.
  Produktiv: Aufräumen (Rollback, `close`, `kill`, `unlink`), tolerierte
  Bestands-/Sondenfehler (JSON, URL, optionale Verzeichnisse) mit benanntem
  Grund; 0 geloggt; 3 als `// GEPRUEFT:` markiert und offen gemeldet
  (`ui/store.js:145` Abonnent, `orchestrator/pool.mjs:170` Scoring-Probe,
  `ui/events-client.js:250` Event-JSON). Testcode: `// Testaufbau: Fehler
  absichtlich ignoriert`.
- **Keine Verhaltensänderung.** Nur Kommentare und ein neuer Test; kein
  `throw`, kein neuer Logger, keine neue Abhängigkeit.
- **CVaR-Entscheidung sichtbar gemacht.** `analytics/risk.mjs` nennt beide
  Zahlen (Code 36 als Empfehlung, Lauf vom 11.12.2026: stabil ab 37,
  `docs/audits/analytics/cvar-stichprobe.md`), `todo.md` führt die offene
  Entscheidung. Kein Code geändert.
**Belege:** `npm test` → `GATE pass`, 909 von 909, Exit 0. `npm run test:docs`
Exit 0. `npm run test:deep`: 2415/2415 PASS, 0 FAIL, `skip=4` (Chromium fehlt),
`run=incomplete`, Exit 1. `registry:record`: gate 40 · deep 86 · nativeSum 2524.

## 0.0.13r — 2026-12-11 — Schlagworte treffen Wörter, CVaR misst ohne Voraussetzung

**Zweig `fix/schlagwort-und-cvar`** (PR gegen `main`), abgezweigt von
`fix/fokus-schwelle` @ `e891a57` (PR #125); Stapel auf #124 und #125, kein
Rebase, kein Force-Push. `main` (`1c3677f`, #126 Orchestrator-Module) ist per
Merge nachgezogen; der Merge lief ohne Konflikt, die Registry-Zahlen kommen aus
`npm run registry:record` und die Zeilenzahlen aus `test:docs`. Repariert sind
drei bestätigte Fehler, kein Umbau.

- **Schlagwortsuche trifft Wörter, keine Buchstabenfolgen.** `classify.mjs`,
  `match.mjs` und `selectSkillSpec` nutzten `haystack.includes(w)`. Damit traf
  „Ergebnisse“ das Kürzel `sse`, „Projekt“ traf `pr`, „digitale“ traf `git`,
  „Prozessen“ traf `sse` — fast jeder deutsche Satz mit Projekt, Problem,
  Prozess oder Prüfung landete in `release` oder `backend`. Neuer Helfer
  `matchesKeyword` in `skills/shared.mjs`: kurze Kürzel (`pr`, `sse`, `ui`,
  `db`, `api`, `jsx`, `svg`, `css`) treffen nur als eigenes Wort oder in
  Großschreibung; ab vier Zeichen ist ein Wortanfang erlaubt (`prüf` trifft
  „Prüfung“), mitten im Wort trifft nichts.
- **Der `progression`-Fixture war ein Opfer des Fehlers.** `job-ed-warn` hieß
  `Pruefe` und bekam seinen zweiten Skill nur, weil `pr` in `Pruefe` steckte.
  Der Auftrag heißt jetzt `Prüfe die Abnahme`; der Editor bekommt weiter zwei
  Skills, aber aus `prüf` und `abnahme`.
- **CVaR-Stabilität misst unabhängig von der Schwelle.** `cvarStability` reichte
  `CVAR_MIN_SAMPLES` an `cvarLowerTail` durch; unter 36 gab es nie einen Wert,
  „stabil ab 36“ war damit die Voraussetzung der Messung. Jetzt eigener
  Mindestwert `CVAR_STABILITY_MIN_SAMPLES = 1`, `stableFrom` ist Ergebnis. Der
  neue Lauf misst stabil ab n = 37, nicht ab 36. 36 bleibt als Empfehlung
  stehen und liegt damit einen Lauf unter der Messung.
- **Wilson-Beschriftung richtiggestellt.** 1,96 ist 97,5 % einseitig, nicht
  95 % (das wären 1,645). Der konservative Wert bleibt; Kommentar und
  Systembeschreibung nennen die richtige Schranke.
- **Tests:** `skills` 39 → 44 PASS-Zeilen (vier Sätze aus dem Befund ohne
  backend/release, drei echte Treffer, Wortgrenze, Wortanfang bei Stammform),
  `analytics-risk` 17 → 21 (`stableFrom = 12`, `null` bei Schwankung, CVaR
  unter 36 mit eigenem Mindest-n), `analytics-tail` prüft die unabhängige
  Messung statt der alten Zirkularität. `npm run registry:record`:
  nativeSum 2505 → 2522 (gemessen auf dem gemergten Stand; +8 aus diesem
  Zweig, der Rest aus #126), Gate-Suiten 38 → 39 (`orchestratorModule`).
- **Docs:** `docs/audits/analytics/cvar-stichprobe.md` neu erzeugt, mit dem
  Satz zur zirkulären Altmessung und n = 37;
  `docs/SYSTEMBESCHREIBUNG.md` beschreibt die unabhängige Messung und die
  Wilson-Schranke; `docs/ROADMAP.md` trägt `0.0.13r`.

**Belege auf `1c3677f` + diesem Zweig:** `npm test` → `GATE pass`, 907/907,
Exit 0. `npm run test:docs` Exit 0 (Doku-Kanon grün, `docs/ARCHITEKTUR.md`
gegen die Dateien geprüft). `npm run test:deep`: 2413/2413 PASS, 0 FAIL,
`skip=4` (Chromium fehlt), `run=incomplete` und Exit 1 aus diesem Grund — die
vier Skips sind Umgebung, kein Prüfergebnis.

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
