# FACTORY

<p align="center">
  <img src="docs/banners/hero.webp" alt="Agent Factory: Roboter arbeiten in einer sonnigen Werkstatt zwischen Servern, Pflanzen und Hologrammen" width="100%">
</p>

<p align="center">
  <strong>Agenten rein. Chaos rein. Wenigstens wird alles protokolliert.</strong><br>
  <sub>Die lokale KI-Werkstatt, in der „bin fertig“ ungefähr so viel zählt wie ein Kassenbon aus dem Traumland.</sub>
</p>

> [!IMPORTANT]
> **FACTORY ist deine lokale Agenten-Werkstatt.** Du wirfst eine Aufgabe rein. Der Orchestrator zerlegt sie, Manager verteilen sie, Spezialisten arbeiten, andere Agenten meckern darüber und am Ende muss jemand Beweise vorlegen.
>
> Standardadresse: `http://127.0.0.1:7717`
>
> Keine Magie. Keine Gefühle. Eine SQLite-Datei mit erstaunlich viel Verantwortung.

<p align="center">
  <img src="docs/banners/01-idee.svg" alt="Kapitel 01: Die Idee" width="100%">
</p>

## Wer oder was ist FACTORY?

FACTORY ist dieser eine Vorarbeiter, der schon zu viele Agenten „Das sollte funktionieren“ sagen gehört hat.

Er glaubt dir nicht. Er glaubt dem Researcher nicht. Dem Editor glaubt er erst recht nicht. Und dem Test-Agenten gibt er den Schlüssel zum Testlabor auch nur, wenn jemand ausdrücklich unterschrieben hat.

Das ist keine schlechte Laune. Das ist Betriebsklima.

**Du gibst das Ziel vor. FACTORY kümmert sich darum, dass die Agenten nicht alle gleichzeitig in dieselbe Wand laufen.**

> „Fertig“ ist kein Beweis.
>
> „Getestet“ ohne Testergebnis ist Fanfiction.
>
> „Ich habe nichts geändert“ ist immerhin ein Anfang.

## Was macht das Ding anders?

Viele Multi-Agent-Demos funktionieren ungefähr so:

`Du bist Researcher. Du bist Coder. Du bist Reviewer. Viel Glück, ihr Süßen.`

Dann reden drei Modelle miteinander, einer schreibt „Done“ und alle klatschen. Ende der Vorstellung. Der Bug ist inzwischen ausgezogen und hat eine eigene Wohnung.

FACTORY hat für solche Momente ein paar Regeln eingebaut.

| Übliche Agenten-Show | FACTORY |
|---|---|
| Rollen stehen im Prompt. | Rollen haben echte Werkzeugrechte. |
| Der Chat erinnert sich irgendwie. | Jobs, Sessions und Ergebnisse landen in SQLite. |
| Der Manager sagt „Ich kümmere mich“. | Ein Abteilungs- oder Teamleiter ohne ein einziges Kind scheitert am Gate (`manager_without_children`); der Stufenjob darf planen und prüfen, ohne zu delegieren. |
| Ein Retry macht den Fehler unsichtbar. | Der Fehlversuch bleibt im Trace. Reparaturen verweisen auf ihn. |
| „Fertig“ ist eine Textausgabe. | Ein Contract muss durch die Prüfung. |
| Alle dürfen alles ausprobieren. | Schreiben darf der Editor. Punkt. |
| Wenn ein Provider hustet, hustet alles. | Der Router kann auf einen anderen Provider ausweichen. |

Das ist kein weltweiter Framework-Benchmark. Wir haben keine anderen Projekte heimlich in den Keller gesperrt und verglichen. Es beschreibt den Unterschied zwischen einer simplen Rollen-Demo und dem, was diese Runtime tatsächlich durchsetzt.

<p align="center">
  <img src="docs/banners/02-betrieb.svg" alt="Kapitel 02: Der Betrieb" width="100%">
</p>

## So läuft der Laden

