# AGENTS — Interne Regeln für die Arbeit am Repo

> **Kein Produktdokument.** Diese Datei gilt für Menschen und Coding-Agenten,
> die den Baum ändern. Die Runtime FACTORY und ihre Agenten (Orchestrator,
> Manager, Researcher, Editor, Reviewer, Test) folgen den Regeln in
> [`docs/SYSTEMBESCHREIBUNG.md`](docs/SYSTEMBESCHREIBUNG.md) und
> [`docs/ARCHITEKTUR.md`](docs/ARCHITEKTUR.md). Keine Zeile hier ändert
> Runtime-Verhalten, Rechte oder Contracts.

Was FACTORY ist, steht als Kurzfassung im [`README.md`](README.md). Wie die
Mechanik läuft, steht in der Systembeschreibung. Wie der Baum aussieht, in der
Architektur. Diese Datei sagt nur, wie wir daran arbeiten.

## 1. Start

1. `git log -1 --oneline` und `git status --short` — wo stehe ich?
2. Kopf von [`todo.md`](todo.md) — WIP-Anker gleich neuester Changelog-Anker?
3. Kurzfassung im README lesen, dann die Pflichtlektüre deiner Rolle (§4).
4. Den kleinsten nächsten Schritt wählen und ausführen.
5. Prüfen, Doku nachziehen, Ergebnis mit Beleg melden.

Rolle unklar? Dann nimm die Plan-Rolle und frage den Scope ab. Nicht raten.

## 2. Arbeitsweise — Startimpulse für LLMs

Ein Modell liest den Anfang zuerst, behält ihn am längsten und sucht dann Rolle,
Aufgabe und nächsten Schritt. Nutze das bewusst:

| Startimpuls | So nutzt du ihn | Grenze |
|---|---|---|
| Der Anfang prägt | Grenze und Start stehen oben, Rollen in §4 | keine Regel aus dem Gedächtnis zitieren |
| Rolle suchen | eine Rolle aus §4 wählen | nicht zwei Rollen gleichzeitig spielen |
| Nächster Schritt | eine konkrete Aktion, dann prüfen | keine großen Umbauten auf Vorrat |
| Kurzes Gedächtnis | so wenige Dokumente wie möglich | Details auf Abruf lesen, nicht raten |
| Muster spiegeln | Format und Ton des Repos übernehmen | kein neues Schema erfinden |
| Abschlussimpuls | Selbstcheck §11 vor der Meldung | kein „fertig“ ohne Lauf |
| Unsicherheit | stoppen und fragen | nicht improvisieren |

Grundstruktur statt bytegenauer Vorgaben: Klare Reihenfolge, kurze Absätze und
ein sichtbarer nächster Schritt senken Fehler stärker als ein dichter Regeltext.
Exakte Zahlen stehen in einem Gate oder in der CSV, nicht hier.

## 3. Interne Grenzen

1. **Eine Wahrheit pro Thema.** Die Tabelle in [`docs/DOKU.md`](docs/DOKU.md)
   entscheidet, welche Datei besitzt.
2. **Doku im selben Turn.** Erledigtes verlässt `todo.md` ohne Haken, bekommt
   einen Changelog-Eintrag und eine Roadmap-Zeile.
3. **Kein Haken ohne Lauf.** Jede Zahl nennt Quelle und Datum. Ein Exit 0 ist
   kein Browserbeweis, ein Stub kein Providerbeweis.
4. **Produktregeln entstehen nicht hier.** Braucht die Runtime eine neue Regel,
   ändere Code und Produktdokument und belege es mit dem Produkt-Gate. Diese
   Datei ist kein Ersatz dafür.
5. **Keine CI-Behauptung.** GitHub Actions sind gestrichen; der lokale Lauf ist
   der Beleg.
6. **Identität.** Commits nur als `VANNON091118 <vannon.fs1993@gmail.com>`,
   Body ausführlich, ohne Emoji, ohne Co-Autor, ohne „Generated with“ und ohne
   Fremdnamen. Kein Commit und kein Push ohne Prüfung.
