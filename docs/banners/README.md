# Banner-Rezept

Diese Datei beschreibt, wie die Raster-Grafiken in `docs/banners/` entstehen.
Sie ist kein Ersatz für das README: dort steht der Einstieg, hier steht das
Handwerk. Wer ein Bild austauscht, hält sich an Format und Typografie, sonst
springt die README-Spalte und die Familie zerfällt in Einzelstile.

## Die Familie

| Datei | Maße | Rolle |
|---|---|---|
| `hero.webp` | 1584 × 672 | Aufmacher, setzt Format und Typografie |
| `05-start.webp` | 1584 × 672 | Kapitel 05, Vannon am offenen Rack |
| `07-grenzen.webp` | 1584 × 672 | Kapitel 07, Lillith hinter der Grenzlinie |
| `08-orientierung.webp` | 1584 × 672 | Kapitel 08, Shinon am Stadtplan |
| `faq.jpg` | 1392 × 752 | Beleg zum FAQ-Abschnitt |
| `beweis.jpg` | 1392 × 752 | Beleg zum Beweis-Abschnitt |
| `characters/<name>.webp` | 640 × 58–79 | Streifen: Vannon, Shinon, Lhytaria, Lillith, Jenova |

Kapitel-Banner teilen bewusst das Hero-Format, damit der Textfluss beim
Scrollen nicht um 300 Pixel springt. Die Charakterstreifen sind Ausnahmen: sie
sind breite Streifen mit fester Breite und figurenabhängiger Höhe — eine
erzwungene gemeinsame Höhe würde Köpfe abschneiden.

## Ablauf

1. **Motiv generieren.** Illustration im Querformat 21:9 (Rasterausgabe
   1568 × 672), dann mittig auf 1584 × 672 beschnitten. Kein Hochformat, keine
   nachträgliche Streckung — das verzerrt Gesichter.
2. **Typografie als Overlay komponieren**, nicht ins Modell diktieren:
   linksseitiger Dunkelverlauf für Kontrast, Amber-Kante (3 px) am linken Rand,
   Kapitelnummer in Amber-Serif, Titel in Creme-Serif, Kicker in Teal-Mono,
   Hairline, unten rechts drei Dots. Fonts: EB Garamond (Serif), JetBrains Mono
   (Kicker) — beide lokal als Variable Font, nicht aus einem CDN zur Laufzeit.
3. **Als WebP mit Qualität 88 exportieren.** Zielgröße 100–140 KB pro Banner;
   deutlich darüber heißt: Overlay zu großzügig oder Rauschen im Bild.
4. **Alt-Text schreiben, der die Szene beschreibt.** Figurenname, Handlung,
   Licht. „Kapitel 05" allein ist kein Alt-Text.

Die Figuren sind redaktionelle Besetzung, nicht Runtime-Identitäten: die neun
Laufzeit-Identitäten (`factory/identities.csv`) bleiben davon unberührt.

## Prüfung

```bash
node docs/banners/build.mjs
```

Der Lauf liest Format und Maße direkt aus dem Dateikopf (JPEG-SOF, WebP
VP8/VP8L/VP8X), vergleicht Hero, Kapitel, FAQ, Beleg und Charakterstreifen
gegen den Kanon oben, prüft die README-Verweise und meldet verwaiste Dateien.
Er braucht keine Abhängigkeiten und läuft in `npm run test:docs` mit: ein Bild,
das still Format oder Größe wechselt, macht das Doku-Gate rot. Genau dafür ist
er da — nicht als Dekoration.

## Was derselbe Lauf seit 2026-12-10 zusätzlich prüft

Zwei Doku-Assets hatten kein Gate. Sie hängen jetzt am selben Aufruf, damit kein
neues Gate und kein neuer Sollwert in `suites.mjs` nötig wird:

1. **UI-Review-Belege.** `artifacts/ui-review/belege.json` nennt jedes Bild, das
   noch Beleg ist; `artifacts/ui-review/README.md` nennt dieselben Namen in einer
   Tabelle. Der Lauf prüft: jede gelistete Datei existiert und ist ein echtes
   PNG über 10 KB, jeder Eintrag steht namentlich im README, jedes dort genannte
   Dokument enthält den Dateinamen weiterhin, und im Ordner liegt kein PNG, das
   nicht gelistet ist. Vorher hing das an bloßen Backtick-Nennungen — fiel ein
   Bild weg, merkte es niemand.
2. **Metrik-Quelle.** `docs/audits/testkette/metrics.json` muss zu der Datei
   passen, auf die `sourceLog` zeigt: `SUMMARY`, `GATE`, `rotation`, `# Datum:`
   und `wall_ms=` werden zeichenweise verglichen. Ein umbenanntes oder
   vertauschtes Belegfile kippt damit nicht mehr still. Das Feld
   `sourceSha256` prüft zusätzlich die Prüfsumme, sobald es gesetzt ist; die
   Spezifikation und der Setzer stehen in `docs/audits/testkette/beleg/README.md`.