Du kommst mit einem Auftrag rein. Der Orchestrator bekommt ihn und darf erst einmal beweisen, dass er delegieren kann. Er schiebt die Arbeit an Department-Manager, die wiederum Teamleads losschicken. Die Teamleads verteilen die Arbeit an Researcher, Editor, Crosscheck und Test-Agent — und an die Spezialisten, für die es längst Rollen gab: `code-searcher`, `static-analyst`, `compress`. Auf Department-Ebene sitzen `red-team` und `static-analyst`, für Zerlegung gibt es `thinker` und `atomizer`. Vorher waren 21 von 28 Rollen im Baum schlicht unerreichbar, inklusive `red-team`: eine Stufe namens „adversarialer Review“ lief durch dieselbe Rollenmenge wie die Implementierung, und der Prüfer nahm die Arbeit seines eigenen Auftraggebers ab. `gate`, `preflight`, `publish` und `harden` bleiben bewusst draußen — deren Rollenprofile sagen „kein Ausführungswerkzeug“.

Der Orchestrator schreibt dabei nicht heimlich selbst Code. Er ist der Chef, der auf dem Whiteboard herumkritzelt und andere Leute arbeiten lässt. Endlich mal realistische Unternehmenssimulation.

Eine Mission hat diese Stationen:

1. **Planung:** Erst überlegen, dann hektisch werden.
2. **Plan-Review:** Ein anderer Agent sucht die Löcher im Plan. Es gibt immer Löcher.
3. **Implementierung:** Der Editor darf ran. Die anderen dürfen Vorschläge machen.
4. **Review:** Jemand schaut nach, was kaputtgegangen ist.
5. **Härtung:** Findings beheben und noch einmal prüfen.
6. **Endabnahme:** Contracts, Tests und Evidenz auf den Tisch.
7. **Release / Push:** Erst nach deiner ausdrücklichen Freigabe. Die Factory hat schließlich keinen eigenen GitHub-Fetisch.

```mermaid
flowchart TD
    U["Du: Auftrag und Abnahme"] --> D["FACTORY-Daemon"]
    D <--> DB[("SQLite: das Gedächtnis")]
    D --> O["Orchestrator: delegier endlich"]
    O --> M["Department Manager"]
    M --> T["Team Lead"]
    T --> A["Researcher · Editor · Crosscheck · Test-Agent"]
    A --> R["Model Router: wer ist heute brauchbar?"]
    R --> P["Provider und getrennte Key-Pools"]
    A --> C["Contract + Evidenz"]
    C --> DB
    D --> G["Guards: bis hierhin und nicht weiter"]
    G -. "Werkzeugrechte prüfen" .-> A
```

Ein Manager, der auf seine Kindjobs wartet, blockiert übrigens keinen Worker. Er geht auf idle und wird wieder geweckt, wenn seine Kinder fertig sind. Der Heartbeat hält die Delegationskette am Leben. Selbst Manager brauchen manchmal einen Kaffee.

### Mit dem Chef reden, während er delegiert

Ein wartender Manager hat keinen Modell-Loop. Nachrichten an ihn landen deshalb in `job_inbox` und werden beim nächsten Resume als User-Message zugestellt — vor dem Delegationsbericht, nicht dahinter; ein laufender Manager bekommt sie über den Schritt-Hook. Ein Mensch weckt ihn aus jedem Board-Thread, auch aus dem eines Kindes. Ein Agent weckt ihn nur, wenn er ihn adressiert — sonst würde sich der Schwarm mit den Kommentaren ans eigene Job-Ende selbst aufwecken.

Zwischenberichte sind Pflicht: Manager haben `report_progress`, die Berichte landen in `mission_reports` und im Panel *Mission*. Ein Watchdog schreibt nach `config.missionStageStallMs` (Default 20 Minuten) einen Stillstandsbericht mit Stufendauer, Jobzustand und Zahl aktiver Kinder.

Der Scope ist ein versioniertes Feld der Mission. `PATCH /api/missions/:id` zählt `revision` hoch und **verwirft die Arbeit unter der alten Revision**: der aktive Stufenjob wird abgebrochen, kaskadierend auf seine Kinder; laufende Jobs enden am nächsten Schritt als `cancelled`, ein laufender Provider-Call wird nicht abgeschnitten. Sobald er terminal ist, reiht der Heartbeat die Stufe unter der neuen Revision frisch ein — mit `SCOPE (Revision n)` und `ABNAHME` im Prompt. Aus `blocked` heraus passiert dasselbe; `POST /api/missions/:id/resume` ist für den Fall, dass man nur fortsetzen will. Ein abgebrochener Manager darf per `dispatch` keine neuen Kinder mehr erzeugen, sonst überlebt alte Arbeit den Wechsel.

