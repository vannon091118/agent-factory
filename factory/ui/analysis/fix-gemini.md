# fix_syntaxerror vs. gemini — welche Fassung zählt, was lohnt

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Quellen (Archiv am 2026-12-08 entfernt):
- `Target_version/fix_syntaxerror_in_living_agent_workspace.html` — 110.065 B, 3.122 Zeilen, 04:20
- `Target_version/gemini-code-1796441342815.html` — 110.131 B, 3.171 Zeilen, 04:29

## Diff

`diff -u` → 1.435 Zeilen, 100 Hunks, netto +49 Zeilen. Es ist **dieselbe App**; gemini ist die
spätere, wärmere Fassung derselben Datei. Kein Strukturumbau, sondern:

| A (fix) | B (gemini) | Art |
|---|---|---|
| `:root` kalt (`--bg-void #07080d`, `--dim #5d657d`) | warm (`#0d0f15`, `--dim #6c7185`, alle Pastelle eine Stufe heller) | Palette |
| `<title>Living Agent Workspace` | `Cozy Office Sim & Leitstand` | Titel |
| `grid-template-rows: 54px 1fr 50px` | `52px 1fr 48px` | 2 px straffer |
| keine | `.cozy-room-backdrop` (Fensterlicht + Lichtkegel, B:264) + `.tracification-desk` + `.key-hop-dot` (A:298 → B:311) | **neu** |
| keine | Backend-URL-Feld im Konfig-Drawer inkl. Offline-Hinweis (A:2454 → B:2469, Funktion B:2471) | **neu** |
| `api()` steht vor `getBackendBaseUrl()`; localStorage nur bei `file:`/`blob:` | `api()` nach unten; `getBackendBaseUrl()` liest localStorage immer zuerst | Umzug + Verhalten |
| HUD: Modus + Agentenzahl | HUD: Modus + **Daemon-Dot · Key-Hops · Provider** (A:1095 → B:1152) | **neu** |
| Panels „Ereignis-Strom“, „Konfiguration“ | „Chronik & Ereignisse“, „Provider-, Key- & Backend-URL-Konfiguration“ | Labels |
| — | `updateTracificationDesk()` (B:2615) | **neu** |
| — | `cfg-backend-save`, `syncLiveBackend()`-Aufruf nach URL-Wechsel | **neu** |

Rest der 100 Hunks: 1-px-Radien, Zehntel-em-Abstände, `rgba`-Tönungen, Textkosmetik.
Jede Entfernung ist eine Ersetzung: `api()` wandert nach unten, der Modus-Wächter im
Konfig-Drawer wird zum try/catch mit Offline-Hinweis. Keine Funktion fehlt in gemini.

**Maßgeblich: `gemini-code-1796441342815.html`.** Jünger, Superset, wärmer.

## Tokens (gemini)

```
--bg-void #0d0f15   --bg-stage #12151e   --bg-panel #161a24
--bg-card #1d2230   --bg-elevated #252b3d
--hair rgba(246,243,236,.08)   --hair-strong …16
--paper #f6f3ec   --muted #a3a7b8   --dim #6c7185
--lime #d7ff3f   --mint #74f2c8   --lavender #c7a4ff
--peach #ffb48a   --sky #82ceff   --sakura #ffa3c7
--warn #ffc266   --bad #ff6b78
mono: ui-monospace/Cascadia/Consolas · sans: Inter/system-ui · serif: Iowan/Palatino/Georgia
```

Radien: Drawer 16, Sub-Card 10, Chip 6, Porträt 30 (SVG 27), Toast 8.
Typo: 9,5–11,5 px Mono für Daten, 10–11 px Uppercase-Labels mit 0,12–0,14 em, Serif nur für
Kartentitel (`.card-title` 14 px, Thread-Titel 16 px).

## Layout

- `.app-shell` = `grid-template-rows: 52px 1fr 48px` (Kopf, Bühne+Satellit, Composer).
- `main` = `1fr minmax(350px, 30vw)`; unter 980 px `1fr` mit `58vh 42vh` — Board wird Untergeschoss.
- Bühne: `<canvas id="swarm-canvas">` für Kanten/Pakete **plus** `.character-layer` (DOM) für Porträts.
- Drawer: `.floating-drawer` absolut, `min(445px, calc(100% - 32px))`, `max-height: calc(100% - 110px)`,
  ein Fenster über `data-open-widget`, `Escape` schließt alle.
- Kein Sticky-Dock, kein Tabs-System — die Ziel-Fassung ist Desktop-first mit einem Breakpoint.

