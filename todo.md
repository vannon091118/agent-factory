# Agent Factory — Abarbeitung

Stand: 2026-12-05. Dieses Dokument ist die ehrliche Arbeitsliste, kein Wunschzettel.
`[x]` heißt implementiert und mit einem Befehl geprüft; `[ ]` heißt offen oder nur
teilweise belegt. Punkte mit **(NEU)** waren in der vorherigen Fassung nicht vollständig
enthalten und sind hier aus der aktuellen Anforderung ergänzt.

## Root-Wiederherstellung nach dem Löschunfall

- [x] Zum Wiederherstellungszeitpunkt gab es kein Git-Repo im Workspace (`git rev-parse`
  schlug fehl). Inzwischen ist `git init` erfolgt und der private Remote
  `https://github.com/vannon091118/agent-factory` eingerichtet und der initiale Commit
  `703b826` gepusht. Das vorhandene Backup
  `/c/Users/vanno/OneDrive/Desktop/Agent factory.zip` (Zeitstempel 2026-12-05 07:16, vor dem
  Löschen) enthält die versionierten Root-Dateien `package.json`, `README.md` und `todo.md`.
  Diese drei wurden exakt aus dem Archiv zurückgespielt; die SHA-256-Werte wurden gegen die
  Archiv-Einträge geprüft. `.gitignore` und `.dockerignore` waren nie weg.
- [x] `RTK.md` ist **nicht** im Backup enthalten und war damit nicht als versionierte Datei
  belegt. Die aktuelle Datei ist aus den vom Nutzer gelieferten RTK-Regeln rekonstruiert;
  diese Abweichung ist hier bewusst dokumentiert.
- [x] Beim ersten GitHub-Versuch wurde über die verbundene vannon-Art-Integration ein
  leeres privates `vannon-Art/agent-factory` angelegt. Das aktive, authentifizierte Repo
  ist `vannon091118/agent-factory`; das Duplikat wurde nicht gelöscht und wird hier als
  bewusste offene Aufräum-Entscheidung dokumentiert, weil Löschen ein separater,
  irreversibler Schritt ist.
- [x] Zusätzlich fehlten fünf Dateien aus dem Archiv, die nicht unter die Root-Löschung
  fielen: `factory/.dockerignore`, `factory/hooks/freebuff-hooks.json`,
  `factory/hooks/freebuff-hooks.mjs`, `factory/hooks/README.md` und
  `factory/state/hooks.jsonl`. Sie wurden bytegenau aus demselben Zip zurückgespielt; die
  SHA-256-Werte stimmen mit den Archiveinträgen überein. Ein vollständiger Abgleich aller
  Archiveinträge (ohne Laufzeit-/Test-Temp) findet keine weitere fehlende Datei mehr.
- [x] `package.json` wurde nach der exakten Wiederherstellung nur um
  `test:rotation:self`, `test:run-all:self` und den neuen `test`-Einstieg `verify.mjs`
  ergänzt. Das ist die einzige gewollte Abweichung vom Backup.
- [x] `README.md` und `todo.md` wurden nach der exakten Wiederherstellung um den neuen
  Neun-Fall-Stand, die Session-/Rebudget- und 429-Fälle sowie die Selbsttests ergänzt.
  Die Abweichungen sind in den jeweiligen Abschnitten begründet.

## P0 — Testrotation: jeder Lauf ein neuer, integrierter Fall

- [x] `factory/test/rotation.mjs` zieht pro Lauf genau einen von neun Fällen weiter. Der
  Zustand liegt in `os.tmpdir()/agent-factory-rotation-<checkout-hash>.db`, nicht in
  `factory/test/.tmp`, weil E2E dieses Verzeichnis vor jedem Start leert. SQLite
  `BEGIN IMMEDIATE` serialisiert Läufe, `COMMIT` schreibt Zähler/Fehlerfall atomar;
  `FACTORY_TEST_CASE=0..8` pinnt einen Fall für die Reproduktion;
  `FACTORY_TEST_CASE_ID=<fall-id>` pinnt ohne Indexkopplung.
- [x] Die neun Fälle sind absichtlich **nicht** isoliert:
  - Hot-Peak plus Provider-Pin plus Job-Queue: gleiche Tokens/Qualität, nur Peak trennt;
    `hotPenalty` und Score-Unterschied werden geprüft.
  - Provider-Pin plus zweites Modell plus Job-Persistenz.
  - Hierarchie-Dedupe über zwei Ebenen inklusive `parent_id` des Großkindes.
  - Mission-Handoff mit Contract-Gate und fehlendem-Contract-Negativfall.
  - Echter Daemon: Session und Mission per HTTP, sieben Stufen, Session-Bindung.
  - Session-Budget/Rebudget: gewichtete Notizen werden verdrängt, Digest und Rebudget
    bleiben im Budget, `chooseRoute()` liefert das Modell, der Job hängt an der Session.
  - Compression/Rebudget: Modellfenster senkt das Session-Budget, Kern-Notiz überlebt,
    Prompt-Kompression bleibt unter dem Byte-Deckel, Router-Modell landet im Job.
  - 429-Fallback: echter Daemon plus Stub, NVIDIA 429, Agnes übernimmt, Provider/Modell im
    persistierten Job, NVIDIA als Fehler gescort.
  - Blockiertes Kind blockiert die Mission über den Baumfehler und die Kind-Zeile.
- [x] `npm test` läuft über `verify.mjs`: `run-all.mjs` (E2E und Rotation), danach
  `rotation-state.mjs` und `run-all-self.mjs`. Ein roter E2E-Lauf verhindert den nächsten
  Rotationsfall nicht; `run-all-self` beweist den Gesamt-Exit ungleich null.
- [x] Die Fälle sind kausal integriert, nicht nur im selben Prozess: Der Hot-Peak trifft
  denselben Mistral-Kandidaten, den der Router danach abwerten muss; das gewählte Modell
  landet im Job; das Großkind wird per `parent_id` am Kind geprüft.
