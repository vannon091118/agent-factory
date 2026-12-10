# Phasenplan — UI-Rework/Overhaul

Stand 08.12.2026. Der Plan beschreibt die Reihenfolge, die Abnahme je Phase und
was ausdrücklich **nicht** dazugehört. Grundlage ist die
[Bestandsaufnahme](01-bestandsaufnahme-2026-12-08.md).

Leitsatz: **eine Wahrheit pro Ding.** Ein Einstieg, ein Store, ein PNG-Manifest,
eine Registry. Was eine zweite Wahrheit braucht, ist kein Feature, sondern ein
Rückfall in den Zustand, der diesen Umbau ausgelöst hat.

## P0 — Schnitt und Fundament (erledigt 08.12.2026)

**Ziel:** Legacy raus, ein Einstieg, testbare Struktur.

- 23 klassische UI-Dateien entfernt; `/klassik` → 302, `/ui.js` → 404.
- `registry.js` + `panels.jsx`: Shell kennt keine Panels, nur Bereiche.
- `assets.js`: PNG-Pfade, Uhr, Sturm, Fallbacks an einer Stelle.
- `ui-modules.mjs` ersetzt die Legacy-ID-Prüfungen (25 Prüfungen).
- Daemon frisch gestartet, Build grün.

**Abnahme:** `npm run build:ui` Exit 0; `ui-modules` 25/25; `l4-selectors`,
`panel-logic`, `paths-guard`, `portraits` Exit 0; `/` liefert `l4.html`,
`/klassik` 302.

## P1 — PNG-Bühne (erledigt 08.12.2026)

**Ziel:** Die Bühne zeigt die Bilder, die es gibt — nicht einen zweiten
SVG-Renderer daneben.

- `RoomStage.jsx`: Raum, Requisiten, Wipe, 16:9-Rückfall bei fehlender Datei.
- `SwarmStage.jsx`: Figuren als Bilder, Ring pro Rolle, Statuswort pro Zustand,
  Owner-Plakette, Daemon/Provider, SVG-Kanten aus `l4-scene.js`.
- Sechs Bühnenschnitte `room-<situation>-stage.png` (1060×560) über
  `npm run assets:rooms`.
- Sichtprüfung im Preview bei 778 px und 1440 px.

**Abnahme:** Raum-PNG lädt (`naturalWidth > 0`), `data-situation` gesetzt,
Figuren klickbar (Dossier öffnet), kein horizontaler Overflow, Build grün.

## P2 — Austauschbarkeit hart machen (offen, als Nächstes)

**Ziel:** Ein Panel austauschen, ohne App, Layout oder Tests zu kennen.

1. **Panel-Vertrag dokumentieren und prüfen.** Jeder Eintrag braucht `id`,
   `label`, `order`, `pane`, optional `badge`, `anchor`, `mount`. Ein Test
   rendert die Registry ohne Store und prüft Anker gegen die DOM-IDs.
2. **Overlays aus der Shell lösen.** `DrawerHost` ist heute ein 813-Zeilen-Monolith
   mit sieben Ansichten; jede Ansicht wird ein eigener Overlay-Eintrag mit
   eigenem `id` (config, perf, history, dossier, release …).
3. **Monitor-Unteransichten entkoppeln.** `App.jsx` behandelt `pane: 'monitor'`
   noch als Sonderfall; das gehört in den Registry-Vertrag (Gruppe mit Kindern).
4. **Sidebar als Baustein.** `WorkspaceSidebar` (464 Zeilen) trägt Projekte,
   Sessions, Gilde, GitHub und Status; aufteilen in drei Einträge.

**Abnahme:** Ein neues Panel lässt sich allein durch `panels.jsx` hinzufügen,
und `ui-modules` bleibt grün. Ein entferntes Panel hinterlässt keinen toten
Knopf und keinen leeren Bereich.

## P3 — Zustandsbilder und Requisiten (offen)

**Ziel:** Das Bild sagt dasselbe wie das Statuswort.

1. **Zustandsbilder für die 25 Rollen.** 25 × 5 Fassungen (idle ist das
   Porträt). Weg: dieselbe Kette wie `scene-build.mjs`, ein Freisteller je
   Rolle, Ausschnitt-Union über alle Zustände. Bis dahin bleibt der Fallback
   Porträt — dokumentiert, nicht versteckt.
2. **`npm run test:assets`.** Jede Manifest-Datei existiert, hat die erwartete
   Größe, Alpha liegt vor, `stateCutForPool` liefert nur für Kernfiguren.
3. **Requisiten je Breakpoint.** Positionen und Höhen in `assets.js` als
   Komposition mit zwei Fassungen (breit/flach); Test prüft, dass keine
   Requisite außerhalb 0–100 % liegt.
4. **Raum-Foreground.** Optional eine Vordergrund-Ebene (Tischkante) über den
   Figuren, damit der Cast im Raum sitzt statt davor. Nur mit eigener
   Freisteller-Kette, kein gemaltes Overlay.

**Abnahme:** `stateCutForPool` hat für jede Rolle ein Bild; `test:assets` grün;
Screenshot mit zwei Zuständen derselben Rolle.

## P4 — Verhalten und Abnahme im Browser (offen)

**Ziel:** Nicht nur „rendert“, sondern „bedienbar“.

1. **Klick-Durchlauf:** Drawer (Job/Akte/Modell), Release-Fenster, Level-Popup,
   Gilden-Handwahl, Session anlegen/archivieren.
