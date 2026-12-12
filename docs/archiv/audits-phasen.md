# Archiv — Phasen- und Status-Audits (2026-12-08 bis 2026-12-12)

Verdichtete Fassung von 20 Phasen-, Status-, UI- und Review-Audits. Jeder
Abschnitt nennt Datum, Frage, belegten Kern, den uebernommenen Mechanismus und
den offenen Rest. Die Langfassungen sind mit dem Schnitt vom 2026-12-12
entfallen; verbindlich sind Code, `CHANGELOG.md`, `todo.md` und
`docs/SYSTEMBESCHREIBUNG.md`.

## docs/audits/status/2026-12-10-branches-integration.md

Datum 10.12.2026, Basis `2699166`. Frage: in welcher Reihenfolge lassen sich
fuenf Remote-Branches ohne PR integrieren? Ergebnis: `e2e/preview-first` zuerst
(Konflikt in `factory/test/suites.mjs`), `cleanup/nullrisiko` und
`cut/monolithen` zu einer Branch zusammenlegen (Konflikt in
`factory/lib/guild.mjs`), `experiment/rpm-baseline` nur als Messbeleg sichern,
`lebendig/leitstand` zuletzt. Simuliert mit `git merge-tree`, nichts gemergt.
Weiterleben: die Reihenfolge und „Sollwerte nie zuruecksetzen“. Offen: der Merge.

## docs/audits/status/2026-12-10-merge-pruefung.md

Datum 10.12.2026, `2699166` nach PR #95. Review der fuenf gemergten Commits:
drei hielten ihre Behauptung, `ece8cbb` war zweimal falsch (Prompt-Baseline-Hash,
drei Suiten ohne Registry-Eintrag). Gate 567/567, `responsive-ui` rot ohne
`libglib`. Note **6.50**, „nur mit Auflagen“, kein Bump. Weiterleben:
Merge-Schwelle Note ≥ 7.00, kein offener P0, `npm test` und `test:docs` Exit 0.
Offen: `assertPersonaCanWork` ohne Aufrufer.

## docs/audits/status/blocker-ledger-2026-12-10.md

Datum 10.12.2026, `ea8157b`. Frage: welche Blocker-Typen sind belegt? Fuenf
Typen ueber den echten Guard (`--repro`): 5/5 Jobs `blocked`, Exit 96, fuenf
`hook.deny`-Ereignisse; Guard-Zeilen `factory/lib/hooks.mjs:68,87,91,97,113`.
Die Zahl echter Produktionsblocker ist **UNVERIFIED**, `factory/data/factory.db`
liegt nicht im Baum. Ergebnis: fuer vier von fuenf Typen ist „kein Patch“ richtig.
Weiterleben: `WRITE_PROTECTED_PATHS` und Deny-Gruende im Trace. Offen: Zaehlung
mit `--db`.

## docs/audits/status/modus-trennung-2026-12-10.md

Datum 10.12.2026, `cb495df`. Frage: sind Entwicklung und Produktion im Code
getrennt, nicht nur in der Doku? Ergebnis: `factory/shared/runtime-mode.mjs` ist
die eine Modusquelle (`development` Default, `FACTORY_MODE`/`NODE_ENV=production`,
unbekannter Wert = Startfehler). Produktion verlangt `FACTORY_DATA_DIR` oder
`FACTORY_DB`, 5xx liefert `Interner Fehler`/`internal_error`, keine CORS-Header,
Testhaken stumm, Bootstrap nur mit `FACTORY_BOOTSTRAP_ALLOW_PRODUCTION=1`.
Nachweis `runtime-mode.mjs` 28/28, `npm test` 576/576, Note **8.10**. Offen:
Containerlauf (A1, UNVERIFIED), `FACTORY_DB` allein (A3), `PORT`-Erbe (A4),
Sandbox (A5), Dev-Allowlist (A6). Der Kern steht seit diesem Schnitt verbindlich
in `AGENTS.md`.

## docs/audits/status/offene-arbeit-2026-12-08.md

Datum 08.12.2026, `e142d54`, sechs unabhaengige Slices. Frage: was ist wirklich
offen, unabhaengig von `todo.md`? 30 Punkte O1–O30, davon sieben P0 (roter
Tiefen-Gate `prompt-plan`-Hash, `ui-errors`, unmoeglicher `responsive`-Sollwert,
zu niedriger Registry-Floor, startunfaehige CI, Patch-Parallelitaet,
S3-Vorbedingungen). Note **7.65**. Spaeter erledigt: Leserecht
(`auth-read-default`, 44 Routen), `safeEnv`-Whitelist, 404 statt 500. Weiterleben:
die Punkte in `todo.md`; die Zaehlung belegt, dass ein Audit ohne Abarbeitung
nur Papier ist.

