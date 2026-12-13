# FACTORY — offene Arbeit

Stand: **12.12.2026**, Basis `origin/main` @ `3abe3a8` (#161, gemergt), `0.0.17i`,
Zweig `main`.

**Nur offene Punkte.** Jeder mit dem Datum seiner ersten Nennung (`git log
--reverse -S <Titel> -- '*.md'`), älteste zuerst. Erledigtes und Entscheidungen
stehen mit Commit-Hash im [`CHANGELOG.md`](CHANGELOG.md), nicht hier.

**Zwei Zustände.** `beauftragt`, `Eigentümer` (Entscheid beim Betreiber);
`UNVERIFIED` heißt weder belegt noch widerlegt. **Zählung:** 60 Punkte, 53
`beauftragt`, 7 `Eigentümer`, 58 mit Datum, zwei mit `Datum unbelegt` und
Quelle; `P0` 0, `P1` 16, `P2` 44. Gezählt werden nur die Checkbox-Zeilen
(`^- \[ \]`), nicht dieser Kopf. `factory/test/docs-kanon.mjs` rechnet beide
Zahlen nach und macht eine Abweichung rot.

**Priorität ist Pflicht.** `P0` heißt: der Betrieb steht oder eine
Sicherheitslücke ist offen. Die Release-Regel „keine offenen P0" meint genau
diese Zeilen. `P1` ist die nächste Arbeit: ein Nachweis, der heute fehlt, oder
eine Grenze, die nicht greift. `P2` ist bekannt und wartet. Kein Punkt ist P0,
solange niemand einen Ausfall oder ein offenes Loch benennen kann — jeden Punkt
auf P0 zu setzen wäre eine Zahl ohne Aussage. Ein P0, der dazukommt, steht mit
Grund und Datum hier und macht den Release-Kandidaten rot.

## 2026-12-13

- [ ] `beauftragt` `P1` **`delegation` bleibt rot, der Default ist gruen** (2026-12-13).
  Lauf vom 13.12.2026: `loop.e2e — TypeError: fetch failed`; der Daemon stirbt
  nach `loop.no_silent_supersede_blocked`, danach laeuft die Suite 28 von 39
  Pruefungen. Die Suite ist deshalb aus der Standardlinie in die Tiefenlinie
  gewandert (`0.0.17o`) — das nimmt den roten Push weg, nicht den Defekt.
  Abnahme: `npm run test:deep` faehrt `delegation` wieder 39/39 gruen, und der
  Daemon ueberlebt den Supersede-Fall; danach darf die Suite zurueck in den
  Pflichtblock.
- [ ] `beauftragt` `P2` **Tiefen-Teile haben noch kein Pruefmanifest** (2026-12-13).
  `factory/test/checks.mjs` wurde aus einem Lauf gefuellt, der nur die
  Standardlinie fuhr. Tiefen-Teile, die nie unter dem Manifest liefen, tragen
  im Standardlauf `WARN  checks.unknown`; im Tiefenlauf sind sie rot. Abnahme:
  ein vollstaendiger `npm run test:deep`, danach `npm run checks:record`, und die
  Warnzeile ist leer.

## 2026-12-12

- [ ] `beauftragt` `P2` **Katalog-Bearbeitung ohne API** (2026-12-12). Die Kette
  `proposeMissingQuestions` → `applyThinkerQuestions`/`buildThinkerMessages` und
  die Bearbeitung (`editQuestion`, `addQuestion`, `setQuestionStatus`,
  `serializeCatalog`) sind eine Fähigkeit ohne Route: `factory/server/routes/agents.mjs:220-249`
  bietet nur GET, answer und approve. Die Fähigkeit bleibt im Baum (nicht
  stillschweigend entfernt), offen ist ihr Eingang. Abnahme: eine Route je
  Bearbeitungsschritt mit Test, oder die Kette wird als ungenutzt benannt und
  entfernt.
- [ ] `beauftragt` `P1` **Missionskette endet in `plan-review`** (2026-12-12).
  Lauf `mission-mxkahx2u-65fedc`: `plan` complete, danach Falsifizierer mit Exit
  95/96 (`job-mxkappcn-329ba5`, `job-mxkavhc6-a1d110`, `job-mxkay6dq-7892a3`),
  `mission_steps` = 0. Ohne maschinenlesbaren Plan hat der Prüfer keine Quelle;
  der Plan der Stufe 1 wird nicht persistiert. Abnahme: Plan der Planungsstufe
  liegt in `mission_steps`, `plan-review` liest ihn, und die Stufe endet ohne
  Exit 95/96 bei leerem Workspace.
- [ ] `beauftragt` `P1` **Schlüsselfenster 4–7 Anfragen** (2026-12-12). Derselbe
  Lauf: `alle Schluessel gesperrt (nvidia#key#0=rpm:4,inflight:0,cap:4,
  freiIn:49676)` beendet den Stufenjob mit Exit 3. Warten auf der letzten Route
  ist jetzt erlaubt (`keyWaitAttempts`), das Fenster bleibt aber zu klein für
  eine Stufe mit sechs Delegationen. Abnahme: messen, wie viele Aufrufe eine
  Stufe braucht, und das Budget je Stufe begrenzen oder Schlüssel bündeln.
- [ ] `Eigentümer` `P2` **Farbvariante abnehmen** (2026-12-12). Fünf Token-Sätze in
  `factory/ui/theme-variants.css`, Beleg in `artifacts/farbvarianten/`. Empfehlung
  `kante`; `warm` bleibt Standard, bis der Betreiber entscheidet. Abnahme:
  gewählte Variante als Standard, `?variante=` bleibt Vergleichsschalter.
- [ ] `beauftragt` `P2` **Cast-Akzente als Tokens** (2026-12-12). Zehn Akzente stehen
  als Hex in `factory/ui/cast.js`; auf heller Fläche (`tinte`) liegen sie bei
  1.13–2.42:1, auf dunklen Flaechen bei 6.5–15:1. Abnahme: Akzent je Fläche als
  Token (hell/dunkel), `theme-contrast.mjs` rechnet die Cast-Rollen mit, keine
  Hex-Werte mehr in `cast.js`.

## 2026-12-05

- [ ] `Eigentümer` `P1` **Docker-E2E ist nie grün belegt** (2026-12-05). Die Suiten
  warten auf `#jobform`, `#drawer`, `#filters`; die IDs existieren in der
  React-Shell (`factory/web/DockComposer.jsx:183`, `factory/web/DrawerHost.jsx:809`,
  `factory/web/TracePanel.jsx:83`). Abnahme: grüner Docker-Lauf mit Provider und Log — hier
  nicht fahrbar.

## 2026-12-06

- [ ] `Eigentümer` `P2` **S3: benannte Pools mit eigenem Gewicht je `(Pool, Modell)`**
  (2026-12-06). `routing-policy.mjs` kennt Scope-, keine Pool-Gewichte.
  Abnahme: Schema, Router-Auswahl, API, Test mit zwei Pools.

## 2026-12-07

- [ ] `beauftragt` `P1` **Klick-Durchlauf der Bühne** (2026-12-07). Drawer,
  Release-Fenster, Level-Popup und Handwahl sind nie geklickt worden. Abnahme:
  Protokoll, das jede besuchte Ansicht nennt.

## 2026-12-08

- [ ] `beauftragt` `P1` **S3-Vorbedingungen ungeprüft** (2026-12-08). Keyless-Health,
  Slot-Zählung ohne Key, Score-Rebuild sind `UNVERIFIED`. Abnahme: je
  Vorbedingung ein benannter Test mit Exit-Code, dann S3.
- [ ] `beauftragt` `P1` **Skill-Injektion, Budget, Veto** (2026-12-08). A2, A3
  (Prompt-Budget default 0) und A6 (`verdict:block` stoppt nichts) sind
  `UNVERIFIED`; A1/A5 fehlen. Abnahme: je Punkt ein Test, der ohne die
  Änderung rot ist.
- [ ] `beauftragt` `P2` **Skill-Eskalation** (2026-12-08). `is_workstyle` und
  `agent_pattern_bias` fehlen; der alte Beleg `factory/web/DrawerHost.jsx:268` ist falsch.
  Abnahme: Feld geschrieben, gelesen, in `ui-modules` geprüft.
- [ ] `beauftragt` `P2` **Pointer-Beleg Restore/Delete fehlt** (2026-12-08).
  `deleteArchivedSession` hängt an `globalThis.confirm` (`ui/store.js:941`).
  Abnahme: Klick-Durchlauf mit Screenshot und Protokoll.
- [ ] `beauftragt` `P1` **Windows-Runner-Enkel** (2026-12-08). `verify.mjs:301-331`
  räumt bei Signal auf (`killTree` ab `:312`), der Timeout-Kill steht in
  `:350-353`; das normale Ende ist `UNVERIFIED`. Abnahme: Zählung der Waisen im
  Windows-Lauf.
- [ ] `beauftragt` `P2` **Skill-Live-Outjob nicht belegt** (2026-12-08). Parser und
  Anwendung sind gegen Fixtures geprüft, der echte Provider fehlt. Abnahme:
  Live-Lauf mit Beleg und Kosten.
- [ ] `beauftragt` `P2` **Relation-Eskalation ab Fokus 3 ist Prompt-Auftrag**
  (2026-12-08). Die Runtime startet die angeforderten Jobs nicht selbst. Abnahme:
  Kind-Jobs aus der Eskalation, Prüfer wartet, Contract lehnt Abgabe ohne
  Gegencheck ab.
- [ ] `beauftragt` `P2` **Unattributierte Befunde zählen nicht** (2026-12-08). Ohne
  Nennung bleibt `maker_id` leer; der Befund zählt in keiner Beziehung.
  Abnahme: optionales `agent`-Feld plus Datei-Bezug, Test gegen fremden Maker.
- [ ] `beauftragt` `P2` **Kompetenz ist nicht je Aufgabendomäne gelernt**
  (2026-12-08). `rankGuild` gibt Domänenproben nur einen kleinen Bonus.
  Abnahme: getrennter Score je `task_domain`, Test über zwei Domänen.
- [ ] `beauftragt` `P2` **Relation Combo ohne Live-Provider belegt** (2026-12-08).
  Formel und Injektion sind gegen Fixtures geprüft. Abnahme: echter
  Review-Lauf mit Provider, Fokus-Eskalation und messbaren Kosten.
- [ ] `beauftragt` `P2` **Zustandsbilder für die 25 Rollen** (2026-12-08). Nur die
  fünf Kernfiguren haben `state-*-cut.png`. Abnahme: `stateCutForPool` liefert
  je Rolle ein Bild, `test:assets` grün.
- [ ] `beauftragt` `P2` **Asset-Labor: UX-Lücken aus Audit 4/5** (2026-12-08).
  Traceability je Karte, Filter und Suche im 30er-Pool, ein Zustandsweg statt
  drei, Beleg-Block mit Ladezeit, Fokusringe. In der Bühne steht nirgends,
  welche Situation gilt.
- [ ] `beauftragt` `P2` **`MILESTONES.md` bleibt eine zweite Chronik** (2026-12-08).
  Archiv eingefroren und verlinkt, nicht migriert. Eigener Auftrag, weil
  Prüfsummen und historische Abschnitte berührt werden.

## 2026-12-09

- [ ] `beauftragt` `P2` **Drawer in Overlay-Einträge zerlegen** (2026-12-09).
  `DrawerHost.jsx` trägt sieben Ansichten. Abnahme: je Ansicht ein
  Registry-Eintrag, `ui-modules` grün, geöffnete Akte unverändert.
- [ ] `beauftragt` `P2` **Monitor-Gruppe in den Registry-Vertrag** (2026-12-09).
  `App.jsx` behandelt `pane: 'monitor'` als Sonderfall. Abnahme: Gruppe mit
  Kindern, Shell ohne Sonderzweig.
- [ ] `beauftragt` `P2` **Sidebar teilen** (2026-12-09). `WorkspaceSidebar.jsx` trägt
  Projekte, Sessions, Gilde, GitHub und Status. Abnahme: drei Einträge, keine
  tote Zeile.
- [ ] `beauftragt` `P2` **Requisiten je Breakpoint** (2026-12-09). Positionen sind
  für 1060×560 gedacht. Abnahme: zwei Kompositionen, keine Requisite außerhalb
  0–100 %.
- [ ] `beauftragt` `P2` **GitHub-Panel und Session-Bericht ohne Browserbeleg**
  (2026-12-09). Branch-Tabelle, PR-Knopf, gh-Import und
  `/api/sessions/:id/report` sind nur per Suite bzw. HTTP geprüft. Abnahme:
  Screenshot plus Protokoll, Desktop und Telefon.
- [ ] `beauftragt` `P2` **Legacy-Systemjob ohne Live-Provider-Lauf** (2026-12-09).
  Identität und Sperren sind gegen eine Temp-DB belegt. Abnahme: echter
  Legacy-Job mit Provider, Contract und Kosten.

## 2026-12-10

- [ ] `Eigentümer` `P2` **Echte Provider-Kalibrierung fehlt** (2026-12-10). Werkzeug
  und Mindestfallzahl 30 stehen, `GAMMA_PROVIDER_RHO_MAX` ist leer; ohne
  API-Key läuft kein echter Prompt-Fall. Abnahme: je Provider 30 Fälle mit
  `context_atoms`, dann Schätzwert mit Fallzahl und RMSE.
- [ ] `beauftragt` `P2` **Ein Clip bei 900 px** (2026-12-10). `.phead .hint` schneidet
  bei 900×844 ab, `UNVERIFIED`. Abnahme: Messung je Breakpoint, kein Überlauf.
- [ ] `beauftragt` `P1` **`test:assets` als eigenes Gate** (2026-12-10). Jede
  Manifest-Datei existiert, Größe und Alpha stimmen, kein Pfad außerhalb
  `web/ui/assets.js`. `test:portraits` deckt nur Porträts. Abnahme: Exit 0.
- [ ] `beauftragt` `P2` **Bühnenwechsel ist nicht live beobachtet** (2026-12-10).
  Standbilder belegen nur den Ruhezustand. Abnahme: Wechsel bei laufendem
  Leitstand, Maskenposition und Zoom protokolliert.
- [ ] `beauftragt` `P2` **`theme-base.css` schneiden** (2026-12-10). Tokens,
  Primitives und Panels trennen, tote Selektoren messbar entfernen.
- [ ] `beauftragt` `P2` **`VirtualList` mit variablen Kartenhöhen** (2026-12-10).
  `BoardPanel` rechnet mit der Obergrenze (252/288 px). Abnahme:
  höhengenaue Vermessung oder feste Höhe, Test mit mehr als 30 Threads.
- [ ] `beauftragt` `P2` **Testzahlen jenseits des Kanons** (2026-12-10). Der Kommentar
  in `factory/test/suites.mjs` nennt die alte native Summe vor `0.0.13`; das
  Gate fährt 548 Prüfungen. Revier: Testkette, nicht der Doku-Kanon.

## 2026-12-11

- [ ] `beauftragt` `P1` **`turn/*` wird nur mittelbar bewiesen** (2026-12-11). Zehn
  Mutanten in `route`, `exchange`, `finish`, `budget` sterben erst in
  `workspace-registry`, nicht in der zuständigen Suite. Abnahme: je Modul ein
  Fall, der den Mutanten dort rot macht. Beleg:
  `docs/audits/testkette/gaps-mutation.json`.
- [ ] `Eigentümer` `P1` **Agnes-Secret wird abgelehnt (HTTP 401)** (2026-12-11).
  `agnes-2.5-flash` und `agnes-3.0-flash` antworten `Invalid token`; der
  Live-E2E läuft mit `Nvidia`. Abnahme: gültiger Key, Live-Lauf mit
  `agnes-2.5-flash`, HTTP 200.
- [ ] `beauftragt` `P1` **Drei Chromium-Teile hängen am Lib-Schritt** (2026-12-11).
  `responsive`, `poolUi`, `releaseApi` scheitern am fehlenden Binary; mit
  `test:ui:libs` laufen sie 11/11, 3/3, 12/12. Abnahme: Tiefenlauf, 0 FAIL.
- [ ] `Eigentümer` `P2` **`runGuildOutjob` hat keinen Aufrufer** (2026-12-11).
  `guild/outjob.mjs:97`, re-exportiert in `guild.mjs:27`, keine Route, kein
  Test. Abnahme: Aufrufer bauen, entfernen oder als ungenutzt dokumentieren.
- [ ] `Eigentümer` `P2` **Gamma-Kopplung an `skill-quality.mjs`** (2026-12-11).
  Formular, Belege und Wortabgleich fließen in den Qualitätswert ein. Abnahme:
  dokumentierte Entscheidung, danach entkoppelt oder begründet.
- [ ] `beauftragt` `P2` **Fokus-Schwelle ohne Live-Provider belegt** (2026-12-11).
  Anker, Pool und Schrumpfung (`k = 13`) sind gegen Zeilen geprüft; ein Lauf,
  der die Eskalation auslöst, fehlt. Abnahme: Fehlerserie auf Stufe 1,
  Einzelbefund auf Stufe 0.
- [ ] `beauftragt` `P2` **Benchmark-Beleg ist älter als der Orchestrator-Schnitt**
  (2026-12-11). Die Rohlogs vom 08.12. sind älter als #126. Abnahme: neuer
  Live-Lauf auf dem heutigen Kopf oder ein ausdrücklicher Satz an jeder
  zitierenden Stelle.

## 2026-12-12

- [ ] `beauftragt` `P1` **`npm ci` allein macht das Gate nicht fahrbar** (2026-12-12).
  Nackter Host: `PASS=967 FAIL=1`, `GATE fail: browserPin`, Chromium
  `exitCode=127` (`libglib-2.0.so.0` fehlt); nach `test:ui:libs` `968/968`. Der
  Schritt steht nicht in `npm ci`, nicht in `postinstall`, nicht im Hook.
  Abnahme: `test:ui:libs` dort eintragen, dann ein Push ohne Handarbeit.
- [ ] `beauftragt` `P2` **Vier Remote-Zweige neben `main`** (2026-12-12).
  `feat/vertrag-und-netz`, `fix/fehlerklassen`, `freebuff/e0c2779…`,
  `rework/logik-battle-exit97` sind vollständig in `main`, aber nicht gelöscht.
  Abnahme: löschen oder Zweck benennen.
- [ ] `beauftragt` `P1` **Doku-Anker zeigen ins Leere** (2026-12-12). 945 Anker, 144
  hinter dem Dateiende, 85 auf `orchestrator.mjs`, davon 81 hinter dem Ende der
  40-Zeilen-Fassade (#126). Kein Gate prüft Anker. Abnahme: Wächter in
  `test:docs` gegen `wc -l`, 144 Stellen nachgezogen. Repro: Messskript in
  `docs/audits/governance/2026-12-12.md`.
- [ ] `beauftragt` `P2` **`0.0.13a` existiert nicht, der Commit behauptet es**
  (2026-12-12). `e8bd49b` schreibt „26 Suffixe … a bis r“; im Baum stehen 25
  (`b`–`z`), `s` liegt im Changelog. Abnahme: Satz im Eintrag `0.0.14`
  berichtigen, Zahl gegen `docs/changelog/ARCHIV.md` prüfen.
- [ ] `beauftragt` `P2` **Zeilengrenze hat einen blinden Fleck** (2026-12-12).
  `test/loc-limit.mjs:34-37` scannt nur `lib`, `ui`, `web`; `test/**` ist
  ausgenommen, `server/**` und `mcp.mjs` in keiner Gruppe. 22 Quelldateien
  außerhalb über 400 Zeilen, darunter `mcp.mjs` (415) und `flow.mjs` (525).
  Abnahme: `server` und `mcp.mjs` in den Scan, Bestand in die Baseline.
- [ ] `beauftragt` `P1` **74 leere Catches ohne Grund** (2026-12-12). 74 von
  312 in `lib`, `server`, `ui`, `web`; der Test verlangt nur einen Kommentar.
  Die eine fail-open-Stelle im Keystore (gesperrter Key nach kaputtem Zustand
  wieder frei) ist behoben, mit Test und CHANGELOG-Eintrag; offen ist die Regel
  für die übrigen 73. Abnahme: je Fundstelle ein Grund, nicht nur ein `//`.
- [ ] `beauftragt` `P1` **Der Strom nennt den Ereignistyp als Rohwert** (2026-12-12).
  Die Detailspalte ist seit `8edeb44` Sprache (`shared/ereignis-sprache.mjs`),
  die Typenspalte zeigt weiter `job.end`, `routing.pick`, `stage.timing`.
  `docker-user-e2e.mjs:227` und `:389` warten auf genau diesen Text im Strom;
  eine Uebersetzung bricht den Lauf ohne Ersatz. Abnahme: Typ als Wort in der
  Spalte, Docker-E2E auf `data-kind` umgestellt, Lauf mit Protokoll.
- [ ] `beauftragt` `P2` **`worker.parallel` und `job.no_key_not_executed` ohne Lauf**
  (2026-12-12). Beide stehen in `e2e.mjs:1091` und `:1341`, also im Browserlauf
  außerhalb des Gates. `job.no_key_not_executed` widerspricht `llm/keys.mjs:12-13`
  nicht; für `worker.parallel` ist kein Zusammenhang belegbar. Abnahme: ein
  Lauf mit gelesenem Log. Repro: `npm run test:e2e`.
- [ ] `beauftragt` `P2` **`catch-logs.mjs` räumt seine Temp-DB nicht auf**
  (2026-12-12). Der Lauf legt `catch-logs-<pid>.db` in `os.tmpdir()` ab und
  löscht die Datei nie. Am 12.12. lagen dort 254 alte Dateien; bei recycelter
  PID fand der Test eine alte `job.outcome_error`-Zeile mit, sah zwei Treffer
  statt einem, und `catchLogs` wurde rot — der Push-Hook blockierte. Abnahme:
  beim Start rotieren (eigenes `mkdtemp`-Verzeichnis oder Dateien älter als
  einen Tag löschen), dann zwei Läufe hintereinander grün. Repro: Datei mit
  passender PID in `%TEMP%` liegen lassen, `node factory/test/catch-logs.mjs`.

## Datum unbelegt

- [ ] `beauftragt` `P2` **Embeddings und Vektorsuche fehlen** (`Datum unbelegt`,
  Quelle `docs/ROADMAP.md`). Keine Pipeline, keine Vektorsuche, kein Rerank —
  solange nur Keyword- und Score-Routing existiert, nicht erledigt.
- [ ] `beauftragt` `P2` **Crop der Raumbühne je Breakpoint** (`Datum unbelegt`,
  Quelle `docs/agent-assets/AUDIT-5.md`). `object-fit: cover` beschneidet bei
  930 × 292 und 376 × 485 stark; offen ist, ob der Ausschnitt je Breakpoint
  anders sitzt oder das Bild eine eigene Fassung bekommt.

## Klick-Reste, nachgetragen am 2026-12-12

- [ ] `beauftragt` `P2` **Klick-Reste ohne Daten** (2026-12-12). `npm run test:ui:klick`
  deckt 40 Faelle; Level-Popup, Gilden-Pins, Handwahl und Skriptorium brauchen
  Zustand, den der Wegwerf-Daemon nicht erzeugt. Abnahme: je Element ein Fall
  mit Seed, der ohne Handler rot ist.
- [ ] `beauftragt` `P2` **Release-Fenster ungeklickt** (2026-12-12). Push, PR, Merge,
  geschlossener Zweig sind nie gegen ein lokales Bare-Repo geklickt worden.
  Abnahme: vier Faelle in `factory/test/ui-klick.mjs`.
- [ ] `beauftragt` `P2` **Werkbericht und Freigabe-Annahme ungeklickt** (2026-12-12).
  Ohne echten Jobbericht gibt es nichts zu oeffnen und nichts anzunehmen.
  Abnahme: Seed mit Bericht, Schliessen und Annehmen je ein Fall.
- [ ] `beauftragt` `P2` **Klick-Lauf nicht in der Registry** (2026-12-12). Der Lauf
  steht als eigenes Skript, nicht in `factory/test/suites.mjs`; der Gate-Lauf
  nennt ihn deshalb nicht. Abnahme: registriert oder begruendet.
- [ ] `beauftragt` `P2` **Drei Instanzen passen nicht auf die Buehne** (2026-12-12).
  Die Buehne zeigt sechs Figuren, sortiert nach Arbeit; die fuenf Legacy-Agenten
  sind nicht pensionierbar und belegen die Plaetze, drei Instanzen ohne Auftrag
  fallen heraus. `buehne.instanzen` setzt deshalb die Agentenliste der
  Statusantwort auf die drei echten Instanzen (Seed ueber `/api/agents`, Bild
  definiert) — der Zustand „drei Instanzen auf der Buehne“ entsteht im Daemon
  selbst noch nicht. Abnahme: Auswahlregel (Sitz, Rolle, Arbeit) so aendern,
  dass mehrere Instanzen einer Rolle sichtbar werden, dann den Fall ohne
  gesetzte Antwort fahren.
- [ ] `beauftragt` `P2` **Zweite Namensschicht ohne Beleg** (2026-12-12). Die Buehne
  zeigt Personenname und Sitz; Gildennamen (Galeiel, Yaraara …) stehen in der
  Halle. Ob ein Gildenname je auf der Buehne erscheint, ist nicht gemessen.
  Abnahme: Messung, dann entweder Etikett „Gildenname“ oder Entfernung der
  zweiten Schicht.
