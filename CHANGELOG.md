# CHANGELOG

Abgeschlossene Arbeit, neueste Version oben. Erledigte Punkte aus `todo.md`
wandern im selben Turn hierher; offene Arbeit bleibt dort. Jede Version ist ein
Anker für das, was tatsächlich im Baum liegt — kein Commit-Zähler.

## Regeln

- **Cut bei 300 Zeilen.** Was hinten herausfällt, zieht unverändert nach
  [`docs/changelog/ARCHIV.md`](docs/changelog/ARCHIV.md). Das Archiv ist
  persistent und wird nie gekürzt.
- **Parallelität:** Kollidieren zwei Arbeiten auf derselben Version, behält die
  erste `x.y.zz`, die nächste bekommt `x.y.zzb`, dann `x.y.zzc`. Der Suffix ist
  Teil der Version und wird hier genannt. Niemand renumeriert im Nachhinein.
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.

<!-- testnumbers:start -->
**Letzter Teststand (2026-12-07):** 1.538 PASS · 3 FAIL · 23 nicht gelaufen · native_expected 1.564 · Rotation 9/9. Quelle: `docs/audits/testkette/metrics.json`.
<!-- testnumbers:end -->

## 0.0.12 — 2026-12-09 — Werk- und Zwischenberichte; fünf Rollenprofile

**Der Anlass**

Ein Job endete mit Status und Ergebnis, aber ohne lesbaren Abschluss im Büro.
Die vorhandene Oberfläche zeigte Daten, keine Haltung: derselbe Bericht für
jeden Agenten, ein manueller Ton-Regler und Fließtext, der zu technisch wirkte.

**Was gebaut ist**

- **Zwischenbericht an jeder Kompression:** `compression.applied` öffnet den
  Bericht. `factory/ui/job-report.js` baut ihn deterministisch aus
  `context_compressions.detail.digest`, Evidenz, Grenzen und Laufzeit; kein
  zweiter LLM-Aufruf. Das Popup zeigt Ebene, Methode, Byte-Bilanz und den
  Digest mit erhaltenen Zeilen. `job.end` öffnet keinen Bericht automatisch;
  der Abschluss bleibt über das Job-Drawer und das Archiv abrufbar.
- **Fünf Rollenprofile statt eines Reglers:** Shinon (`orchestrator`) ordnet
  als Lageplan, Vannon (`main`) prüft und liefert als Werkbank, Lhytaria
  (`editor`) schneidet und liest als Uhrwerk nach, Lillith (`evil-twin`)
  zweifelt als rote Revision, Jenova (`crosscheck`) prüft als Prüfblatt. Jedes
  Profil nennt Rolle, Blick, Ausgabe und Sätze, die es nicht sagt; Porträts
  kommen aus dem Kern-Cast. Layout, Papier, Reihenfolge und Schwerpunkt sind
  unterschiedlich; die Stimme ist fest, Struktur, Klang und Notiz bleiben
  wählbar. Fließtext nutzt Serif oder Sans, kein Mono.
- **Queue und Büro-Ablage:** Gleichzeitige Zwischenberichte warten in einer
  Queue. Nur frische SSE-Ereignisse öffnen automatisch; Replay öffnet nichts.
  Berichte liegen lokal unter `factory.jobReports.v1` und bleiben als
  Shelf-Karten im Büro abrufbar. Alte Einträge bleiben lesbar.
- **Schlüssel und Routing:** Der separate Schlüssel-Tab ist entfallen. Die
  Schlüsselverwaltung liegt im Drawer „Modelle & Schlüssel“, der Strom zeigt
  Key-Miniaturen, und die Routing-Bühne öffnet beim Hover die Key-Vorschau.
  Taste `5` wechselt auf die Routing-Bühne; der ungenutzte `RoutesPanel` ist aus
  der Navigation entfernt.
- **Key-Ablehnung statt Warteschleife:** Ein 401 oder 403 parkt den Schlüssel
  mit dem Providertext. Der nächste Aufruf nennt den Grund statt `HTTP 401`;
  erst `reloadKeys()` gibt ihn wieder frei. Die Routing-Strategie kommt aus dem
  Overlay, damit Anzeige und Router denselben Wert lesen.
- **Latenz-Audit:** `factory/tools/latency-audit.mjs` liest die Live-DB
  read-only und schreibt `artifacts/latency-audit.json` sowie `.md` mit
  Provider-Mittelwerten, Ausreißern und verschwendeten Calls.
