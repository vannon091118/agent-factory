# Testlinie — Messstand

Zwei Dinge zählen: was der letzte volle Lauf ergeben hat, und wie lange die
Standardlinie braucht. Alles andere steht im Lauf-Log, nicht in der Doku.

<!-- testmetrics:start -->
**Letzter voller Lauf (2026-12-13 @ `3951de6`):** 72.071 ms · PASS=512 FAIL=0 missing=0 not_run=0 · rotation=9/9 · GATE pass.
<!-- testmetrics:end -->

- **Standardlinie** (`npm test`): die Suiten mit `fast: true`, ohne Netz,
  Browser, LLM und Container. Zeitfenster je Suite: zweimal die eigene Messung,
  mindestens 60 s; Summe mindestens 120 s. Gemessen wird diese Linie, nicht
  geschätzt.
- **Tiefenlauf** (`npm run test:deep`), **E2E** und **Container** laufen nur auf
  ausdrückliche Anweisung. Sie hängen nicht am Push.
- **Quelle:** `docs/metrics/testrun-<datum>.log` und `.time`, beide versioniert.
  `npm run docs:metrics` prüft den Block gegen die Quelle;
  `npm run metrics:record` fährt einen neuen Lauf und schreibt beides.
- **Keine Sollzahlen:** jede Einzelprüfung besteht oder fällt für sich. Fehlt
  ein Pflichtfall aus `factory/test/checks.mjs`, ist das rot — die Erwartung
  wird nicht auf den Ist-Stand gezogen.
