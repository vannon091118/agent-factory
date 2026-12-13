# Doku-Kanon

Diese Datei ist die Landkarte der Dokumentation. Sie sagt, welches Dokument
welche Wahrheit besitzt, wann es geändert wird und welches Gate es prüft. Wer
eine Aussage an zwei Stellen pflegt, hat bald zwei Wahrheiten — und die
streiten sich dann vor Publikum.

Pflichtreihenfolge: AGENTS.md → (nur bei einem Review: 0-REVIEW-VECTOR-MATRIX.md → docs/DEFINITIONEN.md →) README.md → docs/SYSTEMBESCHREIBUNG.md → docs/ROADMAP.md → todo.md → CHANGELOG.md → docs/changelog/ARCHIV.md → docs/ARCHITEKTUR.md

## Pflichtdokumente

| Dokument | Wahrheit | Wann ändern | Gate |
|---|---|---|---|
| [`0-REVIEW-VECTOR-MATRIX.md`](../0-REVIEW-VECTOR-MATRIX.md) | Bewertungsmodell für jedes unabhängige Review: Analyse-Gate, Vektoren, Evidenz, Priorität | nur wenn sich die Bewertungsregel ändert | keins (Regelwerk, kein Messartefakt) |
| [`README.md`](../README.md) | Einstieg, Geschichte, FAQ, erster Start | nur wenn sich der Einstieg ändert | `docs-kanon.mjs` (Budget: Warnung; FAQ; nennt es ein Testergebnis, muss die Zahl zum Messstand passen) |
| [`docs/DOKU.md`](DOKU.md) | Pflichtreihenfolge, Besitz und Lebenszyklus | bei jeder neuen Doku | dieses Gate |
| [`docs/DEFINITIONEN.md`](DEFINITIONEN.md) | Gate, Probe, Beweis, belegt, UNVERIFIED, behoben, entschieden, Eigentümer, akzeptiert, Release-Score | bei jeder Begriffsänderung | kein eigenes Gate; `docs-kanon.mjs` prüft die verlinkten Pflichtdokumente |
| [`docs/SYSTEMBESCHREIBUNG.md`](SYSTEMBESCHREIBUNG.md) | Mechanik, Tests, Bugfixes, Betrieb | bei technischer Änderung | `docs-kanon.mjs` (Pflichtabschnitte) |
| [`docs/ROADMAP.md`](ROADMAP.md) | Zielbild, Etappen, Scope | bei Etappen- oder Scope-Änderung | `docs-kanon.mjs` (Abschnitte; Versionshistorie ist nur Verweis, Versionsnennung: Warnung) |
| [`todo.md`](../todo.md) | ausschließlich offene Arbeit | jeder Turn | `docs-kanon.mjs` (kein `[x]`; Kopfzählung: Warnung) |
| [`CHANGELOG.md`](../CHANGELOG.md) | abgeschlossene Arbeit je Version | je Version | `docs-kanon.mjs` (Cut, Version, Reihenfolge) |
| [`docs/changelog/ARCHIV.md`](changelog/ARCHIV.md) | Changelog-Überlauf, persistent | beim Cut bei 300 Zeilen | `docs-kanon.mjs` (existiert, verlinkt) |
| [`docs/ARCHITEKTUR.md`](ARCHITEKTUR.md) | Ist-Struktur mit geprüften Ankern | bei Strukturänderung | `docs-architektur.mjs` (Pfade, Anker, Fassade, kein zweiter Messstand) |
| [`MILESTONES.md`](../MILESTONES.md) | Tiefenarchiv vor dem Changelog | eingefroren, nur Nachtrag | kein Gate, nur verlinkt |
| [`docs/metrics/factory-metrics.csv`](metrics/factory-metrics.csv) | der letzte Messstand, datiert: Datum, Commit, Dauer, PASS, FAIL, fehlende Pflichtfälle | Pre-Commit-Sync | `metrics:sync` schreibt; `docs-kanon.mjs` prüft die Tabellenstruktur |
| [`docs/audits/testkette/runner-messung.md`](audits/testkette/runner-messung.md) | **der eine** Messblock: Datum, Commit, Dauer, PASS/FAIL/fehlend, Rotation | nach einem vollständigen Lauf (`npm run metrics:record`) | `docs-metrics.mjs --check` (Quelle, Block, Frische) |
| [`docs/archiv/**`](archiv/README.md) | verdichtete Phasen-Audits: Beleg mit Datum, keine Pflichtwahrheit | beim Schnitt, wenn ein Audit abgeschlossen ist | kein Gate; offene Arbeit gehört nach `todo.md` |
| `docs/audits/**` | nur noch Messquellen und laufende Audits: `runner-messung.md`, `metrics.json`, `cvar-stichprobe.md`, `governance/2026-12-12.md`, `statik-2026-12-12.md` mit den Rohbelegen unter `statik-teile/`, Pflichtziele aus Verträgen | eingefroren, nur Nachtrag | kein Gate außer den Quellen, die ein Gate liest |
| [`docs/banners/README.md`](banners/README.md) | Rezept der Raster-Grafiken im README | bei jeder neuen oder ersetzten Grafik | `docs/banners/build.mjs` (Format, Maße, README-Verweise) |

