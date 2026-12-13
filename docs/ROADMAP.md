# ROADMAP

Das Zielbild und der Weg dorthin. Keine Aufgabenliste — die steht in
[`todo.md`](../todo.md). Keine Historie — die steht im
[`CHANGELOG.md`](../CHANGELOG.md). Diese Datei beantwortet drei Fragen: Wohin
geht es, in welchen Etappen, und was ist ausdrücklich nicht Teil davon.

Grafische Kurzfassung: [`docs/story/roadmap.svg`](story/roadmap.svg)

## Zielbild

FACTORY ist eine lokale Laufzeit, in der Agentenarbeit **nachweisbar** wird:
Ein Auftrag wird angenommen, zerlegt, delegiert, ausgeführt, geprüft und gegen
eine Abnahmebedingung entschieden. Der Betreiber gibt Ziel, Scope und Abnahme
vor; die Runtime hält Zustände, Rechte, Contracts, Evidenz und Kosten fest.

Das Zielbild ist erreicht, wenn:

- kein Abschluss ohne Contract, Evidenz und offene Kindjobs gültig ist,
- jede Änderung über einen nachvollziehbaren, wiederholbaren Pfad läuft,
- Routing und Gewichte aus tatsächlichen Job-Ergebnissen abgeleitet sind,
- ein Ausfall (Provider, Key, Prozess, Absturz) den Lauf dokumentiert und
  fortsetzbar macht, statt ihn zu verschweigen,
- die Dokumentation den Baum beschreibt, statt ihn zu besingen,
- und ein neuer Betreiber in wenigen Minuten einen laufenden Leitstand hat,
  ohne ein Handbuch zu studieren.

## Etappen

Die Reihenfolge ist Abhängigkeit, nicht Geschmack. Eine Etappe ist fertig, wenn
ihre Abnahme läuft — nicht, wenn der Text geschrieben ist.

**11.12.2026 — Orchestrator-Fassade.** `factory/lib/orchestrator.mjs` ist eine
Fassade mit 34 Exporten; der Kern liegt in `factory/lib/orchestrator/*` (keine
Datei über 300 Zeilen, keine Funktion über 60). `orchestratorModule` hält das
im Gate.

| Etappe | Inhalt | Abnahme |
|---|---|---|
| **E0 · Doku-Kanon** *(erledigt 10.12.2026)* | README als Einstieg, Systembeschreibung, Roadmap, Todo/Changelog getrennt, Architektur zuletzt | `npm run test:docs` grün; `todo.md` ohne Haken; Changelog ≤ 300 Zeilen |
| **E1 · Tiefen-Gate grün** | `prompt.baseline_sha256` nachziehen; Umgebungsfälle als `SKIP` statt `FAIL` melden; Provider-, `gh`- und Chromium-Lauf nachholen; Registry-Floor = Ist | `npm run test:deep` Exit 0; Floor = Ist |
| **E2 · Crash- und Parallelfestigkeit** | atomares Journal, Lock und Ist-Hash beim Rollback, Zwei-Prozess-Test | reproduzierbarer Kill-/Parallelfall ohne Restzustand |
| **E3 · Pools und Vektoren** | benannte Pools mit eigenem Gewicht je `(Pool, Modell)`, Embedding-Pipeline, Vektorsuche, Rerank | deterministischer Zwei-Pool-Test; Suche mit belegtem Recall |
| **E4 · Kalibrierung** | Gewichte und Reasoning-Stufen gegen echte Provider-Läufe kalibrieren | Messung mit Stichprobe und ausgewiesenem Konfidenzintervall |
| **E5 · Arbeitsstände** | persistente Projektion für Arbeitsstände, adaptive Kompression | Wiederherstellungsprobe nach Neustart |

E1 ist der aktuelle Anker, weil ein rotes Tiefen-Gate jede weitere Etappe zu
einer Behauptung macht. Docker ist eine optionale Betriebsart: kein Gate und
keine Etappen-Abnahme verlangt einen Containerlauf.

### Ist-Stand am 11.12.2026

Gemessen, nicht behauptet:

- `npm test` — Exit 0, `pass=1132 fail=0 skip=0 not_run=0`, `run=complete`,
  `GATE pass` (Stand 2026-12-13, Commit `b438675`). Der Messstand (Quelle,
  Wandzeit, native Summe) steht im Messblock und in der CSV, nicht hier.
- `npm run test:docs` — Exit 0 (176 Module, 26 UI-Module, 8 Einstiege, 59
  Anker, Doku-Kanon grün). E0 ist damit abgenommen.
