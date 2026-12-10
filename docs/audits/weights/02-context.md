# Kontext-Gewichtung: Notizen, Digest, Kompression, Tokenbudgets

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Phase: Research (read-only), Bereich 02 von 06.
Repo-Stand: 2026-12-06, Branch `freebuff/c8d34f2db26444a2097a3358`.
Alle Aussagen mit `file:line`. Was nicht existiert, steht ausdrücklich als **existiert nicht** da.

---

## 1. Welche Gewichte/Score-Werte auf Notizen, Berichten, Nachrichten, Job-Ergebnissen liegen

### 1.1 Session-Notizen (der einzige echte Kontext-Gewichtungspfad)

| Signal | Ort | Formel / Werte | Range | Decay |
|---|---|---|---|---|
| Statusgewicht | `factory/lib/session-repo.mjs:13-19` | `complete=1`, `complete_with_warnings=0.8`, `partial=0.55`, `blocked=0.4`, sonst `0.2` | 0.2–1.0 | **keiner** |
| Explizites Gewicht | `factory/lib/session-repo.mjs:209-212` | `clamp(Number(weight),0,1)`; nur wenn `weight` gesetzt und finit | 0–1 | **keiner** |
| DB-Default | `factory/lib/db.mjs:241` | `weight REAL NOT NULL DEFAULT 0.5` | 0.5 | – |
| Notizkörper | `factory/lib/session-repo.mjs:200-206` | `summary.slice(0,900)` + bis zu 3 Evidence-Pfade; Gesamt `.slice(0, MAX_NOTE_BYTES=1600)` | 1600 **Zeichen**, nicht Bytes | – |
| Gespeicherte Bytes | `factory/lib/session-repo.mjs:216` | `Buffer.byteLength(body,'utf8')` | korrekt Bytes | – |
| Release-Distill | `factory/lib/release-service.mjs:730-739` | hart `weight: 1` | 1.0 | – |
| Release-Self-Improvement | `factory/lib/release-service.mjs:748-757` | hart `weight: 0.9`, Status `partial` bei Fehlern | 0.9 | – |
| Job-Note beim Abschluss | `factory/lib/orchestrator.mjs:1204-1216` | `status` des Jobs → `statusWeight`; **kein** explizites Gewicht | 0.2–1.0 | – |

Wichtig: Es gibt **keine** nachträgliche Neubewertung. Ein Job, der `complete` meldet und später von `red-team`/`crosscheck` widerlegt wird, behält `weight=1.0`. Es gibt kein `updated_at`, kein `supersedes`, kein `relevance`-Feld in `session_notes` (`factory/lib/db.mjs:235-245`). Die Aussage „gewichtet" im README beschreibt genau diese eine, statische Status-Abbildung – nicht mehr.

### 1.2 Was gewichtet wird und was nicht

- **Gewichtet:** terminale Job-Ergebnisse (Contract-Summary + max. 3 Evidenzpfade) landen als Note.
- **Nicht gewichtet, nicht in Notizen:** Nutzernachrichten (`job_inbox`), Zwischenberichte (`mission_reports`), Board-Kommentare, `read_job_result`-Ausgaben. Belege: `factory/lib/orchestrator.mjs:203-228` (Inbox), `factory/lib/mission.mjs:156-176` (Reports), `factory/lib/board-context.mjs:64-107` (Board-Nachträge). Diese Kanäle haben **kein** Gewicht und keinen Eintrag im Digest.
- **Digest-Relevanz:** `sessionDigest` liest **alle** Notizen der Session, unabhängig von Rolle, Mission oder aktuellem Job (`factory/lib/session-repo.mjs:121-128`). Ein Editor bekommt die Notizen des Test-Agenten, ein Reviewer die des Planers. Es gibt keinen Rollen-/Scope-Filter.

### 1.3 Benachbarte Gewichtungssysteme (Abgrenzung, nicht mein Bereich)