7. **Keine Secrets.** Nicht in Dateien, Commits, Logs oder Markdown.
8. **Ein Branch je Auftrag.** Kein Direkt-Commit auf `main`, kein Force-Push,
   kein History-Rewrite, kein Löschen fremder Refs oder Daten.
9. **Freigabe.** Ein Repo-Agent öffnet höchstens den PR. Merge, Deploy und
   Publish entscheidet der Inhaber.
10. **Auditoren lesen.** Keine Builds, keine Änderung, keine eigene Arbeit
    prüfen.
11. **Erst verstehen, dann urteilen.** Ein Befund ohne Pfad, Zeile oder Beleg
    ist eine Meinung.

## 4. Rollen der Repo-Arbeit

Eine Rolle, ein Auftrag, ein Fertig-Kriterium, eine Stop-Bedingung.

| Rolle | Auftrag | Pflichtlektüre | Schreibrecht | Fertig wenn | Stop bei |
|---|---|---|---|---|---|
| **Plan** | Stand messen, Reihenfolge festlegen | `AGENTS.md`, `todo.md`, `docs/ROADMAP.md`, letztes Audit | keins | jeder Befund hat Pfad oder Kommando | unklarem Scope |
| **Backend** | Code, Schema, Router, Persistenz | `docs/ARCHITEKTUR.md`, `docs/SYSTEMBESCHREIBUNG.md`, betroffene Tests | `factory/lib/**`, `factory/server/**`, `factory/test/**` | Gate grün, Doku im selben Turn | rotem Gate, Migration ohne Rückweg |
| **UI** | Leitstand, Bühne, Module | `factory/ui/DESIGN.md`, `docs/ARCHITEKTUR.md` §1 | `factory/web/**`, `factory/ui/**`, Build | `build:ui` und UI-Suiten grün | Unterordner für ausgelieferte Module, zweiter Renderer |
| **Doku** | eine Wahrheit pro Thema, Versionen führen | `docs/DOKU.md`, `todo.md`, `CHANGELOG.md`, `docs/ROADMAP.md` | Doku, `AGENTS.md` | `npm run test:docs` grün | doppelter Wahrheit, fehlendem Beleg |
| **Test** | beweisen, was läuft, und was nicht | `factory/test/suites.mjs`, Systembeschreibung §Tests und Nachweise | `factory/test/**` im Auftrag | Ergebnis namentlich, Erwartung gepflegt | unregistrierter Suite, stiller Erwartung |
| **Review** | Scope, Risiko, Beweis prüfen | Auftrag, Diff, Gate-Log | nichts | Befund mit Schweregrad und Datei | fehlendem Diff oder Lauf |
| **Audit** | 10 Kategorien bewerten, Aufträge formulieren | `AGENTS.md`, `docs/DOKU.md`, Phasenbelege | nichts | Bericht nach §7, Note und Schwelle | eigener Arbeit als Prüfgegenstand |
| **Release** | Git nach Freigabe, Hooks aktiv | `todo.md` §Arbeitsregeln, `.githooks/` | Git-Refs nach Freigabe | Freigabe, sauberer Baum, `hooks:install` | Force-Push, fremdem Ref, fehlender Freigabe |

Ohne Auftrag gehört `factory/test/**` der Test-Rolle. Die Backend-Rolle ändert
dort nur mit einem Test-Auftrag.

## 5. Audit-Matrix — sechs Scopes

Ein Audit prüft die Repo-Arbeit, nicht die Runtime. Jeder Auditor liest
statisch: Dateien, Suche, Links. Kein Terminal, kein Build, keine Änderung. Wer
die Änderung gebaut hat, auditiert sie nicht.

