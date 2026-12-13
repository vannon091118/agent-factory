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


Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.17o — 2026-12-13 — Pflichtfaelle statt Sollzahlen

Die Testlinie hat sich selbst gemessen. `testrun_pass` und
`testrun_native_expected` standen in 63 von 98 Spalten von
`docs/metrics/factory-metrics.csv` identisch; beide kamen aus derselben
`SUMMARY`-Zeile, und `loadMetrics()` erzwang
`pass + fail + not_run === expected`. Ein Einbruch konnte dort nicht sichtbar
werden. Dazu kamen Sollzahlen (`EXPECTED`, `REGISTRY_MIN`, `skills: 49`), die der
naechste Lauf per `registry:record` nachzog. Inventar:
[`docs/audits/testlinie-inventar-2026-12-13.md`](docs/audits/testlinie-inventar-2026-12-13.md).

- **Namens-Manifest.** `factory/test/checks.mjs` (82 Teile, 1.192 Namen, erzeugt
  von `npm run checks:record` aus einem echten Lauf) tritt an die Stelle der
  Summen. Fehlt ein Name, ist das rot; ein neuer Name ist eine Warnung. Tausch
  ist damit sichtbar, Nachziehen faellt weg.
- **Registry als Mengenpruefung.** `REGISTRY_MIN`, `registry:record` und
  `registry-record.mjs` sind geloescht; `registryFaults` prueft beide
  Richtungen (Teil ohne Manifest, Manifest ohne Teil).
- **Keine erfundene Kennzahl.** `native_expected` ist aus Log, `metrics.json`
  und CSV verschwunden, `baselineMs`/`speedup_x100` ebenfalls. Die Spalten
  `suite_*`, `structure_*`, `loc_*` und `registry_*` entfallen; die CSV fuehrt
  Datum, Commit, Dauer, PASS, FAIL, fehlende Pflichtfaelle.
- **Standardlinie gemessen.** Vorher 678,9 s und rot (`delegation` 28/39,
  `loop.e2e — TypeError: fetch failed`); nachher **29.719 ms** auf freier
  Maschine, 67.857 ms unter Fremdlast, beide gruen (PASS=441, FAIL=0,
  missing=0, not_run=0); nach dem Merge von `main` 54,4 s mit 512 Prüfungen.
  Standard sind die Suiten mit `fast: true` — jede in
  einem Lauf gemessen, 0,05–7,5 s; der separierte Block laeuft nur noch mit `npm run test:separated`
  oder im Tiefenlauf. Zeitfenster je Suite 2× eigene Messung (mind. 60 s),
  Summe mindestens 120 s.
- **Doku-Zahlen reduziert.** `factory/metrics/doc-numbers.mjs` ist geloescht,
  der Zahlwort-Katalog und der Drift-Scan ("diese Messzahl steht dort nicht")
  sind weg. Der Messblock in `docs/audits/testkette/runner-messung.md` ist die
  einzige Stelle mit aktuellen Zahlen; `docs-metrics --check` prueft ihn gegen
  die versionierte Quelle (`docs/metrics/testrun-2026-12-13.log/.time`).
- **Nachweis.** `node factory/tools/prove-red.mjs` bricht sechs Pruefungen
  einzeln (Run-Status, Pfadgrenze, Catch-Hygiene, `safeParse`-Fallback,
  Doku-Anker, Zeilen-Grenze), sieht jede rot und nimmt den Bruch zurueck:
  **6/6 rot**. Neu abgedeckt: `skills.safe_parse_guard_returns_fallback` —
  gueltiges JSON, das kein Objekt ist, fiel vorher auf `{}` statt auf den
  uebergebenen Fallback zurueck, ohne dass eine Pruefung das merkte.
- **Offen.** `delegation` bleibt rot (`loop.e2e — TypeError: fetch failed`, der
  Daemon stirbt nach `loop.no_silent_supersede_blocked`); der Defekt steht in
  `todo.md` und die Suite in der Tiefenlinie. Tiefen-Teile ohne Manifest tragen
  im Standardlauf die Warnzeile `WARN  checks.unknown` und werden beim naechsten
  Tiefenlauf namentlich geprueft.

