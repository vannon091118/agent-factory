# UI-Bestandsaufnahme — Stand 08.12.2026

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Beleg, keine Absichtserklärung. Alle Zahlen sind aus dem Baum gezählt, nicht
geschätzt. Der Anlass: zwei parallele UI-Stände (Vanilla-Leitstand + React-L4)
hatten PNG-Ebenen, Animationen und Ansichten durcheinandergebracht. Diese
Aufnahme beschreibt, was vor dem Schnitt da war, was entfernt wurde und was
jetzt die Oberfläche trägt.

## 1. Was vor dem Schnitt da war

| Ebene | Umfang | Zustand |
|---|---|---|
| `factory/ui/*.js` | 45 Module | zwei Renderer für dieselbe Szene: SVG-Bühne (`graph.js`, `graph-scene.js`, `scene.js`) und PNG-Studio (`studio.js`, `webgl-room.js`) |
| `factory/ui/index.html` + `app.js` + `panels.js` + 17 Module | klassischer Leitstand | unter `/klassik` erreichbar, eigene Grid-, Fokus- und Werkbank-Logik |
| `factory/ui/l4.html` + `factory/web/*.jsx` | React-Shell | unter `/`; zeichnete die Bühne über den **Vanilla**-Renderer in `#bg-layer`/`#graph-layer`/`#fx-layer` |
| `factory/ui/theme.css` | 61 KB | klassisches Raster, zweite Wahrheit neben `theme-base.css` |
| `factory/ui/theme-base.css` | 146 KB | gemeinsame Tokens **und** klassische Komponenten |
| `factory/ui/studio.js` | 29 KB | Raum-PNG, Situationen, Wipe — **nur** im Klassiker verdrahtet |
| PNGs | 102 Dateien | 30 Porträts, 30 Freisteller, 30 Zustandsbilder (5 Kernfiguren × 6), 6 Räume, 6 Requisiten |
| Tests | `ui-ids.mjs` (29), `model-pool-ui.mjs` (35), `scene.mjs`, `responsive-ui.mjs` (13), `release-api.mjs` (18) | prüften fast ausschließlich klassische IDs, den klassischen Drawer und `/klassik` |

Der eigentliche Defekt war strukturell, nicht kosmetisch: **zwei Wahrheiten pro
Bild.** Porträts wurden in vier Panels über `cast.js` gelöst, die Bühne im L4
zeichnete aber gar keine PNGs, während der Klassiker Raum, Freisteller und
Requisiten als Ebenen verwaltete. Wer eine Ansicht änderte, änderte eine der
beiden Hälften.

## 2. Was entfernt wurde

23 UI-Dateien, 2 Tests und die zugehörigen npm-Skripte:

- Shell: `index.html`, `app.js`, `panels.js`, `boot.js`, `theme.css`
- Bühne: `studio.js`, `webgl-room.js`, `graph.js`, `graph-scene.js`, `scene.js`,
  `canvas-edges.js`, `bridges.js`, `buehne.js`
- Panels/Formulare: `drawer.js`, `chats.js`, `jobtable.js`, `jobform.js`,
  `team.js`, `history.js`, `release.js`, `ambient.js`, `projection.js`,
  `performance.js`
- Tests: `ui-ids.mjs`, `model-pool-ui.mjs` (mit ihren Targets)
- Skripte: `test:models:ui`, `test:scene`

`/klassik` und `/index.html` liefern jetzt `302 → /`; `/ui.js` und `/ui.css`
existieren nicht mehr (404). `/ui/domain.js`, `/ui/release-domain.js` und
`/ui/weights.js` bleiben Alias-Routen auf Servermodule.

## 3. Was jetzt trägt

### Einstieg und Auslieferung

- `factory/ui/l4.html` — der einzige HTML-Einstieg, lädt `fonts.css`,
  `theme-l4.css` (→ `theme-base.css` + `stage-room.css`) und `l4-boot.js`.
- `factory/server/static.mjs` — `/` und `/index.html` → `l4.html`, `/klassik`
  → 302; Flat-Allowlist `/ui/<name>.<ext>` und `/ui-dist/l4-*`.
- `factory/ui/l4-boot.js` — Store, Events, Scheduler, Puls; mountet
  `ui-dist/l4-app.js`. Kein `renderGraph`-Import mehr.

### Shell ohne Panel-Wissen

| Datei | Rolle |
|---|---|
| `factory/web/App.jsx` | rendert Bereiche: Topbar, Sidebar, Register, Monitor, Bühne, Overlays — **keine** Panel-Importe |
| `factory/web/ui/registry.js` | Vertrag: Bereiche, Reihenfolge, doppelte IDs verboten, Einzelplätze |
| `factory/web/ui/panels.jsx` | die eine Kompositionsstelle: 3 Register, 4 Monitor-Ansichten, 2 Bühnenansichten, 5 Overlays |
| `factory/web/StageIsland.jsx` | Rahmen (Kopf, HUD, Bühnen-Text); mountet die aktive Registry-Ansicht |

