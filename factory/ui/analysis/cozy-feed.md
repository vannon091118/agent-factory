# Historische Zielversion: `factory_cozy_anime_office_studio_feed.html`

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Historische Quelle: `factory/ui/Target_version/factory_cozy_anime_office_studio_feed.html` (2 321 Zeilen, standalone); das Archiv wurde am 2026-12-08 aus main entfernt.
Diese Notiz beschreibt, was dort funktioniert und was für die Haupt-UI taugt — keine Änderung an der Datei.

## Tokens

Farben (`:root`):
- Grund: `--bg-night #11131b`, `--bg-room #161923`, `--bg-panel #1a1e2a`, `--bg-card #212636`, `--bg-elevated #282e41`
- Linien: `--hair rgba(248,244,236,.08)`, `--hair-strong rgba(248,244,236,.16)`
- Schrift: `--cream #f8f4ec`, `--muted #a6abbe`, `--dim #71768b`
- Identität: `--lime #d7ff3f`, `--lavender #c7a4ff`, `--mint #74f2c8`, `--sky #82ceff`, `--peach #ffb48a`, `--sakura #ffa3c7`
- Status: `--warn #ffc46b`, `--bad #ff707d`

Typografie: `--sans` Inter/System, `--serif` Iowan/Palatino/Georgia, `--mono` ui-monospace.
Größen: 10 – 15,5 px; Überschriften 13–15,5, Fließtext 12,5, Meta 10,5–11. Keine Displaygröße — die Bühne trägt, nicht die Schrift.

Radien: 999 (Pills), 20 (Bubble), 18 (Modal), 16 (Post), 13–14 (Avatar/Nameplate), 10–11 (Inputs/Boxen).
Schatten: `0 14px 32px rgba(7,9,15,.48)` (Porträt), `0 24px 56px rgba(0,0,0,.6)` (Modal), `0 10px 26px rgba(0,0,0,.4)` (Toast).

## Aufbau

`.app-shell` = Grid `50px 1fr 48px` (Kopf, Bühne+Feed, Composer), `html/body{height:100%;overflow:hidden}`.
`main` = `1fr minmax(350px, 31vw)`; `main.feed-hidden{grid-template-columns:1fr}` — der Feed ist zuschaltbar, die Bühne gewinnt immer.
`.stage-area` trägt drei weiche Radial-Washes (peach .09, lavender .06, mint .05) über `--bg-room`; kein Raster.
Ebenen: `#graph-canvas` z2 → `.portrait-layer` z6 (DOM, `pointer-events:none`) → `.agent-card` (pointer-events:auto) → `.comic-bubble` z22 → `.inspector-modal` z28 → Header z30.

## Komponenten

- `.stage-caption-bar` (top 16 / left-right 18): `.story-pill` (rgba(26,30,42,.82), blur 12, 12 px) links, `.subtle-telemetry` (11 px, Pill) rechts — Status in einem Satz, Details auf Klick.
- `.agent-card`: absolute, `translate(-50%,-50%)`, `transition: left/top 1.05s cubic-bezier(.22,1,.36,1), opacity .65s, transform .55s`. Zustände `.entering` (scale .84, -36 %), `.leaving` (scale .8), `.highlighted`, `.working` (Bob 2,6 s ±4 px), `.sleeping`, `.done`.
- `.portrait-frame`: `--portrait-size` 104/96/88 px nach Agentenzahl, Radius 32, Border 2,5 px in `--char-accent`, Glow-Schatten; Hover `translateY(-2) scale(1.03)`.
- `.sleep-zzz` (cozyZzz 3,2 s), `.done-star` (23 px Limone, ✓).
- `.name-plaque` (rgba(24,28,40,.85), blur 8, Radius 14, max 175): `.char-name` 13,5/700 + `.char-mood` 11 px mit `.mood-dot` 6 px — `working` mint+Glow, `active` lime, `sleeping` sky, `blocked` warn, `done` lime. Text: „arbeitet konzentriert", „koordiniert", „verfügbar", „schläft", „wartet".
- `.comic-bubble`: min 185 / max 255, Papier `#fffaf2` (pro Palette getönt), Text `#191c26`, Border 2,2 px in Akzentfarbe, Radius 20, `dir-top|dir-right|dir-left` mit echtem Schweif (11 px rotiertes Quadrat). `.bubble-header` 10,5/700 `#545b75`, `.bubble-text` Serif 13,5/1.38.
- `.studio-feed`: Panel mit `border-left`; `.feed-header` h2 13/700 uppercase .06em + `.feed-counter` (11 px, mint, Pill).
- `.team-presence-bar`: 9/14 Padding, `overflow-x:auto`, `.presence-chip` (bg-card, Pill, 11 px, `.presence-mini` 22 px rund).
- `.social-post`: bg-card, Radius 16, 13/14, `postPopIn .35s`; `.newest` Border lime .45; Hover elevated.
- `.post-head` mit `.post-avatar` 38 px (Radius 13, Border in Akzent), `.post-author-info` 13/11, `.post-badge.open|closed`.
- `.post-headline` Serif 15/600, `.post-content` 12,5/1.46 `#e4e0d8`, `.mention-tag` 10,5 Pill (`.done` lime .12), `.post-thread-replies` mit 2 px mint-Balken, `.thread-reply`/`.reply-avatar` 22 px (Radius 7), `.post-footer` 11 px dim.
- `.inspector-modal`: absolut top 58 / left 18, `width:min(430px,100% - 36px)`, `max-height:calc(100% - 110px)`, blur 16, Radius 18; `.info-row` 110px/1fr, `.detail-box`.
- `.composer` 48 px, Inputs bg-card Radius 10, Fokus lime; `.toast-msg` mittig über der Leiste.

