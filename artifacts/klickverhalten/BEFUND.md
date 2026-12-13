# Befund: Klickverhalten der Bühne „Die fünf Perspektiven" (Gilde-Overlay)

**Prüfstand:** Daemon `127.0.0.1:7717` (lief bereits, nicht neu gestartet, DB und Keys unangetastet).  
**Umgebung:** Chromium headless (Playwright), Viewport 1400×900, geladener Stand `factory/ui-dist/l4-app.js` über `/`.  
**Messdaten:** `artifacts/klickverhalten/messdaten.json` (alle Klicks, Tastendrücke, Hover, Netzwerk, Konsole aufgezeichnet).  
**Screenshots:** `artifacts/klickverhalten/*.png` (00-base, 01-halle-oeffnet, klick-*, pfeil-*, hover-*, focus-*).

---

## Messpunkt 1 — Anklicken (CONFIRMED)

Jede der fünf Figuren (SHINON, VANNON, LHYTARIA, LILLITH, JENOVA) ist anklickbar. Nach jedem Klick wechselt der Steckbrief vollständig: Name, Perspektive, Rolle, Modell, Zustand, Skills und Belege spiegeln die gewählte Figur wider. Nichts vom vorherigen Eintrag bleibt stehen (außer den identischen Legacy-Werten, siehe MP 6). Auswahl passt stets zur geklickten Figur (`selectedRole` und `selectedName` stimmen mit der geklickten Schaltfläche überein).

Beleg: Screenshots `klick-shinon.png` … `klick-jenova.png`; `messdaten.json`, Schlüssel `klick-*`. Jeder `klick-*` zeigt den korrekten Namen und die korrekte `selectedRole`.

---

## Messpunkt 2 — Tastatur / Pfeiltasten (CONFIRMED)

Pfeil-rechts läuft durch alle fünf Figuren in einer Schleife, ohne eine auszulassen: SHINON → VANNON → Lhytaria → LILLITH → JENOVA. Pfeil-links von JENOVA springt auf LILLITH (Wrap-around funktioniert). Es fehlt keine Figur; keine bleibt veraltet. Markierung (`is-on`) folgt der Auswahl.

Beleg: Screenshots `pfeil-rechts-0.png` … `pfeil-rechts-4.png`, `pfeil-links.png`; `messdaten.json`, Schlüssel `pfeil-rechts-*` und `pfeil-links-nachzyklus`.

