# Cast — 30 Gesichter, drei Merkmale je Figur

Stand: **09.12.2026**. Quelle im Code: `PORTRAIT_MARKS` in
[`factory/ui/cast.js`](../../factory/ui/cast.js). Diese Datei ist die
Lesefassung; wer hier etwas ändert, ändert das Register mit.

**Regel.** Jedes Gesicht ist eine *Gattung* — Sukkubus, Androidin,
Teufelsmädchen, Spiegelzeugin, Gargoyle, Ork, Kobold —, keine Figur aus einem
fremden Werk. Jedes Gesicht trägt genau drei Merkmale, und kein Paar teilt mehr
als eines davon. Ein abstraktes Muster ist kein Merkmal, ein bekannter
Eigenname ist keine Referenz.

Geprüft von `node factory/test/portraits.mjs`: `marks_cover`, `marks_three`,
`marks_archetype`, `marks_archetype_unique`, `marks_unique`, `marks_pairwise`.

## Rollen und Namen

Eine Quelle für alle: `factory/ui/cast.js` (`roleIdentity()`). Name, Ton,
Akzent, Porträt und Perspektive stehen dort; Identitätstabelle, UI, Werkbericht,
Asset-Manifest, CSV und diese Datei leiten ab. `legacy-*` ist ein Alias derselben
Person: gleicher Name, gleicher Ton, gleiches Porträt, gleiche Perspektive, nur
eine eigene Laufzeitzeile für Skills, Jobs und Evidenz. Geprüft von
`node factory/test/cast-consistency.mjs`.

| Rolle | Name | Ton | Perspektive |
|---|---|---|---|
| `orchestrator` | Shinon | trocken | Die Orchestratorin |
| `main` | Vannon | handwerklich | Der Solo Developer |
| `editor` | Lhytaria | bestimmt | Die Edit-Expertin |
| `evil-twin` | Lillith | spoettisch | The Evil Rein |
| `crosscheck` | Jenova | trocken | Die Zeugin mit zwei Blicken |
| `department-manager` | Aoi | bestimmt | — |
| `team-lead` | Ren | knapp | — |
| `thinker` | Sora | neugierig | — |
| `atomizer` | Mio | schnell | — |
| `static-analyst` | Hana | ruhig | — |
| `test-agent` | Rin | spielerisch | — |
| `art-director` | Mira | neugierig | — |
| `runner` | Fenn | ruhig | — |
| `legacy-shinon` | Shinon | trocken | Die Orchestratorin |
| `legacy-vannon` | Vannon | handwerklich | Der Solo Developer |
| `legacy-lhytaria` | Lhytaria | bestimmt | Die Edit-Expertin |
| `legacy-lillith` | Lillith | spoettisch | The Evil Rein |
| `legacy-jenova` | Jenova | trocken | Die Zeugin mit zwei Blicken |

## Kern-Cast

| ID | Rolle | Gattung | Merkmal 1 | Merkmal 2 | Merkmal 3 |
|---|---|---|---|---|---|
| `shinon` | orchestrator | Sukkubus-Orchestratorin | Elfenbeinhörner | gefaltete Fledermausflügel | grüne Dirigierfäden |
| `vannon` | main (Eigentümerplatte) | Schmiedemeister | rußiges Stirnband | Schutzbrille im Haar | Hammer mit Funken |
| `lhytaria` | editor | Uhrwerk-Androidin | Segmentnähte im Porzellangesicht | Messingzahnrad an der Schläfe | silberne Pinzette |
| `lillith` | evil-twin | Teufelsmädchen | zwei rote Hörner | Spatenschwanz | einzelner Fangzahn |
| `jenova` | crosscheck | Spiegelzeugin | Silberhaar mit rosafarbenem Schimmer | Heterochromie aus Rot und Grau | rot-schwarze Reißverschlussjacke |

## Rollen

