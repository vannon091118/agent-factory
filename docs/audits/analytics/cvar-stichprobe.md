# CVaR: Tail-Streuung und Mindeststichprobe

Gemessen am 2026-12-11 von `factory/tools/cvar-sample-size.mjs`.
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
- Messungen mit Wert: 40 von 40; gemessen ab n=1 (eigener Mindestwert, nicht `CVAR_MIN_SAMPLES`)
- letzte Aenderung bei n=40: 0
- stabil ab n: 37

## Nachtrag: die alte Messung war zirkulaer

Der fruehere Lauf reichte `CVAR_MIN_SAMPLES = 36` an `cvarLowerTail` durch.
Unter 36 gab es damit nie einen Wert, und die Reihe begann erst bei n=36.
"Stabil ab 36" war deshalb die Voraussetzung der Messung und nicht ihr
Ergebnis; der Commit hat den Wert nicht belegt, sondern wiederholt. Die
Messung laeuft jetzt mit einem eigenen Mindest-n (hier 1) und meldet
`stableFrom` als Ergebnis. `CVAR_MIN_SAMPLES` bleibt die Empfehlung fuer die
Verwendung der Zahl.

## Tabelle

| n | cvar | delta zum vorherigen n |
|---:|---:|---:|
| 1 | 0.92 | — |
| 2 | 0.92 | 0 |
| 3 | 0.92 | 0 |
| 4 | 0.2 | 0.72 |
| 5 | 0.2 | 0 |
| 6 | 0.2 | 0 |
| 7 | 0.2 | 0 |
| 8 | 0.2 | 0 |
| 9 | 0.2 | 0 |
| 10 | 0.2 | 0 |
| 11 | 0.29 | 0.08999999999999997 |
| 12 | 0.13 | 0.15999999999999998 |
| 13 | 0.13 | 0 |
| 14 | 0.13 | 0 |
| 15 | 0.13 | 0 |
| 16 | 0.13 | 0 |
| 17 | 0.13 | 0 |
| 18 | 0.13 | 0 |
| 19 | 0.13 | 0 |
| 20 | 0.13 | 0 |
| 21 | 0.1533 | 0.023299999999999987 |
| 22 | 0.1533 | 0 |
| 23 | 0.1533 | 0 |
| 24 | 0.1067 | 0.04659999999999999 |
| 25 | 0.1067 | 0 |
| 26 | 0.1067 | 0 |
| 27 | 0.1067 | 0 |
| 28 | 0.1067 | 0 |
| 29 | 0.1067 | 0 |
| 30 | 0.1067 | 0 |
| 31 | 0.13 | 0.0233 |
| 32 | 0.13 | 0 |
| 33 | 0.13 | 0 |
| 34 | 0.13 | 0 |
| 35 | 0.13 | 0 |
| 36 | 0.095 | 0.035 |
| 37 | 0.095 | 0 |
| 38 | 0.095 | 0 |
| 39 | 0.095 | 0 |
| 40 | 0.095 | 0 |

## Was daraus fuer die Mindeststichprobe folgt

Ab n=37 bleibt jede weitere Aenderung unter 0.01. Die
Empfehlung `CVAR_MIN_SAMPLES = 36` liegt **darunter** und ist fuer diese
Mischung zu klein; der Wert steht hier als offener Punkt, nicht als
stiller Deckel.