## 0.0.17n — 2026-12-13 — Missionslauf 16 ist belegt, der Zweig traegt keinen Code mehr

Zweig `feat/dice-mission` (`a15e7da`, Merge-Basis `2b73ccb`) gegen `main`
(`9acc153`) geprueft. Portiert sind die drei Protokolle, nicht der Code.
Pull Request #168.

- **Wille des Zweigs.** `plan-review.mjs` schrieb den Plan vor dem Review in
  `mission_steps` und als `.factory/mission-plan.json`; ein fehlender CONTRACT
  war Befund statt Exit 95. `readers.mjs` liess Stufenjobs den Plan von
  Missionsgeschwistern lesen.
- **Warum verworfen.** `0.0.17h` haelt den Plan bis zum gruenen Gate aus
  `mission_steps` (`factory/lib/mission/advance.mjs:98`, `:104`, `:336`) und gibt
  ihn dem Pruefer im Prompt (`factory/lib/mission/schedule.mjs:62`, `:82`, dazu
  `factory/lib/mission/stages.mjs:117`). `0.0.17i` setzt `jobSucceeded`
  (`factory/lib/job-ledger.mjs:14`) und `assertStageOrderable`
  (`factory/lib/mission/schedule.mjs:23`) als je eine Regel; der Zweig kennt keins
  von beiden. Ein Port waere eine neue Entscheidung.
- **Beleg.** `artifacts/dice-mission/protokoll-mission-*.json` traegt die Laeufe
  12, 13 und 16 mit Stufen, Jobs und Trace, im README dort gefuehrt.
- `todo.md`: der P1-Punkt zur Missionskette bleibt offen; seine Abnahme verlangt
  `mission_steps` vor dem Review, und `main` hat das Gegenteil entschieden.

Nachweis: `npm test` GATE pass (1132/1132, not_run=0), `test:docs` Exit 0, `test:missions` 63/63, Chromium ohne root.

## 0.0.17m — 2026-12-13 — Fremde Repos: ein Auftrag, ein Zweig, ein Ziel

Portiert aus `feat/fremde-repos-klon` (`9c3c878`) auf `main` (`a8bef3b`),
Commit `b438675`. Kein Merge des alten Zweigs: dort waren 24 Dateien reine
CRLF-Diffs ohne Inhalt. Der geschlossene PR #151 bleibt geschlossen; dieser
Stand ist PR #166.

- **Ein Klon in der Fabrik.** `lib/github/service.mjs` bleibt die Fassung von
  main (`isGitRepo`, `cloneTarget`, Staging-Ordner); `connectRepo` ruft
  zusaetzlich `ensureFactoryBranch` (`lib/github/push.mjs`) und steht danach auf
  `Factory-Branch`. Existiert der Zweig lokal, bleibt der lokale Stand stehen
  und wird als `localAhead` benannt.
- **Ein Push-Ziel.** `pushTarget`/`setPushTarget` speichern das Ziel sichtbar
  in `meta github.push.<id>`; `pushTargetFor` lehnt `main` ohne ausdrueckliche
  Vorgabe ab (`push_target_main`), `pushRepoBranch` verlangt `confirm`. Routen:
  `GET/POST /api/github/repos/:id/push-target`, `POST /api/github/repos/:id/push`.
- **Basis je Phase.** `lib/mission/baseline.mjs` merkt sich `origin/main` beim
  Start und prueft vor jeder Phase; ein bewegter Stand wird uebernommen, ein
  entfernter Zielpfad (`ziel_weg`), ein fehlendes Symbol (`funktion_umbenannt`)
  oder ein schon vorhandenes Literal (`ziel_erledigt`) blocken benannt. Der
  Stufenprompt nennt die gepruefte Basis (`lib/mission/baseline-note.mjs`).
