# Agent Factory

Lokaler Daemon für Agentenjobs: HTTP-API, MCP über stdio, Web-Leitstand, Worker-Pool
(Default 3, bis 8 parallel) und ein Smart Router über getrennte Provider-Key-Pools.
Schwarmläufe leben in Sessions mit Projekt, gewichtetem Kontext und hartem Byte-Budget.
Alle Zustände liegen in **einer SQLite-Datei**; es gibt keine JSON-Sammlung mehr.
Keine Laufzeit-Abhängigkeiten außer Node ≥ 24; der Browser-E2E nutzt `@playwright/test`
und Chromium als Dev-Werkzeuge.

Privates Repository: <https://github.com/vannon091118/agent-factory>

Windows-Checkout: `git config core.longpaths true` setzen; zwei UI-Assets unter
`factory/ui/Target_version/` haben sehr lange Dateinamen.

```bash
npm install               # einmalig: Playwright-Testabhaengigkeit
npm run test:ui:install   # einmalig: Chromium fuer den UI-E2E
npm start                 # node factory/server.mjs --ensure
# http://127.0.0.1:7717
node --version            # >= 24: db.mjs prueft vor dem Import und meldet eine fehlende Version klar
npm test                  # nativ gruen: Hooks, Domaene, Release, Release-API, E2E, Rotation und Selbsttests; Docker-Faelle ehrlich SKIP
npm run test:docker       # ein rotierender Nutzer-E2E im echten Docker-Container
npm run test:docker:all   # alle acht Docker-Faelle + Leer-Katalog; lokal, nichts erzwingt sie
npm run test:docker:only  # nur die Containerfaelle, ohne den nativen Block zu wiederholen
npm run test:rotation     # zieht den nächsten Fall über Routing/DB/Session/Mission
npm run test:rotation:self # prüft Zähler, Override, State-Korruption und Fehler-Hook
npm run test:run-all:self # E2E rot -> Rotation startet -> Gesamt-Exit rot
npm run test:routing      # Routing-Matrix, Score-Persistenz, deterministischer Stub-Spread
npm run test:sessions     # Capability-Registry, Budget, HTTP-Session-API, Orchestrator-Rolle
npm run test:capabilities # Context/Output/Trust/Expiry und persistenter Registry-Snapshot
npm run test:hooks        # interne Guards, Rollenrechte, Job-Templates, IDE-Adapter
npm run test:hierarchy    # Orchestrator -> Abteilungsmanager -> Teamlead -> Dev/QA
npm run test:domain       # reine Domänenschicht: Jobs, Events, Schwarm, Contract
npm run test:release      # Release-Gate mit temporärem Repo: Diff, Evidenz, Commit/Push, Hintergrund, Autonomie
npm run test:release:api  # echter Daemon + Chromium: Release-Routen, Modal oeffnen, Push-Klick, Assets
npm run test:delegation   # Heartbeat-Wake und vierstufige Delegationskette
```

Datenbank: `factory/data/factory.db` (gitignored, WAL, transaktional). Nach einem Absturz
werden Jobs, die beim Start noch liefen, als `failed / exit 99` geschlossen statt ewig zu hängen.
Gelernte Modell-Scores liegen in `model_scores`, Capability-Fakten getrennt davon in
`model_capabilities`; Freigaben stehen am Job (`jobs.approvals`).

## Docker

Docker Desktop muss laufen. Das Projekt wird **read-only** nach `/project` gemountet, die
Datenbank liegt im Named Volume `factory-data`, das Container-Rootfs ist read-only,
`cap_drop: ALL`, `no-new-privileges`. Fuer echte Editor-Aenderungen gibt es den
separaten, explizit schreibbaren Workspace `E` (`factory/workspaces/edit`, im Container
`/workspaces/edit`); `W` bleibt read-only. Im Projektbaum landet dabei nichts.

Im Browser immer **`http://127.0.0.1:7717/`** öffnen. `0.0.0.0` ist nur die Bind-Adresse
im Container und keine gültige Browseradresse; Chrome/Edge melden dort zu Recht
`ERR_ADDRESS_INVALID`.

```bash
cp factory/.env.docker.example factory/.env.docker   # optional: Keys eintragen
npm run test:ui:install                             # einmalig: Chromium fuer den UI-E2E
npm run pipeline:docker
```