- Modell-Pool-Gewicht `0..10`, Bonus `(w-1)*0.03`: `factory/lib/routing-policy.mjs:110-113`, `factory/lib/model-catalog.mjs:157-173`.
- Gelernte Modell-Vektoren (quality/reliability/speed/efficiency/availability, `alpha=0.3`): `factory/lib/routing-policy.mjs:5-16`, `factory/lib/model-router.mjs:231-253`.
- Diese beiden sind **nicht** mit den Notizgewichten verbunden. Drei Skalen (0–10, 0–1 gelernt, 0–1 Notiz) ohne gemeinsame Normalisierung.

---

## 2. Exakte Byte-/Token-Budgetmathematik

### 2.1 Konstanten

- `DEFAULT_BUDGET=64000` B, `MAX_NOTE_BYTES=1600` **Zeichen**, `MAX_DIGEST_BYTES=32000` B: `factory/lib/session-repo.mjs:9-11`.
- Budget-Klammer `512..256000` B: `factory/lib/session-repo.mjs:21-24`.
- `config.sessionBudgetBytes=64000`, `config.sessionContextBytes=16000`, `contextMaxBytes=4000000`, `maxSteps=6`, `contractRetries=2`: `factory/config.json`.
- Konservative Capability: `maxInputTokens=24576`, `bytesPerToken=3`, `outputReservation=8192`: `factory/lib/model-capabilities.mjs:5-20`; `capabilityInputBytes = maxInputTokens * bytesPerToken`: `factory/lib/model-capabilities.mjs:267-273`.

### 2.2 Prompt-Assembly (ein Job)

1. `hardLimit = min(config.contextMaxBytes||∞, capabilityInputBytes | contextWindow*3)`, mind. 512 B: `factory/lib/orchestrator.mjs:808-814`.
2. `trimContext(job, hardLimit)` prüft `taskBytes+contextBytes <= hardLimit`; sonst Kopf 40 % / Ende 60 % plus Marker: `factory/lib/orchestrator.mjs:669-685`.
3. `systemContent = roleText + contractReminder`; `systemBytes`: `factory/lib/orchestrator.mjs:834-837`.
4. `promptLimit = hardLimit - systemBytes`: `factory/lib/orchestrator.mjs:838`.
5. `basePrompt = routeUserPrompt(job,'')` (Auftrag, Kontext, Workspace, Freigaben, **Board-Digest**, Thread); `available = promptLimit - basePromptBytes - 64`: `factory/lib/orchestrator.mjs:839-841`.
6. `sessionLimit = min(config.sessionContextBytes||16000, floor(promptLimit*0.2), floor(capabilityInputBytes*0.2), available)`, sonst keine Session: `factory/lib/orchestrator.mjs:852-868`.
7. `prompt = fitPromptText(routeUserPrompt(job, sessionText), promptLimit)` – **erneute** Kürzung, diesmal Kopf behalten: `factory/lib/orchestrator.mjs:877-878`, `690-697`.
8. `remaining = hardLimit - systemBytes - prompt.bytes`; Inbox auf `60 %` von `remaining`; `reportBudget = remaining - inboxBytes - 900`: `factory/lib/orchestrator.mjs:879-895`.
9. `used = systemBytes + prompt.bytes + resumeBytes + inboxBytes`; `used > hardLimit` → `context_overflow`: `factory/lib/orchestrator.mjs:908-920`.

### 2.3 Digest-Packing

`sessionDigest` (`factory/lib/session-repo.mjs:103-143`):

- Limit = `min(row.budget_bytes, limitBytes, 32000)`, mind. 256 B.
- Header wird notfalls auf `limit-12` Bytes gekürzt.
- Notizen werden `ORDER BY weight DESC, created_at DESC, rowid DESC` gelesen (`:121-123`).
- Zeile: `- [role w=0.50] body`, Kosten = Zeilenbytes + 1.
- Passt eine Zeile nicht, wird sie **komplett übersprungen** (`dropped += 1; continue`), nicht gekürzt (`:126-134`).
- Rückgabe: `{text, bytes, budget, dropped, notes, missing}` – **keine Notiz-IDs**.

Pruning (`factory/lib/session-repo.mjs:179-195`): solange `SUM(bytes) > budget`, wird `ORDER BY weight ASC, created_at ASC, rowid ASC` gelöscht. Gespeicherte Bytes zählen nur den Body, nicht den Zeilen-Header → Session kann formal unter Budget liegen und der Digest trotzdem Notizen verwerfen.

