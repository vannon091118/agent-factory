# Branches: was zur Integration nötig ist (Stand 10.12.2026)

Auftrag: die fünf Remote-Branches ohne PR in eine Reihenfolge bringen, die der
Repo-Inhaber selbst abarbeiten kann. **Diese Datei merged nichts.** Der Agent
hat ausschließlich gelesen und simuliert; kein Ref wurde verändert, kein
Konflikt aufgelöst, keine fremde Branch gepusht.

- Ausgangsstand: `origin/main` = `2699166`, Arbeitsbranch
  `freebuff/7240634cf6c28b8cccfd62d3` = `8994a8d` plus die Commits dieses Laufs.
- Konfliktbefund je Branch aus `git merge-tree --write-tree --name-only`
  (Git ≥ 2.38). Das ist eine **Simulation**: sie zeigt die Konfliktdateien und
  schreibt ein Baum-Objekt, aber sie erzeugt keinen Merge-Commit und keinen Ref.
- `npm test` auf dem Ausgangsstand: 567/567, Exit 0. Diese Zahl ist der Nenner
  für jede Abnahme unten.

## Reihenfolge und Begründung

| # | Branch | Aktion | Warum an dieser Stelle |
|---|---|---|---|
| 1 | `e2e/preview-first` | rebasen, integrieren | kleinster Eingriff im Testpfad, und jede spätere Browser-Abnahme hängt daran |
| 2 | `cleanup/nullrisiko` + `cut/monolithen` → **eine** Branch `struktur/integration` | zusammenlegen, dann integrieren | beide auf `4776aa5`, gleiche Abnahme; die beiden Berührungen mit `schema.mjs` und `guild.mjs` sind vor dem Produkt-Feature billiger |
| 3 | `experiment/rpm-baseline` | Beleg sichern, Branch verwerfen | die Messung ist Beleg für einen offenen P0/P1-Punkt, der Branch selbst ist kein Quellstand |
| 4 | `lebendig/leitstand` | rebasen, reviewen, integrieren | Produkt-Feature, muss gegen den integrierten Stand laufen; berührt `schema.mjs` und `suites.mjs` wie die Schritte davor |

Nach jedem Schritt gilt: `npm test` Exit 0, `npm run test:docs` Exit 0, und die
Zahl in `factory/test/suites.mjs` (`REGISTRY_MIN.nativeSum`) ist der gemessene
Wert — nicht der alte.

## 1. `e2e/preview-first` — `3258cfc`, Basis `4776aa5`

12 Dateien, +806/−389, ein Commit: ein `chromium.launch` in `test/browser.mjs`,
`proveTarget` prüft Health, `/api/status` und L4-Einstieg vor dem ersten Klick.

**Simulation gegen `main`:** Baum `fa7b449`, genau **ein** Konflikt:
`factory/test/suites.mjs`. Kein Konflikt in `todo.md` (die Branch hängt dort
nur einen Abschnitt an, `main` hat denselben Abschnitt unverändert).

Was der Nutzer tun muss:

```sh
git switch e2e/preview-first
git rebase main
# Konflikt nur in factory/test/suites.mjs: beide Seiten halten.
# Von main: EXPECTED.responsive = 8, authReadDefault = 9, safeEnv = 11,
#           gate: true bei promptPlan/authReadDefault/safeEnv,
#           REGISTRY_MIN = { gate: 22, deep: 83, nativeSum: 2106 }.
# Von der Branch: ihr eigener Einstieg und ihre Zaehlung.
# Niemals die Sollwerte auf den alten Stand zuruecksetzen, nur weil der
# Konflikt dort steht.
npm ci && npm test && npm run test:docs
```

**Abnahme:** `npm test` Exit 0 mit der neuen Summe; `REGISTRY_MIN.nativeSum`
auf diese Summe; `prompt-plan` und `docs-metrics --check` bleiben grün.
**Grenze:** der Browserpfad selbst läuft nur auf einem Host mit
`libglib2.0-0`; hier ist er `UNVERIFIED`, nicht grün.

## 2. „struktur“ aus `cleanup/nullrisiko` + `cut/monolithen`

Beide auf `4776aa5`, verhaltensneutral, gleiche Abnahme.

- `cleanup/nullrisiko` (`9998727`, 4 Commits, 28 Dateien, +208/−521): 24
  Exporte ohne Leser, `shared/narrative.mjs` ohne Importeure entfernt.
- `cut/monolithen` (`e8a31fc`, 3 Commits, 24 Dateien, +3812/−3575): `guild.mjs`,
  DDL und `relation.mjs` in Module geteilt, Exporte unverändert.

**Simulation (cleanup in cut):** Baum `79cbe38`, genau **ein** Konflikt:
`factory/lib/guild.mjs`. `docs/ARCHITEKTUR.md` mischt automatisch. Der Grund
ist inhaltlich: `cut` hat die Datei in `factory/lib/guild/*` zerlegt, `cleanup`
hat in derselben Datei tote Exporte entfernt.