Ein frisches `docker compose -f factory/docker-compose.yml up -d --build daemon` startet
ohne zusaetzliche Variablen unter dem Default-Projekt `agentfactory`; fuer getrennte
Checkouts weiterhin `COMPOSE_PROJECT_NAME` und `FACTORY_HOST_PORT` setzen.

`npm run test:docker` ist der Einzelfall-Nutzerpfad, nicht die Pipeline: Es baut den Container aus
dem aktuellen Stand, wartet auf `/api/health` mit `source=docker`, prüft UI und Module und
spielt **einen** von fünf rotierenden Fällen durch: Session+Job+Routing, Schwarm-Batch,
Mission mit Kindjob, einen sichtbaren UI-/Playwright-Pfad mit Projektfeld oder den
Workspace-Fall mit echter W-Auswahl, Session-Bindung und Job-Drawer inklusive
Routing-Strom. Der sechste Fall (Mehrturn-Fallback mit echtem Provider-429) und der
neue siebte Fall (Contract v1/v2 mit Routing-Fallback) sowie der achte Fall
(Orchestrator-Tool-Batch mit zwei Kindern) sind aus der ungepinnten
Fünf-Fall-Rotation ausgeschlossen; der Standardlauf pinnt alle drei, direkt per ID sind
sie ebenfalls startbar. Der Host-Stub läuft auf
`0.0.0.0`, der Container erreicht ihn über `host.docker.internal`; echte Provider-Keys
werden im Override geleert, `FACTORY_WORKERS=1`. Das Compose-Projekt wird pro Lauf
neu generiert und im `finally` mit `down -v` entfernt; ein detached Watchdog räumt
zusätzlich auf, wenn der Node-Prozess hart beendet wird. Der Live-Key geht nur über die
Compose-Prozessumgebung und steht nicht in der Override-Datei. `FACTORY_DOCKER_E2E=0` ist
ohne Docker bleibt der native Lauf grün und druckt `SKIP docker_e2e`; die Containerfälle laufen lokal, niemand erzwingt sie. **GitHub Actions laufen auf diesem Account nicht** — es gibt keinen Workflow. Das Pflichtgate ist `npm test` plus der Pre-Push-Hook: einmalig `npm run hooks:install`, danach blockt jeder Push ohne grünen Lauf.
`FACTORY_DOCKER_E2E_CASE=0..7`
oder eine Fall-ID pinnt einen Fall. Der Zähler liegt in einer SQLite-Datei unter
`os.tmpdir()`, nicht im Repo.

`npm run test:docker:all` führt dagegen alle neun Rotationsfälle und alle acht Docker-Fälle plus den
echten Leer-Katalog-Fall in einem Durchgang aus. Die Fälle werden dafür nur gepinnt;
Fall-IDs, Compose-Projekte und Ports bleiben die bestehenden; der neue Contract-Fall
und der Batch-Tool-Fall haben eigene IDs und je ein pro Lauf erzeugtes Compose-Projekt.

`FACTORY_DOCKER_E2E_LIVE=1` nutzt den NVIDIA-Key aus `factory/.env` bzw. der Umgebung
und fährt denselben Session-/Job-Pfad gegen `integrate.api.nvidia.com`; der Key wird nur
als Prozessumgebung an Compose übergeben, nicht in die Override-Datei geschrieben. Der Live-Fall
akzeptiert einen formal gültigen Contract mit `partial`, weil das Modell den Prüfauftrag
auch ehrlich als unvollständig bewerten darf. Für den sichtbaren UI-Fall wird
`@playwright/test` als Dev-Abhängigkeit genutzt; der Browser wird einmalig mit
`npm run test:ui:install` installiert, weil `npm install` ihn nicht mitbringt.

`npm run test:docker:empty` startet einen eigenen, nicht rotierenden Stack mit leerer
Workspace-Registry (`FACTORY_WORKSPACES=""`) und prüft im echten Browser die eine
deaktivierte, ehrliche Option sowie die leere `/api/workspaces`-Antwort ohne Host-Pfade.