### 2.4 Was still verschwindet oder doppelt im Prompt steht

| Befund | Beleg |
|---|---|
| Board-Digest und Session-Digest stehen **hinter** Auftrag/Kontext. `fitPromptText` behält den Kopf. Bei Platzmangel fliegt der Board-Digest zuerst raus – mit generischem Marker, ohne Angabe, dass „BOARD-PFLICHT" fehlt. | `factory/lib/board-context.mjs:44-62`, `factory/lib/orchestrator.mjs:690-697` |
| Resume-Bericht: `resumeNote` hängt `DEIN AUFTRAG`, `SCOPE`, `ABNAHME` und die „erfinde nichts"-Instruktion **hinten** an; `fitPromptText` schneidet das Ende ab. Ausgerechnet Scope/Abnahme gehen zuerst verloren. | `factory/lib/orchestrator.mjs:111-127`, `899-903` |
| `delegationReport` rechnet Budget in **Zeichen** (`text.length`), `reportBudget` ist in **Bytes**. Deutsche Umlaute: bis 2 Byte/Zeichen → Bericht überschreitet das Budget, wird danach hart gekürzt. | `factory/lib/orchestrator.mjs:99`, `895` |
| Inbox wird `ORDER BY created_at ASC` zusammengebaut und dann kopfbehalten gekürzt → die **neueste** Nutzerkorrektur fällt zuerst weg. | `factory/lib/orchestrator.mjs:203-228`, `890-892` |
| `trimContext` genehmigt `task+context` bis `hardLimit`; derselbe Text steckt danach im Prompt, zusätzlich System/Digest/Board/Resume. Effektiv doppelte Anrechnung desselben Budgets; der Overflow-Guard fängt es erst nach der Kürzung. | `factory/lib/orchestrator.mjs:669-672`, `838-841`, `908-920` |
| Contract-Retry hängt `assistant`-Antwort + Korrektur an `messages`, ohne sie in `used` zu zählen; jeder Retry kann das Modellfenster sprengen. | `factory/lib/orchestrator.mjs:1064-1072` vs. `908-920` |
| Tool-Loop: jedes Tool-Ergebnis wird mit `JSON.stringify(...).slice(0, 30000)` angehängt, ohne Kontextprüfung; `contextFits` wird nur beim **Fallback**-Provider geprüft. | `factory/lib/llm.mjs:140-170`, `310-360` |
| Abschluss-Metrik `contextFits(lastModel, content.length)` misst die Antwortlänge, nicht den Kontext. | `factory/lib/llm.mjs:375-381` |
| Missionshistorie: pro Vorstufe `stageOutputs` bis 8000 Zeichen, dann `cutMarked(...,4000)` pro Stufe, alles im `task`, der nicht gekürzt wird. Bei 6 Vorstufen sind das bis ~24k Zeichen plus aktueller Prompt. | `factory/lib/mission.mjs:68-78`, `305-310`, `336-362` |
| Notiz-Duplikate: jede Job-Note wiederholt die Contract-Summary, die im Job-Result und im Delegationsbericht erneut steht. Kein Dedupe, keine Ähnlichkeitsprüfung. | `factory/lib/session-repo.mjs:198-206`, `factory/lib/orchestrator.mjs:84-107` |
| Verworfene Digest-Notizen bleiben in SQLite, sind aber über **keine** API lesbar; `GET /api/sessions/:id` liefert nur den Digest. | `factory/server.mjs:302`, `factory/lib/session-repo.mjs:135-142` |
| Notiz-`slice(0,1600)` ist zeichenbasiert; bei Umlauten/CJK sind das bis ~3200 Byte und damit mehr als `MAX_NOTE_BYTES` verspricht. | `factory/lib/session-repo.mjs:11`, `206` |

