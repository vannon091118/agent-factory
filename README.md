# FACTORY

<p align="center">
  <img src="docs/banners/hero.webp" alt="Agent Factory: Roboter arbeiten in einer warm beleuchteten Werkstatt zwischen Servern, Pflanzen und Hologrammen" width="100%">
</p>

<p align="center">
  <strong>Agenten rein. Arbeit raus. Dazwischen: ein System, das jeden Schritt nachvollziehbar macht.</strong><br>
  <sub>Eine lokale Agenten-Runtime mit hierarchischer Delegation, persistentem Gedächtnis, adaptivem Modell-Routing und einem Leitstand, der den laufenden Betrieb sichtbar macht.</sub>
</p>

<details>
<summary><strong>Kapitel 00 · Ein ganz normaler Morgen in der Stadt</strong></summary>

<p align="center">
  <img src="docs/story/agent-factory-city.webp" alt="Cozy Anime-Stadt bei Sonnenuntergang mit einer kleinen FACTORY-Werkstatt im lebendigen Stadtviertel" width="78%">
</p>

> Über den Dächern läuft die nächste große Zukunftsvision. Ein freundlicher Roboter verspricht, dass bald alles von selbst funktioniert.
>
> Zwei Straßen weiter ist die FACTORY-Werkstatt schon geöffnet.
>
> „Die KI macht jetzt alles?“
>
> „Bestimmt. Was genau soll sie machen?“
>
> Der Orchestrator klappt den Auftrag auf. Die Katze bleibt liegen. Der Arbeitstag beginnt.

</details>

> [!IMPORTANT]
> **FACTORY ist eine lokale Laufzeit für koordinierte Agentenarbeit.** Ein Auftrag wird angenommen, zerlegt, delegiert, ausgeführt, geprüft und anhand seiner Ergebnisse bewertet. Orchestrator, Manager und Spezialisten arbeiten dabei nicht nur mit Rollenbeschreibungen: Werkzeugrechte, Job-Zustände, Contracts, Nachrichten, Routing-Entscheidungen und Evidenz werden durch die Runtime verwaltet.
>
> Standardadresse: `http://127.0.0.1:7717`
>
> Persistenz: SQLite. Bedienung: Web-Leitstand, HTTP API und MCP über stdio.

> **Einordnung der Figuren:** Vannon steht für den menschlichen Betreiber. Shinon für Orchestrierung, Lhytaria für präzise Änderungen, Lillith für adversariales Review und Jenova für unabhängigen Belegabgleich. Das sind erzählerische Perspektiven, keine fest verdrahtete Agenten-Crew und keine Aliasnamen der Runtime-Identitäten. Die Laufzeit besitzt neun eigene Seed-Identitäten: Kuro, Aoi, Ren, Sora, Mio, Yui, Nao, Hana und Rin. Welche Aufgaben und Werkzeuge eine Instanz erhält, bestimmen weiterhin Rollenprofil, Capabilities und Job-Hierarchie.

<p align="center">
  <img src="docs/banners/characters/vannon.webp" alt="Vannon, Solo Developer. Menschlicher Betreiber, Richtung und Scope." width="100%">
</p>

## Was FACTORY ist

FACTORY ist ein lokaler Agenten-Daemon mit hierarchischer Delegation und einem persistenten Betriebsmodell. Er verwaltet nicht bloß mehrere Chats. Er verwaltet Arbeit: Wer hat welchen Auftrag? Wer hat ihn delegiert? Welche Werkzeuge durfte der Agent benutzen? Welche Nachrichten sind angekommen? Was wurde verändert? Welche Prüfung ist tatsächlich gelaufen? Und worauf stützt sich der Abschluss?

Der zentrale Unterschied liegt zwischen einer behaupteten Rolle und einer durchgesetzten Runtime-Regel. Ein Prompt kann einen Agenten bitten, nur zu lesen. Die Runtime kann ihm das Schreibwerkzeug entziehen. Ein Modell kann einen Job als erledigt bezeichnen. Die Runtime kann den Contract ablehnen, solange Kinder laufen oder Evidenz fehlt. Ein Retry kann einen neuen Versuch starten. Er löscht nicht den alten Fehler aus der Historie.

**Der Betreiber gibt Ziel und Abnahme vor. FACTORY organisiert den Arbeitsfluss und hält seine Zustände, Entscheidungen und Ergebnisse fest.**

> „Fertig“ ist ein Status, kein Beweis.
>
> „Getestet“ braucht einen tatsächlichen Testlauf und dessen Ergebnis.
>
> „Geändert“ braucht eine nachvollziehbare Änderung.
>
> „Nicht möglich“ braucht einen Zustand und einen Grund, nicht bloß Funkstille.

## Was FACTORY anders macht

| Übliche Rollen-Demo | FACTORY |
|---|---|
| Rollen existieren hauptsächlich im Prompt. | Rollenprofile und Runtime-Capabilities bestimmen verfügbare Werkzeuge und Rechte. |
| Der Manager delegiert nach Gefühl. | Hierarchische Jobs besitzen Parent-Beziehungen, Zustände und nachvollziehbare Übergänge. |
| Der Chat ist das Gedächtnis. | Jobs, Sessions, Notizen, Board, Events, Routing und Ergebnisse werden in SQLite persistiert. |
| Ein Retry überschreibt den Fehlschlag. | Der Fehlversuch bleibt im Trace; Reparaturen referenzieren ihn über `replaces_job_id`. |
| „Done“ beendet die Diskussion. | Contracts, Evidenz und offene Kindjobs entscheiden, ob ein Abschluss gültig ist. |
| Jeder Agent darf jedes Werkzeug verwenden. | Rollenrechte, Pfadprüfungen, Freigaben und Guards begrenzen den Zugriff. |
| Ein Provider-Ausfall beendet die Arbeit. | Der Router bewertet weitere routbare Kandidaten und dokumentiert den Wechsel. |
| Ein Dashboard zeigt ein paar Statuszahlen. | Der Leitstand verbindet Agenten, Delegation, Forum, Provider, Schlüssel und laufende Ereignisse. |

Das ist kein universeller Framework-Benchmark. Die Tabelle beschreibt konkrete Runtime-Mechanismen und keine behauptete Überlegenheit gegenüber ungeprüften Fremdsystemen.

<p align="center">
  <img src="docs/banners/characters/shinon.webp" alt="Shinon, Orchestratorin. Planung, Delegation und Überblick." width="100%">
</p>

## Wie die Arbeit durch FACTORY läuft

Ein Auftrag erreicht den Orchestrator. Dieser plant die Arbeit und delegiert an Department-Manager. Manager koordinieren Teamleads; Teamleads verteilen Teilaufgaben an passende Spezialisten. Die Hierarchie ist nicht auf eine feste Rollenliste reduziert: verfügbare Rollen und ihre Profile bestimmen, welche Aufgabenstufen sie übernehmen können.

Zum Rollenbestand gehören unter anderem:

- **Steuerung:** `orchestrator`, `department-manager`, `team-lead`
- **Zerlegung und Analyse:** `thinker`, `atomizer`, `code-searcher`, `static-analyst`
- **Ausführung:** `researcher`, `editor`, `compress` und weitere spezialisierte Rollen
- **Prüfung:** `crosscheck`, `red-team`, `test-agent`
- **Runtime- und Abschlussrollen:** `gate`, `preflight`, `publish`, `harden`

Die Rollenprofile bestimmen, welche Werkzeuge und Ausführungsrechte eine Rolle erhält. Eine Rolle ohne Ausführungswerkzeug wird nicht dadurch zum Editor, dass ein Auftrag sie darum bittet. Ebenso wird ein Prüfauftrag nicht automatisch zur zweiten Implementierungsschleife.

Eine Mission durchläuft derzeit diese fachlichen Stationen:

1. **Planung:** Auftrag, Zielzustand, Teilaufgaben und Abnahmekriterien werden strukturiert.
2. **Plan-Review:** Ein unabhängiger Prüfschritt untersucht Annahmen, Abhängigkeiten und Lücken.
3. **Implementierung:** Schreibberechtigte Agenten setzen freigegebene Änderungen um.
4. **Review:** Änderungen und Ergebnisse werden gegen den Auftrag geprüft.
5. **Härtung:** Findings werden bearbeitet und erneut geprüft.
6. **Endabnahme:** Contracts, Tests und Evidenz entscheiden über den Missionszustand.
7. **Release / Push:** Git-Operationen laufen über den separaten Release-Service und benötigen die ausdrückliche Freigabe des Betreibers.

Die konkrete Delegation kann tiefer oder breiter ausfallen. Die sieben Stationen beschreiben den Missionsablauf, keine künstliche Obergrenze für den Jobbaum.

Der Direktkanal im Leitstand startet nicht mehr für jeden Satz eine Mission. Eine
Frage bekommt eine Kuro-Antwort ohne Job, ein kurzer Auftrag wird als ein Job mit
passender Rolle eingereiht, und nur ein Auftrag mit echtem Strukturbedarf startet
eine Mission. Missionen tragen zusätzlich eine Arbeitsform (`small`, `standard`,
`deep`), die in jedem Stufenprompt steht; welche Stufen wirklich laufen, entscheidet
weiterhin der Plan. Der Chat-Tab heißt deshalb „Büro“ und zeigt die tatsächlich
anwesenden Agenten aus laufenden Jobs, keine dekorative Besetzung.

> **Szene 02 · Arbeitsteilung statt Agenten-Stau**
>
> Der Orchestrator erkennt Abhängigkeiten, schneidet den Auftrag in sinnvolle Arbeit und delegiert an Manager. Die Manager verteilen weiter, bis Spezialisten konkrete, ausführbare Aufgaben haben.
>
> „Wie viele Agenten brauchen wir?“
>
> „Die, die der Auftrag sinnvoll beschäftigt. Nicht die, die auf einem Werbeplakat gut aussehen.“

<p align="center">
  <img src="docs/story/agent-factory-delegation.webp" alt="Anime-Comic: Agentencrew organisiert Delegation und echte Systemarbeit in einer warm beleuchteten Stadt" width="420">
</p>

```mermaid
flowchart TD
    U["Betreiber: Ziel, Scope und Abnahme"] --> D["FACTORY-Daemon"]
    D <--> DB[("SQLite: persistenter Zustand")]
    D --> O["Orchestrator"]
    O --> M["Department Manager"]
    M --> T["Team Lead"]
    T --> A["Spezialisten und Prüfrollen"]
    A --> R["Model Router"]
    R --> P["Provider und getrennte Key-Pools"]
    A --> C["Contract, Ergebnis und Evidenz"]
    C --> DB
    D --> G["Guards und Freigaben"]
    G -. "Capabilities und Übergänge prüfen" .-> A
    U <--> B["Board und Mid-Turn-Nachrichten"]
    B <--> DB
```

Ein Manager, der auf Kindjobs wartet, belegt keinen Worker mit einem Modell-Loop. Er kann idle gehen und wird nach Abschluss seiner Kinder wieder aufgenommen. Heartbeat und Queue halten die Delegationskette in Bewegung. Der persistierte Jobbaum bleibt dabei die Grundlage für Zuordnung und Wiederaufnahme.

### Laufende Aufträge bleiben ansprechbar

Ein wartender Manager hat keinen permanent laufenden Modell-Loop. Nachrichten an ihn landen deshalb in `job_inbox` und werden beim nächsten Resume als User-Message zugestellt. Bei einem laufenden Manager werden sie über den Schritt-Hook eingebracht. Menschen können ihn aus Board-Threads aufwecken, auch aus Threads eines Kindes. Agenten wecken ihn gezielt, wenn sie ihn adressieren; andernfalls würden Kommentare am eigenen Job-Ende unnötige Wake-up-Schleifen erzeugen.

Manager können Zwischenberichte über `report_progress` abgeben. Diese landen in `mission_reports` und im Panel **Mission**. Der konfigurierbare Stall-Watchdog (`config.missionStageStallMs`, Default 20 Minuten) dokumentiert einen Stillstand mit Stufendauer, Jobzustand und Zahl aktiver Kinder.

### Scope-Änderungen während einer Mission

Der Scope ist ein versioniertes Feld der Mission. `PATCH /api/missions/:id` erhöht die `revision` und entwertet die Arbeit unter der alten Revision: Der aktive Stufenjob wird abgebrochen, die Abbruchwirkung läuft auf seine Kinder weiter. Laufende Jobs enden am nächsten Schritt als `cancelled`; ein bereits laufender Provider-Call wird nicht gewaltsam abgeschnitten.

Sobald der alte Lauf terminal ist, reiht der Heartbeat die Stufe unter der neuen Revision erneut ein. Der Prompt erhält `SCOPE (Revision n)` und `ABNAHME`. Aus `blocked` heraus kann die Mission auf demselben Weg neu eingeordnet werden. `POST /api/missions/:id/resume` setzt dagegen einen unveränderten Scope fort. Ein abgebrochener Manager darf keine neuen Kinder mehr dispatchen; sonst würde alte Arbeit die neue Revision überleben.

> **Szene 03 · Niemand verschwindet einfach**
>
> Ein Spezialist findet eine Abhängigkeit, ein anderer hängt auf eine Antwort. Das Board hält Frage, Adressat und Verlauf fest. Die Inbox weckt wartende Manager wieder auf; der Jobbaum behält den Zusammenhang.
>
> „Der ist offline.“
>
> „Er wartet. Das ist ein Unterschied. Wir haben ihm eine Nachricht hinterlassen.“

<p align="center">
  <img src="docs/banners/characters/lhytaria.webp" alt="Lhytaria, Edit-Expertin. Präzise Änderungen und Patch-Management." width="100%">
</p>

## Die Hausordnung