- **Abnahme durch die Kette:** `acceptance` ist jetzt Pflicht im Dispatch und
  im Werkzeugschema. Der Worker-Prompt zeigt den Wert, der Plan-Schritt hat
  Vorrang vor der Mission, und der tote Gate-Check in `job-queue.mjs` feuert
  auch ohne Missions-Abnahme. Ein gekürzter Auftrag nennt die Kürzung.

**Geprüft**

- `node factory/test/ui-modules.mjs`: 35/35, darunter fünf kanonische
  Rollenprofile, der Zwischenbericht bei jeder Kompression und ein eigener
  Typografie-Check (kein Mono im Bericht).
- `node factory/test/context-compression.mjs`: 16/16, darunter die Form des
  Zwischenberichts aus `compressionReport`.
- `npm run build:ui`: grün, 680,06 kB.
- `npm test`: 414/414, `npm run test:docs` grün.

## 0.0.11 — 2026-12-09 — GitHub-Branches, PRs und optionale Git-QA; Kontextkompression

**Der Anlass**

GitHub war ein Verbindungsdialog mit Worktrees, aber ohne Branch-Wahrheit:
keine Ahead/Behind-Zahlen, keine PR-Übersicht und keine sichere Antwort auf
"welche Branch darf zuerst?" Die OAuth-App fehlte zusätzlich, obwohl `gh` lokal
längst angemeldet war. Parallel wuchs der Kontext jedes Jobs, ohne dass eine
Verdichtung nachvollziehbar gespeichert wurde.

**Was gebaut ist**

- **gh-Import:** `POST /api/github/connect/gh` übernimmt die lokale
  `gh auth token`-Sitzung serverseitig. Der Token bleibt in SQLite; die UI sieht
  nur Login und Status. OAuth bleibt der zweite Weg.
- **Branch- und Diff-Übersicht:** `GET /api/github/repos/:id/overview` liest
  lokale und `origin`-Branches, ahead/behind, Dateien, Löschungen, letzten
  Commit und offene PRs. `POST .../sync` ist der einzige schreibende
  Remote-Aufruf. `POST .../pulls` öffnet einen PR; Merge und Branch-Löschung
  sind nicht Teil des Konnektors.
- **GitHub-Drawer als Arbeitsblatt:** Kontozeile mit OAuth- und gh-Status,
  automatisch geladene Branch-Tabelle mit ahead/behind, Risiko und PR,
  offene PRs mit Titel und Zielbranch, Worktrees/Vertrauen in einem
  eingeklappten Bereich, QA-Plan mit sichtbarem Modellverdikt. PR-Titel
  kommen aus einem Inline-Formular statt aus `window.prompt`.
- **Optionale Git-QA:** `factory/lib/github/integration.mjs` plant höchstens
  drei Branches pro Welle, prüft Konflikte mit `git merge-tree` und arbeitet
  nur in Wegwerf-Worktrees. Ohne `factory_trusted=1` bleibt es beim Plan. Mit
  Opt-in entsteht nur `factory/integration/<branch>` plus PR; `main` wird nie
  gemerged, fremde Branches nie force-gepusht. Vor Stufe 3 prüft ein Modell
  den Plan; fehlende Route oder ungültiges JSON gelten als Ablehnung. Stufe
  4/5 und ein Konflikt erzeugen eine Team-Eskalation, keine geratene Auflösung.
  Eine Dateilöschung allein blockiert nicht, weil `main` unangetastet bleibt.
- **Vier Git-QA-Agenten:** `git-scout`, `git-rebaser`, `git-conflict-thinker`
  und `git-integrator` haben stabile Keys, eigene Rollenprompts, ein
  gemeinsames Git-QA-Skillset und Porträts aus dem bestehenden Cast.
- **Legacy-Team als Runtime-Identität:** Shinon, Vannon, Lhytaria, Lillith und
  Jenova sind fünf echte Agentenzeilen mit stabilem `agent_key` und
  `team = 'legacy'` statt reiner UI-Rollen. Ein Modellwechsel hängt nur die
  Ausführungsbindung um; Spawn und Retirement sind gesperrt. Systemjobs tragen
  `target_agent_key` und `job_kind = 'legacy_system'`; ein Projektjob kann
  keinen Legacy-Agenten greifen, und die HTTP-Tür lehnt solche Jobs ab.
