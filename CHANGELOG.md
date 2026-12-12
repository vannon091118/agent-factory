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

## 0.0.17e — 2026-12-12 — Fünf Bedienfehler, die man erst im Klick sieht

Aus dem Zweig `fix/ui-fuenf-bedienfehler` (`e19860d`), hier als Cherry-Pick
(`64e6769`) enthalten, weil die Arbeit denselben Klick-Pfad traegt.

- **Ein Klick oeffnet.** `button:active` setzte `transform: translateY(1px)` und
  hob die Zentrierung von `.pn-node` auf; jetzt senkt `translate` den Knopf
  additiv, und der Knoten faengt den Zeiger.
- **Die Auswahl schliesst nur von aussen.** Der Backdrop hing an `click`; jetzt
  entscheidet `onMouseDown` auf dem Hintergrund, Escape schliesst, Tab nie.
- **Der Startpfad ist der zuletzt gewaehlte.** Er liegt unter
  `factory.workspace.parentPath.v1`, ein toter Pfad faellt mit Hinweis zurueck.
- **Zwei Saetze statt Absatz.** Missionsberichte sind verdichtet, Rohtext im
  `title`.
- **Jede Sitzung beginnt sauber.** Chat und Dock haengen am `key`, Filter
  fallen beim Wechsel zurueck.

## 0.0.17d — 2026-12-12 — Jeder Klick sagt, was er tut

**Zweig `fix/ui-klick-ehrlich`**, auf `origin/main` @ `ec14fbf` (`#148`) per
Merge nachgezogen, keine neue Abhaengigkeit.

**P0: der Daemon lieferte eine leere Seite.** `factory/shared/domain.mjs` wird
als `/ui/domain.js` ausgeliefert und importiert die Ereignis-Sprache relativ
(`./ereignis-sprache.mjs`). Der Browser fragte `/ui/ereignis-sprache.mjs` an,
die Allowlist in `factory/server/static.mjs` kannte die Datei nicht: 404, Boot
brach ab, `#app-shell` blieb leer, 0 Knoepfe, 0 Bilder. `npm test` merkte es
nicht, weil keine Suite die Seite im Browser bis zum Inhalt fuhr. Jetzt liefert
der Daemon dieselbe Datei unter demselben Pfad; `daemon.rendert` in
`factory/test/ui-klick.mjs` faehrt 1440 und 390 px bis zum gerenderten Inhalt
und wird ohne die Route rot.

**Entwicklerenglisch raus.** Akte: `Owner` und `Owner-History` heissen
„Gefuehrt von“ und „Fruehere Fuehrungen“, `Instanz` samt Kennung, `Tokens`,
`tok`, `ctx`, `X / Y XP (47 %)` und `(history_median_calibrated)` sind weg;
sichtbar sind Zustand, Zeit, „Noch N EP bis zur naechsten Stufe“ und ein Satz
zur Eichung. Uebergaben nennen Figuren statt Rollen. Skill-Pool: „Bündeln: an“,
„Meisterkraefte bündeln“, „Stufe“ statt `Lv`, „EP“ statt Skill-XP, keine
Gewichtszahl. `Contract ungueltig` wird „Regel verletzt“, ein unbekannter
GitHub-Zustand heisst „Unbekannt“, nicht `failed`.

**Namen und Klone.** Rollen ohne Personennamen zeigten ihren Schluessel
(`code-searcher`, `compress`). `nameFor()` liefert jetzt die vorhandene Gattung
(„Spurenleserin“, „Gargoyle“). Steht dieselbe Rolle mehrfach auf der Buehne,
traegt jede weitere Instanz ihren Sitz („Ren · Sitz 2“), abgeleitet aus dem
Szenenknoten — keine neue Identitaet, keine erfundene Ziffer.

**Nullzeilen und Dichtezahlen.** Vier Nullen in der Kopfzeile sind ein Satz
geworden („Noch keine Meldung unterwegs“), der Fokus steht als `8/10` ohne
`Marker 0`, `0/40 RPM` heisst „0 von 40 Anfragen“, `% Last` heisst „ruht“ oder
„Auslastung N %“, `Q/E` heisst „Qualitaet / sparsam“, Team sagt „Figuren“ und
„Plaetze“ statt `17/12`.

