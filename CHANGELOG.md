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
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-07):** 1.538 PASS · 3 FAIL · 23 nicht gelaufen · native_expected 1.564 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

## 0.0.13b — 2026-12-10 — Bühnen-Dialog

`deriveDialogues` (`factory/ui/l4-selectors.js`) baut Wechsel aus Board-Kommentaren, Events, Gilden-Status und Idle-Dialog; Text und Empfänger kommen aus der Quelle. `readingMs` ist die benannte Formel (2 s + 60 ms/Zeichen, 4–12 s). `colorForIdentity`
hasht den Gilden-Key (FNV-1a), nie die Array-Reihenfolge. `BuehnenText.jsx` zeigt
Gilden-Name und Cast-Figur getrennt, spielt einen Turn nach dem anderen, schrumpft die
Blase und schickt den Brief über die Routing-Linie; `prefers-reduced-motion` springt
ohne Flug. `stage-dialog.mjs` prüft Formel, Farbe, Wechsel, Deckel und TTL ohne Browser.

## 0.0.13 — 2026-12-10 — Integration Phase 1: Battle, Forum, Cast, Optik, Cleanup, Browser

**Der Anlass**

Sechs Arbeiten lagen fertig in getrennten Branches und Arbeitsbäumen: die
Battle-Route, die Forum-Chronik, der Cast, die Optik, der Deadcode-Cleanup und
der Browser-Helfer. Keine Stelle hatte sie zusammen geprueft. Jeder Zweig war
fuer sich gruen — das ist keine Aussage ueber den Baum, in dem sie sich
gegenseitig ueberschreiben.

**Was jetzt im Baum liegt**

- **Battle** (Basis `4776aa5`): Battle-Route loest `baseUrl`, Auth und Header
  aus der Provider-Registry; ein Fehler im Team-Meeting setzt die Stage
  idempotent auf `failed`, ohne getroffene Entscheidungen anzufassen;
  `battlePath` 17/17 im Gate.
- **Forum-Chronik:** jedes Ereignis hoechstens ein Post, jeder Fakt hoechstens
  ein Post (`event_seq` und `fact_key` unique). Ein Schreiber in
  `lib/forum/scribe.mjs`, Bauformen in `lib/forum/voice.mjs`,
  `GET /api/forum` mit Cursor. Stumm bleiben Battle, pensionierter Agent,
  Board-Pings, Skill-Outjob und Team-Meeting.
- **Cast:** `factory/ui/cast.js` ist die einzige Quelle fuer Name, Ton, Akzent,
  Portraet und Perspektive. `legacy-*` ist dieselbe Person unter einem
  Laufzeit-Alias; `LEGACY_ALIAS` wird abgeleitet, nicht gepflegt. Das BUNDLE
  `factory/ui-dist/l4-app.js` ist nach dem Merge neu gebaut (682,85 kB).
- **Optik:** eine warme Haarlinie statt fuenf Fremdakzente, aktive Registerkarte
  als Papierflaeche mit Limonenmarke, Forum-Karten mit 12/11 px, Kennzahlen als
  Scrollstreifen unter 1100 px, Buehnen-Tiefe aus der Zeigerlage (aus bei
  `prefers-reduced-motion` und `qualityTier === 'not'`).
- **Deadcode:** 24 Exporte ohne Leser, `shared/narrative.mjs` und tote Importe
  entfernt (521 Zeilen in 28 Dateien). `resolveEscalation` und `castEntry`
  bleiben, weil sie Leser haben.
- **Ein Browser:** `factory/test/browser.mjs` ist die einzige Stelle mit
  `chromium.launch`. Ziel und Token kommen aus `FACTORY_URL`,
  `FACTORY_PREVIEW_URL`, `pid.json` oder einem eigenen Testdaemon; `proveTarget`
  prueft Health, Status und Einstieg, bevor Chromium startet.

**Was die Integration geklaert hat**

- Zaehlwerke einmal am Ende gemessen statt pro Branch summiert: 141 Module,
  19 Gate-Suiten, 74 Tiefen-Teile, `nativeSum` 2081, `orchestrator.mjs` 1682
  Zeilen, `manager.mjs` 25 Exporte.
- Die Cast-Doku beschrieb einen geteilten Orchestrator
  (`orchestrator/job-core.mjs`, `orchestrator/state.mjs`), den die Basis nicht
  mehr hat. Die Basis gewinnt; die Anker sind neu gemessen.
- `docs/plans/leitstand.md` ist in Systembeschreibung und Architektur
  aufgegangen und geloescht: ein Plan in der Doku ist Wahrheit, ein Plan im
  Branch ist ein Zettel.

**Geprueft**

- `npm test`: 534/534 PASS, drei Laeufe (134 s, 129 s, 133 s Wandzeit; Gate
  81 s, 74 s, 81 s).
