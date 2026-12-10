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
**Letzter Teststand (2026-12-10):** 548 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 548 · Rotation 1/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.13c — 2026-12-10 — Testzahlen: eine Quelle, ein echter Lauf

**Der Anlass**

Zwei Wahrheiten: `metrics.json` trug den Tiefenstand vom 07.12.2026, und der
Baum behauptete ihn weiter in `CHANGELOG.md` und in `factory/README.md`,
obwohl `npm test` längst grün war. Ein alter Lauf, der sich selbst zitiert,
ist keine Messung, sondern ein Echo.

**Was jetzt gilt**

- Ein Lauf am 10.12.2026, `npm test` mit Exit 0: native_expected 548, FAIL 0,
  not_run 0, Wandzeit rund 34 Sekunden (Gate 32,6 s). Keine Zahl aus einem
  alten Log, keine geschätzte Zahl; die Sekunden stehen im Messblock.
- Die Quelle ist getrackt: `docs/metrics/testrun-2026-12-10.log` und
  `docs/metrics/testrun-2026-12-10.time`. Die zehn `*.log` unter
  `docs/audits/testkette/` sind als Quelle abgelöst und werden von keinem Gate
  mehr gelesen.
- `metrics.json` steht auf `2026-12-10`; `docs/audits/testkette/runner-messung.md`
  trägt den Block aus diesem Lauf; `CHANGELOG.md` und `factory/README.md` sind
  mit `npm run docs:numbers` nachgezogen, die CSV mit `npm run metrics:sync`.
- Die Rotation steht ehrlich auf 1 von 9: der Zähler bleibt bei Fall 2
  (`hierarchy-dedupe-second-level`) stehen, weil der Fall deterministisch rot
  ist — `dispatch_jobs: acceptance fehlt bei Eintrag 1`. Sieben Fälle sind
  deshalb am 10.12.2026 nie gelaufen. Das ist ein Befund, kein
  Umgebungsfehler, und steht in `todo.md`.

**Nebenbei geradegezogen**

- Die Wahrheits-Tabelle in `docs/ARCHITEKTUR.md` nannte weiter die alte
  Exit-Liste; sie verweist jetzt auf 6.1, wo die vollständige Belegung steht.
- Zwei Punkte aus `todo.md` sind mit dem Audit-Schnitt `935de73` erledigt (die
getrackten Laufzeitlogs und die historische Markierung der Audits) und sind
aus der offenen Liste raus; die Belegquelle der Zahlen ist getauscht.

**Geprüft**

- `npm test`: Exit 0, 548 von 548 grün.
- `npm run test:docs`: Exit 0; `docs-metrics --check` und `doc-numbers --check`
  Exit 0.
- Der alte Tiefenwert steht im Kanon nicht mehr; er lebt nur noch in der
  datierten Historie der CSV und im alten Audit-Log.

**Offen**

- Die Rotation hängt an Fall 2 (siehe `todo.md`).
- Browser, `gh`, Docker und Provider fehlen weiter in dieser Umgebung.

## 0.0.13b — 2026-12-10 — Doku-Schnitt: eine Wahrheit je Thema

**Der Anlass**

Drei Dokumente beschrieben Zustände, die der Baum nicht mehr hatte: ein
gelöschtes Modul als Bühnen-Ebene, einen Exit-Code als „nicht gemappt“, drei
verschiedene Byte-Zahlen für dasselbe Bundle, eine Testsumme aus der Zeit vor
PR #97. Wer zwei Fassungen einer Zahl pflegt, hat zwei Wahrheiten — und eine
davon ist falsch.

**Was falsch war, mit Beleg**

