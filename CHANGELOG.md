# CHANGELOG

Abgeschlossene Arbeit, neueste Version oben. Erledigte Punkte aus `todo.md`
wandern im selben Turn hierher; offene Arbeit bleibt dort. Jede Version ist ein
Anker für das, was tatsächlich im Baum liegt — kein Commit-Zähler.

## Regeln

- **Cut bei 300 Zeilen.** Was hinten herausfällt, zieht unverändert nach
  [`docs/changelog/ARCHIV.md`](docs/changelog/ARCHIV.md). Das Archiv ist
  persistent und wird nie gekürzt.
- **Parallelität:** Kollidieren zwei Arbeiten auf derselben Version, behält die
  erste `x.y.zz`, die nächste bekommt `x.y.zzb`, dann `x.y.zzc`. Der Suffix ist
  Teil der Version und wird hier genannt. Niemand renumeriert im Nachhinein.
- **Kein GitHub Actions.** Prüfungen laufen lokal. Ein Workflow ist kein Beleg
  und wird hier nicht als Etappe geführt.
- **Kein Datum raten.** Ein Eintrag nennt den Tag, an dem der Nachweis lief.
  Gibt es keinen belegbaren Tag, steht dort ausdrücklich `ohne Datum` statt
  einer erfundenen Zahl.

## 0.0.10e — 2026-12-08 — Härtung: Contract-Findings, Token-Gate, UI-Handwahl

- **Kanonische Contract-Findings gelernt:** `problem`/`required_correction`
  werden klassifiziert, `blockiert/wichtig/Hinweis` auf 4/3/1 gemappt, der Ort
  `pfad:zeile` aus dem Problemtext gelesen und der geprüfte Job über
  `reviewedJobId` auf die Maker-Persona aufgelöst. Ein bloßes `blockiert` ohne
  Datei bleibt schwer, aber unbestätigt.
- **Attribution ohne Raten:** `finding.role` ist kein Maker mehr; ein
  Elternjob zählt nur, wenn er selbst eine Maker-Rolle hat. Der Teamlead erbt
  keine Crosscheck-Befunde des Editors mehr.
- **Gedächtnis ist untrusted:** Summary/Lehren laufen durch den
  Prompt-Sanitizer, Statustoken werden verworfen, der Contract bleibt der
  letzte Systemblock. Ein alter Turn kann den neuen Auftrag nicht mehr
  überschreiben.
- **Evidenz atomar:** `relation_evidence` + `agent_relation_stats` laufen in
  einer Transaktion, `rejected` und `last_job_id` stehen in der Rohwahrheit;
  doppeltes Finalisieren zählt keine Turns mehr.
- **API-Gate geschlossen:** `/api/guild` und `/api/relation` verlangen das
  Token auf exponierter Bindung; `stale_revision` ist 409, Rollen werden vor
  dem Speichern getrimmt, `/api/relation` ohne `actorId` und `/api/intake`
  ohne Session sind 400, Pin-Aktionen werden getract.
- **UI-Handwahl:** Gilden-Panel mit Pin/Auto je Rolle, Fokus/Marker/Rivale,
  ehrlichen Lade-/Fehlerzuständen, 12er-Teamgrenze und tastaturfähigen
  Buttons; die Bühne zeigt nur das Team, nicht den 30er-Pool.
- **Gate-Registry:** Gilde 36/36, Relation 31/31 (jetzt im Standardgate),
  Reasoning 18 einmal registriert; `e2e` läuft mit eigenem Temp-Root und ohne
  Host-Provider-Keys 80/80.
- **Doku:** Architektur-Anker, Testmatrix, Audit 01 und das neue Phasen-Audit
  02 sind nachgezogen.

## 0.0.10d — 2026-12-08 — Adaptive Gilde und Relation Combo

- **Sitzplan statt Modellliste:** die Gilde startet mit 30 Personen (hart
  gedeckelt bei 100), bis zu 12 davon bilden die Room-Mannschaft. Zusatzsitze
  hängen an derselben Modell-/Provider-Wahrheit (`provider::model#n`), erben
  aber eigene Rolle, Skills, XP und Kontext. Neue Modelle erweitern den Pool,
  ohne bestehende Sitze umzubenennen.
- **Messwert-Rangfolge:** neben XP, Router-Score, Verläßlichkeit und Frische
  zählen gemessene Kompetenz (`agent_work_telemetry`), Kosten je Job und
  bestätigte Fremdbefunde. Die Gewichte wachsen mit der Evidenzmenge und
  liegen als `meta.guild_weights` offen; der Modell-Router bleibt unverändert.
