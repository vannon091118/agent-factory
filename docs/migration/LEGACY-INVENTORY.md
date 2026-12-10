# Legacy-Inventar: `Google-test-repo-factory--main` gegen aktuellen Stand

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: 2026-12-07, ~23:25. Rein lesende Analyse. Keine `.env`, keine Datenbank,
keine Secrets gelesen. Das Alt-Repo ist kein Git-Repository (kein `.git`), also
wurde der Ordner statisch verglichen. Ausgeschlossen: `node_modules`, `.git`,
`data`, `.env`, `dist`, `ui-dist`, `.factory-patch`, `test/.tmp` und Bilder.

Wichtig: Die aktuelle Arbeitskopie wurde waehrend dieser Analyse parallel
veraendert. Key-Routen, Key-Chips und Teile der Key-Domaene waren beim ersten
Lesen noch nicht da und sind beim Abschluss bereits vorhanden. Der Bericht nennt
deshalb den Status **zum Analyseende**; vor einer Migration muss der aktuelle
Diff erneut gelesen werden.

## Kurzfassung

Das Alt-Repo ist kein besserer Gesamtstand. Sessions, Contracts, Intake,
Reasoning, Guild/Identities, GitHub, Mission-Revisionen und ein grosser Teil der
L4-UI sind im aktuellen Stand **weiter**. Eine pauschale Uebernahme ware ein
Rueckschritt.

Echte, belegte Funktionsluecken gibt es in vier Clustern:

1. **Key-Pool-Haertung**: einzelne Keys, providerweiter Cap, Overlay-Praezedenz,
   Empty-Overlay beim Loeschen, Routing-State-Reset.
2. **Skill-Eskalation**: Stagnation/negatives XP schmiedet Arbeitsweise- und
   Ersatz-Skills; dafuer fehlen im aktuellen Schema und Code die Spalten,
   Tabellen und Funktionen.
3. **Persistenter Fehlermuster-Bias**: `agent_pattern_bias`, `deriveTaskPattern`,
   `agentBiasPromptBlock` und Redemption-Bonus fehlen komplett.
4. **Regressionstests** fuer Key-Pool, Skill-Telemetrie/Eskalation und
   Pattern-Bias.

## P0/P1 — konkrete Migration

### 1. Key-Pool: Einzel-Keys, Cap und UI-Chips

- **Alt:** `factory/ui/config.js` (Key-Chips und `renderKeyList`, ca. Z. 213–333),
  `factory/lib/provider-settings.mjs` (`addKey`, `removeKeyAt`, providerweiter
  Cap), `factory/server.mjs` (`/api/config/key/add|remove`),
  `factory/test/key-pool.mjs`.
- **Aktuell:** Diese Teile sind beim Analyseende bereits vorhanden:
  `factory/ui/config.js` (Chips, `renderKeyList`), `factory/lib/provider-settings.mjs`
  (`addKey`/`removeKeyAt`), `factory/server.mjs` (Routen).
- **Status:** **vorhanden, waehrend der Analyse nachgezogen.** Nicht noch einmal
  portieren.
- **Empfehlung:** Nur die Regression aus `key-pool.mjs` uebernehmen und an die
  aktuelle Daten-/Prozess-Praezedenz anpassen. Keine zweite Key-UI bauen.

### 2. Loeschen eines Keys muss eine leere Overlay-Zeile schreiben

- **Alt:** `factory/lib/provider-settings.mjs`, `deleteKey` schreibt bewusst
  `writeEnvValue(name, '')`, damit ein Projekt-/Prozesswert nicht wieder
  durchschlaegt; Kommentar: „sonst waere entfernen eine Luege“.
- **Aktuell:** `factory/lib/provider-settings.mjs`, `deleteKey` schreibt wieder
  `writeEnvValue(name, '')`; die leere Overlay-Zeile bleibt die Sperre. Ein
  Projekt-/Prozesswert schlaegt nicht wieder durch.
- **Status:** **portiert** (07.12.2026), `npm run test:key-pool` gruen.
- **Empfehlung:** keine weitere Aenderung; die Einzel-Key-Routen bleiben die
  einzige Bedienflaeche.

### 3. Key-Praezedenz: Overlay oder Prozess?

