# FACTORY — offene Arbeit

Stand: **12.12.2026**, Basis `main` @ `9bfcdf6` (#133, gemergt), Arbeitszweig
`fix/dispatch-stage-waits`, Version `0.0.14`. Erledigtes steht im [`CHANGELOG.md`](CHANGELOG.md), die ausführliche
Vorgeschichte im [`MILESTONES.md`](MILESTONES.md). Welches Dokument welche
Wahrheit besitzt, sagt der [`docs/DOKU.md`](docs/DOKU.md). Zielbild und Etappen
stehen in der [`docs/ROADMAP.md`](docs/ROADMAP.md).

**Belegregel.** Jeder Punkt nennt den Lauf oder die Datei, die ihn belegt. Was
am 10.12.2026 nicht geprüft wurde, steht als `UNVERIFIED` — weder als falsch
noch als grün. Punkte, deren Behauptung der Code widerlegt hat, sind aus dieser
Liste entfernt und im Changelog-Eintrag `0.0.13b` mit Beleg genannt.

## P0 — Delegationspfad und Lückenprobe

- [ ] **`turn/*` wird nur mittelbar bewiesen.** `gapsOrchestrator` fängt
  `setup.mjs` direkt (3/3 Mutanten). Für `turn/route.mjs`, `turn/exchange.mjs`,
  `turn/finish.mjs` und `turn/budget.mjs` sind die 10 Mutanten getötet, aber
  nicht von der schnellen zuständigen Suite: `loop-characterization` blieb grün,
  erst `workspace-registry.mjs` starb (`pass=21 fail=0`, Exit ungleich 0). Das
  belegt eine Abhängigkeit, keine Zusicherung über das Verhalten der Stelle.
  Abnahme: je Modul ein Fall, der den Mutanten in der eigenen Suite rot macht —
  dann steht `killed` statt `killed_by_other`. Beleg:
  `docs/audits/testkette/gaps-mutation.json`.
## P0 — Gate und Integration

- [ ] **Echte Provider-Kalibrierung fehlt weiter.** Das Werkzeug ist da
  (`factory/tools/gamma-calibration.mjs`, Mindestfallzahl
  `GAMMA_CALIBRATION_MIN_CASES = 30`), die Override-Tabelle
  `GAMMA_PROVIDER_RHO_MAX` bleibt leer. Beleg für beides:
  `factory/test/gamma-calibration.mjs`. Hier nicht möglich, weil ohne API-Key
  kein echter Prompt-Fall durch einen Provider läuft: die Fabrik liefert nur
  simulierte Jobs, und ein simulierter Fall ist keine Messung. Abnahme: je
  Provider mindestens 30 gebuchte Fälle mit `context_atoms`, dann ein
  Schätzwert mit Fallzahl und RMSE im Kommentar der Tabelle.

- [ ] **Agnes-Secret wird abgelehnt (HTTP 401).** Das Projekt-Secret `Agnes`
  liegt vor (`sk-…`, 73 Zeichen), aber `agnes-2.5-flash` und
  `agnes-3.0-flash` antworten am 11.12.2026 mit `Invalid token`. Beleg:
  `docs/evidence/e2e-live/2026-12-11-live.json`. Der Live-E2E läuft deshalb
  mit dem tragenden Secret `Nvidia` (`nemotron-3.5-lightning-30b-a3b`, Job
  `job-mxid2tac-e33ae5`, 23.933 ms, 6.880 Tokens). Abnahme: gültiger
  Agnes-Key im Secret, `npm run test:e2e:live` fährt den Job mit
  `agnes-2.5-flash` und endet mit HTTP 200.

- [ ] **Live-E2E ist eigene Abnahme, nicht Teil von `npm test`/`test:deep`.**
  `npm run test:e2e:live` startet einen echten Daemon, seeded den Modell-Pool
  und fährt einen echten Job gegen den Provider. Der Lauf braucht Netz und
  Secrets und bleibt deshalb außerhalb der Registry; ein fehlender Key ist
  rot, kein Skip. Beleg: `docs/evidence/e2e-live/` (maskierte Keys).

- [ ] **S3-Vorbedingungen ungeprüft.** Keyless-Health, Slot-Zählung ohne Key und
  Score-Rebuild außerhalb des Tests sind am 10.12.2026 **nicht** geprüft
  (`UNVERIFIED`); der frühere Zeilenanker `providers.mjs:247` ist falsch und
  wurde entfernt. Abnahme: je Vorbedingung ein benannter Test mit Exit-Code,
  dann S3.
- [ ] **Skill-Injektion, Budget, Veto.** A2 (Injekt wird hinten angehängt und
  zuerst gekürzt), A3 (Prompt-Budget default 0, belegt in
  `factory/lib/orchestrator/turn/context.mjs`, `budgetTokens`) und A6
  (`verdict:block` stoppt nichts) sind
  `UNVERIFIED`; A1/A5 (Wirkungsnachweis) fehlen. Abnahme: je Punkt ein Test,
  der ohne die Änderung rot ist.
- [ ] **Skill-Eskalation.** `is_workstyle` und `agent_pattern_bias` fehlen;
  der Beleg `DrawerHost.jsx:268` aus dem alten Stand ist falsch (dort steht
  `progressPct`) — die Stelle ist `UNVERIFIED`. Abnahme: Feld geschrieben,
  gelesen und in `ui-modules` geprüft.
- [ ] **Pointer-Beleg Restore/Delete fehlt.** Die Logik ist da, aber
  `deleteArchivedSession` hängt an `globalThis.confirm`
  (`factory/ui/store.js:929`); ohne Dialog-Handler löscht nichts und belegt
  nichts. Abnahme: Klick-Durchlauf mit Screenshot und Interaktionsprotokoll.
- [ ] **Windows-Runner-Enkel.** `factory/test/verify.mjs:213-225` beendet den
  Prozessbaum bei Timeout und Signal; ob ein Enkel auch bei normalem Ende
  aufgeräumt wird, ist `UNVERIFIED`, nicht widerlegt. Abnahme: Zählung der
  Waisen im Windows-Lauf.

## Eigentümer-Entscheid — Löschkette der Sessions

`factory/lib/session-repo.mjs:260` setzt `progression_ledger.ref_id` auf NULL,
`:264` löscht danach die Job-Zeile. Die XP-Summe bleibt, der Beleg fehlt; einen
Nachbuch-Pfad gibt es nicht. `node factory/tools/ledger-orphans.mjs` zählt die
Waisen je Rolle und Agent. Messung am 12.12.2026 auf der Arbeitskopie: **0
Zeilen, 0 XP** — der Baum trägt den Schaden nicht, die Mechanik erzeugt ihn.
Die Semantik der Löschung bleibt unverändert, bis einer der zwei Wege
entschieden ist.

- [ ] **(a) Job-Zeilen archivieren statt löschen.** `jobs` bekommt
  `archived_at` (oder eine `jobs_archive`-Tabelle); `deleteSession` verschiebt
  statt zu löschen, `ref_id` bleibt auflösbar. Aufwand: 2–3 Tage inkl. DDL,
  Migration und Tests. Risiko: jede Lesestelle auf `jobs` (Status, Board,
  Ledger, Recovery, Scheduler) muss Archivzeilen filtern; ein vergessener
  Filter zeigt gelöschte Jobs wieder an. Abnahme: `ledger-orphans` meldet 0,
  und kein Status-/Board-Pfad sieht die archivierte Zeile.
- [ ] **(b) Löschung verweigern, solange Ledger-Zeilen hängen.**
  `deleteSession` bricht mit `conflict` ab, solange ein Job der Session
  `progression_ledger`-Zeilen trägt; der Nutzer muss die XP vorher ausdrücklich
  verwerfen. Aufwand: 1 Tag inkl. Freigabe-Route und Tests. Risiko: Sessions
  lassen sich nicht mehr wegräumen, wenn niemand entscheidet; der
  Purge-Sweep braucht dieselbe Ausnahme oder eine dokumentierte Härtefall-Regel.
  Abnahme: Delete ohne Freigabe ist rot, mit Freigabe entstehen keine Waisen.

## P1 — Produkt offen

- [ ] **Drei Chromium-Teile im Tiefenlauf rot.** Am 11.12.2026 meldet
  `npm run test:deep` `FAIL` für `responsive`, `poolUi` und `releaseApi`:
  `skipVerdict` gibt `chromium` kein Skip-Recht, das Binary fehlt (kein
  `npm run test:ui:install` in diesem Lauf). Die frühere Formulierung „vier
  SKIP“ war falsch. Abnahme: `npm run test:ui:install` und ein Tiefenlauf mit
  0 FAIL in diesen drei Teilen; sonst bleibt der Punkt offen.

- [ ] **S3: benannte Pools mit eigenem Gewicht je `(Pool, Modell)`.** Heute gibt
  es keine benannten Pools mit eigenem Modellgewicht (`factory/lib/routing-policy.mjs`
  kennt Scope-Gewichte, keine Pool-Gewichte). Abnahme: Schema, Router-Auswahl,
  API und ein deterministischer Test mit zwei Pools und unterschiedlichen
  Gewichten.
- [ ] **RPM-Fenster bei legitimen Wellen über 100 Aufrufe/Minute.** Pro
  `chat()` gibt es genau einen Warteversuch (`factory/lib/llm.mjs:111`,
  `keyWaitUsed`); danach endet der Lauf mit `keys_busy`/Exit 3. Abnahme:
  Gesamtbudget statt eines Versuchs; Test mit 6 Jobs, cap 2, Fenster 2 s → alle
  `complete`.
- [ ] **Embeddings und Vektorsuche fehlen.** Keine Embedding-Pipeline, keine
  Vektorsuche, kein Rerank. Nicht als erledigt markieren, solange nur Keyword-
  und Score-Routing existiert.
- [ ] **Skill-Live-Outjob nicht belegt.** Parser und Anwendung sind gegen
  Fixtures geprüft; `collectAgentSkillOutjobContext`, `buildSkillOutjobMessages`
  und `applyOutjobSkillResult` mit echtem Provider und echten Kosten fehlen als
  Live-Abnahme.
- [ ] **`runGuildOutjob` hat keinen Aufrufer.** Die Funktion steht in
  `factory/lib/guild/outjob.mjs:97` und wird in `factory/lib/guild.mjs:27`
  re-exportiert; keine Route, kein Job und kein Test ruft sie. Der Live-Pfad ist
  `scheduleSkillOutjob` (`factory/lib/orchestrator/api/board.mjs:87`). Abnahme:
  Eigentümer-Entscheid — Aufrufer bauen, entfernen oder ausdrücklich als
  ungenutzt dokumentiert lassen; bis dahin bleibt der Export stehen und die
  Systembeschreibung nennt ihn „ohne Aufrufer“.
- [ ] **Gilden-UI für Handwahl und Fokus.** API und DB sind da
  (`POST /api/guild/select`, `GET /api/relation`), das Panel zeigt weder Pins
  noch Fokus/Marker/Rivalität. Abnahme: Pin setzen/lösen im Leitstand, Fokus
  und Rivale sichtbar, ohne die Automatik zu verlieren.
- [ ] **Relation-Eskalation ab Fokus 3 ist Prompt-Auftrag, kein Auto-Spawn.**
  Der Lauf fordert zwei Researcher plus Crosscheckerin an; die Runtime startet
  sie nicht selbst. Abnahme: Kind-Jobs werden aus der Eskalation erzeugt, der
  Prüfer wartet darauf, der Contract lehnt eine Abgabe ohne Gegencheck ab.
- [ ] **Unattributierte Befunde zählen nicht.** Ohne Nennung im Befund oder
  konkreten Elternjob bleibt `maker_id` leer; der Befund ist gespeichert, zählt
  aber in keiner Beziehung. Abnahme: optionales `agent`-Feld im Befund plus
  belegbarer Datei-Bezug, mit Test, der einen fremden Maker nicht belastet.
- [ ] **Kompetenz ist nicht je Aufgabendomane gelernt.** `rankGuild` zählt
  Domänenproben als kleinen Bonus, die Kompetenz selbst ist ein Median über
  alle Läufe. Abnahme: getrennter Score je `task_domain` mit Mindeststichprobe
  und Test, der zwei Personen für zwei Domänen unterschiedlich rankt.
- [ ] **Relation Combo ohne Live-Provider belegt.** Formel, Evidenz und
  Injektion sind gegen Fixtures geprüft; ein echter Review-Lauf mit Provider,
  Fokus-Eskalation und messbaren Kosten fehlt.
**Entschieden am 11.12.2026: `CVAR_MIN_SAMPLES` = 37 (gemessen).** Grundlage
ist der Lauf, der ab n = 37 stabil ist
(`docs/audits/analytics/cvar-stichprobe.md`). Die 36 waren zirkulär, eine 32
aus einem Fremdlauf ohne Beleg im Repo ist verworfen. Konstante, Anzeige,
Test und Audit sind nachgezogen; der Code steht in
`factory/lib/analytics/risk.mjs`.
- [ ] **Gamma-Kopplung an `skill-quality.mjs` ist eine Eigentümer-Entscheidung.**
  Formular, Belege und Wortabgleich fließen in den Qualitätswert ein
  (Bürokratie statt Wirkung). Das ist eine Designentscheidung, kein Fehler in
  dieser Baustelle, und bleibt hier offen; `GAMMA_PROVIDER_RHO_MAX` bleibt bis
  zur Kalibrierung bei 30 echten Fällen leer. Abnahme: dokumentierte
  Entscheidung, danach entweder entkoppelt oder die Kopplung begründet.
- [ ] **Fokus-Schwelle ohne Live-Provider belegt.** Der Anker
  (`agent_context_state.threshold_base`), der Pool ohne den Gemessenen und die
  Schrumpfung (`k = 13`) sind gegen echte Zeilen geprüft (`relation` 43, fünf
  eigene Fälle); ein Review-Lauf mit Provider, der die Eskalationsstufe
  tatsächlich auslöst, fehlt. Abnahme: ein Lauf, in dem eine belegte
  Fehlerserie Stufe 1 erreicht und ein einzelner Befund Stufe 0 bleibt.

## UI, Bühne und Optik (offen)

- [ ] **Docker-E2E ist nie grün belegt — nicht am gelöschten Leitstand
  gescheitert.** `factory/test/docker-user-e2e.mjs` (22 Treffer) und
  `docker-empty-workspace-e2e.mjs` (1 Treffer) warten auf `#jobform`, `#drawer`,
  `#drawer-body`, `#filters`, `#chats`. Diese IDs existieren in der React-Shell
  (`factory/web/DockComposer.jsx:237`, `DrawerHost.jsx:826`); die frühere
  Diagnose „klickt den gelöschten Vanilla-Leitstand“ war falsch. Der echte
  Stand: mit Docker und Provider nie grün belegt, hier nicht fahrbar. Abnahme:
  ein grüner Docker-Lauf mit Provider und gelesenem Log.
- [ ] **Ein Clip bei 900 px.** `.phead .hint` (Missions-Hinweis) schneidet bei
  900×844 ab; der Befund ist älter als `0.0.13` und nicht nachgeprüft
  (`UNVERIFIED`). Abnahme: Messung je Breakpoint, kein Überlauf.
- [ ] **Drawer in Overlay-Einträge zerlegen.** `DrawerHost.jsx` trägt sieben
  Ansichten in einem Monolithen. Abnahme: je Ansicht ein Registry-Eintrag,
  `ui-modules` grün, geöffnete Akte unverändert.
- [ ] **Monitor-Gruppe in den Registry-Vertrag.** `App.jsx` behandelt
  `pane: 'monitor'` als Sonderfall. Abnahme: Gruppe mit Kindern, Shell ohne
  Sonderzweig.
- [ ] **Sidebar teilen.** `WorkspaceSidebar.jsx` trägt Projekte, Sessions,
  Gilde, GitHub und Status. Abnahme: drei Einträge, keine tote Zeile.
- [ ] **Zustandsbilder für die 25 Rollen.** Nur die fünf Kernfiguren haben
  `state-*-cut.png`; alle anderen zeigen ihr Porträt bei jedem Status. Abnahme:
  `stateCutForPool` liefert für jede Rolle ein Bild, Ausschnitt-Union über alle
  sechs Fassungen, `test:assets` grün (siehe nächster Punkt).
- [ ] **`test:assets` als eigenes Gate.** Jede Manifest-Datei existiert, hat die
  erwartete Größe und Alpha; kein Pfad außerhalb `factory/web/ui/assets.js`.
  Der Portrait-Pool ist über `test:portraits` abgedeckt, Zustandsbilder und
  Requisiten nicht. Abnahme: ein Skript `test:assets` mit Exit 0.
- [ ] **Bühnenwechsel ist nicht live beobachtet.** Ein Situationswechsel wurde
  nie ausgelöst oder gemessen; Standbilder belegen nur den Ruhezustand.
  Abnahme: Wechsel bei laufendem Leitstand auslösen, Maskenposition und Zoom
  protokollieren, Screenshot.
- [ ] **Requisiten je Breakpoint.** Positionen aus dem Labor sind für
  1060×560 gedacht. Abnahme: zwei Kompositionen (breit/flach), keine Requisite
  außerhalb 0–100 %.
- [ ] **Crop der Raumbühne je Breakpoint.** `object-fit: cover` beschneidet das
  16:9-Bild bei 930 × 292 (Desktop) und 376 × 485 (mobil) stark; offen ist, ob
  der Ausschnitt je Breakpoint anders sitzt oder das Bild eine eigene Fassung
  bekommt.
- [ ] **Klick-Durchlauf der Bühne.** Drawer (Job/Akte/Modell), Release-Fenster,
  Level-Popup und Gilden-Handwahl sind nicht geklickt worden; `release-api`
  prüft nur Shell und Bühne. Abnahme: Protokoll, das jede besuchte Ansicht
  nennt.
- [ ] **`theme-base.css` schneiden.** Tokens, Primitives und Panel-Komponenten
  trennen; tote klassische Selektoren messbar entfernen, bevor sie jemand für
  gültig hält.
- [ ] **`VirtualList` mit variablen Kartenhöhen.** `BoardPanel` rechnet mit der
  gemessenen Obergrenze (252/288 px), nicht mit der echten Höhe je Karte.
  Abnahme: höhengenaue Vermessung oder feste Kartenhöhe ohne Textverlust, Test
  mit mehr als 30 Threads.
- [ ] **Asset-Labor: UX-Lücken aus Audit 4/5.** Traceability pro Pool-Karte
  (Pfad, Kopieren, „verdrahtet in“), Filter und Suche im 30er-Pool, ein
  Zustandsweg statt drei, Beleg-Block mit geladenen Bildern und Ladezeit,
  Fokusringe auf allen Buttons. Dazu: in der laufenden Bühne steht nirgends,
  welche Situation gilt.

## GitHub und Git-QA (offen)

- [ ] **GitHub-Panel und Session-Bericht ohne Browserbeleg.** Branch-Tabelle,
  PR-Knopf, gh-Import und `/api/sessions/:id/report` sind per Suite bzw. HTTP
  geprüft, aber nicht im Browser geklickt. Abnahme: Screenshot plus
  Interaktionsprotokoll für Desktop und Telefon.
- [ ] **Legacy-Systemjob ohne Live-Provider-Lauf.** Identität, Jobbindung und
  Sperren sind gegen eine Temp-DB belegt; ein echter Legacy-Job mit Provider,
  Contract und Kosten fehlt.

## Doku-Schulden (offen)

- [ ] **Benchmark-Beleg ist älter als der Orchestrator-Schnitt.** Die Rohlogs in
  `factory/benchmarks/live-2026-12-08-final/` (`base.jsonl` 20 Zeilen,
  `new.jsonl` 20, `base-attempts.jsonl` 24, echter NVIDIA-Lauf) sind vom
  08.12.2026 und damit älter als der Schnitt vom 11.12. (`orchestrator.mjs`
  1739 → 40 Zeilen Fassade, #126). Sie belegen keinen Lauf gegen den heutigen
  Orchestrator. Abnahme: neuer Live-Lauf auf dem heutigen Kopf oder ein
  ausdrücklicher Satz „nicht gegen den heutigen Stand gemessen“ an jeder Stelle,
  die die Zahlen zitiert; keine Doku-Stelle gibt den heutigen Stand als
  gemessen aus.

- [ ] **`MILESTONES.md` bleibt eine zweite Chronik.** Der Changelog ist
  kanonisch; das Tiefenarchiv ist eingefroren und verlinkt, aber nicht migriert.
  Eine Migration berührt historische Abschnitte und Prüfsummen — eigener
  Auftrag, nicht nebenbei.
- [ ] **Testzahlen jenseits des Kanons.** Der Kommentar in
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