Der Workspace `W` ist ein eigener read-only Mount: Default
`factory/workspaces/W` im Container unter `/workspaces/W`, konfigurierbar über
`FACTORY_WORKSPACE_W_DIR` (Host-Pfad) und `FACTORY_WORKSPACES` (Name=Container-Pfad).
`E` wird separat über `FACTORY_EDIT_WORKSPACE_DIR` gemountet und mit dem Suffix `|rw`
explizit als schreibbar konfiguriert; ohne diesen Eintrag bleibt jeder Workspace
read-only. Die UI liest die erlaubte Liste über `GET /api/workspaces`; ein Request kann
nur den Namen wählen, nie einen Pfad. Ist kein nutzbarer Workspace konfiguriert, zeigt
die Auswahl das ehrlich an und bietet keinen Fake-Eintrag.
`GET /api/workspaces` liefert bei leerer Konfiguration zusätzlich den festen,
host-pfadfreien `reasonCode: "keine_konfiguration"`; nicht nutzbare Einträge tragen
ihren eigenen festen Grund (`nicht_erreichbar`, `nicht_read_only` usw.).

Selbstreparatur ist bewusst eng: `test-agent` bekommt nur nach einer expliziten
Job-Freigabe `test-exec` die Werkzeuge `node-check` oder `node-test` ueber `run_test`.
Der Testlauf sieht eine Kopie des Workspaces ohne `.env`, Secrets, Git-Historie,
Datenbank und `node_modules`; `node-test` laeuft mit Node-Permission-Sandbox. Manager
duerfen mit `release_job` nur direkte Kinder derselben Session freigeben und mit
`repair_job` nur fehlgeschlagene direkte Kinder als neuen Job mit `replaces_job_id`
anlegen. Es gibt keinen allgemeinen Shell-Zugriff und keinen stillen Retry.

`npm run pipeline:docker` ist der vollständige Ein-Befehl-Pfad: Er baut das Image aus dem
aktuellen Stand, startet den Stack mit dem Compose-Projekt `agentfactory` auf
`127.0.0.1:7717`, wartet auf den Health-Check und fährt erst dann die Pipeline. Zwei
Checkouts können sich mit `COMPOSE_PROJECT_NAME` und `FACTORY_HOST_PORT` getrennte
Volume-/Port-Namen geben; ohne Override bleiben die festen Defaults. Ein
gestoppter oder entfernter Stack ist kein Sonderfall; der Runner startet ihn selbst.
API und der Fixture-Test laufen im selben Compose-Projekt. Der Test-Agent hat
Lesewerkzeuge und das freigabepflichtige `run_test`; die echte Fixture-Prüfung läuft im
Container und muss mit Exit 1 enden. Der Leitstand bleibt danach unter
<http://127.0.0.1:7717> offen. Die Rolle `editor` darf zusätzlich schreiben, im Container
nur im explizit gebundenen Workspace `E`; gegen `W` wird der Fehler gemeldet, nicht als
Erfolg ausgegeben.

MCP separat, gegen den bereits laufenden Stack:

```bash
COMPOSE_PROJECT_NAME=agentfactory docker compose -f factory/docker-compose.yml --profile mcp run --rm -T mcp
```

- Oberfläche: <http://127.0.0.1:7717> (nur Loopback veröffentlicht; der Pipeline-Runner bindet fest an diesen Port). Der Leitstand aktualisiert per Polling, nicht per EventSource; `/api/events` bleibt als SSE-Endpunkt für externe Clients.
- MCP-Client:
  ```json
  { "mcpServers": { "factory": {
    "command": "docker",
    "env": { "COMPOSE_PROJECT_NAME": "agentfactory" },
    "args": ["compose", "-p", "agentfactory", "-f", "factory/docker-compose.yml", "--profile", "mcp", "run", "--rm", "-T", "mcp"]
  } } }
  ```
  Arbeitsverzeichnis muss dieses Projekt sein. Der `mcp`-Service teilt den Netzwerk-Namespace
  des Daemons, `127.0.0.1:7717` ist für ihn also der Daemon.
- Keys: entweder in `factory/.env.docker` (wird nur in den Container gereicht) oder in
  `factory/.env` — die Datei wird read-only mitgemountet. Zusätzlich liest der Daemon
  Docker-Secrets unter `/run/secrets/<ENV_NAME>` (eine Datei pro Variable); Compose
  mountet `factory/secrets` read-only dorthin. Schlüssel bleiben serverseitig; nach
  außen gehen nur Name, Quelle und Anzahl.
- Provider: im Leitstand auf **konfiguration** klicken. Die Auswahl kommt aus
  `factory/providers/index.json`; NVIDIA bleibt Default, Agnes (512K, zwei Keys),
  OpenRouter/Groq/Gemini sind die
  echten Free-Tier-Optionen, Cerebras ist nur ein 30-Tage-Trial, Mistral/Together sind
  kostenpflichtig, GitHub Models ist retired, Ollama/LM Studio laufen keylos. Der aktive