- **Warmstart im Ranking:** Ein neues Modell desselben Providers erbt den
  gemessenen Vektor seines Scopes statt bei 0,5 zu beginnen; die eigene
  Exploration sinkt auf 0,02. Das ersetzt keine Messung, verhindert aber, dass
  vorhandene Erfahrung bei jedem Modellwechsel wegfällt.
- **LLM-Call-Audit:** `factory/tools/llm-call-audit.mjs` liest die Live-DB
  read-only und schreibt `artifacts/llm-call-audit.json` sowie `.md` mit
  Provider-/Modellverteilung, fehlenden Usage-Daten, leeren Contracts und
  Routing-Ausfällen. Der Audit ist Diagnose, keine zweite Wahrheit.
- **Kontextkompression:** Sessions haben einen harten 0/1-Schalter. Der
  Agenten-Level verdichtet vor einem Modellwechsel nach API-Fehler, der
  Turn-Level vor einer Orchestrationsrunde, der Session-Level erzeugt einen
  wachsenden HTML-Projektbericht. Jede Verdichtung wird mit Level, Methode,
  Budget, Vorher/Nachher, Ergebnis und Job in `context_compressions` gebucht;
  Löschen der Session löscht ihre Verdichtungen und Berichte mit.

**Geprüft**

- `factory/test/github-connector.mjs`: 44/44 (OAuth, gh-Status,
  Branch-Übersicht, Konflikt, PR-Request, Trust-Gate, Planwellen,
  Modellprüfung vor Stufe 3 und ein State-Guard gegen den zweiten Push).
- `factory/test/intake.mjs`: 95/95 (Vorfilter, Runtime-Git, Chat-Guard,
  HTTP-Pfad).
- `factory/test/context-compression.mjs`: 14/14 (0/1-Schalter, Buchhaltung,
  Bericht, Session-Löschung).
- `factory/test/legacy-team.mjs`: 18/18 (stabile Legacy- und
  Git-QA-Agenten, Modellwechsel, Jobbindung, Sperren).
- `factory/test/routing-policy.mjs`: Warmstart-Prior geprüft.
- `factory/test/docs-architektur.mjs`, `docs-kanon.mjs` und `docs-metrics.mjs`
  grün.
- Registry-Floor auf Ist: 14 Gate-Suiten, 86 Tiefen-Teile, 1936 Checks. Die
  Summe wird auf Gleichheit geprueft; eine gestrichene Suite oder ein gesenkter
  Sollwert wird rot.
- `npm run build:ui`, `test:l4`, `test:guild`, `test:identities` grün.
- **Nicht gebaut:** automatischer Merge, Force-Push auf Hauptbranches und
  Branch-Löschung. Der Plan, die Modellprüfung und die PR-Erzeugung sind
  vorhanden; die letzte Entscheidung bleibt beim Menschen.

## 0.0.10p — 2026-12-08 — Key-Pool sagt die Wahrheit, Art-Director liest Bilder

**Der Anlass**

Die UI zeigte „Schlüssel 2“ und `9/80 RPM`, obwohl sieben Keys im Overlay lagen.
Der Router las nur die Gewinner-Schicht: ein Prozesswert mit zwei Keys verdeckte
das Overlay. Die RPM-Grenze war zusätzlich auf 40 gedeckelt, obwohl der Provider
20 meldet. Und ein Bildleser war keine feste Rolle.

**Was gebaut ist**

- **Key-Pool vereinigt alle Schichten** (`lib/providers.mjs`): Prozess, Overlay,
  Projekt und Secret werden zusammengeführt, dedupliziert und auf zehn gedeckelt.
  Ein bewusst leerer Prozesswert bleibt eine Sperre. `envStatus` zeigt dieselbe
  Zahl, nicht nur den Gewinner.
- **Echte RPM-Werte** (`lib/router.mjs`): `rpmLimitFor` liefert den
  Capability-Wert (Agnes: 20) statt eines 40er-Deckels. Der Snapshot meldet
  `rpmLimit`, `expectedLimit` (Keys × RPM), `endpoint`, `freeSlots`,
  `keyCount` und den Vision-Pool. Die Key-Karte nutzt dieselbe effektive Grenze
  wie `pickKey`.