## docs/audits/status/repo-hygiene-2026-12-10.md

Datum 10.12.2026, `cb495df`. Frage: Skripte ohne Ziel, Reste, `.gitignore`,
Wurzelstruktur. Zehn Befunde H1–H10: zehn getrackte und ignorierte Logs, neun
byte-identische Bilddubletten (949 KiB), zwei Suiten ohne Registry-Eintrag, drei
Temp-Wurzeln ohne Ignore-Regel, `demo` laesst Prozesse auf 7810/7718, `RTK.md`
ohne Wurzelaufgabe. Nachher: 961 statt 970 Dateien, 64,2 statt 65,1 MiB,
112 Skripte, 0 fehlende Ziele, `nativeSum` 2126 → 2146. Drei Suiten waren schon
auf der Basis rot (`prompt-plan`, `edit-required`, `workspace-registry`). Offen:
`test:deep` mit 19 roten Teilen, alle umgebungsbedingt.

## docs/audits/status/rotation-2026-12-10.md

Datum 10.12.2026, `cb495df`. Frage: warum bleibt die Rotation bei Fall 3 von 9
stehen? Ursache: `factory/test/rotation.mjs` rief `dispatch_job` ohne
`acceptance`; `factory/lib/dispatch.mjs:67` verlangt sie seit `3530769`. Der Fall
verteidigte eine veraltete Wahrheit, der Schreibpfad war richtig. Reparatur:
Abnahme im Aufruf, Gegenprobe ohne Abnahme mit `COUNT(*) = 0`, Poll-Timeout im
429-Fall (5 s je Abruf, 60 s Budget). Nachher neun von neun, `npm test` Exit 0,
Note **8.10**. Offen: `docs/audits/testkette/metrics.json` nennt `measuredAt
2026-12-07` und `nativeExpected 1564` gegen `nativeSum 2126` in `suites.mjs`.

## docs/audits/status/write-schutz-mission-2026-12-10.md

Datum 10.12.2026, `cb495df`. Frage: kann ein Job mit Schreibrecht Missionslogik
oder Gewichtung ueberschreiben? Ja: `factory/lib/mission` und
`factory/lib/weighting.mjs` fehlten in `WRITE_PROTECTED_PATHS`; alle drei
Schichten (`hooks.mjs`, `tools.mjs`, `mission/artifact.mjs`) lesen dieselbe Liste.
Ergaenzt: `factory/lib/mission.mjs`, `factory/lib/mission`,
`factory/lib/weighting.mjs`, vier Pruefungen in `factory/test/paths-guard.mjs`
(drei Deny, ein Allow), `EXPECTED.pathsGuard` 17 → 21, `nativeSum` 2126 → 2130,
Note **8.92**. Weiterleben: Hausordnung 1 und die Guard-Zeile in
`docs/ARCHITEKTUR.md`. Offen: Altfunde O1–O30.

## docs/audits/status/ui-polish-2026-12-10/audit.md

Datum 10.12.2026, `cb495df`, Bundle 691,59 kB. Frage: Clip, Skeleton, Lesbarkeit,
Touch-Flaechen, Fokus. Missions-Hinweis bei 900 px von 207/259 auf 285/285;
Textknoten unter 11 px von 74 auf 0 (390 px); Touch-Flaechen unter 24 px von 16
auf 0; Requisiten ausserhalb 3/5 → 0/5; Plaketten 6/6 sichtbar. `store.js` fuehrt
`booted`, die Topbar zeigt bis zur ersten Antwort Skelette statt Nullen. Note
**8.05**, „bedingt releasefaehig“. Offen: `test:deep`/`responsive-ui` auf
Chromium-Host (UNVERIFIED), Buehnen-Textkarte bei 390 px, Klick-Durchlauf,
Fehlerpfad des Ladezustands.

## docs/audits/ui/01-bestandsaufnahme-2026-12-08.md

Datum 08.12.2026, `5a1146e`. Frage: was war vor dem UI-Schnitt da, was fliegt
raus, was traegt? Zwei Renderer fuer dieselbe Szene, 45 `factory/ui`-Module,
`/klassik`, PNGs in 102 Dateien, `theme.css` als zweite Wahrheit. Entfernt:
23 UI-Dateien, zwei Tests, zwei Skripte; `/klassik` und `/index.html` liefern 302
auf `/`. Weiterleben: ein Einstieg (`l4.html`), eine Registry, eine Pfadwahrheit
(`factory/ui/assets.js`). Die Zahlen belegen „eine Wahrheit pro Bild“.

