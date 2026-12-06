# Auftrag: FACTORY Cozy-Anime-Büro an die echte Runtime binden

Du arbeitest im lokalen Repository `agent-factory`. Du bist der einzige Agent. Implementiere direkt. Kein Konzeptpapier, kein zweites Demo-Dashboard, kein Commit, kein Push, keine Secrets anfassen.

Die visuelle Referenz ist die HTML-Vorlage „FACTORY — Cozy Anime Büro Leitstand“ (und, falls vorhanden, `factory/ui/Target_version/`). Die technische Wahrheit ist die modulare UI unter `factory/ui/` plus `factory/server.mjs` und `factory/lib/`. Ersetze die App nicht durch eine monolithische HTML-Datei. Bestehende Funktionen, die die Vorlage noch nicht zeigt, bleiben erhalten.

## Verifizierte Verträge (Stand dieses Repos, nicht raten)

UI-Module: `factory/ui/index.html`, `app.js`, `core.js`, `graph.js`, `panels.js`, `config.js`, `release.js`, `format.js`, `theme.css`. Der Server liefert `/`, `/ui.css`, `/ui.js`, `/ui/*.js`.

Routen in `factory/server.mjs` (alle nutzen, keine parallelen erfinden):

- `GET /api/health` `GET /api/runs` `GET /api/status` `GET /api/workspaces`
- `GET|POST /api/agents` plus vorhandene Retire-Route, falls sie im File noch existiert — sonst nicht erfinden, im Code nach `retire` suchen
- `GET /api/routing` `GET /api/model-scores` `GET /api/capabilities` `POST /api/capabilities/refresh`
- `GET|POST /api/sessions` und die vorhandenen Session-Unterrouten (`/:id`, close, swarm), wie sie im Server wirklich stehen
- `GET|POST /api/missions` und vorhandene `/:id`, `PATCH`, `resume`
- `GET|POST /api/releases/config` `GET /api/releases` `POST /api/releases/prepare` plus `GET /api/releases/:id` und `POST /api/releases/:id/approve`, falls vorhanden
- `GET|POST /api/roles` `POST /api/roles/:name/mode`
- `GET /api/trace?limit=` `GET /api/events` (SSE)
- `POST /api/jobs` `GET /api/jobs/:id` `POST /api/jobs/:id/message` `POST /api/jobs/:id/cancel` `POST /api/jobs/:id/release`
- `GET|POST /api/board` `POST /api/board/:id/comments` `POST /api/board/:id/fetch` `POST /api/board/:id/read` `POST /api/board/:id/close`
- `GET /api/config` `GET /api/providers` `POST /api/config/provider` `POST /api/config/key` `DELETE /api/config/key/:name` `POST /api/config/test` `POST /api/config/models/fetch` `POST /api/config/models` `POST /api/config/models/remove`

Mutierende `/api/`-Routen laufen über `requireSameOrigin`. Browser-Fetches same-origin, bestehende Helfer in `core.js` wiederverwenden. Kein SQLite aus dem Browser.

### Felder, die schon existieren

`jobFromRow()` in `factory/lib/records.mjs` liefert bereits `parentId`, `provider`, `replacesJobId`, `state`, `status` (getrennt), `sessionId`, `agentId`, `key`, `error`, `usage`, `contextBytes`, `threadId`.

`status()` in `factory/lib/orchestrator.mjs` mappt `jobs` auf ein kurzes Objekt und lässt `parentId`, `provider`, `replacesJobId` weg. `running` ist nur die erste ID. `runningJobs` und `waitingJobs` sind `{ id, role, startedAt }[]`. Queue ist die Zahl der `queued`-Jobs. Die Jobliste ist `LIMIT 50`. Details über `GET /api/jobs/:id` (volles `jobFromRow`, inkl. `task`/`context`/`result` — nicht unnötig in die Statusliste kippen).

`status.board` zählt `delivered`, `fetched`, `seen`, `done`, `pings`, `threads`, `open`. `done` ist `answered_at IS NOT NULL`. Es gibt keinen Receipt-State namens `answered`.

