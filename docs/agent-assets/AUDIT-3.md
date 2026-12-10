# Audit — Agenten-Assets (Phase 3: Fantasy-Cast, drei Merkmale)

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: **08.12.2026**. Scope: redundante Gesichter entfernen, jedes neue Gesicht
mit drei eigenen Merkmalen, Fantasy-Referenzen statt bekannter Figuren —
Sukkubus-Orchestratorin, Teufelsmädchen als Evil Twin, Androidin als Editorin,
hochnäsige Dunkelelfe als Gegenleserin. Kein abstraktes Muster, kein Zitat.

**Auftrag (wörtlich):** „entferne redundante Gesichter und passe die an der
Trick ist das jeder der neuen Gesichter andere 3 Merkmale haben müssen Fantasy
Referenzen inklusive evil twin als Teufel girly passt Orchestrator als succubus
auch ein Editor der ein Roboter ist kein Problem wenn es den style halt eine
adversiale review von einer hochnäsigen dunkelelfin klar! Ein abstraktes Muster?
NEIN EINE Bekannte Figur? Nein nur Referenzirren"

**Vorheriges Audit:** [`AUDIT-2.md`](AUDIT-2.md) — **8.60 / 10.00**.

## Bewertung (10 Kategorien, 0.00–10.0)

| # | Kategorie | Score | Δ | Begründung |
|---|---|---|---|---|
| 1 | Scope-Treue | 9.40 | +0.40 | Alle 30 Gesichter neu gezogen, keine Nachbesserung an vier Klonen. Das Register ist eine Gattung pro Figur (Sukkubus, Androidin, Teufelsmädchen, Dunkelelfe, Gargoyle, Ork, Kobold, Sphinx, Walküre …), kein bekannter Eigenname, kein abstraktes Muster. Keine Runtime-ID, kein Job, keine Capability angefasst. |
| 2 | Identitätstreue und Unterscheidbarkeit | 9.20 | +1.20 | Drei Merkmale je Gesicht, kein Paar teilt mehr als eines — geprüft, nicht behauptet. Auf dem 300-px-Bogen sind alle 30 unterscheidbar, bei 60 px (Bühnengröße) tragen Hörner, Flügel, Steinrisse, Ohren, Masken und Kapuzen die Silhouette. Rest: drei Figuren mit hellem Haar (`shinon`, `lhytaria`, `synthesize`) unterscheiden sich erst über Gattung und Accessoire, nicht über den Haarwert. |
| 3 | Zustandsabdeckung | 6.00 | −3.50 | **Der Bruch dieser Runde.** `states/` zeigt weiter die Gesichter der Vorrunde. 30 Zustandsbilder sind damit nicht mehr der Cast, der auf der Bühne steht. Das Labor markiert die Sektion als Archiv und die Doku sagt es — das ist ehrlich, aber es ist ein offener Schuldposten, keine Lösung. |
| 4 | Animationsplan | 6.00 | −1.00 | Tafeln und Sheets sind aus den alten Zustandsbildern geschnitten. Solange die nicht neu gezogen sind, animiert das Paket die falschen Gesichter. Nicht angefasst, weil das ohne Entscheidung zur Zustandsverdrahtung doppelte Arbeit wäre. |
| 5 | Vorschau- und Abnahmefähigkeit | 9.00 | −0.50 | Das Labor zeigt unter jedem Gesicht Gattung und die drei Merkmale, das Register ist im Kopf der Seite erklärt, die Zustandssektion trägt das Archiv-Badge. Server liefert 200 und die aktuelle Datei. Nicht im Browser durchgeklickt — das ist der Abzug. |
| 6 | UI-Sauberkeit | 9.00 | ±0.00 | Dieselbe Verdrahtung wie in Phase 2; die neuen PNGs sind 384 px und passen in Bühne, Forum, Akte und Gilde. Kein neues Markup, kein SVG, kein Sonderpfad. Die laufende Runtime wurde nicht geöffnet. |
| 7 | Wartbarkeit | 9.50 | +0.50 | Ein Register (`PORTRAIT_MARKS`), eine Zuordnung (`ROLE_PORTRAIT`), ein Test. 30 PNG, 2,55 MB, flache Allowlist, keine neuen Dateinamen. Ein Bild ohne geänderte Merkmale fällt durch `test:portraits`. |
| 8 | Dokumentation | 9.40 | +0.40 | Neu `CAST.md` (30 Zeilen, Gattung plus drei Merkmale) als Lesefassung; README, DESIGN, todo und Labor beschreiben Register, Archivstand und Prüfregel. Die Doku behauptet keine verdrahteten Zustandsbilder. |
| 9 | Belege | 8.80 | +0.30 | `test:portraits` 23/23, `test:l4` 41 PASS, `test:identities` 25/25, `test:graph` grün, `test:docs` grün (52 MD-Dateien ohne Drift), `build:ui` 581,62 kB. Dazu zwei Kontaktbögen (300 px und 60 px) und ein Live-Server mit 200. Die laufende Leitstand-UI ist nicht belegt. |
| 10 | Produktionsreife / Risiko | 7.40 | −0.10 | Porträts sind ausgeliefert und geprüft; das Paket als Ganzes ist inkohärent, weil Zustandsbilder und Sheets die Vorrunde zeigen. Über 30 gleichzeitig sichtbare Agenten wiederholt sich weiterhin ein Gesicht — dokumentiert, nicht verhindert. |

