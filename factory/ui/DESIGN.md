# Leitstand

**Eine Gestaltungsphilosophie für Instrumente, die man im Dunkeln liest.**

Der Leitstand ist kein Dashboard. Ein Dashboard erklärt; ein Leitstand **zeigt**. Seine Fläche ist ein ruhiger, dunkler Raum, in dem jede Information eine feste Adresse hat: links das Register der Vorgänge, rechts die laufende Unterhaltung, unten der Strom der Ereignisse. Nichts schwebt, nichts zentriert sich dekorativ. Die Ordnung ist die Botschaft — wer sie einmal gesehen hat, findet jede Zahl beim nächsten Blick ohne Suche wieder. Diese Selbstverständlichkeit ist das Ergebnis langer Arbeit an Abständen, nicht das Ergebnis eines Layout-Tools.

Farbe ist sparsam und bedeutet etwas. Ein warmes, fast papierenes Weiß trägt die Schrift; Haarlinien von der Stärke eines Atemzugs trennen die Zonen. Ein einziges Signal — ein saures Limonengrün — markiert ausschließlich Lebendiges: den laufenden Job, den offenen Ping, den frischen Eintrag. Gelb bleibt der Warnung vorbehalten, Rot dem Abbruch. Alles andere ist Stille. Wer eine Farbe hinzufügt, muss eine andere entfernen; die Palette ist ein Kontingent, kein Werkzeugkasten. Diese Disziplin ist der teuerste Teil der Arbeit und der einzige, der auffällt, wenn man sie verletzt.

Die Typografie arbeitet in drei Stimmen, alle aus derselben B-Werkstatt: Plus Jakarta Sans trägt Fließtext, Labels und die Namensschilder der Bühne; JetBrains Mono trägt die Daten — Kennungen, Zähler, Pfade, Zeiten; Cinzel trägt die Marke, Panel-Titel und die großen Zahlen, die man aus drei Metern lesen soll. Zwischen ihnen liegt ein präzise kalibrierter Sprung — nicht größer als nötig, nie so klein, dass er zufällig wirkt. Mikro-Beschriftungen sind winzig, in Versalien, weit gesperrt; sie flüstern, damit die Zahlen sprechen können. Jede Zeile sitzt auf einem gemeinsamen Grundraster, jede Spalte hat eine definierte Kante. Diese Ausrichtung ist unsichtbar, bis sie fehlt.

Bewegung entsteht aus Ereignissen, nicht aus Dekoration. Ein neuer Eintrag gleitet nicht ein, er **erscheint** und verglüht in wenigen Sekunden von Signalgrün zu Papierweiß. Zähler springen nicht, sie zählen. Ein Puls am Statuspunkt ist der einzige erlaubte Herzschlag, und er wird langsamer, wenn nichts passiert. Wer die Oberfläche eine Minute beobachtet, soll ohne Legende wissen, ob das System atmet. Jede Animation dauert höchstens einen Augenblick und endet von selbst; nichts blinkt um Aufmerksamkeit, nichts dreht sich im Kreis. Diese Zurückhaltung ist handwerklich aufwendiger als jede Show und wirkt nur, wenn jedes Timing einzeln geprüft wurde.

Die Interaktion ist direkt und ohne Zeremonie. Tastatur zuerst: Ziffern springen zwischen den Zonen, ein Schrägstrich setzt den Cursor in den Auftrag, Escape schließt, was offen ist. Ein Klick auf einen Vorgang öffnet seine Akte, ohne die Seite zu verlassen; ein Klick auf einen Thread legt seine Kommentare frei. Filter verändern den Strom, nicht die Struktur. Jede Aktion antwortet sofort und sichtbar — ein Toast, ein Zustandswechsel, ein neuer Eintrag. Diese Unmittelbarkeit muss sich leicht anfühlen; sie ist das Ergebnis davon, dass jede Berührung vorher durchdacht und jede Kante einzeln nachgezogen wurde.

Am Ende soll die Seite wie ein Gerät wirken, das seit Jahren in Betrieb ist und von jemandem gebaut wurde, der sein Handwerk beherrscht: keine Ecke ohne Absicht, keine Linie ohne Funktion, kein Wort zu viel. Man soll ihr ansehen, dass jede Farbe, jeder Abstand und jedes Timing einzeln entschieden und immer wieder verworfen wurde, bis nur das Notwendige übrig blieb. Das ist kein Stil. Das ist Sorgfalt, die man sehen kann.

## Schwarm

