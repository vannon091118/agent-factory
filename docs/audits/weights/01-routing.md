# Weight-Audit 01 — Model Routing & Scoring

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

**Phase:** Research (read-only). **Datum:** 2026-12-06.
**Scope:** `factory/lib/model-router.mjs`, `factory/lib/routing-policy.mjs`,
`factory/lib/model-catalog.mjs`, `factory/lib/router.mjs`, `factory/lib/llm.mjs`,
`factory/lib/orchestrator.mjs`, `factory/lib/providers.mjs`, `factory/lib/db.mjs`,
`factory/lib/config-view.mjs`, zugehörige Tests.

Kein Code geändert. Jede Aussage unten hat eine Datei:Zeile. Wo etwas fehlt, steht
das ausdrücklich als „existiert nicht".

> **Nachprüfung 2026-12-07 gegen `main` (HEAD `cb4deaa`).** Research-Momentaufnahme
> vom 2026-12-06; die Zeilenanker unten gelten für den damaligen Baum und sind nach der
> Modularisierung (#17–#20) **[historisch]**. Was sich seither geändert hat:
>
> | Aussage unten | Ist auf `main` | Beleg |
> | --- | --- | --- |
> | „Pool-Score und `weight_updated_at` fehlen" | überholt | `weight_updated_at` existiert nicht mehr (heute `profile_updated_at`, `db/schema.mjs:219`); ein Modellgewicht ist in der UI pflegbar und beschriftet (`ui/config.js:61,109`) |
> | „kein Metrik-/Report-Modul" | erledigt | `factory/lib/metrics.mjs`, `factory/report-weights.mjs` |
> | „`model_scores`-Vektor mit fünf Dimensionen" | überholt | sechs Dimensionen inkl. `contractValidity` (`routing-policy.mjs:10`) |
> | „429 zählt als Modellfehlschlag" | erledigt (S4) | `job-ledger.mjs` zählt Job-Ergebnisse, nicht Provider-Versuche |
>
> Offen bleibt, was hier offen steht: **benannte Pools mit eigenem Gewicht je
> (Pool, Modell)** — 0 Treffer für `model_pools`/`model_pool_members` in `factory/`.

---

## 1. Ist-Zustand: jede Zahl, die eine Gewichtung ist

### 1.1 Persistente Gewichte

| Feld | Tabelle | Range | Default | Schreibt | Liest |
|---|---|---|---|---|---|
| `weight` | `provider_models` | 0.00–10.00, `REAL`, Schrittweite in der UI 0.5 | 1 | `upsertCatalogModel()` (`model-catalog.mjs:157`), API `POST /api/config/models` (`provider-settings.mjs:165`), UI `factory/ui/config.js:106-118` | `isRoutableModel()` (`providers.mjs:22`), `providerModel()` (`providers.mjs:351`), `rankCandidates()` (`routing-policy.mjs:110-112`), `llm.routeOptions()` (`llm.mjs:46`), UI-Label (`config.js:48-58`) |
| `pool` | `provider_models` | 0/1 | 0 | Fetch (`model-catalog.mjs:256-266`), `upsertCatalogModel()` (`:165-171`), `removeFromPool()` (`:215`) | `isRoutableModel()` (`providers.mjs:22`) |
| `stale` | `provider_models` | 0/1 | 0 | `mergeFetchedModels()` (`model-catalog.mjs:287`), Re-Add (`:169-172`) | `isRoutableModel()` (`providers.mjs:22`) |
| `enabled` | `provider_models` | 0/1, abgeleitet | 0 | `model-catalog.mjs:173`, `:297` | nur Anzeige/API; Routing nutzt `isRoutableModel()` |
| `weight` | `session_notes` | 0.00–1.00 | 0.5 | `recordSessionNote()` (`session-repo.mjs:198-218`), Release-Notizen mit 1.0 und 0.9 (`release-service.mjs:732-757`) | Digest-Reihenfolge (`session-repo.mjs:122`) und Verdrängung (`:189`) |
| Vektor `quality,reliability,speed,efficiency,availability` | `model_scores.vector` (JSON) | je 0.00–1.00 | 0.5 je Dimension (`routing-policy.mjs:7-13`) | `recordModelOutcome()` (`model-router.mjs:247-270`) | `loadScores()` (`:51-75`), `modelScores()` (`:281-301`) |

`model_scores` selbst hat **keine Historie**: pro `(scope, provider, model)` genau eine
Zeile mit EWMA-Vektor plus Lebenszeit-Zählern (`db.mjs:155-168`). Es gibt keinen
Foreign Key auf `provider_models`. Gelöscht wird keine Zeile mehr: der
Reparaturlauf `rebuildModelScores()` (`scoring/ledger.mjs:236-246`) markiert eine
Zeile ohne Ledger-Basis mit `stale = 1` und behält ihren gelernten Vektor;
`writeLedgerScore()` setzt `stale = 0` bei jeder neuen Messung. Rankende Leser
(`loadScores()`) filtern `stale = 0`, der Wert bleibt über `modelScores()` lesbar.

### 1.2 Die Dimensionsgewichte des Vektors

`DEFAULT_WEIGHTS` (`routing-policy.mjs:15-21`):

| Dimension | Gewicht |
|---|---|
| quality | 0.40 |
| reliability | 0.22 |
| speed | 0.12 |
| efficiency | 0.08 |
| availability | 0.18 |

Summe = 1.00. Der Parameter `weights` von `rankCandidates()` / `vectorScore()`
(`routing-policy.mjs:78,91`) existiert, wird aber von **keinem** Produktionsaufrufer
gesetzt; `model-router.mjs:182` ruft `rankCandidates(candidates, { scope, scores, assigned })`
ohne `weights`. Es gibt also genau **eine** Gewichtung für planning, research, coding,
test, review und publish, obwohl die Aufgabenklasse den Vektor auswählt
(`routing-policy.mjs:23-42,59-65`).

### 1.3 Die additiven Terme im Ranking

`rankCandidates()` (`routing-policy.mjs:91-148`):

```
quality        = Σ v[d] * w[d]                                  // 0..1
capacity       = freeSlots / (freeSlots + 1)                    // 0..1, * 0.18
loadPenalty    = (load / keyCount) * 0.18                       // >= 0, UNBEGRENZT
contextBonus   = min(1, contextWindow/262144) * 0.04            // 0..0.04
freeBonus      = (free || modelFree) ? 0.02 : 0                 // 0..0.02
weightBonus    = (clamp(weight,0,10) - 1) * 0.03                // -0.03..+0.27
exploration    = attempts === 0 ? 0.06 : 0                      // 0..0.06
preferredBonus = preferred ? 0.04 : 0                            // 0..0.04
hotPeak        = min(1, max(avgTokens, peakTokens)/24000)        // 0..1
hotPenalty     = hotPeak * 0.08                                 // 0..0.08
errorPressure  = min(1, failures/attempts)                      // 0..1
errorPenalty   = errorPressure * 0.10                           // 0..0.10
score          = quality + capacity*0.18 - loadPenalty - hotPenalty - errorPenalty
                 + contextBonus + freeBonus + weightBonus + exploration + preferredBonus
```

Belege: `routing-policy.mjs:98-123`. Sortierung: Score absteigend, bei Gleichstand
Provider alphabetisch (`:147`). Der Score wird auf 6 Nachkommastellen gerundet, aber
**nicht** auf [0,1] normalisiert oder geklemmt.

Maximale positive Zusatzterme außerhalb des Vektors: 0.18 + 0.04 + 0.02 + 0.27 + 0.06
+ 0.04 = **0.61** gegenüber einer Vektorspanne von 1.00. Negative Terme: bis 0.18
(hot + error) plus unbegrenzter `loadPenalty`.

### 1.4 Lernen: Sample, EWMA, Zähler

`recordModelOutcome()` (`model-router.mjs:216-277`):

```
quality      = valid ? (status==='complete' ? 1 : status==='complete_with_warnings' ? 0.8 : 0.55) : 0
reliability  = valid ? 1 : 0
speed        = clamp01(1 - ms/60000)
efficiency   = clamp01(1 - tokens/24000)
availability = rotations > 0 ? 0.25 : valid ? 1 : 0.35
alpha        = previous ? 0.3 : 1.0
next[d]      = old[d]*(1-alpha) + sample[d]*alpha
```

Belege: `model-router.mjs:237-251`. Zähler werden additiv und nie zurückgesetzt:
`attempts+1`, `valid+`, `failures+`, `total_ms+`, `total_tokens+`,
`peak_tokens = MAX(peak_tokens, tokens)` (`:255-270`).

**Aufrufpfade:**

- `recordScores()` im Orchestrator (`orchestrator.mjs:521-550`) verbucht **jeden**
  Provider-Versuch aus `result.outcomes` separat, inklusive fehlgeschlagener
  Fallback-Provider.
- `waiting`-Runden eines Managers werden ebenfalls als Sample verbucht
  (`orchestrator.mjs:1119`, Status `'waiting'`).
- Harte Jobfehler verbuchen `valid:false` mit `status:'failed'`
  (`orchestrator.mjs:1323-1332`).
- `retry_abort` verbucht bereits abgeschlossene, aber contract-invalide Versuche
  (`orchestrator.mjs:1016-1026`).

### 1.5 Eskalation (Key-/Provider-Ebene)

- 429: `learnedLimit = min(learnedLimit, rpm.length)`, Cooldown 3000 ms
  (`router.mjs:263-266`); Erfolg hebt die Grenze schrittweise um +1, sobald das
  Fenster die gelernte Grenze erreicht (`:270`).
- 401/403/429: `rotations++`; bei nur einem Key → Fallback, sonst nächster Key,
  150 ms Pause (`llm.mjs:224-243`).
- Sonstige Nicht-2xx (5xx): **kein** Fallback, 250 ms Pause und nächster Schritt
  auf derselben Route (`llm.mjs:246-260`).
- Kapazität: `keys_busy` → Fallback (`llm.mjs:166-171`); TPM-Sättigung und
  Kontext zu klein filtern nur **Nicht-Primär**-Provider
  (`model-router.mjs:138,161`; `llm.mjs:161`).
- Contract-Fehler: maximal `config.contractRetries` (Default 2) Runden auf
  derselben Auswahl, danach `invalid_contract`/Exit 95
  (`orchestrator.mjs:969,1064`; `factory/config.json:20`).

### 1.6 Zweiter, konkurrierender Ranking-Pfad

`chooseRoute()` wählt genau einmal pro Job (`orchestrator.mjs:751-783`). Danach
baut `llm.routeOptions()` die Fallback-Kette (`llm.mjs:17-60`) und sortiert
Fallback-Modelle **ausschließlich nach rohem `weight`**
(`llm.mjs:44-47`), ohne `model_scores`, ohne Kapazität, ohne Health. Der
Trace `routing.model` enthält nur `score` und `alternatives[]` mit
`{providerId, model, score}` (`model-router.mjs:198-203`); die in
`rankCandidates()` berechneten `reasons` werden verworfen.

---

## 2. Was die Mathematik falsch macht (mit Beleg)

### F1 — Skalenbruch: `loadPenalty` ist unbegrenzt, der Score nicht normiert
`loadPenalty = (load / keyCount) * 0.18` (`routing-policy.mjs:105`). 12 laufende
Jobs auf einem Key ergeben −2.16 und dominieren Qualität, Gewicht und alle Boni
zusammen. Der Score kann beliebig negativ werden; er ist damit als Kennzahl
(API, Trace, UI) uninterpretierbar. Es gibt kein `clamp`.

### F2 — Nutzergewicht kann Lernen überstimmen, ohne dass das dokumentiert ist
Gewicht 10 = +0.27 (`:112`). Ein Modell mit Vektor 0.50 und Gewicht 10 (0.77)
schlägt ein Modell mit Vektor 0.74 und Gewicht 1 (0.74). Das ist als Präferenz
vielleicht gewollt, aber nirgends steht, dass ein einziger UI-Regler 27 % der
gesamten Lernspanne entspricht. Zusätzlich sind 0.5-Gewichte erlaubt
(`config.js:58`), sodass „0.5×" wie „halb so gut" aussieht, aber nur −0.015
bedeutet.

### F3 — Kaltstart ist asymmetrisch hart
Erstes Sample: `alpha = 1` (`model-router.mjs:247`). Ein einziger 429 beim ersten
Versuch schreibt `quality=0, reliability=0, availability=0.35`; danach braucht es
bei α=0.3 rund 2 erfolgreiche Turns für die Halbwertszeit und ~5–6 für >0.7.
Ein Zufallstreffer beim Kaltstart hat umgekehrt denselben Effekt nach oben.
`exploration = 0.06` gilt nur für `attempts === 0` (`:113`) und ist danach
endgültig weg; ein einmal schlecht gestartetes Modell wird nie wieder erkundet.

### F4 — Keine Rezenz bei den Strafzählern
`errorPressure = failures/attempts` und `avgTokens` sind Lebenszeitwerte
(`routing-policy.mjs:117-120`), `peak_tokens` ist ein ewiges Maximum
(`model-router.mjs:263`). Ein einzelner 24k-Token-Prompt vor 500 Turns kostet
dauerhaft 0.08; eine schlechte Phase vor Wochen bleibt in der Fehlerquote. Der
Vektor selbst altert schnell (α=0.3), die Strafen altern **gar nicht**. Das ist
die größte konzeptionelle Inkonsistenz des Systems.

### F5 — Provider-Fehler werden als Modell-Fehler verbucht
Ein 429 ist eine Key-/RPM-Tatsache (`router.mjs:263-266`), landet aber über
`failedAttempt()` → `recordScores()` als Modell-Sample mit `valid:false`
(`llm.mjs:92-101,521-548`). Folge: `quality=0`, `reliability=0`,
`availability=0.25`, plus `errorPressure`. Derselbe Provider-Zustand wird also
dreifach bestraft, obwohl das Modell nichts falsch gemacht hat. Dasselbe gilt für
401/403.

### F6 — `waiting` wird als mittelmäßige Qualität gelernt
`status:'waiting'` fällt im Ternär auf `0.55` (`model-router.mjs:237-241`;
`orchestrator.mjs:1119`). Ein Manager, der korrekt auf Kinder wartet, wird pro
Warteschleife als „mittelmäßig" verbucht. Das verzerrt genau die Rollen
(orchestrator, department-manager, team-lead), deren Scores am meisten zählen.

### F7 — Qualität ist Contract-Validität, nicht Ergebnisqualität
`valid` kommt aus `Boolean(outcome.ok) && !contractError` (`orchestrator.mjs:538`).
Der Contract prüft Schema/Board-Pflichtfelder, nicht inhaltliche Korrektheit
(vgl. README „Wahrheit erkennen" — kann FACTORY nicht). Der Vektor lernt also
„hat ein gültiges JSON geliefert", nicht „hat das Problem gelöst". Ein Modell, das
plausibel klingenden Unsinn mit gültigem Contract abliefert, steigt im Ranking.

### F8 — Fallback-Pfad ignoriert das gesamte Lernen
`llm.routeOptions()` sortiert Fallbacks nach `weight` (`llm.mjs:46`). Sobald der
Primärprovider wegfällt, entscheidet ein statischer Regler statt des gelernten
Vektors. Die aufwendige Score-Logik aus `rankCandidates()` gilt für den ersten
Versuch, danach nicht mehr. Zwei Rangfolgen, zwei Wahrheiten.

### F9 — Primärprovider umgeht harte Filter
`!primary && capacity.tpmSaturated` (`model-router.mjs:138`) und
`!primary && contextBytes > inputBytes` (`:161`); `llm.mjs:161` prüft Kontext
nur für nicht-gepinnte Provider. Der Primärpfad darf also in ein volles
TPM-Fenster oder ein zu kleines Kontextfenster laufen und scheitert erst im Call.

### F10 — 5xx und kaputtes JSON eskalieren nicht
`if (!response.ok)` und JSON-Parse-Fehler erhöhen nur `step` und schlafen 250 ms
(`llm.mjs:246-260`, Parse-Fehler analog). Kein Provider-Fallback, kein
Circuit-Breaker. Bei `maxSteps=6` verbrennt ein dauerhaft 500er den Job, ohne dass
die günstigere Alternative je gefragt wird.

### F11 — Kontext- und Free-Bonus belohnen Modellgröße, nicht Eignung
`contextBonus = min(1, ctx/262144)*0.04` und `freeBonus = 0.02`
(`routing-policy.mjs:106-107`) sind additiv und unabhängig vom Task. Ein 262k-Modell
bekommt für einen 2k-Prompt denselben Bonus wie für eine 200k-Analyse. Der
Kontextfilter ist bereits hart (`model-router.mjs:161`); der Bonus zählt dasselbe
Merkmal ein zweites Mal.

### F12 — Aufgabenklasse ist rollenbasiert, nicht aufgabenbasiert
`classifyTask()` nimmt zuerst die Rolle (`routing-policy.mjs:59-65`). Jeder
Editor-Job — Bugfix, Doku, Refactor — landet in `coding`; jeder Crosscheck in
`review`. Die Keyword-Erkennung greift nur für unbekannte Rollen. Damit ist der
„Scope" des gelernten Vektors gröber als die Aufgabe.

### F13 — Keine Historie, keine Attribution, keine Beweisführung
`model_scores` speichert nur den aktuellen EWMA-Stand (`db.mjs:155-168`). Es gibt
keine Tabelle mit Samples, keine Zeitreihe, kein `weight_updated_at`, keine
Verknüpfung „Gewicht geändert → Outcome danach". `GET /api/model-scores`
(`server.mjs:185-186`) liefert nur den Endstand. Die UI zeigt **gar keinen**
gelernten Score (grep über `factory/ui/*.js` und `index.html` findet weder
`model-scores` noch `vector`), nur `1×…10×`. „Sieht man Verbesserungen durch
Gewichte?" — heute nein, außer man liest SQLite von Hand.

### F14 — `weight: 0` bedeutet zwei verschiedene Dinge
Auf einem Kandidaten wählt 0 nichts aus (`model-catalog.mjs:165`, Test
`pool.weight_zero_not_pooled`); auf einem Pool-Modell pausiert 0 (`:173`, Test
`pool.weight_zero_pauses`); ein Re-Add setzt 0 still auf 1 zurück (`:167`, Test
`pool.readd_resets_pause`). Das ist implementiert und getestet, aber die Semantik
ist nicht aus der Zahl ablesbar. Ein Nutzer, der „0 = aus" erwartet, bekommt beim
Re-Add „1 = neutral".

### F15 — `enabled` kann vom Routing abweichen
`enabled` ist eine abgeleitete Spalte (`model-catalog.mjs:173,297`), aber
`isRoutableModel()` prüft `pool && !stale && weight > 0` erneut
(`providers.mjs:22`). Das ist konsistent, solange jeder Schreibpfad die
Ableitung nachzieht. `removeFromPool()` setzt `enabled=0` direkt (`:215`), ohne
die Formel zu wiederholen; bei künftigen Schreibpfaden ist das eine
Auseinanderlauf-Falle.

---

## 3. Was heute messbar ist — und was fehlt

**Vorhanden:**

| Signal | Ort |
|---|---|
| Entscheidung mit Score und Alternativen | `routing.model` (`orchestrator.mjs:780-793`) |
| Key-/Modell-/Provider je Schritt | `routing.pick` (`llm.mjs:174-183`) |
| Latenz und Tokens je erfolgreichem Call | `routing.done` (`llm.mjs:285-296`) |
| Rotation mit Status | `routing.rotation` (`llm.mjs:227-235`) |
| Fallback mit Grund | `routing.fallback` (`llm.mjs:66-78,124-137`) |
| Contract-Abbruch | `routing.retry_abort` (`orchestrator.mjs:1028-1034`) |
| Endstand je Modell/Scope | `model_scores`, `GET /api/model-scores` (`server.mjs:186`), Status-Payload (`orchestrator.mjs:1759`) |
| Key-Zustand (rpm, tpm, cooldown, ok/err) | `routing`-Tabelle, `routingSnapshot()` (`router.mjs:96-125`) |
| Job-Endzustand und tatsächliches Modell | `jobs.model/provider/status/exit` (`orchestrator.mjs:1167-1180`) |

**Fehlt:**

1. **Sample-Historie** — kein Beweis, dass ein Gewicht/Score eine Verbesserung
   bewirkt hat; nur der aktuelle EWMA.
2. **Entscheidungsbegründung im Trace** — `reasons` (capacity, penalties, weightBonus)
   wird berechnet und weggeworfen (`model-router.mjs:198-203`).
3. **Provider-Health getrennt von Modell-Health** — 429/401 kontaminieren den
   Modellvektor (F5), es gibt keine Tabelle `provider_health`.
4. **Gewichts-Audit** — wer wann welches Gewicht geändert hat, fehlt
   (`provider_models` hat nur `fetched_at`).
5. **Kosten pro erfolgreichem Job** — `price_in/price_out` existieren
   (`db.mjs:178-179`), werden aber nie in eine Effizienz- oder Kostenkennzahl
   überführt; `efficiency` nutzt nur absolute Tokens.
6. **Korrelation Auswahl → Ergebnis** — der Job speichert das tatsächliche Modell,
   aber nicht, ob die *geplante* Route die bessere gewesen wäre (kein
   Counterfactual, keine A/B-Route).
7. **UI-Sichtbarkeit** — kein Score, kein Vektor, keine Gewichtshistorie im
   Leitstand.

---

## 4. Vorschlag: ein normalisiertes, auditierbares Gewichtsvektorsystem

Ziel: **jede Zahl hat eine definierte Skala, eine Summe und einen Trace.** Kein
Big-Bang; die Tabelle bleibt, die Funktionen bleiben, die Semantik wird hart.

### 4.1 Score auf [0,1] mit multiplikativen Faktoren

Statt additiver Boni mit unbounded Strafen:

```
learned    = Σ_d scopeWeights[scope][d] * v[d]            // 0..1
preference = 0.90 + 0.02*clamp(weight,0,10) + (free?0.01:0) // 0.90..1.11
capacity   = 0.85 + 0.15*(freeSlots/(freeSlots+1))          // 0.85..1.00
health     = (1 - 0.30*errorPressureRecent) * (1 - 0.20*hotPeakRecent)
load       = 1 / (1 + 0.25*(running/keyCount))
score      = clamp01(learned * preference * capacity * health * load)
```

Eigenschaften: Score ist immer [0,1]; ein Gewicht von 10 verschiebt maximal
+11 %, nicht 27 % der Gesamtskala; Strafen können den Score nie negativ machen;
`load` sättigt statt zu explodieren. `contextBonus` entfällt als Soft-Bonus —
Kontext ist ein harter Filter (`model-router.mjs:161`) und gehört nicht doppelt
belohnt.

### 4.2 Dimensionsgewichte je Aufgabenklasse

`SCOPE_WEIGHTS` als eine exportierte, getestete Tabelle (Summe je Zeile = 1):

| Scope | quality | reliability | availability | efficiency | speed |
|---|---|---|---|---|---|
| planning | 0.40 | 0.25 | 0.20 | 0.10 | 0.05 |
| research | 0.35 | 0.25 | 0.15 | 0.15 | 0.10 |
| coding | 0.35 | 0.30 | 0.10 | 0.15 | 0.10 |
| test | 0.35 | 0.30 | 0.15 | 0.10 | 0.10 |
| review | 0.45 | 0.25 | 0.15 | 0.10 | 0.05 |
| publish | 0.35 | 0.35 | 0.15 | 0.10 | 0.05 |
| general | 0.40 | 0.22 | 0.18 | 0.08 | 0.12 |

Damit wird der bereits vorhandene Parameter `weights` (`routing-policy.mjs:91`)
endlich benutzt, statt toter API zu sein.

### 4.3 Rezenz statt Lebenszeitstrafen

- Neue Tabelle `model_score_samples` (append-only): `id, at, scope, provider,
  model, status, valid, ms, tokens, rotations, vector_before, vector_after,
  score_terms(JSON), weight_at_decision`. Das ist die Beweiskette.
- `errorPressureRecent` und `hotPeakRecent` aus den letzten **N=20** Samples
  (oder EWMA α=0.2), nicht aus Lebenszeitzählern.
- `peak_tokens` bleibt als Diagnose, geht aber nicht mehr in den Score; falls
  doch, nur mit Zeitstempel und 24h-Fenster.
- Kaltstart: erstes Sample mit α=0.5 statt 1.0, und `exploration = 0.05` für
  `attempts < 3`, damit ein früher Ausreißer nicht zementiert.

### 4.4 Provider-Fakten von Modell-Fakten trennen

- 429/401/403 aktualisieren **nur** `routing`/`provider_health`, nicht
  `model_scores` (kein `quality=0` für einen Key-Fehler).
- Modellvektor nur aus tatsächlichen Completions: Contract-Ergebnis, Latenz,
  Tokens.
- `waiting` erzeugt **kein** Sample (kein `quality=0.55` für korrektes Warten).
- `status:'failed'` ohne Provider-Call (z. B. `no_pool_model`) erzeugt kein
  Modell-Sample.

### 4.5 Ein einziger Ranking-Pfad

`runJob` übergibt die vollständige, gerankte Kandidatenliste (nicht nur den
Sieger) an `chat()`. `routeOptions()` bekommt diese Liste als `routePlan` und
sortiert nicht mehr selbst nach `weight` (`llm.mjs:44-47` entfernen). Fallbacks
sind damit dieselben gewichteten Kandidaten wie der erste Versuch. Der
Primärprovider verliert seine Sonderrolle bei TPM/Kontext; die harten Filter
gelten für alle.

### 4.6 Eskalationsschwellen (explizit, nicht implizit)

1. **Key-Ebene (bleibt):** 429 → Cooldown 3 s, gelernte Grenze sinkt; 401/403 →
   Key-Rotation.
2. **Provider-Ebene (neu):** 5xx oder Timeout → nach 2 Fehlversuchen innerhalb
   von 5 Minuten Fallback auf den nächsten gerankten Kandidaten, Trace
   `routing.escalate` mit Grund.
3. **Modell-Ebene (neu):** 3 aufeinanderfolgende `route_failed`/Contract-Fehler
   innerhalb von 10 Minuten → Modell für 10 Minuten `unhealthy`, aus dem Ranking
   genommen, Re-Probe danach mit einem Versuch. Kein dauerhaftes Begraben.
4. **Contract-Retry:** zweiter Versuch darf den nächsten Kandidaten nehmen, statt
   dieselbe Route zu wiederholen; der Fehlversuch bleibt sichtbar.
5. **Gewicht:** bleibt reine Präferenz, kein Eskalationsauslöser.

### 4.7 Sichtbarkeit

- `routing.model`-Trace erweitern um `terms` (learned, preference, capacity,
  health, load, final score), `vector`, `weight`, `attempts` und die Top-3 mit
  vollen `reasons`.
- `GET /api/model-scores?history=1&scope=...` liefert die letzten Samples.
- UI: pro Pool-Modell den gelernten Score und die letzte Änderung anzeigen,
  nicht nur `1×`.
- `provider_models.weight_updated_at` + `weight_updated_by` (`ui|api`) für die
  Attribution.

### 4.8 Minimaler Change-Set (testbar, ohne Tabellenbruch)

1. `routing-policy.mjs`: `SCOPE_WEIGHTS`, multiplikative Formel, `clamp01`,
   `reasons` unverändert exportieren. Tests: Score ∈ [0,1]; Gewicht 10 schlägt
   Gewicht 1 bei gleichem Vektor um höchstens 11 %; `load=100` macht den Score
   nicht negativ; Scope-Tabelle summiert je Zeile auf 1.
2. `model-router.mjs`: `alpha` erstes Sample 0.5; `recordOutcome`-Modus
   `kind:'completion'|'wait'|'provider_fault'`; `wait`/`provider_fault`
   aktualisieren den Vektor nicht; `peak_tokens` nicht mehr in den Score.
3. `db.mjs`: additive Tabelle `model_score_samples` plus
   `provider_models.weight_updated_at`; keine Änderung an bestehenden Spalten.
4. `llm.mjs`: `routePlan` statt eigener Weight-Sortierung; 5xx-Eskalation.
5. `orchestrator.mjs`: `recordScores` filtert `waiting`/`provider_fault`;
   `routing.model`-Trace um `terms` erweitern.
6. Tests: `routing-policy.mjs` (Normierung, Scope-Gewichte), `routing-db.mjs`
   (kein Sample bei `waiting`, kein `quality=0` bei 429), `model-pool.mjs`
   (Gewichtssemantik unverändert), neuer `routing-history.mjs`
   (Sample-Zeile, Attribution, Fallback-Reihenfolge = Ranking).
7. Doku: `factory/README.md` Abschnitt „Modell-Lernen" um Formel, Skala und
   Gewichtsbedeutung ergänzen; `factory/providers/README.md` ebenso.

**Nicht** in diesem Schnitt: Embeddings/Vector-DB, semantische Suche,
Multi-Armed-Bandit mit UCB. Das ist ein eigener Scope (siehe 05-vectors.md) und
würde den hier nötigen Beweis (normierte, auditierbare Gewichte) nur verwässern.

---

## Audit (Phase Research)

### User-Aufgabe

Das Gewichtssystem untersuchen: Was wird wie gewichtet, wie viel Sinn ergibt das,
wie sieht man Verbesserungen durch Gewichte, was wird übersehen, wie eskaliert
das System, wonach wird bewertet — und wo kann das System durch bessere
Gewichtung verbessert werden. Fokus dieses Slices: Modell-Routing und Scoring.

### Ergebnis letztes Audit

`keins` (erste Phase dieses Auftrags; keine vorherige Auditdatei im Scope).

### 10 Kategorien

| # | Kategorie | Score | Begründung |
|---|---|---|---|
| 1 | Scope-Treue | 9.0 | Ausschließlich Routing/Scoring untersucht; Session-Notizgewicht nur als Schnittstelle erwähnt, nicht ausgebaut. |
| 2 | Code-/Faktenlage | 9.5 | Jede Formel und jeder Failure Mode mit Datei:Zeile belegt; fehlende Dinge ausdrücklich als „existiert nicht" markiert. |
| 3 | Gewichtungs-Konsistenz | 3.0 | Das untersuchte System selbst ist inkonsistent: unbegrenzte Strafen, ewige Zähler, zwei Ranking-Pfade, eine Dimensionstabelle für alle Scopes. |
| 4 | Messbarkeit | 2.5 | Keine Sample-Historie, keine Gewichts-Attribution, keine UI-Sicht; Verbesserung durch Gewichte ist heute nicht beweisbar. |
| 5 | Risiko/Regression | 8.5 | Read-only; Vorschlag ist additiv und testbar, kein Tabellenbruch. |
| 6 | Doku-Aktualität | 6.0 | README beschreibt EWMA und „Peak", aber nicht Skala, Formel oder Gewichtsbedeutung; UI zeigt keinen Score. |
| 7 | Testbarkeit | 7.5 | `routing-policy` ist rein und gut testbar; bestehende Tests decken aber keine Normierung, Rezenz oder Fallback-Parität ab. |
| 8 | Betriebsnutzen | 7.0 | Der Vorschlag adressiert reale Fehlentscheidungen (429→Modellstrafe, waiting→0.55, 5xx ohne Fallback), ist aber noch nicht implementiert. |
| 9 | Wartbarkeit | 7.0 | Ein Ranking-Pfad und eine Scope-Tabelle wären wartbarer als heute; der Ist-Zustand hat doppelte Sortierlogik. |
| 10 | Produktvision | 6.5 | „Gewichte als System" ist erkennbar, aber ohne Messbarkeit und UI bleibt es ein Regler mit Bauchgefühl. |

**Bewertung:** 6.6 / 10.0 (ungewichteter Mittelwert).
**Schwellenwert für PR/Merge:** ≥ 8.0 Durchschnitt **und** keine Kategorie < 6.0.
Diese Phase erreicht das bewusst nicht — sie ist Research, kein Merge-Kandidat.
Ein PR ist erst nach Umsetzung von 4.8 und grünen Tests freigabefähig.

### Umsetzungsaufträge zur Abnahme

1. **`factory/lib/routing-policy.mjs`** — `SCOPE_WEIGHTS` exportieren, Formel auf
   multiplikative Faktoren mit `clamp01` umstellen, `contextBonus` entfernen,
   `weightBonus` auf ±11 % begrenzen. Abnahme: neuer Test
   `routing.normalized_range`, `routing.weight_bounded`, `routing.scope_weights_sum`.
2. **`factory/lib/model-router.mjs`** — `alpha=0.5` beim ersten Sample;
   `recordModelOutcome({kind})` mit `completion|wait|provider_fault`; `wait` und
   `provider_fault` ändern den Vektor nicht; `peak_tokens` fliegt aus dem Score.
   Abnahme: `routing-db.waiting_no_sample`, `routing-db.429_no_quality_zero`.
3. **`factory/lib/db.mjs`** — additive Tabelle `model_score_samples` und Spalte
   `provider_models.weight_updated_at`; keine Migration bestehender Daten nötig.
   Abnahme: Daemon-Start idempotent, `GET /api/model-scores?history=1` liefert
   Zeilen.
4. **`factory/lib/llm.mjs`** — Fallback-Reihenfolge aus dem übergebenen
   `routePlan`; 5xx/Timeout nach 2 Fehlern eskaliert; Primärprovider verliert die
   Filter-Sonderrolle. Abnahme: `routing.fallback_uses_ranking`,
   `routing.5xx_escalates`.
5. **`factory/lib/orchestrator.mjs`** — `recordScores` überspringt `waiting` und
   `provider_fault`; `routing.model`-Trace enthält `terms` und Top-3-`reasons`.
   Abnahme: Trace-Assertion in `routing-live`/`routing-db`.
6. **`factory/README.md` + `factory/providers/README.md`** — Formel, Skala,
   Gewichtsbedeutung („10 = +11 %, 0 = pausiert, Re-Add = 1") und
   Eskalationsschwellen dokumentieren. Abnahme: Doku-Review gegen den Code.
7. **UI `factory/ui/config.js` + `index.html`** — gelernten Score und letzte
   Gewichtsänderung je Pool-Modell anzeigen. Abnahme: `model-pool-ui`-Check.
