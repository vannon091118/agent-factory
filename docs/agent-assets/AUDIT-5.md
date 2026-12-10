# Audit — Agenten-Assets (Phase 5: Raumbühne in der laufenden UI)

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: **08.12.2026**. Scope: die braune Fläche der **laufenden** Bühne durch
`room-<situation>.png` ersetzen, Knoten und Kanten darüber, Rückfall auf die
bisherigen SVG-Wäschen, wenn das Bild fehlt — und ein Screenshot der laufenden
Runtime als Beleg.

**Auftrag (wörtlich):** „Zieh die Raumbühne jetzt in die laufende UI: ersetze in
studio.js die braune Fläche durch room-*.png, Knoten und Kanten darüber,
Fallback auf die bisherigen Wäschen, wenn das Bild fehlt — und belege es mit
einem Screenshot der laufenden Runtime.“

**Ergebnis letztes Audit:** [`AUDIT-4.md`](AUDIT-4.md) — **8.79 / 10.00**,
Merge für Assets und Labor freigegeben, Produktionsverdrahtung ausdrücklich
**nicht** Teil der Freigabe.

## Bewertung (10 Kategorien, 0.00–10.0)

| # | Kategorie | Score | Δ | Begründung |
|---|---|---|---|---|
| 1 | Scope-Treue | 9.55 | +0.95 | Der Auftrag ist vollständig: Raum in `studio.js`, Knoten und Kanten darüber, Fallback auf die Wäschen, Screenshot der laufenden Runtime. Keine Zusatzfläche, keine neue Abhängigkeit. |
| 2 | Identitätstreue der Figuren | 9.30 | ±0.00 | Unangetastet. Der Raum ändert die Figuren nicht; Ring bleibt Identität, Punkt bleibt Zustand. |
| 3 | Zustandsabdeckung | 9.30 | ±0.00 | Unangetastet. 30 Zustands-Freisteller, Idle = Porträt; die Bühne liest weiter dieselbe Szene. |
| 4 | Animationsplan | 8.70 | +1.10 | Die gefederte Maske läuft jetzt auch in der Produktion (1150 ms, 4 % Zoom, `prefers-reduced-motion` und `data-motion="reduced"` kürzen auf 1 ms). Die Figuren selbst bewegen sich weiter nicht — Blinzeln und Zwischenposen bleiben offen. |
| 5 | Vorschau- und Abnahmefähigkeit | 9.50 | +0.10 | Laufende Runtime bei 1440 × 960 geöffnet, Raum geladen, `data-room` gesetzt, kein Querscrollen. Zusätzlich bei 408 × 767 gesehen: die Bühne bleibt bedienbar, der Raum wird beschnitten. **Nicht** live gesehen: ein Situationswechsel (die Uhr stand auf Nachtschicht). |
| 6 | UI-Sauberkeit | 8.65 | −0.15 | Neue Ebene sauber getrennt (`.studio-room` unter `#graph`), keine Layoutsprünge. Offen: der breite Bühnenausschnitt (930 × 292) beschneidet das 16:9-Raumbild stark, die HUD-Leiste bleibt braun, und die Platten stehen ohne gemessenen Kontrast auf dem Foto. Die alten Punkte (Favicon, H1-Waise, Faktenleiste, Fokusringe, Kartenhöhen) sind unverändert offen. |
| 7 | Wartbarkeit | 9.45 | −0.05 | Eine Ebene, ein `<img>`, eine Ableitung (`situationFor`), kein Paket. `test:scene` prüft die Verdrahtung statisch. Minus: `situationFor` liegt in einer Datei mit absoluten Browser-Imports und ist damit nicht als reine Funktion testbar; der Fehlerpfad ist nur statisch geprüft. |
| 8 | Dokumentation | 9.25 | +0.05 | `DESIGN.md`, `docs/agent-assets/README.md`, `README.md`, `todo.md` und dieses Audit beschreiben den gebauten Stand inklusive Situation, Fallback und Retry. Die Doku-Metrik muss nach dem neuen Blatt neu laufen. |
| 9 | Belege | 9.55 | +0.55 | Screenshot der laufenden Runtime (`31-prod-room.png`), Bühnenausschnitt (`32-prod-room-stage.png`), Rückfall mit blockierten PNGs (`33-prod-room-fallback.png`, `34-…-full.png`). Gemessen: 1280 × 720 nativ, `data-room="deepnight"`, Rückfall `opacity 0`; im Fehlerfall `data-room="fallback"`, 3 Wäschen, 1 Katze, 28 Staubpunkte, 0 Raumebenen, kein X-Overflow. **Nicht belegt:** Wechselanimation in der Produktion, mehrere Instanzen, Ladezeit. |
| 10 | Produktionsreife / Risiko | 8.65 | +1.25 | Die Bühne hat jetzt **eine** Wahrheit: Foto, sonst Wäschen. Ein 404 oder eine 200-Antwort ohne Bildmaße fällt auf die Wäschen zurück, ein einzelner Netzfehler sperrt den Raum nicht (Retry nach 60 s). Risiko: das erste Bild lädt lazy, bis dahin steht der Rückfall — gewollt, aber ungemessen; ein Wechsel auf ein neues PNG zeigt bis zum Ladenschluss die alte Situation. Das ist besser als ein Loch, aber ein Beleg dafür fehlt. |

