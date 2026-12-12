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
  Nach `z` ist die Buchstabenreihe zu Ende: der nächste Schnitt ist die nächste
  Patchstelle (`0.0.14`), kein Doppelbuchstabe, keine dritte Stelle.
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.
- **Zeilenanker sind Momentaufnahmen.** Jede Angabe `Datei:Zeile` gilt für den
  Commit, der den Eintrag erzeugt hat, nicht für den heutigen Kopf; wer einen
  Mechanismus prüft, liest die Datei.

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-10):** 2.388 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.388 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.17c — 2026-12-12 — Fremde Repos: ein Auftrag, ein Zweig, ein Ziel

Suffix `c`: `0.0.17` traegt parallel der Gate-Schnitt, `0.0.17b` vergab #148;
niemand renumeriert. Branch `feat/fremde-repos-klon`, Basis `main` @ `84cbc8b`.

- **Repo-Auswahl klont in die Fabrik.** `connectRepo` legt den Klon unter
  `<DATA_DIR>/github/repos/<owner__repo>` an (aus der Konfiguration, nicht aus
  dem CWD) und checkt `Factory-Branch` aus. Existiert der Zweig, wird er
  ausgecheckt und per `--ff-only` auf den Remote-Stand gebracht; lokaler Stand
  bleibt stehen und wird als `localAhead` benannt.
- **Ein Push-Ziel.** `pushTarget`/`setPushTarget` speichern das Ziel sichtbar
  (`meta github.push.<id>`), Standard ist `Factory-Branch`. `pushTargetFor`
  lehnt `main` ohne ausdrueckliche Vorgabe ab (`push_target_main`),
  `pushRepoBranch` verlangt `confirm`.
- **Basis je Phase.** `mission/baseline.mjs` merkt sich `origin/main` beim
  Start, prueft vor jeder Phase, uebernimmt einen bewegten Stand und blockt
  benannt (`ziel_weg`, `funktion_umbenannt`, `ziel_erledigt`). Pruef-Zeitpunkt
  und Commit stehen im Ledger (`mission.baseline*`), der Stufenprompt nennt die
  Basis.
- **Loeschen fragt nach.** `DeleteDialog` (React) und `askDelete` (Drawer) mit
  nicht vorausgewaehltem Haekchen „Arbeitsbaum mit entfernen“; die Routen
  verlangen `confirm=1`, der Repo-Loeschpfad zusaetzlich `remove=1`.
- **Schreib-Guard.** `lib/write-guard.mjs` erlaubt Schreiben nur im
  Fabrik-Arbeitsbaum des Auftrags (`missions.repo_id` +
  `github_repos.local_path`, gebunden in `turn/setup.mjs`). `..`, absolute
  Pfade und Symlinks nach draussen werden abgelehnt; jede Ablehnung landet in
  `write_denials`.
- **Tests.** `factory/test/foreign-repo-order.mjs` (`npm run test:fremd`)
  prueft die acht Betriebsfaelle; bestehende Guard-Suiten geben den Arbeitsbaum
    explizit mit.
- **Doku-Norm, konfliktarm.** Umgebungen haben genau zwei Namen: `BUFFY B`
  (diese Cloud) und `BUFFY A` (je Windows-Geraet durchnummeriert); festgelegt in
  `docs/DEFINITIONEN.md` §Umgebungen und `AGENTS.md` §Umgebungen. Doku wird
  gekuerzt statt ergaenzt, neue Abschnitte haengen unten an einem Anker,
  bestehende Eintraege und Versionszeilen werden nicht umnummeriert. Grenze
  10 MiB fuer `docs/` ohne `docs/archiv/`, geprueft von `kanon.archivgrenze`;
  27 MiB Bildbelege (`docs/audits/ui`, `docs/audits/status`,
  `docs/screenshots/v0.0.12`) liegen unveraendert in `docs/archiv/`. Der
  PR-Body nennt Basis-Commit, Dateien und je Konflikt eine Zeile. Commits:
  `1b142b2` (Merge auf `ec14fbf`), `5b82ab8` (Norm, Archivgrenze, Mergeluecken).
- **Nachzug auf `main` @ `ec14fbf`.** Merge statt Rebase, kein Force-Push: `main`
  hat `0.0.17b` inzwischen an #148 vergeben, dieser Zweig nimmt `0.0.17c`.
  Konflikt in `theme-base.css` (CRLF im Zweig gegen die Token-Zeilen von `main`):
  `main` bleibt Byte-Quelle, die Dialogregeln des Zweigs stehen als Anhang am
  Dateiende. `0.0.13z`/`0.0.13y` liegen nur im Archiv, nicht doppelt im Changelog.