Provider wird über `FACTORY_PROVIDER` im Overlay gesetzt; Modell und Base-URL kommen aus
  dem Template. Jeder Provider hat einen eigenen Key-Pool; ein Groq-Job sieht keinen
  NVIDIA-Key. Die Oberfläche schreibt nur ins Overlay (`/data/env`), nie in `factory/.env`;
  ein Test holt die Modellliste und setzt genau ein Completion-Token gegen das gewählte
  Provider-Template ab (Prompt-Tokens zählen mit). Das Urteil hängt am authentifizierten
  Chat-Call, weil `/models` bei NVIDIA auch ohne Key 200 liefert. Werte stehen weder in der
  Antwort noch im Trace.

Das Board ist der zweite Speicher neben der Queue: jeder Lauf schreibt vor dem Start
`agent_status=working` und am Ende den `CONTRACT.board`-Status (offene Aufgaben, bekannte
Probleme, geprüfte Rollen, Handoff). Der nächste Prompt liest den Status aller Agenten und
die offenen Threads; bei leerem Board steht das ausdrücklich im Prompt. Während eines
mehrstufigen Tool-Laufs werden neue Board-Beiträge und Freigaben vor dem nächsten
Modellschritt eingespielt, nicht erst im Folgejob; `POST /api/jobs/:id/release` schiebt
eine Freigabe in den laufenden Job, `{scope:"test-exec"}` schaltet `run_test` für einen
Test-Agenten frei. Der Heartbeat läuft ohne zusätzlichen LLM-Call, hält
die persistente Rolle `orchestrator` aktiv und schiebt autonome Missionen weiter. Ein
Manager, der auf seinen Kind-Baum wartet, belegt keinen Worker: sein Job steht auf
`waiting`, sein Agent auf `idle`, und der Heartbeat weckt ihn bei Kind-Aktivität. Der
schnelle Pfad weckt direkt nach dem letzten Kind-Ende; der Beat ist Keepalive,
Sicherheitsnetz und Zustandsanzeige. `GET /api/status` zeigt dafür `waitingJobs` und
`managerHeartbeat` (Orchestrator, letzte Aktivität, geweckte Manager). Ohne
aktive Manager-Kette weckt ein an den Orchestrator adressierter Board-Ping einen
expliziten Wake-Job, sofern eine aktive Session existiert; ohne Session wird der Skip
getract statt einen Manager ohne Delegationsziel zu starten. Kommt der Ping waehrend einer
aktiven Kette, bleibt er als Pending liegen und wird nach deren Ende erneut versucht,
statt im Event-Cursor zu verschwinden. `config.delegationWaitTimeoutMs` ist standardmaessig
`0` (kein Abbruch); ein Wert > 0 beendet einen haengenden Manager nach dieser Zeit sichtbar
`blocked / exit 96`, die Kinder laufen weiter und der Baum bleibt lesbar. Ein spaeterer
erfolgreicher Job derselben Rolle unter demselben Parent gilt nur dann als Reparatur,
wenn er den Fehlversuch per `replaces_job_id` ausdruecklich referenziert: der alte Fehler
bleibt im Trace sichtbar, blockiert den finalen `complete`-Contract aber nicht mehr.
Der Delegationstest killt den Daemon mit `SIGKILL`, startet ihn auf derselben SQLite-DB
neu und beweist, dass `job_waits` und der Manager-Agent den Neustart ueberleben; ein
queued Kind laeuft danach weiter und weckt den Root bis zum gueltigen Contract. Derselbe
Testlauf fordert bei `maxDelegationRounds=2` drei Runden an und endet `blocked/96` mit
Limit-Grund und passendem Agentenstatus. Ohne explizites Job-Modell verteilt der Smart
Router Arbeit über **alle** konfigurierten Modelle
der Key-Pools, bis RPM/Latenz oder ein 429 eine andere Route erzwingen (Agnes → NVIDIA →
OpenRouter → Groq). Nach jedem Turn wird das Ergebnis als Score-Vektor pro Aufgabenklasse,
Provider und Modell gespeichert und per EWMA geglättet; Fehlerquote und Token-Hot-Peak
senken den Score schon im nächsten Turn, nicht erst im Dashboard. `GET /api/model-scores`
zeigt den gelernten Stand.

