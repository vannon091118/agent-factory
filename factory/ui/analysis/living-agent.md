# Living Agent Workspace — A/B-Analyse

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Quellen (nur gelesen, nicht verändert):
- **A** `factory_the_living_agent_workspace.html` — 2.127 Zeilen, 66 KB
- **B** `factory_the_living_agent_workspace_cozy_anime.html` — 1.591 Zeilen, 45 KB

Beide sind Standalone-Dateien: CSS im `<style>`, JS im `<script>`, keine Module, kein Build.
Bühne = `<canvas>` (Kanten/Pakete) + DOM-Overlay (`.character-layer`, Figuren/Bubbles). Kein Framework.

## 1. Tokens

| Token | A | B |
|---|---|---|
| `--bg-obsidian` | `#090a0f` | `#090a0f` |
| `--bg-panel` | `#10131c` | `#10131c` |
| `--bg-card` | `#161b28` | `#161a26` |
| `--bg-card-elevated` | `#1e2436` | `#1d2232` |
| `--text-main/-muted/-dim` | `#f3f5fa` / `#98a0b8` / `#5e667d` | `#f2f4f8` / `#949bb0` / `#5c6378` |
| `--border-hair/-strong` | `rgba(240,242,248,.08/.16)` | identisch |
| Akzente | lime `#d7ff3f`, mint `#6ef7c8`, lavender `#c29bff`, peach `#ffae82`, sky `#78c8ff`, **sakura `#ff9ec4`** | dieselben **ohne sakura** |
| Status | `--warn #ffbe55`, `--danger #ff6470` | identisch |
| Fonts | mono + sans + **serif** (Iowan/Palatino/Georgia) | mono + sans, **keine Serif** |
| Radien | btn 8, bubble 16, post 14, widget 14 | btn 6, bubble 14, post 12, drawer 12 |

Unterschied ist also nicht die Palette, sondern **Typografie und Rundung**: A ist wärmer und redaktioneller (Serif-Titel), B ist flacher und technischer.

## 2. Shell & Layout

- A: `.workspace-shell` grid `52px 1fr 48px` — Kopf, Bühne, **Composer-Leiste**.
- B: grid `50px 1fr 38px` — Kopf, Bühne, **Footer mit Status**.
- A-Kopf: `.brand-hex` (28 px, Sechseck per `clip-path`), `.brand-title` (mono, 13 px, `.2em`), `.brand-pill` (lavender), `.mode-switch` (Demo/Live), drei Widget-Toggles + `▶ Szene Abspielen`.
- B-Kopf: gleiche Marke (26 px), nur zwei Toggles + Demo.
- Hauptbereich A: `grid-template-columns: 1fr 405px`, `.board-collapsed` → 1 Spalte.
- Hauptbereich B: `1fr 390px`, `.feed-hidden` → 1 Spalte.
- Bühne: `.stage-section` mit drei radialen Washes (sky/lavender/lime) über `--bg-obsidian`; `.stage-hud` absolut oben, `pointer-events:none`, Chips darin `auto` (clicks dringen nicht durch).
- `.hud-chip`: blur 8–10 px, Pill, mono 11 px, `.live-dot` mit `softPulse` (A) bzw. statisch (B).

## 3. Graph-Bühne

- `canvas#swarm-canvas` (A) / `#graph-canvas` (B): `position:absolute; inset:0; z-index:1`.
- `.character-layer`: `inset:0; z-index:5 (A) / 4 (B); pointer-events:none`, Kinder `auto`.
- Positionen sind **Verhältnisse** (`x/y` bzw. `xRatio/yRatio`), keine Pixel.
- A verankert fest: `orchestrator|main {.50,.22}`, `mia {.23,.54}`, `camilla {.77,.54}`, `ren {.50,.80}`, `sora {.81,.24}`; vier `FALLBACK_SLOTS` für Unbekannte (Kollisionsprüfung `hypot < .12`), sonst Hash-Position.
- Kanten: quadratische Bézier, Kontrollpunkt = Mittelpunkt ± 12 % der Distanz (`getCurveControlPoint`), `setLineDash([5,6])`, `rgba(243,245,250,.12)`, hervorgehoben lime `.55` / 2.4 px.
- Nachrichten: `state.packets` mit `progress`, gezeichnet als 26×18-Rechteck (r 6) mit `✉`, Schatten in Akzentfarbe, `onArrive`-Callback (A).
- Blinzeln: `setInterval(2400)`, 34 % Chance, 150 ms (A).
- Kein Zoom, kein Pan, kein Drag — in **keiner** der beiden Fassungen.

