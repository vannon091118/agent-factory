# UI-Politur 0.0.14 — Clip, Skeleton, Lesbarkeit, Bühne, Fokus

**Prüfstand:** Basis `cb495df2295cdc7a5f8c659fd421ab16a2e4dc28` (0.0.13, Merge
PR #97), Branch `ui-polish-0.0.14`, gebautes Bundle
`factory/ui-dist/l4-app.js` (691.59 kB, gzip 177.14 kB).
**Umgebung:** Testdaemon `factory/server.mjs` auf Port 3008, Wegwerf-DB
`/tmp/ui-polish-data` mit Seed aus `factory/test/ui-polish-seed.mjs` (6 Figuren,
1 blockierte Mission mit 4 Stufen, 1 ruhender Job). Kein Live-Provider, keine
erfundenen Ereignisse: die Agenten stehen auf `idle`.
**Browser:** Chromium im Preview-Panel (Playwright gegen den aktiven Tab).
**Nicht möglich:** `factory/test/*.mjs` mit `@playwright/test` im VM — dem
mitgelieferten Chromium fehlen 20 Systembibliotheken (`libglib-2.0.so.0` und
19 weitere), `apt-get` ist ohne root gesperrt. Deshalb: dieses Dokument
belegt über den Preview-Browser; `npm run test:deep` und `responsive-ui.mjs`
sind hier **UNVERIFIED**, nicht grün.

Messwerkzeug: `factory/test/ui-polish-audit.mjs` (gleiche Zahlen, gleiche
Viewports; im VM ohne Chromium → Exit 2 mit `UNVERIFIED`).

---

## 1. Missions-Hinweis bei 900 px

Gemessen mit offenem Forum-Register (`#mission-meta` liegt im Rail-Panel).

| Breite | vorher (client/scroll) | nachher | Bild |
|---|---|---|---|
| 390 | 207/259 — abgeschnitten | 285/285 | `nachher-forum-390.png` |
| 900 | **207/259 — abgeschnitten** | 285/285, zweite Kopfzeile | `nachher-forum-900.png` |
| 1280 | 259/259 | 285/285 | `nachher-forum-1280.png` |
| 1440 | 259/259 | 285/285 | `nachher-forum-1440.png` |

Ursache: `.phead` war unter 1240 px eine einzige Zeile und `.phead .hint` stand
auf `white-space: nowrap` mit `overflow: hidden`. Ab 900 px darf ein Panelkopf
jetzt umbrechen (`theme-base.css`, `@media (min-width: 900px)`); die
Bühnenleiste bleibt eine Werkzeugleiste.

**Nachbarfund, gleiche Ursache:** der Bühnenkopf lief bei 900 px über
(`#p-net` 334/346, „Leistung“ unter dem Panelrand). `.pact` bricht unter
1240 px um. Nachher: kein Clip am Panelkopf.

## 2. Ladezustand statt Nullen

`store.js` führt jetzt `booted`; der erste beantwortete Status setzt es.
`Topbar.jsx` und `MissionPanel.jsx` zeigen bis dahin `.skel`, keine 0.

Beleg mit verzögerter `/api/status`-Antwort (4 s): 10 Skeleton-Knoten,
`#m-queue` ist ein Skeleton (kein „0“), `#mission-meta` und `#mission-goal`
sind Skeletons. Bilder: `skeleton-390.png`, `skeleton-1440.png`.
`prefers-reduced-motion` schaltet die Bewegung des Skeletons ab.

## 3. Lesbarkeit

Sichtbare Textknoten unter 11 px (ohne SVG), gleiche Seite, gleiche Viewports:

| Breite | vorher | kleinster Wert | nachher | kleinster Wert |
|---|---|---|---|---|
| 390 | 74 | 8 px | 0 | 11 px |
| 900 | 65 | 8 px | 0 | 11 px |
| 1280 | — | — | 0 | 11 px |
| 1440 | — | — | 0 | 11 px |

Weg: `--fs-label` von 10 px auf 11 px; alle literalen `font-size`-Werte unter
11 px in `theme-base.css`, `theme-l4.css`, `stage-room.css`, `guild-hall.css`
auf `var(--fs-label)` gezogen (134 Stellen). SVG-Mikro (`--fs-micro`) bleibt
9,5 px — sie skaliert mit dem viewBox, nicht mit dem Panel.

Nebenwirkung, gemessen und behoben: „ORCHESTRATOR“ war bei 8 px 63 px breit und
passte in die 74-px-Plakette; bei 11 px waren es 90 px, die Zeile stand 8 px
links und rechts heraus. Plakette auf 104 px, Sperrung von 0,08 em auf 0,03 em.
Nachher: `i` liegt vollständig in der Plakette (88/88).

## 4. Echte Touch-Flächen

Elemente unter 24 × 24 px bei 390/900 px: **vorher 16, nachher 0**.
Vorher betroffen: `.sb-plus` 17 × 14, `.sb-act` 22 × 22, `.stage-view-btn`
47 × 23, `.sh-chip` 100 × 22. Satz: `.sb-plus, .sb-act, .stage-view-btn,
.sh-filter-reset, .sh-chip, .chip { min-width: 24px; min-height: 24px }`
plus `.sb-main, summary { min-height: 24px }`. Inline-Textknöpfe im Satz
(`.orch-scope-btn`, `.orch-dossier-link`) bleiben — WCAG 2.2 (2.5.8,
Ausnahme „inline“).

## 5. Topbar bei 900 und 390 px

Der Kennzahlenstreifen ist bei 390 px 380/1066 px, bei 900 px 427/867 px,
bei 1280 px 837/837 px, bei 1440 px 997/997 px. Bei 390 und 900 scrollt er
(`overflow-x: auto`) — vorher ohne jeden Hinweis, „IN WERK“ stand als halbes
Wort an der Kante. Neu: weicher Rand (`mask-image`, ab 1100 px) und
`scrollbar-width: none`. Kein Inhalt verschwindet still: die Kennzahl ist
erreichbar, nur nicht eingequetscht. Der Modellname bleibt in der 87-px-Zelle
gekürzt und trägt jetzt einen `title` mit dem vollen Namen.

## 6. Bühnenwechsel, Crop, Arena

`object-fit: cover` **beschneidet die Bühnenfassung nicht.** Gemessen bei 390,
900, 1280 und 1440 px: `boxRatio = naturalRatio = 1,89`, `visibleX = visibleY
= 100 %`. Die Arena hält exakt 1060 : 560, deshalb ist `object-position: 50 %
38 %` wirkungslos und der Befund „cover schneidet die Bühne an“ falsch — der
Beschnitt passiert vorher, im Asset (`room-*-stage.png` ist ein Ausschnitt aus
dem 16:9-Bild), nicht im CSS.

Was wirklich überlief: die Arena selbst (390: 358/369). Ursachen und Fixes:
- `.pn-owner` bei 5,47 % mit 74 px Breite → 17 px links heraus. Jetzt
  `left: clamp(52px, …, calc(100 % - 52px))`, Plakette 104 px.
- `.pn-service` (Daemon 75,5 %, Provider 92 %, beide auf halber Höhe) deckten
  sich auf engen Arenen: 3696 px² (390) und 3933 px² (900) Überdeckung. Jetzt
  stapeln sie unter 620 px Containerbreite (26 % / 68 %) und hängen am Rand
  mit der Kante. Nachher: 0 px² bei 390, 900 und 1440.
- Die Tiefen-Skalierung des Raumbildes (`scale(1.012)`) zählte 2–4 px Überlauf;
  `.pn-room { overflow: hidden }` hält sie im Kasten.

Nachher: `arenaScroll` 358/358, 334/334, 586/586, 746/746.

## 7. Requisiten je Breakpoint

Positionen in Prozent der Arena — die Arena hat in jedem Breakpoint dasselbe
Seitenverhältnis, also sitzt der Ausschnitt überall gleich. Falsch war nur die
Klammer:

| Requisite | vorher (390/900) | nachher (390/900/1440) |
|---|---|---|
| `is-pendant` | top **−3,16 %** | top 0,3 % |
| `is-fern` | bottom **102,15 %** | bottom 99,7 % |
| `is-toolbox` | bottom **101,0 %** | bottom 99,5 % |
| `is-papers`, `is-mug` | innen | innen |

Nachher liegt keine Requisite außerhalb 0–100 % (0,3 bis 99,7 %, die 0,3 %
sind die Schwingung der Lampe). Eine zweite Komposition „flach“ ist nicht
nötig: es gibt keine flache Arena, nur eine schmale (Arena bleibt 1060/560).
Damit ist der offene Punkt aus P3 fachlich beantwortet, nicht nur verschoben.

## 8. Plaketten

Vorher: 6/6 Namensplaketten `display: none` bei 900 **und** 1440 px — die
Container-Abfrage `max-width: 760px` griff, weil die Arena bei 1440 px nur
746 px breit ist. Also waren die Namen nur per Hover zu sehen.

Nachher: 6/6 sichtbar bei 390, 900, 1280 und 1440 px. Auf engen Bühnen tritt
nur das Zustandswort zurück (Name bleibt), bei Zeiger oder Fokus kommt es
zurück. Schrift der Plakette: 11 px (vorher 11 px Name, 8,5 px Zustand).

## 9. Fokus und Tastatur

- 10 von 10 per Tab erreichten Bedienelementen tragen einen Fokusring
  (`outline 2 px var(--signal)`): `a.skip`, `#release-open`, `.sb-plus`,
  `.sb-drop`, `.sb-main`, `.sb-act`, `#sb-github-open`, `#sb-perf-open` …
- Akte (`#drawer`) ist jetzt ein Dialog: `role="dialog"`, `aria-modal="true"`,
  `aria-hidden="false"`, `aria-label` aus dem Titel. Fokus steht beim Öffnen auf
  `#drawer-close`, sechs Tabs bleiben im Dialog (Fokusfalle), Escape schließt,
  der Fokus geht auf die Bühnenfigur zurück. Bild: `drawer-1440.png`.
- Release-Fenster, Gilden-Halle, Job-Bericht und Workspace-Dialog hatten
  `role="dialog"` + `aria-modal` bereits; unverändert.

## 10. Gates

| Gate | Ergebnis |
|---|---|
| `npm run build:ui` | Exit 0, 691.59 kB (gzip 177.14 kB) |
| `npm test` | Exit 0, `native_expected=548 PASS=548 FAIL=0` |
| `npm run test:docs` | Exit 0 |
| `responsive-ui.mjs` | **UNVERIFIED** — Chromium im VM startet nicht (libglib) |

`docs/ARCHITEKTUR.md` musste eine Zahl nachziehen: `store.js` 1736 → 1745
Zeilen (der `booted`-Zustand). Nur diese eine Zeile wurde dort geändert.

---

## Ergebnis des letzten Audits

Vorlauf: [`docs/audits/ui/04-phase-1-optik.md`](../ui/04-phase-1-optik.md)
(P6) meldete **1 bekannten Clip bei 900 px** (Missions-Hinweis), 0 Clips und
0 Überlappungen bei 1440 px, und offene „mobile Zustände“. Offen geblieben
waren außerdem Requisiten je Breakpoint, Plaketten nur bei Hover und der
Klick-Durchlauf.

Abgleich jetzt: der Clip bei 900 px ist **geschlossen** (285/285, belegt).
Die mobilen Zustände sind **gemessen** (390 px, 4 Bilder). Requisiten:
**geschlossen** (0 außerhalb). Plaketten: **geschlossen** (6/6 sichtbar).
Klick-Durchlauf: **teilweise** — Akte geöffnet/geschlossen, Fenster nicht.
Die Aussage „object-fit: cover beschneidet die Bühne“ ist **widerlegt** und
durch die echte Ursache (Asset-Ausschnitt + falsche Klammern) ersetzt.

## Phasen-Audit — 10 Kategorien (0.00–10.00)

| # | Kategorie | Score | Evidenz | Begründung |
|---|---|---:|---|---|
| 1 | Clip/Überlauf der Panelköpfe | 8.50 | E3 | 900 px vorher 207/259, nachher 285/285; Bühnenkopf ohne Überlauf. 4 Breiten gemessen, nicht geschätzt. |
| 2 | Ladezustand und Statuswahrheit | 8.00 | E3 | 10 Skeletons bei verzögerter Antwort, keine Null. Nur Start-Zustand belegt; Fehlerpfad (502 → Skeleton bleibt?) nicht gefahren. |
| 3 | Typografie/Lesbarkeit | 8.00 | E3 | 0 Textknoten unter 11 px, kleinster Wert 11 px bei 4 Breiten. Preis: Plakette breiter, Modellname bleibt gekürzt (mit Titel). |
| 4 | Touch-Flächen | 8.50 | E3 | 16 → 0 unter 24 px bei 390/900. 44-px-Ziel (WCAG AAA) nicht überall erreicht, nur das AA-Minimum. |
| 5 | Topbar/Responsiveness 390–1440 | 7.50 | E3 | Kein Abschneiden mehr ohne Hinweis, kein Dokumentüberlauf. Der Streifen bleibt scrollabhängig statt umzubrechen — bewusste Entscheidung, nicht behoben. |
| 6 | Bühne/Crop/Arena | 8.00 | E3 | Crop-Frage mit Zahlen beantwortet (100/100), Arena-Überlauf 0. Bühnenwechsel (Situation wechseln) nicht live ausgelöst, nur Ruhezustand. |
| 7 | Requisiten je Breakpoint | 8.50 | E3 | 3 von 5 außerhalb → 0 von 5, drei Breiten. Zweite Komposition begründet abgelehnt. |
| 8 | Plaketten/Sichtbarkeit | 8.00 | E3 | 6/6 versteckt → 6/6 sichtbar. Auf 390 px deckt zeitweise die Bühnen-Textkarte darüber (nicht Teil dieses Auftrags, offen). |
| 9 | Fokus/Tastatur/Accessibility | 8.00 | E3 | 10/10 Ringe, Dialog mit Fokusfalle und Fokus-Rückgabe belegt. Fenster (Release, Halle) nur auf `role` geprüft, nicht durchgetabbt. |
| 10 | Belege/Gates/Reproduzierbarkeit | 7.50 | E2–E3 | `npm test` 548/548, `test:docs` grün, Build grün, Messwerkzeug im Baum. `test:deep`/`responsive-ui` hier UNVERIFIED (libglib) — das ist eine offene Lücke, kein grüner Haken. |

**Gesamt (gleichgewichtet): 8.05 / 10.**
**Bewertungsabdeckung: 100 % der 10 Kategorien, Evidenz überwiegend E3,
zwei Lücken ausdrücklich UNVERIFIED.**
**Freigabe-Urteil: BEDINGT RELEASEFÄHIG** für einen UI-Patch — kein P0, kein
offener P1 im Auftragsumfang, aber die Browser-Suiten sind auf diesem Host
nicht gelaufen.

## Umsetzungsaufträge zur Abnahme

1. **`npm run test:deep` auf einem Host mit lauffähigem Chromium fahren.**
   Abnahme: Exit 0, `responsive` mit echter Zahl in `factory/test/suites.mjs`.
   Auf diesem VM unmöglich (libglib) — nicht als grün zählen.
2. **`test:deep`-Sollwert für `responsive` prüfen.** Die Suite prüft 11 Fälle,
   `EXPECTED.responsive = 11` steht bereits; nach dem Lauf bestätigen oder
   nachziehen.
3. **Bühnenwechsel live beobachten.** Situation bei laufendem Leitstand
   wechseln (Uhr/Fehlschlag), Wipe, Maskenposition und Requisiten protokollieren.
   Offen aus P3/P6, hier nicht angefasst.
4. **Bühnen-Textkarte auf 390 px.** Die Karte deckt bei 390 px die halbe Bühne
   und die Plaketten. Abnahme: eigene Fassung unter 560 px (Karte am unteren
   Rand, Figuren frei) mit Screenshot vor/nach.
5. **Modellname in der Topbar.** 87-px-Zelle gegen 232 px Text. Abnahme:
   entweder Kurzform (Modell ohne Anbieter-Präfix) oder eigene Zeile ab 1100 px;
   heute nur `title`.
6. **Klick-Durchlauf der Fenster.** Release-Fenster, Level-Popup,
   Gilden-Handwahl und Job-Bericht einmal per Tastatur öffnen/schließen, je ein
   Screenshot. `role`/`aria-modal` sind da, der Durchlauf fehlt.
7. **`theme-base.css` (146 kB) schneiden.** Nach dieser Runde sind 134
   Schriftgrößen angefasst; die toten klassischen Selektoren sind weiterhin im
   Blatt. Eigener Auftrag, nicht nebenbei.
8. **Fehlerpfad des Ladezustands.** `/api/status` mit 500 beantworten: bleibt
   das Skeleton stehen (ehrlich) oder fällt es auf 0 zurück (Lüge)? Test fehlt.

## Bekannt, nicht geändert

- Bühnen-Textkarte (`.l4-letter`) liegt bei 390 px über Figuren und Plaketten.
- `.pn-stage` meldet 358/394 px Überlauf; das ist die geplante Unschärfe-Ebene
  (`.pn-stage-bleed { inset: -6 % }`), kein Text.
- Mission-Eingabefeld bei 900 px ist rund 96 px breit (vier Knöpfe daneben).
- `#m-model` bleibt gekürzt (Tooltip vorhanden).
