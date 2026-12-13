# ROADMAP

Das Zielbild und der Weg dorthin. Keine Aufgabenliste — die steht in
[`todo.md`](../todo.md). Keine Historie — die steht im
[`CHANGELOG.md`](../CHANGELOG.md). Diese Datei beantwortet drei Fragen: Wohin
geht es, in welchen Etappen, und was ist ausdrücklich nicht Teil davon.

Grafische Kurzfassung: [`docs/story/roadmap.svg`](story/roadmap.svg)

## Zielbild

FACTORY ist eine lokale Laufzeit, in der Agentenarbeit **nachweisbar** wird:
Ein Auftrag wird angenommen, zerlegt, delegiert, ausgeführt, geprüft und gegen
eine Abnahmebedingung entschieden. Der Betreiber gibt Ziel, Scope und Abnahme
vor; die Runtime hält Zustände, Rechte, Contracts, Evidenz und Kosten fest.

Das Zielbild ist erreicht, wenn:

- kein Abschluss ohne Contract, Evidenz und offene Kindjobs gültig ist,
- jede Änderung über einen nachvollziehbaren, wiederholbaren Pfad läuft,
- Routing und Gewichte aus tatsächlichen Job-Ergebnissen abgeleitet sind,
- ein Ausfall (Provider, Key, Prozess, Absturz) den Lauf dokumentiert und
  fortsetzbar macht, statt ihn zu verschweigen,
- die Dokumentation den Baum beschreibt, statt ihn zu besingen,
- und ein neuer Betreiber in wenigen Minuten einen laufenden Leitstand hat,
  ohne ein Handbuch zu studieren.

## Etappen

Die Reihenfolge ist Abhängigkeit, nicht Geschmack. Eine Etappe ist fertig, wenn
ihre Abnahme läuft — nicht, wenn der Text geschrieben ist.

**11.12.2026 — Orchestrator-Fassade.** `factory/lib/orchestrator.mjs` ist eine
Fassade mit 34 Exporten; der Kern liegt in `factory/lib/orchestrator/*` (keine
Datei über 300 Zeilen, keine Funktion über 60). `orchestratorModule` hält das
im Gate.

| Etappe | Inhalt | Abnahme |
|---|---|---|
| **E0 · Doku-Kanon** *(erledigt 10.12.2026)* | README als Einstieg, Systembeschreibung, Roadmap, Todo/Changelog getrennt, Architektur zuletzt | `npm run test:docs` grün; `todo.md` ohne Haken; Changelog ≤ 300 Zeilen |
| **E1 · Tiefen-Gate grün** | `prompt.baseline_sha256` nachziehen; Umgebungsfälle als `SKIP` statt `FAIL` melden; Provider-, `gh`- und Chromium-Lauf nachholen; Registry-Floor = Ist | `npm run test:deep` Exit 0; Floor = Ist |
| **E2 · Crash- und Parallelfestigkeit** | atomares Journal, Lock und Ist-Hash beim Rollback, Zwei-Prozess-Test | reproduzierbarer Kill-/Parallelfall ohne Restzustand |
| **E3 · Pools und Vektoren** | benannte Pools mit eigenem Gewicht je `(Pool, Modell)`, Embedding-Pipeline, Vektorsuche, Rerank | deterministischer Zwei-Pool-Test; Suche mit belegtem Recall |
| **E4 · Kalibrierung** | Gewichte und Reasoning-Stufen gegen echte Provider-Läufe kalibrieren | Messung mit Stichprobe und ausgewiesenem Konfidenzintervall |
| **E5 · Arbeitsstände** | persistente Projektion für Arbeitsstände, adaptive Kompression | Wiederherstellungsprobe nach Neustart |

E1 ist der aktuelle Anker, weil ein rotes Tiefen-Gate jede weitere Etappe zu
einer Behauptung macht. Docker ist eine optionale Betriebsart: kein Gate und
keine Etappen-Abnahme verlangt einen Containerlauf.

### Ist-Stand am 11.12.2026

Gemessen, nicht behauptet:

- `npm test` — Exit 0, `pass=1132 fail=0 skip=0 not_run=0`, `run=complete`,
  `GATE pass` (Stand 2026-12-13, Commit `b438675`). Der Messstand (Quelle,
  Wandzeit, native Summe) steht im Messblock und in der CSV, nicht hier.
- `npm run test:docs` — Exit 0 (176 Module, 26 UI-Module, 8 Einstiege, 59
  Anker, Doku-Kanon grün). E0 ist damit abgenommen.
- `npm run test:deep` — Exit 1, **unvollständig**: 2396 PASS, 0 FAIL, `not_run`
  0, aber `skip=4` und damit `run=incomplete`. Die vier Skips
  sind Umgebung: `responsive`, `releaseLock`, `poolUi` und `releaseApi`
  brauchen ein Chromium-Binary, das hier fehlt. Ein Skip ist kein grüner Haken,
  deshalb wird `metrics.json` nicht aus diesem Lauf adoptiert. Der Wächter
  (`factory/test/lib/daemon-identity.mjs`) prüft Port und PID vor dem Lauf;
  Reproduktion und Beleg stehen im Changelog `0.0.13j`.
- Etappen E2 bis E5 sind unverändert offen. Keine von ihnen ist mit diesem
  Stand begonnen.

## Scope

### Drin

