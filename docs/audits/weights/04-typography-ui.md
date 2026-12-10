# Gewichtssystem — Teil 4: Typografie & UI-Gewichte

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

**Phase:** Research (read-only). **Stand:** 2026-12-06.
**Quelle:** `factory/ui/theme.css`, `factory/ui/index.html`, `factory/ui/*.js`, `factory/test/model-pool-ui.mjs`.
**Nicht im Scope:** `factory/ui/Target_version/*` — Archiv-Mockups, nicht ausgeliefert. Sie werden nur als Drift-Beleg erwähnt, nie als Ist-Zustand.

---

## 1. Ist-Aufnahme: Schriftgewichte und Skala

### 1.1 Schriftgewichte (produktiv)

`theme.css` benutzt genau **drei** Werte: 400, 500, 600. Kein 700, kein 800.

| Wert | Vorkommen | Was es heute bedeutet |
|---|---|---|
| 400 | Body-Default (`body { font: 13px/1.45 }`), `.pool-row b.pool-id` (:94), `.mission-report b` (:123), `.statusline b` (:194), `.comment b` (:214), `.hist-row b` (:278) | „normal“ — **auch für `<b>`-Elemente**, also semantische Betonung ohne visuelle Betonung |
| 500 | `.label/.k/h2/.hint/.chip/.sub` (:23), `.hints b` (:58), `.legend b` (:154), `.thread h3` (`font: 500 15px/1.25`, :202) | Labels, Legende, Threadtitel |
| 600 | `.word` (:39), `.glyph` (`font: 600 9px`, :135), `.avatar` (`font: 600 9px`, :206), `button.primary` (:259) | Marke, Initialen, Primärbutton |

**Befund:** Gewicht trägt **keine** Hierarchie. Dieselbe `<b>`-Auszeichnung erscheint als 400 (`.statusline b`, `.comment b`, `.hist-row b`) und als 500 (`.hints b`, `.legend b`). Das ist kein System, das ist Resteverwertung. Die HTML-Semantik von `<b>` wird per CSS neutralisiert; Screenreader betonen weiter, das Auge nicht. Wer heute ein `<b>` einbaut, würfelt seine Wirkung.

Die großen Zahlen (`.v`, 26px Serif, :42) stehen auf 400. Die „zwei Stimmen“ aus `DESIGN.md` (Mono für Daten, Serif für große Zahlen) existieren, aber **ohne Gewichtsentscheidung** — die Serif spricht ausschließlich über Größe.

### 1.2 Typo-Skala

| Achse | Werte | Anzahl | Systematik |
|---|---|---|---|
| `font-size` | 8, 9, 10, 11, 12, 13, 14, 15, 26 px | **9** | ad hoc; 10/11/12 dominieren (34 von 40 Deklarationen), 8/9/13/14/15/26 sind Einzelstücke |
| `line-height` | 1, 1.25, 1.45, 1.5, 1.6 | **5** | 1.45 nur Body, 1.5 nur `pre`, 1.6 nur `.chat-empty` |
| `letter-spacing` | .01, .02, .04, .06, .08, .1, .12, .14, .16, .2, .34 em | **11** | schlimmste Achse: 12 Deklarationen, 11 Werte; .06/.08/.12 je 5×, der Rest Einzelstücke |
| Tokens | **0** | – | weder `--fw-*`, `--fs-*`, `--lh-*` noch `--track-*` in `:root` (:1–13) |
| Einheit | nur `px` | – | kein `rem`, kein responsiver Typo-Schritt (Media-Query :313 ändert nur Layout) |

**Verstöße, zählbar:** 9 Größen × 3 Gewichte × 11 Laufweiten × 5 Zeilenhöhen = 1.485 theoretische Kombinationen, davon 0 benannt. Jede neue Panel-Zeile erfindet ihre Werte. Der Beweis liegt im Repo: `Target_version/*` enthält 8.5/9.5/10.5/11.5/12.5/13.5 px und 700/800 — genau die Drift, die eine fehlende Skala erzeugt.

