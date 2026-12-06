# FACTORY

<p align="center">
  <strong>Arbeit bekommt einen Trace. Das Universum bleibt unbeeindruckt.</strong><br>
  <sub>Eine lokale Agenten-Runtime für Menschen, die Belege lieber sehen als Selbstbewusstsein.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D24-339933?logo=node.js&logoColor=white" alt="Node.js 24 oder neuer">
  <img src="https://img.shields.io/badge/state-SQLite%20%2B%20WAL-003B57?logo=sqlite&logoColor=white" alt="SQLite mit WAL">
  <img src="https://img.shields.io/badge/interfaces-HTTP%20%2B%20MCP-6f42c1" alt="HTTP und MCP">
  <img src="https://img.shields.io/badge/runtime-local--first-24292f" alt="Local first Runtime">
  <img src="https://img.shields.io/badge/version-0.2.0-blue" alt="Version 0.2.0">
</p>

> [!IMPORTANT]
> **FACTORY ist eine lokale Agenten-Kommandozentrale.** Sie betreibt einen persistenten Daemon, eine Job-Queue, ein Rollensystem, Provider-Routing, Sessions, Traces und einen Web-Leitstand. Standardadresse: `127.0.0.1:7717`.
>
> FACTORY besitzt kein Bewusstsein, keine Karriereambitionen und keinen Generator für Motivationssprüche. Job-IDs kann sie sich merken.

## Die Persönlichkeit

FACTORY ist der Schichtleiter, der jede denkbare Variante von „fertig“ erlebt hat und erst glaubt, wenn der Contract die Prüfung überlebt.

Ein Agent kann brillant, verwirrt, rate-limited oder selbstbewusst falsch liegen. Die Runtime protokolliert den Ablauf, begrenzt die Werkzeuge jeder Rolle, hält Fehlversuche sichtbar und gibt dem nächsten Lauf den Kontext, der tatsächlich ins Budget passt.

**Der Nutzer besitzt Ziel, Workspace, Provider-Keys und Freigaben. FACTORY verwaltet Queue und Belege.**

Das Betriebsprinzip:

> **Ein Ergebnis ohne Scope, Abnahme und Evidenz ist eine Geschichte. Geschichten sind billig.**

## Warum noch ein Agentensystem?

Eine typische Multi-Agent-Demo sieht ungefähr so aus:

`Prompt → Coordinator → Rollen mit Namen → Tool-Aufrufe → „Erledigt.“`

Das kann für kleine Aufgaben völlig ausreichen. Sobald die Arbeit größer wird, tauchen ein paar unangenehme Fragen auf: Wem gehört der Jobstatus? Welche Rolle darf schreiben? Was passiert, wenn ein Kindjob scheitert? Verschwindet der erste Versuch beim Retry? Wer entscheidet, ob die Arbeit wirklich abgeschlossen ist?

FACTORY beantwortet diese Fragen mit Runtime-Regeln.

### Der Architekturvergleich

- **Jobs überleben den Chat.** Der Daemon speichert Jobs, Parent-Beziehungen, Status, Ergebnisse, Contracts, Usage und Events in SQLite. Nach einem Neustart hängt der Zustand nicht am Gedächtnis eines Chatverlaufs.
- **Delegation hat eine echte Hierarchie.** `orchestrator → department-manager → team-lead → Spezialisten`. Ein Manager kann 1 bis 12 direkte Kindjobs in einem atomaren Batch anlegen. Ein ungültiger Batch wird abgewiesen, bevor ein Kindjob geschrieben wird.
- **Werkzeuge folgen der Rolle.** Lese-Werkzeuge stehen den Arbeitsrollen zur Verfügung. Nur `editor` erhält Schreibwerkzeuge. `test-agent` allein erhält das begrenzte Testwerkzeug; jede Ausführung verlangt zusätzlich eine ausdrückliche Freigabe mit `test-exec`.
- **Abschluss hat ein Format.** Contracts verwenden Schema-Version 1. Der Daemon prüft Rolle, Status, Summary, Evidence und Board-Felder. Missionsstufen verlangen zusätzlich Scope und Acceptance. Ein Manager kann keinen Erfolg melden, solange sein Kindbaum noch läuft oder ein nicht reparierter Kindfehler offen ist.
- **Retries hinterlassen Spuren.** Ein Reparaturjob muss den fehlgeschlagenen Kindjob über `replaces_job_id` referenzieren. Der ursprüngliche Fehler bleibt im Trace. Ein zufällig späterer Erfolg überschreibt die Historie nicht.
- **Kontext hat ein Budget.** Session-Notizen werden gewichtet und zu einem Digest komprimiert. Der Prompt bekommt eine harte Byte-Grenze. Das Modell erhält den brauchbaren Kontext, der hineinpasst, kein Archiv mit Größenwahn.
- **Modelle konkurrieren um echte Aufgaben.** Der Router berücksichtigt Provider-Kapazität, Keys, Kontextfähigkeiten und gespeicherte Scores pro Aufgabenklasse. Bei Limits und Routing-Fehlern kann er den Provider wechseln.