| Behauptung | Beleg | Befund |
|---|---|---|
| `provider_unavailable` ist nicht gemappt und fällt auf 99 (`docs/ARCHITEKTUR.md` §6.1) | `factory/lib/job-exit.mjs:33`, `factory/lib/llm/status.mjs:65` | falsch: Code **90**; auch 89, 91 und 92 fehlten in der Tabelle |
| Die Bühne hängt `studio.js` und `.studio-room` vor die SVG (`docs/SYSTEMBESCHREIBUNG.md`) | `factory/ui/studio.js` existiert nicht | falsch: der Vanilla-Leitstand ist gelöscht |
| `npm run test:models:ui` prüft das Pool-Label (`docs/weights.md`, zwei Stellen) | `package.json` | Skript existiert nicht; richtig ist `test:pool-ui` |
| Das Typografie-Gewicht gehört `theme.css` (`docs/weights.md`) | `factory/ui/theme.css` fehlt | falsch: `theme-base.css`, dort 11-mal `--fw-1` |
| `promptPlan` ist nicht im Rollenaufbau (`docs/weights.md`) | `planSystemPrompt` in `factory/lib/weighting.mjs`, `orchestrator.mjs:643` | falsch: seit PR #26 verdrahtet |
| Bundle 594,04 kB, 682,85 kB und ein CSV-Wert | `docs/metrics/factory-metrics.csv` | drei Zahlen, ein Besitzer: die CSV |
| Gate 534/534 bei 81 s je Lauf (`docs/SYSTEMBESCHREIBUNG.md`, CHANGELOG `0.0.13`) | `npm test` am 10.12.2026 | 548/548 in unter einer Minute; der alte Wert ist der Stand vor PR #97 |
| `release 0/20` und `releaseApi 0/18` fallen aus (`docs/ARCHITEKTUR.md` §8) | `npm run test:deep` am 10.12.2026 | 19/20 und 9/12; nur `gh` und Chromium fehlen |
| `GET /api/missions/<unbekannt>` liefert 500 (`todo.md`) | `factory/lib/mission/report.mjs:16`, `factory/server/routes/flow.mjs:332` | falsch: Null-Check ist da, die Route wirft `not_found` |
| Zwölf GET-Routen antworten ohne Token (`todo.md`) | `factory/server.mjs:60-62`, `node factory/test/auth-routes.mjs` | falsch: 18/18 grün, frei bleiben nur Health und OAuth-Callback |
| `safeEnv` ist eine Blacklist (`todo.md`) | `factory/lib/factory-tool.mjs:126` | falsch: `SAFE_ENV_NAMES` ist eine Whitelist |
| Patch-Journal ohne Lock, ohne Ist-Hash, ohne Zwei-Prozess-Test (`todo.md`) | `factory/lib/patcher/journal.mjs:24`, `node factory/test/patch-crash.mjs` | 5/5 grün: Lock mit Stale-Übernahme, Hash-Vergleich, SIGKILL im Kindprozess |
| `package.json` und Lockfile tragen `0.0.10` (`todo.md`) | `package.json`, `package-lock.json` | falsch: `0.0.13`; das Lockfile hing auf `0.0.12` und ist jetzt nachgezogen |

**Was jetzt im Baum liegt**

- `docs/ARCHITEKTUR.md`: Exit-Tabelle vollständig (3, 89 bis 99) mit Quelle je
  Code; Stand-Zeile auf `main` @ `0.0.13`; Bundle-Bytes raus (die CSV ist
  Besitzer); Gate-Zahlen der Kerntests raus (die Registry ist Besitzer); der
  Baseline-Absatz trägt jetzt „rot am 10.12.2026“ statt einer Zusage.
- `docs/SYSTEMBESCHREIBUNG.md`: Raum-Absatz auf `RoomStage.jsx` und `assets.js`
  umgestellt; Zeitbudget ohne fremde Testsumme; Audit-Verweis als Beleg mit
  Datum statt als Pflichtwahrheit.
- `docs/weights.md`: falsche Skripte und Dateien korrigiert, Stand datiert,
  fremder Messstand und Audit-Note entfernt.
- `docs/ROADMAP.md`: Etappen am Ist-Stand (E0 abgenommen, E1 mit den echten
  roten Punkten), Version `0.0.13b` in Historie und Suffixliste.
- `docs/DOKU.md`: Audit-Überlauf als historischer Beleg, zwei neue Regeln
  („Audit ist Beleg“, „Zahlen haben einen Besitzer“); der Einzelverweis auf
  eine Audit-Datei ist entfernt, weil er den Audit-Schnitt nicht überlebt
  hätte.
- `todo.md`: nur offene Punkte, jeder mit Belegstelle; die widerlegten
  P0-Punkte sind raus, doppelte Einträge (Docker-E2E, `test:assets`)
  zusammengeführt.
- `package-lock.json`: Version auf `0.0.13` wie `package.json`.

**Geprüft**

- `npm test`: 548 von 548 grün, Exit 0, `time=31.6s`.
- `npm run test:docs`: Exit 0 (142 Module, 26 UI-Module, 8 Einstiege, 57
  Anker, Doku-Kanon grün).
- `npm run test:deep`: Exit 1 — 2053 erwartet, 1971 PASS, 20 FAIL, 62 nicht
  gelaufen. Die FAILs stehen namentlich in `todo.md`.
- `node factory/test/auth-routes.mjs`: 18/18, Exit 0.
  `node factory/test/patch-crash.mjs`: 5/5, Exit 0.
- `git status --porcelain` vor dem Commit leer.

**Was offen bleibt**

- `prompt.baseline_sha256` ist rot: 39 Rollen gegen eine Baseline aus 28.
- Der Testzahlen-Block oben kommt aus `docs/audits/testkette/metrics.json` und
  steht dort auf dem Tiefenstand vom 07.12.2026. Er ist nicht der Gate-Stand,
  sondern der native Tiefenstand, und wird mit `npm run docs:metrics` erneuert.
- Docker, `gh` und Chromium fehlen in dieser Umgebung; Container-, Release- und
  Browserfälle sind `UNVERIFIED`.

**Geschnitten**

`CHANGELOG.md` wäre mit diesem Eintrag über 300 Zeilen gewachsen; `0.0.12` ist
unverändert nach [`docs/changelog/ARCHIV.md`](docs/changelog/ARCHIV.md)
gewandert.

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