Ein Panel tauschen heißt: einen Eintrag ändern. `npm run test:ui:modules` prüft
den Vertrag (25 Prüfungen), nicht die Optik.

### PNG-Bühne

| Datei | Rolle |
|---|---|
| `factory/web/ui/assets.js` | einzige Pfadwahrheit: Situationen, Uhr, Sturm, Requisiten, Porträts, Zustandsbilder |
| `factory/web/ui/stage/RoomStage.jsx` | Raum-PNG, Requisiten-Ebenen, gefederter Wipe (1150 ms), 16:9-Rückfall |
| `factory/web/ui/stage/SwarmStage.jsx` | Figuren mit Porträt/Zustandsbild, Ring, Namensschild, Statuswort, Owner-Plakette, Daemon/Provider, SVG-Kanten |
| `factory/ui/stage-room.css` | Aussehen der PNG-Bühne; respektiert `prefers-reduced-motion` selbst |

Situationen folgen derselben Regel wie zuvor: Uhr (Nacht 20–5, Morgen 5–10,
Mittag 10–16, Dämmerung 16–20) und Sturm, wenn innerhalb von 90 s ein Job mit
`exit ≠ 0` endet. Kein Zufall.

### Assets (Ist)

| Gruppe | Anzahl | Maße |
|---|---|---|
| Porträts `agent-<pool>.png` | 30 | 384² |
| Freisteller `agent-<pool>-cut.png` | 30 | 384², Alpha |
| Zustandsbilder `state-<kern>-<state>-cut.png` | 30 (5 Figuren × 6) | 384², Alpha |
| Räume `room-<situation>.png` | 6 | 1280×720 |
| **Bühnenschnitte** `room-<situation>-stage.png` | **6 (neu)** | **1060×560** |
| Requisiten `prop-<name>.png` | 5 verwendet (6 vorhanden) | ≤ 512 |
| Schriften | 3 | WOFF2 |
| Gesamt `factory/ui/*.png` | 108 | — |

Die sechs Bühnenschnitte sind die in dieser Runde **fehlenden** PNGs: Die Bühne
rechnet in 1060×560, die Räume lagen in 16:9 — der Browser beschnitt je Breite
anders. `docs/agent-assets/stage-rooms.mjs` (`npm run assets:rooms`) schneidet
einmal, deterministisch, aus demselben Rohmaterial.

## 4. Bekannte Lücken (nicht behoben, absichtlich nicht kaschiert)

1. **25 Rollen haben keine Zustandsbilder.** Nur die fünf Kernfiguren besitzen
   `state-*-cut.png`; alle anderen zeigen ihr Produktionsporträt, auch wenn der
   Status „schmiedet“ lautet. Der Ring und das Statuswort tragen den Zustand,
   das Bild nicht. 125 neue Bilder sind kein Nebenprodukt eines Umbaus.
2. **Requisiten-Komposition ist eine Fassung.** Die fünf Positionen stammen aus
   dem Asset-Labor und sind für 1060×560 gedacht; je Breakpoint wurde nichts
   neu gesetzt.
3. **Kein Klick-Durchlauf.** Geprüft wurden Build, Struktur-Suiten und eine
   Sichtprüfung der Bühne im Preview. Drawer, Release-Fenster, Level-Popup und
   Gilden-Handwahl sind **nicht** durchgeklickt.
4. **Chromium-Suiten** (`responsive`, `release-api`) hängen an einer lokalen
   Playwright-Installation; ohne Binary sind sie Umgebungslücke, kein Beleg.
5. **Alte Doku-Inseln.** `docs/extras/`-freie Audits (z. B.
   `docs/audits/weights/04-typography-ui.md`) beschreiben `theme.css` und
   `index.html`. Sie sind historische Belege und werden nicht rückdatiert.

## 5. Prüfstand dieser Runde

| Lauf | Ergebnis |
|---|---|
| `npm run build:ui` | Exit 0, `l4-app.js` 594,04 kB / 151,78 kB gzip |
| `node factory/test/ui-modules.mjs` | 25/25 PASS |
| `node factory/test/l4-selectors.mjs` | 12/12 PASS |
| `node factory/test/panel-logic.mjs` | PASS |
| `node factory/test/paths-guard.mjs` | PASS |
| `node factory/test/portraits.mjs` | PASS (30 IDs, Bild + Freisteller) |
| `gate-probe.mjs` | PASS |
| Daemon | frisch gestartet, PID 11576, `/api/health` 200 |
| Sichtprüfung | `artifacts/ui-review/40-rework-stage.png` (mobile), `42-rework-desktop.png` (1440×900) |