- **Schreib-Guard.** `lib/write-guard.mjs` erlaubt Schreiben nur im
  Fabrik-Arbeitsbaum des Auftrags (`missions.repo_id` + `github_repos.local_path`,
  gebunden in `turn/setup.mjs`). `..`, absolute Pfade und Symlinks nach
  draussen werden abgelehnt; jede Ablehnung steht in `write_denials`.
  Fail-closed: ohne Arbeitsbaum kein Schreiben, auch im Hauptbaum.
- **Loeschen fragt nach.** `DeleteDialog` (React) und `askDelete` (Drawer) mit
  nicht vorausgewaehltem Haekchen "Arbeitsbaum mit entfernen"; die Routen
  `DELETE /api/sessions/:id`, `/api/workspaces/:id` und `/api/github/repos/:id`
  verlangen `confirm=1` im Request, das Repo zusaetzlich `remove=1`.
- **LF-Regel.** `.gitattributes` haelt Quelltext auf `eol=lf`. `git add
  --renormalize .` aendert danach keine bestehende Datei; keine Datei wechselt
  nur die Zeilenenden.
- **Verworfen:** Commit `5b82ab8` (Doku-Norm BUFFY A/B, 10-MiB-Grenze) — der
  Archiv-Umzug steht bereits auf main, der Rest ist eine eigene Doku-Norm und
  wuerde `AGENTS.md`, `docs/DEFINITIONEN.md` und `docs/DOKU.md` umschreiben.
  Ebenso verworfen: der Vollersatz von `theme-base.css` und `ui-dist` (nur der
  Dialog-Block uebernommen, Build neu erzeugt) und die Streichung von Suiten
  aus `test/scope.mjs` (das waere eine Rueckabwicklung neuerer main-Tests).
- **Nachweis:** `npm ci` Exit 0; `npm run test:docs` Exit 0; `npm test`
  `GATE pass`, native_expected 1132, PASS 1132, FAIL 0, `not_run` 0, 123,7 s,
  `run=complete`; `fremdRepo` 27/27 (3,4 s) mit echten Schreibversuchen nach
  draussen, die abgelehnt werden und keine Datei hinterlassen; Chromium 1248
  installiert, Browser-Pin 5/5.
- **Doku:** `docs/ARCHITEKTUR.md` (Route-Anker, Groessen, Modulzahl 249,
  28 UI-Module) und die Ankertabelle in `factory/test/docs-architektur.mjs`
  nachgezogen. `todo.md` unveraendert: dort stand zu dieser Arbeit kein Punkt.

## 0.0.17l — 2026-12-13 — Private Daten raus aus dem getrackten Baum

Keine Funktion, keine Umstrukturierung, keine Historie umgeschrieben.

- **Rollenprompt:** `factory/roles/main.txt:28` nannte ein privates Postfach als
  Meldeadresse. Der Satz nennt jetzt `VANNON091118` auf GitHub; die Aufgabe
  (Fehler + Ursache + Auswirkung + vermutete Ursache) ist unveraendert.
- **Release-Identitaet:** `factory/lib/domain/release.mjs:11` fuehrt als
  `identityEmail` die no-reply-Adresse. `factory/test/releases.mjs:121` erwartet
  die neue Form weiter als exakte Zeichenkette — nachgezogen, nicht aufgeweicht.
  `factory/ui-dist/l4-app.js` ist mit `npm run build:ui` neu gebaut.
- **Neun Logs:** sieben unter `docs/audits/testkette/`, `docs/evidence/S4/releases.log`,
  `docs/metrics/testrun-2026-12-10.log`: die PASS-Zeile `release.identity` bleibt,
  nur die Adresse ist auf die no-reply-Form gezogen.
- **Fliesstext:** `MILESTONES.md:404`; `docs/audits/governance/2026-12-12.md:244-245`
  (Zaehlung 340/214 bleibt, Adressen entfallen); `docs/changelog/ARCHIV.md:2298`.
- **`.mailmap`:** auf die no-reply-Adresse reduziert, keine private Adresse mehr.
  Folge, offen benannt: `git shortlog -sne --all` zeigt danach mehrere Gruppen
  (417 gmail-Schreibweise, 243 `Vannon`, 4 no-reply, 2+2 weitere). Eine
  Zusammenfuehrung braucht die private Adresse in der Datei — genau die ist weg.
