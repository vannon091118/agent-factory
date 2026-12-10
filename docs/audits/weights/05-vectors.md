# Gewichtung 05 — Vektorisierung, Embeddings, Retrieval

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: 2026-12-06. Read-only Recherche am Baum `/workspace/chats/c8d34f2db26444a2097a3358`.
Alle Aussagen unten sind am Code geprüft; nicht vorhandene Dinge sind ausdrücklich als
„existiert nicht" markiert.

> Split-Hinweis (2026-12-06): Die `todo.md:NNN`-Angaben unten beziehen sich auf den
> Stand **vor** dem TODO-Split; die zitierten Abschnitte stehen jetzt in
> `MILESTONES.md`.

## 1. Was existiert wirklich?

### 1.1 Der „Vektor" im Routing ist **kein** Embedding

`factory/lib/routing-policy.mjs:5` definiert fünf benannte Dimensionen:

```
VECTOR_DIMENSIONS = ['quality', 'reliability', 'speed', 'efficiency', 'availability']
```

Das ist ein **Bewertungsvektor** (Rating-Vektor), kein Text-Embedding. Er wird aus
Job-Ergebnissen gelernt (`factory/lib/model-router.mjs:225-280`, EWMA mit `alpha = 0.3`,
`model-router.mjs:247-251`), als JSON-Text in `model_scores.vector` gespeichert
(`factory/lib/db.mjs:165`) und über `vectorScore()` gewichtet
(`routing-policy.mjs:78-83`, Default-Gewichte `0.4 / 0.22 / 0.12 / 0.08 / 0.18`,
`routing-policy.mjs:15-21`). Kein Kosinus, keine Ähnlichkeit, keine Textsuche.

**Namenskollision:** Wer „Vektorisierung" sagt, muss in diesem Repo ab jetzt sagen,
welcher der beiden Vektoren gemeint ist. `README.md` (Root) spricht von
„Gewichtung 1 … 10", `factory/README.md:163-168` von „Vektor aus Qualität …".
Ein semantischer Vektor daneben braucht einen eigenen Namen, sonst wird die Doku
zur Falle.

### 1.2 Embedding/Rerank existieren nur als deklarierte Fähigkeitsfelder

- `factory/lib/model-capabilities.mjs:16-17` → `embeddingDimensions: null`,
  `supportsRerank: null` im konservativen Default.
- `model-capabilities.mjs:188-191` → fehlende Werte landen in `unknownFields`.
- `factory/lib/capability-cache.mjs:24-25` liest/schreibt sie aus `model_capabilities`
  (`factory/lib/db.mjs:206-207`).
- **Alle 12** Provider-Profile in `factory/providers/index.json` setzen beide Felder auf
  `null` (geprüft: `grep -c` → 12× `null`, 0× echter Wert).
- `factory/test/capabilities.mjs:152` **erwartet** diese `null`-Werte als `unknownFields`.

Ergebnis: Es gibt keinen einzigen Codepfad, der `/embeddings` aufruft, einen Vektor
erzeugt, speichert, vergleicht oder zum Reranken benutzt. `factory/lib/llm.mjs` ruft
ausschließlich Chat-Completions. `todo.md:878` bestätigt das offen:
„Mission 3/4: adaptive Compression, Embedding/Rerank … Nur Roadmap, keine
Implementierung und keine Golden-/E2E-Nachweise."

### 1.3 `search_code` ist rein lexikalisch und nicht gerankt

`factory/lib/tools.mjs:395-440`: Regex (`new RegExp(pattern,'i')`, bei Syntaxfehler
escaped) über Dateien, max. 4000 gescannte Dateien, 400 KB je Datei, max. 80 Treffer.
Treffer sind Strings `pfad:zeile: text` in **Walker-Reihenfolge**. Es gibt keinen
Relevanzscore, keine Sortierung, kein Stemming, keine Synonyme, kein FTS. Ein
`search_code` nach „Gewichtung" findet keine Datei, die nur „weight" schreibt.

### 1.4 Kein Vektor-Index, keine Vektor-Tabelle