**Gesamt: 9.19 / 10.00** (ungewichtetes Mittel, vorher 8.79; **+0.40**).

## 5 UI-Punkte

1. **Raum statt Fläche — erledigt.** `.studio-room` liegt als eigene HTML-Ebene
   unter der SVG; die braune Fläche der Bühne ist im laufenden Leitstand weg.
   Der Screenshot zeigt den Nachtschicht-Raum mit Schreibtisch, Monitor, Lampe
   und blauer Bodenleiste, nicht den braunen Verlauf.
2. **Knoten und Kanten darüber — erledigt.** `#graph` behält `z-index: 2`, die
   Raumebene steht bei `z-index: 0`; die Figuren, Platten und Wege liegen
   sichtbar über dem Foto. Kein neues Markup im Graphen, also kein Flackern
   beim Neuzeichnen.
3. **Übergang — gebaut, nicht live gesehen.** Dieselbe 10-%-Feder über 200 %
   Maskenbreite und 4 % Zoom wie im Labor; die alte Situation bleibt bis zum
   Ende der 1150 ms darunter. Ein Screenshot kann eine Bewegung nicht belegen —
   das bleibt der nächste Messpunkt.
4. **Rückfall — erledigt und geprüft.** Mit blockierten `room-*.png` steht
   `data-room="fallback"`, die Rückfall-Ebene geht auf `opacity: 1`, drei
   Wäschen, Fenster, Lampe, Boden und Katze sind da. Eine 200-Antwort ohne
   Bildmaße zählt ebenfalls als Fehler.
5. **Offen:** Bei 930 × 292 (Desktop) und 376 × 485 (mobil) beschneidet
   `object-fit: cover` das 16:9-Bild stark; die HUD-Leiste über der Bühne bleibt
   braun; der Kontrast der Namensplatten auf dem Foto ist nicht gemessen.

## 5 UX-Punkte

1. **Die Situation ist unsichtbar.** Die Bühne wechselt nach Uhr und Job-Lauf,
   aber nirgends steht „Nachtschicht“ oder „Sturm“. Wer um 04:00 hinsieht, kann
   nicht wissen, ob das Bild zur Lage gehört oder Zufall ist. `data-room` ist
   nur für Entwickler.
2. **Kein Weg, die Situation zu prüfen.** Im Labor gibt es sechs Schalter, im
   Leitstand keinen. Die Ableitung ist deterministisch, aber eine Abnahme bei
   Tageslicht kann den Nachtraum nicht anfordern.
3. **Kein Beleg für den Wechsel.** Ein Nutzer sieht den 1150-ms-Wipe nur, wenn
   er zufällig zur vollen Stunde oder nach einem Fehler hinsieht. Ohne
   aufgezeichneten Wechsel bleibt die Bewegung eine Behauptung.
4. **Erster Eindruck ist der Rückfall.** Das Raum-PNG lädt lazy; bis zum
   `load` steht die gemalte Werkstatt. Das ist der richtige Rückfall, aber er
   ist bei jedem Kaltstart für einen Moment sichtbar — und niemand sagt, dass
   gleich ein Foto kommt.
