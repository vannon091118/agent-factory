# Verträge der Leitstand-UI

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.
>
> **Diese Datei beschreibt einen Stand, den der Baum nicht mehr hat.** Der
> klassische Leitstand (`factory/ui/index.html`, `theme.css`, `/ui.js`,
> `/klassik`) wurde am 2026-12-08 entfernt; die IDs, Routen und Verträge unten
> sind damit Geschichte, nicht Vertrag. Kein Satz hier ist auf den heutigen
> L4-Leitstand anwendbar. Bestand und Ablösung stehen in
> `docs/audits/ui/01-bestandsaufnahme-2026-12-08.md`.

**Stand:** 2026-12-06. **Art:** Bestandsaufnahme, keine Empfehlung. Jede Zeile ist belegt.
**Quellen:** `factory/server.mjs`, `factory/ui/index.html`, `factory/ui/config.js`, `factory/test/*.mjs`,
`factory/contracts/*`, `docs/audits/weights/04-typography-ui.md`, `factory/ui/DESIGN.md`, `RTK.md`.

## 1. Entry-Pfad und Auslieferung

| Vertrag | Beleg |
|---|---|
| `/` liefert `factory/ui/index.html`, `Cache-Control: no-store` | server.mjs:151–155 |
| HTML enthält `id="release-modal"`, `id="release-open"`, `id="release-queue"` und den String `/ui.js` | release-api.mjs:62 |
| Das verlinkte Script (`/ui.js`) muss nach Entfernen aller `import …`-Zeilen per `new Function(...)` parsen und `data-agent` enthalten | e2e.mjs:396–404 |
| `/ui/core.js` und `/ui/config.js`: 200, Content-Type `javascript`, Body enthält `export` | e2e.mjs:406–412 |
| `/ui/release.js`: 200, JS, enthält `syncRelease` | release-api.mjs:65 |
| `/ui/release-domain.js`: 200, enthält `awaiting_release` | release-api.mjs:68 |
| `app.js` bindet `#config` an `openConfig`; der Drawer öffnet per echtem Klick | model-pool-ui.mjs:404–413 |

## 2. IDs in `index.html` (Zeile)

```
Kopf       dot:17 m-queue:25 m-running:29 m-pings:33 m-bars:38 m-rpm:39 spark:40
           m-model:45 clock:49 release-open:50
Schwarm    p-net:54 lg-delivered:58 lg-fetched:59 lg-seen:60 lg-done:61
           config:64 hist:65 net-hint:67 graph:71
Sessions   p-chats:87 chat-count:90 chats:92 chat-new:93 chat-name:94
Mission    p-mission:99 mission-meta:102 mission-goal:105 mission-stages:109
           mission-reports:113 mission-control:117 mission-message:118
           mission-send:119 mission-cancel:120
Vorgänge   p-ledger:124 jobs:129
Forum      p-board:133 board-count:136 threads:138
Strom      p-trace:141 filters:144 pause:152 events:155
Schlüssel  p-routes:158 keys:163
Composer   jobform:177 task:179 composer-more:181 role:184 session:185
           workspace:186 project:187 project-list:188 context:189
           new-session:190 close-session:191 swarm:192 hierarchy:193
           boardform:196 body:197 mentions:198
Akte       drawer:204 drawer-title:206 drawer-close:207 drawer-body:209
Freigabe   release-modal:212 release-title:217 release-close:219 release-queue:222
           release-meta:223 release-evidence:224 release-tone:227 release-mode:234
           release-diffstat:240 release-diff:241 release-commit:243
           release-status:244 release-actions:245
           toast:250
```

