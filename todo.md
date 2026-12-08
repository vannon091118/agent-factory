# Agent Factory — offene Arbeit

Stand: 2026-12-07. Dieses Dokument führt **offene** Arbeit und den aktuellen
Stand. Abgeschlossene Aufträge, Belege und die Chronologie stehen in
[`MILESTONES.md`](MILESTONES.md) — Archiv, keine Aufgabenliste.

- [x] **Eine Status→Aktion-Tabelle als Besitzer.** Neu:
  `factory/lib/llm/status.mjs` — Status → `{ code, action, park, retry, exit }`
  (`rotate`/`limit`/`fail`/`retry`) plus `CODE_EXITS` und `exitForCode`.
  `llm.mjs` liest die Aktion (keine `status === 401`-Literale, keine
  `>= 500`-Rechnung mehr), `job-exit.mjs` nur noch `exitForCode`.
  `factory/test/status-table.mjs` (20 Prüfungen) hält die Werte fest **und**
  schlägt fehl, wenn Statusliterale oder ein eigenes Exit-Mapping zurückkehren.
- [x] **Exit-Zahlen nur einmal:** `JOB_EXIT` leitet 3, 89, 90, 91, 93 und 94 aus
  `CODE_EXITS` ab, `lastHttpStatus` ist gelöscht (zweite Entscheidungsstelle),
  4xx gilt als Bereich (418 → 89, nicht 99). Prüfungen: `guard.job_exit_derives_numbers`,
  `guard.job_exit_has_no_http_literals` (status-table 20).
- [x] **Retry-Policy gehört jetzt der Tabelle.** `maxAttempts`, `backoffMs`,
  `waitOnce` stehen in `status.mjs` (`attemptBudget()` für „ein Umlauf je
  Schlüssel“); `llm.mjs` hat **einen** Zähler je Fehlercode statt
  `transportFailures`/`limitFailures`, und die Zahlen 3/250/150 stehen dort nicht
  mehr. Ein Netzfehler und ein kaputter Body parken den Schlüssel nicht mehr —
  vorher kostete ein Schluckauf zwei von drei Versuchen. Prüfungen:
  `status.retry_policy_in_table`, `status.attempt_budget_per_key` (status-table 22),
  `llmBudget.transport_retry_bounded` (requests=3).
- [x] **Nicht-HTTP endet nicht mehr als 4xx:** 302 → `unexpected`/Exit 99, 418 →
  `bad_request`/89 — im echten Aufrufpfad geprüft (`auth.302_is_unexpected`,
  `auth.418_is_bad_request`, llmAuth 18).
- [x] **Test-Harness statt Klon:** `factory/test/harness.mjs` mit
  `createRunner()` (Zähler, Format, Exit-Code); `exit-codes` und `status-table`
  nutzen es. Bilanzzeilen beginnen mit `OK`, damit `verify.mjs` sie nicht als
  Prüfung mitzählt (vorher zählte jede Suite eine Phantom-Prüfung).
- [x] **Registry-Sollwert nur noch an einer Stelle.** `REGISTRY_MIN` steht in
  `factory/test/suites.mjs`; `verify.mjs` liest ihn, statt eine zweite Zahl zu
  pflegen. Eine legitime Erwartungsänderung fasst eine Datei an.
- [x] **`keysBusy` ist kein toter Export mehr:** der 429-Pfad wirft ihn, wenn
  kein Schlüssel mehr frei wird — vorher endete ein Limit nach drei Umläufen
  als `provider_unavailable (rpm_limit)`.

## WIP: Strategie 1–6 (externer Entwurf, am Baum geprüft)

Der Entwurf („Agent Factory: Bestandsaufnahme und Umsetzungsstrategie 1 bis 6“,
Stand `7691541`) ist als Landkarte brauchbar, als Auftrag **nicht**: sechs neue
Schichten, davon fünf parallel zu vorhandenen Wahrheiten.

### Geprüft und bestätigt

- **Dedupe-Bug in `dispatch.mjs` ist echt und behoben.** Der lokale Schlüssel in
  `planEntries()` war `role + task + replacesJobId` — ohne `context`, während der
  persistente Schlüssel den Kontext hasht. Zwei Einträge desselben Batches mit
  gleichem Task-Text, aber verschiedenen Dateien fielen zusammen. Jetzt nutzt der
  lokale Schlüssel `dedupeKeyFor()`: eine Identität, zwei Verwendungen. Prüfung
  `dispatch.batch_context_is_identity` (jobContract 18).
- **`MAX_CHILDREN = 12`** existiert (`dispatch.mjs:13`, zwei Prüfstellen) — korrekt
  beschrieben; er ist Transaktionsschutz (`childCount + pending > 12`), kein
  Parallelitätsdeckel.
- **`weighting.mjs` hat Metriken ohne Consumer** (`errorPressure`,
  `contractRetries`, `consumer: null`) — korrekt; die übrigen Eskalationsmetriken
  haben `report-weights` als Consumer.
- **Missionsmodule** tragen die genannten Dateien (`mission/plan|advance|gate|stages`,
  `orchestrator/manager|scheduler|heartbeat|recovery`).

### Abgelehnt als eigener Batch (Parallelsystem-Risiko)

`WorkIntent`, `Rollenmanifest`, `JobTreeSnapshot`/`ResultBundle`, `Project
Lens`/Projektzustand, `Drift Engine`, Teamplaner: jede dieser Ebenen wäre eine
**zweite** Wahrheit neben `intake/classify`, `hierarchy`, `job-ledger`,
`session-notes`, `escalations`. Der Entwurf sagt selbst „nicht speichern, wenn eine
Quelle existiert“ — dann darf zuerst nur **verbunden** werden, nicht neu gespeichert.

### Reihenfolge, die folgt (wenn beauftragt)

1. 1A erledigt (Dedupe + Regression).
2. `JobTreeSnapshot` **als Lese-Funktion** über den vorhandenen Ledger — ohne neue
   Tabelle, mit identischen Regeln für Manager und Gate.
3. Rollen-Metadaten **ableiten** (eine Funktion über `hierarchy` +
   `routing-policy` + `stages`), nicht als Manifestdatei pflegen.
4. Erst danach Projektzustand (aus Sessions/Notes/Missionen) und Drift als
   optionale Auswertung — beides nur mit Beleg und Herkunft.

## Orchestrator-Lauf 2026-12-07

Stand: HEAD `cb4deaa` = `origin/main` (Branch `freebuff/f2ead217c88aa210fef5ad14`).
Geprüft wurde diese Datei gegen den Baum; die Messzahlen stehen in
[`metrics.json`](docs/audits/testkette/metrics.json) und nicht hier, weil
`docs-metrics --check` sie in aktuellen Markdown-Dateien verbietet.

- **Korrigiert:** „Es gibt keine CI" war falsch. `.github/workflows/skill-progression.yml`
  existiert, prüft aber nur `npm run test:progression` und nur auf
  `feat/living-studio-ui` sowie PRs gegen `main` mit Pfadfiltern — kein Gate-Lauf.
- **Korrigiert:** „Doku-Check ist nicht automatisiert" war falsch für
  `docs/ARCHITEKTUR.md` und die Messzahlen; README und dieses Todo prüft weiterhin
  kein Skript.
- **Korrigiert:** „313 erwartete" und „neun Suiten mit 158 PASS" sind überholt.
  `factory/test/suites.mjs` trägt bei `cb4deaa` 60 Schlüssel mit 1260 Erwartungen,
  davon 12 von 57 nativen Suiten im Gate (324 Erwartungen).
- **Als erledigt belegt:** Inbox-Eskalation, `spawnSync` unter dem Missions-Lock
  und das RPM-Fenster — jeweils unten `[x]` mit Datei:Zeile.
- **Aufgelöst (2026-12-07):** Der Messblock stammt jetzt aus einem Lauf dieses
  Baums; der alte Lauf kam aus einem 83-Modul-Baum und war damit nicht nur beim
  `mission`-Punkt falsch. Zahlen stehen ausschließlich im
  [Messblock](docs/audits/testkette/runner-messung.md).

## Orchestrator-Runde 2026-12-07: Tiefenlauf-Fehler

Stand: 07.12.2026, HEAD `cb4deaa`. Der Tiefenlauf wurde erstmals auf diesem Baum
gemessen (Zahlen nur im Messblock). Drei FAIL-Zeilen mit zwei Ursachen sind
Umgebungslücken: `release.branch_binding` (`gh` fehlt) sowie
`release.api.lauf` und `responsive.chromium` (Chromium ohne `libglib`). Der Rest
des dokumentierten Bestands ist behoben:
Bühnen-Bootstrap gegen das Test-Mini-DOM (`factory/ui/buehne.js`), rohe
Fehler-Toasts durch `showError` (`factory/ui/drawer.js`), Umlaute in sieben
UI-Modulen, Shim-Rekursion in `factory/test/release-lock.mjs` (10/10), L4-Standard
in `factory/test/release-api.mjs` und `factory/test/e2e.mjs` (e2e 80/80),
`roles`-Zweig in `factory/test/routing-metrics.mjs` (12/12), XP-Erwartung aus dem
Ledger in `factory/test/progression.mjs` (28/28) und die Sanitizer-Reihenfolge in
`factory/lib/skills.mjs` (Risikoprüfung vor dem Kürzen). Offen bleibt die Liste
unten: zwei XP-Wahrheiten, der Umlaut-Scanner, das lückenhafte Test-Mini-DOM und die vier
Dateien ohne Runner (jede mit belegtem Grund, siehe QUALITY)
lückenhafte Test-Mini-DOM. Neu geschlossen: die zuvor unsichtbare Suite
`exit-codes` ist auf die echte Crash-Recovery-Kette umgestellt (11 Prüfungen,
Exit 0) und im Tiefenlauf registriert.

### Skill-Layer: Abnahme statt „fertig aber unsichtbar" (2026-12-07)

- [x] **`factory/test/skills.mjs` existiert und ist registriert.** 38 Prüfungen
  (39 PASS-Zeilen inkl. Fußzeile), Exit 0. Registriert in
  `factory/test/suites.mjs` (`EXPECTED.skills: 39`, Tiefenlauf-Eintrag mit
  `estMs: 136`, **kein** `gate: true`). `estMs` ist eine Ordnungsschätzung
  für die Laufreihenfolge, **kein** Messwert; die gemessene Laufzeit steht
  nur im Messblock (`docs/audits/testkette/runner-messung.md`), und der
  Kettenlauf kann von einem nackten `node`-Lauf abweichen. Geprüft werden die deterministischen
  Teile von `factory/lib/skills.mjs`: Dateninvarianten (8 Domänen,
  Animations-Vokabular und -Farben, Rollen-Affinitäten), `classifyWorkDomain`
  (Keyword, Contract-Text, Stufen- und Rollen-Fallback), `selectSkillSpec`
  (Keyword-Treffer, Determinismus, unbekannte Domäne), `computeWorkDifficulty`,
  `skillNextXpForLevel`, `resolvePoolCapacity`, `findFusionCandidates`
  (leer / gleiche Domäne redundant / Secret-Paar), die Sanitizer
  (Override, Shell-Befehl, Kürzung) und `parseSkillOutjobResponse`
  (fenced, bare, leer, Array-Toleranz).
- [ ] **Nicht geprüft: der Live-Outjob-Pfad.** `collectAgentSkillOutjobContext`,
  `buildSkillOutjobMessages` und `applyOutjobSkillResult` mit echtem
  Modellaufruf brauchen einen Provider und bleiben eine Live-Abnahme
  (`npm run test:e2e` oder eigener Lauf). Der Parser und die Anwendung auf
  Fixture-Daten sind abgedeckt, die Kette mit echtem Call **nicht belegt**.
- [x] **LLM-Kontextbudget abgenommen (07.12.2026).** `factory/test/llm-budget.mjs`
  mit 17 Prüfungen plus Fußzeile (`EXPECTED.llmBudget: 18`, Tiefenlauf, kein Gate).
  Belegt: UTF-8-Bytes statt UTF-16-Länge, der gewachsene Prompt entscheidet neu,
  `contextFits` bekommt die Prompt- statt der Antwortgröße
  (`factory/lib/llm.mjs`, `promptBytesOf` mit `lastRequestBytes`). Zwei
  Mutationsbeweise: Rückfall der Routing-Zeile auf eine Konstante macht vier
  Zeilen rot, Telemetrie aus dem gewachsenen Array statt aus dem letzten Request
  macht eine Zeile rot. Route 0 wird jetzt geprüft, **wenn** eine Budgetangabe
  vorhanden ist; ohne `capability`/`contextWindow` bleibt der alte Ausschluss
  stehen (Test hält den Ist-Zustand, `[VERMUTUNG]` im Kommentar, ob das Absicht
  ist). Der echte Provider-Lauf mit wachsendem Tool-Ergebnis bleibt offen — der
  Transport ist gestubbt, bewiesen ist die Entscheidung, **nicht** der Live-Call.