**Zusätzlich:** `font-variant-numeric: tabular-nums` wird an drei Stellen einzeln gesetzt (`.v`, `.ev .t`, `.row .time`) statt als Daten-Token. `.pool-weight` (:101) und `input/select` (:246) nutzen `font: 11px/12px var(--mono)` ohne jede Kopplung an die Datenstufe.

---

## 2. Kontrast und Hierarchie

Gemessen (WCAG-Formel, sRGB, gegen `--ink #0a0b0d`):

| Vordergrund | Verwendung | Kontrast | 10px-Urteil |
|---|---|---|---|
| `#5f615c` | `.hints` (:57), `.ev .t` (:222), Placeholder (:250) | **3.14:1** | **fällt durch** (AA 4.5:1) |
| `#6d6f68` | `.pool-meta` (:96), `.edge-tag` (:146), `.thread .meta` (:203), `.pool-state.is-off` (:99) | **3.87:1** | **fällt durch** |
| `--dim #8b8b84` | 9–10px-Labels, Badges, Metadaten | 5.74:1 | besteht AA, reißt AAA (7:1) |
| `--paper #e8e4dc` | Daten, Titel | 15.53:1 | besteht |

Die **Modell-Metadaten im Konfigurations-Drawer** (`.pool-meta`: Preis, Kontext) und die **Trace-Zeitstempel** (`.ev .t`) sind die am schlechtesten lesbaren Texte des Produkts — ausgerechnet die, mit denen man Modelle vergleicht. Das ist keine Geschmacksfrage, das ist ein Messwert.

