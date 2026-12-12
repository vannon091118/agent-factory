# FACTORY — offene Arbeit

Stand: **12.12.2026**, Basis `main` @ `ec14fbf` (#148, gemergt), `0.0.17d`,
Zweig `fix/ui-klick-ehrlich`.

**Nur offene Punkte.** Jeder mit dem Datum seiner ersten Nennung (`git log
--reverse -S <Titel> -- '*.md'`), älteste zuerst. Erledigtes und Entscheidungen
stehen mit Commit-Hash im [`CHANGELOG.md`](CHANGELOG.md), nicht hier.

**Zwei Zustände.** `beauftragt`, `Eigentümer` (Entscheid beim Betreiber);
`UNVERIFIED` heißt weder belegt noch widerlegt. **Zählung:** 56 Punkte, 49
`beauftragt`, 7 `Eigentümer`, 54 mit Datum, zwei mit `Datum unbelegt` und
Quelle; geprüft mit `grep -c '^- \[ \]'`.


- [ ] `Eigentümer` **Farbvariante abnehmen** (2026-12-12). Fünf Token-Sätze in
  `factory/ui/theme-variants.css`, Beleg in `artifacts/farbvarianten/`. Empfehlung
  `kante`; `warm` bleibt Standard, bis der Betreiber entscheidet. Abnahme:
  gewählte Variante als Standard, `?variante=` bleibt Vergleichsschalter.
- [ ] `beauftragt` **Cast-Akzente als Tokens** (2026-12-12). Zehn Akzente stehen
  als Hex in `factory/ui/cast.js`; auf heller Fläche (`tinte`) liegen sie bei
  1.13–2.42:1, auf dunklen Flaechen bei 6.5–15:1. Abnahme: Akzent je Fläche als
  Token (hell/dunkel), `theme-contrast.mjs` rechnet die Cast-Rollen mit, keine
  Hex-Werte mehr in `cast.js`.

## 2026-12-05

- [ ] `Eigentümer` **Docker-E2E ist nie grün belegt** (2026-12-05). Die Suiten
  warten auf `#jobform`, `#drawer`, `#filters`; die IDs existieren in der
  React-Shell (`DockComposer.jsx:237`). Abnahme: grüner Docker-Lauf mit
  Provider und Log — hier nicht fahrbar.

## 2026-12-06

- [ ] `Eigentümer` **S3: benannte Pools mit eigenem Gewicht je `(Pool, Modell)`**
  (2026-12-06). `routing-policy.mjs` kennt Scope-, keine Pool-Gewichte.
  Abnahme: Schema, Router-Auswahl, API, Test mit zwei Pools.

## 2026-12-07

- [ ] `beauftragt` **Gilden-UI für Handwahl und Fokus** (2026-12-07). API und DB
  sind da, das Panel zeigt weder Pins noch Fokus oder Rivalität. Abnahme: Pin
  setzen und lösen, Fokus sichtbar, Automatik intakt.
- [ ] `beauftragt` **Klick-Durchlauf der Bühne** (2026-12-07). Drawer,
  Release-Fenster, Level-Popup und Handwahl sind nie geklickt worden. Abnahme:
  Protokoll, das jede besuchte Ansicht nennt.

## 2026-12-08

- [ ] `beauftragt` **S3-Vorbedingungen ungeprüft** (2026-12-08). Keyless-Health,
  Slot-Zählung ohne Key, Score-Rebuild sind `UNVERIFIED`. Abnahme: je
  Vorbedingung ein benannter Test mit Exit-Code, dann S3.
- [ ] `beauftragt` **Skill-Injektion, Budget, Veto** (2026-12-08). A2, A3
  (Prompt-Budget default 0) und A6 (`verdict:block` stoppt nichts) sind
  `UNVERIFIED`; A1/A5 fehlen. Abnahme: je Punkt ein Test, der ohne die
  Änderung rot ist.
- [ ] `beauftragt` **Skill-Eskalation** (2026-12-08). `is_workstyle` und
  `agent_pattern_bias` fehlen; der alte Beleg `DrawerHost.jsx:268` ist falsch.
  Abnahme: Feld geschrieben, gelesen, in `ui-modules` geprüft.
- [ ] `beauftragt` **Pointer-Beleg Restore/Delete fehlt** (2026-12-08).
  `deleteArchivedSession` hängt an `globalThis.confirm` (`ui/store.js:929`).
  Abnahme: Klick-Durchlauf mit Screenshot und Protokoll.
- [ ] `beauftragt` **Windows-Runner-Enkel** (2026-12-08). `verify.mjs:213-225`
  räumt bei Timeout und Signal auf; das normale Ende ist `UNVERIFIED`. Abnahme:
  Zählung der Waisen im Windows-Lauf.
- [ ] `beauftragt` **Skill-Live-Outjob nicht belegt** (2026-12-08). Parser und
  Anwendung sind gegen Fixtures geprüft, der echte Provider fehlt. Abnahme:
  Live-Lauf mit Beleg und Kosten.
- [ ] `beauftragt` **Relation-Eskalation ab Fokus 3 ist Prompt-Auftrag**
  (2026-12-08). Die Runtime startet die angeforderten Jobs nicht selbst. Abnahme:
  Kind-Jobs aus der Eskalation, Prüfer wartet, Contract lehnt Abgabe ohne
  Gegencheck ab.
- [ ] `beauftragt` **Unattributierte Befunde zählen nicht** (2026-12-08). Ohne
  Nennung bleibt `maker_id` leer; der Befund zählt in keiner Beziehung.
  Abnahme: optionales `agent`-Feld plus Datei-Bezug, Test gegen fremden Maker.
- [ ] `beauftragt` **Kompetenz ist nicht je Aufgabendomäne gelernt**
  (2026-12-08). `rankGuild` gibt Domänenproben nur einen kleinen Bonus.
  Abnahme: getrennter Score je `task_domain`, Test über zwei Domänen.
- [ ] `beauftragt` **Relation Combo ohne Live-Provider belegt** (2026-12-08).
  Formel und Injektion sind gegen Fixtures geprüft. Abnahme: echter
  Review-Lauf mit Provider, Fokus-Eskalation und messbaren Kosten.
- [ ] `beauftragt` **Zustandsbilder für die 25 Rollen** (2026-12-08). Nur die
  fünf Kernfiguren haben `state-*-cut.png`. Abnahme: `stateCutForPool` liefert
  je Rolle ein Bild, `test:assets` grün.
- [ ] `beauftragt` **Asset-Labor: UX-Lücken aus Audit 4/5** (2026-12-08).
  Traceability je Karte, Filter und Suche im 30er-Pool, ein Zustandsweg statt
  drei, Beleg-Block mit Ladezeit, Fokusringe. In der Bühne steht nirgends,
  welche Situation gilt.
- [ ] `beauftragt` **`MILESTONES.md` bleibt eine zweite Chronik** (2026-12-08).
  Archiv eingefroren und verlinkt, nicht migriert. Eigener Auftrag, weil
  Prüfsummen und historische Abschnitte berührt werden.

## 2026-12-09

- [ ] `beauftragt` **Drawer in Overlay-Einträge zerlegen** (2026-12-09).
  `DrawerHost.jsx` trägt sieben Ansichten. Abnahme: je Ansicht ein
  Registry-Eintrag, `ui-modules` grün, geöffnete Akte unverändert.
- [ ] `beauftragt` **Monitor-Gruppe in den Registry-Vertrag** (2026-12-09).
  `App.jsx` behandelt `pane: 'monitor'` als Sonderfall. Abnahme: Gruppe mit
  Kindern, Shell ohne Sonderzweig.
- [ ] `beauftragt` **Sidebar teilen** (2026-12-09). `WorkspaceSidebar.jsx` trägt
  Projekte, Sessions, Gilde, GitHub und Status. Abnahme: drei Einträge, keine
  tote Zeile.
- [ ] `beauftragt` **Requisiten je Breakpoint** (2026-12-09). Positionen sind
  für 1060×560 gedacht. Abnahme: zwei Kompositionen, keine Requisite außerhalb
  0–100 %.
- [ ] `beauftragt` **GitHub-Panel und Session-Bericht ohne Browserbeleg**
  (2026-12-09). Branch-Tabelle, PR-Knopf, gh-Import und
  `/api/sessions/:id/report` sind nur per Suite bzw. HTTP geprüft. Abnahme:
  Screenshot plus Protokoll, Desktop und Telefon.
- [ ] `beauftragt` **Legacy-Systemjob ohne Live-Provider-Lauf** (2026-12-09).
  Identität und Sperren sind gegen eine Temp-DB belegt. Abnahme: echter
  Legacy-Job mit Provider, Contract und Kosten.

## 2026-12-10

- [ ] `Eigentümer` **Echte Provider-Kalibrierung fehlt** (2026-12-10). Werkzeug
  und Mindestfallzahl 30 stehen, `GAMMA_PROVIDER_RHO_MAX` ist leer; ohne
  API-Key läuft kein echter Prompt-Fall. Abnahme: je Provider 30 Fälle mit
  `context_atoms`, dann Schätzwert mit Fallzahl und RMSE.
- [ ] `beauftragt` **Ein Clip bei 900 px** (2026-12-10). `.phead .hint` schneidet
  bei 900×844 ab, `UNVERIFIED`. Abnahme: Messung je Breakpoint, kein Überlauf.
- [ ] `beauftragt` **`test:assets` als eigenes Gate** (2026-12-10). Jede
  Manifest-Datei existiert, Größe und Alpha stimmen, kein Pfad außerhalb
  `web/ui/assets.js`. `test:portraits` deckt nur Porträts. Abnahme: Exit 0.
- [ ] `beauftragt` **Bühnenwechsel ist nicht live beobachtet** (2026-12-10).
  Standbilder belegen nur den Ruhezustand. Abnahme: Wechsel bei laufendem
  Leitstand, Maskenposition und Zoom protokolliert.
- [ ] `beauftragt` **`theme-base.css` schneiden** (2026-12-10). Tokens,
  Primitives und Panels trennen, tote Selektoren messbar entfernen.
- [ ] `beauftragt` **`VirtualList` mit variablen Kartenhöhen** (2026-12-10).
  `BoardPanel` rechnet mit der Obergrenze (252/288 px). Abnahme:
  höhengenaue Vermessung oder feste Höhe, Test mit mehr als 30 Threads.
- [ ] `beauftragt` **Testzahlen jenseits des Kanons** (2026-12-10). Der Kommentar
  in `factory/test/suites.mjs` nennt die alte native Summe vor `0.0.13`; das
  Gate fährt 548 Prüfungen. Revier: Testkette, nicht der Doku-Kanon.

## 2026-12-11

- [ ] `beauftragt` **`turn/*` wird nur mittelbar bewiesen** (2026-12-11). Zehn
  Mutanten in `route`, `exchange`, `finish`, `budget` sterben erst in
  `workspace-registry`, nicht in der zuständigen Suite. Abnahme: je Modul ein
  Fall, der den Mutanten dort rot macht. Beleg:
  `docs/audits/testkette/gaps-mutation.json`.
- [ ] `Eigentümer` **Agnes-Secret wird abgelehnt (HTTP 401)** (2026-12-11).
  `agnes-2.5-flash` und `agnes-3.0-flash` antworten `Invalid token`; der
  Live-E2E läuft mit `Nvidia`. Abnahme: gültiger Key, Live-Lauf mit
  `agnes-2.5-flash`, HTTP 200.
- [ ] `beauftragt` **Drei Chromium-Teile hängen am Lib-Schritt** (2026-12-11).
  `responsive`, `poolUi`, `releaseApi` scheitern am fehlenden Binary; mit
  `test:ui:libs` laufen sie 11/11, 3/3, 12/12. Abnahme: Tiefenlauf, 0 FAIL.
- [ ] `Eigentümer` **`runGuildOutjob` hat keinen Aufrufer** (2026-12-11).
  `guild/outjob.mjs:97`, re-exportiert in `guild.mjs:27`, keine Route, kein
  Test. Abnahme: Aufrufer bauen, entfernen oder als ungenutzt dokumentieren.
- [ ] `Eigentümer` **Gamma-Kopplung an `skill-quality.mjs`** (2026-12-11).
  Formular, Belege und Wortabgleich fließen in den Qualitätswert ein. Abnahme:
  dokumentierte Entscheidung, danach entkoppelt oder begründet.
- [ ] `beauftragt` **Fokus-Schwelle ohne Live-Provider belegt** (2026-12-11).
  Anker, Pool und Schrumpfung (`k = 13`) sind gegen Zeilen geprüft; ein Lauf,
  der die Eskalation auslöst, fehlt. Abnahme: Fehlerserie auf Stufe 1,
  Einzelbefund auf Stufe 0.
- [ ] `beauftragt` **Benchmark-Beleg ist älter als der Orchestrator-Schnitt**
  (2026-12-11). Die Rohlogs vom 08.12. sind älter als #126. Abnahme: neuer
  Live-Lauf auf dem heutigen Kopf oder ein ausdrücklicher Satz an jeder
  zitierenden Stelle.

## 2026-12-12

- [ ] `beauftragt` **`npm ci` allein macht das Gate nicht fahrbar** (2026-12-12).
  Nackter Host: `PASS=967 FAIL=1`, `GATE fail: browserPin`, Chromium
  `exitCode=127` (`libglib-2.0.so.0` fehlt); nach `test:ui:libs` `968/968`. Der
  Schritt steht nicht in `npm ci`, nicht in `postinstall`, nicht im Hook.
  Abnahme: `test:ui:libs` dort eintragen, dann ein Push ohne Handarbeit.
- [ ] `beauftragt` **Vier Remote-Zweige neben `main`** (2026-12-12).
  `feat/vertrag-und-netz`, `fix/fehlerklassen`, `freebuff/e0c2779…`,
  `rework/logik-battle-exit97` sind vollständig in `main`, aber nicht gelöscht.
  Abnahme: löschen oder Zweck benennen.
- [ ] `beauftragt` **Doku-Anker zeigen ins Leere** (2026-12-12). 945 Anker, 144
  hinter dem Dateiende, 85 auf `orchestrator.mjs`, davon 81 hinter dem Ende der
  40-Zeilen-Fassade (#126). Kein Gate prüft Anker. Abnahme: Wächter in
  `test:docs` gegen `wc -l`, 144 Stellen nachgezogen. Repro: Messskript in
  `docs/audits/governance/2026-12-12.md`.
- [ ] `beauftragt` **`0.0.13a` existiert nicht, der Commit behauptet es**
  (2026-12-12). `e8bd49b` schreibt „26 Suffixe … a bis r“; im Baum stehen 25
  (`b`–`z`), `s` liegt im Changelog. Abnahme: Satz im Eintrag `0.0.14`
  berichtigen, Zahl gegen `docs/changelog/ARCHIV.md` prüfen.
- [ ] `beauftragt` **Zeilengrenze hat einen blinden Fleck** (2026-12-12).
  `loc-limit.mjs:34-37` scannt nur `lib`, `ui`, `web`; `test/**` ist
  ausgenommen, `server/**` und `mcp.mjs` in keiner Gruppe. 22 Quelldateien
  außerhalb über 400 Zeilen, darunter `mcp.mjs` (415) und `flow.mjs` (525).
  Abnahme: `server` und `mcp.mjs` in den Scan, Bestand in die Baseline.
- [ ] `beauftragt` **74 leere Catches, einer fail-open** (2026-12-12). 74 von
  312 in `lib`, `server`, `ui`, `web`; der Test verlangt nur einen Kommentar.
  `routing/keystore.mjs:83-85` gibt einen gesperrten Key nach kaputtem Zustand
  frei. Abnahme: Fall, der kaputt als gesperrt behandelt oder protokolliert.
- [ ] `beauftragt` **Der Strom nennt den Ereignistyp als Rohwert** (2026-12-12).
  Die Detailspalte ist seit `8edeb44` Sprache (`shared/ereignis-sprache.mjs`),
  die Typenspalte zeigt weiter `job.end`, `routing.pick`, `stage.timing`.
  `docker-user-e2e.mjs:227` und `:389` warten auf genau diesen Text im Strom;
  eine Uebersetzung bricht den Lauf ohne Ersatz. Abnahme: Typ als Wort in der
  Spalte, Docker-E2E auf `data-kind` umgestellt, Lauf mit Protokoll.
- [ ] `beauftragt` **`worker.parallel` und `job.no_key_not_executed` ohne Lauf**
  (2026-12-12). Beide stehen in `e2e.mjs:1091` und `:1341`, also im Browserlauf
  außerhalb des Gates. `job.no_key_not_executed` widerspricht `keys.mjs:13`
  nicht; für `worker.parallel` ist kein Zusammenhang belegbar. Abnahme: ein
  Lauf mit gelesenem Log. Repro: `npm run test:e2e`.

## Datum unbelegt

- [ ] `beauftragt` **Embeddings und Vektorsuche fehlen** (`Datum unbelegt`,
  Quelle `docs/ROADMAP.md`). Keine Pipeline, keine Vektorsuche, kein Rerank —
  solange nur Keyword- und Score-Routing existiert, nicht erledigt.
- [ ] `beauftragt` **Crop der Raumbühne je Breakpoint** (`Datum unbelegt`,
  Quelle `docs/agent-assets/AUDIT-5.md`). `object-fit: cover` beschneidet bei
  930 × 292 und 376 × 485 stark; offen ist, ob der Ausschnitt je Breakpoint
  anders sitzt oder das Bild eine eigene Fassung bekommt.

## Klick-Reste, nachgetragen am 2026-12-12

- [ ] `beauftragt` **Klick-Reste ohne Daten** (2026-12-12). `npm run test:ui:klick`
  deckt 40 Faelle; Level-Popup, Gilden-Pins, Handwahl und Skriptorium brauchen
  Zustand, den der Wegwerf-Daemon nicht erzeugt. Abnahme: je Element ein Fall
  mit Seed, der ohne Handler rot ist.
- [ ] `beauftragt` **Release-Fenster ungeklickt** (2026-12-12). Push, PR, Merge,
  geschlossener Zweig sind nie gegen ein lokales Bare-Repo geklickt worden.
  Abnahme: vier Faelle in `factory/test/ui-klick.mjs`.
- [ ] `beauftragt` **Werkbericht und Freigabe-Annahme ungeklickt** (2026-12-12).
  Ohne echten Jobbericht gibt es nichts zu oeffnen und nichts anzunehmen.
  Abnahme: Seed mit Bericht, Schliessen und Annehmen je ein Fall.
- [ ] `beauftragt` **Klick-Lauf nicht in der Registry** (2026-12-12). Der Lauf
  steht als eigenes Skript, nicht in `factory/test/suites.mjs`; der Gate-Lauf
  nennt ihn deshalb nicht. Abnahme: registriert oder begruendet.
- [ ] `beauftragt` **Docker-E2E bleibt ungeprueft** (2026-12-12). Die Container-
  abnahme ist in dieser Umgebung nicht fahrbar. Abnahme: ein gruener Lauf mit
  Log.
- [ ] `beauftragt` **Drei Instanzen passen nicht auf die Buehne** (2026-12-12).
  Die Buehne zeigt sechs Figuren, sortiert nach Arbeit; die fuenf Legacy-Agenten
  sind nicht pensionierbar und belegen die Plaetze, drei Instanzen ohne Auftrag
  fallen heraus. `buehne.instanzen` setzt deshalb die Agentenliste der
  Statusantwort auf die drei echten Instanzen (Seed ueber `/api/agents`, Bild
  definiert) — der Zustand „drei Instanzen auf der Buehne“ entsteht im Daemon
  selbst noch nicht. Abnahme: Auswahlregel (Sitz, Rolle, Arbeit) so aendern,
  dass mehrere Instanzen einer Rolle sichtbar werden, dann den Fall ohne
  gesetzte Antwort fahren.
- [ ] `beauftragt` **Zweite Namensschicht ohne Beleg** (2026-12-12). Die Buehne
  zeigt Personenname und Gattung; Gildennamen (Galeiel, Yaraara …) stehen in
  der Halle. Ob ein Gildenname je auf der Buehne erscheint, ist nicht gemessen.
  Abnahme: Messung, dann entweder Etikett „Gildenname“ oder Entfernung der
  zweiten Schicht.