## 0.0.17b — 2026-12-12 — Der Druck senkt den Knopf, statt ihn zu verschieben

**Zweig `fix/symbolklick-navigation`**, abgezweigt von `origin/main` @ `0ddcf95`
(`0.0.16`). Eigenes Arbeitsverzeichnis, eigener Zweig. Kein Force, kein Merge,
kein `--no-verify`, keine neue Abhaengigkeit; `factory/lib/orchestrator.mjs`
bleibt Fassade und unberuehrt.

- **Die Figur bleibt, wo sie ist.** Die globale Regel `button:active` setzte
  `transform: translateY(1px)` und damit das ganze `transform` neu. Jeder Knopf,
  der sich per `transform` selbst zentriert, verlor diese Zentrierung beim
  Druecken: die Figur der Buehne sprang um die halbe Groesse weg (gemessen an
  einem 90×75-Knoten: `[446,390]` → `[491,429]`), unter dem Zeiger lag danach
  der Raum statt der Figur. `mouseup` traf ein anderes Element, `click` fiel
  aus, die Akte blieb zu. Jetzt senkt `translate: 0 1px` den Knopf additiv; das
  Layout-`transform` bleibt unangetastet.
- **Der Klick haengt am Knoten, nicht an der Stelle.** Der Knoten faengt den
  Zeiger beim Druecken (`setPointerCapture`). Wandert die Figur waehrend des
  Drucks — Umsortierung, laufende Aktualisierung —, endet der Klick trotzdem auf
  der angeklickten Figur statt auf der Flaeche.
- **Beleg am laufenden Daemon** (`127.0.0.1:7717` vorher, eigener Daemon aus
  diesem Zweig nachher, gleiche Datenbank als Kopie). Vorher: der erste Klick
  auf Shinon oeffnet nichts, `#drawer` bleibt ohne `open`. Nachher: der erste
  Klick oeffnet die Akte `Shinon`. Zusatzfaelle: Druck mit Positionswechsel,
  Doppelklick auf dieselbe Figur, zwei Figuren tauschen die Plaetze — die Akte
  zeigt in allen drei Faellen die angeklickte Figur; eine Figur, die waehrend
  des Drucks verschwindet, oeffnet nichts und wirft keinen Fehler.
- **Bereichspruefung gruen:** `ui-modules` 38/38, `panel-logic` 32/32,
  `l4-selectors` gruen, `docs-kanon` gruen; `factory/ui-dist/l4-app.js` stammt
  aus diesem Quellstand (`vite build`, 66 Module).

## 0.0.17 — 2026-12-12 — Drei Gate-Befunde, und die Grenze aus der Messung