- [x] Der Zähler wird erst nach erfolgreichem Fall fortgeschrieben, ein roter Fall wird beim
  nächsten Lauf wiederholt. Checkout-Hash im Dateinamen trennt Arbeitsbäume; die
  SQLite-Transaktion hält den Zustand über den Lauf und verhindert parallele Doppelziehungen.
  `FACTORY_TEST_CASE` validiert Bereich und Ganzzahl.
- [x] `test:rotation:self` prüft Zähler, Override, absichtlich roten Fall, kaputten State
  (Exit ungleich 0 statt still Fall 0) und den Fehler-Hook für die drei neuen Fälle.
- [x] `test:run-all:self` beweist per Fake-Skripten: E2E rot, Rotation startet trotzdem,
  Gesamt-Exit ist ungleich null.
- [ ] Weitere Rotationsfälle für Capability-Registry, echte Token-/TPM-Rebudgetierung und
  semantische Compression fehlen; die Rotation deckt neun Pfade ab, nicht den ganzen Baum.
- [ ] Die Rotation ist eine feste Neun-Liste, kein pro Turn generierter Testfall. Sie zieht
  einen anderen Fall, erfindet aber keine neue Kombination.

## P0 — Autonome Mission, Dauer-Orchestrator & Multi-Modell-Routing

- [x] Der Heartbeat hält die Rolle `orchestrator` als **eine** aktive Agenteninstanz; nach
  einem Retirement legt er sie neu an. `GET /api/agents` und `orchestrator.persistent`
  belegen die Instanz, `orchestrator.heartbeat` den Takt.
- [x] Default B: Im UI ist nur `orchestrator` wählbar. Der flache Schwarm bleibt als API für
  einen externen A-Agenten; alle anderen Rollen entstehen als Kinder-Jobs des Orchestrators.
  Ein externer Agent startet dieselbe Mission über MCP `factory_mission`.
- [x] Der Router betrachtet **alle** konfigurierten Chat-Modelle jedes Key-Pools als
  Kandidaten, nicht nur das Default-Modell. `routing.all_models` belegt zwei Modelle
  desselben Providers; Last wird pro Provider+Modell reserviert und freigegeben.
- [x] Fehlerquote und echte Token-Peak-Last (`peak_tokens`, nicht nur Durchschnitt) werden
  aus `model_scores` direkt in den nächsten Routing-Score eingerechnet
  (`routing.error_pressure`, `routing.hot_peak`, `routing.peak_hot`); das Dashboard ist nur
  Anzeige, nicht die Steuerung.
- [x] Autonome Mission: Planung → adversarialer Plan-Review → Implementierung →
  adversarialer Review → Härtung → Endabnahme → Push. Jede Stufe ist ein Orchestrator-Job;
  der Heartbeat startet die nächste erst, wenn der komplette Job-Baum terminal und
  fehlerfrei ist (`mission.advance_*`).
- [x] Push ohne Freigabe wird als `blocked` mit Grund gespeichert; es wird kein
  `publish`-Job erfunden (`mission.push_blocked`, `mission.no_fake_push`).
- [ ] Echte LLM-E2E-Mission mit allen sieben Stufen und einem realen Git-Remote/Push:
  Das Remote existiert, aber es gibt keine Push-Freigabe für die Mission; nur die
  Stufenmaschine ist ohne LLM getestet.

## P0 — Orchestrator, Session Manager & Kontext-Widerlegungsprobe

- [x] **(NEU)** Swarm-Agentenauswahl enthält `orchestrator`; er wird als persistente Instanz
  geführt. Default B blendet die anderen Rollen im UI aus, statt sie als Einstieg anzubieten.
- [ ] **(NEU)** Session Manager für neue Pipeline-Swarmläufe: Session-Auswahl inklusive Projektauswahl analog zur Chat-Session-Auswahl (`name` \+ `project`, Auswahl im Composer). API und UI-Handler existieren (`POST /api/sessions`, `#new-session`); im echten Browser ist die Erstellung nicht reproduzierbar getestet. Der frühere WIP-Satz „Sessions lassen sich nicht erstellen“ ist damit widerlegt, der Browser-Test bleibt offen.
- [ ] **(NEU)** Widerlegungsprobe für den Kontext unter Last: Kontext darf während der Pipeline nie überlaufen, bleibt persistiert und gewichtet. Teilweise: Digest- und Prompt-Hard-Cap sind getestet (`session.digest_bounded`, `session.prompt_hard_cap`, `context.prompt`); ein Last-/Parallelstress mit vielen gleichzeitigen Sessions fehlt.
- [x] **(NEU)** Beim Spawnen eines Agenten legt der Smart Router ein Modell fest.
- [x] **(NEU)** Nach jedem Turn wird ein Score-Vektor aus Qualität, Verfügbarkeit, Latenz und Tokenverbrauch gelernt und je Aufgabenklasse, Provider und Modell per EWMA gespeichert.
- [x] `orchestrator` ist eine wählbare Rolle (`factory/roles/orchestrator.txt`).
- [x] Orchestrator läuft als **eine** persistente Agenteninstanz, nicht als Chat-Fork pro Batch.
- [x] `board.checked` akzeptiert `orchestrator`; jeder Pfad/Dateiname (`factory/lib/orchestrator.mjs`) wird auf den Rollen-Basename kanonisiert. Geprüft mit `session.checked_alias` und `session.checked_path_alias`.
- [x] Orchestrator kann Jobs per Tool `dispatch_job` einreihen, aber nur an den direkten Untergebenen `department-manager`; der flache Batch bleibt über `POST /api/sessions/:id/swarm` erreichbar.

### Hierarchische Projektorchestrierung

- [x] Rollen `department-manager` und `team-lead` existieren als echte Prompts.
- [x] Harte Delegationskette: `orchestrator` → `department-manager` → `team-lead` →
  `code-researcher`/`editor`/`crosscheck`/`test-agent`. Ebenensprünge werden abgelehnt.
- [x] Nur diese drei Managerrollen sehen `dispatch_job`; Editoren und Researcher können keine
  Jobs einreihen. Der Orchestrator implementiert nicht selbst.
