// Eine Wahrheit fuer die Testkette: Erwartungen, Faelle, Zeitlimits und Sperren.
// Reine Daten, keine Logik. `verify.mjs` konsumiert sie; die Suiten selbst
// bleiben unveraendert. Wer eine Pruefung hinzufuegt, aendert hier die Zahl und
// in der Suite die Assertion — nicht an drei weiteren Stellen.
//
// `estMs` ist die gemessene Wandzeit — Grundlage ist der Messlauf vom 06.12.2026
// (`docs/audits/testkette/timing.json`); spaetere Nachmessungen stehen direkt an
// der Suite. Sie beeinflusst NUR die Startreihenfolge im Pool (lange Suiten
// zuerst), nie eine Behauptung ueber Laufzeit und nie ein Testergebnis. Fehlt
// die Zahl, startet die Suite mit einem neutralen Gewicht.

// Erwartete PASS-Zahl je Teil. Kein gemeinsamer Deckel: ein Teil darf nicht rot
// werden, weil ein anderer mehr oder weniger Pruefungen schreibt.
export const EXPECTED = {
  // 49 + 22: Git-Filter gegen die Shell. Jeder neue Fall zeigt, was der Filter
  // liest und was `/bin/sh -lc` daraus macht (`g""it`, `g''it`, `g\it`,
  // `git${IFS}push`, Zeilenfortsetzung, Gross-/Kleinschreibung, `sudo git`,
  // `env git push`, `x; git push`, `sh -c '...'`, `$(git push)`), dazu die
  // Gegenprobe fuer Text, den die Shell nicht als Git ausfuehrt.
  hooks: 71,
  // Modustrennung: 28 Pruefungen, jede gegen einen laufenden Daemon oder seine
  // Ausgabe. Vier Prozesse (zwei Verweigerungen, Entwicklung, Produktion) plus
  // zwei reine Ableitungen; kein Container, weil ohne Docker kein Beleg existiert.
  runtimeMode: 28,
  domain: 14,
  // Ereignis -> Satz: Typen aus den Produzenten (199), Sprachform je Typ,
  // acht echte Zeilen aus dem Demo-Lauf, Namensparitaet zur Besetzung.
  ereignisSprache: 15,
  release: 20,
  // 12 statt 9: Zielbeweis (`target`), geschlossener Browser (`browser_clean`)
  // und beendeter Testdaemon (`daemon_clean`) sind eigene Pruefungen. Die alte
  // 9 war eine Sollzahl fuer einen Lauf, der 10 PASS schrieb.
  releaseApi: 12,
  // 11 statt 9: derselbe Zielbeweis plus Aufraeum-Nachweis; die 8
  // Layoutpruefungen bleiben unveraendert.
  // 13 statt 11: je Breite ein Nachweis, dass der Daemon wirklich rendert
  // (Zeichen, Knoepfe, Bilder, pageerror). Ein Statuscode 200 mit leerer
  // Huelle war gruen, weil nichts gezaehlt wurde.
  responsive: 14,
  e2e: 80,
  // 62 + 8: Strategie aus config.json (2), Pool-Sicht ueber alle Provider (2),
  // Strategie-Endpunkt (3), /api/pool (1). P6: fuenf kommagetrennte Keys,
  // Familie als View, Familie nicht im Routing-Modell (3).
  // 73 + 2: leerer und gefuellter Pool — `/api/config` und `/api/pool`
  // melden dieselbe Zahl.
  models: 75,
  // 43 + 3: `clamp01` hat eine Fassung (Identitaet weighting/routing-policy),
  // ein festgelegtes Randverhalten fuer Infinity/NaN und in den drei
  // Analytics-Modulen keine eigene Kopie mehr.
  weights: 46,
  // Seit 10.12.2026 Gate-Teil: die Sitzzuweisung ist eine Fachregel, kein
  // Nebenschauplatz. 36 statt 33 (zwei Instanzen derselben Rolle, gedrehte
  // IDs, `slot`-Zeilen), gemessen im Lauf, nicht geschaetzt.
  portraits: 36,
  fallback: 6,
  keyless: 7,
  // 4 Cooldown-Faelle + 4 Sperr-Faelle (401 blockt, 401 meldet key_rejected,
  // reloadKeys gibt frei, 429 bleibt keys_busy).
  cooldown: 8,
  // Ein gespeicherter Zustand, der nicht lesbar ist, ist keine Freigabe:
  // abgeschnittenes JSON, `null`, eine Zahl, ein kaputter Ablehnungsvermerk und
  // ein halb geschriebener Eintrag blocken den Key; eine Altzeile ohne
  // `authRejected` blockt nicht, `reloadKeys` gibt bewusst frei, eine kaputte
  // Datenbankdatei bricht den Start ab.
  keystoreCorrupt: 7,
  // 11 + 6: eine Terminal-Menge (Identitaet ueber Ledger, Release und
  // Transitions), `cancelled` ist darin, die Menge enthaelt Zustaende statt
  // Ausgaenge, und die Reject-Regel steht nur im Ledger.
  ledger: 17,
  contractAdvance: 8,
  // 58 statt 54: Warnungsregel im Baum und am Stufenjob (ein Leser, eine
  // Regel), zwei Faelle fuer `jobSucceeded` (Exit UND Urteil).
  gate: 58,
  exhausted: 8,
  missionOrphan: 10,
  cancelLedger: 8,
  routeProvenance: 8,
  releaseLock: 10,
  // 18 + 4: Host-Guard gegen den Host-Header (erlaubter Name, localhost,
  // fremder Name, Wildcard). Der Origin-Header fehlt bei jedem GET.
  auth: 22,
  // Leserecht als Standard: jede der 44 GET-Routen ohne Token zu, mit Token
  // auf; dazu Health/OAuth als benannte Ausnahmen und die Wand vor dem Routing.
  routingMetrics: 12,
  rpmWindow: 12,
  // 4 Welle-Faelle + Budget: mehrere Warteversuche je Aufruf, Obergrenze bleibt.
  rpmWave: 6,
  missionMarkers: 16,
  jobInput: 18,
  releaseApprove: 13,
  sessionApi: 39,
  capabilities: 40,
  hierarchy: 51,
  sessions: 16,
  idleChannel: 44,
  // 63 statt 56: der Vorlauf team-meeting ist eine bekannte Stufe (Definition,
  // Indizes, Einordnung, Scope-Patch, Resume ueber den Battle-Pfad).
  mission: 63,
  // Rechte-Preflight vor Stufe 1: Ableitung je Werkzeug und Pfadbereich,
  // eine Rueckfrage je fehlendem Recht, Bestand ohne Preflight unveraendert.
  // 47 statt 45: Greenfield-Schreibrecht je Workspace-Flag (offen/gesperrt).
  preflight: 47,
  // Rechte als Grenze: der Guard `rechte-preflight` je Werkzeugklasse —
  // erlaubt, gesperrt, widerrufen, ohne Rechteblock. Die Freigabe kommt aus dem
  // Missionsrecht (pfadgedeckt), nicht mehr nur aus `release_job`. 21 Pruefungen
  // plus Fusszeile.
  rightsGuard: 23,
  jobContract: 22,
  outbox: 15,
  transitions: 15,
  plan: 32,
  controlPlaneE2e: 14,
  schema: 8,
  contextLifecycle: 18,
  recovery: 18,
  editRequired: 13,
  contextRecovery: 10,
  scheduler: 25,
  pumpGuard: 6,
  inbox: 14,
  delegation: 39,
  patches: 67,
  // Crash-/Parallelprobe (SIGKILL zwischen zwei Journal-Writes, fremde
  // Aenderung nach dem Absturz, unlesbares Journal). POSIX-only.
  patchCrash: 5,
  // Contract-Schema: unbekannte Keywords eskalieren, billige Zusicherungen
  // werden geprueft, die echte v1-Fixture bleibt gruen. 11 statt 10: der
  // Adapter-Eskalationstest ist eine eigene Pruefung und stand zuletzt nur in
  // der Suite, nicht im Sollwert — der Tiefenlauf meldete 11/10.
  contractSchema: 11,
  graph: 13,
  events: 29,
  uiScheduler: 13,
  // 44 + 3: ein Wellen-Deckel fuer Plan, Meldung und Ausfuehrung; eine
  // gespeicherte Welle wird in Deckel-Stuecke geteilt, kein Branch faellt weg.
  // 47 + 4: Force-Push nur mit Freigabe, die den Ref nennt (Guard, Ablage,
  // Bindung an den Lauf, Force erst nach Freigabe).
  github: 51,
  // Eskalation: entstehen, lesbar, ueber die Route schliessen, idempotent,
  // fremde Origin abweisen. Eigene Temp-DB und eigener Daemon.
  escalationClose: 9,
  // Pool-Zeile im Modelle-Drawer: leer und gefuellt dieselbe Zahl wie die API.
  poolUi: 3,
  intake: 96,
  // Battle-Pfad: Katalog -> Pflichtantworten -> Freigabe -> blockierte
  // Mission -> team_meeting durch runJob/pump -> Battle -> Nutzer-Freigabe.
  // Plus der echte 5-Rollen-Stub-Lauf auf Port 7810 mit Route- und Trace-Pruefung.
  battlePath: 17,
  // Agnes ist Flash-only: Katalog, /models-Normalisierung, Provider-Load,
  // Pool, Altzeile und gemischte Battle-Pins. Kein Key, kein Netz.
  agnesFlash: 14,
  releaseLocal: 22,
  contractPlan: 36,
  weightsDecay: 16,
  pathsGuard: 21,
  // 27: fremder Klon, Fabrik-Zweig, Push-Ziel, Basis je Phase, Loeschen mit
  // Bestaetigung und der Schreib-Guard mit echtem Schreibversuch nach draussen.
  fremdRepo: 27,
  // Orchestrator-Schnitt: Exportliste der Fassade, Zyklusfreiheit,
  // Datei- und Funktionsgrenze, kein `export *`, Fassade ohne Koerper.
  orchestratorModule: 8,
  // Delegations-Luecke: Stufe 1 muss delegieren koennen, ein Manager ohne Kind
  // ist nicht fertig. 12 Pruefungen, gegen `1c3677f` gezaehlt.
  gapsOrchestrator: 15,
  // Zeitbudget, Bereichsplan und Lasterkennung: reine Rechnung plus zwei
  // Temp-Fixtures (Import-Graph, Lock). Kein Daemon, kein Netz. 24 statt 23:
  // jede Suite muss einem Bereich gehoeren oder als Vollauf markiert sein,
  // nicht nur die Gate-Suiten.
     // 25 = 24 plus `budget.note_names_ceiling`: greift der Deckel, nennt die
   // Zeile den Deckel statt "3x" (13.12.2026, mit dem neuen `estMs`).
   gateBudgetScope: 25,
  // Catch-Hygiene: zwei Pruefungen (Scanumfang, jede leere Fundstelle hat einen
  // Grund) und die Fusszeile. Die Zahl der Fundstellen steht in der Meldung,
  // nicht als Sollwert: der Waechter soll nicht rot werden, weil jemand einen
  // Catch entfernt.
  catchHygiene: 2,
  // Zeilenobergrenze: Scan, unbekannte Datei ueber 400, Wachstum gegen die
  // Baseline, Rueckgang gegen die Baseline (Ratchet zieht nach), Baseline-Pfade
  // loesen auf, und der Selbsttest des Ratchets (+1/-1 im Speicher). Sechs
  // Pruefungen, keine Prosa.
  locLimit: 6,
  // Registry, Pfad-/Symlink-Grenzen, Browse-Route und die 31 PASS-Zeilen der
  // Workspace-Suite. Bewusst Deep-Suite: der Standardlauf bleibt bei seinen
  // gemessenen 1564 nativen Erwartungen, der Deep-Lauf nimmt sie mit.
  workspaceRegistry: 36,
  projection: 10,
  performance: 9,
  progression: 27,
  // Reasoning-Stufe: Heuristik als Startwert, Ledger als Vergleich ueber
  // Jobs mit Modellantwort (nicht "terminal"), Overthinking-Erkennung, laufender
  // Job ist keine Stichprobe, Clamp nur nach unten.
  reasoning: 18,
  // 401/403 sind Key-Ablehnungen mit Providertext, 429 bleibt Limitpfad,
  // Key-Rotation und Folgeroute muessen weiter funktionieren.
  llmAuth: 18,
  // 39 + 5: Schlagwortsuche trifft ein Wort, keine Buchstabenfolge (vier
  // deutsche Saetze ohne backend/release, zwei echte Treffer, Wortanfang bei
  // Stammform, Wortgrenze und Grossschreibung des Kuerzels). 50 statt 44: die
  // Prompt-Bremse prueft Staemme, nicht ausgeschriebene Formen (fuenf Faelle,
  // eine Matrix ueber zehn Saetze).
  // 50, nicht 49: die 49 ausgeschriebenen Pruefungen plus die Fusszeile
  // `PASS  skills (...)` — die zaehlt `verify.mjs` als `^PASS `-Zeile mit,
  // wie bei jeder Suite mit dieser Fusszeile (`contextGamma` 29+1,
  // `skillQuality` 21+1). Die alte 49 war die Zahl der Pruefungen, nicht die
  // gezaehlte Zahl der Zeilen.
  // 50 + 2: `safeParse` hat eine Fassung (Identitaet der Exporte aus
  // `skills/shared.mjs` und `progression/rules.mjs`) und gibt einen
  // uebergebenen Fallback zurueck, statt `{}` zu erzwingen.
  skills: 52,
  // Abgestufte Qualitaet: Konstanten, Monotonie ueber 16 Reihen, Evidence-Art,
  // Nachweis zum Auftrag, echte Telemetrie-Zeile, kein Rewrite von Bestand.
  skillQuality: 22,
  // CVaR und Wilson aus echten Zeilen, Mindeststichprobe, Rangfolge liest die
  // Werte nicht in die gewichtete Summe.
  // 17 + 4: Stabilitaet wird ohne die Schwelle gemessen (eigener Mindestwert,
  // `stableFrom = 12`, `null` bei Schwankung, CVaR unter 37 mit eigenem n).
  // 11.12.2026: +2 — n=36 gegen n=37 und `stableFrom` gegen die Audit-Datei.
  analyticsRisk: 23,
  // CVaR gegen zwei Baselines: Mittel alle Episoden, Mittel nur Erfolge, CVaR.
  rankingQualityRisk: 10,
  // Streuung je Versuch: gleiches Mittel, kippende Rangfolge, Fallback.
  rankingCostRisk: 11,
  // CUSUM: Alarm nach n, Deeskalation nach m, kein Lauf ohne Ende.
  analyticsCusum: 11,
  // Atome nur vollstaendig, Gamma null statt 0, Ranking ignoriert Gamma.
  contextGammaGuard: 8,
  // Lauf-Wahrheit: pass/fail/skip/not_run, adoptierbar nur ohne Skip.
  runSummary: 13,
  // RPM-Fenster gegen injizierte Zeit: Freigabe, Wartezeit, Deckel, 20 Laeufe.
  rpmClock: 21,
  // Der Waechter, der einen fremden Daemon erkennt, prueft sich selbst: Port
  // frei, Port belegt, eigener Daemon, fremder Daemon, kein Daemon.
  daemonIdentity: 6,
  // Eine Menge, vier Buecher: Rollendateien, HIERARCHY, Vertrag, Sitze,
  // Rollenklassen und Spezialisierungen nennen dieselbe Menge. Vier der zehn
  // Pruefungen sind absichtlich eingebaute Abweichungen: der Test muss zaehlen.
  catalogDrift: 11,
  // Vertrag gegen Pruefer: jedes Pflichtfeld aus `contracts/output.json` hat
  // eine Pruefung. `purpose` fehlte; die Regel gilt auch fuer neue Felder.
  contractFields: 12,
  // Externe Rollen: als Auftrag erreichbar, als Kind-Job abgewiesen.
  externalRoles: 9,
  // Tail gegen Median ueber 40 gebuchte Zeilen durch den echten Pfad: CVaR
  // deutlich unter dem Median, Wilson unter der rohen Quote, Tail gemischt.
  analyticsTail: 10,
  // Kalibrierwerkzeug: Mindestfallzahl, Verweigerung, Rueckgewinn eines
  // bekannten rho, Override-Tabelle bleibt leer.
  gammaCalibration: 11,
  // Kontextguete: Position, Formatflags, U-Kurve, echte Spalten, ehrliches null.
  contextGamma: 30,
  // P7: drei Autonomie-Stufen, Default 1, Outjob-Zaun, Fusion erst auf Stufe 3,
  // Release bleibt manuell, kein zweiter Job-Kind.
  autonomy: 16,
  // P8-B1: LoopContext + pure decideStep. Decision Table ohne DB, Netz oder
  // Modell; der Delegationstest faehrt denselben Pfad mit echter DB.
  loopDecide: 18,
  // P0: Zustandsautomat, CAS, Wake, Eskalation, Dispatch-Guards und Missionsstufen.
  loopChar: 21,
  // 17 `ok()` + Fusszeile, die bei dieser Suite mit `PASS` beginnt; dazu die
  // vier Transport-Pruefungen (Transportfehler verbraucht kein Tool-Budget).
  llmBudget: 23,
  // Werkzeug-Layer 07.12.2026: stille Kappung sichtbar (`truncated`,
  // `totalLines`, `total`, `filesScanned`), `glob` als Muster statt Suffix
  // (`*` bleibt im Pfadsegment, `**` kreuzt), Literal-Fallback gekennzeichnet,
  // 0-Byte-Datei und `offset` hinter dem Ende (beyondEnd) benannt.
  tools: 20,
  // Kaputte Tool-Argumente werden benannt statt verschluckt, grosse Ergebnisse
  // kommen als `{truncated,bytes,preview}` statt als JSON-Schnitt; die Grenze
  // zaehlt Bytes, nicht UTF-16-Zeichen (Multibyte wird gekappt).
  toolCalls: 40,
  stageRuntime: 6,
  // MCP-Vertrag: Versionsecho, Paketversion, `instructions`, geschlossene Schemas.
  mcpSchemas: 16,
  // `fuseAgentSkills` gegen echte Fixture-DB: Fusion, Ablehnungen, Zielschluessel,
  // Slot-Kompaktierung, Tabellenkonsistenz.
  skillsFusion: 20,
  guild: 36,
  // Adaptive Gilde: Sitzplan, Pin/Auto, Relation Combo, Fokus, Rivalitaet.
  // 0,5 s gemessen: schnell genug fuer das Gate, Pflicht im Tiefenlauf.
  // 38 + 5: die Fokus-Schwelle haelt ihren eigenen Anker fest (Pool ohne den
  // Gemessenen, ein Treffer bleibt Stufe 0, zwei Aufrufe ohne neues Datum
  // ergeben dasselbe, Duplikat-Lauf bewegt nichts, Anker nach zehn Aufrufen
  // unveraendert). Jede Zahl ist die gezaehlte `^PASS `-Zeile des Laufs.
  relation: 43,
  sessionLifecycle: 33,
  skillsSpecialization: 3,
  patchesApi: 22,
  rotation: 9,
  docker: 8,
  empty: 1,
  // Nachtrag 07.12.2026: Suiten, die bisher nur ueber ein npm-Skript erreichbar
  // waren. Jede Zahl ist die gezaehlte Zahl der `^PASS `-Zeilen des Laufs
  // (Fusszeile zaehlt mit, so zaehlt `verify.mjs`), nicht geschaetzt.
  // P9: Persona-Seed, keine Arbeitserlaubnis durch Dasein, explizite Erlaubnis,
  // Rollenbindung, Agentenbindung, Lern-Isolation und der DB-Orphan-Guard.
  // 41 statt 36: die Turn-, Status- und CSV-Pruefungen sind gewachsen, der
  // Sollwert nicht mit. Gezaehlt sind die 41 verschiedenen PASS-Zeilen des
  // Laufs, keine Schaetzung.
  identities: 41,
  // Legacy-Team: stabile Identitaet, Modellwechsel, Jobbindung, Retirement-Schutz.
  legacyTeam: 18,
  // Kontextkompression: 0/1-Schalter, drei Ebenen, Buchhaltung, Session-Bericht.
  compression: 18, // +2 Substanzpruefungen (failed_check hat Substanz, ruhige Verdichtung nicht)
  l4Selectors: 12,
  // Loeschkette der Sessions: Waisen zaehlen, gruppieren, Summe, Beleg weg.
  ledgerOrphans: 13,
  // Kontextverlust-Ampel: Stufe aus weighting.mjs, Text nennt sie, `n/a` bleibt
  // neutral, das Gate folgt dem schlimmsten Wert, keine kopierte Schwelle.
  smartRouterMetrics: 6,
  // Der Pre-Commit-Hook schreibt die Metrics-CSV fort. 21 Pruefungen: Erstlauf,
  // Anhaengen mit fremder Spalte, Auffrischen in derselben Minute,
  // unveraendert, nicht fortschreibbar. Ohne den Test war der Hook ungeprueft.
  metricsSync: 21,
  // Frische des Builds: ein frisch gebautes Bundle muss byte-gleich sein.
  uiBundleFresh: 2,
  // Buehnen-Dialog: Dauerformel, Farbzuordnung je Identitaet, Wechsel aus
  // Board-/Event-Zeilen, Deckel, TTL und zwei Namensebenen. Kein Browser.
  stageDialog: 31,
  // 08.12.2026: ersetzt die ID-Pruefungen des entfernten Klassikers. Prueft
  // Einstieg, PNG-Manifest, Registry-Vertrag und Shell ohne Panel-Kenntnis.
  // 35 -> 38, gemessen im Tiefenlauf vom 10.12.2026: die drei neuen
  // Bericht-Pruefungen (fuenf Stimmen, kanonische Profile, Layout je Rolle)
  // schreiben je eine PASS-Zeile. Die Suite ist keine Gate-Suite, der Sollwert
  // faellt deshalb nur im Tiefenlauf auf.
  uiModules: 38,
  // 12 -> 14: `prompt.no_crlf_in_prompt` und `prompt.normalize_eol` sind eigene
  // Pruefungen gegen den rohen Skilltext-Lesevorgang (CRLF aus dem Checkout).
  promptPlan: 14,
  routingPolicy: 9,
  // Fremdpruefung: Zuweisung (unabhaengige Route), Nachweis im Contract,
  // fehlender Nachweis abgelehnt, gefaelschter Nachweis abgelehnt, und der
  // Ein-Anbieter-Fall als Vermerk statt Fehler. 11 gezaehlte `^PASS `-Zeilen.
  reviewIndependence: 11,
  routingMatrix: 7,
  routingDb: 7,
  routingLive: 13,
  editApproval: 9,
  // 14 + 1: keine Zahl 95 im Rumpf der fuenf Dateien, die sie vorher trugen.
  exitCodes: 15,
  statusTable: 22,
  // Forum-Chronik: Ereignis zu Post, genau einmal, Figur und Lesepfad.
  forum: 13,
  // Nachtrag 10.12.2026: zwei fertige Suiten lagen im Baum und wurden von
  // niemandem gefahren — kein npm-Skript, kein Registry-Eintrag, kein
  // Doku-Verweis, damit auch kein Gate und kein Tiefenlauf. Eine Suite, die
  // niemand startet, ist keine Abdeckung. Beide Zahlen sind gezaehlte
  // `^PASS `-Zeilen des Laufs, nicht geschaetzt:
  // safeEnv prueft die Env-Whitelist des Kindprozesses in
  // `factory/lib/factory-tool.mjs` (11 Pruefungen, zwei auf Prozess-Ebene).
  // 12.12.2026: 16 statt 11. Fuenf neue Faelle (HOME-Ueberschreibung, leeres
  // HOME je Aufruf, leere Git-Globalkonfiguration, Push ohne Credentials,
  // Alltagsbefehl unveraendert); der Terminalpfad wird direkt gefahren.
  safeEnv: 16,
  // authRead haelt 44 GET-Routen ohne Token zu und mit Token offen, dazu
  // Health und OAuth-Callback als benannte Ausnahme (9 Pruefungen).
  authRead: 9,
  // Browser-Pin: Datei vollstaendig, Playwright-Version, Chromium-Revision,
  // Binary vorhanden, gestartete Version. Abweichung und fehlendes Binary sind
  // benannte FAILs, kein Skip.
  browserPin: 5,
  // Drei ehemals stumme Catches: je Stelle ein ausgeloester Fehlerpfad.
  catchLogs: 3,
  // Echter Lauf gegen einen echten Provider. Ohne Schluessel meldet die Suite
  // `NOT_RUN` mit Grund; dann ist der Lauf `incomplete`, nicht gruen.
  e2eLive: 10,
  // 0.0.17: Wiederaufnahme nach Neustart — Setup/Exchange, waiting, Limit,
  // fail-closed (Freigaben, Workspace, Revision, Mission), Sperre, echter
  // Datenbank-Neustart und die Ledger-Zeilen. Erwartung vor dem Lauf
  // aufgeschrieben, nicht aus der Ausgabe abgeschrieben.
  restartResume: 18,
  // 0.0.17: letzter Lauf — Quelle, Versuche, Fehlerklasse, Dateien, fehlender
  // und unlesbarer Lauf, eigener Versuch, Route. Derselbe Leser fuer Route,
  // Werkzeug und Startkontext.
  lastRun: 13,
}