<p align="center">
  <img src="docs/banners/03-hausordnung.svg" alt="Kapitel 03: Die Hausordnung" width="100%">
</p>

## Die Hausordnung

### 1. Jeder darf lesen. Schreiben ist eine andere Geschichte.

Die Standard-Werkzeuge sind:

- Researcher und Reviewer: `read_file`, `list_dir`, `search_code`.
- Editor: zusätzlich `write_file` und `replace_in_file`.
- Test-Agent: `run_test`, aber nur für `node-check` und `node-test`. Jede Ausführung braucht eine ausdrückliche `test-exec`-Freigabe.
- Manager: `dispatch_job`, `dispatch_jobs`, Kindjobs freigeben oder gezielt reparieren.

Es gibt keine allgemeine Shell für Modelljobs. Der Basher darf also nicht einfach mit einer Kettensäge durch den Projektbaum laufen. Git-Operationen gehen über den separaten Release-Service.

Die internen Hooks kontrollieren Rollen, Pfade, Symlinks und Freigaben. Geschützt sind unter anderem Secrets, Datenbank, State, Git-Metadaten und die Runtime selbst. Ein Modell kann sich keine Rechte dazuerfinden, indem es besonders überzeugend darum bittet.

Patchen gehoert zum Betreiber, nicht zum Schwarm. Die Schnittstelle nimmt JSON-Daten statt Skripte, schreibt nur in ein per `FACTORY_PATCH_ROOT` freigegebenes Verzeichnis und verweigert Secrets, `.git` und Datenbank. Kein Modelljob bekommt daraus einen Shell-Ersatz mit Schleife drumherum. Die Engine plant erst alle Dateien, schreibt dann per Temp-Datei plus Rename und rollt bei einem Fehler aus dem Backup zurueck; den Nachweis legt sie unter `.factory-patch/` ab. Gegen Stromausfall mitten im Rename ist sie nicht atomar, und das steht auch so im Code statt nur im Marketing.

In diesem Lauf sind drei Dinge dazugekommen, die der Leitstand vorher nicht zeigte: Der Delegationsgraph zeichnet echte `parentId`-Kanten und gibt Rollen eine stabile Identitaet statt der ersten zwei Buchstaben. Manager laufen als eigene Routing-Klasse `orchestration`, mit Laufzeit-Gewichten, einem Score-Cache und gebuendelter Persistenz statt einer DB-Runde pro Key und Turn. Und ein Resume bleibt auf seinem persistierten Provider, mit genau einem ungebundenen Fallback, wenn das Modell aus dem Pool verschwunden ist — vorher konnte ein gepinntes Modell mitten in der Delegationskette gegen den falschen Provider laufen und den Job mit `no_pool_model` beenden.

### 2. Der Fehler bleibt. Auch wenn er peinlich ist.

Wenn ein Kindjob scheitert, bleibt das sichtbar. Ein Manager kann einen Reparaturjob starten, muss dabei aber den alten Job über `replaces_job_id` referenzieren.

Der alte Fehler verschwindet nicht. Er bekommt höchstens einen jüngeren Kollegen, der es hoffentlich besser macht.

### 3. „Complete“ ist ein Antrag, kein Adelstitel.

Jeder Job muss einen Contract liefern. Die Runtime prüft unter anderem Rolle, Status, Summary, Evidence und Board-Felder. Das Schema steht aktuell auf Version 1.

Ein Manager darf auch nicht „alles erledigt“ rufen, während seine Kinder noch arbeiten oder ein Fehler offen ist. Wir nennen das Arbeitsverweigerung mit Ansage.

### 4. Kontext ist endlich. Überraschend, ich weiß.

Sessions sammeln gewichtete Notizen. Daraus entsteht ein Digest, der in ein festes Byte-Budget passen muss. Der Prompt wird ebenfalls begrenzt.