- [x] `POST /api/sessions/:id/swarm` mit `{hierarchical:true}` startet genau einen
  Orchestrator-Job; der UI-Button heißt unter Default B `orchestrator` und startet eine
  Mission (`POST /api/missions`).
- [x] Kind-Jobs tragen `parentId` (Schema-Erweiterung `jobs.parent_id`) und bleiben in derselben
  Session; `npm run test:hierarchy` belegt die Kette, Persistenz und Ablehnungen.
- [x] Ein Manager-Contract mit `complete` ohne mindestens einen Kind-Job wird als ungültig
  abgelehnt; blockierte Manager dürfen ohne Kind enden. `dispatch_job` dedupliziert identische
  Aufträge und deckelt auf 12 Kinder pro Job.
- [x] Contract verlangt für Orchestrator/Abteilungsmanager/Teamlead zusätzlich `scope` und
  `acceptance`, damit Delegation nicht ohne Abnahme passiert.

## P0 — Routing, Multi-API / RPM-Steuerung & Kosten

- [x] **(NEU)** Agenten werden über verschiedene APIs/Key-Pools nach Bedarf und RPM-Limit geroutet, damit parallele Arbeit nicht einen Key ausreizt oder eine 429-Kaskade auslöst.
- [x] **(NEU)** Parallele Batches routen: viele kleine Kontextsammler, wenige Denker, kleine Editoren je Abdeckungsbereich, viele Reviewer (`config.batch`, Default 4/1/2/3); `0` wird per `??` respektiert, nicht durch einen Default überschrieben.
- [x] Provider-Spread beim Spawn und pro Job; getrennte Key-Pools.
- [x] RPM-/Kapazitätsprüfung mit Inflight-Reservierung statt 429-Kaskade.
- [x] Gelernte Score-Vektoren (`quality`, `reliability`, `speed`, `efficiency`, `availability`) je Aufgabenklasse, Provider und Modell; EWMA in SQLite.
- [x] 429-Fallback und Contract-Retries werden pro Versuch verbucht, nicht dem erfolgreichen Fallback-Provider als Strafe angehängt. Outcomes aller Versuche werden gesammelt.
- [x] Testmatrix mit neun Szenarien (drei Reihenfolgen × Worker 1/3/6) und statischem Vergleich.
- [x] **(NEU)** Test-Implementierungen mit verschiedenen Konfigurationen und Pipeline-Reihenfolgen fahren und statisch vergleichen (`routing-matrix.mjs`).
- [x] Live-Test mit echtem Daemon und Stub: Spread über Agnes/NVIDIA/OpenRouter, injizierter 429 auf NVIDIA, erfolgreicher Fallback auf Agnes.

## P0 — Rollen, Schreibrechte & Self-Improvement-Blocker-Analyse

- [x] **(NEU)** Der `editor`-Rolle sind Schreibrechte gegeben, soweit der Zielbereich es
  zulässt; Pfad-, Symlink- und Secret-Schutz sind aktiv.
- [x] `editor` ist die einzige Rolle mit `write_file`/`replace_in_file`.
- [x] Schreibfehler werden als Fehler gemeldet, nicht als Erfolg ausgegeben.
- [ ] **(NEU)** Self-Improvement bei Blockern untersuchen: warum ein Blocker erkannt, aber
  nicht selbstständig behoben wird.
  Analyse: Der `test-agent` hat absichtlich kein Ausführungswerkzeug; `node --test` ist damit
  strukturell unmöglich, nicht nur eine fehlende Freigabe. Der `editor` schreibt lokal, aber
  das Pipeline-Projekt ist im Container read-only (`/project:ro`), also scheitert dort auch der
  erlaubte Schreibpfad. `board.release` liefert eine Freigabe in den laufenden Tool-Loop, aber
  niemand im Schwarm darf sie für den Test-Agenten erteilen. Zusätzlich können fehlende
  Pflichtfelder (`scope`, `acceptance`) einen Lauf mit Exit 95 beenden. Es gibt keinen
  automatischen Reparatur-Loop für diese drei Fälle; das ist offen, kein erledigter Fix.

## P0 — Sessions und Kontext

- [x] `sessions` mit Name, Projekt, Status und hartem Byte-Budget.
- [x] `session_notes` mit Gewicht; wichtige Notizen überleben die Budget-Verdrängung.
- [x] Prompt bekommt nur einen Digest innerhalb von `sessionContextBytes`; Roharchiv bleibt in SQLite.
- [x] Der fertige Prompt wird zusätzlich hart auf `contextMaxBytes` gekappt; Systemprompt und
  User-Prompt werden zusammen budgetiert, `context.prompt` trace't Bytes, Systemanteil,
  Gesamtbytes und `trimmed`.
- [x] Beweis-Test: Digest und Prompt überschreiten ihr Budget nie, hohes Gewicht bleibt sichtbar,
  verworfene Notizen werden gezählt.
- [x] API: `GET/POST /api/sessions`, `GET /api/sessions/:id`, `POST /api/sessions/:id/close`.
- [x] UI: Session-Auswahl mit Projekt, neue Session, Job mit `sessionId`, Schließen-Knopf.
- [x] Batch-Start über `POST /api/sessions/:id/swarm` und UI-Button `schwarm`.
- [x] Batch-Politik in `config.batch`: viele Kontextsammler, ein Denker, kleine Editoren,
  mehrere Reviewer.
- [x] Geschlossene Sessions nehmen keine neuen Jobs an (HTTP 400) und starten keinen Schwarm
  (HTTP 409); UI kennzeichnet `geschlossen` und blockiert den Start vorab.
- [x] Schwarm-Jobs werden atomar eingefügt (`enqueueBatch`): validieren, dann alle oder keiner;
  eine Schließung während des Aufbaus hinterlässt keinen halben Batch.
- [x] Zieltext im Schwarm auf 4000 Zeichen, Projekt auf 240 Zeichen gekappt.
- [ ] Feingranulare Abdeckungsbereiche werden aus dem Zieltext abgeleitet, noch nicht aus einem
  geprüften Dateibaum-Plan.