- `npm run test:docs` gruen: 141 Module, 57 Anker, 9 Pflichtdokumente.
- `forum` 13/13, `outbox` 15/15, `cast-consistency` 13/13, `identities` 27/27,
  `portraits` 26, `ui-modules` 35/35, `l4-selectors` 12, `panel-logic` 25/25.
- `npm run build:ui`: Exit 0.

**Die Zeitgrenze ist jetzt ehrlich**

`GATE_BUDGET_MS` stand auf 60 s, waehrend das Gate auf dieser Maschine 74-81 s
braucht. Drei Messungen, Faktor 2 auf den schlechtesten Wert, 30-s-Raster,
Minimum 240 s: die Grenze steht auf **240 s**. Ein gerissenes Budget ist ein
Befund, kein Grund fuer `--no-verify`.

**Offen, nicht behoben**

- Docker-E2E klickt weiter den geloeschten Vanilla-Leitstand; die Faelle brechen
  an der Wartestelle ab.
- Ein Clip bei 900 px (`.phead .hint`) ist aelter als diese Integration.
- Browser- und Docker-Nachweise fehlen auf dieser Maschine (`UNVERIFIED`).

## 0.0.12g — 2026-12-10 — Forum-Chronik: Ereignis zu Post

**Der Anlass**

Das Forum im Leitstand hatte Verbindungen und Sprechblasen, aber keinen Satz,
der aus einem echten Abschluss entstand. Ein Text ohne Ereignis wäre erfunden —
also gibt es keinen.

**Was jetzt im Baum liegt**

- `lib/forum/scribe.mjs` ist der einzige Schreiber von `forum_posts` und der
  Lesepfad `forumChronology` (`GET /api/forum`, neueste zuerst, Cursor `at|id`,
  Standard 30, Deckel 100).
- `lib/forum/voice.mjs` baut den Text deterministisch aus den Fakten: je Art
  und Tonlage eine Bauform, kein Zufallspool.
- Die Outbox haelt je Ereignistyp eine Handler-Liste; `job.end` weckt den
  Parent und schreibt zugleich den Post. Dazu `mission.blocked`,
  `mission.falsification_block`, `relation.evidence` und `agent.spawn`.
- `progression.level_up` ist ein echter Ereignisschreiber an der XP-Buchung
  geworden (`evt:progression.level_up:<agent>:<level>`, Zeit der Ledger-Zeile).
- `event_seq` und `fact_key` sind unique: ein Ereignis und ein Fakt ergeben
  hoechstens einen Post. Battle, pensionierter Agent, Board-Ping,
  Skill-Outjob und Team-Meeting bleiben stumm, ebenso Jobs ohne Figur.

Gemessen am 2026-12-10: `npm test` 532/532 in 89,0 s (native_expected 532),
`npm run test:docs` gruen, `node factory/test/forum-posts.mjs` 13/13.

## 0.0.12e — 2026-12-09 — Jenova steht in derselben Werkstatt

**Der Anlass**

Jenovas Hintergrund war magenta: Ringmittel (61, 28, 38), Grün 33 Punkte unter
Rot. Der übrige Cast liegt bei (55–71, 49–63, 37–49), also Ocker mit Grün nahe
Rot. Auf Akte, Board und Gildenliste sah sie ausgeschnitten und aufgeklebt aus.

**Was jetzt im Baum liegt**

- `background()` in `build-jenova.py` zieht denselben warmen Verlauf wie der
  Cast: (58, 54, 40) nach (30, 28, 24), warme Lampe oben links, Holzmaserung
  statt Papierraster, mildere Vignette.
- Gemessen nach dem Rebuild: Ecke oben links (53, 48, 36), oben rechts
  (34, 32, 25). Der Cast liegt bei (50, 51, 38) und (36, 35, 27).
- Die sieben Freisteller sind byte-identisch geblieben (sha256 vor und nach dem
  Rebuild gleich): Maßstab, Kopfachse (191–192 px) und Kopfdrittelbreite
  (224–251 px) haben sich nicht bewegt. Nur der Hintergrund ist neu.
- Zwei Läufe hintereinander erzeugen dieselben neun Dateien: Porträt, sechs
  Zustände, Sheet und Banner.
- Der Banner-Build bricht ab, wenn keine Schrift gefunden wird, statt still
  einen Untertitel zu lassen.

Gemessen: `npm test` 437/437, `npm run test:docs` grün,
`node factory/test/portraits.mjs` 25/25.

## 0.0.12d — 2026-12-09 — Kopfachse für Jenova, ehrliche Doku, schärfere Prüfung

**Der Anlass**

