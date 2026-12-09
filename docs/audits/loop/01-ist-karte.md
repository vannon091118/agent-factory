# Loop-Ist-Karte — Snapshot `debf27a5`

**Stand:** 2026-12-09
**Art:** P0, read-only. Keine Codeänderung, kein Git, kein Test außer der Charakterisierung.
**Primärquellen:** `factory/lib/orchestrator.mjs`, `factory/lib/guild.mjs`, `factory/lib/relation.mjs`,
`factory/lib/domain/transitions.mjs`, `factory/lib/mission/stages.mjs`.
**Unterstützend gelesen:** `orchestrator/manager.mjs`, `orchestrator/heartbeat.mjs`,
`orchestrator/prompt.mjs`, `events/handlers.mjs`, `orchestrator/api.mjs`, `dispatch.mjs`,
`escalations.mjs`, `domain/escalation.mjs`, `self-repair.mjs`, `db/schema.mjs`, `db/connection.mjs`.
**Snapshot:** `debf27a5` laut Auftrag. Der Hash wurde nicht per Git geprüft, weil Git ausgeschlossen war.

**Nachtrag 09.12.2026 (B2/B3/B4/B5):** Der Snapshot unten ist historisch. Aktuell
gibt es einen Kind-End-Wake über die Outbox (`job.end`/`manager.wait`),
Heartbeat nur für Timeout und Neustart; Reparaturen laufen über `dispatchJobs`;
`escalate` ist der einzige Eskalationsschreiber und pro Mission+cause bzw.
Job+cause idempotent. B5 hat die Test-Sandbox aus `self-repair.mjs` nach
`self-repair/test-exec.mjs` verschoben; die Reparatur bleibt, reine Verschiebung.
B5b hat `runJob`/`pump` nach `orchestrator/job-core.mjs` gezogen und den
Zustand nach `orchestrator/state.mjs`; `createJobCore({ state, work })` ist der
Kontext. Das ist keine reine Verschiebung, die Funktionskörper und die
Trace-Reihenfolge sind unverändert, die Exporte von `orchestrator.mjs` sind
namensgleich. Maßgeblich ist `docs/ARCHITEKTUR.md`.

---

## 1. Zustandsautomat

`factory/lib/domain/transitions.mjs` ist der einzige Schreiber für `jobs.state`.
`UPDATE jobs SET state` kommt im Produktionscode **nicht** vor, nur in Tests.
Jeder Übergang läuft über `transition(jobId, event, patch, opts)` mit CAS auf
`(state, state_version)`.

**Zustände (9):** `queued`, `running`, `waiting`, `complete`, `failed`, `blocked`,
`cancelled`, `complete_with_errors`, `retired`.

**Terminal (6):** `complete`, `failed`, `blocked`, `cancelled`,
`complete_with_errors`, `retired`. Ein terminaler Job wird nicht wiederbelebt;
eine Reparatur ist ein neuer Job mit `replaces_job_id`.

| Event | von | nach |
|---|---|---|
| `claim` | `queued` | `running` |
| `start` | `queued`, `running` | `running` |
| `wait` | `queued`, `running` | `waiting` |
| `resume` | `waiting` | `queued` |
| `requeue` | `running` | `queued` |
| `finish` | `running` | Ziel im Patch (terminal) |
| `block` | `queued`, `running`, `waiting` | `blocked` |
| `cancel` | `queued`, `waiting` | `cancelled` |
| `crash` | `running` | `failed` |

**Ablehnungsgründe:** `unknown_job`, `terminal_state`, `illegal_transition`,
`stale_state`, `stale_version`, `cas_lost`. Ein verlorener CAS ist ein Fakt,
kein Fehler; der Aufrufer darf nicht blind weiterschreiben.

**Bedeutung für den Umbau:** Der Automat ist nicht PoC. Er ist die stabile
Naht, an der der Loop-Umbau ansetzen darf. Wer hier einen zweiten Schreiber
einführt, bricht die einzige Garantie, die heute schon trägt.

---

## 2. Job-Lebenszyklus (der heutige Loop)

1. `pump()` nimmt `queued`-Kandidaten, prüft Abhängigkeiten, Workspace-Lock und
   Whitelist, claimt per CAS nach `running`, setzt Lease und startet `runJob`.
