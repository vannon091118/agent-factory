# Farb- und Oberflächenvarianten — Abnahme-Material

Stand 2026-12-12, Zweig `design/farb-experimente`, Basis `0ddcf95`.
Gleiche Ansicht, gleicher Zustand, gleicher Viewport (1440 × 900, DPR 1):
Leitstand mit leerer Datenbank, Bühne „Büro“, Rail „Vorgänge“.
Aufgenommen aus dem laufenden Daemon (`/`), WebP, Qualität 82.

## Umschalten

Jede Variante ist ein Token-Satz, kein Selektor-Klon. Geschaltet wird per
URL-Parameter, der beim Laden als Attribut am Wurzelelement landet:

```
http://127.0.0.1:7823/?variante=warm      # Ist-Stand (Standard)
http://127.0.0.1:7823/?variante=tinte
http://127.0.0.1:7823/?variante=kante
http://127.0.0.1:7823/?variante=flach
http://127.0.0.1:7823/?variante=signal
```

Das Attribut setzt `factory/ui/l4.html`; die Blöcke stehen in
`factory/ui/theme-variants.css`; die Basis-Tokens in `factory/ui/theme-base.css`.
Nachrechnen: `node factory/tools/theme-contrast.mjs`.
Neu aufnehmen: `node factory/tools/theme-shots.mjs http://127.0.0.1:7823 1440x900`.

## Die fünf Richtungen

| Variante | Idee | Fläche | Kante | Schatten | Radius | Gewicht |
|---|---|---|---|---|---|---|
| **warm** (Ist) | Warme Werkstatt, Limone nur für Lebendiges | warme Verläufe, Braun | 1 px, warmes Alpha | tief, weich | 18/14/10 px | 400/500/600 |
| **tinte** | Papier mit harter Linie | helles Papier, Tinte | 1 px, dunkles Alpha, 38 % | fast keiner, 3-px-Versatz | 4/3/2 px | 400/600/700 |
| **kante** | Dunkle Fläche, helle Kante | fast schwarz, flach | **2 px**, 55 % Warmweiß | **harter Versatz** 10 px | 0 | 400/700/800 |
| **flach** | Keine Tiefe, nur Helligkeit | eine Fläche, kein Verlauf | 1 px, 16 % Weiß | **keiner** | 6/4/4 px | 400/500/600 |
| **signal** | Kontrast mit einer Signalfarbe | fast schwarz, neutral | 1 px, 14 % Weiß | 1-px-Signalring | 2 px | 400/600/700 |

## Kontrast (WCAG 2.1, Text auf Fläche)

Gerechnet gegen die beiden Enden der Panel-Fläche, die Karte, die Rail und das
Eingabefeld; halbtransparente Flächen über ihrem Grund gemischt. Angegeben ist
der **schlechteste** Wert der fünf Flächen. Schwelle für Fließtext: **4.5:1**.

| Variante | paper | muted | dim | faint | signal | warn | bad | Tinte auf Signal | Identität auf Panel |
|---|---|---|---|---|---|---|---|---|---|
| warm | 14.09 | 9.42 | 6.65 | **4.58** | 14.02 | 9.69 | 5.66 | 15.84 | 6.50–13.88 |
| tinte | 14.88 | 8.90 | 5.47 | 4.97 | 7.91 | 6.37 | 6.37 | 8.70 | **1.13–2.42** |
| kante | 18.60 | 11.85 | 7.53 | **5.88** | 16.73 | 11.84 | 7.33 | 16.50 | 6.98–14.92 |
| flach | 14.40 | 9.80 | 6.89 | 5.40 | 11.04 | 9.29 | 7.35 | 12.40 | 6.15–13.13 |
| signal | 17.49 | 11.17 | 7.30 | **5.96** | 7.19 | 13.01 | 6.30 | 7.74 | 7.14–15.26 |

Alle fünf Varianten halten 4.5:1 für Fließtext. `faint` ist überall der
schwächste Wert — das ist die Rolle, nicht die Variante.

**Befund, der keine Variante löst:** die zehn Agenten-Akzente stehen als
Literale in `factory/ui/cast.js` (`#6ef7c8`, `#ffae82`, `#c29bff`, `#ff5cae`,
`#78c8ff`, `#a58cff`, `#ff9d6e`, `#7fb2ff`, `#ff9ec4`, …). Auf dunklen
Flächen liegen sie bei 6.5–15:1. Auf Papier (`tinte`) fallen sie auf
**1.13–2.42:1** und sind als Text oder Symbol nicht mehr lesbar. Wer `tinte`
will, muss die Akzente als Tokens führen und pro Fläche eine zweite, dunklere
Fassung anlegen. Das ist ein eigener Auftrag, keine Farbwahl.

## Befund: Status und Identität beißen sich

- `--mint: #6ef7c8` ist gleichzeitig Status „gesund“ und der Akzent von
  **Shinon**. `--signal: #dcff4a` (läuft) liegt 1.06× von `#e8ff5c` entfernt.
- `--peach: #ffb287` (Identität, im Cast `#ffae82`) und `--warn: #ffbe55`
  trennen 29° Farbton und 0.06 Leuchtdichte — auf einem 8-px-Punkt nicht
  unterscheidbar.
- `--sky: #79ccff` (Status „prüft“) und Jenova `#78c8ff` sind praktisch
  derselbe Wert.