- **Auto- oder Handwahl:** `POST /api/guild/select` pinnt eine Persona je Rolle,
  `null` gibt sie an die Automatik zurück. Die Automatik rotiert deterministisch
  unter den besten vier Kandidaten, damit nicht Sitz 1 jede Messung bekommt.
- **Relation Combo außerhalb der vier Slots:** `factory/lib/relation.mjs`
  speichert belegbare Befunde (`relation_evidence`) je Prüfer, Maker und
  Fehlerklasse. Fokus 0 = normal, ab 1 Export-Gegenprobe, ab 2 statische
  Export-Analyse, ab 3 zwei Researcher plus Crosschecker. Phantom-Befunde
  zählen nicht als bestätigt.
- **Maker/Ticker/Marker und Kontext:** jeder terminale Turn schreibt
  `agent_context_state` fort (Zusammenfassung, Lehren, Fokus, Schwelle,
  Marker). Nach dem Turn entsteht Telemetrie sofort, nicht erst im Heartbeat.
- **Editor-Rivalität:** genau zwei Editoren rivalisieren, gemessen aus
  gepaarten Telemetrieläufen; die Paarung bleibt stabil und wechselt nur bei
  echtem Vorsprung. Der Rivale steht im Prompt, nicht nur im Panel.
- **API:** `/api/guild` gewichtet optional nach `role`/`taskDomain`,
  `/api/guild/select` setzt Pins, `/api/relation?actorId=…` liefert Fokus,
  Belege und Rivalität read-only.
- **Tests:** `npm run test:relation` (28 Prüfungen) und die erweiterte
  Gilden-Suite (36/36) belegen Sitzplan, Pin/Auto, Evidenz, Idempotenz,
  Fokusformel, Marker, Kontext, Rivalität und Messwert-Rangfolge. Die
  Doku-Anker und der Kanon sind nachgezogen.

## 0.0.10c — 2026-12-08 — Agenten-Assets und Raumbühne

- **Cast auf 30 Gesichter:** fünf Kernfiguren und 25 Rollengesichter in
  `factory/ui/agent-*.png`, jedes mit eigener Gattung und genau drei Merkmalen
  (`PORTRAIT_MARKS` in `factory/ui/cast.js`, Lesefassung
  `docs/agent-assets/CAST.md`). Die neun `char-*.jpg` sind ersetzt und
  gelöscht; Rollensiegel und Gilden-Icons als SVG-Kleinkram entfallen.
- **Bühne als Raum:** sechs Situationen aus einem Grundbild
  (`factory/ui/room-*.png`, 1280 × 720), 30 Rollen- und 30 Zustands-Freisteller
  mit geteilter Alpha-Box, sechs Requisiten als eigene Ebenen. Das Labor
  (`docs/agent-assets/lab.html`) wechselt mit gefederter Maske statt Farb-Fade.
- **Leitstand verdrahtet:** `studio.js` legt `.studio-room` unter die SVG,
  leitet die Situation aus lokaler Uhr und Job-Lauf ab und fällt auf die
  gezeichneten Wäschen zurück, wenn das PNG fehlt (neuer Versuch nach 60 s).
- **Zwei Suiten:** `test:portraits` (23 Prüfungen) und `test:scene`
  (17 Prüfungen) prüfen Pool, Dateien, Alpha, Maße, Budget und die
  Bühnenverdrahtung; die Bühnenbilder belegen Standbilder der laufenden
  Runtime.
- **Doku:** `docs/agent-assets/` mit README, CAST und den Audits 1–5;
  die Systembeschreibung nennt Cast und Raum.

## 0.0.10b — 2026-12-08 — Tiefen-Gate erklärt, Docker optional

- **Tiefen-Gate benannt:** `npm run test:deep` fährt alle registrierten nativen
  Suiten (Gate- plus Tiefen-Teile) und ist die Release-Abnahme; `npm test`
  bleibt das schnelle Alltagsgate. Die drei aktuell roten Teile stehen mit
  Beleg in `todo.md`.
- **Docker ist optional:** kein Gate und kein Tiefenlauf startet Container;
  `npm run test:docker:all` ist eine eigene Abnahme, ohne Daemon `SKIP`.
- **Todo und Roadmap nachgezogen:** der offene Testlauf nennt Docker nicht mehr
  als fehlende Prüfung; die Roadmap führt Docker als optionale Betriebsart.

## 0.0.10 — 2026-12-08 — Doku-Kanon und Zahlen-CSV

