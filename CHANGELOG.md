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

## 0.0.13p — 2026-12-11 — Risikomaße im Ranking, keine erfundene Kalibrierung

**CVaR statt Composite-Median.** `rankGuild` liest für die Qualitätskomponente
jetzt den unteren Tail der `quality_score`-Reihe (`alpha = 0.10`), nicht mehr
den Median aus `composite_score`. Über `CVAR_MIN_SAMPLES = 36` gilt CVaR;
darunter der benannte Fallback `mean_all` (Mittel über alle Episoden). Der
Wilson-Wert bleibt sichtbar, wird aber nicht gewichtet. `risk` kommt jetzt in
`projectIdentities` an; die Teamzeile zeigte vorher den leeren Fallback.

Drei Baselines auf demselben Datensatz (A: 28 saubere, 12 schlechte Läufe;
B: 40 gleichmäßige Läufe):

| Basis | A | B | Rangfolge |
|---|---:|---:|---|
| Mittel alle Episoden | 0.683 | 0.720 | B vor A |
| Mittel nur Erfolge | 0.950 | 0.720 | A vor B |
| CVaR (Tail 10 %) | 0.060 | 0.720 | B vor A |

Der scheinbare CVaR-Effekt der Vorlage kam aus dem Weglassen der Fehlschläge.
Mit derselben Baseline liefern CVaR und Mittel dieselbe Rangfolge; der Score
selbst bewegt sich (A 0.6492 gegen B 0.7504, Mittel-Baseline 0.7448 gegen
0.7504).

**Kostenrisiko.** `costScore` rechnet `K_mittel * (1 + lambda_K * CV)` aus den
Tokens je Job. `COST_CV_LAMBDA_K = 0.5` ist eine Setzung. Bei gleichem Mittel
(6000) und CV 0.8333 steigen die adjustierten Kosten auf 8499.9; die alte
Formel ergab für stabil und spiky denselben Score 0.7404, die neue dreht die
Rangfolge auf stabil 0.7404 vor spiky 0.7279. Unter zwei Messungen bleibt der
alte `perJob`-Wert mit benanntem Grund.

**CUSUM.** `factory/lib/analytics/cusum.mjs` führt `S_t = max(0, S_{t-1} +
(mu0 - k - Q_t))` als reine Funktion. `mu0 = 0.75`, `k = 0.05`, `h = 0.5` und
drei Erholungs-Episoden sind Setzungen. Die Stufe kommt aus
`ESCALATION.qualityDrop` und steht als `qualityControl` an der Identität; sie
bestraft den Score noch nicht. Testreihe: Alarm nach fünf schlechten Episoden,
Deeskalation nach drei erholten, kein zweiter Alarm ohne neue Drift.

**Atome und Gamma.** Die drei Felder `atom_id`, `position_x`, `format_flags`
standen bereits je Atom in `context_atoms`; eine neue Tabelle wäre eine zweite
Wahrheit. Ergänzt wurde die Prüfung: halbe Atome werden mit Grund verworfen,
ein Gamma von `null` wird nicht mehr als `0` gebucht. `rankGuild` liest Gamma
nicht; `GAMMA_RHO_MAX = 0.03` bleibt eine Setzung, die Kalibrierung offen.

Vier neue Gate-Suiten: `rankingQualityRisk` (10), `rankingCostRisk` (11),
`analyticsCusum` (10), `contextGammaGuard` (8).

## 0.0.13o — 2026-12-10 — Der Waechter unterscheidet Verlust und Zuwachs

**Der Befund:** `factory/test/verify.mjs:662` verglich die gemessene Summe mit
`nativeSum !== REGISTRY_MIN.nativeSum`. Wuchs der Baum um Pruefungen, war die
Pruefung rot und der Text sagte „eine Suite oder ihre Pruefungen sind
verschwunden" — obwohl nichts verschwunden war. Auf `main` nach #121 gemessen:
**2460** gegen Soll 2438, also `FAIL registry.shrunk` und `GATE fail` in einem
Lauf, der 851/851 gruen war.

**Die neue Regel** (`factory/test/runner-gate.mjs`, `checkRegistry`):

| Richtung | Antwort |
|---|---|
| unter dem Soll | echter Verlust: Gate rot, `FAIL registry.shrunk` mit der Differenz in Pruefungen (bzw. Suiten bei `gate`/`deep`) |
| ueber dem Soll | kein Fehler: Lauf gruen, `WARN registry.stale` mit alter und neuer Zahl und dem Hinweis `npm run registry:record` |

