# Belege S2 — keylose Kandidaten + A2

Stand: 2026-12-06. Alle Läufe auf dem Arbeitsstand dieses Branches, ohne echte
Provider-Credentials (lokale Stubs). Rohlogs sind die unveränderten Ausgaben der
Kommandos; `checksums.sha256` bindet sie.

**Nachgemessen:** 2026-12-10 · **Status:** belegt. `sha256sum -c checksums.sha256`
laeuft im Ordner ohne Fehler durch (13/13 Dateien, Exit 0). Kein Log wurde
angefasst; diese README steht nicht in der Pruefsummenliste.

## Was bewiesen wird

| Datei | Kommando | Ergebnis | Beweis |
| --- | --- | --- | --- |
| `routing-keyless.log` | `npm run test:keyless` | 7/7 | `routableProvider()` als eine Regel, keylos im Scan, keylos ausgeführt ohne `Authorization`, keyloser Pin, Gewicht 0 pausiert, Pin ohne Key ist laut (`no_key`) |
| `routing-cooldown.log` | `npm run test:cooldown` | 4/4 | Cooldown auf Route 1 → Route 2 wird fertig; nur eine Route → ein Warteversuch (1500 ms) mit `routing.key_wait`; gedeckelt → `keys_busy` |
| `routing-fallback.log` | `npm run test:fallback` | 6/6 | S1-Rangfolge unverändert: Gewicht 10 verliert gegen gelernte Qualität, Route 1 mit 500 → Route 2 |
| `e2e.log` | `node factory/test/e2e.mjs` | 80/80 | Daemon-Pfad: keyloser konfigurierter Provider wird nie ausgeführt, Route-Konstanz bei Config-Wechsel, Resume nach Crash |
| `routing-live.log` | `node factory/test/routing-live.mjs` | 13/13 | 429 → nächste gerankte Route, Grund im Trace, Scores ohne Strafe für den erfolgreichen Provider |
| `model-pool.log` | `npm run test:models` | 62/62 | Pool/Katalog/Vertrag unverändert |
| `model-pool-ui.log` | `npm run test:models:ui` | 35/35 | Pool-UI unverändert |
| `weights.log` | `npm run test:weights` | 35/35 | Gewichtssemantik unangetastet |
| `routing-policy.log` | `npm run test:routing` | 8/8 | Strategien/Scopes unverändert |
| `routing-matrix.log` | `node factory/test/routing-matrix.mjs` | 7/7 | Matrix-Annahmen unverändert |
| `routing-db.log` | `node factory/test/routing-db.mjs` | 7/7 | Persistenz/Cooldown-Roundtrip unverändert |
| `session-api.log` | `node factory/test/session-api.mjs` | 18 PASS / 9 FAIL | **vorbestehend**: `kein routbares Pool-Modell`, am unveränderten HEAD identisch |
| `delegation-loop.log` | `node factory/test/delegation-loop.mjs` | 18 PASS / 20 FAIL | **vorbestehend**: gleicher Grund, Kaskade der Delegationskette |

## Grenzen

- Kein echter Provider-Call: alle Läufe nutzen `127.0.0.1`-Stubs. Live-Verhalten
  (echte 429, Latenz, Tageslimits) ist damit nicht belegt.
- `session-api` und `delegation-loop` bleiben rot; der Grund ist älter als S1/S2 und
  in `docs/audits/routing/S2.md` als Abnahmeauftrag 4 geführt.
- Voller `npm test` ist ohne `gh`, Chromium und Docker nicht lauffähig; geprüft ist die
  oben genannte Teilmenge, nicht der Gesamtläufer.
- Keylose Provider werden nicht auf Erreichbarkeit geprüft (kein Health-Gate); ein toter
  lokaler Port kostet genau einen Versuch, dann greift die Rangfolge.

## Prüfsummen

`checksums.sha256` (SHA-256 über jede Logdatei) wird nach dem letzten Lauf erzeugt:
`sha256sum *.log > checksums.sha256`.