// Eigene Erwartungen der beiden Selbsttests. Stehen hier, damit die native
// Gesamtsumme an einer Stelle berechnet wird und nicht in Prosa vier Zahlen hat.
// Sollwert der Registry: EINE Stelle, aus der `verify.mjs` liest. Vorher stand
// die Zahl zweimal im Baum (hier und als `REGISTRY_FLOOR`), jede legitime
// Erwartungsaenderung musste zwei Dateien anfassen. Der Wert sinkt nur mit
// Absicht und in derselben Aenderung wie diese Zahl.
// Die Untergrenze folgt der tatsaechlichen Erwartung. Sie ist nach dem
// UI-Overhaul (0.0.10l) gesunken, weil die Suiten `graph`, `projection` und
// `performance` nicht mehr die geloeschten Browser-Module, sondern `l4-scene`,
// `l4-projection` und `l4-performance` pruefen (40 -> 13, 13 -> 10, 17 -> 9).
// `scene` ist als eigene Suite entfallen; ihre Szenenpruefungen stehen in `graph`.
  // 10.12.2026: 22 Gate-Suiten, 83 Tiefen-Teile, 2106 native Checks (ohne Docker
  // und Leer-Katalog). Der Sollwert ist der gemessene Ist-Stand, keine Schaetzung.
  // Drei Suiten sind neu im Gate (`promptPlan`, `authReadDefault`, `safeEnv`);
  // sie standen im Baum, aber in keiner Registry, und `promptPlan` trug deshalb
  // einen Hash, der nie zum 39-Rollen-Stand passte. `responsive` faellt von 9
  // auf 8: der alte Sollwert stammte aus der entfernten Klassiker-Fassung.
  // `deep` sinkt von 84 auf 83, weil `verify.mjs` die NICHT-Gate-Teile zaehlt:
  // drei Suiten wechseln ins Gate, zwei kommen neu dazu — 74 - 3 + 2 = 73,
  // plus neun Rotationsfaelle plus eins = 83. Kein Teil ist verschwunden; die
  // Tiefenabnahme faehrt die Gate-Teile weiter mit.
  // B3: fuenf Eskalationspruefungen in `mission` (Job-Idempotenz, leerer
  // Auftrag, leerer Bestand, einziger INSERT, kein Altname). B2: drei
  // Crash-/Dedupe-Pruefungen in `events` (Restart, zweiter Lauf, Replay). B4:
  // vier Kind-Pfad-Pruefungen in `jobContract` (direkter Insert, drei Ebenen,
  // Max-12, blockierte Reparatur). P0: `loop-characterization` mit 21 Checks
  // ist jetzt Gate-Teil `loopChar`, kein loser `node`-Aufruf mehr.