- Lokaler Einzelplatzbetrieb mit SQLite und Loopback-Bindung.
- Hierarchische Delegation mit persistierten Jobs, Contracts und Evidenz.
- Adaptives Routing über mehrere Provider und getrennte Key-Pools.
- Nachvollziehbare Struktur: Architektur-Anker, Zahlen-CSV, lokales Gate.
- Docker als optionale Betriebsart; Containerfälle laufen nur auf ausdrückliche
  Anforderung und sind kein Abnahmekriterium.
- Eine Dokumentation, die den Ist-Zustand beschreibt und offene Arbeit ehrlich
  als offen führt.

### Draußen

Diese Punkte sind bewusst nicht Teil der Roadmap. Sie kommen nicht „später
automatisch“, sondern nur mit einem eigenen Auftrag und eigener Abnahme:

- **SaaS und Mehrbenutzerbetrieb.** Die Runtime ist Einzelplatz; ein geteilter
  Dienst braucht ein anderes Datenmodell, Auth und Betriebsmodell.
- **Keine GitHub Actions und keine externe CI.** Auf dem Konto laufen keine Workflows.
  Der lokale Lauf ist der Beleg; ein grüner Haken auf fremden Servern wäre ein
  weiterer Status, kein Beweis.
- **Modelltraining.** FACTORY routet und bewertet; es trainiert keine Modelle.
- **Öffentliches Hosting.** Exponierte Bindings sind ein Betriebsfall mit
  eigener Härtung, kein Standardzustand.
- **Token-Streaming in die Oberfläche.** Der Jobfortschritt ist über Events und
  Trace sichtbar; das reicht für die Arbeit.
- **Universelle Shell für Modelljobs.** Rechte werden über Rollen und
  Capabilities vergeben, nicht über gut formulierte Prompts.
- **Automatische inhaltliche Wahrheitsprüfung.** Ein Contract prüft Struktur
  und Pflichtfelder, nicht die Wahrheit jeder Aussage.

## Versionshistorie

Versionen sind Anker für abgeschlossene Pakete, keine Commit-Zähler. Die
Detail-Einträge stehen im [`CHANGELOG.md`](../CHANGELOG.md).