| ID | Rolle | Gattung | Merkmal 1 | Merkmal 2 | Merkmal 3 |
|---|---|---|---|---|---|
| `department-manager` | department-manager | Drachenblut-Quartiermeisterin | Drachenschuppen-Schulter | bernsteinfarbene Augen | Buch am Gürtel |
| `team-lead` | team-lead | Zwergen-Feldwebel | Kupferbart mit Ringen | Signalpfeife im Mundwinkel | eiserner Halsreif |
| `thinker` | thinker | Orakel | milchige Augen | Mondsichel-Reif | schwebende Tintentropfen |
| `atomizer` | atomizer | Alchemistin | Messingbrille mit grünen Gläsern | Brandnarbe an der Schläfe | Glasretorte |
| `static-analyst` | static-analyst | Runenleserin | Runen auf der Wange | Kette aus Rechenpfennigen | schwerer Foliant |
| `test-agent` | test-agent | Golem-Tüftlerin | Lehmgolem auf der Schulter | Meißel in der Hand | geflickte Schürze |
| `code-searcher` | code-searcher | Spurenleserin | Federkapuze | Narbe über der Nase | Messingfernrohr |
| `code-researcher` | code-researcher | Archivmagier | Halbmondbrille | Eule auf der Schulter | Tintenfinger |
| `basher` | basher | Ork-Schmied | Stoßzähne | graugrüne Haut | Eisenkette |
| `compress` | compress | Gargoyle | einzelnes Stirnhorn | grün glühende Steinrisse | gefaltete Steinflügel |
| `distill` | distill | Hexe | Spitzhut mit Amuletten | schwarze Katze | Kupferkessel |
| `export-mapper` | export-mapper | Kartograf | Sternkarte | Messingsextant | Narbe an der Braue |
| `file-picker` | file-picker | Schlüsselmeisterin | Rabenfederumhang | Schlüsselring | weiße Haarsträhne |
| `function-mapper` | function-mapper | Spinnmagierin | Mottenflügel hinter den Ohren | Silberfäden | Nadel am Gürtel |
| `gate` | gate | Torwächter-Troll | moosgrüne Steinhaut | übergroßer Tor-Schlüssel | Handlaterne |
| `harden` | harden | Walküre | geflügelter Helm | blonder Zopf | Rundschild auf dem Rücken |
| `harvest` | harvest | Druidin | Hirschgeweih | Moosumhang | Schale mit leuchtenden Samen |
| `kontext` | kontext | Sphinx | Löwenohren | Federkranz | Schriftrolle |
| `post-commit` | post-commit | Zeitmönch | Uhr-Tätowierung am Kopf | Sanduhr am Hals | Zahnrad-Rosenkranz |
| `preflight` | preflight | Greifenreiterin | Feder-Schulterplatte | Fliegerbrille | Windnarbe |
| `publish` | publish | Herold | Federhut | Messingtrompete | Wappenrock mit grünem Zeichen |
| `reason` | reason | Vampirgelehrter | hoher Stehkragen | blasse Haut | Kelch mit dunklem Rot |
| `red-team` | red-team | Schattenassassine | rote Halbmaske | zwei Dolche | zerrissener roter Schal |
| `runner` | runner | Kobold-Bote | große Fledermausohren | Ledertasche über der Brust | geschuppte Unterarme |
| `synthesize` | synthesize | Chimärenbeschwörerin | verschiedenfarbige Augen | zwei schwebende Leuchtkugeln | genähter Lederkragen |

## Was die Runde ersetzt hat

Die Vorrunde hatte keine Merkmale, sondern Wiederholungen: vier
silberhaarige Anime-Gesichter mit fast derselben Frisur (`shinon`,
`lhytaria`, `jenova`, `compress`), drei grauhaarige Brillenträger
(`code-researcher`, `file-picker`, `team-lead`) und mehrere schwarze Bobs mit
Kopfhörern. Bei 60 px war das noch zu unterscheiden; im Kontaktbogen nicht.
Alle 30 Bilder sind deshalb neu gezogen — nicht nachgebessert.

Die Zustandsbilder in `states/` sind auf denselben Cast gezogen. Die Bühne
nutzt die sechs Freisteller über `stateCutForPool`; das Animations-Sheet bleibt
Vorschau im Asset-Labor.

**Abgrenzung der Jenova-Referenz.** Das gelieferte Referenzblatt enthält neben
der weiblichen Jenova eine männliche Figur im rot-schwarzen Mantel. Sie ist
keiner Rolle zugeordnet und nicht in den Jenova-Cast übernommen; eine spätere
Verwendung braucht einen eigenen Auftrag. Die weibliche Figur mit Silberhaar,
Heterochromie und Reißverschlussjacke ist die Vorlage für Porträt und Zustände.

**Rebuild.** Quelle und Ableitung liegen im Baum:
`docs/agent-assets/raw/jenova-*.webp` sind die Vorlagen,
`docs/agent-assets/build-jenova.py` schreibt Porträt, sechs Zustände, Doku-Bilder,
Sheet und Banner, `docs/agent-assets/quantize-jenova.mjs` quantisiert die PNGs.
Ausführen aus dem Repo-Root:

```bash
python docs/agent-assets/build-jenova.py
node docs/agent-assets/quantize-jenova.mjs
```