Die Registry fuehrt nur Summen, keine Pruefzahl je Suite. Der Fehlertext nennt
deshalb den Hinweis, der ohne Einzelzahl traegt: faellt nur die Summe, prueft
eine vorhandene Suite weniger; faellt auch `gate` oder `deep`, fehlt ein
Registry-Eintrag.

**Ein Werkzeug statt Handarbeit:** `npm run registry:record`
(`factory/tools/registry-record.mjs`) rechnet den Stand mit `measureRegistry`
und schreibt ihn nach `REGISTRY_MIN` in `factory/test/suites.mjs`, dazu eine
Kommentarzeile mit Datum, alter und neuer Zahl. Die Kommentarhistorie bleibt
stehen und wird nur ergaenzt. Ohne Unterschied schreibt das Werkzeug nichts.

**Zwei Faelle in der Registry-Suite** (`gate-probe.mjs`, jetzt 18 statt 16):
`gate.registry_shortfall_is_red` (2455 gegen 2461 -> rot, `registry.shrunk`,
„6 Pruefungen" genannt; 36 Gate-Suiten -> „fehlt ein Registry-Eintrag") und
`gate.registry_growth_warns_only` (2470 gegen 2461 -> gruen, eine
`registry.stale`-Zeile mit beiden Zahlen). Die Probe laeuft vor jedem Gate- und
Tiefenlauf und zaehlt nicht in `EXPECTED`; die Summe bleibt bei 2461.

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

## 0.0.13m — 2026-12-10 — Die Oberflaeche wird angesehen, der Sollwert kommt aus dem Baum

**Vier Auflagen aus dem Audit, vier Belege**

- **Das Gilden-Panel ist mit echtem Daemon angesehen.** Wegwerf-DB, ein
  Pool-Modell: 30 Sitze, 17 Rollen. Jeder Sitz traegt Rolle und Portraet, kein
  Sitz ist leer, und 30 Sitze haben 30 verschiedene Namen und 30 verschiedene
  Bilder. `runner` sitzt auf Sitz 19 (`Zephiel`, `/ui/agent-runner.png`).
  Belege: `docs/audits/ui/2026-12-10-1210358-guild-panel.png`,
  `…-guild-full.png`, `…-runner-seat.png`.
- **Zwei Sitze trugen das falsche Gesicht — in der Datenschicht.**
  `assignPortraits` sortierte nach Identitaets-ID. Damit bekam eine zweite
  Instanz derselben Rolle das Rollengesicht, und der niedrigste Sitz bekam ein
  fremdes. Jetzt sortiert die Zuweisung nach Sitz. Die Rolle `runner` hatte
  ausserdem kein Profil und zeigte den nackten Rollennamen; sie hat jetzt das
  Profil `Reserve`.
- **`prompt-plan` rechnet den Sollwert aus dem Baum.** Anzahl und Hash standen
  als Handwert im Test (zuletzt 40 Rollen, `878dab4b…`). Jetzt liegt der
  Sollwert je Rolle in `factory/test/prompt-baseline.json`, berechnet von
  `factory/tools/prompt-baseline.mjs` (`npm run prompt:baseline`); ein
  Fehlschlag nennt die Rolle statt einer Zahl.
- **Der 502-Test nimmt keinen fremden Port mehr.** Er lief gegen `lmstudio`
  (127.0.0.1:1234). Bei geschlossenem Port holte er in Wahrheit die echten
  `/models` von `api.nvidia.com` — der Endpunkt ist oeffentlich, der Test
  bewies also nichts. Jetzt zeigt `NVIDIA_BASE_URL` auf den Stub der Suite;
  die Suite schliesst den Stub, kappt alle Verbindungen, und die Route
  antwortet `502 capabilities.unreachable` mit `ECONNREFUSED` auf einem Port,
  den die Suite selbst hielt.
- **`planStepFields` ist im Prozess invalidierbar.** Der Katalog-Cache hing an
  nichts; jetzt an Pfad, Groesse und mtime (Nanosekunden).
  `plan.catalog_cache_invalidates` schreibt den Katalog um und liest die neue
  Feldliste im selben Lauf.
- **Die Pool-Zeile nennt jetzt die Rolle.** Vorher stand dort nur Provider und
  Modell; die Rolle lag im Tooltip, „jeder Sitz mit Rolle“ war im Bild also
  nicht belegt. `portraits` prueft zusaetzlich, dass der niedrigste Sitz je
  Rolle das Rollengesicht traegt und kein Sitz ein Gesicht teilt (33).