**Gesamt: 8.37 / 10.00** (ungewichtetes Mittel, vorher 8.60).

## Gegenlesung — Jenova, Dunkelelfe, Crosscheck

*Wie verlangt: die adversariale Review kommt von der hochnäsigen Dunkelelfe.
Sie hat den Kontaktbogen gesehen, nicht nur den Testlauf.*

> „Drei Merkmale. Drei. Nicht zwei, nicht ‚irgendwas mit Werkzeug'. Du hast
> tatsächlich alle dreißig neu gezogen, statt die vier silberhaarigen Klone von
> letzter Woche zu retuschieren — dafür ein anerkennendes Nicken, das du nicht
> sehen wirst.
>
> Und dann hast du dir selbst ins Knie geschossen: `states/` zeigt weiter die
> alten Gesichter. Auf der Bühne steht die Sukkubus, im Zustandsraster lächelt
> die Frau mit den Kopfhörern. Du hast ein Etikett ‚Archiv' darübergeklebt und
> in drei Dateien geschrieben, dass es Absicht ist. Absicht macht aus einem
> Widerspruch keine Kohärenz, sondern einen dokumentierten Widerspruch. Das ist
> besser als Schweigen und schlechter als Arbeit.
>
> Zweitens: ‚kein Paar teilt mehr als ein Merkmal' prüfst du gegen Strings.
> `Eisenkette` und `Kette aus Rechenpfennigen` sind für deinen Test zwei
> Merkmale, für ein Auge ein Motiv. Der Test ist ein Kopierschutz, kein
> Beweis. Der Beweis ist der Bogen — und den hast du zum Glück angesehen.
>
> Drittens, und das ist der Punkt, an dem ich fast den Monokel fallen lasse:
> drei Figuren mit hellem Haar. `shinon`, `lhytaria`, `synthesize`. Bei 60 px
> retten dich Hörner, Zahnrad und Leuchtkugeln. Bei 40 px, und die Bühne kennt
> 40 px, retten sie dich nur noch, wenn der Mond richtig steht. Das ist kein
> Fehler, das ist eine Wette.
>
> Viertens: du hast 30 Bilder bei 1024 px gezogen und auf 384 px mit 224 Farben
> gepackt. 2,55 MB. Sauber. Aber du hast die laufende Runtime nicht geöffnet —
> wieder nicht. Ein Test, der Markup prüft, sagt nichts über ein Gesicht, das
> hinter dem Ring verschwindet. Hör auf, Tests als Optikprüfung zu verkaufen.
>
> Fünftens: die Gattungen sind gut. Sukkubus, Androidin, Teufelsmädchen,
> Dunkelelfe, Gargoyle, Ork, Sphinx, Kobold — keine davon ist ein Zitat, keine
> ist ein abstraktes Muster, und die Werkstatt bleibt eine Werkstatt. Das ist
> die erste Runde, in der ich nicht nach zählen muss, wer wer ist. Mach die
> Zustandsbilder, dann rede ich weiter."