## 4. Figuren & Sprechblasen

- `.agent-unit` absolut, `translate(-50%,-50%)`, `transition: left/top .65–.85s cubic-bezier(.22,1,.36,1)` + `opacity` + `transform`.
- `.spawning` (scale .82–.84, opacity 0), `.retiring|.exiting` (scale .78–.82), `.working .avatar-frame` bobbt 3–3.5 px.
- A: `.avatar-frame` 84 px, radius 26, border 2.2, Hover `translateY(-2px) scale(1.03)`; `.state-pill` bottom/right −7; `.agent-nameplate` mit Name 12.5/700 + Rolle 9.5 mono.
- B: 78 px, radius 22, border 2; `.agent-label-box` Pill statt Platte.
- `.manga-bubble`: A unten 102 px, min 185/max 265, Rand mint 1.8, Pfeil 11 px gedreht; B 92 px, 170/245, Rand 1.5. Header `.bubble-header`/`.bubble-meta` in mint, uppercase 9 px; `.bubble-text` 11.5–12 px.
- Status-Pills: active lime, working mint, sleeping sky, blocked warn, done lime — Farbe = Zustand, nie Identität.
- A hat zusätzlich `.zzz-float` (sleeping, driftet) und `.done-star` (✓, `popIn`).

## 5. Social Board

- `.social-sidebar` (panel, linke Hairline), `.sidebar-top` (Titel mono uppercase + `.sidebar-sub` mint), `.feed-list` scrollt.
- `.social-post`: card, radius 14 (A) / 12 (B), `.fresh` = lime-Ring; `postEnter`-Animation.
- Kopf: `.post-mini-avatar` (36/32 px, Rand in Akzentfarbe), Name, Rolle · Zeit, `.post-tag`.
- Tags: `question` warn, `answer` mint, `result` lime — **semantische Taxonomy**, nicht Dekoration.
- A: `.post-title` serif 14/600; B: 12.5 sans/700.
- A: `.post-replies` mit mint Rand + **Mini-Gesichtern** (`.reply-mini-face` 20 px); B: `.reply-line` ohne Gesichter, neutraler Rand.
- `.mention-chip` lavender; `.task-link-chip` sky, öffnet das Vorgänge-Widget.
- Fuß: „n Nachrichten", Aufgabe #id, Status `● Offene Frage` / `✓ Abgeschlossen`.

## 6. Widgets & Inspektor

- A `.floating-widget`: absolut `top:56 left:16`, **340 px**, `max-height: calc(100% - 76px)`, blur 14, `.open` schaltet `display`. Drei Stück: `#widget-jobs`, `#widget-agent`, `#widget-stream`.
- `.widget-header` mit `.widget-title` (lime, uppercase, `.12em`) und Schließen-Button (inline gestylt).
- Inhalt: `.kv-row` (Label muted / Wert), `.job-card-mini`, `.hist-row`.
- B `.inspector-drawer`: `position:fixed; top:50; left:14; width:310`, `.open`, `.inspector-row` — dieselbe Idee, ein Fenster statt drei.
- Schließen per ✕; A zusätzlich `data-close-widget`, B `#close-inspector-btn`.

## 7. Composer & Footer