Das ist ein **Architekturvergleich**, kein Benchmark und keine Behauptung über jedes existierende Framework. Eine erfundene Rangliste mit hübschen Logos wäre schließlich auch nur ein weiterer Agenten-Output ohne Evidenz.

## Ein Auftrag von Anfang bis Ende

Eine Projektmission durchläuft klar definierte Stufen:

1. **Planung**: Scope und Abnahmekriterien festlegen.
2. **Adversarialer Plan-Review**: Annahmen und fehlende Arbeit angreifen.
3. **Implementierung**: konkrete Arbeitspakete delegieren.
4. **Adversarialer Review**: Ergebnis und Tests prüfen.
5. **Härtung**: Findings beheben und erneut prüfen.
6. **Endabnahme**: nur mit Contracts und Evidenz abschließen.
7. **Release / Push**: nur nach ausdrücklicher Freigabe und mit konfiguriertem Remote.

Der Orchestrator koordiniert. Er schnappt sich nicht heimlich die Werkzeuge des Editors und beginnt selbst mit Änderungen. Department-Manager delegieren an Teamleads; Teamleads verteilen Spezialaufgaben. Ein Manager, der auf seine Kinder wartet, gibt seinen Worker-Slot frei. Die Kindaktivität weckt ihn wieder. Der Heartbeat hält die Kette am Leben und macht sie nach Neustarts wiederaufnehmbar.

```mermaid
flowchart TD
    U["Nutzer: Ziel, Scope, Abnahme"] --> I["Leitstand / HTTP API / MCP"]
    I --> D["Lokaler Daemon"]
    D <--> DB[("SQLite · WAL")]
    D --> O["Persistenter Orchestrator"]
    O --> M["Department Manager"]
    M --> T["Team Lead"]
    T --> A["Researcher · Editor · Crosscheck · Test Agent"]
    A --> R["Smart Model Router"]
    R --> P["Provider mit getrennten Key-Pools"]
    A --> C["Validierter Contract v1 + Evidenz"]
    C --> DB
    D --> G["Rollen-, Pfad- und Freigabe-Guards"]
    G -. "nur erlaubte Werkzeuge" .-> A
```

## Die Regeln liegen in der Runtime

### Rollen und Werkzeuge

Der Daemon stellt die Werkzeugdefinitionen passend zur aktiven Rolle bereit und prüft jeden Aufruf zusätzlich in der internen Hook-Schicht. Ein Modell erweitert seine Rechte nicht durch freundliches Bitten oder ein selbst erfundenes Tool-Schema.

- **Recherche und Review:** `read_file`, `list_dir`, `search_code`.
- **Editor:** die Lesewerkzeuge sowie `write_file` und `replace_in_file`.
- **Test-Agent:** `run_test`, begrenzt auf `node-check` oder `node-test`; die Ausführung braucht eine explizite Freigabe.
- **Managerrollen:** `dispatch_job`, `dispatch_jobs`, Freigabe eigener Kindjobs und explizite Reparatur.

Für Modelljobs gibt es keinen allgemeinen Shell-Zugriff. Git-Operationen laufen über den getrennten Release-Service und dessen Freigabepfad. Der Pfad-Guard schützt Secrets, Datenbank- und State-Verzeichnisse, Git-Metadaten und die Runtime selbst. Vor einem Schreibzugriff löst er Pfade und Symlinks auf.

### Zustand und Wiederherstellung

Der Daemon nutzt eine SQLite-Datenbank mit WAL, Foreign Keys und dauerhaften Commits. Darin liegen Jobs, Agenten, Sessions, Events, Threads, Freigaben, Routing-Zustand und Modell-Scores. Der Daemon ist der einzelne Schreiber.

Beim Neustart wird ein Job, der gerade aktiv lief, mit einem sichtbaren Fehlerstatus geschlossen. Jobs, die auf ihren Kindbaum warten, können wieder aufgenommen werden. Der alte Versuch bleibt im Ledger. Die Realität darf unbequem sein.

