# Gewichte

Dieses Dokument ist die eine Wahrheit über Gewichte. Es ersetzt keine
Testausgabe und keine Codezeile; es sagt, welche Zahl was bedeutet, wie man
sieht, dass eine Änderung geholfen hat, und was ausdrücklich nicht gewichtet
ist.

Stand: 2026-12-07. Weicht dieser Stand vom Code ab, ist der Code die Wahrheit
und dieses Dokument der Fehler.

## P0 — Vision

Ein Gewicht ist eine **Entscheidung mit Beweis**, keine Dekoration. Wer ein
Modell bevorzugt, eine Notiz für wichtig hält oder einem Prompt-Block Platz
gibt, muss drei Fragen beantworten können:

1. **Was bedeutet die Zahl?** Einheit, Bereich, Neutralwert — nicht „10 ist
   irgendwie stark“.
2. **Was hat sie bewirkt?** Vorher/Nachher mit Stichprobe, nicht ein Toast
   „gespeichert“.
3. **Wann eskaliert sie?** Eine Schwelle ohne Verbraucher ist Prosa.

FACTORY hat vorher an fünf Stellen gewichtet, ohne dass eine Stelle von der
anderen wusste: Routing-Vektor, Pool-Gewicht 0–10, Session-Notizgewicht,
Byte-Budget und Contract-Retries. Das war kein System, das war ein
Zahlenzoo mit getrennten Käfigen.

## P1 — Mechanik

### Die fünf Skalen

| Skala | Einheit | Bereich | Neutral | Besitzer | Verbraucher |
| --- | --- | --- | --- | --- | --- |
| `vector` | Bewertung | 0–1 | 0.5 | `model_scores.vector` | `vectorScore()` |
| `pool` | Präferenz | 0–10 | 1 | `provider_models.weight` | `preferenceBonus()` |
| `note` | Vertrauen | 0–1 | 0.5 | `session_notes.weight` | `noteScore()` |
| `promptTier` | Budgetanteil | 0–1 | 0 | `promptPlan()` | `promptPlan()` |
| `typography` | Schnittstufe | 400–600 | 400 | `theme.css` | `--fw-1..3` |

Die Registry steht in `factory/lib/weighting.mjs` (`WEIGHT_SCALES`). Wer eine
neue Gewichtung einführt, trägt sie dort ein; ohne Eintrag existiert sie für
den Report nicht.

### Routing

- Der gelernte Vektor hat seit S4 **sechs** Dimensionen: Qualität,
  Zuverlässigkeit, Geschwindigkeit, Effizienz, Verfügbarkeit und
  **Contract-Gültigkeit** (Defaults 0.36/0.198/0.108/0.072/0.162/0.10).
- Quelle der Scores ist das **Job-Ledger** (`jobs`), nicht der Provider-Versuch:
  ein 429 auf Route A ist kein Ergebnis für Modell A, ein fertiger Job auf Route B
  genau eines für B. `factory/lib/job-ledger.mjs` aggregiert, `recordJobOutcome()`
  schreibt den absoluten Stand, `rebuildModelScores()` baut alle Zeilen neu auf.
- `contractValidity` = 1 − Anteil Jobs ohne gültigen Contract. Die Rate selbst
  (`contractRejectRate`) steht in `modelScores()` und im API-Payload; sie als
  eigene Vektor-Dimension zu speichern wäre falsch, weil jede Dimension dieses
  Vektors „höher ist besser“ bedeutet.
- Beim Einbau wurde jede Scope-Gewichtung um den Contract-Anteil gleichmäßig
  skaliert (Summe bleibt 1): `orchestration` 0.14, `review` 0.12, `coding` 0.10,
  `test`/`planning`/`general`/`publish` 0.08, `research` 0.06. Kein Scope wurde
  still umpriorisiert; die Reihenfolge der übrigen Dimensionen bleibt erhalten.
- Eine Zeile ohne Ledger-Basis ist keine gelernte Wahrheit: der Rebuild entfernt
  sie. Der inkrementelle Pfad (`recordJobOutcome`) und der Rebuild schreiben
  denselben absoluten Wert.
- Das Pool-Gewicht ist eine **Präferenz**, kein Faktor: `(w − 1) × 0.03`,
  also −0.03 bis +0.27. „10×“ war eine Lüge der Oberfläche und steht dort
  nicht mehr.