**Existiert nicht:** Embeddings, Vektorsuche, semantische Dedupe, Rerank im Kontextpfad. Die Capability-Registry *deklariert* `embeddingDimensions` (`factory/lib/model-capabilities.mjs:188-190`, `factory/lib/db.mjs:206`), aber es gibt keinen Embedding-Aufruf, keine Vektortabelle für Notizen und keinen Cosine-Pfad. `search_code` ist Substring-/Regex-Suche (`factory/lib/tools.mjs:428`).

---

## 3. Failure Modes (mit Evidenz)

1. **Recency-Bias bei Gleichstand.** Digest sortiert `weight DESC, created_at DESC`; alte Entscheidung mit `weight=1.0` verliert gegen neue `1.0`-Notiz. Genau der Fall, den `test/sessions.mjs:43-64` nicht prüft (dort 1.0 vs. 0.1). Alte, tragende Entscheidung kann still verdrängt werden.
2. **Starvation durch Massenware.** Jeder erfolgreiche Sammler-Job erzeugt eine `1.0`-Note. 40 „complete"-Sammler verdrängen die eine Architekturentscheidung, wenn sie neuer ist. Kein Rollen-/Scope-Filter, kein Per-Rollen-Cap.
3. **Statische Gewichte.** Kein Decay, keine Abstrafung widerlegter Ergebnisse, keine Belohnung bestätigter Evidenz. `weight` ist ein Status-Label, kein gelerntes Signal.
4. **Evidenz zählt nicht.** `complete` ohne Evidence bekommt 1.0; `complete` mit 3 Datei-/Zeilenbelegen ebenfalls. Evidence wird nur angehängt, nicht bewertet.
5. **Budget-Mismatch.** Zeichen gegen Bytes (`delegationReport`), Body-Bytes gegen Zeilen-Bytes (Pruning vs. Digest), `task+context` doppelt, Retry-Historie ungezählt, Tool-Output ungebremst.
6. **Stille Verluste an falscher Stelle.** Kopfbehaltene Kürzung entfernt Board-Pflicht, Scope, Abnahme und Omissions-Marker; der Prompt sieht vollständig aus.
7. **Nicht adressierbare Verluste.** `dropped` ist nur eine Zahl. Keine Notiz-ID im Digest, kein Read-Back. Der Grundsatz „kein stiller Informationsverlust" gilt für Job-Ergebnisse (`read_job_result`, `factory/lib/tools.mjs:185-205`), **nicht** für Notizen.
8. **Doppelte Tokenzählung.** Retry-Prompt enthält den vorherigen Contract erneut; Digest enthält Summary, die im Resume-Bericht erneut steht.
9. **Token-Schätzung ist Bytes/3.** `bytesPerToken=3` ist konservativ, aber kein Tokenizer; für Code/JSON deutlich daneben. `tokenCountMethod: 'utf8-bytes/3'` ist ehrlich deklariert, wird aber nirgends für Notizkosten benutzt.

---

## 4. Welche Signale es gibt – und welche fehlen

**Vorhanden (messbar):**
- `session.context`-Trace mit `bytes`, `budget`, `notes`, `dropped`: `factory/lib/orchestrator.mjs:869-876`.
- `context.prompt` mit `systemBytes`, `promptBytes`, `totalBytes`, `limit`, `trimmed`, `sessionBytes`, `resumeBytes`, `inboxBytes`: `factory/lib/orchestrator.mjs:930-944`.
- `context.overflow`, `job.resume_skipped`, `context_trim`: `factory/lib/orchestrator.mjs:828-831`, `906`, `913-919`.
- Contract-Erfolg/Retry pro Job: `factory/lib/orchestrator.mjs:1064-1072`; `job.contract`-Trace.
- Testabdeckung: Budgetgrenzen und ein einziger „wichtiger" Survivor (`factory/test/sessions.mjs:58-67`), Rebudget (`factory/test/rotation.mjs:154-191`), Capability-Rebudget (`factory/test/capabilities.mjs:291-296`).

