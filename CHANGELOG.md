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

## 0.0.17j — 2026-12-12 — Zwei Waechter, die existierten und nicht griffen

**Zweig `fix/waechter-ratchet-und-hook`**, von `origin/main` @ `dae5a0d` (#162),
Commit `ccc462d`. Kein Feature, keine Umstrukturierung, keine neue Abhaengigkeit.

- **Der Zeilen-Ratchet zieht nach.** `factory/test/loc-limit.mjs` pruefte nur
  `lines > baseline`. Eine gelistete Datei durfte damit zurueck auf ihre alte
  Groesse wachsen, und niemand sah es: elf Eintraege standen ueber dem echten
  Wert, der Lauf war trotzdem gruen. Neu ist `loc.baseline_ratchet`: eine
  gelistete Datei, die **kleiner** ist als ihre Baseline, ist rot und nennt den
  Befehl zum Nachziehen.
- **Der Rueckfall faellt auf.** `loc.ratchet_selftest` faehrt dieselbe
  Regelfunktion mit erfundenen Zahlen: gleiche Zahl gruen, Baseline um eins zu
  hoch rot, um eins zu niedrig rot, Datei ueber der Grenze ohne Eintrag rot.
  Vier Faelle in einer PASS-Zeile; Sollwert `locLimit` 4 -> 6. Am echten Bestand
  geprueft: ein Eintrag um eins erhoeht ist rot, zurueck ist gruen.
- **Die Liste schrumpft nur.** `--write` verweigert einen Zuwachs; ein neuer
  Eintrag waere ein nachgetragener Monolith. Bestand 22 -> 18, alle 18 auf dem
  gemessenen Stand. Davon sind drei Fassaden aus dem Schnitt vom 12.12.2026:
  `factory/lib/session-repo.mjs` (623 -> 39, Koerper in `lib/session/*`),
  `factory/lib/progression.mjs` (510 -> 16, `lib/progression/*`) und
  `factory/lib/db/migrate.mjs` (436 -> 43, `lib/db/migrations/*`). Kein
  geloeschter Code, keine stille Zahlenkorrektur. Die uebrigen acht Eintraege
  waren nur zu hoch gezaehlt und sind nachgezogen.
- **Das Pflichtgate installiert sich selbst.** Der Installer hing an
  `postinstall`; vorgesehen war `prepare`. Beides laeuft bei `npm ci`, aber nur
  `prepare` deckt auch `npm install` ohne Argumente. `install-hooks.mjs` ist
  jetzt robust: kein Git-Binary, kein `.git`, fremder `core.hooksPath` — je eine
  Zeile Grund und Exit 0, `npm ci` bricht nicht ab. Ein fremder Wert wird
  benannt, nicht ueberschrieben; `--global` wird nie angefasst.
- **`todo.md` bleibt unveraendert.** Kein offener Punkt beschreibt diesen
  Defekt; der naechste dort (`Zeilengrenze hat einen blinden Fleck`) meint den
  Scanumfang (`server/**`, `mcp.mjs`), nicht den Ratchet, und ist nicht erledigt.
- **Belege.** `npm ci` Exit 0, Hook danach aktiv (`core.hooksPath = .githooks`),
  `npm run test:docs` Exit 0, `npm test` mit `GATE pass` und `not_run=0`,
  `loc-limit` 6 Pruefungen ohne Fehler, `registry:record` nativeSum 2725.

## 0.0.17i — 2026-12-12 — Sieben Fehlerklassen ausserhalb der Missionskette

**Zweig `fix/fehlerklassen-flaeche`**, gestapelt auf `fix/mission-replan` (#160,
`643fa18`); Basis `main` @ `7f11947`. Kein Force, kein Merge, keine neue
Abhaengigkeit. Jeder Fund wurde vor der Reparatur am Code nachgestellt; was
sich nicht reproduzieren liess, ist im PR als widerlegt benannt.

- **Der Vorlauf ist eine bekannte Stufe, keine Pflichtstufe.**
  `stageDefinition` ist die eine Antwort auf "kennt die Runtime diese Stufe":
  die sieben Pflichtstufen behalten ihre Indizes, `team-meeting` meldet
  `prelude: true` und `index: -1`. Vorher schrieb `startMission({ battle: true })`
  die Stufe, `MISSION_STAGES` kannte die ID nicht, und `resumeMission`,
  `enqueueStage` sowie der Replan-Pfad warfen "Stufe unbekannt" — 400 fuer einen
  Zustand, den die Runtime selbst erzeugt.
- **Erst pruefen, dann schreiben.** `assertStageOrderable` prueft Session und
  Stufe vor dem ersten Schreibvorgang; der Scope-PATCH ruft dieselbe Pruefung.
  Vorher stand nach einem 400 eine erhoehte Revision, ein neuer Preflight und
  ein Stufenbericht in der Datenbank.
- **Eine Regel "Warnung".** `pass_with_notes` und `complete_with_warnings` sind
  ab `harden` dieselbe Aussage; Zaehler und Gate lesen dieselbe Funktion. Der
  Test `stage.harden_without_findings_passes` hielt die Luecke als Erwartung
  fest und ist durch `stage.harden_notes_without_findings_rejected` ersetzt.
- **Erfolg ist Exit UND Urteil.** `jobSucceeded` in `job-ledger.mjs` ist
  die eine Regel und wird von Forum, Ledger, Risiko und Rollenmodus benutzt.
  Ein `verdict: block` bei Exit 0 verdient keinen Erfolgs-XP, keinen
  `erledigt`-Post, keine `completed`-Zaehlung und keine Rollen-Verstaerkung.
- **Die Gate-Marke entscheidet.** `advance.mjs` liest `stage.gate`, nicht den
  Namen `push`.
- **Tote Regel und tote Exporte entfernt.** `managerWithoutChild` in
  `queue-guard.mjs` hatte keinen Aufrufer; die Regel steht im Gate. Neun Exporte
  ohne Leser sind weg (`inputKind`, `resetForumHandlerFlag`, `POST_KINDS`,
  `personasForRole`, `unbindPersonaAgent`, `CATALOG_SCHEMA`, `validateProtocol`,
  `hasAnyChild`, `compressionHasSubstance`). Die Katalog-Bearbeitung bleibt als
  offene Faehigkeit in `todo.md` stehen.
- **Anker sind Belege.** Dreizehn falsche Anker in `docs/ARCHITEKTUR.md` (neun
  in der Routen-Tabelle, vier im Rest) und 27 in den sieben Stufen-Contracts
  nachgezogen (Stufen-Definition, `stageGate`, `startMission`, `evidenceProblem`,
  README-/todo-Verweis); vier Pfadangaben in `todo.md` tragen jetzt den Ordner.
  `factory/test/docs-kanon.mjs` prueft jeden Anker auf existierende Datei und
  Zeile (97 Anker in `kanon.anker`). Changelog und Archiv sind ausgenommen: sie
  beschreiben einen Stand von damals, ihre Zeilenzahlen sind nicht mehr pruefbar.
- **todo.md:** die getippte Zahl im Prosasatz ist weg (jetzt "jeden Punkt"),
  Zaehlung 58 offene Punkte (`P2` 43).
- **Belege.** `contract-gate` 58/58, `mission` 63/63, `npm run test:docs` Exit 0,
  `kanon.anker` gruen, `docs.sizes` nachgezogen (`ledger.mjs` 261,
  `queue-guard.mjs` 99, `turn/finish.mjs` 234).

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