### 1. Lesen und Schreiben sind getrennte Rechte

Die Standardrechte folgen dem Rollenprofil:

- Researcher und Reviewer erhalten lesende Werkzeuge wie `read_file`, `list_dir` und `search_code`.
- Der Editor erhält zusätzlich `write_file` und `replace_in_file`.
- Der Test-Agent erhält freigegebene Testwerkzeuge. Ausführbare Testkommandos und deren Freigaben werden durch die Runtime begrenzt.
- Manager erhalten Delegationswerkzeuge wie `dispatch_job` und `dispatch_jobs`, können Kindjobs freigeben und gezielt Reparaturen veranlassen.

Es gibt keine allgemeine Shell für Modelljobs. Git-Operationen laufen über den separaten Release-Service. Interne Hooks kontrollieren Rollen, Pfade, Symlinks und Freigaben. Geschützt sind unter anderem Secrets, Datenbank, State, Git-Metadaten und Runtime-Dateien. Ein Modell kann sich keine Rechte durch eine überzeugende Prompt-Formulierung verschaffen.

### 2. Patchen ist ein eigener Betreiberpfad

Die Patch-Schnittstelle nimmt strukturierte JSON-Daten statt ausführbarer Skripte entgegen. Sie schreibt ausschließlich in ein über `FACTORY_PATCH_ROOT` freigegebenes Verzeichnis und verweigert unter anderem Secrets, `.git` und Datenbankpfade.

Die Engine plant die betroffenen Dateien vor dem Schreiben, verwendet temporäre Dateien plus Rename und hält Backups für einen Rollback bei Fehlern vor. Der Nachweis liegt unter `.factory-patch/`. Das Verfahren schützt gegen gewöhnliche Schreibfehler und Teilfehler, ist aber keine transaktionale Dateisystemgarantie gegen Stromausfall mitten in einer Rename-Sequenz.

### 3. Fehler bleiben Teil der Historie

Scheitert ein Kindjob, bleibt sein Zustand sichtbar. Ein Manager kann einen Reparaturjob starten, muss dabei aber den alten Job über `replaces_job_id` referenzieren. So bleibt nachvollziehbar, welcher Versuch ersetzt werden sollte und worauf die Reparatur reagiert.

Ein neuer Versuch löscht keinen alten Fehler. Er ergänzt die Historie.

### 4. Ein Contract ist eine prüfbare Abschlussbedingung

Jeder Job muss einen Contract liefern. Die Runtime prüft unter anderem Rolle, Status, Summary, Evidence und Board-Felder. Das aktuelle Schema steht auf Version 1.

Ein Manager kann die Mission nicht als erledigt markieren, solange Kindjobs laufen oder offene Fehler dem Abschluss entgegenstehen. Ein valider Contract bestätigt die Struktur und die geforderten Felder. Er beweist nicht automatisch, dass jede inhaltliche Aussage wahr ist. Dafür braucht es die zugehörigen Diffs, Testergebnisse und Gegenprüfungen.

### 5. Kontext wird verwaltet, nicht grenzenlos angehäuft

Sessions sammeln gewichtete Notizen. Daraus entsteht ein Digest innerhalb eines definierten Byte-Budgets; auch der Prompt wird anhand des verfügbaren Modellfensters begrenzt.

Wenn Inhalte aus dem Vorstufen-Baum nicht mehr in den Digest passen, werden sie als ausgelassen markiert, einschließlich Rolle, Job-ID und Zustand. Der Manager kann weitere Ergebnisse über `read_job_result` abrufen, auch tiefer im eigenen Auftragsbaum. Ein begrenzter Auszug wird nicht als vollständiger Verlauf ausgegeben.

### 6. Skill-Lernen baut auf tatsächlichen Ergebnissen auf

Sauber abgeschlossene Jobs und verifizierte Missionsstufen erzeugen idempotente Lernimpulse. Daraus entstehen pro Agent Skill-Slots mit Level, XP, Triggern, Direktive und Animationsprofil. Fehlgeschlagene, abgebrochene und blockierte Arbeit erzeugt keine Erfolgs-Skills.

Vor einem normalen Modellaufruf vergleicht die Runtime Aufgabe und Kontext mit gespeicherten Skill-Triggern. Passende Fähigkeiten werden vor dem bestehenden Prompt-Budgeting injiziert. Aktivierungen landen in `skill_activations`, werden am Agenten im Graph dargestellt und im Job-Drawer mit Match-Grund und Direktive ausgewiesen.

Ein Skill-Outjob ist ein eigener, mit dem Ursprungsjob verknüpfter Queue-Job. Er liest Auftrag, Ergebnis, Agenten-Ledger, Skills und Session-Notizen und kann genau einen Skill samt Triggern, Direktive und Animation erstellen oder verbessern. Er ist read-only und wird nicht als normale Agenten- oder Modellleistung gewertet. Automatische Auslösung ist standardmäßig deaktiviert; ein fertiger Auftrag kann bewusst über **„Skill aus letzter Arbeit veredeln“** im Agenten-Drawer weitergegeben werden. Optional lässt sich die automatische Erzeugung global über `FACTORY_SKILL_OUTJOB=1` oder pro Session über `skillOutjob: true` aktivieren. Die manuelle Route lautet `POST /api/jobs/:jobId/skill-outjob`; `{"force":true}` stößt einen bereits erledigten Outjob bewusst erneut an.

## Model Router und Provider-Pools

FACTORY kann mehrere Provider parallel verwalten. Jeder Provider besitzt seinen eigenen Key-Pool. Ein Groq-Aufruf verwendet keinen NVIDIA-Key. Lokale Endpoints wie Ollama und LM Studio können ohne Provider-Key teilnehmen, sofern ihr Endpoint erreichbar und ein Modell routbar ist.

### Modellkatalog und Auswahl

Der Router verwendet ausschließlich Modelle aus den ausgewählten Pools. Provider-Templates liefern Kandidaten, sind aber keine stille Vorauswahl. Der **Fetch** im Konfigurations-Drawer fragt die echte `/models`-API ab, sofern der Provider diesen Endpunkt anbietet. Ein Key ist optional, wenn der Endpunkt öffentlich antwortet.

Die Ergebnisse landen im Katalog unter „verfügbar“. Erfasste Metadaten können Modell-ID, Kontext, Output-Limit, Preis in USD pro einer Million Tokens und Free-Status umfassen. Über **+ Pool** oder eine manuelle Modell-ID wird ein Kandidat zur Routing-Auswahl.

Katalog und Nutzerauswahl sind getrennte Zustände:

- Der Katalog hält Herkunft, Metadaten und den Fetch-Status.
- `pool` kennzeichnet die Auswahl für das Routing.
- Das Gewicht bestimmt die Präferenz innerhalb des Pools.
- `stale` kennzeichnet ein früher ausgewähltes Modell, das bei einer vollständigen Fetch-Liste nicht mehr gemeldet wird.
- `enabled` ist aus Auswahl, Aktualität und Gewicht abgeleitet und keine zweite unabhängige Wahrheit.