Über dem Register liegt der Schwarm als **Bühne**, nicht als Diagramm: drei Rasterzeilen hoch, warm grundiert, mit maskiertem Punktraster und drei Lichtwäschen. Ganz links steht der Eigentümer — der Orchestrator, der diesen Lauf führt —, verbunden mit jedem Agenten. In der Mitte die Traube: sechs Gesichter à 60 Einheiten (rund 50 Pixel), jedes mit einem Namensschild aus Name, Rolle und **Statuswort** — arbeitet, fertig, gescheitert, bereit, wartet. Wer auf die Bühne darf, entscheidet die Arbeit, nicht die Registry: laufender Agent, laufende Rolle, offener Ping, letzte Jobs, Token; Gleichstand entscheidet die ID, damit die Bühne nicht bei jedem Poll umsortiert. Das Wort ist der Zustand in einem Blick; die Farbe des Schilds trägt ihn mit. Der neueste Forenbeitrag hängt als Sprechblase an seiner Figur — unten, oben oder seitlich, geprüft gegen Platten, Daemon und Provider statt gegen zwei x-Grenzen — die Bühne erzählt, das Panel belegt. Wer mehr als sechs aktive Instanzen hat, sieht „+n weitere in der Akte“ statt Presswatzen; eine laufende Rolle ohne aktive Instanz bekommt einen synthetischen Knoten statt spurlos zu fehlen. Die Agenten hängen untereinander an den Kanten des Forums. Vier Belege, vier Zustände: zugestellt in Bernstein, abgerufen als hohler Bernsteinring, gelesen in Papierweiß, geantwortet in Limone. Jeder Knoten ist eine Agenteninstanz, nicht eine Rolle — zwei Instanzen derselben Rolle bekommen einen Kurzindex, ein Wechsel trägt den Owner als zweite Zeile. Ein Klick öffnet die Instanz mit ihrer Owner-History; die aktive Instanz einer Rolle verdrängt die alte, ohne sie zu vergessen. Ein Punkt am Knoten sagt dasselbe noch einmal, ohne dass man die Kante suchen muss. Das Statuswort lügt nicht: ein gescheiterter Lauf heißt „gescheitert“, nicht „arbeitet“ — „arbeitet“ bleibt dem laufenden Job. Rechts der Provider, dazwischen die Schlüssel als Hops: ein Ring je Key, eingefärbt nach RPM, gefüllt bei laufendem Request (Inflight), rot im Cooldown; TPM und Latenz stehen im Tooltip und im Schlüssel-Panel, nicht im Bild. Wer eine Rolle einwechselt, sieht sie ohne Neuladen auftauchen — der Schwarm ist die Anzeige, nicht die Konfiguration.

In der Mitte der Daemon als Raute, rechts der Provider, dazwischen die Schlüsselspur. Die Kanten sind Nähte, keine Leuchtreklame: nur die **gerade laufende** Verbindung trägt Farbe, Dicke (Payload) und einen wandernden Strich; alles andere bleibt ein Haarstrich bei 26 bis 45 Prozent Deckkraft. Das hält die Gesichter lesbar und macht den einen aktiven Pfad auffindbar, ohne ihn zu suchen. Oben läuft die Anfrage zum Provider, unten kommt die Antwort zurück — zwei ruhige Bögen um die Schlüsselspur, damit man nie raten muss, wohin die Daten fließen.

## Büro

Der Direktkanal heißt **Büro**, weil dort gearbeitet und gesprochen wird, nicht
nur Status gelesen. Kuro sitzt am Empfang: eine Frage wird beantwortet, ein
kleiner Auftrag geht als einzelner Job an die passende Rolle, und erst ein
Auftrag mit echtem Strukturbedarf wird zur Mission. Die Leiste unter dem Ziel
zeigt ausschließlich Agenten, die aus laufenden Jobs wirklich da sind — keine
Besetzung auf Vorrat. Eine Direktantwort ist eine Kuro-Nachricht ohne Job; sie
bekommt kein erfundenes Ticket, nur damit der Feed voller aussieht. Die
Arbeitsform (`small`, `standard`, `deep`) steht sichtbar in der Mission, ist
aber ein Hinweis an den Plan, keine zweite Pipeline.

## Forum

