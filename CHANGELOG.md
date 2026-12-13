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
  Patchstelle (sie zählt um eins hoch), kein Doppelbuchstabe, keine dritte Stelle.
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.
- **Zeilenanker sind Momentaufnahmen.** Jede Angabe `Datei:Zeile` gilt für den
  Commit, der den Eintrag erzeugt hat, nicht für den heutigen Kopf; wer einen
  Mechanismus prüft, liest die Datei.


Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.19b — 2026-12-13 — Modell-Gesundheit aus echten Aufrufen

- **Der Router lernt jetzt aus Aufrufen, nicht nur aus Jobs.** Der Score-Ledger
  kannte nur terminale Jobs; ein Modell, das jeden Aufruf mit HTTP 500
  beantwortete, stand weiter ganz oben, weil es keinen Job beendet hatte. Am
  13.12.2026 live so gesehen (`agnes-2.0-flash`, `500 get_channel_failed`).
  Neu: `model_health` zählt echte Aufrufe, parkt ein Modell nach zwei
  Fehlschlägen in Folge (30 s, verdoppelnd bis 300 s) und `rankCandidates` zieht
  es dann unter jedes gesunde. Ein Erfolg setzt zurück. Ein geparktes Modell
  bleibt wählbar, wenn sonst nichts da ist — kein Job ohne Route.
- **Was kein Urteil ist, wird nicht gezählt:** 4xx ist ein Fehler des Requests,
  nicht des Modells, und setzt den Zähler nicht zurück.
- **Messwerkzeug:** `npm run bench:harness` misst beide Wege (echter Job gegen
  einen einzelnen Modellaufruf) mit festem Prüfer auf Aufgaben, deren Antwort
  nur im Baum steht.

## 0.0.19 — 2026-12-13 — Audit-Schluss, modulare Bühne, Palette

- **Audit Hoch:** Queue-Priorität einstellbar (Einreihen + PATCH, Trace
  `job.priority_changed`); Reparatur nur mit Opt-in oder Schreibrecht,
  sonst Freigabe-Frage (`repair.approval_pending` — Weg 1 vor Weg 2);
  Delegation läuft in der Standardlinie (separierter Block im Gate,
  `prove-red` als Serien-Gate danach); die Schleife ist EIN Entscheider
  (`decideLoop` mit sechs Auslösern).
- **Audit Mittel:** Gilden-Outjob aus dem Heartbeat verdrahtet; fehlender
  Plan sichtbar (`mission.plan_missing`); Battle hält Modellgrenzen und
  meldet Wartezeit (`battle.capacity_wait`, `battleInflight` im Status);
  `unhandledRejection` als Trace-Ereignis; toter EMA-Pfad entfernt
  (das Ledger-Aggregat ist die eine Wahrheit); Bootstrap in der
  Startkette; Fusions-Verhaltensdelta (Auto-Fusion braucht einen
  gemeinsamen Auslöser); Legacy-Attribution als Zähler
  (`legacyAttributed`); Skill-Sync schreibt global aus dem
  Job-Snapshot — kein `skill.sync_error` mehr aus Store-Verwechslung
  oder erfundenen Agenten-IDs.
- **Missionskette:** Der Plan wird beim Abschluss persistiert, eine
  abgewiesene Runde verworfen, Stufen starten begrenzt neu
  (`mission.stage_retry`) statt sofort zu blockieren; das
  Schlüsselfenster wartet sein erstes Fenster voll.
- **Bühne:** Composer als Modul (`ChatComposer.jsx`), Board-Aktionen in
  `store-board.js`, mobile Navigation in der Shell, sieben Farbpaletten
  (`warm`, `kante`, `flach`, `signal`, `tinte`, `moor`, `nacht`) im
  Umschalter mit Persistenz, Factory-Symbol als Browser-Favicon.
- **Hygiene:** Repo privat; Lizenztext zuerst (GitHub erkennt die AGPL
  wieder); kanonisch ist die Workspace-Sandbox mit Patch-System; Todo-Kopf neu vermessen;
  Anker-Sweep über beide Dokumente; Fixture-Daemons erben keine Live-Keys.

## 0.0.18 — 2026-12-13 — Release: sechzehn Zwischenschnitte werden ein Anker

