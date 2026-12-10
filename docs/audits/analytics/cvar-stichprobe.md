# CVaR: Tail-Streuung und Mindeststichprobe

Gemessen am 2026-12-10 von `factory/tools/cvar-sample-size.mjs`.
Quelle: `docs/audits/analytics/cvar-stichprobe.md` (erzeugt mit `--write`), nicht von Hand gepflegt.

## Was hier gemessen wurde — und was nicht

Die 40 Zeilen entstehen durch dieselbe Buchung wie im Betrieb
(`recordAgentWorkTelemetry`), nicht durch direktes INSERT. Ohne API-Key
liefert die Fabrik keine echten Modell-Laeufe: das sind **synthetische
Laeufe durch den echten Pfad**, keine Betriebsmessung. Jeder vierte Lauf ist
schlecht, im Wechsel: gesperrt ohne Contract, gesperrt mit Contract-Feldern,
Warnung mit duennem Nachweis. Von den guten Laeufen hat jeder siebte nur
einen Evidence-Eintrag statt vier. Der Tail besteht damit aus drei
verschiedenen Werten und kann wirklich schwanken.

Stabilitaetsschwelle: `CVAR_STABILITY_EPSILON = 0.01` (ein
Prozentpunkt im schlechtesten Tail).

## Kennzahlen des Laufs

- median: 0.9200
- CVaR (Tail 10 %, 4 Zeilen): 0.095
- Messungen mit Wert: 5 von 40; davor `null` wegen Mindeststichprobe 36
- letzte Aenderung bei n=40: 0
- stabil ab n: 36

## Tabelle

| n | cvar | delta zum vorherigen n |
|---:|---:|---:|
| 1 | null | — |
| 2 | null | — |
| 3 | null | — |
| 4 | null | — |
| 5 | null | — |
| 6 | null | — |
| 7 | null | — |
| 8 | null | — |
| 9 | null | — |
| 10 | null | — |
| 11 | null | — |
| 12 | null | — |
| 13 | null | — |
| 14 | null | — |
| 15 | null | — |
| 16 | null | — |
| 17 | null | — |
| 18 | null | — |
| 19 | null | — |
| 20 | null | — |
| 21 | null | — |
| 22 | null | — |
| 23 | null | — |
| 24 | null | — |
| 25 | null | — |
| 26 | null | — |
| 27 | null | — |
| 28 | null | — |
| 29 | null | — |
| 30 | null | — |
| 31 | null | — |
| 32 | null | — |
| 33 | null | — |
| 34 | null | — |
| 35 | null | — |
| 36 | 0.095 | — |
| 37 | 0.095 | 0 |
| 38 | 0.095 | 0 |
| 39 | 0.095 | 0 |
| 40 | 0.095 | 0 |

## Was daraus fuer die Mindeststichprobe folgt

Ab n=36 bleibt jede weitere Aenderung unter 0.01. Die
Mindeststichprobe 36 liegt damit auf der sicheren Seite
und ist für diese Mischung ausreichend.

