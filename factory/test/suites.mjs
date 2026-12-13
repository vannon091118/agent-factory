// Eine Wahrheit fuer die Testkette: Faelle, Zeitlimits und Sperren.
// Reine Daten, keine Logik. `verify.mjs` konsumiert sie; die Suiten selbst
// bleiben unveraendert. Welche Faelle Pflicht sind, steht in `checks.mjs`.
//
// `estMs` ist die gemessene Wandzeit — Grundlage ist der Messlauf vom 06.12.2026
// (`docs/audits/testkette/timing.json`); spaetere Nachmessungen stehen direkt an
// der Suite. Sie beeinflusst NUR die Startreihenfolge im Pool (lange Suiten
// zuerst), nie eine Behauptung ueber Laufzeit und nie ein Testergebnis. Fehlt
// die Zahl, startet die Suite mit einem neutralen Gewicht.

// Keine Sollzahlen. Welche Faelle eine Suite haben muss, steht in
// `factory/test/checks.mjs`; geschrieben von `npm run checks:record`. Ein
// fehlender Name ist rot, ein neuer Name ist eine Warnung. Die Dauer je Teil
// (`estMs`) bleibt: sie ordnet den Pool und begruendet die Zeitgrenze, sie
// behauptet kein Testergebnis.

export const ROTATION_CASES = [
  'routing-hot-peak-pinned',
  'routing-provider-model-candidates',
  'hierarchy-dedupe-second-level',
  'mission-stage-handoff-and-gate',
  'daemon-http-session-mission',
  'session-budget-rebudget',
  'compression-rebudget',
  '429-fallback-persisted',
  'mission-blocked-child',
]

export const DOCKER_CASES = [
  'docker-user-session-job-routing',
  'docker-user-swarm-batch',
  'docker-user-orchestrator-batch-tool',
  'docker-user-ui-router',
  'docker-user-workspace-selection',
  'docker-user-mission-start',
  'docker-user-contract-v1-v2-routing',
  'docker-user-multiturn-routing-fallback',
]

// Gemessene Einzelzeiten der Rotationsfaelle (timing.json). Nur Startreihenfolge.
export const ROTATION_EST_MS = {
  'routing-hot-peak-pinned': 1512,
  'routing-provider-model-candidates': 1436,
  'hierarchy-dedupe-second-level': 1523,
  'mission-stage-handoff-and-gate': 1864,
  'daemon-http-session-mission': 4932,
  'session-budget-rebudget': 1661,
  'compression-rebudget': 2096,
  '429-fallback-persisted': 5512,
  'mission-blocked-child': 1632,
}