Das Modell bekommt also den relevanten Kram, der hineinpasst. Nicht den kompletten Chat seit Erfindung des Rades.

Gekürzt wird mit Ansage: was aus dem Vorstufen-Baum nicht mehr hineinpasst, wird als ausgelassen markiert — Rolle, Job-Id, Zustand —, statt still zu verschwinden. Den Rest holt sich der Manager per `read_job_result`, auch tiefer im eigenen Auftragsbaum. Ein Auszug ohne Hinweis ist eine Lüge über die Vollständigkeit, und genau die hat den 1h-Run blind gemacht.

<p align="center">
  <img src="docs/banners/04-maschinenraum.svg" alt="Kapitel 04: Maschinenraum" width="100%">
</p>

## Das Modelldatei-Massengrab

FACTORY kann mit mehreren Providern arbeiten. Jeder Provider hat seinen eigenen Key-Pool. Ein Groq-Job klaut keinen NVIDIA-Key. Wir sind hier schließlich nicht im Kindergarten.

Welche Modelle der Router nimmt, entscheidet ausschließlich der Pool — auch die Template-Modelle des Providers sind nur Kandidaten, keine stille Vorauswahl. Der **Fetch** im Konfigurations-Drawer fragt die echte `/models`-API ab (Key optional, wenn der Endpunkt öffentlich antwortet) und füllt den **Katalog** unter „verfügbar“ — mit Preis in USD/1M, sofern der Provider ihn liefert, und free als eigener Kategorie. Per **+ Pool** oder manuelle Modell-ID wird daraus eine Routing-Auswahl.

Template-Modelle ohne Katalogzeile erscheinen als Kandidaten; `+ Pool` oder ein positives Gewicht legt sie in den Pool, Entfernen setzt sie wieder auf `pool: 0`. Preis, Free-Status und Kontext bleiben dabei im Katalog. Eine frische DB startet mit leerem Pool; eine bestehende Installation bekommt ihre bisher implizit gerouteten Template-Modelle einmalig als Startauswahl materialisiert, die danach genauso abwählbar ist.

Gewicht 1 ist neutral, 10 stark bevorzugt. Ein Fetch überschreibt weder Auswahl noch Gewicht. Ein nicht mehr gemeldetes Fetch-Pool-Modell wird `stale` — nur bei vollständiger Liste und nie für Template-Modelle; ein Fetch-Kandidat ohne Auswahl verschwindet ebenfalls nur bei vollständiger Liste. Ohne Pool-Treffer startet kein Job auf einem stillen Default-Modell. Ein explizites Job-Modell bleibt ein Pin, muss aber im Pool liegen; `FACTORY_ROUTE_STRATEGY=pinned` pinnt `FACTORY_MODEL` ebenfalls nur, wenn es ausgewählt ist. Automatisches Routing und Pins sehen ausschließlich Pool-Modelle.

Die Key-Variablen nehmen kommagetrennte Listen (bis 32 Keys pro Provider). Bei mehreren Keys wählt der Router pro Aufruf den Key mit den wenigsten Calls im gleitenden 60-Sekunden-Fenster, bei Gleichstand den mit der niedrigeren Latenz. Beispiel: Key A hat drei Calls, Key B einen — B kommt dran; antwortet B mit 429, ist A wieder der nächste. Keys am RPM-/Inflight-Limit oder im Cooldown fallen raus; einzelne laufende Calls sind kein Ausschluss.

Ein 429 senkt die gelernte RPM-Grenze und legt den Key drei Sekunden auf Eis; ein Erfolg hebt die Grenze erst wieder an, wenn das Fenster die gelernte Grenze erreicht. 401/403 rotieren ebenfalls. Ist ein Key gesperrt, wechselt der Router auf die nächste Route der Rangfolge; keylose Provider sind dabei gleichberechtigte Kandidaten. Ist die ganze Kette nur kurz im Cooldown, wartet der Aufruf einmal begrenzt (`config.keyWaitMs`, Default 5000 ms) und versucht sie erneut, statt den Job zu beenden. RPM, TPM, Latenz, Cooldown und gelernte Grenze liegen in SQLite und überleben den Neustart. Key-Werte erscheinen nicht in der Konfigurationsansicht oder in API-Antworten; Routing-Traces nennen nur Key-IDs. Als Authorization-/x-api-key-Header gehen sie an den Provider, und ein gekürzter Provider-Fehlertext wird so protokolliert, wie der Provider ihn zurückgibt.