## Sessions und Schwarm

Eine Session bündelt einen Projekt-Schwarmlauf: Name, Projekt, Status und ein hartes
Byte-Budget. Im Composer trägst du das Projektlabel direkt in das Feld
`Projekt / Session-Label` ein (Vorschläge kommen aus vorhandenen Sessions); `session` legt
eine benannte Session an. Fehlt eine Session, legt `einreihen` sie beim Start der Mission
automatisch aus diesem Projektfeld an, statt den Nutzer mit einem Pflichtdialog zu
blockieren. Das Projekt ist ein Session-Label; der tatsächliche Workspace ist der im
Composer gewählte read-only Mount oder ohne Auswahl `/project`. `orchestrator` startet daraus eine autonome Mission. Der
Schwarm-Knopf schickt die gewählte Rolle mit: `orchestrator` startet den persistenten Wurzel-Run, die flache Batch-Variante bleibt als API für einen externen A-Agenten erreichbar. Der Batch folgt `config.batch`: viele kleine
`code-researcher` als Kontextsammler, ein `thinker` für die Gesamtentscheidung, kleine
`editor`-Slices und mehrere `crosscheck`-Reviewer. Jeder Job wird über den Smart Router
einem Provider zugeteilt; die Session ist der gemeinsame Rahmen, nicht ein einzelner
Riesenprompt.

Für echte Projektarbeit startet `orchestrator` (Default B) eine **autonome Mission**:
Planung → adversarialer Plan-Review → Implementierung → adversarialer Review → Härtung →
Endabnahme → Push. Jede Stufe ist ein Orchestrator-Job; der Heartbeat startet die nächste
erst, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist. Ein wartender
Manager ist weder terminal noch ein Arbeiter: er hält die Stufe offen und belegt keinen
Worker. Der Orchestrator implementiert nichts selbst, sondern delegiert per
`dispatch_job` an `department-manager` (in Zerlegungsstufen zusätzlich an `thinker` und
`atomizer`); Abteilungsmanager delegieren an `team-lead`, `red-team` oder
`static-analyst`, Teamleads an `code-researcher`, `code-searcher`, `editor`,
`crosscheck`, `static-analyst`, `test-agent` oder `compress`. Die Ebenen bleiben hart
beschränkt — keine Rolle springt eine Ebene —, aber die Spezialisten, für die es Prompts
gibt, sind auch erreichbar. Vorher waren 21 von 28 Rollen im Baum nicht ansprechbar,
inklusive `red-team`: eine Stufe namens "adversarialer Review" lief durch dieselbe
Rollenmenge wie die Implementierung, und der Prüfer nahm die Arbeit seines eigenen
Auftraggebers ab. `gate`, `preflight`, `publish` und `harden` bleiben bewusst außerhalb:
ihre Rollenprofile sagen "kein Ausführungswerkzeug", sie würden im Baum per Definition
`blocked` zurückgeben. Neben dem Einzelaufruf kann eine Managerrolle mit
`dispatch_jobs` 1–12 Kindjobs in **einem** Tool-Call anlegen; der Batch wird vor
dem ersten Insert vollständig validiert und danach in einer `BEGIN IMMEDIATE`-
Transaktion atomar geschrieben; auch parallele Batches können den 12er-Deckel
nicht gemeinsam überschreiten. Ist ein
Eintrag ungültig, wird kein einziger Job des Batches angelegt. Jeder Kind-Job trägt
`parentId` und bleibt in derselben Session.
Ein Manager, der `complete` meldet, ohne einen Kind-Job zu haben, wird im selben
Modell-Loop zur Delegation gezwungen; erst danach wird sein Contract akzeptiert. Ein
Manager mit laufenden Kindern gibt seinen Worker frei und wird nach dem letzten
Kind-Ende mit den Ergebnissen erneut aufgenommen. Die Delegationsschleife ist auf
`config.maxDelegationRounds` (Default 10) begrenzt; danach endet sie sichtbar als
`blocked`, nicht als stiller Erfolg. Ein fehlgeschlagenes Kind lässt sich nur durch einen
Reparaturjob mit explizitem `replaces_job_id` ersetzen; ein beliebiger späterer Job
derselben Rolle verdeckt den Fehler nicht. Identische Delegationen werden dedupliziert,
pro Parent sind höchstens 12 Kinder erlaubt.
Als Abnahme zählt nicht nur `exit 0`: jede Stufe braucht einen Contract mit `complete`,
`scope`/`acceptance` und für Implementierung/Review/Härtung/Endabnahme `evidence`; auch die
Kind-Jobs brauchen passende Contracts. Fehlt das, bleibt die Mission mit Grund stehen.
Der Prompt der nächsten Stufe enthält die Ergebnisse des Vorstufen-Baums (nicht nur den
Manager-Contract), damit Implementierung den Plan erbt — aber gedeckelt: 1600 Zeichen pro
Kind, 8000 insgesamt. Was nicht hineinpasst, wird als ausgelassen markiert und ist per
`read_job_result` vollständig nachladbar — auch tiefer im eigenen Auftragsbaum, nicht nur
als direktes Kind. Stilles Abschneiden gibt es nicht mehr.

