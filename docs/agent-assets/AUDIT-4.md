# Audit — Agenten-Assets (Phase 4: Raumbühne, Freisteller, Requisiten)

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: **08.12.2026**. Scope: Porträts freistellen, den Brown der Bühne durch
**einen** Raum in **5–6 Situationen** ersetzen, Übergänge ohne harte Kante
(kein reiner Farb-Fade), zusätzliche PNG mit Alpha für Requisiten, die im Raum
animiert werden. Abschluss mit 5 UI- und 5 UX-Punkten.

**Auftrag (wörtlich):** „Kannst du die Portraits ausschneiden und den
Hintergrund situativ machen also 5-6 verschiedene Hintergründe passend zum
system und die Emotionen […] ausgeschnitten davor? Und dann die 5-6 Hintergrund
gegen die braune Fläche austauschen es sollte immer das gleiche Büro darstellen
und Übergänge besitzen damit Hintergründe ineinander laufen ohne harte Grenze
aber nicht einfacher farb fade sondern extra PNG mit transparenten Hintergrund
für Objekte die passend sind die dann im Raum animiert werden können"

**Vorheriges Audit:** [`AUDIT-3.md`](AUDIT-3.md) — **8.37 / 10.00**.

## Bewertung (10 Kategorien, 0.00–10.0)

| # | Kategorie | Score | Δ | Begründung |
|---|---|---|---|---|
| 1 | Scope-Treue | 8.60 | −0.80 | Freisteller, sechs Situationen aus einem Grundbild, gefederte Übergänge, sechs Requisiten mit Alpha, 25 neue Emotionsfassungen — alles da. **Nicht da:** der Austausch in der laufenden Bühne. Im Leitstand ist die braune Fläche weiterhin braun; verdrahtet ist der Raum bisher nur im Labor. Das ist der eine Punkt, der den Auftrag offen lässt. |
| 2 | Identitätstreue der Figuren | 9.30 | +0.10 | Jeder Zustand ist aus dem eigenen Porträt abgeleitet, nicht neu erfunden. Der Alpha-Ausschnitt ist pro Figur über alle sechs Fassungen vereinigt, Idle bleibt das Produktionsporträt. Kein zweites Gesicht pro Figur. |
| 3 | Zustandsabdeckung | 9.30 | +3.30 | Der Bruch aus Audit 3 ist weg: 30 Zustandsbilder im neuen Cast, Tafeln und Sheets neu gebaut. Fünf Kernfiguren × sechs Zustände; Rollen ohne Zustandssatz bleiben Rollen, das ist dokumentiert. |
| 4 | Animationsplan | 7.60 | +1.60 | Requisiten animieren (Schwingen, Wiegen, Atmen), der Raumwechsel ist eine echte Bewegung mit Maske und 4 % Zoom. Die Figuren selbst bewegen sich weiter nicht — kein Blinzeln, keine Pose zwischen Zuständen. |
| 5 | Vorschau- und Abnahmefähigkeit | 9.40 | ±0.00 | Labor live: 6 Ebenen, 5 Figuren, 5 Requisiten, keine defekten Bilder, Raum 1280 × 720. Übergang bei angehaltener Animation nachgemessen (`mask-position 44,2 %`, `scale 1,0177`) und als Standbild geprüft. Raum-, Wipe- und Zustandsbilder liegen als Screenshots in `artifacts/ui-review/`. |
| 6 | UI-Sauberkeit | 8.80 | −0.20 | Ebenen statt Kacheln, Tags in eigener Ebene statt unter dem Beschnitt, Cast-Filter pro Situation. Offen: H1-Waisenwort, Fakten-Pillen, fehlendes Favicon, Fokusringe. Zwei Requisiten sitzen noch nicht exakt auf der Tischkante. |
| 7 | Wartbarkeit | 9.50 | ±0.00 | Eine Kette (`cutout.py` → `scene-build.mjs`), ein Test (`test:scene`, 15 PASS), keine neuen Abhängigkeiten zur Laufzeit. 60 Freisteller + 6 Räume + 6 Requisiten = 7,6 MB PNG im UI, unter dem 16-MB-Budget. |
| 8 | Dokumentation | 9.20 | ±0.00 | README beschreibt Ebenen, Maße, Grundbild-Ableitung, Übergangsmechanik und den Build; DESIGN und todo sind nachgezogen, Audit 3 als Historie unangetastet. |
| 9 | Belege | 9.00 | +0.20 | `test:scene` 15/15 (Alpha, Maße, Budget, Referenzen), `test:portraits` 23/23, `test:docs` grün. Screenshots bei 1440 px, Wipe eingefroren, DOM-Messung. **Nicht belegt:** die laufende Produktionsbühne, mobiles Layout nach dem Umbau. |
| 10 | Produktionsreife / Risiko | 7.40 | −0.10 | Der Raum ist ein Preview-Asset. Bis `studio.js` umgestellt ist, gibt es zwei Bühnen-Wahrheiten. Die 60 Freisteller sind zusätzlich zu den 30 Porträts im UI-Allowlist-Verzeichnis; Budget und Test halten das im Zaum, aber es ist doppeltes Gewicht. |

