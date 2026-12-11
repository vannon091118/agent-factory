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

## 0.0.13x — 2026-12-11 — Chromium im Testbaum, vier Skips geschlossen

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

## 0.0.13w — 2026-12-11 — CVaR-Schwelle ist 37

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

## 0.0.13t — 2026-12-11 — Rechte sind jetzt eine Grenze, nicht eine Ermahnung (Stand 10.12.)

**Der Preflight wirkte nur im Prompt**

- **Der Rechteblock stand im Prompt und in `mission_rights`, aber kein
  Werkzeug wurde daran gemessen.** Ein Modell, das seinen Rechteblock
  ignorierte, schrieb weiter: die Guards prueften Rolle, Pfad, Freigabe — nie
  die Rechte des Auftrags. Jetzt entscheidet `rechte-preflight`
  (`lib/hooks.mjs`) je Aufruf anhand der Mission des Jobs: erlaubt, gesperrt,
  offen und widerrufen sind Deny mit Grund; `write`, `test` und `artifact`
  brauchen zusaetzlich einen Pfad im erlaubten Bereich.
- **Der Widerruf war eine Pause.** Neu galt im Prompt die freundlichste Zeile,
  und ein neuer Preflight (resume, Scope-Revision) gab ein widerrufenes Recht
  zurueck. Rangfolge und Pfadpruefung stehen jetzt einmal in
  `lib/mission/tool-rights.mjs`; `revoked` schlaegt `granted`, und
  `applyPreflight` laesst einen Widerruf stehen. Der Guard liest die Zeilen bei
  jedem Aufruf — kein Neuaufbau des Laufs noetig.
- **Altbestand bleibt, ist aber sichtbar.** Ein Job ohne Mission oder eine
  Mission ohne Rechteblock behaelt das bisherige Verhalten; der Trace schreibt
  einmal je Auftrag `hook.rights_absent`. Ein Job mit Mission-ID ohne
  Missionszeile ist eine unklare Bindung und wird verweigert.
- **Ein Recht hebt keine andere Grenze auf.** Rolle, Pfadgrenze und
  `edit`-Freigabe kommen zuerst; das Deny nennt deren Grund. Lesen traegt
  bewusst keinen Pfadbereich: der Lesezaun bleibt `PROTECTED_PATHS`.
- Nachweis: `factory/test/rights-guard.mjs` (20 Pruefungen, 21 PASS-Zeilen,
  Exit 0; Tiefenlauf, nicht Gate), `hooks` 71 PASS, `preflight` 42 PASS,
  `paths-guard`, `edit-approval` 8 PASS, `tool-calls` 39 PASS,
  `docs-architektur` gruen.

**Drei rote Stellen am Gate, die nicht von dieser Arbeit kamen — aber den
Push blockierten** (jeweils auf e46106b nachgestellt):

- `promptPlan`: der Sollwert `878dab4b…` stimmte an keiner Stelle der
  Geschichte. Nachgemessen an 1210358 (dem Commit, der ihn setzte), e33b22a und
  e46106b: alle drei `3af3cc50…`. Kein Drift, ein falsch eingetragener Wert;
  neu gemessen, nicht abgesenkt.
- Registry: `nativeSum` stand auf 2438, die Summe ueber `EXPECTED` ohne
  `docker`/`empty` war am Integrationsstand 2460. `verify.mjs` verlangt
  Gleichheit. Jetzt 2481 (2460 + 21 fuer `rightsGuard`).
- `externalRoles`: neun gruene Pruefungen, dann EPERM im Aufraeumen. Ursache
  war die eigene offene DB-Verbindung des Tests (`dispatch.mjs` → `db.mjs`),
  nicht der Daemon; `closeDb()` vor dem Loeschen behebt es. Auf POSIX faellt
  das nicht auf.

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

## 0.0.13n — 2026-12-10 — Die Basis ist nachgezogen, die Arbeit ist reviewbar

**Der Zweig stand seit dem Merge von #119 auf `c613131`.** #121 (`e46106b`)
war nicht drin. Jetzt ist `main` gemergt (kein Rebase, kein Force-Push):
`factory/test/suites.mjs` fuehrt `EXPECTED.hooks` mit **71** aus #121 (22 neue
Shell-Faelle), nicht mit den alten 49.

**Zwei Kollisionen, beide von Hand aufgeloest.** Git hat `suites.mjs`
textlich sauber zusammengefuehrt; kollidiert hat der Inhalt:

| Stelle | vorher (Zweig) | #121 / `main` | jetzt |
|---|---|---|---|
| `EXPECTED.hooks` | 49 | 71 | **71** (von `main`) |
| `REGISTRY_MIN.nativeSum` | 2439 | 2438 (stale) | **2461** (gemessen) |

`main` hat `EXPECTED.hooks` auf 71 gezogen, `nativeSum` aber bei 2438 gelassen.
Der Waechter meldet dort 2460 gemessen gegen 2438 erwartet. Hier steht die
Summe aus dem Gate-Lauf nach dem Merge: 2439 (eigene Nachtraege) + 22
(Shell-Faelle) = 2461. Kein Deckel, keine Senkung.

**Gates auf dem neuen Stand:** `npm test` 852/852, `GATE pass`; `test:deep`
2388/2388, `run=complete`; `test:docs` Exit 0. `factory/lib/hooks.mjs` und
`factory-tool.mjs` sind aus #121 uebernommen, nicht angefasst.