## Interaktion / Bewegung

- `gentleBeat 3s` (Live-Beacon), `cozyBob 2.5s` **nur** auf `.agent-node.working`, `zzzFloat 3.1s` für Sleeping,
  `cardFadeIn .3s`, `.agent-node` bewegt `left/top` in `.9s cubic-bezier(.22,1,.36,1)`.
- Porträt: `transform` 0,25 s, Hover `translateY(-2px) scale(1.03)`, Highlight-Ring `0 0 0 3px var(--lime)`.
- Chat-Pakete: Canvas-Punkt wandert über eine Quad-Bezier-Kurve zur Zielperson (`.sendChatPacket`).
- `prefers-reduced-motion` schaltet Knoten, Blasen, Porträts, Beacon komplett ab.
- Tastatur: `/` fokussiert den Composer, `Escape` schließt Drawer/Toast, `r` refresht (nur live).

## Zustände, die sauber gelöst sind

- `.badge-state` mappt exakt unsere Job-Zustände: complete=lime, running=mint, blocked=warn,
  failed/invalid_contract/complete_with_errors=bad.
- `.rc-chip` vierstufig: open (gefüllt warn) → fetched (Rahmen warn) → seen (Papier) → done (lime);
  `.receipt-legend` erklärt die vier Stufen unten links auf der Bühne.
- `.status-beacon.live/.dead`, `.hud-badge`, `.filter-chip.on` = inverse Papierfläche.

## Top-Stärken (übernehmen)

1. **`.tracification-desk`** (CSS B:311, Markup B:1158) — Daemon-Zustand, Key-Hops und Provider in *einer* Pille,
   Klick öffnet das Routing-Widget. Genau die Verdichtung, die unserem Kopf fehlt.
2. **`.key-hop-dot`** — 8 px pro Key: leer = frei, gefüllt = inflight, warn-Rahmen = >65 % RPM,
   bad = Cooldown. Vier Key-Zustände ohne Text.
3. **`.portrait-shell`** — 98 px, Radius 30, 2,5 px Akzentrahmen + Glow, Bob nur bei Arbeit.
   Das ist die ruhige Variante unserer Ringe; Gesicht bleibt Gesicht, Status bleibt Status.
4. **`rebuildBelegteStrukturkanten`** (B:2632) — Kanten **nur** aus belegten Board-Interaktionen
   und Owner-Übergaben, gewichtet; keine erfundenen Stern-Kanten. Haltung, nicht Deko.
5. **`.rc-chip` + `.receipt-legend`** — Zustellung (zugestellt/abgerufen/gelesen/geantwortet) ist
   ablesbar, ohne einen Thread zu öffnen.
6. **`.floating-drawer`-System** — ein Fenster zur Zeit, `data-open-widget`, Escape; kein Routing.
7. **Offline-Hinweis im Konfig-Drawer** (B:2469 ff., `openConfigDrawer` B:2471) — wenn `/api/config` fällt, sagt die Fläche das
   mit der echten URL, statt leer zu bleiben.

## Nicht übernehmen

- **Demo-Szene** (`startDemoScene`, `btn-mode-demo`, B:2823/3012): erfundene Agenten, Timer, Fake-Jobs.
  Unser Leitsatz: was leer ist, sagt leer.
- **Canvas + DOM parallel** für denselben Graphen: zwei Wahrheiten, zwei Layouts. Unser SVG ist testbar.
- **SSE** (`connectLiveSSE`) zusätzlich zum Polling: doppelte Quelle, doppelte Reconnect-Logik.
- **`localStorage`-Backend-URL**: unsere UI ist same-origin; der Schalter lädt zu Cross-Origin-Fehlern ein.
- **`placeNewAgentTopologically` / `computeAdaptiveAvatarSize`**: Positionsmagie für eine Bühne,
  die wir als festes Raster mit 7 Knoten fahren.
- **Manga-Blasen, Zzz, Blinzel-Expressions**: charmant, aber im Leitstand Rauschen.
- **110-KB-Monolith** mit Inline-CSS/JS: bleibt bei unseren Modulen.

## Konsequenz für den Umbau

Aus dieser Fassung lohnt genau drei Dinge: die **Tracification-Pille** (Daemon · Keys · Provider),
die **Key-Hop-Punkte** und das **Offline-/Backend-Ehrlichkeitsmuster**. Der Rest ist wärmere Haut
über derselben Struktur, die wir schon haben — und die zwei Demo-/Canvas-Entscheidungen sind
die, die wir bewusst anders treffen.