Testgeprüft sind davon: `config`, `drawer`, `drawer-body`, `toast` (model-pool-ui.mjs:404),
`m-model` (Boot, ebd. ~407), `role`, `session`, `task`, `jobform`, `chats`, `chat-name`, `jobs`,
`drawer.open`, `drawer-title` (release-api.mjs:101–131), `release-modal/-open/-queue/-evidence/-close`
(release-api.mjs:62–96), `workspace` (docker-empty-workspace-e2e.mjs:168–189), `filters`, `events`,
`swarm`, `chats` (docker-user-e2e.mjs:174–228), `graph`, `net-hint` (graph.mjs:22–24).
Alle übrigen bindet `factory/ui/app.js`; ein fehlendes ID ist ein stiller No-Op, kein Testfehler.

## 3. `data-*`, Klassen und Zustände

| Selektor | Verbraucher |
|---|---|
| `#jobs [data-job]` | release-api.mjs:117,129; Klick-Handler app.js |
| `#graph [data-agent]` | graph.js:187; app.js:213–216; Zählung graph.mjs:81 |
| `#filters [data-f]` | app.js:367–370; docker-user-e2e.mjs:227 |
| `[data-rel-action]` | release.js:28–41; release-api.mjs:83 |
| `[data-session]`, `[data-turn]`, `[data-thread]`, `[data-retired]`, `[data-release-id]` | app.js / release.js (Klickziele) |
| `#drawer.open`, `#release-modal.open` | release-api.mjs:73,89–96,129 |
| `#events .ev .type`, `#events .ev .msg` | docker-user-e2e.mjs:626–627 |
| `.pool-row[data-id][data-pool]`, `.pool-state`, `.pool-meta` | config.js:55–58; model-pool-ui.mjs:374–383 |
| `button.pool-add`, `button.pool-remove` | config.js:61–62; model-pool-ui.mjs:417–430 |
| `.pool-section[data-section]`, `.cfg-pool-group[data-section][data-group]` | config.js:67,74; model-pool-ui.mjs:420–427 |
| `#cfg-pool-list`, `#cfg-pool-count`, `#cfg-model-filter`, `#cfg-models-fetch`, `#cfg-new-model`, `#cfg-new-ctx`, `#cfg-model-add`, `.cfg-add` | config.js:187–199; model-pool-ui.mjs |

## 4. JS-Laufzeit-Vertrag (DOM-Shim der Tests)

- `graph.js` bekommt im Test nur zwei Elemente mit `innerHTML`/`textContent`; `setAttribute` fehlt.
  Der Render darf daran nicht scheitern (graph.mjs:22–27).
- In `model-pool-ui.mjs` ist `window` nur `{ document }`; `document.documentElement` existiert nicht,
  `ResizeObserver`, `requestAnimationFrame` und globales `addEventListener` sind nicht garantiert
  (model-pool-ui.mjs:250–270). Jeder Browser-API-Aufruf in `app.js` braucht einen Guard.
- Unbehandelte Rejections zählen als Seitenfehler: `ui.no_page_errors` (model-pool-ui.mjs:574).
- Sichtbare Formate, die der Test wörtlich prüft: `0 im Pool · 4 verfügbar` (432),
  `1 · neutral` (463), `10 · +0.27` (`ui.weight_saved`, 472), `aus` (514), `stale` (543),
  Toast `· 0 im Pool` (`ui.fetch_toast_count`, 439).

## 5. Graph-Vertrag (`factory/test/graph.mjs`)

| Erwartung | Zeile |
|---|---|
| `data-agent="` genau einmal pro Instanz | 81 |
| `<title>Delegation orchestrator → editor</title>` genau einmal pro Paar | 57–58 |
| Delegationskante: `stroke-dasharray="5 4"` und `#c9b8ff` | 59 |
| Selbst-Delegation und unbekannter Parent erzeugen keine Kante | 61–74 |
| `>KR</text>` für orchestrator, kein `>OR</text>` | 85 |
| Tooltip enthält `orchestrator · Kuro` | 86 |
| `fetched` färbt mit `color:#9fd4ff` | 101 |
| Unbekannter Ping-Zustand → `r="3.2"`, kein `color:var(--warn)` | 110 |
| Signatur-Cache: gleicher Stand rendert nicht neu; geänderte `parentId` schon | 115–123 |
| Rollen werden escaped (`&lt;script&gt;`) | 129 |