Was der Nutzer tun muss:

```sh
git switch -c struktur/integration origin/cut/monolithen
git merge --no-ff origin/cleanup/nullrisiko
# Konflikt factory/lib/guild.mjs: die Datei existiert in der Zielform nicht
# mehr. Nicht den alten Rumpf zurueckholen. Pruefen, ob die von cleanup
# entfernten Exporte in den neuen Modulen noch exportiert werden, und die
# Loeschung dort nachziehen.
git grep -n "shared/narrative" -- factory || true   # muss leer sein
node factory/test/guild.mjs && npm run test:relation
npm test && npm run test:docs
```

**Abnahme:** Gate grün (567/567 oder mehr), `git diff --stat 2699166..HEAD --
factory/lib` zeigt nur Umzüge und Löschungen, keine neuen Exporte.
**Wenn der Aufwand zu groß wird:** `cut/monolithen` allein integrieren und
`cleanup/nullrisiko` danach neu aufsetzen — die Aufräumarbeit ist mechanisch
und in zehn Minuten wiederholt.

## 3. `experiment/rpm-baseline` — `056e6f3`, Basis `4776aa5` — Beleg, kein Code

3 Dateien: `factory/experiments/rpm-baseline.mjs` (306 Zeilen Messwerkzeug),
`docs/audits/routing/rpm-baseline.md` (149 Zeilen Messbericht) und
`docs/metrics/factory-metrics.csv` (282 Zeilen Umschreibung, vom
pre-commit-Hook erzeugt — nicht Teil der Messung).

Gemessenes Ergebnis, das in den RPM-Punkt gehört: Agnes 20 RPM je Key (429 beim
21. Aufruf), NVIDIA 2 lebende Keys à 40 Aufrufe/Minute (3 von 5 Slots `401`),
OpenRouter 21 Aufrufe ohne 429 (50/Tag bleiben bindend), Verbund 144
Anfragen/Minute, kein Anbieter liefert Rate-Limit-Header, 275 protokollierte
Anfragen.

Was der Nutzer tun muss:

```sh
git switch -c beleg/rpm-baseline main
git checkout 056e6f3 -- factory/experiments/rpm-baseline.mjs \
                        docs/audits/routing/rpm-baseline.md
npm run metrics:sync          # CSV aus dem heutigen Stand neu erzeugen
npm test && npm run test:docs
```

**Danach** `experiment/rpm-baseline` löschen — erst dann, wenn die zwei Dateien
übernommen sind. Die CSV-Zeilen der Branch nicht übernehmen: sie sind
Hook-Artefakt, keine Messung, und würden die heutige CSV auf einen Stand vor
dem Merge zurücksetzen.

## 4. `lebendig/leitstand` — `689dbb9`, Basis `edad0dce`

2 Commits, 16 Dateien, +1328/−155: Forum-Chronik (`forum_posts`, `voice`,
`scribe`), `progression.level_up` als echtes Ereignis, `GET /api/forum`.
Produkt-Feature, kein Aufräumen — es braucht einen eigenen Review.

**Simulation gegen `main`:** Baum `da95c81`, **drei** Konflikte:
`factory/lib/db/schema.mjs`, `factory/test/suites.mjs`,
`docs/ARCHITEKTUR.md`. Zusätzlich berührt die Branch `package.json`.

Was der Nutzer tun muss:

```sh
git switch lebendig/leitstand
git rebase main
# schema.mjs: die Branch bringt forum_posts mit. Die P9-Tabellen aus dem Merge
#   (personas, persona_work_permits) bleiben. Reihenfolge der Migrationsbloecke
#   pruefen, nicht nur den Konfliktmarker loeschen.
# suites.mjs: Registry-Sollwerte auf den neuen Ist-Stand, nicht auf 2106.
# ARCHITEKTUR.md: Zeilen ergaenzen, keine ersetzen.
npm ci && npm test && npm run test:docs
```

**Abnahme:** Gate grün mit neuer Summe, `level_up` erscheint als Ereignis im
Leitstand (Browser nötig), `GET /api/forum` liefert die Chronik.
**Warum zuletzt:** die Branch muss gegen den fertigen Stand laufen; ihre
Konflikte in `schema.mjs` und `suites.mjs` sind sonst zweimal zu lösen.

## Was dieser Lauf nicht getan hat

- Kein Merge, kein Rebase, kein Push auf eine fremde Branch, kein Löschen.
- Die Konfliktauflösungen sind nicht ausgeführt, nur benannt. Ein simulierter
  Merge ist kein grüner Lauf: jede Zeile oben braucht den echten Lauf nach dem
  Rebase.
- `e2e/preview-first` und die Browser-Abnahme von `lebendig/leitstand` sind auf
  diesem Host nicht fahrbar (`libglib-2.0.so.0` fehlt, kein root).