**Gleiches Gewicht, verschiedene Ebenen:** `.label` (10px/500), `.hints b` (10px/500) und `.legend b` (10px/500) sind alle „sekundäre Betonung“, tragen aber drei verschiedene Rollen. Umgekehrt tragen `.badge` (10px/**400**, :185), `.pool-state` (11px/**400**, :97) und `.chat-turn .state` (9px/**400**) **Zustandsinformation** — leiser als ein Tastatur-Hinweis. Der Zustand „aus“ / „stale“ / „5×“ ist damit typografisch unwichtiger als „`p` pausieren“.

**Gewicht, wo Größe/Farbe entscheiden müssten:** nicht vorhanden — das Gegenteil ist der Fall. Hierarchie liegt fast vollständig auf Größe + Farbe. In Monochrom, bei Low Vision oder im Screenshot-Review verschwindet sie. Gewicht 600 wird für Marke und Button verbraucht, nicht für Daten.

**Fehlende Tokens:** `--fw-normal/medium/strong`, `--fs-*`, `--lh-*`, `--track-*`, `--num-tabular`. `DESIGN.md` beschreibt Farbe, Abstand, Timing, zwei Stimmen — **kein Wort zu Schriftgewicht, Skala oder Laufweite**. Die Philosophie ist an dieser Stelle undokumentiert.

---

## 3. Wie numerische Gewichte heute angezeigt werden

Es gibt genau **eine** sichtbare Zahl: das Pool-Gewicht 0–10.

- Label: `config.js:51` — `stateLabel = weight + '×'`, also `1×`, `5×`, `10×`; Sonderfälle `aus` (≤0) und `stale`.
- Eingabe: `config.js:58` — `<input type="number" min="0" max="10" step="0.5">`, `aria-label="Gewicht <id>"`, Änderung speichert sofort (`config.js:106–119`).
- Erklärender Text: `config.js:187` — „Gewicht 0 pausiert, 1 ist neutral, 10 stark bevorzugt“.

**Das Label lügt über die Mathematik.** `routing-policy.mjs:112` rechnet `weightBonus = (weight − 1) × 0.03`; Maximum bei 10 ist **+0.27**. Der Qualitätsvektor allein liefert 0…1 (Gewichte: quality .40, reliability .22, availability .18, speed .12, efficiency .08), Kapazität +0.18, Exploration +0.06, preferred +0.04, free +0.02, Kontext bis +0.04. Ein `10×` suggeriert einen Faktor 10; tatsächlich ist es ein Bonus von rund einem Viertel des Qualitätsterms. Ein Modell mit Gewicht 1 und gutem gelerntem Vektor schlägt eins mit Gewicht 10 und mittelmäßigem Vektor — zu Recht, aber die UI behauptet das Gegenteil.

**Weitere Befunde:**

1. **Kein gelernter Score sichtbar.** `GET /api/model-scores` existiert (`server.mjs:185–187`, `modelScores()` in `model-router.mjs`), aber `grep -rn "model-scores" factory/ui` ist **leer**. attempts, valid, failures, Latenz, Token-Peak, Vektor, `score` — alles vorhanden, nichts angezeigt. Der Nutzer dreht an einem Gewicht und kann die Wirkung nirgends prüfen.
2. **Keine Verteilung, kein Vergleich.** Die Zeile ist Text: `5×` in einer 44px-Spalte (`.pool-row` :91), gleiche optische Ruhe wie `ctx n/a`. Kein Balken, keine Skala, kein Neutralmarker bei 1, kein „über/unter neutral“. `0.5` ist erlaubt (step 0.5), erzeugt aber **−0.015** — also aktive Abwertung, die nirgends kommuniziert wird. `0` heißt „aus“, `0.5` heißt „schlechter als neutral“, `1` heißt „neutral“: drei Semantiken auf einer Achse ohne Legende.
3. **Keine Historie, kein Delta.** Kein „seit gestern“, kein „letzte Änderung“, kein Score-Vorher/Nachher, kein Hinweis, welcher Job die letzte Routing-Entscheidung ausgelöst hat. Der Toast meldet „Gewicht gespeichert“ — nicht „Gewicht wirkt“.
4. **Kein Undo, kein Dirty-State.** Jede Änderung ist sofort persistent; abgefangen wird nur das leere Feld (`config.js:113–116`). Ein versehentliches `0.5` bleibt.
5. **Zugänglichkeit:** `aria-label` ist da (gut), aber der Zustand `5×` hat kein `aria-valuetext`, keine Live-Region; die Rückmeldung ist ein flüchtiger Toast. `stale`/`aus` unterscheiden sich nur in Farbe + Text, Text ist vorhanden — akzeptabel.
6. **Falsche Vokabel:** „stark bevorzugt“ ist eine unbelegte Wirkungsaussage. Die UI darf `+0.27 max` sagen, nicht „10×“.

---

## 4. Fehlermodi und konkrete Designlücken

| # | Fehlermodus | Beleg |
|---|---|---|
| F1 | **Gewichts-Theater:** Nutzer glaubt an Dominanz, der Router folgt dem Vektor. Änderung ohne sichtbare Folge → Vertrauen weg. | `routing-policy.mjs:112` vs. `config.js:187` |
| F2 | **Blinde Schraube:** sofortige Persistenz, kein Undo, keine Wirkungsvorschau. | `config.js:106–119` |
| F3 | **Hierarchie-Inversion:** Zustand/Gewicht (400) leiser als Tastaturhinweis (500). | `.pool-state` :97 vs. `.hints b` :58 |
| F4 | **Unlesbare Vergleichsdaten:** 3.14:1/3.87:1 bei 10px für Preis, Kontext, Zeit. | `:57`, `:96`, `:222` |
| F5 | **Skalen-Drift:** 9 Größen, 11 Laufweiten, 0 Tokens; neue Panels erfinden Werte. | `theme.css` gesamt; `Target_version` als Beleg |
| F6 | **`<b>` ohne Bedeutung:** sechs Selektoren setzen 400, zwei 500. | `:94,:123,:194,:214,:278` vs. `:58,:154` |
| F7 | **Keine Messbarkeit:** gelernte Scores werden nie gerendert, also ist keine Gewichtsverbesserung nachweisbar. | `grep model-scores factory/ui` leer |
| F8 | **Ein-Achsen-Mischung:** 0 = aus, 0.5 = Abwertung, 1 = neutral, 10 = +0.27. | `config.js:51`, `routing-policy.mjs:110–112` |

---

## 5. Vorschlag: kleines, tokenbasiertes Gewichts- und Hierarchiesystem

**Leitregel:** Gewicht ist nie der einzige Träger einer Ebene. Eine Ebene = Größe + Gewicht + Laufweite + Farbe, als Token. Drei Gewichte reichen; ein viertes ist Drift.

### 5.1 Tokens (nur `:root` in `theme.css`, keine neuen Fonts)

```css
--fw-1: 400;  /* Fließtext, Daten */
--fw-2: 500;  /* Betonung, Labels, Zustand */
--fw-3: 600;  /* Marke, Primäraktion, Glyphen */

--fs-micro: 9px;    /* nur SVG: node-label, edge-tag */
--fs-label: 10px;   /* Labels, Badges, Metadaten */
--fs-data: 11px;    /* Datenzeilen, Pool, Inputs */
--fs-body: 12px;    /* Fließtext, Kommentare, Strom */
--fs-lead: 15px;    /* Threadtitel */
--fs-display: 26px; /* Kopfzahlen */

--lh-tight: 1;  --lh-snug: 1.25;  --lh-body: 1.45;  --lh-loose: 1.6;
--track-data: .04em;  --track-label: .14em;  --track-brand: .3em;
--num-tabular: tabular-nums;
```

Auflösung: 13/14 px → `--fs-body`/`--fs-lead`; 11 Laufweiten → 3; 5 Zeilenhöhen → 4. Kein `rem`-Umbau, kein Layout-Umbau.

### 5.2 Vier semantische Ebenen

| Ebene | Token-Kombination | Verwendung |
|---|---|---|
| L0 Display | Serif `--fs-display/--lh-tight/--fw-1`, tabular | Queue, Pings (nur Kopfzahlen) |
| L1 Lead | Serif `--fs-lead/--lh-snug/--fw-2` | Threadtitel, Drawer-Titel |
| L2 Body/Data | Mono `--fs-body/--lh-body/--fw-1`; stark = `--fw-2` + `--paper` | Kommentare, Strom, Pool-Zeilen |
| L3 Label/Meta | Mono `--fs-label/--fw-2/--track-label` uppercase `--dim`; `--fs-micro` nur SVG | Labels, Badges, Zeit, Preis |

`<b>` wird **überall** `--fw-2` + `--paper`; die sechs 400-Ausnahmen entfallen. Zustand (`.pool-state`, `.badge`) steigt auf `--fs-label/--fw-2`, damit „aus/stale/5×“ nicht leiser ist als ein Hinweis.

### 5.3 Kontrast-Minimum (konkret)

- `#5f615c` → `#7a7c76` (5.1:1 auf `--ink`) für `.hints`, `.ev .t`, Placeholder.
- `#6d6f68` → `#8b8b84` (5.74:1) für `.pool-meta`, `.edge-tag`, `.thread .meta`; `#6d6f68` bleibt nur für dekorative `is-off`-Zustände ohne Textpflicht.
- `--dim` bleibt, aber nie unter 10px für Information.

### 5.4 Numerisches Gewicht ehrlich anzeigen (minimal, größtenteils CSS)

1. **Label ersetzen:** statt `5×` → `5 · +0.12` (berechneter Bonus, 2 Nachkommastellen); `1` → `neutral`; `0` → `aus`; `<1` → `−0.0x` in `--warn`. Spalte `.pool-row` von 44px auf 96px, `grid-template-columns` entsprechend.
2. **10-Segment-Track** (CSS, `.pool-weightbar`): 10 `i`-Elemente, gefüllt = Gewicht, Neutralmarker bei Segment 1, `aria-hidden` (die Zahl trägt die Information).
3. **Wirkungstext:** `aria-valuetext="Gewicht 5, Bonus plus 0,12"`, `aria-describedby` auf den Hilfetext; `aria-live="polite"` auf `.pool-state` oder Zeile.
4. **Copy korrigieren:** „1 neutral, 10 = +0,27 Bonus; Qualität und Auslastung wiegen mehr“ statt „stark bevorzugt“.
5. **Score sichtbar machen (Stufe 2, JS):** im Drawer einmalig `GET /api/model-scores` laden, pro Pool-Zeile fünf Mini-Balken (quality/reliability/speed/efficiency/availability), `n` attempts und `score`; Sortierung „nach Score“ optional. Das ist die einzige Stelle, an der „Verbesserung durch Gewichte“ überhaupt sichtbar werden kann — ohne sie bleibt jede Gewichtung Glaube.
6. **Delta ohne DB:** beim Öffnen des Drawers Score je Modell merken, nach Gewichtsänderung neu laden und `Δ score` anzeigen. Echte Historie wäre Server-Scope (nicht Teil dieses minimalen Schnitts).

**Guardrails:** Palette, Fonts, Layout und Interaktion bleiben; kein `font-weight: 700`; keine externen Fonts; keine Änderung an `Target_version`; Änderungen an `theme.css` zuerst, `config.js` nur für Label/Bonus/Score.

---

## Audit (Phase Research)

### User-Aufgabe
Gewichtssystem untersuchen: was wie gewichtet, wie Gewichte sichtbar/verbesserbar werden, was übersehen wird, wie eskaliert/bewertet wird — hier der Typografie-/UI-Teil inklusive Darstellung numerischer Modellgewichte. Read-only, keine Quelländerung.

### Ergebnis letztes Audit
Keins (erste Phase, dieser Bereich).

### 10 Kategorien (0.00–10.0)

1. **Scope-Treue — 9.2.** Nur Typografie/UI und Gewichtsdarstellung untersucht, keine Quelländerung, `Target_version` korrekt als Archiv behandelt.
2. **Code-/Faktenlage — 9.4.** Jede Aussage aus `theme.css`, `config.js`, `routing-policy.mjs`, `server.mjs` belegt; Kontraste nachgerechnet; keine erfundenen APIs.
3. **Gewichtungs-Konsistenz — 7.8.** Der Ist-Zustand ist inkonsistent (3 Gewichte ohne Token, 11 Laufweiten, `<b>` 400/500); der Vorschlag vereinheitlicht, ist aber noch nicht implementiert.
4. **Messbarkeit — 8.6.** Kontrastwerte, Zählungen und Formel sind messbar; die vorgeschlagene Score-Anzeige schafft erstmals eine überprüfbare Gewichtswirkung.
5. **Risiko/Regression — 8.4.** Vorschlag ist CSS-first und lokal; Score-Fetch ist additiv. Restrisiko: 96px-Spalte und Labelformat brechen `model-pool-ui`-Assertions.
6. **Doku-Aktualität — 7.2.** `DESIGN.md` dokumentiert Typografie nicht; dieser Report deckt es auf, die Doku selbst ist noch nicht nachgezogen.
7. **Testbarkeit — 8.5.** `model-pool-ui.mjs` prüft `5×` und Input; neue Assertions für Label, `aria-valuetext`, Track und Score sind im DOM-Shim ohne Browser möglich.
8. **Betriebsnutzen — 8.8.** Ehrliches Gewicht + sichtbarer Score beendet eine echte Blindstelle; die Lesbarkeitsfixes betreffen täglich genutzte Vergleichsdaten.
9. **Wartbarkeit — 8.9.** Tokens + vier Ebenen + drei Laufweiten reduzieren 9/11/5 Einzelwerte auf benannte Größen.
10. **Produktvision — 8.7.** „Leitstand, der zeigt statt erklärt“ wird gestärkt: Gewicht wird als Wirkung sichtbar, nicht als Zahl behauptet.

### Bewertung
**8.55 / 10.0.** Schwelle für PR/Merge: **Gesamt ≥ 8.5 und keine Kategorie < 7.0**. Diese Research-Phase erfüllt die Schwelle als Analyse, **gibt aber keinen PR frei** — es wurde kein Produktivcode geändert.

### Umsetzungsaufträge zur Abnahme

| # | Datei / Selektor | Auftrag | Abnahme |
|---|---|---|---|
| A1 | `factory/ui/theme.css` `:root` | Tokens `--fw-*`, `--fs-*`, `--lh-*`, `--track-*`, `--num-tabular` einführen; alle 40 `font-size`-, 12 `letter-spacing`-, 5 `line-height`-Deklarationen darauf umstellen; 13/14 px auflösen. | `grep -oE 'font-size: ?[0-9.]+px'` liefert nur noch Token-Referenzen; Diff ohne Layoutbruch. |
| A2 | `:94,:123,:194,:214,:278` | `<b>`-Selektoren von `font-weight: 400` auf `--fw-2` + `--paper`; `.hints b`/`.legend b` auf dasselbe Token. | Kein `font-weight: 400` mehr auf `b`-Selektoren. |
| A3 | `:57,:96,:222,:250` | `#5f615c` → `#7a7c76`, `#6d6f68` → `#8b8b84` für Text; Kontrast ≥ 4.5:1. | Nachgerechnete Kontraste im Report/Test. |
| A4 | `factory/ui/config.js:51,58,187` | Label `5 · +0.12` / `neutral` / `aus` / negativer Bonus; `aria-valuetext`; Copy ohne „stark bevorzugt“; `.pool-row`-Spalte 96px. | `model-pool-ui.mjs`: Statusformat, `aria-valuetext`, 0.5-Fall negativ. |
| A5 | `theme.css` + `config.js` | `.pool-weightbar` (10 Segmente, Neutralmarker bei 1), `aria-hidden`; `aria-live` auf der Zeile. | DOM-Shim: 10 Segmente, Füllstand = Gewicht, ein `aria-live`-Knoten. |
| A6 | `factory/ui/config.js` + Drawer | `GET /api/model-scores` laden, fünf Vektor-Mini-Balken, `attempts`, `score`, `Δ score` nach Änderung. | Test mit `/api/model-scores`-Stub; ohne Endpoint kein Crash (Fallback „Score n/a“). |
| A7 | `factory/ui/DESIGN.md` | Abschnitt „Typografie“: 3 Gewichte, 6 Größen, 3 Laufweiten, 4 Ebenen, Kontrastminimum; „keine neuen Werte ohne Token“. | Doku nennt dieselben Tokens wie `theme.css`. |
| A8 | `factory/test/model-pool-ui.mjs` | Assertions für A4–A6 ergänzen; bestehende `5×`-Erwartungen anpassen, nicht löschen. | `npm run test:models:ui` Exit 0. |

**Offen / nicht geprüft:** visuelle Prüfung im Browser (kein Chromium in dieser Umgebung), echte Routingwirkung einer Gewichtsänderung über mehrere Jobs (braucht Provider/Stub-Lauf), Serverhistorie der Gewichte (nicht Teil des minimalen Schnitts).

**Stand 2026-12-07 (`main`, HEAD `cb4deaa`):** unverändert offen — es gibt hier weder
Chromium noch `node_modules` (`@playwright/test` ist nur devDependency). **Drift:** A6
spricht von **fünf** Vektor-Mini-Balken, der Vektor hat seit S4 **sechs** Dimensionen
(`contractValidity`, `routing-policy.mjs:10`).
