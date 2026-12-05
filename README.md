# Agent Factory

Lokaler Daemon für Agentenjobs: HTTP-API, MCP über stdio, Web-Leitstand, Worker-Pool
(Default 3, bis 8 parallel) und ein Smart Router über getrennte Provider-Key-Pools.
Schwarmläufe leben in Sessions mit Projekt, gewichtetem Kontext und hartem Byte-Budget.
Alle Zustände liegen in **einer SQLite-Datei**; es gibt keine JSON-Sammlung mehr.
Keine Abhängigkeiten außer Node ≥ 24.

Privates Repository: <https://github.com/vannon091118/agent-factory>

Windows-Checkout: `git config core.longpaths true` setzen; zwei UI-Assets unter
`factory/ui/Target_version/` haben sehr lange Dateinamen.

```bash
npm start                 # node factory/server.mjs --ensure
# http://127.0.0.1:7717
npm test                  # 75 E2E + Rotation + State/Runner + neue Ketten gepinnt
npm run test:rotation     # zieht den nächsten Fall über Routing/DB/Session/Mission
npm run test:rotation:self # prüft Zähler, Override, State-Korruption und Fehler-Hook
npm run test:run-all:self # E2E rot -> Rotation startet -> Gesamt-Exit rot
npm run test:routing      # Routing-Matrix, Score-Persistenz, Live-Spread mit Stub
npm run test:sessions     # Budget, Gewichtung, HTTP-Session-API, Orchestrator-Rolle
npm run test:hierarchy    # Orchestrator -> Abteilungsmanager -> Teamlead -> Dev/QA
```

Datenbank: `factory/data/factory.db` (gitignored, WAL, transaktional). Nach einem Absturz
werden Jobs, die beim Start noch liefen, als `failed / exit 99` geschlossen statt ewig zu hängen.
Gelernte Modell-Scores liegen in `model_scores`, Freigaben am Job (`jobs.approvals`).

## Docker

Docker Desktop muss laufen. Das Projekt wird **read-only** nach `/project` gemountet, die
Datenbank liegt im Named Volume `factory-data`, das Container-Rootfs ist read-only,
`cap_drop: ALL`, `no-new-privileges`. Im Projektbaum landet dabei nichts.

```bash
cp factory/.env.docker.example factory/.env.docker   # optional: Keys eintragen
npm run pipeline:docker
```

`npm run pipeline:docker` ist der vollständige Ein-Befehl-Pfad: Er baut das Image aus dem
aktuellen Stand, startet den Stack mit dem Compose-Projekt `agentfactory` auf
`127.0.0.1:7717`, wartet auf den Health-Check und fährt erst dann die Pipeline. Zwei
Checkouts können sich mit `COMPOSE_PROJECT_NAME` und `FACTORY_HOST_PORT` getrennte
Volume-/Port-Namen geben; ohne Override bleiben die festen Defaults. Ein
gestoppter oder entfernter Stack ist kein Sonderfall; der Runner startet ihn selbst.
API und der Fixture-Test laufen im selben Compose-Projekt. Der Test-Agent hat nur
Lesewerkzeuge; die echte Fixture-Prüfung läuft deshalb im Container und muss mit Exit 1
enden. Der Leitstand bleibt danach unter <http://127.0.0.1:7717> offen. Die Rolle `editor`
darf zusätzlich schreiben, im Container scheitert das aber am read-only Mount und wird als
Schreibfehler gemeldet, nicht als Erfolg ausgegeben.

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
eine Freigabe in den laufenden Job. Der Heartbeat läuft ohne zusätzlichen LLM-Call, hält
aber die persistente Rolle `orchestrator` aktiv und schiebt autonome Missionen weiter. Ohne
explizites Job-Modell verteilt der Smart Router Arbeit über **alle** konfigurierten Modelle
der Key-Pools, bis RPM/Latenz oder ein 429 eine andere Route erzwingen (Agnes → NVIDIA →
OpenRouter → Groq). Nach jedem Turn wird das Ergebnis als Score-Vektor pro Aufgabenklasse,
Provider und Modell gespeichert und per EWMA geglättet; Fehlerquote und Token-Hot-Peak
senken den Score schon im nächsten Turn, nicht erst im Dashboard. `GET /api/model-scores`
zeigt den gelernten Stand.

## Sessions und Schwarm

Eine Session bündelt einen Projekt-Schwarmlauf: Name, Projekt, Status und ein hartes
Byte-Budget. In der Oberfläche wählst du sie im Composer; `session` legt eine neue an,
`orchestrator` startet daraus eine autonome Mission. Der flache Batch bleibt als API für
einen externen A-Agenten (`/swarm`), ist aber unter Default B kein UI-Einstieg. Der Batch folgt `config.batch`: viele kleine
`code-researcher` als Kontextsammler, ein `thinker` für die Gesamtentscheidung, kleine
`editor`-Slices und mehrere `crosscheck`-Reviewer. Jeder Job wird über den Smart Router
einem Provider zugeteilt; die Session ist der gemeinsame Rahmen, nicht ein einzelner
Riesenprompt.