- **Doku-Landkarte:** `docs/DOKU.md` besitzt jetzt die Pflichtreihenfolge,
  den Lebenszyklus je Dokument und die Regel, dass die Architektur zuletzt
  kommt und bei Kollisionen der verbindende Zustand gewinnt.
- **README entlastet:** Einstieg, Geschichte, FAQ und erster Start bleiben;
  Mechanik, Testmatrix, Betrieb und Grenzen stehen in
  `docs/SYSTEMBESCHREIBUNG.md`. Das README trägt keine Kennzahlen mehr.
- **Roadmap:** `docs/ROADMAP.md` definiert Zielbild, Etappen E0–E5, Scope
  (drin/draußen) und die Versionslinie samt Suffix-Regel.
- **Todo/Changelog getrennt:** alle abgehakten Punkte sind aus `todo.md`
  hierher gewandert; `todo.md` führt nur noch offene Arbeit.
- **Doku-Gate:** `factory/test/docs-kanon.mjs` prüft Pflichtdokumente,
  README-Budget, FAQ, Changelog-Cut und -Reihenfolge, Versionsmuster,
  Roadmap-Abschnitte und die Abwesenheit von CI-Behauptungen. Eingebunden in
  `npm run test:docs` und den direkten `verify.mjs`-Pfad.
- **Stale Gate-Text:** der PASS-Text der Release-Größen nennt jetzt die
  geprüften Zahlen statt einer älteren Momentaufnahme.
- **Keine Workflows:** `.github/workflows/gate.yml` und
  `skill-progression.yml` sind entfernt. Das Konto führt keine Actions aus;
  der lokale Gate-Lauf ist der Nachweis.
- **Bilder statt Textwand:** FAQ und Beleg-Kapitel haben je ein generiertes
  Banner (`docs/banners/faq.jpg`, `docs/banners/beweis.jpg`); das README
  erklärt damit visuell, statt die Erklärung als zweite Prosa zu wiederholen.
- **Zahlen-CSV:** `docs/metrics/factory-metrics.csv` hält 132 Kennzahlen in
  datierten Spalten; der Pre-Commit-Hook synchronisiert, `metrics:resolve`
  vereinigt Merge-Konflikte über Zeitstempel zu einer neuen Spalte.
- **Version angeglichen:** `package.json` und Lockfile tragen die
  Doku-Version statt der alten `0.2.0`.

## 0.0.9 — 2026-12-07 — Doku- und Testgate

- Doku-Anker, Modulzählung, Gate-Suiten und Messblock eingeführt; `test:docs`
  prüft Architekturangaben gegen den Baum.

## 0.0.8 — 2026-12-07 — Modularer Server

- Routen nach `factory/server/routes/*` portiert: Session, Freigaben, Contract,
  Reasoning, System, Agenten, Flow. `server.mjs` ist Einstieg und Auth-Gate,
  kein Monolith.
- Exportlisten vor/nach dem Schnitt verglichen; Aufrufer unverändert.

## 0.0.7 — 2026-12-07 — Gilde und Progression

- Modell-/Provider-Identitäten, sechs Team-Slots, XP aus dem Ledger,
  Gilden-Pool und `GET /api/guild`.
- Probe: `npm run test:guild` 35/35, `test:progression` 27/27 auf dem Branch.

## 0.0.6 — 2026-12-07 — Skill-Spezialisierungen

- Design-, Engine-, QA-, Orchestrator-, Atomizer- und Compressor-Kataloge,
  Telemetrie und Sanitizer.
- Probe: `npm run test:skills-specialization` 3/3 auf dem Branch.

## 0.0.5 — 2026-12-07 — Key-Pool

- Mehrere Keys je Provider (Cap 10), einzelne Keys löschbar, leere
  Overlay-Zeile als Sperre; gelernte Key-Zustände werden nach Änderungen
  verworfen.
- Probe: `npm run test:key-pool` grün, `test:models` 62/62.

## 0.0.4 — 2026-12-07 — Adaptive Reasoning-Stufe

- Ledger, Stufe je Job, Heuristik nur als Startwert, Overthinking-Strafe.
- Probe: `npm run test:reasoning` 6/6 auf dem Branch.

## 0.0.3 — 2026-12-07 — Factory-Tool und Freigaben

- Terminal nur nach Freigabe; Grants pro Session, Workspace und `commandKey`;
  Contract-Anträge und Publish-Block.
- Probe: `session-lifecycle` deckt Freigabe einmal/dauerhaft und Publish-Block.