## Regeln

1. **Eine Wahrheit pro Thema.** Einstieg im README, Mechanik in der
   Systembeschreibung, Struktur in der Architektur, Absicht in der Roadmap,
   Historie im Changelog, Zahlen in der CSV. Kein Dokument wiederholt ein
   anderes als Ersatz für einen Link.
2. **Erledigt ist nicht offen.** Abgehakte Arbeit wandert im selben Turn aus
   `todo.md` in `CHANGELOG.md`. `todo.md` enthält keinen einzigen Haken.
   Ausnahme ist der Status `behoben`: er bleibt stehen, bis die Abnahme belegt
   ist, und verschwindet dann im selben Turn. Definition: `docs/DEFINITIONEN.md`.
3. **Cut bei 300 Zeilen.** Wächst `CHANGELOG.md` darüber, ziehen die ältesten
   Versionen unverändert nach `docs/changelog/ARCHIV.md`. Das Archiv ist
   persistent und wird nie gekürzt; der Changelog bleibt lesbar.
4. **Versionen sind Anker.** Das Muster ist `x.y.zz`. Kollidieren zwei parallele
   Arbeiten auf derselben Version, bekommt die spätere einen Suffix:
   `0.0.10`, `0.0.10b`, `0.0.10c`, `0.0.10d`, `0.0.10e`, `0.0.10f`, `0.0.10g`, `0.0.10h`,    `0.0.10i`, `0.0.10j`. Der Suffix steht nur im Changelog; die Roadmap
   führt keine zweite Chronik. Niemand renumeriert hinterher. Nach `z` ist die Reihe zu Ende: die
   nächste Version ist die nächste Patchstelle (sie zählt um eins hoch), kein Doppelbuchstabe,
   keine dritte Stelle.
5. **Kein GitHub Actions.** Auf dem Konto laufen keine Workflows; es gibt keine
   CI-Datei und keine Aussage, die eine CI als Beleg behauptet. Der lokale
   Gate-Lauf ist der Nachweis. Das ist **Werkbank-Zustand**, kein Release-Blocker;
   die zwei Betriebsarten stehen in `AGENTS.md`.
6. **Die Architektur kommt zuletzt.** Sie beschreibt den Zustand, den alle
   anderen Dokumente zusammen ergeben. Kollidieren zwei Beschreibungen, gewinnt
   nicht die ältere und nicht die lautere, sondern die, die beide Zustände
   widerspruchsfrei verbindet — integrativ, redundanzfrei, ohne angeklebten
   Widerspruch.
7. **README ist kein Handbuch.** Bugfixes, interne Details, Testmatrizen und
   Kennzahlen gehören in die Systembeschreibung und in die CSV. Das README
   erklärt den Einstieg und beantwortet Fragen; es wird deshalb seltener
   angefasst.
8. **Keine erfundene Doku.** Ein Abschnitt ohne prüfbaren Bezug ist Prosa. Wo
   eine Zahl behauptet wird, muss sie stimmen: Testergebnisse stehen im
   Messblock, alles andere wird am Baum gemessen, nicht abgeschrieben.
9. **Ein Audit ist ein Beleg, keine Wahrheit.** Eine Aussage aus
   `docs/audits/**` gilt für den Tag, an dem sie gemessen wurde. Sobald sie in
   Changelog oder `todo.md` steht, ist die Audit-Datei historisch; niemand
   pflegt sie nach. Ausnahme sind die Messquellen, die ein Gate liest:
   `docs/audits/testkette/metrics.json`, `runner-messung.md` und die beiden
   `merge-verify`-Dateien. Sie bleiben liegen, bis das Gate eine neue Quelle
   bekommt.
10. **Zahlen haben einen Besitzer.** Ein Testergebnis gehört in den Messblock
   (`runner-messung.md`), der Lauf selbst in die CSV, die Pflichtfälle in
   `factory/test/checks.mjs`. Modul-, Zeilen- und Prüfzahlen je Suite haben
   keinen Besitzer mehr: sie wurden entfernt, nicht gepflegt. Ein Dokument,
   das eine Zahl selbst führt, führt die zweite Wahrheit — und ein Gate, das
   nur prüft, dass eine Zahl irgendwo vorkommt, prüft nichts.