Ein Fetch überschreibt weder Pool-Auswahl noch Gewicht. Neue Modelle starten als nicht ausgewählte Kandidaten. Fehlende Modelle werden nur bei einer vollständigen Liste entsprechend behandelt; Template-Modelle werden nicht durch einen unvollständigen Fetch entfernt. Eine frische Datenbank startet mit leerem Pool. Bestehende Installationen können ihre zuvor implizit gerouteten Template-Modelle einmalig als normale, anschließend abwählbare Auswahl materialisieren.

Gewicht 1 ist neutral; höhere Werte bevorzugen ein Modell stärker. Das Gewicht wirkt als Bonus im Ranking und ersetzt keine Capability- oder Verfügbarkeitsprüfung. Ein Job-Modell-Pin muss ebenfalls im Pool liegen. `FACTORY_ROUTE_STRATEGY=pinned` pinnt `FACTORY_MODEL` nur, wenn dieses Modell ausgewählt ist. Ohne routbaren Pool-Treffer gibt es keinen stillen Default-Fallback.

### Routing und gelernte Scores

Der Router bewertet Aufgabenklasse, Modellfähigkeiten, Kontextgröße, Auslastung und gespeicherte Job-Ergebnisse. Pro Aufgabenklasse, Provider und Modell werden Qualität, Zuverlässigkeit, Geschwindigkeit, Effizienz, Verfügbarkeit und Contract-Gültigkeit berücksichtigt.

Die Scores werden aus dem **Job-Ledger** abgeleitet. Ein Provider-Versuch ohne fertigen Job zählt nicht als abgeschlossene Modellleistung. Ein fertiger Job zählt genau einmal für das Modell, das ihn geliefert hat. `contractRejectRate` wird als abgeleitete Kennzahl bereitgestellt; `contractValidity` ist die sechste Dimension des Score-Vektors. Ein ungültiger Contract kann die Route verlassen lassen; der nächste Versuch geht an den nächsten Kandidaten. Ein Formatfehler kann auf einer verbleibenden Route repariert werden, strukturelle Unfähigkeit wird nicht durch endlose Format-Retries kaschiert.

Warum kein Modell geantwortet hat, steht im Fehlercode: `no_key` (nichts konfiguriert), `key_rejected` (401/403 für einen Schlüssel, während kein anderer frei ist — mit Providertext, Provider und Modell), `bad_request` (400/404/422: der Request ist falsch, kein Retry, kein Cooldown), `keys_busy` (RPM-Fenster oder Cooldown voll) und `provider_unavailable` (Netz, 5xx, kein JSON). Alle vier Klassen und ihre Exit-Codes stehen in genau einer Tabelle (`factory/lib/llm/status.mjs`): `llm.mjs` liest daraus die Aktion (rotieren, Limit, sofortiger Fehler, Retry), `job-exit.mjs` das Exit-Mapping. Ein abgelehnter Schlüssel wird nicht als volles Limit gemeldet und umgekehrt. Ein 5xx mit Folgeroute wechselt sofort; ohne Folgeroute wird mit 250 ms Backoff bis zu dreimal **wirklich erneut gesendet** (der Schlüssel wird dabei nicht geparkt), dann `provider_unavailable`. Ein transienter 503 kostet damit keinen Job, und `versuche` zählt Netzanfragen statt Warteschleifen.

### Reasoning-Stufe

Modelle, deren Capability `supportsThinking` belegt, bekommen eine Reasoning-Stufe (`low`, `medium`, `high`) mitgeschickt; bei allen anderen bleibt das Feld leer. **Ist-Stand:** der Katalog deklariert die Capability für `nvidia/nemotron-3.5-super-vl-120b-a12b` (Stufen `none`, `low`, `high`, Quelle NIM-Referenz); dieses Modell bekommt die Stufe mitgeschickt. Für alle anderen Modelle bleibt das Feld leer, bis ein Modell die Capability deklariert oder der Capability-Refresh sie liefert. Ein unbekanntes Feld an einem Modell ohne Support ist ein Providerfehler, keine Qualitätsverbesserung. Leer heisst unbekannt, nicht „kein Denken“.

Der Startwert ist eine Heuristik aus Rolle, Aufgabenklasse, Aufgabentext und Job-Form. Sie wird erst überstimmt, wenn der Job-Ledger für dieselbe Aufgabenklasse, dasselbe Modell und dieselbe Stufe genug abgeschlossene Jobs hat. Die Stichprobe besteht ausschliesslich aus terminalen Jobs: ein laufender Job hat die Stufe schon gesetzt, aber noch kein Ergebnis, und würde sonst die Stufe, die er gerade benutzt, mit Qualität 0 belasten. Kostet eine hohe Stufe messbar mehr Tokens, ohne bessere Qualität zu liefern, fällt die Wahl zurück.

Nennt die Capability erlaubte Stufen (`reasoningEfforts`), wird die Wahl auf den nächsten erlaubten kleineren Wert abgebildet. NVIDIA führt für mehrere Modelle `none|low|high`; `medium` wäre dort ein abgelehnter Request, kein Qualitätsgewinn.

Die tatsächlich gesendete Stufe steht an `jobs.reasoning_effort`. Sie ist der einzige Beleg, den der Ledger später vergleichen kann.

### Key-Pools, Limits und Fallback

Provider-Key-Variablen akzeptieren kommagetrennte Listen. Bei mehreren Keys berücksichtigt die Auswahl die Calls im gleitenden Zeitfenster und die Latenz. Keys am RPM- oder Inflight-Limit sowie Keys im Cooldown werden nicht neu belegt. Ein einzelner laufender Call schließt einen Key nicht grundsätzlich aus.

429-Antworten beeinflussen die gelernte RPM-Grenze und setzen einen Cooldown. 401/403 führen ebenfalls zur Rotation. Ist ein Key gesperrt, bewertet der Router die nächste Route. Keylose Provider können gleichberechtigte Kandidaten sein, sofern Auth-Art und Capability dies zulassen. Wenn die Kandidaten nur vorübergehend im Cooldown sind, wartet der Router innerhalb des konfigurierten Budgets auf die nächste Verfügbarkeit. RPM, TPM, Latenz, Cooldown und gelernte Grenzen werden in SQLite persistiert.

Key-Werte werden nicht in Konfigurationsansichten oder API-Antworten ausgegeben. Routing-Traces verwenden Key-IDs. An Provider gehen Keys ausschließlich über den für den Provider vorgesehenen Authorization- oder `x-api-key`-Header.

### Unterstützte Provider

Die Provider-Konfiguration umfasst derzeit:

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
- Eigene OpenAI-kompatible Endpoints

GitHub Models ist als retired markiert. Die tatsächliche Nutzbarkeit hängt von Endpoint, Modellverfügbarkeit, Key, Tarif und Provider-Limits ab. Eine Provider-Zeile in der Konfiguration ist kein Verfügbarkeitsversprechen.

