# Archiv — Phasen- und Status-Audits (2026-12-08 bis 2026-12-12)

Verdichtete Belege der abgeschlossenen Phasen. Jeder Eintrag nennt Datum, Frage,
belegten Kern, was davon im Baum weiterlebt und was offen blieb. Die Langfassungen
sind mit dem Schnitt vom 2026-12-12 entfallen; verbindlich sind Code, Tests,
`CHANGELOG.md` und `todo.md`. Die dreizehn Phasen-Audits, deren Ergebnis direkt in
Code oder Gate einging, stehen hier mit Datei und Zahl, nicht mit Prosa.

## docs/audits/status/2026-12-10-branches-integration.md

Datum 10.12.2026, Basis `origin/main` `2699166`. Frage: in welcher Reihenfolge
lassen sich fünf Remote-Branches ohne PR integrieren, ohne Sollwerte
zurückzudrehen? Ergebnis: `e2e/preview-first` zuerst (ein Konflikt in
`factory/test/suites.mjs`), `cleanup/nullrisiko` und `cut/monolithen` zu einer
Branch `struktur` zusammenlegen (Konflikt in `factory/lib/guild.mjs`),
`experiment/rpm-baseline` nur als Messbeleg sichern, `lebendig/leitstand` zuletzt
rebasen. Der Lauf hat nichts gemergt; er hat simuliert (`git merge-tree`).
Weiterleben: die Reihenfolge und die Regel „Sollwerte nie auf den alten Stand
zurücksetzen“ gelten für jede Integration. Offen blieb der eigentliche Merge.

## docs/audits/status/2026-12-10-merge-pruefung.md

Datum 10.12.2026, `origin/main` `2699166` nach PR #95. Unabhängiger Review der
fünf gemergten Commits: drei hielten ihre Behauptung, `ece8cbb` war an zwei
Stellen falsch (Prompt-Baseline-Hash, drei Suiten ohne Registry-Eintrag). Gate
567/567, `responsive-ui` rot wegen fehlender `libglib`. Gesamtnote **6.50**,
Urteil „nur mit Auflagen“, kein Versions-Bump. Weiterleben: die Merge-Schwelle
(Note ≥ 7.00, kein offener P0, `npm test` und `test:docs` Exit 0 im PR-Kopf) und
der korrigierte Hash in `factory/test/prompt-plan.mjs`. Offen blieb die
Persona-Erlaubnis ohne Durchsetzungspunkt (`assertPersonaCanWork` ohne Aufrufer).

## docs/audits/status/blocker-ledger-2026-12-10.md

Datum 10.12.2026, `main` `ea8157b`. Frage: welche Blocker-Typen sind belegt und
welches Schreibrecht wäre eng genug? Belegt sind fünf Typen über den echten Guard
(`--repro`): 5/5 Jobs `blocked`, Exit 96, fünf `hook.deny`-Ereignisse; die
Guard-Zeilen stehen in `factory/lib/hooks.mjs:68,87,91,97,113`. Die Zahl echter
Produktionsblocker ist **UNVERIFIED**, weil `factory/data/factory.db` nicht im
Baum liegt. Ergebnis: für vier von fünf Typen ist die richtige Antwort **kein
Patch** — Runtime-Dateien, gesperrte Pfade und Ausbrüche bleiben zu. Weiterleben:
`WRITE_PROTECTED_PATHS` und die Deny-Gründe im Trace. Offen: Zählung mit `--db`.

## docs/audits/status/modus-trennung-2026-12-10.md

Datum 10.12.2026, `main` `cb495df`. Frage: Entwicklung und Produktion müssen im
Code getrennt sein, nicht in der Doku behauptet. Ergebnis: `factory/shared/runtime-mode.mjs`
ist die eine Modusquelle (`development` Default, `FACTORY_MODE=production` oder
`NODE_ENV=production`, unbekannter Wert = Startfehler). Produktion verlangt
`FACTORY_DATA_DIR` oder `FACTORY_DB`, liefert bei 5xx `Interner Fehler` plus
`internal_error`, sendet keine CORS-Header, schaltet Testhaken stumm und
verweigert Bootstrap ohne `FACTORY_BOOTSTRAP_ALLOW_PRODUCTION=1`. Nachweis
`runtime-mode.mjs` 28/28, `npm test` 576/576, Gesamtnote **8.10**. Offen:
Containerlauf (A1, UNVERIFIED ohne Docker), `FACTORY_DB` allein (A3), `PORT`-Erbe
(A4), Sandbox-Modus (A5), engere Dev-Allowlist (A6). Die Kernaussage — Werkbank
hier, Release dort — steht seit diesem Schnitt verbindlich in `AGENTS.md`.

## docs/audits/status/offene-arbeit-2026-12-08.md