## docs/audits/ui/02-phasenplan-rework.md

Datum 08./09.12.2026. Frage: in welcher Reihenfolge wird der UI-Rework
abgenommen? Erledigt: P0 (Schnitt, 23 Dateien, Registry), P1 (PNG-Buehne, sechs
Schnitte 1060×560), P6 (Optik Phase 1). Offen: P2 (Panel-Vertrag, Overlays aus
der Shell, Sidebar teilen), P3 (Zustandsbilder fuer 25 Rollen, Requisiten je
Breakpoint), P4 (Klick-Durchlauf, Release-Modal, 899 und 901 px, 1240, Bewegung,
First Paint), P5 (`theme-base.css` 146 kB schneiden). Nachgetragen: `graph`
40 → 13, `projection` 13 → 10, `performance` 17 → 9 Pruefungen; `npm test`
374/374. Weiterleben: die Phasenlogik und „eine Wahrheit pro Ding“.

## docs/audits/ui/03-posts-aus-ereignissen.md

Datum 09.12.2026. Frage: woher kommen Agenten-Posts, ohne eine dritte Wahrheit?
Antwort: einbahnig aus `events` (`job.queued/start/end`, `mission.blocked`,
`hook.deny`, `board.*`), geschrieben von `factory/lib/forum/scribe.mjs` mit
`event_seq` und `fact_key` als Dedupe. Die einzige Luecke ist „hat gebaut“: es
gibt kein `artifact.created`, ein Post darf nur behaupten, was Contract,
Workspace und Exit hergeben. Weiterleben: Forum-Abschnitt in
`docs/SYSTEMBESCHREIBUNG.md` und `GET /api/forum`.

## docs/audits/ui/04-phase-1-optik.md

Datum 09.12.2026, Branch `lebendig/ui` auf `edad0dc`. Frage: wird der Leitstand
lebendiger ohne neuen Inhalt? 1440 px 0 Clips und 0 Ueberlappungen; 900 px genau
ein bekannter Clip (`.phead .hint`); Ebenen-Tiefe 2–8 px bei `full`, 0 bei
`not`/`prefers-reduced-motion`; `BoardPanel.itemHeight` 156 → 252/288.
Weiterleben: `factory/ui/theme-l4.css` und
`factory/web/ui/stage/RoomStage.jsx`. Offen: variable Kartenhoehen, der 900-px-Clip
(spaeter im UI-Polish geschlossen).

## docs/audits/pr/60-review.md

Datum 07.12.2026, PR #60, Head `de757677`, Basis `c2602d2`. Frage: mergebar?
Nein: `mergeable: false`, `DIRTY`, `rebaseable: false`. GitHub zaehlt 77 Dateien,
der Zwei-Punkt-Vergleich **160** mit +17.224/−17.069; ein naiver Merge haette
33 Pfade geloescht (11 Skill-Module, 6 Routenmodule, 2 UI-Module, 6 Tests),
`skills.mjs` auf 2.038 Zeilen und `server.mjs` zum Monolithen gedreht. Die Tests
waren gruen, weil der PR den Test loeschte, der den Rueckschritt bewies.
Weiterleben: „Diff gegen den Basisstand, nicht gegen den Branchpunkt“ und das
Verbot, Tests zu entfernen, um gruen zu werden.

## docs/audits/relation/01-adaptive-gilde.md

Datum 08.12.2026, `5a1146e`. Frage: traegt die adaptive Gilde neun
Nutzerforderungen ohne zweite Wahrheit? Identitaet und Telemetrie getrennt
(`jobs.guild_identity_id`), Gilde liest `model_scores` statt zu schreiben,
`relation_evidence` append-only, Maker/Ticker/Marker in `agent_context_state`,
Relation Combo ausserhalb der vier Skill-Slots, Editor-Rivalitaet gepaart,
30 Sitze / 12 im Room / Decke 100. Note **8.05**. Offen: Fokus-Eskalation war
Prompt-Auftrag, kein automatischer Spawn; kein Live-Provider, kein Browser.

## docs/audits/relation/02-polish-haertung.md

Datum 08.12.2026, WIP nach Audit 01. Frage: Fullscan und Haertung ueber sechs
Scopes. UI-Handwahl (Pin/Auto, Fokus, Marker, Rivale) umgesetzt, kanonische
Findings (`problem`, `required_correction`, `pfad:zeile`, `reviewedJobId`),
Attribution ohne Raten, Sanitizer und Contract als letzter Systemblock,
Token-Gate fuer Gilde und Relation. `npm test` 412/412, `test:guild` 36/36,
`test:relation` 31/31, Note **8.55**. Offen: Eskalation wird angefordert, nicht
ausgefuehrt; Live-Beleg mit echtem Provider fehlt.