## 6. Server-Vertrag

- Feste Routen: `/`, `/ui.css`, `/ui.js`, `/ui/domain.js`, `/ui/release-domain.js`,
  `/ui/weights.js` (server.mjs:151–182). Kein Verzeichnis-Listing, kein Fallback.
- Assets: `/ui/<name>.<ext>` mit `^([a-z0-9-]+)\.(js|jpg|jpeg|png|webp|svg|woff2)$`
  (server.mjs:187–189). Kein `/`, kein `.` im Namen, kein Unterordner → kein Traversal.
- Typen: js `text/javascript; charset=utf-8`, jpg/jpeg `image/jpeg`, png, webp, svg, woff2
  (server.mjs:191–198).
- Cache: HTML, CSS, JS `no-store`; Bilder `public, max-age=3600` (server.mjs:153,158,163,208).
- Neue UI-Dateien müssen also `[a-z0-9-]+` heißen; `foo_bar.js` oder `foo.bar.js` liefern 404.

## 7. Typografie- und Token-Regeln (Audit, nicht test-erzwungen)

- Genau drei Gewichte: 400, 500, 600. Kein 700/800 (04-typography-ui.md:13).
- Tokens im `:root`: `--fw-1..3`, `--fs-micro/label/data/body/lead/title/display`,
  `--lh-tight/snug/body/loose`, `--track-data/label/brand`, `--num-tabular`
  (04-typography-ui.md:102–120).
- Vier Ebenen: L0 Display (Serif), L1 Lead (Serif 500), L2 Body/Data (Mono 400, stark 500),
  L3 Label/Meta (Mono 500, uppercase, `--dim`); `--fs-micro` nur SVG (04-typography-ui.md:123).
- `<b>` ist überall `--fw-2` + `--paper`; Zustand (`.pool-state`, `.badge`) steigt auf
  `--fs-label/--fw-2` und ist nie leiser als ein Hinweis (04-typography-ui.md:123).
- Textkontrast ≥ 4,5:1; unter 10 px keine Information (04-typography-ui.md:134).
- Das frühere `Target_version/*`-Archiv wurde am 2026-12-08 entfernt; es war nie ausgeliefert (04:6; 04:149).
- Keine externen Fonts, keine neuen Farben ohne Ersatz (DESIGN.md „Nicht verhandelbar“).

### 7a. Umsetzung der Skala (Stand 2026-12-06)

Gebaut, aber siebenstufig statt sechsstufig: `--fs-micro` 9,5 (nur SVG), `--fs-label` 10,
`--fs-data` 11, `--fs-body` 12,5, `--fs-lead` 15, `--fs-title` 17, `--fs-display` 26; dazu
`--lh-tight/snug/body/loose`, `--track-data/label/brand` und `--num-tabular`. Jede
Schriftgröße in `theme.css` kommt aus diesen Tokens; die einzige Ausnahme ist die
16-px-Regel für Eingabefelder unter 900 px (iOS-Zoom). `--faint` steht auf `#928879`
(4,54:1 auf dem hellsten Panelkopf `#2c2018`, vorher 3,92:1 mit `#877d70`).

Im SVG skaliert der viewBox mit dem Panel (rund 0,67); die Rollenzeile der Platten
liegt dort bewusst unter 10 CSS-Pixeln, weil sie Beschriftung ist, keine Information.
Die drei `--track-*` decken die wiederkehrenden Laufweiten; engere Bauteilwerte
(0,005–0,2 em) bleiben lokal, weil sie sonst die Skala aufblähen.