Der Router schaut auf Aufgabenklasse, Modellfähigkeiten, Kontextgröße, Auslastung und gespeicherte Job-Ergebnisse. Er führt pro Aufgabenklasse, Provider und Modell einen Score für Qualität, Zuverlässigkeit, Geschwindigkeit, Effizienz, Verfügbarkeit und Contract-Gültigkeit. Die Scores werden seit S4 aus dem **Job-Ledger** abgeleitet: ein Provider-Versuch ohne fertigen Job zählt nicht, ein fertiger Job zählt genau einmal für das Modell, das ihn geliefert hat. `contractRejectRate` steht als abgeleitete Kennzahl im API-Payload, `contractValidity` als sechste Dimension im Vektor.

Wenn NVIDIA 429 sagt, kann der Router beispielsweise bei Agnes weitermachen. Wenn auch Agnes keine Lust mehr hat, wird weiter geprüft, was noch verfügbar ist. Der Trace zeigt, was passiert ist.

Das ist adaptives Routing. Kein Modelltraining. Keine Zauberei. Nur Statistik mit einem gesunden Misstrauen gegenüber Rate-Limits.

<details>
<summary>Welche Provider kennt FACTORY?</summary>

Die aktuelle Konfiguration enthält:

- NVIDIA NIM
- Agnes AI
- OpenRouter
- Groq
- Google Gemini
- Mistral AI
- Cerebras
- Together AI
- Ollama
- LM Studio
- Eigener OpenAI-kompatibler Endpoint

GitHub Models ist als retired markiert. Ob ein Provider tatsächlich nutzbar ist, hängt von verfügbaren Keys, Limits und dem jeweiligen Endpoint ab. „Steht in der Liste“ bedeutet nicht „wird dich heute lieben“.

</details>

<p align="center">
  <img src="docs/banners/05-start.svg" alt="Kapitel 05: Start und Käfig" width="100%">
</p>

## Okay, wie starte ich die Werkstatt?

Du brauchst **Node.js 24 oder neuer**. Ja, 24. Die eingebaute SQLite-Unterstützung ist der Grund. Node 22 darf draußen warten.

```bash
node --version
npm install
npm start
```

Dann im Browser aufmachen:

**http://127.0.0.1:7717**

Für die Browser-Tests Chromium einmalig installieren:

```bash
npm run test:ui:install
```

Unter Windows kann Git wegen der langen Dateinamen unter `factory/ui/Target_version/` beleidigt sein. Dann vorher:

```bash
git config core.longpaths true
```

Provider-Keys gehören in deine lokale Konfiguration und nicht in Git. Wir müssen nicht auch noch fremden Leuten den Schlüssel zum Haus schenken.

Für Docker:

```bash
cp factory/.env.docker.example factory/.env.docker
npm run pipeline:docker
```

Der Leitstand bleibt unter <http://127.0.0.1:7717> erreichbar.

## Docker: Der Käfig hat Regeln

Das Projekt wird im Container read-only nach `/project` gemountet. Workspace `W` bleibt ebenfalls read-only. Für echte Änderungen gibt es den ausdrücklich schreibbaren Workspace `E`. Die Datenbank liegt in einem eigenen Volume.

Das Container-Root-Dateisystem ist read-only, Linux-Capabilities werden entfernt, `no-new-privileges` ist aktiv und temporäre Dateien landen in tmpfs.

Testläufe bekommen eine Kopie des Workspaces. Ohne `.env`, Secrets, Git-Historie, Datenbank oder `node_modules`. Provider-Keys werden nicht an den Testprozess vererbt.

> [!WARNING]
> Docker ist ein Käfig für den Agentenprozess, kein Kraftfeld um deinen PC. Wer direkt auf deinem Host Dateien ändern darf, kann das weiterhin tun. Die API hat außerdem keine Authentifizierung. Also bitte nicht ins öffentliche Internet stellen und hoffen, dass die Roboter höflich bleiben.