Nach jedem Lauf schreibt der Daemon eine gewichtete Notiz in `session_notes`. Der nächste
Prompt bekommt nur einen Digest innerhalb von `config.sessionContextBytes`, nie das
Roharchiv; alte Notizen mit geringem Gewicht werden zuerst verdrängt. Zusätzlich wird der
fertige Prompt gegen das Modellbudget gekappt: Kopf und Ende bleiben, die Mitte wird mit
Marker entfernt, und der Originalkontext bleibt in der Datenbank stehen (vorher
überschrieb `slice(-keep)` ihn dauerhaft). Der Resume-Bericht liegt im selben Budget wie
der Prompt; vorher lief die Overflow-Prüfung davor und der Bericht kam ungeprüft obendrauf.
Alles wird als `context.prompt` getract. Ein Test prüft, dass Digest und Prompt ihr Budget
nie überschreiten und die wichtigste Notiz überlebt.

### Nutzerkanal im Idle

Ein Manager, der auf Kinder wartet, hat keinen Modell-Loop. Nachrichten an ihn werden
deshalb in `job_inbox` persistiert und beim nächsten Resume als eigene User-Message
zugestellt — vor dem Delegationsbericht, nicht danach. Ein laufender Manager bekommt sie
über den Schritt-Hook mitten in den Lauf. Der Heartbeat weckt einen wartenden Manager, sobald ein Mensch in irgendeinem
Board-Thread antwortet — auch im Thread eines Kindes, denn dort antwortet er — oder ein
Agent ihn adressiert (Thread-Rolle `orchestrator` oder Mention). Ein Agent-Kommentar ohne
Adressierung weckt nicht: jeder Job kommentiert beim eigenen Ende in seinen eigenen
Thread, das wäre eine Selbstweck-Schleife. Solange noch Kinder laufen, bleibt die
Nachricht liegen und wird mit deren Ergebnis zusammen zugestellt
(`POST /api/jobs/:id/message`). Vorher zählte `waiting` als aktive Manager-Kette: der Ping
wurde geparkt, der Resume-Prompt enthielt nur Kind-Ergebnisse, und der Nutzer hörte bis
zum Missionsende nichts.

Der Scope ist ein versioniertes Feld der Mission, kein eingefrorener Satz:
`PATCH /api/missions/:id` mit `{scope, acceptance, note}` erhöht `revision`, schreibt
einen Zwischenbericht und **verwirft die Arbeit unter der alten Revision**: der aktive
Stufenjob wird abgebrochen (kaskadierend auf seine Kinder), und sobald er terminal ist,
reiht der Heartbeat die Stufe unter der neuen Revision frisch ein. Aus `blocked` heraus
wird ein noch lebender Stufenjob ebenfalls verworfen; ein laufender Provider-Call wird
dabei nicht abgeschnitten — der Job endet am nächsten Schritt als `cancelled`, und genau
darauf wartet die Neuplanung (mit Stillstandsbericht, falls es dauert). Die Neuplanung
hängt damit nicht mehr daran, ob das Modell von selbst neu delegiert. Jede Stufe sieht
`SCOPE (Revision n)` und `ABNAHME` im Prompt. `POST /api/missions/:id/resume` bleibt für
den Fall, dass man nur fortsetzen will.