- [ ] Session-Digest wird noch nicht semantisch zusammengefasst; Gewichtung ist
  status-/rollenbasiert.

## P0 — Mission 3: Adaptive Runtime Compression & Capability Intelligence

Verbindlich in die bestehende Compression-Mission integriert, keine parallele Insellösung.
Status: **spezifiziert, noch nicht implementiert.** Vorhanden sind nur statische
Provider-Felder (`contextWindow`, `maxTokens`), der Prompt-Hard-Cap und der gewichtete
Session-Digest. Eine semantische Compression-Schicht existiert noch nicht.

### A. Modell-Capability-Registry

- [ ] Registry je Provider/Modell mit Context Window, maximalen Input-/Output-Tokens,
  Tokenizer/Tokenzählmethode, Thinking-Fähigkeit und Output-Reservierung,
  Embedding-Dimensionen, Rerank-Fähigkeit, maximaler Batchgröße, RPM/TPM/Inflight,
  Free-Tier-/Tageskontingent, Herkunft, Aktualisierungszeitpunkt und Vertrauensstatus.
- [ ] Aktualisierung über Provider-Metadaten oder offizielle APIs; wo das nicht geht,
  versionierte Modellprofile mit Ablaufzeit und konservativem Fallback.
- [ ] Keine erfundenen Limits, keine Annahme unbegrenzter Kapazität; fehlende Werte werden
  als `unknown` mit sicherem Default gespeichert, nicht als `Infinity`.
- [ ] Integration in `providers/index.json`, `providers.mjs`, `model-router.mjs` und eine neue
  persistente Tabelle; Qualitäts-/Effizienz-Scores bleiben getrennt.

### B. Modellbindung pro Agent-Run

- [x] Der Smart Router bestimmt beim Spawn das Arbeitsmodell; `jobs.model`/`jobs.provider`
  bleiben für den Run gespeichert.
- [ ] Compression-Schicht erhält das Capability-Profil des gebundenen Modells und berechnet
  daraus das individuelle Kontextbudget.
- [ ] Bei Provider-Fallback wird das Budget anhand des tatsächlich verwendeten Ersatzmodells
  neu berechnet; Kontext wird erneut atomisiert, verdichtet oder rekonstruiert.
- [ ] Keine unbemerkte Vermischung von Modellprofilen; der tatsächliche Modellwechsel wird
  mit altem/neuem Budget getract.
- [ ] Harter Blocker: `llm.mjs` wechselt den Provider innerhalb von `chat()`, nachdem der
  Prompt gebaut wurde. Es braucht einen Rebudge-/Repack-Hook vor dem Senden, nicht nur einen
  Provider-Namen im Ergebnis.

### C. Adaptive Kompression

- [ ] Stärke der Atomisierung/Verdichtung dynamisch aus Aufgabenklasse, Rolle,
  Kontextbudget, Relevanz der Atome, Informationsdichte/Redundanz, Output-Reservat und
  historischer Erfolgsquote bestimmen.
- [ ] Rollenprofile für Code-Editor, Reviewer, Researcher und Orchestrator getrennt führen.
- [ ] Kompression nicht allein über eine feste Token-Prozentzahl auslösen.
- [ ] Pflichtinformationen (Auftrag, Scope, Acceptance, Evidence, offene Fehler) dürfen nie
  stillschweigend verschwinden; Verlust wird als Fehler oder Warnung gemeldet.

### D. Semantische Infrastruktur

- [ ] Embedding, Retrieval, Reranking und generative Verdichtung als unabhängig
  kombinierbare Fähigkeiten implementieren, nicht als einen fest verdrahteten Pfad.
- [ ] Provider-Adapters für NVIDIA Nemotron Embed/Rerank, Voyage Embedding/Reranking und
  Cloudflare Workers AI; Auswahl nach Qualität, Durchsatz, Free-Tier und Zuverlässigkeit.
- [ ] Semantische Embeddings und Smart-Router-Scores getrennt speichern.

Belegte Provider-Fakten (Stand 2026-12-05; offizielle Docs, Unsicheres markiert):

| Provider | Embedding | Rerank | Wichtige Grenzen |
|---|---|---|---|
| NVIDIA NIM | Nemotron 3.5 Embed 1B/8B, 2048 Dimensionen, 32K Quelle, gehostet 10.240 Tokens/Item | Nemotron 3.5 Rerank 8B; 1B geplant/gehostet unbestätigt | ca. 40 RPM für die meisten Build-Modelle; keine publizierte Batch-Obergrenze; Trial, keine Produktionsgarantie |
| Voyage AI | voyage-4-large/4/lite/code-4, 32K, 1024 Default-Dimensionen (256/512/2048 wählbar), max. 1000 Inputs/Request | rerank-3/3-lite, 32K, max. 1000 Dokumente, 600K Tokens/Request | 200M Free-Tokens für aktuelle Embedding-/Rerank-3-Modelle; Trial-Rate ohne Zahlungsmethode nicht dokumentiert |
| Cloudflare Workers AI | bge-base 768 Dim./512 Tokens, bge-large 1024/512, bge-m3 1024/60K, qwen3-embedding 0.6B 1024/8192 | bge-reranker-base, Grenzen nicht publiziert | 10.000 Neurons/Tag, danach kostenpflichtig; 3000 RPM Embeddings, 2000 RPM Classification |

Ungeprüft und vor Implementierung zu verifizieren: NVIDIA-8B-Dimensionsbereich, Embed-Batchmaximum,
gehostete Verfügbarkeit des Rerank-1B; Cloudflare-BGE-M3-Dimensionen aus der AI-Search-Tabelle;
Voyage-Trial-Rate ohne Zahlungsmethode.

### E. Batch-Orchestrierung

- [ ] Keine globale feste Batchgröße; Batching/Parallelität dynamisch aus RPM, TPM, Inflight,
  Tageskontingent, Latenz und Providerfehlern.
- [ ] Runtime-Retrieval und Background-Embedding getrennt betreiben; Hintergrundarbeit darf
  Agenten-Runs nicht blockieren.