2. `runJob` baut Prompt und Route, ruft das Modell, prüft den Contract.
3. Ist der Job ein Manager (`MANAGER_ROLES`) und hat **aktive** Kinder:
   - `job_waits` wird mit `rounds + 1` geschrieben,
   - `transition(job, 'wait')` → `waiting`,
   - `markManagerIdle` setzt den Agentenstatus auf idle,
   - `wakeParent(job.id, 'child_end')` prüft die Race: das letzte Kind kann
     zwischen Contract und Wartezustand terminal geworden sein,
   - der Worker wird freigegeben.
4. Ein Kind endet terminal: `runJob` ruft `wakeParent(job.parentId, 'child_end')`.
5. `wakeParent` (`orchestrator/manager.mjs:138`):
   - Parent muss `waiting` sein,
   - `activeChildren(parentId)` muss leer sein,
   - `queueBlockedRepairs` darf genau eine Reparatur einordnen; dann bleibt
     der Parent `waiting`,
   - sonst `transition(parent, 'resume')` → `queued`, Trace `manager.wake`,
     `setImmediate(pump)`.
6. Der Parent resumiert, bekommt den Handoff der terminalen Kinder und
   entscheidet: weiter delegieren, abschließen oder blocken.
7. Ein Manager darf nicht `complete` liefern, wenn ein direktes Kind
   fehlgeschlagen ist (`childFailureReason`). Ein `complete` ohne Kind ist ein
   Contract-Fehler.
8. Rundenlimit: `maxDelegationRounds` (Default 3, hart max 10). Beim Erreichen
   endet der Job `blocked` mit Exit 96.
9. Terminal: `transition(finish)`, `releaseLease`, `releaseWorkspaceLock`,
   `wakeParent`, `pump` für den nächsten Job.

**Wartezustand ist kein Worker.** Ein wartender Manager belegt keinen der
`maxWorkers` (Default 3). Das ist die zentrale Kapazitätsregel des Loops.

---

## 3. Wake-Pfade — zwölf Aufrufer, ein Ziel

Alle Weckrufe gehen durch `wakeParent(parentId, source)` in
`orchestrator/manager.mjs:138`. Der Guard ist überall derselbe: Parent
`waiting` **und** keine aktiven Kinder.

| # | Quelle | Call | Auslöser |
|---:|---|---|---|
| 1 | `orchestrator/job-core.mjs` `runJob` | `wakeParent(job.parentId, 'child_end')` | Kind terminal (Normalfall) |
| 2 | `orchestrator/job-core.mjs` `runJob` | `wakeParent(job.id, 'child_end')` | Race: letztes Kind endet vor dem Wartezustand |
| 3 | `orchestrator/job-core.mjs` `runJob` catch | `wakeParent(job.parentId, 'child_end')` | Job ist mit Fehler beendet |
| 4 | `orchestrator/job-core.mjs` `blockQueuedJob` | `wakeParent(row.parent_id, 'child_end')` | Job vor dem Start blockiert |
| 5 | `orchestrator/job-core.mjs` `pump` | `wakeParent(row.parent_id, 'child_end')` | Unsafe-Job blockiert |
| 6 | `orchestrator/job-core.mjs` `pump` | `wakeParent(job.parent_id, 'child_end')` | Whitelist blockiert eine Rolle |
| 7 | `orchestrator.mjs` `init` | `wakeParent(wait.job_id, 'restart')` | Neustart mit wartendem Parent |
| 8 | `events/handlers.mjs:37` | `wakeParent(job.parent_id, 'event.job.end')` | Outbox-Zustellung `job.end` |
| 9 | `orchestrator/heartbeat.mjs:63` | `wakeParent(job.parent_id, 'timeout')` | Delegations-Wartezeit überschritten |
| 10 | `orchestrator/heartbeat.mjs:78` | `wakeParent(job.id, 'heartbeat')` | Takt: Parent wartet, kein aktives Kind |
| 11 | `orchestrator/api.mjs:107` | `wakeParent(id, 'user_message')` | Nutzernachricht an wartenden Job |
| 12 | `orchestrator/api.mjs:190` | `wakeParent(row.parent_id, 'child_end')` | Abbruch eines Kindes |

**Beobachtung:** Es gibt drei gedachte Pfade gleichzeitig — den schnellen Pfad
aus `runJob`, die Event-Outbox und den Heartbeat. Sie sind heute absichtlich
redundant: der schnelle Pfad ist die Latenz, die Outbox fängt verlorene
Zustellungen, der Heartbeat fängt Neustarts. `wakeParent` ist durch den
`waiting`-Guard und den `resume`-CAS idempotent; ein zweiter Aufruf gibt
`false` zurück. Diese Idempotenz ist die einzige Garantie gegen Doppel-Resume.
Der Charakterisierungstest pinnt sie.

