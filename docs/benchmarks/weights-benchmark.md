# Gewichts-Benchmark

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: 2026-12-06T06:43:18.737Z

Drei Proben à 2 Jobs, seriell, Cap 60s pro Job, echter Provider nvidia.

## Aufbau

- A: `nvidia/nemotron-3.5-super-vl-120b-a12b`
- B: `nvidia/nemotron-3.5-lightning-30b-a3b`
- Neutral: beide Gewichte 1.
- Kalibriert: das nach Job-Evidenz bessere Modell auf 10, das schlechtere auf 1.
- Fehlkalibriert: das schlechtere Modell auf 10, das bessere auf 1.
- Seriell, damit Last den Router nicht auf das andere Modell schiebt.

## Job-Evidenz vor der Probe

| Modell | Jobs | Erfolg | Tokens/Job | ms/Job |
| --- | --- | --- | --- | --- |
| nemotron-3.5-super-vl-120b-a12b | 17 | 15/17 (88.2 %) | 3788.8 | 18768 |
| nemotron-3.5-lightning-30b-a3b | 7 | 4/7 (57.1 %) | 5707.1 | 49385 |

Besser nach Erfolg, dann Tokens, dann Dauer: **nemotron-3.5-super-vl-120b-a12b**.

## Probe

Timeout zählt als Fehlschlag; Token- und Dauer-Mittel laufen nur über Jobs mit Verbrauch.

| Phase | n | Erfolg | Tokens/Job | ms/Job | Router-Wahl |
| --- | --- | --- | --- | --- | --- |
| neutral | 2 | 1/2 (50.0 %) | 6063 | 42068 | nemotron-3.5-lightning-30b-a3b: 2 |
| calibrated | 2 | 2/2 (100.0 %) | 3175 | 19930 | nemotron-3.5-super-vl-120b-a12b: 2 |
| misfit | 2 | 1/2 (50.0 %) | 3054 | 43772 | nemotron-3.5-lightning-30b-a3b: 2 |

## Gewichtsänderungen

| Zeit | Modell | Gewicht | Quelle |
| --- | --- | --- | --- |
| 2026-12-06T06:40:51.414Z | nemotron-3.5-super-vl-120b-a12b | 10 (10 · +0.27) | manual |
| 2026-12-06T06:41:32.740Z | nemotron-3.5-lightning-30b-a3b | 10 (10 · +0.27) | manual |
| 2026-12-06T06:41:32.809Z | nemotron-3.5-super-vl-120b-a12b | 1 (1 · neutral) | manual |

## Angewandter Endstand

- nemotron-3.5-super-vl-120b-a12b: 10 (10 · +0.27)
- nemotron-3.5-lightning-30b-a3b: 1 (1 · neutral)
- Gesetzt: 2026-12-06T06:44:28.132Z

## Wie viel hat sich geändert

- Neutral → kalibriert: Erfolgsrate +50 pp, Tokens -2888 (-47.6 %), Dauer -22138 ms (-52.6 %).
- Neutral wählte das bessere Modell: nein.
- Kalibriert wählte das bessere Modell: ja.
- Fehlkalibriert (Gewicht 10 auf nemotron-3.5-lightning-30b-a3b) wählte das schlechtere Modell: ja.

## Urteil

- Das Gewicht kann die gelernte Rangfolge kippen. Ein falsch gesetztes Gewicht kostet direkt Qualität; die Kalibrierung ist kein Kosmetikschritt.
- Neutral routet falsch, obwohl die Job-Evidenz das bessere Modell kennt. Der gelernte Vektor bildet Job-Erfolg nicht sauber ab; das Gewicht ist der einzige Korrekturhebel.

## Grenzen

- 2 Jobs pro Phase, ein Provider, ein Aufgabentyp. Das ist eine Routing-Probe, keine Modellstudie.
- Der Retry-Ledger `model_scores` zählt Provider-Versuche, nicht Job-Erfolg; die Entscheidung hier nutzt bewusst die `jobs`-Tabelle.
- Ein abgebrochener Job zählt als Fehlschlag, auch wenn der Provider nur langsam war.
- Preise bleiben außen vor; der Free-Endpoint liefert keinen belastbaren Preis.

## Rohdaten

| Job | Phase | Modell | Status | Exit | Tokens | ms | Timeout |
| --- | --- | --- | --- | --- | --- | --- | --- |
| job-mxbh0ter-346ff6 | neutral | nemotron-3.5-lightning-30b-a3b | timeout | null | 0 | n/a | ja |
| job-mxbh25fz-1eb6d5 | neutral | nemotron-3.5-lightning-30b-a3b | complete | 0 | 6063 | 42068 | nein |
| job-mxbh32aa-d12b34 | calibrated | nemotron-3.5-super-vl-120b-a12b | complete | 0 | 3132 | 9535 | nein |
| job-mxbh3a30-02b498 | calibrated | nemotron-3.5-super-vl-120b-a12b | complete | 0 | 3218 | 30325 | nein |
| job-mxbh3y6v-3edc89 | misfit | nemotron-3.5-lightning-30b-a3b | timeout | null | 0 | n/a | ja |
| job-mxbh59se-b28cbb | misfit | nemotron-3.5-lightning-30b-a3b | complete | 0 | 6108 | 43772 | nein |

Maschinenlesbar: `docs/benchmarks/weights-benchmark.json`.

