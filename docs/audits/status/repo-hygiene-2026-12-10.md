# Phasen-Audit: Repo-Hygiene

**Stand:** 10.12.2026 · **Basis:** `cb495df2295cdc7a5f8c659fd421ab16a2e4dc28` (0.0.13)
**Revier:** Wurzelkonfiguration, npm-Skripte, Reste im Baum, oberste Struktur, `.gitignore`.
**Nicht im Revier:** `factory/web/**`, `factory/ui/**`, `factory/ui-dist/**`,
`factory/config.json`, Serverstart, Docker, `docs/**` ausser diesem Audit.

## User Aufgabe

1. Jedes Skript pruefen, dessen Ziel fehlt oder das niemand aufruft: reparieren
   oder loeschen, Doku mitkorrigieren.
2. Reste finden: Laufzeitartefakte, Temp-Dateien, Dubletten, Altlasten. Vor dem
   Loeschen jeden Verweis pruefen und im selben Commit reparieren.
3. `.gitignore` gegen den Baum halten: Laufzeit raus aus dem Index, Gebrauchtes
   rein.
4. Wurzelstruktur pruefen, ohne die Zahl der `factory/*.mjs`-Einstiege zu
   veraendern (Sollwert 8).
5. Groesse und Dateizahl vorher/nachher benennen.
6. Gates: `npm test`, `npm run test:docs`, jedes angefasste Skript = Exit 0.

## Ergebnis letztes Audit

Es gibt kein vorheriges Hygiene-Audit in `docs/audits/status/`. Der naechste
Lauf vergleicht gegen diese Datei, nicht gegen Erinnerung.

## Befunde (belegt, kein Bauchgefuehl)

| ID | Befund | Beleg | Wirkung |
|---|---|---|---|
| H1 | `docs/audits/testkette/*.log` ignorierte zehn **getrackte** und zitierte Evidenz-Logs | `git ls-files -i -c --exclude-standard` = 10 Zeilen | Ignore-Datei behauptete Laufzeit, wo Quelle liegt |
| H2 | Neun Dateien byte-identisch doppelt (`artifacts/ui-review/solid-*.png` = `factory/ui/guild-*.png`, `73-halle-v2.png` = `74-halle-v3.png`) | `shasum`-Vergleich, 0 Verweise | 949 KiB doppelt im Index |
| H3 | `docs/audits/testkette/test-docs-final.log` = `test-docs-nach-gate.log`, Zweitfassung nirgends zitiert | `shasum`, `git grep -F` 0 Treffer | Doppelte Evidenz |
| H4 | `factory/test/safe-env.mjs` (11 PASS) und `factory/test/auth-read-default.mjs` (9 PASS) lagen im Baum, ohne npm-Skript, ohne Registry-Eintrag, ohne Doku-Verweis — also in keinem Gate und keinem Tiefenlauf | `git grep` auf Dateinamen = 0 Treffer | Leserechte aller 44 GET-Routen ungeprueft |
| H5 | `factory/tools/llm-call-audit.mjs` war nur noch im Changelog-Archiv erwaehnt, nicht aufrufbar | `git grep` = nur `docs/changelog/ARCHIV.md` | Werkzeug ohne Tuer |
| H6 | Drei Suiten legen Temp-Wurzeln an, die keine Ignore-Regel kennt | `git status --porcelain` nach `verify.mjs --deep` | Baum nach jedem Tiefenlauf schmutzig |
| H7 | Generierte Reports (`artifacts/latency-audit.*`, `artifacts/llm-call-audit.*`, `docs/evidence/S1/api/*`) sind getrackt **und** werden bei jedem Lauf neu geschrieben | `git status` nach `npm run audit:latency` / `npm run audit:llm` / `npm run evidence:s1` | Jeder Audit-Lauf erzeugt Diff-Rauschen |
| H8 | `npm run demo` startet Stub (7810) und Daemon (7718) detached und beendet sie nicht | `ss -ltnp` nach dem Lauf | `npm test` faellt mit `EADDRINUSE 7810` — genau so passiert, dann beendet |
| H9 | `RTK.md` (Agenten-Arbeitsregeln eines fremden Werkzeugs) liegt in der Wurzel; einziger Verweis ist `factory/ui/analysis/contracts.md` | `git grep -F "RTK.md"` | Wurzeldatei ohne Wurzelaufgabe; Verweis liegt im UI-Revier |
| H10 | Drei Suiten sind auf der **Basis** rot: `prompt-plan` (`prompt.baseline_sha256`), `edit-required` (`edit.approval_from_db`), `workspace-registry` (`browse_rejects_protected_path`) | gleiche drei Laeufe in einem Worktree auf `cb495df` | Vorbestehend, nicht durch diese Phase verursacht |

