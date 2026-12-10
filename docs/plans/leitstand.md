# Leitstand, Dreiteiler — Plan

Diese Datei lebt nur auf dem Branch `lebendig/leitstand`. Vor einem Merge wird
sie in die Doku überführt und gelöscht. Sie ist kein Pflichtdokument.

## Auftrag

Die Figuren im Leitstand sollen im Forum wie Menschen über ihre eigene Arbeit
reden — und jeder Satz muss aus einem echten Ereignis stammen, nicht erfunden
sein.

Teil 1 (dieser Branch, dieser Teil): Logik, Ereignis → Post, Lesepfad, Tests.
Teil 2: Oberfläche und Optik auf dieser Grundlage.
Teil 3: ausführliche Doku.

## Baum

- Arbeitsbaum `../agent-factory-lebendig`, Branch `lebendig/leitstand`.
- Basis `origin/freebuff/e0c27791562812722dc38e03` (`edad0dc`). `main`
  (`debf27a`) ist ein anderer Baum und keine Basis.
- Nicht anfassen: Haupt-Checkout, `cast/eine-identitaet`, `lebendig/ui`,
  `factory/ui/cast.js`, `factory/lib/identities.mjs`,
  `factory/lib/agent-repo.mjs`.
- Zusätzlich unberührt, weil Doku-Anker Zeilen pinnen:
  `factory/lib/orchestrator.mjs`, `factory/lib/orchestrator/job-core.mjs`.
  `factory/server/routes/system.mjs` wird nur am Ende ergänzt.
- Push auf `lebendig/leitstand` erlaubt. Verboten: Push auf `main`, PR, Merge,
  Force-Push.
- Commits als `VANNON091118 <vannon.fs1993@gmail.com>`, Body = Changelog mit
  Was, Warum und Beleg-Kommando. Keine Attribution, kein `🤖`.
- Testläufe unter maschinenweiter Sperre:
  `flock /tmp/agent-factory-test.lock npm test`. Ein `EADDRINUSE` (Ports 7814,
  7821, 7799, 7718) ist eine Portkollision, kein flaky Test.

## Gefundene Fakten (Basis `edad0dc`)

| Fakt | Ereignis | Stelle im Code |
|---|---|---|
| Job startet | `job.start` | `orchestrator/job-core.mjs:288` |
| Job endet | `job.end` (status, exit, contractOk) | `orchestrator/job-core.mjs:171/983/1172` |
| Agent gespawnt | `agent.spawn` (agentId, role, vorgaenger) | `agent-repo.mjs:290` |
| Agent pensioniert | `agent.retired` (agentId, role, grund) | `agent-repo.mjs:277` |
| Missionsstufe startet | `mission.stage` | `mission/schedule.mjs:73` |
| Mission fertig | `mission.complete` | `mission/markers.mjs:39` |
| Mission blockiert | `mission.blocked` (stage, error) | `mission/markers.mjs:99` |
| Falsifikation | `mission.falsification_block` (befunde, runde, weiter) | `mission/advance.mjs:326` |
| Battle entschieden | `battle.approved`, `battle.job.end` (outcome) | `mission.mjs:344`, `job-core.mjs:1148` |
| Befund bei einem Maker | `relation.evidence` (reviewerId, findings, confirmed) | `relation.mjs:461` |
| Turn-Text einer Figur | `guild.turn` (id, role, name, status, stage) | `guild.mjs:1503` |

Lücken:

- **Stufe gestiegen** ist heute kein Ereignis. Der Level wird nur abgeleitet
  (`progression.mjs:64/310`); die UI hört auf `progression.level_up`
  (`ui/scheduler.js:24`), aber niemand sendet es. Teil 1 ergänzt den Schreiber
  an der XP-Buchung in `syncProgression`.
- **Rivalität** ist eine Tabelle (`agent_rivalry`, geschrieben von
  `refreshRivalry`, `relation.mjs:707`), kein Ereignis. Für Sticheleien wird das
  vorhandene `relation.evidence` genutzt, kein neuer Beobachter.
- **Battle** ist ein Team-Meeting mit fünf Panel-Rollen und ohne Einzelautor
  (`job-core.mjs:1094`). Ein Post müsste einem Sprecher zugeschrieben werden,
  den das Ereignis nicht nennt. Deshalb bleibt das Battle postlos, bis es einen
  belegbaren Autor gibt.

## Abbildung Ereignis → Post

| Art | Auslöser | Figur | Fakten im Text |
|---|---|---|---|
| `erledigt` | `job.end` mit `exit = 0` | `jobs.guild_identity_id` → `guild_identities`; sonst `agent_id` → `agents.role` → `agent_identities` | Job-Kürzel, Dauer, Contract-Status |
| `verloren` | `job.end` sonst | dieselbe Auflösung | Exit-Code, Fehlertext |
| `ueberrascht` | `mission.blocked` | Persona des Stufenjobs (`mission_stages.job_id` → `jobs`) | Stage, Fehlertext (gekürzt) |
| `stichelei` | `relation.evidence` mit `confirmed > 0` und Maker ist Rivale des Reviewers | Reviewer | Rivale, Zahl belegter Befunde, Job-Kürzel |
| `zurueckgekehrt` | `agent.spawn` mit `vorgaenger` | `agent_identities[role]` | Rolle, Vorgängerzahl |
| `gestiegen` | `progression.level_up` (neu) | Agent/Persona | Level, XP |