- [x] **UI-Abnahme (07.12.2026).** `factory/ui/boot.js` mit Modifier-Guard
  (Ctrl/Meta/Alt) und `contenteditable`-Feldprüfung, `tabindex="-1"` plus
  `focus({preventScroll:true})` auf allen acht Sektionen, `aria-label` auf den
  bisher namenlosen Feldern, `for` an den beiden Release-Labels, Toast sagt den
  gleichen Text erneut an und cleart beim Textwechsel den Wiederansage-Timer
  (`factory/ui/core.js`). `EXPECTED.uiIds` 4 → 20, Footer zählt jetzt die echte
  Prüfzahl statt eines Literals. Vier Mutationsbeweise (Toast-Timer,
  `contenteditable`, `tabindex` an `#p-perf`, `for` am Ton-Label) machen je
  genau eine Zeile rot. Echte Fokusreihenfolge im Browser und
  Screenreader-Verhalten **nicht geprüft** (kein Chromium).
- [ ] **Offen: `router.mjs`-Negativ-Guard.** `contextFits({contextWindow:1000}, -1)`
  liefert `true`, der Capability-Zweig lehnt ab — dokumentiert, nicht gefixt.
- [x] **Transportbudget im Modellaufruf (07.12.2026).** `factory/lib/llm.mjs`
  verbrauchte für Netzfehler, 401/403/429 und Antworten ohne JSON je ein
  `step += 1` — ein Job mit kleinem `maxSteps` endete nach drei kaputten
  Transporten mit „Budget erschöpft" und einem `FINAL_PROMPT`, obwohl das Modell
  nie geantwortet hatte. Belegt im Klon mit dem alten Modul: drei Requests,
  `final=true`, Ergebnis statt Fehler. Jetzt zählt `transportFailures` getrennt,
  nach drei Versuchen bricht `chat()` mit `code: 'provider_unavailable'` ab, und
  der Abschluss-Prompt geht nur raus, wenn ein Werkzeugergebnis im Kontext liegt.
  **Benannte Verhaltensänderung:** statt eines leeren Ergebnisses mit
  `abgeschnitten` wirft der Aufruf einen Fehler mit `provider_unavailable`;
  `job-exit.mjs` mappt den Code noch nicht und landet damit auf 99 (ungeplant) —
  eine Zuordnung auf Exit 3 ist eine Produktentscheidung, nicht nachgezogen.
  Zusätzlich: der 5xx-Pfad rief `advance()` auch ohne nächste Route und schob
  `routeIndex` hinter das Listenende (stiller Abbruch nach einem Request).
  Vier neue Prüfungen im `llm-budget`-Test, `EXPECTED.llmBudget` 18 → 23
  (22 Prüfungen + Fußzeile).
  Test hält den Ist-Zustand in `llm-budget.mjs` fest statt ihn zu billigen.
- [ ] **Offen: `provider_unavailable` landet auf Exit 99.** `chat()` bricht seit
  dem 07.12.2026 bei reinen Transportfehlern mit `code: 'provider_unavailable'`
  ab; `factory/lib/job-exit.mjs` kennt den Code nicht (`grep -c provider` = 0)
  und fällt auf `default` → **99**, dieselbe Klasse wie ein unbehandelter
  Crash. Ein Provider-Ausfall sieht im Ledger damit wie ein Programmfehler aus,
  und `metrics.mjs`/`job-ledger.mjs` trennen das nicht. Eine Zuordnung auf
  Exit 3 wäre eine Produktentscheidung (Deutung eines bestehenden Codes) und
  ist **nicht** umgesetzt. Der Zustand ist hier dokumentiert, nicht repariert.
- [ ] **Offen: Routen-Reset nach `key_wait`.** Ein 500er setzt den Key in
  Cooldown, der Wartepfad setzt `state.routeIndex = 0` zurück — mit einem Key
  landet die Eskalationskette wieder auf der ersten Route (VANNON-Befund,
  Test mit zwei Dummy-Keys umgangen). Produktentscheidung, nicht gefixt.
- [ ] **Offen: `/` hängt am Build-Artefakt `factory/ui-dist/l4-app.js`**
  (531 KB, eingecheckt, minifiziert) — kein Test baut oder lädt es; der
  Boot-Fehlertext verweist auf „Vanilla unter `/`", der aber unter `/klassik`
  liegt (LILLITH II, belegt). Die React-/L4-Abdeckung ist **nicht belegt**.
- [x] **`rpm.first_job_kind` prüft jetzt etwas (07.12.2026).** Vorher
  `ok(..., true)`, jetzt das echte Feld aus dem API-Payload; Prüfzahl
  unverändert 12.
- [x] **Abdeckungsliste korrigiert (07.12.2026).** `syncSkillImpulses` und
  `buildSkillPoolView` sind **indirekt belegt**: beide laufen über
  `syncProgression` (`factory/lib/progression.mjs`) und werden dort mit echten
  SQLite-Daten geprüft.
- [x] **`fuseAgentSkills` jetzt belegt (07.12.2026), Lücke geschlossen.** Neue
  Suite `factory/test/skills-fusion.mjs` gegen eine echte Fixture-SQLite-DB
  (Temp-Verzeichnis über `FACTORY_DATA_DIR`/`FACTORY_DB`, Muster aus
  `factory/test/progression.mjs`): gültige Paar-Fusion (Pool 2 → 1, Level
  max+1, `fused_from` beide Namen, `freedSlots`), ein Skill → `bad_request`
  **mit** Meldung, unbekannter Agent → `not_found` ohne Zeile, fremde
  `skillIds` → `bad_request` ohne Pool-Änderung, zweiter Fusionsversuch →
  `bad_request` und weiterhin genau eine `fused`-Impulse-Zeile,
  Slot-Kompaktierung über eine Lücke (0/1/2 → 0/1), keine verwaisten
  `agent_skills`/`skill_impulses`. Drei Mutationsbeweise: `skills.length < 2`
  → 2 FAIL, `+1` der Level-Rechnung entfernt → 2 FAIL, `compactAgentSlots`
  deaktiviert → 1 FAIL (`slots=0,2`). `EXPECTED.skillsFusion: 20`
  (19 Prüfungen + Fußzeile).
  **Befund beim Testbau:** der Guard `ok(err.code)` allein war eine Attrappe —
  ein entfernter Guard fällt in den nächsten Throw mit demselben Code. Der Test
  prüft jetzt Code **und** Meldung.
- [ ] **Offen: `candidate.resultingLevel` wird nirgends gelesen.**
  `factory/lib/skills/fusion.mjs` berechnet es an vier Stellen,
  `JSON.stringify`-Konsum gibt es nicht; die Transaktion rechnet
  `prevMaxLevel + 1` selbst. Totes Feld, Duplikat der Level-Logik —
  Aufräumen ist eine Produktentscheidung, kein Testfix.
- [x] **Werkzeug-Layer `tools.mjs`: stille Kappung behoben (07.12.2026).**
  `read_file` lieferte 400 von 1915 Zeilen ohne Kennzeichnung, `list_dir`
  kappte bei 300, `search_code` bei 80 Treffern / 4000 Dateien — alles ohne
  Flag. Jetzt additiv: `totalLines` + `truncated` (`read_file`), `total` +
  `truncated` (`list_dir`), `filesScanned` + `truncated` + `literalFallback`
  (`search_code`); der 2-MB-Abbruch nennt `search_code` als Alternative.
  Test `factory/test/tools.mjs`: auf dem alten Modul **14/14 FAIL**, mit Fix
  grün, `EXPECTED.tools: 20` (19 Prüfungen + Fußzeile). Vier Mutationen (Flags,
  Glob, Literal-Fallback, Treffer-Kappung) → 3/4/2/1 FAIL. Tool-Namen und
  Pflichtfelder unverändert.
  **Nachgehärtet (Evil-Twin-Befund, 07.12.2026):** eine 0-Byte-Datei meldete
  `totalLines: 1` (`''.split('\n')` ist `['']`), ein `offset` hinter dem
  Dateiende lieferte still `lines: 0` — jetzt `totalLines: 0` bzw. additives
  `beyondEnd: true`. Der 2-MB-Abbruch ist mit einer echten 2,1-MB-Datei belegt
  und nennt `search_code` als Alternative. Die Test-Fußzeile zählt jetzt
  `checks` statt eines Literals. Fünf Rot-Beweise (A Glob zurück, B leere
  Datei, C `beyondEnd`, D Suffix-Zweig, E 2-MB-Text) mit Exit 1 und je
  benannter roter Zeile.
- [x] **Werkzeug-Layer `glob` war ein Suffix-Vergleich (07.12.2026).**
  `e.name.endsWith(args.glob)` — `glob:'*.mjs'` fand **null** Treffer und
  **null** gescannte Dateien, ein Modell schließt daraus „gibt es nicht".
  Jetzt `compileGlob` mit `*`, `**`, `?` — **nur gegen den relativen Pfad**
  geprüft, sonst wäre `*` faktisch gleich `**` (Evil-Twin-Befund: `*.mjs` traf
  auch `sub/gamma.mjs`). `*` bleibt im Pfadsegment, `**` kreuzt Verzeichnisse;
  Eingaben ohne Platzhalter bleiben Suffix-Vergleich, damit bestehende
  `.mjs`-Aufrufe abwärtskompatibel bleiben (3 Treffer vor und nach dem Fix).
  Mutation (Suffix zurück) → 4 FAIL; Mutation (Prüfung wieder gegen den
  Basisnamen) → 2 FAIL.
- [x] **`llm/tool-calls.mjs`: JSON-Slice und verschluckte Argumente behoben
  (07.12.2026).** Kaputtes Argument-JSON wurde zu `args = {}` und der Aufruf
  lief trotzdem; Ergebnisse über 30 kB gingen als `slice(0, 30000)` — also
  **abgeschnittenes, ungültiges JSON** — an das Modell. Jetzt:
  `{error:'tool_arguments_not_json', raw:≤200 Zeichen}` ohne
  `execTool`-Aufruf, Trace `tool.call` mit `ok:false`; große Ergebnisse als
  `{truncated:true, bytes, preview}` (Gesamtnachricht ≤ 30 kB).
  **Zwei benannte Verhaltensänderungen:** kaputte Argumente führen nicht mehr
  zur Ausführung, und Riesen-Ergebnisse sind kein JSON-Schnitt mehr.
  Test `factory/test/tool-calls.mjs`: alt **6 FAIL**, neu grün,
  `EXPECTED.toolCalls: 19` (18 Prüfungen + Fußzeile); Mutationen 5/3/2 FAIL.
  **Nachgehärtet (Evil-Twin-Befund, 07.12.2026):** die 30-kB-Grenze zählte
  **Zeichen** statt Bytes — 16.000 × `ä` sind 32.002 Bytes und gingen ungekappt
  an das Modell. Jetzt entscheidet `Buffer.byteLength` (Grenze 30.000 Bytes),
  der Preview wird UTF-8-sicher geschnitten (`utf8Slice`, kein `\ufffd`), und
  sieben neue Prüfungen decken Multibyte unter/über der Grenze, exakt 30.000
  Bytes, 30.001 Bytes und Nicht-String-Ergebnisse ab. Rot-Beweis: alte
  Zeichen-Entscheidung im Klon → 2 FAIL, `contentBytes=32008 limit=30000`.
- [x] **MCP-Vertrag `mcp.mjs` (07.12.2026).** `initialize` hardcodete
  `protocolVersion: '2024-11-05'` und ignorierte den Client, `serverInfo.version`
  stand auf `0.1.0` bei `package.json` 0.2.0, es gab kein `instructions`, und
  die `inputSchema` waren offen. Jetzt: Client-Version wird gespiegelt
  (Fallback `2024-11-05`), Version aus `package.json`, `instructions` mit
  Reihenfolge `factory_status → factory_session → factory_mission`, jedes der
  18 Schemas mit `additionalProperties:false` und explizitem `required`
  (Deklaration, **nicht** serverseitig durchgesetzt — unbekannte Felder werden
  weiter akzeptiert; Durchsetzung wäre eine Produktentscheidung).
  Test `factory/test/mcp-schemas.mjs` (stdio-JSON-RPC gegen den echten Prozess):
  alt **6 FAIL**, neu grün, `EXPECTED.mcpSchemas: 16`; Mutation
  (Version wieder hardcodiert) → 1 FAIL. Tool-Namen unverändert (18).
- [x] **`progression` im 60-Sekunden-Gate.** `factory/test/suites.mjs` führt die
  Suite jetzt mit `gate: true` und `estMs: 2962`; 27 Prüfungen grün,
  Gate bleibt Exit 0. Der `estMs`-Wert ist eine Ordnungsschätzung, kein
  Messwert — die gemessene Kettenzeit steht im Messblock, nicht hier.
  Begründung steht in `docs/ARCHITEKTUR.md` (Abschnitt 4):
  XP/Skill-Pool soll blocken, nicht nur im Tiefenlauf auffallen.
- [ ] **Neu offen: Secret-Paar-Fusion widerspricht sich.** Der kuratierte
  Paar-Pfad überspringt Secret+Secret (`factory/lib/skills.mjs:555`), der
  Pool-Konsolidierungs-Fallback paart sie danach trotzdem
  (`factory/lib/skills/fusion.mjs`, `targetKey: sp-combo-<domain>`,
  `isRedundant: false`; Pfad nach der Modularisierung, vorher
  `factory/lib/skills.mjs:572–587`). Die Prüfung
  `skills.fusion_secret_pair_fallback_only` hält diesen Ist-Zustand fest und
  wird bei einer Entscheidung („gar nicht" vs. „erlaubt") absichtlich rot —
  dann Test und Code zusammen ändern. Das ist eine Produktentscheidung, keine
  Testlücke.