- `npm run test:deep` — Exit 1, **unvollständig**: 2396 PASS, 0 FAIL, `not_run`
  0, aber `skip=4` und damit `run=incomplete`. Die vier Skips
  sind Umgebung: `responsive`, `releaseLock`, `poolUi` und `releaseApi`
  brauchen ein Chromium-Binary, das hier fehlt. Ein Skip ist kein grüner Haken,
  deshalb wird `metrics.json` nicht aus diesem Lauf adoptiert. Der Wächter
  (`factory/test/lib/daemon-identity.mjs`) prüft Port und PID vor dem Lauf;
  Reproduktion und Beleg stehen im Changelog `0.0.13j`.
- Etappen E2 bis E5 sind unverändert offen. Keine von ihnen ist mit diesem
  Stand begonnen.

## Scope

### Drin

- Lokaler Einzelplatzbetrieb mit SQLite und Loopback-Bindung.
- Hierarchische Delegation mit persistierten Jobs, Contracts und Evidenz.
- Adaptives Routing über mehrere Provider und getrennte Key-Pools.
- Nachvollziehbare Struktur: Architektur-Anker, Zahlen-CSV, lokales Gate.
- Docker als optionale Betriebsart; Containerfälle laufen nur auf ausdrückliche
  Anforderung und sind kein Abnahmekriterium.
- Eine Dokumentation, die den Ist-Zustand beschreibt und offene Arbeit ehrlich
  als offen führt.

### Draußen

Diese Punkte sind bewusst nicht Teil der Roadmap. Sie kommen nicht „später
automatisch“, sondern nur mit einem eigenen Auftrag und eigener Abnahme:

- **SaaS und Mehrbenutzerbetrieb.** Die Runtime ist Einzelplatz; ein geteilter
  Dienst braucht ein anderes Datenmodell, Auth und Betriebsmodell.
- **Keine GitHub Actions und keine externe CI.** Auf dem Konto laufen keine Workflows.
  Der lokale Lauf ist der Beleg; ein grüner Haken auf fremden Servern wäre ein
  weiterer Status, kein Beweis.
- **Modelltraining.** FACTORY routet und bewertet; es trainiert keine Modelle.
- **Öffentliches Hosting.** Exponierte Bindings sind ein Betriebsfall mit
  eigener Härtung, kein Standardzustand.
- **Token-Streaming in die Oberfläche.** Der Jobfortschritt ist über Events und
  Trace sichtbar; das reicht für die Arbeit.
- **Universelle Shell für Modelljobs.** Rechte werden über Rollen und
  Capabilities vergeben, nicht über gut formulierte Prompts.
- **Automatische inhaltliche Wahrheitsprüfung.** Ein Contract prüft Struktur
  und Pflichtfelder, nicht die Wahrheit jeder Aussage.

## Versionshistorie

Versionen sind Anker für abgeschlossene Pakete, keine Commit-Zähler. Die
einzige lebende Chronik ist [`CHANGELOG.md`](../CHANGELOG.md); ältere Stände
liegen unverändert im [`docs/changelog/ARCHIV.md`](changelog/ARCHIV.md), das
Tiefenarchiv in [`MILESTONES.md`](../MILESTONES.md) ist eingefroren und wird
nicht gepflegt. Diese Datei führt keine zweite Historie.

Aktuelle Version: `0.0.17q` (Basis-Version ohne Suffix steht in
`package.json`).

## Parallelität und Versions-Suffixe

Mehrere Arbeiten dürfen gleichzeitig auf derselben Version landen. Dann gilt:

- Die Version bleibt der Anker: `x.y.zz`.
- Die erste Arbeit behält `x.y.zz`; jede weitere bekommt `b`, `c`, `d` —
  `0.0.10`, `0.0.10b`, `0.0.10c`, `0.0.10d`, `0.0.10e`, `0.0.10f`, `0.0.10g`, `0.0.10h`, `0.0.10i`, `0.0.10j`, `0.0.10k`, `0.0.10l`, `0.0.10m`, `0.0.10n`, `0.0.10o`, `0.0.10p`, `0.0.11`, `0.0.12`, `0.0.12b`, `0.0.12c`, `0.0.12d`, `0.0.12e`, `0.0.12f`, `0.0.12g`, `0.0.13`, `0.0.13b`, `0.0.13c`, `0.0.13d`, `0.0.13e`, `0.0.13f`, `0.0.13g`, `0.0.13h`, `0.0.13i`, `0.0.13j`, `0.0.13k`, `0.0.13l`, `0.0.13m`, `0.0.13n`, `0.0.13o`, `0.0.13p`, `0.0.13q`, `0.0.13r`, `0.0.13s`, `0.0.13t`, `0.0.13u`, `0.0.13v`.
- Der Suffix wird nur im Changelog geführt; die Versionshistorie oben ist ein Verweis, keine zweite Chronik.
- Es wird niemals eine vergebene Version umnummeriert, um eine Kollision
  hübsch aussehen zu lassen. Parallelisierung sieht so aus; Dokumentation lügt
  nicht für Ästhetik.