// Sperren aus `docs/audits/testkette/parallelsicherheit.md`:
// - `tmp-root`: e2e und patch-api teilen eine Temp-Wurzel bzw. raeumen sie auf.
// - `port-7814`: release-api bindet den festen Port (`release-api.mjs:10`).
//   delegation-loop hat seit dem 13.12.2026 keinen festen Port mehr und
//   braucht die Sperre nicht: der Port kommt aus `freePort()` je Lauf.
// - `rotation`: keine Sperre im Runner. `verify.mjs` pinnt jeden Fall per
//   `FACTORY_TEST_CASE`; `rotation.mjs` legt dann eigenen Temp-Root/DB an und
//   oeffnet den gemeinsamen SQLite-Zaehler nur im Standalone-Modus. Der
//   Counter-Eigentest laeuft separat als `rotation-state`.
// Keine Suite traegt derzeit eine Sonderrolle: der Pool faehrt alle Teile
// gleichberechtigt, Sperren regeln nur den gemeinsamen Zustand. Wer eine
// latenzkritische Pruefung allein fahren will, braucht dafuer erst einen Beleg.
export const NATIVE_SUITES = [
  // 1. Interne Guards und Rollenrechte.
  { key: 'hooks', script: 'hooks.mjs', timeoutMs: 60000, estMs: 2286 },
  // Modus: Entwicklung und Produktion starten, Unterschiede messen statt
  // behaupten. Gate, weil ein Modus ohne Pruefung nur ein neuer Name ist.
  { key: 'runtimeMode', script: 'runtime-mode.mjs', timeoutMs: 120000, estMs: 9000 },
  // Dieselbe Pfadquelle fuer beide Guards: jeder Listeneintrag blockt, ein
  // normaler Pfad nicht, und der Grund nennt den Pfad.
  { key: 'pathsGuard', script: 'paths-guard.mjs', timeoutMs: 60000, fast: true },
  // Fremde Repos: Klon, Zweig, Push-Ziel, Basis und Schreib-Guard. Braucht git
  // und ein Temp-Repo, aber kein Netz und kein Modell. Gate, weil hier die
  // Grenze zwischen Fabrik-Arbeitsbaum und Hauptbaum belegt wird.
  { key: 'fremdRepo', script: 'foreign-repo-order.mjs', timeoutMs: 120000, estMs: 4000 },
  // Der Schnitt haelt sich selbst: kein Name verschwindet, kein Zyklus, keine
  // Datei ueber 300 Zeilen, keine Funktion ueber 60. Gate, weil ein Refactor
  // ohne Waechter beim naechsten Edit wieder zum Monolithen wird.
  { key: 'orchestratorModule', script: 'orchestrator-module.mjs', timeoutMs: 60000, estMs: 150, fast: true },
  // Der Delegationspfad selbst: Werkzeugliste der Stufe 1, Kind-Anlage, Warte-
  // zustand, Ablehnungen und der Abbruch zwischen Setup und Exchange. Gate,
  // weil hier der Fehler sitzt, der eine Mission auf `partial` festhaelt.
  { key: 'gapsOrchestrator', script: 'gaps-orchestrator.mjs', timeoutMs: 120000, estMs: 9000 },
  // Die Grenze selbst ist pruefbar: Messung -> Limit, Pfad -> Bereich,
  // Bereich -> Suite, toter Marker -> keine Last. Reine Rechnung.
  { key: 'gateBudgetScope', script: 'gate-budget-scope.mjs', timeoutMs: 60000, estMs: 400, fast: true },
  // Still ist erlaubt, unbegruendet nicht: jeder leere Catch braucht einen
  // Kommentar mit Grund. Reine Textpruefung ueber den Baum, kein Daemon.
  { key: 'catchHygiene', script: 'catch-hygiene.mjs', timeoutMs: 60000, estMs: 250, fast: true },
  // Die drei Stellen, die vorher still fingen: Store-Abonnent, kaputter
  // Event-Frame, gescheiterte Scoring-Probe. Je Stelle ein geloggter Fehler.
  { key: 'catchLogs', script: 'catch-logs.mjs', timeoutMs: 60000, estMs: 500, fast: true },
  // Kleine Dateien bleiben nur klein, wenn ein Lauf es prueft. Grenze 400,
  // Bestand in `loc-baseline.json`, Wachstum eines Eintrags ist rot. Gate,
  // weil eine Grenze ohne Gate beim naechsten Feature nur eine Bitte ist.
  { key: 'locLimit', script: 'loc-limit.mjs', timeoutMs: 60000, estMs: 120, fast: true },
  // Umgebungsvererbung: Whitelist statt Blacklist. Gleiche Geschichte wie
  // `authReadDefault` — die Suite existierte, die Registry kannte sie nicht.
  // Seit 12.12.2026 haelt sie auch das leere HOME und die leere
  // Git-Globalkonfiguration des Terminalkindes.
  { key: 'safeEnv', script: 'safe-env.mjs', timeoutMs: 60000, estMs: 2400 },
  // Workspace-Registry: Env/Registry, Duplikate, Symlinks, Browse-Autorisierung.
  { key: 'workspaceRegistry', script: 'workspace-registry.mjs', timeoutMs: 60000, estMs: 500 },
  // 1b. Atomare Patch-Engine: Plan, Apply, Rollback, Pfadgrenzen.
  { key: 'patches', script: 'patches.mjs', timeoutMs: 120000, estMs: 92 },
  // Crash-/Parallelprobe: das Kind stirbt nach dem ersten Schreibvorgang per
  // SIGKILL; der Elternprozess prueft Journal, Rollback und Lock-Uebernahme.
  // SIGKILL gibt es auf Windows nicht: die Plattform ist der Beleg, kein Fehler.
  { key: 'patchCrash', script: 'patch-crash.mjs', timeoutMs: 60000, estMs: 120, requires: 'posix' },
  // Contract-Schema: fail-closed bei nicht unterstuetzten Keywords, echte
  // Pruefung fuer uniqueItems/multipleOf/minProperties, Fixture bleibt gruen.
  { key: 'contractSchema', script: 'contract-schema-strict.mjs', timeoutMs: 60000, estMs: 60 },
  // 1bb. Graph gegen den echten UI-Quelltext (DOM-Shim, kein Browser).
  { key: 'graph', script: 'graph.mjs', timeoutMs: 120000, estMs: 95, fast: true },
  // Buehnen-Dialog: reine Ableitung, kein DOM und kein Timer. Gate, weil die
  // Dauerformel und die Farbzuordnung sonst nur in einem npm-Skript leben.
  { key: 'stageDialog', script: 'stage-dialog.mjs', timeoutMs: 60000, estMs: 80, fast: true },
  // Cast-Zuweisung: Rolle, Sitz, Eindeutigkeit, Legacy-Grenze. Gate, weil der
  // Sitzfehler zuletzt nur in einer Suite ausserhalb des Runners sichtbar war.
  //     10.12.2026 nachgemessen: 50 ms.
  { key: 'portraits', script: 'portraits.mjs', timeoutMs: 60000, estMs: 50, fast: true },
  // Projektion: Status-Snapshots zu Events, Stufenwechsel, Burst-Sortierung.
  { key: 'projection', script: 'projection.mjs', timeoutMs: 60000, estMs: 300, fast: true },
  // Performance: Profilentscheidung, reduzierte Dauer, Mal-Guard.
  { key: 'performance', script: 'performance.mjs', timeoutMs: 60000, estMs: 400, fast: true },
  // P2: SQLite-Trace, SSE-Replay, Client-Dedupe und Gap-Recovery.
  //     07.12.2026 nachgemessen: 11,1–12,1 s (Replay-Block, Herzschlag, Deckel-Signal).
  { key: 'events', script: 'events-pipeline.mjs', timeoutMs: 60000, estMs: 11700 },
  // GitHub-Konnektor: OAuth-URL und -Tausch ohne Netz, Klon und Worktrees
  // gegen ein lokales Bare-Repo, dazu die HTTP-Routen mit eigener DB.
  //     07.12.2026 nachgemessen: ~17,1 s (zwei Daemons: Routen + OAuth-Mock).
  { key: 'github', script: 'github-connector.mjs', timeoutMs: 180000, estMs: 17100 },
  // Eskalations-Schliesspfad: eigene Temp-DB, ein Daemon, kein Netz.
  { key: 'escalationClose', script: 'escalation-close.mjs', timeoutMs: 120000, estMs: 1500 },
  // Pool-Zeile im Modelle-Drawer: echter Chromium, eigene Temp-DB, eigener Daemon.
  { key: 'poolUi', script: 'pool-ui.mjs', timeoutMs: 180000, estMs: 6000, requires: 'chromium' },
  // Intake: Lane-Klassifikation ohne Netz, Verzweigung mit Fakes, Direktantwort
  // gegen den lokalen Provider-Stub (kein Job, keine Tools, keine Mission).
  //     07.12.2026 nachgemessen: ~9,8 s (Daemon-Start plus Provider-Stub).
  { key: 'intake', script: 'intake.mjs', timeoutMs: 120000, estMs: 9800 },
  // Battle-Pfad: der echte Worker-Pfad. Die Suite startet eine blockierte
  // Mission, laesst den team_meeting-Job durch runJob/pump laufen und prueft,
  // dass executeTeamMeetingJob das Battle persistiert. Gate, weil der Pfad
  // nicht nur in einem npm-Skript leben darf.
  // 120 s statt 60: auf diesem Host gemessen 48,7 s allein (11.12.2026). Ein
  // Deckel 11 s ueber der Messung ist eine Wette, kein Test; er kippt, sobald
  // ein zweiter Lauf CPU nimmt. Die Pruefungen sind unveraendert.
  { key: 'battlePath', script: 'battle-path.mjs', timeoutMs: 120000, estMs: 0 },
  // Agnes-Politik: Non-Flash-IDs werden an Katalog, Pool und Pin abgelehnt;
  // der Test braucht keine echten Modelle und keinen Key.
  { key: 'agnesFlash', script: 'agnes-flash.mjs', timeoutMs: 60000, estMs: 80 },
  // P4: persistente XP aus terminalen Ergebnissen, Belegketten und Mission-Stufen.
  // P4: persistente XP, Skill-Pool, Outjob-Anwendung, Telemetrie-Fixtures.
  //     07.12.2026 nachgemessen: 2962 ms, 27/27 stabil. Seit 08.12.2026
  //     separiert: der Live-HTTP-Block startet einen Daemon und verliert ihn
  //     auf einem langsamen Windows-Host unter Pool-Last (kein Testfehler).
  { key: 'progression', script: 'progression.mjs', timeoutMs: 240000, estMs: 2962, separated: true },
  // Reasoning: keine Heuristik ohne Ledger, keine Stichprobe aus laufenden
  // Jobs, kein `reasoning_effort` an Modellen ohne Capability. Kein Netz.
  //     07.12.2026 nachgemessen: 14 Pruefungen, unter 400 ms.
  { key: 'reasoning', script: 'reasoning.mjs', timeoutMs: 60000, estMs: 250 },
  // Ein 401 darf nicht als `keys_busy` enden: der Providertext ("Invalid token")
  // ist die einzige Auskunft, die ein toter Key hergibt. 429 bleibt Limitpfad.
  // 300 s statt 120 s: der Lauf braucht einzeln schon ~80 s (echte Retry-Backoffs),
  // im Pool mit zwei Jobs das Doppelte. `estMs` war mit 2600 ms Stale.
  { key: 'llmAuth', script: 'llm-auth-error.mjs', timeoutMs: 300000, estMs: 80000 },
  // Skill-Layer, deterministische Teile: Dateninvarianten (Domaenen, Animationen,
  // Rollen-Affinitaeten), Klassifikation/Katalogwahl, Schwierigkeit/XP/Slots,
  // Fusion-Vorfilter, Sanitizer und Outjob-Parser. Kein Daemon, kein LLM.
  //     07.12.2026 nachgemessen: 136 ms. Der Live-Outjob-Pfad bleibt draussen.
  { key: 'skills', script: 'skills.mjs', timeoutMs: 60000, estMs: 136 },
  // Qualitaet ist ein abgestufter Wert aus Contract, Evidence, Nachweis,
  // Warnung und Contract-Fehler. Reine Formel plus echte Telemetrie-Zeile.
  { key: 'skillQuality', script: 'skill-quality.mjs', timeoutMs: 60000, estMs: 200 },
  // CVaR (Tail 0.10) und Wilson-Untergrenze: nur rechnen, nur lesen.
  { key: 'analyticsRisk', script: 'analytics-risk.mjs', timeoutMs: 60000, estMs: 200 },
  // Tail-Beweis: CVaR gegen Median, Wilson gegen rohe Quote, gemischter Tail.
  { key: 'analyticsTail', script: 'analytics-tail.mjs', timeoutMs: 60000, estMs: 250 },
  { key: 'rankingQualityRisk', script: 'ranking-quality-risk.mjs', timeoutMs: 60000, estMs: 200, fast: true },
  { key: 'rankingCostRisk', script: 'ranking-cost-risk.mjs', timeoutMs: 60000, estMs: 200, fast: true },
  { key: 'analyticsCusum', script: 'analytics-cusum.mjs', timeoutMs: 60000, estMs: 200, fast: true },
  { key: 'contextGammaGuard', script: 'context-gamma-guard.mjs', timeoutMs: 60000, estMs: 200, fast: true },
  // Kalibrierwerkzeug fuer rho_max: misst, verweigert unter der Fallzahl,
  // schreibt keine Overrides.
  { key: 'gammaCalibration', script: 'gamma-calibration.mjs', timeoutMs: 60000, estMs: 300 },
  // Lauf-Wahrheit als reine Rechnung: ein Skip ist nicht gruen.
  { key: 'runSummary', script: 'run-summary.mjs', timeoutMs: 60000, estMs: 60, fast: true },
  // RPM-Fenster gegen injizierte Zeit statt gegen die Uhr des Hosts.
  { key: 'rpmClock', script: 'rpm-clock.mjs', timeoutMs: 60000, estMs: 60, fast: true },
  // Der Waechter fuer feste Testports (`lib/daemon-identity.mjs`) muss selbst
  // beweisbar sein: ohne diese sechs Pruefungen ist "fremder Daemon erkannt"
  // eine Behauptung. Kein Daemon, kein Netz; zwei lokale HTTP-Server.
  { key: 'daemonIdentity', script: 'daemon-identity.mjs', timeoutMs: 60000, estMs: 80, fast: true },
  // Katalog-Drift: Rollendateien, HIERARCHY, Pruefrollen, Vertrag, Gilden-Sitze
  // und Rollenklassen muessen dieselbe Menge nennen. Kein Daemon, kein Netz.
  { key: 'catalogDrift', script: 'catalog-drift.mjs', timeoutMs: 60000, estMs: 60, fast: true },
  { key: 'contractFields', script: 'contract-fields.mjs', timeoutMs: 60000, estMs: 60, fast: true },
  { key: 'externalRoles', script: 'external-roles.mjs', timeoutMs: 180000, estMs: 4000 },
  // Kontextguete Gamma: Abschnitte, Position, Formatflags, Spalten, Ablage.
  { key: 'contextGamma', script: 'context-gamma.mjs', timeoutMs: 60000, estMs: 250 },
  // P7: Autonomie in drei Stufen. Default 1 = manuell; Stufe 2 startet den
  // vorhandenen `skill_outjob`, Stufe 3 erlaubt zusaetzlich Fusion. Kein neuer
  // Job-Kind, derselbe Sanitizer, Release bleibt manuell.
  { key: 'autonomy', script: 'autonomy.mjs', timeoutMs: 60000, estMs: 1500, fast: true },
  // P8-B1: LoopContext + pure decideStep. Reine Tabelle, kein Daemon; der
  // Delegationstest (`npm run test:delegation`) faehrt den echten Wake-Pfad.
  { key: 'loopDecide', script: 'loop-decide.mjs', timeoutMs: 60000, estMs: 50, fast: true },
  // P0: Der Charakterisierungstest ist kein loser `node`-Aufruf mehr. Er pinnt
  // Zustandsautomat, CAS, Wake, Eskalation, Dispatch-Guards und Missionsstufen
  // auf einer echten Temp-DB; kein Netz, kein LLM.
  { key: 'loopChar', script: 'loop-characterization.mjs', timeoutMs: 60000, estMs: 100 },
  // LLM-Kontextbudget: Prompt-Groesse in UTF-8-Bytes statt UTF-16-Laenge,
  // frische Messung vor jeder Routing-Entscheidung, Tool-Ergebnis waechst den
  // Prompt. Kein Netz, kein Provider.
  //     07.12.2026 nachgemessen: 171/219 ms, 23 Pruefungen stabil.
  { key: 'llmBudget', script: 'llm-budget.mjs', timeoutMs: 60000, estMs: 219 },
  // Werkzeug-Layer ohne Daemon und ohne Netz: Kappungsflags, echtes Glob-Muster,
  // Literal-Fallback, Groessen-Guard mit Alternative.
  { key: 'tools', script: 'tools.mjs', timeoutMs: 60000, estMs: 260 },
  // Tool-Aufrufe: unparsebare Argumente fuehren zu keiner Ausfuehrung, grosse
  // Ergebnisse bleiben gueltiges JSON.
  { key: 'toolCalls', script: 'tool-calls.mjs', timeoutMs: 60000, estMs: 200 },
  // Voller Job durch pump()/runJob mit Provider-Stub: alle sieben Stufen als
  // stage.timing, Abruf ueber den SSE/Replay-Pfad, gruener Job-Status.
  { key: 'stageRuntime', script: 'stage-runtime.mjs', timeoutMs: 120000, estMs: 2500, lock: 'tmp-root' },
  // MCP ueber echtes stdio-JSON-RPC, ohne Daemon und ohne Netzzugriff.
  { key: 'mcpSchemas', script: 'mcp-schemas.mjs', timeoutMs: 60000, estMs: 251 },
  // Fusion gegen echte Fixture-SQLite: Pool, Slots, Ablehnungen, Konsistenz.
  { key: 'skillsFusion', script: 'skills-fusion.mjs', timeoutMs: 60000, estMs: 201 },
  // Gilde: Modell-/Provider-Identitaeten, XP-/Router-Team, CSV, Cap und Outjob.
  // 18 s Laufzeit: zu teuer fuer das 60-s-Gate, deshalb Tiefenabnahme.
  { key: 'guild', script: 'guild.mjs', timeoutMs: 120000, estMs: 18000 },
  // Adaptive Gilde/Relation: Pin/Auto, Evidenz, Fokus, Rivalitaet, Kontext.
  // 0,5 s gemessen; gate:true, weil der Kern sonst in keinem Standardlauf haengt.
  { key: 'relation', script: 'relation-guild.mjs', timeoutMs: 120000, estMs: 500 },
  // Spezialisierungs-Kataloge: Design/Engine/QA/Orchestrator/Atomizer/Compressor,
  // Rollenwahl und Persistenz der Telemetrie-Felder. Kein Daemon, kein LLM.
  { key: 'skillsSpecialization', script: 'skills-specialization.mjs', timeoutMs: 60000, estMs: 150 },
  // Session-Lebenszyklus: Archiv/Purge/Chat, Freigaben, Publish-Block.
  { key: 'sessionLifecycle', script: 'session-lifecycle.mjs', timeoutMs: 120000, estMs: 8200 },
  // 1c. Dieselbe Schnittstelle durch den echten Daemon.
  { key: 'patchesApi', script: 'patch-api.mjs', timeoutMs: 120000, estMs: 3540, lock: 'tmp-root' },
  // 2. Die reine Domaenenschicht vor allen Prozess-/Docker-Faellen.
  { key: 'domain', script: 'domain.mjs', timeoutMs: 60000, estMs: 35, fast: true },
  // 2b. Ereignis -> Satz: jeder Typ aus dem Baum, Sprachform, echte Zeilen.
  { key: 'ereignisSprache', script: 'ereignis-sprache.mjs', timeoutMs: 60000, estMs: 40, fast: true },
  // 2. Release-Gate mit temporaerem Repo/Bare-Remote.
  // Braucht kein `gh`: die Branch-Bindung wird vor dem Werkzeug geprueft, die
  // PR-Pfade scheitern ohne `gh` mit `release_blocked` und genau das erwartet
  // die Suite. Kein Skip, kein Werkzeugzwang.
  { key: 'release', script: 'releases.mjs', timeoutMs: 120000, estMs: 3029 },
  // Ohne Remote lokal abschliessen statt blockieren; ohne Repo weiter blocken.
  //     Separiert: die Git-Kindprozesse sind unter Pool-Last auf Windows nicht
  //     verlaesslich startbar (0xC0000142), und das ist kein Testergebnis.
  { key: 'releaseLocal', script: 'release-local.mjs', timeoutMs: 120000, estMs: 5000, separated: true },
  { key: 'releaseApi', script: 'release-api.mjs', timeoutMs: 60000, estMs: 4186, lock: 'port-7814', requires: 'chromium' },
  // 2b. Kopfleiste im echten Browser: Telefon- und Desktop-Breakpoint.
  //     Keine gemessene estMs: der Startwert 0 ist neutral, keine Behauptung.
  // 180 s statt 60 s: die Suite startet einen echten Daemon und Chromium; der
  // Daemonstart war unter Last der Engpass, nicht die Browserpruefung.
  { key: 'responsive', script: 'responsive-ui.mjs', timeoutMs: 180000, estMs: 12000, requires: 'chromium' },
  // 3. Der vollstaendige lokale E2E-Lauf gegen den echten lokalen Daemon.
  { key: 'e2e', script: 'e2e.mjs', timeoutMs: 120000, estMs: 23032, lock: 'tmp-root', summary: /(\d+)\/(\d+) Prüfungen grün/ },
  // 3a2. Echter Lauf gegen einen echten Provider (NVIDIA/Agnes). Braucht einen
  // Key und Netz, ist deshalb kein Gate-Teil, aber Teil des Tiefenlaufs: eine
  // Suite, die in keiner Zahl steht, wird nie rot. Ohne Key meldet sie
  // `NOT_RUN` mit Grund und der Lauf ist `incomplete`.
  { key: 'e2eLive', script: 'e2e-live.mjs', timeoutMs: 600000, estMs: 60000 },
  // 3b. Modell-Pool: Server/Domaene. Der frueher hier gepruefte DOM-Shim des
  // klassischen Drawers ist mit der Datei entfallen.
  { key: 'models', script: 'model-pool.mjs', timeoutMs: 120000, estMs: 8911 },
  // 3c. Gewichtsskalen, Prompt-Budget, Eskalation und Kennzahlen: rein.
  { key: 'weights', script: 'weights.mjs', timeoutMs: 60000, estMs: 69, fast: true },
  // Decay-Entscheidung: Coverage-Eintrag, ADR-Datei, Report-Darstellung.
  { key: 'weightsDecay', script: 'weights-decay.mjs', timeoutMs: 60000, fast: true },
  // 3d. S1: Eine Rangfolge.
  { key: 'fallback', script: 'routing-fallback.mjs', timeoutMs: 60000, estMs: 1435 },
  // 3e. S2: keylose Provider; A2: Cooldown beendet den Versuch nicht.
  { key: 'keyless', script: 'routing-keyless.mjs', timeoutMs: 60000, estMs: 1382 },
  { key: 'cooldown', script: 'routing-cooldown.mjs', timeoutMs: 90000, estMs: 2939 },
  // Defekt ist keine Entwarnung: das Key-Gedaechtnis wird beim ersten Zugriff
  // gebaut und liest die Zeile danach nicht neu, deshalb laeuft jeder Fall in
  // einem eigenen Prozess. Gate, weil ein fail-open-Schloss eine Sperre ist,
  // die nur behauptet wird.
  { key: 'keystoreCorrupt', script: 'keystore-corrupt.mjs', timeoutMs: 60000, estMs: 3000 },
  // 3f. S4: Scores kommen aus dem Job-Ledger.
  { key: 'ledger', script: 'job-ledger.mjs', timeoutMs: 60000, estMs: 1748 },
  // 3g. Contract-Advance: die erste ungueltige Route verlaesst die Kette.
  { key: 'contractAdvance', script: 'contract-advance.mjs', timeoutMs: 180000, estMs: 2403 },
  // 3g2. Gate: Evidenz ist auflösbar, Warnungen schlagen durch.
  { key: 'gate', script: 'contract-gate.mjs', timeoutMs: 120000, estMs: 1331 },
  // Plan-Contract gegen Laufzeit: Stufen, Rollen und die fuenf Rollen-Templates.
  { key: 'contractPlan', script: 'contract-plan.mjs', timeoutMs: 60000, estMs: 400, fast: true },
  // 3h. Erschoepfte Route: kein Schluessel ist Exit 3.
  { key: 'exhausted', script: 'routing-exhausted.mjs', timeoutMs: 180000, estMs: 2186 },
  // 3i. Verwaiste Stufe.
  { key: 'missionOrphan', script: 'mission-orphan-stage.mjs', timeoutMs: 180000, estMs: 1559 },
  // 3j. Cancel landet im Ledger.
  { key: 'cancelLedger', script: 'cancel-ledger.mjs', timeoutMs: 180000, estMs: 5931 },
  // 3k. Provenienz: der Trace nennt den echten Grund.
  { key: 'routeProvenance', script: 'route-provenance.mjs', timeoutMs: 180000, estMs: 3902 },
  // 3l. Release-Snapshot ohne spawnSync: Health antwortet, Budget bricht ab.
  // Kein `requires: 'chromium'`: die Suite spricht HTTP mit einem echten
  // Daemon und einem git-Shim, sie startet nie einen Browser. Der Eintrag war
  // die falsche Registrierung hinter einem der vier Skips; ein Test, der ohne
  // Browser gruen laeuft, darf nicht wegen Chromium springen.
  { key: 'releaseLock', script: 'release-lock.mjs', timeoutMs: 240000, estMs: 10670 },
  // 3m. Auth-Pflicht: exponierte Bindung ohne Token startet nicht.
  { key: 'auth', script: 'auth-routes.mjs', timeoutMs: 180000, estMs: 6031 },
  // 3m2. Leserecht als Standard. Die Suite stand seit dem Umbau im Baum, aber
  // in keiner Registry: sie lief weder im Gate noch im Tiefenlauf. Sie startet
  // einen eigenen Daemon auf freiem Port, braucht keinen Provider und keinen
  // Key und haelt damit die Umkehrung der zwoelf offenen GET-Routen fest.
  // 3n. Kennzahlen in /api/routing.
  { key: 'routingMetrics', script: 'routing-metrics.mjs', timeoutMs: 180000, estMs: 8560 },
  // 3o. RPM-Fenster: die Wartezeit kommt aus dem gleitenden Fenster.
  // Kein `gate: true`: der Daemon-Lauf bleibt in der Tiefenabnahme.
  { key: 'rpmWindow', script: 'rpm-window.mjs', timeoutMs: 240000, estMs: 8474 },
  // 3o2. Welle ueber der Grenze: mehrere Warteversuche im Gesamtbudget, der
  // Aufruf bleibt endlich. Ohne diesen Teil war der Limitpfad nur mit einem
  // Versuch belegt und eine Welle starb mit `keys_busy` (O9).
  { key: 'rpmWave', script: 'rpm-wave.mjs', timeoutMs: 120000, estMs: 4000 },
  // 3p. Missions-Marker.
  { key: 'missionMarkers', script: 'mission-markers.mjs', timeoutMs: 180000, estMs: 2463 },
  // 3q. Job-Eingabe: die Tuer validiert.
  { key: 'jobInput', script: 'job-input.mjs', timeoutMs: 180000, estMs: 2265 },
  // 3q2. Release-Freigabe ueber echtes HTTP.
  { key: 'releaseApprove', script: 'release-approve.mjs', timeoutMs: 180000, estMs: 2672 },
  // 3r. Session-API: Budget, Gewichtung und HTTP-Grenzen.
  { key: 'sessionApi', script: 'session-api.mjs', timeoutMs: 180000, estMs: 15103 },
  // Capability-Registry: Expiry gegen die injizierte Uhr, Metadata-Update,
  // konservative Defaults, persistente Tabelle. Kein Netz, kein Key.
  //     07.12.2026 nachgemessen: ~142 ms.
  { key: 'capabilities', script: 'capabilities.mjs', timeoutMs: 60000, estMs: 142 },
  // Delegationsregeln: Rolle gegen Rolle, Ablehnung ohne Session.
  //     07.12.2026 nachgemessen: ~809 ms.
  { key: 'hierarchy', script: 'hierarchy.mjs', timeoutMs: 60000, estMs: 809 },
  // Sessions ohne HTTP: Retired-Guard, Close, Rebudge. Die HTTP-Sicht ist
  // `sessionApi`; hier bleibt die Domaenenschicht.
  //     07.12.2026 nachgemessen: ~310 ms.
  { key: 'sessions', script: 'sessions.mjs', timeoutMs: 120000, estMs: 310 },
  // 3s. Idle-Kanal: Wecken, Replan, Resume.
  { key: 'idleChannel', script: 'idle-channel.mjs', timeoutMs: 120000, estMs: 4543 },
  // 3t. Missionsstufen: Evidenz, Rollen-Gate und Abbruch.
  // Der Kern der Mission: Release-Gate, Stufen, Marker. War unter Windows nie
  // startfaehig (`new URL(...).pathname`). Separiert, weil dieser Kern auf
  // einem FX-6300 allein ~52 s braucht und die Pool-Last ihn kippt.
  { key: 'mission', script: 'mission.mjs', timeoutMs: 120000, estMs: 13300, separated: true },
  // 3u. Delegationskette: Limit, Restart-Blocker, Idle-Wake.
  // 600 s statt 300 s: im Pool mit zwei Jobs lief der Teil in der Tiefenabnahme
  // ins Zeitlimit (37/39, kein FAIL) — die Suite war nicht rot, sie war nicht fertig.
  // Seit 12.12.2026 im Pflicht-Gate: der Kern des Systems ist die Delegation,
  // und ein Kern, den nur die Tiefenabnahme faehrt, hat keinen Pflichtnachweis.
  // 13.12.2026 nachgemessen, nicht uebernommen: `estMs` 36958 stammte vom
  // 06.12. Ein Lauf braucht hier 209 s allein — und 221 s auf `origin/main`
  // ohne meine Aenderungen. Die Suite wurde also nicht langsamer, der Rechner
  // ist es. Der Schaetzwert ist nachgezogen (209000), aber der Deckel
  // `BUDGET_MAX_MS` (300 s) reichte im Pool trotzdem nicht: der Lauf kam bei
  // 30/39 an, kein FAIL, nur Wandzeit. `budgets.mjs` nennt den Ausweg selbst
  // („eine Suite, die 150 s braucht, ist ein eigener Block, kein Pool“), also
  // laeuft sie separiert: seriell nach dem Pool, eigenes Timeout 600 s, kein
  // Pool-Deckel — und weiter Pflicht, ihre Ergebnisse zaehlen ins selbe Gate.
  // Am Inhalt der Pruefung aendert das nichts: dieselben 39 Faelle.
  { key: 'delegation', script: 'delegation-loop.mjs', timeoutMs: 600000, estMs: 209000, separated: true },
  // 4. Control Plane: Vertrag, Outbox, Uebergaenge und Eingang.
  { key: 'jobContract', script: 'job-contract.mjs', timeoutMs: 120000, estMs: 1600 },
  { key: 'outbox', script: 'outbox.mjs', timeoutMs: 120000, estMs: 1700 },
  { key: 'transitions', script: 'transitions.mjs', timeoutMs: 120000, estMs: 1500 },
  { key: 'inbox', script: 'inbox.mjs', timeoutMs: 180000, estMs: 3200, lock: 'tmp-root' },
  // 4b. Planstufen: persistiert, revisionierbar, nach Neustart lesbar.
  { key: 'plan', script: 'plan-lifecycle.mjs', timeoutMs: 180000, estMs: 2900 },
  // 4c. Kontext-Lebenszyklus, Recovery und Pump-Guard.
  { key: 'contextLifecycle', script: 'context-lifecycle.mjs', timeoutMs: 180000, estMs: 3100 },
  { key: 'recovery', script: 'recovery.mjs', timeoutMs: 180000, estMs: 5200 },
  { key: 'pumpGuard', script: 'pump-guard.mjs', timeoutMs: 120000, estMs: 1800 },
  // 4c2. Schreibfreigabe als Pflichtfeld und Kontext-Recovery: Nachweis ausserhalb des Gates.
  { key: 'editRequired', script: 'edit-required.mjs', timeoutMs: 60000, estMs: 1400 },
  { key: 'contextRecovery', script: 'context-recovery.mjs', timeoutMs: 60000, estMs: 100 },
  // 4d. Scheduler: Prioritaet, Abhaengigkeit, Workspace-Lock, Kapazitaet.
  { key: 'scheduler', script: 'scheduler.mjs', timeoutMs: 120000, estMs: 1200 },
  // 4e. Schema-Freeze und UI-Fehlerpfad ohne Browser.
  { key: 'schema', script: 'schema-freeze.mjs', timeoutMs: 120000, estMs: 800 },
  // 4f. Control Plane Ende-zu-Ende auf der echten DB: Klassifikation, Replan,
  //     parallele Zweige, Eskalation, Recovery, verifizierter Abschluss.
  { key: 'controlPlaneE2e', script: 'control-plane-e2e.mjs', timeoutMs: 120000, estMs: 1600 },
  // P3: Event-Choreografien, Prioritaeten, Coalescing und Reduced Motion.
  //     Heisst `ui-scheduler.mjs`: `scheduler.mjs` gehoert der Control Plane (B7).
  { key: 'uiScheduler', script: 'ui-scheduler.mjs', timeoutMs: 120000, estMs: 0 },
  // 4g. Nachtrag 07.12.2026: Suiten, die vorher NUR ueber ein npm-Skript liefen
  //     und damit in keinem Gate und keinem Tiefenlauf auftauchten. Eine rote
  //     Suite, die niemand faehrt, ist schlimmer als eine rote im Runner.
  //     Alle hier sind Exit 0 mit gezaehlter PASS-Zahl; kein `gate: true`, die
  //     60-Sekunden-Gate-Summe bleibt unveraendert. `routing-live` bindet den
  //     festen Port 7804, deshalb die Sperre.
  // Idempotenter CSV-Export, Ton-Templates und Status-Dialog der neun Rollen.
  { key: 'identities', script: 'identities.mjs', timeoutMs: 60000, estMs: 865 },
  // Legacy-Team und Kompression: eigene Temp-DB, kein Netz, kein LLM. Die zwei
  // schnellen Suiten sichern Identitaet, Jobbindung und die Verdichtungsbuchhaltung.
  { key: 'legacyTeam', script: 'legacy-team.mjs', timeoutMs: 60000, estMs: 250 },
  { key: 'compression', script: 'context-compression.mjs', timeoutMs: 60000, estMs: 250 },
  // L4-Buehne: Selektoren, Level-Popup und Briefe gegen den DOM-Shim.
  { key: 'l4Selectors', script: 'l4-selectors.mjs', timeoutMs: 60000, estMs: 63 },
  // Kontextverlust als Ampel: reine Szene, kein DOM. Gate, weil die Farbe sonst
  // nur in der gebauten Oberflaeche lebt und niemand sie prueft.
  { key: 'smartRouterMetrics', script: 'smart-router-metrics.mjs', timeoutMs: 60000, estMs: 60, fast: true },
  // Die Loeschkette der Sessions wird messbar: zwei Ledger-Zeilen, Session
  // geloescht, Waisen gezaehlt. Eigene Temp-DB, kein Netz.
  { key: 'ledgerOrphans', script: 'ledger-orphans.mjs', timeoutMs: 60000, estMs: 200 },
  // Der eingecheckte Build muss der Build des Quellstands sein. Ein Commit mit
  // altem `ui-dist` liefert sonst Code aus, den niemand getestet hat.
  { key: 'uiBundleFresh', script: 'ui-bundle-fresh.mjs', timeoutMs: 120000, estMs: 1500, fast: true },
  { key: 'metricsSync', script: 'metrics-sync.mjs', timeoutMs: 120000, estMs: 3000, fast: true },
  // Der benutzte Browserstand steht im Baum (`factory/test/browser-pin.json`),
  // geschrieben von `npm run browser:pin`. Abweichung oder fehlendes Binary
  // sind benannte FAILs; Gate, weil sonst zwei Rechner zwei Messungen sind.
  { key: 'browserPin', script: 'browser-pin.mjs', timeoutMs: 120000, estMs: 900, fast: true },
  // Stabile IDs: Klassik-Leitstand und L4 duerfen sich nicht doppeln.
  //     07.12.2026 nachgemessen: 98/108 ms (21 Pruefungen, DOM-Stub; seit dem
  //     Modularisierungs-Fix inklusive echtem createStore()-Boot).
  { key: 'uiModules', script: 'ui-modules.mjs', timeoutMs: 60000, estMs: 120 },
  // Plan-Karten: Scope, Abnahme und Resume-Prompt vor dem Bericht.
  // Prompt-Plan: Byte-Gleichheit ohne Budget, P3 faellt zuerst, P0 nie. Seit
  // 2026-12-10 Gate-Teil; vorher lief die Suite nur im Tiefenlauf und trug
  // deshalb einen Baseline-Hash, der schon vor dem Merge nicht stimmte.
  { key: 'promptPlan', script: 'prompt-plan.mjs', timeoutMs: 60000, estMs: 51, fast: true },
  // S1: eine Rangfolge, Pins, Gewicht und Ausschlussgruende.
  { key: 'routingPolicy', script: 'routing-policy.mjs', timeoutMs: 60000, estMs: 29 },
  // Fremdpruefung: eigener Pruefer (anderer Anbieter, anderes Modell), Nachweis
  // im Contract, Ein-Anbieter-Fall als Vermerk. Gate, weil die Regel sonst nur
  // in einem npm-Skript lebte. Kein Netz, eigener Temp-Baum.
  { key: 'reviewIndependence', script: 'review-independence.mjs', timeoutMs: 60000 },
  // Rechte-Preflight: Rechte sind ein Fakt des Auftrags, keine Verhandlung.
  // 43 PASS-Zeilen: 42 Pruefungen plus die Fusszeile der Suite in eigener
  // Temp-DB, kein Netz. Der Vorher/Nachher-Vergleich (`preflight-compare.mjs`)
  // bleibt ein Nachweis-Werkzeug und keine Suite, weil er Prompt und Ablauf
  // vergleicht und nichts am Lauf behauptet.
  { key: 'preflight', script: 'preflight.mjs', timeoutMs: 60000 },
  // Dieselben Rechte, aber als Grenze: der Guard entscheidet je Werkzeugklasse,
  // ein Widerruf greift im laufenden Lauf, Altbestand bleibt erlaubt und wird
  // als `rights_absent` markiert.
  { key: 'rightsGuard', script: 'rights-guard.mjs', timeoutMs: 60000, estMs: 400 },
  // Matrix: derselbe Fall durch alle Schichten (Policy, DB, Router).
  { key: 'routingMatrix', script: 'routing-matrix.mjs', timeoutMs: 60000, estMs: 47 },
  // Persistenz der Router-Entscheidung, inklusive Fallback-Spur.
  { key: 'routingDb', script: 'routing-db.mjs', timeoutMs: 60000, estMs: 142 },
  // Live-Pfad gegen den Daemon mit Provider-Stub auf festem Port 7804.
  { key: 'routingLive', script: 'routing-live.mjs', timeoutMs: 120000, estMs: 1604, lock: 'port-7804' },
  // Schreibfreigabe: fehlende Freigabe blockt, erteilte Freigabe schreibt.
  { key: 'editApproval', script: 'edit-approval.mjs', timeoutMs: 60000, estMs: 528 },
  // Eine Zahl, eine Bedeutung: die Exit-Code-Zuordnung inklusive Crash-Recovery.
  { key: 'exitCodes', script: 'exit-codes.mjs', timeoutMs: 60000, estMs: 31 },
  { key: 'statusTable', script: 'status-table.mjs', timeoutMs: 60000, estMs: 40 },
  // Forum-Chronik: je Ereignis hoechstens ein Post, ohne Ereignis keiner,
  // Reihenfolge, Figur, Paging und der eine Schreibpfad. Kein Netz, kein LLM.
  { key: 'forum', script: 'forum-posts.mjs', timeoutMs: 60000, estMs: 300 },
  // Eine verwaiste Suite im Tiefenlauf: `authRead` war da, aber unsichtbar.
  // Kein `gate: true` — der 60-s-Pool bleibt unveraendert, und die Suite
  // startet einen eigenen Daemon (10,1 s gemessen, deshalb eigenes Timeout).
  // `safeEnv` steht als Gate-Suite oben und laeuft ohne Daemon und Netz
  // (0,6 s gemessen); hier nicht ein zweites Mal registriert.
  { key: 'authRead', script: 'auth-read-default.mjs', timeoutMs: 120000, estMs: 10102 },
  { key: 'restartResume', script: 'restart-resume.mjs', timeoutMs: 120000, estMs: 800, fast: true },
  { key: 'lastRun', script: 'last-run.mjs', timeoutMs: 120000, estMs: 4000, fast: true },
]