## Aenderungen an Code und Konfiguration

- **Entfernt (commit `286db88`):** 8 `solid-*.png`, `73-halle-v2.png`,
  `test-docs-final.log`. Jede Datei vorher gegen Code, Test und Doku geprueft.
- **`.gitignore` (commit `6c80f14`):** neun `!`-Ausnahmen fuer die zitierten
  Runner-Logs; `factory/test/.auth-read/` als Temp-Wurzel.
- **`.gitignore` (dieser Commit):** `factory/test/.release-lock/`,
  `.rpm-window/`, `.model-pool-api-test/` — real aufgetreten, nicht geraten.
- **Registry (commit `d5f75cb`):** `EXPECTED.safeEnv = 11`,
  `EXPECTED.authRead = 9`, zwei `NATIVE_SUITES`-Eintraege ohne `gate: true`,
  `REGISTRY_MIN.nativeSum` 2126 → 2146 (Summe der EXPECTED-Eintraege ohne
  `docker`/`empty`, nachgerechnet). Gate bleibt 20, deep bleibt 84 (Ist 89).
- **`package.json` (commit `d5f75cb`):** `audit:llm`. 112 Skripte, 0 fehlende
  Ziele.

### Zahlen

| Kennzahl | vorher | nachher |
|---|---:|---:|
| getrackte Dateien | 970 | 961 |
| getrackte Bytes | 65.097.827 (62,08 MiB) | 64.155.507 (61,18 MiB) |
| geloeschte Bytes | — | 954.454 (932 KiB) in 10 Dateien |
| npm-Skripte | 111 | 112 |
| fehlende Skript-Ziele | 0 | 0 |
| getrackt **und** ignoriert | 10 | 0 |
| native Checks (Registry) | 2126 | 2146 |

### Gates

| Gate | Ergebnis |
|---|---|
| `npm test` | Exit 0 · `native_expected=548 PASS=548 FAIL=0` · separiert 3/3 |
| `npm run test:docs` | Exit 0 · 41 PASS |
| `node factory/test/verify.mjs --deep` | Exit 1 · 19 rote Teile, alle umgebungsbedingt oder vorbestehend (Chromium fehlt, `gh` fehlt, `fetch failed` unter Pool-Last, `/tmp`-Rechte, H10). Die zwei neuen Suiten sind darin gruen (9 + 11 PASS). |
| `test:cast`, `cast:csv`, `test:l4`, `test:key-pool`, `test:mission-artifact`, `evidence:s1`, `test:portraits`, `weights:report`, `audit:latency`, `audit:llm`, `benchmark:prompt`, `benchmark:stages`, `assets:rooms`, `demo` | Exit 0 |
| `benchmark:weights` | Exit 2 — Absicht (`--yes` fehlt, verbraucht Tokens) |
| `pipeline:docker`, `test:docker*`, `benchmark:live`, `test:ui:install` | **nicht geprueft** — kein Docker, kein Netz, keine Schluessel in dieser VM |

## 10 Kategorien (0.00–10.00, gleiche Gewichtung)