2. **Release-Fenster** bekommt seine eigene Browser-Abnahme zurück
   (`release-api` prüft heute nur Shell und Bühne, nicht das Modal).
3. **Responsive:** 390/900/1440 sind im Test; 899/901 und 1240 bleiben offen.
4. **Bewegung:** Wipe und Requisiten unter `prefers-reduced-motion` belegen
   (Screenshot + `matchMedia`-Emulation).
5. **Leistung:** Bundle-Größe und First-Paint der Bühne messen, nicht behaupten.

**Abnahme:** Ein Protokoll je Interaktion mit Screenshot; `responsive` und
`release-api` grün mit Chromium, sonst ausdrücklich Umgebungslücke.

## P5 — Aufräumen (offen, klein)

1. `theme-base.css` (146 KB) in Tokens, Primitives und Panel-Komponenten
   schneiden; tote klassische Selektoren messbar entfernen.
2. `docs/audits/weights/04-typography-ui.md` als historisch markieren
   (`theme.css` existiert nicht mehr).
3. `factory/README.md` und `docs/weights.md` auf die neuen Dateien zeigen.
4. `MILESTONES.md` bleibt eingefroren; keine Migration nebenbei.

## Nachgetragen 08.12.2026 — Testkette nach dem Schnitt

Der Schnitt hat drei Suiten entwurzelt, die ausschließlich gelöschte
Browser-Module prüften. Sie sind nicht gestrichen, sondern auf die neue
Wahrheit umgeschrieben:

| Suite | vorher | jetzt | prüft |
|---|---|---|---|
| `graph.mjs` | 40 | 13 | `l4-scene.js`: Deckel bei sechs Figuren, Rollenknoten, Paare aus dem Board, Delegation, Lastfarbe, Missionssignatur |
| `projection.mjs` | 13 | 10 | `l4-projection.js`: Normalisierung, `job.added`/`finished`/`changed`, Hinweise bleiben UI-only |
| `performance.mjs` | 17 | 9 | `l4-performance.js`: Hardware, Startstufe, manuelles Umschalten |
| `progression.mjs` | 27 | 27 | Teamstreifen jetzt über `l4-team.js`, Akte und Effekte unverändert |

Dabei fiel ein echter Fehler auf: `diffSnapshots` reichte jeden Snapshot mit
`jobs` unverändert durch und stürzte bei fehlendem `threads` ab. Es normalisiert
jetzt alles, was nicht vollständig normalisiert ist.
`npm test` läuft mit 374/374 grün (113 s).

## P6 — Lebendiger Leitstand, Phase 1 (erledigt 09.12.2026)

**Ziel:** Optik und Interaktion, kein neuer Fließtext. Branch `lebendig/ui`,
Worktree `../agent-factory-ui`, Basis `edad0dc`; `ui-dist` unangetastet.

- Forum: Karten mit Luft, Notizkarte für die letzte Antwort, Segmentfilter,
  Suchfeld mit eigener Zeile und Fokusring, Hover mit zwei Schattenebenen.
- Shell: eine warme Haarlinie statt fünf Fremdakzente; Auswahl über
  Papierfläche und Limonenmarke statt Limonenvollfläche; Kennzahlen ab 1100 px
  als Scrollstreifen.
- Verlauf: gleicher Zeilenrhythmus, gleiche warme Fläche.
- Bühne: Ebenen-Tiefe 2–8 px mit 700 ms Nachlauf, aus bei `not` und
  `prefers-reduced-motion`.
- Mission: `.mission-grid` behält seine Höhe, kein Text liegt mehr übereinander.
- `BoardPanel`: `itemHeight` von 156 auf die gemessene Obergrenze (252/288)
  gezogen; variable Kartenhöhen bleiben offen.

**Abnahme:** 0 Clips und 0 Überlappungen bei 1440 px, 1 bekannter Clip bei
900 px (Missions-Hinweis, vorher schon da); Tiefe bei `full` belegt und bei
`not` auf 0 gegengeprüft; `npm test` und `npm run test:docs` grün.
Beleg: [04-phase-1-optik.md](04-phase-1-optik.md). Richtung für Phase 2:
[03-posts-aus-ereignissen.md](03-posts-aus-ereignissen.md).

## Nicht Teil dieses Overhauls

- Kein neues Farbsystem, keine neuen Schriften, kein Hell/Dunkel-Umschalter.
- Keine erfundenen Daten, kein Demo-Modus, keine Attrappen.
- Kein WebGL, kein zweiter Renderer, keine Canvas-Effekte „weil es geht“.
- Keine 125 Zustandsbilder per Sammelaufruf ohne Freisteller-Kette.

## Risiken

| Risiko | Wirkung | Gegenmittel |
|---|---|---|
| Zwei Wahrheiten kehren zurück (Bildpfad im JSX) | Ansichten laufen wieder auseinander | `ui-modules` prüft Manifest; kein Pfad außerhalb `assets.js` |
| Registry wird zum zweiten Router | unbemerkt tote Einträge | Test: jeder Eintrag hat Anker + Mount; doppelte IDs verbieten |
| Chromium fehlt auf dem Prüfhost | „grün“ ohne Browser | Umgebungslücke nennen, nicht als PASS zählen |
| Zustandsbilder ohne Union | Kopf springt beim Zustandswechsel | Ausschnitt-Union über alle sechs Fassungen, Test je Figur |
| Panel-Umbau bricht Store-Auswahl | leere Ansicht nach Reload | IDs bleiben (`chat`, `mission`, `monitor`, `swarm`, `router`) |