**Gesamt: 8.79 / 10.00** (ungewichtetes Mittel, vorher 8.37).

## 5 UI-Punkte

1. **Raumebene statt Fläche — erledigt.** Sechs Varianten, identische Kamera,
   `background-size: cover`. Der Cast steht auf einer gemeinsamen Grundlinie,
   der Beschnitt liegt unter dem Rahmen (kein schwebender Brustkasten).
2. **Übergang ohne harte Kante — erledigt, nachgemessen.** Die neue Situation
   läuft als 10-%-Feder über 200 % Maskenbreite von rechts nach links, 1150 ms,
   dazu 4 % Zoom. Bei angehaltener Animation steht `mask-position: 44,2 %`,
   `scale(1.0177)` — es ist eine Wanderung, kein Vollflächen-Fade.
3. **Tags in eigener Ebene — erledigt.** Namen und Zustand lagen zuerst im
   Figurenrahmen und verschwanden unter dem Beschnitt. Jetzt eigene Ebene am
   unteren Rand, ein Chip pro Figur, Farbe = Akzent.
4. **Lichtangleich des Casts — erledigt.** Sechs Filterregeln (Nacht 0,72
   Helligkeit / −8° Hue, Sturm entsättigt, Dämmerung Sepia). Gemalte Figuren
   kleben nicht mehr auf gemaltem Licht.
5. **Offen:** H1 bricht auf „… SECHS / ZUSTÄNDE“, die Faktenleiste lässt ein
   Datums-Pill allein stehen, `favicon.ico` fehlt (404), Pool-Karten haben
   unterschiedlich hohe Beschriftungen, die 54 Buttons haben keinen
   einheitlichen Fokusring.

## 5 UX-Punkte

1. **Intuitive Bedienbarkeit: drei Wege für denselben Zustand.** Matrix-Zellen,
   Zustands-Chips oben und Emotions-Chips an der Bühne setzen alle `globalState`.
   Drei Bedienelemente, ein Effekt — das ist keine Flexibilität, das ist
   Redundanz. Ein Weg bleibt, die anderen werden Anzeige.
2. **Traceability: von der Karte kommt man nirgendwohin.** Unter jedem Gesicht
   stehen Gattung und Merkmale, aber kein Pfad, keine Bildgröße, kein Copy,
   kein „verdrahtet in Bühne/Forum/Akte/Gilde“ und kein Link auf `CAST.md`.
   Für eine Abnahme ist das der größte Einzelverlust.
3. **Auffindbarkeit: 30 Karten ohne Filter.** Keine Suche, kein Filter nach
   verdrahtet/Reserve, keine Kennzeichnung „Rollengesicht“ vs. „Reserve“.
   Bei 30 Einträgen ist Scrollen die einzige Navigation.
4. **Beleg statt Behauptung.** Es gibt keinen Block „30/30 geladen, 7,6 MB,
   Ladezeit X“. Die Screenshot-Sicht hat genau daran gelitten: Lazy-Loading malte
   leere Karten, und ohne `decode()`-Warten sah die Abnahme kaputt aus, was nicht
   kaputt war. Das Labor muss das selbst anzeigen.