Das Routing ist adaptiv, aber kein Modelltraining. Scores sind aus beobachteten Ergebnissen abgeleitete Heuristiken. Sie können eine schlechte Antwort nicht nachträglich in eine gute verwandeln.

> **Szene 04 · Der Provider hat heute andere Pläne**
>
> Ein Modell wird langsam, ein Key läuft ins Limit, ein Contract wird abgelehnt. Der Router bewertet die verbleibenden Kandidaten und dokumentiert den Wechsel.
>
> „Plan B?“
>
> „Schon unterwegs. Plan A darf sich währenddessen überlegen, was er falsch gemacht hat.“

<p align="center">
  <img src="docs/banners/05-start.svg" alt="Kapitel 05: Start und Käfig" width="100%">
</p>

## Starten

Voraussetzung ist **Node.js 24.15 oder neuer**. Die Runtime verwendet die eingebaute `node:sqlite`-API.

```bash
node --version
npm install
npm start
```

Der Leitstand ist anschließend unter folgender Adresse erreichbar:

**http://127.0.0.1:7717**

Der Daemon kann auch direkt gestartet werden:

```bash
node factory/server.mjs --ensure
node factory/server.mjs
```

Der erste Aufruf startet den Daemon bei Bedarf detached und wartet auf Health. Der zweite führt ihn im Vordergrund aus. Der MCP-Server läuft über stdio:

```bash
node factory/mcp.mjs
```

Für Browser-E2E-Tests wird Chromium einmalig installiert:

```bash
npm run test:ui:install
```

Provider-Keys gehören in lokale Konfiguration oder Secret-Dateien, nicht in Git.

### Docker-Betrieb

```bash
cp factory/.env.docker.example factory/.env.docker
npm run pipeline:docker
```

Der Pipeline-Runner baut und startet den Compose-Stack, wartet auf Health und fährt die Pipeline. Der Leitstand bleibt standardmäßig unter `http://127.0.0.1:7717` erreichbar.

Das Projekt wird im Container read-only nach `/project` gemountet. Workspace `W` bleibt read-only; für echte Änderungen ist der ausdrücklich schreibbare Workspace `E` vorgesehen. Die Datenbank liegt in einem eigenen Volume. Das Container-Root-Dateisystem ist read-only, Linux-Capabilities werden entfernt, `no-new-privileges` ist aktiv und temporäre Dateien landen in tmpfs.

Testläufe erhalten eine bereinigte Workspace-Kopie ohne `.env`, Secrets, Git-Historie, Datenbank oder `node_modules`. Provider-Keys werden nicht an den Testprozess vererbt.

> [!WARNING]
> Docker begrenzt den Containerprozess. Es schützt nicht den Host vor anderen Prozessen, denen der Betreiber selbst Schreibrechte gibt. Der Daemon bindet standardmäßig an Loopback. Bei einer exponierten Bindung verlangt er einen Token; Wildcard-Bindings werden abgewiesen. Lokale Token-Pflicht lässt sich gesondert aktivieren. Eine öffentliche Freigabe ohne passende Authentifizierung und Netzbegrenzung ist keine Betriebsart.

## Der Leitstand: Living Agent Workspace

Die Oberfläche ist der operative Blick auf die Runtime. Sie ist kein separates Mockup und keine alternative Datenwelt. Der Leitstand liest denselben Daemon-Zustand, dieselben Jobs, Events, Sessions und Routing-Daten, die auch API und MCP verwenden.

**Wie ein Auftrag eingeordnet wird:** Jeder neue Auftrag aus dem Composer läuft durch `lib/intake/classify.mjs` — eine reine Leiter, kein Modell. (Eine Nachricht an eine bereits laufende Mission geht durch dieselbe Vorschau, aber danach als Mission-Nachricht weiter; sie startet keine zweite Mission.) Sie prüft in fester Reihenfolge: erzwungene Line, Orchestrator-Rolle, Umfang (mehr als 600 Zeichen, 5 Zeilen oder ein Codeblock), starkes Missionswort (Refactor, Migration, …), Datei- oder Code-Hinweis, Frage, schwaches Missionswort (Plan, Stufen, Agenten), Handlungsverb, Auftragsabsicht („bitte“, „soll“). Umfang, starke und schwache Missionswörter ergeben die siebenstufige Mission (`mission`), Datei/Handlung/Absicht einen einzelnen Job (`quick`); nur eine Frage oder eine Nachricht ohne Auftrag landet im Chat ohne Werkzeuge (`chat`). Die Entscheidung ist eine Regel, keine Prompt-Konvention — `test:intake` prüft sie.

Die Oberfläche fragt Status und Trace per Polling ab. Modellantworten streamen nicht Token für Token. Der Job läuft asynchron, du kannst ihm beim Arbeiten zusehen. Wie einem Drucker. Nur mit mehr Meinungen.

Die linke Sidebar ist die Workspace-Verwaltung, nicht nur eine Auswahlliste. Das Plus öffnet den Registrierungsdialog: Ordner im serverseitigen Baum wählen, Name und Modus prüfen, ausdrücklich bestätigen. Ein per Drag-and-drop gelieferter `file://`-Pfad wird übernommen; liefert der Browser nur den Ordnernamen, öffnet die UI den Baum statt einen Host-Pfad zu erfinden. Env-Workspaces aus `FACTORY_WORKSPACES` bleiben unveränderlich, registrierte Workspaces lassen sich entfernen. Der Schreibmodus ist standardmäßig aus und muss separat bestätigt werden. Die Registrierung lebt im L4-Leitstand; der Klassik-Leitstand unter `/klassik` bleibt bewusst Auswahl-only.

Das visuelle Leitmotiv ist eine warme, dunkle Werkstatt. Espresso- und Walnusstöne bilden die Fläche; Papierweiß trägt Text und Daten. Limone markiert ausschließlich lebendige Zustände, Bernstein Warnungen und Rot Abbrüche. Typografie, Raster, Haarlinien und Animationen ordnen Informationen, statt sie dekorativ zu überlagern.

Die produktive Oberfläche liegt unter `factory/ui/`; die früheren Design-Mockups aus `Target_version/` sind nicht mehr Teil des Repos.

### Der Schwarm ist eine Arbeitsansicht

Die SVG-Bühne zeigt Agenteninstanzen und ihre Beziehungen. Sie ist nicht bloß eine Visualisierung der Rollen-Registry.

