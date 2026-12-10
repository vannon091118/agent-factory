# Audit 01 — Adaptive Gilde und Relation Combo

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

**Datum:** 2026-12-08
**Basis:** Arbeitsstand dieses Turns (Basis-Commit `5a1146e`, additive Änderungen)
**Prüfart:** Quellcode, Schema, Tests, Doku-Gates. Kein Live-Provider-Lauf, kein Browser.

## 1. Auftrag des Nutzers

1. Agenten intern über den bestehenden Router gewichten — Router unverändert,
   bestes Kosten-Nutzen-Ergebnis, automatisch nachjustierend.
2. Agent-Pool erweiterbar; neue Nutzer bekommen eine Armee, Auswahl manuell
   **oder** automatisch.
3. Agenten bleiben an Rolle, Skills und XP gebunden; jeder bekommt einen
   persistenten Kontext.
4. Rivalität zwischen zwei Editoren, dynamisch je Lauf angepasst.
5. Reviewer merkt sich z. B. „Agent 23: 5 von 23 falsche Importe“ und prüft
   dessen Exporte gezielt.
6. Relation Combo Skill außerhalb der Vier-Slot-Decke, mit Maker/Ticker/Marker,
   Schwellen, Zählern und Fokus-Eskalation 0/1/2/3.
7. System gilt rollenabhängig für alle internen Rollen.
8. Keine vorgefertigten Skill-Templates, keine zweite Wahrheit; bestehendes
   System ergänzen.
9. Zielgröße: bis 12 Agenten je Room, rund 30 in der Gilde.

## 2. Ergebnis des letzten Audits (übernommen)

Das vorherige Audit (Konzeptstand im Chat) führte als Reihenfolge:

| Priorität | Punkt | Stand jetzt |
|---|---|---|
| P0 | Agentenidentität und Telemetrie sauber trennen | **erledigt** — `jobs.guild_identity_id`, Bindungs-Trace, Fallback nur für Altbestand auf Sitz 1 |
| P0 | Router- und Gildenbewertung abgleichen | **erledigt** — Gilde liest `model_scores`, schreibt keine Router-Werte; Gewichte additiv in `meta.guild_weights` |
| P1 | Relation Ledger | **erledigt** — `relation_evidence` append-only, Aggregat `agent_relation_stats` |
| P1 | Maker/Ticker/Marker | **erledigt** — `agent_context_state` mit `maker_ticks`, `ticker_ticks`, `markers`, `focus`, `threshold` |
| P1 | Relation Combo Skills | **erledigt** — `factory/lib/relation.mjs`, außerhalb der Slots, rollenabhängig |
| P2 | Editor-Rivalität | **erledigt** — `agent_rivalry`, gepaarte Telemetrieläufe, Prompt-Direktive |
| P2 | Gilde 30 / Room 12 | **erledigt** — `GUILD_TARGET = 30`, `TEAM_SIZE = 12`, Decke 100 |

Weiter offen aus dem Repo-Audit: Skill-Live-Outjob mit echtem Provider, echte
NVIDIA-/Provider-Kosten, Browser-/UI-Nachweis. Diese Punkte wurden **nicht**
nebenbei als erledigt markiert.

## 3. Bewertung in 10 Kategorien