- **Korrektur einer Behauptung:** `identities` war **nicht** unregistriert —
  der Eintrag steht in `factory/test/suites.mjs` (25 Erwartungen) und die
  Datei läuft als Tiefenlauf-Suite. Ein `grep` nach „identities" in
  `suites.mjs`, der 0 Treffer liefert, beschreibt einen anderen Stand, nicht
  diesen Baum.
- **Korrektur einer Behauptung:** der 429-Fallback-Fall läuft **nicht**
  unsichtbar mit. `factory/test/verify.mjs` startet im Tiefenlauf jeden der
  neun Rotationsfälle als eigenen Prozess (`FACTORY_TEST_CASE`), jeder Fall
  schreibt seine eigene Zeile (`PASS rotation.429-fallback-persisted — …` im
  Messlog). Einzeln ausgeführt ist `rotation-429.mjs` dagegen nur ein
  Fallmodul — daraus kam die falsche Aussage. Sichtbarkeit: erledigt ohne
  Code-Änderung.

### PR #60 geprüft — BLOCK, sechs Themen in einem Commit (07.12.2026)

Bericht: `docs/audits/pr/60-review.md` (Belege, Merge-Test, zwei Gate-Läufe).

- [x] **Befund belegt: der PR ist nicht mergebar.** `mergeable: false`,
  `mergeStateStatus: DIRTY`, `rebaseable: false`; Branchpunkt `7af6a4c`,
  `main` ist 13 Commits weiter. Acht Konfliktdateien im echten `merge-tree`.
- [x] **Befund belegt: gegen `main` löscht der PR 33 Pfade.** Elf Skill-Module,
  sechs Server-Routenmodule, zwei UI-Module, sechs Testdateien,
  `.github/workflows/gate.yml`, die CI-Blocker-Doku und fünf Charakter-Banner.
  `factory/lib/skills.mjs` 68 → 2.038 Zeilen, `server.mjs` zurück zum Monolithen.
- [x] **Befund belegt: 21 Tiefen-Suiten fallen aus der Registry**, Tiefenlauf
  75 → 54 Teile. Gate bleibt grün (nur 13 `gate: true`-Suiten plus Selbsttest,
  419/419), weil der
  Verlust den Tiefenlauf trifft. `main` ist 353/353 grün — beide grün, beide
  unterschiedlich viel geprüft.
- [x] **Befund belegt: sechs `llm.mjs`-Reparaturen werden zurückgenommen**
  (`promptBytesOf`, `MAX_TRANSPORT_FAILURES`/`provider_unavailable`,
  `lastRequestBytes`, Tool-Ergebnis-Prüfung vor `FINAL_PROMPT`, Route-0-Budget,
  429-Index-Guard). `llm-budget.mjs` wird im selben Commit gelöscht.
- [ ] **Offen (B4): Terminal-Freigabe hängt am 2-Token-Präfix.**
  `commandKey()` (`factory/lib/factory-tool.mjs:37-47`) + `findGrant` über
  `command_key`; Ausführung über `/bin/sh -lc`. Eine Dauerfreigabe für
  `npm test` deckt auch `npm test; curl … | sh` ab. Test fehlt.
- [ ] **Offen (B5): `safeEnv()` ist eine Blacklist.** `DATABASE_URL`,
  `FACTORY_*`, Proxy-Variablen erbt der Shellprozess.
- [ ] **Offen (B6): kein Gate auf dem Merge-Ergebnis.** Hätte #60 ohne
  Diff-Lesen gestoppt.
- [x] **Erledigt (B7): Registry-Wächter in `verify.mjs`.** `REGISTRY_FLOOR`
  = 13 Gate- / 76 Tiefen-Teile (gemessen 07.12.2026: 79 native Suiten, davon
  13 mit `gate: true`; 66 Tiefen-Suiten + 9 Rotationsfälle + 1) gegen
  `NATIVE_SUITES` plus Rotationsfälle. Eine
  Suite, die aus der Registry verschwindet, ist jetzt ein `FAIL` statt einer
  stillen Umfangsverkleinerung.
- [ ] **Zu retten (B3a): Push-Verifikation aus `release/git.mjs`.** `ls-remote`
  gegen `HEAD` nach dem Push — die stärkste Änderung im PR, eigener kleiner PR.

### Live-Abnahme 07.12.2026: echte Provider-Keys im Spiel

Zwei Secrets lagen in der Umgebung (`Agnes`, `Nvidia`). Ergebnis, gemessen:

- [x] **E2E-Suite `npm run test:e2e`: 80/80, Exit 0.** Sie fährt den Stub-Provider
  (`provider.agnes`, `mcp.tools_call`, `worker.parallel`, `db.crash_recovery` …);
  Keys braucht sie nicht. `EXPECTED.e2e = 80` stimmt.
- [ ] **Offen (U1): die zwei Browser-Teile bleiben hier rot.** `npx playwright
  install chromium` läuft durch (120 MiB), der Start scheitert aber an fehlenden
  Shared Libraries (`sudo: no new privileges` → keine root-Installation möglich).
  Betroffen: `responsive.chromium` und `release.api.lauf`. Die Probe in
  `verify.mjs` startet das Binary jetzt einmal (`--version`) statt nur
  `existsSync` zu fragen: nach dem Download ist der Tiefenlauf wieder
  `pass_with_environment_gaps` statt hart rot — und das ist der ehrliche Zustand.
- [x] **NVIDIA ohne Thinking-Capability:** echter
  `POST https://integrate.api.nvidia.com/v1/chat/completions` → **200**, Body
  **ohne** `reasoning_effort`. Das Feld bleibt aus, wie gebaut.
- [x] **NVIDIA mit `supportsThinking: true`:** → **200**, Body **mit**
  `reasoning_effort: "low"` (Rolle `assistant` → Heuristik low). Der Provider
  akzeptiert das Feld, kein 400.
- [x] **Kein toter Key: falscher Provider.** Gemessen am 08.12.2026 mit den
  Secrets aus den Projektsettings: `Nvidia` (`nvapi-…`) → NVIDIA **200**.
  `Agnes` (`sk-or-v1-…`) → gegen `agnes` **401 `Invalid token`**, aber gegen
  OpenRouter **200**: `GET https://openrouter.ai/api/v1/key` bestaetigt den Key,
  und `chat()` mit `OPENROUTER_API_KEY` liefert `nvidia/nemotron-3.5-lightning:free`
  mit Antwort "OK". Der Wert ist also gueltig — er gehoert zu OpenRouter, nicht
  zu `agnes`. Abhilfe ist eine Umbenennung des Secrets in `OPENROUTER_API_KEY`,
  keine Key-Erneuerung. Die alte Aussage "Key tot" war falsch.
- [x] **Alias-Reparatur (Ursache der alten "Key tot"-Lesart).** Der Router las
  nur die Namen aus `keyEnv` (`NVIDIA_API_KEY`, `AGNES_API_KEY`); Secrets heissen
  in den Projektsettings aber `Nvidia`/`Agnes`. Ergebnis: `no_key`, obwohl ein
  Key lag. `providerKeys` liest den Alias jetzt — **nur** aus `process.env`, nie
  aus `.env`/Overlay, damit ein Tippfehler in einer Datei nicht als Schluessel
  gilt. Prüfung: `keys.settings_alias_is_read`.
- [x] **Erledigt (R2): 401/403 enden als `key_rejected` mit Providertext.**
  `llm.mjs` merkt sich Ablehnungen je Key im laufenden Aufruf (`rejections`);
  sind alle Keys eines Providers abgelehnt, wird `key_rejected(status, body)`
  geworfen statt `keys_busy`. 429 bleibt Limitpfad und wechselt die Route mit
  `grund: rpm_limit`. Abgesichert durch `factory/test/llm-auth-error.mjs` (6):
  Key 2 liefert nach 401, Fremd-Provider bekommt seinen Request, 401/403 mit
  Text, 429 als `keys_busy`. Vorher hatte die Reparatur selbst einen Fehler
  (gemerkter 401 schlug später bei einem reinen Rate-Limit zu) — daher Zustand
  pro Aufruf statt prozessweit.
- [x] **Erledigt (R3): Schreibpfad belegt.** `chat()` schreibt
  `jobs.reasoning_effort` (Suite `reasoning`, `chat.persists_effort_on_job`) und
  sendet das Feld nur bei `supportsThinking` (`chat.sends_effort_with_capability`,
  `chat.omits_effort_without_capability`).
- [x] **Neu: `capability.reasoningEfforts`.** NVIDIA nennt für mehrere Modelle
  `none|low|high` (recherchiert in der NIM-Referenz); `medium` wäre dort ein
  abgelehnter Request. `chooseReasoningEffort` bildet auf den nächsten kleineren
  erlaubten Wert ab (Suite `reasoning`, 2 Prüfungen).
- [x] **Registry-Wächter erweitert:** `REGISTRY_FLOOR` prüft jetzt auch die
  Summe der `EXPECTED`-Werte, nicht nur die Anzahl der Suiten — `reasoning: 12 → 1`
  wäre vorher grün geblieben. Die Tiefen-Formel steht nur noch einmal
  (`deepParts`), SUMMARY und Wächter lesen dieselbe Zahl.
- [x] **Clamp bildet nur nach unten ab** (`clampEffort`): `low` wird nie auf
  `high` gezogen (Kosten), und passt keine erlaubte Stufe unter die gewählte,
  bleibt das Feld leer statt geraten. Dritte Prüfung in `reasoning` (13).
- [x] **Antwortbody wird einmal gelesen, 5xx bleibt ein Transportfehler.**
  Vorher verbrauchte der 5xx-Zweig den Body über `errorBody`, danach scheiterte
  `response.json()` und der Fehler hieß „kein JSON“. Jetzt: Body einmal lesen
  (`rawBody`), 5xx mit Folgeroute wechselt sofort, ohne Folgeroute zählt er als
  Transportfehler (drei Versuche, dann `provider_unavailable (http_5xx)`) und
  wird nie als Antwort weiterverarbeitet. Prüfungen
  `auth.5xx_with_alternative_switches`, `auth.5xx_never_fake_success`.
  (Ein zwischenzeitlicher Sofortabbruch nach einem 500 war ein Rückschritt
  gegen `MAX_TRANSPORT_FAILURES` und ist zurückgenommen.)
- [x] **Gemischte Ursachen verlieren die Auth-Aussage nicht mehr.** Key 1
  limitiert, Key 2 abgelehnt ⇒ `key_rejected (HTTP 401, provider/modell)` statt
  „Provider nicht erreichbar“. Prüfung `auth.mixed_limit_and_rejection_names_the_key`.
- [x] **Fehlerklassen dokumentiert:** `docs/ARCHITEKTUR.md` §6.5
  (`no_key`/`key_rejected`/`keys_busy`/`provider_unavailable`) und ein Absatz im
  README. Vorher stand `key_rejected` nur im Code und in dieser Datei.
- [x] **Reasoning-Filter heisst jetzt, was er tut:** `SCORED_STATES` =
  `complete`/`complete_with_errors` — nur Jobs, in denen wirklich eine
  Modellantwort zurückkam. `failed`/`blocked` sterben oft an Transport, Auth
  oder Freigabe; ein 401 auf `high` ist kein Beleg dafür, dass `high` nicht
  lohnt. Prüfung `stats.excludes_failed_jobs`. `recordReasoningChoice` schluckt
  Schreibfehler nicht mehr mit `catch {}`.
- [x] **Toter Provider endet nicht mehr als Limit.** Zwei Routen, beide dauerhaft
  500: nach der Transportgrenze kommt `provider_unavailable (http_500)` statt
  `keys_busy`. Ursache war der Wartepfad, der die Kette auf Route 0 zurückzog,
  sodass der Transportzähler nie auf drei kam. Prüfung
  `auth.dead_provider_is_not_a_limit`; `advance` läuft nur noch mit vorhandener
  Folgeroute. `auth.429_stays_limit_path` bleibt Limitfall.
- [x] **Doku-Sätze korrigiert:** 5xx ohne Folgeroute = Transportgrenze (nicht
  „sofort“), `key_rejected` = 401/403, während kein anderer Schlüssel frei ist
  (nicht „alle“). §6.5 und README stimmen mit dem gemessenen Verhalten überein.
- [x] **Registry-Sollwert nachgezogen** (Summe 1659, gemessen).
- [x] **Producer statt Behauptung.** `factory/providers/index.json` deklariert
  für `nvidia/nemotron-3.5-super-vl-120b-a12b` `supportsThinking: true` und
  `reasoningEfforts: [none, low, high]` (Quelle: NVIDIA-NIM-Referenz).
  `model-capabilities.mjs` normalisiert `reasoningEfforts` (Profil oder
  Provider-Metadaten, nie geraten) und reicht es als `capability` an den Aufruf.
  Prüfungen: `capability.declared_thinking_visible` (Capabilities 38),
  `capability.catalog_declares_thinking`, `chat.catalog_effort_is_within_allowed`
  (Reasoning 16).
