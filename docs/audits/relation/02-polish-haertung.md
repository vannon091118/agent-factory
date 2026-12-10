# Audit 02 — Härtung und UX-/LLM-Polish

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

**Datum:** 2026-12-08
**Basis:** WIP-Stand nach Audit 01, additive Härtung
**Prüfart:** Fullscan in sechs Scopes (UI, Prompts, API, Doku, Daten, Tests), Evil-Twin-Gegenprüfung, fokussierte Testläufe. Kein Live-Provider, kein Browser.

## 1. Auftrag

Fullscan des Systems mit disjunkten Sub-Agent-Scopes, Evil-Twin-Widerlegung und Härtung bis zu verwertbaren Ergebnissen. Ziel: das System für Nutzer (UX) und LLM-Clients verständlicher, sicherer und konsistenter machen, ohne eine zweite Wahrheit einzuführen.

## 2. Ergebnis des letzten Audits (01)

| Punkt aus Audit 01 | Stand jetzt |
|---|---|
| UI-Handwahl (Pin/Auto, Fokus, Marker, Rivale) | **erledigt** — GuildPanel, Store, API-Pfad, tastaturfähige Buttons |
| Kanonische Contract-Findings | **erledigt** — `problem`/`required_correction`, `blockiert/wichtig/Hinweis`, `reviewedJobId`, `pfad:zeile` |
| Attribution ohne Raten | **erledigt** — `finding.role` entfernt, Elternjob nur mit Maker-Rolle |
| Gedächtnis untrusted + Contract zuletzt | **erledigt** — Sanitizer, Statustoken-Filter, Contract als letzter Systemblock |
| Evidenz atomar und rekonstruierbar | **teilweise** — Transaktion, `rejected`, `last_job_id`; Rebuild-Funktion fehlt |
| Token-Gate für Gilde/Relation | **erledigt** — beide Routen in `protectedRead` |
| 30 Sitze / 12 Team / 100 Decke | **erledigt** — Sitzplan und UI-Grenze stimmen |
| Fokus-Eskalation 0–3 | **teilweise** — Formel, Combo und Direktive belegt; automatischer Kind-Job-Spawn fehlt |
| Live-Beleg mit echtem Provider | **offen** |
| `/api/agents` ohne Token | **offen** — gleiche Datenklasse wie `/api/identities` |

## 3. Bewertung in 10 Kategorien

| # | Kategorie | Score | Beleg |
|---|---|---:|---|
| 1 | Produktvision und Scope-Treue | **8.75** | Gilde, Relation, Fokus, Rivalität und Handwahl sind durchgängig verdrahtet; die Eskalation bleibt ein Prompt-Auftrag. |
| 2 | Architektur und eine Wahrheit | **8.75** | Router, XP-Ledger und `agent_skills` unverändert; Gilde liest nur. `guild_identities.skills` bleibt eine Anzeige-Projektion, keine Ausführungswahrheit. |
| 3 | Router-Gewichtung und Kosten-Nutzen | **8.00** | Router-Score, Kompetenz, Kosten je Job und bestätigte Befunde fließen ein; keine Domänen-Gewichte. |
| 4 | Agent-Pool und Skalierbarkeit | **8.50** | 30 Sitze, 12 Team, Decke 100, stabile Sitz-Keys, Pin/Auto. |
| 5 | Persistenter Kontext und Gedächtnis | **8.25** | Sanitizer, Statustoken-Filter, Job-Guard gegen Doppel-Turns; keine Vektorsuche. |
| 6 | Relation Combo und Fehlerklassifikation | **9.00** | Kanonische Findings, `blockiert`/`wichtig`/`Hinweis`, `reviewedJobId`, Datei-Zeile, Transaktion, `rejected`; Phantom-Befunde zählen nicht. |
| 7 | Maker/Ticker/Marker und Fokus | **8.00** | Formel, Schwellen, Zähler und Direktive getestet; Ausführung der Eskalation fehlt. |
| 8 | Rivalität und dynamische Anpassung | **8.00** | Zwei Editoren, gepaarte Messläufe, stabile Paarung, Prompt-Direktive; nur Editoren. |
| 9 | Testbarkeit und Belege | **8.75** | `npm test` 412/412 grün, Gilde 36/36, Relation 31/31 im Standardgate, Schema 8/8, Delegationsloop grün, e2e 80/80, Doku-Gates grün. `auth` 17/18 und `prompt-plan` sind vorbestehend rot (Basisvergleich). |
| 10 | Doku, Betrieb und WIP-Transparenz | **8.50** | Architektur-Anker, Testmatrix, Changelog `0.0.10j`, Roadmap, DOKU-Landkarte und beide Audits nachgezogen. |