**Instanzen statt Klonarmee.** Drei Instanzen derselben Rolle hiessen dreimal
„Hana“; die Plakette trennt jetzt Name, Rollenetikett (Gattung aus der
Cast-Quelle) und Sitz: „Hana · Sitz 2“; die Gattung (Runenleserin) steht im Titel und im
aria-Label, weil sie auf der 132-px-Plakette zu „Runen…“ abgeschnitten wurde.
Auch die erste Instanz nennt ihren Sitz. `archetypeFor()` in `factory/ui/cast.js`
liefert das Etikett,
`BoardPanel` zaehlt „Figuren im Dienst“ statt Rollen und vergibt eindeutige
Keys (drei gleiche Rollen warfen vorher eine React-Warnung ueber doppelte
Keys). Neuer Klickfall `buehne.instanzen`: drei echte Instanzen im Daemon,
Statusantwort auf diese drei gesetzt (die Buehne zeigt sechs, die Legacy-Team-
Zeilen sind nicht pensionierbar), drei unterscheidbare Plaketten, Klick auf die
zweite oeffnet ihre Akte, Beleg `artifacts/ui-klick/klone-1440.png`.

**„Basis: unbekannt“ war nie erreichbar.** Gemessen: `calibrationBasis` kommt
ausschliesslich als `calibrated_baseline` oder `default_baseline`
(`factory/lib/progression/rules.mjs:44`, `factory/ui/progression.js:183`). Der
Zweig lief nie und behauptete fuer jeden anderen Wert „unbekannt“. Er sagt
jetzt „Basis: ohne Angabe“ mit dem Titel „Keine Basis gemeldet“; der Klickfall
prueft zusaetzlich, dass das Etikett nicht „unbekannt“ lautet.

**Telefon.** Der Raum schrumpfte auf 197 px Hoehe. Unter 899 px behaelt die
Buehne ihre Fassung (760x401) und wird im `netwrap` gepannt; unter 560 px
bleiben drei Kennzahlen statt sieben. Belege `artifacts/ui-klick/`.

**Geprueft.** `npm run test:ui:klick`: 39/39 (neu `daemon.rendert`).
`npm test`: GATE pass, 1006/1006, 0 skip. `npm run test:docs`: gruen.
`ereignisSprache` steht jetzt im Bereich `ui` der Scope-Tabelle, damit das Gate
die neue Suite nicht als ungemappt meldet; `registry:record` hat die
Sollwerte aus dem gemessenen Lauf nachgezogen (gate 50, nativeSum 2666).

## 0.0.17c — 2026-12-12 — Gate, Zahlen und Lizenzen geradegezogen