- [x] **Live belegt, nicht nur gestubbt:** echter NVIDIA-Aufruf mit
  `nemotron-3.5-super-vl-120b-a12b` → Request enthielt
  `reasoning_effort: "high"`, Antwort HTTP 200. Damit feuert die Stufe im
  Produktivpfad, und `medium` (dort nicht erlaubt) kann nicht mehr rausgehen.
- [x] **5xx ist ein Versuch, kein Todesurteil.** `observe(..., park: false)` parkt
  den Schluessel nach 5xx nicht mehr; der Aufruf sendet mit 250 ms Backoff
  wirklich erneut, bis zu dreimal, dann `provider_unavailable`. Vorher: **ein**
  Request, `versuche: 3` (Warteschleifen), Job tot nach 289 ms. Prüfungen:
  `auth.5xx_transient_recovers` (503 → 200, requests=2),
  `auth.5xx_permanent_three_requests` (requests=3). llmAuth 15.
- [x] **`medium` geht nicht mehr unbelegt raus.** Deklariert ein Modell
  `supportsThinking` ohne Stufenliste, gilt `none|low|high` statt der geratenen
  Schnittmenge; Prüfung `clamp.unknown_list_stays_none_low_high` (Reasoning 18).
- [x] **4xx ist kein Limit mehr.** `400/404/422` werfen `bad_request` mit
  Providertext — kein Retry, kein Cooldown, keine Rotation. Vorher lief ein
  falscher Modellname als `keys_busy` ("alle Schluessel gesperrt", 1246 ms
  Wartezeit) und rotierte weiter. Prüfungen: `auth.400_is_bad_request`,
  `auth.404_is_bad_request` (llmAuth 12).
- [x] **Fehlerklassen in `factory/lib/llm/errors.mjs`** (`keyRejected`,
  `badRequest`, `providerDown`, `keysBusy`): eine Stelle fuer Code und Text,
  `llm.mjs` entscheidet nur noch, wann welche Klasse gilt. Modulzahl 117.
- [x] **Eine Regel, ein Besitzer:** `supportsThinking` wird nur noch in
  `reasoning.mjs` geprueft; `llm/request.mjs` sendet, was gesetzt ist.
- [x] **R1 geschlossen:** `reasoningMix()` und der Abschnitt in
  `report-weights.mjs` (§7) lesen die Verteilung; Prüfung `mix.counts_scored_jobs`
  (Reasoning 17).
- [x] **Registry-Sollwert jetzt exakt** (`!==` statt `<`) und auf dem gemessenen
  Stand (1680er Summe ohne Docker/Leer-Katalog). Eine Prüfung kann nicht mehr
  stillschweigend verschwinden.
- [x] **Befund (F1): `delegation-loop` ist im Tiefenlauf flaky, nicht durch diese
  Änderung.** Belegt: derselbe Lauf auf `HEAD` in einem eigenen Worktree zeigt
  dieselben `loop.restart_*`-Fehler (6 Stück) plus zwei `mission.*`-Fehler;
  einzeln ausgeführt ist die Suite grün. Ursache ist Parallelität/Zeitfenster im
  Tiefenlauf, nicht der Modellaufruf.
- [ ] **Offen (Q1): drei Testdateien mit demselben Bootstrap.** `reasoning.mjs`,
  `llm-auth-error.mjs` und `llm-budget.mjs` kopieren TMP/ENV/`ok()` jeweils
  selbst. Ein gemeinsames `factory/test/harness.mjs` wäre der richtige Ort —
  eigener Durchgang, weil er drei Suiten gleichzeitig anfasst.

### Reasoning aus PR #60 übernommen (07.12.2026)

Nicht der Branch, nur der Teil mit Substanz: kalkulierte Reasoning-Stufe statt
Fixwert. Kein Rebase, keine Konfliktlösung, kein Rückbau.

- [x] **`factory/lib/reasoning.mjs` (neu, 116. Modul).** Heuristik als
  Startwert, Ledger-Vergleich ab `MIN_SAMPLES = 3`, Overthinking-Regel
  high vs. low, 5-s-Cache.
- [x] **Verdrahtet.** `llm.mjs` wählt die Stufe pro Modellaufruf und schreibt
  sie an den Job; `llm/request.mjs` sendet `reasoning_effort` **nur** bei
  `capability.supportsThinking === true`; `jobs.reasoning_effort` in
  `schema.mjs` + `migrate.mjs`.
- [x] **Zwei bewusste Abweichungen vom PR-Original.**
  1. Stichprobe nur aus terminalen Jobs. Im Original zählte jeder Job mit
     gesetztem Feld, also auch der laufende — er hätte die Stufe, die er
     gerade benutzt, mit Qualität 0 belastet.
  2. Kein Cache-Reset in `recordReasoningChoice`; mit (1) kann der laufende
     Job die Stichprobe nicht verändern, ein Reset würde nur 400 Zeilen pro
     Modellschritt neu lesen.
- [x] **Suite `reasoning` (7 Prüfungen) + `npm run test:reasoning`**, ohne
  Netz, ohne Provider; Tiefenlauf 75 → 76 Teile.
- [x] **Nicht übernommen:** Gilde, Session-Archiv, `factory_tool` + Key-Pool,
  CSS/Fonts, Intake-Shape, Skill-Altstand, Registry-Rückbau. `factory_tool`
  bleibt eigener PR mit B4/B5.
- [ ] **Offen (R1): Stufe nicht im Report sichtbar.** `reasoning_effort` steht
  am Job, aber keine Kennzahl liest die Verteilung; ohne sie ist „high wird
  seltener“ nicht belegbar.

### Skill-Audit 07.12.2026: Echtheit, Wirkung, Fusion, Autonomie

Read-only Research, Bericht mit Pfad:Zeile-Belegen:
`docs/audits/skills/01-echtheit-und-wirkung.md`.

- [x] **Befund belegt: zwei getrennte Skill-Systeme mit einem Namen.**
  Statisch (`skill/*.md`, 15 Dateien, 37.014 B, Vollinjektion über
  `factory/lib/roles.mjs:74-92`) und gelernt (`agent_skills` in SQLite,
  Injekt als max. 3 Zeilen vor dem Modellcall, `factory/lib/skills/match.mjs`).
  Keine Verbindung zwischen beiden; wer im UI „Skills“ sieht, sieht das
  gelernte System.
- [x] **Befund belegt: das P2-Prompt-Budget ist gebaut und standardmäßig aus.**
  `factory/lib/weighting.mjs:211-263` ist verdrahtet
  (`factory/lib/orchestrator.mjs:523-537`) und getestet, aber ohne
  `FACTORY_PROMPT_BUDGET_TOKENS` bleibt `budgetTokens = 0` → `budget = Infinity`.
  Der Produktivpfad injiziert weiterhin alles vollständig.
- [ ] **Offen (A1): Wirkungsnachweis fehlt und ist im Ist-Aufbau nicht führbar.**
  `impact_weight` vergleicht gegen den eigenen Running-Median
  (`factory/lib/skill-telemetry.mjs:167-170`) — keine Kontrollgruppe, selektive
  Stichprobe (nur aktivierte Skills, `:190-236`), und keine Kennzahl liest die
  Telemetrie (`factory/lib/metrics.mjs` exportiert 5 Funktionen, keine zu
  Skills). Auftrag: `factory/lib/skill-impact.mjs` + Reportblock.
- [ ] **Offen (A2): Injekt stirbt zuerst.** Der Skill-Text hängt hinten am
  Nutzerprompt (`orchestrator.mjs:587-588`), `fitPromptText` kürzt hinten
  (`orchestrator/prompt.mjs:78-88`). Bei Kontextdruck fällt der Skill vor dem
  Auftrag. Test in `llm-budget.mjs` fehlt.
- [ ] **Offen (A4): `power_value` steuert nichts.** Berechnet in Fusion und
  Impuls, angezeigt in `factory/ui/progression.js:337`, im Matching nur letzter
  `ORDER BY`-Tiebreaker (`skills/match.mjs:16`). Die Fusionsformel bläht genau
  diese Zahl auf; die Direktive ist eine Konkatenation
  (`skills/fusion.mjs:247-250`). Produktentscheidung: entfernen/labeln oder ans
  Matching binden.
- [ ] **Offen (A6): ein Veto stoppt nichts.** `red-team`/`crosscheck` müssen
  `verdict`/`findings` liefern, `factory/lib/mission/gate.mjs` enthält keinen
  Treffer für beides. Fundamentale inhaltliche Fehler werden von der Kette
  nicht erkannt, nur Formfehler (Contract → Exit 95).

### Modularisierung 07.12.2026: drei Barrel-Schnitte

- [x] **`factory/lib/skills.mjs`** 1915 → 68-Zeilen-Barrel plus elf Domänenmodule
  unter `factory/lib/skills/` (Katalog, Sanitizer, Klassifikation, Fusion,
  Impulse/XP, Konsolidierung, Aktivierungen, Outjob-Kontext, Outjob-Anwendung,
  Match, interne Helfer). Exportliste vor/nach dem Schnitt verglichen: identisch
  (33 Namen, Diff leer). `skills`, `progression`, `llm-budget` und `auth-routes`
  bleiben Exit 0 mit unveränderter Prüfzahl.
- [x] **`factory/server.mjs`** 1054 → 152-Zeilen-Bootstrap plus
  `server/{shared,static}.mjs` und `server/routes/{system,agents,flow,github}.mjs`.
  Verhalten über 41 Pfade vor/nach verglichen (Statik, 26 API-GETs, Fehlerfälle,
  `HEAD`-Varianten) — Diff leer; `auth-routes` 18, `rpm-window` 12,
  `progression` 27 unverändert.
- [x] **`factory/ui/store.js`** 1265 → 1135 plus `ui/store-mode.js` und
  `ui/store-selectors-map.js`. **Flache Dateinamen sind Pflicht:** die
  Asset-Route in `factory/server/static.mjs:53` akzeptiert nur
  `^([a-z0-9-]+)\.(js|css|…)$`, ein UI-Unterordner wäre ein 404. Deshalb keine
  Unterverzeichnisse unter `factory/ui/`.
- [x] **Doku-Zahlen gezogen:** Modulzahl, UI-Module, Zyklus-Knoten,
  Einstiegstabelle und Prosa-Größen stimmen wieder mit dem Baum; der Schnitt ist
  in `docs/ARCHITEKTUR.md` als eigener Abschnitt erklärt (Barrel-Muster, drei
  Pakete, flache UI-Grenze).
- [x] **Tiefenlauf nach dem Schnitt grün:** `npm run test:deep` Exit 0, nur die
  drei Umgebungszeilen (`gh`, Chromium/Playwright zweimal) rot; Messblock aus
  diesem Lauf neu erzeugt.
- [x] **`docs.anchors` nachgezogen.** Die 13 Zeilenverweise lagen in der
  ANKER-Tabelle des Tests (`factory/test/docs-architektur.mjs`), nicht in der
  Doku. Sie zeigen jetzt auf `server.mjs:47`, `static.mjs:53`,
  `routes/system.mjs:24/35/40/45/58/63/78/91`, `routes/agents.mjs:19/24/181`,
  `routes/flow.mjs:275`, `routes/github.mjs:31` — jeder Marker vor dem Eintrag
  per `grep -n` am neuen Ort bestätigt. `test:docs` grün, 57 Anker, 47 lösen im
  Text auf.
- [x] **UI-Schnitt-Bug gefunden und behoben: `createStore()` war unbenutzbar.**
  `store.js` re-exportierte `resolveUiMode`/`visibleEvent` und benutzte beide im
  Closure-Körper — der Re-Export bindet keinen lokalen Namen, die Standardseite
  `/` starb beim Boot mit `ReferenceError`. Keine der vier UI-Suiten rief
  `createStore()` auf, deshalb blieben sie grün. Fix: lokale Importbindung
  zustätzlich zum Re-Export. Neue Prüfung
  `ui_ids.store_boots_and_exposes_selectors` ruft `createStore()` wirklich auf
  (`uiMode`, 15 Selectoren). Mutationsprobe: Bindung entfernt → genau 1 FAIL,
  Restore grün. `EXPECTED.uiIds` 20 → 21.
- [ ] **Offene Produktentscheidung: `factory/ui/canvas-edges.js` hat null
  Importeure** (1078 Zeilen, kein Treffer in `factory/**`, kein Testbezug).
  Löschen oder bewusst verdrahten — nicht umbauen. Unverändert im Baum.
- [ ] **Weiter groß: die `createStore`-Closure in `store.js`.** Zustand lebt als
  lokale Bindung; ein weiterer Schnitt bräuchte einen expliziten
  Zustandscontainer und wäre eine Verhaltensänderung, keine Modularisierung.
- [ ] **Weiter ungetestet: `factory/ui-dist/l4-app.js`** (531 kB Build-Artefakt,
  Standardseite `/`) — kein Test baut oder lädt es; Doku behauptet dazu nichts.

## Mission 07.12.2026: Identitäten, Bühne und B-Integration

Stand: 07.12.2026. Der Schnitt verbindet den Contract mit der Bühne: jede
abgeschlossene Rolle schreibt eine Identitätszeile, der Leitstand zeigt sie.