`factory/lib/db.mjs` enthält `model_scores`, `provider_models`, `model_capabilities`,
`jobs`, `sessions`, `threads`, `missions` — aber keine Tabelle für Textvektoren und
keinen Index. Es gibt kein `sqlite-vec`, kein `pgvector`, keine externe Vektor-DB.

## 2. Constraints, die die Lösung vorgeben

| Constraint | Beleg | Konsequenz |
|---|---|---|
| Node ≥ 24, `node:sqlite` | `package.json` engines, `factory/lib/db.mjs` | kein ORM, kein nativer Treiber |
| **Keine Runtime-Dependencies** | `package.json`: nur `devDependencies.@playwright/test` | keine npm-Vektorlib, kein `onnxruntime`, kein `@xenova/transformers` |
| Alpine-Container, `USER node` | `factory/Dockerfile:1-14` | kein `npm install`, kein Build-Toolchain, kein Modell-Download |
| Offline-Betrieb / Keys optional | `README.md` „Provider-Keys … lokale Konfiguration" | Embedding-API darf nicht Pflicht sein |
| SQLite ohne Vektor-Index | `db.mjs` | Ähnlichkeit ist O(n)-Scan; nur für kleine Korpora (Session-Notizen, Prompts) vertretbar |
| Deterministische Tests | `factory/test/*` | Zufalls-Embeddings oder Provider-Calls sind als Gate unbrauchbar |

**Geprüft in dieser Umgebung (Node v24.22.1, `node:sqlite`):**

```
fts5: OK            (CREATE VIRTUAL TABLE … USING fts5; MATCH + rank)
json_each: OK
cos(): OK           (SQLite-Mathematikfunktionen vorhanden)
loadExtension: function   (vorhanden, aber .so muss mitgeliefert werden → hier nicht nutzbar)
```

Damit sind **FTS5 und SQL-Mathematik ohne jede Dependency verfügbar**. `sqlite-vec`
wäre technisch ladbar, aber ein natives Binary, das weder im Image noch offline
vorhanden ist — für dieses Repo keine Option.

## 3. Ehrliche Bewertung: Bringt das hier überhaupt etwas?

### 3.1 Wo Ähnlichkeit wirklich zahlt (3 Stellen)