// Zwei Tiefen-Teile sind entfallen, nicht verschoben: `ui-drawer` und
// `ui-errors` importierten nach der React-Migration `ui/drawer.js` und
// `ui/panels.js`, die es nicht mehr gibt. Sie starben am Import, bevor eine
// Assertion lief; 25 Checks (18 + 7) waren eine Sollzahl fuer Leichen. Die
// Abdeckung der React-Panels liegt bei `routing-metrics` und `ui-modules`.
// 10.12.2026, gemessen nach dem Merge mit main: 20 Gate-Suiten und 2105 native
// Checks. Die Forum-Chronik aus dem Leitstand ist die 20. Gate-Suite, und die
// P9-Persona-Pruefungen heben die Summe. Beides nachgerechnet ueber EXPECTED
// ohne docker und empty, nicht uebernommen.
// 10.12.2026: nativeSum 2126 -> 2146, weil die zwei verwaisten Suiten
// `safeEnv` (11) und `authRead` (9) in die Registry gehoert haben. Die Summe
// ist die Summe der EXPECTED-Eintraege ohne docker und empty, nachgerechnet
// und nicht uebernommen; die Gate-Zahl bleibt 20, die Untergrenze deep 84.
// 10.12.2026, Merge mit der Tiefenabnahme (#98): `contractSchema` 10 -> 11 und
// `identities` 36 -> 41, zusammen +6.
// 10.12.2026, Modustrennung: `runtimeMode` ist die 21. Gate-Suite und traegt 28
// Pruefungen bei. Nachgerechnet ueber EXPECTED ohne docker und empty
// (2165 - 9 = 2156) plus 28 = 2184.
// 10.12.2026, Fremdpruefung: `reviewIndependence` (11) laeuft im Gate,
// deshalb Gate 21 -> 22 und nativeSum 2184 -> 2195.
// 10.12.2026, Buehnen-Dialog: `stageDialog` (31) laeuft im Gate,
// deshalb Gate 22 -> 23 und nativeSum 2195 -> 2226.
// 10.12.2026, Zwischenberichte: `compression` 16 -> 18 (zwei
// Substanzpruefungen), nativeSum 2226 -> 2228. `deep` bleibt 84: alle neuen
// Teile liegen im Gate und verschieben keinen Tiefen-Eintrag.
// 10.12.2026, Tiefenlauf: `uiModules` 35 -> 38 (drei Bericht-Pruefungen),
// nativeSum 2228 -> 2231. Gemessen, nicht geschaetzt.
// 10.12.2026, Rechte-Preflight (#107): die Suite `preflight` (43 PASS-Zeilen:
// 42 Pruefungen plus Fusszeile) war gebaut, aber nicht registriert. Sie laeuft
// im Gate, deshalb Gate 23 -> 24 und nativeSum 2231 -> 2274. `deep` bleibt 84:
// kein neuer Tiefen-Eintrag.
// 10.12.2026, Merge des Messquellen-Zweigs: `safeEnv` (11) und `authRead` (9)
// waren dort schon registriert; neu ist `promptPlan` (12) im Gate und `safeEnv`
// als Gate-Suite. Der Zweig registrierte `authReadDefault` ein zweites Mal auf
// derselben Datei (`auth-read-default.mjs`) und `safeEnv` doppelt — beides
// zusammengelegt, sonst faehrt das Gate eine Suite zweimal. Nachgerechnet am
// zusammengefuehrten Baum: 103 Suiten, 26 Gate, 76 Tiefen-Teile + 9
// Rotationsfaelle + 1 = 86, nativeSum 2274 (ohne docker und empty). Der erste
// Wert 87 war eine Additionsannahme; 86 ist im Lauf gezaehlt.
// 10.12.2026, Messbare Qualitaet und Kontext: `skillQuality` (21),
// `analyticsRisk` (17) und `contextGamma` (30) laufen im Gate. Gate 26 -> 29,
// nativeSum 2274 -> 2343 (nachgerechnet ueber EXPECTED ohne docker und empty).
// `deep` bleibt 86: kein neuer Nicht-Gate-Teil.
// 10.12.2026, Risiko sichtbar und Tail gemessen: `analyticsTail` (10) und
// `gammaCalibration` (11) laufen im Gate. Gate 29 -> 31, nativeSum
// 2343 -> 2364 (nachgerechnet ueber EXPECTED ohne docker und empty).
// 10.12.2026, ehrlicher Tiefenlauf: `runSummary` (13) und `rpmClock` (21)
// laufen im Gate. Gate 31 -> 33, nativeSum 2364 -> 2398.
// 10.12.2026, fremder Daemon und vollstaendiger Tiefenlauf: `responsive`,
// `releaseApi`, `releaseLock` und `poolUi` laufen mit eingerichteter Umgebung
// (Chromium und `gh` im Nutzerbereich, kein root) echt; die Sollzahlen 12, 11,
// 10 und 3 standen schon in `EXPECTED`. Kein Sollwert aendert sich, deshalb
// bleibt `REGISTRY_MIN` stehen.
// 10.12.2026, der Waechter prueft sich selbst: `daemonIdentity` (6) ist die
// 34. Gate-Suite. Gate 33 -> 34, nativeSum 2398 -> 2404. `deep` bleibt 86: eine
// Gate-Suite ist kein eigener Tiefen-Teil, sie laeuft dort mit.
// 10.12.2026, eine Quelle fuer Rollen: `catalogDrift` (11) ist die 35.
// Gate-Suite. Gate 34 -> 35, nativeSum 2404 -> 2415. `deep` bleibt 86.
// 10.12.2026, Vertrag und Netz: `contractFields` (11) und `externalRoles` (9)
// sind die 36. und 37. Gate-Suite. Gate 35 -> 37, nativeSum 2415 -> 2435.
// Dazu `capabilities` 38 -> 40 (typisierter Fehler, HTTP-Status) und
// `sessionApi` 38 -> 39 (geschlossener Port antwortet 502): nativeSum 2438.

