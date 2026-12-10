# Integration Phase 1 — Prüfprotokoll

Beleg, keine Pflichtwahrheit. Dieses Dokument hält fest, was vor jedem Merge
gegen den Code geprüft wurde, was gehalten hat und was nachgezogen werden
musste. Es ersetzt keinen Testlauf; es sagt, **warum** ein Merge so aussieht.

- Basis: `4776aa5` (`rework/logik-battle-exit97`), Arbeitsbaum
  `../agent-factory-integ`, Branch `integ/phase-1`.
- Regelwerk: [`0-REVIEW-VECTOR-MATRIX.md`](../../../0-REVIEW-VECTOR-MATRIX.md).
  Implementierung vor Selbstauskunft, Beleg vor Behauptung, nicht Geprüftes
  bleibt `UNVERIFIED`. Ein grüner Test der Branch ist keine Abnahme.
- Evidenzstufen: E1 = gelesen, E2 = Suite mit Assertions, E3 = Laufzeit.

## Reihenfolge

1. `origin/lebendig/leitstand` — 2 Commits auf `edad0dc`
2. `cast/eine-identitaet` — 4 Commits auf `edad0dc`, nur lokal
3. `lebendig/ui` — 1 Commit auf `edad0dc`, nur lokal
4. `cleanup/nullrisiko` — 4 Commits auf `4776aa5`
5. `origin/e2e/preview-first` — 1 Commit auf `4776aa5`

Nicht einbezogen, weil noch in Arbeit: `cut/monolithen`,
`experiment/rpm-baseline`, `fix/npm-start-still`.

## Branch 1 — lebendig/leitstand (Forum-Chronik)

| Behauptung | Prüfung | Ergebnis |
|---|---|---|
| genau ein Schreibpfad | `git grep "INSERT INTO forum_posts"` über `factory/` | E1, hält: nur `lib/forum/scribe.mjs:263` |
| `event_seq` und `fact_key` unique | `lib/db/schema.mjs` gelesen | E1, hält |
| kein Post ohne Figur oder Pflichtfakt | `forumPostFor` gelesen: jeder Zweig gibt `null` zurück, `composePost` liefert `null` bei fehlendem Fakt | E1, hält |
| Wake-Pfad unverändert | `handlers.mjs` registriert die Forum-Handler zuletzt; `job.end`-Wake bleibt der erste Handler | E1, hält |
| `level_up` genau einmal | `publishLevelUps` prüft `dedupe_key` vor `emitEvent`, Zeitstempel aus der Ledger-Zeile | E1, hält |
| `/api/forum` am Ende von `system.mjs` | Route am Dateiende, Lazy-Import | E1, hält |
| ARCHITEKTUR „143 Module" | `docs-architektur.mjs` gemessen | **falsch**, Baum hat 141 (Basis 139 + 2 Forum-Module) |

Nachgezogen: Modulzahl auf 141, `REGISTRY_MIN` nachgerechnet statt übernommen.
Der Eine-Schreiber-Test suchte `"INSERT INTO forum_posts"` und hätte den echten
Schreiber (`INSERT OR IGNORE`) nie gefunden — Muster auf
`/INSERT\s+(OR\s+IGNORE\s+)?INTO\s+forum_posts/` gezogen.

## Branch 2 — cast/eine-identitaet (eine Identität pro Rolle)

| Behauptung | Prüfung | Ergebnis |
|---|---|---|
| eine Cast-Quelle | `factory/ui/cast.js` gelesen: `CORE`, `NAMED`, `ROLE_CAST`, `ROLE_PORTRAIT` hängen aneinander | E1, hält |
| `LEGACY_ALIAS` abgeleitet | aus `CORE[].aliases`, nicht gepflegt | E1, hält |
| `SUPERSEDED_NAMES` nur Reparatur | einziger Leser in `lib/identities.mjs:367` | E1, hält |
| `castNameForRole` ohne Leser | `git grep` auf der Branch: 0 Treffer außer der Definition | E1, hält |
| Bundle passt zur Quelle | nach dem UI-Merge neu gebaut, 682,85 kB | E3 |

**Befund vor dem Merge:** Die Doku der Branch beschreibt einen geteilten
Orchestrator (`orchestrator/job-core.mjs`, `orchestrator/state.mjs`). Die Basis
`4776aa5` hat diesen Schnitt nicht mehr: `orchestrator.mjs` hat dort 1680
Zeilen, `job-core.mjs` existiert nicht. Die Doku-Anker der Branch waren damit
für diesen Baum falsch. Entscheidung: Basis gewinnt, Anker neu gemessen.