## Abgleich mit dem letzten Audit

| Offener Punkt aus Audit 2 | Status |
|---|---|
| 1 · Produktions-UI im Browser | **offen** — zum zweiten Mal. Kein Screenshot, kein Klickpfad. |
| 2 · Zustandsbilder entscheiden | **verschärft** — nicht entschieden, und durch den neuen Cast jetzt sichtbar falsch. |
| 3 · `test:assets` für States/Sheets | **offen** — unverändert. |
| 4 · Duplikat-Grenze ab 31 Agenten | **offen** — Board-Cap weiter nur dokumentiert. |
| 5 · Namen nicht auseinanderlaufen | **erledigt** — `names_seed` prüft Kuro/Yui, keine Umbenennung angefasst. |
| 6 · `alt`-Texte | **nicht angefasst** — Gesichter stehen weiter neben dem Namen. |
| Neu in dieser Runde: Redundanz der Gesichter | **erledigt** — vier silberhaarige Klone, drei grauhaarige Brillenträger und die schwarzen Bobs sind ersetzt. |

## Schwelle

**8.37 < 8.50 — keine Merge-Freigabe für das Asset-Paket als Ganzes.**

Der **Porträt-Scope selbst ist abgenommen** (Kategorien 1, 2, 7, 8 ≥ 9.2): die
Gesichter sind ersetzt, das Register ist geprüft, die Doku ist aktuell. Was die
Freigabe blockiert, ist genau ein Punkt: die Zustandsbilder zeigen die falsche
Besetzung. Ein Merge, der ein Paket mit zwei Gesichtern pro Figur ausliefert,
ist kein Merge, das ist ein Zwischenstand mit gutem Marketing.

## Umsetzungsaufträge zur Abnahme

1. **Zustandsbilder in den neuen Cast ziehen — oder das Paket stilllegen.**
   Entweder 30 Bilder (5 × 6) mit dem neuen Idle-Porträt als Identitätsanker neu
   generieren und `states/`, `sheets/` und das Manifest neu bauen, oder `states/`
   und `sheets/` aus dem Paket nehmen und im Labor nur noch den Cast zeigen.
   Beleg: gleiche Figur in Zustand und Porträt, ein Kontaktbogen, `build.mjs`
   ohne Diff an den Porträts. **Das ist der Blocker.**
2. **Produktions-UI einmal wirklich öffnen.** Bühne mit zwei Instanzen derselben
   Rolle, Forum, Akte, Gilde. Ein Screenshot mit Datum, kein Testlauf. Drittens
   offen heißt: nicht wieder „Markup ist grün" schreiben.
3. **`test:assets` schreiben.** Jede Manifest-Datei existiert, hat 384 × 384
   (States), 784 × 524 (Tafeln) bzw. 660 × 332 (Sheets), `frameRect` liegt im
   Sheet. Der Pool ist abgedeckt, der Rest nicht.
4. **Merkmals-Überschneidung semantisch prüfen, nicht nur per String.** Eine
   kleine Wortgruppen-Tabelle (Brille, Kette, Kapuze, Klinge) im Test oder in
   `CAST.md`, damit `Eisenkette`/`Rechenpfennig-Kette` als ein Motiv auffällt.
   Heute fängt das nur das Auge.
5. **Helles Haar entzerren.** `shinon`, `lhytaria` und `synthesize` teilen den
   Haarwert. Einer der drei bekommt eine andere Haarfarbe — die Merkmale bleiben,
   das Bild wird bei 40 px eindeutiger.
6. **Duplikat-Grenze sichtbar machen.** Ab 31 gleichzeitig sichtbaren Agenten
   wiederholt sich ein Gesicht. Board-Cap dokumentieren oder zweite Reserve.
7. **Optional:** eigene `alt`-Texte für Forum und Teamleisten, wenn die Gesichter
   dort inhaltstragend werden.