**Fehlt:**
- Notiz-IDs und verworfene IDs im Digest/API.
- Pro-Notiz-Score und Rangliste (warum diese Note, warum nicht jene).
- Kennzahl „hochwertige Note verworfen" (weight ≥ 0.8).
- Verhältnis `droppedBytes / totalBytes`.
- Ob ein Manager verworfene Ergebnisse per `read_job_result` nachgeladen hat (Tool-Call-Trace existiert, Auswertung nicht).
- Zusammenhang Kontextzusammensetzung → Contract-Validität (kein Join `context.prompt` ↔ `job.contract`).
- Tool-Loop-Wachstum (Prompt-Bytes pro Schritt).
- Resume-Bericht tatsächlich gekürzt? (`context.prompt.trimmed` bezieht sich nur auf den Basis-Prompt.)
- Kein Audit-Report der Kompression (nur Trace-Events).

---

## 5. Vorschlag: ein normalisierter Kontext-Gewichtsvektor

Ziel: **eine** Formel, additive DB-Spalten, keine neue Abhängigkeit, keine Embeddings nötig. Minimal-invasiv, testbar.

### 5.1 Dimensionen (je 0..1)

| Dimension | Formel | Default |
|---|---|---|
| `outcome` | bestehendes `statusWeight` | 0.2–1.0 |
| `recency` | `0.5 ** (ageMs / halfLifeMs)`, `halfLifeMs=12h` (config `noteHalfLifeMs`) | 0–1 |
| `evidence` | `min(1, 0.35 + 0.25 * evidenceCount + 0.15 * hasScopeAcceptance)` | 0.35–1.0 |
| `relevance` | `1.0` gleiche Rolle oder `orchestrator`; `0.75` gleiche Mission/Stage; `0.4` sonst | 0.4–1.0 |
| `novelty` | `1.0` erster Treffer; `0.5` normalisierter Body-Hash schon gesehen; `0.3` gleiche Rolle + gleicher Summary-Präfix | 0.3–1.0 |

`score = 0.30*outcome + 0.25*recency + 0.20*relevance + 0.15*evidence + 0.10*novelty`

Packing: `density = score / max(1, estimatedTokens)`; sortiere nach `score DESC, density DESC`; kürze die **letzte** passende Note auf den Restplatz (mit Marker) statt sie ganz zu verwerfen. Header-Reserve 200 B.

### 5.2 Token statt Bytes

`estimatedTokens = ceil(Buffer.byteLength(text,'utf8') / capability.bytesPerToken)` mit demselben `capabilityInputBytes`-Pfad (`factory/lib/model-capabilities.mjs:267-273`). Persistiere `session_notes.tokens` additiv (`factory/lib/db.mjs`, `ensureColumn`) und `cost_score`. Die Bytes bleiben für das harte Limit maßgeblich; Token sind die Gewichtungsgrundlage.

### 5.3 Eskalation

| Stufe | Bedingung | Aktion |
|---|---|---|
| `ok` | `dropped=0` | nichts |
| `warn` | `dropped>0` | Prompt-Marker mit Anzahl + Bytes; Trace `session.digest_gap` |
| `escalate` | `droppedHighValue>0` (score ≥ 0.8) oder `droppedBytes > 50 %` | Marker nennt Notiz-IDs; neues Read-Back `read_session_note` (Manager-Tool) bzw. `GET /api/sessions/:id/notes?ids=`; `mission_reports`-Eintrag „Kontext unvollständig" |
| `fail` | `prompt.used > hardLimit` nach Assembly | bestehendes `context_overflow`, aber mit Ursachenaufschlüsselung (Retry/Tool/Session) |

### 5.4 Verbesserung sichtbar machen

Neues Trace-Event `context.digest` mit `{sessionId, jobId, role, limitBytes, usedBytes, notes, dropped, droppedHighValue, droppedBytes, topScores:[{noteId,role,score,bytes}], vectorVersion}`. Dazu ein Read-Modell `GET /api/sessions/:id/digest?explain=1` (nur lesend), das Rangliste und Ausschlussgründe liefert. Kennzahl: `high_value_drop_rate` pro 100 Jobs und `resume_contract_valid_rate`; beides aus vorhandenen Events aggregierbar.

### 5.5 Umsetzung (Dateien/Funktionen, konkret)