- A `.studio-composer` 48 px: `select` Absender, `select` Empfänger, `input` (flex 1), Senden (lime), `.footer-note` rechts („Persistente Identitäten · Stabile Topologie").
- Formular max 780 px; Fokus = lime Border; mono 11 px.
- B `.footer` 38 px: Status links, Marke rechts — kein Eingabekanal von außen.

## 8. Interaktion & Demo

- Klick auf `.agent-unit` → `openAgentFile` (A) / `openAgentInspector` (B).
- A: Hover auf `.social-post` ruft `highlightAgentsInGraph(involvedIds)` — Autor, Mentions und Reply-Autoren leuchten gleichzeitig im Graph.
- A: Klick auf `.task-link-chip` öffnet `#widget-jobs` (`openWidget`).
- A: `mode-switch` Demo ↔ Live; Live holt `/api/status` + `/api/board`, legt Kanten `orchestrator → aktiver Agent`, hört `/api/events` per `EventSource`, Bubbles bei `board.*`.
- Demo: A 6 Schritte (Auftrag → Frage → Antwort → QA → Beitritt → Abschluss), B 7 Schritte; beide mit reisenden Paketen und `hud`-Text „Szene n/m".
- Fehlt beiden: Tastaturbedienung der Figuren (`div` mit `click`, kein `tabindex`/`role`/`keydown`), `aria-live` für Bubbles, Fokusring.

## 9. Responsive

- Genau **ein** Breakpoint: `@media (max-width: 960px)`.
- `main` wird eine Spalte mit `55vh 45vh` (A) bzw. `56vh 44vh` (B); Sidebar bekommt `border-top` statt `border-left`.
- A blendet `.footer-note` aus. Keine Tab-Leiste, kein Drawer-Umbau; die 340-px-Widgets bleiben absolut und überdecken auf 390 px die halbe Bühne.

## 10. Die sieben stärksten Ideen

1. **Anker-Topologie** (`STUDIO_ANCHORS` + `FALLBACK_SLOTS`): feste Plätze pro Rolle, neue Figuren gleiten in freie Slots — kein Springen bei Refresh.
2. **Reisende Nachrichtenpakete** (`dispatchMessagePacket`/`renderSwarmFrame`): der Pfeil ist nicht Deko, er zeigt Kausalität (wer schickt wem was).
3. **Sprechblase am Gesicht** (`showSpeechBubble`/`.manga-bubble`): Text hängt an der Figur, nicht in einem Log.
4. **Feed-Taxonomie** (`.post-tag.question|answer|result` + offen/geschlossen + Aufgaben-Chip): das Board liest sich als Gespräch mit Zustand.
5. **Hover-Kopplung Feed → Graph** (`highlightAgentsInGraph`): eine Geste erklärt „wer ist beteiligt".
6. **Widget-System** (`.floating-widget.open`): Akte, Vorgänge, Chronik auf Abruf, ohne die Bühne zu verlassen.
7. **Composer mit Absender/Empfänger**: der Schwarm ist adressierbar, nicht nur beobachtbar.

## 11. Was B gegenüber A aufgibt

Weg: Live-Modus, Composer, Vorgänge- und Chronik-Widget, Serif-Titel, Sakura-Akzent, Mini-Gesichter in Antworten, Aufgaben-Chips.
Gewinn: ruhigere Bühne (ein Inspektor statt drei Fenster), weniger Chrome, klarere Hierarchie, 25 % weniger Code.
Urteil: **B ist die bessere Galerie, A der bessere Leitstand.** Die Haupt-UI braucht A's Knochen (Anker, Pakete, Composer, Widgets) mit B's Zurückhaltung (ein Drawer, weniger Rahmen, keine Deko-Pills).

## 12. Für die modulare Haupt-UI

Übernehmen: Anker-Positionen, Paket-Animation, Sprechblase, Post-Taxonomie, Hover-Kopplung, Drawer/Widget, Composer mit Adressat.
Nicht übernehmen: zwei parallele Portrait-Engines (A `buildAnimePortraitSVG`, B `renderAnimeAvatarSVG` — fast identisch), Inline-Styles an Schließen-Buttons, absolute Widget-Positionen ohne Mobil-Konzept, `syncAgentDOM` bei jedem Feed-Hover über **alle** Knoten (baut jedes Porträt-SVG neu), `div`-Knoten ohne Tastaturpfad.
Der Graph bleibt SVG/DOM (wie in der Haupt-UI), damit Fokus, Tooltip und Skalierung ohne Canvas-Neuzeichnung funktionieren; die Paket-Idee lässt sich als CSS-animierter Punkt auf demselben Bézier abbilden.