| Version | Etappe | Kurzfassung |
|---|---|---|
| `0.0.1` | Start | Prerelease vor der Serie, kein Gate |
| `0.0.2` | Sessions | Archiv, Restore, Delete, Purge, Chatverlauf |
| `0.0.3` | Freigaben | Terminal nur nach Grant, Contract-Anträge, Publish-Block |
| `0.0.4` | Reasoning | Ledger, Stufe je Job, Overthinking-Strafe |
| `0.0.5` | Key-Pool | mehrere Keys je Provider, Löschen, Overlay-Sperre |
| `0.0.6` | Skills | Spezialisierungs-Kataloge, Telemetrie, Sanitizer |
| `0.0.7` | Gilde | Modell-Identitäten, Team-Slots, XP, `/api/guild` |
| `0.0.8` | Server | Routen modularisiert, kein Monolith |
| `0.0.9` | Gate | Doku-Anker, Modulzahlen, Messblock |
| `0.0.10` | Doku-Kanon | README-Einstieg, Systembeschreibung, Changelog, Roadmap, CSV, lokales Gate |
| `0.0.10b` | Doku | Tiefen-Gate erklärt, Docker als optionale Abnahme |
| `0.0.10c` | Assets | 30 Porträts, Freisteller und Raumbühne im Leitstand |
| `0.0.10d` | Doku | Kapitel-Banner illustriert, Banner-Check prüft Format und Maße |
| `0.0.10e` | Doku | Kapitel-Banner zeigen die Besetzung statt des Roboters |
| `0.0.10f` | Aufraeumen | Toter Ton, Zustandstafeln und doppelte Review-Belege entfernt (9,57 MB) |
| `0.0.17` | Neustart ohne Verlust | `factory/lib/orchestrator/restart.mjs` setzt `running` (Setup/Exchange), `waiting` ohne Kind und laufende Missionen fort: derselbe Job mit gleichen Rechten, Workspace und Contract, hoechstens drei Versuche im Ledger `recoveries`, danach `blocked` mit Grund; fail-closed fuer unlesbare Zustaende; Sperre `restart.resume.lock` in `meta`. `GET /api/jobs/:id/last-run`, MCP `factory_last_run` und der Startkontext lesen denselben Bericht des vorigen Laufs |
| `0.0.10g` | Aufraeumen | Review-Belege als Paletten-PNG, getrackter Baum unter 25 MB |
| `0.0.10h` | Doku | Architektur-Anker fuer `verifyBundle` nach der Patcher-Haertung |
| `0.0.10i` | Gate | Beweiskette gegen Baseline, Registry entdoppelt, Floor 1906/87 |
| `0.0.10j` | Härtung | Adaptive Gilde, Relation Combo, Token-Gate, UI-Handwahl |
| `0.0.10k` | Aufraeumen | Tote Testdatei, zweite Werkbank-Wahrheit und Patch-Skripte entfernt |
| `0.0.10l` | UI-Overhaul | Legacy-Leitstand entfernt, Registry-Shell, PNG-Bühne, Bühnenschnitte der Räume |
| `0.0.10m` | Bühne zuerst | Fokus-Modus, Arena mit festem Schnittverhältnis, Plaketten-Bugfix, lesbarer Bühnen-Text |
| `0.0.10n` | Gilde und Effekte | Gilden-Halle mit Schattenrissen und Posewechsel, Skill-Effekte Stufe 1/2 und Fusion, Kontext-Dim, Stufenübergang repariert |
| `0.0.10o` | Werkzeug-Vorfilter | Rohe Kommandos werden runtime-seitig in Aufträge übersetzt; Analyse läuft als Job, Git-Eingriffe als Mission, Chat fragt nie nach Job oder Kommando |
| `0.0.10p` | Key-Wahrheit und Vision | Key-Pool vereinigt alle Schichten, RPM aus Capability, Endpoint/erwartetes Limit live; Art-Director fest auf ein Vision-Modell aus dem Pool |
| `0.0.11` | GitHub, Legacy und Kontext | gh-Import, Branch-/Diff-Übersicht, PR-Erzeugung, optionale Git-QA mit Trust-Gate, Modellprüfung vor Stufe 3 und vier Git-QA-Agenten; fünf Legacy-Agenten mit stabiler Identität; Warmstart-Ranking und dreistufige Kontextkompression mit Session-Bericht |
| `0.0.17p` | Katalog-Bearbeitung hat Routen | `POST/PATCH /api/catalogs/:id/questions` (add/edit), `POST .../status` (rejected), `POST /api/catalogs/:id/propose` haengt `proposeMissingQuestions` ein und speichert die Thinker-Antwort; `serializeCatalog` schreibt die Store-Zeile. Fu"nf `narrate*` (`shared/domain.mjs`) und drei Markup-Renderer (`ui/progression.js`) sind entfernt (null Aufrufer). todo-Punkt Katalog-Bearbeitung ohne API geschlossen |
| `0.0.17o` | Pflichtfaelle statt Sollzahlen | `testrun_native_expected` fiel weg; `factory/test/checks.mjs` nennt je Teil die Pflichtnamen aus einem echten Lauf, ein fehlender Name ist rot. Standardlinie gemessen 29,7 s gruen auf freier Maschine (PASS=441, FAIL=0), nach dem Merge von `main` 54,4 s mit 512 Pruefungen; vorher 678,9 s rot. Der Messblock in `runner-messung.md` ist die einzige Stelle mit aktuellen Zahlen; `npm run docs:metrics` prueft ihn gegen die versionierte Quelle. PR #169 |
| `0.0.17n` | Missionslauf 16 belegt | Drei Protokolle aus der Lauf-DB liegen unter `artifacts/dice-mission/` (Laeufe 12, 13, 16; je sieben Stufen, Jobs, Trace, keine Pfade und keine Schluessel) und sind im README dort gefuehrt. Der Code des Zweigs `feat/dice-mission` ist verworfen, nicht gemergt: `0.0.17h` haelt den Plan bis zum gruenen Gate aus `mission_steps` und gibt ihn dem Pruefer im Prompt, `0.0.17i` haelt `jobSucceeded` und `assertStageOrderable` als je eine Regel. Damit ist Lauf 16 der erste belegte Missionslauf in Stufe 2. Pull Request #168 |
| `0.0.17m` | Fremde Repos: ein Auftrag, ein Zweig, ein Ziel | PR #166. Port von `feat/fremde-repos-klon` (`9c3c878`, Commit `b438675`): Klon unter `<DATA_DIR>/github/repos/<owner__repo>` steht auf `Factory-Branch`, Push-Ziel sichtbar in `meta` (`push_target_main` ohne ausdrueckliche Vorgabe), Basis je Phase mit `ziel_weg`/`funktion_umbenannt`/`ziel_erledigt`, Schreib-Guard nur im Fabrik-Arbeitsbaum (`write_denials`), Loeschen mit `confirm=1` und Dialog. `npm test` GATE pass, 1132/1132, `not_run` 0 |
| `0.0.17l` | Private Daten raus aus dem getrackten Baum | Private Adressen durch die no-reply-Form ersetzt: Rollenprompt `main.txt`, `identityEmail` in `release.mjs` plus Build `ui-dist/l4-app.js`, neun Logs (PASS-Zeile bleibt), `MILESTONES.md`, Governance-Audit, Archiv; `.mailmap` auf die no-reply-Adresse reduziert. Windows-Benutzerpfad in `artifacts/ui-bedienfehler/README.md` als `C:\Users\<benutzer>`. `release.identity` erwartet die neue Form exakt, `prompt:baseline` neu gerechnet. Keine Historie umgeschrieben (20 von 669 Commits nennen das Postfach) |
| `0.0.17k` | Terminalkind ohne HOME und ohne Credentials | `safeEnv` erbt `HOME`/`USERPROFILE` nicht mehr; jeder Terminalaufruf bekommt ein leeres Verzeichnis (`createIsolatedHome`), das nach dem Lauf geloescht wird. `GIT_CONFIG_GLOBAL` und `GIT_CONFIG_SYSTEM` zeigen auf `/dev/null` (`NUL` unter Windows), `GIT_CONFIG_NOSYSTEM=1`; `GIT_ASKPASS`, `SSH_AUTH_SOCK` und `GIT_SSH_COMMAND` werden nicht durchgereicht. `-lc` ist `-c`, weil PATH in `env` steht und eine Login-Shell nur `/etc/profile` und `~/.profile` nachlaedt. Der Textfilter `gitPublishVerb` bleibt unveraendert. `safeEnv` 11 -> 16: leeres HOME je Aufruf, leere Git-Globalkonfiguration, Push gegen ein 401-Ziel endet an Credentials, Alltagsbefehl unveraendert gruen; `registry:record` nativeSum 2730 |
| `0.0.17j` | Zwei Waechter greifen wieder | `loc-limit.mjs` ist ein Ratchet in beide Richtungen: eine gelistete Datei unter ihrer Baseline ist rot und verlangt `--write`, der Selbsttest faehrt die Regel mit +1/-1 im Speicher, `--write` verweigert einen Zuwachs (Eintraege 22 -> 18, alle auf gemessenem Stand). `prepare` statt `postinstall` schaltet `core.hooksPath` bei `npm ci` und `npm install` ein; ohne Git-Binary, ohne `.git` oder bei fremdem `core.hooksPath` endet der Schritt mit Exit 0 und einer Zeile Grund, eine fremde Wahl wird benannt statt ueberschrieben |
| `0.0.17i` | Fehlerklassen ausserhalb der Mission | `stageDefinition` kennt den Vorlauf als bekannte Stufe (`prelude`, Index -1) ohne die sieben Pflichtindizes zu verschieben; Scope-PATCH prueft vor dem ersten Schreibvorgang; eine Warnungsregel fuer Zaehler und Gate; `jobSucceeded` als eine Erfolgsregel fuer Forum, Ledger, Risiko und Rollenmodus; `stage.gate` statt Name `push`; neun Exporte ohne Leser entfernt; Doku-Anker maschinell geprueft (97) |
| `0.0.17h` | Replan liest das Urteil | `blockingSweep` sammelt blockierende Befunde aus Stufenjob und Kind-Contracts, das Gate zaehlt dieselbe Regel; Plan faellt erst nach gruenem Gate in `mission_steps`; der Pruefer bekommt den maschinenlesbaren Plan als JSON im Prompt, fehlender Plan ist Befund statt Block; Rundenzaehlung zwei Replans je Revision; `push` ist Gate-Stufe ohne Prompt; fuenf Exporte ohne Leser entfernt; todo.md 57 Punkte |
| `0.0.17g` | Status und Gate | Kind-Fehler blockt den Agenten (Grund am Agenten, Board-State nicht mehr `done`), zwei Delegationsfaelle auf `blocked`/96 nachgezogen, `delegation` im Pflicht-Gate (gemessen 90,7 s bei 104,3 s von 240 s), 503-Hilfe nennt `build:ui`, `skills`-Sollwert 50 (49 Pruefungen plus Fusszeile) |
| `0.0.17f` | Missionsstufe schneidet Rollen | Rollen je Missionsstufe im Dispatch erzwungen, 429 auf der letzten Route wartet, fehlender UI-Build liefert 503 statt leerer Seite, Kindfehler ist Exit 96 statt 95; Spiel und Screenshots aus echtem Daemon-Lauf |
| `0.0.17e` | Fünf Bedienfehler im Klick | Klick trifft die zentrierte Figur (`translate` statt `transform`, Zeigerfang), Auswahl schliesst nur von aussen, zuletzt gewaehlter Elternpfad ueberlebt den Neustart, Missionsberichte in zwei Saetzen, Chat und Dock haengen am Kapitel-`key` |
| `0.0.17d` | Jeder Klick sagt, was er tut | Daemon lieferte `/ui/ereignis-sprache.mjs` nicht aus: Boot brach mit 404 ab, Shell leer. Route plus `daemon.rendert` (1440/390 px bis zum Inhalt). Entwicklerenglisch raus, Rollenschluessel zeigen die Gattung, Klone tragen ihren Sitz, Nullzeilen werden ein Satz, Telefon behaelt die Buehnenfassung. „Basis: unbekannt“ war nie erreichbar und heisst jetzt „ohne Angabe“. 40/40 Klickfaelle |
| `0.0.17c` | Gate, Zahlen und Lizenzen geradegezogen | Changelog 412 -> 247 Zeilen, keine doppelte Version; jede Suite einem Bereich zugeordnet oder in `FULL_RUN_ONLY` markiert (`gateBudgetScope` 24); `todo.md` zaehlt 49 Punkte mit Pflichtprioritaet (P0 0, P1 13, P2 36); Keystore fail-closed mit Gate-Suite `keystoreCorrupt`; AGPL-3.0-or-later mit `THIRD-PARTY.md` und CC BY 4.0 fuer Bilder; keine Rechnerpfade in `artifacts/` und `skill/`; `package-lock.json` auf `0.0.17` |
| `0.0.17b` | Druck verschiebt nicht mehr | `button:active` senkt mit `translate: 0 1px` statt `transform`; damit behalten selbst zentrierte Knoepfe (Figur der Buehne, `translate(-50%,-50%)`) beim Druecken ihre Lage. Der Knoten der Buehne faengt den Zeiger (`setPointerCapture`), damit der Klick auch bei wandernder Figur am angeklickten Knoten bleibt. Erster Klick oeffnet die Akte.
| `0.0.17` | Drei Gate-Befunde, drei Ursachen | `dispatch.stage_waits_after_child_end` wartet auf `job.end` und `manager.wake_deferred` statt 5 s; `.gitattributes` haelt `factory/ui-dist/**` mit `-text` byte-gleich zum LF-Build; die Docker-Diagnose in `docs/audits/integration/phase-1.md` nennt den echten Status „nie gruen belegt“ statt „klickt ins Leere“ |
| `0.0.16` | Zeilengrenze als Gate | `factory/test/loc-limit.mjs` zaehlt 400 Zeilen je Datei in `factory/lib/**`, `factory/ui/**` und `factory/web/**`; `loc-baseline.json` friert den Bestand (22 Dateien) ein und verbietet jedes Wachstum, neue Monster sind rot. Datenfluss nach Verantwortung geteilt: `llm.mjs` 606 -> 388, `providers.mjs` 438 -> 37, `context-compression.mjs` 565 -> 155, `atomizer.mjs` 432 -> 25, jeweils als Fassade ueber neue Untermodule mit unveraenderter Exportliste |
| `0.0.16b` | Farbvarianten als Token-Satz | Fuenf Richtungen (`warm`, `tinte`, `kante`, `flach`, `signal`) ueber `?variante=`, Flaechen und Kanten als Tokens, Kontrast je Variante gerechnet (35 Paare, alle ab 4.5:1), Beleg in `artifacts/farbvarianten/`; Standard bleibt `warm` bis zur Abnahme |
| `0.0.15` | Browserstand im Baum, Live-Lauf in der Registry | `factory/test/browser-pin.json` (Playwright 1.64.1, Chromium 1248, 156.0.8078.4) wird von `npm run browser:pin` aus der Installation geschrieben; die Gate-Suite `browserPin` vergleicht Datei, Revision und gestarteten Browser und macht jede Abweichung zu einem benannten FAIL. `e2eLive` steht als Tiefen-Suite in der Registry (10 Pruefungen); ohne Key meldet sie `NOT_RUN` mit Grund und der Lauf ist `incomplete`. Die drei stummen Catches in `ui/store.js`, `ui/events-client.js` und `orchestrator/pool.mjs` loggen jetzt, `catchLogs` prueft je Stelle den Fehlerpfad. Kein Kit, keine neue Abhaengigkeit |
| `0.0.14` | Delegation wartet auf ein Ergebnis | `board.checked` zaehlt nur noch Status aus derselben Mission (`exchange.mjs` `boardStatusesOf`), nicht die Bootstrap-Zeilen der Legacy-/Git-QA-Agenten; ein Kind ohne Contract weckt den Manager nicht mehr in eine leere Runde (`manager.wake_deferred`, Heartbeat holt nach). `gapsOrchestrator` gruen, Gate und Tiefenlauf im Messblock |
| `0.0.13z` | Doku am gemergten Kopf | `docs/SYSTEMBESCHREIBUNG.md` nennt `runGuildOutjob` ohne Aufrufer und den Live-Pfad `scheduleSkillOutjob`; `docs/ARCHITEKTUR.md` nennt die zwei Entscheidungsstellen von `decideStep` (`turn/finish.mjs`, `manager/wake.mjs`) und datiert den Benchmark-Beleg vom 08.12.2026 als älter denn den Orchestrator-Schnitt; `loop-decide.mjs` nennt die gelesenen Dateien; `todo.md` führt `main` @ `c9d8756`, `0.0.13y` und den roten Tiefenlauf (`dispatch.stage_waits`) |
| `0.0.13y` | Werkzeuge sind keine Zutat | `llm/tool-guard.mjs` prueft vor dem ersten Request: Werkzeugbedarf ohne faehige Route endet benannt (`tools_unsupported`, 94) mit `routing.tools_required`; gemischte Routen werden mit `routing.tools_filtered` gefiltert. Gate-Suite `gapsOrchestrator` (14): Werkzeuge der Stufe 1, `complete` ohne Kind, Kind-Anlage, Wartezustand, Ablehnungen, Setup-Abbruch, Werkzeugbedarf. Probe auf `factory/lib/orchestrator/**`: 13 Mutanten, 0 ueberlebt; Tiefe 3 -> 6, Abdeckung 45 s statt 20 s |
| `0.0.13x` | CVaR-Schwelle 37 | `CVAR_MIN_SAMPLES = 37` nach Eigentuemer-Entscheid; Beleg ist der Lauf vom 11.12.2026 (`docs/audits/analytics/cvar-stichprobe.md`, stabil ab n = 37). `analytics-risk` prueft n=36 gegen n=37 und `stableFrom` gegen die Audit-Datei; die 40-Zeilen-Fixture liegt in `factory/lib/analytics/cvar-sample.mjs`. Eine 32 aus einem Fremdlauf ohne Beleg ist verworfen |
| `0.0.13w` | Prompt ohne Checkout-Abhaengigkeit | `skillFile()` in `factory/lib/roles.mjs` reichte den Skilltext roh weiter; CRLF aus einem Windows-Checkout (`core.autocrlf=true`) machte 35 von 40 Rollen 92-163 Byte zu lang, `prompt.baseline_sha256` war rot ohne Textaenderung. `normalizeEol()` an der einen Lesestelle, Sollwert unveraendert; neue Pruefungen `prompt.no_crlf_in_prompt` und `prompt.normalize_eol` (12 -> 14). Gate gruen |
| `0.0.13t` | Chromium und echter Live-E2E | Chromium im Testbaum (`test:ui:install`, `test:ui:libs`), vier Skips geschlossen; `skipVerdict` macht einen fehlenden Browser rot statt still. `test:e2e:live` fährt einen echten Job gegen NVIDIA `nemotron-3.5-lightning-30b-a3b` (23.933 ms, 6.880 Tokens, Beleg unter `docs/evidence/e2e-live/`); Agnes-Secret antwortet mit HTTP 401 und bleibt offen |