- Der Orchestrator steht als Eigentümer des Laufs am Anfang der Delegationsansicht.
- Agenten erscheinen mit stabilem Gesicht, Rollenidentität und einem lesbaren Statuswort.
- Tatsächliche Delegationsbeziehungen werden aus `parentId` abgeleitet und getrennt von Forum-Verbindungen gezeichnet.
- Forum-Kanten zeigen den Nachrichtenstatus: zugestellt, abgerufen, gelesen oder beantwortet.
- Der neueste relevante Forenbeitrag kann als Sprechblase an der Agentenfigur erscheinen.
- Provider und Key-Pools liegen am anderen Ende der Ansicht. Schlüssel-Hops zeigen RPM-Zustand, Inflight und Cooldown; TPM und Latenz sind in Tooltip und Schlüssel-Panel verfügbar.
- Aktive Provider-Verbindungen werden hervorgehoben. Inaktive Verbindungen bleiben visuell zurückgenommen.
- Skills, Aktivierungen und mögliche Fusionen werden direkt am Agentenknoten dargestellt.

Die Bühne zeigt bevorzugt relevante aktive Instanzen. Sie bleibt stabil über Polls hinweg; bei Gleichstand entscheidet die ID statt einer zufälligen Neusortierung. Mehrere Instanzen derselben Rolle bleiben unterscheidbar. Eine aktive Rolle ohne konkrete Instanz wird nicht still als echte Instanz ausgegeben.

Dreißig Charakterporträts geben den Kernrollen und jeder aktiven Rolle ein eigenes Gesicht; zwei Instanzen derselben Rolle teilen keines. Der Cast ist ein Fantasy-Register — Sukkubus, Androidin, Teufelsmädchen, Dunkelelfe, Gargoyle, Ork, Kobold —, keine Figur aus einem fremden Werk, und jedes Gesicht trägt genau drei Merkmale, die kein zweites teilt. Die Zuordnung ist deterministisch. Fällt ein Bild aus, bleibt das Monogramm sichtbar. Identitätsfarbe und Statusfarbe sind getrennte Signale: Der Ring beschreibt die Rolle, das Statuswort und seine Farbe den Zustand.

### Forum, Mission und Sessions

Das Board ist als Forum gestaltet. Beiträge tragen Autor, Rollenidentität, Kommentare, Pings, Adressaten und Offen-Status. Die sichtbaren Etiketten Frage, Antwort und Ergebnis werden aus dem tatsächlichen Thread-Zustand abgeleitet, nicht als unabhängige Wahrheit gepflegt.

Das Mission-Panel zeigt Ziel, Stufen und Zwischenberichte. Scope-Revisionen, blockierte Stufen und Wiederaufnahmen werden aus dem Missionszustand dargestellt. Das Sessions-Panel zeigt den persistenten Gesprächs- und Kontextbezug.

Vorgänge lassen sich in der kompakten Panelansicht überblicken oder in einer Vollansicht mit Rolle, Aufgabe, Phase, Zustand, Grund, Dauer und Token öffnen. Der untere Bereich bündelt Composer, Forum, Ereignisstrom, Ledger, Trace und Routing-Ansichten.

### Fokus, Tastatur und responsive Layouts

Graph und Chat besitzen explizite Fokuslagen: **Graph**, **geteilt** und **Chat**. Der Modus verteilt Fläche, ohne Daten oder Funktionen auszutauschen. Die Oberfläche nutzt ein gemeinsames Raster und definierte Panelpositionen statt frei schwebender Karten.

Die Bedienung ist auf direkte Rückmeldung ausgelegt: Vorgänge öffnen ihre Akte, Threads ihre Kommentare, Filter verändern die jeweilige Ansicht und Aktionen melden ihren Zustand sichtbar zurück. Tastaturbedienung ergänzt die Mausinteraktion; Escape schließt offene Ansichten, und Fokuswechsel sind über Tastenkürzel erreichbar.

Unterhalb des Desktop-Breakpoints wird das Layout zur Spalte. Die KPI-Leiste bleibt horizontal bedienbar, der Composer wechselt in eine kompakte Form, und der Schwarm behält seine lesbare Mindestbreite mit Pan statt auf unlesbare Miniaturgröße zu schrumpfen. Panels mit begrenztem Platz scrollen intern; Mission und Sessions behalten ihren Inhalt.

Die vollständige Gestaltungs- und Implementierungsbeschreibung steht in [`factory/ui/DESIGN.md`](factory/ui/DESIGN.md). Sie beschreibt den gebauten Stand und trennt übernommene Zielbild-Elemente von bewusst nicht übernommenen Varianten.

### Ereignisse statt bloßer Sekundenbilder

Der Leitstand bezieht den Ereignisstrom primär über `/api/events` als Server-Sent Events. Nach einem Reconnect wird ab der letzten ID weitergelesen; `/api/trace?since=` ergänzt Lücken. Polling bleibt als Rückfall bestehen. Der Client dedupliziert über Event-IDs, weil Live-Stream und Replay dieselben Ereignisse überlappen können.

Ein Heartbeat hält eine ruhige Verbindung als lebendig erkennbar. Wenn der Replay-Bereich abgeschnitten wurde, meldet der Server dies explizit; die Oberfläche bleibt veraltet markiert, bis die Nachladung vollständig aufgeholt hat. Modellantworten werden nicht Token für Token in den Chat gestreamt. Der Job läuft asynchron; Ereignisse und Trace machen den Fortschritt sichtbar.

## API, MCP und Integrationen

FACTORY bietet mehrere Zugänge auf denselben Daemon:

- **Web-Leitstand:** Jobs, Agenten, Sessions, Board, Missionen, Traces, Events, Routing und Provider-Einstellungen.
- **HTTP API:** Jobs und Sessions steuern sowie Status, Events, Missionen, Freigaben und Ergebnisse abfragen.
- **MCP / stdio:** FACTORY an MCP-kompatible Clients anbinden.
- **Optionale IDE-Hooks:** Freebuff-/Claude-artige Tool-Aufrufe auf dieselben Guard-Regeln abbilden.
- **GitHub-Integration:** Repository-bezogene Abläufe über die dafür vorgesehenen Connector- und Release-Pfade.

Die Oberfläche ist ein Client der Runtime. Sie besitzt keine zweite Job- oder Routing-Wahrheit. Der Daemon bleibt der Schreiber des persistenten Zustands.

<p align="center">
  <img src="docs/banners/characters/lillith.webp" alt="Lillith, The Evil Rein. Adversariales Review, Risikoprüfung und Fehlersuche." width="100%">
</p>

## Tests und Nachweise

Die Testkette trennt schnelle deterministische Gates, ausführlichere native Prüfungen, Browser-E2E, Docker-Fälle und echte Gewichts-Benchmarks. Ein einzelnes grünes Kommando wird nicht als Beweis für alle Betriebsarten ausgegeben.

Lillith steht für die adversariale Gegenprobe: Annahmen, Änderungen und Randbedingungen sollen brechen dürfen, bevor sie als belastbar gelten. Jenova gleicht anschließend unabhängig Behauptung, Testlauf und Artefakt ab. Weder Perspektive ersetzt einen tatsächlich ausgeführten Test.

<p align="center">
  <img src="docs/banners/characters/jenova.webp" alt="Jenova, Crosschecker. Unabhängiger Abgleich von Behauptung, Testlauf und Artefakt." width="100%">