- **Alt:** `factory/lib/env.mjs`, `keyEnv` liefert fuer Key-Listen bewusst
  `data > process > project`; `providerKeys` und `keyValue` lesen diese Sicht.
  `factory/test/key-pool.mjs` prueft ausdruecklich: „Overlay gewinnt gegen
  Prozess/Projekt“.
- **Aktuell:** `factory/lib/env.mjs` loest generell `process > data > project`
  auf; `providerKeys` in `factory/lib/providers.mjs` nutzt `effectiveEnv()`,
  also gewinnt der Prozess. `config-view.mjs` zeigt dagegen `overlayCount` aus
  `dataKeyList` und `total` aus der Overlay-Summe.
- **Status:** **bewusste, aber inkonsistente Designaenderung.** Die UI kann
  einen Overlay-Key als vorhanden zaehlen, waehrend das Routing weiter einen
  anderen Prozesswert benutzt.
- **Empfehlung:** Eine Entscheidung, keine stille Mischung:
  - **Variante A (alt, UI-Versprechen):** eine Key-spezifische Sicht
    `data > process > project` nur fuer `keyEnv`/`providerKeys`/`keyValue`
    einfuehren; Nicht-Key-Env bleibt prozessdominiert.
  - **Variante B (Sicherheit):** Prozess bleibt hart; dann muss die UI den
    effektiven Wert und „wird von Prozesswert ueberstimmt“ anzeigen und
    `total` nicht als nutzbare Key-Zahl verkaufen.
  Ohne diese Entscheidung ist jede Key-Zahl in der UI mehrdeutig.

### 4. Providerweiter Cap: 10 statt 32

- **Alt:** `factory/lib/keys.mjs` `MAX_PROVIDER_KEYS = 10`;
  `providerKeys` schneidet bei 10, `providerStatus` zeigt hoechstens 10.
- **Aktuell:** `MAX_PROVIDER_KEYS` ist 10; `providerKeys` schneidet ebenfalls
  bei `MAX_PROVIDER_KEYS`, UI und `config-view` rechnen mit derselben Zahl.
- **Status:** **erledigt** (07.12.2026). Kein 32er-Cap mehr im Providerpfad.
- **Empfehlung:** eine Zahl, eine Quelle; bei einer spaeteren Erhoehung muessen
  Router, UI und Tests gemeinsam steigen.

### 5. Routing-State beim Key-Reload invalidieren

- **Alt:** `factory/lib/routing/keystore.mjs`, `resetKeyStates(providerId)`
  loescht gelernte `routing`-Zustaende fuer den Provider; `reloadKeys` ruft es
  auf, weil Key-Stats am Index haengen und nach Add/Remove sonst zum falschen
  Key gehoeren.
- **Aktuell:** `resetKeyStates` ist in `factory/lib/routing/keystore.mjs`
  portiert und wird von `reloadKeys` aufgerufen. Ein Key-Wechsel verwirft die
  gelernten RPM-/Cooldown-/Latenzwerte des Providers, statt sie auf einen
  anderen Index zu uebertragen.
- **Status:** **portiert** (07.12.2026).
- **Beleg:** `npm run test:key-pool` und `npm run test:models` sind gruen; die
  Provider-Aktivierung wurde zusaetzlich per HTTP geprueft.

### 6. Skill-Eskalation: Stagnation muss Skills schmieden

- **Alt:** `factory/lib/skills.mjs`:
  - `evaluateAndEscalateAgentSkills` (ca. Z. 1694) fuer
    „nicht steigende Tendenz“, negiertes Level und leeren Pool;
  - Aufruf in `syncSkillImpulses` (ca. Z. 1991), Rueckgabe enthaelt
    `escalations`;
  - Arbeitweise-Skills, `seed_pair`, Cap-Vergessen/Ersetzen;
  - `factory/test/skills-telemetry.mjs` prueft die drei Eskalationsstufen.
- **Aktuell:** `factory/lib/skills.mjs` `syncSkillImpulses` liefert nur
  `inserted`/`impulses`/`telemetryInserted`; `evaluateAndEscalateAgentSkills`
  fehlt. `factory/lib/skill-telemetry.mjs` berechnet `stagnating` und
  `skillFrequencyBoost`, aber niemand reagiert darauf. Test fehlt.