| `0.0.13v` | Daemon lauscht vor dem Warmlauf, Schreiben im Auftrag | Bindungspruefung vor `init()`, Listener sofort mit 503 `{state:"booting"}` bis `ready` (Port offen nach 2,4 s, Health 200 nach 6,3 s); `inferWriteTargets` erkennt Schreibziele ohne Verzeichnis, das Missionsrecht fuer den gedeckten Pfad gilt als `edit`-Freigabe, absolute Pfade werden auf den Workspace bezogen; ein blockierter Schreibaufruf schlaegt `complete` ab (`orchestrator/turn/exchange.mjs`, `prompt.mjs`). Merge von `main` (`40090ae`, #126/#127) ohne Rebase: `orchestrator.mjs` bleibt die 40-Zeilen-Fassade, Registry 40/86/2524 unangetastet |
| `0.0.13u` | Stufe 1 ohne Rollenfehler | `board.checked` akzeptiert die direkten Kind-Rollen der eigenen Rolle (`HIERARCHY`), nicht nur Rollen mit Status oder Kind-Job; ein erlaubter Name galt vorher als erfunden und blockierte die Mission im Plan nach drei Versuchen ohne Werkzeugaufruf. Beleg: eigener Daemon 7903/7904, echtes Modell, Auftrag mit Schreibrecht; Stufe 1 traegt elf Werkzeuge inklusive `dispatch_job`; `partial` (exit 96) ist die Aussage des Modells im Contract, kein fehlendes Werkzeug (`0.0.13y`) |
| `0.0.13t` | Rechte als Grenze | Der Guard `rechte-preflight` misst jedes Werkzeug an `mission_rights`: erlaubt, gesperrt, offen, widerrufen sind Deny mit Grund; `write`, `test` und `artifact` brauchen einen Pfad im erlaubten Bereich. Rangfolge und Pfadpruefung stehen einmal in `lib/mission/tool-rights.mjs`, `revoked` schlaegt `granted`, `applyPreflight` nimmt einen Widerruf nicht zurueck. Altbestand ohne Rechteblock bleibt erlaubt und heisst im Trace `hook.rights_absent`; ein Job mit Mission-ID ohne Missionszeile wird verweigert. Neue Tiefen-Suite `rightsGuard` (23 PASS-Zeilen), `preflight` 45 |
| `0.0.13s` | Catch-Hygiene | Jeder leere `catch {}` braucht einen Grund; Gate-Suite   `catchHygiene` scannt 215 Fundstellen: 87 im Produktivcode, 125 im Testcode, 3 im Doku-Experimentcode; 3 Stellen als `GEPRUEFT` offen. Dazu der offene `CVAR_MIN_SAMPLES`-Entscheid (36 Code, 37 gemessen) in Code und `todo.md`; Gate 40, nativeSum 2524 |
| `0.0.13r` | Schlagworte und CVaR | Schlagwortsuche trifft Wörter statt Buchstabenfolgen (`matchesKeyword`: kurze Kürzel nur als eigenes Wort, ab vier Zeichen Wortanfang); die vier Sätze mit Projekt/Ergebnisse/Prozessen/Pressemitteilung landen nicht mehr in backend oder release. `cvarStability` misst mit eigenem Mindest-n (`CVAR_STABILITY_MIN_SAMPLES = 1`) und meldet n = 37 als Ergebnis, nicht 36 als Voraussetzung; Wilson-Kommentar auf 97,5 % einseitig korrigiert. `skills` 44, `analytics-risk` 21, Registry 2514; Gate 899/899 |
| `0.0.13q` | Fokus-Schwelle | Anker `agent_context_state.threshold_base` statt Echo der letzten Schwelle; `poolBaseline` ohne den Gemessenen; Schrumpfung `(confirmed + 13 · poolQuote) / (reported + 13)`; Refresh nur bei neuen Beobachtungen; `relation` 43, Gate 895/895, `test:deep` 2396/2396 mit vier Chromium-Skips; projektfremdes Profil gelöscht |
| `0.0.13p` | Fehlerklassen repariert | Sitz beim Aufrufer (`TeamGrowth` reicht `slot` als `seat`, `assignPortraits` liest beides); `session-api` 200 und 502 als je eigener Fall ohne echtes Netz; `deleteSession` behält Telemetrie, Ledger und Skill-Impulse (`job_id`/`ref_id` auf NULL, DDL + Tabellen-Rebuild); `rebuildModelScores()` markiert `stale` statt zu löschen; `metrics/sync` liest dieselbe `measureRegistry`-Formel wie der Wächter; `noteDropHigh` liest `droppedHigh`; `portraits` als Gate-Suite registriert (36, Gate 38); Doku-Anker und Handzahlen berichtigt |
| `0.0.13o` | Wächter trennt Verlust und Zuwachs | `checkRegistry` in `factory/test/runner-gate.mjs`: unter dem Soll `registry.shrunk` (rot, Differenz in Prüfungen), über dem Soll nur `registry.stale` (grün, alte und neue Zahl); `npm run registry:record` schreibt den gemessenen Stand nach `REGISTRY_MIN` und ergänzt eine datierte Kommentarzeile; zwei Fälle in `gate-probe.mjs` (18 statt 16). Gate 852/852 · `REGISTRY_MIN` bleibt bei 37/86/2461 |
| `0.0.13n` | Basis nachgezogen, Arbeit reviewbar | `main` (`e46106b`, #121) in `feat/vertrag-und-netz` gemergt, kein Rebase; `EXPECTED.hooks` 71 aus #121 erhalten; `REGISTRY_MIN.nativeSum` auf die gemessene Summe 2461 gesetzt (2439 eigene + 22 Shell-Fälle). Gate 852/852, `test:deep` 2388/2388 — **Stand 10.12.2026, historisch**; aktuelle Zahlen stehen in `docs/metrics/factory-metrics.csv`, nicht in dieser Zeile |
| `0.0.13m` | Gilden-Panel angesehen, Sollwert aus dem Baum | `assignPortraits` sortiert nach Sitz statt nach Identitäts-ID (zwei Sitze trugen ein fremdes Rollengesicht), `runner` hat das Profil `Reserve`; `prompt-plan` liest den Sollwert je Rolle aus `factory/test/prompt-baseline.json` (`npm run prompt:baseline`); der 502-Test nutzt den eigenen Stub-Port statt `lmstudio`:1234 und beweist `ECONNREFUSED`; `planStepFields` invalidiert den Katalog-Cache bei Größe/mtime-Wechsel. Gate 37/2439, `test:deep` 2366 |

| `0.0.13l` | Geprüfter Vertrag, typisierter Netzfehler | `planProblem` liest die Schritt-Felder aus `contracts/output.json` (`purpose` war Pflicht und ungeprüft), `findingRequired` prüft Befunde, `required` wird generisch gelesen; `refreshCapabilityMetadata` wirft `capabilities.unreachable`, die Route antwortet 502 mit Code statt 500 `fetch failed`; `runner` ist eine Rolle mit Datei, Manager, Sitz und Identität. Zwei neue Gate-Suiten (`contractFields` 11, `externalRoles` 9), Gate 37/2435 |
| `0.0.13k` | Eine Quelle für Rollen, ein Test für den Drift | `factory/lib/role-truth.mjs` führt die neun Prüfrollen (vorher drei Listen mit 9/6/4, davon `reviewer` und `auditor` ohne Rollendatei); `relation/base.mjs` und `review-independence.mjs` lesen daraus, `contracts/output.json` führt die Liste leer. 17 Rollen sind in `HIERARCHY` eingehängt, `gate`/`preflight`/`post-commit`/`publish` stehen mit Grund in `EXTERNAL_ROLES` (39 = 35 + 4), Sitze für externe Rollen entfallen. `factory/test/catalog-drift.mjs` (Gate-Suite `catalogDrift`, 11 Prüfungen) vergleicht Rollendateien, Baum, Vertrag, Charaktere, Sitze, Cast-Tabelle, Rollenklassen und Spezialisierungen; vier Prüfungen bauen absichtlich eine Abweichung ein. MCP beschreibt den echten Default (bis zu `workers`, Default 3), `.mailmap` vereinigt fünf Autoren-Schreibweisen auf eine Identität |
| `0.0.13j` | Fremder Daemon erkannt, Tiefenlauf vollständig | `factory/test/lib/daemon-identity.mjs` prüft Port und PID: `portHold` vor dem Start, `assureOwnDaemon` nach dem Health-Poll in `session-api`, `delegation-loop`, `routing-live`, `contract-advance`, `release-lock` und `events-pipeline`. Ein fremder Daemon ist ein namentlicher FAIL statt neun `netz`-Sammelfehler; FAIL-Details nennen `done.error`. Chromium und `gh` ohne root eingerichtet (44 Pakete, `gh 2.106.1`), die vier Chromium-Suiten liefen echt; `test:deep` Exit 0 mit `run=complete` und ohne Skip, `metrics.json` adoptiert |
| `0.0.13i` | Ehrlicher Tiefenlauf | Jede Suite mit Werkzeugbedarf trägt `requires` und wird vor dem Start geprobt (`probes.mjs`); fehlt das Werkzeug, ist es `skip` mit Sonde, ist es da und die Suite scheitert, `fail`. Vier Zahlen (`pass/fail/skip/not_run`) plus `run=complete|incomplete`, `GATE incomplete` statt `pass_with_environment_gaps`; `metrics.json` nur aus vollständigen Läufen, sonst Bericht daneben. RPM-Fenster gegen injizierte Uhr (`routing/window.mjs`, 20 Läufe ohne Abweichung), `release` läuft ohne `gh` (Bindung vor Werkzeug) |
| `0.0.13h` | Risiko sichtbar, Tail gemessen, Kalibrierwerkzeug | Risikowerte stehen in der Teamzeile (`CVaR 15 % · Wilson 49 % · n 24`, bei zu kleiner Stichprobe `zu wenig Messungen (5/36)`), der Tail-Beweis läuft über 40 gebuchte Zeilen durch den echten Pfad, `CVAR_MIN_SAMPLES` steigt von 20 auf gemessene 36 (`analytics-tail.mjs`, `cvar-sample-size.mjs`), Gamma-Kalibrierung ist ein Werkzeug mit Mindestfallzahl 30 statt einer Zahl; keine Levelkurve, keine Preise |
| `0.0.13g` | Messbare Qualität und Kontext | Qualität aus Signalen statt aus sieben if-Zweigen (`skill-quality.mjs`, Signale in `quality_signals`), CVaR und Wilson-Untergrenze als lesbares Risiko (`analytics/risk.mjs`), Kontextgüte Gamma aus Atomposition und Formatflags (`analytics/context-gamma.mjs`); drei Gate-Suiten, keine Levelkurve, keine Preise |
| `0.0.13f` | Gate-Quelle und Branches | `docs-metrics` prüft, dass die Messquelle versioniert ist; `.gitignore` benennt die getrackten Audit-Logs als eingefrorene Zitate; die fünf Branches haben eine Reihenfolge mit Konfliktdateien, Befehlen und Abnahme; `ci-blocker.md` ist historisch markiert |
| `0.0.12f` | Merge-Prüfung | Drei Suiten aus dem Abseits ins Gate geholt (`promptPlan`, `authReadDefault`, `safeEnv`), Prompt-Baseline auf den gemessenen Hash gestellt (der alte Wert war schon vor dem Merge falsch), `EXPECTED.responsive` 9 → 8, Registry 22/83/2106; Persona- und Agnes-Politik in der Architektur nachgetragen |
| `0.0.12e` | Jenova in der Werkstatt | Hintergrund in `build-jenova.py` auf denselben warmen Verlauf wie der Cast gezogen; Freisteller byte-identisch, Kopfachse und Kopfdrittelbreite unverändert; zwei Läufe erzeugen dieselben neun Dateien; Banner bricht bei fehlender Schrift ab |
| `0.0.12d` | Kopfachse und ehrliche Doku | Ein Maßstab und eine Kopfachse für Porträt und sechs Jenova-Zustände; `sharp` in den `devDependencies`; harter Abbruch bei fehlender Banner-Schrift; `test:portraits` prüft alle fünf Projektrollen und die Perspektive in drei Dateien; Doku zu Idle und Jackenvarianten richtiggestellt |
| `0.0.12c` | Jenova als Spiegelzeugin | Porträt, sechs Zustände, sechs Freisteller, Sheet und Banner neu gezogen; drei Merkmale in `PORTRAIT_MARKS`, `CAST.md` und `identities.csv` nachgezogen; Zustände über `stateCutForPool` verdrahtet; Rohvorlagen, `build-jenova.py` und `quantize-jenova.mjs` im Baum; `test:portraits` prüft die Legacy-Grenze |
| `0.0.12b` | Die Bühne: README als Auftritt | README als Bühne mit sieben Auftritten, Besetzung und FAQ; fünf echte Leitstand-Aufnahmen unter `docs/screenshots/v0.0.12/` mit Versionierungsvertrag und eigenem Gate; Review-Matrix als Einstieg mit eigenem Doku-Check; Ruleset behält die PR-Pflicht, verliert aber die `update`-Blockade |
| `0.0.12` | Werk- und Zwischenberichte | Zwischenbericht an jeder Kompression mit Digest, Evidenz und Queue; fünf Rollenprofile (Shinon, Vannon, Lhytaria, Lillith, Jenova) mit eigenem Layout, Schwerpunkt, Ausgabe und lesbarer Typografie; abgelehnte Schlüssel parking mit Providertext; Abnahmekriterium durch Dispatch, Mission und Worker-Prompt |

## Parallelität und Versions-Suffixe

Mehrere Arbeiten dürfen gleichzeitig auf derselben Version landen. Dann gilt:

- Die Version bleibt der Anker: `x.y.zz`.
- Die erste Arbeit behält `x.y.zz`; jede weitere bekommt `b`, `c`, `d` —
  `0.0.10`, `0.0.10b`, `0.0.10c`, `0.0.10d`, `0.0.10e`, `0.0.10f`, `0.0.10g`, `0.0.10h`, `0.0.10i`, `0.0.10j`, `0.0.10k`, `0.0.10l`, `0.0.10m`, `0.0.10n`, `0.0.10o`, `0.0.10p`, `0.0.11`, `0.0.12`, `0.0.12b`, `0.0.12c`, `0.0.12d`, `0.0.12e`, `0.0.12f`, `0.0.12g`, `0.0.13`, `0.0.13b`, `0.0.13c`, `0.0.13d`, `0.0.13e`, `0.0.13f`, `0.0.13g`, `0.0.13h`, `0.0.13i`, `0.0.13j`, `0.0.13k`, `0.0.13l`, `0.0.13m`, `0.0.13n`, `0.0.13o`, `0.0.13p`, `0.0.13q`, `0.0.13r`, `0.0.13s`, `0.0.13t`, `0.0.13u`, `0.0.13v`.
- Der Suffix wird im Changelog **und** in der Versionshistorie oben geführt.
- Es wird niemals eine vergebene Version umnummeriert, um eine Kollision
  hübsch aussehen zu lassen. Parallelisierung sieht so aus; Dokumentation lügt
  nicht für Ästhetik.