<p align="center">
  <img src="docs/banners/06-beweise.svg" alt="Kapitel 06: Benutzung und Beweise" width="100%">
</p>

## Was kann ich damit anstellen?

- Über den **Web-Leitstand** Jobs, Agenten, Sessions, Board, Routing, Traces und Provider-Einstellungen ansehen.
- Über die **HTTP API** Jobs und Sessions steuern sowie Status und Events abfragen.
- Über **MCP / stdio** die Factory an MCP-kompatible Clients hängen.
- Über die **optionalen IDE-Hooks** Freebuff-/Claude-artige Tool-Aufrufe auf dieselben Guard-Regeln abbilden.

**Wie ein Auftrag eingeordnet wird:** Jeder Composer-Turn läuft durch `lib/intake/classify.mjs` — eine reine Leiter, kein Modell. Sie prüft in fester Reihenfolge: erzwungene Line, Orchestrator-Rolle, Umfang (mehr als 600 Zeichen, 5 Zeilen oder ein Codeblock), starkes Missionswort (Refactor, Migration, …), Datei- oder Code-Hinweis, Frage, schwaches Missionswort (Plan, Stufen, Agenten), Handlungsverb, Auftragsabsicht („bitte“, „soll“). Umfang, starke und schwache Missionswörter ergeben die siebenstufige Mission (`mission`), Datei/Handlung/Absicht einen einzelnen Job (`quick`); nur eine Frage oder eine Nachricht ohne Auftrag landet im Chat ohne Werkzeuge (`chat`). Die Entscheidung ist eine Regel, keine Prompt-Konvention — `test:intake` prüft sie.

Die Oberfläche fragt Status und Trace per Polling ab. Modellantworten streamen nicht Token für Token. Der Job läuft asynchron, du kannst ihm beim Arbeiten zusehen. Wie einem Drucker. Nur mit mehr Meinungen.

## Bevor du die Roboter losschickst: Tests

```bash
npm test                       # 60-Sekunden-Gate: schnelle, deterministische Teile
npm run test:deep              # manuelle Tiefenabnahme ohne E2E: Rotation, Daemons, Browser
npm run test:e2e               # E2E als eigener kontrollierter Lauf (nicht im Tiefenlauf)
npm run test:hooks              # Rollen, Pfade, Werkzeuge und Guards
npm run test:routing            # Router, Matrix, Persistenz und Live-Pfad
npm run test:models             # Modell-Pool: /models, Katalog/Auswahl, Gewicht, HTTP/Neustart
npm run test:models:ui          # Drawer-Code im DOM-Shim gegen Daemon + /models-Stub
npm run test:weights            # Skalen, Prompt-Budget, Eskalation und Kennzahlen (rein)
npm run weights:report          # read-only Report: Regret, Reject-Rate, Gewichtswirkung, Tokenkosten
npm run benchmark:weights -- --yes   # echte Probe: neutral, kalibriert, fehlkalibriert
npm run test:sessions           # Capabilities und Session-Kram
npm run test:hierarchy          # Delegation und atomare Batches
npm run test:intake             # Lane-Entscheidung chat/quick/mission und ihre Ausführung
npm run test:events             # Event-Envelope, SSE-Stream, Replay und Reconnect
npm run test:github             # OAuth-Flow, Repos, Klone und Worktrees gegen einen lokalen Stub
npm run test:job-input          # Eingabeklassifikation und Scope-Invalidierung
npm run test:missions           # Missionsstufen, Evidenz, Release-Gate
npm run test:idle-channel       # Inbox, Wake, Abbruch-Kaskade, Scope-Umsteuerung
npm run test:domain             # Domänenregeln
npm run test:identities         # Identitäten, Ton, Pool (Cap 100), CSV und Outjob
npm run test:patches            # Patch-Engine, Graph und API (Temp-Roots, kein Netz)
npm run test:release             # Release-Gate mit temporärem Git-Repo
npm run test:release:api         # Daemon + Chromium
npm run test:docker              # ein rotierender Docker-Fall
npm run test:docker:all          # alle Docker-Fälle plus leerer Workspace
npm run pipeline:docker          # Container bauen, starten und Pipeline fahren
```