1. `factory/lib/session-repo.mjs`
   - `statusWeight` bleibt; neu `noteScore(note, ctx)` und `scoreNotes(notes, {role, missionId, now, capability})`.
   - `sessionDigest(id, limitBytes, {role, missionId, capability})` → Score-Packing, Teilstück-Kürzung, `droppedHighValue`, `topScores`.
   - `recordSessionNote` speichert zusätzlich `tokens`, `scope` (mission/stage) und `body_hash`; `MAX_NOTE_BYTES` konsequent in Bytes (`Buffer.byteLength`) prüfen.
2. `factory/lib/db.mjs`: additive Spalten `tokens INTEGER`, `body_hash TEXT`, `mission_id TEXT`, `stage TEXT`, `score REAL`; Index `(session_id, score, created_at)`.
3. `factory/lib/orchestrator.mjs`
   - Prompt-Reihenfolge: System → Scope/Abnahme → Auftrag → Session-Digest → Resume-Bericht → Inbox → Board (Board **vor** optionalen Anhängen, nicht als Erstes geopfert).
   - `trimContext` darf `task+context` nicht mehr separat genehmigen; ein Budget, eine Rechnung.
   - Retry-Nachrichten in `used` aufnehmen oder vorher kürzen (`fitPromptText` auf Retry-Historie).
   - Kürzung Ende-behalten für Resume/Inbox (neueste Korrektur bleibt).
4. `factory/lib/llm.mjs`: kumulierte `messages`-Bytes pro Schritt prüfen; bei Überschreitung älteste Tool-Ergebnisse durch Marker ersetzen; `contextFits(lastModel, JSON.stringify(messages).length)` statt `content.length`.
5. `factory/lib/tools.mjs`: `read_session_note` für Manager (gleiche Subtree-/Session-Prüfung wie `read_job_result`).
6. `factory/server.mjs`: `GET /api/sessions/:id/notes` (limit/offset/ids) und `?explain=1` am Digest.
7. `factory/test/sessions.mjs`: neue Fälle – alter `1.0`-Entscheid überlebt 40 neue `1.0`-Notizen; Evidenz schlägt Status; Duplikat wird abgewertet; `droppedHighValue` und ID-Read-Back; Teilstück-Kürzung; Byte-Grenze mit Umlauten.
8. `factory/test/delegation-loop.mjs`: Resume-Bericht mit Scope/Abnahme überlebt Kürzung; Inbox-Neuestes überlebt.
9. Doku: `README.md` „Kontext ist endlich", `factory/README.md` Sessions, `todo.md` mit Belegen – Formel, Eskalation, Grenzen.

**Bewusste Grenzen:** keine Embeddings im ersten Schritt (Kosten, Modellabhängigkeit); `relevance` bleibt rollen-/missionsbasiert; `novelty` ist Hash-/Präfix-basiert, keine Semantik. Ein Vektor-/Rerank-Pfad ist ein späteres, eigenes Gate und braucht zuerst `embeddingDimensions`-Fähigkeiten im Pool (`factory/lib/model-capabilities.mjs:188`).

---

## Audit (Phase Research)

### User-Aufgabe
Weight-System untersuchen: was wie gewichtet wird, welchen Sinn die Gewichte haben, wie Verbesserungen sichtbar werden, was übersehen wird, wie eskaliert wird, wonach bewertet wird – inklusive tokenbasierter Skills/Prompts und Typografie-Muster; Research über 6 parallele Agenten, Main-Agent ist Editor.

### Ergebnis letztes Audit (keins)
Kein vorheriges Audit in dieser Phase. Referenz sind die offenen Punkte aus `todo.md`: fehlender Live-Provider-Lauf, UI-Mission visuell ungeprüft, Docker/Chromium-Umgebungsgrenzen.

### 10 Kategorien 0.00–10.0