// Die beiden Selbsttests: Runner-Semantik, keine Fachlogik.
export const SELF_SUITES = [
  { key: 'rotation-state', script: 'rotation-state.mjs', timeoutMs: 300000, estMs: 11721, kind: 'self' },
  { key: 'run-all-self', script: 'run-all-self.mjs', timeoutMs: 300000, estMs: 151, kind: 'self', fast: true },
]

// Separierte Kerntests: dieselben harten Pruefungen wie das Gate, aber nicht
// im 60-s-Pool. Der Pool ist fuer kurze, unabhaengige Teile gebaut; diese drei
// brauchen einen eigenen Daemon bzw. Git-Baum und sind auf einem langsamen
// Host (FX-6300, Windows, Desktop-Sitzung daneben) durch Prozessstart und
// Wandzeit gefaehrdet. `verify.mjs` faehrt sie nach dem Pool **seriell und
// ohne Wanduhr**. Sie tragen kein `gate: true`, laufen aber bei jedem
// `npm test`; gruen ist der Push nur, wenn auch sie gruen sind.
export const SEPARATED_SUITES = Object.freeze(
  NATIVE_SUITES.filter((suite) => suite.separated === true),
)
export const SEPARATED_KEYS = Object.freeze(SEPARATED_SUITES.map((suite) => suite.key))