## 0.0.2 — 2026-12-07 — Session-Lifecycle und Chat

- Archiv, Restore, Delete, 30-Tage-Purge, `session_messages`, Verlauf je
  Session. Aktive Sessions werden zentral geprüft (`assertSessionActive`).
- Probe: `npm run test:session-lifecycle` 29/29; `session-api` 38/38,
  `hierarchy` 48/48, `intake` 54/54, `release-local` 22/22.

## 0.0.1 — ohne Datum — Prerelease

- Startpunkt vor der Serie. Kein Gate, nur der Tag.

## Nachtrag 2026-12-08 — Integrationsstand und Offenstands-Prüfung

- **Kein offener Merge-Rest.** Jeder Ref-Inhalt steht in `main`; die
  Alt-Spitzen sind teils Vorsquash-Commits, teils Vorfahren. Merge-Probe für
  drei Alt-Refs: Exit 1 mit 143/34/53 Konfliktdateien — keine Integration.
- **RPM-Fenster belegt:** `rpm-window` 12/12; die Wartezeit kommt aus dem
  60-s-Fenster, der Deckel endet mit Grund.
- **Clean State:** auf GitHub existiert nur `main`; sechs gemergte Branch-Refs
  und vier lokale Alt-Refs sind gelöscht. Tabelle und Belege im
  [`MILESTONES.md`](MILESTONES.md).
- **Offenstands-Prüfung:** sechs read-only Slices gegen `e142d54`, Ergebnis in
  `docs/audits/status/offene-arbeit-2026-12-08.md`; die offenen Punkte stehen
  in [`todo.md`](todo.md), nicht hier.

## Nachtrag 2026-12-08 — Struktur, Contracts, Messung

- **Strukturierter Handoff:** `buildHandoff`/`renderHandoff`/`delegationHandoff`;
  Envelope mit Status, Exit, Contract-Version, `resultRef`, Evidenz, `clipped`,
  `omitted`; Event `handoff.prepared` mit Missionskorrelation.
- **Capability-Resolver:** Rolle/Phase/Contract → sortierte Tool-Menge;
  Prompt-Filter und `execTool` prüfen dieselbe Menge; `capability_denied` und
  Events `capability.resolved`/`capability.denied`.
- **Projekt-Contracts:** `<workspace>/contracts/project.contract.json` mit
  versionierten JSON-Schemas (v1/v2), Fallback nur bei fehlender Datei;
  Fixtures `project-a`/`project-b`.
- **Parallele Reads:** unabhängige Reads gebündelt, Ergebnisse in
  Call-Reihenfolge, Writes als serielle Barriere.
- **Zeitmessung je Stufe:** `stage.timing` für `queue_wait`, `prompt_build`,
  `provider_call`, `tool`, `handoff`, `contract_resolve`, `validation`;
  Benchmarks `benchmark:prompt` und `benchmark:stages`.
- **UI-Event-Klassen:** `stage.timing`, `capability.resolved`,
  `capability.denied`, `handoff.prepared`, `validation` mit eigenen
  Choreografien im Scheduler und in der L4-Pipeline.
- **Reallauf-Benchmark:** je 20 Läufe gegen echten Daemon/Provider; neu 20/20
  `complete`, alle sieben Stufen, SSE/Replay bis `job.end`. Der
  End-to-End-Vergleich bleibt ausdrücklich nicht belegt (beide 95%-CIs
  enthalten 0); deterministisch belegt sind nur die Prompt-Bytes.
- **Gate-Budget:** Mission, lokales Release und Progression laufen separiert
  und seriell ohne Wanduhr, zählen aber im selben Gate.
- **Repo-Bereinigung:** `.bolt/memory.md`, das Kompressionsarchiv, die
  Design-Mockups und ein generiertes Gate-Log sind aus `main` entfernt.
- **`model_scores`** zählt terminale Job-Ergebnisse über `recordJobOutcome`;
  `recordModelOutcome` läuft nur noch in Tests.
- **`prepareMissionRelease`** blockiert den Event-Loop nicht mehr:
  Release-Intent nach Lock-Freigabe, Snapshot davor, Git asynchron.
- **Archivdatum aus einer Quelle:** `fmtArchive()` speist Chronik und
  Session-Zeile; der lokale Duplikatpfad ist entfernt.

## Nachtrag 2026-12-08 — Integrationsfehler

- Zwei vom Merge offengelegte Fehler behoben: fehlender
  `removeEnvValue`-Import und veraltete `closed`-Erwartungen. Betroffene Tests
  danach erneut gelaufen.
