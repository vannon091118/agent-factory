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
  Nach `z` ist die Buchstabenreihe zu Ende: der nächste Schnitt ist die nächste
  Patchstelle (`0.0.14`), kein Doppelbuchstabe, keine dritte Stelle.
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.
- **Zeilenanker sind Momentaufnahmen.** Jede Angabe `Datei:Zeile` gilt für den
  Commit, der den Eintrag erzeugt hat, nicht für den heutigen Kopf; wer einen
  Mechanismus prüft, liest die Datei.

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-10):** 2.388 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.388 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.17b — 2026-12-12 — Der Druck senkt den Knopf, statt ihn zu verschieben

**Zweig `fix/symbolklick-navigation`**, abgezweigt von `origin/main` @ `0ddcf95`
(`0.0.16`). Eigenes Arbeitsverzeichnis, eigener Zweig. Kein Force, kein Merge,
kein `--no-verify`, keine neue Abhaengigkeit; `factory/lib/orchestrator.mjs`
bleibt Fassade und unberuehrt.

- **Die Figur bleibt, wo sie ist.** Die globale Regel `button:active` setzte
  `transform: translateY(1px)` und damit das ganze `transform` neu. Jeder Knopf,
  der sich per `transform` selbst zentriert, verlor diese Zentrierung beim
  Druecken: die Figur der Buehne sprang um die halbe Groesse weg (gemessen an
  einem 90×75-Knoten: `[446,390]` → `[491,429]`), unter dem Zeiger lag danach
  der Raum statt der Figur. `mouseup` traf ein anderes Element, `click` fiel
  aus, die Akte blieb zu. Jetzt senkt `translate: 0 1px` den Knopf additiv; das
  Layout-`transform` bleibt unangetastet.
- **Der Klick haengt am Knoten, nicht an der Stelle.** Der Knoten faengt den
  Zeiger beim Druecken (`setPointerCapture`). Wandert die Figur waehrend des
  Drucks — Umsortierung, laufende Aktualisierung —, endet der Klick trotzdem auf
  der angeklickten Figur statt auf der Flaeche.
- **Beleg am laufenden Daemon** (`127.0.0.1:7717` vorher, eigener Daemon aus
  diesem Zweig nachher, gleiche Datenbank als Kopie). Vorher: der erste Klick
  auf Shinon oeffnet nichts, `#drawer` bleibt ohne `open`. Nachher: der erste
  Klick oeffnet die Akte `Shinon`. Zusatzfaelle: Druck mit Positionswechsel,
  Doppelklick auf dieselbe Figur, zwei Figuren tauschen die Plaetze — die Akte
  zeigt in allen drei Faellen die angeklickte Figur; eine Figur, die waehrend
  des Drucks verschwindet, oeffnet nichts und wirft keinen Fehler.
- **Bereichspruefung gruen:** `ui-modules` 38/38, `panel-logic` 32/32,
  `l4-selectors` gruen, `docs-kanon` gruen; `factory/ui-dist/l4-app.js` stammt
  aus diesem Quellstand (`vite build`, 66 Module).
## 0.0.16b — 2026-12-12 — Farbe als Token-Satz, fünf Richtungen