Datum 08.12.2026, `main` `e142d54`, sechs unabhängige Slices. Frage: was ist
wirklich offen, unabhängig von `todo.md`? Ergebnis: 30 Punkte O1–O30, davon sieben
P0 — roter Tiefen-Gate (`prompt-plan`-Hash), `ui-errors`, unmöglicher
`responsive`-Sollwert, zu niedriger Registry-Floor, startunfähige CI,
Patch-Parallelität, S3-Vorbedingungen. Gesamtnote **7.65**. Später erledigt:
Leserecht (`auth-read-default` 44 Routen), `safeEnv`-Whitelist, 404 statt 500 auf
unbekannte Ressourcen. Weiterleben: die offenen Punkte stehen in `todo.md`; die
Zählung ist der Beleg, dass ein Audit ohne Abarbeitung nur Papier ist.

## docs/audits/status/repo-hygiene-2026-12-10.md

Datum 10.12.2026, `main` `cb495df`. Frage: Skripte ohne Ziel, Reste, `.gitignore`,
Wurzelstruktur. Zehn Befunde H1–H10: zehn getrackte und ignorierte Logs,
neun byte-identische Bilddubletten (949 KiB), zwei Suiten ohne Registry-Eintrag,
drei Temp-Wurzeln ohne Ignore-Regel, `demo` hinterlässt Prozesse auf 7810/7718,
`RTK.md` ohne Wurzelaufgabe. Nachher: 961 statt 970 Dateien, 64,2 statt 65,1 MiB,
112 Skripte, 0 fehlende Ziele, `nativeSum` 2126 → 2146. Drei Suiten waren schon
auf der Basis rot (`prompt-plan`, `edit-required`, `workspace-registry`) und
bleiben vorbestehend. Offen: `test:deep` mit 19 roten Teilen, alle umgebungsbedingt.

## docs/audits/status/rotation-2026-12-10.md

Datum 10.12.2026, `main` `cb495df`. Frage: warum bleibt die Rotation bei Fall 3
von 9 stehen? Ursache: `factory/test/rotation.mjs` rief `dispatch_job` ohne
`acceptance`; `factory/lib/dispatch.mjs:67` verlangt sie seit `3530769`. Der Fall
verteidigte eine veraltete Wahrheit, der Schreibpfad war richtig. Reparatur:
Abnahme im Aufruf, Gegenprobe ohne Abnahme mit `COUNT(*) = 0`, Poll-Timeout im
429-Fall (5 s je Abruf, 60 s Budget). Nachher neun von neun, `npm test` Exit 0, Note
**8.10**. Offen: `docs/audits/testkette/metrics.json` nennt `measuredAt 2026-12-07`
und `nativeExpected 1564` gegen `nativeSum 2126` in `suites.mjs`.

## docs/audits/status/write-schutz-mission-2026-12-10.md

Datum 10.12.2026, `main` `cb495df`. Frage: lässt sich die Missionslogik oder die
Gewichtung von einem Job mit Schreibrecht überschreiben? Ja: `factory/lib/mission`
und `factory/lib/weighting.mjs` fehlten in `WRITE_PROTECTED_PATHS`; alle drei
Schichten (`hooks.mjs`, `tools.mjs`, `mission/artifact.mjs`) lesen dieselbe Liste.
Ergänzt wurden `factory/lib/mission.mjs`, `factory/lib/mission` und
`factory/lib/weighting.mjs`, mit vier Verhaltensprüfungen in
`factory/test/paths-guard.mjs` (drei Deny-Fälle, ein Allow-Fall),
`EXPECTED.pathsGuard` 17 → 21 und `nativeSum` 2126 → 2130. Note **8.92**.
Weiterleben: Hausordnung 1 in `docs/SYSTEMBESCHREIBUNG.md` und die Guard-Zeile in
`docs/ARCHITEKTUR.md`. Offen blieben die Altfunde O1–O30 aus dem Offenstands-Audit.

## docs/audits/status/ui-polish-2026-12-10/audit.md

Datum 10.12.2026, Basis `cb495df`, Bundle 691,59 kB. Frage: Clip, Skeleton,
Lesbarkeit, Touch-Flächen, Fokus. Ergebnis: Missions-Hinweis bei 900 px von
207/259 auf 285/285, sichtbare Textknoten unter 11 px von 74 auf 0 (390 px),
Touch-Flächen unter 24 px von 16 auf 0, Requisiten außerhalb 3/5 → 0/5, Plaketten
6/6 sichtbar. `store.js` führt `booted`; bis zur ersten Antwort zeigt die Topbar
Skelette statt Nullen. Note **8.05**, Urteil „bedingt releasefähig“. Offen:
`test:deep`/`responsive-ui` auf Chromium-Host (hier UNVERIFIED), Bühnen-Textkarte
bei 390 px, Klick-Durchlauf der Fenster, Fehlerpfad des Ladezustands.