## Interaktion / Bewegung

- Porträt erscheint/verschwindet über `.entering`/`.leaving` plus Doppel-`requestAnimationFrame` — kein Layout-Sprung.
- Blinzeln: pro Figur `nextBlink` mit Hash-Offset, 145 ms geschlossen, danach 2,6–5,4 s Pause; neu gezeichnet wird nur das SVG dieser Figur.
- Sprechblase: `openComicBubble(id, header, text, ms)`; Kollisionslogik wählt die Richtung (oben wenig Platz oder Figur darüber in dx < .16 / dy < .25 → seitlich, Seite nach `x > .54`).
- Nachricht wandert als Symbol entlang einer quadratischen Bezier-Kurve (`dispatchChatMessage`), Kante glüht bis `now + Dauer + 1000`; bei `prefers-reduced-motion` 250 ms statt 1 250.
- Feed-Hover setzt `highlightedAgents` aus Autoren + Antworten + Erwähnungen und hebt genau diese Figuren auf der Bühne hervor.
- `prefers-reduced-motion` schaltet Karten-, Bubble- und Porträt-Animationen hart ab.

## Responsive

Nur ein Breakpoint, 960 px: `main{grid-template-columns:1fr; grid-template-rows:58vh 42vh}`, Feed unter der Bühne mit `border-top`. Composer bleibt einzeilig; kein eigener Mobil-Umbau der Panels.

## Was hier besonders gut funktioniert (übernehmen)

1. **Bühne + optionaler Feed** (`main{1fr minmax(350px,31vw)}`, `.feed-hidden`): der Graph behält die Fläche, der Feed ist Kontext, nicht Hauptsache. Direkt übertragbar als zuschaltbare Spalte.
2. **Charaktere als DOM über dem Graphen** (`#graph-canvas` z2, `.portrait-layer` z6): Gesichter bleiben scharf und klickbar, Bewegung ist eine CSS-Transition auf `left/top` — kein Neuzeichnen der gesamten Szene.
3. **Namensschild mit Wort-Status** (`.char-mood` + `.mood-dot`): „arbeitet konzentriert" ist schneller zu lesen als ein Farbpunkt allein; Farbe bleibt Verstärkung.
4. **Sprechblase statt Toast** (`.comic-bubble` + `dir-*`): Aussagen kleben an der Figur, die sie macht, und weichen bei Platzmangel seitlich aus — das ist der Unterschied zwischen „Agent redet" und „System meldet".
5. **Feed-Karte mit Hierarchie** (Serif-Headline, Sans-Body, Mention-Chips, Thread mit kleinen Gesichtern, Badge offen/erledigt): ein Beitrag ist in 2 s erfassbar, ohne Tabelle.
6. **Deterministische Identität** (FNV-1a-Hash + `localStorage`): unbekannte Agenten bekommen stabil dasselbe Gesicht, statt bei jedem Reload neu zu würfeln.
7. **Porträtgröße nach Anzahl** (104/96/88 px über `--portrait-size`): die Bühne bleibt auch mit acht Figuren lesbar, ohne Layoutumbau.

## Was NICHT übernehmen

- **Canvas-Rendering** (`#graph-canvas`, DPR-Skalierung, Bezier-Handarbeit): unsere Schwarm-Ansicht ist SVG mit Text und Tests; ein Canvas würde Beschriftung, Tooltips und Prüfbarkeit wieder wegwerfen.
- **Skriptete Demo-Szene** (`playCozyDemoScene`, 20,4 s, `appState.sceneTimers`): feste Choreografie mit erfundenen Jobs und Feed-Posts. Der Leitstand zeigt echte Läufe; eine Attrappe widerspricht der Regel „keine erfundenen Daten".
- **Generierte Namen und localStorage-Identitäten** (`Yuki`, `Haru`, …): kollidiert mit dem festen Neuner-Cast und dem Charakterblatt.
- **`html,body{height:100%;overflow:hidden}` mit festem 50/1fr/48-Grid**: auf dem Telefon kämpft das mit Browserleisten und verhindert Panel-Scroll; unsere Mobil-Ansicht scrollt bewusst.
- **Porträt-SVG in jedem Feed-Chip neu rendern** (`renderAnimePortraitSVG` pro Presence-Chip und pro Antwort): teuer und unnötig, wenn Gesichter als JPG vorliegen.
- **11-px-Meta überall**: in dieser Datei Stilmittel, in einem dichten Leitstand schnell unlesbar; Mindestgröße und Kontrast der Haupt-UI gelten weiter.
- **Bläuliche Nachtpalette** (`#11131b`/`#161923`): die Struktur ist gut, die Farbe widerspricht der warmen Studio-Richtung der Haupt-UI.