// 10.12.2026, Nachtrag: `contractFields` 11 -> 12 (Cache-Invalidierung des
// Katalogs) und `portraits` 31 -> 33 (Sitzordnung traegt das Rollengesicht,
// kein Sitz teilt ein Gesicht). nativeSum 2439.
// 10.12.2026, Merge von #121 (`e46106b`): `hooks` 49 -> 71 (+22 Shell-Faelle).
// #121 hat den Durchsatz in `EXPECTED.hooks` nachgezogen, `nativeSum` aber bei
// 2438 gelassen — auf `main` meldet der Waechter damit 2460 gemessen gegen
// 2438 erwartet. Hier steht die gemessene Summe: 2439 + 22 = 2461. Kein
// Deckel, keine Senkung; die Zahl kommt aus dem Gate-Lauf nach dem Merge.
// 10.12.2026, Fehlerklassen: `weights` 41 -> 43 (`noteDropHigh` liest die echten
// verworfenen Hochgewichts-Notizen, drei Stufenfaelle) und `sessionLifecycle`
// 29 -> 30 (Loeschen behaelt Ledger und Telemetrie). nativeSum 2461 -> 2464.
// `deep` war an zwei Stellen verschieden gezaehlt: hier 86 (Nicht-Gate-Teile +
// Rotation + 1), in `metrics/sync.mjs` 112 (alle Tiefen-Suiten). Seit dem Merge
// von #123 gibt es genau eine Formel: `measureRegistry` in `runner-gate.mjs`,
// gelesen von Waechter, `registry:record` und `metrics/sync.mjs`.
// 10.12.2026, Portraet-Gate: `portraits` (36) ist die 38. Gate-Suite; Gate
// 37 -> 38, nativeSum 2464 -> 2500. Die Suite lief vorher nur per npm-Skript
// und war damit in keinem Lauf.
// 11.12.2026, registry:record: deep 112 -> 86 (gemessen, nicht geschaetzt).
// 11.12.2026, registry:record: nativeSum 2500 -> 2505 (gemessen, nicht geschaetzt).
// 11.12.2026, registry:record: nativeSum 2505 -> 2513 (gemessen, nicht geschaetzt).
// 11.12.2026, registry:record: nativeSum 2513 -> 2514 (gemessen, nicht geschaetzt).
// 11.12.2026, registry:record: gate 38 -> 39, nativeSum 2514 -> 2522 (gemessen, nicht geschaetzt).
// 11.12.2026, registry:record: gate 39 -> 40, nativeSum 2522 -> 2524 (gemessen, nicht geschaetzt).
// 10.12.2026, Rechte durchsetzen: `rightsGuard` (21) laeuft im Tiefenlauf,
// nicht im Gate. `deep` 86 -> 87. Die Gate-Zahl bleibt 37: der Guard ist kein
// 60-Sekunden-Teil, und die Suite oeffnet ihre eigene Temp-DB wie `preflight`.
// 10.12.2026, Schreibfreigabe aus dem Missionsrecht: `rightsGuard` 21 -> 22,
// dann 22 -> 23 (gedeckter Pfad, ungedeckter Pfad, absoluter Pfad).
// 11.12.2026, Merge von origin/main (40090ae, #126/#127): die Sollwerte unten
// stehen auf dem Stand von main (gate 40, deep 86, nativeSum 2524). Dieser
// Zweig setzt REGISTRY_MIN nicht im Merge; er wird einmal auf dem endgueltigen
// Kopf gemessen.
// 11.12.2026, registry:record: deep 86 -> 87, nativeSum 2524 -> 2551 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 40 -> 43, nativeSum 2551 -> 2578 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 43 -> 44, nativeSum 2578 -> 2581 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 44 -> 45, nativeSum 2581 -> 2586 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2586 -> 2594 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2594 -> 2597 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 45 -> 47, deep 87 -> 88, nativeSum 2597 -> 2615 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 47 -> 48, nativeSum 2615 -> 2619 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2619 -> 2628 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 48 -> 49, nativeSum 2628 -> 2643 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 49 -> 51, nativeSum 2643 -> 2676 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 51 -> 52, nativeSum 2676 -> 2697 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2697 -> 2699 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: gate 52 -> 53, deep 88 -> 87, nativeSum 2699 -> 2708 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2708 -> 2712 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2712 -> 2723 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2723 -> 2725 (gemessen, nicht geschaetzt).
// 12.12.2026, registry:record: nativeSum 2725 -> 2730 (gemessen, nicht geschaetzt).
// 13.12.2026, registry:record: gate 53 -> 54, nativeSum 2730 -> 2757 (gemessen, nicht geschaetzt).
// 13.12.2026 nach dem Merge mit origin/main neu gemessen (registry:record),
// weil `delegation` in den separierten Block wechselt: gate -1, deep +1.
// 13.12.2026, registry:record: gate 54 -> 53, deep 87 -> 88, nativeSum 2757 -> 2770 (gemessen, nicht geschaetzt).
export const REGISTRY_MIN = { gate: 53, deep: 88, nativeSum: 2770 }
// 12.12.2026, registry:record: Sollwert nach dem Rebase auf 844d7e2 neu gemessen (siehe unten).
// 12.12.2026, Ratchet: `locLimit` 4 -> 6 (Rueckgang gegen die Baseline plus
// Selbsttest), nativeSum 2723 -> 2725 (nachgerechnet ueber EXPECTED, dann im
// Gate-Lauf gezaehlt).


