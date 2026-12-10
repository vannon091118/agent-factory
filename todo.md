# FACTORY — offene Arbeit

Stand: **10.12.2026**, Basis **`2699166`** (Merge PR #95), WIP bis
**`0.0.12`**. Der Doku-Kanon `0.0.10` liegt in diesem Stand; die
Versionsdetails stehen im [`CHANGELOG.md`](CHANGELOG.md).

Dieses Dokument enthält **ausschließlich offene Arbeit**. Erledigtes steht im
[`CHANGELOG.md`](CHANGELOG.md); die ausführliche Vorgeschichte im
[`MILESTONES.md`](MILESTONES.md). Welches Dokument welche Wahrheit besitzt, sagt
der [`docs/DOKU.md`](docs/DOKU.md). Das Zielbild und die Etappen stehen in der
[`docs/ROADMAP.md`](docs/ROADMAP.md); P2 wird dort geführt und hier nicht
dupliziert.

Vollbeleg der Offenstands-Prüfung (sechs read-only Slices gegen `e142d54`):
[`docs/audits/status/offene-arbeit-2026-12-08.md`](docs/audits/status/offene-arbeit-2026-12-08.md).

## P0 — Gate und Integration

- [ ] **Tiefen-Gate (`npm run test:deep`) auf `main` nicht gelaufen.** Am 10.12.
  lief das Gate mit 22 Suiten (567/567, Exit 0); 83 Teile hängen nur im
  Tiefenlauf. Einzeln gefahren und grün: `agnes-flash` 14/14, `battle-path`
  17/17, `identities` 36/36, `auth-routes` 18/18, `patch-crash` 5/5, `intake`,
  `model-pool`. Offen: ein vollständiger Lauf mit Chromium und echtem Provider.
  Abnahme: `test:deep` Exit 0, Sollwert = echte Zahl.
- [ ] **`responsive` ist unbewiesen.** Die Suite braucht Chromium; hier startet
  es nicht (`libglib-2.0.so.0` fehlt, kein root). Der Sollwert steht seit 10.12.
  auf 8 (gezählte Assertions in der Suite), gemessen ist er nicht. Abnahme: Lauf
  auf einem Host mit Chromium, Exit 0.
- [ ] **Arbeitserlaubnis der Persona hat keine Türe.** `canPersonaWork` und
  `assertPersonaCanWork` (`identities.mjs:497-509`) sind der vorgesehene
  Prüfpfad; außerhalb von `identities.mjs` ruft sie niemand. Ein Job ohne
  Erlaubnis fällt heute nicht auf, weil kein Pfad Personas für Arbeit auswählt.
  Abnahme: die Zuweisung ruft `assertPersonaCanWork`, ein Test weist einen Job
  ohne Erlaubnis ab.
- [ ] **Patch-Crash und Parallelität (Rest).** `patch-crash` 5/5 deckt SIGKILL
  zwischen zwei Writes, fremde Änderung und unlesbares Journal. Offen: zwei
  echte `apply`-Prozesse auf demselben Root (genau ein `applied`, ein
  `patch_locked`), Lock und Ist-Hash in `rollbackJournal`, keine Temp-Reste.
  Nicht in diesem Turn geprüft, deshalb weiter offen.
- [ ] **S3-Vorbedingungen.** Keyless-Health fehlt (0 Treffer `health`/`probe`),
  keylose Provider zählen einen synthetischen Leer-Key als Slot
  (`providers.mjs:247`), `rebuildModelScores` läuft nur im Test, Recovery
  schreibt keinen Score. Erst diese drei, dann S3.
- [ ] **Skill-Injektion, Budget, Veto.** A2 (Injekt wird hinten angehängt und
  zuerst gekürzt), A3 (Prompt-Budget default 0), A6 (`verdict:block` stoppt
  nichts) sind offen; A1/A5 (Wirkungsnachweis) fehlen weiter.
- [ ] **Skill-Eskalation.** `is_workstyle` und `agent_pattern_bias` fehlen;
  `DrawerHost.jsx:268` liest ein Feld, das nie gesetzt wird.
- [ ] **Pointer-Beleg Restore/Delete** fehlt. Die Logik ist da, aber
  `deleteArchivedSession` hängt an `confirm` (`store.js:812`); ein Klick ohne
  Dialog-Handler löscht nichts und belegt nichts.
- [ ] **Windows-Runner-Enkel** bleibt offen (`verify.mjs:213-225` räumt nur bei
  Timeout/Signal auf).

## P1 — Produkt offen

- [ ] **S3: benannte Pools mit eigenem Gewicht je `(Pool, Modell)`.** Heute gibt
  es keine benannten Pools mit eigenem Modellgewicht. Abnahme: Schema,
  Router-Auswahl, API und ein deterministischer Test mit zwei Pools und
  unterschiedlichen Gewichten.
- [ ] **RPM-Fenster bei legitimen Wellen über 100 Aufrufe/Minute.** Die
  Wartezeit selbst ist belegt (`rpm-window` 12/12, Fenster 60 s,
  `keyWaitCapMs`), keine 5-s-Grenze mehr. Offen ist der Fall über **mehr als
  ein** Fenster: pro `chat()` gibt es genau einen Warteversuch
  (`llm.mjs:111,256,275-277`); danach endet der Lauf mit `keys_busy`/Exit 3.
  Abnahme: Gesamtbudget statt eines Versuchs; Test mit 6 Jobs, cap 2, Fenster
  2 s → alle `complete`.
- [ ] **Embeddings und Vektorsuche fehlen.** Es gibt keine Embedding-Pipeline,
  keine Vektorsuche und kein Rerank. Nicht als erledigt markieren, solange nur
  Keyword- und Score-Routing existiert.
- [ ] **Visueller Chromium-Nachweis nur teilweise.** Bühne und Live-Event-
  Klassen sind per Screenshot belegt (`ui-event-proof.png`);
  Konfigurationsfenster, mobile Zustände und Restore/Delete sind es nicht.
  Chromium scheitert hier an `libglib`; Abnahme bleibt ein echter Browserlauf
  mit Screenshot und Interaktionsprotokoll.
- [ ] **Crash- und Parallelitätsnachweise fehlen.** Siehe P0; zusätzlich fehlt
  der Zwei-Prozess-Test auf demselben Root.
- [ ] **Skill-Live-Outjob nicht belegt.** Parser und Anwendung auf Fixtures sind
  getestet; `collectAgentSkillOutjobContext`, `buildSkillOutjobMessages` und
  `applyOutjobSkillResult` mit echtem Provider und echten Kosten fehlen als
  Live-Abnahme.

- [ ] **Gilden-UI für Handwahl und Fokus.** API und DB sind da
  (`POST /api/guild/select`, `GET /api/relation`), das Panel zeigt weder Pins
  noch Fokus/Marker/Rivalität. Abnahme: Pin setzen/lösen im Leitstand, Fokus
  und Rivale sichtbar, ohne die Automatik zu verlieren.
- [ ] **Relation-Eskalation ab Fokus 3 ist Prompt-Auftrag, kein Auto-Spawn.**
  Der Lauf fordert zwei Researcher plus Crosschecker an; die Runtime startet
  sie nicht selbst. Abnahme: Kind-Jobs werden aus der Eskalation erzeugt, der
  Prüfer wartet darauf, und der Contract lehnt eine Abgabe ohne Gegencheck ab.
- [ ] **Unattributierte Befunde zählen nicht.** Ohne Nennung im Befund oder
  konkreten Elternjob bleibt `maker_id` leer; der Befund ist gespeichert, zählt
  aber in keiner Beziehung. Der frühere Session-Fallback war Raten und ist
  entfernt. Abnahme: optionales `agent`-Feld im Befund plus ein belegbarer
  Datei-Bezug, mit Test, der einen fremden Maker nicht belastet.
- [ ] **Kompetenz ist nicht je Aufgabendomane gelernt.** `rankGuild` zählt
  Domänenproben als kleinen Bonus, die Kompetenz selbst ist ein Median über
  alle Läufe. Abnahme: getrennter Score je `task_domain` mit Mindeststichprobe
  und Test, der zwei Personen für zwei Domänen unterschiedlich rankt.
- [ ] **Relation Combo ohne Live-Provider belegt.** Formel, Evidenz und
  Injektion sind gegen Fixtures geprüft; ein echter Review-Lauf mit Provider,
  Fokus-Eskalation und messbaren Kosten fehlt.

- [ ] **Asset-Labor: UX-Lücken aus Audit 4/5.** Traceability pro Pool-Karte
  (Pfad, Kopieren, „verdrahtet in“), Filter und Suche im 30er-Pool, ein
  Zustandsweg statt drei, Beleg-Block mit geladenen Bildern und Ladezeit,
  Fokusringe auf allen Buttons. Dazu die aktuelle Situation sichtbar benennen:
  in der laufenden Bühne steht nirgends, ob „Nachtschicht“ oder „Sturm“ gilt.
- [ ] **Bühnenwechsel ist nicht live beobachtet.** Die Maske läuft in der
  Produktion, ein Situationswechsel wurde aber nie gesehen oder gemessen;
  Standbilder belegen nur den Ruhezustand. Abnahme: Wechsel bei laufendem
  Leitstand auslösen, Maskenposition und Zoom protokollieren, Screenshot.
- [ ] **`test:assets` für States und Sheets.** Aus Audit 1 offen: jede
  Manifest-Datei existiert, hat die angegebene Größe, `frameRect` liegt im
  Sheet. Der Portrait-Pool ist über `test:portraits` abgedeckt, die
  Zustandsbilder nicht.
- [ ] **Crop der Raumbühne je Breakpoint.** `object-fit: cover` beschneidet das
  16:9-Bild bei 930 × 292 (Desktop) und 376 × 485 (mobil) stark; offen ist, ob
  der Ausschnitt je Breakpoint anders sitzt oder das Bild eine eigene Fassung
  bekommt.

## UI-Rework 08.12.2026 (offen)

Beleg und Reihenfolge: [`docs/audits/ui/02-phasenplan-rework.md`](docs/audits/ui/02-phasenplan-rework.md),
Bestand: [`docs/audits/ui/01-bestandsaufnahme-2026-12-08.md`](docs/audits/ui/01-bestandsaufnahme-2026-12-08.md).
Der klassische Leitstand ist entfernt; die Punkte hier sind der Rest des Umbaus.

- [ ] **Drawer in Overlay-Einträge zerlegen.** `DrawerHost.jsx` (813 Zeilen)
  trägt sieben Ansichten in einem Monolithen. Abnahme: jede Ansicht ein eigener
  Registry-Eintrag, `ui-modules` grün, geöffnete Akte unverändert.
- [ ] **Monitor-Gruppe in den Registry-Vertrag.** `App.jsx` behandelt
  `pane: 'monitor'` noch als Sonderfall; Abnahme: Gruppe mit Kindern, Shell ohne
  Sonderzweig.
- [ ] **Sidebar teilen.** `WorkspaceSidebar.jsx` (464 Zeilen) trägt Projekte,
  Sessions, Gilde, GitHub und Status; Abnahme: drei Einträge, keine tote Zeile.
- [ ] **Zustandsbilder für die 25 Rollen.** Nur die fünf Kernfiguren haben
  `state-*-cut.png`; alle anderen zeigen ihr Porträt bei jedem Status. Abnahme:
  `stateCutForPool` liefert für jede Rolle ein Bild, Ausschnitt-Union über alle
  sechs Fassungen, `npm run test:assets` grün.
- [ ] **`test:assets`.** Jede Manifest-Datei existiert, hat die erwartete Größe
  und Alpha; kein Pfad außerhalb `factory/web/ui/assets.js`.
- [ ] **Requisiten je Breakpoint.** Positionen aus dem Labor sind für 1060×560
  gedacht; Abnahme: zwei Kompositionen (breit/flach), keine Requisite außerhalb
  0–100 %.
- [ ] **Klick-Durchlauf der Bühne.** Drawer (Job/Akte/Modell), Release-Fenster,
  Level-Popup und Gilden-Handwahl sind in dieser Runde nicht geklickt worden;
  `release-api` prüft nur Shell und Bühne.
- [ ] **`theme-base.css` (146 KB) schneiden.** Tokens, Primitives und
  Panel-Komponenten trennen; tote klassische Selektoren messbar entfernen,
  bevor sie jemand für gültig hält.
- [ ] **Historische Audits markieren.** `docs/audits/weights/04-typography-ui.md`
  beschreibt `theme.css` und `index.html`; beide existieren nicht mehr.

## GitHub und Git-QA (offen)

- [ ] **GitHub-Panel und Session-Bericht ohne Browserbeleg.** Branch-Tabelle,
  PR-Knopf, gh-Import und `/api/sessions/:id/report` sind per Suite bzw. HTTP
  geprüft, aber nicht im Browser geklickt. Abnahme: Screenshot plus
  Interaktionsprotokoll für Desktop und Telefon.
- [ ] **Legacy-Systemjob ohne Live-Provider-Lauf.** Identität, Jobbindung und
  Sperren sind gegen eine Temp-DB belegt; ein echter Legacy-Job mit Provider,
  Contract und Kosten fehlt. Abnahme: ein `legacy_system`-Job auf einer
  Vision-/Textroute mit Trace und Ergebnis.

## In diesem Turn bemerkt, nicht erledigt

- [ ] **Zehn Laufzeitlogs sind getrackt, obwohl `.gitignore` sie als Laufzeit
  führt.** `docs/audits/testkette/*.log` steht dort als „kein Quellstand“, die
  Dateien liegen aber im Baum — und `factory/test/docs-metrics.mjs` liest
  `runner-final.log` als Quelle. Sie lassen sich deshalb nicht einfach
  untracken. Abnahme: Metrik-Quelle auf eine getrackte, geprüfte Datei legen,
  danach die Logs aus dem Baum nehmen und `docs-metrics` grün halten.
- [ ] **`MILESTONES.md` bleibt eine zweite Chronik.** Der Changelog ist jetzt
  kanonisch; das Tiefenarchiv ist eingefroren und verlinkt, aber nicht
  migriert. Eine Migration würde die historischen Abschnitte und ihre
  Prüfsummen-Belege berühren — eigener Auftrag, nicht nebenbei.
- [ ] **`docs/audits/testkette/ci-blocker.md` beschreibt einen gestrichenen
  Pfad.** Das Audit vom 07.12. bleibt als historischer Beleg stehen; es sagt
  aber nicht, dass CI inzwischen bewusst gestrichen ist. Entweder als
  historisch markieren oder in `docs/audits/status/` überführen.
- [ ] **Voller `npm test`-Lauf fehlt für diesen Stand.** In diesem Turn lief nur
  `npm run test:docs`; `npm test`, `test:deep` und Provider-Pfade sind nicht
  erneut gefahren. Das Tiefen-Gate ist ohnehin rot (siehe P0). Docker ist
  optional und kein Abnahmekriterium: `npm test` und `test:deep` überspringen
  Containerfälle bewusst mit `SKIP`.
- [ ] **`MILESTONES.md`-Kopf nennt das Dokument „retrospektive Roadmap“.** Die
  Roadmap ist jetzt `docs/ROADMAP.md`; der Kopf muss noch auf „Tiefenarchiv“
  umgestellt werden, ohne die historischen Abschnitte anzufassen.
- [ ] **`package.json` und Lockfile tragen jetzt `0.0.10`.** Der Sprung von
  `0.2.0` ist eine Angleichung an die dokumentierte Versionslinie, keine
  veröffentlichte Version. Wer `0.2.0` erwartet hat, findet sie nirgends im
  Changelog — das ist Absicht, aber es ist eine sichtbare Änderung.

## Branches ohne PR (Stand 10.12.2026)

Fünf Remote-Branches, alle auf einem Stand **vor** dem Merge (`4776aa5` bzw.
`edad0dce`), keiner mit offenem PR. Inhalt, Basis und Einordnung:
[`docs/audits/status/2026-12-10-merge-pruefung.md`](docs/audits/status/2026-12-10-merge-pruefung.md).

- [ ] `cleanup/nullrisiko` und `cut/monolithen` in **eine** Branch „struktur“
  zusammenführen: beide verhaltensneutral, gleiche Basis, gleiche Abnahme
  (Gate grün, Exporte unverändert).
- [ ] `e2e/preview-first` rebasen und zuerst stellen: ein Chromium-Einstieg
  statt sieben, mit `proveTarget` vor dem ersten Klick. Kollidiert mit
  `factory/test/suites.mjs` (Registry-Sollwerte zusammenführen).
- [ ] `experiment/rpm-baseline` verwerfen; die Messung als Beleg in den
  RPM-Punkt übernehmen, die CSV getrennt und neu erzeugen.
- [ ] `lebendig/leitstand` als Produkt-Feature auf `main` rebasen und reviewen;
  enthält den `progression.level_up`-Pfad, den die UI schon erwartet.

## Arbeitsregeln für diesen Stand

- Kein Haken ohne Lauf. Ein Build ist kein Browserbeweis, ein Stub kein
  Providerbeweis, ein Exit 0 kein Nachweis für ungetestete Pfade.
- Docker ist optional. Kein Gate, keine Etappe und kein Punkt dieser Liste
  verlangt einen Containerlauf; ohne Daemon bleibt die Abnahme `SKIP`.
- Keine erfundene Aktivität in der UI. Was leer ist, bleibt leer.
- Keine Secrets in Commits, Logs oder Markdown. NVIDIA-Zugänge bleiben in
  `.agents` beziehungsweise der lokalen Umgebung.
- Erledigtes wandert im selben Turn nach `CHANGELOG.md`; hier bleibt kein `[x]`.
- Kein `git commit`/`push` ohne vorherige Prüfung; Identität immer
  `VANNON091118 <vannon.fs1993@gmail.com>`, Body ausführlich, ohne
  `Generated`, `Co-Authored-By` oder Emoji.
