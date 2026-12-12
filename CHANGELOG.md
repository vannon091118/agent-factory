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

## 0.0.17h — 2026-12-12 — Der Replan liest das Urteil, das Gate gibt den Plan frei

Zweig `fix/mission-replan`, gestapelt auf `fix/status-und-gate` (#159) von
`origin/main` @ `7f11947`.

Sieben Befunde in der Falsifizierung, alle am Code mit Zeile geprueft. Der
Kern: zwei Stellen lasen `verdict: block` — das Gate zaehlte es, der Replan
nicht. Jetzt liest der Replan dieselbe Sammlung wie das Gate.

- **Replan liest den Baum, nicht nur den Stufenjob.**
  `gate.blockingSweep(job)` sammelt blockierende Befunde aus dem Stufenjob UND
  aus den Kind-Contracts; `treeState` zaehlt ueber dieselbe Regel (`blockedBy`).
  Ein `evil-twin`-Kind mit `verdict: block` oeffnet jetzt eine Planrunde statt
  die Mission zu blocken. Ein ersetzter Zweig zaehlt nicht.
- **Plan erst nach gruenem Gate.** `planCandidate` prueft und schreibt nicht
  mehr vor `stageGate`; er faellt mit dem Stufenabschluss in dieselbe
  Transaktion. Vorher stand der Plan in `mission_steps`, waehrend die Mission
  `blocked` war.
- **Der Pruefer sieht seine Quelle.** `promptFor` traegt den maschinenlesbaren
  Plan als JSON (`renderPlanBlock`) aus dem Contract der Planstufe, mit Marker
  an jeder Feldkuerzung. Die widerspruechliche Zeile zu "fehlender Plan" ist
  auf einen Fall festgelegt: Befund, `pass_with_notes`, kein Block.
- **Rundenzaehlung.** `MAX_FALSIFICATION_ROUNDS = 2` heisst jetzt zwei Replans
  (`runde > max` blockt); gezaehlt wird je `missions.revision` ueber
  `json_extract`, nicht per `LIKE` auf `events.data`.
- **Tote Prompt-Stufe entfernt.** `push` ist `gate: true` ohne `instruction`;
  `promptFor` liefert fuer eine Gate-Stufe eine Wahrheit statt einer Anweisung.
  `loop-characterization` prueft die Eigenschaft, nicht die Prosa.
- **Fuenf Exporte ohne Leser entfernt:** `VOTE_OUTCOMES`, `BATTLE_SCHEMA`,
  `serializeBattle`, `RIGHT_STATUSES`, `optionalStartStages`. Das Battle
  erreicht die Oberflaeche ueber `getBattle`/`battleForMission` (Objekt, kein
  String) — der Weg ist belegt, es fehlt nur die Serialisierung ohne Leser.
- **Gilden-Panel ist fertig** (`9005f71`): Fokus, Rivale und Pin stehen in
  `factory/web/GuildPanel.jsx:32-64`, `store.setGuildPin` ruft
  `POST /api/guild/select` (`system.mjs:139-149`). Der Punkt wandert aus
  `todo.md` hierher.
- **`todo.md`-Kopf nachgerechnet:** 57 Punkte, 50 `beauftragt`, P0/P1/P2 0/15/42.
  Vier Anker nachgezogen (`DockComposer.jsx:183`, `ui/store.js:941`,
  `verify.mjs:301-331`, `llm/keys.mjs:12-13`, `test/loc-limit.mjs:34-37`).

Neuer Fall in `factory/test/mission.mjs`: Orchestrator -> Abteilungsmanager ->
`evil-twin` in der DB, dann `advanceMissions()`. Mission laeuft in den Replan,
kein `mission.blocked`, und `mission_steps` traegt danach den Plan der zweiten
Runde. 56/56 Missionspruefungen gruen.

## 0.0.17g — 2026-12-12 — Der Agent meldet nicht mehr "done", waehrend der Job blockiert

Zweig `fix/status-und-gate` von `origin/main` @ `7f11947`, Commit `47f9408`.

Vier Befunde, die zusammen ein Bild ergeben: der Status log, wenn die Arbeit
nicht fertig war, und die Delegation hatte keinen Pflichtlauf.

- **Kind-Fehler blockt den Agenten.** `recordTurnStatus` las nur
  `turn.contractError`. `turn.childFailure` (gesetzt in
  `decideManagerOutcome`, ausgewertet in `outcomeFor`) rutschte daran vorbei:
  Job `blocked`/96, Agent `done`. Jetzt zaehlt beides gleich; der Grund des
  Kindes steht am Agenten.
- **Zwei Delegationsfaelle nachgezogen.** Seit #157 endet ein gescheitertes Kind
  als `blocked`/96, nicht `invalid_contract`/95. `loop.failed_child_blocked`
  und `loop.no_silent_supersede_blocked` pruefen den neuen Ausgang, der
  Agentenfall zusaetzlich den Grund im Status.
- **`delegation` im Pflicht-Gate.** Gemessen: 90,7 s im Gate, Gesamtlauf 104,3 s
  von 240 s. `GATE_SUITE_LIMIT_MS` (60 s) ist eine Referenz, keine Sperre; die
  Suite traegt ihr eigenes Zeitlimit.
- **Hilfe zum fehlenden UI-Build geradegezogen.** `static.mjs` riet zu
  `npm run ui:build`; das Skript heisst `build:ui`.
- **`skills`-Sollwert war falsch gezaehlt.** 49 Pruefungen, 50 `^PASS `-Zeilen,
  weil `verify.mjs` die Fusszeile mitzaehlt (`contextGamma` 29+1,
  `skillQuality` 21+1). Sollwert 50, Ursache im Kommentar.
- **`todo.md`-Kopf nachgerechnet.** 58 Punkte, 51 `beauftragt`, P0/P1/P2
  0/15/43.

Nachweis: `npm test` PASS=1083 FAIL=0 not_run=0, `GATE pass`, Exit 0;
`npm run test:docs` Exit 0.

## 0.0.17f — 2026-12-12 — Die Mission zieht keine Arbeit nach, die es noch nicht gibt

Zweig `feat/dice-mission` von `origin/main` @ `516a8fc`, Commit `ef9b68e`.
Echter Lauf ohne Stub: `mission-mxkahx2u-65fedc` blieb in `plan-review` stehen,
weil der Planungsmanager Implementierungsschritte und Pruefer fuer einen leeren
Workspace nachzog (`job-mxkabppx-1d5ecf`, Exit 96).

- **Die Stufe schneidet die Rollen.** `dispatch.mjs` liest `STAGE_ROLES` der
  Missionsstufe; ein Manager ist nur zulaessig, wenn sein Baum eine Rolle
dieser Stufe erreicht (`canReachWorker`). Faelle in `hierarchy`.
- **Die letzte Route wartet.** Ein 429 auf der einzigen Route beendete den Job
  mit Exit 3 (`cap:4, freiIn:49676`); `keyWaitAttempts` laesst dort das volle
  Wartebudget zu. Fall in `rpm-wave`.
- **Fehlender UI-Build ist 503, keine leere Seite.** `missingEntryAssets`
  prueft die Einstiegsdateien vor dem Senden; Fall in `responsive-ui`.
- **Kindfehler ist kein ungueltiger Vertrag.** `outcomeFor` trennt Kindfehler
  (Exit 96, `blocked`) von Contract-Fehler (Exit 95); Faelle in
  `contract-gate`.
- **Belege:** `artifacts/dice-mission/` mit Spiel, Screenshots in Chromium bei
  1440 und 390 px und `dice-mission.zip` (25 KB). Offen bleibt die Missionskette
  selbst; zwei Punkte in `todo.md` unter 2026-12-12.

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
