# Agenten-Assets — Paket und Vorschau

Stand: **09.12.2026**. Fünf Kernfiguren und 25 Rollenporträts (Pool: 30) im
Fantasy-Register, **drei Merkmale je Gesicht**, sechs Zustände je Kernfigur,
zwei echte Animations-Sheets.

> **Verdrahtet sind Porträts und Zustände.** `factory/ui/cast.js` hält Pool und
> Zuweisung; Bühne, Forum, Akte, Teamleisten und Gilde lesen `portraitSrc` und
> `assignPortraits`. Die Bühne liest die sechs Freisteller über
> `stateCutForPool`; die Sheets bleiben Vorschau im Asset-Labor.
>
> Die fünf Figuren sind die Kernrollen aus `factory/ui/cast.js` — dieselbe
> Quelle für Name, Ton, Akzent, Porträt und Perspektive. `legacy-*` ist ein
> Laufzeit-Alias derselben Person, kein zweiter Name im Chat. Der getrackte
> Seed `factory/identities.csv` hat 17 Zeilen und wird aus der Quelle erzeugt
> (`npm run cast:csv`).
>
> **Die Zustandsbilder sind im neuen Cast gezogen.** `states/` zeigt dieselben
> Gesichter wie der Pool; Idle ist die ruhige Fassung, die anderen fünf Zustände
> sind eigene Fassungen derselben Figur. Das Animations-Sheet ist daraus neu
> gebaut. Die Bühnen-Assets (Räume, Freisteller, Requisiten) liegen daneben
> in `factory/ui/` und sind im Labor verdrahtet.

## Was hier liegt

```
docs/agent-assets/
  lab.html              Vorschau: Zustände, Bühne, Sheets, CSS-Plan
  lab.css               eigenes Blatt, wird nie vom Leitstand geladen
  lab.js                liest nur Manifest und PNGs; kein Daemon, kein SVG
  manifest.js           eine Wahrheit für Pfade, Rechtecke, Zustände, Trigger
  build.mjs             Import der Rohbilder, Animations-Sheets
  states/               30 Zustandsbilder, 384 px, PNG (Quelle der Wahrheit)
  sheets/               5 Animations-Sheets (660×332)
```

Die Zustandsbilder sind die Quelle. Das Animations-Sheet ist daraus abgeleitet und
lässt sich jederzeit neu bauen. Eine Zustandstafel gab es zwischendurch als
Raster derselben sechs Dateien — sie hat niemand geladen und ist entfallen;
`lab.js` zeigt die Zustände einzeln.