Unter 900 px stand `.sub` bis #32 auf `display:none`; seither sitzt die Serif-Kursive
als zweite Zeile im Markenblock (`flex-basis: 100%`, `--fs-data`, `--muted`). Gemessen
bei 390×844 gegen den echten Daemon (ohne klassischen Scrollbalken): `display:block`,
`font-style:italic`, 11 px, Serif-Stack, Box 14–213,5 px bei 227,5 px Markenbreite,
`scrollWidth` 390 = `innerWidth`, kein Clipping, Kontrast 8,05:1 auf `#20170f`.
899 px ist der letzte Telefon-Pixel (`max-width: 899px`); ab 900 px ist der
Desktop-Stand unverändert (in derselben Zeile wie `FACTORY`, 12,5 px, Kopfhöhe
61 px), gemessen bei 900, 901 und 1440. `responsive-ui.mjs` prüft 390, 899, 900
und 1440 (acht Prüfungen, Chromium nötig); mit injiziertem `display:none` wird
sie nachweislich rot. Der Volllauf mit den Belegzahlen lief auf `88b623d`, der gemergte
Stand hat denselben Code (danach nur Doku).

## 8. Abnahme

| Kommando | Erwartung | Beleg |
|---|---|---|
| `npm test` | `native_expected=779`; FAIL nur aus `exhausted`/`rpm` und den vier EPERM-/Umgebungsabbrüchen | verify.mjs:43–57, 212 |
| `npm run test:models:ui` | 35 PASS | verify.mjs:43–57 |
| `npm run test:graph` | 22 PASS | verify.mjs:43–57 |
| `npm run test:release:api` | 18 PASS (Playwright/Chromium nötig) | verify.mjs:43–57 |
| `npm run test:ui:responsive` | 8 PASS (Playwright/Chromium nötig) | verify.mjs:43–57 |
| `npm run test:docker:all` | 8 Docker-Fälle + 1 Empty-Fall, nativ `skip` | verify.mjs:29–38, 56–57 |
| `npm run test:ui:install` | installiert Chromium für die Browser-Fälle | package.json |

Soll-Zahlen je Teil: hooks 49, domain 14, release 20, releaseApi 18, responsive 8,
e2e 80, models 62, modelsUi 35, weights 40, patches 67, graph 22, patchesApi 22,
rotation 9, self 5 + 2
(verify.mjs:43–57, 212). Pre-Push-Hook ist das Gate, nicht GitHub Actions (verify.mjs:1–7).

## 9. Verboten

- Erfundene Daten, Demo-Modus, Attrappen: was leer ist, sagt leer (DESIGN.md).
- Fremdschriften zur Laufzeit; der Leitstand läuft offline (DESIGN.md).
- Neue Signalfarbe ohne Entfernen einer anderen (DESIGN.md).
- `font-weight: 700/800` (04-typography-ui.md:13).
- Wiederherstellung des entfernten `Target_version/*`-Archivs (04-typography-ui.md:149).
- Assets mit Pfad, Punkt im Namen oder Unterordner unter `/ui/` (server.mjs:187–189).
- Bestehende Test-Assertions löschen oder abschwächen; Anpassung nur als bewusste
  Vertragsänderung mit neuer, stärkerer Prüfung (04-typography-ui.md:188, A8).

## 10. Bekannte Lücken

- Bis 899 px sichert `responsive-ui.mjs` nur die Kopfleiste: Signatur sichtbar
  (390, 899 px), kein horizontaler Überlauf; ab 900 px in einer Zeile, 12,5 px,
  Kopfhöhe 61. Panels und
  Inhalte darunter haben weiter keine Viewport-Prüfung; der einzige Docker-E2E mit
  1440×1000 läuft nativ nicht (docker-user-e2e.mjs:160).
- `release-api.mjs` und `responsive-ui.mjs` brauchen Chromium; ohne installierte
  Playwright-Browser ist der native Lauf nicht vollständig (beide gelten dann als
  Umgebungslücke, nicht als grün).
- Das entfernte `Target_version`-Archiv war von keiner Prüfung abgedeckt und nicht Teil der Auslieferung.