`threadFromRow`: kein separates `body`. Der Ursprungstext ist `comments[0].body`. `mentions` ist ein Array. `receipts[role]` hat `deliveredAt`, `fetchedAt`, `seenAt`, `answeredAt`. `pings[].state` ist `done | seen | fetched | open`.

`agentFromRow`: Lifecycle ist `state` (`active` / retired). Arbeitszustand liegt in `agentStatusFromRow`: `state`, `summary`, `jobId`, `openTasks`. Nicht zusammenwerfen. `status().agents` filtert bereits auf `state === 'active'`. `status().statuses` ist die Statusliste.

Trace (`factory/lib/trace.mjs`): `{ id, t, type, ...data }`. SSE: `event: ready`, dann `data: <json>`, Kommentar-Pings `: ping`. Deduplizieren über `id`. Nicht `kind` oder `time` erfinden.

`messageJob(id, input)` schreibt in `job_inbox` (`id`, `job_id`, `source`, `body`, `created_at`, `consumed_at`). POST-Body ist das, was `messageJob` heute liest — im Code prüfen (erwartet `body`). 202 heißt zugestellt, nicht beantwortet. Antwort nur, wenn die Runtime wirklich einen Turn, Inbox-Consume oder Board-Kommentar erzeugt.

Nutzer auf dem Board ist `main` bzw. der Author, den `boardPost` heute setzt. Keine synthetische Agentenantwort im Live-Modus. Auto-Reply nur, wenn die bestehende Config das wirklich tut.

Sessions: `budgetBytes` und `bytes`, nicht Tokens. Missionen: `goal`, `scope`, `acceptance`, `revision`, `state`, `stage`, `stageIndex`, `stages`, `reports`. Keine Ersatzfelder `title` / `phase` / `progress`, außer du leitest sie sichtbar aus diesen ab.

Keys nie im Klartext in UI, Trace oder Logs. Vorhandene Maskierung behalten.

### Rollen (Disk, `factory/roles/*.txt`)

`atomizer`, `basher`, `code-researcher`, `code-searcher`, `compress`, `crosscheck`, `department-manager`, `distill`, `editor`, `evil-twin`, `export-mapper`, `file-picker`, `function-mapper`, `gate`, `harden`, `harvest`, `kontext`, `orchestrator`, `post-commit`, `preflight`, `publish`, `reason`, `red-team`, `static-analyst`, `synthesize`, `team-lead`, `test-agent`, `thinker`.

Plus alles, was `GET /api/roles` und `state.dynamicRoles` zusätzlich liefern. Keine feste Sechserliste. `mia`, `camilla`, `ren`, `sora` sind Vorlagen-Namen, keine Registry-Rollen — nicht als Live-Agenten erfinden.

## Pflicht-Patch, minimal und rückwärtskompatibel

In `status().jobs` die drei Felder aus `jobFromRow` ergänzen: `parentId`, `provider`, `replacesJobId`. Keinen vollen `task`/`context`/`result` in die Statusliste. `runningJobs` optional um `parentId` erweitern, nur wenn der Delegationsgraph sonst die laufenden Kanten verliert (die 50er-Liste kann den Parent abschneiden).

Wenn der Session-/Job-Chat keine lesbare Historie hat: ein read-only Endpoint auf `job_inbox` plus bereits persistierte Job-Results/Board-Comments. Keine zweite Chat-Datenbank.

## UI

Visuelle Richtung aus der Vorlage, in `theme.css` und die bestehenden Module:

Espresso/Walnuss/Papier, warmes Sonnenlicht, kleine Büroprops (Kaffee, Pflanze, Papier), Factory-Lime `#d7ff3f` nur als Live-Signal. Kein Neon-Cyberpunk, kein SaaS-Grau. `prefers-reduced-motion`: alles bedienbar ohne Animation. Fokusringe bleiben.

Charakterbibliothek, Auflösung nur über **Rolle**, nicht über `agent_…`-ID. Zwei Instanzen derselben Rolle teilen das Gesicht, bleiben aber getrennte Knoten (Name + Kurz-ID). Feste Gesichter nur für Rollen, die wirklich existieren:

