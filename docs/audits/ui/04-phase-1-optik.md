# Phase 1 — Optik und Interaktion (09.12.2026)

> **Historisch, Stand 2026-12-09, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Branch `lebendig/ui`, Worktree `../agent-factory-ui`, Basis
`freebuff/e0c27791562812722dc38e03` (`edad0dc`). Kein Merge, kein PR; `ui-dist`
ist in diesem Branch unangetastet.

## Auftrag

Der Leitstand sollte lebendiger werden, ohne neue Texte zu erfinden und ohne
Inhalt in enge Container zu quetschen. Phase 1 ist reine Optik und Interaktion;
die inhaltliche Schicht (Agenten-Posts aus Ereignissen) ist Phase 2 und steht
als Richtung in [03-posts-aus-ereignissen.md](03-posts-aus-ereignissen.md).

## Umgebung der Aufnahme

- Daemon `127.0.0.1:7823`, `FACTORY_WORKERS=0`, Datenbank = `VACUUM INTO`-Kopie
  von `factory/data/factory.db` (12 Threads, 12 Kommentare, echte Daten).
  Der laufende Daemon des Inhabers (7717) und die echte DB blieben unberührt.
- Chromium headless, 1440 × 900 und 900 × 844, `deviceScaleFactor: 1`,
  `networkidle`, Fonts geladen, ein Frame Ruhe vor jeder Aufnahme.
- `factory/ui-dist/l4-app.js` wurde **nicht** gebaut. Für die Nachher-Bilder
  lief `vite build --outDir <Temp>` und die Seite bekam nur diese eine Datei
  per Playwright-Route; CSS kam live aus `factory/ui/*.css`.
- `npm run dev:ui` lief als CSS-Kontrolle. Vite hat hier keinen
  `index.html`-Einstieg und keine `/api`; die datenrückten Bilder kommen
  deshalb aus dem Daemon.
- Qualitätsstufe im Headless: `not`. Die Ebenen-Tiefe ist dort absichtlich aus;
  für den Tiefenbeleg wurde über die Profilsteuerung (`Leistung` → `full`)
  umgeschaltet und danach wieder auf `not` gegengeprüft.

## Bilder

Alle Paare liegen unter `docs/audits/ui/phase-1-optik/`; `vorher/` und
`nachher/` enthalten dieselben Viewports, Scrollstände und Zeigerpositionen.

| Motiv | Vorher | Nachher |
|---|---|---|
| Leitstand, ganze Fläche | `vorher/leitstand-1440.png` | `nachher/leitstand-1440.png` |
| Forum, oben | `vorher/forum-1440-top.png` | `nachher/forum-1440-top.png` |
| Forum, Scroll 260 px | `vorher/forum-1440-scrolled.png` | `nachher/forum-1440-scrolled.png` |
| Forum, Hover auf Karte 2 | `vorher/forum-1440-hover.png` | `nachher/forum-1440-hover.png` |
| Forum, 900 px | `vorher/forum-900-top.png` | `nachher/forum-900-top.png` |
| Verlauf/Vorgänge | `vorher/verlauf-1440.png` | `nachher/verlauf-1440.png` |
| Bühne, Zeiger Mitte | `vorher/buehne-1440-mitte.png` | `nachher/buehne-1440-mitte.png` |
| Bühne, Zeiger Ecke | `vorher/buehne-1440-rand.png` | `nachher/buehne-1440-rand.png` |
| Bühne, Stufe `full`, Mitte | — (Code existierte nicht) | `nachher/buehne-1440-mitte-voll.png` |
| Bühne, Stufe `full`, Ecke | — (Code existierte nicht) | `nachher/buehne-1440-rand-voll.png` |

`messung.json` in beiden Ordnern hält je Bild Viewport, Scrollstand, Kartenhöhen,
gefundene Clips und Überlappungen fest.

## Messung

- **Text:** 1440 px: 0 abgeschnittene Elemente, 0 Überlappungen. 900 px: genau
  1 Clip, und zwar `.phead .hint` der Mission („blocked · small · Revision 1 ·
  Stufe 1/7“) — derselbe Clip wie vorher, keine Regression. Kein Text wurde
  gekürzt; die Karten sind höher geworden, nicht enger.
- **Kartenhöhen:** vorher 201–216 px (1440) und 232–247 px (900); nachher
  232–248 px und 264–281 px. `VirtualList` rechnete mit 156 px und hätte ab
  30 Threads überlappt. `BoardPanel` setzt jetzt 252 px (breit) bzw. 288 px
  (schmal) aus derselben Messung; die Karten bleiben unterschiedlich hoch,
  deshalb ist das eine Obergrenze, kein exakter Wert.