| ID | Scope | Kernfragen |
|---|---|---|
| **A1** | Doku-Wahrheit | WIP-Anker gleich neuester Changelog-Anker? Zweite Liste, alte Zahl, Aussage ohne Gate? |
| **A2** | Interne Regeln und LLM-Eignung | Kann ein fremdes LLM ohne Rückfrage starten? Gibt es Grenze, Rolle, ersten Schritt, Stop und Selbstcheck? Sind es Grundregeln statt bytegenauer Vorgaben? Bleibt Produktwissen draußen? |
| **A3** | Code- und Pfadwahrheit | Existiert jeder genannte Pfad und jedes Kommando? Stimmen die Rollenbereiche? |
| **A4** | Audit- und Phasenprozess | Sind Kategorien, Schwelle, Blocker, Aggregation und Auftragsformat definiert? Werden offene Aufträge des letzten Audits geprüft? Folgt der Ablauf dem Rhythmus orientieren, planen, handeln, prüfen, abschließen? |
| **A5** | Repo-Hygiene und Identität | Keine Secrets, kein Fremd-Commit, keine CI-Behauptung, keine Merge-Reste? Prüft die Regel auch die Erzwingung im Release-Pfad? |
| **A6** | Gate- und Testwahrheit | Verweist die Datei für Belege auf die Produktdokumente statt sie zu wiederholen? Ist `test:deep` als Release-Abnahme ehrlich benannt? |

## 6. Bewertung — 10 Kategorien

Skala 0.00 bis 10.00, zwei Nachkommastellen, kaufmännisch gerundet, keine
Kategorie aufrunden. Jede der zehn Kategorien bekommt eine Note, auch wenn der
Beleg dünn ist; die Grenze steht dann unter „Nicht geprüft“. Jede Note braucht
einen Satz Begründung und einen Beleg (Pfad mit Zeile oder Kommando).

| # | Kategorie | 10.00 heißt |
|---|---|---|
| 1 | Auftragstreue | exakt der verlangte Scope |
| 2 | Doku-Wahrheit | jede Aussage aktuell und belegt |
| 3 | Evidenz und Gate-Beleg | Lauf, Datum, Ergebnis genannt |
| 4 | Code- und Pfadkorrektheit | Pfade, Namen, Zeilen stimmen |
| 5 | Testabdeckung der Änderung | der geänderte Pfad ist geprüft |
| 6 | Architektur und Struktur | Grenzen und Flat-Regel gehalten |
| 7 | Repo-Hygiene und Identität | sauberer Baum, richtige Identität |
| 8 | Rückverfolgbarkeit | Audit-Kette und offene Aufträge gepflegt |
| 9 | Betriebssicherheit | Rechte, Grenzen, keine Secrets |
| 10 | WIP-Führung | `todo`/`CHANGELOG`/`ROADMAP`/`DOKU` konsistent |

**Schwelle:** 8.50, keine Kategorie unter 7.00, kein harter Blocker. Die
Gesamtnote einer Phase ist das Minimum der sechs Scope-Noten.

**Harte Blocker:** veraltete Aussage in einer Pflichtdoku; erfundene PASS-Zahl;
Secret im Baum; fremde Commit-Identität; rotes `npm run test:docs`.

**Vorlaufprüfung:** Ergebnisse des letzten Audits lesen. Jeder offene Auftrag
ist erledigt (mit Beleg) oder bleibt offen. Ohne diesen Abgleich ist das Audit
ungültig.

**Patt:** Ein abweichender Auditor schreibt eine Minderheitsnotiz. Der Inhaber
entscheidet. Ein harter Blocker wird nie überstimmt.

**Teil-Neuprüfung:** Nach einer Reparatur ersetzt nur die neue Scope-Note die
alte. Die Gesamtnote bleibt das Minimum der sechs letzten Noten, jede mit
Commit und Datum. Ein Release-Merge verlangt alle sechs Noten am selben Commit.

## 7. Audit-Bericht

```
Scope: <genau einer von A1–A6>
Geprüfter Commit: <sha, vom Lead gestellt>
Datum: <JJJJ-MM-TT>
Nicht geprüft: <Liste mit Grund>

User Aufgabe
ERGEBNIS LETZTES AUDIT (Auftrags-IDs: erledigt / offen)
1.  Auftragstreue .......... 0.00 — Befund (pfad:zeile)
...
10. WIP-Führung ........... 0.00 — Befund
Bewertung: Ø 0.00 / Schwelle 8.50 / Blocker: keine|genannt

Umsetzungsaufträge zur Abnahme
A1-O1 Ziel — Datei — Abnahme — Nachweis
```

