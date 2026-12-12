# Screenshot-Versionierung

Screenshots sind hier **Belege**, keine Dekoration. Sie zeigen den Leitstand, wie
er beim letzten Lauf tatsächlich aussah. Deshalb hängt an jedem Bild eine
Version, und deshalb wird ein Bild nach dem Commit nicht umbenannt: Ein Beleg,
den man nachträglich zurechtlegt, ist keiner.

## Der Vertrag in drei Zeilen

1. **Ordner** ist `v<version>` — die Version aus `package.json`, nicht aus dem
   Changelog. Aktuell also `docs/screenshots/v0.0.17/`.
2. **Datei** ist `<nn>-<slug>.png`. `nn` ist zweistellig, beginnt bei `01` und
   ist lückenlos. Der Slug ist kleingeschrieben, ohne Leerzeichen, Kommas oder
   Umlaute, Wörter mit Bindestrich.
3. **Eine neue Version bekommt einen neuen Ordner.** Der alte Ordner bleibt als
   Historie stehen. `v0.0.12` wird nie mit `v0.0.13`-Bildern überschrieben, und
   ein Bild wird nie innerhalb eines Ordners umbenannt oder umnummeriert.
   Überschreitet `docs/` die 10-MB-Grenze, wandert der älteste Ordner unverändert
   nach `docs/archiv/screenshots/`; die 0.0.12-Sätze stehen dort. Die Regel
   steht in [`../DEFINITIONEN.md`](../DEFINITIONEN.md), Abschnitt „Doku-Grenzen".

Sortiert der Dateimanager alphabetisch, liest er damit genau die Reihenfolge,
in der die Bilder im README erscheinen.

## Soll-Slots in Lesereihenfolge

Die Nummern sind die Lesereihenfolge der Bühne, nicht die Wichtigkeit des
Screens. Fehlt ein Screen in einer Version, fällt seine Nummer weg — die
verbleibenden Nummern bleiben lückenlos (`01`, `02`, `04` ist verboten, `01`,
`02`, `03` mit anderem dritten Motiv ist richtig).

| Slot | Datei | Screen |
|---|---|---|
| 01 | `01-leitstand.png` | Leitstand mit Bühne, Gilde und laufenden Vorgängen |
| 02 | `02-vorgaenge.png` | Vorgangsliste mit Urteil je Job |
| 03 | `03-akte.png` | Akte eines Jobs: Contract, Capabilities, Auftrag, Kontext |
| 04 | `04-routing.png` | Routing mit Pfad, Reward, Endpoint und Key-Pools |
| 05 | `05-strom.png` | Ereignisstrom mit Zeitstempel und Typ |

Ein zusätzlicher Screen bekommt die nächste freie Nummer; er schiebt die
bestehenden nicht nach hinten. Wer den Vertrag ändern will, ändert diese Datei
und den Check — nicht die Bilder.

## Aufnahmeregeln

- **Viewport 1600 × 1000**, `deviceScaleFactor: 2`. Das ergibt 3200 × 2000
  Pixel für die Aufnahme. 1440 × 900 ist zu schmal: dort kollidiert die
  KPI-Kopfzeile („BLOCKIERT“ über „ENTSCHEIDUNG“). Der Stand im Repo ist auf
  1600 × 1000 herunterskaliert, damit ein Bild rund ein Megabyte wiegt statt
  drei. Kein Vollseiten-Screenshot mit 10 000 Pixeln Höhe: Die Bühne ist ein
  Fenster, kein Fax.
- **Headless Chromium**, Fenster ohne Cursor, ohne Entwicklerwerkzeuge, ohne
  Markierungen. Kein `--hide-scrollbars`, sondern ein Viewport, in dem der
  Inhalt wirklich passt.
- **Echte Daten.** Der Daemon läuft, die Datenbank ist die des Laufs. Keine
  erfundenen Jobs, keine maskierten Namen, keine nachträglich eingefügten
  Zahlen — ein Screenshot mit Attrappen ist ein Poster.
- **PNG, nicht JPEG.** Textkanten und dünne Linien überleben PNG; JPEG macht
  aus einer Statusspalte ein Rauschen.
- **Erst laden, dann auslösen.** Auf `networkidle` warten, Zustand einschalten,
  einen Frame warten, dann aufnehmen. Ein Bild, das während einer Animation
  entsteht, zeigt die halbe Wahrheit.

## Einbau im README

```html
<p align="center">
  <img src="docs/screenshots/v0.0.12/01-leitstand.png" alt="Leitstand mit drei laufenden Jobs, Statusspalte und Agentenleiste" width="100%">
</p>
```

Der Pfad ist relativ ab dem Wurzelverzeichnis, das README verweist immer auf den
Ordner der **aktuellen** Version. Der Alt-Text beschreibt den Screen, nicht das
Bild: „Screenshot“ ist kein Alt-Text.

## Gate

`node factory/test/screenshot-manifest.mjs` prüft den Vertrag ohne laufenden
Server: Ordner der aktuellen Version, echte PNG-Dateien, lückenlose Nummern,
mindestens einen README-Verweis auf die aktuelle Version und die Auflösbarkeit
jedes Verweises. Der Lauf braucht keine Netzwerkverbindung und keine
Abhängigkeiten außer Node.