export const SELF_EXPECTED = { 'rotation-state': 5, 'run-all-self': 2 }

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
  { key: 'hooks', script: 'hooks.mjs', expected: EXPECTED.hooks, timeoutMs: 60000, estMs: 2286 },
  // Modus: Entwicklung und Produktion starten, Unterschiede messen statt
  // behaupten. Gate, weil ein Modus ohne Pruefung nur ein neuer Name ist.
  { key: 'runtimeMode', script: 'runtime-mode.mjs', expected: EXPECTED.runtimeMode, timeoutMs: 120000, estMs: 9000, gate: true },
  // Dieselbe Pfadquelle fuer beide Guards: jeder Listeneintrag blockt, ein
  // normaler Pfad nicht, und der Grund nennt den Pfad.
  { key: 'pathsGuard', script: 'paths-guard.mjs', expected: EXPECTED.pathsGuard, timeoutMs: 60000, gate: true },
  // Fremde Repos: Klon, Zweig, Push-Ziel, Basis und Schreib-Guard. Braucht git
  // und ein Temp-Repo, aber kein Netz und kein Modell. Gate, weil hier die
  // Grenze zwischen Fabrik-Arbeitsbaum und Hauptbaum belegt wird.
  { key: 'fremdRepo', script: 'foreign-repo-order.mjs', expected: EXPECTED.fremdRepo, timeoutMs: 120000, estMs: 4000, gate: true },
  // Der Schnitt haelt sich selbst: kein Name verschwindet, kein Zyklus, keine
  // Datei ueber 300 Zeilen, keine Funktion ueber 60. Gate, weil ein Refactor
  // ohne Waechter beim naechsten Edit wieder zum Monolithen wird.
  { key: 'orchestratorModule', script: 'orchestrator-module.mjs', expected: EXPECTED.orchestratorModule, timeoutMs: 60000, estMs: 150, gate: true },
  // Der Delegationspfad selbst: Werkzeugliste der Stufe 1, Kind-Anlage, Warte-
  // zustand, Ablehnungen und der Abbruch zwischen Setup und Exchange. Gate,
  // weil hier der Fehler sitzt, der eine Mission auf `partial` festhaelt.
  { key: 'gapsOrchestrator', script: 'gaps-orchestrator.mjs', expected: EXPECTED.gapsOrchestrator, timeoutMs: 120000, estMs: 9000, gate: true },
  // Die Grenze selbst ist pruefbar: Messung -> Limit, Pfad -> Bereich,
  // Bereich -> Suite, toter Marker -> keine Last. Reine Rechnung.
  { key: 'gateBudgetScope', script: 'gate-budget-scope.mjs', expected: EXPECTED.gateBudgetScope, timeoutMs: 60000, estMs: 400, gate: true },
  // Still ist erlaubt, unbegruendet nicht: jeder leere Catch braucht einen
  // Kommentar mit Grund. Reine Textpruefung ueber den Baum, kein Daemon.
  { key: 'catchHygiene', script: 'catch-hygiene.mjs', expected: EXPECTED.catchHygiene, timeoutMs: 60000, estMs: 250, gate: true },
  // Die drei Stellen, die vorher still fingen: Store-Abonnent, kaputter
  // Event-Frame, gescheiterte Scoring-Probe. Je Stelle ein geloggter Fehler.
  { key: 'catchLogs', script: 'catch-logs.mjs', expected: EXPECTED.catchLogs, timeoutMs: 60000, estMs: 500, gate: true },
  // Kleine Dateien bleiben nur klein, wenn ein Lauf es prueft. Grenze 400,
  // Bestand in `loc-baseline.json`, Wachstum eines Eintrags ist rot. Gate,
  // weil eine Grenze ohne Gate beim naechsten Feature nur eine Bitte ist.
  { key: 'locLimit', script: 'loc-limit.mjs', expected: EXPECTED.locLimit, timeoutMs: 60000, estMs: 120, gate: true },
  // Umgebungsvererbung: Whitelist statt Blacklist. Gleiche Geschichte wie
  // `authReadDefault` — die Suite existierte, die Registry kannte sie nicht.
  // Seit 12.12.2026 haelt sie auch das leere HOME und die leere
  // Git-Globalkonfiguration des Terminalkindes.
  { key: 'safeEnv', script: 'safe-env.mjs', expected: EXPECTED.safeEnv, timeoutMs: 60000, estMs: 2400, gate: true },
  // Workspace-Registry: Env/Registry, Duplikate, Symlinks, Browse-Autorisierung.
  { key: 'workspaceRegistry', script: 'workspace-registry.mjs', expected: EXPECTED.workspaceRegistry, timeoutMs: 60000, estMs: 500 },
  // 1b. Atomare Patch-Engine: Plan, Apply, Rollback, Pfadgrenzen.
  { key: 'patches', script: 'patches.mjs', expected: EXPECTED.patches, timeoutMs: 120000, estMs: 92, gate: true },
  // Crash-/Parallelprobe: das Kind stirbt nach dem ersten Schreibvorgang per
  // SIGKILL; der Elternprozess prueft Journal, Rollback und Lock-Uebernahme.
  // SIGKILL gibt es auf Windows nicht: die Plattform ist der Beleg, kein Fehler.
  { key: 'patchCrash', script: 'patch-crash.mjs', expected: EXPECTED.patchCrash, timeoutMs: 60000, estMs: 120, requires: 'posix' },
  // Contract-Schema: fail-closed bei nicht unterstuetzten Keywords, echte
  // Pruefung fuer uniqueItems/multipleOf/minProperties, Fixture bleibt gruen.
  { key: 'contractSchema', script: 'contract-schema-strict.mjs', expected: EXPECTED.contractSchema, timeoutMs: 60000, estMs: 60 },
  // 1bb. Graph gegen den echten UI-Quelltext (DOM-Shim, kein Browser).
  { key: 'graph', script: 'graph.mjs', expected: EXPECTED.graph, timeoutMs: 120000, estMs: 95, gate: true },
  // Buehnen-Dialog: reine Ableitung, kein DOM und kein Timer. Gate, weil die
  // Dauerformel und die Farbzuordnung sonst nur in einem npm-Skript leben.
  { key: 'stageDialog', script: 'stage-dialog.mjs', expected: EXPECTED.stageDialog, timeoutMs: 60000, estMs: 80, gate: true },
  // Cast-Zuweisung: Rolle, Sitz, Eindeutigkeit, Legacy-Grenze. Gate, weil der
  // Sitzfehler zuletzt nur in einer Suite ausserhalb des Runners sichtbar war.
  //     10.12.2026 nachgemessen: 50 ms.
  { key: 'portraits', script: 'portraits.mjs', expected: EXPECTED.portraits, timeoutMs: 60000, estMs: 50, gate: true },
  // Projektion: Status-Snapshots zu Events, Stufenwechsel, Burst-Sortierung.
  { key: 'projection', script: 'projection.mjs', expected: EXPECTED.projection, timeoutMs: 60000, estMs: 300, gate: true },
  // Performance: Profilentscheidung, reduzierte Dauer, Mal-Guard.
  { key: 'performance', script: 'performance.mjs', expected: EXPECTED.performance, timeoutMs: 60000, estMs: 400, gate: true },
  // P2: SQLite-Trace, SSE-Replay, Client-Dedupe und Gap-Recovery.
  //     07.12.2026 nachgemessen: 11,1–12,1 s (Replay-Block, Herzschlag, Deckel-Signal).
  { key: 'events', script: 'events-pipeline.mjs', expected: EXPECTED.events, timeoutMs: 60000, estMs: 11700 },
  // GitHub-Konnektor: OAuth-URL und -Tausch ohne Netz, Klon und Worktrees
  // gegen ein lokales Bare-Repo, dazu die HTTP-Routen mit eigener DB.
  //     07.12.2026 nachgemessen: ~17,1 s (zwei Daemons: Routen + OAuth-Mock).
  { key: 'github', script: 'github-connector.mjs', expected: EXPECTED.github, timeoutMs: 180000, estMs: 17100 },
  // Eskalations-Schliesspfad: eigene Temp-DB, ein Daemon, kein Netz.
  { key: 'escalationClose', script: 'escalation-close.mjs', expected: EXPECTED.escalationClose, timeoutMs: 120000, estMs: 1500 },
  // Pool-Zeile im Modelle-Drawer: echter Chromium, eigene Temp-DB, eigener Daemon.
  { key: 'poolUi', script: 'pool-ui.mjs', expected: EXPECTED.poolUi, timeoutMs: 180000, estMs: 6000, requires: 'chromium' },
  // Intake: Lane-Klassifikation ohne Netz, Verzweigung mit Fakes, Direktantwort
  // gegen den lokalen Provider-Stub (kein Job, keine Tools, keine Mission).
  //     07.12.2026 nachgemessen: ~9,8 s (Daemon-Start plus Provider-Stub).
  { key: 'intake', script: 'intake.mjs', expected: EXPECTED.intake, timeoutMs: 120000, estMs: 9800 },
  // Battle-Pfad: der echte Worker-Pfad. Die Suite startet eine blockierte
  // Mission, laesst den team_meeting-Job durch runJob/pump laufen und prueft,
  // dass executeTeamMeetingJob das Battle persistiert. Gate, weil der Pfad
  // nicht nur in einem npm-Skript leben darf.
  // 120 s statt 60: auf diesem Host gemessen 48,7 s allein (11.12.2026). Ein
  // Deckel 11 s ueber der Messung ist eine Wette, kein Test; er kippt, sobald
  // ein zweiter Lauf CPU nimmt. Die Pruefungen sind unveraendert.
  { key: 'battlePath', script: 'battle-path.mjs', expected: EXPECTED.battlePath, timeoutMs: 120000, estMs: 0, gate: true },
  // Agnes-Politik: Non-Flash-IDs werden an Katalog, Pool und Pin abgelehnt;
  // der Test braucht keine echten Modelle und keinen Key.
  { key: 'agnesFlash', script: 'agnes-flash.mjs', expected: EXPECTED.agnesFlash, timeoutMs: 60000, estMs: 80, gate: true },
  // P4: persistente XP aus terminalen Ergebnissen, Belegketten und Mission-Stufen.
  // P4: persistente XP, Skill-Pool, Outjob-Anwendung, Telemetrie-Fixtures.
  //     07.12.2026 nachgemessen: 2962 ms, 27/27 stabil. Seit 08.12.2026
  //     separiert: der Live-HTTP-Block startet einen Daemon und verliert ihn
  //     auf einem langsamen Windows-Host unter Pool-Last (kein Testfehler).
  { key: 'progression', script: 'progression.mjs', expected: EXPECTED.progression, timeoutMs: 240000, estMs: 2962, separated: true },
  // Reasoning: keine Heuristik ohne Ledger, keine Stichprobe aus laufenden
  // Jobs, kein `reasoning_effort` an Modellen ohne Capability. Kein Netz.
  //     07.12.2026 nachgemessen: 14 Pruefungen, unter 400 ms.
  { key: 'reasoning', script: 'reasoning.mjs', expected: EXPECTED.reasoning, timeoutMs: 60000, estMs: 250 },
  // Ein 401 darf nicht als `keys_busy` enden: der Providertext ("Invalid token")
  // ist die einzige Auskunft, die ein toter Key hergibt. 429 bleibt Limitpfad.
  // 300 s statt 120 s: der Lauf braucht einzeln schon ~80 s (echte Retry-Backoffs),
  // im Pool mit zwei Jobs das Doppelte. `estMs` war mit 2600 ms Stale.
  { key: 'llmAuth', script: 'llm-auth-error.mjs', expected: EXPECTED.llmAuth, timeoutMs: 300000, estMs: 80000 },
  // Skill-Layer, deterministische Teile: Dateninvarianten (Domaenen, Animationen,
  // Rollen-Affinitaeten), Klassifikation/Katalogwahl, Schwierigkeit/XP/Slots,
  // Fusion-Vorfilter, Sanitizer und Outjob-Parser. Kein Daemon, kein LLM.
  //     07.12.2026 nachgemessen: 136 ms. Der Live-Outjob-Pfad bleibt draussen.
  { key: 'skills', script: 'skills.mjs', expected: EXPECTED.skills, timeoutMs: 60000, estMs: 136 },
  // Qualitaet ist ein abgestufter Wert aus Contract, Evidence, Nachweis,
  // Warnung und Contract-Fehler. Reine Formel plus echte Telemetrie-Zeile.
  { key: 'skillQuality', script: 'skill-quality.mjs', expected: EXPECTED.skillQuality, timeoutMs: 60000, estMs: 200, gate: true },
  // CVaR (Tail 0.10) und Wilson-Untergrenze: nur rechnen, nur lesen.
  { key: 'analyticsRisk', script: 'analytics-risk.mjs', expected: EXPECTED.analyticsRisk, timeoutMs: 60000, estMs: 200, gate: true },
  // Tail-Beweis: CVaR gegen Median, Wilson gegen rohe Quote, gemischter Tail.
  { key: 'analyticsTail', script: 'analytics-tail.mjs', expected: EXPECTED.analyticsTail, timeoutMs: 60000, estMs: 250, gate: true },
  // Drei Baselines auf demselben Datensatz; CVaR und Mittel duerfen dieselbe
  // Rangfolge ergeben, die Erfolgs-Baseline darf sie nicht heimlich drehen.
  { key: 'rankingQualityRisk', script: 'ranking-quality-risk.mjs', expected: EXPECTED.rankingQualityRisk, timeoutMs: 60000, estMs: 200, gate: true },
  // Kostenrisiko: gleiches Mittel, verschiedene Streuung, kippende Rangfolge.
  { key: 'rankingCostRisk', script: 'ranking-cost-risk.mjs', expected: EXPECTED.rankingCostRisk, timeoutMs: 60000, estMs: 200, gate: true },
  // CUSUM als reine Funktion, verdrahtet an ESCALATION.qualityDrop.
  { key: 'analyticsCusum', script: 'analytics-cusum.mjs', expected: EXPECTED.analyticsCusum, timeoutMs: 60000, estMs: 200, gate: true },
  // Atome: vollstaendig oder verworfen; Gamma bleibt aus der gewichteten Summe.
  { key: 'contextGammaGuard', script: 'context-gamma-guard.mjs', expected: EXPECTED.contextGammaGuard, timeoutMs: 60000, estMs: 200, gate: true },
  // Kalibrierwerkzeug fuer rho_max: misst, verweigert unter der Fallzahl,
  // schreibt keine Overrides.
  { key: 'gammaCalibration', script: 'gamma-calibration.mjs', expected: EXPECTED.gammaCalibration, timeoutMs: 60000, estMs: 300, gate: true },
  // Lauf-Wahrheit als reine Rechnung: ein Skip ist nicht gruen.
  { key: 'runSummary', script: 'run-summary.mjs', expected: EXPECTED.runSummary, timeoutMs: 60000, estMs: 60, gate: true },
  // RPM-Fenster gegen injizierte Zeit statt gegen die Uhr des Hosts.
  { key: 'rpmClock', script: 'rpm-clock.mjs', expected: EXPECTED.rpmClock, timeoutMs: 60000, estMs: 60, gate: true },
  // Der Waechter fuer feste Testports (`lib/daemon-identity.mjs`) muss selbst
  // beweisbar sein: ohne diese sechs Pruefungen ist "fremder Daemon erkannt"
  // eine Behauptung. Kein Daemon, kein Netz; zwei lokale HTTP-Server.
  { key: 'daemonIdentity', script: 'daemon-identity.mjs', expected: EXPECTED.daemonIdentity, timeoutMs: 60000, estMs: 80, gate: true },
  // Katalog-Drift: Rollendateien, HIERARCHY, Pruefrollen, Vertrag, Gilden-Sitze
  // und Rollenklassen muessen dieselbe Menge nennen. Kein Daemon, kein Netz.
  { key: 'catalogDrift', script: 'catalog-drift.mjs', expected: EXPECTED.catalogDrift, timeoutMs: 60000, estMs: 60, gate: true },
  { key: 'contractFields', script: 'contract-fields.mjs', expected: EXPECTED.contractFields, timeoutMs: 60000, estMs: 60, gate: true },
  { key: 'externalRoles', script: 'external-roles.mjs', expected: EXPECTED.externalRoles, timeoutMs: 180000, estMs: 4000, gate: true },
  // Kontextguete Gamma: Abschnitte, Position, Formatflags, Spalten, Ablage.
  { key: 'contextGamma', script: 'context-gamma.mjs', expected: EXPECTED.contextGamma, timeoutMs: 60000, estMs: 250, gate: true },
  // P7: Autonomie in drei Stufen. Default 1 = manuell; Stufe 2 startet den
  // vorhandenen `skill_outjob`, Stufe 3 erlaubt zusaetzlich Fusion. Kein neuer
  // Job-Kind, derselbe Sanitizer, Release bleibt manuell.
  { key: 'autonomy', script: 'autonomy.mjs', expected: EXPECTED.autonomy, timeoutMs: 60000, estMs: 1500, gate: true },
  // P8-B1: LoopContext + pure decideStep. Reine Tabelle, kein Daemon; der
  // Delegationstest (`npm run test:delegation`) faehrt den echten Wake-Pfad.
  { key: 'loopDecide', script: 'loop-decide.mjs', expected: EXPECTED.loopDecide, timeoutMs: 60000, estMs: 50, gate: true },
  // P0: Der Charakterisierungstest ist kein loser `node`-Aufruf mehr. Er pinnt
  // Zustandsautomat, CAS, Wake, Eskalation, Dispatch-Guards und Missionsstufen
  // auf einer echten Temp-DB; kein Netz, kein LLM.
  { key: 'loopChar', script: 'loop-characterization.mjs', expected: EXPECTED.loopChar, timeoutMs: 60000, estMs: 100, gate: true },
  // LLM-Kontextbudget: Prompt-Groesse in UTF-8-Bytes statt UTF-16-Laenge,
  // frische Messung vor jeder Routing-Entscheidung, Tool-Ergebnis waechst den
  // Prompt. Kein Netz, kein Provider.
  //     07.12.2026 nachgemessen: 171/219 ms, 23 Pruefungen stabil.
  { key: 'llmBudget', script: 'llm-budget.mjs', expected: EXPECTED.llmBudget, timeoutMs: 60000, estMs: 219 },
  // Werkzeug-Layer ohne Daemon und ohne Netz: Kappungsflags, echtes Glob-Muster,
  // Literal-Fallback, Groessen-Guard mit Alternative.
  { key: 'tools', script: 'tools.mjs', expected: EXPECTED.tools, timeoutMs: 60000, estMs: 260 },
  // Tool-Aufrufe: unparsebare Argumente fuehren zu keiner Ausfuehrung, grosse
  // Ergebnisse bleiben gueltiges JSON.
  { key: 'toolCalls', script: 'tool-calls.mjs', expected: EXPECTED.toolCalls, timeoutMs: 60000, estMs: 200 },
  // Voller Job durch pump()/runJob mit Provider-Stub: alle sieben Stufen als
  // stage.timing, Abruf ueber den SSE/Replay-Pfad, gruener Job-Status.
  { key: 'stageRuntime', script: 'stage-runtime.mjs', expected: EXPECTED.stageRuntime, timeoutMs: 120000, estMs: 2500, lock: 'tmp-root' },
  // MCP ueber echtes stdio-JSON-RPC, ohne Daemon und ohne Netzzugriff.
  { key: 'mcpSchemas', script: 'mcp-schemas.mjs', expected: EXPECTED.mcpSchemas, timeoutMs: 60000, estMs: 251 },
  // Fusion gegen echte Fixture-SQLite: Pool, Slots, Ablehnungen, Konsistenz.
  { key: 'skillsFusion', script: 'skills-fusion.mjs', expected: EXPECTED.skillsFusion, timeoutMs: 60000, estMs: 201 },
  // Gilde: Modell-/Provider-Identitaeten, XP-/Router-Team, CSV, Cap und Outjob.
  // 18 s Laufzeit: zu teuer fuer das 60-s-Gate, deshalb Tiefenabnahme.
  { key: 'guild', script: 'guild.mjs', expected: EXPECTED.guild, timeoutMs: 120000, estMs: 18000 },
  // Adaptive Gilde/Relation: Pin/Auto, Evidenz, Fokus, Rivalitaet, Kontext.
  // 0,5 s gemessen; gate:true, weil der Kern sonst in keinem Standardlauf haengt.
  { key: 'relation', script: 'relation-guild.mjs', expected: EXPECTED.relation, timeoutMs: 120000, estMs: 500, gate: true },
  // Spezialisierungs-Kataloge: Design/Engine/QA/Orchestrator/Atomizer/Compressor,
  // Rollenwahl und Persistenz der Telemetrie-Felder. Kein Daemon, kein LLM.
  { key: 'skillsSpecialization', script: 'skills-specialization.mjs', expected: EXPECTED.skillsSpecialization, timeoutMs: 60000, estMs: 150, gate: true },
  // Session-Lebenszyklus: Archiv/Purge/Chat, Freigaben, Publish-Block.
  { key: 'sessionLifecycle', script: 'session-lifecycle.mjs', expected: EXPECTED.sessionLifecycle, timeoutMs: 120000, estMs: 8200 },
  // 1c. Dieselbe Schnittstelle durch den echten Daemon.
  { key: 'patchesApi', script: 'patch-api.mjs', expected: EXPECTED.patchesApi, timeoutMs: 120000, estMs: 3540, lock: 'tmp-root' },
  // 2. Die reine Domaenenschicht vor allen Prozess-/Docker-Faellen.
  { key: 'domain', script: 'domain.mjs', expected: EXPECTED.domain, timeoutMs: 60000, estMs: 35, gate: true },
  // 2b. Ereignis -> Satz: jeder Typ aus dem Baum, Sprachform, echte Zeilen.
  { key: 'ereignisSprache', script: 'ereignis-sprache.mjs', expected: EXPECTED.ereignisSprache, timeoutMs: 60000, estMs: 40, gate: true },
  // 2. Release-Gate mit temporaerem Repo/Bare-Remote.
  // Braucht kein `gh`: die Branch-Bindung wird vor dem Werkzeug geprueft, die
  // PR-Pfade scheitern ohne `gh` mit `release_blocked` und genau das erwartet
  // die Suite. Kein Skip, kein Werkzeugzwang.
  { key: 'release', script: 'releases.mjs', expected: EXPECTED.release, timeoutMs: 120000, estMs: 3029 },
  // Ohne Remote lokal abschliessen statt blockieren; ohne Repo weiter blocken.
  //     Separiert: die Git-Kindprozesse sind unter Pool-Last auf Windows nicht
  //     verlaesslich startbar (0xC0000142), und das ist kein Testergebnis.
  { key: 'releaseLocal', script: 'release-local.mjs', expected: EXPECTED.releaseLocal, timeoutMs: 120000, estMs: 5000, separated: true },
  { key: 'releaseApi', script: 'release-api.mjs', expected: EXPECTED.releaseApi, timeoutMs: 60000, estMs: 4186, lock: 'port-7814', requires: 'chromium' },
  // 2b. Kopfleiste im echten Browser: Telefon- und Desktop-Breakpoint.
  //     Keine gemessene estMs: der Startwert 0 ist neutral, keine Behauptung.
  // 180 s statt 60 s: die Suite startet einen echten Daemon und Chromium; der
  // Daemonstart war unter Last der Engpass, nicht die Browserpruefung.
  { key: 'responsive', script: 'responsive-ui.mjs', expected: EXPECTED.responsive, timeoutMs: 180000, estMs: 12000, requires: 'chromium' },
  // 3. Der vollstaendige lokale E2E-Lauf gegen den echten lokalen Daemon.
  { key: 'e2e', script: 'e2e.mjs', expected: EXPECTED.e2e, timeoutMs: 120000, estMs: 23032, lock: 'tmp-root', summary: /(\d+)\/(\d+) Prüfungen grün/ },
  // 3a2. Echter Lauf gegen einen echten Provider (NVIDIA/Agnes). Braucht einen
  // Key und Netz, ist deshalb kein Gate-Teil, aber Teil des Tiefenlaufs: eine
  // Suite, die in keiner Zahl steht, wird nie rot. Ohne Key meldet sie
  // `NOT_RUN` mit Grund und der Lauf ist `incomplete`.
  { key: 'e2eLive', script: 'e2e-live.mjs', expected: EXPECTED.e2eLive, timeoutMs: 600000, estMs: 60000 },
  // 3b. Modell-Pool: Server/Domaene. Der frueher hier gepruefte DOM-Shim des
  // klassischen Drawers ist mit der Datei entfallen.
  { key: 'models', script: 'model-pool.mjs', expected: EXPECTED.models, timeoutMs: 120000, estMs: 8911 },
  // 3c. Gewichtsskalen, Prompt-Budget, Eskalation und Kennzahlen: rein.
  { key: 'weights', script: 'weights.mjs', expected: EXPECTED.weights, timeoutMs: 60000, estMs: 69, gate: true },
  // Decay-Entscheidung: Coverage-Eintrag, ADR-Datei, Report-Darstellung.
  { key: 'weightsDecay', script: 'weights-decay.mjs', expected: EXPECTED.weightsDecay, timeoutMs: 60000, gate: true },
  // 3d. S1: Eine Rangfolge.
  { key: 'fallback', script: 'routing-fallback.mjs', expected: EXPECTED.fallback, timeoutMs: 60000, estMs: 1435 },
  // 3e. S2: keylose Provider; A2: Cooldown beendet den Versuch nicht.
  { key: 'keyless', script: 'routing-keyless.mjs', expected: EXPECTED.keyless, timeoutMs: 60000, estMs: 1382 },
  { key: 'cooldown', script: 'routing-cooldown.mjs', expected: EXPECTED.cooldown, timeoutMs: 90000, estMs: 2939 },
  // Defekt ist keine Entwarnung: das Key-Gedaechtnis wird beim ersten Zugriff
  // gebaut und liest die Zeile danach nicht neu, deshalb laeuft jeder Fall in
  // einem eigenen Prozess. Gate, weil ein fail-open-Schloss eine Sperre ist,
  // die nur behauptet wird.
  { key: 'keystoreCorrupt', script: 'keystore-corrupt.mjs', expected: EXPECTED.keystoreCorrupt, timeoutMs: 60000, estMs: 3000, gate: true },
  // 3f. S4: Scores kommen aus dem Job-Ledger.
  { key: 'ledger', script: 'job-ledger.mjs', expected: EXPECTED.ledger, timeoutMs: 60000, estMs: 1748 },
  // 3g. Contract-Advance: die erste ungueltige Route verlaesst die Kette.
  { key: 'contractAdvance', script: 'contract-advance.mjs', expected: EXPECTED.contractAdvance, timeoutMs: 180000, estMs: 2403 },
  // 3g2. Gate: Evidenz ist auflösbar, Warnungen schlagen durch.
  { key: 'gate', script: 'contract-gate.mjs', expected: EXPECTED.gate, timeoutMs: 120000, estMs: 1331, gate: true },
  // Plan-Contract gegen Laufzeit: Stufen, Rollen und die fuenf Rollen-Templates.
  { key: 'contractPlan', script: 'contract-plan.mjs', expected: EXPECTED.contractPlan, timeoutMs: 60000, estMs: 400, gate: true },
  // 3h. Erschoepfte Route: kein Schluessel ist Exit 3.
  { key: 'exhausted', script: 'routing-exhausted.mjs', expected: EXPECTED.exhausted, timeoutMs: 180000, estMs: 2186 },
  // 3i. Verwaiste Stufe.
  { key: 'missionOrphan', script: 'mission-orphan-stage.mjs', expected: EXPECTED.missionOrphan, timeoutMs: 180000, estMs: 1559 },
  // 3j. Cancel landet im Ledger.
  { key: 'cancelLedger', script: 'cancel-ledger.mjs', expected: EXPECTED.cancelLedger, timeoutMs: 180000, estMs: 5931 },
  // 3k. Provenienz: der Trace nennt den echten Grund.
  { key: 'routeProvenance', script: 'route-provenance.mjs', expected: EXPECTED.routeProvenance, timeoutMs: 180000, estMs: 3902 },
  // 3l. Release-Snapshot ohne spawnSync: Health antwortet, Budget bricht ab.
  // Kein `requires: 'chromium'`: die Suite spricht HTTP mit einem echten
  // Daemon und einem git-Shim, sie startet nie einen Browser. Der Eintrag war
  // die falsche Registrierung hinter einem der vier Skips; ein Test, der ohne
  // Browser gruen laeuft, darf nicht wegen Chromium springen.
  { key: 'releaseLock', script: 'release-lock.mjs', expected: EXPECTED.releaseLock, timeoutMs: 240000, estMs: 10670 },
  // 3m. Auth-Pflicht: exponierte Bindung ohne Token startet nicht.
  { key: 'auth', script: 'auth-routes.mjs', expected: EXPECTED.auth, timeoutMs: 180000, estMs: 6031 },
  // 3m2. Leserecht als Standard. Die Suite stand seit dem Umbau im Baum, aber
  // in keiner Registry: sie lief weder im Gate noch im Tiefenlauf. Sie startet
  // einen eigenen Daemon auf freiem Port, braucht keinen Provider und keinen
  // Key und haelt damit die Umkehrung der zwoelf offenen GET-Routen fest.
  // 3n. Kennzahlen in /api/routing.
  { key: 'routingMetrics', script: 'routing-metrics.mjs', expected: EXPECTED.routingMetrics, timeoutMs: 180000, estMs: 8560 },
  // 3o. RPM-Fenster: die Wartezeit kommt aus dem gleitenden Fenster.
  // Kein `gate: true`: der Daemon-Lauf bleibt in der Tiefenabnahme.
  { key: 'rpmWindow', script: 'rpm-window.mjs', expected: EXPECTED.rpmWindow, timeoutMs: 240000, estMs: 8474 },
  // 3o2. Welle ueber der Grenze: mehrere Warteversuche im Gesamtbudget, der
  // Aufruf bleibt endlich. Ohne diesen Teil war der Limitpfad nur mit einem
  // Versuch belegt und eine Welle starb mit `keys_busy` (O9).
  { key: 'rpmWave', script: 'rpm-wave.mjs', expected: EXPECTED.rpmWave, timeoutMs: 120000, estMs: 4000, gate: true },
  // 3p. Missions-Marker.
  { key: 'missionMarkers', script: 'mission-markers.mjs', expected: EXPECTED.missionMarkers, timeoutMs: 180000, estMs: 2463 },
  // 3q. Job-Eingabe: die Tuer validiert.
  { key: 'jobInput', script: 'job-input.mjs', expected: EXPECTED.jobInput, timeoutMs: 180000, estMs: 2265 },
  // 3q2. Release-Freigabe ueber echtes HTTP.
  { key: 'releaseApprove', script: 'release-approve.mjs', expected: EXPECTED.releaseApprove, timeoutMs: 180000, estMs: 2672 },
  // 3r. Session-API: Budget, Gewichtung und HTTP-Grenzen.
  { key: 'sessionApi', script: 'session-api.mjs', expected: EXPECTED.sessionApi, timeoutMs: 180000, estMs: 15103 },
  // Capability-Registry: Expiry gegen die injizierte Uhr, Metadata-Update,
  // konservative Defaults, persistente Tabelle. Kein Netz, kein Key.
  //     07.12.2026 nachgemessen: ~142 ms.
  { key: 'capabilities', script: 'capabilities.mjs', expected: EXPECTED.capabilities, timeoutMs: 60000, estMs: 142 },
  // Delegationsregeln: Rolle gegen Rolle, Ablehnung ohne Session.
  //     07.12.2026 nachgemessen: ~809 ms.
  { key: 'hierarchy', script: 'hierarchy.mjs', expected: EXPECTED.hierarchy, timeoutMs: 60000, estMs: 809 },
  // Sessions ohne HTTP: Retired-Guard, Close, Rebudge. Die HTTP-Sicht ist
  // `sessionApi`; hier bleibt die Domaenenschicht.
  //     07.12.2026 nachgemessen: ~310 ms.
  { key: 'sessions', script: 'sessions.mjs', expected: EXPECTED.sessions, timeoutMs: 120000, estMs: 310 },
  // 3s. Idle-Kanal: Wecken, Replan, Resume.
  { key: 'idleChannel', script: 'idle-channel.mjs', expected: EXPECTED.idleChannel, timeoutMs: 120000, estMs: 4543 },
  // 3t. Missionsstufen: Evidenz, Rollen-Gate und Abbruch.
  // Der Kern der Mission: Release-Gate, Stufen, Marker. War unter Windows nie
  // startfaehig (`new URL(...).pathname`). Separiert, weil dieser Kern auf
  // einem FX-6300 allein ~52 s braucht und die Pool-Last ihn kippt.
  { key: 'mission', script: 'mission.mjs', expected: EXPECTED.mission, timeoutMs: 120000, estMs: 13300, separated: true },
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
  { key: 'delegation', script: 'delegation-loop.mjs', expected: EXPECTED.delegation, timeoutMs: 600000, estMs: 209000, separated: true },
  // 4. Control Plane: Vertrag, Outbox, Uebergaenge und Eingang.
  { key: 'jobContract', script: 'job-contract.mjs', expected: EXPECTED.jobContract, timeoutMs: 120000, estMs: 1600 },
  { key: 'outbox', script: 'outbox.mjs', expected: EXPECTED.outbox, timeoutMs: 120000, estMs: 1700 },
  { key: 'transitions', script: 'transitions.mjs', expected: EXPECTED.transitions, timeoutMs: 120000, estMs: 1500 },
  { key: 'inbox', script: 'inbox.mjs', expected: EXPECTED.inbox, timeoutMs: 180000, estMs: 3200, lock: 'tmp-root' },
  // 4b. Planstufen: persistiert, revisionierbar, nach Neustart lesbar.
  { key: 'plan', script: 'plan-lifecycle.mjs', expected: EXPECTED.plan, timeoutMs: 180000, estMs: 2900 },
  // 4c. Kontext-Lebenszyklus, Recovery und Pump-Guard.
  { key: 'contextLifecycle', script: 'context-lifecycle.mjs', expected: EXPECTED.contextLifecycle, timeoutMs: 180000, estMs: 3100 },
  { key: 'recovery', script: 'recovery.mjs', expected: EXPECTED.recovery, timeoutMs: 180000, estMs: 5200 },
  { key: 'pumpGuard', script: 'pump-guard.mjs', expected: EXPECTED.pumpGuard, timeoutMs: 120000, estMs: 1800 },
  // 4c2. Schreibfreigabe als Pflichtfeld und Kontext-Recovery: Nachweis ausserhalb des Gates.
  { key: 'editRequired', script: 'edit-required.mjs', expected: EXPECTED.editRequired, timeoutMs: 60000, estMs: 1400 },
  { key: 'contextRecovery', script: 'context-recovery.mjs', expected: EXPECTED.contextRecovery, timeoutMs: 60000, estMs: 100 },
  // 4d. Scheduler: Prioritaet, Abhaengigkeit, Workspace-Lock, Kapazitaet.
  { key: 'scheduler', script: 'scheduler.mjs', expected: EXPECTED.scheduler, timeoutMs: 120000, estMs: 1200 },
  // 4e. Schema-Freeze und UI-Fehlerpfad ohne Browser.
  { key: 'schema', script: 'schema-freeze.mjs', expected: EXPECTED.schema, timeoutMs: 120000, estMs: 800 },
  // 4f. Control Plane Ende-zu-Ende auf der echten DB: Klassifikation, Replan,
  //     parallele Zweige, Eskalation, Recovery, verifizierter Abschluss.
  { key: 'controlPlaneE2e', script: 'control-plane-e2e.mjs', expected: EXPECTED.controlPlaneE2e, timeoutMs: 120000, estMs: 1600 },
  // P3: Event-Choreografien, Prioritaeten, Coalescing und Reduced Motion.
  //     Heisst `ui-scheduler.mjs`: `scheduler.mjs` gehoert der Control Plane (B7).
  { key: 'uiScheduler', script: 'ui-scheduler.mjs', expected: EXPECTED.uiScheduler, timeoutMs: 120000, estMs: 0 },
  // 4g. Nachtrag 07.12.2026: Suiten, die vorher NUR ueber ein npm-Skript liefen
  //     und damit in keinem Gate und keinem Tiefenlauf auftauchten. Eine rote
  //     Suite, die niemand faehrt, ist schlimmer als eine rote im Runner.
  //     Alle hier sind Exit 0 mit gezaehlter PASS-Zahl; kein `gate: true`, die
  //     60-Sekunden-Gate-Summe bleibt unveraendert. `routing-live` bindet den
  //     festen Port 7804, deshalb die Sperre.
  // Idempotenter CSV-Export, Ton-Templates und Status-Dialog der neun Rollen.
  { key: 'identities', script: 'identities.mjs', expected: EXPECTED.identities, timeoutMs: 60000, estMs: 865 },
  // Legacy-Team und Kompression: eigene Temp-DB, kein Netz, kein LLM. Die zwei
  // schnellen Suiten sichern Identitaet, Jobbindung und die Verdichtungsbuchhaltung.
  { key: 'legacyTeam', script: 'legacy-team.mjs', expected: EXPECTED.legacyTeam, timeoutMs: 60000, estMs: 250, gate: true },
  { key: 'compression', script: 'context-compression.mjs', expected: EXPECTED.compression, timeoutMs: 60000, estMs: 250, gate: true },
  // L4-Buehne: Selektoren, Level-Popup und Briefe gegen den DOM-Shim.
  { key: 'l4Selectors', script: 'l4-selectors.mjs', expected: EXPECTED.l4Selectors, timeoutMs: 60000, estMs: 63 },
  // Kontextverlust als Ampel: reine Szene, kein DOM. Gate, weil die Farbe sonst
  // nur in der gebauten Oberflaeche lebt und niemand sie prueft.
  { key: 'smartRouterMetrics', script: 'smart-router-metrics.mjs', expected: EXPECTED.smartRouterMetrics, timeoutMs: 60000, estMs: 60, gate: true },
  // Die Loeschkette der Sessions wird messbar: zwei Ledger-Zeilen, Session
  // geloescht, Waisen gezaehlt. Eigene Temp-DB, kein Netz.
  { key: 'ledgerOrphans', script: 'ledger-orphans.mjs', expected: EXPECTED.ledgerOrphans, timeoutMs: 60000, estMs: 200, gate: true },
  // Der eingecheckte Build muss der Build des Quellstands sein. Ein Commit mit
  // altem `ui-dist` liefert sonst Code aus, den niemand getestet hat.
  { key: 'uiBundleFresh', script: 'ui-bundle-fresh.mjs', expected: EXPECTED.uiBundleFresh, timeoutMs: 120000, estMs: 1500, gate: true },
  { key: 'metricsSync', script: 'metrics-sync.mjs', expected: EXPECTED.metricsSync, timeoutMs: 120000, estMs: 3000, gate: true },
  // Der benutzte Browserstand steht im Baum (`factory/test/browser-pin.json`),
  // geschrieben von `npm run browser:pin`. Abweichung oder fehlendes Binary
  // sind benannte FAILs; Gate, weil sonst zwei Rechner zwei Messungen sind.
  { key: 'browserPin', script: 'browser-pin.mjs', expected: EXPECTED.browserPin, timeoutMs: 120000, estMs: 900, gate: true },
  // Stabile IDs: Klassik-Leitstand und L4 duerfen sich nicht doppeln.
  //     07.12.2026 nachgemessen: 98/108 ms (21 Pruefungen, DOM-Stub; seit dem
  //     Modularisierungs-Fix inklusive echtem createStore()-Boot).
  { key: 'uiModules', script: 'ui-modules.mjs', expected: EXPECTED.uiModules, timeoutMs: 60000, estMs: 120 },
  // Plan-Karten: Scope, Abnahme und Resume-Prompt vor dem Bericht.
  // Prompt-Plan: Byte-Gleichheit ohne Budget, P3 faellt zuerst, P0 nie. Seit
  // 2026-12-10 Gate-Teil; vorher lief die Suite nur im Tiefenlauf und trug
  // deshalb einen Baseline-Hash, der schon vor dem Merge nicht stimmte.
  { key: 'promptPlan', script: 'prompt-plan.mjs', expected: EXPECTED.promptPlan, timeoutMs: 60000, estMs: 51, gate: true },
  // S1: eine Rangfolge, Pins, Gewicht und Ausschlussgruende.
  { key: 'routingPolicy', script: 'routing-policy.mjs', expected: EXPECTED.routingPolicy, timeoutMs: 60000, estMs: 29 },
  // Fremdpruefung: eigener Pruefer (anderer Anbieter, anderes Modell), Nachweis
  // im Contract, Ein-Anbieter-Fall als Vermerk. Gate, weil die Regel sonst nur
  // in einem npm-Skript lebte. Kein Netz, eigener Temp-Baum.
  { key: 'reviewIndependence', script: 'review-independence.mjs', expected: EXPECTED.reviewIndependence, timeoutMs: 60000, gate: true },
  // Rechte-Preflight: Rechte sind ein Fakt des Auftrags, keine Verhandlung.
  // 43 PASS-Zeilen: 42 Pruefungen plus die Fusszeile der Suite in eigener
  // Temp-DB, kein Netz. Der Vorher/Nachher-Vergleich (`preflight-compare.mjs`)
  // bleibt ein Nachweis-Werkzeug und keine Suite, weil er Prompt und Ablauf
  // vergleicht und nichts am Lauf behauptet.
  { key: 'preflight', script: 'preflight.mjs', expected: EXPECTED.preflight, timeoutMs: 60000, gate: true },
  // Dieselben Rechte, aber als Grenze: der Guard entscheidet je Werkzeugklasse,
  // ein Widerruf greift im laufenden Lauf, Altbestand bleibt erlaubt und wird
  // als `rights_absent` markiert.
  { key: 'rightsGuard', script: 'rights-guard.mjs', expected: EXPECTED.rightsGuard, timeoutMs: 60000, estMs: 400 },
  // Matrix: derselbe Fall durch alle Schichten (Policy, DB, Router).
  { key: 'routingMatrix', script: 'routing-matrix.mjs', expected: EXPECTED.routingMatrix, timeoutMs: 60000, estMs: 47 },
  // Persistenz der Router-Entscheidung, inklusive Fallback-Spur.
  { key: 'routingDb', script: 'routing-db.mjs', expected: EXPECTED.routingDb, timeoutMs: 60000, estMs: 142 },
  // Live-Pfad gegen den Daemon mit Provider-Stub auf festem Port 7804.
  { key: 'routingLive', script: 'routing-live.mjs', expected: EXPECTED.routingLive, timeoutMs: 120000, estMs: 1604, lock: 'port-7804' },
  // Schreibfreigabe: fehlende Freigabe blockt, erteilte Freigabe schreibt.
  { key: 'editApproval', script: 'edit-approval.mjs', expected: EXPECTED.editApproval, timeoutMs: 60000, estMs: 528 },
  // Eine Zahl, eine Bedeutung: die Exit-Code-Zuordnung inklusive Crash-Recovery.
  { key: 'exitCodes', script: 'exit-codes.mjs', expected: EXPECTED.exitCodes, timeoutMs: 60000, estMs: 31 },
  { key: 'statusTable', script: 'status-table.mjs', expected: EXPECTED.statusTable, timeoutMs: 60000, estMs: 40 },
  // Forum-Chronik: je Ereignis hoechstens ein Post, ohne Ereignis keiner,
  // Reihenfolge, Figur, Paging und der eine Schreibpfad. Kein Netz, kein LLM.
  { key: 'forum', script: 'forum-posts.mjs', expected: EXPECTED.forum, timeoutMs: 60000, estMs: 300, gate: true },
  // Eine verwaiste Suite im Tiefenlauf: `authRead` war da, aber unsichtbar.
  // Kein `gate: true` — der 60-s-Pool bleibt unveraendert, und die Suite
  // startet einen eigenen Daemon (10,1 s gemessen, deshalb eigenes Timeout).
  // `safeEnv` steht als Gate-Suite oben und laeuft ohne Daemon und Netz
  // (0,6 s gemessen); hier nicht ein zweites Mal registriert.
  { key: 'authRead', script: 'auth-read-default.mjs', expected: EXPECTED.authRead, timeoutMs: 120000, estMs: 10102 },
  // 0.0.17: Der Wiederaufnahme-Lauf ist ein Startpfad, kein Skript. Gate, weil
  // ein Neustart ohne Fortsetzung genau der Fehler ist, den er behebt.
  { key: 'restartResume', script: 'restart-resume.mjs', expected: EXPECTED.restartResume, timeoutMs: 120000, estMs: 800, gate: true },
  // 0.0.17: Der letzte Lauf ist nur eine Faehigkeit, wenn Route und Kontext ihn
  // wirklich lesen; die Suite prueft beide Wege gegen dieselbe Quelle.
  { key: 'lastRun', script: 'last-run.mjs', expected: EXPECTED.lastRun, timeoutMs: 120000, estMs: 4000, gate: true },
]

