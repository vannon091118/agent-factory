# Live-Benchmark 2026-12-08 — Endstand

Dieser Ordner enthaelt die Rohlogs des abschliessenden Vorher-/Nachher-Laufs.
Gemessen wurde gegen den echten Daemon und den echten NVIDIA-Provider, nicht
gegen einen Stub. Die Dateien sind die unveraenderte Ausgabe von
`factory/benchmark-live.mjs` (eine JSON-Zeile pro Lauf, inklusive `stages`,
`tokens`, `calls`, `ms`, `state` und `exit`).

## Fixierte Bedingungen

- Modell: `nvidia/nemotron-3.5-lightning-30b-a3b` (`FACTORY_MODEL`).
- Provider: NVIDIA; derselbe Key-Pool, 1 Worker, RPM 40, Contract-Retries 1.
- Rolle: `team-lead`; ein bereits fertiger Kind-Job (`editor`) liegt als
  Fixture in derselben DB. Der Auftrag verlangt genau einen
  `read_job_result`-Aufruf, keine Datei-Erkundung und keine Delegation.
- Task, Limits, Prompt-Rahmen und Modell sind in beiden Varianten identisch.
- Basis: Worktree `/tmp/base-wt` auf `3aa68d5` (Altstand vor diesem PR),
  aufgerufen mit `--root /tmp/base-wt`.
- Die Manager-Variante deckt Queue, Contract, Prompt, Provider, Tool, Handoff
  und Validierung in einem echten Lauf ab. Laeufe, die trotz des Auftrags
  delegieren, enden im Altstand haeufig als `waiting`; sie sind **keine**
  gueltige Messung und werden nicht in die Statistik aufgenommen. Der
  Grund steht im PR: der Altstand hat fuer denselben Auftrag mehr
  Prompt-/Tool-Kontext und weicht haeufiger auf Delegation aus.

## Kommando

```sh
node factory/benchmark-live.mjs --port 8501 --run new-1
node factory/benchmark-live.mjs --root /tmp/base-wt --port 8601 --run base-1
# Rollenscharfer Tool-Defs-Vergleich (deterministisch, kein Netz):
git worktree add --detach /tmp/base-prompt 3aa68d5
node factory/benchmark-prompt.mjs --role team-lead --baseline /tmp/base-prompt
```

Je Variante 20 **gueltige** Laeufe. Neu: 20/20 `complete`. Basis: 24
Versuche, davon 23 `complete`; der eine `waiting`-Versuch bleibt in
`base-attempts.jsonl`, die ersten 20 gueltigen Laeufe stehen in `base.jsonl`.
`new.jsonl` und `base.jsonl` sind die vollstaendigen Rohlogs; verworfene Versuche stehen in `base-attempts.jsonl`. `prompt-team-lead.txt` ist die unveraenderte Ausgabe des rollenscharfen Prompt-Vergleichs; `ui-live-stage.png` und `ui-stage-proof.txt` belegen die Live-Animation der neuen Event-Klassen aus einem echten Lauf.
Laeufe mit `state` ausserhalb `complete`/`complete_with_errors` oder mit
`failed: true` werden nicht als Messung gezaehlt und sind unten ausgewiesen.

## Auswertung

Die Zahlen werden ausschliesslich aus `new.jsonl` und `base.jsonl` berechnet
(Median, Min/Max, IQR und ein bootstrapetes 95%-Intervall der Median-Differenz).
`node factory/benchmarks/live-2026-12-08-final/stats.mjs` gibt dieselbe
Auswertung als JSON aus; der Bootstrap ist mit festem Seed reproduzierbar.
Ein Lauf zaehlt nur, wenn er terminal mit Exit 0 endet; `waiting`/`running`
sind keine Messung.

| Metrik | Neu (n) | Basis (n) | Differenz |
| --- | ---: | ---: | ---: |
| Dauer ms | 28.431,5 (IQR 20.657,5–40.173; 11.750–73.445) | 37.052,5 (IQR 29.009–46.512,5; 10.996–112.588) | −8.621,0 ms (−23,3 %), 95%-CI [−2.510; 19.255] |
| Tokens | 11.525,5 (IQR 10.856,25–15.351,75; 9.871–45.383) | 13.092 (IQR 12.201–27.412,25; 10.084–45.034) | −1.566,5 (−12,0 %), 95%-CI [−853; 13.728] |

Beide 95%-Intervalle enthalten 0; die End-to-End-Differenz ist damit **nicht
belegt**. Deterministisch belegt ist der Prompt-Aufbau aus
`benchmark:prompt --role editor` (N=500): 2.100 auf 1.512 Bytes (−28,0 %).
Rollenfest fuer den Live-Auftrag: `--role team-lead --baseline /tmp/base-prompt`
(N=500) misst 6.770 auf 5.610 Bytes (−17,1 %); die Aufbauzeit liegt mit 1,3 %
innerhalb des Rauschens und wird nicht als Verbesserung behauptet. Keine Zahl
in diesem Ordner ist ein Versprechen
ohne Log.
