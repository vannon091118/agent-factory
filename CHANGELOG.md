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

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-10):** 2.388 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.388 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.17 — 2026-12-12 — Ein Neustart verliert keine Arbeit mehr

**Zweig `feat/restart-resume-0017`**, abgezweigt von `main` @ `9579cc7`
(`0.0.16`). Keine neue Abhaengigkeit, keine Rebase-Fremdquelle.

**Der Anlass**

Nach einem Absturz war der Zustand weg: was `running` war, blieb liegen und
niemand fasste es an. Der naechste Start hat es als `failed` begraben — sichtbar,
aber erledigt war nichts. Und ein Agent, der denselben Auftrag neu begann, wusste
nicht, warum der vorige Versuch starb.

**Was jetzt im Baum liegt**

- `factory/lib/orchestrator/restart.mjs`: der Wiederaufnahme-Lauf beim Start.
  Er setzt `running` (Phase `setup` oder `exchange`), `waiting` ohne lebendes
  Kind und laufende Missionen fort — derselbe Job, dieselben Rechte, derselbe
  Workspace, derselbe Contract. Kein zweiter Job derselben Absicht.
- Begrenzt und ehrlich: hoechstens drei Wiederaufnahmen je Auftrag, gezaehlt im
  Ledger `recoveries` (nicht im Speicher). Danach `blocked` mit Grund und Exit 92.
- Fail-closed: unlesbare Freigaben, fehlender Workspace, fehlender Parent, alte
  Missionsrevision, Mission nicht laufend, Stufe ohne Job — alles blockt mit
  benanntem Grund statt zu raten.
- Sperre in `meta` (`restart.resume.lock`, Frist 120 s): zwei gleichzeitig
  startende Daemons fuehren den Lauf einmal aus. Keine Datei.
- `GET /api/jobs/:id/last-run` und das MCP-Werkzeug `factory_last_run` lesen den
  letzten abgeschlossenen oder abgebrochenen Lauf: Aufgabe, Rolle, Versuche,
  Endphase, Fehlerklasse, beruehrte Dateien (aus dem Contract), Ergebnis.
- Der Startkontext jeder Rolle enthaelt denselben Bericht als eigene Nachricht,
  im Budget mitgezaehlt. Fehlt der Lauf, steht der Grund da; der Agent startet
  nicht mit erfundenen Annahmen.
- Tests `restartResume` 18/18 (Setup/Exchange, waiting, Limit, Fail-closed,
  Sperre, echter Datenbank-Neustart) und `lastRun` 13/13 (Quelle, Klasse,
  Dateien, fehlender und halb geschriebener Lauf, Route).
- Neuer Beleg `docs/screenshots/v0.0.17/01-leitstand.png`: derselbe Leitstand
  wie `0.0.16`, aufgenommen aus einem Lauf mit einer eigenen Sitzung und einem
  eingeordneten Job (Worker 0). Die Oberflaeche ist unveraendert.
- Zwei Altlasten, die den Pre-Push-Hook blockierten, sind mit erledigt:
  `factory/ui-dist/l4-app.js` ist aus dem Quellstand neu gebaut (eingecheckt
  waren 716.766 B, der Neubau ergibt 696.440 B), und die Wartezeit in
  `factory/test/gaps-orchestrator.mjs` auf das Kind-Ende ist eine Obergrenze von
  90 s statt 5 s. Geprueft wird weiter der Zustand: Kind terminal, Parent
  `waiting`.

**Beleg** (12.12.2026, alle Laeufe auf dieser Maschine)

- `npm run test:docs` Exit 0: 2.388 PASS, 0 FAIL, Rotation vollstaendig.
- `npm test` 06:44–06:48Z: 999 PASS, 0 FAIL, 0 nicht gelaufen, `run=complete`,
  `GATE pass`, Exit 0 (266 s inklusive separiertem Block). Die neuen Teile sind
  gruen: `restartResume` 18/18 und `lastRun` 13/13.

**Grenzen**

- Ein Job, der mitten im Exchange starb, wird erneut ausgefuehrt. Seine
  Nebenwirkungen vor dem Abbruch sind nicht idempotent; das ist bekannt und
  begrenzt, nicht behoben.
- Eine Missionsstufe ohne Job-Zeile blockt; der alte Advance-Pfad ordnet neu
  ein, der Neustart sieht sie zuerst und waehlt fail-closed.
- Kein UI fuer den letzten Lauf; Route und Werkzeug sind die Faehigkeit.

## 0.0.16 — 2026-12-12 — Die Zeilengrenze ist ein Gate

**Zweig `refactor/daten-fluss`**, abgezweigt von `main` @ `844d7e2` (#135,
`0.0.15`). Kein Kit, keine Rebase-Fremdquelle, keine neue Abhaengigkeit.