Das Audit des Cast-Schnitts fand drei Dinge: der Kopf sprang beim
Zustandswechsel um bis zu 39 Pixel, zwei Sätze in der Doku waren falsch, und
`sharp` fehlte in der `package.json`, obwohl der Rebuild es braucht.

**Was jetzt im Baum liegt**

- `normalize_set` in `build-jenova.py` gibt Porträt und sechs Zuständen einen
  gemeinsamen Maßstab und dieselbe x-Position für die Kopfdrittelmitte
  (gemessen: 191–192 px statt 180–219).
- `sharp` steht in den `devDependencies`; der Quantisierungsschritt läuft auf
  einem frischen Klon. Das Banner bricht ab, wenn keine Schrift gefunden wird,
  statt still ohne Untertitel zu bauen.
- `test:portraits` prüft alle fünf Projektrollen statt zwei Stichproben und
  hält die Perspektive in `cast.js`, `job-report.js` und `manifest.js`
  zusammen (25/25).
- Doku richtiggestellt: Idle ist **nicht** das Produktionsporträt, das
  Referenzblatt trägt zwei Jackenvarianten, und `SYSTEMBESCHREIBUNG.md` nennt
  wieder die richtige Gattung.

Gemessen: `npm test` 437/437 PASS, `node factory/test/portraits.mjs` 25/25.

## 0.0.12c — 2026-12-09 — Jenova im neuen Cast: Porträt, sechs Zustände, Freisteller

**Der Anlass**

Jenova war die letzte Dunkelelfe im Register. Das Referenzblatt zeigt eine
andere Figur: Silberhaar mit rosafarbenem Schimmer, Heterochromie aus Rot und
Grau, rot-schwarze Reißverschlussjacke. Ein Gesicht im Cast, das nicht zum Bild
passt, ist ein Widerspruch, den jedes Porträt sichtbar macht.

**Was jetzt im Baum liegt**

- `jenova` ist eine **Spiegelzeugin**. Die drei Merkmale in `PORTRAIT_MARKS`,
  in `docs/agent-assets/CAST.md` und in `factory/identities.csv` sind
  nachgezogen, ebenso Perspektive und Stimme in `factory/ui/cast.js` und
  `factory/ui/job-report.js`.
- Porträt, sechs Zustände, sechs Freisteller, Sheet und Banner sind neu gezogen
  und auf denselben Cast gebracht. Die Bühne liest die Freisteller über
  `stateCutForPool` — die Zustände sind verdrahtet, nicht mehr Vorschau.
- Quelle und Ableitung liegen im Baum: `docs/agent-assets/raw/jenova-*.webp`,
  `build-jenova.py`, `quantize-jenova.mjs`. Der Rebuild ist wiederholbar.
- Die männliche Figur aus dem Referenzblatt ist bewusst nicht übernommen und in
  `CAST.md` abgegrenzt.
- `test:portraits` prüft die Grenze neu: Projektrollen leihen keine
  Legacy-Gesichter. Vorher stand dort die alte Zuordnung und war rot.
- `factory/test/.routing-metrics/` ist als Laufzeit-Ordner ignoriert.

Gemessen: `npm test` 437/437 PASS, `node factory/test/portraits.mjs` 23/23.

## 0.0.12b — 2026-12-09 — Die Bühne: README als Auftritt, Screenshots mit Version

**Der Anlass**

Das README erklärte das Produkt, zeigte es aber nicht. Wer neu ankam, las eine
Betriebsanleitung für etwas, das er noch nie gesehen hatte — und die einzigen
Bilder waren Illustrationen. Ein Leitstand, den niemand sieht, sieht aus wie
jeder andere Leitstand.

**Was jetzt im Baum liegt**

- Das README ist eine Bühne: Heldeneröffnung, sieben Auftritte mit
  Regieanweisung, Hausordnung mit Pointen, Besetzung, Zwischenberichte und
  Git-QA als Szene. Die technische Tiefe bleibt verlinkt, nicht abgeschrieben.
- `docs/screenshots/v0.0.12/` hält fünf echte Aufnahmen aus dem laufenden
  Leitstand (Vorgänge, Akte, Routing, Strom), aufgenommen mit Playwright gegen
einen laufenden Daemon.
- `docs/screenshots/README.md` ist der Versionierungsvertrag: Ordner ist die
  Version aus der `package.json`, Datei ist `<nn>-<slug>.png`, Nummern sind
  lückenlos, eine neue Version bekommt einen neuen Ordner, nichts wird nach dem
  Commit umbenannt.
- `factory/test/screenshot-manifest.mjs` prüft den Vertrag ohne Server: Ordner,
  Namensmuster, PNG-Signatur, lückenlose Nummern und jeden README-Verweis. Der
  Lauf hängt in `test:docs` und damit im Gate.