| # | Aufgabe | Ort | Akzeptanz | Status |
|---|---|---|---|---|
| 1 | Identitäts-Wahrheit | `factory/lib/identities.mjs`, `factory/identities.csv`, SQLite | Neun Rollen, Ton-Templates, Status-Dialog, Idle-Satz, CSV-Export; `test:identities` 25/25 | geprüft |
| 2 | Contract-Feld und Hook | `factory/lib/domain/contract.mjs`, `factory/lib/orchestrator.mjs` | Optionales `stageText` (≤ 280) normalisiert; `recordTurnIdentity` nach `saveAgentStatus` bei `complete`/`complete_with_errors` | geprüft |
| 3 | Pool und Outjob | `factory/lib/identities.mjs` | Cap 100 pro Rolle, deterministische Kompression, ein LLM-Outjob; Redundanz runter, Variation rauf | geprüft |
| 4 | Vanilla-Bühne | `factory/ui/buehne.js`, `app.js`, `theme.css` | Stage-Karte an `#p-net`, Level-Popups aus `progression.roles`, Briefe aus Board-Kommentaren und `job.delegated` | implementiert |
| 5 | React-L4 | `factory/web/*.jsx`, `factory/ui/l4.html`, `factory/ui-dist/l4-app.js` | `BuehnenText`, `LevelPopup`, `Letters`; Build grün, L4 ist unter `/` Standard, `/klassik` bleibt erreichbar | implementiert |
| 6 | B kanonisch | `factory/contracts/stage-*`, `docs/ARCHITEKTUR.md` in B | Contracts mit Bühnen-Abschnitt; A's Architektur als kanonische Funktionsbeschreibung kopiert | geprüft |
| 7 | Doku im Baum | `docs/ARCHITEKTUR.md`, `README.md`, `factory/ui/DESIGN.md` | `docs-architektur` grün: 104 Module, 43 UI-Module, alle Anker | geprüft |
| 8 | Neues Design als Standard | `factory/server.mjs`, `factory/ui/l4.html`, `factory/ui-dist/l4-app.js` | `/` liefert L4; `/klassik` und `/index.html` bleiben als alter Leitstand erreichbar; im Browser geprüft (L4-Titel, Klassik lädt) | geprüft |
| 9 | Fehlende Funktionen | `factory/web/GithubPanel.jsx`, `TeamGrowth.jsx`, `factory/ui/l4-performance.js` | GitHub-Drawer mountet den bestehenden Konnektor (OAuth-Status korrekt), Team-Wachstum zeigt 9 Rollen, Puls zeigt FPS/Heap/Profil | geprüft |
| 10 | Mobile Ansichten | `factory/ui/theme-l4.css` | Unter 900/560 px: kein Body-Overflow, GitHub in der Sidebar, Bühnen-Karte und Teamliste lesbar; bei 390 px im Browser geprüft | geprüft |

## Mission 07.12.2026: Blocker, Contracts, Projektion, Performance

Stand: 07.12.2026. Jede Zeile ist eine Aufgabe aus dem Auftrag, mit dem
Nachweis, an dem sie gemessen wird. Status wird beim Abschluss gesetzt:
`offen` → `in Arbeit` → `implementiert` → `geprüft`. „Geprüft“ heißt: ein
Befehl lief grün, nicht „sieht gut aus“.

| # | Aufgabe | Ort | Akzeptanz | Status |
|---|---|---|---|---|
| 1 | Push ohne Remote sauber überspringen | Release-Service, Stage 7 | Ohne Remote kein Fehlschlag der Mission; lokal committet, Push als übersprungen vermerkt | geprüft |
| 2 | Stage-Contracts angleichen | `factory/contracts/output.json`, `factory/lib/mission/stages.mjs` | Plan-Contract und Laufzeit nennen dieselben Stufen/Rollen; Test hält die Liste | geprüft |
| 3 | JSON-Templates für 5 Rollen | `factory/contracts/output.json`, `factory/lib/domain/contract.mjs` | Jede der 5 `requiredByRole`-Rollen hat ein maschinenlesbares Template mit Scope und Abnahme | geprüft |
| 4 | Decay/R7 entscheiden | `factory/lib/weighting.mjs` | Entweder implementiert (mit Test) oder als verbindliche Gap-Notiz dokumentiert — keine halbe Notiz | geprüft |
| 5 | Factory-Schreibpfade prüfen | `factory/lib/paths.mjs`, `factory/lib/tools.mjs` | Schreibpfade sind eine Quelle; blockierte Pfade liefern einen klaren Grund, keinen stillen Fehlschlag | geprüft |
| 6 | GitHub-OAuth im Leitstand | `factory/ui/github.js`, `factory/lib/github/*` | Verbinden, Repo, Worktree über die echten Routen; Token nie im Body; offene echte Rechte ehrlich benannt | geprüft |
| 7 | Projektion kalibrieren | `factory/ui/projection.js` | Vorhersage gegen reale Event-Sequenz geprüft; Abweichung benannt und behoben | geprüft |
| 8 | Performance-Profile unter Last | `factory/ui/performance.js` | AUTO/FULL/SPAR/NOT, Degradation, `reducedDurationMs`, `syncChildren()` bei Burst geprüft und nachjustiert | geprüft |

## UI-Polish 07.12.2026: Leitstand gegen main

Stand: 07.12.2026. Geprüft wurde die Verkabelung der Oberfläche auf
`feat/living-studio-ui` gegen `origin/main` (0 Rückstand). Die Sichtprüfung
lief in einem eigenen Daemon auf Port 7817, damit der laufende Leitstand auf
7717 unangetastet bleibt.

| # | Befund | Ort | Nachweis |
|---|---|---|---|
| 1 | `hidden` war wirkungslos: `.panel { display:flex }` schlug das Attribut, die Werkbank hing als 3-px-Streifen im Raster | `factory/ui/theme.css` | sichtgeprüft (7817) |
| 2 | Werkbank (Taste 6) rief `get()` auf, das nur eine Methode des Rückgabeobjekts ist — stiller `ReferenceError`, das Panel blieb leer | `factory/ui/performance.js` | Test `workbench_paints_rows` + `workbench_stop_halts_ticks` |
| 3 | Team-Detail blieb beim Aufklappen leer, weil `paintTeam` nur bei geänderter Signatur schreibt; beim Wiederöffnen stand der alte Stand | `factory/ui/app.js` | sichtgeprüft (Aufklappen, Schließen, erneut Öffnen) |
| 4 | Freigaben ohne offene Freigabe: korrekt (Toast statt leerem Fenster) | `factory/ui/release.js` | sichtgeprüft (Toast) |
| 5 | Lane-Badge, Job-Akte und GitHub-Drawer: verkabelt | `factory/ui/app.js`, `drawer.js`, `github.js` | sichtgeprüft (Badge, Drawer, Status) |
| 6 | Werkbank bei 375 px: Breite aus `100vw` ließ das Overlay schief stehen (4 px links, 24 px rechts) | `factory/ui/theme.css` | sichtgeprüft (375 px: 14 px beidseitig, kein Overflow) |
| 7 | FPS-Zeile blinkte: jeder Sekundentick setzte sie auf „—“ zurück; die Probe crashte, wenn `requestAnimationFrame` während der Messung verschwand | `factory/ui/performance.js` | Tests `workbench_fps_shows_value`, `workbench_fps_stays_visible` |

Nachweis heißt: ein Befehl lief grün. Sichtgeprüft heißt: im eigenen Daemon
auf Port 7817 gesehen, nicht durch einen Befehl abgesichert.

## Nachweise

- `npm test` (Gate, inkl. `docs-architektur`)
- `npm run test:intake` (39)
- `npm run test:github` (30)
- Neue/erweiterte Suiten je Aufgabe; Namen stehen im Abschlussbericht.

## Grenzen, die vorher feststehen

- Echte GitHub-Rechte (privates Repo, OAuth-App) sind ohne Token nicht
  automatisierbar; der Test belegt den Flow gegen Stub/`file://`, die echte
  Rechteprüfung bleibt ein manueller Schritt und wird so benannt.
- Performance auf „schwächerer Hardware“ ist ohne Messgerät eine Behauptung;
  gemessen wird die Entscheidung der Profile (welche Effekte laufen), nicht
  eine FPS-Zahl.

## Aktueller Stand (2026-12-07)
`npm test` ist ein **60-Sekunden-Gate**: nur Suiten mit `gate: true` aus
`factory/test/suites.mjs` (Domain, Gewichte, Patch-Engine, Graph, Contract-Gate,
`run-all`-Selbsttest). Der Rest ist die manuelle Tiefenabnahme
`npm run test:deep`; nur Tiefenabnahme, Containerabnahme und Gewichts-Benchmark
dürfen länger als 60 s laufen. Die Gate-Probe prüft zusätzlich, dass ein
Budgetriss nie als Umgebungslücke durchgeht.

**E2E ist aus dem Tiefenlauf raus.** Er läuft als kontrollierter Benchmark
(`npm run test:e2e`) oder als manueller Test-Turn, dessen Log gelesen wird;
`npm run test:deep:e2e` (bzw. `--e2e`) nimmt ihn ausdrücklich mit. Die
Auswahl steht als reine Funktion in `suites.mjs` und wird von der Gate-Probe
geprüft, damit sie nicht still kippt.

Die Testkette ist zerlegt und parallelisiert: `factory/test/suites.mjs` trägt
Erwartungen, Fälle, Timeouts und Sperren; `factory/test/verify.mjs` fährt sie
mit begrenztem Worker-Pool; `factory/test/runner-gate.mjs` besitzt die
Grün/Rot-Entscheidung. Gemessen: 214 s → aktueller Stand im
[Messblock](docs/audits/testkette/runner-messung.md) (maschinenlesbar:
[`metrics.json`](docs/audits/testkette/metrics.json)). Der volle native Lauf (`npm run test:deep`) ist am
07.12.2026 neu gemessen; der `mission`-Blocker am Release-Gate ohne Git-Remote ist
behoben (lokal committen, Push `skipped`, Mission `complete`).
Ein Lauf mit echtem GitHub-Remote bleibt unbelegt. `release`/`release-api`/`responsive` sind Umgebungslücken (`gh`/Chromium
fehlen; Chromium scheitert hier an `libglib-2.0.so.0`).
`npm run test:docs` prüft den Messblock und die Drift-Regel.

Doku nachgezogen: Die ARCHITEKTUR-Landkarte führt Transitions, Inbox,
Eskalationen und Event-Outbox als Wahrheiten (Schicht-Zeile: Intake als
Lane-Front, Inbox/Eskalationen zur Domäne, Events zur Persistenz); die README nennt die
Intake-Lanes und die neuen Suiten. Belegt am 07.12.2026: `transitions` 15/15,
`inbox` 14/14, `events-pipeline`, `intake` und `github-connector` grün.

**Erledigt (Inbox, Stand 2026-12-07):** `classifyForJob` persistiert unklassifizierbare
Eingaben als `info` und emittiert `input.unclassified`, obwohl der Kommentar
„plus Fall mit Owner und naechster Aktion" eine Eskalation verspricht. Die Doku
sagt den Ist-Zustand; die Verdrahtung existiert inzwischen: `messageJob` ruft bei
`!written.classified && written.created` `raiseEscalation` mit Owner `orchestrator`
und naechster Aktion (`factory/lib/orchestrator/api.mjs:73–86`, Zeile daneben
`factory/lib/inbox.mjs:58–73`). Beleg: Code-Lesung. Ob `test:inbox` diesen Pfad
prüft, ist **nicht belegt** — das bleibt offen.

Control Plane und main sind zusammengeführt (main `0bc2a4e`, Merge folgt in
`factory/lib/orchestrator.mjs`). Ist-Stand der Gate-Kette ist die gemessene Quelle
[`metrics.json`](docs/audits/testkette/metrics.json) (Stand 2026-12-07). Der frühere
Widerspruch „Gate rot bei `mission`" ist aufgelöst: `mission` läuft 30/30, das Gate
meldet `pass_with_environment_gaps` (nur `gh` und Chromium fehlen). e2e 80/80 ist
eigene Abnahme (`npm run test:e2e`), nicht Teil des Tiefenlaufs; `scheduler` 25/25,
`recovery` 18/18, `delegation` 39/39, `control-plane-e2e` 13/13. Die Testkette bleibt
die aus #46 (`suites.mjs`), die neuen Suiten stehen als Einträge darin, nicht als
zweiter Runner. `mission` und `release-local` sind jetzt Gate-Suiten.

### Control Plane — Batch-Stand (Branch, lokal)

- **[x] B0–B3.3** Job-Vertrag, Outbox, Gate, Transition-Guards, Eskalationen.
  Belege: `test:job-contract` 17/17, `test:outbox` 15/15, `test:transitions` 15/15.
- **[x] B4.1–B4.3** Nutzereingaben klassifiziert, Scope-Invalidierung persistiert.
  Belege: `test:job-input` 18/18, `test:missions` 29/29.
- **[x] B5** Kontext-Herkunft, Drop-Marker, `archived_at`.
  Beleg: `test:context-lifecycle` 18/18.
- **[x] B6** Lease, Reconciler, persistente Release-Versuche.
  Belege: `test:recovery` 18/18, `test:pump-guard` 6/6.