- **Status:** **Funktionsluecke.** Die Telemetrie ist da, die Konsequenz nicht.
- **Empfehlung:** `evaluateAndEscalateAgentSkills` portieren und in
  `syncSkillImpulses` fuer beruehrte Agenten aufrufen. Dafuer zuerst Schema
  ergaenzen:
  - `agent_skills.is_workstyle INTEGER NOT NULL DEFAULT 0`,
  - `agent_skills.specialization TEXT NOT NULL DEFAULT ''`,
  - `agent_skill_prefs.last_escalation_at TEXT`,
  - `agent_skill_prefs.escalation_count INTEGER NOT NULL DEFAULT 0`,
  - `agent_skill_prefs.skill_freq_boost REAL NOT NULL DEFAULT 1.0`.
  Danach `buildSkillPoolView`, `hydrateSkillRow` und `matchAndInjectSkillsForJob`
  um Arbeitsweise/Specialization erweitern. Test aus
  `skills-telemetry.mjs` auf die aktuelle API anpassen.

### 7. Persistenter Fehlermuster-Bias

- **Alt:** `factory/lib/db/schema.mjs` Tabelle `agent_pattern_bias` (Z. 466–485);
  `factory/lib/progression.mjs` `deriveTaskPattern` (Z. 110),
  `agentBiasPromptBlock` (Z. 260), Bias-Pflege und Redemption-Bonus in
  `syncProgression`; `factory/lib/orchestrator.mjs` haengt den Bias-Block an den
  Prompt (Z. 631–634). Test in `factory/test/progression.mjs` Z. 194–221.
- **Aktuell:** Tabelle, Funktionen und Prompt-Block fehlen; der aktuelle
  `syncProgression` schreibt nur XP/Delegation. `agent_pattern_bias` ist die
  einzige Alt-Tabelle, die im aktuellen Schema komplett fehlt.
- **Status:** **Funktionsluecke.**
- **Empfehlung:** Tabelle + Migration + `deriveTaskPattern`,
  `agentBiasPromptBlock`, Bias-Update und Redemption-Bonus portieren; im
  Orchestrator den Block nur bei vorhandenem Bias anhaengen. Test aus
  `progression.mjs` uebernehmen. Das ist die groesste inhaltliche Migration
  nach den Skills.

## Bereits vorhanden oder aktueller — nicht portieren

| Bereich | Alt | Aktuell | Bewertung |
|---|---|---|---|
| Session-Archiv/Loeschung | `session-repo.mjs` nur `closeSession` | `archiveSession`, `restoreSession`, `deleteSession`, `purgeExpiredSessions`, `session_messages` | aktuell weiter |
| Chat-Verlauf | nur UI/Notes | `session_messages`, API, UI-Historie | aktuell weiter |
| Contract-Plan | `domain/contract.mjs` ohne `planProblem` | `planProblem`, `roleTemplate`, Plan-Revisonen | aktuell weiter |
| Intake | keine Lanes | `intake.mjs`, `classifyLane`, Preview | aktuell weiter |
| L4/UI | klassische Oberflaeche | L4, Guild, Identities, GitHub, Buehne | aktuell weiter |
| Reasoning | keine Messung | `reasoning_effort`-WIP | aktuell weiter (WIP) |

**Event-Envelope:** Alt `trace.mjs` liefert `schemaVersion`, `source`, `refs`,
`payload`; aktuell flacht `eventEnvelope` auf die Nutzdaten ab, `schemaVersion`
steht nur im SSE-`ready`. Die aktuellen Tests (`events-pipeline.mjs`) erwarten
die flache Form ausdruecklich. Das ist eine bewusste Designentscheidung, keine
vergessene Migration. **Nicht zurueckportieren**, aber alte Dokumente, die
`refs`/`schemaVersion` pro Event versprechen, als veraltet markieren.

## UI/UX — was wirklich fehlt

- **Key-Chips:** bereits vorhanden (siehe 1). Die aktuelle UI zeigt
  `overlayCount`, nicht die effektive Routing-Zahl. Das ist nur korrekt, wenn
  Punkt 3 entschieden ist.
- **Klassische Session-Karten:** Alt `factory/ui/chats.js` und aktuell
  `factory/ui/chats.js` sind funktional gleich; die React-Sessions-Ansicht ist
  aktuell weiter (Archiv, Tage, Loeschen). Keine Uebernahme.
- **Restliche UI:** Alt `studio.js`, `graph-scene.js`, `ambient.js` sind grosse
  alte Monolithen; aktuell in `l4-*`/React zerlegt. Nicht portieren.