**Zweig `audit/gate-drei`**, abgezweigt von `main` @ `77c6567` (#139,
`0.0.16`), rebased auf `main` @ `6df5a83` (#142). Keine neue Abhaengigkeit,
kein Kit. Kein Release-Tag.

- **`dispatch.stage_waits_after_child_end` misst kein Tempo mehr.** Die Suite
  wartete 5 s auf ein Kind, das seine Contract-Versuche aus
  `config.contractRetries` (2) mit Backoff durchlaeuft; das Kind endete
  korrekt als `invalid_contract`/95, nur nach dem Fenster. Der Fall wartet
  jetzt auf die belegten Ereignisse `job.end` (Kind) und
  `manager.wake_deferred` (Parent) und prueft dann den Zustand; die Frist ist
  ein Haenger-Waechter, keine Behauptung. Zahl der Pruefungen unveraendert:
  `gapsOrchestrator` 15, `REGISTRY_MIN` unangetastet.
- **`uiBundleFresh` vergleicht wieder am Windows-Checkout.** `.gitattributes`
  setzt `factory/ui-dist/** -text`. Mit `core.autocrlf=true` legte Git sonst
  CRLF (716.766 Byte) in den Arbeitsbaum, waehrend der Build LF schreibt
  (696.434 Byte); der Blob war schon LF. Die Byte-Gleichheit bleibt scharf
  und schliesst Zeilenenden ein. Belegt: Windows-Checkout mit CRLF und
  sauberer LF-Klon, beide gruen.
- **Die Docker-Diagnose ist korrigiert.** Die fuenf Selektoren (`#jobform`,
  `#chats`, `#drawer`, `#drawer-body`, `#filters`) existieren im React-Shell.
  Der Status ist „nie gruen belegt“, nicht „klickt ins Leere“. Ohne laufenden
  Docker-Daemon bleibt der Nachweis `UNVERIFIED`; der Nachtrag steht in
  `docs/archiv/audits-phasen.md` (die Einzeldatei ist mit #142 ins Archiv
  gezogen).
- **Die Zeitgrenze kommt aus der Messung, nicht aus einer Konstante.**
  `factory/test/budgets.mjs`: Limit je Suite = 3x `estMs`, Untergrenze 60 s,
  Deckel 300 s, 120 s fuer eine nie gemessene Suite; Gesamtbudget 2x der letzte
  vollstaendige Gate-Lauf dieser Maschine, mindestens 240 s. Anlass war
  `battlePath`: 68,8 s gemessen, 60 s Deckel, Code gruen. Ein Timeout nennt
  jetzt Messung und Grenze und heisst „Grenze falsch bemessen“; er ist kein
  Code-Fehler.
- **Bereichslauf statt Vollauf bei jeder Zwischenstufe.**
  `factory/test/scope.mjs` bildet Pfad -> Bereich und Import-Graph -> abhaengige
  Module und daraus Bereich -> Suiten. `npm run test:scope -- ui` prueft genau
  die angefachten Bereiche; `--scope auto` leitet sie aus `git diff --base`
  ab. Eine Datei ohne Bereich bricht mit ihrem Namen ab, zwei Bereichslaeufe
  auf einem Arbeitsbaum sind per Lock ausgeschlossen. Der volle Lauf bleibt
  Pflicht fuer `main`.
- **Last ist kein Code-Fehler.** `factory/test/run-load.mjs` meldet jeden Lauf
  mit PID und zaehlt bei einem Timeout zusaetzlich fremde Node-Testprozesse
  (aeltere Staende schreiben keinen Marker). Ein Timeout bei fremden Laeufen
  wird als „unter Last“ gemeldet, der Lauf endet mit Exit 2 und nennt die
  Suite; kein stiller roter Lauf und keine stille Freigabe.
- **Neue Gate-Suite `gateBudgetScope` (22 Pruefungen).** Messung -> Limit,
  Pfad -> Bereich, eine Datei in zwei Bereichen, Datei ohne Bereich,
  Import-Graph, Lock, toter Marker, Timeout-Klassifikation, jede Gate-Suite
  zugeordnet. `REGISTRY_MIN` bleibt unangetastet: gate 49 statt 48,
  `nativeSum` 2650 statt 2628 — der Sollwert ist damit veraltet und mit
  `registry:record` nachzuziehen (Warnung, kein Fehler).

**Belege (2026-12-12).** Voller Lauf `npm test` auf dem Rebase-Kopf: `GATE
pass`, 988 von 988 PASS, 0 FAIL, `run=complete`, 256,7 s, Ende 07:00Z. Vorher:
385,6 s mit `battlePath` als einzigem Rot (60-s-Deckel, 68,8 s gemessen).
Der erste Push-Lauf riss danach 264 s gegen 240 s Gesamtbudget, weil das
Budget nur aus `estMs` (Startwert 06.12.) kam. Seither gilt der letzte
vollstaendige Gate-Lauf dieser Maschine als Grundlage (2x, in
`factory/test/.tmp/gate-budget.json`), und ein Riss bei fremden Laeufen zaehlt
als Last, nicht als Code-Fehler.
Bereichslauf `node factory/test/verify.mjs --scope auto --base origin/main`:
7,0 s, 4 Suiten, 27 PASS, Bereiche `docs,tests`. `npm run test:docs` Exit 0.

## 0.0.16b — 2026-12-12 — Farbe als Token-Satz, fünf Richtungen

**Zweig `design/farb-experimente`**, abgezweigt von `main` @ `0ddcf95` (#144).
Keine neue Abhaengigkeit.

- **Flaechen sind Tokens.** `theme-base.css` fuehrt `--panel-*`, `--sidebar-*`,
  `--stage-*`, `--bg-*`, `--on-signal`, `--on-paper`, `--edge-w`,
  `--shadow-card`, `--stage-surface`/`--stage-ink`; 256 Akzent- und
  Warmweiss-Literale laufen ueber `color-mix` auf `--signal`, `--warn`,
  `--bad`, `--mint`, `--sky`, `--ink-warm` (Rest 532, vorher 911).
- **Fuenf Varianten, ein Schalter.** `theme-variants.css` setzt nur Tokens je
  `html[data-variante]`, `l4.html` liest `?variante=`; `warm` bleibt
  Standard. `tinte` (Papier), `kante` (2-px-Kante, Versatz, Radius 0),
  `flach` (keine Schatten), `signal` (fast schwarz, ein Akzent).
- **Kontrast gerechnet, Screenshots belegt.** 35 Textpaare je Variante, alle ab
  4.5:1; schlechtester Wert 4.58 (`warm`, `faint`) bis 5.96 (`signal`).
  `theme-shots.mjs` rendert alle fuenf bei 1440 × 900 nach
  `artifacts/farbvarianten/` (WebP, 82–92 KB).
- **Befund:** `--mint` (gesund) ist Shinons Akzent, `--sky` (prueft) ist
  Jenovas, `--peach` liegt 29 Grad neben `--warn`; auf Papier fallen die
  Cast-Akzente auf 1.13–2.42:1 (Literal in `factory/ui/cast.js`, eigener
  Auftrag). Empfehlung `kante`, Abnahme beim Eigentuemer.

## 0.0.16 — 2026-12-12 — Die Zeilengrenze ist ein Gate

**Zweig `refactor/daten-fluss`**, abgezweigt von `main` @ `844d7e2` (#135,
`0.0.15`). Kein Kit, keine Rebase-Fremdquelle, keine neue Abhaengigkeit.

- **400 Zeilen sind jetzt maschinell.** `factory/test/loc-limit.mjs` zaehlt
  `lib/**/*.mjs`, `ui/**/*.js`, `web/**/*.jsx` (286 Dateien, Baseline
  `loc-baseline.json`, darf nicht wachsen): Scan, unbekannte Datei ueber 400,
  Wachstum, Baseline-Pfade. Gate-Suite `locLimit` (4), negativ belegt:
  401 Zeilen rot, eine Zeile Wachstum rot, danach gruen.
- **Der Datenfluss ist nach Verantwortung geteilt.** `llm.mjs` 606 -> 388,
  `providers.mjs` 438 -> 37 (`provider-{catalog,keys,model}.mjs`),
  `context-compression.mjs` 565 -> 155 (`compression/*`), `atomizer.mjs`
  432 -> 25 (`atomizer/*`). Die Fassaden halten nur die Exportliste.
- **Doku und Registry nachgezogen.** `docs/ARCHITEKTUR.md` nennt 227 Module, 0
  Zyklen; `REGISTRY_MIN` steht auf dem gemessenen Stand.
- **P0 Benutzerprofil: akzeptiert, nicht behoben.** `f8bda50`, #141,
  2026-12-12: die Historie bleibt (`git filter-repo` findet nicht statt), das
  Repo bleibt oeffentlich, die Veroeffentlichung laeuft spaeter unter einem
  anderen Account. `factory/memory/user-profile.md` bleibt in `703b826`
  abrufbar.
- **Prompt-Bremse und Host-Pruefung.** `9579cc7`, #138, 2026-12-12:
  `skills/sanitize.mjs` erkennt Staemme, `server/shared.mjs`
  (`requireTrustedHost`) weist fremde Hosts vor der Token-Pruefung ab; Tests
  `skills.mjs` und `auth-routes.mjs`.
- **`ui.modules` trennt Modul und Boot.** `9579cc7`, #138, 2026-12-12:
  `e2e.mjs:434-441` verlangt `export` nur von `core` und `store`, vom Boot die
  Importe; Commit-Beleg `npm run test:e2e` 80/80.

## Nachtrag 0.0.16 — Festlegungen ohne eigenen Versionsschnitt

Zwei Punkte liefen ohne Versionsschnitt auf `main`; ihre Abschnitte liegen im
Archiv oder sind gar nicht als Version gefuehrt. Datum und Hash sind belegt.
Der Block steht am Kopf der Versionsliste, gehoert aber nicht in ihre
Reihenfolge: `0.0.10` und `0.0.13` sind aelter als `0.0.16`.

- **„929 von 929" ist eine Gate-Zahl.** `0a7379f`, Version `0.0.13`,
  2026-12-11, kein PR: das Ergebnis von `npm test` auf `23e8dcd`, ohne
  `test:deep`, `test:e2e` und Docker. Wer sie zitiert, nennt den Ausschnitt.
- **Kein CI, der Hook ist der Ersatz.** `875e545`, Version `0.0.10`,
  2026-12-08, kein PR: zwei Workflow-Dateien entfernt, Grund im Body und in
  der README-FAQ; `docs-kanon.mjs` macht einen neuen Workflow rot.

## 0.0.15 — 2026-12-12 — Browserstand im Baum, Live-Lauf in der Registry, Catches mit Zeile

**Zweig `chore/betrieb-belege`**, abgezweigt von `main` @ `27ae916` (#134,
`0.0.14`). Keine neue Abhaengigkeit, kein Kit.

- **Der benutzte Browser ist jetzt gemessen, nicht behauptet.**
  `factory/test/browser-pin.json` nennt Playwright 1.64.1, Chromium-Revision
  1248 und 156.0.8078.4; geschrieben aus der Installation von
  `npm run browser:pin` (`factory/tools/browser-pin.mjs`), inklusive
  Startprobe. Die Gate-Suite `browserPin` (`factory/test/browser-pin.mjs`)
  vergleicht Datei, installierte Playwright-Version, `browsers.json` und den
  gestarteten Browser. Eine Abweichung nennt beide Zahlen und ist ein FAIL;
  ein fehlendes Binary ebenso, kein Skip.
- **Der Live-E2E ist eigene Abnahme, nicht Abfall des Gates.** `844d7e2`,
  #135, 2026-12-12: `e2eLive` steht in `factory/test/suites.mjs` (10 Pruefungen, Tiefenlauf). Ohne echten Schluessel
  meldet die Suite `NOT_RUN` mit Grund; `factory/test/verify.mjs` zaehlt daraus
  `not_run` und der Lauf ist `incomplete` — nicht gruen, nicht skip, kein
  Attrappen-Provider. `factory/test/runner-gate.mjs` nennt den Grund in der
  GATE-Zeile. Beleg-Lauf 12.12.2026: NVIDIA
  `nemotron-3.5-lightning-30b-a3b`, 27.594 ms, 7.737 Tokens, Job
  `job-mxjvd6ah-88bcbc` (`docs/evidence/e2e-live/2026-12-12-live.json`); Agnes
  antwortet weiter mit HTTP 401 `Invalid token` — Befund, nicht gefiltert.
- **Drei stumme Catches loggen.** `factory/ui/store.js:145` nennt den
  werfenden Abonnenten, `factory/ui/events-client.js:250` den unlesbaren Frame,
  `factory/lib/orchestrator/pool.mjs` schreibt `job.outcome_error` als
  Trace-Zeile. Keine Stelle wirft neu, keine aendert den Ablauf; der neue
  Gate-Teil `catchLogs` loest je Stelle den Fehlerpfad aus.
- **Screenshot ohne neue Aufnahme.** Die Oberflaeche ist unveraendert;
  `docs/screenshots/v0.0.15/01-leitstand.png` ist byte-gleich aus `v0.0.14`
  uebernommen, das README nennt den neuen Ordner.
- **Gate.** `npm test` 964/964 (skip=0, `run=complete`), `npm run test:deep`
  2542/2542 (0 FAIL, `not_run` 0), `test:docs` Exit 0. Registry 47/88/2615.

## 0.0.13t — 2026-12-11 — Chromium im Testbaum, vier Skips geschlossen

- **Kein Skip mehr in den UI-Suiten.** `npm run test:ui:install` holt Chromium,
  `npm run test:ui:libs` legt die fehlenden Systembibliotheken ohne root in
  `factory/test/.browser-libs` ab. `responsive`, `poolUi` und `releaseApi`
  laufen danach im echten Browser; `releaseLock` hatte nie einen Browser und
  trug nur die falsche Registrierung `requires: 'chromium'` — der Eintrag ist
  entfernt, die Suite spricht weiterhin HTTP mit einem echten Daemon.
- **Ein fehlender Browser ist rot, kein Skip.** `skipVerdict` in
  `factory/test/runner-gate.mjs` gibt `chromium` kein Skip-Recht; `browser.mjs`
  beendet sich bei fehlenden Bibliotheken mit Exit 1 und `FAIL`.
- **Echter Live-E2E.** `npm run test:e2e:live` faehrt einen echten Job gegen den
  echten Provider (NVIDIA `nemotron-3.5-lightning-30b-a3b`): 23.933 ms, 6.880
  Tokens, Job `job-mxid2tac-e33ae5`, Beleg mit maskierten Keys unter
  `docs/evidence/e2e-live/2026-12-11-live.json`. Das Projekt-Secret `Agnes`
  liegt vor, wird aber mit HTTP 401 `Invalid token` abgelehnt — offen, nicht
  gruen geredet.