- [ ] Batchgrößen 1/4/8/16/32/64 und adaptive Parallelität messen.
- [ ] Bestehende Grenze: `config.workers` ist fest 1–8, TPM wird nur beobachtet, Tageskontingente
  fehlen.

### F. Self-Improvement

- [ ] Lernen aus echten Job-Ergebnissen: erfolgreiche Atomisierung, unnötig entfernte
  Informationen, bestes Embedding/Ranking, rollenabhängige Kompressionsstrategie,
  Provider-Kapazität.
- [ ] Optimierungen nur nach Golden-Test, Vergleich und versioniertem Rollout übernehmen.
- [ ] Bestehende Grenze: `model_scores` lernt nur Modell-Outcomes, keine
  Kompressionsstrategie oder Informationsverlust.

### G. SQLite

- [ ] Bestehende SQLite-Infrastruktur erweitern um semantische Atome, Vektoren,
  Modellversionen, Dimensionen, Quell-IDs, Kompressionsversionen, Benchmarks und
  Provider-Metriken.
- [ ] Vektoren bei Modell-/Dimensionswechsel getrennt behandeln; Rohdaten bleiben
  rekonstruierbar.
- [ ] Migrationen versioniert und wiederholbar machen; neue Tabellen kommen per
  `CREATE TABLE IF NOT EXISTS`, es gibt noch kein `schema_migrations`-Framework.

### H. Abnahme Mission 3

- [ ] Statische Golden-Tests und echte E2E-Läufe für: dynamische Budgets verschiedener Modelle,
  Modellwechsel mit Neubudgetierung, rollenabhängige Kompressionsstärke, Embedding/Ranking
  mit mehreren Providern, Batchgrößen 1–64/adaptive Parallelität, Fallback ohne
  Kontextverlust, keine verlorenen Pflichtinformationen, bessere Tokenökonomie bei
  mindestens gleicher Aufgabenqualität.
- [ ] Endkonfiguration aus Messergebnissen ableiten, nicht vorab festlegen.

## P0 — Mission 4: Persistent Cozy Office & Traceification

Status: **spezifiziert, noch nicht implementiert.** Vorhanden sind `agents`,
`agent_status`, `jobs`, `events`, `runs` und der abgeleitete UI-Graph; ein persistentes
Büro-Projektionsmodell fehlt.

### A. SQLite als kanonische Quelle

- [ ] Nur die bestehende Node.js-/SQLite-Infrastruktur nutzen; keine zweite DB, kein
  localStorage als einzige Wahrheit.
- [ ] Migrationsfähige Tabellen für Agent-Identitäten, Arbeitsplätze, Räume/Layout-Versionen,
  Möbel/Objekte, Freischaltungen, Traceification-Fortschritt, verarbeitete Factory-Events,
  Event-Sequenz und Synchronisationsstand.
- [ ] Dedizierte durable Event-Tabelle statt des Trace-Logs: `events` wird bei 50k
  Einträgen gepruned und ist damit kein replizierbarer Office-Store.

### B. Identität und Rolle trennen

- [ ] `agent_identities` (dauerhafte Charakteridentität) von `agents` (Run/Rolle) und
  `jobs` (konkreter Arbeitslauf) trennen.
- [ ] Orchestrator bekommt einen dauerhaft reservierten zentralen Arbeitsplatz.
- [ ] Rollenwechsel ändert den Charakter nicht; neue Runs derselben Identität erzeugen keine
  neuen Charaktere. Bestehende Agenten werden per Backfill einer Identität zugeordnet.

### C. Ereignisbasierte Raumveränderungen

- [ ] Jede Raumveränderung trägt auslösendes Event, Event-ID, Agent-ID,
  Verifikationsstatus, Freischaltungsregel, Zeitpunkt und Idempotency-Key.
- [ ] Wiederholte Events erzeugen keine doppelten Gegenstände; `processed_events` mit
  UNIQUE-Event-ID und UNIQUE-Idempotency-Key.
- [ ] Nur verifizierte Arbeit löst dauerhafte Veränderungen aus, nicht bloße Aktivität.

### D. Traceification

- [ ] Fortschritt aus Aktivität, erfolgreicher Arbeit, verifizierter Qualität, Zusammenarbeit
  und Self-Improvement getrennt modellieren.
- [ ] Nur nachgewiesene Verbesserungen schalten dauerhafte Entwicklungsstufen und neue
  Raumbereiche frei.

### E. Synchronisierung

- [ ] Büro, Graph und Forum beziehen ihre Daten aus denselben Factory-Events und persistenten
  Datensätzen.
- [ ] Event-Replay ergibt einen identischen Raumzustand; UI-Refresh und Backend-Neustart lösen
  keine zusätzlichen Veränderungen aus.
- [ ] Manuelle Möbelverschiebungen sind explizite Events mit späterer Sequenz, kein flüchtiger
  Client-State.

### F. Abnahme Mission 4

- [ ] Tests für SQLite-Neustart, vollständigen Event-Replay, doppelte Events,
  Agent-Rollenwechsel, parallele Runs, archivierte Identitäten und manuelle
  Möbelverschiebungen.
- [ ] Nachweisen, dass Raum, Charaktere, Beziehungen, Dekoration und Fortschritt vollständig
  wiederherstellbar sind (identischer JSON-Hash nach Replay).

## P1 — Pipeline, Runner-Fehlerpfade & Refactoring

- [x] **(NEU)** Selbstständiger Build/Start im Runner: `pipeline-docker.mjs` baut das Image,
  startet den Stack, wartet auf Health und prüft den Port; kein manuelles
  `docker compose up -d --build` mehr nötig.
- [x] **(NEU)** Grüner Lauf des Endstands nach Session-/Orchestrator-/Routing-Änderungen:
  Gate `complete`, finaler Crosscheck `verdict=pass_with_notes`, Exit 0.
- [ ] **(NEU)** Runner-Duplikation reduzieren: gemeinsame Client-/Szenario-Schicht für
  Docker-Runner (~150 Zeilen) und lokalen Runner (~180 Zeilen). Noch nicht umgesetzt.