## Branch 3 — lebendig/ui (Optik Phase 1)

| Behauptung | Prüfung | Ergebnis |
|---|---|---|
| nur Optik, kein Inhalt | Diff gelesen: CSS, JSX, DESIGN, Audits, `todo.md`; kein Fachpfad, keine Assertion | E1, hält |
| `itemHeight` 252/288 statt 156 | `BoardPanel.jsx`: `threadRowHeight(width)`, Resize-Handler | E1, hält |
| Tiefe 0 bei `not`/reduced motion | `SwarmStage.jsx` prüft `view.reducedMotion \|\| qualityTier === 'not'`; `messung.json` zeigt dx/dy 0.000 | E1/E2, hält |
| 0 Clips bei 1440, 1 Alt-Clip bei 900 | `vorher` und `nachher` verglichen: 1440 beide leer, 900 beide derselbe `.phead .hint` | E2, hält |

Nachgezogen: `factory/ui-dist/l4-app.js` im Merge neu gebaut (die Branch hatte
das Bundle bewusst nicht angefasst).

## Branch 4 — cleanup/nullrisiko (Deadcode)

| Behauptung | Prüfung | Ergebnis |
|---|---|---|
| 24 Exporte ohne Leser | `grep -w` je Name im Integrationsbaum | E1, hält: nur die Definition, dazu zwei Prosa-Treffer (`docs/audits/weights/02-context.md`, historisches Patch-Bundle) |
| `narrative.mjs` ohne Importeur | Datei gelöscht, kein Import | E1, hält |
| `resolveEscalation` unangetastet | Leser in `factory/test/loop-characterization.mjs` | E1, hält |
| `castEntry` unangetastet | liegt in `factory/ui/cast.js`, dort nicht angefasst | E1, hält |

Konflikt mit Branch 2: beide entfernen `CAST_ROLE_NAMES`/`castNameForRole` aus
`shared/domain.mjs`. Einmal entfernt, nicht zweimal.

## Branch 5 — e2e/preview-first (ein Browser-Helfer)

| Behauptung | Prüfung | Ergebnis |
|---|---|---|
| genau ein `chromium.launch` | `git grep` über `factory/test` | E1, hält: `browser.mjs:285` |
| Quellenreihenfolge im Ziel | `resolveTarget` gelesen: `FACTORY_URL`, `FACTORY_PREVIEW_URL`, `pid.json`, eigener Daemon | E1, hält |
| `proveTarget` vor dem Browserstart | alle vier Pfade prüfen vor der Rückgabe, `launch` folgt in `openBrowser` | E1, hält |
| `releaseApi 12`, `responsive 11` | Sollzahlen gegen die alten (9/9) und die gelieferten (10/8) Zeilen | E1, plausibel; der Browserlauf selbst fehlt hier |

`UNVERIFIED`: Die Browser- und Docker-Suiten liefen in dieser Integration
nicht. Chromium ist auf dieser Maschine nicht installiert, Docker steht nicht
zur Verfügung. Ein grüner Kopf sagt nichts über diese Suiten.

## Querschnitt: Zählwerke

Einmal am Ende gemessen, nicht pro Branch summiert:

- Module unter `factory/lib/**`: **141** (`docs-architektur.mjs`)
- Gate-Suiten: **19**, Tiefen-Teile: **74**
- `nativeSum`: **2079** (2072 aus den nativen Teilen + 7 aus den Selbsttests),
  nachgerechnet aus `NATIVE_SUITES` und `SELF_SUITES`
- `orchestrator.mjs`: **1682** Zeilen, `runJob` 265–1306
- `manager.mjs`: **25** Exporte

## Offen nach dieser Integration

- Docker-E2E klickt weiter den gelöschten Vanilla-Leitstand (`#jobform`,
  `#drawer`, `#filters`, `#chats`); die Fälle brechen an der Wartestelle ab.
- Ein Clip bei 900 px (`.phead .hint`, Missions-Hinweis) ist älter als diese
  Integration und nicht behoben.
- Browser- und Docker-Nachweise fehlen auf dieser Maschine (`UNVERIFIED`).