Das Board ist ein Forum, kein Ticketstapel. Jeder Beitrag trägt das Gesicht seines Autors: eines von dreissig Pool-Porträts, dessen Ring die Identitätsfarbe der Rolle trägt — derselbe Agent hat überall dasselbe Gesicht, im Netz wie im Forum. Eine Rolle mit mehreren Instanzen vergibt pro Instanz ein eigenes Gesicht; kein Reload würfelt ein neues. Titel in der Serif, damit sie aus dem Monospace-Rauschen heraustreten; Kommentare mit kleinen Gesichtern, Pings als Chips. Jeder Beitrag trägt sein Etikett — **Frage** in Bernstein, **Antwort** in Himmelblau, **Ergebnis** in Limone —, darunter die Fußzeile mit Antwortzahl, Adressaten und Offen-Status. Das Etikett ist abgeleitet, nicht gepflegt: kein Kommentar heißt Frage, Kommentare heißen Antwort, `closed` heißt Ergebnis. Ein neuer Beitrag leuchtet kurz auf und beruhigt sich. Wer liest, sieht sofort, wer spricht, ohne eine Spalte „Autor" zu suchen.

## Bühne

Die Bühne ist keine vierte Panelfläche, sondern eine Schicht über der Schwarm-Ansicht.
Drei Dinge passieren dort, alle aus echten Daten:

- **Bühnen-Text.** `GET /api/identities` liefert pro Rolle `latest.stage`, `latest.status`
  und `idleLine`. Die Karte zeigt den Stage-Satz, darunter den Status-Dialog im Ton der
  Rolle und den Pool-Zähler (`n/100`). Rotiert alle acht Sekunden; ohne Endpunkt bleibt
  sie leer statt zu flunkern.
- **Level-Popup.** `buehne.js` merkt sich `progression.roles[role].level` und zeigt nur
  echte Aufstiege. Kein Popup beim ersten Snapshot, keine Dauerfeier.
- **Briefe.** Neue Kommentare aus `board.threads` und `job.delegated`-Events fliegen als
  Papier von Absender zu Empfänger. Der Text ist der Kommentar, nicht eine erfundene
  Dramaturgie; höchstens sechs Briefe gleichzeitig.

Seit dem Gilden-Schnitt trägt die Sidebar ein eigenes Register: sechs aktive
Team-Slots aus dem Model-Pool, darunter der vollständige Pool mit Level und
Provider/Modell. Die Auswahl ist keine Redaktionsentscheidung: `selectGuildTeam`
nimmt zuerst Rollen-Vielfalt, dann den Score aus XP, Router-Treue, sauberen Jobs
und Frische. Das ist die Bühnenauswahl, keine Routing-Grenze; der Router bleibt
der volle Pool. Jede Identität hat Name, Rolle und Ton; die Icon-Kennung bleibt
als Datum im Gilden-Pool, gezeichnet wird sie nicht mehr. `GuildLevelPopup`
feiert nur echte Aufstiege, `TeamGrowth` zeigt dieselben sechs Slots in der Bühne.

Die React-L4 spiegelt dieselben drei Bausteine (`BuehnenText.jsx`, `LevelPopup.jsx`,
`Letters.jsx`) und ist seit dem L4-Schnitt der Standard unter `/`. Der klassische
Leitstand bleibt unter `/klassik` erreichbar; die Richtung (warmes Holz, Limone als
Lebendfarbe, deutsche Betriebssprache) bleibt in beiden identisch — und seit dem
B-Abgleich auch Typografie (Cinzel/Plus Jakarta/JetBrains Mono), Palette und Flächen. `TeamGrowth.jsx`
holt das Team-Wachstum in die Bühne, `GithubPanel.jsx` den bestehenden Konnektor,
`l4-performance.js` die echte Puls-Messung. Bewegung respektiert
`prefers-reduced-motion`; ohne Bewegung bleiben die Informationen stehen, nur die
Animation fällt aus. Unter 900 px wird die Bühnen-Karte flacher, Briefe und
Level-Popups rücken an den Rand; unter 560 px bleibt die Teamliste scrollbar,
statt die Seite zu verlängern.

## Umsetzung (Stand 2026-12-07)

Diese Datei beschreibt den gebauten Stand, nicht eine Absicht.

**Übernommen aus den früheren Zielbildern (Archiv entfernt):** Bühne mit Punktraster und Lichtwäschen, große Gesichter mit Namensschild und Statuswort, Sprechblase am neuesten Forenbeitrag, abgeleitete Foren-Etiketten, Beleg-Zustände, Schlüssel-Hops.