- `docs-kanon.mjs` prüft zusätzlich, dass die Review-Matrix existiert, den Kopf
  und den Einstiegsblock trägt und die zehn Vektoren nennt.
- Das Repository-Ruleset bleibt bei PR-Pflicht, verliert aber die Regel
  `update`: sie blockierte jeden Merge, auch den eigenen.

**Was offen bleibt**

Bei 1440 Pixel Breite kollidiert die KPI-Kopfzeile des Leitstands; die Aufnahmen
entstehen deshalb bei 1600. Das ist ein Layout-Befund, kein Bildfehler, und
gehört in einen eigenen Auftrag.

## 0.0.12 — 2026-12-09 — Werk- und Zwischenberichte; fünf Rollenprofile

**Der Anlass**

Ein Job endete mit Status und Ergebnis, aber ohne lesbaren Abschluss im Büro.
Die vorhandene Oberfläche zeigte Daten, keine Haltung: derselbe Bericht für
jeden Agenten, ein manueller Ton-Regler und Fließtext, der zu technisch wirkte.

**Was gebaut ist**

- **Zwischenbericht an jeder Kompression:** `compression.applied` öffnet den
  Bericht. `factory/ui/job-report.js` baut ihn deterministisch aus
  `context_compressions.detail.digest`, Evidenz, Grenzen und Laufzeit; kein
  zweiter LLM-Aufruf. Das Popup zeigt Ebene, Methode, Byte-Bilanz und den
  Digest mit erhaltenen Zeilen. `job.end` öffnet keinen Bericht automatisch;
  der Abschluss bleibt über das Job-Drawer und das Archiv abrufbar.
- **Fünf Rollenprofile statt eines Reglers:** Shinon (`orchestrator`) ordnet
  als Lageplan, Vannon (`main`) prüft und liefert als Werkbank, Lhytaria
  (`editor`) schneidet und liest als Uhrwerk nach, Lillith (`evil-twin`)
  zweifelt als rote Revision, Jenova (`crosscheck`) prüft als Prüfblatt. Jedes
  Profil nennt Rolle, Blick, Ausgabe und Sätze, die es nicht sagt; Porträts
  kommen aus dem Kern-Cast. Layout, Papier, Reihenfolge und Schwerpunkt sind
  unterschiedlich; die Stimme ist fest, Struktur, Klang und Notiz bleiben
  wählbar. Fließtext nutzt Serif oder Sans, kein Mono.
- **Queue und Büro-Ablage:** Gleichzeitige Zwischenberichte warten in einer
  Queue. Nur frische SSE-Ereignisse öffnen automatisch; Replay öffnet nichts.
  Berichte liegen lokal unter `factory.jobReports.v1` und bleiben als
  Shelf-Karten im Büro abrufbar. Alte Einträge bleiben lesbar.
- **Schlüssel und Routing:** Der separate Schlüssel-Tab ist entfallen. Die
  Schlüsselverwaltung liegt im Drawer „Modelle & Schlüssel“, der Strom zeigt
  Key-Miniaturen, und die Routing-Bühne öffnet beim Hover die Key-Vorschau.
  Taste `5` wechselt auf die Routing-Bühne; der ungenutzte `RoutesPanel` ist aus
  der Navigation entfernt.
- **Key-Ablehnung statt Warteschleife:** Ein 401 oder 403 parkt den Schlüssel
  mit dem Providertext. Der nächste Aufruf nennt den Grund statt `HTTP 401`;
  erst `reloadKeys()` gibt ihn wieder frei. Die Routing-Strategie kommt aus dem
  Overlay, damit Anzeige und Router denselben Wert lesen.
- **Latenz-Audit:** `factory/tools/latency-audit.mjs` liest die Live-DB
  read-only und schreibt `artifacts/latency-audit.json` sowie `.md` mit
  Provider-Mittelwerten, Ausreißern und verschwendeten Calls.
- **Abnahme durch die Kette:** `acceptance` ist jetzt Pflicht im Dispatch und
  im Werkzeugschema. Der Worker-Prompt zeigt den Wert, der Plan-Schritt hat
  Vorrang vor der Mission, und der tote Gate-Check in `job-queue.mjs` feuert
  auch ohne Missions-Abnahme. Ein gekürzter Auftrag nennt die Kürzung.

**Geprüft**

- `node factory/test/ui-modules.mjs`: 35/35, darunter fünf kanonische
  Rollenprofile, der Zwischenbericht bei jeder Kompression und ein eigener
  Typografie-Check (kein Mono im Bericht).
- `node factory/test/context-compression.mjs`: 16/16, darunter die Form des
  Zwischenberichts aus `compressionReport`.
- `npm run build:ui`: grün, 680,06 kB.
- `npm test`: 414/414, `npm run test:docs` grün.