## docs/audits/integration/phase-1.md

Datum 09.12.2026, Basis `4776aa5`, Branch `integ/phase-1`. Frage: haelt jede der
fuenf Integrationsbranches ihre Behauptung vor dem Merge? Vier halten
(Forum-Chronik mit genau einem Schreiber, eine Cast-Quelle, Optik ohne Fachpfad,
Deadcode ohne Leser, ein `chromium.launch`). Die Cast-Branch beschrieb einen
Orchestrator-Schnitt, den die Basis nicht mehr hatte — die Basis gewann, die
Anker wurden neu gemessen. Ein Messfehler flog auf: das Suchmuster fuer den
Forum-Schreiber fand `INSERT OR IGNORE` nicht. Querschnitt: 141 Module,
19 Gate-Suiten, `nativeSum` 2079. Browser und Docker blieben UNVERIFIED.

Nachtrag 12.12.2026: Die damalige Begruendung „Docker klickt ins Leere“ ist
falsch. `factory/test/docker-user-e2e.mjs` klickt `#jobform` (`:170`),
`#chats` (`:171`), `#drawer.open` (`:220`), `#drawer-body` (`:221`) und
`#filters` (`:226`); alle fuenf existieren im React-Shell
(`DockComposer.jsx:237`, `SessionsPanel.jsx:37`, `DrawerHost.jsx:815` und
`:826`, `TracePanel.jsx:83`). Der Status ist **nie gruen belegt**, nicht
„klickt ins Leere“. Ohne antwortenden Docker-Daemon (`docker version`:
`failed to connect to the docker API at npipe:...dockerDesktopLinuxEngine`)
bleibt der Nachweis `UNVERIFIED` und wird nicht als bestanden gefuehrt;
belegt ist nur, dass die Selektoren existieren, das Dockerfile die UI nicht
baut und der Lauf `factory/ui-dist` aus dem Baum braucht.

## docs/audits/skills/01-echtheit-und-wirkung.md

Datum 07./08.12.2026, HEAD `c2602d2`. Frage: wirkt der Skill-Layer oder sieht er
nur so aus? Zwei Systeme mit einem Namen — statische `skill/*.md` (15 Dateien,
37.014 B) und gelernte Skills; die Tier-Tabelle ist gebaut, aber ohne
`FACTORY_PROMPT_BUDGET_TOKENS` bleibt `budgetTokens = 0`, der Produktivpfad
injiziert alles. Wirkung nicht gemessen (keine Kontrollgruppe, kein Report),
`power_value` steuert nichts, `verdict: block` ist ein Datenfeld ohne Gate.
Note **5.70**. Sieben Auftraege A1–A7; offen blieben A1 (Wirkungsnachweis),
A2 (Injektionsreihenfolge), A3 (Budget), A6 (semantisches Veto).

## docs/audits/auftragskonkretisierung.md

Datum 09.12.2026, Live-DB mit 487 Jobs und 4.779 Provider-Calls. Frage: warum
verliert jeder weitergegebene Auftrag seine Abnahme? Acht Bruchstellen, darunter
`JOB_INPUT_SCHEMA` ohne `acceptance`, `entriesFrom` verwirft Zusatzfelder, der
Gate-Check in `job-queue.mjs:174` kann bei leerer Abnahme nie feuern,
`contract.mjs` prueft `minLength` nicht. Messung: `acceptance` in 0 von 487 Jobs,
0 von 19 Missionen; 100 Ergebnisse (20,5 %) mit Vagheitsmarkern, keines in
`contract_error`; 45 % der Jobs enden nicht sauber; `evil-twin` hatte 0 Jobs.
Phasen 1–3 (Key-Sperre, Abnahme durch die Kette, Lilith/Falsifizierung) danach
umgesetzt; der Live-Beleg fuer `contract-advance` blieb offen.

## docs/audits/analytics/gamma-kalibrierung.md

Datum 10.12.2026. Frage: laesst sich `rho_max` der Kontextguete aus echten
Laeufen schaetzen? `factory/tools/gamma-calibration.mjs` misst je Provider die
Faelle mit `context_atoms` und schaetzt `rho_max` im Raster 0 … 0,2; unter
`GAMMA_CALIBRATION_MIN_CASES = 30` liefert es `null` mit Grund. Ergebnis: keine
Provider mit gemessenen Abschnitten, Tabelle leer, Default `GAMMA_RHO_MAX =
0.03` bleibt. Kalibrierung ist **messbar, nicht erledigt**. Offen: 30 echte Jobs
je Provider und ein von Hand eingetragener Wert mit Fallzahl und RMSE.