1. **Scope-Treue — 9.00.** Nur der zugewiesene Kontext-/Digest-/Budgetbereich, read-only, keine Quellcode-Änderung. Kein Abschweifen in Routing oder UI.
2. **Code-/Faktenlage — 9.00.** Jede Behauptung mit `file:line`; nicht existierende Embeddings/Read-Backs ausdrücklich als fehlend benannt.
3. **Gewichtungs-Konsistenz — 3.50.** Drei unverbundene Skalen (Pool 0–10, Modellvektor 0–1, Notiz 0–1), Notizgewicht ist nur ein Status-Label ohne Decay, Evidenz oder Rollenbezug.
4. **Messbarkeit — 2.50.** Nur `dropped`-Zahl und Byte-Traces; keine Notiz-IDs, keine High-Value-Verluste, kein Join Kontext→Contract-Erfolg.
5. **Risiko/Regression — 4.50.** Der Vorschlag ist additiv, aber Reihenfolgeänderung im Prompt und Score-Packing ändern bestehende Prompt-Inhalte; ohne neue Tests ist ein stiller Verlust wahrscheinlich.
6. **Doku-Aktualität — 5.50.** README/`todo.md` behaupten „gewichtet, budgetiert" korrekt, dokumentieren aber weder Formel noch Verlustpfade; `kompression/README.md` ist ein fremdes Archiv.
7. **Testbarkeit — 6.00.** Budgetgrenzen und ein Survivor sind getestet; Ranking-Qualität, Alterung, Duplikate, Byte-/Zeichen-Mismatch und Retry-Budget nicht.
8. **Betriebsnutzen — 5.00.** Der Digest funktioniert für kleine Sessions; bei parallelen Schwärmen dominiert Massenware, und Verluste sind nicht nachladbar.
9. **Wartbarkeit — 5.50.** Klare kleine Dateien, aber Budgetlogik ist über `session-repo`, `orchestrator`, `mission`, `llm` verteilt und mischt Zeichen/Bytes.
10. **Produktvision — 3.00.** „Gewichtung als System" existiert nicht: kein gemeinsamer Vektor, keine Eskalation, keine lernende Rückkopplung, keine Vektorisierung.

**Bewertung: 5.40 / 10.00.** Solide Budgetdisziplin, aber die Gewichtung ist ein Etikett, kein System. Die gefährlichsten Punkte sind stille Verluste an tragender Stelle (Scope/Abnahme/Board) und nicht nachladbare Notizen.

### Schwellenwert für PR/Merge
- **PR-Freigabe für die Umsetzung:** ≥ 7.00 Durchschnitt, keine Kategorie < 5.00, alle 9 Umsetzungspunkte mit Test fallbar.
- **Merge-Freigabe:** ≥ 8.00 Durchschnitt, Kategorien 3, 4, 7, 10 je ≥ 7.00, `npm run test:sessions`, `test:delegation`, `test:missions` grün, `docs` und `todo.md` aktualisiert. Kein Merge auf Basis von „sollte passen".

### Umsetzungsaufträge zur Abnahme
1. `session-repo.mjs`: `noteScore`/`scoreNotes`, Score-Packing mit Teilstück-Kürzung, `droppedHighValue`, `topScores`; `MAX_NOTE_BYTES` als Byte-Grenze; Zusatzfelder `tokens`, `body_hash`, `mission_id`, `stage`.
2. `db.mjs`: additive Spalten + Index; Migration idempotent, Bestandsdaten mit Default-Score.
3. `orchestrator.mjs`: eine Budgetrechnung (kein Doppelzählen von `task+context`), Retry-/Tool-Historie im Budget, Ende-behalten für Resume/Inbox, Board nicht als Erstes opfern, Eskalationsmarker mit Notiz-IDs.
4. `llm.mjs`: Schritt-Budget für `messages`, Tool-Ergebnis-Verdrängung mit Marker, korrekte `contextFits`-Metrik.
5. `tools.mjs` + `server.mjs`: `read_session_note`/`GET /api/sessions/:id/notes` und `?explain=1`.
6. Tests: 6 neue Fälle in `test/sessions.mjs`, 2 in `test/delegation-loop.mjs`; je ein Negativfall (Manipulation der Score-Formel wird rot).
7. Trace/API: `context.digest` mit Rangliste und Ausschlussgründen; Doku in `README.md`, `factory/README.md`, `todo.md`.

**Nicht abgenommen, solange:** verworfene High-Value-Notes ohne ID/Read-Back verschwinden, Resume-Scope durch Kürzung verloren gehen kann oder `dropped` nur als Zahl existiert.