- **[x] B7** Batches, `depends_on`, Priorität, Workspace-Locks, gemessene
  Kapazität. Belege: `test:scheduler` 25/25 (`workspace_locks` genau ein
  Schreiber, abgelaufene Lease wiederverwendbar), `delegation` 39/39 auf dem
  gemergten Stand, `verify` exit 0.
- **[x] B8.3** Missionspanel nennt Block-Grund, Owner, Aktion und Job-Verweis;
  Glossar und Umlaut-Check. `ui-errors` 7/7. **Kein Browser:** Render, Fokus,
  Klickverhalten ungeprüft (Chromium fehlt) — Dokumentation, nicht Abnahme.
- **[x] B8.4** Contract-Fehler mit Feldpfad/Ist/Soll, Parse-Position,
  Evidenz-Zeile gegen Dateilänge, toten `stage-*.contract.md` gelöscht,
  `used` zählt erzwungenen P0, Resume-Prompt mit Scope/Abnahme vor dem Bericht.
  `contract-gate` 30/30, `mission` 30/30, `prompt-plan` 12/12.
- **[x] B9.1** `control-plane-e2e` 13/13 auf eigener Temp-DB: Klassifikation,
  Replan, parallele Zweige, Eskalation, Recovery, verifizierter Abschluss.
- **[x] B9.2** Gate: alle Plan-Karten belegt, Audit 8.70 ≥ 8.0; `gh`/Chromium
  bleiben Umgebungslücken und sind als solche im GATE benannt.

Offen bleiben: 45 der 57 nativen Suiten außerhalb des Gates (Gate: 12 Suiten,
324 von 1260 Erwartungen laut `suites.mjs` bei `cb4deaa`), 37 eigene `ok()`-Helfer,
20 eigene Daemon-Spawns, `pipeline-run.mjs` ohne Aufrufer, die Docker-Fälle
und ein Lauf mit echtem Git-Remote.

## Offen aus abgeschlossenen Aufträgen

Diese Punkte stammen aus den nach `MILESTONES.md` verschobenen Aufträgen. Sie
stehen dort weiterhin als historischer Stand; hier sind sie die handelbare
Liste. Herkunft jeweils über dem Block.

**Aus „Dieser Auftrag: Testkette zerlegt und parallelisiert (2026-12-06)“**

- [ ] **Offen (Abdeckung, nicht Redundanz):** 45 der 57 nativen Suiten laufen nur
  über npm-Skripte, nicht im Gate (Liste aus dem alten Stand, seither gewachsen):
  `routing-policy/-matrix/-db/-live`,
  `capabilities` (34/37, drei vorbestehende Fehlschläge), `sessions`,
  `hierarchy`, `docs-architektur`, `prompt-plan`.
- [ ] **Offen (Testhygiene):** 37 eigene `ok()`-Helfer, 20 eigene
  Daemon-Spawns (`daemon-fixture.mjs` wird von zwei Suiten genutzt) und
  `pipeline-run.mjs` (191 LOC) ohne Aufrufer. Die sechs
  `daemon_health`-Prüfungen sind erledigt (echtes `waitFor`-Ergebnis).

**Aus „Dieser Auftrag: S1 — ein Router“**

- [ ] **Offen (S3):** benannte Pools mit eigenem Gewicht je (Pool, Modell).
- [x] **Erledigt (S4, 2026-12-07 am Baum geprüft):** `model_scores` zählt
  Job-Erfolge, nicht Provider-Versuche — Quelle ist das Job-Ledger
  (`factory/lib/job-ledger.mjs`, `factory/lib/scoring/ledger.mjs`
  `recordJobOutcome`/`rebuildModelScores`, `factory/lib/routing-policy.mjs:10`
  `contractValidity`; `report-weights.mjs:84,136,146,199` weist
  `contractRejectRate` aus). Offen bleibt nur die Kalibrierung gegen echte Last
  und die Pool-UI (siehe S3).

**Aus „Dieser Auftrag: Gewichts-Benchmark und Kalibrierung“**

- [ ] **Grenze:** zwei Jobs pro Phase, ein Provider, ein Aufgabentyp. Das ist
  eine Routing-Probe, keine Modellstudie; Aussagen über andere Rollen oder
  Lastprofile sind damit nicht belegt.

**Aus „Dieser Auftrag: ein Gewichtssystem statt fünf Zahlenzoos“**

- [ ] **Offen und absichtlich nicht behauptet:** kein Circuit-Breaker je
  Modell, keine Lese-API für verworfene Notizen, `promptPlan` noch nicht im
  Rollenaufbau verdrahtet, keine Embeddings/Vektorsuche, keine gealterten
  Routing-Strafen, kein visueller Typografie-Nachweis (kein Chromium hier).
- [ ] **Historisch (Stand jenes Batches, nicht der aktuelle Lauf):** `npm test`
  meldete nach dem UI-/Gate-/Ledger-Batch **Exit 0, 736 PASS / 2 FAIL** (native
  Erwartung 746, `not_run=8`; Details in `MILESTONES.md`, Abschnitt „Standardlauf
  nach UI-/Gate-Batch“). Die zwei FAILs
  sind **geprobte** Umgebungslücken (`gh` fehlt, Chromium/Playwright fehlt) und werden als
  `GATE pass_with_environment_gaps` ausgewiesen; ein Fehlschlag ohne gedeckte Ursache
  liefert weiterhin Exit 1 (`GATE fail: <Teile>`). Der frühere „Regressionsverdacht“ im
  429-Fall war falsch (kein `replaces_job_id`-Nachfolger, der 429 passiert im selben Job;
  die alte Score-Forderung widersprach S4). Die frühere Zahl `PASS=300 FAIL=8` ist überholt.

**Aus „Dieser Auftrag: Patch-Bundles, atomare Patch-Schnittstelle“**

- [ ] **Nicht geprueft:** ein Rollback nach echtem Prozess-Kill mitten im
  Rename (die Journal-Reihenfolge deckt den Fall ab, ein SIGKILL-Test fehlt),
  ein Parallel-Apply aus zwei Prozessen auf demselben Root (getestet ist nur,
  dass das Lock den zweiten Lauf ablehnt) und ein Apply im read-only Container
  gegen `E`.

**Aus „Dieser Auftrag: Idle-Kanal, Scope-Umsteuerung, Delegationsgraph“**

- [ ] **Nicht geprueft:** echter Provider-Lauf mit Scope-Korrektur mitten in einer
  Mission; UI-Panel *Mission* visuell (Chromium startet hier ohne `libglib` nicht).

**Aus „Schwarm-Auswahl und persistenter Orchestrator“**

- [ ] **Grenze:** Der Nachweis läuft mit dem lokalen Stub, nicht mit einem
  echten Modell; die autonome Delegationsentscheidung des Orchestrators ist
  damit nicht neu bewiesen. Kein Live-Key im Testlauf.

**Aus „Auftrag dieser Runde“**

- [ ] **Verbleibende Grenze, kein versteckter Erfolg.** Der Docker-Batch-Fall
  setzt `STUB_BATCH_ROLE` und erzwingt damit den `dispatch_jobs`-Aufruf; belegt
  sind Tool-Ausführung, Parent-/Session-Persistenz und Job-Erfolg, nicht die
  autonome Modellentscheidung. Ein Live-Modelllauf, der den Batch aus Prompt und
  Schema selbst wählt, fehlt weiterhin.

**Aus „Ein Standardlauf, ein Ergebnis (historisch, Stand vor S1)“**

- [x] Windows-Pfadfehler in `factory/test/mission.mjs` und `plan-lifecycle.mjs` behoben (`fileURLToPath`); `mission` läuft 30/30 und ist im Gate, `plan-lifecycle` 32/32 im Tiefenlauf. Offen bleiben `test:missions` (Diff des echten Repos) und `test:delegation` (Pool-Fixierung).

**Aus „Live-Instanz“**

- [ ] **`model_scores`-Planungszeilen bleiben bewusst stehen.**
  `planning/nvidia` (11/5/6, 64622 Tokens) und `planning/agnes`
  (6/2/4, 6670 Tokens) wurden exakt zur Testzeit aktualisiert, enthalten aber
  auch ältere echte Historie. Ihre Vektoren sind ohne Vorher-Snapshot nicht
  sauber um die Testdeltas rückrechenbar; ein pauschales Löschen würde echte
  Historie vernichten. Künftige Live-Flows laufen auf einem temporären
  DB-Volume.

**Aus „Richtungsaudit UP→DOWN (2026-12-06)“**

- [x] **Erledigt (2026-12-07 am Baum geprüft):** der Release-Pfad blockiert den
  Event-Loop nicht mehr. `git` läuft asynchron über `execFile`
  (`factory/lib/release/git.mjs:16–47`; der Kommentar dort nennt `spawnSync` als
  bewusst verworfenen Weg). `grep -rn "spawnSync" factory/lib factory/server.mjs`
  findet nur noch Kommentare. `prepareMissionRelease` steht in
  `factory/lib/release-service.mjs:98` und wird aus
  `factory/lib/mission/advance.mjs:71–72` sowie `factory/server.mjs:626` gerufen,
  nicht mehr aus `mission.mjs`. Marker laufen laut
  `factory/lib/release/markers.mjs:1,22` ausserhalb des Locks.
- [x] **Erledigt (2026-12-07 am Baum geprüft):** das RPM-Fenster ist 60 s
  (`factory/lib/router.mjs:24,40`), die Wartezeit ist darauf gekappt
  (`keyWaitCapMs` = `FACTORY_KEY_WAIT_MS || config.keyWaitMs || 60000`,
  `factory/lib/llm/keys.mjs:34–36`, benutzt in `factory/lib/llm.mjs:141`). Der alte
  Ausgang ist als eigener Fall festgehalten: `factory/test/rpm-window.mjs:2–4`
  beschreibt den früheren `min(1000, 5000)`-Tod mit Exit 3, `npm run test:rpm-window`
  ist ein eigenes Skript. Der Lauf selbst wurde in diesem Batch **nicht** ausgeführt.
- [x] **Erledigt (2026-12-07 am Baum geprüft):** die Evidenz ist kein reiner
  Längencheck mehr; `evidenceProblem()` prüft Pfad/Existenz
  (`factory/lib/domain/contract.mjs:161`). Offen bleiben zwei Teile desselben
  Punktes: die Warnungssperre ist nicht transitiv, und `scope`/`acceptance`
  werden nur für `SCOPE_ROLES` erzwungen (`mission.mjs:445–469`).

**Aus „Dieser Auftrag: Leitstand-Bühne nach den Zielbildern“**

- [ ] **Offen (Umgebung):** `role.swap_job` und `cooldown.*` brauchen eine
  Provider-Kette mit zwei routbaren Zielen in der lokalen `.env`; solange nur
  ein Ziel routbar ist, bleibt der Lauf bei 443/447.

**Aus „Batch P2 (2026-12-06)“**

- [ ] Offen: acht Docker-Fälle einmal echt laufen; `markMissionBlocked/Waiting`
  lock-frei; `POST /api/jobs` validiert weiter wenig. Erledigt: das RPM-Fenster
  ist 60 s (`factory/lib/router.mjs:24,40`), die Wartezeit darauf gekappt
  (`factory/lib/llm/keys.mjs:34–36`, `FACTORY_KEY_WAIT_MS`).

**Aus „Batch P4 (2026-12-06)“**

- [ ] Offen: Docker-Lauf (einzige Merge-Bedingung); ms-genaue CAS-Kollision;
  `enqueue` aus Mission/Manager/Swarm umgeht die Caps; `self-repair` mit `NODE_ENV=test`.

## Offene SPEC-Punkte

- [ ] **Live-Mission mit echtem Modell und echten Kindern.** Der Standardlauf
  nutzt den deterministischen Docker-Stub; ein kompletter Sieben-Stufen-Lauf
  gegen ein echtes Modell mit echten Kindjobs ist nicht belegt. Nicht gefixt,
  weil er einen echten Provider, Budget und eine belastbare Fehler-/Kostenkontrolle
  braucht.
- [ ] **Mission-Push und PR.** Die Mission endet ohne Freigabe korrekt `blocked`;
  ein echter Push/PR mit Review-Body ist nicht ausgeführt. Nicht gefixt, weil
  dieser Commit keinen Mission-/PR-Push enthält und das Remote-/Freigabemodell
  noch fehlt.
- [ ] **Externer Agent kann den persistenten Orchestrator nicht
  claimen/ersetzen.** Sessions und Missionen sind startbar, aber ohne
  Auth-/Ownership-Schicht gibt es keinen sicheren Claim-Pfad. Nicht gefixt, weil
  das eine Sicherheitsarchitektur ist, nicht ein Testdetail.
- [ ] **Mission 3/4: adaptive Compression, Embedding/Rerank und persistente
  Office-/Projektionsschicht.** Nur Roadmap, keine Implementierung und keine
  Golden-/E2E-Nachweise. Nicht gefixt, weil das neue Domänenlogik wäre.
- [ ] **`test-agent` endet in der Docker-Pipeline weiterhin `blocked/96`.**
  Die Fähigkeit `run_test` existiert jetzt, aber der Pipeline-Stub erteilt
  keine `test-exec`-Freigabe und kein Manager ist an diesem Pfad beteiligt.
  Der Docker-Fall belegt damit weiterhin keinen echten Reparaturlauf.
