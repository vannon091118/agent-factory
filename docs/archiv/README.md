# Archiv — verdichtete Belege

Dieser Ordner ersetzt die rund fünfzig Einzel-Audits, die vor dem Schnitt vom
2026-12-12 unter `docs/audits/` lagen. Jede Seite hält je Original Datum, Frage,
belegten Kern, den übernommenen Mechanismus und den offenen Rest fest. Die
Langfassungen sind entfallen; verbindlich sind Code, `CHANGELOG.md`, `todo.md`
und `docs/SYSTEMBESCHREIBUNG.md`. Ein Archiv ist ein Beleg mit Datum, keine
Pflichtwahrheit.

## Seiten

| Seite | Herkunft | Inhalt |
|---|---|---|
| [`audits-weights.md`](audits-weights.md) | `docs/audits/weights/**` | sechs Weight-Audits plus Phase 1, Gewichte und Prompt-Kosten |
| [`audits-testkette.md`](audits-testkette.md) | `docs/audits/testkette/**` (ohne Messquelle) | Parallelität, Redundanz, Gate-Härtung, Runner-Review |
| [`audits-phasen.md`](audits-phasen.md) | `docs/audits/{status,ui,pr,relation,integration,skills}/**` | Phasen-, Status- und UI-Audits 2026-12-08 bis 2026-12-12 |
| [`audits-fundament.md`](audits-fundament.md) | `docs/audits/routing/**`, `docs/migration/**`, `docs/evidence/ap-*` | Routing-Phasen, Migration, Evidence, Design-Entscheidungen |

## Was bewusst liegen bleibt

| Pfad | Grund |
|---|---|
| [`../audits/testkette/runner-messung.md`](../audits/testkette/runner-messung.md) und `metrics.json` | Messquelle, die ein Gate liest |
| [`../audits/analytics/cvar-stichprobe.md`](../audits/analytics/cvar-stichprobe.md) | Beleg für die CVaR-Schwelle, aus der Systembeschreibung verlinkt |
| [`../audits/governance/2026-12-12.md`](../audits/governance/2026-12-12.md) | offener Governance-Audit, Stand des laufenden Zweigs |
| [`../audits/routing/up-down.md`](../audits/routing/up-down.md) | Pflichtziel in `factory/contracts/stage-1-plan.contract.md` |
| [`../entscheidungen/decay-r7.md`](../entscheidungen/decay-r7.md) | `factory/test/weights-decay.mjs` prüft Existenz und Entscheidungssatz |

## Regeln

1. **Neu hierher, nicht nach `docs/audits/`.** Ein abgeschlossener Audit wird
   beim nächsten Schnitt auf der passenden Seite verdichtet.
2. **Kein Nachpflegen.** Wer einen Befund offen hält, führt ihn in `todo.md`.
3. **Keine zweite Wahrheit.** Zahlen, die ein Gate prüft, stehen in der
   Messquelle; hier steht nur, was der Audit damals belegte.