5. **Rückmeldung und Tastatur.** Der Tageslauf hat keine Pause und keinen
   Fortschritt, der Zustandswechsel keine `aria-live`-Ansage, die Segmentschalter
   kein `aria-pressed` in allen Fällen, und der Bewegungs-Schalter stoppt die
   CSS-Animationen, aber nicht den Sheet-Loop. Wer ohne Maus arbeitet, sieht
   nichts davon.

## Abgleich mit Audit 3

| Offener Punkt | Status |
|---|---|
| 1 · Zustandsbilder im neuen Cast | **erledigt** — 25 neu gezogen, Idle = Porträt, Tafeln und Sheets neu gebaut. |
| 2 · Produktions-UI im Browser | **offen** — viertes Audit in Folge; die Preview ist belegt, die laufende Runtime nicht. |
| 3 · `test:assets` für States/Sheets | **teilweise** — `test:scene` prüft States, Räume, Requisiten, Alpha und Budget; die Sheets selbst (Frame-Rechtecke) noch nicht. |
| 4 · Duplikat-Grenze ab 31 | **offen** — weiter nur dokumentiert. |
| 5 · Helles Haar entzerren | **nicht angefasst** — bewusst: die Merkmale tragen die Unterscheidung, ein Haarfarben-Tausch wäre eine zweite Runde. |
| 6 · Merkmals-Überschneidung semantisch | **offen** — der Test prüft weiter Strings. |
| Neu: braune Fläche ersetzt | **nur im Preview** — Auftrag 1. |

## Schwelle

**8.79 ≥ 8.50 — Merge für die Preview- und Asset-Ebene freigegeben.**

Die laufende Bühne ist **nicht** Teil dieser Freigabe: solange `studio.js` die
SVG-Wäschen zeichnet, ist der Satz „die braune Fläche ist ersetzt“ im Leitstand
falsch. Die Assets und das Labor sind es wert, gemergt zu werden; die
Produktionsverdrahtung ist der nächste Auftrag, nicht ein Nachtrag.

## Umsetzungsaufträge zur Abnahme

1. **Produktionsbühne umstellen.** `studio.js`-Hintergrund durch
   `room-<situation>.png` ersetzen, Knoten und Kanten darüber, Fallback auf die
   bisherigen Wäschen, wenn das Bild fehlt. Situation aus dem Lauf ableiten
   (ruht = Morgen, arbeitet = Mittag/Dämmerung, gescheitert = Nacht, Sturm bei
   Fehlerwelle) oder fest auf Morgen. Beleg: Screenshot der laufenden UI,
   Ladezeit, kein Layoutsprung. **Das ist der Blocker für die Abnahme.**
2. **Einen Zustandsweg bauen.** Die Emotions-Chips an der Bühne bleiben, Matrix
   und Kopf-Chips werden reine Anzeige — oder umgekehrt. Nicht drei.
3. **Traceability pro Karte.** Vierte Zeile mit `/ui/agent-<id>.png`, Größe in
   Byte, Copy-Button, Chips „Bühne · Forum · Akte · Gilde“, Link auf `CAST.md`.
4. **Filter und Suche im Pool.** Textfeld, Filter „verdrahtet / Reserve“,
   Kennzeichnung des Rollengesichts. 30 Einträge sind keine Liste zum Scrollen.
5. **Beleg-Block im Labor.** „30/30 geladen · 7,6 MB · Ladezeit X ms“, ermittelt
   aus `PerformanceObserver` und `img.complete`. Die Abnahme darf nicht von
   Timing beim Screenshot abhängen.
6. **UI-Feinschliff.** Favicon, `text-wrap: balance` auf der H1, Faktenleiste als
   `auto-fit`-Grid, einheitlicher `:focus-visible`-Ring, gleiche Kartenhöhen.
7. **Requisiten ausrichten.** Farn steht Shinon auf der Schulter, Papiere und
   Becher schweben über der Tischkante, die Hängelampe hängt über dem Plan.
   Drei Positionen, kein neues Asset.
8. **`test:scene` erweitern.** Alpha-Deckung je Freisteller (nicht nur „hat
   tRNS“), Zustands-Freisteller einer Figur mit identischer Bounding-Box, und
   die Frame-Rechtecke der Sheets aus Audit 3.