- [ ] **Kein echter Provider/Key im Container-Standardlauf.** Routing,
  Persistenz und Fallback sind mit Stub deterministisch belegt, nicht die
  Qualität eines echten Modells. Nicht gefixt, weil echte Keys und Kosten nicht
  in den Testlauf gehören.
- [ ] **Post-Commit-Prompt wurde nicht mit einer echten Post-Commit-Rolle
  ausgeführt.** Der korrigierte Prompt liest den kuratierten Index statt des
  Roharchivs; dieser Commit wird manuell erstellt, ein echter Post-Commit-Agent-
  Lauf mit dem Hook wurde nicht beobachtet. Nicht gefixt, weil dafür ein
  separater Hook-/Rollenlauf nötig wäre.

## Offene DESIGN-Punkte

- [x] **Gemeinsame Domänenschicht:** `factory/shared/domain.mjs` bündelt
  Job-Zustand, Event-Klassen und Schwarm-Policy für Server und UI;
  `factory/lib/domain/contract.mjs` kapselt Contract-Parsing/-Validierung;
  `factory/lib/swarm-service.mjs` startet den Schwarm ohne HTTP und bekommt
  die Queue als Port injiziert. Der Server
  verliert die Schwarm- und Clamp-Logik, der Orchestrator das Contract-Parsing.
  `ui/app.js` besteht weiterhin aus Komposition und Interaktion; Netzansicht
  (`ui/graph.js`), Formatierung (`ui/format.js`) und die stabilen Panels
  (`ui/panels.js`) sind separat. Ein
  `test:domain`-Lauf sichert die reine Schicht.
- [x] **Domänen-Verifikation:** `npm run test:domain` Exit 0
  (Job-Zustand, Event-Klassen, Schwarm-Policy/-Tasks, Contract-Extraktion,
  Normalisierung, Validierung, Exit-Mapping). `node factory/test/e2e.mjs` grün;
  `npm test` grün, Docker im separaten Lauf. `test:sessions` prüft
  zusätzlich `session.api.closed_before_body` (kaputtes JSON auf geschlossener
  Session → HTTP 409, kein Body-Parse davor). Die UI lädt `/ui/domain.js` aus derselben
  Quelle wie der Server, ohne Kopie.
- [ ] **UI-App bleibt der größte Einzelbaustein.** Nach Graph-/Format-/Panel-Split
  ist es noch ein einzelner Kompositionsbaustein für Sessions, Drawer und Formulare.
  Eine weitere Slice-Extraktion braucht eigene UI-Regressionstests und ist
  nicht in diesem Schnitt erfolgt.
- [ ] **Doppelte Bindungsregel Server vs. UI:** `syncWorkspaceForSession()`
  bildet die serverseitige Session-/Workspace-Regel separat ab. Zwei Owner können
  auseinanderlaufen; nicht gefixt, weil zuerst ein gemeinsamer Vertrag/Test für
  beide Seiten nötig ist.
- [ ] **Duplizierter Browser-/Docker-Harness:** Browserstart, Console-/Response-
  Sammler und Teardown sind zwischen den UI-Fällen kopiert;
  `docker-empty-workspace-e2e.mjs` dupliziert zusätzlich Compose-/Watchdog-/
  Health-/Cleanup-Boilerplate. Nicht gefixt, weil ein gemeinsamer Helper die
  bestehende Fünf-Fall-Rotation und die getrennten Projekte in diesem Turn nicht
  gefährden sollte.
- [ ] **`verify.mjs` führt die Fall-IDs als eigene Liste.** Die Liste ist aktuell
  korrekt und wird pro Fall exakt geprüft, dupliziert aber die IDs aus
  `rotation.mjs` und `docker-user-e2e.mjs`. Nicht gefixt, weil eine exportierte
  gemeinsame Fallliste die bestehenden Runner-APIs ändern würde.
- [ ] **Vier Träger derselben Version.** `factory/contracts/output.json:2`,
  `factory/lib/db.mjs:221`, der Bootstrap-/Guard-Test in `factory/test/e2e.mjs`
  und die Laufzeitprüfung in `factory/lib/orchestrator.mjs` halten v1 bzw.
  „fehlend = Legacy-v1“ getrennt; ein gemeinsamer Code-Anker existiert nicht.
  Nicht gefixt, weil die JSON-Datei bewusst unabhängig lesbar bleiben soll und
  der Test eine externe Erwartung bleiben muss.
- [ ] **Docker-Runner und lokaler Runner duplizieren Client-/Szenariologik.**
  Eine gemeinsame Schicht fehlt; nicht gefixt, weil die Runner unterschiedliche
  Prozess-/Compose-Lebenszyklen haben und der Umbau eigener Regressionstests
  bedarf.
- [ ] **Der lokale `contract.v1_accept_v2_reject`-Guard dupliziert den
  Docker-Fall.** Er bleibt bewusst, weil der lokale Daemon einen schnellen,
  isolierten Fehlersignalpfad liefert; der Docker-Fall bleibt der echte
  UI-/Router-Beleg.

## Offene CORRECTNESS-Punkte

- [ ] **Contract-Gate prüft formale Felder, nicht semantische Evidenz.** Ein
  formal gültiger, inhaltlich schwacher Contract passiert. Nicht gefixt, weil
  semantische Bewertung ein eigenes Modell-/Bewertungsdesign braucht.
- [ ] **Missionstests nutzen SQL-Scaffolding statt echter Worker.** Sie belegen
  die Stufenmaschine, nicht das Verhalten eines realen Modells unter Last. Nicht
  gefixt, weil der echte Modelllauf oben als SPEC-Punkt offen ist.
- [ ] **Provider-Fallback passiert erst in `chat()`, nachdem der Prompt gebaut
  wurde.** Eine Neubudgetierung auf das Ersatzmodell ist nicht möglich. Nicht
  gefixt, weil das eine Änderung der Budget-/Prompt-Pipeline wäre.
- [ ] **Absturz zwischen `state='starting'` und Enqueue** kann eine Stufe
  dauerhaft in `starting` lassen; Orphan-Recovery deckt nur `running`-Jobs ab.
  Nicht gefixt, weil ein transaktionaler Zustandsübergang mit Recovery-Test nötig
  ist.
- [ ] **Docker-Pipeline bleibt modellabhängig/stochastisch.** Ein Modell kann
  Pflichtfelder auslassen und Exit 95 liefern; ein grüner Lauf garantiert den
  nächsten nicht. Nicht gefixt, weil das echte Modellverhalten nicht
  deterministisch garantiert werden kann.
- [ ] **`test:routing` kann unter Parallelast mit `live.lauf — fetch failed`
  flaken.** Es gibt keinen Retry-/Isolationsbeweis. Nicht gefixt, weil ein Retry
  die Fehlerursache verdecken könnte.
- [ ] **Der Pre-Push-Hook hat einen legitimen Push einmal blockiert
  (`rotation=8/9`, `PASS=142 FAIL=1`), danach lief er sechs Laeufe lang gruen
  (vier `test:rotation`, zwei volle `npm test`, ein Push).** Der Fehlschlag ist
  beobachtet, aber nicht reproduziert; ohne Reproduktion gibt es keine Ursache
  und keinen Fix. Der Hook bleibt scharf statt auf Retry gestellt — ein Retry
  wuerde genau den Flake verstecken, den man sehen will.
- [ ] **Lokaler `e2e.mjs` hat keinen Hard-Kill-Watchdog.** `finally` räumt normale
  Fehler, aber bei `SIGKILL` können Temp-Symlink-Root und lokaler Daemon liegen
  bleiben; der Docker-Pfad hat `cleanup-watch.mjs`, der lokale nicht. Nicht
  gefixt, weil der lokale Runner keinen detached Prozess besitzt.
- [ ] **Der Symlink-Test prüft den echten W-Hostpfad nur über das Editor-Flag,
  nicht über den Container-Mount.** Den Mount deckt der Docker-Workspace-Fall
  separat ab; ein echter Symlink im Container-Mount wird bewusst nicht angelegt.
  Nicht gefixt, weil das den read-only Mount während des Tests verändern würde.
- [ ] **Turn 2 des neuen Falls prüft den Cooldown-Grund `keys_busy`, nicht einen
  zweiten injizierten HTTP-429.** Der Router wird dadurch nicht gemockt, aber
  der Test belegt für Turn 2 keinen erneuten Provider-HTTP-Fehler. Nicht gefixt,
  weil ein künstliches Zurücksetzen des Key-Cooldowns den Router-Zustand
  manipulieren würde; Turn 1 belegt den echten 429.
- [ ] **Fehlende Contract-Version wird weiterhin als v1 akzeptiert.**
  `contract.version ?? schema.version` hält bestehende Jobs ohne Feld
  rückwärtskompatibel; der lokale E2E-Job ohne Feld belegt genau diese
  Akzeptanz. Eine strenge Pflichtfeld-Policy (fehlende Version = Fehler) gibt es
  nicht. Nicht gefixt, weil das eine Contract-Schema-/Migrationsentscheidung für
  alle bestehenden Jobs wäre.

- [ ] **Zwei XP-Wahrheiten (neu, 2026-12-07 belegt).** Zwei Zahlen, zwei
  Rechenwege, eine davon maßgeblich — aber entschieden ist das nicht:
  `swarm.totalXp` ist die Summe **aller** Zeilen des `progression_ledger`
  (`factory/lib/progression.mjs:400`); `xp` je Agent summiert dessen eigene
  Zeilen **plus** die rollenweiten Buchungen ohne `agent_id` (`:382–386`).
  Arbeiten mehrere Agenten derselben Rolle (Telemetrie-, Fusion-Rollen aus dem
  Lauf), zählt jede Agentenspalte die gemeinsamen Rollenbuchungen mit — die
  Summe der Agentenspalten ist deshalb **keine** Partition von `swarm.totalXp`
  und darf nicht als Gesamtstand gelesen werden. Maßgeblich für den Gesamtstand
  ist heute die Ledger-Summe; `factory/test/progression.mjs` prüft die API gegen
  genau diese SQL-Summe. Offen: ob die Agentenspalte die gemeinsamen Buchungen
  künftig anteilig oder gar nicht führen soll. Das ist eine
  Buchungs-/Produktentscheidung, kein Testdetail — deshalb steht sie hier und
  nicht als behoben in der Doku.

## Offene QUALITY-Punkte

- [x] **Doku-Anker an Inhaltsmarker statt Zeilennummern (neu, behoben).**
  `factory/test/docs-architektur.mjs` verankert `factory/test/suites.mjs` jetzt
  über vier Inhaltsmarker ohne Zeilenbezug (`line === null`,
  `factory/test/docs-architektur.mjs:358–379`): `export const EXPECTED = {`,
  `docker: 8,`, `export const SELF_EXPECTED`, `{ key: 'e2e', script: 'e2e.mjs'`.
  Ein Marker muss genau **einmal** vorkommen; sonst erscheint
  `erwartet genau 1 Treffer, gefunden N`. Die Prosa-Verweise in
  `docs/ARCHITEKTUR.md` (Abschnitt 1 und 4) nennen keine Zeilennummern mehr.
  Belegte Gegenprobe im selben Lauf: der `capabilities`-Eintrag mehrzeilig
  formatiert → `docs.anchors` bleibt PASS (Exit 0); `docker: 8,` in
  `dockerSuite: 8,` umbenannt → `FAIL docs.anchors — 1 Verletzung(en)` mit
  `factory/test/suites.mjs (Marker "docker: 8,"): erwartet genau 1 Treffer,
  gefunden 0`, Exit 1. Restgrenze: wer einen Marker nur als Präfix behält
  (`SELF_EXPECTED` → `SELF_EXPECTED_RENAMED`), bleibt grün — Substring-Marker,
  keine Grammatik.
- [ ] **Keine Lint-/Typecheck-Stufe.** Geprüft wird mit `node --check` und den
  Testskripten; ein eigener Lint-/Typecheck-Job fehlt. **Korrigiert:** es *gibt* eine
  CI, aber eine schmale: `.github/workflows/skill-progression.yml` läuft bei Push auf
  `feat/living-studio-ui` und bei PRs gegen `main` (mit Pfadfiltern) und startet nur
  `npm run test:progression` — kein Gate, kein `npm test`, kein Pre-Push-Aequivalent.
  Ein Workflow `verify.yml` existiert weiterhin nicht. Pflichtgate bleibt der
  Pre-Push-Hook `.githooks/pre-push` (führt `npm test`), aktiviert mit
  `npm run hooks:install`. Offen: ein CI-Lauf, der das 60-s-Gate fährt.
- [ ] **Kein Per-Turn-Hook.** `npm test` startet den vollständigen Lauf, aber kein
  Turn-/Commit-Hook erzwingt ihn. Nicht gefixt, weil ein Hook eine eigene
  Infrastrukturentscheidung ist.
- [ ] **Screenshot-/Artefakt-Retention fehlt.** Der neue Fall schreibt einen
  Screenshot nach `factory/test/.tmp/`; nach diesem Lauf wurde der Ordner manuell
  entfernt, aber alte Läufe werden nicht automatisch rotiert oder aufbewahrt.
  Nicht gefixt, weil Retention eine Aufbewahrungsrichtlinie und Cleanup-Logik
  braucht.