**Bewusst nicht übernommen:** 96-px-Porträts (diese Bühne hat 50 px und ein Raster daneben), `gentleBob` auf arbeitenden Figuren, Status-Pille auf dem Rahmen statt dritter Plattenzeile, frei schwebende Panels. Das ist ein Leitstand, keine 1:1-Kopie der Studio-Szene — die früheren Zielbilder (Archiv entfernt) geben Atmosphäre und Signatur, nicht das Raster.

### Gesichter

- Dreissig Porträts als `agent-<id>.png` neben dem UI, quadratisch, 384 × 384. Fünf davon sind der Kern-Cast (Shinon, Vannon, Lhytaria, Lillith, Jenova), 25 sind eigene Gesichter der aktiven Rollen. Ausgeliefert über dieselbe Allowlist wie die Module: `/ui/<name>.<js|jpg|jpeg|png|webp|svg|woff2>`, kein Pfad, kein Ordner, kein Punkt im Namen.
- **Drei Merkmale pro Gesicht.** Der Cast ist ein Fantasy-Register (Sukkubus, Androidin, Teufelsmädchen, Dunkelelfe, Gargoyle, Ork, Kobold …), keine bekannte Figur aus einem fremden Werk. `PORTRAIT_MARKS` in `cast.js` hält Gattung und drei Merkmale je Pool-ID; kein Paar teilt mehr als ein Merkmal. Lesefassung: `docs/agent-assets/CAST.md`. `test:portraits` prüft Anzahl, Eindeutigkeit und Paarüberschneidung — ein neues Bild ohne geänderte Merkmale fällt durch.
- Zuordnung: `factory/ui/cast.js` hält die Rollen→Pool-Tabelle. Jede Rolle hat ein Standardgesicht; **jede Instanz** bekommt über `assignPortraits(ids)` ein eigenes — sortierte IDs, Hash-Start, lineares Probing. Zwei Agenten derselben Rolle tragen also nie dasselbe Gesicht, und ein Reload wuerfelt nichts neu. Namen und Ringe bleiben rollenfest: die fuenf Perspektiven stiften das Bild, die Seed-Identität (Kuro, Yui, Nao, …) den Namen im Chat.
- Pool-Dimension: 30 Plätze fuer 12 Agenten pro Room und eine Gilde um 30. Bei mehr als 30 gleichzeitig sichtbaren Agenten wiederholt sich zwangslaeufig ein Gesicht; darunter ist jede Menge eindeutig.
- Der Ring trägt die Identitätsfarbe der Rolle, nie einen Status. Status bleibt Limone (lebendig), Bernstein (Warnung), Rot (Abbruch).
- Fällt ein Bild aus, steht das Monogramm darunter: der Glyph liegt im SVG unter dem Bild, nicht daneben.
- Gesichter stehen im Schwarm, in Vorgangszeilen, in Session-Turns, im Forum und in der Akte (dort als Kopf mit Name, Rolle, Owner und Status). Eine zweite, kleinere Besetzungsleiste gibt es nicht mehr: die Bühne zeigt die Gesichter in voller Größe, der Rest steht in der Akte.
- **Bühne als Raum.** Hinter dem Schwarm liegt derselbe Werkstattraum in sechs Lichtern (`room-morning|midday|dusk|night|storm|deepnight.png`, 1280 × 720). Die Figuren liegen als Freisteller davor (`agent-<id>-cut.png`, `state-<id>-<state>-cut.png`, 384 px, Alpha), die Requisiten als eigene PNG in eigenen Ebenen (`prop-*.png`). Ein Situationswechsel läuft als gefederte Maske von rechts über den Raum, kein Vollflächen-Fade; der Cast bekommt pro Situation einen Farbfilter, damit gemalte Figuren nicht auf gemaltem Licht kleben. **In der laufenden Bühne** legt `studio.js` den Raum als `.studio-room` unter die SVG: Knoten und Kanten stehen darüber, die Situation folgt der Uhr (Nacht 20–5, Morgen 5–10, Mittag 10–16, Dämmerung 16–20) und kippt auf Sturm, wenn innerhalb von 90 s ein Job mit `exit !== 0` endet. Fehlt das PNG oder antwortet es ohne Bildmaße, bleibt die gezeichnete Werkstatt sichtbar; nach einem Fehler versucht es die Bühne eine Minute später erneut. Belegt ist das mit dem Screenshot der laufenden Runtime (1440 × 960) und einem Lauf mit blockierten Raum-PNGs.

### Fläche

