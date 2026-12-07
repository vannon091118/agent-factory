# FACTORY — aktuelle Arbeit

Stand: **07.12.2026**, Branch `integration/legacy-factory-migration-2026-12-07`.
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
| `0.0.2` | Session-Lifecycle & Chat | Archiv, Restore, Delete, 30-Tage-Purge, `session_messages`, Verlauf pro Session | `npm run test:session-lifecycle` — 13/13 im WIP |
| `0.0.3` | Factory_tool & Freigaben | Terminal nur nach Freigabe, Grants pro Session/Workspace/`commandKey`, Contract-Anträge, Publish-Block | `session-lifecycle` deckt Freigabe einmal/dauerhaft und Publish-Block ab |
| `0.0.4` | Adaptive Reasoning-Stufe | Ledger, Stufe pro Job, Heuristik nur als Startwert, Overthinking-Strafe | `npm run test:reasoning` — 6/6 im WIP |
| `0.0.5` | Key-Pool | mehrere Keys je Provider, Cap 10, einzelne Keys löschen, leere Overlay-Zeile als Sperre | `npm run test:key-pool` — grün im WIP |
| `0.0.6` | Skill-Spezialisierungen | Design-/Engine-/QA-/Orchestrator-/Atomizer-/Compressor-Kataloge, Telemetrie, Sanitizer | `npm run test:skills-specialization` — 3/3 im WIP |
| `0.0.7` | Gilde & Progression | Modell-/Provider-Identitäten, sechs Team-Slots, XP aus Ledger, Gilden-Pool | `npm run test:guild` — 35/35; `test:progression` nicht vollständig grün |
| `0.0.8` | Modularer Server | Server in `server/routes/*` und `server/shared.mjs` geteilt, neue Routen statt Monolith | statischer Import-/Doku-Check auf `main` |
| `0.0.9` | Doku- & Testgate | Doku-Anker, Modulzählung, Gate-Suiten, Messblock | `npm run test:docs` auf `main` grün: 115 Module, 45 UI-Module |

> Die Nachweise für `0.0.2` bis `0.0.6` kommen aus dem WIP-Branch. Sie sind
> **keine** Abnahme des Integrationsbranchs, solange der Merge nicht abgeschlossen
> und die Läufe dort nicht wiederholt sind. `0.0.9` beschreibt den Stand auf
> `main`; nach dem Merge müssen Modulzahl und Anker neu gezogen werden.

## P0 — Integration abschließen

- [ ] **Acht Merge-Konflikte echt auflösen, nicht seitenweise überschreiben.**
  Betroffen: `docs/ARCHITEKTUR.md`, `factory/lib/skills.mjs`, `factory/server.mjs`,
  `factory/test/docs-architektur.mjs`, `factory/test/suites.mjs`,
  `factory/test/ui-ids.mjs`, `factory/ui/store.js`, `todo.md`.
  Der Server bleibt modular; Session-, Freigabe-, Contract- und
  Reasoning-Routen werden in die vorhandenen Routenmodule portiert. Die
  Skill-Spezialisierungen kommen in `factory/lib/skills/*`, nicht als
  Monolith zurück.
- [ ] **Integrationsbranch verifizieren.** Auf dem aufgelösten Branch:
  `npm run test:docs`, `npm run test:session-lifecycle`, `npm run test:reasoning`,
  `npm run test:key-pool`, `npm run test:skills-specialization`,
  `npm run test:guild`, `npm run test:contract:plan`, `npm run test:intake`,
  `npm run test:release:local`, `npm run build:ui` und ein vollständiger
  Gate-Lauf. Zahlen nur aus dem tatsächlichen Lauf übernehmen.
- [ ] **Doku-Wahrheit nachziehen.** Modulzahl, UI-Module, Server-Anker und
  Größenangaben nach dem Merge neu messen; keine alten 107/43-Zahlen auf dem
  115/45-Baum stehen lassen.
- [ ] **Atomar pushen.** Ein Commit mit vollständigem Body, Identität
  `VANNON091118 <vannon.fs1993@gmail.com>`, kein PR. Vorher `git status` und
  `git diff --cached` prüfen; keine Screenshots, keine Secrets.
- [ ] **Audit und Nachbesserung.** Mindestens ein unabhängiger Audit-Lauf gegen
  den Integrationsstand; Findings beheben und den betroffenen Check wiederholen.

## P0 — Gate-Budget und Intake-Flake

- [ ] **Gate unter 60 Sekunden mit vier Workern stabil machen.**
  Ist-Stand: Mit drei Workern **419/419 PASS**, aber **60,3 s** — 0,3 s über
  Budget. Mit vier Workern startet der Intake-Daemon unter Last nicht innerhalb
  der 12-Sekunden-Wartezeit; `route.server_up` fällt, 13 Prüfungen laufen nicht.
  Nicht das Budget still erhöhen. Erst messen, ob Daemon-Start, Wartezeit oder
  Worker-Zahl die Ursache ist; dann eine Änderung mit Wiederholungslauf.
  Abnahme: **drei aufeinanderfolgende Vier-Worker-Läufe** unter 60 s, alle
  Erwartungen erreicht, keine `not_run`-Zeilen.
- [ ] **Gate-Erwartungen und Suitenliste synchron halten.** Neue Suiten
  (`session-lifecycle`, `reasoning`, `key-pool`, `skills-specialization`) nur
  dann ins Gate, wenn ihr Budget und ihre Laufzeit belegt sind; sonst bleibt
  der Tiefenlauf der richtige Ort.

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
