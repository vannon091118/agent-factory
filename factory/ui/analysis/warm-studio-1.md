# Zielbild: Warm Studio, Fassung `_1`

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

## Diff-Umfang

- `wc -c -l`: beide **89174 Bytes / 2433 Zeilen**.
- `cmp a b` → Exit **0**, keine Abweichung; `diff -u` liefert **0 Zeilen**.
- Unterschied ist ausschließlich der Dateizeitstempel (04:06 vs. 04:07).
- Ergebnis: `factory_warm_studio_living_agent_workspace_1.html` ist eine **byte-identische Kopie** der Schwesterdatei. Keine Bugfixes, keine zusätzlichen Tokens, Komponenten oder Interaktionen in `_1`.

## Bewertung

Keine der beiden Fassungen ist „weiterentwickelt". Wer `_1` als die neuere liest, liest einen Kopiervorgang als Versionsgeschichte. Für die Analyse reicht **eine** Datei; die zweite kann aus dem Vergleichsscope fallen, ohne dass etwas verloren geht.

## Was die gemeinsame Fassung auszeichnet (verifiziert, übernehmbar)

1. **Token-Satz mit eigenen Studio-Namen** (`--studio-void/-wall/-wood/-panel/-card/-card-hover`, `--paper/-muted/-dim`, `--signal`, `--warn`, `--bad`, fünf Pastelle). Das ist die Palette, die das Haupt-UI bereits trägt — hier ist sie sauber benannt statt verstreut.
2. **Trennung Canvas/DOM**: `#swarm-canvas` zeichnet Kanten und Pakete, `#character-layer` hält die Porträts als DOM. Linien bleiben billig, Gesichter bleiben klickbar (Hover, Tooltip, Ziehen).
3. **Ziehen mit Klick-Unterscheidung**: `mousedown`/`touchstart` starten den Drag, `mousemove` verschiebt, `mouseup` beendet; nur ohne Bewegung öffnet sich das Dossier (`moved`-Flag, Zeilen 1475–1486). Genau der Unterschied zwischen „ich wollte sehen" und „ich wollte sortieren".
4. **Figuren statt Avatare**: `renderPortraitSVG(identity, expr, blinking)` erzeugt Gesicht, Frisur und Ausdruck aus der Rolle; `zzz-tag`, `receipt-dot`, `ping-chip` hängen Status an die Figur, nicht in eine Tabelle.
5. **Dossier-Muster**: `openAgentDossier`, `openJobDossier`, `openThreadDossier` — dieselbe Fläche für drei Objekte, jeweils mit Kopf, Kennzahlen und Verlauf. Ein Ort zum Nachlesen statt drei Dialoge.

## Konsequenz für den Bau

- `_1` nicht als „neuere Version" behandeln, sondern ignorieren.
- Die fünf Punkte oben sind Kandidaten für die modulare Haupt-UI; Bild-Assets (9 Chibi-Crops) sind bereits vorhanden und ersetzen `renderPortraitSVG` sinnvoll, ohne die Node-Semantik zu ändern.