// Ein Rotationsfall = ein eigener Prozess, eigener Env-Slot, eigener State.
export const ROTATION_SUITE = {
  script: 'rotation.mjs',
  timeoutMs: 180000,
  kind: 'rotation',
}

export const DOCKER_SUITE = { script: 'docker-user-e2e.mjs', timeoutMs: 600000, kind: 'docker' }
export const DOCKER_EMPTY_SUITE = {
  script: 'docker-empty-workspace-e2e.mjs',
  timeoutMs: 600000,
  kind: 'docker-empty',
  passLine: /^PASS  docker_e2e\.docker-user-workspace-empty /m,
}

// Testzeit-Regel: `npm test` ist das Gate. Der Pool mit `gate: true` bleibt
// unter 60 Sekunden; die `separated`-Kerntests laufen direkt danach seriell
// und ohne 60-s-Budget, weil ihre Kosten von Daemon-/Git-Starts und vom Host
// abhaengen. Ein Riss im Pool ist weiter ein namentlicher FAIL
// (`GATE fail: testzeit`). Keiner der separierten Teile darf still ausfallen:
// ihre Ergebnisse zaehlen in dasselbe Gate und in dieselbe SUMMARY.
// Standardlinie seit 13.12.2026: nur `fast: true`. Gemessen am 13.12.2026 auf
// dieser Maschine (Windows, OneDrive-Baum): der alte Gate-Lauf mit 53 Suiten und
// dem separierten Block brauchte 678,9 s; der separierte Block allein 348,4 s.
// Die Auswahl `fast: true` folgt einer gemessenen Grenze (FAST_LIMIT_MS),
// nicht dem Gefuehl. Der Tiefenlauf (`npm run test:deep`) faehrt alles.
// Kein `--no-verify`: reisst ein Zeitfenster, ist das ein Befund.
export const GATE_SUITE_LIMIT_MS = 60000
export const GATE_BUDGET_MS = 240000

