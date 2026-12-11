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
**Letzter Teststand (2026-12-10):** 2.388 PASS · 0 FAIL · 0 nicht gelaufen · native_expected 2.388 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

Der Block oben nennt den nativen Tiefenstand aus `metrics.json`, nicht den
Gate-Stand von `npm test`. Er wird mit `npm run docs:metrics` erneuert, nicht
von Hand.

## 0.0.13y — 2026-12-11 — Werkzeuge sind keine Zutat

**Zweig `test/anti-happy-path-r2`**, abgezweigt von `main` @ `1c3677f`,
gemergt mit `main` @ `808a142` (#128, #129) und `ed72fe0` (#130, #131);
kein Rebase, kein Force-Push. `main` hat `0.0.13x` an #130 vergeben, dieser Zweig nimmt `0.0.13y`.
Eigener Arbeitsbaum.

- **Der stille Werkzeugverlust ist zu.** `llm/request.mjs` liess `tools` und
  `tool_choice` weg, wenn `route.model.supportsTools === false` — ohne Trace,
  ohne Pruefung. Ein Manager-Turn ging als Text-Prompt raus, das Modell
  antwortete ohne Werkzeugaufruf, im Contract stand `partial` (Exit 96).
  Jetzt sitzt `llm/tool-guard.mjs` vor dem ersten Request: braucht der Turn
  Werkzeuge und kann keine Route sie aufrufen, endet er benannt mit
  `tools_unsupported` (Exit 94, kein neuer Code) und `routing.tools_required`
  im Trace. Gibt es brauchbare Routen, werden die anderen mit
  `routing.tools_filtered` verworfen statt still benutzt. `maxSteps: 0`
  bleibt unberuehrt: ohne Werkzeugbedarf ist jedes Modell zulaessig.
- **Zwei Faelle dafuer, Erwartung vor dem Lauf notiert** (`gapsOrchestrator`
  12 -> 14): Rolle braucht Werkzeuge, Modell kann keine -> benannter Abbruch,
  null Requests, ein Trace-Event; gemischte Routen -> der Request geht an das
  Modell mit Werkzeugen, das andere steht im Trace.
- **Die Probe war fuer den Delegationspfad blind.** `closure(start, graph, 3)`
  endete an `orchestrator/turn/run.mjs`; `turn/route.mjs`, `turn/exchange.mjs`,
  `turn/finish.mjs` und `turn/budget.mjs` liegen eine Kante tiefer und hatten
  keinen zustaendigen Zeugen. Tiefe 6, Bereichsfilter `--scope`/`GAPS_SCOPE`,
  Bereich im Bericht. Die Abdeckungsmessung bekommt 45 s statt 20 s: die 20 s
  lieferten `0 %` aus einem Timeout, und der Hotzone-Wert war damit aus einem
  Abbruch gerechnet, nicht aus einer Messung.
- **Neue Gate-Suite `gapsOrchestrator` (14 Pruefungen).** Werkzeuge der Phase
  `plan` (delegieren, nicht schreiben), `complete` ohne Kind ist keine Abnahme
  (95), erlaubter Rollenname legt genau ein Kind an, die Stufe wartet, fremde
  Rolle und fehlende Abnahme werden abgelehnt, derselbe Auftrag zweimal ergibt
  ein Kind, Setup-Abbruch endet als 97 ohne halben Zustand, Werkzeugbedarf
  gegen Modelle ohne Werkzeuge.
- **Befund zum offenen Delegationsfehler.** Auf `1c3677f` nicht reproduzierbar:
  der abgefangene Request der Stufe 1 traegt elf Werkzeuge, darunter
  `dispatch_job` und `dispatch_jobs`; ein Aufruf legt ein Kind an, die Stufe
  parkt in `waiting`. `partial` mit Exit 96 kommt aus
  `statusToExit("partial")` — das ist die Aussage des Modells im Contract,
  nicht ein fehlendes Werkzeug.
- **Mutationsprobe auf `factory/lib/orchestrator/**`:** 13 Mutanten in fuenf
  Dateien, 0 ueberlebt, 0 uebersprungen. `setup.mjs` 3/3 direkt; `route.mjs`
  (4), `exchange.mjs` (2), `finish.mjs` (2) und `budget.mjs` (2) nur mittelbar
  — die schnelle Suite blieb gruen, erst `workspace-registry.mjs` starb. Das
  ist eine Abhaengigkeit, keine Zusicherung; der Punkt steht offen in
  `todo.md`.
- **Registry nicht angefasst.** `REGISTRY_MIN` bleibt auf dem Stand von `main`
  (40/87/2551, Stand von `main` @ `ed72fe0`); auf dem endgueltigen Kopf
  gemessen: gate 41, deep 87, nativeSum 2567. Der Sollwert bleibt stehen, registry:record ist nicht gelaufen.

**Belege:** `gaps-orchestrator` 14/14 PASS, Exit 0. Probe 13 Mutanten,
`survived 0`, `skipped 0`, Bericht `docs/audits/testkette/gaps-mutation.json`.
Gate `npm test`: 929 PASS, 0 FAIL, Exit 0 (Ende 2026-12-11T19:56:02Z);
`npm run test:docs` Exit 0.

## 0.0.13x — 2026-12-11 — CVaR-Schwelle ist 37

- **Entschieden, nicht mehr offen.** `CVAR_MIN_SAMPLES = 37`, weil der Lauf vom
  11.12.2026 (`docs/audits/analytics/cvar-stichprobe.md`) erst ab n = 37 stabil
  ist. 36 war zirkulaer: die Messung begann erst bei 36. Eine 32 aus einem
  Fremdlauf ohne Datei im Repo ist verworfen.
- **Der Test prueft den Grund, nicht nur die Zahl.** `analytics-risk` hat 23
  Pruefungen: `risk.cvar_threshold_36_vs_37` zeigt n=36 mit `null` und n=37 mit
  Wert; `risk.stability_matches_audit` bucht dieselbe 40-Zeilen-Fixture wie das
  Werkzeug und vergleicht `stableFrom` mit der Zahl aus der Audit-Datei.
- **Eine Fixture statt zwei Kopien.** `factory/lib/analytics/cvar-sample.mjs`
  haelt die 40 Buchungen; Werkzeug und Test lesen sie. Die Doku entsteht weiter
  aus `node factory/tools/cvar-sample-size.mjs --write`.
## 0.0.13w — 2026-12-11 — Der Prompt haengt nicht mehr am Checkout

**Der Befund:** `factory/lib/roles.mjs` reichte den Skilltext roh aus
`readFile(..., 'utf8')` weiter. `skill/*.md` liegt in einem Windows-Checkout
(`core.autocrlf=true`) als CRLF, und jedes CRLF kostet ein Byte im
Systemprompt. Auf `main` (`40090ae`) in einem frischen Baum auf Windows
gemessen: 35 von 40 Rollen sind 92 bis 163 Byte zu lang,
`prompt.baseline_sha256` ist rot, obwohl sich kein Wort geaendert hat. Die
Rollendatei war nicht betroffen, ihre Zerlegung prueft schon auf CRLF.

**Die Aenderung:** `normalizeEol()` entfernt CR an der einen Lesestelle. Der
Sollwert `factory/test/prompt-baseline.json` bleibt **unveraendert** — er
haelt LF und stimmt nach dem Fix wieder: 40 Rollen byte-gleich.

**Die Pruefungen:** `prompt.no_crlf_in_prompt` (kein CR in einem der 40
Prompts) und `prompt.normalize_eol` (CRLF und CR werden zu LF). Mit dem rohen
Lesevorgang meldet der Lauf 2 Fehler, mit dem Fix 13/13 PASS.
`EXPECTED.promptPlan` folgt 12 -> 14; `REGISTRY_MIN` ist nicht angefasst.
## 0.0.13v — 2026-12-11 — Der Daemon lauscht vor dem Warmlauf, Schreiben im Auftrag

**Merge von main (40090ae, #126/#127): eigene Aenderungen liegen in Modulen**

- **Der Daemon oeffnete den Port erst nach `init()`.** Kalt gemessen 13-22 s:
  DB da, Log leer, kein Listener. Die Bindungspruefung (exponiert ohne Token)
  steht jetzt vor `init()`, der Server lauscht sofort und antwortet bis `ready`
  mit 503 `{state:"booting"}`. Beleg: Port offen nach 2,4 s, Health 200 nach
  6,3 s auf `FACTORY_HOST=0.0.0.0`; `runtime-mode` 28/28.
- **Ein Schreibziel ohne Verzeichnis war keines.** `notiz.md` ergab keine
  Schreibflaeche; `inferWriteTargets` liest die Datei hinter dem Schreibverb
  (`preflight-rules.mjs`). Dazu: das Missionsrecht fuer den gedeckten Pfad gilt
  als `edit`-Freigabe, absolute Pfade werden auf den Workspace bezogen, und ein
  Job, dessen `write_file` blockiert wurde, darf nicht `complete` melden
  (`orchestrator/turn/exchange.mjs`, `orchestrator/prompt.mjs`).
- **Orchestrator bleibt Fassade (#126).** `factory/lib/orchestrator.mjs` ist die
  40-Zeilen-Fassade aus main; die Contract-Pruefung sitzt in
  `factory/lib/orchestrator/turn/exchange.mjs`, `blockedWritesOf` in
  `factory/lib/orchestrator/prompt.mjs`.
- **Registry:** `rightsGuard` 23 PASS-Zeilen, `preflight` 45, `promptPlan` 12,
  `battlePath` 17 (Deckel 120 s, allein gemessen 48,7 s). `REGISTRY_MIN` steht
  im Merge auf dem Stand von main und wird danach einmal gemessen.

## 0.0.13u — 2026-12-11 — Stufe 1 verliert nicht mehr an einem Rollennamen (Stand 10.12.)

**Fund aus der ersten Live-Runde**

- **Ein erlaubter Rollenname galt als erfunden.** `board.checked` akzeptierte
  nur Rollen, die schon einen Status oder einen Kind-Job hatten. Der
  Orchestrator in Stufe 1 schrieb `checked: ["atomizer"]` — `atomizer` ist eine
  direkte Kind-Rolle aus `HIERARCHY` — und bekam `board.checked nennt
  unbekannte Rolle: atomizer`. Zwei Wiederholungen spaeter blockierte die
  Mission im Plan, ohne ein einziges Werkzeug zu rufen. Jetzt zaehlen die
  direkten Kinder der eigenen Rolle mit; Namen ausserhalb von Baum und
  Statusliste fallen weiter durch.
- Beleg: eigene DB, echter Daemon auf 7903, echtes Modell
  (`nvidia/nemotron-3.5-lightning-30b-a3b`), Auftrag "hallo() in
  factory/lib/hallo.mjs und Bericht nach factory/state/hallo.md". Vorher:
  Job `complete_with_errors`, exit 95, `board.checked nennt unbekannte Rolle:
  atomizer`. Nachher (7904): kein Rollenfehler mehr, aber der Orchestrator
  delegiert nicht und liefert `partial` — exit 96. Das ist die zweite,
  getrennte Baustelle und steht im Bericht, nicht in diesem Eintrag.
- `job-contract` 22/22, `contract-plan` 36/36, `contract-fields` gruen.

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

## 0.0.13s — 2026-12-11 — Leere Catches brauchen einen Grund


**Zweig `fix/schlagwort-und-cvar`** (PR #127), aufbauend auf `03c0e25`.

- **Neuer Gate-Test `catch-hygiene.mjs`.** Scannt `.mjs`/`.js`/`.jsx` ohne
  `factory/ui-dist/` (Build-Ausgabe), findet 215 leere `catch {}` und
  `catch (e) {}` und verlangt in derselben Zeile oder der Zeile darüber einen
  Kommentar mit Grund. Rot nennt Datei und Zeile. Suite `catchHygiene`,
  `EXPECTED` 2, Gate 39 → 40.
- **Triage.** 87 Produktivstellen, 125 in `factory/test/`, 3 im
  Doku-Experimentcode; 1 Produktiv- und 8 Teststellen hatten schon einen Grund.
  Produktiv: Aufräumen (Rollback, `close`, `kill`, `unlink`), tolerierte
  Bestands-/Sondenfehler (JSON, URL, optionale Verzeichnisse) mit benanntem
  Grund; 0 geloggt; 3 als `// GEPRUEFT:` markiert und offen gemeldet
  (`ui/store.js:145` Abonnent, `orchestrator/pool.mjs:170` Scoring-Probe,
  `ui/events-client.js:250` Event-JSON). Testcode: `// Testaufbau: Fehler
  absichtlich ignoriert`.
- **Keine Verhaltensänderung.** Nur Kommentare und ein neuer Test; kein
  `throw`, kein neuer Logger, keine neue Abhängigkeit.
- **CVaR-Entscheidung sichtbar gemacht.** `analytics/risk.mjs` nennt beide
  Zahlen (Code 36 als Empfehlung, Lauf vom 11.12.2026: stabil ab 37,
  `docs/audits/analytics/cvar-stichprobe.md`), `todo.md` führt die offene
  Entscheidung. Kein Code geändert.
**Belege:** `npm test` → `GATE pass`, 909 von 909, Exit 0. `npm run test:docs`
Exit 0. `npm run test:deep`: 2415/2415 PASS, 0 FAIL, `skip=4` (Chromium fehlt),
`run=incomplete`, Exit 1. `registry:record`: gate 40 · deep 86 · nativeSum 2524.

## 0.0.13r — 2026-12-11 — Schlagworte treffen Wörter, CVaR misst ohne Voraussetzung

**Zweig `fix/schlagwort-und-cvar`** (PR gegen `main`), abgezweigt von
`fix/fokus-schwelle` @ `e891a57` (PR #125); Stapel auf #124 und #125, kein
Rebase, kein Force-Push. `main` (`1c3677f`, #126 Orchestrator-Module) ist per
Merge nachgezogen; der Merge lief ohne Konflikt, die Registry-Zahlen kommen aus
`npm run registry:record` und die Zeilenzahlen aus `test:docs`. Repariert sind
drei bestätigte Fehler, kein Umbau.

- **Schlagwortsuche trifft Wörter, keine Buchstabenfolgen.** `classify.mjs`,
  `match.mjs` und `selectSkillSpec` nutzten `haystack.includes(w)`. Damit traf
  „Ergebnisse“ das Kürzel `sse`, „Projekt“ traf `pr`, „digitale“ traf `git`,
  „Prozessen“ traf `sse` — fast jeder deutsche Satz mit Projekt, Problem,
  Prozess oder Prüfung landete in `release` oder `backend`. Neuer Helfer
  `matchesKeyword` in `skills/shared.mjs`: kurze Kürzel (`pr`, `sse`, `ui`,
  `db`, `api`, `jsx`, `svg`, `css`) treffen nur als eigenes Wort oder in
  Großschreibung; ab vier Zeichen ist ein Wortanfang erlaubt (`prüf` trifft
  „Prüfung“), mitten im Wort trifft nichts.
- **Der `progression`-Fixture war ein Opfer des Fehlers.** `job-ed-warn` hieß
  `Pruefe` und bekam seinen zweiten Skill nur, weil `pr` in `Pruefe` steckte.
  Der Auftrag heißt jetzt `Prüfe die Abnahme`; der Editor bekommt weiter zwei
  Skills, aber aus `prüf` und `abnahme`.
- **CVaR-Stabilität misst unabhängig von der Schwelle.** `cvarStability` reichte
  `CVAR_MIN_SAMPLES` an `cvarLowerTail` durch; unter 36 gab es nie einen Wert,
  „stabil ab 36“ war damit die Voraussetzung der Messung. Jetzt eigener
  Mindestwert `CVAR_STABILITY_MIN_SAMPLES = 1`, `stableFrom` ist Ergebnis. Der
  neue Lauf misst stabil ab n = 37, nicht ab 36. 36 bleibt als Empfehlung
  stehen und liegt damit einen Lauf unter der Messung.
- **Wilson-Beschriftung richtiggestellt.** 1,96 ist 97,5 % einseitig, nicht
  95 % (das wären 1,645). Der konservative Wert bleibt; Kommentar und
  Systembeschreibung nennen die richtige Schranke.
- **Tests:** `skills` 39 → 44 PASS-Zeilen (vier Sätze aus dem Befund ohne
  backend/release, drei echte Treffer, Wortgrenze, Wortanfang bei Stammform),
  `analytics-risk` 17 → 21 (`stableFrom = 12`, `null` bei Schwankung, CVaR
  unter 36 mit eigenem Mindest-n), `analytics-tail` prüft die unabhängige
  Messung statt der alten Zirkularität. `npm run registry:record`:
  nativeSum 2505 → 2522 (gemessen auf dem gemergten Stand; +8 aus diesem
  Zweig, der Rest aus #126), Gate-Suiten 38 → 39 (`orchestratorModule`).
- **Docs:** `docs/audits/analytics/cvar-stichprobe.md` neu erzeugt, mit dem
  Satz zur zirkulären Altmessung und n = 37;
  `docs/SYSTEMBESCHREIBUNG.md` beschreibt die unabhängige Messung und die
  Wilson-Schranke; `docs/ROADMAP.md` trägt `0.0.13r`.

**Belege auf `1c3677f` + diesem Zweig:** `npm test` → `GATE pass`, 907/907,
Exit 0. `npm run test:docs` Exit 0 (Doku-Kanon grün, `docs/ARCHITEKTUR.md`
gegen die Dateien geprüft). `npm run test:deep`: 2413/2413 PASS, 0 FAIL,
`skip=4` (Chromium fehlt), `run=incomplete` und Exit 1 aus diesem Grund — die
vier Skips sind Umgebung, kein Prüfergebnis.

## 0.0.13q — 2026-12-11 — Fokus-Schwelle hört auf, sich selbst zu bestätigen

**Zweig `fix/fokus-schwelle`** (PR gegen `main`), abgezweigt von
`fix/fehlerklassen` @ `96203a1`; kein Rebase, kein Force-Push.
Repariert sind die Funde aus der Fremdprüfung der Relation-Schwelle.

- **Der Anker ist ein eigener Wert.** `agent_context_state.threshold_base` hält
  den Grundwert; `threshold` bleibt die gelernte Ableitung für Anzeige und
  Leser. Vorher war `threshold` beides — Vorlage und Ergebnis. Die Schwelle
  hörte damit ihr eigenes Echo, und jeder Aufruf ohne neue Daten drehte sie
  weiter in Richtung Pool. Bestandszeilen bekommen den Anker in `migrate.mjs`
  einmalig aus `threshold` (nullable, idempotent, kein Umbau bei zweitem Start).
- **Ein Reviewer ist nicht seine eigene Vergleichsmasse.** `poolBaseline`
  schließt `observer_id = ?` aus. Gibt es keinen Pool, wird keine Quote
  erfunden: `null` statt Default 0,15.
- **Schrumpfung statt roher Quote.** `rate = (confirmed + k · poolQuote) /
  (reported + k)` mit `k = 13`. Herleitung im Code-Kommentar: eine Meldung mit
  einem Treffer, Schwere 5, Pool-Quote 0,15 ergibt `k = 13` → `focus 0,838`
  (Stufe 0), `k = 5` → `1,529` (Stufe 1), `k = 0` → `4` (Stufe 3).
- **Duplikate bewegen nichts.** `refreshObserverFocus` läuft erst nach
  `if (recorded.length)`. Ein Lauf, der nur Wiederholungen liefert, liest den
  gespeicherten Stand und schreibt ihn nicht neu.
- **Fünf Prüfungen halten das fest** (`relation` 38 → 43):
  `focus.pool_excludes_observer`, `focus.single_observation`,
  `focus.stable_repeat`, `focus.anchor_stable`, `focus.duplicate_no_drift`.
  `nativeSum` 2500 → 2505 (`npm run registry:record`).
- **Fremdprofil entfernt.** `factory/memory/user-profile.md` beschrieb ein
  anderes Projekt (Siedlungsspiel, C11/raylib, fremde Hardware). Kein Code liest
  die Datei; der Verweis in `factory/MEMORY.md` ist mitgelöscht. Die Historie
  bleibt unverändert.
- **Zwei Wahrheiten zusammengeführt.** README sagte „Tiefenabnahme nicht grün“,
  der Changelog meldete PASS-Zahlen. Beide nennen jetzt den Stand dieses Laufs,
  samt vier Umgebungs-Skips. `docs/ARCHITEKTUR.md` trägt die neuen
  Zeilenzahlen.

**Belege:** `npm test` → `GATE pass`, 895/895, `test:docs` Exit 0. `test:deep`:
2396/2396 PASS, 0 FAIL, `not_run` 0, 185,2 s — **Exit 1**, weil
`skip=4` und damit `run=incomplete`; es fehlt ein Chromium-Binary, nicht ein
Prüfergebnis. Die vier Teile (`responsive`, `releaseLock`, `poolUi`,
`releaseApi`) sind deshalb als offen geführt, nicht als grün.

