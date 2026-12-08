# FACTORY — aktuelle Arbeit

Stand: **08.12.2026**, Branch `freebuff/ae49e11a894a15c1a00f9cab` (PR #63).
Dieses Dokument ist die **aktuelle Aufgabenliste**, kein Archiv. Erledigtes steht
in [`MILESTONES.md`](MILESTONES.md); hier stehen nur offene Arbeit, der belegte
Produktionsstand und die nächsten Schritte.

Roadmap: **[docs/story/roadmap.svg](docs/story/roadmap.svg)**

## Versionslinie (retrospektiv)

Start war **`0.0.1 Prerelease`**. Jeder große Meilenstein, der nach dem
Integrationsmerge im Produktionscode liegt, zählt **`+0.0.1`**. Die Reihenfolge
ist der heutige Integrationsblock, nicht die Commit-Uhrzeit; alle genannten
Blöcke datieren auf den 07.12.2026.

| Version | Meilenstein | Was im Code liegt | Beleg |
|---|---|---|---|
| `0.0.1` | Prerelease | Startpunkt vor der heutigen Serie | historischer Tag, kein Gate |
| `0.0.2` | Session-Lifecycle & Chat | Archiv, Restore, Delete, 30-Tage-Purge, `session_messages`, Verlauf pro Session | `npm run test:session-lifecycle` — 29/29 auf dem Branch |
| `0.0.3` | Factory_tool & Freigaben | Terminal nur nach Freigabe, Grants pro Session/Workspace/`commandKey`, Contract-Anträge, Publish-Block | `session-lifecycle` deckt Freigabe einmal/dauerhaft und Publish-Block ab |
| `0.0.4` | Adaptive Reasoning-Stufe | Ledger, Stufe pro Job, Heuristik nur als Startwert, Overthinking-Strafe | `npm run test:reasoning` — 6/6 auf dem Branch |
| `0.0.5` | Key-Pool | mehrere Keys je Provider, Cap 10, einzelne Keys löschen, leere Overlay-Zeile als Sperre; gelernte Key-Zustände werden nach jeder Änderung verworfen | `npm run test:key-pool` — grün; `test:models` 62/62 |
| `0.0.6` | Skill-Spezialisierungen | Design-/Engine-/QA-/Orchestrator-/Atomizer-/Compressor-Kataloge, Telemetrie, Sanitizer | `npm run test:skills-specialization` — 3/3 auf dem Branch |
| `0.0.7` | Gilde & Progression | Modell-/Provider-Identitäten, sechs Team-Slots, XP aus Ledger, Gilden-Pool, `/api/guild` | `npm run test:guild` — 35/35; `test:progression` 27/27 |
| `0.0.8` | Modularer Server | Routen in `server/routes/*`, Session-/Freigabe-/Contract-/Reasoning-Routen portiert, kein Monolith | Gate und statischer Import-Check auf dem Integrationsbranch |
| `0.0.9` | Doku- & Testgate | Doku-Anker, Modulzählung, Gate-Suiten, Messblock | `npm run test:docs` grün: 124 Module, 45 UI-Module; Gate 378/378, Wandzeiten im Messblock |

> Die Nachweise für `0.0.2` bis `0.0.6` wurden nach dem Integrationsmerge auf
> dem Branch wiederholt: Session-Lifecycle, Reasoning, Key-Pool,
> Skill-Spezialisierungen und Doku sind dort grün. Der Merge selbst hat zwei
> Fehler offengelegt (fehlender `removeEnvValue`-Import, veraltete
> `closed`-Erwartungen); beide sind behoben und die betroffenen Tests erneut
> gelaufen. `0.0.9` beschreibt den gemessenen Integrationsstand, nicht den
> alten `main`-Stand.

## Mission 08.12.2026 — Audit-Rest abarbeiten

> Scope: die offenen Audit-Punkte aus dem Session-/Workspace-Push. Die
> P1/P2-Produktroadmap unten ist nicht Teil dieses Auftrags und bleibt offen.
> Die Änderungen dieser Mission werden mit dem aufgelösten Merge lokal
> committed; Push und PR sind nicht Teil dieses Auftrags.

- [x] **Session-Lifecycle, Workspace-Registry und Push abschließen.** Archive,
  Restore, Delete, 30-Tage-Purge, sichtbare Fristen, Mission-/Job-Guards und
  die Workspace-Registry sind implementiert, getestet und auf dem Branch
  veröffentlicht (`e7b0786`, `1ed5ba3`, `92929cf`).
- [x] **Restliche Session-Aktivprüfungen zentralisieren.** `dispatch`,
  `factory-tool`, `release-service`, Intake-Route und Flow-Validierung nutzen
  jetzt `assertSessionActive`; Codes, Feldtexte und `feld: 'sessionId'` bleiben
  kompatibel. `swarm-service` nutzt die objektbasierte Variante
  `assertSessionObjectActive` auf der injizierten Session; ein DB-Re-Read
  würde die Service-Grenze und die Tests ohne DB brechen. Der Guard markiert
  seine Fehler, damit die Flow-Route Infrastrukturfehler nicht als 400
  verschluckt. Abnahme: `hierarchy` 48/48, `session-api` 38/38,
  `session-lifecycle` 29/29, `release-local` 22/22, `intake` 54/54.
- [x] **Session-API-Daemon und Release-Test räumen ihre Prozesse/Tempdaten auf.**
  Der Session-API-Daemon wird per Windows-`taskkill /T` bzw. POSIX-
  Prozessgruppe beendet; `release-local` wartet vor `closeDb` auf seine
  Hintergrundarbeit und entfernt `.release-local` mit Retry. Beleg: zwei
  aufeinanderfolgende isolierte Gate-Läufe **362/362 PASS**, 0 FAIL,
  0 not_run (81,3 s / 69,0 s), danach keine `.session-api`-,
  `.release-local`-, `.hierarchy`- oder `.intake`-Reste und keine isolierten
  Node-Prozesse.
- [ ] **Generischer Windows-Runner-Enkelprozess bleibt offen.** Ein normal
  beendeter Suite-Prozess kann Enkel ohne sicher zuordenbare Parent-PID
  hinterlassen; die Suiten beenden nur ihre eigenen bekannten Bäume. Dafür
  fehlt ein Windows Job Object oder ein nativer Wrapper. Das ist fehlende
  Arbeit, keine Host-Grenze: der Host kann Job Objects, der Runner nutzt sie
  nicht.
- [x] **Archivdatum nur noch aus einer Formatter-Quelle.** `fmtArchive()` in
  `factory/ui/format.js` speist Chronik und Session-Zeile; der lokale
  `archivedMeta()`-Duplikatpfad ist entfernt. `build:ui`, `l4-selectors`
  12/12 und `ui-ids` 29/29 grün.
- [ ] **Echten Pointer-Pfad für Restore/Delete belegen.** DOM/API sind grün;
  der Preview-Pointer war auf diesem Host global wirkungslos. Ein echter
  Chromium-/Playwright-Lauf mit Mausklick und Screenshot fehlt. Das hängt an
  der Preview-Umgebungsgrenze dieses Hosts, nicht an fehlender Produktlogik;
  die Handler selbst sind über die DOM-/API-Suiten belegt.


## P0 — Integration abschließen

- [x] **Drei Merge-Konflikte echt auflösen, nicht seitenweise überschreiben.**
  Server bleibt modular; Session-, Freigabe-, Contract- und Reasoning-Routen
  liegen in den Routenmodulen. Skill-Spezialisierungen liegen in
  `factory/lib/skills/*`, die Barrel-Datei bleibt schlank. Store, Doku-Anker,
  Suitenliste und Todo sind zusammengeführt.
- [x] **Integrationsbranch verifizieren.** `test:docs`, `test:session-lifecycle`,
  `test:reasoning`, `test:key-pool`, `test:skills-specialization`, `test:guild`,
  `test:contract:plan`, `test:intake`, `test:release:local`, `test:models`,
  `test:sessions` und `build:ui` sind auf dem Branch gelaufen; das Gate meldet
  **378/378 PASS**. Wandzeiten stehen im Messblock, nicht als Momentaufnahme hier.
- [x] **Doku-Wahrheit nachziehen.** 124 Module, 45 UI-Module, 8 Einstiege;
  Release-Größen und Server-Anker stimmen wieder. Keine 107/43-Zahlen mehr.
- [x] **Atomar pushen.** Der Integrationsbranch wurde mit einem Push
  veröffentlicht (`0bfdd40`), ohne PR. WIP-Backup und die alten Feat-/Fix-
  Branches sind remote und lokal entfernt; es bleiben `main` und der
  Integrationsbranch.
- [x] **Audit und Nachbesserung.** Drei unabhängige Audits; Findings zu
  Session-Token, Hard-Delete, UI-Zustand, Testzahlen und Doku wurden behoben und
  nachgeprüft. Der letzte Audit hatte keinen Code-Blocker mehr.

## P0 — Gate-Budget: erledigt

- [x] **Gate stabil, ohne Zufallsrot durch den Host.** Der schnelle Pool bleibt
  unter 60 s. Die drei schweren Kerntests (`mission`, `releaseLocal`,
  `progression`) laufen seit dem 08.12.2026 als **separierter** serieller
  Block danach, ohne Wanduhr, aber mit denselben Erwartungen und im selben
  Gate. Auf Windows/FX-6300: **378/378 PASS, 0 FAIL, 0 not_run**; Wandzeiten
  und der separierte Anteil stehen ausschließlich im Messblock.
- [x] **Gate-Erwartungen und Suitenliste synchron.** Neue Suiten bleiben nur
  dann im Gate, wenn ihre Laufzeit belegt ist; `guild` (18 s),
  `session-lifecycle` und `reasoning` laufen in der Tiefenabnahme.

## P1 — Produkt offen

- [ ] **S3: benannte Pools mit eigenem Gewicht je `(Pool, Modell)`.**
  Heute gibt es keine benannten Pools mit eigenem Modellgewicht. Abnahme:
  Schema, Router-Auswahl, API und ein deterministischer Test mit zwei Pools und
  unterschiedlichen Gewichten.
- [ ] **`model_scores` zählt Provider-Versuche statt Job-Erfolge.**
  Die Gilde liest daraus ihren Score, deshalb ist die Zahl heute keine
  Job-Erfolgsquote. Erst die Zählung auf terminale Job-Ergebnisse umstellen,
  danach Pool-UI und Kalibrierung darauf aufbauen.
- [ ] **`prepareMissionRelease` blockiert den Event-Loop unter `missionLock`.**
  `spawnSync('git', …)` läuft im Lock und kann mehrere 30-s-Timeouts
  hintereinander blockieren, im `autonomous`-Modus inklusive `git push`.
  Abnahme: Git-Aufruf aus dem Lock heraus oder asynchron mit Gesamtbudget; ein
  Test belegt, dass der Lock während des Git-Laufs nicht den Event-Loop hält.
- [ ] **RPM-Fenster bei legitimen Wellen über 100 Aufrufe/Minute.**
  Nach einem 5-s-Warteversuch endet der Lauf mit Exit 3, obwohl das Fenster
  60 s lang ist. Abnahme: eigener Test für eine Delegationswelle über 100
  Aufrufe/Minute, die innerhalb des Fensters wartet statt abzubrechen.
- [ ] **Embeddings und Vektorsuche fehlen.** Es gibt keine Embedding-Pipeline,
  keine Vektorsuche und kein Rerank. Nicht als erledigt markieren, solange nur
  Keyword- und Score-Routing existiert.
- [ ] **Kein visueller Chromium-Nachweis.** UI-Build und DOM-Tests sind grün,
  aber die Bühne, das Konfigurationsfenster und die mobilen Zustände wurden auf
  diesem Host nicht im Browser gesehen. Chromium scheitert hier an
  `libglib`; Abnahme bleibt ein echter Browserlauf mit Screenshot und
  Interaktionsprotokoll.
- [ ] **Crash- und Parallelitätsnachweise fehlen.** Kein Test killt den Prozess
  per `SIGKILL` mitten im Rename und prüft die Journal-Reihenfolge; kein Test
  startet zwei `apply`-Prozesse gleichzeitig auf demselben Root. Das Lock lehnt
  den zweiten Lauf ab — mehr ist nicht belegt.
- [ ] **Skill-Live-Outjob nicht belegt.** Parser und Anwendung auf Fixtures sind
  getestet; `collectAgentSkillOutjobContext`, `buildSkillOutjobMessages` und
  `applyOutjobSkillResult` mit echtem Provider und echten Kosten fehlen als
  Live-Abnahme.
- [ ] **Skill-Eskalation und Fehlermuster-Bias fehlen.** Der Altstand schmiedet
  bei Stagnation/negativem XP Arbeitsweise-Skills (`is_workstyle`) und fuehrt
  persistente `agent_pattern_bias`-Strafen samt Prompt-Injektion. Beides ist
  bewusst nicht portiert und muss entweder als eigenes Paket kommen oder
  ausdruecklich als „nicht gewollt“ gestrichen werden; es darf nicht aus dem
  Dokument verschwinden.

## P2 — Roadmap, ausdrücklich nicht beauftragt

- [ ] **Adaptive Compression und Embedding/Rerank** als zusammenhängender
  Ausbau, erst nach Embedding-Pipeline und belastbarer Job-Erfolgsquote.
- [ ] **Persistente Office-/Projektionsschicht** für Arbeitsstände, nicht nur
  für laufende Jobs. Braucht ein eigenes Datenmodell und eine
  Wiederherstellungsprobe.
- [ ] **Echte Provider-Kalibrierung** der Gewichte und Reasoning-Stufen. Bis
  dahin bleiben Stub- und Heuristik-Ergebnisse ausdrücklich keine
  Qualitätsaussage über ein Modell.

## Arbeitsregeln für diesen Stand

- Kein Haken ohne Lauf. Ein Build ist kein Browserbeweis, ein Stub kein
  Providerbeweis, ein Exit 0 kein Nachweis für ungetestete Pfade.
- Keine erfundene Aktivität in der UI. Was leer ist, bleibt leer.
- Keine Secrets in Commits, Logs oder Markdown. NVIDIA-Zugänge bleiben in
  `.agents` beziehungsweise der lokalen Umgebung.
- Kein `git commit`/`push` ohne vorherige Prüfung; Identität immer
  `VANNON091118 <vannon.fs1993@gmail.com>`, Body ausführlich, ohne
  `Generated`, `Co-Authored-By` oder Emoji.

## WIP: Runtime-Auftrag (Capability, Contracts, Handoff, Messung)

- [x] **Strukturierter Handoff (2026-12-08).** `buildHandoff`/`renderHandoff`/
  `delegationHandoff` in `factory/lib/orchestrator/manager.mjs`;
  `delegationReport` ist nur noch Renderer. Envelope trägt Status, Exit,
  Contract-Version, `resultRef`, Evidenz, `clipped`, `omitted`; Event
  `handoff.prepared` mit Mission-Korrelation. Tests in `factory/test/mission.mjs`
  (36 Prüfungen, Sollwert in `suites.mjs`, `nativeSum` 1819).
- [x] **Capability-Resolver (2026-12-08).** `resolveCapabilities` in
  `factory/lib/tools/defs.mjs` liefert Rolle/Phase/Contract → sortierte
  Tool-Menge; `toolDefsFor(role, {contract})` filtert den Prompt, `execTool`
  prüft dieselbe Menge nach den Rollen-Guards und wirft `capability_denied`.
  Phase aus `contract.phase`/`status`; Version läuft als Feld durch. Events
  `capability.resolved` (Modellaufruf) und `capability.denied` (Sperre).
  Tests: `factory/test/tool-calls.mjs`, 40 PASS-Zeilen.
- [x] **Projekt-Contracts / JSON-Schema (2026-12-08).** `factory/lib/domain/project-contract.mjs`
  findet `<workspace>/contracts/project.contract.json`, parst `schemaVersion`
  und validiert gegen versionierte JSON-Schemas (v1/v2) ohne neue Dependency.
  `orchestrator.mjs` liest keinen festen Pfad mehr; der Factory-Katalog ist nur
  Fallback. `contract_resolve` nennt Quelle, Schema-Version und Fallback;
  unbekannte Version, unbekanntes Schema und ungültige Daten sind getestete
  Fehler. Fixtures: `factory/test/fixtures/contracts/project-a|project-b`;
  `test:contract:plan` 36/36.
- [x] **Parallele Reads (2026-12-08).** `factory/lib/llm/tool-calls.mjs` bündelt
  unabhängige Reads, schreibt Ergebnisse in Call-Reihenfolge zurück und lässt
  einen Read-Fehler die anderen nicht verlieren; Writes/Seiteneffekte sind eine
  serielle Barriere. `test:tool-calls` 40 PASS-Zeilen.
- [x] **Zeitmessung je Stufe (2026-12-08).** `emitStage` in
  `lib/events/emit.mjs` schreibt `stage.timing` (job-/session-korreliert) für
  `queue_wait`, `prompt_build`, `provider_call`, `tool`, `handoff`,
  `contract_resolve`, `validation`. Benchmark `npm run benchmark:prompt`
  (Prompt-Bytes/Aufbauzeit voll vs. gefiltert, N=500) und
  `--events <db>` für die Stufen-Tabelle. Test: `tool-calls.mjs` (39 Zeilen).
  Vollbeleg: `npm run benchmark:stages -- --db <pfad>` fährt einen echten Job
  (pump/runJob, fetch-Stub am `chat()`-Aufrufpunkt). Lauf 2026-12-08: Job
  `complete`/exit 0, alle sieben Stufen mit Events, Stufen-Tabelle aus dem
  SSE/Replay-Pfad (`trace.stream`), Test `factory/test/stage-runtime.mjs`.
- [x] **UI-Event-Klassen und L4-Pipeline (2026-12-08).** `stage.timing`,
  `capability.resolved`, `capability.denied`, `handoff.prepared` und
  `validation` sind eigene Klassen in `factory/ui/scheduler.js` und haben
  unterscheidbare Choreografien; `validation` wird aus der Stage abgeleitet.
  Der Standard-Leitstand `l4-boot.js` nutzt denselben Scheduler, filtert
  `event.replay` und hat eigene CSS-Effekte in `theme-l4.css`. Der
  Trace-Panel rendert `data-event-id`, damit `trace_highlight` den echten
  Ereigniszeilen folgt. Scheduler-Test 13 PASS-Zeilen, inklusive
  L4-Pipeline-Marker; Browser-Beleg: `ui-event-proof.png` mit
  `l4-trace-highlight` an einer Live-Zeile.
- [x] **Reallauf-Benchmark 20+20 (2026-12-08).** `factory/benchmark-live.mjs`
  fährt je 20 gültige Läufe gegen echten Daemon/Provider, identischer Auftrag
  und Limits, Altstand `3aa68d5` über `--root`. Neu: 20/20 `complete`, alle
  sieben Stufen, SSE/Replay bis `job.end`; Basis: 24 Versuche, 23 `complete`,
  erster `waiting`-Versuch ausgewiesen. Rohlogs:
  `factory/benchmarks/live-2026-12-08-final/{new,base,base-attempts}.jsonl`.
  Median neu 28.431,5 ms / 11.525,5 Tokens gegen Basis 37.052,5 ms /
  13.092 Tokens; **beide 95%-CIs enthalten 0** (−2.510…19.255 ms;
  −853…13.728 Tokens) — End-to-End also ausdrücklich **nicht belegt**.
  Deterministisch belegt: `benchmark:prompt --role editor` 2.100 → 1.512 Bytes
  (−28,0 %, N=500); `--role team-lead --baseline <3aa68d5>` 6.770 → 5.610
  Bytes (−17,1 %). Die Aufbauzeit liegt bei `team-lead` mit 1,3 % innerhalb
  des Rauschens und wird nicht als Verbesserung behauptet. Der frühere
  5-Lauf-Vergleich ist
  ersetzt, nicht umgedeutet.

## Agenten-Assets (08.12.2026) — Fantasy-Cast, drei Merkmale, Zustandsbilder offen

- [x] **Paket gebaut.** Fünf Perspektiven × sechs Health-States als PNG
  (`docs/agent-assets/states/`, 384 px), fünf Zustandstafeln und fünf
  Animations-Sheets; Manifest als eine Wahrheit, `build.mjs` für den Neubau.
- [x] **SVG-Kleinkram entfernt.** Rollensiegel an Bühnenknoten und
  Eigentümerplatte, Gilden-Linienikonen in Teamliste, Modell-Pool und
  Level-Popup. `factory/test/graph.mjs` prüft jetzt, dass nichts gezeichnet wird.
- [x] **Porträt-Pool verdrahtet.** 30 Gesichter (`factory/ui/agent-*.png`),
  `factory/ui/cast.js` als einzige Zuordnung. Rolle zuerst, Instanz bei
  Kollision: 12 Agenten pro Room und 30 Gilden-Identitäten ohne Doppelung.
  Bühne, Eigentümerplatte, Forum, Akte, Teamleisten und Gilde lesen den Pool.
  `node factory/test/portraits.mjs` prüft Pool, Dateien und Eindeutigkeit.
- [x] **Cast-Entscheidung: B+.** Die fünf Perspektiven ersetzen die Platzhalter,
  jede aktive Rolle bekommt ein eigenes Gesicht. Die neun Laufzeitnamen
  (Kuro, Aoi, Ren, Sora, Mio, Yui, Nao, Hana, Rin) bleiben — die fünf stiften
  das Gesicht, keinen zweiten Namen im Chat.
- [x] **Fantasy-Cast mit drei Merkmalen.** Alle 30 Porträts neu gezogen:
  fünf Kernfiguren (Sukkubus-Orchestratorin, Schmiedemeister, Uhrwerk-Androidin,
  Teufelsmädchen, Dunkelelfe) und 25 Rollen als Gattungen. `PORTRAIT_MARKS`
  in `cast.js` hält Gattung und drei Merkmale je Gesicht, `CAST.md` ist die
  Lesefassung, das Labor zeigt beides unter dem Bild. `test:portraits` prüft
  drei Merkmale, eindeutige Gattungen und dass kein Paar mehr als eines teilt.
  Redundanz der Vorrunde (vier silberhaarige Anime-Gesichter, drei grauhaarige
  Brillenträger, mehrere schwarze Bobs) ist damit weg.
- [x] **Zustandsbilder im neuen Cast.** 25 Zustände neu gezogen, Idle bleibt das
  Produktionsporträt; `states/`, die fünf Zustandstafeln und die fünf Sheets sind
  neu gebaut. Kein zweites Gesicht pro Figur mehr.
- [x] **Bühne als Raum.** Sechs Situationen aus einem Grundbild abgeleitet
  (`room-*.png`, 1280 × 720), 30 Rollen- und 30 Zustands-Freisteller mit Alpha,
  sechs Requisiten als eigene Ebenen. Labor: gefederte Maskenübergänge statt
  Farb-Fade, Cast-Farbfilter pro Situation, bewegte Requisiten.
  `npm run test:scene` prüft Alpha, Maße, Budget und Referenzen.
- [x] **Produktionsbühne auf den Raum umstellen.** `studio.js` legt
  `.studio-room` als eigene Ebene unter die SVG; Knoten und Kanten stehen
  darüber. Situation aus lokaler Uhr plus Sturm bei `exit !== 0` in den letzten
  90 s. Fehlt das PNG, bleiben die drei SVG-Wäschen, Fenster, Lampe und Katze
  sichtbar; nach einem Fehler wird nach 60 s erneut versucht. Belegt mit
  Screenshot der laufenden Runtime (1440 × 960, `data-room="deepnight"`,
  Rückfall `opacity: 0`) und einem Lauf mit blockierten Raum-PNGs
  (`data-room="fallback"`, 3 Wäschen, 28 Staubpunkte). `test:scene` prüft die
  Verdrahtung statisch.
- [ ] **UX-Lücken aus Audit 4/5.** Traceability pro Pool-Karte (Pfad, Copy,
  „verdrahtet in“), Filter/Suche im 30er-Pool, ein Zustandsweg statt drei,
  Beleg-Block mit geladenen Bildern und Ladezeit, Fokusringe auf allen Buttons.
  Neu aus Audit 5: die aktuelle Situation ist in der laufenden Bühne nirgends
  benannt, und der Wechsel wurde noch nicht live beobachtet.
- [ ] **Produktions-UI im Browser prüfen.** Bühne mit zwei Instanzen derselben
  Rolle, Forum, Akte, Gilden-Sidebar. Die Tests prüfen Markup, nicht Optik.
- [ ] **`test:assets` für States und Sheets.** Aus Audit 1 offen: jede
  Manifest-Datei existiert, hat die angegebene Größe, `frameRect` liegt im
  Sheet. Der Portrait-Pool ist über `test:portraits` abgedeckt, die
  Zustandsbilder nicht.