Gate 37 Suiten, 852/852, `GATE pass`; `test:deep` 2366/2366, `run=complete`.
`factory/lib/hooks.mjs` und `factory-tool.mjs` bleiben unberuehrt (fremde
Arbeit auf `fix/git-filter-tokens`).

## 0.0.13l — 2026-12-10 — Der Vertrag wird geprueft, das Netz ist eine Zutat

**Drei Behauptungen, drei Belege**

- **`purpose` war im Vertrag Pflicht und im Pruefer unbekannt.**
  `contracts/output.json` fuehrt `plan.step.purpose`; `planProblem` prueft
  `id`, `title`, `depends_on`, `expected_result`, `acceptance`. Ein
  Plan-Schritt ohne Zweck bestand jede Abnahme. Jetzt liest der Pruefer die
  Feldliste aus dem Katalog: `planStepFields()`. Ein neues Feld im Vertrag ist
  damit sofort Pflicht — belegt mit einem erfundenen Feld `rollback`.
- **Der Test rief echt nach draussen.** `refreshCapabilityMetadata` nimmt den
  Transport als Parameter (`fetchImpl`), die Route gab ihn aber nicht her und
  der Fehler kam als nacktes 500 `fetch failed` an. Reproduziert: ALT
  `message="fetch failed"`, `code` leer; NEU `code=capabilities.unreachable`,
  `message="NVIDIA NIM: /models nicht erreichbar (ENETUNREACH)"`. Die Route
  uebersetzt: 502 fuer `capabilities.unreachable` und `provider_error`, 409
  `no_key`, 404 `not_found`, 400 `bad_request`. Unbekannte Fehler bleiben 500.
  In `session-api` haengen 36 Pruefungen an diesem Aufruf (`post()` brach ab).
- **`runner` stand nur in Listen.** Die Cast-Tabelle war gestrichen, in der UI
  war `runner` aber Reserveplatz, Portraet und Rueckfall. Jetzt ist `runner`
  eine Rolle: `factory/roles/runner.txt`, Manager `team-lead`, Gilden-Sitz,
  Identitaet `Fenn`, Zeile in `identities.csv` und `CAST.md`.

**Weitere Vertragsluecken, gleicher Weg**

- `findingFields` war Vokabular, niemand prueft es. Neu: `findingRequired:
  ["problem"]` im Katalog, geprueft in `validateContract` (`findings[i].problem
  fehlt`).
- `required` wird generisch gelesen: ein neues Pflichtfeld im Katalog ist
  sofort Pflicht, statt bis zum naechsten Handgriff Dekoration zu sein.
- `planStages` und `stagePlan[].id` sind zwei Listen derselben Stufen; die
  Suite vergleicht beide.
- Die Zeilenzahlen in `prompt-plan.mjs` und `identities.mjs` fuehrten 39 bzw.
  17 als Zahl. Jetzt: 40 Rollen (neuer Rollentext) und `DEFAULT_IDENTITIES.length`
  statt einer Kopie.

**Neue Gate-Suiten**

- `contract-fields` (11): `purpose` fehlt/leer/gesetzt, jedes Katalogfeld
  geprueft, neues Feld geprueft, Befund ohne Problem, zwei Stufenlisten.
- `external-roles` (9): alle vier externen Rollen haben Dateien und keinen
  Manager, `dispatch_job` weist sie ab, `factory_enqueue` (MCP) und
  `POST /api/jobs` nehmen sie oben an, eine Rolle ohne Datei wird mit 400
  `feld: role` abgewiesen. Gate 35 -> 37, nativeSum 2415 -> 2435.

**Geprueft**

- `npm test`: Exit 0, `pass=851 fail=0 skip=0 not_run=0`, `run=complete`,
  `GATE pass`.
- `npm run test:docs`: Exit 0. `npm run test:deep`: Exit 0, `run=complete`,
  `GATE pass`, kein Skip; `metrics.json` aus diesem Lauf adoptiert.
- Zur Entscheidung Sonde: **keine**. Der Stub-Transport deckt den Store
  (`capabilities.mjs`, ENETUNREACH), der geschlossene Port deckt die Route
  (`session-api`, `lmstudio` -> 502 `capabilities.unreachable`).

**Nicht angefasst:** Level, XP, Preise, Gewichtung; keine Suite abgeschaltet,
keine Schwelle gesenkt, kein `try/catch` um einen echten Fehler.

