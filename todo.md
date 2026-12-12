# FACTORY — offene Arbeit

Stand: **12.12.2026**, Basis `main` @ `d454fbe` (#140, gemergt), Version
`0.0.16`, Arbeitszweig `docs/governance-p0-entschieden`. Belegt mit
`git ls-remote origin main`; der lokale Tracking-Ref wird vom Sandbox-Fetch
nicht nachgezogen und stand auf `d61e332` (#136) — er ist keine Quelle. Erledigtes steht im [`CHANGELOG.md`](CHANGELOG.md), die
ausführliche Vorgeschichte im [`MILESTONES.md`](MILESTONES.md). Welches Dokument
welche Wahrheit besitzt, sagt der [`docs/DOKU.md`](docs/DOKU.md). Zielbild und
Etappen stehen in der [`docs/ROADMAP.md`](docs/ROADMAP.md).

**Status-Regel.** Jeder Punkt trägt genau einen Status: `beauftragt` (Auftrag
mit Abnahme liegt vor, niemand hat ihn noch erledigt), `Eigentümer` (Entscheid
beim Betreiber, keine Codeänderung), `entschieden` (Festlegung gilt, nichts zu
tun) oder `behoben` (nachgezogen, mit Beleg). `UNVERIFIED` steht zusätzlich im
Text, wo eine Behauptung weder belegt noch widerlegt ist — es ersetzt keinen
Status. Kein Punkt bleibt ohne Status.

**Zählung.** 53 Punkte: 40 `beauftragt`, 6 `Eigentümer`, 4 `entschieden`,
3 `behoben` — Summe 53. Genau ein Status je Zeile; die vier Statuswörter in
dieser Regel zählen nicht mit.

**Belegregel.** Jeder Punkt nennt den Lauf oder die Datei, die ihn belegt. Was
am 10.12.2026 nicht geprüft wurde, steht als `UNVERIFIED` — weder als falsch
noch als grün. Punkte, deren Behauptung der Code widerlegt hat, sind aus dieser
Liste entfernt und im Changelog-Eintrag `0.0.13b` mit Beleg genannt.

## P0 — Governance (Phase 1, 12.12.2026)

Analyse mit allen Belegen:
[`docs/audits/governance/2026-12-12.md`](docs/audits/governance/2026-12-12.md).

- [ ] `entschieden` **Benutzerprofil liegt in der öffentlichen Historie — akzeptiert.**
  `factory/memory/user-profile.md` (42 Zeilen) kam mit `703b826` (05.12.) und
  ging mit `5f76e81` (11.12.); im Baum ist es weg, in jedem Klon bleibt es
  abrufbar, und das Repository ist öffentlich (GitHub-Seite ohne Anmeldung).
  Inhalt wurde nicht gelesen. **Entschieden am 12.12.2026 durch den
  Eigentümer:** die Historie wird **nicht** umgeschrieben (`git filter-repo`
  findet nicht statt), das Repository bleibt öffentlich lesbar, die
  Veröffentlichung erfolgt später unter einem anderen Account. Wortlaut:
  „Die ist egal, die Repo wird wenn sie fertig ist eh auf einem anderen
  Account veröffentlicht, und da steht nichts Schlimmes drin.“ **Akzeptiert
  ist nicht behoben:** die Datei bleibt in jedem Klon abrufbar, und kein
  Lauf und kein Gate ändert daran etwas.

- [ ] `beauftragt` **`npm ci` allein macht das Gate nicht fahrbar.** Repro auf
  einem nackten Host: `npm ci && npm run test:ui:install && npm test` →
  `native_expected=968 PASS=967 FAIL=1`, `GATE fail: browserPin`, Chromium
  `exitCode=127` (`libglib-2.0.so.0 fehlt`); `responsive-ui.mjs`, `pool-ui.mjs`
  und `release-api.mjs` melden `libX11.so.6, libXcomposite.so.1,
  libXdamage.so.1 fehlen`. Nach `npm run test:ui:libs` (44 Pakete, kein root)
  gemessen: dieselben drei Suiten 11/11, 3/3, 12/12 und `npm test` **968/968,
  GATE pass**. Der Schritt steht nur in der Fehlermeldung, nicht in `npm ci`,
  nicht in `postinstall` und nicht im Hook; der Hook hat damit einen
  Doku-Commit abgewiesen. Abnahme: `test:ui:libs` im `postinstall` oder in der
  Meldung des Hooks, danach ein Push ohne Handarbeit.

- [ ] `beauftragt` **Vier Remote-Zweige neben `main`.** `feat/vertrag-und-netz`,
  `fix/fehlerklassen`, `freebuff/e0c27791562812722dc38e03` und
  `rework/logik-battle-exit97` liegen auf `origin`, alle vier sind vollstaendig
  in `main` enthalten (`0` Commits voraus). Abnahme: entscheiden — loeschen
  (gemergt) oder als Zweck benennen; bis dahin bleibt `main` nicht der einzige
  Zweig, wie der Auftrag ihn wollte.

- [ ] `beauftragt` **Doku-Anker zeigen ins Leere.** 945 Anker `Datei:Zeile` in
  Markdown, 144 hinter dem Dateiende, 85 auf `orchestrator.mjs`, davon 81 hinter
  dem Ende der 40-Zeilen-Fassade (#126). Kein Gate prüft Anker. Repro:
  Messskript in `docs/audits/governance/2026-12-12.md`. Abnahme: ein Wächter in
  `test:docs`, der Anker gegen `wc -l` prüft, und die 144 Stellen nachgezogen.

- [ ] `beauftragt` **`0.0.13a` existiert nicht, der Commit behauptet es.**
  `e8bd49b` schreibt „Alle 26 Suffixe … a bis r liegen im Archiv“; im Baum
  stehen 25 (`b`–`z`), `s` liegt im CHANGELOG, `0.0.13a` nirgends. Abnahme:
  Satz im Changelog-Eintrag `0.0.14` berichtigen, Zahl gegen
  `docs/changelog/ARCHIV.md` prüfen.

- [ ] `beauftragt` **Zeilengrenze hat einen blinden Fleck.** `loc-limit.mjs:34-37`
  scannt nur `factory/lib`, `factory/ui`, `factory/web`; `factory/test/**` ist
  ausgenommen, `factory/server/**` und `factory/mcp.mjs` in keiner Gruppe.
  20 Dateien über 400 Zeilen, Produktionscode darunter `factory/mcp.mjs` (415)
  und `factory/server/routes/flow.mjs` (525). Abnahme: `server` und `mcp.mjs`
  in den Scan, Bestand in die Baseline.

- [ ] `beauftragt` **74 leere Catches, einer fail-open.** Gezählt mit dem Muster
  aus `catch-hygiene.mjs:21` über `lib`, `server`, `ui`, `web` (74 von 312).
  `test/catch-hygiene.mjs` verlangt nur einen Kommentar, keine Begründung.
  `routing/keystore.mjs:83-85` macht aus einem kaputten Key-Zustand „kein
  Zustand“ und gibt einen gesperrten Key wieder frei. Abnahme: Fall, der einen
  kaputten Zustand als gesperrt behandelt oder den Fehler protokolliert.

- [ ] `beauftragt` **`worker.parallel` und `job.no_key_not_executed` ohne Lauf.**
  Beide stehen in `factory/test/e2e.mjs:1091` und `:1341` (auf `b1419849`
  `:1081`/`:1331`; `#138` verschiebt um zehn Zeilen), also im Browserlauf, der
  nicht Teil des Gates ist. `job.no_key_not_executed` widerspricht
  `lib/llm/keys.mjs:13` **nicht** — der S2-Kommentar `e2e.mjs:1080-1084` nennt
  dieselbe Regel. Für `worker.parallel` ist kein Zusammenhang mit den
  Warte-/RPM-Commits belegbar. Beide ohne eigenen Lauf. Abnahme: ein Lauf mit
  gelesenem Log, dann Status. Repro: `npm run test:e2e`.

- [ ] `behoben` **Sanitizer prüft Stämme.** Behoben in `9579cc7` (#138).
  `factory/lib/skills/sanitize.mjs` erkennt deutsche Imperative mit und ohne
  Endung, `leak`, `pastebin`, `pretend … act as`, Wartungsmodus, `curl … | sh`.
  Test: `factory/test/skills.mjs`, zehn Sätze, vier benannte Fälle, eine
  Kontrolle geht durch. Vorher `skills (49 Pruefungen, 6 Fehler)`, danach 0.
  Von mir nicht nachgefahren — Commit und Test gelesen.

- [ ] `behoben` **`/api` prüft den `Host`.** Behoben in `9579cc7` (#138).
  `factory/server/shared.mjs` (`requireTrustedHost`) vergleicht gegen die
  Bindungs-Allowlist, `factory/server.mjs` prüft vor der Token-Prüfung für
  jede `/api`-Route. Test: `factory/test/auth-routes.mjs`, vier Fälle:
  `127.0.0.1` 200, `localhost` 200, `evil.example` 403, `0.0.0.0` 403. Von mir
  nicht nachgefahren.

- [ ] `behoben` **`ui.modules` verlangte `export` vom Boot.** Behoben in
  `9579cc7` (#138). Auf `b1419849` prüfte `factory/test/e2e.mjs:429` `export`
  für `/ui/core.js`, `/ui/l4-boot.js` und `/ui/store.js`; `l4-boot.js` hat 150
  Zeilen und null Exporte, der Test war dort rot. Jetzt trennt
  `e2e.mjs:434-441`: Module liefern `export`, der Boot importiert `core` und
  `store`. Beleg im Commit: `npm run test:e2e` 80/80.

- [ ] `entschieden` **„929 von 929“ ist eine Gate-Zahl.** Herkunft `0a7379f`
  (`npm test` auf `23e8dcd`, GATE pass, 0 FAIL). Sie deckt weder `test:deep`
  noch `test:e2e`, `--e2e` oder `--docker`. Wer sie zitiert, nennt den Ausschnitt.

- [ ] `entschieden` **Kein CI, der Hook ist der Ersatz.** Am 08.12. entfernte
  `875e545` `.github/workflows/gate.yml` (33) und `skill-progression.yml` (32),
  Grund im Body und in der README-FAQ; `docs-kanon.mjs:209-223` macht eine
  Workflow-Datei rot. Der Hook hängt an `postinstall` und an `--no-verify`.
  Folge: kein serverseitiger Beleg, und das bleibt so.

## P0 — Delegationspfad und Lückenprobe

- [ ] `beauftragt` **`turn/*` wird nur mittelbar bewiesen.** `gapsOrchestrator` fängt
  `setup.mjs` direkt (3/3 Mutanten). Für `turn/route.mjs`, `turn/exchange.mjs`,
  `turn/finish.mjs` und `turn/budget.mjs` sind die 10 Mutanten getötet, aber
  nicht von der schnellen zuständigen Suite: `loop-characterization` blieb grün,
  erst `workspace-registry.mjs` starb (`pass=21 fail=0`, Exit ungleich 0). Das
  belegt eine Abhängigkeit, keine Zusicherung über das Verhalten der Stelle.
  Abnahme: je Modul ein Fall, der den Mutanten in der eigenen Suite rot macht —
  dann steht `killed` statt `killed_by_other`. Beleg:
  `docs/audits/testkette/gaps-mutation.json`.
## P0 — Gate und Integration

- [ ] `Eigentümer` **Echte Provider-Kalibrierung fehlt weiter.** Das Werkzeug ist da
  (`factory/tools/gamma-calibration.mjs`, Mindestfallzahl
  `GAMMA_CALIBRATION_MIN_CASES = 30`), die Override-Tabelle
  `GAMMA_PROVIDER_RHO_MAX` bleibt leer. Beleg für beides:
  `factory/test/gamma-calibration.mjs`. Hier nicht möglich, weil ohne API-Key
  kein echter Prompt-Fall durch einen Provider läuft: die Fabrik liefert nur
  simulierte Jobs, und ein simulierter Fall ist keine Messung. Abnahme: je
  Provider mindestens 30 gebuchte Fälle mit `context_atoms`, dann ein
  Schätzwert mit Fallzahl und RMSE im Kommentar der Tabelle.

- [ ] `Eigentümer` **Agnes-Secret wird abgelehnt (HTTP 401).** Das Projekt-Secret `Agnes`
  liegt vor (`sk-…`, 73 Zeichen), aber `agnes-2.5-flash` und
  `agnes-3.0-flash` antworten am 11.12.2026 mit `Invalid token`. Beleg:
  `docs/evidence/e2e-live/2026-12-11-live.json`. Der Live-E2E läuft deshalb
  mit dem tragenden Secret `Nvidia` (`nemotron-3.5-lightning-30b-a3b`, Job
  `job-mxid2tac-e33ae5`, 23.933 ms, 6.880 Tokens). Abnahme: gültiger
  Agnes-Key im Secret, `npm run test:e2e:live` fährt den Job mit
  `agnes-2.5-flash` und endet mit HTTP 200.

- [ ] `entschieden` **Live-E2E ist eigene Abnahme, nicht Teil von `npm test`/`test:deep`.**
  `npm run test:e2e:live` startet einen echten Daemon, seeded den Modell-Pool
  und fährt einen echten Job gegen den Provider. Der Lauf braucht Netz und
  Secrets und bleibt deshalb außerhalb der Registry; ein fehlender Key ist
  rot, kein Skip. Beleg: `docs/evidence/e2e-live/` (maskierte Keys).

- [ ] `beauftragt` **S3-Vorbedingungen ungeprüft.** Keyless-Health, Slot-Zählung ohne Key und
  Score-Rebuild außerhalb des Tests sind am 10.12.2026 **nicht** geprüft
  (`UNVERIFIED`); der frühere Zeilenanker `providers.mjs:247` ist falsch und
  wurde entfernt. Abnahme: je Vorbedingung ein benannter Test mit Exit-Code,
  dann S3.
- [ ] `beauftragt` **Skill-Injektion, Budget, Veto.** A2 (Injekt wird hinten angehängt und
  zuerst gekürzt), A3 (Prompt-Budget default 0, belegt in
  `factory/lib/orchestrator/turn/context.mjs`, `budgetTokens`) und A6
  (`verdict:block` stoppt nichts) sind
  `UNVERIFIED`; A1/A5 (Wirkungsnachweis) fehlen. Abnahme: je Punkt ein Test,
  der ohne die Änderung rot ist.
- [ ] `beauftragt` **Skill-Eskalation.** `is_workstyle` und `agent_pattern_bias` fehlen;
  der Beleg `DrawerHost.jsx:268` aus dem alten Stand ist falsch (dort steht
  `progressPct`) — die Stelle ist `UNVERIFIED`. Abnahme: Feld geschrieben,
  gelesen und in `ui-modules` geprüft.
- [ ] `beauftragt` **Pointer-Beleg Restore/Delete fehlt.** Die Logik ist da, aber
  `deleteArchivedSession` hängt an `globalThis.confirm`
  (`factory/ui/store.js:929`); ohne Dialog-Handler löscht nichts und belegt
  nichts. Abnahme: Klick-Durchlauf mit Screenshot und Interaktionsprotokoll.
- [ ] `beauftragt` **Windows-Runner-Enkel.** `factory/test/verify.mjs:213-225` beendet den
  Prozessbaum bei Timeout und Signal; ob ein Enkel auch bei normalem Ende
  aufgeräumt wird, ist `UNVERIFIED`, nicht widerlegt. Abnahme: Zählung der
  Waisen im Windows-Lauf.

## Eigentümer-Entscheid — Löschkette der Sessions (erledigt 12.12.2026)

Der Eigentümer hat Weg (a) entschieden; Weg (b) ist vom Tisch. `deleteSession`
archiviert die Job-Zeilen (`jobs.archived_at`, `factory/lib/session-repo.mjs`)
und laesst `progression_ledger.ref_id`, `agent_work_telemetry.job_id` und
`skill_impulses.job_id` stehen. Die aktive Lesemenge ist die Sicht
`jobs_active` (`factory/lib/db/migrate.mjs`), 36 Lesestellen in 20 Dateien
laufen darauf; Punktabfragen nach id bleiben auf `jobs`. Beleg:
`factory/test/ledger-orphans.mjs` (13/13: Job archiviert, `ref_id` steht, 0
Waisen, aktive Sicht blind, Altjob ohne Marke sichtbar) und
`factory/test/session-lifecycle.mjs` (Delete archiviert, Sweep raeumt die
Session-Zeile hart).

## P1 — Produkt offen

- [ ] `beauftragt` **Drei Chromium-Teile hängen am Lib-Schritt (siehe Governance-Block).** Am 11.12.2026 meldet
  `npm run test:deep` `FAIL` für `responsive`, `poolUi` und `releaseApi`:
  `skipVerdict` gibt `chromium` kein Skip-Recht, das Binary fehlt (kein
  `npm run test:ui:install` in diesem Lauf). Am 12.12.2026 nachgeprüft: mit
  `npm run test:ui:libs` laufen `responsive` 11/11, `poolUi` 3/3 und
  `releaseApi` 12/12. Der Punkt bleibt bis zu einem Tiefenlauf mit 0 FAIL offen. Abnahme: `npm run test:ui:install` und ein Tiefenlauf mit
  0 FAIL in diesen drei Teilen; sonst bleibt der Punkt offen.

- [ ] `Eigentümer` **S3: benannte Pools mit eigenem Gewicht je `(Pool, Modell)`.** Heute gibt
  es keine benannten Pools mit eigenem Modellgewicht (`factory/lib/routing-policy.mjs`
  kennt Scope-Gewichte, keine Pool-Gewichte). Abnahme: Schema, Router-Auswahl,
  API und ein deterministischer Test mit zwei Pools und unterschiedlichen
  Gewichten.
- [ ] `beauftragt` **Embeddings und Vektorsuche fehlen.** Keine Embedding-Pipeline, keine
  Vektorsuche, kein Rerank. Nicht als erledigt markieren, solange nur Keyword-
  und Score-Routing existiert.
- [ ] `beauftragt` **Skill-Live-Outjob nicht belegt.** Parser und Anwendung sind gegen
  Fixtures geprüft; `collectAgentSkillOutjobContext`, `buildSkillOutjobMessages`
  und `applyOutjobSkillResult` mit echtem Provider und echten Kosten fehlen als
  Live-Abnahme.
- [ ] `Eigentümer` **`runGuildOutjob` hat keinen Aufrufer.** Die Funktion steht in
  `factory/lib/guild/outjob.mjs:97` und wird in `factory/lib/guild.mjs:27`
  re-exportiert; keine Route, kein Job und kein Test ruft sie. Der Live-Pfad ist
  `scheduleSkillOutjob` (`factory/lib/orchestrator/api/board.mjs:87`). Abnahme:
  Eigentümer-Entscheid — Aufrufer bauen, entfernen oder ausdrücklich als
  ungenutzt dokumentiert lassen; bis dahin bleibt der Export stehen und die
  Systembeschreibung nennt ihn „ohne Aufrufer“.
- [ ] `beauftragt` **Gilden-UI für Handwahl und Fokus.** API und DB sind da
  (`POST /api/guild/select`, `GET /api/relation`), das Panel zeigt weder Pins
  noch Fokus/Marker/Rivalität. Abnahme: Pin setzen/lösen im Leitstand, Fokus
  und Rivale sichtbar, ohne die Automatik zu verlieren.
- [ ] `beauftragt` **Relation-Eskalation ab Fokus 3 ist Prompt-Auftrag, kein Auto-Spawn.**
  Der Lauf fordert zwei Researcher plus Crosscheckerin an; die Runtime startet
  sie nicht selbst. Abnahme: Kind-Jobs werden aus der Eskalation erzeugt, der
  Prüfer wartet darauf, der Contract lehnt eine Abgabe ohne Gegencheck ab.
- [ ] `beauftragt` **Unattributierte Befunde zählen nicht.** Ohne Nennung im Befund oder
  konkreten Elternjob bleibt `maker_id` leer; der Befund ist gespeichert, zählt
  aber in keiner Beziehung. Abnahme: optionales `agent`-Feld im Befund plus
  belegbarer Datei-Bezug, mit Test, der einen fremden Maker nicht belastet.
- [ ] `beauftragt` **Kompetenz ist nicht je Aufgabendomane gelernt.** `rankGuild` zählt
  Domänenproben als kleinen Bonus, die Kompetenz selbst ist ein Median über
  alle Läufe. Abnahme: getrennter Score je `task_domain` mit Mindeststichprobe
  und Test, der zwei Personen für zwei Domänen unterschiedlich rankt.
- [ ] `beauftragt` **Relation Combo ohne Live-Provider belegt.** Formel, Evidenz und
  Injektion sind gegen Fixtures geprüft; ein echter Review-Lauf mit Provider,
  Fokus-Eskalation und messbaren Kosten fehlt.
**Entschieden am 11.12.2026: `CVAR_MIN_SAMPLES` = 37 (gemessen).** Grundlage
ist der Lauf, der ab n = 37 stabil ist
(`docs/audits/analytics/cvar-stichprobe.md`). Die 36 waren zirkulär, eine 32
aus einem Fremdlauf ohne Beleg im Repo ist verworfen. Konstante, Anzeige,
Test und Audit sind nachgezogen; der Code steht in
`factory/lib/analytics/risk.mjs`.
- [ ] `Eigentümer` **Gamma-Kopplung an `skill-quality.mjs` ist eine Eigentümer-Entscheidung.**
  Formular, Belege und Wortabgleich fließen in den Qualitätswert ein
  (Bürokratie statt Wirkung). Das ist eine Designentscheidung, kein Fehler in
  dieser Baustelle, und bleibt hier offen; `GAMMA_PROVIDER_RHO_MAX` bleibt bis
  zur Kalibrierung bei 30 echten Fällen leer. Abnahme: dokumentierte
  Entscheidung, danach entweder entkoppelt oder die Kopplung begründet.
- [ ] `beauftragt` **Fokus-Schwelle ohne Live-Provider belegt.** Der Anker
  (`agent_context_state.threshold_base`), der Pool ohne den Gemessenen und die
  Schrumpfung (`k = 13`) sind gegen echte Zeilen geprüft (`relation` 43, fünf
  eigene Fälle); ein Review-Lauf mit Provider, der die Eskalationsstufe
  tatsächlich auslöst, fehlt. Abnahme: ein Lauf, in dem eine belegte
  Fehlerserie Stufe 1 erreicht und ein einzelner Befund Stufe 0 bleibt.

## UI, Bühne und Optik (offen)

- [ ] `Eigentümer` **Docker-E2E ist nie grün belegt — nicht am gelöschten Leitstand
  gescheitert.** `factory/test/docker-user-e2e.mjs` (22 Treffer) und
  `docker-empty-workspace-e2e.mjs` (1 Treffer) warten auf `#jobform`, `#drawer`,
  `#drawer-body`, `#filters`, `#chats`. Diese IDs existieren in der React-Shell
  (`factory/web/DockComposer.jsx:237`, `DrawerHost.jsx:826`); die frühere
  Diagnose „klickt den gelöschten Vanilla-Leitstand“ war falsch. Der echte
  Stand: mit Docker und Provider nie grün belegt, hier nicht fahrbar. Abnahme:
  ein grüner Docker-Lauf mit Provider und gelesenem Log.
- [ ] `beauftragt` **Ein Clip bei 900 px.** `.phead .hint` (Missions-Hinweis) schneidet bei
  900×844 ab; der Befund ist älter als `0.0.13` und nicht nachgeprüft
  (`UNVERIFIED`). Abnahme: Messung je Breakpoint, kein Überlauf.
- [ ] `beauftragt` **Drawer in Overlay-Einträge zerlegen.** `DrawerHost.jsx` trägt sieben
  Ansichten in einem Monolithen. Abnahme: je Ansicht ein Registry-Eintrag,
  `ui-modules` grün, geöffnete Akte unverändert.
- [ ] `beauftragt` **Monitor-Gruppe in den Registry-Vertrag.** `App.jsx` behandelt
  `pane: 'monitor'` als Sonderfall. Abnahme: Gruppe mit Kindern, Shell ohne
  Sonderzweig.
- [ ] `beauftragt` **Sidebar teilen.** `WorkspaceSidebar.jsx` trägt Projekte, Sessions,
  Gilde, GitHub und Status. Abnahme: drei Einträge, keine tote Zeile.
- [ ] `beauftragt` **Zustandsbilder für die 25 Rollen.** Nur die fünf Kernfiguren haben
  `state-*-cut.png`; alle anderen zeigen ihr Porträt bei jedem Status. Abnahme:
  `stateCutForPool` liefert für jede Rolle ein Bild, Ausschnitt-Union über alle
  sechs Fassungen, `test:assets` grün (siehe nächster Punkt).
- [ ] `beauftragt` **`test:assets` als eigenes Gate.** Jede Manifest-Datei existiert, hat die
  erwartete Größe und Alpha; kein Pfad außerhalb `factory/web/ui/assets.js`.
  Der Portrait-Pool ist über `test:portraits` abgedeckt, Zustandsbilder und
  Requisiten nicht. Abnahme: ein Skript `test:assets` mit Exit 0.
- [ ] `beauftragt` **Bühnenwechsel ist nicht live beobachtet.** Ein Situationswechsel wurde
  nie ausgelöst oder gemessen; Standbilder belegen nur den Ruhezustand.
  Abnahme: Wechsel bei laufendem Leitstand auslösen, Maskenposition und Zoom
  protokollieren, Screenshot.
- [ ] `beauftragt` **Requisiten je Breakpoint.** Positionen aus dem Labor sind für
  1060×560 gedacht. Abnahme: zwei Kompositionen (breit/flach), keine Requisite
  außerhalb 0–100 %.
- [ ] `beauftragt` **Crop der Raumbühne je Breakpoint.** `object-fit: cover` beschneidet das
  16:9-Bild bei 930 × 292 (Desktop) und 376 × 485 (mobil) stark; offen ist, ob
  der Ausschnitt je Breakpoint anders sitzt oder das Bild eine eigene Fassung
  bekommt.
- [ ] `beauftragt` **Klick-Durchlauf der Bühne.** Drawer (Job/Akte/Modell), Release-Fenster,
  Level-Popup und Gilden-Handwahl sind nicht geklickt worden; `release-api`
  prüft nur Shell und Bühne. Abnahme: Protokoll, das jede besuchte Ansicht
  nennt.
- [ ] `beauftragt` **`theme-base.css` schneiden.** Tokens, Primitives und Panel-Komponenten
  trennen; tote klassische Selektoren messbar entfernen, bevor sie jemand für
  gültig hält.
- [ ] `beauftragt` **`VirtualList` mit variablen Kartenhöhen.** `BoardPanel` rechnet mit der
  gemessenen Obergrenze (252/288 px), nicht mit der echten Höhe je Karte.
  Abnahme: höhengenaue Vermessung oder feste Kartenhöhe ohne Textverlust, Test
  mit mehr als 30 Threads.
- [ ] `beauftragt` **Asset-Labor: UX-Lücken aus Audit 4/5.** Traceability pro Pool-Karte
  (Pfad, Kopieren, „verdrahtet in“), Filter und Suche im 30er-Pool, ein
  Zustandsweg statt drei, Beleg-Block mit geladenen Bildern und Ladezeit,
  Fokusringe auf allen Buttons. Dazu: in der laufenden Bühne steht nirgends,
  welche Situation gilt.

## GitHub und Git-QA (offen)

- [ ] `beauftragt` **GitHub-Panel und Session-Bericht ohne Browserbeleg.** Branch-Tabelle,
  PR-Knopf, gh-Import und `/api/sessions/:id/report` sind per Suite bzw. HTTP
  geprüft, aber nicht im Browser geklickt. Abnahme: Screenshot plus
  Interaktionsprotokoll für Desktop und Telefon.
- [ ] `beauftragt` **Legacy-Systemjob ohne Live-Provider-Lauf.** Identität, Jobbindung und
  Sperren sind gegen eine Temp-DB belegt; ein echter Legacy-Job mit Provider,
  Contract und Kosten fehlt.

## Doku-Schulden (offen)

- [ ] `beauftragt` **Benchmark-Beleg ist älter als der Orchestrator-Schnitt.** Die Rohlogs in
  `factory/benchmarks/live-2026-12-08-final/` (`base.jsonl` 20 Zeilen,
  `new.jsonl` 20, `base-attempts.jsonl` 24, echter NVIDIA-Lauf) sind vom
  08.12.2026 und damit älter als der Schnitt vom 11.12. (`orchestrator.mjs`
  1739 → 40 Zeilen Fassade, #126). Sie belegen keinen Lauf gegen den heutigen
  Orchestrator. Abnahme: neuer Live-Lauf auf dem heutigen Kopf oder ein
  ausdrücklicher Satz „nicht gegen den heutigen Stand gemessen“ an jeder Stelle,
  die die Zahlen zitiert; keine Doku-Stelle gibt den heutigen Stand als
  gemessen aus.

- [ ] `beauftragt` **`MILESTONES.md` bleibt eine zweite Chronik.** Der Changelog ist
  kanonisch; das Tiefenarchiv ist eingefroren und verlinkt, aber nicht migriert.
  Eine Migration berührt historische Abschnitte und Prüfsummen — eigener
  Auftrag, nicht nebenbei.
- [ ] `beauftragt` **Testzahlen jenseits des Kanons.** Der Kommentar in
  `factory/test/suites.mjs` nennt weiter die alte native Summe aus der Zeit vor
  `0.0.13`; das Gate fährt heute 548 Prüfungen. Revier: Testkette, nicht der
  Doku-Kanon — hier nur notiert, damit die Zahl nicht wieder zwei Wahrheiten
  bekommt.

## Arbeitsregeln für diesen Stand

- Kein Haken ohne Lauf. Ein Build ist kein Browserbeweis, ein Stub kein
  Providerbeweis, ein Exit 0 kein Nachweis für ungetestete Pfade.
- `UNVERIFIED` ist ein Zustand, kein Freibrief: nicht als grün zählen, nicht als
  Fehler behaupten.
- Docker ist optional. Kein Gate, keine Etappe und kein Punkt dieser Liste
  verlangt einen Containerlauf; ohne Daemon bleibt die Abnahme `SKIP`.
- Keine erfundene Aktivität in der UI. Was leer ist, bleibt leer.
- Keine Secrets in Commits, Logs oder Markdown. NVIDIA-Zugänge bleiben in
  `.agents` beziehungsweise der lokalen Umgebung.
- Erledigtes wandert im selben Turn nach `CHANGELOG.md`; hier bleibt kein `[x]`.
- Kein `git commit`/`push` ohne vorherige Prüfung; Identität immer
  `VANNON091118 <vannon.fs1993@gmail.com>`, Body ausführlich, ohne
  `Generated`, `Co-Authored-By` oder Emoji.