### Provider-Routing

Die Provider-Definitionen liegen in `factory/providers/index.json`. Jeder Provider hat seinen eigenen Key-Pool. Ein Groq-Job leiht sich keinen NVIDIA-Key. Key-Werte bleiben serverseitig; API und Trace zeigen nur Metadaten wie Provider, Quelle und Anzahl.

Der Router klassifiziert Aufgaben und führt einen Score-Vektor pro Aufgabenklasse, Provider und Modell: **Qualität, Zuverlässigkeit, Geschwindigkeit, Effizienz und Verfügbarkeit**. Neue Beobachtungen fließen über einen exponentiell gewichteten Mittelwert ein. Vor der Auswahl prüft der Router außerdem Kapazität, Rate-Limits und Modell-Kontextfähigkeiten.

Das ist adaptives Routing. Es ist kein Modelltraining, kein Fine-Tuning und kein Versprechen, dass das Modell mit dem höchsten Score plötzlich Weisheit entwickelt.

<details>
<summary>Provider-Katalog öffnen</summary>

Die aktuelle Konfiguration enthält Profile für:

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
- einen eigenen OpenAI-kompatiblen Endpoint

GitHub Models ist im Katalog als retired markiert. Tatsächliche Nutzung hängt von Verfügbarkeit, konfigurierten Keys, Provider-Limits und lokalen Endpoints ab. Der Katalog ist die Quelle der Runtime, keine Garantie für fremde Uptime oder kostenlose Kontingente.

</details>

## Lokal starten

**Voraussetzung:** Node.js 24 oder neuer. Die Runtime nutzt die eingebaute SQLite-Unterstützung von Node und hat keine Runtime-Paketabhängigkeiten. Playwright und Chromium dienen als Entwicklungswerkzeuge für Browser-Tests.

```bash
node --version
npm install
npm start
```

Danach den Leitstand öffnen: <http://127.0.0.1:7717>.

Für Browser-E2E-Tests Chromium einmalig installieren:

```bash
npm run test:ui:install
```

Unter Windows lange Pfade vor dem Checkout aktivieren, falls Git über die Dateinamen unter `factory/ui/Target_version/` stolpert:

```bash
git config core.longpaths true
```

Provider-Keys können über die unterstützten lokalen Konfigurationswege eingetragen werden. Sie gehören nicht ins Repository. Für Docker die optionale Vorlage kopieren und lokal ausfüllen:

```bash
cp factory/.env.docker.example factory/.env.docker
npm run pipeline:docker
```

Der Leitstand bleibt unter <http://127.0.0.1:7717> erreichbar. Der Container veröffentlicht den Dienst nur auf Loopback.

## Docker-Grenzen

Das Standard-Compose-Setup bindet das Projekt read-only unter `/project` ein. Workspace `W` bleibt read-only. Der separat gebundene Workspace `E` ist ausdrücklich schreibbar. Die Datenbank liegt im Volume `factory-data`. Das Container-Root-Dateisystem ist read-only, Linux-Capabilities werden entfernt, `no-new-privileges` ist aktiv und temporäre Dateien liegen in tmpfs.

Freigegebene Agententests laufen auf einer Workspace-Kopie ohne `.env`, Secrets, Git-Historie, Datenbankdateien oder `node_modules`. Die erlaubten Node-Prüfungen erhalten eine eingeschränkte Prozessumgebung und keine Provider-Keys.

> [!WARNING]
> Diese Kontrollen begrenzen den Modell-Werkzeugpfad des Daemons. Sie bilden keinen magischen Schutzschild um den Host. Wer Dateisystemzugriff auf dem Rechner hat, kann das Projekt weiterhin direkt ändern. Den Daemon auf Loopback lassen und Hostzugriff wie Hostzugriff behandeln.

## Schnittstellen

- **Web-Leitstand:** Jobs, Agenten, Sessions, Board, Routing, Traces, Provider-Einstellungen und Release-Steuerung.
- **HTTP API:** lokale Daemon-API für Health, Jobs, Sessions, Status, Traces und Events.
- **MCP über stdio:** `factory/mcp.mjs` für MCP-kompatible Clients. Unter Docker wird das Compose-Profil `mcp` verwendet.
- **Optionale IDE-Hooks:** `factory/hooks/freebuff-hooks.mjs` übersetzt Freebuff-/Claude-artige Tool-Aufrufe in dieselben Guard-Regeln. Die interne Hook-Schicht des Daemons bleibt die maßgebliche Grenze.