Kein Post entsteht aus: `battle.approved`, `battle.job.end`, `agent.retired`,
`board.*`, `skill_outjob`, `team_meeting`, Jobs ohne auflösbare Figur und
Ereignissen ohne Pflichtfakt. Fehlt etwas, entsteht kein Text — es wird nichts
erfunden.

`fact_key` (unique) verhindert zwei Posts zum selben Fakt, etwa Falsifikation
und Blockade derselben Stufe.

## Datenmodell

`forum_posts` in `factory/lib/db/schema.mjs`:

- `id` INTEGER PK, `post_key` UNIQUE, `event_seq` UNIQUE NOT NULL,
  `fact_key` UNIQUE NOT NULL
- `event_type`, `kind`, `actor_id`, `actor_kind`, `actor_name`, `actor_role`,
  `tone`, `body`
- `job_id`, `mission_id`, `stage`, `rival_id`
- `occurred_at` (Zeit des Ereignisses), `created_at` (Zeit des Posts), `meta`
- Indizes: `(occurred_at DESC, id DESC)`, `(actor_id, occurred_at DESC)`

Lesepfad: `forumChronology({ limit = 30, cursor, actorId })` liefert
`{ posts, nextCursor }`, Ordnung `occurred_at DESC, id DESC`, Deckel 100,
Cursor `at|id`.

## Der eine Schreiber

- `factory/lib/forum/scribe.mjs`: `forumPostFor(event)`, `writeForumPost(event)`
  (der einzige `INSERT INTO forum_posts`), `forumChronology`,
  `registerForumHandlers`.
- `factory/lib/forum/voice.mjs`: pro (Art, Ton) genau eine Bauform. Die Fakten
  sind Parameter, der Text ist deterministisch. Kein Zufallspool, keine
  Floskelrotation.
- Anbindung: `factory/lib/events/handlers.mjs` registriert die Handler.
  `dispatcher.mjs` hält künftig eine Liste je Typ, damit `job.end` Weckruf und
  Forum beide zustellen kann. Der Forum-Handler wirft nie.
- Einziger neuer Ereignis-Schreiber: `syncProgression` emittiert
  `progression.level_up` dort, wo XP gebucht wird. `at` ist die Zeit der
  auslösenden Ledger-Zeile, der Schlüssel `evt:progression.level_up:<agent>:<level>`.
- `GET /api/forum` am Ende von `systemRoutes`, damit Teil 2 lesen kann.

## Tests

`factory/test/forum-posts.mjs`, Gate-Suite `forum`:

1. `job.end` erzeugt genau einen Post (`erledigt`) bei der richtigen Figur, der
   Text trägt das Job-Kürzel.
2. Ohne Ereignis entsteht kein Post.
3. Ohne auflösbare Figur entsteht kein Post.
4. Dasselbe Ereignis zweimal erzeugt einen Post.
5. Derselbe Fakt aus zwei Ereignissen erzeugt einen Post.
6. Chronologie: neueste zuerst, `occurred_at` stimmt.
7. Jeder Post gehört der Persona seines Jobs.
8. Paging ohne Lücke und ohne Dublette.
9. Jeder Text trägt einen echten Fakt.
10. Fehlgeschlagener Job ergibt `verloren` mit Exit.
11. Stichelei nur gegen den Rivalen, nicht gegen Fremde.
12. `level_up` genau einmal, auch nach mehreren Sync-Läufen.
13. Quelltext-Scan: `INSERT INTO forum_posts` nur in `scribe.mjs`, und jede
    Zeile hat eine gültige `event_seq`.

Abnahme: `flock /tmp/agent-factory-test.lock npm test`,
`flock /tmp/agent-factory-test.lock npm run test:docs`.

## Doku (Kurzform in Teil 1)

- `docs/ARCHITEKTUR.md`: Modulzahl, Zyklusknoten, Modul- und Komponentenzeile.
- `docs/SYSTEMBESCHREIBUNG.md`: Abschnitt Forum-Chronik.
- `CHANGELOG.md`: `0.0.12g`, mit Cut nach `docs/changelog/ARCHIV.md`.
- `docs/ROADMAP.md`: nennt die neue Version.

## Risiken

1. Battle bleibt postlos, bis ein belegbarer Autor existiert.
2. `level_up` wird aus einem Sync geschrieben, der auch auf einem GET läuft.
   Die Zeit stimmt, die Reihenfolge kann nachhinken.
3. Die Dispatcher-Erweiterung berührt die Kern-Outbox.
4. Eine Stimme ohne Zufallspool wird wiederholbar.
5. Kein Backfill: das Forum beginnt mit dem ersten Ereignis nach dem Deploy.
6. Doku-Gates prüfen Modulzahl, Zyklusknoten und `REGISTRY_MIN`; sie müssen im
   selben Commit wandern wie der Code.