Prüfe Aussage, Beleg und nächsten Schritt, nicht die Byte-Form. Jeder Auftrag
nennt ID, Ziel, Datei, Abnahme und Nachweis. Der Auditor schreibt keine Datei.
Der **Lead** ist der Agent, der den Auftrag führt; er legt die Sammelakte unter
`docs/audits/status/` ab.

## 8. Ablauf einer Phase

1. **Orientieren** — Stand, offene Punkte, letztes Audit.
2. **Planen** — Scope, Dateien, Abnahme.
3. **Handeln** — Code und Doku im selben Turn.
4. **Prüfen** — das kleinste Gate, das die Änderung deckt.
5. **Auditieren** — A1 bis A6, getrennt, read-only.
6. **Reparieren** — nur die Aufträge. Danach prüft der betroffene Scope erneut;
   alle sechs nur nach einer Strukturänderung.
7. **Abnehmen** — Checkliste §10 vollständig, Sammelakte unter
   `docs/audits/status/` abgelegt, Gesamtnote über der Schwelle.
8. **Freigeben** — nur der Inhaber merged; der Agent öffnet höchstens den PR.

Ein Zwischen-Merge verlangt das Gate der Änderung. Ein Release-Merge verlangt
zusätzlich `npm run test:deep` Exit 0. Das ist unsere Abnahme, keine
Runtime-Regel.

PR-Text: Ergebnis, Änderungen, Prüfung (Kommando und Ergebnis), Offen, Audit,
Freigabe. Dieselbe Identität wie bei Commits.

## 9. Prüfwerkzeuge

Welches Kommando was belegt und was nicht, steht in
[`docs/SYSTEMBESCHREIBUNG.md`](docs/SYSTEMBESCHREIBUNG.md#tests-und-nachweise).
Hier nur die Regeln für den Umgang damit:

- Nimm das kleinste Gate, das die Änderung deckt.
- Nenne das Kommando und sein Ergebnis; keine Summe ohne Namen.
- Docker ist optionale Abnahme, kein Gate.
- `test:deep` ist die Release-Abnahme, nicht der Befehl für jeden Zwischenstand.
- Zahlen stehen in [`factory/test/suites.mjs`](factory/test/suites.mjs) oder in
  [`docs/metrics/factory-metrics.csv`](docs/metrics/factory-metrics.csv).

## 10. Doku-Pflichten und Checkliste

Besitz und Gate je Dokument stehen in [`docs/DOKU.md`](docs/DOKU.md). Vor jedem
Commit:

- [ ] `todo.md`-Kopf: WIP-Anker = neuester Changelog-Anker
- [ ] erledigte Punkte raus, kein `[x]`
- [ ] Changelog-Eintrag, Roadmap-Zeile, Suffix-Liste
- [ ] Cut bei 300 Zeilen, Ältestes nach `docs/changelog/ARCHIV.md`
- [ ] Systembeschreibung bei Mechanik, Architektur bei Struktur
- [ ] neue Prüfung in `suites.mjs` eingetragen
- [ ] `metrics:sync` bei Zahlen
- [ ] `npm run hooks:install` je Klon gelaufen
- [ ] Sammelakte unter `docs/audits/status/`, je Scope Datum und Commit

## 11. Selbstcheck vor der Meldung

1. Ist jede Aussage am aktuellen HEAD wahr?
2. Habe ich das kleinste passende Gate laufen sehen?
3. Weiß der nächste Agent, was er als Nächstes tun soll?

Wenn eine Antwort „nein“ ist: nicht „fertig“ melden.

## 12. Änderungen an dieser Datei

| Datum | Änderung | Grund |
|---|---|---|
| 2026-12-09 | Erste Fassung als Matrix-Index | veralteter `todo.md`-Kopf, fehlende Briefings |
| 2026-12-09 | Stop-Bedingungen, Branch-Regeln, Aggregation | Audit A1–A6, Runde 1 |
| 2026-12-09 | Produkt FACTORY und Repo-Arbeit getrennt | Vermischung von Runtime- und Team-Regeln |
| 2026-12-09 | Produktwissen entfernt, nur interne Regeln | FACTORY gehört in die Produktdokumente |