**Gesamtwertung: 8.55 / 10.0** — Gesamturteil, kein arithmetisches Mittel. Die Lernschleife ist jetzt belegt; die Ausführung der Eskalation und der Live-Beleg fehlen weiterhin.

## 4. Umsetzungsaufträge zur Abnahme

1. **GET `/api/guild` vollständig lesefrei (P1).** `syncGuild` läuft weiter bei jedem Snapshot, `progressionNeedsSync` prüft nur terminale Jobs. Abnahme: GET schreibt nichts; ein expliziter Refresh/Init füllt den Pool, Guild-Tests laufen dagegen.
2. **`/api/agents` ins Token-Gate (P1).** Auf exponierter Bindung sind Agentennamen, Rollen und Status sonst ohne Token lesbar. Abnahme: anon 403, Bearer 200, `auth-routes` deckt die Route ab.
3. **Fokus ≥ 3 wirklich ausführen (P1).** Zwei Researcher plus Crosschecker als Kind-Jobs erzeugen, auf sie warten, Abgabe ohne Gegencheck am Contract blockieren. Abnahme: ein Lauf mit drei Kindern, blockierte erste Abgabe.
4. **Relation-Statistik rekonstruierbar (P1).** `rebuildRelationStats()` aus `relation_evidence` (inkl. `rejected`) plus Start-Abgleich. Abnahme: Löschen des Aggregats und Rebuild ergibt dieselben Quoten.
5. **Resume-Bindung testen (P1).** Der Guard `!job.guildIdentityId` ist im Orchestrator, aber kein Test läuft einen zweiten `runJob` mit vorhandener Identität. Abnahme: derselbe Job behält dieselbe Persona, kein Rebind.
6. **Kompetenz je Domäne (P2).** `rankGuild` trennt `task_domain`-Scores mit Mindeststichprobe. Abnahme: zwei Personen für zwei Domänen unterschiedlich gerankt.
7. **Live-Beleg (P1).** Ein echter Review-Lauf mit Provider: `guild.identity`, `relation.turn`, `relation.evidence`, Fokus und Kosten im Trace. Abnahme: ein Lauf, ein Trace, echte Rechnung.
8. **`guild_identities.skills` klarstellen (P2).** Als `traits`/Profil kennzeichnen oder aus `agent_skills` ableiten; heute zeigt die UI zwei Skill-Wahrheiten.
9. **UI visuell prüfen (P2).** Kein Browserlauf; Pin-Buttons, Relationszeile und Fokusring sind nur per DOM-Test belegt. Abnahme: Screenshot bei 1280 und 390 px, Tastaturfokus sichtbar.

## 5. Offene, nicht durch diese Phase verursachte Punkte

- `auth.denied_writes_not_persisted` ist auf `git archive HEAD` identisch rot (17/18).
- `prompt-plan` scheitert am Baseline-SHA auch auf `HEAD`; `prompt.unbudgeted_identical` ist für alle 28 Rollen grün. Die Baseline ist veraltet, nicht die Änderung.
- `e2e` war vor der Härtung 72/80 (echte Provider-401, fester Temp-Pfad); jetzt 80/80 mit eigenem Temp-Root und ohne Host-Provider-Keys.

## 6. Grenzen

- Kein Live-Provider, keine echten Kosten, kein Browser.
- Die UI-Prüfung ist ein DOM-/Build-Beleg, kein Rendering.
- Die Fullscan-Befunde sind Codepfad-Belege; Laufzeitfenster (Crash zwischen Evidenz und Statistik) sind durch die Transaktion geschlossen, aber nicht künstlich reproduziert.