- **Rechnerpfad:** `artifacts/ui-bedienfehler/README.md:19` zeigt
  `C:\Users\<benutzer>` statt eines Benutzernamens.
- **Prompt-Sollwert:** `factory/test/prompt-baseline.json` mit
  `npm run prompt:baseline` neu gerechnet (40 Rollen), Grund am Dateikopf.
- **Historie bewusst nicht umgeschrieben:** `git log -S` findet das Postfach in
  20 von 669 Commits. Das entscheidet der Inhaber, nicht dieser Schnitt.
- **Bleibt:** `docs/audits/testkette/gaps-mutation.json` nennt
  `C:\Windows\TEMP\wt-gaps2` — Temp-Pfad ohne Benutzernamen, kein Personenbezug.

Nachweis: `npm ci`, `npm run test:docs` (97 Anker, 57 npm-Kommandos), `npm test`
GATE pass mit native_expected=1105, PASS=1105, FAIL=0, not_run=0, 107,9 s;
Chromium ohne root installiert, `npm run test:ui:libs` eingerichtet.

## 0.0.17k — 2026-12-12 — Das Terminalkind hat kein HOME und keine Credentials

**Zweig `fix/terminal-ohne-credentials`**, von `origin/main` @ `afafcca` (#163).
Commit `afa2ee7`. Kein Feature, keine Umstrukturierung, keine neue Abhaengigkeit.

- **Der Defekt.** `runFactoryCommand` startete jedes Kommando als Login-Shell
  (`-lc`) mit dem echten `HOME`; damit lagen `~/.gitconfig`, `~/.ssh`,
  `~/.netrc` und jeder dort eingetragene Credential-Helper im Zugriff des
  Agenten. Der Textfilter `gitPublishVerb` ist kein Ersatz: `git -c
  alias.p=push p origin main`, `echo push | xargs git`, `V=push; git $V origin
  main`, `git send-pack` und `node -e "execSync('git push')"` kamen durch.
- **Die Wand.** `safeEnv` erbt `HOME`/`USERPROFILE` nicht mehr. Jeder Aufruf
  bekommt ein leeres Verzeichnis (`createIsolatedHome`), das `finish()` wieder
  loescht. `GIT_CONFIG_GLOBAL` und `GIT_CONFIG_SYSTEM` zeigen auf `/dev/null`
  (`NUL` unter Windows), `GIT_CONFIG_NOSYSTEM=1`; `GIT_ASKPASS`,
  `SSH_AUTH_SOCK` und `GIT_SSH_COMMAND` stehen in keiner Liste.
- **`-lc` ist `-c`.** PATH steht in `env`, die Login-Shell loeste nichts auf;
  sie las nur `/etc/profile` und `~/.profile` — die Dateien mit Key-Setups.
  Der Textfilter bleibt unveraendert: er ist der Guertel, nicht die Wand.
- **Neue Faelle in `safeEnv` (11 -> 16).** `safeenv.home_override`,
  `terminal.env_no_user_home`, `terminal.git_config_global_empty`,
  `terminal.push_has_no_credentials` (lokaler 401-Server: Exit 128, "could not
  read Username", kein Filtertext) und `terminal.normal_command_still_works`.
- **Rueckfallprobe, gemessen.** HOME im Kind wieder auf `process.env.HOME`
  gesetzt: `terminal.env_no_user_home` ist rot (HOME gleich Benutzer-HOME,
  4 Dateien). Zurueckgedreht: gruen. Das ist der Nachweis, keine Behauptung.
- **Belege.** `npm ci` Exit 0, `npm run test:docs` Exit 0, `npm test` `GATE
  pass` mit `pass=1105 fail=0 skip=0 not_run=0 run=complete` (115,8 s),
  `safeEnv` 16/16, `loc-limit` 6 Pruefungen (18 Eintraege, 304 Dateien, keine
  Datei ueber 400 Zeilen), `registry:record` nativeSum 2725 -> 2730.
  `todo.md` unveraendert: dort steht kein Punkt zu diesem Defekt.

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
