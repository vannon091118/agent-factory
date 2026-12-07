WERKBANK factory
================

Hier liegen die Bausteine, die der Daemon liest:

  roles/       28 Rollenprompts (inkl. atomizer, department-manager, team-lead; Zeile 1: SKILLS:, Zeile 3: {{"Skillinhalt"}})
  contracts/   output.json — Pflichtfelder und Status des CONTRACT-Blocks
  jobs/        28 Auftragsvorlagen (Feldnamen muessen zum Rollenprompt passen)
  .env         Schluessel (gitignored), wird nur serverseitig gelesen

Die Skills liegen kanonisch eine Ebene hoeher in `skill/`; die Rollen nennen
`skill/<datei>`. Alte `.agents_factory/skills/<datei>`-Pfade werden nicht mehr aufgeloest.

Format der .env
---------------
  KEY=WERT        eine Zeile pro Schluessel, kein export, keine Leerzeichen um =
  # Kommentar     erlaubt

Provider-Templates: factory/providers/index.json. Aktiv ueber FACTORY_PROVIDER (Default nvidia);
Modell ueber FACTORY_MODEL oder das Template. Free-Tier-Defaults: nvidia, openrouter
(nur :free), agnes (512K, 2 Keys), groq, gemini. Cerebras ist ein 30-Tage-Trial, Mistral/Together sind
kostenpflichtig, github ist retired, ollama/lmstudio sind lokal und keylos.
Der Key-Test laeuft gegen den gewaehlten Provider.

Der Router liest nur die Keys des aktiven Providers:
  nvidia      NVIDIA_API_KEY, NVIDIA_API_KEYS, NVIDIA_NIM_API_KEY, FACTORY_API_KEY,
              AGENT_KEYS, AGENT_KEYS_FILE
  agnes       AGNES_API_KEY, AGNES_API_KEY_2
  openrouter  OPENROUTER_API_KEY
  groq        GROQ_API_KEY
  mistral     MISTRAL_API_KEY
  gemini      GEMINI_API_KEY, GOOGLE_API_KEY
  cerebras    CEREBRAS_API_KEY
  github      GITHUB_TOKEN, GH_TOKEN (retired, nicht aktivierbar)
  together    TOGETHER_API_KEY
  custom      OPENAI_API_KEY
Jeder Provider hat einen eigenen Pool; nach aussen heisst ein Key provider#key#n.
Der beim Jobstart aktive Provider wird am Job festgeschrieben; ein UI-Wechsel zieht einen
laufenden Job nicht auf einen fremden Key-Pool. `lmstudio` holt beim Aktivieren das erste
Modell aus `/models`, weil es kein universelles Default-Modell gibt. Im Docker-Betrieb
setzt Compose `host.docker.internal`; `OLLAMA_BASE_URL`/`LMSTUDIO_BASE_URL` zeigen dorthin,
weil 127.0.0.1 im Container der Container selbst ist.
Wenn der Primaerpool leer ist oder das RPM-Fenster klemmt, weicht der Router auf den
naechsten gerankten Kandidaten seiner Rangfolge aus; jeder Wechsel steht als
routing.fallback im Trace. Eine statische Fallback-Liste gibt es nicht mehr. Keylose
Provider (ollama, lmstudio) sind seit S2 gleichberechtigte Kandidaten: eine Regel
(routableProvider) fuer Scan und Ausfuehrung, kein Authorization-Header. Ein gesperrter
Key beendet den Versuch nicht: erst die naechste Route, bei erschoepfter Kette ein
begrenzter Warteversuch. Gewartet wird `min(retryAfterMs, keyWaitMs)`; `keyWaitMs`
ist die Obergrenze (Default 60000, Override `FACTORY_KEY_WAIT_MS`), keine feste
5000-ms-Zahl. Danach der Fehler mit Grund (`factory/lib/llm/keys.mjs:34-35`,
`factory/lib/llm.mjs:138-148`).
Gelernt wird aus dem Job-Ledger: jobs ist die Quelle, model_scores die Ableitung
(job-ledger.mjs, recordJobOutcome, rebuildModelScores). quality kommt aus dem
Job-Ergebnis; contractValidity ist die sechste Vektor-Dimension,
contractRejectRate wird daraus abgeleitet. Ein ungueltiger Contract ist eine
Aussage ueber die Route: nach dem ersten Fehlschlag verlaesst sie die Kette
(routing.contract_advance), der naechste Versuch geht auf den naechsten
Kandidaten; bei nur einer Route bleibt der Format-Retry auf ihr.
Das Board ist Pflicht: jeder Job schreibt vor dem Start agent_status=working und am Ende
den CONTRACT.board-Status; der naechste Prompt liest Status, offene Aufgaben und Threads.
Der Orchestrator haelt einen Heartbeat (Default 30 s), ist die persistente Default-Instanz
und schiebt autonome Missionen (Planung bis Endabnahme) weiter. Ein Push ohne Remote
beendet die Mission lokal (`push: skipped`, "Kein Git-Remote konfiguriert; lokal
abgeschlossen"); ohne Git-Repository oder ohne Freigabe bleibt sie blockiert
(`factory/lib/release-service.mjs:89-92,112,126,301-303`). Denker/Atomizer bleiben
optionale Rollen.
Mehrere Schluessel als kommagetrennte Liste. Nummerierte Varianten (NVIDIA_API_KEY_2)
werden nicht automatisch gelesen — sie muessen in NVIDIA_API_KEYS stehen.
Zusaetzliche Quelle: Docker-Secrets unter /run/secrets/<ENV_NAME>.

Die Oberflaeche schreibt nicht hierher, sondern in das Overlay `DATA_DIR/env`.
Ein Test holt die Modellliste und setzt genau ein Completion-Token ab (Prompt-Tokens
zaehlen mit); entscheidend ist der authentifizierte Chat-Call, nicht das oeffentliche /models.

Betrieb (aus der Projektwurzel)
-------------------------------
  node factory/server.mjs --ensure
  node factory/test/e2e.mjs

Zustand liegt in SQLite: `factory/data/factory.db` (oder FACTORY_DB / FACTORY_DATA_DIR).
Kein JSON-Friedhof, keine Legacy-Runtime. Im Container wird dieser Ordner read-only
gemountet; geschrieben wird nur in das Daten-Volume.

API, MCP, Persistenz und Docker: `factory/README.md`.
