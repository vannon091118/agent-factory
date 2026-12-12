# Doku-Kanon

Diese Datei ist die Landkarte der Dokumentation. Sie sagt, welches Dokument
welche Wahrheit besitzt, wann es geändert wird und welches Gate es prüft. Wer
eine Aussage an zwei Stellen pflegt, hat bald zwei Wahrheiten — und die
streiten sich dann vor Publikum.

Pflichtreihenfolge: 0-REVIEW-VECTOR-MATRIX.md → docs/DEFINITIONEN.md → README.md → docs/SYSTEMBESCHREIBUNG.md → docs/ROADMAP.md → todo.md → CHANGELOG.md → docs/changelog/ARCHIV.md → docs/ARCHITEKTUR.md

## Pflichtdokumente

| Dokument | Wahrheit | Wann ändern | Gate |
|---|---|---|---|
| [`0-REVIEW-VECTOR-MATRIX.md`](../0-REVIEW-VECTOR-MATRIX.md) | Bewertungsmodell für jedes unabhängige Review: Analyse-Gate, Vektoren, Evidenz, Priorität | nur wenn sich die Bewertungsregel ändert | keins (Regelwerk, kein Messartefakt) |
| [`README.md`](../README.md) | Einstieg, Geschichte, FAQ, erster Start | nur wenn sich der Einstieg ändert | `docs-kanon.mjs` (Budget, FAQ, keine Zahlen) |
| [`docs/DOKU.md`](DOKU.md) | Pflichtreihenfolge, Besitz und Lebenszyklus | bei jeder neuen Doku | dieses Gate |
| [`docs/DEFINITIONEN.md`](DEFINITIONEN.md) | Gate, Probe, Beweis, belegt, UNVERIFIED, behoben, entschieden, Eigentümer, akzeptiert, Release-Score | bei jeder Begriffsänderung | kein eigenes Gate; `docs-kanon.mjs` prüft die verlinkten Pflichtdokumente |
| [`docs/SYSTEMBESCHREIBUNG.md`](SYSTEMBESCHREIBUNG.md) | Mechanik, Tests, Bugfixes, Betrieb | bei technischer Änderung | `docs-kanon.mjs` (Pflichtabschnitte) |
| [`docs/ROADMAP.md`](ROADMAP.md) | Zielbild, Etappen, Scope, Versionslinie | bei Etappen- oder Scope-Änderung | `docs-kanon.mjs` (Abschnitte, Version) |
| [`todo.md`](../todo.md) | ausschließlich offene Arbeit | jeder Turn | `docs-kanon.mjs` (kein `[x]`) |
| [`CHANGELOG.md`](../CHANGELOG.md) | abgeschlossene Arbeit je Version | je Version | `docs-kanon.mjs` (Cut, Version, Reihenfolge) |
| [`docs/changelog/ARCHIV.md`](changelog/ARCHIV.md) | Changelog-Überlauf, persistent | beim Cut bei 300 Zeilen | `docs-kanon.mjs` (existiert, verlinkt) |
| [`docs/ARCHITEKTUR.md`](ARCHITEKTUR.md) | Ist-Struktur mit geprüften Ankern | bei Strukturänderung | `docs-architektur.mjs` (Anker, Zahlen) |
| [`MILESTONES.md`](../MILESTONES.md) | Tiefenarchiv vor dem Changelog | eingefroren, nur Nachtrag | kein Gate, nur verlinkt |
| [`docs/metrics/factory-metrics.csv`](metrics/factory-metrics.csv) | datierte Kennzahlen | Pre-Commit-Sync | `metrics:sync` schreibt; `docs-kanon.mjs` prüft die Tabellenstruktur |
| [`docs/archiv/**`](archiv/README.md) | verdichtete Phasen-Audits: Beleg mit Datum, keine Pflichtwahrheit | beim Schnitt, wenn ein Audit abgeschlossen ist | kein Gate; offene Arbeit gehört nach `todo.md` |
| `docs/audits/**` | nur noch Messquellen und laufende Audits: `runner-messung.md`, `metrics.json`, `cvar-stichprobe.md`, `governance/2026-12-12.md`, Pflichtziele aus Verträgen | eingefroren, nur Nachtrag | kein Gate außer den Quellen, die ein Gate liest |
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
   `0.0.10`, `0.0.10b`, `0.0.10c`, `0.0.10d`, `0.0.10e`, `0.0.10f`, `0.0.10g`, `0.0.10h`,    `0.0.10i`, `0.0.10j`. Der Suffix steht im Changelog und in der
   Roadmap. Niemand renumeriert hinterher. Nach `z` ist die Reihe zu Ende: die
   nächste Version ist die nächste Patchstelle (`0.0.14`), kein Doppelbuchstabe,
   keine dritte Stelle.
5. **Kein GitHub Actions.** Auf dem Konto laufen keine Workflows; es gibt keine
   CI-Datei und keine Aussage, die eine CI als Beleg behauptet. Der Gate-Lauf in
   BUFFY B oder BUFFY A ist der Nachweis. Das ist **Werkbank-Zustand**, kein
   Release-Blocker; die zwei Betriebsarten stehen in `AGENTS.md`.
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
   eine Zahl behauptet wird, steht sie in der CSV oder in einem Gate.
9. **Ein Audit ist ein Beleg, keine Wahrheit.** Eine Aussage aus
   `docs/audits/**` gilt für den Tag, an dem sie gemessen wurde. Sobald sie in
   Changelog oder `todo.md` steht, ist die Audit-Datei historisch; niemand
   pflegt sie nach. Ausnahme sind die Messquellen, die ein Gate liest:
   `docs/audits/testkette/metrics.json`, `runner-messung.md` und die beiden
   `merge-verify`-Dateien. Sie bleiben liegen, bis das Gate eine neue Quelle
   bekommt.
10. **Zahlen haben einen Besitzer.** Testsummen gehören in den Messblock,
   Struktur- und Größenzahlen in die CSV, Abnahmeschwellen in
   `factory/test/suites.mjs`. Ein Dokument, das eine dieser Zahlen selbst
   führt, ist die zweite Wahrheit — und wird auf einen Verweis gekürzt.
11. **Umgebungen haben zwei Namen.** `BUFFY B` ist diese Cloud, `BUFFY A` jede
   Instanz auf einem Windows-Gerät. „lokal" und Umschreibungen für das Gerät
   sind keine Umgebungsnamen; gemeint ist immer der Umgebungsname. `Werkbank`
   und `Release` sind Betriebsarten, keine Umgebungen. Festlegung:
   `docs/DEFINITIONEN.md`, Abschnitt „Umgebungen".
12. **Doku wird gekürzt statt ergänzt.** Eine neue Aussage ersetzt die alte an
   ihrer einen Stelle; neue Abschnitte hängen unten an einem Anker, bestehende
   werden nicht umnummeriert oder umgeschrieben. Über 10 MiB (ohne
   `docs/archiv/`) wandert das Älteste unverändert ins Archiv; Gate ist
   `kanon.archivgrenze`.