Zwischenberichte sind Pflicht, nicht Kür: Manager haben `report_progress` und sollen es
mindestens einmal pro Stufe nutzen — sobald ein Kind terminal ist oder ein Blocker
autfällt. Berichte landen in `mission_reports`, sind über `GET /api/missions/:id` abrufbar
und im UI-Panel *Mission* sichtbar. Ein Watchdog schreibt nach
`config.missionStageStallMs` (Default 20 Minuten) einen Stillstandsbericht mit Stufendauer,
Jobzustand und Zahl aktiver Kinder. `POST /api/jobs/:id/cancel` beendet queued/waiting
sofort; ein laufender Job bekommt ein Abbruchflag, beendet sich nach dem nächsten Schritt
als `cancelled` (exit 98) und zählt nicht als Abnahme.

`orchestrator` ist eine echte, wählbare Rolle und wird als persistenter Agent geführt:
Eine aktive Instanz, nicht ein neuer Chat pro Batch; der Heartbeat legt sie nach einem
Retirement neu an und weckt wartende Manager aus `idle`, sobald Kind-Aktivität vorliegt.
`board.checked` akzeptiert die Rolle `orchestrator`; der Dateiname
`orchestrator.mjs` wird als Alias darauf kanonisiert.

Die Push-Stufe ist kein Modelljob mehr. Sobald der komplette Missionsbaum terminal und
fehlerfrei ist, friert die Runtime `diff`, Diffstat, Branch/Remote, Jobzahl und eine
einzeilige Destill-Evidenz sowie einen Snapshot-Hash als persistentes **Release** ein.
Die Mission steht dann auf `awaiting_release`; das UI öffnet das Release-Fenster mit Diff
und Evidenz, der Header-Knopf `Freigaben` holt ältere offene Releases zurück. Ein Klick
approved explizit `commit`/`push` und optional `PR`/`Merge`; die Git-Ausführung bleibt
serverseitig, `gh` wird für PR/Merge vorausgesetzt. Vor dem Commit wird HEAD/Branch/Remote
und der Arbeitsbaum erneut gegen den eingefrorenen Snapshot geprüft; ein zwischenzeitlicher
Wechsel blockiert und verlangt `Stand neu einlesen`. Commits laufen mit der Identität
`VANNON091118`; PR-Bodies enthalten Evidenz, Scope, Schritte und Diffstat. Ohne Repo, Remote
oder bei geschützten Pfaden bleibt das Release ehrlich `blocked` und zeigt den Grund. Nach
einem menschlichen Push oder PR laufen Destillationsnotiz, gewichtetes Self-Improvement und
Cleanup/Tree-Validierung parallel im Hintergrund; der Cleanup startet keine Tests und
entfernt die bekannten Test-/Release-Temp-Ordner (abschaltbar über `cleanupTmp`).

Der Modus ist konfigurierbar: `manual` verlangt den Klick für den Push; `autonomous` darf
auf einem Arbeitsbranch (nicht `main`) automatisch pushen, wartet danach aber auf den
menschlichen PR-Button. Der globale Ton (`sachlich`, `knapp`, `sarkastisch`) steuert die
Destill-Evidenz und ist pro Release änderbar.

Ein externer A-Agent kann per MCP eine Session (`factory_session`) und danach eine Mission
(`factory_mission`) starten; er ersetzt den persistenten Orchestrator nicht. Im UI ist
unter Default B nur der Orchestrator wählbar, alle anderen Agenten entstehen als Kinder-Jobs.

API: `GET/POST /api/missions`, `GET /api/missions/:id` (Stufenstand, Scope-Revision,
Zwischenberichte und Release-Gate), `PATCH /api/missions/:id` (Scope/Acceptance),
`POST /api/missions/:id/resume`, `POST /api/jobs/:id/message`, `POST /api/jobs/:id/cancel`,
`GET/POST /api/releases/config`, `GET /api/releases`, `POST /api/releases/prepare`,
`GET /api/releases/:id`, `POST /api/releases/:id/approve`, `POST /api/releases/:id/tone`,
`GET/POST /api/sessions`, `GET /api/sessions/:id`, `POST /api/sessions/:id/close`,
`POST /api/sessions/:id/swarm` mit `{goal, collectors?, thinkers?, editors?, reviewers?}`
oder `{goal, role:"orchestrator"}` / `{goal, orchestrator:true}` für den persistenten
Orchestrator-Run; `hierarchical:true` bleibt als Alias erhalten.
Jobs nehmen optional `sessionId`; unbekannt oder geschlossen wird mit HTTP 400 abgewiesen.
Ein Schwarm auf eine geschlossene Session liefert HTTP 409.

