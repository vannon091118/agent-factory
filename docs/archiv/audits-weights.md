# Archiv — Weight-Audits (2026-12-06)

Historischer Beleg der sechs Research-Berichte und des Phasen-Audits zum
Gewichtssystem. Keine Pflichtwahrheit: die Aussagen gelten fuer den Baum vom
2026-12-06/07. Was heute gilt, steht in `docs/weights.md`,
`docs/SYSTEMBESCHREIBUNG.md` und `docs/ARCHITEKTUR.md`; offene Arbeit steht in
`todo.md`. Die Originaldateien sind mit diesem Schnitt ersetzt worden.

## docs/audits/weights/01-routing.md

Frage: welche Zahl im Router ist ein Gewicht, wie entsteht der Score, wo luegt er.
Befund: fuenf Dimensionen mit Gewichten 0.40/0.22/0.12/0.08/0.18, dazu additive
Terme; `weightBonus` reichte von -0.03 bis +0.27, `loadPenalty` war unbegrenzt,
der Score nicht auf [0,1] normiert. 15 Failure Modes belegt, darunter: 429/401
wurden als Modellfehler gelernt, `waiting` als Qualitaet 0.55, der Fallback nach
rohem Gewicht sortiert, keine Sample-Historie, keine Gewichts-Attribution.
Uebernommen: sechs Dimensionen inklusive `contractValidity`
(`factory/lib/routing-policy.mjs`), Ledger zaehlt Job-Ergebnisse statt
Provider-Versuche (`factory/lib/job-ledger.mjs`), `weight_history` und
`report-weights`. Offen: benannte Pools mit eigenem Gewicht je (Pool, Modell),
Rezenz der Strafen statt Lebenszeitzaehler.

## docs/audits/weights/02-context.md

Frage: was wiegt eine Session-Notiz, wie wird der Digest gepackt, was faellt still weg.
Befund: Notizgewicht war ein Status-Label (`complete` 1.0 bis sonst 0.2), ohne
Decay, ohne Evidenz- oder Rollenbezug; Zeichen gegen Bytes, `task+context`
doppelt gerechnet, kopfbehaltende Kuerzung entfernte Scope, Abnahme und
Board-Pflicht zuerst; verworfene Notizen waren ueber keine API lesbar.
Uebernommen: `noteScore` mit Gewicht 0.75, Rezenz 0.15, Evidenz 0.10 und
`droppedHigh` fuer verworfene Notizen ab 0.8 (`docs/SYSTEMBESCHREIBUNG.md`,
`factory/lib/session-repo.mjs`). Offen: Read-Back verworfener Notizen,
Token- statt Byte-Kosten, eine einzige Budgetrechnung.

## docs/audits/weights/03-skills-prompts.md

Frage: was kosten Rollen, Skills und Tool-Schemas als Prompt-Token.
Befund (Bytes/4, kein Tokenizer): 151.458 B assemblierte Systemprompts fuer 28
Rollen, 39.552 B Tool-Schemas, `skill/output-contract.md` allein 25,2 % davon.
Drei P0-Widersprueche: Editor lud einen Skill, der Schreiben verbietet; der
Contract-Skill forderte kein `board` und erzeugte damit Exit 95; der
Atomizer-Platzhalter war escaped. `contractRetries` war falsch dokumentiert.
Uebernommen: `output-contract.md` fordert `board`, `unified-diff.md` verbietet
dem Editor das Schreiben nicht mehr, Retry-Zahl korrigiert, `promptPlan` misst
Rollen und Skills (`factory/lib/weighting.mjs`). Offen: hartes Prompt-Budget im
Rollenaufbau, Byte-Budget fuer das Board-Digest.

## docs/audits/weights/04-typography-ui.md

Frage: traegt Typografie Hierarchie, und zeigt die UI das Gewicht ehrlich.
Befund: drei Schriftgewichte, neun Groessen, elf Laufweiten, null Tokens;
`<b>` war an sechs Stellen 400 und an anderen 500. Kontrast `#5f615c` 3.14:1
und `#6d6f68` 3.87:1 fielen durch AA. Das Label `5×` behauptete einen Faktor,
den die Formel nie hatte; der gelernte Score war in der UI unsichtbar.
Uebernommen: siebenstufige Skala `--fs-*`, `--fw-1..3`, `--track-*`,
`--num-tabular`, `--faint` auf 4.54:1, ehrliches Label `5 · +0.12`
(`preferenceLabel()`). Offen: visuelle Abnahme im Browser, Score-Historie im
Drawer.

## docs/audits/weights/05-vectors.md

Frage: gibt es Embeddings, Vektorsuche oder Rerank — oder nur den Namen.
Befund: der „Vektor" im Routing ist ein Bewertungsvektor aus Job-Ergebnissen,
kein Text-Embedding; alle 12 Provider-Profile setzten `embeddingDimensions` und
`supportsRerank` auf `null`; es gab keine Vektortabelle, kein Kosinus, kein
Rerank. Vorschlag: deterministischer Hash-Vektor als additiver Tie-Breaker mit
Deckel 0.05, zuerst nur fuer Session-Notizen. Uebernommen: die Namensregel
(Bewertungsvektor vs. Textvektor) und die Grenze „keine Embedding-Pflicht".
Nicht uebernommen: `semantic.mjs`, `text_vectors`, Rerank — weiter Roadmap.

## docs/audits/weights/06-evaluation.md

Frage: was wird tatsaechlich durchgesetzt, und was ist nur Prosa.
Befund: `evidence.minItems` war 0, `verdict: block` stoppen nichts, das
Release-Gate startete keine Tests, Serienfehler ueber Jobs zaehlten nicht;
gleichzeitig fehlten Regret, Reject-Rate, Kontextverlust und Kosten als
abgeleitete Kennzahl. Uebernommen: `factory/lib/metrics.mjs` mit
`routeRegret`, `contractRejectRate`, `contextLossRate`, `tokensPerJob`,
`weightImpact`, `factory/report-weights.mjs`, `weight_history`,
`evidenceProblem()` mit `datei:zeile`-, Realpath- und Baumgrenzen-Pruefung
(`factory/lib/domain/contract.mjs`). Offen: `routing.degraded`-Trace,
`quality_drift`-Report, `costOfJob()`.

## docs/audits/weights/PHASE-1.md

Frage: traegt der gebaute Schnitt die Research-Befunde — Bewertung, nicht Forschung.
Ergebnis: 8.30/10, PR-Schwelle erfuellt, Merge verweigert, weil der volle Lauf
mit `gh` und Chromium fehlte und die Rotation-Fixtures auf der Baseline rot
waren. Uebernommen: eine Registry (`factory/lib/weighting.mjs`), eine
Praefaktformel, `metrics.mjs`, `weight_history`, `docs/weights.md` mit P0/P1/P2,
`planSystemPrompt()` im Rollenaufbau, ehrliches UI-Label. Offen aus A1–A8: A3
Read-Back verworfener Notizen, A4 Circuit-Breaker je Modell, A6 visuelle
Typografie-Abnahme, A7 alternde Strafen; A5 und A8 nur teilweise belegt.
