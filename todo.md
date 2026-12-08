# FACTORY — aktuelle Arbeit

Stand: **08.12.2026**, Branch `integration/legacy-factory-migration-2026-12-07` nach dem Merge von `main` (#64).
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
| `0.0.9` | Doku- & Testgate | Doku-Anker, Modulzählung, Gate-Suiten, Messblock | `npm run test:docs` grün: 119 Module, 45 UI-Module; Gate 362/362, Wandzeiten im Messblock |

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
- [x] **Integrationsbranch verifizieren.** Im isolierten Worktree ab
  `1cd8b05` liefen die sechs geforderten Suiten grün: `session-api` 38/38,
  `release-local` 22/22, `hierarchy` 48/48, `intake` 54/54,
  `session-lifecycle` 29/29, `docs-architektur` 57 Anker. Die sechs Suiten
  liefen vor den beiden vollen Gates. Das Gate meldete danach zweimal
  hintereinander **362/362 PASS** (283 schneller Pool + 79 separiert),
  0 FAIL, 0 not_run, in 70,9 s und 69,4 s; nach jedem Lauf waren keine
  Prozesse oder Tempdaten übrig. Nur `intake` brauchte wegen Host-Last die
  längere Daemon-Wartezeit.
- [x] **Doku- und Testwahrheit nachziehen.** 119 Module, 45 UI-Module,
  5 Einstiege, 57 Doku-Anker; `store.js` steht mit 1425 Zeilen im Dokument,
  das Gate-Soll mit 79 separierten Checks. `release-local` und `intake`
  warten auf Hintergrundarbeit bzw. Daemon-Start, statt Tempdaten oder
  flackernde Verbindungen zu hinterlassen. Keine 107/43-Zahlen mehr.
- [x] **Kein Push in diesem Abschluss.** Der Branch bleibt lokal;
  `origin/integration/legacy-factory-migration-2026-12-07` steht auf
  `92929cf`, der lokale Branch ist ahead. Der alte Push-Hinweis `0bfdd40` ist
  Historie, kein Nachweis für diesen Merge.
- [x] **Audit und Nachbesserung.** Drei unabhängige Audits; Findings zu
  Session-Token, Hard-Delete, UI-Zustand, Testzahlen und Doku wurden behoben und
  nachgeprüft. Der letzte Audit hatte keinen Code-Blocker mehr.

## P0 — Gate-Budget: erledigt

- [x] **Gate stabil, ohne Zufallsrot durch den Host.** Der schnelle Pool bleibt
  unter 60 s. Die drei schweren Kerntests (`mission`, `releaseLocal`,
  `progression`) laufen seit dem 08.12.2026 als **separierter** serieller
  Block danach, ohne Wanduhr, aber mit denselben Erwartungen und im selben
  Gate. Erwartung nach dem Merge: **362/362 PASS, 0 FAIL, 0 not_run**;
  Wandzeiten und der separierte Anteil stehen ausschließlich im Messblock.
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