`npm run test:delegation` prüft den Heartbeat-Wake ohne Worker: ein wartender Manager
bleibt bei laufendem Kind `idle`, wird nach `job.end` vom Beat geweckt und wechselt auf
`working`; der Wait-Kontext bleibt bis zum finalen Contract. Danach läuft eine echte
vierstufige Kette Orchestrator → Abteilungsmanager → Teamlead → Editor über die HTTP-API
gegen einen Stub, inklusive Resume-Contract, `job.waiting`/`manager.wake`-Spuren und dem
Fall „Manager liefert `complete` ohne Kind“: Der Contract wird im selben Loop abgelehnt
und der Manager muss delegieren. Der Test läuft bewusst ohne echte Provider-Keys.

## Testrotation

`npm test` läuft über `verify.mjs`: E2E plus **alle neun** Rotationsfälle, danach der
State-/Runner-Selbsttest; die Docker-Fälle laufen nur mit `--docker` bzw.
`FACTORY_DOCKER_E2E=1` (`npm run test:docker:all`) und nennen sich sonst
ehrlich `SKIP docker_e2e`. `npm run test:docker` bleibt der direkte Einzelfall-Lauf und zieht pro
Aufruf einen von neun Fällen:

- Hot-Peak plus Provider-Pin plus Job-Persistenz.
- Provider-Pin mit zweitem Modell und Job-Session.
- Hierarchie-Dedupe über zwei Ebenen mit `parent_id` des Großkindes.
- Mission-Handoff mit Contract-Gate und fehlendem-Contract-Negativfall.
- Echter Daemon: Session und Mission per HTTP, sieben Stufen.
- Session-Budget: gewichtete Notizen werden verdrängt, Digest und Rebudget bleiben
  innerhalb des Budgets, der Job hängt an der Session.
- Compression/Rebudget: Modellfenster senkt das Session-Budget, wichtige Notiz überlebt,
  Prompt-Kompression bleibt unter dem Byte-Deckel.
- 429-Fallback: echter Daemon mit Stub, NVIDIA liefert 429, Agnes übernimmt, Provider und
  Modell landen im persistierten Job, NVIDIA wird als Fehler gescort.
- Blockiertes Kind blockiert die Mission über den Baumfehler.

`FACTORY_TEST_CASE=0..8` pinnt einen Fall; `FACTORY_TEST_CASE_ID=session-budget-rebudget`
(oder eine andere Fall-ID) ist die stabile Alternative ohne Indexkopplung. Der Zustand liegt in einer checkout-spezifischen
SQLite-Datei außerhalb `factory/test/.tmp`; `BEGIN IMMEDIATE` serialisiert Läufe, der Zähler
rückt erst nach Erfolg weiter. `test:rotation:self` prüft Zähler, Override, absichtlichen
roten Fall, kaputten State (Exit ungleich 0 statt still Fall 0) und den Fehler-Hook für die
drei neuen Fälle. `test:run-all:self` beweist per Fake-Skripten, dass die Rotation auch bei
rotem E2E startet und der Gesamt-Exit dann ungleich null ist.

## Läufe vergleichen

Jeder Daemonstart schreibt einen Eintrag in `runs` (`source=host` oder `source=docker`).
`GET /api/runs` bzw. das MCP-Tool `factory_runs` zeigt Start, Ende, PID und Jobzahl.
Für einen direkten Vergleich beide Prozesse auf **dieselbe** DB zeigen lassen
(`FACTORY_DB` auf dem Host, Bind-Mount im Container) — dann stehen Host- und Containerläufe
in einer Tabelle. Standardmäßig bleiben sie getrennt, damit nichts vermischt wird.

## Dokumentation

- [factory/README.md](factory/README.md) — API, MCP, Persistenz, Grenzen, Sessions
- [factory/hooks/README.md](factory/hooks/README.md) — interne Guards und optionaler IDE-Adapter
- [factory/ui/DESIGN.md](factory/ui/DESIGN.md) — Gestaltung des Leitstands
- [todo.md](todo.md) — ehrlicher Stand: Capability-Registry ist implementiert; offen
  bleiben semantische adaptive Kompression, Embedding/Rerank und das persistente Büro
- [skill/factory-daemon/SKILL.md](skill/factory-daemon/SKILL.md) — wie Agenten den Daemon benutzen

Rollen und Verträge liegen in `factory/`, die Skills in `skill/`. Die alte Runtime ist entfernt.
