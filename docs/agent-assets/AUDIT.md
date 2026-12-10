# Audit — Agenten-Assets (Phase 1: Paket + Vorschau)

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: **08.12.2026**. Scope des Auftrags: fünf Figuren mit Zustandsbildern,
Sheets und Animations-Sheets versorgen, SVG-Kleinkram aus der UI entfernen, alles
vor der Produktionsverdrahtung in einer Vorschau zeigen.

**Vorherige Audits im Scope:** keine. Es gibt keine offenen Punkte aus einem
früheren Lauf, gegen die hier abgeglichen werden könnte. Die Schwelle unten ist
deshalb eine Erstabnahme, keine Wiederholungsprüfung.

## Bewertung (10 Kategorien, 0.00–10.0)

| # | Kategorie | Score | Begründung |
|---|---|---|---|
| 1 | Scope-Treue | 9.00 | Assets, SVG-Entfernung und Vorschau geliefert; Produktionscode liest kein einziges Asset. Einziger Eingriff außerhalb der Assets: die ausdrücklich verlangte SVG-Entfernung. |
| 2 | Identitätstreue der Figuren | 7.50 | Shinon, Vannon und Jenova sind über alle sechs Zustände stabil. Lhytaria und Lillith driften im ersten Lauf und wurden mit dem eigenen Idle-Bild als Referenz neu gezogen. Restdrift und Schriftartefakte im Hintergrund bleiben sichtbar. |
| 3 | Zustandsabdeckung | 9.50 | Sechs Zustände, deckungsgleich mit den sechs Health-States der Runtime. Keine erfundene Zustandsachse, keine Lücke. |
| 4 | Animationsplan | 7.00 | Zwei echte Sheet-Loops (Atemzug, Arbeitspuls), fünf CSS-Pläne mit Dauer, Loop und Auslöser. Kein Blinzel-Frame; der Generator konnte kein 4-Frame-Strip liefern, die fünf Fehlversuche wurden verworfen statt umgedeutet. |
| 5 | Vorschau- und Abnahmefähigkeit | 9.00 | Live erreichbar, Zustandsmatrix, Bühne in 96/60/40 px, Sheet-Atlas mit Frame-Marker, CSS-Demos, Produktionsplan. Nur Desktop-Breite geprüft; 820 px getestet, 1440 px nicht. |
| 6 | UI-Sauberkeit | 8.50 | Rollensiegel und Gilden-Linienikonen entfernt, CSS-Reste mit. Andere SVGs (Graph, Sparkline, Chevrons) sind Funktion, nicht Dekoration, und bleiben. |
| 7 | Wartbarkeit | 8.50 | Ein Manifest als Wahrheit, deterministischer Build, kein Zufall. `sharp` ist ungepinntes Werkzeug; es gibt keinen Test, der Manifest und Dateien gegeneinander prüft. |
| 8 | Dokumentation | 9.00 | Paket-README mit Herkunft, Grenzen und Neubau; DESIGN, README und todo nachgezogen; Doku-Gate grün. |
| 9 | Belege | 7.50 | `graph`, `l4`, `docs`, Banner-Check und UI-Build grün. Kein voller `npm test`, kein Browser-Test der Produktions-UI nach der SVG-Entfernung, kein Asset-Integritätstest. |
| 10 | Produktionsreife / Risiko | 6.50 | Assets sind bewusst nicht verdrahtet; die Cast-Entscheidung ist offen. 384 px reichen für Knoten und Dossier, nicht für Hero-Darstellung. |

**Gesamt: 8.20 / 10.00** (ungewichtetes Mittel).

## Schwelle

**Keine PR, kein Merge, keine Verdrahtung** in die Bühne unter 8.00 und nicht
ohne die drei Pflichtaufträge 1, 2 und 3. Die Gesamtnote liegt darüber; die
offene Cast-Entscheidung blockiert trotzdem jede Produktionsverdrahtung, weil
sie nicht technisch, sondern redaktionell ist.

## Umsetzungsaufträge zur Abnahme

1. **Cast-Entscheidung treffen.** A redaktionell, B Bühnen-Cast neben den neun
   Seed-Identitäten, C Ersetzen. Ohne Entscheidung bleibt der Status „Vorschau“.
2. **Asset-Integrität testen.** Ein `test:assets` prüft: jede im Manifest
   genannte Zustandsdatei existiert, hat 384 × 384 px, jede Tafel 784 × 524,
   jedes Animations-Sheet 660 × 332, und `frameRect` liegt innerhalb des Sheets.
   Ohne diesen Test ist das Manifest eine Behauptung.
3. **Produktions-UI nach der SVG-Entfernung einmal im Browser prüfen.**
   Bühne mit mehreren Agenten, Gilden-Sidebar, Level-Popup. Die Tests prüfen
   Markup, nicht Optik.
4. **Bei Entscheidung B:** Integrationsplan schreiben — welcher Slot zeigt
   welche Perspektive, welcher Zustand liest welche Datei, was passiert bei
   fehlendem Bild (Fallback bleibt der Ring mit Monogramm).
5. **Auflösung festlegen.** Bleibt 384 px die Obergrenze, ist die Nutzung auf
   ≤ 160 px Anzeige begrenzt. Für Dossier oder Poster 768 px nachziehen.
6. **Drift-Regel dokumentieren.** Zustandsbilder nur mit dem eigenen Idle-Bild
   als Referenz erzeugen; der Banner taugt als Stil-, nicht als Identitätsanker.
7. **Optional, nur auf Zuruf:** die restlichen dekorativen SVGs (Live-Orb,
   Health-Punkte) durch Bild- oder CSS-Zustände ersetzen. Nicht Teil dieses
   Auftrags.