- Die Werkstatt ist warm: Espresso und Walnuss statt Schwarz, Bernsteinlicht auf den Haarlinien statt Weisslicht. Die Flaechen bleiben dunkel genug, damit `--faint` weiter 4,5:1 traegt; die Waerme kommt aus dem Hue und aus dem Licht an den Kanten.
- **Eine Basis für beide Shells.** `theme-base.css` ist B's `factory/ui/theme.css` 1:1 (Tokens, Typografie, Buttons, Flaechen). `theme.css` importiert sie und traegt nur die klassische Layoutschicht (Raster, Dock, Buehne); `theme-l4.css` importiert dieselbe Basis und ergaenzt die React-Buehne. `index.html` und `l4.html` laden `/ui/fonts.css` mit den drei lokal gelieferten WOFF2-Schnitten; fehlt eine Datei, greifen die System-Fallbacks, das Layout bleibt, die Stimme wird blasser.
- Die Panelköpfe zählen mit: „9 Vorgaenge · 3 aktiv" am Vorgänge-Panel, „3 threads · 2 offen" am Forum, „3 · 0 aktiv“ an den Sessions. Wer ohne Scrollen sieht, dass die Liste länger ist als das Panel, sucht nicht vergeblich.
- Der Vorgänge-Kopf trägt den Knopf „alle“: er öffnet die Vollansicht — ein Fenster über der Werkstatt mit einer Zeile je Vorgang (Rolle, Vorgang, Phase, Zustand, Grund, Dauer, Token). Das Panel unten zeigt nur, was hineinpasst; das Fenster zeigt den ganzen Bestand, den `/api/status` liefert.
- Drei Spalten, vier Zeilen im Grundraster der Klassik: Die Bühne läuft über drei Zeilen (`net | chats`, `net | mission`, `net | board`), darunter eine Leiste mit `ledger | trace | routes`. Die React-L4 nutzt daneben B's 3-Zonen-Atelier (Sidebar, Bühne, Rail); beide teilen Tokens, Schriften und Flächen, nicht das Raster. Ein Panel ist eine Fläche mit einer Haarlinie, keine Karte in einer Karte.
- Graph und Chat haben drei explizite Fokuslagen: **Graph** (Standard, die Bühne bekommt die Breite), **geteilt** (bisherige Proportionen) und **Chat** (Session-/Turn-Fläche wächst über zwei Zeilen, der Graph bleibt daneben sichtbar). Der Modus verschiebt nur die Fläche, nie Daten oder Funktionen. Auf schmalen Desktopbreiten werden Chat und Graph gleich hohe Nachbarn; mobil wird der Fokus zur Reihenfolge, die gewählte Fläche steht zuerst. Die Umschaltung sitzt am Graph-Kopf und mobil zusätzlich am Chat-Kopf.
- Kopfzeile: Marke, fünf Kennzahlen (Queue, Läuft, Pings, Requests/Minute mit Balken und Sparkline, Modell), Uhr, Freigaben.
- Die drei oberen Zeilen teilen die Höhe im Verhältnis 0,9 / 1,3 / 0,9, die untere Leiste steht auf 132 px. Erst unter 840 px Fensterhöhe greifen Untergrenzen (150 / 132 / 126 / 118 px) und `main` scrollt als Ganzes — dann lieber ein Scrollbalken als eine Mission, die ihre Stufen auf null Pixel quetscht.
- Unter 1240 px fallen die Legende im Schwarm-Kopf und die Modell-Kennzahl weg; die KPI-Leiste scrollt lieber horizontal, als umzubrechen. Der Composer zeigt dort die Kurzform und wird über „mehr" aufgeklappt.
- Die Mission bekommt die größte Zeile der rechten Spalte (1,3fr): sie ist der Kern des Leitstands, nicht der Nachschlag hinter dem Schwarm. Sessions und Forum stehen darüber und darunter bei 0,9fr.
- Die Mission scrollt in ihrem Rumpf: Ziel, Stufen und Zwischenberichte bleiben erreichbar, auch wenn das Panel kürzer ist als der Text.
- Dock unten: Composer links, Forum-Post rechts. Mobil zuerst die Tab-Leiste, dann der Composer.

### Mobil

