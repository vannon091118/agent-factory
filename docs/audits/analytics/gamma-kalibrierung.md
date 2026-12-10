# Gamma-Kalibrierung: Werkzeug, Lauf, Ergebnis

Gemessen am 2026-12-10 mit `factory/tools/gamma-calibration.mjs` gegen den
Bestand in `factory/data/factory.db`.

## Was das Werkzeug tut

Es zieht aus `agent_work_telemetry` je Provider die Fälle mit gefüllter Spalte
`context_atoms` — also `atom_id`, `position_x` und `format_flags` aus dem
Prompt-Bau — und schätzt `rho_max` als die Stelle im Raster 0 … 0.2, an der
`Gamma = exp(-Σ priorität · rho(position) · tau(format))` den gebuchten
`quality_score` am besten trifft (kleinste Fehlerquadratsumme). Ausgegeben
werden Fallzahl, Schätzwert, RMSE, SSE und ob die Mindestfallzahl erreicht ist.
Modul: `factory/lib/analytics/gamma-calibration.mjs`, Mindestfallzahl
`GAMMA_CALIBRATION_MIN_CASES = 30`.

Das Werkzeug schreibt **nicht** in `GAMMA_PROVIDER_RHO_MAX`. Ein gemessener Wert
wird von Hand eingetragen, mit Fallzahl im Kommentar. Bis dahin gilt der Default
`GAMMA_RHO_MAX = 0.03`.

## Ergebnis dieses Laufs

```
rho_max Default 0.03 · Mindestfallzahl 30 je Provider
Provider-Overrides eingetragen: 0
Keine Provider mit gemessenen Abschnitten in der Telemetrie.
Die Tabelle bleibt leer, bis ein Mensch einen gemessenen Wert eintraegt.
```

Damit ist die Kalibrierung **nicht** erledigt, sondern nur messbar: der Bestand
enthält keine Fälle aus einem echten Provider-Lauf. Ohne API-Key liefert die
Fabrik simulierte Jobs; ein simulierter Fall ist keine Messung und dürfte auch
die Mindestfallzahl nicht erfüllen.

## Was die Abnahme braucht

1. Je Provider mindestens 30 gebuchte Jobs mit `context_atoms` aus echten
   Modell-Läufen.
2. `node factory/tools/gamma-calibration.mjs --provider <name> --json` und den
   Schätzwert mit Fallzahl und RMSE im Kommentar der Override-Tabelle nennen.
3. `factory/test/gamma-calibration.mjs` prüft weiter, dass die Tabelle leer
   bleibt, solange das nicht passiert ist — ein eingetragener Wert ohne
   Fallzahl macht die Abnahme rot.

## Prüfung des Werkzeugs ohne echte Provider

`node factory/test/gamma-calibration.mjs` (11 Prüfungen, Gate): Verweigerung
bei n = 29, Rückgewinn eines bekannten `rho = 0.05` und `0.12` aus
konstruierten Fällen (Abweichung ≤ 0.002), Fälle ohne Abschnitte zählen nicht,
30 gebuchte Zeilen durch `recordAgentWorkTelemetry` werden gelesen, und die
Override-Tabelle ist nach dem Lauf weiter leer.