Für echte Projektarbeit startet `orchestrator` (Default B) eine **autonome Mission**:
Planung → adversarialer Plan-Review → Implementierung → adversarialer Review → Härtung →
Endabnahme → Push. Jede Stufe ist ein Orchestrator-Job; der Heartbeat startet die nächste
erst, wenn der komplette delegierte Job-Baum terminal und fehlerfrei ist. Der Orchestrator
implementiert nichts selbst, sondern delegiert per
`dispatch_job` an `department-manager`, diese an `team-lead`, Teamleads an
`code-researcher`, `editor`, `crosscheck` oder `test-agent`. Die Hierarchie ist hart
beschränkt: keine Rolle darf Ebenen überspringen, und nur Managerrollen sehen das
Delegationswerkzeug. Jeder Kind-Job trägt `parentId` und bleibt in derselben Session.
Ein Manager, der `complete` meldet, ohne einen Kind-Job zu haben, gilt als ungültig;
identische Delegationen werden dedupliziert, pro Parent sind höchstens 12 Kinder erlaubt.
Als Abnahme zählt nicht nur `exit 0`: jede Stufe braucht einen Contract mit `complete`,
`scope`/`acceptance` und für Implementierung/Review/Härtung/Endabnahme `evidence`; auch die
Kind-Jobs brauchen passende Contracts. Fehlt das, bleibt die Mission mit Grund stehen.
Der Prompt der nächsten Stufe enthält die gesammelten Ergebnisse des kompletten Vorstufen-
Baums (nicht nur den Manager-Contract), damit Implementierung den Plan wirklich erbt.

Nach jedem Lauf schreibt der Daemon eine gewichtete Notiz in `session_notes`. Der nächste
Prompt bekommt nur einen Digest innerhalb von `config.sessionContextBytes`, nie das
Roharchiv; alte Notizen mit geringem Gewicht werden zuerst verdrängt. Zusätzlich wird der
fertige Prompt gegen `contextMaxBytes` hart gekappt und als `context.prompt` getract. Ein
Test prüft, dass Digest und Prompt ihr Budget nie überschreiten und die wichtigste Notiz
überlebt.

`orchestrator` ist eine echte, wählbare Rolle und wird als persistenter Agent geführt:
Eine aktive Instanz, nicht ein neuer Chat pro Batch; der Heartbeat legt sie nach einem
Retirement neu an. `board.checked` akzeptiert die Rolle `orchestrator`; der Dateiname
`orchestrator.mjs` wird als Alias darauf kanonisiert.

Ohne Git-Repo oder ausdrückliche Freigabe endet die Push-Stufe als `blocked`; es gibt keinen
stillen Scheinerfolg und keinen Push aus dem Modell. Ein externer A-Agent kann per MCP eine
Session (`factory_session`) und danach eine Mission (`factory_mission`) starten; er ersetzt
den persistenten Orchestrator nicht. Im UI ist unter Default B nur der Orchestrator wählbar,
alle anderen Agenten entstehen als Kinder-Jobs.

API: `GET/POST /api/missions`, `GET /api/missions/:id` (Stufenstand und blockierter Push),
`GET/POST /api/sessions`, `GET /api/sessions/:id`, `POST /api/sessions/:id/close`,
`POST /api/sessions/:id/swarm` mit `{goal, collectors?, thinkers?, editors?, reviewers?}`
oder `{goal, hierarchical:true}` für den Orchestrator-Pfad.
Jobs nehmen optional `sessionId`; unbekannt oder geschlossen wird mit HTTP 400 abgewiesen.
Ein Schwarm auf eine geschlossene Session liefert HTTP 409.

## Testrotation

`npm test` läuft über `verify.mjs`: E2E plus Rotationsfall, danach der State-/Runner-
Selbsttest und die drei neuen Ketten zusätzlich gepinnt (Session-Budget, Compression,
429-Fallback). Die Rotation zieht pro Lauf einen von neun Fällen:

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
- [factory/ui/DESIGN.md](factory/ui/DESIGN.md) — Gestaltung des Leitstands
- [todo.md](todo.md) — ehrlicher Stand inklusive offener Roadmap für Capability-Registry,
  adaptive Kompression und das persistente Büro
- [skill/factory-daemon/SKILL.md](skill/factory-daemon/SKILL.md) — wie Agenten den Daemon benutzen

Rollen und Verträge liegen in `factory/`, die Skills in `skill/`. Die alte Runtime ist entfernt.