Die Oberfläche fragt Status und Trace per Polling ab. Modellantworten werden nicht Token für Token gestreamt.

## Prüfungen ausführen

```bash
npm test                       # native Verifikation und lokaler E2E-Lauf
npm run test:hooks              # Rollen-, Pfad-, Werkzeug- und Hook-Guards
npm run test:routing            # Routing-Policy, Matrix, Persistenz und Live-Pfad
npm run test:sessions           # Capabilities, Session-Budget und Session-API
npm run test:hierarchy          # Delegationshierarchie und atomare Batches
npm run test:domain             # reine Domänenregeln
npm run test:release             # Release-Gate gegen ein temporäres Git-Repository
npm run test:release:api         # Daemon + Chromium: Release-Oberflächenpfad
npm run test:docker              # ein rotierender Docker-Nutzerpfad
npm run test:docker:all          # alle Docker-Fälle und der leere Workspace-Katalog
npm run pipeline:docker          # Container bauen, starten und Pipeline ausführen
```

> [!NOTE]
> **Belegstand laut Repository-Bericht vom 06.12.2026:** Die nativen Teilprüfungen wurden separat ausgeführt. Als grün dokumentiert sind Hooks, Domäne, Release, E2E, Rotation und Selbsttests. Der vollständige `npm test`-Verify-Lauf wurde in dieser Umgebung **nicht am Stück ausgeführt**. Der Release-API-Test konnte wegen fehlender Chromium-Systembibliotheken und fehlendem root/sudo nicht starten. Die Docker-Nutzerpfade wurden dort ebenfalls nicht ausgeführt.
>
> GitHub Actions sind in diesem Repository aktuell nicht eingerichtet. Der lokale Pre-Push-Hook führt `npm test` aus. Einmal pro Klon aktivieren:
>
> ```bash
> npm run hooks:install
> ```
>
> Ein lokaler Hook ist nützlich. Er ist keine gehostete CI und kann auf einem Rechner, der ihn nie installiert hat, auch nichts blockieren.

## Ehrliche Grenzen

- **Lokale Einzelplatz-Architektur.** SQLite und der Daemon sind für einen lokalen Betreiber ausgelegt, nicht für konkurrierenden Mehrbenutzerbetrieb.
- **Keine Authentifizierung.** Die API bindet standardmäßig an Loopback. Den Dienst in diesem Zustand nicht im LAN oder öffentlichen Internet erreichbar machen.
- **Contracts prüfen Struktur und geforderte Evidenzfelder.** Sie beweisen nicht, dass die Erklärung eines Modells wahr ist. Trace lesen und echten Diff prüfen.
- **Routing-Scores sind Heuristiken.** Sie spiegeln beobachtete Aufgabenergebnisse, Latenz, Tokenverbrauch und Verfügbarkeit wider. Intelligenz messen sie nicht in einem universellen Sinn.
- **Provider können ausfallen.** Keys laufen ab, Quoten ändern sich, APIs liefern 429 und lokale Modelle laufen mit der Geschwindigkeit deiner Hardware.
- **Docker ersetzt keine Host-Sicherheit.** Der schreibbare Workspace bleibt bewusst eine explizite Grenze.

FACTORY meldet, wenn ein Job blockiert, ein Contract ungültig ist oder ein Test nicht starten konnte. Sie kann ein Modell nicht davon abhalten, selbstbewusst Unsinn zu erzählen. Diese Branche hat schließlich auch Traditionen.

## Dokumentation

- [Factory-Runtime-Handbuch](factory/README.md) — HTTP API, MCP, Persistenz, Provider-Setup, Docker, Exit-Codes und Grenzen.
- [Interne Hooks und Guard-Regeln](factory/hooks/README.md) — Rollenrechte, Pfadschutz, Freigaben und optionaler IDE-Adapter.
- [Leitstand-Design](factory/ui/DESIGN.md) — UI-Aufbau und Designentscheidungen.
- [Daemon-Skill](skill/factory-daemon/SKILL.md) — wie Agenten die Runtime verwenden sollen.
- [Acceptance-Contract](skill/acceptance-contract.md) — erwarteter Output-Vertrag für Jobs.
- [Aktueller Entwicklungsstand](todo.md) — Implementierungsnotizen, geprüftes Verhalten und offene Grenzen.

---

<p align="center">
  <strong>FACTORY</strong><br>
  <sub>Sie glaubt nicht an deine Deadline. Sie speichert sie trotzdem.</sub>
</p>