Die **Produktionsporträts** liegen neben dem UI als `factory/ui/agent-<id>.png`
(384 px, 30 Stück); `factory/ui/cast.js` ist die einzige Zuordnung. Alle 30 sind
eigene Generierungen dieser Runde, keine Kopien aus `states/`. Gattung und drei
Merkmale je Gesicht stehen in [`CAST.md`](CAST.md). Wie die Bilder zugewiesen
werden, steht unter [Rollen-Pool](#rollen-pool).

## Zustände

Die sechs Zustände sind die sechs Health-States der Runtime
(`factory/ui/swarm-health.js`), keine zweite Erfindung. Label und Farbe kommen
von dort, das Bild heißt nur anders.

| Bild | Health-State | Label | Farbe | Bedeutung |
|---|---|---|---|---|
| `idle` | `idle` | ruht | `#a19280` | bereit im Atelier |
| `active` | `running` | schmiedet | `#d7ff3f` | arbeitet an einem Auftrag |
| `review` | `verifying` | wägt ab | `#78c8ff` | prüft Ergebnis oder Ping |
| `waiting` | `waiting` | harrt | `#ffb84d` | wartet auf Queue, Kindjob oder Abruf |
| `failed` | `failed` | gescheitert | `#ff6259` | fehlgeschlagen oder blockiert |
| `done` | `healthy` | gestärkt | `#6ef7c8` | sauber abgeschlossen |

Identitätsfarbe und Zustandsfarbe bleiben getrennt: Der Ring gehört der Figur,
Punkt und Statuswort gehören dem Zustand.

## Animationen

**Sheets** sind echte Frames, deterministisch aus dem Zustandsbild geschnitten
(Zoomfenster, keine zweite Generierung):

| Animation | Quelle | Frames | Frames/s | Loop | Auslöser |
|---|---|---|---|---|---|
| Atemzug | `idle` | 4 | 2,4 | ja | Zustand ruht |
| Arbeitspuls | `active` | 4 | 4,0 | ja | Zustand schmiedet |

**CSS-Pläne** brauchen keine Sprites — eine stabile Karte und billige
Transformationen reichen:

| Animation | Quelle | Dauer | Loop | Auslöser |
|---|---|---|---|---|
| Warten | `waiting` | 6400 ms | ja | Zustand harrt |
| Abwägen | `review` | 3200 ms | ja | Zustand wägt ab |
| Bruch | `failed` | 420 ms | einmalig | Übergang in gescheitert |
| Abschluss | `done` | 900 ms | einmalig | Übergang in gestärkt |
| Auftritt | `idle` | 320 ms | einmalig | Knoten erscheint |

Ein Frame ist ein Fenster von 640 px auf das Zustandsbild, auf 160 px
herunterskaliert. Die Fenster liegen im Manifest (`AGENT_ANIMATIONS`), nicht im
Skript. Ändert jemand die Bewegung, ändert er das Manifest und baut neu.

## Herkunft

Rohbilder: Freebuff-Bild-API, quadratisch, 1024 px, je Zustand ein Aufruf mit dem
Charakterbanner als Referenz (`docs/banners/characters/<figur>.webp`). Prompt-
Formel: `Anime character portrait, square bust shot, centered` + Charakter-
beschreibung aus dem Banner + `State: <zustand>` + Licht/Farbe + Negativliste
(`no text, no logos, no watermark, no UI panels, no frame, no border`).

Für Neuziehungen gilt: das eigene Idle-Bild ist der Identitätsanker, der Banner
nur der Stilanker. Lhytaria und Lillith sind im ersten Lauf genau daran
gescheitert (Drift, zu freizügig, rote „Wunde") und wurden mit ihrem eigenen
Idle-Bild neu gezogen.

Die Rohbilder sind nicht getrackt. Wer das Paket neu erzeugen will, braucht sie
in einem Verzeichnis und ruft:

```bash
npm install --no-save sharp
node docs/agent-assets/build.mjs --import /tmp/agentgen   # Rohbilder -> states/
node docs/agent-assets/build.mjs --sheets                 # states/ -> sheets/
```

`sharp` ist Werkzeug, keine Laufzeitabhängigkeit. Kein Zufall: gleiche Rohbilder,
gleiche Dateien.

### Was der Generator nicht konnte

Ein Aufruf für ein „4-Frame-Sprite-Strip" lieferte **zwei Figuren nebeneinander**
statt vier Frames. Die fünf Strips wurden verworfen, nicht umgedeutet. Die
Animations-Sheets entstehen deshalb aus den Zustandsbildern; sie sind
pixelgenau und loopbar, aber sie enthalten keinen Blinzel- oder Lippenframe.
Wer echte Charakteranimation braucht, braucht einen anderen Weg als ein
Text-zu-Bild-Aufruf.

## Vorschau starten

```bash
python3 -m http.server 3002 --bind 0.0.0.0
```

Aus der **Repo-Wurzel** starten, danach
`http://localhost:3002/docs/agent-assets/lab.html` öffnen. So findet das Blatt
auch die Leitstand-Schriften unter `factory/ui/*.woff2`; ohne sie greift der
Fallback und die Abnahme wäre typografisch wertlos. Die Seite lädt
`manifest.js` und die PNGs per relativem Pfad; sie braucht keinen Daemon und
keine Datenbank.

## Bühne: Raum, Freisteller, Requisiten

Die Bühne ist keine Kachelwand mehr. Sie besteht aus drei Ebenen, die getrennt
geliefert und getrennt bewegt werden:

| Ebene | Dateien | Maße | Rolle |
|---|---|---|---|
| Raum | `room-<situation>.png`, 6 Stück | 1280 × 720, opak | dasselbe Büro in sechs Lichtern |
| Figuren | `agent-<id>-cut.png` (30), `state-<id>-<state>-cut.png` (30) | 384 × 384, Alpha | Freisteller, ein Ausschnitt je Figur über alle Zustände |
| Requisiten | `prop-<name>.png`, 6 Stück | max. 512 px, Alpha | Lampe, Becher, Papiere, Werkzeugkasten, Farn, Hängelampe |

**Sechs Situationen, ein Raum.** Morgen, Mittag, Dämmerung, Nacht, Sturm und
Nachtschicht sind aus **einem** Grundbild abgeleitet (Bild-zu-Bild, gleiche
Kamera, gleiche Möbel). Deshalb sitzt die Geometrie und der Übergang kann eine
gefederte Maske sein: die neue Situation läuft in 1150 ms als weicher Keil von
rechts über den Raum, dazu 4 % Zoom. Kein Vollflächen-Fade, keine harte Kante.
Der Cast bekommt pro Situation einen Farbfilter (Nacht 0,72 Helligkeit,
Sturm entsättigt), damit gemalte Figuren nicht auf gemaltem Licht kleben.

**In der laufenden Bühne.** `studio.js` legt eine eigene `.studio-room`-Ebene
unter die SVG; Knoten und Kanten liegen darüber, der Raum darunter. Die
Situation kommt aus der lokalen Uhr (Morgen 5–10, Mittag 10–16, Dämmerung
16–20, Nacht 20–5, sonst Nachtschicht) und kippt auf **Sturm**, sobald ein Job
mit `exit !== 0` in den letzten 90 Sekunden endet — dieselbe Uhr und derselbe
Lauf ergeben dieselbe Bühne. Der Wechsel ist dieselbe gefederte Maske wie im
Labor (1150 ms, 4 % Zoom). Fehlt `room-<situation>.png` oder liefert der Server
eine Antwort ohne Bildmaße, bleibt `#graph .studio-fallback` sichtbar: die drei
Wäschen, Fenster, Lampe, Boden und Katze. Ein Fehlschlag sperrt den Raum nicht
für die Sitzung; nach 60 s versucht es die Bühne erneut. Gemessen in der
laufenden Runtime: 1280 × 720 nativ, `data-room` gesetzt, Rückfall-Ebene auf
`opacity: 0`; mit blockierten Raum-PNGs `data-room="fallback"`, Rückfall auf
`opacity: 1`, 3 Wäschen und 28 Staubpunkte. Screenshots:
`artifacts/ui-review/31-prod-room.png`, `32-prod-room-stage.png`,
`33-prod-room-fallback.png`.

**Ein Ausschnitt pro Figur.** Alle sechs Zustände liegen auf derselben 384er-
Bühne und sind unten bündig. Porträt und Zustände eines Satzes teilen einen
Maßstab (das kleinste, das alle fasst) und eine Kopfachse: die Kopfdrittelmitte
liegt auf derselben x-Position, damit der Kopf beim Zustandswechsel nicht
seitlich springt. Die Breite des Kopfdrittels bleibt Motivsache der Vorlage und
darf um wenige Prozent abweichen. Jeder
Zustand ist eine eigene Fassung; Idle ist **nicht** das Produktionsporträt,
sondern die ruhige Variante aus dem Referenzblatt. Bei Jenova fällt der
Unterschied am deutlichsten aus: das Porträt zeigt die offene Heterochromie,
der Idle-Cut die geschlossene Fassung.

**Zwei Jacken, eine Figur.** Das gelieferte Blatt zeigt dieselbe Figur in einer
roten und einer schwarzen Jacke. Porträt, Idle und Done tragen rot, Active,
Review, Waiting und Failed tragen schwarz. Die drei Merkmale beschreiben das
Gesicht, nicht das Kleidungsstück; wer die Jacke als Merkmal liest, liest
falsch.

**Requisiten sind eigene Ebenen.** Nichts, was sich bewegen soll, ist in den
Hintergrund eingebacken: die Hängelampe schwingt, der Farn wiegt sich, Papiere
und Becher atmen. `prefers-reduced-motion` und der Bewegungs-Schalter im Labor
stellen alles ab.

Gebaut wird mit zwei Schritten, weil `rembg` Python ist und `sharp` Node:

```bash
python3 docs/agent-assets/cutout.py --jobs /tmp/cut-jobs.json --boxes /tmp/cut-boxes.json
node docs/agent-assets/scene-build.mjs --cast /tmp/agentgen3 --states /tmp/emo \
     --rooms /tmp/room --props /tmp/props
```

`scene-build.mjs` ruft den Python-Schritt für alle Bilder auf, schneidet dann
mit `sharp` auf Maß, baut die Zustandsbilder in `states/` neu und schreibt die
Freisteller nach `factory/ui/`. Gleiches Rohmaterial, gleiche Dateien. Für den
allgemeinen Cast bleiben die Rohbilder ungetrackt; die vier Jenova-Referenzen
liegen bewusst unter `docs/agent-assets/raw/`, damit der Rebuild reproduzierbar
ist. `npm run test:scene` prüft Alpha, Maße, Budget, dass das Labor die Dateien
referenziert **und** dass `studio.js` die Raumebene, alle sechs Situationen und
den Fehlerpfad verdrahtet hat.

Beide Jenova-Schritte brauchen ihre Werkzeuge: `build-jenova.py` Pillow und
NumPy, `quantize-jenova.mjs` `sharp`. `sharp` steht in den `devDependencies`;
fehlt es, bricht der Schritt ab, statt unquantisierte Bilder zu lassen.

## Rollen-Pool

30 Porträts, 384 px, `factory/ui/agent-<id>.png`: fünf Kernfiguren und 25 eigene
Rollengesichter. Der Cast ist ein **Fantasy-Register** — Sukkubus-Orchestratorin,
Schmiedemeister, Uhrwerk-Androidin, Teufelsmädchen, Spiegelzeugin, Gargoyle, Ork,
Kobold —, keine Figur aus einem fremden Werk. Jede Figur hat eine eigene
Silhouette und **genau drei Merkmale**; kein Paar teilt mehr als eines davon.
Die Welt bleibt dieselbe: warmes Werkstattlicht, gedämpfte Olive- und
Bernsteintöne, ein Signal-Grün. Jenova ist keine Ausnahme — ihr Hintergrund
kommt aus demselben Verlauf in `docs/agent-assets/build-jenova.py` (Ocker,
warme Lampe oben links, Vignette), damit sie auf Akte, Board und Gildenliste
neben den anderen steht und nicht davor.

Die Merkmale stehen als Daten in `PORTRAIT_MARKS` (`factory/ui/cast.js`) und als
Lesefassung in [`CAST.md`](CAST.md). Wer ein Bild neu zieht, ändert die Merkmale
mit — `test:portraits` prüft drei Merkmale, eindeutige Gattungen und die
Paarüberschneidung. Ein stillschweigend getauschtes PNG fällt durch, sobald die
Merkmale nicht mehr zum Bild passen.

Generiert mit derselben Formel wie die Kernfiguren, ohne Charakterbanner als
Referenz; Rollenbeschreibung und Werkzeuge aus `factory/jobs/*.json` liefern
Gattung und Utensil. Fantasy-Referenzen sind erlaubt, bekannte Figuren nicht:
"Sukkubus" ist eine Gattung, "diese eine Figur aus jenem Werk" ist ein Zitat und
bleibt draußen.

Zuweisung: `assignPortraits(ids)` in `cast.js` — sortierte IDs, Hash-Start,
lineares Probing. **12 Agenten pro Room** und **30 Gilden-Identitäten** sind ohne
Doppelung abgedeckt; darüber wiederholt sich zwangsläufig ein Gesicht. Zwei
Instanzen derselben Rolle bekommen zwei verschiedene Gesichter; Namen und Ringe
bleiben rollenfest. `node factory/test/portraits.mjs` prüft Pool, Dateien und
Eindeutigkeit.

## Entscheidung

Der Betreiber hat am 08.12.2026 **B+** gewählt: die fünf Perspektiven ersetzen die
neun Platzhalter, und jede aktive Rolle bekommt ein eigenes Gesicht aus einem
Pool von 30. Verdrahtet sind die Porträts (`cast.js`, `graph-scene.js`,
`GuildPanel.jsx`, `TeamGrowth.jsx`); die Zustandsbilder und Sheets folgen, wenn
die Bühne Zustand und Porträt gemeinsam liest.

## Grenzen

- 384 px sind für Bühnenknoten (60 px) und Dossier (46 px) ausreichend, für
  einen Vollbild-Hero nicht.
- Die Bilder enthalten gelegentlich Schriftartefakte im Hintergrund (Schilder,
  Papier). Bei Knotengröße unsichtbar, in der Großansicht sichtbar.
- Die zwei Sheet-Loops sind Atmung und Arbeitspuls. Mehr Bewegung braucht
  entweder mehr Rohbilder oder eine 2.5D-Ebene, nicht mehr CSS.
- Die fünf Perspektiven sind keine Runtime-IDs. Sie haben keine Capabilities,
  keine Jobs, keine Rechte — ihre Gesichter tragen die Rollen, die Rechte bleiben
  rollengebunden.

## Entfernte SVG-Objekte

Mit diesem Auftrag aus der Oberfläche entfernt:

- Rollensiegel an Bühnenknoten und Eigentümerplatte (`role-badge-icon`,
  19 px Kreis mit 5 px Glyphe) — `factory/ui/graph-scene.js`,
  `factory/ui/characters.js`, `theme-base.css`, `theme.css`.
- Gilden-Linienikonen in Teamliste, Modell-Pool und Level-Popup
  (`factory/web/GuildIcon.jsx` und seine Aufrufer).

Die Icon-Namen bleiben als Daten im Server (`factory/shared/guild-icons.mjs`);
sie sind Teil des Gilden-Vertrags, gezeichnet wird nichts mehr. Das Monogramm
im Rollen-Level-Popup bleibt: Es ist Text, kein Vektorobjekt.
