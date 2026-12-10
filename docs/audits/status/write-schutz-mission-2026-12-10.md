# Audit 2026-12-10 — Schreibschutz für Missionslogik und Gewichtung

## User-Auftrag

Ein High-Finding gegen `main` (`cb495df`, Version `0.0.13`) schließen: In
`factory/lib/paths.mjs` fehlten in `WRITE_PROTECTED_PATHS` die Pfade
`factory/lib/mission` und `factory/lib/weighting.mjs`. Beides ist von einem Job
mit Schreibrecht überschreibbar. Erst prüfen, ob der Fall schon abgefangen ist;
dann Liste, Test und Doku nachziehen. Kein Merge durch den Agenten.

## Ergebnis des letzten Audits

Kein direktes Vorgänger-Audit zu diesem Finding. Der eigene adversariale Review
hat es als **F-001 high** geführt (`docs/evidence/ap-c-plan-final.md:40`), im
Stand `0.0.13` war es nicht abgebildet. Offene Punkte aus
`docs/audits/status/offene-arbeit-2026-12-08.md` (O1–O30) bleiben bestehen und
sind **nicht** Teil dieses Auftrags; sie fließen nur in Kategorie 9 ein.

## Ist-Prüfung vor der Änderung

| Prüfung | Ergebnis |
|---|---|
| `isWriteProtectedPath('factory/lib/mission/gate.mjs')` | `false` |
| `isWriteProtectedPath('factory/lib/weighting.mjs')` | `false` |
| `isWriteProtectedPath('factory/lib/mission.mjs')` | `false` |
| `isWriteProtectedPath('factory/lib/mission/plan.mjs')` | `false` |
| andere Schicht (`COPY_ONLY_SKIPS`, Workspace-Kopie, Edit-Freigabe) | fängt nichts ab: `COPY_ONLY_SKIPS` enthält nur `.git`, `node_modules`, `.freebuff`; die Edit-Freigabe erlaubt Schreiben, sie begrenzt keinen Pfad |
| alle Nutzer von `isWriteProtectedPath` | `lib/tools.mjs` (`assertWritableReal`, `resolveWritable`), `lib/hooks.mjs` (Pre-/Post-Guard), `lib/mission/artifact.mjs` — alle lesen dieselbe Liste |

**Befund: OPEN.** Kein Beleg für eine zweite Schutzschicht.

## Änderung

- `WRITE_PROTECTED_PATHS` ergänzt um `factory/lib/mission.mjs`,
  `factory/lib/mission` (Stufen, Gate, Plan, Advance, Lock, Marker, Report,
  Battle) und `factory/lib/weighting.mjs`.
- `factory/test/paths-guard.mjs`: vier Verhaltensprüfungen — Schreibversuch auf
  `factory/lib/mission/gate.mjs`, `factory/lib/weighting.mjs` und
  `factory/lib/mission.mjs` wird abgewiesen; eine normale Zieldatei bleibt
  erlaubt. Keine Liste-gegen-sich-selbst-Prüfung.
- `EXPECTED.pathsGuard` 17 → 21, `REGISTRY_MIN.nativeSum` 2126 → 2130.
- `docs/ARCHITEKTUR.md` (Guard-Zeile) und `docs/SYSTEMBESCHREIBUNG.md`
  (Hausordnung 1) nennen den Schutz; keine weitere Doku angefasst.
- `PROTECTED_PATHS` und `WRITE_PROTECTED_PATHS` laufen nicht weiter
  auseinander: jeder `PROTECTED_PATHS`-Eintrag wird bereits über
  `isProtectedPath` vor dem Schreiben geprüft (`paths.copy_covers_protected`).

## 10 Kategorien (0.00–10.0)

| # | Kategorie | Score | Kriterium |
|---|---|---|---|
| 1 | Vision-Treue | **9.00** | Die Runtime schützt ihre eigene Abbruchbedingung; ein Job kann die Grenze, die ihn prüft, nicht umschreiben |
| 2 | Guard-Durchsetzung | **9.20** | Fehlende Pfade ergänzt, alle drei Schichten (`hooks`, `tools`, `artifact`) lesen dieselbe Liste |
| 3 | Missions-/Gate-Integrität | **9.00** | `mission.mjs`, `mission/` mit Gate und Plan sind schreibgeschützt; Abbruch ist nicht mehr modellseitig aufhebbar |
| 4 | Gewichtungs-Integrität | **9.00** | `weighting.mjs` schreibgeschützt; Skalen sind nicht mehr agentenseitig umdefinierbar |
| 5 | Testwahrheit | **9.00** | Verhaltensprüfung über `preToolUse` mit Pfad und Grund, plus erlaubte Gegenprobe; kein Selbstvergleich |
| 6 | Sollwert-Synchronität | **9.00** | `pathsGuard` 21, `nativeSum` 2130, nachgerechnet über `EXPECTED` ohne `docker`/`empty` |
| 7 | Doku-Wahrheit | **8.80** | Nur die zwei Stellen geändert, die den Schutz behaupten; Audit mit Datum und Beleg |
| 8 | Scope-Treue | **9.20** | Keine Fremddatei, keine andere Doku, kein Merge, kein Force |
| 9 | Prozess-/Commit-Regeln | **8.00** | Identität des Repo-Inhabers, ausführlicher Body, kein Co-Authored-By; offene Altfunde O1–O30 bleiben offen und sind nicht diesem Auftrag zuzurechnen |
| 10 | Abnahme-Reife | **9.00** | `npm test` Exit 0 auf dem Änderungsstand; Merge bleibt beim Nutzer |

**Gesamt: 8.92 / 10.00** (ungewichtetes Mittel).

**Schwelle für PR-/Merge-Freigabe:** Gesamt ≥ 7.50, keine Kategorie < 5.00,
kein offener P0 im Auftrag, `npm test` Exit 0. Stand: **GO für PR** — der Merge
erfolgt ausschließlich durch den Nutzer.

## Umsetzungsaufträge zur Abnahme

1. **A1 — Pfadliste.** `factory/lib/paths.mjs`: `factory/lib/mission.mjs`,
   `factory/lib/mission`, `factory/lib/weighting.mjs` in
   `WRITE_PROTECTED_PATHS`. Abnahme: `node factory/test/paths-guard.mjs` Exit 0
   mit 21 PASS-Zeilen.
2. **A2 — Verhaltensnachweis.** `factory/test/paths-guard.mjs`: drei Deny-Fälle
   und ein Allow-Fall über `preToolUse`. Abnahme: `paths.deny_mission_gate_with_reason`,
   `paths.deny_weighting_with_reason`, `paths.deny_mission_root_with_reason`,
   `paths.allow_normal_target` alle PASS.
3. **A3 — Sollwerte.** `factory/test/suites.mjs`: `pathsGuard: 21`,
   `REGISTRY_MIN.nativeSum: 2130`. Abnahme: `npm test` Exit 0, keine
   `registry.shrunk`-Zeile.
4. **A4 — Doku.** `docs/ARCHITEKTUR.md` und `docs/SYSTEMBESCHREIBUNG.md` nennen
   Missionslogik und Gewichtung als schreibgeschützt. Abnahme:
   `npm run test:docs` Exit 0.
5. **A5 — Abnahme durch den Nutzer.** Push auf den Branch, PR stellen, Merge
   durch den Repo-Inhaber. Kein Agent merged.
