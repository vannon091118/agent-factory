# Design-Quelle: `factory_warm_studio_living_agent_workspace.html`

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

2433 Zeilen, standalone (CSS 10–916, HTML 917–1063, JS 1064–2432). Demo-Datei mit erfundenen Agenten (Kuro, Mia, Camilla, Ren, Sora) und fester Szene, kein Live-Anschluss außer einem optionalen `fetch('/api/status')`.

## Tokens (aus `:root`)

| Rolle | Wert |
|---|---|
| Grund | `--studio-void #110d0a`, `--studio-wall #18120e`, `--studio-wood #221913`, `--studio-panel-solid #1e1611` |
| Flächen | `--studio-panel rgba(27,20,15,.90)`, `--studio-card rgba(38,28,21,.88)`, `--studio-card-hover rgba(49,36,27,.96)` |
| Schrift | `--paper #efe9de`, `--paper-muted #b8aea0`, `--paper-dim #7e7467` |
| Haarlinien | `--hair rgba(239,233,222,.11)`, `--hair-strong rgba(239,233,222,.22)` |
| Signale | `--signal #d7ff3f`, `--warn #ffb84d`, `--bad #ff6259` |
| Identität | `--mint #6ef7c8`, `--lavender #c29bff`, `--peach #ffae82`, `--sky #78c8ff`, `--sakura #ff9ec4` |
| Fonts | `--font-sans "Inter"`, `--font-serif "Newsreader"`, `--font-mono "JetBrains Mono"` — alle drei per Google-Fonts-Link geladen |
| Radien | Panels 16 px, Porträts 28 px (Owner 31 px), Inputs/Buttons 8–9 px, Chips 5–6 px, Kapseln 14 px |
| Schatten | Panels `0 22px 54px rgba(0,0,0,.62)`, Porträts `0 12px 28px rgba(0,0,0,.5)`, Kapseln `0 12px 30px rgba(0,0,0,.45)` |

Theme-Objekt `THEMES` liefert pro Identität `accent`, `glow`, `soft` und ein passendes Sprechblasen-Tripel `bBg`/`bBorder`/`bText` (helles Papier mit Akzentkante) — dieselbe Farbe trägt Knoten, Ring, Kante, Blase und Beleg-Punkt.

## Layout

- `.studio-stage`: `100vw × 100vh`, `overflow:hidden`; Hintergrund aus drei Radialverläufen (warmes Atelierlicht), einem 64-px-Senkrechtstreifen und einem 165°-Verlauf `#1a130f → #100c09`.
- `.studio-stage::before`: Punktraster 1 px / 28 px, per `mask-image: radial-gradient(...)` zur Mitte ausgeblendet — Papierstruktur ohne Bilddatei.
- `canvas#swarm-canvas` (z-index 1) trägt Kanten, Daemon, Provider, Key-Hops, Pakete, Funken; `.character-layer` (z-index 5, `pointer-events:none`) trägt die Porträts als DOM. Zwei Ebenen, klare Aufgaben.
- `.top-bar` (absolute, 10/12 px, z-index 35) mit zwei `.glass-pill`-Gruppen: links Marke + 6 Kennzahlen, rechts Fensterleiste.
- `.floating-panel`: frei schwebende Fenster, 365 px breit, `max-height: calc(100vh - 145px)`, `backdrop-filter: blur(16px)`, `z-index:24`, offen `z-index:24 → .topmost 30`.
- `.bottom-composer`: `position:absolute; bottom:12px; left:50%`, `width:min(980px, 100vw-24px)`, Grid `1.35fr 1fr` — Auftrag links, Forum rechts.

## Komponenten

- **HUD**: `.hud-k` 9 px Mono, Sperrung `.14em`, Großbuchstaben; `.hud-v` 17 px Serif mit `tabular-nums`; `.hud-v.mono-sm` 10.5 px Mono, `max-width:145px`, Ellipsis. `.mini-bars`/`.mini-bar` (4 px, Höhe = Auslastung, `.warm`/`.cool`), `.spark-svg` 66×18.
- **Porträt**: `.portrait-box` 96 px (Owner +6 px), `.portrait-aura` radialer Glow, `.receipt-dot` 12 px mit vier Zuständen (`open` gefüllt Bernstein, `fetched` nur Ring, `seen` Papier, `done` Limone), `.done-tick` Limone 22 px, `.zzz-tag` mit `zzzRise`.
- **Knotenlabel**: `.node-caption` als kleine Glasplatte unter dem Porträt, `.node-name-line` 12.5 px fett + Status, `.node-meta-line` 9.5 px Mono mit Rolle/Owner.
- **Sprechblase**: `.manga-bubble` 185–265 px, Papier `#f5efe4`, 2-px-Rand in Akzentfarbe, Radius 18 px, Sprechblasen-Schwanz per `::after` (11 px, 45°); Varianten `.pos-top/.pos-left/.pos-right`.
- **Fenster**: `.panel-header` (10/13 px, Cursor move, `⋮⋮`-Griff), `.panel-title` 10.5 px Mono, Sperrung `.14em`, `.panel-close` 22 px mit rotem Hover; `.panel-body` scrollt, `user-select:text`.
- **Forum**: `.forum-card` (Karte auf Karte, 12 px Radius, Hover hellt auf), `.forum-card.fresh` mit Limonen-Rand; `.status-strip` als Zustandszeile; `.ping-chip` mit vier Zuständen (`open` gefüllt, `fetched`/`seen`/`done` als Outline).
- **Listen**: `.list-row` Grid `74px 1fr auto auto`, 11 px Mono; `.state-tag` 9.5 px mit Statusfarben (`complete`, `running`, `blocked`, `failed`).
- **Strom**: `.ev-line` Grid `56px 120px 1fr`, `.fresh` mit Limonen-Hintergrund; `.f-chip.on` invertiert (Papier auf Void).
- **Akte**: `.kv-grid` 105 px Label + Wert, `.code-box` als Papierkasten für Auftrag/Ergebnis, `.p-input/.p-select/.p-textarea` mit Limonen-Fokus.