## docs/audits/ui/01-bestandsaufnahme-2026-12-08.md

Datum 08.12.2026, Basis `5a1146e`. Frage: was war vor dem UI-Schnitt da, was
fliegt raus, was trägt danach? Befund: zwei Renderer für dieselbe Szene, 45
`factory/ui`-Module, klassischer Leitstand unter `/klassik`, PNGs in 102 Dateien,
`theme.css` als zweite Wahrheit. Entfernt: 23 UI-Dateien, zwei Tests, zwei
Skripte; `/klassik` und `/index.html` liefern 302 auf `/`. Weiterleben: ein
Einstieg (`factory/ui/l4.html`), eine Registry, eine Pfadwahrheit
(`factory/ui/assets.js`). Die Zahlen sind der Beleg für „eine Wahrheit pro Bild“.

## docs/audits/ui/02-phasenplan-rework.md

Datum 08./09.12.2026. Frage: in welcher Reihenfolge wird der UI-Rework
abgenommen? P0 (Schnitt, 23 Dateien, Registry) und P1 (PNG-Bühne, sechs
Bühnenschnitte 1060×560) und P6 (Optik Phase 1) sind erledigt. P2
(Panel-Vertrag, Overlays aus der Shell, Sidebar teilen), P3 (Zustandsbilder für
25 Rollen, Requisiten je Breakpoint), P4 (Klick-Durchlauf, Release-Modal, 899 px/901 px)
und 1240, Bewegung, First Paint) und P5 (`theme-base.css` 146 kB schneiden)
bleiben offen. Nachgetragen: `graph` 40 → 13, `projection` 13 → 10,
`performance` 17 → 9 Prüfungen auf die neuen Module; `npm test` 374/374.
Weiterleben: die Phasenlogik und die Regel „eine Wahrheit pro Ding“.

## docs/audits/ui/03-posts-aus-ereignissen.md

Datum 09.12.2026. Frage: woher kommen Agenten-Posts, ohne eine dritte Wahrheit zu
erfinden? Antwort: einbahnig aus `events` — `job.queued/start/end`,
`mission.blocked`, `hook.deny`, `board.*` —, geschrieben von
`factory/lib/forum/scribe.mjs` mit `event_seq` und `fact_key` als Dedupe. Die
einzige Lücke ist „hat gebaut“: es gibt kein `artifact.created`, ein Post darf
nur behaupten, was Contract, Workspace und Exit hergeben. Weiterleben: der
Forum-Abschnitt in `docs/SYSTEMBESCHREIBUNG.md` und `GET /api/forum`.

## docs/audits/ui/04-phase-1-optik.md

Datum 09.12.2026, Branch `lebendig/ui` auf `edad0dc`. Frage: wird der Leitstand
lebendiger ohne neuen Inhalt? Ergebnis: 1440 px 0 Clips und 0 Überlappungen,
900 px genau ein bekannter Clip (`.phead .hint`, Missions-Hinweis), Ebenen-Tiefe
2–8 px bei `full` und 0 bei `not`/`prefers-reduced-motion`, `BoardPanel.itemHeight`
von 156 auf 252/288. Weiterleben: die Optik in `factory/ui/theme-l4.css` und
`factory/web/ui/stage/RoomStage.jsx`. Offen blieben variable Kartenhöhen und der
900-px-Clip, der im UI-Polish-Audit geschlossen wurde.

## docs/audits/pr/60-review.md

Datum 07.12.2026, PR #60, Head `de757677`, Basis `c2602d2`. Frage: ist der PR
mergebar? Nein: `mergeable: false`, `DIRTY`, `rebaseable: false`. GitHub zählt 77
Dateien, der lokale Zwei-Punkt-Vergleich **160** Dateien mit +17.224/−17.069; ein
naiver Merge hätte 33 Pfade gelöscht (11 Skill-Module, 6 Routenmodule, 2
UI-Module, 6 Tests), `skills.mjs` auf 2.038 Zeilen und `server.mjs` zum Monolithen
zurückgedreht. Die eigenen Tests waren grün, weil der PR den Test löschte, der den
Rückschritt bewiesen hätte. Weiterleben: die Regel „Diff gegen den Basisstand,
nicht gegen den Branchpunkt“ und das Verbot, Tests zu entfernen, um grün zu werden.

## docs/audits/relation/01-adaptive-gilde.md