- `orchestrator` → Kuro
- `department-manager` → Aoi

Jede andere Rolle: stabile Farbe aus einem Hash der Rollen-ID, eigenes SVG-Icon, das die Aufgabe zeigt (Suche, Test, Gate, Red-Team, Editor, …). Hash darf sich über Reloads nicht ändern. Kein `Math.random` für Identität.

Zustände nur aus echten Daten: Lifecycle `agent.state`, Arbeit aus `statuses[].state` bzw. Job `state` (`queued`/`running`/`waiting`/`blocked`/Exit/`error`). Idle, working, waiting, blocked, failed, complete, retired. Spawn- und Retire-Animation einmal pro Zustandswechsel, nicht pro Frame.

Graph ist die Hauptbühne, keine Kartenliste:

1. Delegation: Kante `parentId` → Kind. Andere Strichart als Post.
2. Board: Mentions, Comments, Receipts. Zustand `open`/`fetched`/`seen`/`done`.
3. Provider: laufender Job an `provider` + maskierten Key, soweit die Daten da sind.

Knotenpositionen nur in `localStorage`. Nicht als Runtime behandeln. Drag per Event-Delegation, Listener nicht pro Render neu binden.

Briefe fliegen nur bei neuem Event (Mention, Comment, Fetch, Read, Answer, Delegation). Dedup über Event- oder Receipt-Zeitstempel. Erneutes `render()` darf denselben Brief nicht noch einmal starten.

Trace-Panel: initial `GET /api/trace`, live `EventSource('/api/events')`. Eine Verbindung, Reconnect mit Backoff, sichtbarer Zustand verbunden / verzögert (Heartbeat-Kommentar oder `heartbeatAgeMs`) / getrennt. Polling höchstens als Fallback, nicht parallel im Sekundentakt. Klick springt zu Job, Agent, Thread oder Release.

Chat, zwei Kanäle, klar beschriftet:

A. Orchestrator-Session. Nachricht an laufenden oder wartenden Orchestrator-/Manager-Job: `POST /api/jobs/:id/message` mit `{ body }`. Anzeige: zugestellt / wartend in Inbox / verarbeitet (consumed bzw. späterer Trace). Kein passender Job: bestehenden Missions-Start mit Session-ID nutzen, nicht einen Spezialisten als Chat-Absender faken.
B. Social Board: `POST /api/board`, Antworten `POST /api/board/:id/comments`. Absender ist `main`, außer ein Agent hat den Kommentar wirklich geschrieben.

Demo-Modus darf weiter existieren und muss als Demo gekennzeichnet sein. Bei API-Fehler niemals Demo-Zahlen als Live zeigen.

Maschinenraum in dem bestehenden Widget/Panels behalten: Jobs (Parent/Child, Exit, Error, Model, Provider, Tokens, Context-Bytes), Missionen, Sessions, Routing/Keys (RPM, Limit, Cooldown, Inflight — nur Felder, die `/api/routing` wirklich liefert), Rollen + Mode, Capabilities vs. Model-Scores, Release (Liste ohne vollen Diff; Diff nur über `GET /api/releases/:id`; Approve nur nach Klick, nie automatisch).

Eine Normalisierungsschicht (z. B. in `core.js` oder `format.js`). UI-Module lesen nicht roh an fünf Stellen unterschiedliche Namen.

## Verifikation

Vorhandene Tests laufen lassen. Ergänze Tests für: `status().jobs` enthält `parentId`/`provider`/`replacesJobId`; Board-Thread ohne Top-Level-`body`, Receipt-State `done` nicht `answered`; Trace-Shape `{id,t,type}`.

Wenn die lokale Runtime ohne Provider-Key nicht spricht: das exakt sagen. Keinen erfolgreichen Modellaufruf erfinden. Ein Mock ersetzt keinen Lauf gegen `node factory/server.mjs` bzw. den vorgesehenen Startweg.

## Abschluss, kurz

Geänderte Dateien, neue Dateien, ergänzte API-Felder, was live hängt, welche Tests mit welchem Ergebnis, was ohne Credentials offen blieb.