**Nicht idempotent ist die Reparatur:** `queueBlockedRepairs` verhindert
Doppel-Reparaturen über `replaces_job_id`, nicht über einen eigenen
Dedupe-Key. Das ist heute korrekt, aber nur solange der Parent `waiting`
bleibt.

---

## 4. Eskalation — drei Bedeutungen, ein Gate

### 4.1 Tabelle `escalations` (Mensch entscheidet)
- Schreiber: `lib/escalations.mjs:64` `escalate`, `:123` `resolveEscalation`.
- Pflichtfelder: `cause`, `evidence`, `owner`, `nextAction`; `severity` ist
  `low|normal|high|critical`. Ohne diese Felder wirft der Schreiber
  `escalation_invalid` (`domain/escalation.mjs:10`).
- Idempotenz: pro `(mission_id, cause)` oder `(job_id, cause)`; der offene
  Fall wird zurückgegeben (`created: false`). `escalate` ist der einzige
  Schreiber; die manuellen Doppel-SELECTs im Orchestrator sind entfallen.
- Auflösen ist ein CAS auf `state='open'`; ein zweiter Aufruf ändert nichts.
- Event: `escalation.open` in derselben Transaktion wie der Fall.

### 4.2 `relation.escalation` (Fokus-Stufe 0–3)
- `lib/relation.mjs:332` `escalationForFocus(focus)`.
- Fokus entsteht aus `reported/confirmed/severity/threshold` je Reviewer.
- `requestedChecksFor(escalation)` liefert 0–3 Prüfungen.
- Gelesen von `relationSnapshot`, `contextDirective`, `skills/match`.
- Das ist **keine** Tabelle und **kein** menschlicher Fall. Es ist
  Prüfdruck.

### 4.3 `weighting.ESCALATION` (Metrik-Schwellen)
- `lib/weighting.mjs:186`: 7 Kennzahlen mit `warn/escalate/fail`.
- `escalationLevel(metric, value)` liefert `ok|warn|escalate|fail`.
- Gelesen von `routing/metrics.mjs` und `report-weights`.
- Zwei Kennzahlen haben **keinen Verbraucher**: `errorPressure`,
  `contractRetries`. Eine Schwelle ohne Verbraucher ist Doku.

### 4.4 Missions-Gate `plan-review`
- `mission/stages.mjs` Stufe 2: `evil-twin` falsifiziert den Plan.
- `verdict: block` hält den Plan auf; die offenen Punkte gehen als neue
  Planungsrunde zurück. Das ist ein **Gate**, keine Zeile in `escalations`.
- `mission/markers.mjs` und `mission/advance.mjs` heben bei Stall/Block
  echte `escalations`-Fälle.

**Befund:** Das Wort „Eskalation" bezeichnet heute drei verschiedene Dinge
plus ein Gate. Ein neuer `escalate()`-Pfad darf nicht die vierte Bedeutung
danebenstellen.

---

## 5. Dispatch

**Hierarchie** (`domain/hierarchy.mjs:20`):
- `orchestrator` → `department-manager`, `thinker`, `atomizer`
- `department-manager` → `team-lead`, `red-team`, `static-analyst`, `evil-twin`
- `team-lead` → `code-researcher`, `code-searcher`, `editor`, `crosscheck`,
  `test-agent`, `static-analyst`, `compress`, `evil-twin`, vier Git-Rollen
- `evil-twin` → `code-researcher`, `code-searcher`, `static-analyst`

`MANAGER_ROLES` ist exakt diese Schlüsselmenge. `WRITE_ROLES = {'editor'}`.
`main` ist keine Managerrolle und steht in keiner Kante.

**`dispatchJobs`** (`dispatch.mjs:211`) ist der einzige Manager-Pfad:
- nur `MANAGER_ROLES` dürfen aufrufen,
- Parent muss aktiv (`queued|running`), gleiche Rolle, gleiche Session, nicht
  abgebrochen sein,
- jede Rolle muss in `HIERARCHY[managerRole]` stehen,
- jedes Kind braucht `acceptance` (oder `replaces_job_id` mit geerbter
  Abnahme),
- maximal 12 Kinder pro Job,
- Dedupe über `task + context + replaces_job_id`,
- Insert atomar über `enqueueBatch`, danach `pump`.

**Manager-Abschluss** (`orchestrator/job-core.mjs`):
- aktive Kinder → `wait`,
- keine aktiven Kinder, aber ein fehlgeschlagenes direktes Kind →
  `childFailureReason` lehnt `complete` ab,