- **Live-Anzeige** (`Topbar`, `SmartRouterGraph`, `RoutesPanel`,
  `ui/smart-router-scene.js`): Requests/Min zeigt live/erwartet, die Bühne nennt
  Keys, freie parallele Slots, Endpoint und das Vision-Modell. Keine UI-Formel
  `40 + Keys`; alle Werte kommen aus `/api/routing`.
- **Art-Director als feste Vision-Rolle** (`roles/art-director.txt`,
  `lib/guild.mjs`, `lib/model-router.mjs`, `lib/agent-repo.mjs`):
  `chooseRoute` filtert für `art-director` auf `isVisionModel`; ein Textmodell
  ist kein Ersatzkandidat. Der Agent wird beim Start angelegt und bei einem
  neuen Vision-Modell umgehängt. Im aktuellen Pool liest
  `nvidia/nemotron-3.5-super-vl-120b-a12b`; fehlt ein Vision-Modell, bleibt das
  Modell sichtbar `null` statt still ein Textmodell.
- **Mehr Keys, mehr Budget:** `freeSlots` und `keyCount` stehen im Snapshot und
  in der Bühne. Der Scheduler nutzt sie bereits als Deckel; die Anzeige macht
  sichtbar, wie viel Parallelität und Offjob-Budget tatsächlich frei ist.

**Nachweis**

- `/api/routing` liefert live 7 Keys, `rpmLimit 20`, `expectedLimit 140`,
  `endpoint https://apihub.agnes-ai.com`, `freeSlots 138` und
  `vision.artDirector nvidia/nemotron-3.5-super-vl-120b-a12b`.
- `/api/agents` enthält `art-director` mit genau diesem Vision-Modell.
- `node factory/test/docs-architektur.mjs` grün (128 Module, 25 UI-Module).
- `node factory/test/key-pool.mjs`, `model-pool.mjs` und `guild.mjs` grün.
- `npm run build:ui` grün.

**Grenze**

Die Bühne zeichnet höchstens sechs Key-Karten; bei mehr Keys nennt die Kopfzeile
„N (6 im Bild)“, und das RoutesPanel listet weiterhin alle. `config.workers`
bleibt die Obergrenze des Schedulers — mehr Keys erhöhen das freie Budget, nicht
stillschweigend die konfigurierte Worker-Zahl.

## 0.0.10o — 2026-12-08 — Werkzeug-Vorfilter: der Nutzer beschreibt, die Runtime übersetzt

**Der Anlass**

Kuro sollte eine Analyse der `main` machen. Der Direktkanal hat keine
Werkzeuge, also antwortete er mit „Nenne mir einen Job“. Das ist die falsche
Richtung: der Nutzer soll kein Kommando und keinen Job-Namen liefern müssen.
Die Runtime filtert die Nachricht vor und der Orchestrator bestimmt, was läuft.

**Was gebaut ist**

- **Vorfilter** (`lib/intake/prefilter.mjs`): erkennt `git …`, `npm …`,
  `node …`, `ls/find/grep/cat/…` und `curl/wget` und übersetzt sie in einen
  Auftrag. Lesen und Suchen → kurzer Job an `code-searcher`; Test und Build →
  `test-agent`; Git-Eingriffe → Mission an den Orchestrator. Kein rohes
  Kommando geht an ein Chat-Modell.
- **Lesende Git-Probe** (`lib/intake/runtime-probe.mjs`): `git status`, `log`,
  `diff` und Verwandte führt die Runtime selbst aus — feste Allowlist, kein
  Shell, 5-s-Zeitlimit, Ausgabedeckel. So endet `git status` nicht als Job bei
  einer Rolle, die `.git` nicht lesen darf. Analysen der `main` bekommen den
  Git-Zustand als Kontext mit.
- **Recherche zählt als Arbeit.** `analysiere …`, `untersuche …`, `zeig …`
  laufen als kurzer Job, auch wenn der Satz mit einem Fragezeichen endet. Der
  Chat ohne Werkzeuge rät nicht mehr und fragt nicht mehr nach einem Job.
- **Chat-Prompt** verbietet die Rückfrage nach Job, Rolle, Kommando oder
  Werkzeugen. Braucht eine Aufgabe Werkzeuge, sagt Kuro in einem Satz, dass die
  Runtime sie ausführt.
- **Tests**: Klassifikation, Vorfilter und der Queue-Pfad sind abgedeckt
  (`npm run test:intake`).

## 0.0.10n — 2026-12-08 — Gilden-Halle, Fähigkeits-Effekte, weniger Lärm