- [x] **W-Fixture-Bootstrap für frische Checkouts.** Die Dateien sind mit dem
  veröffentlichten Stand versioniert; `git status` ist clean. Ein frischer
  Checkout hat den Default-Mount damit direkt.
- [ ] **Empty-Cleanup-Fehlerpfad nicht absichtlich rot ausgeführt.**
  `process.exitCode=1` ist bei fehlgeschlagenem `docker compose down -v`
  verdrahtet, aber kein Test simuliert einen Docker-Cleanup-Ausfall;
  `cleanup-watch.mjs` ignoriert den Exit-Status seines Notfall-`down`. Nicht
  gefixt, weil ein künstlicher Docker-Ausfall schwer isoliert und leicht
  falsch-positiv ist. Dasselbe gilt für den neuen `failed=true`-Pfad des
  generischen Docker-Runners: Er ist implementiert, aber nicht absichtlich rot
  ausgeführt.
- [ ] **Property-/Fuzz-Tests fehlen** für Router, Contracts und
  Missionstransitionen. Nicht gefixt, weil sie eigene Generatoren und stabile
  Fehlerorakel benötigen.
- [ ] **Rotation ist eine feste Liste von neun Fällen, kein Vollbeweis.** Sie
  deckt nicht alle Rollen-/Provider-/Fehlerkombinationen ab. Nicht gefixt, weil
  ein generativer Vollraum eigene Testfallgenerierung und Laufzeitbudget braucht.
- [ ] **429-, Contract-v1/v2- und Mehrturn-Fall nutzen Stub-Provider;
  Session-/Compression-Rebudget prüfen Funktion und Digest, nicht semantische
  LLM-Kompression oder echte Provider-Tokenzählung.** Der Live-v1/v2-Flow lief
  ebenfalls über einen temporären Stub, nicht über ein reales Modell. Nicht
  gefixt, weil dafür echte Provider, Kosten und deterministische
  Kostenkontrolle nötig sind.
- [x] **Doku-Check ist teilweise automatisiert (2026-12-07 belegt).**
  `npm run test:docs` fährt `docs-architektur` (Module, UI-Module, Einstiege, Anker
  gegen `docs/ARCHITEKTUR.md`) und `docs-metrics --check` (Messblock, Frische,
  Zahlendrift); beide grün bei `cb4deaa`, Exit 0. **Rest offen:** README und dieses
  Todo prüft kein Skript — genau deshalb standen hier falsche Aussagen über `.github`
  und den Doku-Check. Ein Textcheck für README/Todo fehlt weiterhin.
- [ ] **Live-DB-Bereinigung ist nicht als Skript kodifiziert.** Der Eingriff
  wurde einmalig mit Assertions und Backup ausgeführt; ein getestetes
  Dry-Run-/Cleanup-Werkzeug für künftige Läufe fehlt. Nicht gefixt, weil ein
  solches Werkzeug selbst getestet werden müsste und der nächste Live-Flow
  zuerst auf ein temporäres DB-Volume gehört.
- [ ] **Kompressionsarchiv physisch nicht getrennt.** Die Archivdateien liegen
  weiter unter `factory/kompression`; ein Verschieben/Löschen ohne Sicherung der
  WWA-Originale wäre riskant. Nicht gefixt, weil zuerst das externe WWA-Archiv
  bzw. die Rückführung geklärt werden muss; danach ist ein kurzer `rollup.md`
  mit den fünf kuratierten Dateien sinnvoll.
- [ ] **Live-Test hinterlässt zwei aggregierte `model_scores`-Zeilen.**
  Die Testjob-/Session-/Status-Spuren und die Agentenzähler sind bereinigt
  (Backup und Belege oben), aber `planning/nvidia` und `planning/agnes`
  enthalten Testdeltas in derselben Zeile wie ältere echte Historie; die
  Vektoren sind ohne Vorher-Snapshot nicht exakt separierbar. Nicht gelöscht,
  weil das echte Historie überschreiben würde; künftig gehört der Live-Flow
  auf ein temporäres DB-Volume.
- [x] **Chromium-Existenzcheck statt Lauffähigkeit (neu, 2026-12-07 belegt, behoben).**
  `factory/test/responsive-ui.mjs` prüft weiter `fs.existsSync(...)`, fängt aber
  den Start ab: `chromium.launch()` liegt in `try/catch`, ein Startfehler
  erzeugt genau **eine** `FAIL`-Zeile mit Ursache und dem Hinweis
  `npm run test:ui:install` (Beleg: Lauf mit startunfähigem Binary →
  `FAIL_LINES=1`, Exit 1; Messblock nimmt den Lauf jetzt an). Grenze: der
  grüne Browserpfad (13/13) ist in diesem Container nicht messbar, weil
  `libglib-2.0.so.0` fehlt — die Suite bleibt eine Umgebungslücke, keine
  behauptete Abnahme.
- [x] **Suiten ohne Runner-Eintrag (neu, 2026-12-07 belegt, behoben).**
  `edit-required` (13 PASS-Zeilen), `context-recovery` (10) sowie zehn weitere
  Suiten, die vorher nur über ein npm-Skript erreichbar waren, stehen jetzt als
  Tiefenlauf-Einträge in `factory/test/suites.mjs`: `identities` (25),
  `l4Selectors` (11), `uiIds` (4), `promptPlan` (12), `routingPolicy` (8),
  `routingMatrix` (7), `routingDb` (7), `routingLive` (13, Sperre `port-7804`),
  `editApproval` (9), `exitCodes` (12). Jede Zahl ist gezählt, nicht geschätzt;
  kein `gate: true`, die Gate-Summe bleibt unverändert. Beleg: Tiefenlauf mit
  `native_expected` 1201 → 1309, alle zehn mit `exit=0` im Log.
- [x] **`capabilities`, `hierarchy`, `sessions` im Tiefenlauf registriert.**
  Die drei roten `capabilities`-Prüfungen waren **Test-Bug, nicht Produktfehler**:
  der Fixture baute `past` gegen `Date.now()`, injizierte aber die feste Uhr
  `2026-12-05T12:00Z` — das „abgelaufene“ Profil lag damit in der Zukunft dieser
  Uhr. Jetzt kommen Ablaufdaten aus derselben Uhr
  (`factory/test/capabilities.mjs:26–30`), Ergebnis 37/37, Exit 0. Registriert
  mit gezählten Erwartungen in `factory/test/suites.mjs` (`EXPECTED`:
  `capabilities` 37, `hierarchy` 48, `sessions` 16; je ohne `gate: true`). Beleg:
  Tiefenlauf `native_expected` 1309 → 1410, im Log
  `### capabilities 327ms exit=0`, `### hierarchy 1650ms exit=0`,
  `### sessions 515ms exit=0`.
- [x] **Vier Dateien ohne Runner entschieden (Stand 2026-12-07, belegt).**
  Erhoben über den Abgleich aller `factory/test/*.mjs` gegen die in
  `factory/test/suites.mjs` genannten Skriptnamen. Keine der vier ist eine
  PASS-Zeilen-Suite; jede hat jetzt einen belegten Endzustand statt eines
  offenen Verdachts:
  * `rotation-429.mjs` — **Fallmodul, keine Suite** (`factory/test/rotation-429.mjs:1`):
    exportiert `run429Fallback`, aufgerufen von
    `factory/test/rotation.mjs:255`. Einzeln ausgeführt definiert die Datei nur
    eine Funktion (Lauf: Exit 0, 0 PASS-Zeilen); der Nachweis läuft über die
    `rotation`-Suite im Gate.
  * `demo.mjs` — **Demo-Seeder, kein Fall** (`factory/test/demo.mjs:1`): startet
    eine Wegwerf-Instanz auf Port 7718 gegen den persistenten Stub, schreibt
    `factory/test/.tmp/demo.db` und druckt den Board-Stand — kein PASS/FAIL-Vertrag.
  * `pipeline-docker.mjs` — **Umgebungslücke** (`factory/test/pipeline-docker.mjs:1`):
    Lauf 2026-12-07 Exit 1 mit `Docker-Build nicht startbar: spawnSync docker
    ENOENT`. Bleibt `docker=skip`, bis Docker auf der Messmaschine läuft.
  * `pipeline-run.mjs` — **bewusst nicht im Runner** (`factory/test/pipeline-run.mjs:1`):
    Live-Smoke gegen den aktiven Provider mit eigener DB und echten Keys; Lauf
    ohne Key: alle Jobs `exit 94`, `ALL_CONTRACTS_VALID=false`, Exit 1. Der
    fehlende Aufrufer bleibt bestehen — Entscheidung „behalten und benennen“ statt
    löschen, weil der Pfad sonst aus dem Baum verschwindet, ohne dass jemand ihn
    je gemessen hat.
  Damit ist kein Testlauf mehr unsichtbar; offen sind nur die drei
  Umgebungs-/Live-Pfade selbst (Docker, `gh`, echter Provider-Key).
- [ ] **Umlaut-Scanner blind für HTML und JSX (neu, 2026-12-07 belegt).**
  `ui.umlauts_consistent` prüft nur `factory/ui/*.js`; `factory/ui/l4.html`,
  `factory/ui/index.html` und `factory/web/**` prüft kein Test.
- [ ] **Test-Mini-DOM bleibt lückenhaft (neu, 2026-12-07 belegt).** `ShimElement`
  in `factory/test/model-pool-ui.mjs` hat jetzt `appendChild`/`append`/`prepend`/
  `querySelector`, aber keinen `id`-Setter, kein `insertBefore` und keine
  Event-Semantik — das nächste UI-Modul läuft in dieselbe Wand.
- [ ] **`release-lock` ausserhalb des Gates, Shim nur unter Linux belegt (neu).**
  Die Suite steht in `factory/test/suites.mjs` (`releaseLock`) ohne `gate: true`, und die
  Shim-Auflösung (`command -v git` → absoluter Pfad) ist nur unter Linux/WSL
  geprüft; für Git-Bash auf Windows greift nur der Rekursion-Guard.

## WIP: Runtime-Auftrag (Capability, Contracts, Handoff, Messung)

- [x] **Strukturierter Handoff (2026-12-08).** `buildHandoff`/`renderHandoff`/
  `delegationHandoff` in `factory/lib/orchestrator/manager.mjs`;
  `delegationReport` ist nur noch Renderer. Envelope trägt Status, Exit,
  Contract-Version, `resultRef`, Evidenz, `clipped`, `omitted`; Event
  `handoff.prepared` mit Mission-Korrelation. Tests in `factory/test/mission.mjs`
  (36 Prüfungen, Sollwert in `suites.mjs`, `nativeSum` 1705).
- [x] **Capability-Resolver (2026-12-08).** `resolveCapabilities` in
  `factory/lib/tools/defs.mjs` liefert Rolle/Phase/Contract → sortierte
  Tool-Menge; `toolDefsFor(role, {contract})` filtert den Prompt, `execTool`
  prüft dieselbe Menge nach den Rollen-Guards und wirft `capability_denied`.
  Phase aus `contract.phase`/`status`; Version läuft als Feld durch. Events
  `capability.resolved` (Modellaufruf) und `capability.denied` (Sperre).
  Tests: `factory/test/tool-calls.mjs`, 29 PASS-Zeilen.
- [ ] **Projekt-Contracts / JSON-Schema.** `validateContract()` bleibt
  handgeschrieben und lädt aus `factory/contracts/output.json`; projektfremde
  Schemas sind nicht auflösbar.
- [ ] **Parallele Reads.** `factory/lib/llm/tool-calls.mjs` führt weiter
  sequenziell; unabhängige Reads sind nicht gebündelt, Writes nicht als
  geordnete Sperre markiert.
- [x] **Zeitmessung je Stufe (2026-12-08).** `emitStage` in
  `lib/events/emit.mjs` schreibt `stage.timing` (job-/session-korreliert) für
  `queue_wait`, `prompt_build`, `provider_call`, `tool`, `handoff`,
  `contract_resolve`, `validation`. Benchmark `npm run benchmark:prompt`
  (Prompt-Bytes/Aufbauzeit voll vs. gefiltert, N=500) und
  `--events <db>` für die Stufen-Tabelle. Test: `tool-calls.mjs` (31 Zeilen).
  Vollbeleg: `npm run benchmark:stages -- --db <pfad>` fährt einen echten Job
  (pump/runJob, fetch-Stub am `chat()`-Aufrufpunkt). Lauf 2026-12-08: Job
  `complete`/exit 0, alle sieben Stufen mit Events, Stufen-Tabelle aus dem
  SSE/Replay-Pfad (`trace.stream`), Test `factory/test/stage-runtime.mjs`.
- [x] **Reallauf-Benchmark (2026-12-08).** `factory/benchmark-live.mjs` fährt
  je 5 Läufe gegen echten Daemon/Provider, identischer Auftrag und Limits,
  Altstand `3aa68d5` über `--root`. Neu: 5/5 `complete`/exit 0, je alle sieben
  Stufen, alle Events job-/session-korreliert, SSE-Replay mit `job.end`.
  Median 55.634 ms / 35.768 Tokens gegen 50.410 ms / 37.020 Tokens; Streuung
  überlappt, keine belastbare Verbesserung. Zahlen in `docs/ARCHITEKTUR.md`.
