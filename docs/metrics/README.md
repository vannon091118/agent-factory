# Zahlenstand

`factory-metrics.csv` ist die datierte Zahlenhistorie des Repos. Eine Spalte pro
Synchronisation, eine Zeile pro Kennzahl. Wer wissen will, wann eine Zahl
gewachsen ist und wie der Rand gerade aussieht, liest die CSV statt neun
Markdown-Dateien zu vergleichen.

## Aufbau

- Erste Zeile: `metric,` plus je eine Spalte pro Stand, Zeitstempel in UTC
  (`YYYY-MM-DDTHH:MMZ`).
- Erste Spalte: Kennzahl, alphabetisch sortiert.
- Werte: Ganzzahlen. Einzige Ausnahme ist `testrun_measured_at` (Datum des
  letzten Testlaufs). Leere Zelle heisst: diese Kennzahl gab es zu diesem
  Zeitpunkt nicht.
- Kein Commit-Hash, keine PR-Nummer. Die Spalte gilt fuer den Zeitpunkt, an dem
  sie geschrieben wurde (Commit-Zeit), nicht fuer einen Ref. Alles, was nach dem
  Commit passiert, ist bewusst nicht Teil der Datei.
- Bestehende Spalten werden nie umgeschrieben, ausser es ist dieselbe Minute.

## Was drin steht

- **Struktur:** Module unter `factory/lib/**`, UI-Module, Einstiege, Testmodule,
  Doku-Dateien.
- **Groessen:** Zeilenzahlen der Module, die in der Architektur als Zahl stehen,
  plus Bundle-Bytes des L4-Builds.
- **Registry:** Gate-/Deep-Teile (Floor und Ist getrennt), native Sollsume,
  erwartete Pruefungen gesamt und im Gate, je Suite eine Zeile.
- **Messstand:** Wandzeit, PASS/FAIL/not_run, Rotation, Speedup — gelesen aus
  `docs/audits/testkette/metrics.json`, nicht neu gemessen. Deshalb traegt jede
  Spalte `testrun_measured_at` mit sich: der Wert gilt fuer den letzten Lauf,
  nicht fuer den Commit.
- **Paket:** Anzahl npm-Skripte, davon Testskripte.

## Befehle

```bash
npm run metrics:sync      # Spalte anlegen oder aktualisieren, Datei stagen
npm run metrics:resolve   # Merge-Konflikt zusammenfuehren + neue Spalte
```

Der Sync vergleicht zuerst mit der letzten Spalte: sind alle Werte gleich,
entsteht keine neue Spalte. Die Historie zeigt Aenderungen, nicht Commits.

## Automatik

`npm run hooks:install` setzt `core.hooksPath` auf `.githooks`. Der
Pre-Commit-Hook ruft den Sync auf und staged die CSV. Er blockiert nie: Fehler
werden als Warnung ausgegeben, der Commit laeuft weiter. Ist die Datei im
Merge-Konflikt, fasst der Hook sie nicht an (sonst wuerde `git add` eine Seite
als Aufloesung eintragen), sondern verweist auf den naechsten Befehl.

## Merge-Konflikt mit `main`

```bash
npm run metrics:resolve
git commit
```

Der Befehl liest beide Seiten samt Kopfzeilen, vereinigt die Spalten ueber ihren
Zeitstempel, traegt genau dann eine neue Spalte ein, wenn die aktuellen Zahlen
von der letzten Spalte abweichen, und staged das Ergebnis. Kein Zellenpuzzle,
keine Reihenfolge-Diskussion, kein Deadlock: der Befehl nimmt kein Lock und
wartet auf keinen anderen Prozess.

## Grenzen

- Die CSV ist ein Snapshot, keine Assertion. Die Doku-Gates pruefen weiter den
  Baum gegen `docs/ARCHITEKTUR.md`; die CSV behauptet nichts, sie notiert.
- Zahlen gelten zum Zeitpunkt ihrer Spalte. Wer eine alte Spalte liest, liest
  den Stand von damals, nicht den heutigen.
- Der Sync zaehlt mit denselben Regeln wie `factory/test/docs-architektur.mjs`.
  Wer dort die Zaehlweise aendert, aendert sie hier mit — sonst entstehen zwei
  Zahlen fuer dieselbe Sache.