**Zweig `design/farb-experimente`**, abgezweigt von `main` @ `0ddcf95` (#144).
Keine neue Abhaengigkeit.

- **Flaechen sind Tokens.** `theme-base.css` fuehrt `--panel-*`, `--sidebar-*`,
  `--stage-*`, `--bg-*`, `--on-signal`, `--on-paper`, `--edge-w`,
  `--shadow-card`, `--stage-surface`/`--stage-ink`; 256 Akzent- und
  Warmweiss-Literale laufen ueber `color-mix` auf `--signal`, `--warn`,
  `--bad`, `--mint`, `--sky`, `--ink-warm` (Rest 532, vorher 911).
- **Fuenf Varianten, ein Schalter.** `theme-variants.css` setzt nur Tokens je
  `html[data-variante]`, `l4.html` liest `?variante=`; `warm` bleibt
  Standard. `tinte` (Papier), `kante` (2-px-Kante, Versatz, Radius 0),
  `flach` (keine Schatten), `signal` (fast schwarz, ein Akzent).
- **Kontrast gerechnet, Screenshots belegt.** 35 Textpaare je Variante, alle ab
  4.5:1; schlechtester Wert 4.58 (`warm`, `faint`) bis 5.96 (`signal`).
  `theme-shots.mjs` rendert alle fuenf bei 1440 × 900 nach
  `artifacts/farbvarianten/` (WebP, 82–92 KB).
- **Befund:** `--mint` (gesund) ist Shinons Akzent, `--sky` (prueft) ist
  Jenovas, `--peach` liegt 29 Grad neben `--warn`; auf Papier fallen die
  Cast-Akzente auf 1.13–2.42:1 (Literal in `factory/ui/cast.js`, eigener
  Auftrag). Empfehlung `kante`, Abnahme beim Eigentuemer.
## 0.0.17 — 2026-12-12 — Drei Gate-Befunde, und die Grenze aus der Messung

**Zweig `audit/gate-drei`**, abgezweigt von `main` @ `77c6567` (#139,
`0.0.16`), rebased auf `main` @ `6df5a83` (#142). Keine neue Abhaengigkeit,
kein Kit. Kein Release-Tag.

- **`dispatch.stage_waits_after_child_end` misst kein Tempo mehr.** Die Suite
  wartete 5 s auf ein Kind, das seine Contract-Versuche aus
  `config.contractRetries` (2) mit Backoff durchlaeuft; das Kind endete
  korrekt als `invalid_contract`/95, nur nach dem Fenster. Der Fall wartet
  jetzt auf die belegten Ereignisse `job.end` (Kind) und
  `manager.wake_deferred` (Parent) und prueft dann den Zustand; die Frist ist
  ein Haenger-Waechter, keine Behauptung. Zahl der Pruefungen unveraendert:
  `gapsOrchestrator` 15, `REGISTRY_MIN` unangetastet.
- **`uiBundleFresh` vergleicht wieder am Windows-Checkout.** `.gitattributes`
  setzt `factory/ui-dist/** -text`. Mit `core.autocrlf=true` legte Git sonst
  CRLF (716.766 Byte) in den Arbeitsbaum, waehrend der Build LF schreibt
  (696.434 Byte); der Blob war schon LF. Die Byte-Gleichheit bleibt scharf
  und schliesst Zeilenenden ein. Belegt: Windows-Checkout mit CRLF und
  sauberer LF-Klon, beide gruen.
- **Die Docker-Diagnose ist korrigiert.** Die fuenf Selektoren (`#jobform`,
  `#chats`, `#drawer`, `#drawer-body`, `#filters`) existieren im React-Shell.
  Der Status ist „nie gruen belegt“, nicht „klickt ins Leere“. Ohne laufenden
  Docker-Daemon bleibt der Nachweis `UNVERIFIED`; der Nachtrag steht in
  `docs/archiv/audits-phasen.md` (die Einzeldatei ist mit #142 ins Archiv
  gezogen).
- **Die Zeitgrenze kommt aus der Messung, nicht aus einer Konstante.**
  `factory/test/budgets.mjs`: Limit je Suite = 3x `estMs`, Untergrenze 60 s,
  Deckel 300 s, 120 s fuer eine nie gemessene Suite; Gesamtbudget 2x der letzte
  vollstaendige Gate-Lauf dieser Maschine, mindestens 240 s. Anlass war
  `battlePath`: 68,8 s gemessen, 60 s Deckel, Code gruen. Ein Timeout nennt
  jetzt Messung und Grenze und heisst „Grenze falsch bemessen“; er ist kein
  Code-Fehler.
- **Bereichslauf statt Vollauf bei jeder Zwischenstufe.**
  `factory/test/scope.mjs` bildet Pfad -> Bereich und Import-Graph -> abhaengige
  Module und daraus Bereich -> Suiten. `npm run test:scope -- ui` prueft genau
  die angefachten Bereiche; `--scope auto` leitet sie aus `git diff --base`
  ab. Eine Datei ohne Bereich bricht mit ihrem Namen ab, zwei Bereichslaeufe
  auf einem Arbeitsbaum sind per Lock ausgeschlossen. Der volle Lauf bleibt
  Pflicht fuer `main`.
- **Last ist kein Code-Fehler.** `factory/test/run-load.mjs` meldet jeden Lauf
  mit PID und zaehlt bei einem Timeout zusaetzlich fremde Node-Testprozesse
  (aeltere Staende schreiben keinen Marker). Ein Timeout bei fremden Laeufen
  wird als „unter Last“ gemeldet, der Lauf endet mit Exit 2 und nennt die
  Suite; kein stiller roter Lauf und keine stille Freigabe.
- **Neue Gate-Suite `gateBudgetScope` (22 Pruefungen).** Messung -> Limit,
  Pfad -> Bereich, eine Datei in zwei Bereichen, Datei ohne Bereich,
  Import-Graph, Lock, toter Marker, Timeout-Klassifikation, jede Gate-Suite
  zugeordnet. `REGISTRY_MIN` bleibt unangetastet: gate 49 statt 48,
  `nativeSum` 2650 statt 2628 — der Sollwert ist damit veraltet und mit
  `registry:record` nachzuziehen (Warnung, kein Fehler).

**Belege (2026-12-12).** Voller Lauf `npm test` auf dem Rebase-Kopf: `GATE
pass`, 988 von 988 PASS, 0 FAIL, `run=complete`, 256,7 s, Ende 07:00Z. Vorher:
385,6 s mit `battlePath` als einzigem Rot (60-s-Deckel, 68,8 s gemessen).
Der erste Push-Lauf riss danach 264 s gegen 240 s Gesamtbudget, weil das
Budget nur aus `estMs` (Startwert 06.12.) kam. Seither gilt der letzte
vollstaendige Gate-Lauf dieser Maschine als Grundlage (2x, in
`factory/test/.tmp/gate-budget.json`), und ein Riss bei fremden Laeufen zaehlt
als Last, nicht als Code-Fehler.
Bereichslauf `node factory/test/verify.mjs --scope auto --base origin/main`:
7,0 s, 4 Suiten, 27 PASS, Bereiche `docs,tests`. `npm run test:docs` Exit 0.

## 0.0.16 — 2026-12-12 — Die Zeilengrenze ist ein Gate

**Zweig `refactor/daten-fluss`**, abgezweigt von `main` @ `844d7e2` (#135,
`0.0.15`). Kein Kit, keine Rebase-Fremdquelle, keine neue Abhaengigkeit.

- **400 Zeilen sind jetzt maschinell.** `factory/test/loc-limit.mjs` zaehlt
  `lib/**/*.mjs`, `ui/**/*.js`, `web/**/*.jsx` (286 Dateien, Baseline
  `loc-baseline.json`, darf nicht wachsen): Scan, unbekannte Datei ueber 400,
  Wachstum, Baseline-Pfade. Gate-Suite `locLimit` (4), negativ belegt:
  401 Zeilen rot, eine Zeile Wachstum rot, danach gruen.
- **Der Datenfluss ist nach Verantwortung geteilt.** `llm.mjs` 606 -> 388,
  `providers.mjs` 438 -> 37 (`provider-{catalog,keys,model}.mjs`),
  `context-compression.mjs` 565 -> 155 (`compression/*`), `atomizer.mjs`
  432 -> 25 (`atomizer/*`). Die Fassaden halten nur die Exportliste.
- **Doku und Registry nachgezogen.** `docs/ARCHITEKTUR.md` nennt 227 Module, 0
  Zyklen; `REGISTRY_MIN` steht auf dem gemessenen Stand.
- **P0 Benutzerprofil: akzeptiert, nicht behoben.** `f8bda50`, #141,
  2026-12-12: die Historie bleibt (`git filter-repo` findet nicht statt), das
  Repo bleibt oeffentlich, die Veroeffentlichung laeuft spaeter unter einem
  anderen Account. `factory/memory/user-profile.md` bleibt in `703b826`
  abrufbar.
- **Prompt-Bremse und Host-Pruefung.** `9579cc7`, #138, 2026-12-12:
  `skills/sanitize.mjs` erkennt Staemme, `server/shared.mjs`
  (`requireTrustedHost`) weist fremde Hosts vor der Token-Pruefung ab; Tests
  `skills.mjs` und `auth-routes.mjs`.
- **`ui.modules` trennt Modul und Boot.** `9579cc7`, #138, 2026-12-12:
  `e2e.mjs:434-441` verlangt `export` nur von `core` und `store`, vom Boot die
  Importe; Commit-Beleg `npm run test:e2e` 80/80.

## Nachtrag 0.0.16 — Festlegungen ohne eigenen Versionsschnitt

Zwei Punkte liefen ohne Versionsschnitt auf `main`; ihre Abschnitte liegen im
Archiv oder sind gar nicht als Version gefuehrt. Datum und Hash sind belegt.
Der Block steht am Kopf der Versionsliste, gehoert aber nicht in ihre
Reihenfolge: `0.0.10` und `0.0.13` sind aelter als `0.0.16`.

- **„929 von 929" ist eine Gate-Zahl.** `0a7379f`, Version `0.0.13`,
  2026-12-11, kein PR: das Ergebnis von `npm test` auf `23e8dcd`, ohne
  `test:deep`, `test:e2e` und Docker. Wer sie zitiert, nennt den Ausschnitt.
- **Kein CI, der Hook ist der Ersatz.** `875e545`, Version `0.0.10`,
  2026-12-08, kein PR: zwei Workflow-Dateien entfernt, Grund im Body und in
  der README-FAQ; `docs-kanon.mjs` macht einen neuen Workflow rot.

## 0.0.15 — 2026-12-12 — Browserstand im Baum, Live-Lauf in der Registry, Catches mit Zeile

**Zweig `chore/betrieb-belege`**, abgezweigt von `main` @ `27ae916` (#134,
`0.0.14`). Keine neue Abhaengigkeit, kein Kit.

- **Der benutzte Browser ist jetzt gemessen, nicht behauptet.**
  `factory/test/browser-pin.json` nennt Playwright 1.64.1, Chromium-Revision
  1248 und 156.0.8078.4; geschrieben aus der Installation von
  `npm run browser:pin` (`factory/tools/browser-pin.mjs`), inklusive
  Startprobe. Die Gate-Suite `browserPin` (`factory/test/browser-pin.mjs`)
  vergleicht Datei, installierte Playwright-Version, `browsers.json` und den
  gestarteten Browser. Eine Abweichung nennt beide Zahlen und ist ein FAIL;
  ein fehlendes Binary ebenso, kein Skip.
- **Der Live-E2E ist eigene Abnahme, nicht Abfall des Gates.** `844d7e2`,
  #135, 2026-12-12: `e2eLive` steht in `factory/test/suites.mjs` (10 Pruefungen, Tiefenlauf). Ohne echten Schluessel
  meldet die Suite `NOT_RUN` mit Grund; `factory/test/verify.mjs` zaehlt daraus
  `not_run` und der Lauf ist `incomplete` — nicht gruen, nicht skip, kein
  Attrappen-Provider. `factory/test/runner-gate.mjs` nennt den Grund in der
  GATE-Zeile. Beleg-Lauf 12.12.2026: NVIDIA
  `nemotron-3.5-lightning-30b-a3b`, 27.594 ms, 7.737 Tokens, Job
  `job-mxjvd6ah-88bcbc` (`docs/evidence/e2e-live/2026-12-12-live.json`); Agnes
  antwortet weiter mit HTTP 401 `Invalid token` — Befund, nicht gefiltert.
- **Drei stumme Catches loggen.** `factory/ui/store.js:145` nennt den
  werfenden Abonnenten, `factory/ui/events-client.js:250` den unlesbaren Frame,
  `factory/lib/orchestrator/pool.mjs` schreibt `job.outcome_error` als
  Trace-Zeile. Keine Stelle wirft neu, keine aendert den Ablauf; der neue
  Gate-Teil `catchLogs` loest je Stelle den Fehlerpfad aus.
- **Screenshot ohne neue Aufnahme.** Die Oberflaeche ist unveraendert;
  `docs/screenshots/v0.0.15/01-leitstand.png` ist byte-gleich aus `v0.0.14`
  uebernommen, das README nennt den neuen Ordner.
- **Gate.** `npm test` 964/964 (skip=0, `run=complete`), `npm run test:deep`
  2542/2542 (0 FAIL, `not_run` 0), `test:docs` Exit 0. Registry 47/88/2615.

## 0.0.14 — 2026-12-12 — Die Stufe wartet auf ein Ergebnis

**Zweig `fix/dispatch-stage-waits`**, abgezweigt von `main` @ `9bfcdf6` (#133,
`0.0.13z`). Kein Kit, kein Rebase, keine neue Abhaengigkeit.

- **Der Manager-Contract scheiterte an Bootstrap-Zeilen.**
  `exchange.mjs:154` reichte `agentStatuses()` an `validateContract`; der
  Daemon schreibt beim Start je eine idle-Zeile fuer neun Agenten (fuenf
  Legacy-, vier Git-QA)
  (`agent-repo.mjs:71,126,187`), `domain/contract.mjs:177-179` zaehlte sie als
  fremden Board-Status. Jetzt liest `exchange.mjs:228` (`boardStatusesOf`) nur
  Status derselben Mission.
- **Eine leere Runde ist kein Ergebnis.** Das Kind endet ohne Contract (95);
  `manager/wake.mjs:27` stellt den Weckruf zurueck, solange alle Kinder ohne
  Contract enden (`manager.wake_deferred`), `heartbeat-steps.mjs:84` holt ihn
  nach. Der Wartezustand aus `0.0.13y` ist damit belegbar.
- **Kontextverlust hat eine Ampel.** `ui/smart-router-scene.js` liest
  `ESCALATION.contextLossRate` (warn 0.2, escalate 0.4, fail 0.6) ueber
  `/ui/weights.js`, nennt die Stufe im Text und faerbt nach dem schlimmsten
  Wert; `n/a` bleibt neutral. Beleg: `smart-router-metrics.mjs` (6),
  `ui-modules` 38, `l4-selectors` 12; `ui-dist` neu gebaut (696,43 kB).
- **Waisen im Ledger sind messbar.** `tools/ledger-orphans.mjs` zaehlt
  `ref_id IS NULL` je Rolle und Agent samt `xp_delta`;
  `test/ledger-orphans.mjs` (5) prueft Job-Verlust, Gruppierung, Summe.
  Messung 12.12.2026: 0 Zeilen, 0 XP.
- **Sessions archivieren ihre Jobs, statt sie zu loeschen.** `3d8165d`,
  kein PR, 2026-12-12: `deleteSession` setzt `jobs.archived_at`
  (`db/ddl/core.mjs:101`) und laesst `progression_ledger.ref_id`,
  `agent_work_telemetry.job_id` und `skill_impulses.job_id` stehen; aktive
  Menge ist die Sicht `jobs_active` (`db/migrate.mjs:60`, 36 Lesestellen in 20
  Dateien). Beleg: `ledger-orphans` 13/13, `session-lifecycle`.
- **Eine Welle ueber der RPM-Grenze wartet mehr als einmal.** Gesamtbudget
  `keyWaitMaxMs` mit bis zu 8 Versuchen statt eines Versuchs; nach 429 bleibt
  es bei einem, danach wechselt die Route. Neue Suite `rpmWave` (5): drei
  Aufrufe, ein Slot, 1200-ms-Fenster -> alle `complete`.
- **Das Gate misst den Wartezustand.** `dispatch.stage_waits_after_child_end`
  wartet laenger als der alte Weckpfad und verlangt den Parent weiter
  `waiting`; ohne die Defer-Zeile rot (95), mit ihr gruen. `gapsOrchestrator`
  14 -> 15.
- **Der eingecheckte Build ist der Build des Quellstands.**
  `ui-bundle-fresh.mjs` (2) baut ins Temp-Verzeichnis und vergleicht Bytes.
- **Der Panel-Fallback ist 37, nicht 36.** `web/panel-logic.js` nennt denselben
  Mindestwert wie `analytics/risk.mjs`; geprueft ohne `cvarMinSamples`.
- **Der Pre-Push-Hook installiert sich.** `postinstall` setzt
  `core.hooksPath`; ohne Hook ist `gate.hooks` ein FAIL.
- **Docker-Diagnose korrigiert.** `#jobform` und `#drawer-body` existieren in
  der React-Shell (`DockComposer.jsx:237`, `DrawerHost.jsx:826`); Docker-E2E
  ist nie gruen belegt, nicht am geloeschten Leitstand gescheitert.
- **Doku nachgezogen.** `ARCHITEKTUR.md` nennt exchange 245, wake 133,
  heartbeat-steps 179 Zeilen; `todo.md` fuehrt `main` @ `9bfcdf6`, `0.0.14`.
- **Die Versionsreihe ist zu Ende.** Alle 26 Suffixe von `0.0.13` sind
  verbraucht (a bis r im Archiv, s bis z hier); `docs-kanon.mjs` meldet eine
  doppelte Version, der naechste Schnitt ist `0.0.14`.
- **Unberuehrt.** `CVAR_MIN_SAMPLES = 37`, Gewichtung, Gamma-Kopplung, Kit.

**Belege.** `gaps-orchestrator` 14/14 PASS, Exit 0, fuenf Laeufe in Folge.
`npm test`: GATE pass, 948/948, 0 FAIL, `skip=0`, Exit 0. `npm run test:deep`:
2513 PASS, 0 FAIL, `not_run` 0, `GATE pass` — mit Chromium auch `releaseApi`
(12/12), `responsive` (11/11), `poolUi` (3/3).

- **Ereignisse sprechen.** `8edeb44`, 2026-12-12: `shared/ereignis-sprache.mjs`
  gibt jedem der 199 Ereignistypen aus dem Baum einen Satz — Akteur aus der
  Besetzung (`ui/cast.js`), Aussage, bei Bedarf Grund und naechster Schritt.
  Keine Kennung, kein Feldname, kein Exit-Code, keine Aufzaehlung; ein
  unbekannter Typ wird als Luecke benannt statt leer gerendert.
  `narrateTraceEvent` in `shared/domain.mjs` ist nur noch Re-Export.
- **Gemessen, nicht behauptet.** Echter Lauf `node factory/test/demo.mjs` (28
  Ereignisse, 17 Typen), Messwerkzeug
  `docs/audits/ereignis-sprache/messung.mjs` gegen Basis `0ddcf95`: vorher 0/28
  in Sprachform und 7 leere Zeilen, nachher 28/28 und keine leere.
- **Gate.** Suite `ereignisSprache` (15): Typen aus den Produzenten gelesen,
  Sprachform je Typ, acht echte Zeilen wortgleich, Namensparitaet zur
  Besetzung. `npm test`: 981 PASS, 2 FAIL ausschliesslich `browserPin`
  (Chromium fehlt, offener Punkt in `todo.md`); `npm run test:docs` Exit 0.

## 0.0.13z — 2026-12-11 — Doku folgt dem gemergten Kopf

**Zweig `doku/stand-c9d8756`**, abgezweigt von `main` @ `c9d8756` (#132,
`0.0.13y`). Kein Codeverhalten geändert; korrigiert sind Aussagen, die der Baum
widerlegt, plus zwei neue offene Punkte.

- **Der „eine optionale LLM-Aufruf“ ruft nichts auf.** `docs/SYSTEMBESCHREIBUNG.md`
  nannte `runGuildOutjob` so. Die Funktion
  (`factory/lib/guild/outjob.mjs:97`, re-exportiert in `factory/lib/guild.mjs:27`)
  hat keinen Aufrufer: keine Route, kein Job, kein Test. Der Live-Pfad ist
  `scheduleSkillOutjob` (`factory/lib/orchestrator/api/board.mjs:87`), erreichbar
  über `orchestrator/turn/settle.mjs:80`, `server/routes/agents.mjs:256` und
  `POST /api/jobs/:jobId/skill-outjob`. Der Absatz nennt beide beim Namen.
- **Die Decision Table entscheidet an zwei Stellen.** `docs/ARCHITEKTUR.md`
  sagte „Orchestrator und Manager liefern nur Daten“. `decideStep` ist in
  `orchestrator/turn/finish.mjs` (`decideManagerOutcome`) und
  `orchestrator/manager/wake.mjs` (`wakeParent`, gerufen aus
  `events/handlers.mjs`, `orchestrator/api/jobs.mjs` und
  `orchestrator/heartbeat-steps.mjs`) verdrahtet. Die Meldung in
  `factory/test/loop-decide.mjs` nannte `orchestrator.mjs` und `manager.mjs`,
  gelesen wurden `turn/finish.mjs` und `manager/wake.mjs`; sie nennt jetzt die
  gelesenen Dateien.
- **Köpfe nachgezogen.** `todo.md` führt `main` @ `c9d8756` (#132), keinen
  Arbeitszweig und den Doku-Schnitt `0.0.13y` statt `0abc459`,
  `fix/cvar-schwelle-37` und `0.0.13x`. `docs/ARCHITEKTUR.md` nennt als Stand
  `main` @ `c9d8756` statt des alten Zweigs `refactor/orchestrator-module`.
- **Der Benchmark-Beleg bleibt datiert.** `docs/ARCHITEKTUR.md` sagt jetzt
  ausdrücklich, dass die 20/20-Läufe vom 08.12.2026 älter sind als der
  Orchestrator-Schnitt vom 11.12.2026 (#126) und keinen Lauf gegen den heutigen
  Orchestrator belegen. Die Rohlogs sind unverändert.
- **Zwei Punkte bleiben offen.** `runGuildOutjob` ohne Aufrufer ist eine
  Eigentümer-Entscheidung; der Benchmark-Stand braucht einen neuen Live-Lauf auf
  dem heutigen Kopf. Beide stehen in `todo.md`.

**Belege.** `npm test` auf `c9d8756` mit diesen Änderungen: GATE pass, 929 von
929 PASS, 0 FAIL, `skip=0`, `run=complete`, Exit 0. `npm run test:deep`: 2467 PASS,
1 FAIL, `not_run` 26, `run=incomplete`, `GATE fail: releaseApi, responsive,
gapsOrchestrator, poolUi`. Drei Teile scheitern an der Umgebung (kein
Chromium-Binary); `dispatch.stage_waits` ist ein echter Fehler und steht in
`todo.md`. Der Tiefenlauf ist rot, nicht „fast grün“.

## 0.0.13y — 2026-12-11 — Werkzeuge sind keine Zutat

**Zweig `test/anti-happy-path-r2`**, abgezweigt von `main` @ `1c3677f`,
gemergt mit `main` @ `808a142` (#128, #129) und `ed72fe0` (#130, #131);
kein Rebase, kein Force-Push. `main` hat `0.0.13x` an #130 vergeben, dieser Zweig nimmt `0.0.13y`.
Eigener Arbeitsbaum.

- **Der stille Werkzeugverlust ist zu.** `llm/request.mjs` liess `tools` und
  `tool_choice` weg, wenn `route.model.supportsTools === false` — ohne Trace,
  ohne Pruefung. Ein Manager-Turn ging als Text-Prompt raus, das Modell
  antwortete ohne Werkzeugaufruf, im Contract stand `partial` (Exit 96).
  Jetzt sitzt `llm/tool-guard.mjs` vor dem ersten Request: braucht der Turn
  Werkzeuge und kann keine Route sie aufrufen, endet er benannt mit
  `tools_unsupported` (Exit 94, kein neuer Code) und `routing.tools_required`
  im Trace. Gibt es brauchbare Routen, werden die anderen mit
  `routing.tools_filtered` verworfen statt still benutzt. `maxSteps: 0`
  bleibt unberuehrt: ohne Werkzeugbedarf ist jedes Modell zulaessig.
- **Zwei Faelle dafuer, Erwartung vor dem Lauf notiert** (`gapsOrchestrator`
  12 -> 14): Rolle braucht Werkzeuge, Modell kann keine -> benannter Abbruch,
  null Requests, ein Trace-Event; gemischte Routen -> der Request geht an das
  Modell mit Werkzeugen, das andere steht im Trace.
- **Die Probe war fuer den Delegationspfad blind.** `closure(start, graph, 3)`
  endete an `orchestrator/turn/run.mjs`; `turn/route.mjs`, `turn/exchange.mjs`,
  `turn/finish.mjs` und `turn/budget.mjs` liegen eine Kante tiefer und hatten
  keinen zustaendigen Zeugen. Tiefe 6, Bereichsfilter `--scope`/`GAPS_SCOPE`,
  Bereich im Bericht. Die Abdeckungsmessung bekommt 45 s statt 20 s: die 20 s
  lieferten `0 %` aus einem Timeout, und der Hotzone-Wert war damit aus einem
  Abbruch gerechnet, nicht aus einer Messung.
- **Neue Gate-Suite `gapsOrchestrator` (14 Pruefungen).** Werkzeuge der Phase
  `plan` (delegieren, nicht schreiben), `complete` ohne Kind ist keine Abnahme
  (95), erlaubter Rollenname legt genau ein Kind an, die Stufe wartet, fremde
  Rolle und fehlende Abnahme werden abgelehnt, derselbe Auftrag zweimal ergibt
  ein Kind, Setup-Abbruch endet als 97 ohne halben Zustand, Werkzeugbedarf
  gegen Modelle ohne Werkzeuge.
- **Befund zum offenen Delegationsfehler.** Auf `1c3677f` nicht reproduzierbar:
  der abgefangene Request der Stufe 1 traegt elf Werkzeuge, darunter
  `dispatch_job` und `dispatch_jobs`; ein Aufruf legt ein Kind an, die Stufe
  parkt in `waiting`. `partial` mit Exit 96 kommt aus
  `statusToExit("partial")` — das ist die Aussage des Modells im Contract,
  nicht ein fehlendes Werkzeug.
- **Mutationsprobe auf `factory/lib/orchestrator/**`:** 13 Mutanten in fuenf
  Dateien, 0 ueberlebt, 0 uebersprungen. `setup.mjs` 3/3 direkt; `route.mjs`
  (4), `exchange.mjs` (2), `finish.mjs` (2) und `budget.mjs` (2) nur mittelbar
  — die schnelle Suite blieb gruen, erst `workspace-registry.mjs` starb. Das
  ist eine Abhaengigkeit, keine Zusicherung; der Punkt steht offen in
  `todo.md`.
- **Registry nicht angefasst.** `REGISTRY_MIN` bleibt auf dem Stand von `main`
  (40/87/2551, Stand von `main` @ `ed72fe0`); auf dem endgueltigen Kopf
  gemessen: gate 41, deep 87, nativeSum 2567. Der Sollwert bleibt stehen, registry:record ist nicht gelaufen.

**Belege:** `gaps-orchestrator` 14/14 PASS, Exit 0. Probe 13 Mutanten,
`survived 0`, `skipped 0`, Bericht `docs/audits/testkette/gaps-mutation.json`.
Gate `npm test`: 929 PASS, 0 FAIL, Exit 0 (Ende 2026-12-11T19:56:02Z);
`npm run test:docs` Exit 0.

## 0.0.13t — 2026-12-11 — Chromium im Testbaum, vier Skips geschlossen

- **Kein Skip mehr in den UI-Suiten.** `npm run test:ui:install` holt Chromium,
  `npm run test:ui:libs` legt die fehlenden Systembibliotheken ohne root in
  `factory/test/.browser-libs` ab. `responsive`, `poolUi` und `releaseApi`
  laufen danach im echten Browser; `releaseLock` hatte nie einen Browser und
  trug nur die falsche Registrierung `requires: 'chromium'` — der Eintrag ist
  entfernt, die Suite spricht weiterhin HTTP mit einem echten Daemon.
- **Ein fehlender Browser ist rot, kein Skip.** `skipVerdict` in
  `factory/test/runner-gate.mjs` gibt `chromium` kein Skip-Recht; `browser.mjs`
  beendet sich bei fehlenden Bibliotheken mit Exit 1 und `FAIL`.
- **Echter Live-E2E.** `npm run test:e2e:live` faehrt einen echten Job gegen den
  echten Provider (NVIDIA `nemotron-3.5-lightning-30b-a3b`): 23.933 ms, 6.880
  Tokens, Job `job-mxid2tac-e33ae5`, Beleg mit maskierten Keys unter
  `docs/evidence/e2e-live/2026-12-11-live.json`. Das Projekt-Secret `Agnes`
  liegt vor, wird aber mit HTTP 401 `Invalid token` abgelehnt — offen, nicht
  gruen geredet.