- Neun Pastelle plus Limone plus Bernstein plus Rot ergeben zwölf Farben für
  zwei Bedeutungen. Wer eine davon als Status liest, liest die andere falsch.

## Vor- und Nachteile

**warm** — vertraut, Figuren und Bühnenbild sind darauf abgestimmt; weiche
Tiefe trägt die Schichtung. Nachteil: geringster Mindestkontrast (4.58), vier
konkurrierende Warmtöne, Identität und Status teilen sich denselben Farbraum.

**tinte** — höchste Klarheit für Text, harte Linie statt Schatten, sehr
charaktervoll. Nachteile: Nachtbetrieb blendet, die Bühnen-Plaketten müssen
dunkel bleiben (deshalb `--stage-*`), und die Identitätsfarben fallen durch
(1.13:1). Ohne Akzent-Refactoring nicht abgabefähig.

**kante** — die stärkste Formsprache: 2-px-Kante plus harter Versatz macht
jede Zone ohne Weichzeichner lesbar. Mindestkontrast 5.88, Signal 16.7.
Nachteile: laut, 0 Radius überall, auf 900 px enger als die warme Fassung
(2 px auf beiden Seiten je Zone). Identitäten bleiben lesbar.

**flach** — ruhigste Fläche, keine Schattenschicht, gut für lange Sitzungen.
Nachteile: ohne Tiefe trägt nur Helligkeit; überlappende Ebenen (Drawer,
Popups) verlieren an Trennung, der Akzent wird blass (11.04 statt 14–16).
Sehr flach heißt hier auch: weniger Führung für das Auge.

**signal** — beste Lesbarkeit (Mindestkontrast 5.96), eine einzige heiße
Farbe, neutrale Flächen. Nachteile: Orange ist eine zweite Warnfarbe neben
`--warn`; Status „läuft“ (7.19) liegt nur knapp über „bad“ (6.30), und der
Warmcharakter des Produkts geht verloren.

## Empfehlung

**`kante`.** Begründung in Zahlen: Mindestkontrast 5.88:1 (bester Wert nach
`signal`), Signal 16.73:1, Tinte auf Signal 16.50:1, Identitätsfarben bleiben
mit 6.98–14.92:1 lesbar. Sie ändert die Form (Kante, Versatz, Gewicht, Radius)
und nicht nur einen Akzent, also ist der Unterschied im Screenshot sofort
prüfbar. `signal` ist die sachliche Alternative, wenn maximale Lesbarkeit vor
Charakter geht; `tinte` bleibt Beleg, bis die Akzente Tokens sind.

Ein Satz für den Eigentümer: „Die Kante trägt die Form, der Versatz die Tiefe,
und die Agenten bleiben farblich sie selbst — bitte diese Richtung abnehmen
oder `signal` als ruhigere Alternative wählen.“

## Grenzen der Messung

- Gerechnet wird auf Token-Ebene. Ein Inline-Style oder ein SVG-Fill außerhalb
  der Tokens ist damit nicht erfasst; die Screenshots zeigen die gerenderte
  Wahrheit, die Tabelle die Token-Wahrheit.
- Bühnen-Plaketten (`--stage-surface`, `--stage-ink`) bleiben absichtlich
  dunkel: sie liegen auf einem Foto. Sie folgen keiner Flächenvariante.
- 532 Farb-Literale bleiben in den sechs UI-Blättern (vorher 911). Sie sind
  Restarbeit, kein Freibrief: neue Farben kommen nur als Tokens dazu.

## Ist-Palette (vor dem Experiment, aus `theme-base.css`)

| Rolle | Token | Wert | Bedeutung |
|---|---|---|---|
| Grund | `--void` / `--wall` / `--wood` | `#0d0805` / `#160e09` / `#231710` | Raum, Rückwand, Holz |
| Fläche | `--panel` / `--card` / `--card-hi` | `rgba(30,20,14,.95)` / `rgba(44,29,19,.90)` / `rgba(58,39,27,.96)` | Panel, Karte, angehobene Karte |
| Schrift | `--paper` / `--muted` / `--dim` / `--faint` | `#f6f0e7` / `#d2c5b4` / `#b4a593` / `#968776` | Text, Nebenrede, Label, Flüstern |
| Haarlinie | `--hair` / `--hair2` / `--hair-strong` | Warmweiß 16 % / 8 % / 30 % | Trennung, Kante, Fokus |
| Signal | `--signal` | `#dcff4a` | Lebendiges: läuft, frisch |
| Warnung | `--warn` | `#ffbe55` | wartet, degradiert |
| Abbruch | `--bad` | `#ff6961` | gescheitert, offline |
| Status | `--mint` / `--sky` | `#6ef7c8` / `#79ccff` | gesund / prüft |
| Identität | Cast | `#6ef7c8` `#ffae82` `#c29bff` `#ff5cae` `#78c8ff` | Shinon, Vannon, Lhytaria, Lillith, Jenova |
| Identität (Rollen) | `ROLE_ACCENT` | `#a58cff` `#ff9d6e` `#7fb2ff` `#ff9ec4` `#a8e6cf` … | 30 Rollen, zehn davon im sichtbaren Board |

Zwölf Farben, zwei Bedeutungen, und drei Werte sind doppelt vergeben: `mint`
(Status gesund = Shinon), `sky` (Status prüft = Jenova), `peach` ≈ `warn`.