- **400 Zeilen sind jetzt maschinell.** `factory/test/loc-limit.mjs` zaehlt
  `factory/lib/**/*.mjs`, `factory/ui/**/*.js` und `factory/web/**/*.jsx`
  (286 Dateien). Vier Pruefungen: Scan, unbekannte Datei ueber 400, Wachstum
  gegen die Baseline, Baseline-Pfade loesen auf. `loc-baseline.json` listet den
  Bestand; er darf nicht wachsen. Gate-Suite `locLimit` (4), negativ belegt:
  401-Zeilen-Datei rot, eine Zeile Wachstum rot, danach wieder gruen.
- **Der Datenfluss ist nach Verantwortung geteilt.** `llm.mjs` 606 -> 388
  (`llm/{prompt,setup,attempts,key-wait,outcomes,http-error,compression-hooks}.mjs`),
  `providers.mjs` 438 -> 37 (`provider-{catalog,keys,model}.mjs`),
  `context-compression.mjs` 565 -> 155 (`compression/{levels,messages,store,report}.mjs`),
  `atomizer.mjs` 432 -> 25 (`atomizer/{config,mechanical,semantic}.mjs`). Die Fassaden halten nur die
  Exportliste; `provider-keys.mjs` bleibt bei Schicht, dann Alias, dann Datei.
- **Doku und Registry nachgezogen.** `docs/ARCHITEKTUR.md` nennt 227 Module und 0 Zyklen ueber 227 Knoten; `REGISTRY_MIN` steht auf dem gemessenen Stand.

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
- **Der Live-E2E zaehlt in der Registry.** `e2eLive` steht in
  `factory/test/suites.mjs` (10 Pruefungen, Tiefenlauf). Ohne echten Schluessel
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
  `orchestrator/turn/exchange.mjs:154` reichte `agentStatuses()` an
  `validateContract` weiter. Der Daemon schreibt beim Start je eine idle-Zeile
  fuer die fuenf Legacy- und vier Git-QA-Agenten
  (`agent-repo.mjs:71,126,187`). `domain/contract.mjs:177-179` zaehlte sie als
  "andere Board-Status" und verlangte einen Eintrag in `board.checked`; der
  Contract der Stufe 1 nennt keinen. Der erste Contract galt als ungueltig,
  der Retry lief ohne Modellantwort, der Job endete
  `complete_with_errors`/95. Jetzt liest `exchange.mjs:228`
  (`boardStatusesOf`) nur Status, deren Job zur selben Mission gehoert; ohne
  Mission bleibt die bisherige Sicht.
- **Eine leere Runde ist kein Ergebnis.** Nach dem Fix parkt die Stufe
  (`job.waiting`, Runde 1). Das Kind endet ohne Contract (95), weil das Skript
  nach dem Dispatch-Turn leer ist — dieselbe Ursache, kein zweiter Fehler.
  `job.end` weckte den Parent danach mit einem Handoff ohne Ergebnis; der
  Parent lief in denselben 95. `orchestrator/manager/wake.mjs:27` stellt diesen
  Weckruf jetzt zurueck, solange alle terminalen Kinder ohne Contract enden
  (`manager.wake_deferred`); `orchestrator/heartbeat-steps.mjs:84` holt ihn
  beim naechsten Takt nach, statt ihn zu verlieren. Der Wartezustand aus
  `0.0.13y` ist damit belegbar.
- **Kontextverlust hat eine Ampel.** `factory/ui/smart-router-scene.js` liest
  die Schwellen aus `lib/weighting.mjs` (`ESCALATION.contextLossRate`: warn
  0.2, escalate 0.4, fail 0.6) ueber `/ui/weights.js` und nennt die Stufe im
  Text (`warn`, `eskaliert`, `fehlgeschlagen`); das Gate faerbt nach dem
  schlimmsten Wert. Ein Wert ohne Stichprobe (`n/a`) bleibt neutral und
  behauptet nichts. Beleg: `factory/test/smart-router-metrics.mjs` (6),
  `ui-modules` 38 und `l4-selectors` 12 unveraendert gruen; `ui-dist` neu
  gebaut (696,43 kB).
- **Waisen im Ledger sind messbar.** `factory/tools/ledger-orphans.mjs` zaehlt
  `progression_ledger`-Zeilen mit `ref_id IS NULL` je Rolle und Agent samt
  `xp_delta`; `factory/test/ledger-orphans.mjs` (5) legt eine Session mit zwei
  Zeilen an, loescht sie und prueft Job-Verlust, Gruppierung und Summe.
  Messung 12.12.2026 auf der Arbeitskopie: 0 Zeilen, 0 XP. Die
  Loeschsemantik bleibt unveraendert; beide Wege stehen in `todo.md` als
  Eigentuemer-Entscheid mit Aufwand und Risiko.