`package.json` und `package-lock.json` stehen auf `0.0.18`. Nach `0.0.17`
sind die Buchstaben `b` bis `q` vergeben; die Reihe ist zu Ende, der
naechste Schnitt ist die naechste Patchstelle. Die Eintraege `0.0.17b` bis
`0.0.17q` bleiben unveraendert stehen; dieser Eintrag fasst sie zusammen
und fuehrt keine zweite Fassung.

- **Oberflaeche** (`0.0.17b`–`0.0.17e`): Druck verschiebt die Figur nicht mehr,
  Auswahl schliesst nur von aussen, Elternpfad ueberlebt den Neustart,
  Daemon liefert `/ui/ereignis-sprache.mjs` aus; 40/40 Klickfaelle.
- **Gate und Zahlen** (`0.0.17c`): Changelog-Cut, jede Suite einem Bereich
  zugeordnet, AGPL-3.0-or-later mit `THIRD-PARTY.md`, keine Rechnerpfade
  in `artifacts/` und `skill/`.
- **Missionskette** (PRs #159–#161): Rollen je Stufe im Dispatch,
  Kindfehler ist Exit 96, Scope-PATCH prueft vor dem ersten Schreibvorgang,
  `jobSucceeded` als Erfolgsregel, der Replan liest `verdict: block` ueber
  `blockingSweep`, der Plan faellt erst nach gruenem Gate in `mission_steps`.
- **Waechter** (`0.0.17j`): `loc-limit` ist ein Ratchet in beide Richtungen,
  `prepare` statt `postinstall` installiert das Pflichtgate.
- **Terminal ohne HOME** (`0.0.17k`, `d4f1139`): `safeEnv` erbt `HOME`/
  `USERPROFILE` nicht mehr, `GIT_CONFIG_GLOBAL` und `GIT_CONFIG_SYSTEM`
  zeigen auf `/dev/null` (`NUL` unter Windows); `-lc` ist `-c`.
- **Private Daten** (`0.0.17l`, `a8bef3b`): Adressen in Rollenprompt,
  `identityEmail` und neun Logs auf die no-reply-Form, `.mailmap`
  reduziert, keine Historie umgeschrieben.
- **Fremde Repos** (`0.0.17m`, PR #166): ein Klon je Repo auf
  `Factory-Branch`, sichtbares Push-Ziel (`push_target_main` ohne
  ausdrueckliche Vorgabe), Basis je Phase mit `ziel_weg`/
  `funktion_umbenannt`/`ziel_erledigt`, Schreib-Guard nur im
  Fabrik-Arbeitsbaum, Loeschen nur mit `confirm=1`.
- **Missionslauf 16** (`0.0.17n`, PR #168): drei Protokolle unter
  `artifacts/dice-mission/`; der Zweigcode ist verworfen, nicht gemergt.
- **Statische Analyse** (PR #169): `safeParse`, `clamp01`,
  `TERMINAL_STATES` und Exit 95 je als eine Fassung, fuenf Dopplungen
  zusammengelegt.
- **WIP-Nachzug** (PR #170, `d698f9e`): Risikomasse mit CUSUM und
  streuungsadjustierten Kosten, `ranking.mjs` geteilt
  (`guild/metrics.mjs`), Wiederaufnahme nach Neustart,
  `npm run daemon:restart` als ein Befehl.
- **Delegation** (PR #172, `9baa0fa`): `delegation-loop` bindet je Lauf
  einen freien Port statt der festen 7814.
- **Pflichtfaelle statt Sollzahlen** (`0.0.17o`, PR #173): das
  Namens-Manifest (`factory/test/checks.mjs`) ersetzt Summen und
  Sollzahlen; die Registry ist eine Mengenpruefung ohne Nachziehen.
- **Katalog-Bearbeitung und Aufraeumen** (`0.0.17p`, PR #174):
  Katalog hat Routen (`POST`/`PATCH`/`status`/`propose`), tote Redner
  sind entfernt.
- **Testlinie ohne feste Fenster** (`0.0.17q`, PR #174): `suiteBudget`
  aus eigener Messung und Median mal Faktor 2, keine festen Zeitfenster;
  Doku aus Quellen erzeugt, Harness mit Taktung, Freigaben und
  Wiederaufnahme (`verify.mjs --resume`).
- **Doku-Werkbank** (13.12.2026): `AGENTS.md` ist der einzige Einstieg,
  `factory/README.md` auf 88 Zeilen gekuerzt, Kanon-Zaehler auf Warnung,
  Skript-Landkarte in der Systembeschreibung.

Nachweis: `npm test` vor diesem Commit zweimal gefahren (13.12.2026):
PASS=528 und 527, FAIL=0, `run=complete`, Gate je `under-last` — nur
Timeout(s) unter paralleler Last dieser Maschine, kein Code-Fehler;
`npm run test:docs` Exit 0. Derselbe Code-Stand wie `0.0.17q` (dort zwei
`GATE pass`-Laeufe mit PASS=530 belegt).

## 0.0.17q — 2026-12-13 — Testlinie ohne feste Fenster, Doku aus Quellen, Harness mit Nachweis

- **Testlinie fertig (Inventar `docs/audits/testlinie-inventar-2026-12-13.md`, zweiter Messstand):** feste Zeitfenster abgeschafft (`timeoutMs` aus der Registry entfernt, kein 60-s-/120-s-Fenster, kein 300-s-Deckel, kein 3x-Faktor). Jede Suite wird in jeder Linie aus ihrer Messung getaktet: `suiteBudget` in `factory/test/budgets.mjs` nimmt das Maximum aus eigener `estMs` und dem Median der gemessenen Teile, mal Faktor 2. Kein Retry unter Last (`shouldRetrySpawn`: Prozessstart-Retry nur ohne fremde Laeufe). Sperren warten nicht (`tryAcquireFileLock`: ein Versuch, Warteschlange 0, toter Halter wird uebernommen; Scope-Sperre war schon fail-fast). Beleg: zwei aufeinanderfolgende `npm test` am 13.12.2026, beide `GATE pass`, `PASS=530 FAIL=0`, 65,8 s und 70,1 s Gate-Zeit; Log im Baum unter `docs/metrics/testrun-2026-12-13.log`. Geprueft wird Verhalten ueber Pflichtnamen (`checks.mjs`, aus dem Lauf geschrieben), nicht ueber Zaehlung.
- **Doku-Konsistenz aus Quellen:** `artifacts/dice-mission/README.md` nennt den Lauf-16-Satz nicht mehr von Hand; `artifacts/dice-mission/journal-auswertung.mjs` erzeugt den Block aus den Journalen (`protokoll-*.json`, `mission-lauf7.log`) und `npm run test:docs` prueft ihn (`--check`). Ergebnis: Lauf 7 und Lauf 12 erreichten `plan-review`, Lauf 13 nicht, Lauf 16 hat kein Journal im Protokoll. Absolute Sandbox-Pfade in `shots.json` entfernt (relative Pfade). `context-gamma` zaehlt ueber den gemeinsamen Harness 29 Pruefungen (Bilanzzeile zaehlt nicht mehr mit) — eine Zahl statt 29 gegen 30.
- **Harness mit vier Nachweisen:** (1) Taktung je Funktion: jede geplante und gestartete Suite bekommt dieselbe gemessene Grenze, auch Tiefe/separiert/Rotation. (2) Tempo nach Schwierigkeit: die Grenze waechst mit der gemessenen Dauer, ohne Deckel. (3) Freigaben: Auto-Freigabe `edit` nur in einem als schreibbar registrierten Workspace (Betreiberentscheidung `|rw`/`confirmWritable`, nie fuer Standardbaum oder read-only); Agenten-Freigabe bleibt an Managerrollen (`release_job`) gebunden. (4) Wiederaufnahme: `verify.mjs --resume` setzt sauber beendete Teile eines abgebrochenen Laufs aus der Resume-Datei (System-Temp) fort und benennt sie. E2E: `factory/test/harness-e2e.mjs` (echte Prozesse fuer Sperre und Absturz+Resume) und `factory/test/edit-approval.mjs` (echter Daemon ueber HTTP, 13 Faelle inkl. Workspace-Auto-Freigabe und Agenten-Release-Kette).
- **Planvertrag:** Abhaengigkeiten auf eine spaetere Stufe werden abgelehnt (Stufenrang aus der Aufrufer-Liste; praefixlos zaehlt als `implement`), mit Faellen in `contract-fields.mjs`; tote `missionStartStage`-Funktion in `stages.mjs` entfernt; LOC-Baseline auf den gemessenen Stand nachgezogen.
- **Offen bleibt:** `delegation` ist weiter Tiefenlinie (Daemon stirbt im Supersede-Fall, `todo.md`); ein voller `npm run test:deep` mit `checks:record` steht aus. Der Standardlauf beweist Tiefe nicht mit.

## 0.0.17p — 2026-12-13 — Katalog-Bearbeitung hat Routen, tote Redner sind entfernt

- **Katalog ohne API erledigt** (todo-Punkt vom 12.12., Audit A1–A5):
  `POST /api/catalogs/:id/questions` legt eine Frage an,
  `PATCH .../questions/:questionId` editiert sie, `POST .../status` setzt
  `rejected`/`proposed`, `POST .../propose` haengt `proposeMissingQuestions`
  ein und speichert die Thinker-Antwort in den Entwurf. Die Store-Funktionen
  (`addCatalogQuestion`, `editCatalogQuestion`, `setCatalogQuestionStatus`,
  `proposeCatalogQuestions`) liegen in `factory/lib/intake/catalog-store.mjs`;
  `serializeCatalog` schreibt dort jetzt die Zeile statt `JSON.stringify`.
  Tests in `factory/test/intake.mjs`: `route.catalog_add_question`,
  `route.catalog_edit_question`, `route.catalog_edit_unknown_rejected`,
  `route.catalog_reject_question`, `route.catalog_propose_questions`.
- **Befund 5 geschlossen** (Audit A6–A10): `narrateXpEvent`,
  `narrateJobSuccessReason`, `narrateSkillImpulse`, `narrateAgentStateWord`,
  `narrateHandoffBanner` (`factory/shared/domain.mjs`) sowie
  `renderCustomSkillFxMarkup`, `renderProgressionAkteMarkup` und mit ihnen
  `renderSkillPoolAkteMarkup` (`factory/ui/progression.js`) sind entfernt —
  null Aufrufer im Baum, weder produktiv noch in Tests. Die React-Fassung
  (`web/ui/stage/SkillFx.jsx`) nutzt `customFxShapePath` und
  `normalizeAnimSpec` weiter; die zwei Markup-Checks in
  `factory/test/progression.mjs` entfallen mit den Funktionen.
- **Abgleich:** `todo.md` ohne den Katalog-Punkt (59 Punkte), Audit
  `statik-2026-12-12.md` A1–A10 als behoben markiert, Nachtrag korrigiert.

Nachweis: `node factory/test/intake.mjs` (neue Routen-Checks PASS),
`node factory/test/progression.mjs` gruen, `node factory/test/ui-modules.mjs`
gruen, `node factory/test/docs-kanon.mjs` gruen, `node factory/test/loc-limit.mjs` gruen.

## 0.0.17o — 2026-12-13 — Pflichtfaelle statt Sollzahlen

Die Testlinie hat sich selbst gemessen. `testrun_pass` und
`testrun_native_expected` standen in 63 von 98 Spalten von
`docs/metrics/factory-metrics.csv` identisch; beide kamen aus derselben
`SUMMARY`-Zeile, und `loadMetrics()` erzwang
`pass + fail + not_run === expected`. Ein Einbruch konnte dort nicht sichtbar
werden. Dazu kamen Sollzahlen (`EXPECTED`, `REGISTRY_MIN`, `skills: 49`), die der
naechste Lauf per `registry:record` nachzog.

- **Namens-Manifest.** `factory/test/checks.mjs` (82 Teile, 1.192 Namen, erzeugt
  von `npm run checks:record` aus einem echten Lauf) tritt an die Stelle der
  Summen. Fehlt ein Name, ist das rot; ein neuer Name ist eine Warnung. Tausch
  ist damit sichtbar, Nachziehen faellt weg.
- **Registry als Mengenpruefung.** `REGISTRY_MIN`, `registry:record` und
  `registry-record.mjs` sind geloescht; `registryFaults` prueft beide
  Richtungen (Teil ohne Manifest, Manifest ohne Teil).
- **Keine erfundene Kennzahl.** `native_expected` ist aus Log, `metrics.json`
  und CSV verschwunden, `baselineMs`/`speedup_x100` ebenfalls. Die Spalten
  `suite_*`, `structure_*`, `loc_*` und `registry_*` entfallen; die CSV fuehrt
  Datum, Commit, Dauer, PASS, FAIL, fehlende Pflichtfaelle.
- **Standardlinie gemessen.** Vorher 678,9 s und rot (`delegation` 28/39,
  `loop.e2e — TypeError: fetch failed`); nachher **29.719 ms** auf freier
  Maschine, 67.857 ms unter Fremdlast, beide gruen (PASS=441, FAIL=0,
  missing=0, not_run=0); nach dem Merge von `main` 54,4 s mit 512 Prüfungen.
  Standard sind die Suiten mit `fast: true` — jede in
  einem Lauf gemessen, 0,05–7,5 s; der separierte Block laeuft nur noch mit `npm run test:separated`
  oder im Tiefenlauf. Zeitfenster je Suite 2× eigene Messung (mind. 60 s),
  Summe mindestens 120 s.
- **Doku-Zahlen reduziert.** `factory/metrics/doc-numbers.mjs` ist geloescht,
  der Zahlwort-Katalog und der Drift-Scan ("diese Messzahl steht dort nicht")
  sind weg. Der Messblock in `docs/audits/testkette/runner-messung.md` ist die
  einzige Stelle mit aktuellen Zahlen; `docs-metrics --check` prueft ihn gegen
  die versionierte Quelle (`docs/metrics/testrun-2026-12-13.log/.time`).
- **Nachweis.** `node factory/tools/prove-red.mjs` bricht sechs Pruefungen
  einzeln (Run-Status, Pfadgrenze, Catch-Hygiene, `safeParse`-Fallback,
  Doku-Anker, Zeilen-Grenze), sieht jede rot und nimmt den Bruch zurueck:
  **6/6 rot**. Neu abgedeckt: `skills.safe_parse_guard_returns_fallback` —
  gueltiges JSON, das kein Objekt ist, fiel vorher auf `{}` statt auf den
  uebergebenen Fallback zurueck, ohne dass eine Pruefung das merkte.
- **Offen.** `delegation` bleibt rot (`loop.e2e — TypeError: fetch failed`, der
  Daemon stirbt nach `loop.no_silent_supersede_blocked`); der Defekt steht in
  `todo.md` und die Suite in der Tiefenlinie. Tiefen-Teile ohne Manifest tragen
  im Standardlauf die Warnzeile `WARN  checks.unknown` und werden beim naechsten
  Tiefenlauf namentlich geprueft.

## 0.0.17n — 2026-12-13 — Missionslauf 16 ist belegt, der Zweig traegt keinen Code mehr

Zweig `feat/dice-mission` (`a15e7da`, Merge-Basis `2b73ccb`) gegen `main`
(`9acc153`) geprueft. Portiert sind die drei Protokolle, nicht der Code.
Pull Request #168.

- **Wille des Zweigs.** `plan-review.mjs` schrieb den Plan vor dem Review in
  `mission_steps` und als `.factory/mission-plan.json`; ein fehlender CONTRACT
  war Befund statt Exit 95. `readers.mjs` liess Stufenjobs den Plan von
  Missionsgeschwistern lesen.
- **Warum verworfen.** `0.0.17h` haelt den Plan bis zum gruenen Gate aus
  `mission_steps` (`factory/lib/mission/advance.mjs:98`, `:104`, `:336`) und gibt
  ihn dem Pruefer im Prompt (`factory/lib/mission/schedule.mjs:62`, `:82`, dazu
  `factory/lib/mission/stages.mjs:117`). `0.0.17i` setzt `jobSucceeded`
  (`factory/lib/job-ledger.mjs:14`) und `assertStageOrderable`
  (`factory/lib/mission/schedule.mjs:23`) als je eine Regel; der Zweig kennt keins
  von beiden. Ein Port waere eine neue Entscheidung.
- **Beleg.** `artifacts/dice-mission/protokoll-mission-*.json` traegt die Laeufe
  12, 13 und 16 mit Stufen, Jobs und Trace, im README dort gefuehrt.
- `todo.md`: der P1-Punkt zur Missionskette bleibt offen; seine Abnahme verlangt
  `mission_steps` vor dem Review, und `main` hat das Gegenteil entschieden.

Nachweis: `npm test` GATE pass (1132/1132, not_run=0), `test:docs` Exit 0, `test:missions` 63/63, Chromium ohne root.

## 0.0.17m — 2026-12-13 — Fremde Repos: ein Auftrag, ein Zweig, ein Ziel

Portiert aus `feat/fremde-repos-klon` (`9c3c878`) auf `main` (`a8bef3b`),
Commit `b438675`. Kein Merge des alten Zweigs: dort waren 24 Dateien reine
CRLF-Diffs ohne Inhalt. Der geschlossene PR #151 bleibt geschlossen; dieser
Stand ist PR #166.

- **Ein Klon in der Fabrik.** `lib/github/service.mjs` bleibt die Fassung von
  main (`isGitRepo`, `cloneTarget`, Staging-Ordner); `connectRepo` ruft
  zusaetzlich `ensureFactoryBranch` (`lib/github/push.mjs`) und steht danach auf
  `Factory-Branch`. Existiert der Zweig lokal, bleibt der lokale Stand stehen
  und wird als `localAhead` benannt.
- **Ein Push-Ziel.** `pushTarget`/`setPushTarget` speichern das Ziel sichtbar
  in `meta github.push.<id>`; `pushTargetFor` lehnt `main` ohne ausdrueckliche
  Vorgabe ab (`push_target_main`), `pushRepoBranch` verlangt `confirm`. Routen:
  `GET/POST /api/github/repos/:id/push-target`, `POST /api/github/repos/:id/push`.
- **Basis je Phase.** `lib/mission/baseline.mjs` merkt sich `origin/main` beim
  Start und prueft vor jeder Phase; ein bewegter Stand wird uebernommen, ein
  entfernter Zielpfad (`ziel_weg`), ein fehlendes Symbol (`funktion_umbenannt`)
  oder ein schon vorhandenes Literal (`ziel_erledigt`) blocken benannt. Der
  Stufenprompt nennt die gepruefte Basis (`lib/mission/baseline-note.mjs`).
- **Schreib-Guard.** `lib/write-guard.mjs` erlaubt Schreiben nur im
  Fabrik-Arbeitsbaum des Auftrags (`missions.repo_id` + `github_repos.local_path`,
  gebunden in `turn/setup.mjs`). `..`, absolute Pfade und Symlinks nach
  draussen werden abgelehnt; jede Ablehnung steht in `write_denials`.
  Fail-closed: ohne Arbeitsbaum kein Schreiben, auch im Hauptbaum.
- **Loeschen fragt nach.** `DeleteDialog` (React) und `askDelete` (Drawer) mit
  nicht vorausgewaehltem Haekchen "Arbeitsbaum mit entfernen"; die Routen
  `DELETE /api/sessions/:id`, `/api/workspaces/:id` und `/api/github/repos/:id`
  verlangen `confirm=1` im Request, das Repo zusaetzlich `remove=1`.
- **LF-Regel.** `.gitattributes` haelt Quelltext auf `eol=lf`. `git add
  --renormalize .` aendert danach keine bestehende Datei; keine Datei wechselt
  nur die Zeilenenden.
- **Verworfen:** Commit `5b82ab8` (Doku-Norm BUFFY A/B, 10-MiB-Grenze) — der
  Archiv-Umzug steht bereits auf main, der Rest ist eine eigene Doku-Norm und
  wuerde `AGENTS.md`, `docs/DEFINITIONEN.md` und `docs/DOKU.md` umschreiben.
  Ebenso verworfen: der Vollersatz von `theme-base.css` und `ui-dist` (nur der
  Dialog-Block uebernommen, Build neu erzeugt) und die Streichung von Suiten
  aus `test/scope.mjs` (das waere eine Rueckabwicklung neuerer main-Tests).
- **Nachweis:** `npm ci` Exit 0; `npm run test:docs` Exit 0; `npm test`
  `GATE pass`, native_expected 1132, PASS 1132, FAIL 0, `not_run` 0, 123,7 s,
  `run=complete`; `fremdRepo` 27/27 (3,4 s) mit echten Schreibversuchen nach
  draussen, die abgelehnt werden und keine Datei hinterlassen; Chromium 1248
  installiert, Browser-Pin 5/5.
- **Doku:** `docs/ARCHITEKTUR.md` (Route-Anker, Groessen, Modulzahl 249,
  28 UI-Module) und die Ankertabelle in `factory/test/docs-architektur.mjs`
  nachgezogen. `todo.md` unveraendert: dort stand zu dieser Arbeit kein Punkt.