</p>

```bash
npm test                              # schnelles Gate inklusive vorgeschaltetem Doku-Check
npm run test:deep                     # ausführliche native Tiefenabnahme ohne E2E
npm run test:separated                # Mission, lokales Release und Progression seriell
npm run test:e2e                      # kontrollierter Browser-E2E-Lauf
npm run test:deep:e2e                 # Tiefenabnahme mit ausdrücklich zugeschaltetem E2E
npm run test:hooks                    # Rollen, Pfade, Werkzeuge und Guards
npm run test:paths                    # absolute und interne Pfadgrenzen
npm run test:workspaces               # Workspace-Registry, Duplikate und Browse-Auth (33)
npm run test:routing                  # Router, Matrix, Persistenz und Live-Pfad
npm run test:models                   # Modell-Pool, Katalog, Auswahl und Gewicht
npm run test:models:ui                # Modell-Drawer im DOM-Shim gegen Daemon und Stub
npm run test:weights                  # Skalen, Prompt-Budget, Eskalation und Kennzahlen
npm run weights:report                # read-only Report zu Regret, Reject-Rate und Kosten
npm run benchmark:weights -- --yes    # echte Probe mit neutralen und kalibrierten Gewichten
npm run test:sessions                 # Sessions, Capabilities und Kontext
npm run test:hierarchy                # Delegation und atomare Batches
npm run test:intake                   # Lane-Entscheidung chat/quick/mission und Ausführung
npm run test:events                   # Event-Envelope, SSE-Stream, Replay und Reconnect
npm run test:github                   # OAuth-Flow, Repos, Klone und Worktrees gegen Stub
npm run test:job-input                # Eingabeklassifikation und Scope-Invalidierung
npm run test:missions                 # Missionsstufen, Evidenz und Release-Gate
npm run test:idle-channel             # Inbox, Wake, Abbruch und Scope-Revision
npm run test:domain                   # Domänenregeln
npm run test:identities               # Identitäten, Ton, Pool (Cap 100), CSV und Outjob
npm run test:guild                    # Gilde, Team-Auswahl, Cap 100, CSV und Outjob (35)
npm run test:l4                       # Brief-/Level-Ableitungen und Doppel-ID-Guard
npm run test:patches                  # Patch-Engine, Graph und API
npm run test:release                  # Release-Gate mit temporärem Git-Repo
npm run test:release:api              # Daemon und Chromium
npm run test:ui:responsive            # responsive UI-Prüfung
npm run test:docker                   # rotierender Docker-Fall
npm run test:docker:all               # alle Docker-Fälle
npm run pipeline:docker               # Container bauen, starten und Pipeline fahren
npm run hooks:install                 # lokalen Pre-Push-Hook aktivieren
```

`npm test` fährt zuerst die Suiten mit `gate: true` aus `factory/test/suites.mjs` in einem begrenzten Worker-Pool (auf Windows standardmäßig zwei Starter, sonst vier). Danach laufen die als `separated` markierten Kerntests — Mission, lokales Release und Progression — seriell und ohne 60-Sekunden-Wanduhr; ihre Ergebnisse zählen in dasselbe Gate. `npm run test:separated` fährt genau diesen Block allein. Zeitüberschreitungen und ein gerissenes Pool-Budget werden namentlich als Fehler benannt. Was nicht Teil des Gates ist, wird als nicht ausgeführt ausgewiesen und nicht als grüner Test gezählt.

`npm run test:deep` führt die ausführlichere native Tiefenabnahme aus. Die Workspace-Registry-Suite mit ihren 33 Checks ist dort als Deep-Teil registriert; das schnelle `npm test` bleibt unverändert. Browser-E2E ist davon getrennt und läuft über `npm run test:e2e`; mit `npm run test:deep:e2e` wird es ausdrücklich in die Tiefenabnahme aufgenommen. Docker-Nutzerfälle benötigen eine verfügbare Docker-Umgebung. Der Gewichts-Benchmark ist eine echte Probe und kein rein synthetischer Test. Die Messzahlen in `docs/audits/testkette/metrics.json` bleiben der dokumentierte Lauf vom 07.12.2026; der neue Deep-Teil verändert diesen historischen Lauf nicht.

> **Szene 05 · Das große Wort mit D**
>
> Die Implementierung ist fertig. Der Gate-Agent prüft Contract, offene Kindjobs und Evidenz. Tests liefern echte Ergebnisse; Diffs zeigen echte Änderungen.
>
> „Fertig?“
>
> „Fast. Erst wenn der Beleg da ist.“
>
> „Ihr seid wirklich schlecht darin, euch selbst zu feiern.“
>
> „Dafür ziemlich gut darin, nichts zu erfinden.“

Die aktuellen Messwerte und die zugehörigen Rohbelege stehen im [Messblock](docs/audits/testkette/runner-messung.md) und in [`metrics.json`](docs/audits/testkette/metrics.json). Die Zahlen werden aus den Messartefakten abgeleitet; ältere Zahlen in Texten sind kein Ersatz für den aktuellen Messstand.

Der vorgeschaltete Doku-Check prüft unter anderem Architekturangaben, Modulzahlen, UI-Module, Importbeziehungen, Zeilenanker und die Konsistenz des Messblocks. Der lokale Pre-Push-Hook führt `npm test` aus. Einmal pro Klon wird er mit `npm run hooks:install` aktiviert. Zusätzlich existiert ein GitHub-Actions-Workflow für die Skill-Progression; daraus folgt keine Behauptung, dass jede Teststrecke automatisch in CI läuft.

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

Seit dem Gilden-Schnitt ist der Model-Pool keine bloße Liste: jedes Modell/Provider-Paar
bekommt eine Identität mit ID, Name, Icon, Rolle, Ton und eigenen Skills. XP bleiben aus
`progression_ledger` abgeleitet, der Router-Score aus `model_scores` — keine zweite
Wahrheit. Pro Identität liegen höchstens 100 Bausteine; `compressGuildPool` verdichtet
deterministisch, `runGuildOutjob` ist der eine optionale LLM-Aufruf. Das Team sind sechs
Slots, gewählt aus Rollen-Vielfalt und einem Score aus XP, Router-Treue, sauberen Jobs
und Frische. Das ist die Bühnenauswahl; eine Routing-Grenze ist damit nicht verbunden,
der Router arbeitet weiter über den vollen Pool. `GET /api/guild` liefert Pool, Team und Skills in einem Abruf; die Sidebar
zeigt beides, `TeamGrowth` dieselben sechs Slots auf der Bühne.