- [ ] **(NEU)** Tests für Fehlerpfade des Runners: fehlender Contract, fremder laufender Job,
  Docker-Ausfall, blockierter Abschluss. Aktuell deckt der Lauf die Erfolgskette und den
  stochastischen Contract-Fehler ab, aber keine deterministischen Fehler-Injektionen.
- [x] **(NEU)** Wartbarkeit: Board-Regel liegt zentral in `factory/test/pipeline-config.json`,
  nicht hartkodiert im Runner; Compose-Projekt, Service, Fixture-Marker und Port kommen aus
  dieser Konfiguration. Die Host-/Container-Pfade (`fixture`, `fixtureInContainer`) sind
  bewusst getrennt, keine doppelte Konstante.
- [x] `npm run pipeline:docker` baut das Image selbst, startet den Stack, wartet auf Health und
  prüft den Port.
- [x] Externe Fixture-Prüfung im Container mit `EXTERNAL_TEST_EXIT=1` als erwartetem PASS.
- [x] Gate muss `complete` liefern, Abschluss-Crosscheck `verdict=pass` oder
  `pass_with_notes` (Notizen dokumentiert).
- [x] Lokaler Runner hat dieselbe Gate-/Crosscheck-Semantik und prüft echte Contracts.
- [x] Test-Agent bleibt absichtlich ohne Ausführungswerkzeug; das ist die Testgrenze, kein
  versteckter Erfolg.
- [ ] Der Lauf ist stochastisch: ein Modell kann Pflichtfelder (`scope`, `acceptance`) auslassen
  und Exit 95 liefern; das ist ein Contract-Fehler, kein Pipeline-Erfolg. Der letzte Lauf war
  grün, eine Erfolgsgarantie ist das nicht.

## P1 — Browser & Büro-/Forum-Visualisierung (echte Factory-Ereignisse)

- [x] **(NEU)** Konsole fehlerfrei: Nach Reload des Leitstands keine
  `ERR_INCOMPLETE_CHUNKED_ENCODING`- oder Netzwerkfehler; alle gepollten APIs antworten 200.
- [ ] **(NEU)** Büro- und Forum-Reaktionen auf echte Factory-Ereignisse:
  Agent angelegt → eigener Charakter/Arbeitsplatz; Auftrag → Licht/Aufgabe; erfolgreicher Job
  mit Receipt → Fortschrittsobjekt; Zusammenarbeit → sichtbare Verbindung; Review/Tests grün →
  Bücher/Werkzeuge/Whiteboard; verifizierte Self-Improvement-Änderung → dauerhafte
  Raumverbesserung; stillgelegter Agent → Archiv/Alumni. Der Schwarm-Graph reagiert bereits auf
  Agenten, Jobs, Keys und Receipts; ein Büro/Möbel-Modell mit diesen Regeln fehlt.
- [ ] **(NEU)** Zentraler Arbeitsplatz & persistente Identitäten: Der Orchestrator hat den
  zentralen Knoten, Agenten sind DB-Instanzen mit Historie, das Forum existiert. Ein eigener
  „zentraler Arbeitsplatz“ und ein sozialer Büro-Mittelpunkt mit echten Aktivitäten sind noch
  nicht als durchgängige UI-Mechanik belegt.
- [ ] **(NEU)** Idempotenz / langsame Einrichtung: wiederholte Events und UI-Refreshes dürfen
  keine doppelten Möbel erzeugen; nur verifiziertes Self-Improvement schaltet etwas frei.
  Noch kein Office-State, also auch kein Idempotenz-Nachweis.
- [x] Nach dem letzten Build Leitstand auf `http://127.0.0.1:7717` geöffnet; Session-Auswahl,
  Schließen- und Schwarm-Knopf sind im DOM vorhanden (`#session`, `#close-session`, `#swarm`).
  Die Container-DB hatte in diesem Lauf keine Session, deshalb war die Auswahl leer.
- [x] Konsole nach Reload auf `ERR_INCOMPLETE_CHUNKED_ENCODING`/Netzwerkfehler geprüft:
  keine Konsolenfehler, nur erfolgreiche API-Polls.
- [x] Snapshot mit laufendem Job und Worker aufgenommen (DOM-Snapshot, Job `crosscheck`
  running, Provider/Key-Auslastung sichtbar).

## P1 — Sicherheit und Betrieb

- [x] **(NEU)** Custom-Ziel vs. Fallback-Base-URL: `FACTORY_BASE_URL` erreicht keine
  Fallback-Route; jeder Provider nutzt eigene Base und eigenen Key (`provider.fallback_base_isolation`).
- [x] **(NEU)** Fallback im E2E aktiv getestet: `fallbackCheck` startet einen Daemon mit
  `FACTORY_FALLBACK_PROVIDERS=agnes`, ohne Mistral-Key; der Job fällt auf `agnes#key#…` zurück
  (`provider.fallback_route`, `no_key`-Trace). Der Haupt-E2E-Lauf hält den Fallback bewusst aus,
  damit die übrigen Provider-Assertions deterministisch bleiben; der reale Pfad ist separat
  abgedeckt. Ein zusätzlicher Test „Custom-Ziel aktiv + Fallback“ wäre die nächste Härtung.
- [x] Compose-Projekt und Host-Port sind pro Checkout über `COMPOSE_PROJECT_NAME`/
  `FACTORY_HOST_PORT` trennbar.
- [x] Lokale Provider haben im Container `host.docker.internal`-URLs.
- [x] Board-Status pensionierter Agenten wird als `retired` gespeichert und kann von einem
  laufenden Job nicht mehr auf `idle`/`working` zurückgeschrieben werden.
- [ ] Zwei wirklich parallele Compose-Stacks aus zwei Checkouts sind nicht gleichzeitig getestet.

## P1 — Doku