5. **Traceability fehlt weiter.** Kein Pfad, keine Größe, kein „geladen aus
   `room-*.png`“, kein Link auf die Herleitung. Das ist derselbe Punkt wie
   Audit 4, Auftrag 3 — nur eine Ebene tiefer.

## Abgleich mit Audit 4

| Auftrag | Status |
|---|---|
| 1 · Produktionsbühne auf den Raum umstellen | **erledigt** — `studio.js`, Screenshot, Fallback-Beleg. |
| 2 · Einen Zustandsweg bauen | **offen** — Matrix, Kopf-Chips und Emotions-Chips setzen weiter alle denselben Zustand. |
| 3 · Traceability pro Pool-Karte | **offen** — unverändert. |
| 4 · Filter und Suche im Pool | **offen** — unverändert. |
| 5 · Beleg-Block im Labor | **offen** — unverändert. |
| 6 · UI-Feinschliff | **offen** — Favicon, H1, Faktenleiste, Fokusringe, Kartenhöhen. |
| 7 · Requisiten ausrichten | **offen** — Farn, Papiere, Becher, Hängelampe. |
| 8 · `test:scene` erweitern | **teilweise** — Verdrahtung, Fehlerpfad und CSS sind neu geprüft; Alpha-Deckung, identische BBox und Sheet-`frameRect` fehlen weiter. |

## Schwelle

**9.19 ≥ 8.50 — Merge für die Raumbühne in der laufenden UI freigegeben.**

Das ist eine Freigabe für **diese Phase**, nicht für das Gesamtprodukt: sieben
der acht Aufträge aus Audit 4 sind offen. Der Satz „die braune Fläche ist
ersetzt“ ist ab jetzt im Leitstand wahr; der Satz „die Bühne ist abgenommen“
bleibt es nicht, solange der Wechsel nicht live belegt und die UX-Lücke der
unsichtbaren Situation nicht geschlossen ist.

## Umsetzungsaufträge zur Abnahme

1. **Situation sichtbar machen.** Eine Zeile an der Bühne oder im Ambient-Band:
   „Nachtschicht · seit 04:00“ bzw. „Sturm · Job <id> exit 1“. Aus derselben
   Funktion wie das Bild, nicht aus einer zweiten Wahrheit. `aria-live="polite"`
   nur beim Wechsel, nicht bei jedem Poll.
2. **Den Wechsel belegen.** In der laufenden Runtime einen Situationswechsel
   auslösen (Uhr stubben oder einen dokumentierten Entwickler-Schalter
   `?room=` einführen), während der Animation messen und als Standbild ablegen.
   Ohne diesen Beleg bleibt Punkt 4 im Audit offen.
3. **Die restlichen UX-Aufträge aus Audit 4.** Ein Zustandsweg, Traceability pro
   Karte, Filter/Suche im Pool, Beleg-Block.
4. **UI-Feinschliff.** Favicon, `text-wrap: balance` auf der H1, Faktenleiste als
   `auto-fit`, einheitlicher Fokusring, gleiche Kartenhöhen.
5. **Requisiten ausrichten.** Farn auf Shinons Schulter, Papiere und Becher über
   der Tischkante, Hängelampe über dem Plan.
6. **Ausschnitt entscheiden.** Bei 390, 768 und 1440 messen, wie viel Raum
   übrig bleibt. Entweder `object-position` je Breakpoint oder eine Bühne mit
   stabilerem Seitenverhältnis; `cover` ohne Entscheidung ist kein Layout.
7. **`test:scene` vollenden.** Alpha-Deckung je Freisteller, identische
   Bounding-Box je Figur, Sheet-`frameRect`. Aus Audit 1 und 3 weiter offen.
8. **`situationFor` herausziehen.** Reine Funktion in ein importfreies Modul,
   mit Grenzfällen (4:59, 5:00, 9:59, 16:00, 19:59, 20:00) und Sturm-Fenster
   (90 s) als Test. Heute hängt die Ableitung an einer Browser-Datei.