**Der Anlass**

Die Bühne war ruhig, aber nicht ruhig genug: sechs Namensschilder über sechs
Gesichtern, fünf Knöpfe, vier Zähler, drei HUD-Karten — alles gleich laut. Und
die Figuren sprangen immer noch von A nach B, obwohl die 28 Stufen seit
`0.0.10m` im Stylesheet standen.

**Was gebaut ist**

- **Bugfix Stufenübergang.** `.pn-node` hatte zwei `transition`-Zeilen. Die
  zweite (`opacity`, `filter`) hat die erste mit `steps(28, end)` überschrieben —
  der Übergang war nie aktiv. Jetzt steht die Zeile genau einmal, links und oben
  laufen in 28 Mikroschritten über 900 ms.
- **Figuren skalieren mit dem Schnitt.** `.pn-arena` ist ein Container; die
  Gesichter nehmen `clamp(30px, 4,9cqw, 52px)`. Unter 760 px Bühnenbreite
  verschwinden die Namensschilder und erscheinen nur für die gezeigte Figur —
  ein Schild statt sechs, kein Stapel über einem 30-px-Gesicht.
- **Kontext-Dim.** Zeigen oder Fokus setzt die anderen Figuren auf 45 % und
  nimmt Plaketten, Kabel und Eigentümer zurück. Läuft ein Job, dunkelt der Raum
  in 900 ms auf 86 % ab; die Figuren bekommen das Licht, nicht die Möbel.
- **Gilden-Halle** (Knopf „Halle“ im Bühnenkopf): eigenes Fenster mit den vier
  Perspektiven als Schattenriss. Ruhe = beinahe schwarz, Zeigen oder Auswahl =
  Identitätsfarbe plus zweite Pose. Die Motive liegen als Freisteller unter
  `/ui/guild-<figur>-<pose>.png` (Posen A und B, aus dem Manhwa-Kit und
  derselben Figurensprache neu gezeichnet); das farbige Porträt steht als
  Aktenbild daneben. Rechts: Identität, Rolle, Level, EP, Zustand, Skills,
  Belege, weiteres Team. Tastatur ←/→, `Esc` schließt. Kein erfundener Cast:
  nur die vier Figuren mit eigenem Motiv stehen an der Wand, alles andere ist
  Register.
- **Fähigkeits-Effekte auf der Bühne.** Neue SVG-Ebene `.pn-fx`:
  Stufe 1 setzt die Form des Skills (`auraShape`) an den Anker der Figur, die
  ihn aktiviert hat. Stufe 2 ergänzt Partikelorbit und zweiten Ring. Eine Fusion
  (Secret Power) nimmt Farbe A und Form B, verdoppelt die Partikel und legt
  einen Gravitationsring darunter. Farben, Formen und Dauer kommen aus
  `animationSpec`; ohne Aktivierung bleibt die Bühne ruhig.
- **Leiserer Bühnenkopf.** Unter 1220 px treten die vier Zustell-Zähler und der
  Zustandshinweis zurück; sie sind Zusatzinfo, nicht Bühne.

**Beleg**

- `npm run build:ui` Exit 0 (611,8 kB / 155,9 kB gzip).
- `npm test` grün, inklusive PNG-Manifest für die acht Gilden-Motive.
- Sichtabnahme: `artifacts/ui-review/71-desktop-before-halle.png`,
  `76-halle-v5.png` bis `83-halle-1440.png` (Halle bei 1440 und 1024 px,
  Auswahl, Mitgliedsakte), `80-skill-fx.png` (Effekte Stufe 2 und Fusion),
  `85-stage-final.png` (Bühne ohne Schilderstapel).
- Die Klicks der Abnahme liefen über das DOM: der Vorschau-Tab nimmt echte
  Zeiger- und Tastaturereignisse unregelmäßig an, wenn er nicht sichtbar ist.
  Die Handler selbst sind geprüft (synthetisches `Escape` schließt, `←/→`
  wechseln die Figur, ein Öffnen lädt die Gilde genau einmal).
- Die Effekte liefen im Beleg mit einer echten, aber gealterten Aktivierung:
  dafür war die 28-s-Grenze kurzzeitig hochgesetzt und danach zurückgenommen.
  Im Normalbetrieb erscheint ein Effekt nur innerhalb von 28 s nach der
  Aktivierung.