- [x] Root-README: Routing, Sessions, Orchestrator, Batch, Testbefehle, Prompt-Hard-Cap.
- [x] `factory/README.md`: additives Schema, Missionen, Session-Tabellen, API, Batch, Schreibgrenze.
- [x] `skill/factory-daemon/SKILL.md`: Sessions, Release, Orchestrator.
- [x] Prüfzahlen in allen Docs auf den letzten Testlauf gezogen (75/75 E2E + Rotation +
  State-/Runner-Selbsttest).
- [x] Doku-Abgleich: Session-Schicht, Orchestrator-Rolle und Heartbeat-Abgrenzung korrigiert.

## Test- und Nachweisliste

- [x] `npm test` — 75/75 E2E, danach ein rotierender Integrationsfall, danach
  `rotation-state.mjs` und `run-all-self.mjs` grün; die drei neuen Fälle 5/6/7 werden im
  Standardlauf zusätzlich gepinnt durchfahren. Der Rotationsfall wechselt pro Lauf; die
  E2E-Zahl bleibt 75, weil die Rotation separat zählt.
- [x] `npm run test:rotation` — alle neun Fälle einzeln mit `FACTORY_TEST_CASE=0..8` grün;
  Standardlauf ohne Override zieht den nächsten Fall und schreibt den Zähler fort.
  Fall 5 (Session-Budget/Rebudget), 6 (Compression/Rebudget) und 7 (429-Fallback) sind
  im selben Runner verkettet, nicht als isolierte Asserts.
- [x] `FACTORY_TEST_FAIL_CASE=session-budget-rebudget|compression-rebudget|429-fallback-persisted`
  macht jeden neuen Fall gezielt rot; der Hook sitzt vor der Fallausführung und der
  State-/Runner-Selbsttest prüft alle drei.
- [x] `npm run test:rotation:self` — Zähler, Override, absichtlich roter Fall, korrupter
  State (kein stiller Fall 0) und Fehler-Hook grün.
- [x] `npm run test:run-all:self` — E2E rot, Rotation startet trotzdem, Exit 1 grün.
- [x] `npm run test:sessions` — inklusive `session.rebudget` und `session.rebudget_weighted`
  grün.
- [x] `npm run test:routing` — Policy (Hot-Peak, Fehlerdruck, alle Modelle), Matrix, DB,
  Live-Spread, 429-Fallback und Editor-Recht grün.
- [x] `npm run test:hierarchy` — Delegationskette, `parentId`, Session-Pflicht und
  Ebenensprung-Ablehnung grün.
- [x] `npm run test:missions` — 18/18: Start, Prompt, sieben Stufen, wartendes Kind,
  Kindfehler, blockiertes Kind, falsche Contract-Rolle, Entwickler-Contract ohne
  scope/acceptance, fehlender Contract, Stufen-Handoff, Session-Schließen und blockierter
  Push ohne erfundenen `publish`-Job grün.
- [x] `session-api.mjs` beweist zusätzlich den echten Tool-Pfad: Orchestrator ruft
  `dispatch_job` auf, der Daemon legt einen `department-manager`-Job mit `parentId` an, und
  dieser läuft mit `complete/0` durch. Die Kette wird bis `team-lead` → `code-researcher`
  weiterverfolgt; alle drei Ebenen enden `complete/0`.
- [x] `npm run pipeline:docker` — letzter Lauf Exit 0, Gate `complete`, Abschluss-Crosscheck
  `verdict=pass_with_notes`; `test-agent` bleibt erwartet `blocked/96`, weil die Fixture-Ausführung ohne
  Freigabe läuft. Die Pipeline prüft den Fixture-Repo, nicht die Mission selbst.
- [x] Browser-Snapshot und Konsole nach dem letzten Build (DOM-Snapshot, keine Konsolenfehler).
- [x] Drei `freebuff-auditor`-Durchläufe für den Missions-/Routing-Stand; die daraus
  abgeleiteten Fixes (Push-Block, Contract-Gate, Handoff, Peak-Token, Provider-Zählung)
  sind eingearbeitet. Die verbleibenden Audit-Punkte stehen unten als **nicht gefixt**.
- [ ] Mission 3/4: Golden- und E2E-Nachweise gemäß den Abnahmelisten; noch keine
  Implementierung, daher auch keine erfundenen Testergebnisse.
- [ ] Kein echter Per-Turn-Hook: die Rotation startet über `npm test`/`test:rotation`, nicht
  automatisch durch einen Turn- oder Commit-Hook. Ein automatischer Hook bleibt offen.
- [ ] Session-Erstellung im echten Browser ist nicht automatisiert getestet; der letzte
  Beleg ist ein manueller DOM-/Konsolen-Snapshot, kein reproduzierbarer UI-Test.

## Audit-Offenliste — SPEC / DESIGN / CORRECTNESS / QUALITY

Diese Punkte sind bewusst **nicht** gefixt. Sie stehen hier, damit „grün“ nicht mit
„vollständig“ verwechselt wird. Ein Punkt wandert nur mit Nachweis nach oben.

### SPEC — nicht gefixt

- [ ] Echter Mission-Push und PR: Das private Remote existiert und der initiale Repo-Push
  ist erfolgt, aber die Mission hat keine Push-Freigabe und keinen eigenen Push-/PR-Nachweis.
  Die Mission endet korrekt `blocked`, aber das ist keine Erfüllung der Push-Anforderung.
- [ ] Vollständiger Live-LLM-Lauf über alle sieben Stufen; der Missionstest setzt Jobs per
  SQL auf `complete`, er führt keine echten Worker/Modelle aus.
- [ ] Externer A-Agent kann eine Session und Mission starten, aber den persistenten
  Orchestrator nicht claimen/ersetzen. Der Claim-Pfad fehlt ohne Auth-/Ownership-Schicht.
- [ ] Mission 3/4 (adaptive Compression, persistente Office-/Projektionsschicht) sind
  Roadmap, nicht implementiert; keine Golden-/E2E-Nachweise.
- [ ] `test-agent` bleibt in der Docker-Pipeline absichtlich ohne Ausführungswerkzeug und
  endet `blocked/96`. Das ist die Testgrenze, kein bestandener End-to-End-Test.