| # | Kategorie | Score | Begründung |
|---|---|---:|---|
| 1 | Produktvision und Scope-Treue | **8.50** | Alle neun Forderungen sind adressiert; die Eskalation ab Fokus 3 ist als Prompt-Auftrag umgesetzt, nicht als automatischer Kind-Job-Spawn. |
| 2 | Architektur und eine Wahrheit | **8.75** | Additiv: Router, XP-Ledger, Skill-Slots und Contract-Prüfung bleiben unangetastet. Neue Tabellen sind Beleg, nicht zweite Belohnung. `agent_context_state` ist Zustand, kein Ersatz für `progression_ledger`. |
| 3 | Router-Gewichtung und Kosten-Nutzen | **7.75** | Router-Score fließt unverändert ein; Kompetenz, Effizienz und Kosten je Job ergänzen ihn. Die Gewichte wachsen mit der Evidenz, sind aber nicht je Aufgabendomane gelernt. |
| 4 | Agent-Pool und Skalierbarkeit | **8.50** | Sitzplan mit 30 Startplätzen, Decke 100, Room-Deckel 12, stabile Keys (`provider::model#n`). Neue Modelle erweitern den Pool, ohne bestehende Namen zu brechen. |
| 5 | Persistenter Kontext und Gedächtnis | **7.50** | Jede Persona hat Zusammenfassung, Lehren, Fokus, Schwelle, Marker und Turn-Zähler. Statustoken wie `LOOP-RESTART-OK` werden nicht als Erinnerung in den nächsten Prompt geschrieben. Es gibt keine Vektorsuche und kein Retrieval über alte Läufe. |
| 6 | Relation Combo und Fehlerklassifikation | **8.50** | Zehn Fehlerklassen, Evidenz mit Datei/Zeile, Bestätigung nur bei Beleg oder Schwere, Idempotenz über Dedupe-Key, Phantom-Befunde zählen nicht. Ohne Nennung oder Elternjob bleibt der Befund ohne Ziel; geraten wird nicht. |
| 7 | Maker/Ticker/Marker und Fokus-Eskalation | **8.00** | Formel ist rein und getestet (Quote gegen gelernte Schwelle, Schwere, Stichprobe); 0/1/2/3 liefert Export-Gegenprobe, statische Analyse, zwei Researcher plus Crosschecker. Die Ausführung der angeforderten Prüfungen ist noch Prompt, nicht Runtime. |
| 8 | Rivalität und dynamische Anpassung | **7.50** | Genau zwei Editoren, Runden und Siege aus gepaarten Messläufen, Paarung bleibt stabil und wechselt nur bei Vorsprung. Nur Editoren; andere Rollen haben keine Rivalität. |
| 9 | Testbarkeit und Belege | **8.50** | `test:relation` 28/28 (Phase 1; nach Phase 02: 31/31 im Standardgate), `test:guild` 36/36, `schema-freeze` 8/8, Delegationsloop grün (inkl. Deckel 96), `test:progression`, `test:skills-specialization` und `test:identities` grün, Doku-Gates grün. Kein Live-Provider, kein Browser. |
| 10 | Doku, Betrieb und WIP-Transparenz | **8.00** | Architektur-Anker, Systembeschreibung, Changelog, Roadmap und todo.md sind nachgezogen. Die UI zeigt Pins, Fokus und Rivalität noch nicht; das steht offen in `todo.md`. |

**Gesamtwertung: 8.05 / 10.0** — Gesamturteil, kein arithmetisches Mittel der
zehn Kategorien (die Summe ergäbe 8.15). Belastbare Grundlage, aber die
Eskalation ist noch nicht vollzogen, sondern angefordert.

**Nachtrag Phase 02:** Die UI-Handwahl ist umgesetzt, die Relation-Suite steht
bei 31/31 und läuft im Standardgate. Die Bewertung dieses Audits bleibt der
Stand vor der Härtung; das aktuelle Urteil steht in
[`02-polish-haertung.md`](02-polish-haertung.md).

## 4. Umsetzungsaufträge zur Abnahme

1. **UI-Anbindung (P1).** Gilden-Panel: Pin je Rolle setzen/lösen, Fokus,
   Marker, Schwelle und Rivale sichtbar. Abnahme: Klick-Pfad im Leitstand,
   API-Aufruf belegt, Automatik nach dem Lösen wieder aktiv.
2. **Eskalation ausführen (P1).** Bei Fokus ≥ 3 und Rolle `crosscheck`/`gate`
   zwei Researcher (`export-mapper`, `function-mapper`) plus Crosschecker als
   Kind-Jobs erzeugen, auf sie warten und eine Abgabe ohne Gegencheck am
   Contract scheitern lassen. Abnahme: ein Lauf mit drei Kindern, Contract
   blockiert die erste Abgabe, zweite Abgabe nennt die Prüfungen.
3. **Attribution schließen (P1).** Befunde nennen den Maker explizit oder den
   geprüften Job (`reviewedJobId`); eine Zuordnung über Session-Historie ist
   ausdrücklich verboten, weil sie fremde Fehler an Unbeteiligte hängt.
   Unbelegte Befunde bleiben sichtbar, zählen aber nicht als Beziehung.
   Abnahme: zwei Wege (explizit, reviewedJobId) mit Test, kein Fallback.
4. **Kompetenz je Domäne (P2).** `rankGuild` trennt `task_domain`-Scores mit
   Mindeststichprobe statt nur eines Medians über alle Läufe. Abnahme: zwei
   Personen für zwei Domänen unterschiedlich gerankt.
5. **Live-Beleg (P1).** Ein echter Review-Lauf mit Provider: Evidenz, Fokus,
   Eskalation, Telemetrie und Kosten messbar. Abnahme: Trace mit
   `relation.turn`, `relation.evidence` und `guild.identity` in einem Lauf.

## 5. Grenzen dieses Audits

- Keine echten Provider-Aufrufe, keine echten Kosten, kein Browser.
- Die Gilden-Rangfolge wurde gegen Fixtures und DB-Telemetrie geprüft, nicht
  gegen ein trainiertes Modell über Wochen.
- `agent_relation_stats` ist ein Aggregat; die Rohwahrheit bleibt
  `relation_evidence` und ist replay-fähig.