- Ein Breakpoint unter 900 px (`max-width: 899px`): Kopfzeile wird zweizeilig mit scrollbarer KPI-Leiste, `main` wird eine Spalte, das Dock klebt unten. Vorgänge, Forum, Strom und Schlüssel bekommen `max-height` und scrollen intern; Mission und Sessions wachsen mit ihrem Inhalt.
- Der Schwarm bleibt lesbar: eigener Scrollbereich mit `min-width: 900px`, die Höhe folgt dem Seitenverhältnis des Desktop-viewBox (1060 : 560, also 476 px) — kein Leerband durch `meet`. Die Knoten tragen den Figurennamen (bei mehreren Instanzen einer Rolle plus ID-Kürzel); mobil wird gepannt statt auf Briefmarken geschrumpft. Die Schrift im SVG wächst mobil mit (14 px Labels), damit die Knotennamen beim Pan lesbar bleiben (die Rolle steht im Tooltip).
- Der Composer zeigt mobil nur Auftrag und Einreihen; „mehr" klappt Rollen, Session, Workspace, Kontext und die Session-Knöpfe auf.
- Zweiter Breakpoint 560 px: die Zeit- und ID-Spalte der Vorgänge fällt weg (Rolle und Status tragen die Zeile), die Mission-Steuerung bricht um, und die Vorgänge-Liste scrollt in der Panel-Höhe statt die Seite zu verlängern.
- Eingabefelder stehen mobil auf 16 px, damit iOS beim Fokus nicht hineinzoomt.

### Tokens

| Token | Wert | Rolle |
|---|---|---|
| `--void` / `--wall` / `--wood` | `#0d0805` / `#160e09` / `#231710` | Grund, Raum, Holz (B-Basis) |
| `--paper` | `#f6f0e7` | Schrift und Papier |
| `--dim` / `--faint` | `#b4a593` / `#968776` | Sekundär, Tertiär (≥ 4,5:1 auf jeder Panel-Fläche) |
| `--signal` | `#dcff4a` | ausschließlich Lebendiges |
| `--warn` / `--bad` | `#ffbe55` / `#ff6961` | Warnung, Abbruch |
| `--mint`, `--lavender`, `--peach`, `--sky`, `--sakura`, `--butter` | Identität | nie Status |

### Typografie

Drei Stimmen, eine Skala, als lokale WOFF2 in `fonts.css`: Cinzel (Display) trägt Marke, Panel-Titel, Kennzahlen und den Satz, der aus drei Metern lesbar sein muss; Plus Jakarta Sans trägt Fließtext, Labels und die Namensschilder der Bühne; JetBrains Mono trägt Daten, Kennungen und Zeiten. Fehlt eine Datei, bleiben die Fallback-Stacks (Georgia, System-Sans, System-Mono) — gleiche Größen und Abstände, andere Stimme.

| Token | Wert | Rolle |
|---|---|---|
| `--fs-micro` | 9,5 px | nur SVG: Rollenzeile, Sprechblasen-Kopf |
| `--fs-label` | 10 px | kleinste HTML-Information: Etikett, Badge, Hinweis |
| `--fs-data` | 11 px | Datenzeilen, Metadaten, Strom |
| `--fs-body` | 12,5 px | Fließtext, Eingaben |
| `--fs-lead` | 15 px | Serif-Zwischenschritt, Panel-Untertitel |
| `--fs-title` | 17 px | Panel- und Thread-Titel |
| `--fs-display` | 26 px | Kennzahlen, Aktenkopf, Freigabe |

Dazu `--lh-tight/snug/body/loose` (1 / 1,25 / 1,5 / 1,7), `--track-data/label/brand` (0,04 / 0,14 / 0,24 em) und `--num-tabular`. In HTML steht keine Information unter 10 px; `--fs-micro` bleibt der SVG-Beschriftung vorbehalten, weil dort der viewBox skaliert. Im SVG rendert die Rollenzeile der Platten je nach Panelbreite kleiner als 10 CSS-Pixel; sie ist Beschriftung, keine Information. Die einzige Ausnahme von der Skala ist die 16-px-Regel für Eingabefelder unter 900 px — sie verhindert den iOS-Zoom. Die drei `--track-*` tragen die wiederkehrenden Laufweiten; engere Bauteilwerte bleiben lokal, sonst bläht sich die Skala auf.

