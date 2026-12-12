# Definitionen

Verbindliche Begriffe für dieses Repo. Gilt für `AGENTS.md`, `CLAUDE.md`,
`docs/DOKU.md`, `todo.md`, alle Audits und jeden Review. Wer einen Begriff anders
benutzt, benennt ihn hier um oder lässt es. Stand: 2026-12-12.

## Die zehn Begriffe

| Begriff | Festlegung in einem Satz | Wer ihn setzen darf |
|---|---|---|
| **Gate** | Ein Gate ist ein Kommando mit Exit-Code, das eine Abnahme entscheidet — `npm run test:docs`, die Gate-Suiten in `npm test` und der Pre-Push-Hook. | Der Code (`factory/test/suites.mjs`); kein Dokument und kein Prompt. |
| **Probe** | Eine Probe prüft nur, ob ein Werkzeug oder Weg verfügbar ist (`gh --version`, Chromium-Start), nicht ob das Ergebnis gut ist. | Der Testlauf (`factory/test/probes.mjs`). |
| **Beweis** | Ein Beweis ist ein wiederholbarer Lauf mit Kommando, Exit-Code und Datum, dessen Rohbeleg im Baum liegt. | Wer den Lauf ausführt; ohne Rohbeleg niemand. |
| **belegt** | `belegt` heißt, dass eine benannte Datei, ein Commit oder ein Lauf die Aussage stützt; ohne diese Angabe ist sie es nicht. | Wer die Aussage schreibt, mit Pfad, Commit oder Log. |
| **UNVERIFIED** | `UNVERIFIED` ist ein Evidenz-Vermerk für eine einzelne Prüfung oder Behauptung, die nicht ausgeführt oder nicht entschieden werden konnte; es ist kein PASS, kein FAIL und kein Status in `todo.md`. | Der Prüfer, im Review zusätzlich der Review-Agent. |
| **behoben** | `behoben` heißt, der Fix steht im Baum und ein Commit oder Lauf belegt ihn; der Punkt bleibt nur bis zur belegten Abnahme in `todo.md` und wandert dann in `CHANGELOG.md`. | Wer den Fix nachweist; die Abnahme macht der Betreiber oder ein unabhängiger Lauf. |
| **entschieden** | `entschieden` heißt, die Festlegung gilt und es ist keine Umsetzung mehr offen; bleibt eine Umsetzung offen, ist der Punkt `beauftragt`, nicht `entschieden`. | Der Betreiber oder der benannte Entscheider. |
| **Eigentümer** | In `todo.md` ist `Eigentümer` der Status „Entscheid liegt beim Betreiber, keine Codeänderung“; außerhalb von `todo.md` bezeichnet das Wort den fachlichen Halter (Orchestrator als Eigentümer des Laufs, `owner` einer Eskalation) und ist kein Status. | Nur der Betreiber schließt einen `Eigentümer`-Punkt. |
| **akzeptiert** | `akzeptiert` heißt, der Betreiber nimmt ein benanntes Restrisiko mit Datum, Grund und Tragweite schriftlich an; ohne diese drei Angaben ist nichts akzeptiert. | Ausschließlich der Betreiber. |
| **Release-Score** | Der Release-Score ist `min(Gesamt-Score, zutreffende Obergrenze)` nach `0-REVIEW-VECTOR-MATRIX.md` §7 und wird nie vom Umsetzenden gesetzt. | Ausschließlich der unabhängige Review-Agent. |

## Abweichungen, die dieser Schnitt vereinheitlicht hat

Stand der Prüfung: Basis `d454fbe`. Jede Zeile nennt den Widerspruch, nicht die
Meinung. Die Zeilenangaben gelten für diesen Stand; `todo.md` wurde mit #143
auf „nur offene Punkte“ umgestellt, deshalb nennt die Spalte dort den damaligen
Abschnitt, nicht die heutige Zeile.