- kein Kind und `complete` → Contract-Fehler „keinen Kind-Job".

**Mission-Adoption:** `mission/advance.mjs:235-251` adoptiert genau einen
passenden Legacy-Job, wenn die Stufe keinen Job hat. Das ist ein Seitenpfad
neben `dispatchJobs`; er ist heute die einzige Stelle, an der ein
Nicht-Manager-Job eine Mission trägt.

---

## 6. Missionsstufen

`MISSION_STAGES` (7): `plan`, `plan-review`, `implement`, `adversarial-review`,
`harden`, `final-gate`, `push`.

- `plan`: Zerlegung, `plan.steps[]` im Contract.
- `plan-review`: Falsifizierung durch `evil-twin`, `red-team`,
  `static-analyst`; `verdict: block` hält den Plan.
- `implement`: Delegation an Abteilungsmanager, kein eigener Edit.
- `adversarial-review`: `red-team`, `static-analyst`, `crosscheck`.
- `harden`: `editor`, `test-agent`, `static-analyst`.
- `final-gate`: `crosscheck`, `static-analyst`; `complete` nur mit Evidenz.
- `push`: keine Rollen; nur mit ausdrücklicher Freigabe und Remote.

Jede Stufe wird als eigener Orchestrator-Job eingeordnet; der Heartbeat schiebt
die Mission weiter, sobald der Baum terminal ist.

---

## 7. PoC-Stellen und Widersprüche

1. **Zwölf Wake-Aufrufer (erledigt in B2).** Der aktuelle Pfad ist in
   `docs/ARCHITEKTUR.md` und im Crash-Test `events.crash_*` belegt; die
   Outbox ist primär, der Heartbeat nur Timeout/Neustart.
2. **Drei Eskalationsbedeutungen (erledigt in B3).** `escalate` ist der
   gemeinsame Schreiber, pro Mission+cause bzw. Job+cause idempotent.
3. **Vier Identitätsdarstellungen:** `main`/Eigentümerplatte,
   `legacy-*`-Agenten, `guild_identities`, `identities` (Kuro/Yui/Nao).
   Der Loop adressiert Rollen, nicht Identitäten.
4. **`guild_identities.agent_id`** existiert im Schema, wird von `syncGuild()`
   aber nie geschrieben. `agent_status` ist an die Gilden-Identität nicht
   angebunden.
5. **`runGuildOutjob`** ist exportiert, hat aber keinen Produktionsaufrufer.
6. **`job_kind`** ist eine Filterliste, kein Typ. Jede neue Art muss an über
   zehn Stellen aus XP, Router und Telemetrie ausgeschlossen werden.
7. **`GUILD_TARGET=30`** erzeugt aus wenigen Modellen viele Identitäten. Das
   ist eine Konstante, kein Loop-Problem, aber es verändert die Bühne.

---

## 8. Charakterisierungstest

Datei: `factory/test/loop-characterization.mjs`. Seit 09.12.2026 Gate-Teil
`loopChar` in `factory/test/suites.mjs` (21/21). Vorher lief er nur direkt mit
`node`; die Lücke ist geschlossen.

Er pinnt:
- die neun Zustände und sechs terminalen Zustände,
- die erlaubten und verbotenen Kanten (`claim`, `wait`, `resume`, `cancel`,
  `finish`),
- den CAS: falsche Version → `stale_version`, zweiter Claim →
  `illegal_transition`,
- `wakeParent`: aktives Kind blockt, terminales Kind weckt genau einmal,
  zweiter Aufruf ist ein No-op,
- `escalate`: idempotent pro Mission oder Job, `resolveEscalation` ist CAS,
  fehlende Evidenz wird abgelehnt,
- `dispatchJobs`: nur Managerrollen, `acceptance` ist Pflicht,
- die sieben Missionsstufen und die Plan-Review-Rolle.

Er pinnt **nicht**: echte Modellaufrufe, Routing, UI, Nebenläufigkeit,
Timing, Queue-Reihenfolge.

---

## 9. Nicht-Ziele dieses Schritts

- Keine Verhaltensänderung.
- Kein Refactor, kein Barrel, kein Split.
- Keine neue Tabelle, keine neue Route, keine neue Rolle.
- Kein Git, kein Commit, kein Push.
- P0 selbst ändert `orchestrator.mjs`, `guild.mjs`, `relation.mjs`,
  `transitions.mjs` oder `mission/stages.mjs` nicht. B5b hat `orchestrator.mjs`
  bewusst angefasst: `runJob`/`pump` liegen jetzt in `orchestrator/job-core.mjs`.