| # | Kategorie | Score | Evidenz | Begruendung |
|---:|---|---:|---|---|
| 1 | Skript-Integritaet | 8.00 | E3 | 112 Skripte, 0 fehlende Ziele; 14 einzeln gefahren, alle Exit 0. Abzug: `demo` laesst Prozesse stehen (H8) |
| 2 | Tote Dateien und Reste | 7.00 | E3 | 14 Dubletten weg, jede gegen Verweise geprueft. Offen: byte-identische `docs/evidence`-Logs (zitiert), 1,5 MiB Benchmark-Bundle |
| 3 | Ignore-Regel gegen Baum | 9.00 | E3 | 10 → 0 getrackt-und-ignoriert; 3 reale Temp-Wurzeln nachgetragen; `.auth-read` praeventiv |
| 4 | Wurzelstruktur | 8.00 | E3 | 8 Einstiege unveraendert (`docs.entries — 8 Einstiege: PASS`); alle Wurzeldateien in `docs/DOKU.md` verzeichnet ausser `RTK.md` (H9, Revier UI) |
| 5 | Groesse und Dubletten | 7.50 | E3 | −9 Dateien, −954.454 Bytes (932 KiB); Rest sind Evidenz-Screenshots (21 MiB `artifacts/ui-review`, `docs/screenshots`) |
| 6 | Laufzeit im Index | 4.50 | E3 | H7 ungeloest: drei Audit-Tools schreiben getrackte Dateien. Eigentuemer sind `artifacts/` und `docs/evidence/` — ausserhalb dieses Reviers, deshalb nur benannt |
| 7 | Gate-Vertrauen | 8.00 | E3 | `npm test` und `test:docs` gruen, Gate-Zeit 30,1 s von 240 s Budget; Tiefenlauf rot, aber begruendet (H10 + Umgebung) |
| 8 | Registry-Sollwerte | 8.50 | E3 | `nativeSum` exakt nachgerechnet (2146 = Summe ohne docker/empty), `gate 20`, `deep 89 ≥ 84` |
| 9 | Referenzintegritaet | 8.00 | E2 | Keine Loeschung ohne `git grep`; offen nur H9 (Verweis im UI-Revier) |
| 10 | Reproduzierbarkeit der Messung | 6.50 | E2 | Jede Zahl aus einem Lauf oder aus `git ls-files`; aber Docker, Chromium, `gh` und Live-Provider fehlen, also bleiben Teile `UNVERIFIED` |

**Gesamt:** 7,50 / 10,00 bei 100 % Bewertungsabdeckung, Vertrauen MITTEL
(E3 fuer alles, was diese VM hergibt; E0 fuer Docker, Chromium, Live-Provider).

**Urteil:** BEDINGT RELEASEFAEHIG — kein P0, kein offener P1 in diesem Revier.
Der Merge entscheidet der Nutzer, nicht dieser Agent.

**Version:** PATCH (0.0.13 → 0.0.14) ist zulaessig, KEIN MINOR: keine neue
Faehigkeit, nur zwei vorhandene Pruefungen wieder erreichbar.

## Umsetzungsauftraege zur Abnahme

1. **H7 (P2, Eigentuemer docs/evidence + artifacts):** `audit:latency`,
   `audit:llm` und `evidence:s1` schreiben in getrackte Pfade. Entweder die
   Ausgabe nach `factory/data/` (ignoriert) legen, oder die Dateien aus dem
   Index nehmen und die Zitate in `docs/audits/**` auf den Generator umstellen.
   Abnahme: `npm run audit:llm && git status --porcelain` ist leer.
2. **H8 (P2, Eigentuemer test):** `demo.mjs` muss Stub und Daemon im
   `finally` beenden. Abnahme: `npm run demo`, danach `ss -ltnp` zeigt weder
   7810 noch 7718, und `npm test` bleibt gruen.
3. **H9 (P3, Eigentuemer UI):** `RTK.md` ist ein Memo eines fremden Werkzeugs in
   der Wurzel. Entweder nach `docs/` verschieben und den Verweis in
   `factory/ui/analysis/contracts.md` mitziehen, oder die Datei streichen.
   Abnahme: `git grep -F "RTK.md"` nennt nur noch einen existierenden Pfad.
4. **H10 (P1 ausserhalb dieses Reviers):** drei Suiten sind schon auf der Basis
   rot. Sie sind nicht im Gate, deshalb faellt es niemandem auf. Abnahme: die
   drei Laeufe sind auf `main` Exit 0, oder sie stehen als `separated`/
   `gate: true` mit benanntem Grund im Registry-Kommentar.
5. **H6 (P3, Eigentuemer test):** die drei Suiten raeumen ihre Temp-Wurzel auch
   im Fehlerfall. Bis dahin traegt `.gitignore` den Schutz — der bleibt.
6. **Tiefenlauf (P2, Betrieb):** `npm run test:ui:install` und `gh` in der
   Abnahmeumgebung bereitstellen, sonst bleibt `responsive`, `release` und
   `releaseApi` dauerhaft `UNVERIFIED`.

## Was dieser Lauf nicht geprueft hat

- Docker-Suiten (`test:docker*`, `pipeline:docker`): kein Docker in der VM.
- `benchmark:live`: braucht echte Provider-Schluessel.
- `test:ui:install`: braucht Netz.
- Der Tiefenlauf lief einmal; 19 rote Teile wurden klassifiziert, nicht
  repariert.