Die React-L4 ist der Standard: `/` liefert `factory/ui/l4.html` und lädt
`factory/ui-dist/l4-app.js`, gebaut aus `factory/web/*.jsx` mit Vite. Der klassische
Leitstand bleibt unter `/klassik` (und `/index.html`) erreichbar — kein Rückbau,
nur ein anderer Eingang. Beide Shells teilen B's Optik: Cinzel, Plus Jakarta Sans
und JetBrains Mono liegen lokal als WOFF2 und werden über `/ui/fonts.css` geladen;
`theme-base.css` führt B's Tokens und Flächen, `theme.css` nur das klassische
Raster. Der Build ist kein
Browser-Nachweis; die mobile Ansicht wurde im Browser geprüft, die komplette
Bedienung nicht durchgeklickt.

```bash
npm start                 # 127.0.0.1:7717, Leitstand unter /
npm run build:ui          # baut factory/ui-dist/l4-app.js
npm run test:identities   # 25 Prüfungen: Seed, Ton, Pool, CSV, Outjob
npm run test:guild        # 35 Prüfungen: Gilde, Team, Cap 100, CSV, Outjob
```

API: `GET /api/identities`, `GET /api/identities/:role/pool`,
`POST /api/identities/{compress,outjob,update}`. Die Gilde liegt daneben:
`GET /api/guild` (Pool, Team und Skills in einem Abruf), `GET /api/guild/:id/pool`,
`POST /api/guild/{compress,outjob}`. `factory/data/guild-identities.csv` ist der
Laufzeit-Export, kein getrackter Seed.

<p align="center">
  <img src="docs/banners/07-grenzen.svg" alt="Kapitel 07: Grenzen" width="100%">
</p>

## Was FACTORY nicht kann: Grenzen und Betriebsmodell

FACTORY macht Abläufe nachvollziehbar und erzwingt definierte Übergänge. Sie kann nicht jede inhaltliche Behauptung eines Modells automatisch verifizieren.

- **Einzelplatzbetrieb:** SQLite und der Daemon sind für einen lokalen Betreiber ausgelegt, nicht als Mehrbenutzer-Datenbank für einen großen gemeinsamen Betrieb.
- **Netzwerk:** Standardmäßig Loopback. Exponierte Bindings benötigen einen Token; Wildcard-Bindings werden abgewiesen. Lokale Token-Pflicht kann gesondert aktiviert werden.
- **Inhaltliche Wahrheit:** Ein valider Contract bestätigt Struktur und Pflichtfelder. Ob eine Aussage stimmt, muss gegen Diff, Trace, Tests und unabhängige Evidenz geprüft werden.
- **Routing:** Scores sind datenbasierte Heuristiken. Ein guter Score garantiert keine gute nächste Antwort.
- **Provider:** Keys, Quoten, Preise und Modellverfügbarkeit ändern sich außerhalb der Runtime. Der Router kann Ausweichrouten bewerten, aber keine Provider-Verfügbarkeit herstellen.
- **Hardware:** Lokale Modelle sind durch die verfügbare Hardware und den jeweiligen Server begrenzt.
- **Dateisystem:** Die Patch-Engine kann gewöhnliche Fehler zurückrollen, bietet aber keine vollständige Crash-Atomizität über beliebige Dateisystemzustände.
- **Modellstreaming:** Modellantworten werden nicht Token für Token in die Oberfläche gestreamt. Der asynchrone Jobfortschritt ist über Events und Trace sichtbar.

Kurz gesagt: FACTORY organisiert Agentenarbeit, hält Zustände fest, setzt Rechte und Abnahmebedingungen durch und macht Entscheidungen prüfbar. Sie verwandelt eine falsche Prämisse nicht in eine richtige, nur weil mehrere Agenten sie nacheinander wiederholen.

<p align="center">
  <img src="docs/banners/08-orientierung.svg" alt="Kapitel 08: Orientierung" width="100%">
</p>

## Wo liegt was?

- [Das Runtime-Handbuch](factory/README.md) — API, MCP, Datenbank, Provider, Docker und die etwas längere Gebrauchsanweisung.
- [Die internen Hooks](factory/hooks/README.md) — wer was darf und wer besser die Finger davon lässt.
- [Das Leitstand-Design](factory/ui/DESIGN.md) — wie die Oberfläche gedacht ist.
- [Die Stage-Contracts](factory/contracts/stage-1-plan.contract.md) — sieben Contracts mit dem Bühnen-Feld `stageText`.
- [Die Bühnen-Identitäten](factory/identities.csv) — neun Rollen mit Ton, Idle-Satz und Stage-Text als getrackter Seed.
- [Die Gilden-Logik](factory/lib/guild.mjs) — Model-Pool-Identitäten, Team-Auswahl, Cap 100 und Outjob.
- [Das Agenten-Asset-Labor](docs/agent-assets/lab.html) — fünf Perspektiven, 30 Pool-Porträts, sechs Zustände, zwei Animations-Sheets und die Raumbühne: ein Büro in sechs Lichtern, Figuren als Freisteller, Requisiten als eigene Ebenen. Im Leitstand liegt der Raum als eigene Ebene unter dem Graphen (Situation aus Uhr und Job-Lauf), mit Rückfall auf die gezeichnete Werkstatt, wenn das PNG fehlt.
- [Die L4-Seite](factory/ui/l4.html) — die React-Bühne als Standard-Leitstand unter `/`, gebaut nach `factory/ui-dist/l4-app.js`.
- [Der Factory-Skill](skill/factory-daemon/SKILL.md) — Bedienungsanleitung für Agenten. Ja, auch Roboter brauchen Handbücher.
- [Der Acceptance-Contract](skill/acceptance-contract.md) — was ein Job abliefern muss, bevor er sich auf die Couch legt.
- [Das Gewichtssystem](docs/weights.md) — welche Zahl was bedeutet, wie man Wirkung sieht und was ausdrücklich nicht gewichtet ist.
- [Der Gewichts-Benchmark](docs/benchmarks/weights-benchmark.md) — drei serielle Proben mit echten Jobs: was sich durch Kalibrierung geändert hat und was nicht.
- [Die offene Arbeit](todo.md) — was noch fehlt, der aktuelle Messstand und die ehrlichen Grenzen.
- [Die Meilensteine](MILESTONES.md) — abgeschlossene Aufträge, Belege und die Chronologie als retrospektive Roadmap.
- [Die README-Banner](docs/banners/build.mjs) — drei Kapiteltrenner bleiben generierte SVGs; fünf Charakterbanner liegen als statische WebP-Dateien unter `docs/banners/characters/`. Alle fünf folgen demselben breiten Banner-Raster und derselben visuellen Kennzeichnung. Die Figuren sind redaktionelle Perspektiven, keine Runtime-IDs. `node docs/banners/build.mjs --check` prüft beide Gruppen gegen die README und meldet fehlende oder verwaiste Referenzen.
- [Die Architektur-Landkarte](docs/ARCHITEKTUR.md) — Modulgrenzen, Abhängigkeiten, Zuständigkeiten und geprüfte Code-Referenzen.

---

<p align="center">
  <strong>FACTORY</strong><br>
  <sub>Dein Agent sagt „fertig“. FACTORY fragt nach dem Zustand, dem Ergebnis und dem Beleg.</sub>
</p>