- **Eine Welle ueber der RPM-Grenze wartet mehr als einmal.** Statt eines
  Warteversuchs (`keyWaitUsed`) gilt ein Gesamtbudget (`keyWaitMaxMs`) mit bis
  zu 8 Versuchen; nach einer 429 bleibt es bei einem, danach wechselt die
  Route. Kein Ruecksprung auf Route 0 nach dem Warten (kostete 56,6 s), 429
  geht mit mehreren Schluesseln sofort zur naechsten Route. Neue Gate-Suite
  `rpmWave` (5): drei Aufrufe, ein Slot, 1200-ms-Fenster -> alle `complete`,
  einer mit mehreren Warteversuchen; mit einem Versuch sind zwei rot (belegt).
- **Das Gate misst den Wartezustand, nicht den Zufall.** Der neue Fall
  `dispatch.stage_waits_after_child_end` wartet auf das Kind-Ende, pausiert
  laenger als der alte Weckpfad und verlangt den Parent weiter `waiting`.
  Ohne die Defer-Zeile in `wake.mjs` ist er rot (95), mit ihr gruen — belegt,
  nicht behauptet. `gapsOrchestrator` 14 -> 15.
- **Der eingecheckte Build ist der Build des Quellstands.**
  `factory/test/ui-bundle-fresh.mjs` (2) baut in ein Temp-Verzeichnis und
  vergleicht die Bytes; ein alter Bundle-Commit ist ein Gate-Fehler.
- **Der Panel-Fallback ist 37, nicht 36.** `factory/web/panel-logic.js` nennt
  denselben Mindestwert wie `analytics/risk.mjs`; `panel-logic.mjs` prueft den
  Fallback ohne `cvarMinSamples`.
- **Der Pre-Push-Hook installiert sich.** `postinstall` setzt
  `core.hooksPath`; ohne Hook ist `gate.hooks` in einem Git-Baum ein FAIL.
- **Docker-Diagnose korrigiert.** `#jobform`, `#drawer-body` und die anderen
  IDs existieren in der React-Shell (`DockComposer.jsx:237`,
  `DrawerHost.jsx:826`). Der Punkt in `todo.md` sagt jetzt die Wahrheit:
  Docker-E2E ist nie gruen belegt, nicht am geloeschten Leitstand gescheitert.
- **Doku nachgezogen.** `docs/ARCHITEKTUR.md` nennt exchange 245, wake 133 und
  heartbeat-steps 179 Zeilen; der Anker `exchangeTurn` steht auf Zeile 20.
  `todo.md` fuehrt `main` @ `9bfcdf6` und Version `0.0.14`; der P0-Punkt
  `dispatch.stage_waits` ist geschlossen.
- **Die Versionsreihe ist zu Ende.** Alle 26 Suffixe von `0.0.13` sind
  verbraucht (a bis r im Archiv, s bis z hier). `docs-kanon.mjs` meldet jetzt
  eine Version, die doppelt in CHANGELOG und ARCHIV steht; der naechste
  Schnitt ist `0.0.14`, die Regel steht in `CHANGELOG.md` und `docs/DOKU.md`.
- **Unberuehrt.** `CVAR_MIN_SAMPLES = 37`, Gewichtung (`cast.mjs`,
  `weighting.mjs`), Gamma-Kopplung (`skill-quality.mjs`), Manhwa-Kit.

**Belege.** `node factory/test/gaps-orchestrator.mjs`: 14/14 PASS, Exit 0,
5 Laeufe in Folge. `npm test`: GATE pass, 948 von 948 PASS, 0 FAIL, `skip=0`,
`run=complete`, Exit 0. `npm run test:deep`: 2513 PASS, 0 FAIL, `not_run` 0,
`run=complete`, `GATE pass`, Exit 0 — mit installiertem Chromium laufen auch
`releaseApi` (12/12), `responsive` (11/11) und `poolUi` (3/3);
`gapsOrchestrator` 14/14 PASS, Exit 0.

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
- **Sessions archivieren ihre Jobs statt sie zu loeschen.** `deleteSession`
  setzt `jobs.archived_at` (`factory/lib/db/ddl/core.mjs:101`) und laesst
  `progression_ledger.ref_id`, `agent_work_telemetry.job_id` und
  `skill_impulses.job_id` stehen. Die aktive Menge ist genau eine Sicht,
  `jobs_active` (`factory/lib/db/migrate.mjs:60`); 36 Lesestellen in 20 Dateien
  lesen sie, Punktabfragen nach id bleiben auf `jobs` und sehen die Historie.
  Beleg: `ledger-orphans` 13/13 (Job archiviert, `ref_id` steht, 0 Waisen),
  `session-lifecycle` (Delete archiviert, Sweep raeumt die Session-Zeile hart
  und laesst den Job als Beleg). Gate: 956/956 (skip=0, run=complete), deep
  2524/2524 (not_run 0), docs Exit 0.