> [!NOTE]
> **Was ist tatsächlich geprüft? Stand: 06.12.2026, dieser Arbeitsbaum.**
>
> `npm test` ist das Gate und bleibt unter 60 Sekunden: es fährt nur Suiten mit
> `gate: true` aus `factory/test/suites.mjs` (Default 4 Worker). Der volle native
> Lauf ist `npm run test:deep`; dort steht auch die Rotation. **E2E läuft dort
> nicht mit:** entweder als kontrollierter Benchmark (`npm run test:e2e`) oder
> als manueller Test-Turn, dessen Log gelesen wird (`--e2e` hängt ihn an den
> Tiefenlauf, wenn das ausdrücklich gewollt ist). Die aktuelle
> Wandzeit des Volllaufs, die Totals, die Gate-Probe und das `GATE` stehen im
> [Messblock](docs/audits/testkette/runner-messung.md); maschinenlesbar in
> [`metrics.json`](docs/audits/testkette/metrics.json). `--jobs 1` fährt wieder
> strikt sequenziell; die Grün/Rot-Entscheidung liegt in
> `factory/test/runner-gate.mjs` und ist mit
> `docs/audits/testkette/experimente/gate-probe.mjs` belegt; die Probe läuft vor
> jedem `npm test`.
> Die vier Fehlschläge sind benannt und **nicht** vom Runner verursacht: `mission`
> blockt, weil das Release-Gate ohne Git-Remote abbricht
> (`release-service.mjs:99-107`); ein Lauf mit echtem Remote ist nicht belegt.
> `release.branch_binding` (`gh` fehlt) und `release-api` (Chromium fehlt,
> `npm run test:ui:install`) sind geprobte Umgebungslücken. Der frühere Stand
> „731 PASS / 3 FAIL, 222 s“, „742“ und „395 PASS / 0 FAIL“ ist überholt.
>
> Ehrliche Grenze: Die Docker-Nutzerfälle liefen nicht (`SKIP docker_e2e`); sie brauchen Docker Desktop und einen eigenen Lauf (`npm run test:docker:all`). `gh` und Chromium fehlen in dieser Umgebung, deshalb sind Release und Release-API rot — auf einer Maschine mit beiden ist das kein Codefehler.
>
> GitHub Actions sind nicht eingerichtet. Der lokale Pre-Push-Hook führt `npm test` aus. Einmal pro Klon aktivieren:
>
> ```bash
> npm run hooks:install
> ```
>
> Das ist ein lokales Sicherheitsnetz. Keine magische Cloud-CI. Wer den Hook nicht installiert, kann ihn auch nicht versehentlich auslösen. Menschen bleiben faszinierend.

<p align="center">
  <img src="docs/banners/07-grenzen.svg" alt="Kapitel 07: Grenzen" width="100%">
</p>

## Bühne, Identitäten und die L4-UI

Jeder abgeschlossene Turn bekommt eine Identitätszeile. Der Contract trägt optional
`stageText` (höchstens 280 Zeichen), der Orchestrator schreibt sie zusammen mit dem
Status-Dialog und dem Idle-Satz in SQLite. `factory/identities.csv` ist der getrackte
Seed für neun Rollen, `factory/data/agent-identities.csv` der Laufzeit-Export. Pro
Rolle sammelt sich ein Pool aus maximal 100 Bausteinen; `POST /api/identities/compress`
und `POST /api/identities/outjob` verdichten ihn in einem LLM-Aufruf — Redundanz runter,
Variation rauf, Nutzerton bleibt.

Der Vanilla-Leitstand zeigt das in `#p-net`: eine Bühnen-Karte mit wechselnden Sätzen,
Level-Popups bei echten Aufstiegen und Briefe aus Board-Kommentaren und Delegationen.
Nichts davon ist Zufall; was leer ist, bleibt leer.

Die React-L4 ist der Standard: `/` liefert `factory/ui/l4.html` und lädt
`factory/ui-dist/l4-app.js`, gebaut aus `factory/web/*.jsx` mit Vite. Der klassische
Leitstand bleibt unter `/klassik` (und `/index.html`) erreichbar — kein Rückbau,
nur ein anderer Eingang. Der Build ist kein Browser-Nachweis; die mobile Ansicht
wurde im Browser geprüft, die komplette Bedienung nicht durchgeklickt.