// Die beiden Selbsttests: Runner-Semantik, keine Fachlogik.
export const SELF_SUITES = [
  { key: 'rotation-state', script: 'rotation-state.mjs', expected: SELF_EXPECTED['rotation-state'], timeoutMs: 300000, estMs: 11721, kind: 'self' },
  { key: 'run-all-self', script: 'run-all-self.mjs', expected: SELF_EXPECTED['run-all-self'], timeoutMs: 300000, estMs: 151, kind: 'self', gate: true },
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
  expected: 1,
  kind: 'rotation',
}

export const DOCKER_SUITE = { script: 'docker-user-e2e.mjs', timeoutMs: 600000, expected: 1, kind: 'docker' }
export const DOCKER_EMPTY_SUITE = {
  script: 'docker-empty-workspace-e2e.mjs',
  timeoutMs: 600000,
  expected: EXPECTED.empty,
  kind: 'docker-empty',
  passLine: /^PASS  docker_e2e\.docker-user-workspace-empty /m,
}

// Testzeit-Regel: `npm test` ist das Gate. Der Pool mit `gate: true` bleibt
// unter 60 Sekunden; die `separated`-Kerntests laufen direkt danach seriell
// und ohne 60-s-Budget, weil ihre Kosten von Daemon-/Git-Starts und vom Host
// abhaengen. Ein Riss im Pool ist weiter ein namentlicher FAIL
// (`GATE fail: testzeit`). Keiner der separierten Teile darf still ausfallen:
// ihre Ergebnisse zaehlen in dasselbe Gate und in dieselbe SUMMARY.
// Zeitbudget, gemessen statt geraten (2026-12-10, Integrationsstand
// `integ/phase-1`, dieselbe Maschine): drei Laeufe `npm test` ergaben 81 s,
// 74 s und 81 s Gate-Zeit bei 534/534 PASS; die Wandzeit lag bei 134/129/133 s.
// Die Grenze ist der doppelte schlechteste Gate-Wert (162 s), auf das naechste
// 30-s-Raster gehoben, mindestens 240 s. Faktor 2 statt 3: eine Verdopplung
// der Laufzeit soll auffallen, und Hardware-Schwankungen von 10-20 % passen
// weiter durch. Kein `--no-verify`: reisst diese Grenze, ist das ein Befund.
export const GATE_SUITE_LIMIT_MS = 60000
export const GATE_BUDGET_MS = 240000