Spielerisch ist die Typografie an drei Stellen, nicht überall: die Sans-Kursive trägt den Untertitel „Leitstand“ und die Leerzustände, jeder Panel-Titel steht in Cinzel und verliert die alte Limonenspur — die Haarlinie des Kopfes trägt die Kante, und die Marke läuft weiter gesperrt als der Rest. Alles andere bleibt ruhig — ein Leitstand, der dauernd zwinkert, ist ein Spielzeug. Auf schmalen Viewports verschwindet die Signatur nicht: unter 900 px (899 px und schmaler) rückt die Sans-Kursive als eigene Zeile unter die Marke (11 px, `--muted`), der Rest der Kopfleiste bleibt unverändert. Ab 900 px steht die Kursive wieder in derselben Zeile wie `FACTORY` (12,5 px, Kopfhöhe 61 px) — die Grenze ist so gesetzt, dass 900 px und alles darüber den Desktop-Stand zeigen; auf 899 px trägt der zweizeilige Kopf 104,6 px.

### Nicht verhandelbar

- Keine erfundenen Daten, kein Demo-Modus, keine Attrappen: was leer ist, sagt leer.
- Keine Fremdschriften zur Laufzeit. Die Serif ist ein System-Stack (Iowan, Palatino, Georgia), die Mono ein System-Stack — der Leitstand läuft offline.
- Limone bleibt ein Kontingent: eine neue Signalfarbe verlangt, eine andere zu entfernen.

## Dokumentierte UI-Fehler und ihr Ist-Stand (2026-12-07)

Diese Liste ist die Abnahme der Fehler aus dem UI-Polish-Auftrag
(`todo.md`, „UI-Polish 07.12.2026“) gegen den Code auf `main`
(`cb4deaa`). Sie behauptet nichts, was nicht an einer Datei oder an einem
grünen Lauf hängt. Wo die Prüfung nur den Code liest und keinen Browser
hat, steht das dabei.

| Fehler | Ursache | Ist-Stand im Code | Beleg | Behoben |
|---|---|---|---|---|
| `hidden` war wirkungslos, die Werkbank hing als 3-px-Streifen im Raster | `.panel { display: flex }` schlägt das HTML-Attribut ohne `!important` | Das Attribut gewinnt jetzt global: `[hidden] { display: none !important; }`; `.panel` bleibt unverändert `display: flex` | `factory/ui/theme.css:4`, `.panel` in `theme.css:374` | ja |
| Werkbank blieb leer (stiller `ReferenceError`) | `mountPanel` rief `get()` als freien Bezeichner; die async-Rejection verschluckte den Fehler | Ein Name für „aktuelles Profil, notfalls berechnet“: `currentProfile()`; alle Mal-Pfade (`render`, `startProbe`) nutzen ihn, `get()` bleibt nur öffentliche Methode | `factory/ui/performance.js:96–102` (`currentProfile` Zeile 99), Aufruf `app.js:459` | ja |
| FPS-Zeile blinkte im Sekundentakt | Jeder Tick malte `null` und überschrieb den letzten Messwert | `lastFps` bleibt stehen, bis eine neue gültige Probe ihn ersetzt; `startProbe(true)` setzt ihn nur beim Öffnen zurück | `factory/ui/performance.js:172–200` (`lastFps` Zeile 172, `render` 179) | ja |
| FPS-Probe crashte, wenn `requestAnimationFrame` während der Messung wegfiel | Kein Guard vor dem Frame-Aufruf | `sampleFps()` prüft `typeof requestAnimationFrame !== 'function'` und liefert `null` statt zu werfen; ein `probeToken` entwertet veraltete Proben | `factory/ui/performance.js:47`, `:63`, `probeToken` `:176`/`:186`/`:193` | ja |
| Team-Detail blieb beim Wiederöffnen leer | `paintTeam` schreibt nur bei geänderter Signatur; das zugeklappte Detail behielt altes DOM | Ein Eigentümer für das Detail: `renderTeamDetail(view)`, `teamViewCache`; der Toggle zeichnet beim Aufklappen aus dem Cache neu | `factory/ui/app.js:411–442` (`renderTeamDetail` 411, Cache 421, Neuzeichnen 442) | ja |
| Werkbank bei 375 px schief (4 px links, 24 px rechts) | Breite aus `100vw` zählt die Scrollbar mit | Beide Kanten verankert (`left` + `right` + `max-width`), `width: auto` — symmetrisch in jedem Viewport | `factory/ui/theme.css:1357–1365` (`.perf` 1357, Kanten 1362/1363) | ja |
| L4 nicht als Standard erreichbar | Router lieferte überall den klassischen Leitstand | `/` und `/index.html` liefern `l4.html`, `/klassik` den alten Leitstand | `factory/server.mjs:82`, `:256–260` | ja |