Datum 08.12.2026, Basis `5a1146e`. Frage: trägt die adaptive Gilde neun
Nutzerforderungen, ohne eine zweite Wahrheit zu bauen? Ergebnis: Identität und
Telemetrie getrennt (`jobs.guild_identity_id`), Gilde liest `model_scores` statt
zu schreiben, `relation_evidence` append-only, Maker/Ticker/Marker in
`agent_context_state`, Relation Combo außerhalb der vier Skill-Slots,
Editor-Rivalität gepaart, 30 Sitze / 12 im Room / Decke 100. Note **8.05**.
Offen: Fokus-Eskalation war Prompt-Auftrag, kein automatischer Kind-Job-Spawn;
kein Live-Provider, kein Browser.

## docs/audits/relation/02-polish-haertung.md

Datum 08.12.2026, WIP nach Audit 01. Frage: Fullscan und Härtung über sechs
Scopes. Ergebnis: UI-Handwahl (Pin/Auto, Fokus, Marker, Rivale) umgesetzt,
kanonische Findings (`problem`, `required_correction`, `pfad:zeile`,
`reviewedJobId`), Attribution ohne Raten, Sanitizer und Contract als letzter
Systemblock, Token-Gate für Gilde und Relation. `npm test` 412/412,
`test:guild` 36/36, `test:relation` 31/31. Note **8.55**. Offen: Eskalation wird
angefordert, nicht ausgeführt; Live-Beleg mit echtem Provider fehlt.

## docs/audits/integration/phase-1.md

Datum 09.12.2026, Basis `4776aa5`, Branch `integ/phase-1`. Frage: hält jede der
fünf Integrationsbranches ihre Behauptung vor dem Merge? Ergebnis: vier halten
(Forum-Chronik mit genau einem Schreiber, eine Cast-Quelle, Optik ohne
Fachpfad, Deadcode ohne Leser, ein `chromium.launch`); die Doku der
Cast-Branch beschrieb einen Orchestrator-Schnitt, den die Basis nicht mehr hatte,
also gewann die Basis und die Anker wurden neu gemessen. Ein Messfehler wurde
dabei gefunden: das Suchmuster für den Forum-Schreiber fand `INSERT OR IGNORE`
nicht. Querschnitt am Ende: 141 Module, 19 Gate-Suiten, `nativeSum` 2079.
Browser und Docker blieben UNVERIFIED.

## docs/audits/skills/01-echtheit-und-wirkung.md

Datum 07./08.12.2026, HEAD `c2602d2`. Frage: wirkt der Skill-Layer oder sieht er
nur so aus? Ergebnis: zwei Systeme mit einem Namen — statische `skill/*.md`
(15 Dateien, 37.014 B) und gelernte Skills; die Tier-Tabelle ist gebaut, aber
ohne `FACTORY_PROMPT_BUDGET_TOKENS` bleibt `budgetTokens = 0` und der
Produktivpfad injiziert alles. Wirkung ist nicht gemessen (keine Kontrollgruppe,
kein Report), `power_value` steuert nichts, `verdict: block` ist ein Datenfeld
ohne Gate. Note **5.70**. Sieben Aufträge A1–A7; A1 (Wirkungsnachweis), A2
(Injektionsreihenfolge), A3 (Budget), A6 (semantisches Veto) blieben offen.

## docs/audits/auftragskonkretisierung.md

Datum 09.12.2026, Live-DB mit 487 Jobs und 4.779 Provider-Calls. Frage: warum
verliert jeder weitergegebene Auftrag seine Abnahme? Acht Bruchstellen, darunter
`JOB_INPUT_SCHEMA` ohne `acceptance`, `entriesFrom` verwirft Zusatzfelder, der
Gate-Check in `job-queue.mjs:174` kann bei leerer Abnahme nie feuern und
`contract.mjs` prüft `minLength` nicht. Messung: `acceptance` in 0 von 487 Jobs,
0 von 19 Missionen; 100 Ergebnisse (20,5 %) mit Vagheitsmarkern, keines davon in
`contract_error`; 45 % der Jobs enden nicht sauber. `evil-twin` hatte 0 Jobs.
Phasen 1–3 (Key-Sperre, Abnahme durch die Kette, Lilith/Falsifizierung) sind
danach umgesetzt; der Live-Beleg für `contract-advance` blieb offen.

## docs/audits/analytics/gamma-kalibrierung.md

Datum 10.12.2026. Frage: lässt sich `rho_max` der Kontextgüte aus echten Läufen
schätzen? Werkzeug `factory/tools/gamma-calibration.mjs` misst je Provider die
Fälle mit `context_atoms` und schätzt `rho_max` im Raster 0 … 0,2; unter
`GAMMA_CALIBRATION_MIN_CASES = 30` liefert es `null` mit Grund. Ergebnis: keine
Provider mit gemessenen Abschnitten, Tabelle leer, Default `GAMMA_RHO_MAX = 0.03`
bleibt. Kalibrierung ist damit **messbar, nicht erledigt**. Offen: 30 echte Jobs
je Provider und ein von Hand eingetragener Wert mit Fallzahl und RMSE.