| Pfad:Zeile | Abweichung | Aufgelöst durch |
|---|---|---|
| `AGENTS.md:1` | Keine der zehn Definitionen vorhanden; die Datei war nur ein Einstieg. | Verweis auf diese Datei, Abschnitt „Zwei Betriebsarten“. |
| `CLAUDE.md:1` | Ebenso: nur Verweis auf die Matrix, kein Begriff festgelegt. | Verweis auf diese Datei. |
| `docs/DOKU.md:34-36` vs. `todo.md`, Status-Regel | DOKU sagt „Erledigt ist nicht offen, todo.md enthält keinen Haken“; `todo.md` führt `behoben` als Status, also erledigte Arbeit ohne Abnahme. | `behoben` gilt nur bis zur belegten Abnahme; DOKU-Regel 2 nennt die Ausnahme. |
| `todo.md`, Status-Regel vs. `0-REVIEW-VECTOR-MATRIX.md:209` | `todo.md` sagt „UNVERIFIED ersetzt keinen Status“; die Matrix nennt es „Status `UNVERIFIED`“. | Eine Definition: Evidenz-Vermerk, kein Status. Matrix-Wortlaut angepasst. |
| `todo.md`, Belegregel vs. `docs/ARCHITEKTUR.md:7` und `:707` | Die Belegregel fordert „Lauf oder Datei“; die Architektur führt für denselben Zustand das dritte Wort „nicht belegt“. | `belegt` und `UNVERIFIED` sind die einzigen zwei Vokabeln; „nicht belegt“ ist Prosa, kein Vermerk. |
| `todo.md`, Status-Regel vs. die drei dort als `entschieden` geführten Punkte | `entschieden` heißt „nichts zu tun“, drei so markierte Punkte tragen aber noch offene Umsetzung. | `entschieden` nur ohne offene Umsetzung; sonst `beauftragt`. |
| `todo.md`, Status-Regel vs. `docs/SYSTEMBESCHREIBUNG.md:289` | `Eigentümer` ist in `todo.md` ein Status und in der Systembeschreibung eine Rolle („Eigentümer des Laufs“). | Zwei Geltungsbereiche, ausdrücklich getrennt. |
| `README.md:153` vs. `README.md:163` vs. `docs/DOKU.md:45-47` | Drei Namen für dieselbe Sache: „das Gate meldet“, „der lokale Lauf ist der Nachweis“, „der lokale Gate-Lauf“. | Eine Definition: Gate = Kommando mit Exit-Code; der Hook fährt es. |
| `todo.md`, P0 Benutzerprofil vs. `0-REVIEW-VECTOR-MATRIX.md:301` | „ausdrücklich akzeptieren“ und „akzeptiertes Restrisiko“ ohne Form und ohne Eigentümer. | `akzeptiert` braucht Datum, Grund, Tragweite und den Betreiber. |
| `docs/SYSTEMBESCHREIBUNG.md:669` vs. `README.md:153` | „kein Beweis für alle Betriebsarten“ und „Prosa ist kein Beleg“ gebrauchen Beweis und Beleg austauschbar. | `belegt` stützt, `Beweis` ist der reproduzierbare Lauf; beides steht oben. |

## Umgebungen

Zwei Umgebungen, zwei Namen, keine Synonyme. Aufgenommen am 2026-12-12,
Basis `main` @ `ec14fbf`.

| Name | Festlegung in einem Satz | Schreibweise |
|---|---|---|
| **BUFFY B** | Diese Cloud-Umgebung ist `BUFFY B`: Linux, Agent-Workspace, Vorschau auf Port 3003, kein Windows. | immer `BUFFY B`, ohne Suffix |
| **BUFFY A** | Jede Instanz auf einem Windows-Gerät ist `BUFFY A`, je Gerät durchnummeriert. | `BUFFY A`, `BUFFY A-2`, `BUFFY A-3` |

1. **Jede Doku, die eine Umgebung meint, benutzt genau diesen Namen.** „Werkbank“,
   „lokal“, „diese Maschine“, „dieser Rechner“ und „hier“ sind keine
   Umgebungsnamen; sie werden ersetzt, sobald eine Umgebung gemeint ist.
2. **Betriebsart ist keine Umgebung.** `Werkbank` und `Release`
   (`AGENTS.md`) meinen Repo und Zielkonto. Beide Betriebsarten laufen in
   BUFFY A und in BUFFY B; wer ein Gerät meint, schreibt den Umgebungsnamen.
3. **Keine Synonyme, keine Kürzel.** Kein `WB`, kein `A/B`, keine Umschreibung
   wie „die Windows-Kiste“. Ein neuer Name ist eine neue Umgebung und braucht
   einen Eintrag in dieser Tabelle.
4. **Commit-Bodies nennen die Umgebung**, in der gebaut oder getestet wurde
   (Beispiel: „gebaut in BUFFY B“). Ein Beleg ohne Umgebung ist halb.

## Doku-Grenzen

1. **10 MiB für `docs/` ohne `docs/archiv/`.** Die Summe wird gemessen, nicht
   geschätzt; Gate ist `kanon.archivgrenze` in `npm run test:docs`.
2. **Über der Grenze wandert das Älteste unverändert** nach `docs/archiv/`
   (Bilder und Belege) oder `docs/changelog/ARCHIV.md`. Das Original bleibt in
   der Git-Historie; niemand löscht, niemand komprimiert nach.
3. **Das Archiv ist unveränderlich.** Jede Zahl darin ist eine Momentaufnahme
   und trägt den Commit, gegen den sie gemessen wurde.
4. **Doku wird gekürzt statt ergänzt.** Eine neue Aussage ersetzt die alte an
   ihrer einen Stelle; keine zweite Fassung daneben, keine Zahl in drei Dateien.

## Konfliktarme Form

Die Form, die zwei gleichzeitige Agents nicht in einen Marker laufen lässt:

1. **Feste Abschnittsreihenfolge** je Dokument; die Pflichtreihenfolge steht in
   `docs/DOKU.md`.
2. **Anhänge unten an einem definierten Anker.** Neue Abschnitte hängen am Ende
   ihres Dokuments, nie mitten zwischen bestehende.
3. **Keine Umnummerierung bestehender Einträge**, keine Umschreibung bereits
   gemergter Abschnitte.
4. **Jede Aussage genau eine Heimat.** Besitzliste: `docs/DOKU.md`.
5. **Tabellen mit stabiler erster Spalte.** Zeilen werden angehängt, nicht
   umsortiert.
6. **Versionen nie rückwirkend umbenennen.** Eine Kollision bekommt den
   nächsten freien Suffix; das ist der einzige erlaubte Eingriff an einer
   Versionszeile.
7. **Der PR-Body beschreibt den Konflikt selbst:** Basis-Commit, angefasste
   Dateien, je Konflikt eine Zeile zur Lösung.