- **Regressionstests:** `react-l4-ui.mjs` und `living-studio-modules.mjs` aus
  dem Altstand fehlen, pruefen aber alte Modulstrukturen. Nicht blind
  uebernehmen; nur einzelne Assertions, die auf aktuelle Selektoren passen.

## Routing/Provider — Nebenbefunde

- Alt `providerKeys` nutzt `keyEnv` (data-first) und cap 10; aktuell
  `effectiveEnv` (process-first) und cap 32. Siehe 3/4.
- Alt `keyValue`, `providerStatus` und `keyEnv` lesen dieselbe Sicht; aktuell
  lesen `configView` (Overlay) und `providerKeys` (Prozess) verschiedene
  Sichten. Das ist die Wurzel der UI-Inkonsistenz.
- Alt `routing/keystore.reloadKeys` invalidiert States; aktuell nicht. Siehe 5.
- Alt `keys.mjs` cap 10 ist aktuell vorhanden, wird aber von `providers.mjs`
  nicht benutzt.

## Testmigration (Reihenfolge)

1. `factory/test/key-pool.mjs` aus Alt uebernehmen, an aktuelle
   `FACTORY_DATA_DIR`/`FACTORY_PORT`-Fixture anpassen. Prueft Cap, add/remove,
   Duplikat, Komma, Loesch-Schatten und Overlay-Praezedenz.
2. `factory/test/skills-telemetry.mjs` uebernehmen, sobald Eskalation und
   Schema-Spalten da sind. Ohne Schema ist der Test bewusst rot.
3. `factory/test/progression.mjs` um die Bias-/Redemption-Faelle aus Alt
   erweitern (Alt Z. 139–221).
4. `package.json`-Skripte fuer die drei Suiten ergaenzen; sie liefen im
   Altstand nicht im Gate.

## Offene Widersprueche, die vor der Migration entschieden werden muessen

1. **Key-Praezedenz:** Overlay soll UI-Keys wirksam machen (Alt) vs.
   Prozessumgebung soll Deployment/Secrets hart dominieren (aktuell). Nicht
   beides gleichzeitig behaupten.
2. **Cap 10 vs 32:** Eine Zahl, eine Quelle. Die UI darf nicht 10 sagen,
   waehrend der Router 32 nimmt.
3. **Arbeitsweise-Skills:** `specialization` ist inzwischen in
   `agent_skills` und der Telemetrie vorhanden; `is_workstyle` fehlt weiterhin.
   Ohne diese Spalte ist die Eskalation nicht vollstaendig persistierbar.
4. **Bias:** Der Altstand schreibt Fehlermuster und Redemption-XP in
   `progression_ledger`; aktuell gibt es dafuer keine Tabelle und keine
   Prompt-Injektion. Portieren oder bewusst als „nicht gewollt“ dokumentieren.

## Nicht uebernehmen

- Alte Monolithen (`studio.js`, `graph-scene.js`, `app.js`) nicht gegen die
  aktuelle L4-Struktur tauschen.
- Alten Event-Envelope nicht wieder einbauen, solange die aktuellen Tests und
  Consumer die flache Form erwarten.
- Alte `contracts/stage-*.contract.md` nicht zurueckholen; der aktuelle
  Contract-Parser und die Plan-Validierung sind weiter.
- Keine `.env`-Werte, keine `factory/data`-Daten, keine Altzertifikate oder
  Key-Dateien kopieren.

## Belegliste (gelesen)

- Alt: `factory/ui/config.js`, `factory/lib/provider-settings.mjs`,
  `factory/lib/env.mjs`, `factory/lib/providers.mjs`,
  `factory/lib/routing/keystore.mjs`, `factory/lib/skills.mjs`,
  `factory/lib/progression.mjs`, `factory/lib/orchestrator.mjs`,
  `factory/lib/db/schema.mjs`, `factory/test/key-pool.mjs`,
  `factory/test/skills-telemetry.mjs`, `factory/test/progression.mjs`.
- Aktuell: dieselben Pfade plus `factory/server.mjs`,
  `factory/lib/config-view.mjs`, `factory/lib/skill-telemetry.mjs`,
  `factory/lib/db/migrate.mjs`, `factory/test/events-pipeline.mjs`,
  `factory/test/skills-specialization.mjs`.