// E2E ist kein Tiefen-Teil. Der Browserlauf gegen den echten Daemon schreibt
// seine eigene Zusammenfassung (`80/80 Pruefungen gruen`), belegt einen ganzen
// Arbeitsfluss und ist als kontrollierter Benchmark (`npm run test:e2e`) oder
// als manueller Test-Turn mit gelesenem Log aussagekraeftiger als eine Zeile in
// einem Sammellauf, die zwischen vierzig anderen untergeht. `--e2e` bzw.
// `FACTORY_TEST_E2E=1` holt ihn ausdruecklich in die Tiefenabnahme zurueck.
export const E2E_KEY = 'e2e'

// Eine Auswahl, drei Aussagen: die Standardlinie nimmt `fast: true` — die
// Teile, die auf dieser Maschine gemessen unter FAST_LIMIT_MS bleiben (Messung
// im Kopf von `suites.mjs`); die Tiefenabnahme nimmt alles ausser E2E; E2E
// kommt nur auf ausdruecklichen Wunsch mit. Reine Funktion, damit die Probe
// sie ohne Prozessstart pruefen kann.
export const FAST_LIMIT_MS = 6000

export function selectSuites({ deep = false, e2e = false } = {}) {
  if (!deep) return NATIVE_SUITES.filter((suite) => suite.fast)
  return NATIVE_SUITES.filter((suite) => suite.key !== E2E_KEY || e2e)
}

