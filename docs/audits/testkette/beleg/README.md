# Beleg-Ordner der Metrik-Quelle

Hier liegt die getrackte Quelle des Messblocks, den `factory/test/docs-metrics.mjs`
aus `docs/audits/testkette/metrics.json` in `runner-messung.md`, `CHANGELOG.md`
und `factory/README.md` schreibt.

## Was hier liegt

| Datei | Rolle |
|---|---|
| `metrik-quelle.txt` | Auszug des letzten Messlaufs: `# Datum:`, `wall_ms=`, `SUMMARY`, `GATE`, `rotation` in genau dem Format, das der Parser liest |

Die Rohlogs (`merge-verify.log`, `runner-final.log`, `baseline-verify.log`,
`runner-sequential.log`, `runner-hardened-parallel.log`,
`runner-gate-parallel.log`, `runner-gate2-parallel.log`, `mission-fails.log`,
`test-docs-final.log`, `test-docs-nach-gate.log`) sind Laufzeit, stehen in
`.gitignore` und sind seit `cb495df` nicht mehr getrackt. Vollständig nachlesbar:
`git show cb495df:docs/audits/testkette/<name>`.

## Wie die Quelle gebunden ist

Zwei Stufen, beide in `docs/banners/build.mjs` (Aufruf im Gate `npm run test:docs`):

1. **Inhalt (aktiv).** `SUMMARY`, `GATE`, `rotation`, `# Datum:` und `wall_ms=`
   in der Quelle müssen zeichengleich zu `nativeExpected`, `pass`, `fail`,
   `notRun`, `gate`, `rotation`, `measuredAt` und `wallMs` in `metrics.json`
   passen. Ein umbenanntes, vertauschtes oder verkürztes Belegfile fällt damit
   auf, ohne dass jemand die Dateigröße oder mtime vergleichen muss.
2. **Prüfsumme (offen, Feld fehlt).** Gewünscht ist ein Feld `sourceSha256` in
   `docs/audits/testkette/metrics.json`: der SHA-256 der Datei, auf die
   `sourceLog` zeigt, als Hex-String. Ist das Feld gesetzt, prüft der Lauf es
   hart und meldet jede Abweichung. Fehlt es, gibt der Lauf den Sollwert als
   `HINWEIS` aus und bleibt grün.

**Wer das Feld setzt:** nicht dieses Paket. `metrics.json` gehört dem Doku-Agenten,
der dort den echten Messlauf einträgt. Er setzt beim Schreiben:

```json
"sourceLog": "docs/audits/testkette/beleg/metrik-quelle.txt",
"sourceTime": "docs/audits/testkette/beleg/metrik-quelle.txt",
"sourceSha256": "<sha256 des Belegfiles>"
```

Am einfachsten im Generator, nicht von Hand: `factory/test/docs-metrics.mjs`
(`--from-log`) schreibt `metrics.json`; dort gehört `sourceSha256` neben
`sourceLog`/`sourceTime`. Danach ist die Prüfsummenstufe ohne weitere Änderung
scharf.

## Was diese Bindung nicht leistet

Sie sagt nicht, dass der Messlauf von heute ist. Sie sagt nur, dass die Zahlen im
Messblock zu der Datei passen, die als Quelle genannt ist. Ob der Lauf aktuell
ist, steht als Datum im Block selbst.