// E2E ist kein Tiefen-Teil. Der Browserlauf gegen den echten Daemon schreibt
// seine eigene Zusammenfassung (`80/80 Pruefungen gruen`), belegt einen ganzen
// Arbeitsfluss und ist als kontrollierter Benchmark (`npm run test:e2e`) oder
// als manueller Test-Turn mit gelesenem Log aussagekraeftiger als eine Zeile in
// einem Sammellauf, die zwischen vierzig anderen untergeht. `--e2e` bzw.
// `FACTORY_TEST_E2E=1` holt ihn ausdruecklich in die Tiefenabnahme zurueck.
export const E2E_KEY = 'e2e'

// Eine Auswahl, drei Aussagen: das Gate nimmt nur `gate: true`; die
// separierten Kerntests traegt `verify.mjs` danach als eigenen seriellen
// Block nach; die Tiefenabnahme nimmt alles ausser E2E; E2E kommt nur auf
// ausdruecklichen Wunsch mit. Reine Funktion, damit die Probe sie ohne
// Prozessstart pruefen kann.
export function selectSuites({ deep = false, e2e = false } = {}) {
  if (!deep) return NATIVE_SUITES.filter((suite) => suite.gate)
  return NATIVE_SUITES.filter((suite) => suite.key !== E2E_KEY || e2e)
}