- Die UI zeigt `5 · +0.12`, `1 · neutral`, `0.5 · −0.01`, `0 · aus`.
- 5xx eskaliert auf den nächsten Kandidaten der Router-Rangfolge
  (`routing.fallback`, Grund `server_error`). 401/403/429 rotieren wie bisher über den
  Key-Pool. `model-router.mjs` entscheidet, `llm.mjs` führt nur aus: eine zweite
  Providerliste oder eine zweite Sortierung nach Rohgewicht gibt es nicht.

### Kontext

`sessionDigest()` rankt Notizen nach `noteScore()`:

```
0.75 × Gewicht + 0.15 × Rezenz (Halbwertszeit 7 Tage) + 0.10 × Evidenz
```

Damit verliert eine alte, tragende Entscheidung nicht mehr automatisch gegen
eine neue Notiz mit gleichem Gewicht, und ein belegter Befund schlägt eine
unbelegte Behauptung. Verdrängte Notizen mit Gewicht ≥ 0.8 werden als
`droppedHigh` gezählt — das ist die Zahl, die vorher niemand gesehen hat.

### Prompt und Tokens

`estimateTokens(bytes) = ceil(bytes / 4)` ist die einzige Schätzung im Haus.
`promptPlan()` verteilt ein Budget auf drei Ebenen:

| Ebene | Anteil | Inhalt |
| --- | --- | --- |
| P0 | 35 % | Mission, Scope, Abnahme, Contract |
| P1 | 35 % | Rollenauftrag |
| P2 | 30 % | Skills |

Der Plan ist deterministisch (Tier, dann Priorität, dann Reihenfolge) und
meldet jeden verworfenen Block mit Grund. **Board- und Session-Kontext sind
keine Prompt-Tier:** sie liegen im User-Prompt und werden dort über
`sessionDigest`-Bytes und `capabilityInputBytes` gegen das Modell-Input-Budget
gekappt. Eine vierte Tier dafür wäre ein zweites Budget für dieselbe Größe —
sie wurde gestrichen, nicht scheinbar verdrahtet.

### Eskalation

Schwellen stehen in `ESCALATION` und werden von `escalationLevel()` gelesen:
`ok` → `warn` → `escalate` → `fail`.

| Kennzahl | warn | eskalieren | fail |
| --- | --- | --- | --- |
| Contract-Ablehnungen | 5 % | 15 % | 30 % |
| Routing-Regret | 0.05 | 0.15 | 0.30 |
| Kontextverlust | 20 % | 40 % | 60 % |
| Hochwertige verworfene Notizen | 1 | 3 | 10 |
| Fehlerdruck eines Modells | 0.35 | 0.60 | 0.80 |
| Contract-Retries | 1 | 2 | 3 |

## P2 — Stand und Beweis

### Umgesetzt in diesem Schnitt

- `factory/lib/weighting.mjs`: Registry, `preferenceBonus/Label`,
  `noteScore`, `promptPlan`, `ESCALATION`, `weightCoverage`.
- `factory/lib/metrics.mjs`: Regret, Contract-Ablehnungsrate,
  Kontextverlust, Tokens je Job, Vorher/Nachher-Wirkung.
- `factory/report-weights.mjs`: read-only Report (`npm run weights:report`,
  `--json`, `--since=`, `--scope=`).
- `weight_history` (SQLite): jede echte Präferenzänderung wird append-only
  protokolliert. Ohne diese Zeitreihe gäbe es kein Vorher/Nachher.
- Session-Digest nutzt `noteScore` und meldet `droppedHigh`.
- Pool-Gewicht in der UI ehrlich beschriftet; `/ui/weights.js` liefert
  dieselbe Definition in den Browser, keine Kopie.
- Typografie: drei Schnitt-Tokens (`--fw-1..3`), `<b>`-Regeln vereinheitlicht,
  Kontrast von `#5f615c`/`#6d6f68` auf `--dim` angehoben.
- Prompt-Verträge korrigiert: Atomizer-Platzhalter wurde literal injiziert,
  `output-contract.md` forderte kein `board` (Exit 95 nach Skill-Vorlage),
  `unified-diff.md` verbot dem Editor das Schreiben, Retry-Zahl war falsch.

### Belege