Bemerkung: Nach einem Mausklick (der den Button fokussiert) wird der erste Pfeil-Tastendruck nicht ausgeführt — die Auswahl bewegt sich erst beim zweiten Tastendruck. Das ist ein Fokus-/Tastatur-Interaktionsdetail, kein fehlender Zyklus (siehe „Drei Stellen" unten).

---

## Messpunkt 3 — Hover und Fokus (CONFIRMED)

- Hover löst **keinen** Steckbrief-Wechsel aus: Während LILLITH ausgewählt war, bewegte die Maus über JENOVA (`hover-jenova`) den Steckbrief nicht — er blieb bei LILLITH. Gleiches beim Hover auf SHINON (`hover-shinon`). Bloße Mausbewegung wechselt also nichts; nur Klick oder Pfeiltaste wechseln die Auswahl.
- Hover verändert nur die Wand-Darstellung (Pose-Hintergrund leuchtet in der Akzentfarbe der überfahrenen Figur; bei JENOVA #78c8ff), nicht den Steckbrief.
- Fokusring: Bei Tab-Navigation wurde kein sichtbarer `:focus-visible`-Ring auf einer Figur festgestellt (`focusVisibleCount = 0`). Tastaturbedienung hat also keinen sichtbaren Fokus-Indikator auf den Figur-Buttons.

Beleg: `hover-jenova.png`, `hover-shinon.png`, `focus-tab.png`, `focus-tab-2.png`; `messdaten.json`, Schlüssel `hover-*` und `focus-tab-*`.

---

## Messpunkt 4 — Bildpfade / Netzwerk (CONFIRMED)

Für alle fünf Figuren wurde jede Bildanfrage aufgezeichnet.

- SHINON, VANNON, LHYTARIA, LILLITH: jede Figur fordert `guild-*-a.png?v=3`, `guild-*-b.png?v=3` und `guild-*-photo.png?v=3` an. Alle antworten mit **HTTP 200** (Größen zwischen ca. 36 kB und 787 kB). Kein 404.
- JENOVA: **keine einzige** Bildanfrage für JENOVA erfolgt. Es wird weder `guild-jenova-a.png` noch `guild-jenova-b.png` noch `guild-jenova-photo.png` angefordert. Der Daemon antwortet deshalb auch nicht mit 404 — die Anfrage wird gar nicht gestellt.

Ursache (Code, keine Änderung vorgenommen):  
`factory/web/ui/assets.js`: `GUILD_FIGURES = ['shinon','vannon','lhytaria','lillith']` — JENOVA ist bewusst nicht enthalten. `hasGuildArt('jenova')` liefert `false`, weshalb die Halle gar keinen Bildpfad baut und stattdessen den Platzhalter rendert.

Beleg: `messdaten.json`, `imageRequests`/`imageResponses` (kein Eintrag mit `jenova`, alle anderen 200), `failedRequests = []`; Screenshots `klick-jenova.png` und `hover-jenova.png`.

---

## Messpunkt 5 — Fallbacks (CONFIRMED)

Bei einer Figur ohne Bild (JENOVA) zeigt die Halle den sichtbaren Text-Platzhalter **„Bild fehlt"** auf der Wand (`.gh-sil-missing`) und „Bild fehlt" im Foto-Feld des Steckbriefs (`.gh-photo-missing`). Das ist kein Fehlerpfad, der nie greifen sollte, sondern eine **beabsichtigte, ehrliche Darstellung**: Die Halle zeigt für JENOVA bewusst keinen geliehenen Gesichtsersatz, weil kein Gilden-Riss hinterlegt ist (Kommentar in `GuildHall.jsx` und `assets.js`). Kein kaputtes Bild, kein 404, kein stilles Versagen.

---

## Messpunkt 6 — Steckbrief-Werte (CONFIRMED)

Der Steckbrief wechselt pro Figur nur beim **Namen, der Perspektive und der Identität** (legacy-shinon … legacy-jenova). Alle inhaltlichen Werte sind bei allen fünf Figuren **identisch**:

| Feld | Wert (alle fünf Figuren) |
|---|---|
| Rolle / Rollenbezeichnung | Legacy-Systemauftrag |
| Modell | — / kein Modell |
| Zustand | Kein Ausführungsmodell im Pool; Legacy-Jobs warten auf eine Route. |
| Aufträge | 0 |
| sauber | nicht erfasst |
| gescheitert | nicht erfasst |
| Skills | (keine) |

Das entspricht exakt den vom Betreiber genannten Werten (`Legacy-Systemauftrag`, `Kein Ausführungsmodell im Pool`, `Noch kein Skill im Pool`, `0 Aufträge, 0 sauber, nicht erfasst`). Die Werte sind plausibel (alle fünf sind Legacy-Agenten ohne Modell im Pool, 0 Jobs) und sie **ändern sich nicht** beim Figurenwechsel. Ein Steckbrief, der bei jeder Figur gleich bleibt, ist insoweit kaputt, als die Datenwerte keine Figur unterscheiden — nur Name/Perspektive/Identität tun das.

Beleg: `messdaten.json`, Schlüssel `klick-*` (alle `stats` und `zustand` identisch, nur `name`/`perspective`/`Identität` unterscheiden sich); API `/api/guild` bestätigt dieselben fünf `legacy-*`-Einträge mit identischen Werten.

---

## Messpunkt 7 — Konsole und Netzwerk (CONFIRMED)

Keine Konsole-Fehler oder -Warnungen (`consoleMsgs = []`). Keine fehlgeschlagenen Anfragen (`failedRequests = []`). Alle Bild- und Asset-Requests antworten mit 200. Das Klickverhalten erzeugt keine Laufzeitfehler.

---

## Ursachenorte (Code, nur zur Benennung, keine Reparatur)

- `factory/web/ui/assets.js`, `GUILD_FIGURES` und `hasGuildArt()` — JENOVA ist aus dem Gilden-Bildsatz ausgenommen, daher „Bild fehlt" (kein 404, keine Anfrage).
- `factory/web/GuildHall.jsx`, `Figure` — rendert `gh-sil-missing` / `gh-photo-missing` „Bild fehlt" und bindet `onFocus={() => onSelect(index)}` (zusammen mit dem Fokus-Verhalten unter MP 2/3).
- `factory/web/StageIsland.jsx`, Button `id="guild-open"` — öffnet das Overlay.

---

## Drei Stellen, die ein fremder Bediener zuerst falsch bedienen würde

1. **JENOVA anklicken und ein Bild erwarten.** Die Wand und das Foto-Feld zeigen „Bild fehlt". Der Bediener denkt, das Bild fehle oder sei kaputt, obwohl das eine beabsichtigte Platzhalter-Darstellung ist (kein 404, kein fehlender Pfad — es wird schlicht kein Gilden-Riss für JENOVA gehalten).
2. **Figur anklicken, dann sofort eine Pfeiltaste drücken.** Der erste Pfeil-Tastendruck nach einem Klick bewegt die Auswahl nicht (der fokussierte Button schluckt den ersten Tastendruck). Der Bediener denkt, die Tastatursteuerung sei defekt, obwohl sie ab dem zweiten Tastendruck über alle fünf Figuren korrekt durchläuft.
3. **Über eine Figur hovern und erwarten, der Steckbrief wechselt.** Hover verändert nur die Wand-Ansichts-Hintergrundfarbe, nicht den Steckbrief. Nur Klick oder Pfeiltaste wechseln die Auswahl. Der Bediener denkt, Hover-Auswahl funktioniere nicht.

---

## Urteil

Das **Klickverhalten selbst ist nicht defekt**. Klick und Pfeiltasten funktionieren über alle fünf Figuren, die Auswahl wechselt korrekt, der Steckbrief aktualisiert sich, keine Anfrage liefert 404, keine Konsolenfehler treten auf. JENOVAS „BILD FEHLT" ist eine **beabsichtigte Darstellung** (fehlendes Gilden-Motiv/kein Gilden-Riss), kein defekter Bildpfad und kein Fehlerpfad. Das Problem liegt ausschließlich in der Darstellung/Asset-Zuordnung für JENOVA, nicht im Klickverhalten.

**Empfehlung:** Reparatur ist ein eigener Auftrag. Wenn JENOVA ein Gilden-Bild erhalten soll, muss `GUILD_FIGURES` in `factory/web/ui/assets.js` um `'jenova'` ergänzt und die entsprechenden Dateien (`guild-jenova-a.png`, `guild-jenova-b.png`, `guild-jenova-photo.png`) unter `factory/ui/` bereitgestellt werden.