## Bewegung

- `pulseBeat` 2.4 s auf `.status-dot.live` (Box-Shadow-Ring), `gentleBob` 2.2 s ±3 px auf `.agent-node.working .portrait-box`, `zzzRise` 2.8 s auf schlafenden Knoten, `panelAppear` 0.22 s (6 px + 0.97 Scale).
- `.agent-node` animiert `left/top` 0.75 s mit `cubic-bezier(.22,1,.36,1)` — Wanderungen wirken wie Bewegung, nicht wie Sprung.
- Sprechblasen: `opacity .24s`, `transform .26s` mit leichtem Scale; Position wird vor dem Zeigen kollisionsfrei gewählt.
- Canvas: Kanten als quadratische Bezierkurven, `lineWidth = 1.3 + min(5, log10(tokens+10) - 1.2)` (Payload-Dicke), Unsinn mit `globalAlpha`; Chat-Pakete wandern 1.15 s entlang der Kurve, zerfallen am Ziel in 7 Funken.
- Blinzeln: `setInterval(400ms)`, pro Knoten versetzt (`blinkOffset`), 140 ms geschlossen.

## Responsive

Nur ein Breakpoint: `@media (max-width: 920px)` — Composer wird einspaltig, `.floating-panel` auf `calc(100vw - 24px)` mit `left:12px !important`. Panels bleiben schwebend, die Bühne bleibt 100 vh; keine Tab-Leiste, kein Umbau der Knotenpositionen.

## Was hier nachweislich am besten funktioniert

1. **Bühne statt Dashboard**: Vollflächiger, warmer Grund (`--studio-void` + drei Radials + Punktraster) lässt den Graphen wie ein Raum wirken, nicht wie ein Widget. Kein Bild, nur Verläufe — billig und trotzdem teuer.
2. **Zwei Ebenen für den Schwarm**: Canvas für Kanten/Fluss, DOM für Gesichter. Porträts bleiben scharf und animierbar (`.portrait-box` + `gentleBob`), während die Canvas-Nähte weich bleiben.
3. **Beleg-Punkte am Porträt** (`.receipt-dot.open/.fetched/.seen/.done`): vier Zustände, die man ohne Legende liest — die beste Status-Erfindung der Datei.
4. **Sprechblasen mit Kollisionslogik** (`showBubble`): erst `pos-top`, bei geringem y oder Nachbarn darüber `pos-left/right`. Das ist der Unterschied zwischen „Chat-Log" und „Bühne".
5. **HUD als Kapsel**: Serif-Ziffern (`Newsreader`, 17 px) gegen Mono-Labels (9 px, Sperrung) — Zahlen wirken wie gesetzt, Labels wie Technik. Mini-Bars + Sparkline in 40 px.
6. **Fokus-Modus**: `btn-focus-stage` schließt/öffnet alle Fenster in einem Klick — der Graph bleibt, das Werkzeug verschwindet.
7. **Szene mit Dramaturgie**: `runStudioScene()` erzählt in 10.6 s Auftrag → Blase → Paket → Beleg `seen` → `done` → Ruhe. Kein Zufall, sondern eine ablesbare Geschichte.

## Schwächen, die NICHT übernommen werden

- **Monolith**: 2400 Zeilen, alles global (`studio`, `ctx`, `bubbleTimers`). Die Haupt-UI bleibt modular (ein Modul je Aufgabe).
- **Google Fonts**: drei Netzabhängigkeiten; unser Leitstand läuft offline mit System-Stacks.
- **Provider unsichtbar**: bei 1440×900 liegt die Provider-Karte bei `x≈0.87` hinter dem standardmäßig offenen Forum-Fenster (ab `x≈815`). Default-Layout und Panel-Position widersprechen sich.
- **Fensterstapel**: alle `.floating-panel` starten bei `top:66px; left:14px` — beim Öffnen mehrerer Fenster liegt alles exakt übereinander.
- **Maus-only-Drag**: `mousedown/mousemove` auf `[data-drag]`, kein Pointer Events / Touch; mobil nicht verschiebbar.
- **Initialen statt Gesichter** im Forum (`.avatar-chip` mit `--h`-Hue) — inkonsistent zur Bühne, die bereits Gesichter hat.
- **Erfundene Namen und Daten** (Mia/Camilla/job-701) als Default; ein Leitstand darf leer sein, aber nicht lügen.
- **Leere untere Bühnenhälfte** bei 1440×900: Knoten sitzen in `y 0.25–0.77`, der optische Schwerpunkt liegt oben; unten bleibt tote Fläche.
- **`left/top`-Animation** ist layoutteuer; `transform: translate3d` wäre billiger, wenn viele Knoten wandern.

## Übernahme-Empfehlung für `factory/ui/`

Bühne + Kapsel-HUD + Beleg-Punkte + Sprechblasen-Kollision + Fokus-Modus + Serif/Mono-Kontrast übernehmen; Fensterstapel, Fonts, Demo-Daten und den Monolithen nicht. Die Gesichter kommen aus `char-01..09.jpg` (echte Chibis), nicht aus den generierten SVG-Porträts.