1. **Session-Digest-Auswahl.** Sessions sammeln gewichtete Notizen, der Digest muss in
   ein Byte-Budget passen (`README.md` „Kontext ist endlich", `factory/README.md:168-172`).
   Heute entscheidet eine Gewichtung, *welche* Notizen hineinpassen. Ähnlichkeit
   zwischen aktueller Aufgabe und Notiz ist das fehlende Signal: eine alte, hoch
   gewichtete Notiz über ein anderes Thema verdrängt sonst die relevante neue.
   Nutzen: hoch, Risiko: mittel, Korpus: klein (10²–10³).
2. **`search_code`-Reranking.** Lexikalisch exakt treffen, semantisch nachordnen.
   Nutzen: mittel. Achtung: Code ist identifier-lastig; Embeddings sind bei
   `chooseRoute`/`rebuildSessionBudget` schlechter als Regex. Nur als **Zusatz**,
   nie als Ersatz.
3. **Delegations-Dedupe.** `factory/lib/dispatch.mjs` dedupliziert heute über
   Parent/Rolle/Session. Zwei Jobs mit gleichem Ziel in anderer Formulierung bleiben
   doppelt. Ähnlichkeit der Task-Texte würde das finden. Nutzen: mittel, aber
   Fehlalarm erzeugt blockierte Arbeit — nur als Warnung, nie als automatischer Skip.

### 3.2 Wo es Cargo Cult wäre

- **Modell-Routing.** Der Rating-Vektor lernt bereits aus echten Ergebnissen pro
  Aufgabenklasse. Ein Text-Embedding der Aufgabe sagt nichts über Modellqualität; ein
  Modell hat auch keinen Embedding-Vektor, mit dem man ihn vergleichen könnte. Ein
  „passt semantisch zu GPT" ist Zahlenmystik und würde die harten Filter
  (Pool, Kontext, RPM/TPM, Key) nur verwässern.
- **Skill-/Prompt-Gewichtung.** Relevanz eines Skills ist eine Auswahl-, keine
  Ähnlichkeitsfrage. Ein Embedding über 20 Skill-Dateien ist teurer als ein
  Stichwort-Index und intransparenter.
- **Typografie/UI.** Keine sinnvolle Vektoranwendung. „Schriftgewicht" ist ein
  CSS-Wert, kein Distanzmaß.

**Fazit:** Vektoren sind hier ein **Tie-Breaker für Textauswahl**, kein neues
Gewichtungssystem. Wer sie als Kern des Weight-Systems verkauft, baut eine Blackbox
auf ein Problem, das noch keine Messgröße hat.

## 4. Failure Modes einer naiven Vektor-Schicht

1. **Dimensions-/Methoden-Mix.** 256-dim Hash-Vektor gegen 1536-dim Provider-Vektor
   vergleichen → Kosinus liefert Zufall, kein Fehler. Braucht harte
   Kompatibilitätsprüfung, sonst „funktioniert" es lautlos falsch.
2. **Stale Embeddings.** Notiz geändert, Vektor alt → Ranking bevorzugt veralteten
   Inhalt. Braucht `text_hash` + Recompute oder Ignore.
3. **Kosten/Latenz.** Embedding-Call pro Turn und pro Notiz; bei Fallback-Providern
   ohne Embedding-Endpoint fällt das System um. Muss ohne Provider laufen.
4. **Stiller Qualitätsverlust.** Kosinus ersetzt exakten Treffer: `rebuildSessionBudget`
   wird nicht mehr gefunden, weil „Budget" semantisch„Limit" ist. Lexikalischer
   Kanal darf nicht abgeschaltet werden.
5. **Nicht testbar.** Float-Rauschen macht Goldens zerbrechlich; Provider-Embeddings
   sind nicht reproduzierbar. Ohne deterministische Methode kein Gate.
6. **Datenabfluss.** Repo-Inhalte an einen Embedding-Provider schicken ist ein
   Datenschutz- und Key-Problem, das dieses Projekt bewusst vermeidet.
7. **O(n)-Scan wächst.** 100k Notizen × 256 dims × 4 Byte = 100 MB pro Query, ohne
   Index. Deckel und Scope nötig.
8. **Score-Vermischung.** Ein Ähnlichkeitsbonus, der groß genug ist, um Ranking zu
   drehen, ist ein verstecktes Qualitätsurteil. Deckeln (siehe unten), im Trace
   ausweisen, sonst ist `model_scores` nicht mehr erklärbar.

## 5. Vorschlag: minimale, deterministische Vektor-Gewichtung mit Lexik-Fallback

Kein Dienst, kein npm-Paket, kein natives Modul, keine Änderung an
`model_scores.vector`.

### 5.1 Neue reine Datei `factory/lib/semantic.mjs`

```js
export const HASH_METHOD = 'hash-v1'
export const HASH_DIMENSIONS = 256

tokenize(text)                  // lowercase, camelCase/snake_case splitten, Stopwoerter, 3-Gramme optional
hashEmbed(text, {dimensions})   // Feature-Hashing (FNV-1a) -> Float32Array, L2-normalisiert, deterministisch
cosine(a, b)                    // 0..1, 0 bei Nullvektoren
similarity(a, b)                // cosine, sonst Jaccard der Tokenmengen (Fallback)
compatible(a, b)                // method + dimensions muessen gleich sein
buildTextVector(text)           // { method, dimensions, vector, textHash }
```

Eigenschaften: gleicher Text → gleicher Vektor, auf jeder Maschine, ohne Netz.
Kollisionen sind bei 256 Dimensionen und kleinen Korpora tolerierbar; sie werden
nicht als Qualität verkauft.

### 5.2 Schema (additiv, `CREATE TABLE IF NOT EXISTS`)

```sql
CREATE TABLE IF NOT EXISTS text_vectors (
  scope       TEXT NOT NULL,           -- 'session-note' | 'job-task' | 'skill'
  ref         TEXT NOT NULL,           -- session_note.id / job.id / skill-Name
  method      TEXT NOT NULL,           -- 'hash-v1' | '<provider>:<embedding-model>'
  dimensions  INTEGER NOT NULL,
  text_hash   TEXT NOT NULL,           -- sha256(normalisierter Text + method + dimensions)
  vector      BLOB NOT NULL,           -- Float32Array little-endian, dimensions*4 Bytes
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (scope, ref)
);
CREATE INDEX IF NOT EXISTS idx_text_vectors_method ON text_vectors(scope, method, dimensions);
```

`vector` als BLOB, nicht JSON: 4 Byte/Dimension statt ~20, keine Parse-Kosten.
Ein Provider-Vektor (falls je vorhanden) bekommt eine andere `method` und wird
**nie** gegen `hash-v1` verglichen (`compatible()`).

### 5.3 Scoring-Formel (deckelt bewusst)

```
semanticBonus = clamp(cosine - 0.5, -0.5, 0.5) * 2 * 0.05    // max ±0.05
finalScore    = baseScore + semanticBonus
```

- 0.5 ist „unähnlich/neutral"; erst darüber gibt es Bonus, darunter Abzug.
- ±0.05 liegt **unter** dem bestehenden Gewichtsbonus (Gewicht 10 = +0.27,
  `routing-policy.mjs:114-117`) und unter `capacity * 0.18`. Ähnlichkeit kann
  also nur Gleichstände brechen, keine harten Filter und keine Nutzerpräferenz
  aushebeln.
- `reasons.semantic = { method, cosine, bonus, fallback: bool }` im Trace. Ohne
  diesen Eintrag ist der Score nicht auditierbar.

### 5.4 Fallback und Degradation

- Kein Vektor / inkompatibel / stale / `text_hash` abweichend → `similarity()`
  nutzt Token-Jaccard. Gleiche API, gleicher Deckel, `fallback: true`.
- Provider-Embeddings später: `embed(text)` optional über einen explizit
  konfigurierten Provider; Fehler → Hash-Vektor, niemals Throw im Jobpfad.
- Einmalige Recompute-Migration: Vektoren werden lazy beim ersten Zugriff gebaut,
  nicht beim Daemon-Start über alle Notizen.

### 5.5 Teststrategie (`factory/test/semantic.mjs`, eigener `npm`-Script)

1. **Determinismus:** zweimal `buildTextVector` auf gleichem Text → byte-identisch.
2. **Golden:** fester Text → fester Vektor-Hash (nicht die Floats, sondern
   `sha256(vector)`), damit Refactors auffallen.
3. **Kompatibilität:** `hash-v1/256` gegen `hash-v1/512` und gegen
   `provider:x/1536` → `compatible() === false`, `similarity()` → Fallback, kein Throw.
4. **Stale:** Text ändern → `text_hash` mismatch → Vektor wird neu gebaut, alter
   Rang verschwindet (Mutationsbeweis, kein Selbstbestätigungstest).
5. **Ranking-Fixture:** 5 Notizen, eine semantisch passend ohne Stichwort,
   eine lexikalisch passend aber themenfremd; semantisch muss die richtige gewinnen,
   lexikalisch allein die falsche.
6. **Deckel:** maximaler Bonus ≤ 0.05; ein Kandidat mit Gewicht 10 schlägt weiterhin
   einen semantisch perfekten Kandidaten mit Gewicht 1.
7. **Negativ:** zwei themenfremde Texte → kein Bonus (cosine ≤ 0.5), kein Abzug unter
   `-0.05`.

### 5.6 Reihenfolge der Einführung

1. `semantic.mjs` + `test/semantic.mjs` (rein, ohne DB) — kleinster nutzbarer Schnitt.
2. `text_vectors` + Lazy-Index nur für `session-note` (Session-Digest).
3. Trace-Feld `reasons.semantic` in `routing-policy.mjs` (Tie-Breaker), **nicht**
   in `model_scores.vector`.
4. Erst danach `search_code`-Reranking und Dedupe-Warnung — beide brauchen eigene
   Negativtests, sonst blockieren Fehlalarme Arbeit.

**Explizit nicht Teil des Vorschlags:** semantische Kompression, Embedding-Pflicht,
Vektor-DB, Modell-Routing per Ähnlichkeit, Änderung der 1–10-Gewichte.

## Audit (Phase Research)

### User-Aufgabe

Gewichtungssystem untersuchen: was wie gewichtet wird, wo Gewichte Verbesserung
sichtbar machen, was übersehen wird, wie eskaliert und wonach bewertet wird; dabei
Vektorisierung/Gewichte als nutzbares System prüfen, inkl. Skills/Prompts (Token) und
Typografie; Recherche in 6er-Batches, Editor sammelt nicht selbst Kontext.

### Ergebnis letztes Audit

Keins (erste Phase, keine vorherigen Findings).

### 10 Kategorien (0.00–10.0)

1. **Scope-Treue — 9.00.** Nur der Vektor-/Retrieval-Teil, keine Fremdänderungen;
   Abgrenzung zu Routing/Session/Typografie ausdrücklich benannt.
2. **Code-/Faktenlage — 9.50.** Jede Behauptung mit `file:line`; „existiert nicht"
   klar markiert; FTS5/`cos()`/`loadExtension` real ausgeführt, nicht behauptet.
3. **Gewichtungs-Konsistenz — 8.50.** Bonus ±0.05 ist gegen bestehende Terme
   (`capacity 0.18`, `weightBonus 0.27`) begründet; Namenskollision „Vektor"
   erkannt, aber noch nicht im Code aufgelöst.
4. **Messbarkeit — 7.50.** Golden-/Ranking-/Deckel-Tests definiert; echter
   Qualitätsgewinn (Digest-Trefferquote) ist noch keine Metrik im Repo.
5. **Risiko/Regression — 8.00.** Nur additiv, Fallback, kein Provider-Zwang;
   O(n)-Scan und Stale-Risiko benannt, Deckel fehlt noch im Code.
6. **Doku-Aktualität — 8.00.** `factory/README.md:152-168` und `todo.md:878`
   zitieren den Ist-Stand korrekt; die neue Doku ist noch nicht geschrieben.
7. **Testbarkeit — 9.00.** Deterministische Hash-Methode, Mutationsbeweis,
   Negativtests; kein Provider-Call im Gate.
8. **Betriebsnutzen — 7.00.** Nutzen klar auf 3 Stellen begrenzt; Session-Digest
   ist der einzige sofort messbare Gewinn.
9. **Wartbarkeit — 8.50.** Eine reine Datei, ein Schema, ein Trace-Feld, keine
   Dependency; BLOB-Format und Methoden-Guard verhindern Wildwuchs.
10. **Produktvision — 8.00.** „Gewicht als erklärbares System" wird gestützt,
    nicht durch eine Blackbox ersetzt; semantische Kompression bewusst vertagt.

### Bewertung

**Durchschnitt 8.30 / 10.00.** PR/Merge-Schwelle: **≥ 8.00 im Durchschnitt und
keine Kategorie < 7.00** — erfüllt. Freigabe nur für Schritt 1–2 (reine Datei +
Session-Notiz-Index), nicht für `search_code`-Reranking oder Dedupe.

### Umsetzungsaufträge zur Abnahme

1. `factory/lib/semantic.mjs`: `tokenize`, `hashEmbed`, `cosine`, `similarity`,
   `compatible`, `buildTextVector`; deterministisch, ohne Import aus `lib/db.mjs`.
2. `factory/test/semantic.mjs` + `package.json`-Script `test:semantic`; die sieben
   Prüfungen aus 5.5, inkl. Golden-Hash und Mutationsbeweis.
3. `factory/lib/db.mjs`: `text_vectors` additiv, Index; keine Änderung an
   `model_scores`.
4. `factory/lib/semantic-index.mjs`: `upsertTextVector`, `getTextVector`,
   `rankBySimilarity` mit `text_hash`-Invalidierung und Lazy-Build.
5. `factory/lib/routing-policy.mjs`: `reasons.semantic` + Bonus **nur** als
   Tie-Breaker, Deckel 0.05, Fallback-Flag; `test/routing-matrix.mjs` um
   „Gewicht 10 schlägt Semantik 1.0" erweitern.
6. `factory/README.md` + Root-`README.md`: Abschnitt „Zwei Vektoren" — Rating-Vektor
   (`model_scores`) vs. Textvektor (`text_vectors`), mit Abgrenzung und Fallback.
7. `todo.md`: Punkt `Mission 3/4 … Embedding/Rerank` auf den tatsächlichen Stand
   ziehen (Hash-Vektor + Session-Index ja, semantische Kompression nein).