```bash
npm start                 # 127.0.0.1:7717, Leitstand unter /
npm run build:ui          # baut factory/ui-dist/l4-app.js
npm run test:identities   # 25 Prüfungen: Seed, Ton, Pool, CSV, Outjob
```

API: `GET /api/identities`, `GET /api/identities/:role/pool`,
`POST /api/identities/{compress,outjob,update}`.

## Was FACTORY nicht kann

- **Mehrbenutzerbetrieb:** SQLite und der Daemon sind für einen lokalen Betreiber gedacht. Kein großer Firmenserver mit 400 Leuten und einem gemeinsamen Mauszeiger.
- **Authentifizierung:** Die API bindet standardmäßig an Loopback, hat aber keine Authentifizierung. Nicht öffentlich freigeben.
- **Wahrheit erkennen:** Ein valider Contract beweist, dass die Pflichtfelder da sind. Er beweist nicht, dass der Agent keinen Quatsch erzählt. Diff und Trace prüfen.
- **Wunder-Routing:** Die Scores sind Heuristiken. Ein Modell mit gutem Score kann morgen trotzdem einen schlechten Tag haben.
- **Provider kontrollieren:** Keys laufen ab, Quoten ändern sich, APIs liefern 429. Lokale Modelle sind so schnell wie deine Hardware. Die Factory kann sie anfeuern, aber nicht anschieben.

Kurz gesagt: FACTORY kann Arbeit organisieren, Grenzen durchsetzen und Ergebnisse nachvollziehbar machen. Sie kann keine dumme Antwort in eine gute verwandeln, nur weil sie in einer hübschen JSON-Hülle steckt.

<p align="center">
  <img src="docs/banners/08-orientierung.svg" alt="Kapitel 08: Orientierung" width="100%">
</p>

## Wo liegt was?

- [Das Runtime-Handbuch](factory/README.md) — API, MCP, Datenbank, Provider, Docker und die etwas längere Gebrauchsanweisung.
- [Die internen Hooks](factory/hooks/README.md) — wer was darf und wer besser die Finger davon lässt.
- [Das Leitstand-Design](factory/ui/DESIGN.md) — wie die Oberfläche gedacht ist.
- [Die Stage-Contracts](factory/contracts/stage-1-plan.contract.md) — sieben Contracts mit dem Bühnen-Feld `stageText`.
- [Die Bühnen-Identitäten](factory/identities.csv) — neun Rollen mit Ton, Idle-Satz und Stage-Text als getrackter Seed.
- [Die L4-Seite](factory/ui/l4.html) — die React-Bühne als opt-in Leitstand über `factory/ui-dist/l4-app.js`.
- [Der Factory-Skill](skill/factory-daemon/SKILL.md) — Bedienungsanleitung für Agenten. Ja, auch Roboter brauchen Handbücher.
- [Der Acceptance-Contract](skill/acceptance-contract.md) — was ein Job abliefern muss, bevor er sich auf die Couch legt.
- [Das Gewichtssystem](docs/weights.md) — welche Zahl was bedeutet, wie man Wirkung sieht und was ausdrücklich nicht gewichtet ist.
- [Der Gewichts-Benchmark](docs/benchmarks/weights-benchmark.md) — drei serielle Proben mit echten Jobs: was sich durch Kalibrierung geändert hat und was nicht.
- [Die offene Arbeit](todo.md) — was noch fehlt, der aktuelle Messstand und die ehrlichen Grenzen.
- [Die Meilensteine](MILESTONES.md) — abgeschlossene Aufträge, Belege und die Chronologie als retrospektive Roadmap.
- [Die Kapitel-Banner](docs/banners/build.mjs) — eine Tabelle, ein Template, alle Trenner. Die SVGs sind Generat-Ausgaben; nicht von Hand editieren. `node docs/banners/build.mjs --check` schlägt an, wenn README und Kapiteltabelle auseinanderlaufen.

---

<p align="center">
  <strong>FACTORY</strong><br>
  <sub>Dein Agent sagt „fertig“. FACTORY fragt: „Belege?“</sub>
</p>
