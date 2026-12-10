# FACTORY — offene Arbeit

Stand: **10.12.2026**, Basis `main` @ `0.0.13` (`cb495df`), Doku-Schnitt
`0.0.13b`. Erledigtes steht im [`CHANGELOG.md`](CHANGELOG.md), die ausführliche
Vorgeschichte im [`MILESTONES.md`](MILESTONES.md). Welches Dokument welche
Wahrheit besitzt, sagt der [`docs/DOKU.md`](docs/DOKU.md). Zielbild und Etappen
stehen in der [`docs/ROADMAP.md`](docs/ROADMAP.md).

**Belegregel.** Jeder Punkt nennt den Lauf oder die Datei, die ihn belegt. Was
am 10.12.2026 nicht geprüft wurde, steht als `UNVERIFIED` — weder als falsch
noch als grün. Punkte, deren Behauptung der Code widerlegt hat, sind aus dieser
Liste entfernt und im Changelog-Eintrag `0.0.13b` mit Beleg genannt.

## P0 — Gate und Integration

- [ ] **`prompt.baseline_sha256` ist rot.** `npm run test:deep` (10.12.2026)
  meldet `FAIL prompt.baseline_sha256 — 7a6c4bd5aa11…`; die Baseline in
  `factory/test/prompt-plan.mjs` steht auf 28 Rollen, der Baum hält 39
  (`ls factory/roles/*.txt | wc -l`). Abnahme: Baseline mit einem begründeten,
  datierten Messlauf nachziehen, `prompt-plan` grün, Hash im Changelog nennen.
- [ ] **`test:deep` trennt Umgebung von Befund.** Am 10.12.2026 endet
  `npm run test:deep` mit Exit 1 und `native_expected=2053 PASS=1971 FAIL=20
  not_run=62`; 14 der 20 FAILs kommen ohne Provider, ohne `gh` oder ohne
  Chromium zustande (`loop.e2e`, `rpm.lauf`, `live.lauf`, `approve.setup`,
  `session.api.*`, `delegation` 13/39, `edit.approval_from_db`, `rotation` 7/9,
  `release.branch_binding`, `release.api.lauf`, `responsive.lauf`,
  `workspaces.browse_rejects_protected_path`). Abnahme: fehlende Umgebung wird
  als `SKIP` mit Grund gemeldet, nicht als `FAIL`; ein rotes Gate bedeutet dann
  wieder einen Befund.
- [ ] **Voller Tiefenlauf mit Provider, `gh` und Chromium fehlt.** Ohne diese
  drei ist `test:deep` nicht grün zu bekommen. Chromium: `npm run test:ui:install`
  (Pfad `…/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome` fehlt am
  10.12.2026). Abnahme: Exit 0 dokumentiert, Sollwerte = Ist.
- [ ] **S3-Vorbedingungen ungeprüft.** Keyless-Health, Slot-Zählung ohne Key und
  Score-Rebuild außerhalb des Tests sind am 10.12.2026 **nicht** geprüft
  (`UNVERIFIED`); der frühere Zeilenanker `providers.mjs:247` ist falsch und
  wurde entfernt. Abnahme: je Vorbedingung ein benannter Test mit Exit-Code,
  dann S3.
- [ ] **Skill-Injektion, Budget, Veto.** A2 (Injekt wird hinten angehängt und
  zuerst gekürzt), A3 (Prompt-Budget default 0, belegt in
  `orchestrator.mjs:643`) und A6 (`verdict:block` stoppt nichts) sind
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

## P1 — Produkt offen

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

## UI, Bühne und Optik (offen)

- [ ] **Docker-E2E klickt den gelöschten Vanilla-Leitstand.**
  `factory/test/docker-user-e2e.mjs` (22 Treffer) und
  `docker-empty-workspace-e2e.mjs` (1 Treffer) warten auf `#jobform`, `#drawer`,
  `#filters`, `#chats`. Die Fälle brechen an der Wartestelle ab. Abnahme:
  Selektoren der L4-Shell, grüner Lauf mit Docker und Provider.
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

- [ ] **Zehn Laufzeitlogs sind getrackt, obwohl `.gitignore` sie als Laufzeit
  führt.** `docs/audits/testkette/*.log` steht dort als „kein Quellstand“, zehn
  Dateien liegen aber im Baum (`git ls-files 'docs/audits/testkette/*.log' | wc -l`
  = 10), und `factory/test/docs-metrics.mjs` liest `runner-final.log` als
  Quelle. Abnahme: Metrik-Quelle auf eine getrackte, geprüfte Datei legen,
  danach die Logs aus dem Baum nehmen und `docs-metrics` grün halten.
- [ ] **`MILESTONES.md` bleibt eine zweite Chronik.** Der Changelog ist
  kanonisch; das Tiefenarchiv ist eingefroren und verlinkt, aber nicht migriert.
  Eine Migration berührt historische Abschnitte und Prüfsummen — eigener
  Auftrag, nicht nebenbei.
- [ ] **Historische Audits markieren.** `docs/audits/**` ist Beleg mit Datum,
  keine Pflichtwahrheit; einzelne Dateien beschreiben gelöschte Pfade (etwa
  `docs/audits/weights/04-typography-ui.md` zu `theme.css` und `index.html`,
  `docs/audits/testkette/ci-blocker.md` zu einer gestrichenen CI). Abnahme:
  Kopfzeile „historisch, Stand <Datum>“ je Datei oder Überführung nach
  `docs/audits/status/`. Revier: Audit-Schnitt, nicht der Doku-Kanon.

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