### DESIGN — nicht gefixt

- [ ] `factory/ui/app.js`, `factory/server.mjs` und Teile des Orchestrators sind Monolithen;
  Mission, Board, Session und UI teilen sich Konzepte, aber keine gemeinsame Domänenschicht.
- [ ] Docker-Runner (~150 Zeilen) und lokaler Runner (~180 Zeilen) duplizieren Client- und
  Szenariologik; eine gemeinsame Schicht fehlt.
- [ ] Die Push-Stufe ist im Missionsmodell vorhanden, aber absichtlich tot, solange keine
  Freigabe existiert. Das ist ehrlich, aber keine vollständige Pipeline.
- [ ] Missionszustand liegt verteilt in `missions` und `mission_stages`; ein echtes
  Migrationsframework/Schema-Version fehlt, Spalten kommen per `ensureColumn`.
- [ ] Keine semantische Compression-, Embedding-/Rerank- oder Office-Projektionsschicht.

### CORRECTNESS — nicht gefixt

- [ ] Das Contract-Gate prüft formale Felder und Rollen, aber nicht die semantische
  Richtigkeit der Evidenz. Ein formal gültiger, inhaltlich schwacher Contract passiert.
- [ ] Die Missionstests verwenden SQL-Scaffolding statt echter Worker; sie belegen die
  Stufenmaschine, nicht das Verhalten eines realen Modells unter Last.
- [ ] Der Provider-Fallback passiert erst in `chat()`, nachdem der Prompt gebaut wurde;
  eine Neubudgetierung auf das Ersatzmodell ist nicht möglich.
- [ ] Ein Absturz genau zwischen `state = 'starting'` und dem tatsächlichen Enqueue kann
  eine Stufe dauerhaft in `starting` lassen; die Orphan-Recovery deckt nur `running`-Jobs ab.
- [ ] Die Docker-Pipeline bleibt modellabhängig/stochastisch: ein Modell kann Pflichtfelder
  auslassen und Exit 95 liefern; ein grüner Lauf garantiert den nächsten nicht.
- [ ] `test:routing` kann unter Parallelast mit `live.lauf — fetch failed` flaken; der Lauf
  wurde wiederholt grün, aber es gibt keinen Retry-/Isolationsbeweis.

### QUALITY — nicht gefixt

- [ ] Keine Lint-/Typecheck-Stufe und keine CI; Prüfung ist `node --check` plus Testskripte.
- [ ] Keine echten Frontend-/Browser-Tests für den Leitstand; der letzte Check war ein
  manueller DOM-/Konsolen-Snapshot, kein reproduzierbarer UI-Test.
- [ ] Testabdeckung ist stark deterministisch geprägt; Property-/Fuzz-Tests für Router,
  Contracts und Missionstransitionen fehlen.
- [ ] Die Rotation deckt neun Pfade ab, nicht alle Rollen-/Provider-/Fehlerkombinationen;
  „jeder Lauf neu“ ist ein Rotationsmechanismus, kein Vollbeweis. Die Liste ist fest, nicht
  generativ; State, Fehler-Hook und run-all-Fehlerpfad sind inzwischen separat getestet.
- [ ] Der 429-Fall nutzt einen Stub-Provider und keinen echten Worker/LLM; der echte
  Provider-Key-Pool unter Last und die Modellausführung im Daemon bleiben ungetestet.
- [ ] Session-/Compression-Rebudget prüft die Repository-Funktion und den Digest, nicht
  semantische LLM-Kompression oder echte Tokenzählung am Provider.
- [ ] Doku ist nachgezogen, aber WIP-/Roadmap-Aussagen und Testzahlen können bei der
  nächsten Änderung wieder auseinanderlaufen; ein Doku-Check ist nicht automatisiert.

## Bekannte Grenzen

- Container-Projekt ist read-only: `editor` schreibt lokal, im Container scheitert der
  Schreibvorgang bewusst und wird als Fehler gemeldet.
- SQLite ist Einzelplatz, kein Mehrbenutzerbetrieb.
- Die Pipeline bewertet einen absichtlich defekten Fixture-Repo; Exit 1 des Container-Tests ist
  das PASS-Kriterium.
- Der private Remote ist eingerichtet; der initiale Repo-Push ist erfolgt, aber es gibt noch
  keinen Mission-Push-/PR-Nachweis.
- Die autonome Mission ist als Stufenmaschine implementiert und ohne LLM getestet; ein
  vollständiger Live-Lauf mit echten Modellen und ein echter Push fehlen. Push ist ohne
  Repo/Freigabe absichtlich `blocked`.
- Der externe A-Agent kann per MCP `factory_session` + `factory_mission` eine Mission
  starten, aber den persistenten Orchestrator nicht ersetzen/claimen. Ein MCP-Claim-Pfad
  fehlt bewusst, solange keine Auth-/Ownership-Schicht existiert.
- Das Stufen-Gate prüft Contract-Status, `evidence`, `scope`/`acceptance` und den
  Job-Baum; es prüft keine semantische Richtigkeit der Evidenz. Ein formal gültiger Contract
  kann inhaltlich schwach sein.
- Der Docker-Pipeline-Lauf bleibt modellabhängig; ein grüner Lauf ist ein Nachweis, keine
  Garantie für den nächsten.
- Schema-Version wird nicht geführt; `missions`/`mission_stages` kommen per `CREATE TABLE IF
  NOT EXISTS`, Job-Spalten über `ensureColumn`. Mission 3/4 brauchen weiterhin ein echtes
  Migrationsframework.
- Der Provider-Fallback passiert heute innerhalb von `chat()`, nachdem der Prompt gebaut wurde;
  eine Neubudgetierung auf das Ersatzmodell ist deshalb noch nicht möglich.
- Der Trace-Log wird bei 50k Einträgen gepruned und ist kein replayfähiges Office-Event-Archiv.
- Es gibt noch keine semantische Compression-Schicht, keine Embedding-/Rerank-Clients und keine
  Büro-Projektion; Mission 3/4 sind Roadmap, nicht implementiert.