**Grenze dieser Abnahme:** Hier läuft kein Chromium; die Zeilen belegen Code
und Suiten, keine Sichtprüfung. Grün gelaufen sind in dieser Runde
`node factory/test/l4-selectors.mjs` (Exit 0) und `node factory/test/ui-ids.mjs`
(Exit 0, inkl. `ui_ids.classic_main_and_select` gegen die Doppel-ID aus dem
Klassik-Doppel-ID-Fix). Eine erneute Sichtprüfung bei 375 px und 900 px bleibt
offen und wird erst als „sichtgeprüft“ geführt, wenn sie in einem Browser
lief.

## Nachtrag 2026-12-08: ein Eingang, ehrliche Suche, sichtbare Grenzen

Diese Runde räumt fünf Stellen auf, an denen die Oberfläche mehr versprach, als
sie tat. Der gebaute Stand:

- **Ein primärer Auftragseingang.** Dock und Büro rufen denselben
  `sendOrchestratorChat`; `POST /api/intake/preview` liefert die Lane, und der
  Knopf heißt danach „Frage senden“, „Job senden“ oder „Mission starten“.
  Läuft in der gewählten Session ein Orchestrator, heißt er „Nachricht senden“;
  dann geht die Nachricht an diesen Lauf. Die Lane-Vorschau entscheidet nur,
  was ohne aktiven Manager passieren würde. Eine automatisch angelegte Session
  übernimmt Projektlabel und Workspace aus der Eingabe.
  Eine zweite Mission ist kein Nebeneffekt: der eigene Knopf „Neue Mission“
  steht sichtbar unter der Eingabe und fragt nach, wenn bereits ein Lauf aktiv
  ist.
- **Forum-Suche über alle Antworten.** Der Index entsteht einmal pro
  Board-Änderung aus Titel, Autor, Rollen und *jedem* Kommentar; die Suche
  verlangt alle eingegebenen Wörter. Die Kopfzeile zählt die Treffer. Die alte
  Grenze von drei Kommentaren ist weg.
- **Scrollen folgt dem Leser.** Der Chat zieht nur nach, wenn der Feed ohnehin
  höchstens 96 px vom Ende entfernt ist. Wer weiter oben liest, bleibt dort und
  bekommt „↓ n neue Nachrichten“; ein Klick springt ans Ende. Ein Statuswechsel
  des Orchestrators löst kein Scrollen mehr aus.
- **Sidebar legt ihre Grenzen offen.** Projekte, Sessions und Archiv zeigen
  weiterhin eine kurze Liste, aber mit „Alle anzeigen · n“ und einem sichtbaren
  Zähler im Abschnittskopf. Keine Liste tut mehr so, als wäre sie vollständig.
- **Funktionsname zuerst.** „Leitstand“ statt „Gildenhalle“, „Requests/Min“
  statt „Schmiede-Atem“, „Modelle“ statt „Rüstkammer“, „Verlauf“ statt
  „Veteranen“, „Projekte / Sessions / Archiv“ statt „Werkstatt / Kapitel /
  Chronik“. Die Erzählung bleibt als Titel, Tooltip und zweite Zeile erhalten;
  sie trägt die Orientierung nicht mehr allein.
- **Session-ID bestimmt den Chat.** Joblisten, Delegationen, Berichte,
  Nutzernachrichten und XP-/Skill-Ereignisse werden auf die gewählte Session
  gefiltert. Ein Ereignis bleibt sichtbar, wenn seine Job-ID im geladenen
  Fenster liegt oder seine Session-ID zur gewählten Session gehört; nur
  Ereignisse ohne beides fallen weg. „Gesamtansicht“ ist ein eigener, nur
  lesender Umschalter; sie lädt dafür einen globalen Status-Snapshot und
  ersetzt den Session-Status nicht. Solange der erste Snapshot läuft, zeigt sie
  einen Ladezustand statt eines leeren Direktkanals. Der Chat zeigt außerdem,
  wenn er nur einen Ausschnitt der geladenen Läufe darstellt. Ohne Session
  laufen Fragen direkt; ein Auftrag legt eine Session an, die der Chat übernimmt.

**Grenze:** Geprüft sind `npm run build:ui`, `node factory/test/ui-ids.mjs`,
`node factory/test/l4-selectors.mjs`, `npm run test:docs` und die reinen
Ableitungen in `factory/web/panel-logic.js` sowie `node factory/test/panel-logic.mjs`
(25 Prüfungen). Eine Sichtprüfung im Browser hat in
dieser Runde nicht stattgefunden; Aussagen über Abstände und Umbruch sind damit
nicht belegt.