```bash
npm run test:weights      # 41 deterministische Prüfungen
npm run test:sessions     # Digest-Rang und Budget
npm run test:models:ui    # ehrliches Label im Drawer
npm run test:routing      # unveränderte Rangfolge
npm run weights:report    # echter Report auf der lokalen DB
npm run benchmark:weights -- --yes   # drei serielle Proben, echter Provider
```

Der volle `npm test` läuft am 06.12.2026 mit dem parallelen Runner (4 Worker).
Den aktuellen Stand (Wandzeit, Totals, Gate, Rotation) nennt der
[Messblock](audits/testkette/runner-messung.md), maschinenlesbar in
[`metrics.json`](audits/testkette/metrics.json). Die 214 s des seriellen Laufs
sind die historische Baseline. Der Gate-String dieses Messstands lautet
`fail: mission, mission.release_ready, mission.release_evidence`. Die damals
genannte Ursache „kein Git-Remote" ist überholt: ohne Remote wird der Push als
`skipped` verbucht, statt die Mission zu blockieren
(`factory/lib/release-service.mjs:302`: „Kein Git-Remote konfiguriert; lokal
abgeschlossen"). Ein Lauf mit echtem GitHub-Remote bleibt unbelegt; `gh` und
Chromium fehlen in dieser Umgebung und bleiben geprobte Umgebungslücken.
Der frühere 429-Verdacht war eine veraltete Testannahme (siehe
`MILESTONES.md`). Gesamtzahlen stehen nur im Messblock; der Gewichtsteil meldet
`weights=41/41` (`EXPECTED.weights` in `factory/test/suites.mjs`).
Messung und Logs: `docs/audits/testkette/runner-messung.md`.

### Benchmark (echter Lauf, 2026-12-06)

`npm run benchmark:weights -- --yes` startet gegen einen laufenden Daemon drei
Proben à zwei Jobs, **seriell** mit 60-s-Cap: neutral (1/1), kalibriert (besser
10, schlechter 1), fehlkalibriert (schlechter 10, besser 1). Die Entscheidung
kommt aus der `jobs`-Tabelle (Status + Contract), nicht aus dem Retry-Ledger
`model_scores`.

| Modell | Jobs | Erfolg | Tokens/Job | ms/Job |
| --- | --- | --- | --- | --- |
| `nemotron-3.5-super-vl-120b-a12b` | 17 | 15/17 (88.2 %) | 3788.8 | 18768 |
| `nemotron-3.5-lightning-30b-a3b` | 7 | 4/7 (57.1 %) | 5707.1 | 49385 |

| Phase | Erfolg | Tokens/Job | ms/Job | Router-Wahl |
| --- | --- | --- | --- | --- |
| neutral (1/1) | 1/2 | 6063 | 42068 | `lightning`: 2 |
| kalibriert (10/1) | 2/2 | 3175 | 19930 | `super`: 2 |
| fehlkalibriert (1/10) | 1/2 | 6108 | 43772 | `lightning`: 2 |

Ergebnis: Ein Gewicht von 10 auf dem schlechteren Modell kippt die Wahl
tatsächlich; +0.27 ist kein Placebo. Kalibriert halbiert die Dauer (−52.6 %),
hebt die Erfolgsrate um 50 Prozentpunkte und senkt die Tokens um 47.6 %
gegenüber neutral.

Der unbequeme Befund aus diesem Messstand: **neutral routet falsch**, obwohl
die Job-Evidenz klar für `super` spricht. Damals bewertete der gelernte Vektor
Provider-Versuche (inklusive Contract-Retries) und Geschwindigkeit, nicht
Job-Erfolg; deshalb gewann das schnellere, unzuverlässigere Modell. Seit S4
liest der Vektor Job-Ergebnisse (`factory/lib/job-ledger.mjs`) statt Versuche.
Der Benchmark wurde nach diesem Wechsel **nicht** wiederholt; „neutral routet
falsch" beschreibt deshalb den Messstand vom 06.12.2026, nicht den heutigen
Code. Nachweis: `docs/benchmarks/weights-benchmark.md` und `.json`.

### Nicht umgesetzt — ausdrücklich (Stand 07.12.2026)

- **Kein Circuit-Breaker je Modell.** 5xx eskaliert, aber ein dauerhaft
  kaputtes Modell wird nicht für N Minuten gesperrt.
- **Keine Lese-API für verworfene Notizen.** `droppedHigh` zählt sie, man
  kann sie aber nicht nachladen.
- **`promptPlan` ist nicht im Rollenaufbau.** Der Report zeigt, was ein
  Budget kürzen würde; der Prompt wird noch nicht gekürzt.
- **Keine Embeddings/Vektorsuche.** `embeddingDimensions` ist deklariert,
  alle Provider-Profile stehen auf `null`. Das ist Roadmap, kein Feature.
- **Kein visueller Typografie-Nachweis.** In dieser Umgebung fehlt Chromium;
  die CSS-Änderung ist geprüft, aber nicht angesehen.
- **Routing-Strafen altern nicht.** `errorPressure` und `peakTokens` sind
  Lebenszeitwerte. Der Vorschlag (Rezenz statt Lebenszeit) ist bewusst offen,
  weil er die Rangfolge und damit bestehende Tests ändert.
- **Inzwischen erledigt (S4): der Vektor misst Job-Erfolg, nicht
  Provider-Versuche.** Der Benchmark zeigte damals: neutral wählt `lightning`
  (57 % Job-Erfolg) gegen `super` (88 %). Quelle ist heute
  `factory/lib/job-ledger.mjs`; `recordJobOutcome()`/`rebuildModelScores()`
  stehen in `factory/lib/scoring/ledger.mjs`, `contractValidity` ist die sechste
  Dimension (`factory/lib/routing-policy.mjs`). Der Benchmark wurde nach diesem
  Wechsel nicht wiederholt.

## Abnahmeschwellen

Ein PR zum Gewichtssystem ist erst freigabefähig, wenn:

- `npm run test:weights` grün ist und die Zahl in `verify.mjs` stimmt;
- `test:sessions`, `test:routing` und `test:models:ui` grün sind;
- der Report auf einer echten DB mindestens eine Kennzahl liefert, die vorher
  nicht sichtbar war (Regret, Reject-Rate oder Gewichtswirkung);
- keine Behauptung „verbessert“ ohne `minSamplesMet: true` im Report steht;
- die offenen Punkte oben nicht als erledigt verkauft werden.

Der letzte Audit (Research-Phase, sechs Bereiche) vergab 5.35–8.55 von 10.
Schwächste Kategorie war durchgehend **Messbarkeit** (2.5–3.5). Genau die
adressiert dieser Schnitt; die Bewertung selbst bleibt Aufgabe des nächsten
Audits, nicht dieses Dokuments.

## Verbraucher der Kennzahlen (Stand P2)

Alle drei Zahlen stehen jetzt dort, wo man sie sieht: `GET /api/routing` liefert
`routeRegret`, `contractRejectRate` und `contextLossRate` als `{value, level, samples}`,
die UI zeigt sie im Key-Panel mit Level und Stichprobe, `n/a` bei fehlender Datenbasis
(nicht `0 %`). Die Werte werden aus `lib/metrics.mjs` berechnet, nicht neu erfunden; der
Report (`npm run weights:report`) rechnet mit derselben Quelle.

Zwei Eigenschaften, die man kennen muss:

- **Nur terminale Jobs** zählen in `contractRejectRate`. `queued`/`running` haben nichts
  entschieden und würden die Rate künstlich drücken.
- **Cache 3 s.** Ein frisch geschriebener Job erscheint bis zu drei Sekunden später.
  Wer sofort nach einem Write liest, sieht den alten Wert — bewusst, damit die UI nicht
  bei jedem Refresh drei Tabellen scannt.

Die Reject-Quote beschreibt, wie sauber die Contracts sind, die **ankamen**; ein Modell
ohne jeden Contract liegt bei `contractValidity 0.5` und wird über `reliability` und
`availability` bestraft, nicht über diese Dimension.

## Entschieden: kein persistenter Notiz-Decay

`session_notes.weight` bleibt der gespeicherte Wert; Rezenz und Evidenz wirken nur im
Lese-Rang (`noteScore()`, Halbwertszeit 7 Tage). Begründung, Konsequenzen und die
Bedingung für eine Neubewertung stehen in
[`docs/entscheidungen/decay-r7.md`](entscheidungen/decay-r7.md). Der Punkt
`context.note` in `weightCoverage()` steht deshalb auf `decided`, nicht auf `partial`.