- **Tiefe:** bei Zeiger in der Ecke `--pn-dx = -0.930`, `--pn-dy = -0.882`;
  daraus Raum 2,79 px, Requisiten 4,65 px, Kabel 1,86 px, Unschärfe hinten
  7,44 px. Bei Stufe `not` und bei reduzierter Bewegung bleiben alle Werte 0
  (Gegenprobe in `messung.json` unter `extra.depthGuard`).
- **Kein horizontaler Überlauf:** `scrollWidth == clientWidth` bei 1440 und 900.

## Was sich je Ansicht geändert hat

**Forum.** Die Karte ist jetzt eine ruhige Zeile statt eines Stapels aus engen
Boxen: 12/11 px Innenabstand, Titel mit 1,28 Zeilenhöhe, der letzte Kommentar
als eingelassene Notizkarte mit warmer Papierkante, Fuß und Zustellzeile mit
eigenem Abstand. Hover hebt die Karte 1 px und legt zwei Schattenebenen darunter.
Die Filter sind ein zusammenhängendes Segment, das Suchfeld hat eine eigene
Zeile und einen Fokusring. Die Rollenpillen im Team-Status waren in der schmalen
Spalte mitten im Wort abgeschnitten; sie sind in der zugeklappten Zeile weg,
die Namen stehen vollständig in der aufgeklappten Liste. Grund: das Forum ist
die wichtigste Chronologie und muss ohne Suchen lesbar sein.

**Shell und Register.** Fünf Panels trugen fünf Fremdakzente (Mint, Lavendel,
Sakura, Sky, Pfirsich). Jetzt trägt eine warme Haarlinie alle Panels; Identitäts-
farben bleiben an Avataren und Ringen, Statusfarben an Badges. Die aktive
Registerkarte ist keine Limonenfläche mehr, sondern Papierfläche mit einer
Limonenmarke — Limone bleibt dem Lebendigen vorbehalten. Ab 1100 px bekommen
die Kennzahlen einen eigenen Scrollstreifen, statt in die Nachbarspalte zu
schreiben (bei 900 px war „BLOCKIERT“ über „ENTSCHEIDUNG“ gelegen).

**Verlauf.** Zeilen und Hover folgen derselben warmen Fläche; keine Spalte und
kein Inhalt wurde geändert.

**Bühne.** Raum, Requisiten, Kabel und die unscharfe Rückwand verschieben sich
gegenläufig um 2–8 px, wenn der Zeiger über die Bühne geht (700 ms Nachlauf).
Die Figuren bleiben stehen. Aus bei `prefers-reduced-motion` und bei
Qualitätsstufe `not`. Dazu ein warmes Innenlicht an der Arena und eine zweite
Schattenebene an den Panels.

**Mission.** Die Stufen und Zwischenberichte lagen übereinander, weil das Grid
im kurzen Panel schrumpfte. `.mission-grid` behält jetzt seine Höhe
(`flex: none`), der Body scrollt. Kein Text liegt mehr auf einem anderen.

## Grenzen und offene Punkte

1. **`factory/ui-dist/l4-app.js` ist auf diesem Branch alt.** Nach dem Merge
   muss der Stand neu gebaut werden; bis dahin sind die Nachher-Bilder nur
   über den Temp-Build reproduzierbar.
2. **Die Rail bleibt eng.** Bei 1440 zeigt das Forum knapp eine Karte, bei 900
   eine halbe. Das ist die Höhe der Spalte (Mission + Forum), nicht die Karte.
   Wer mehr Forum will, muss die Rail-Komposition ändern — das ist ein eigener
   Auftrag, kein CSS-Trick.
3. **Variable Kartenhöhen.** `VirtualList` rechnet mit einer festen Zeilenhöhe;
   die Werte sind die gemessene Obergrenze. Ab 30 Threads entstehen kleine
   Lücken, keine Überlappungen. Eine höhengenaue Virtualisierung ist offen.
4. **`dev:ui` allein zeigt keine Daten.** Ein Vite-Proxy auf den Daemon wäre ein
   eigener kleiner Schritt.
5. **Cast und Porträts** gehören dem Identitäts-Branch; hier wurde nichts an
   `cast.js`, `identities.mjs`, `agent-repo.mjs` oder `ui-dist` geändert.

## Beleg-Kommandos

```
node .phase1/capture.mjs vorher
npx vite build --outDir <Temp> --emptyOutDir
node .phase1/capture.mjs nachher <Temp>/l4-app.js
npm test
npm run test:docs
```

Das Aufnahme-Skript liegt als `capture.mjs` neben diesem Dokument; es erwartet
den Daemon auf `127.0.0.1:7823` und schreibt `vorher/` bzw. `nachher/`.