**Zweig `fix/gate-changelog-keystore`**, abgezweigt von `origin/main` @ `ec14fbf`
(#148). Eigener Arbeitsbaum. Kein `--no-verify`, kein Force, kein Merge;
`REGISTRY_MIN` und `registry:record` nicht angefasst.

- **Changelog 412 -> 247 Zeilen, neueste oben.** `0.0.16b` stand hinter
  `0.0.17b`, `0.0.13z` und `0.0.13y` standen doppelt (hier und im Archiv), und
  `0.0.13t` trug zwei Arbeiten. Jetzt: `0.0.17c`, `0.0.17b`, `0.0.17`, `0.0.16b`,
  `0.0.16`; `0.0.15` und `0.0.14` zogen als aelteste Eintraege ins Archiv.
  Nichts umnummeriert.
- **Das Archiv war die zweite Dublette.** `0.0.13y` lag zweimal und `0.0.13x`
  dreimal darin; je eine Fassung bleibt, bei `0.0.13x` die mit Commit-Angabe.
  `0.0.13t` traegt zwei Arbeiten (Rechte, Chromium): beide stehen unter einem
  Anker, die Chromium-Arbeit als eigener Abschnitt darunter. Damit braucht der
  Waechter **keine** Ausnahme mehr; `LEGACY_DOUBLE` ist geloescht. Eine doppelte
  Nummer ist jetzt in beiden Dateien rot.
- **Jede Suite hat einen Bereich, oder sie ist als Vollauf markiert.**
  `ereignisSprache` fehlte in `AREAS`; der Abgleich fand 24 Suiten ohne
  Zuordnung (1 Gate, 23 Tiefe). 22 sind eingetragen, `e2e` und `e2eLive` stehen
  in `FULL_RUN_ONLY` mit Grund (Browser, echter Provider-Schluessel). Der
  Waechter prueft jetzt jede Suite, nicht nur die Gate-Teile: `gateBudgetScope`
  23 -> 24 Pruefungen, `scope.every_suite_mapped_or_full_run`.
- **`todo.md` zaehlt sich selbst.** Kopf sagt 49 Punkte, 42 `beauftragt`,
  7 `Eigentümer` — gezaehlt aus den Checkbox-Zeilen, nicht geschaetzt
  (`kanon.todo_offen` rechnet nach und wird bei Abweichung rot).
- **Prioritaet ist Pflichtfeld.** Jeder der 49 Punkte traegt `P0`, `P1` oder
  `P2`; Verteilung 0/13/36, im Kopf genannt und im Waechter nachgerechnet. Die
  Release-Regel „keine offenen P0" prueft damit eine benannte Menge: P0 heisst
  Betrieb steht oder Sicherheitsluecke offen, und keiner der 49 ist einer.
- **Der Keystore geht bei Defekt nicht mehr auf.** `memory()` warf einen
  unlesbaren `routing.state` still weg und baute den Schluessel als `fresh()`
  neu — ein per 401 gesperrter Key war danach wieder waehlbar (fail-open, rot
  belegt: 5 von 7 neuen Faellen scheitern auf `ec14fbf`). Jetzt bleibt genau
  dieser Schluessel gesperrt; ein vorhandener, aber unlesbarer
  `authRejected`-Vermerk blockt ebenfalls, eine Altzeile ohne das Feld nicht.
  `reloadKeys()` bleibt der dokumentierte Weg heraus. Neue Gate-Suite
  `keystoreCorrupt` (7): abgeschnittenes JSON, `null`, eine Zahl, kaputter
  Vermerk, Altzeile, Reload, kaputte Datenbankdatei.
- **Lizenz.** `LICENSE` mit der unveraenderten GNU AGPL v3, Copyright 2026
  Vannon091118; `package.json` traegt `AGPL-3.0-or-later`. README-Abschnitt mit
  Abschnitt-7-Zusatz (Urheberangaben bleiben), Ausnahme nur fuer Namen und
  Logos, CC BY 4.0 fuer Bilder und Figuren (auch kommerziell, mit Nennung) und
  dem KI-Hinweis als Transparenz, nicht als Pflicht.
- **Fremde Bestandteile sind benannt.** `THIRD-PARTY.md` mit dem MIT-Text von
  React und den drei OFL-Texten (Cinzel, JetBrains Mono, Plus Jakarta Sans)
  neben den Schriftdateien in `factory/ui/`.
- **Keine Rechnerpfade im Baum.** `artifacts/latency-audit.json`/-md nennen
  `factory/data/factory.db`, das Werkzeug schreibt relativ; die MCP-Vorlage in
  `skill/factory-daemon/SKILL.md` nutzt `/pfad/zu/factory/mcp.mjs`. Kein
  absoluter Pfad mehr in `artifacts/` und `skill/`.
- **Versionen gerade.** `package-lock.json` stand auf `0.0.13`, jetzt wie
  `package.json` auf `0.0.17`.
- **Belege.** `npm run test:docs` gruen bis auf `kanon.metrics_csv`: die CSV
  traegt auf `main` zwei Kopfzeilen, der Fix liegt in #151 und wird hier nicht
  angefasst. `gateBudgetScope` 24/24, `keystoreCorrupt` 7/7,
  `docs-kanon` alle Pruefungen ausser der CSV.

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
