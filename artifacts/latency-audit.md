# Latenz-Audit

Generated: 2026-12-09T04:46:04.298Z
DB: C:\Users\vanno\OneDrive\Desktop\Agent factory\factory\data\factory.db (nur gelesen)

## 1. Latenz je Provider|Modell

Quelle: events.type='routing.done' -> data.ms, data.provider, data.modell, data.tokens

Calls: **4874** · p50 **4296 ms** · p90 **24050 ms** · max **118583 ms** · ueber 20 s: **620**

| Provider | Modell | Calls | p50 | p90 | max | >20 s | tok/s |
|---|---|---:|---:|---:|---:|---:|---:|
| nvidia | nvidia/nemotron-3.5-super-vl-120b-a12b | 548 | 11806 ms | 44306 ms | 116348 ms | 31.9% | 2067 |
| nvidia | nvidia/nemotron-3-nano-omni-30b-a3b-reasoning | 49 | 9676 ms | 61198 ms | 109390 ms | 30.6% | 1454 |
| agnes | agnes-2.5-flash | 1025 | 5850 ms | 22232 ms | 111154 ms | 11.8% | 3459 |
| openrouter | nvidia/nemotron-3.5-lightning:free | 101 | 4851 ms | 20094 ms | 64252 ms | 10.9% | 4787 |
| nvidia | nvidia/nemotron-3-ultra-550b-a55b | 944 | 4348 ms | 36569 ms | 118583 ms | 20.4% | 3742 |
| nvidia | nvidia/nemotron-3.5-lightning-30b-a3b | 519 | 3112 ms | 28330 ms | 84794 ms | 14.5% | 5517 |
| agnes | agnes-3.0-flash | 1688 | 2451 ms | 10921 ms | 80216 ms | 1.8% | 7187 |

## 2. Verschwendete Calls (Rotation)

Quelle: events.type='routing.rotation' -> data.provider, data.status, data.key; Nenner: events.type='routing.pick'

Rotationen: **448** von **5421** Picks = **8.3%**

| Provider | Rotationen |
|---|---:|
| nvidia | 416 |
| openrouter | 24 |
| agnes | 8 |

| Status | Rotationen |
|---|---:|
| 401 | 415 |
| 429 | 33 |

| Key | Rotationen |
|---|---:|
| nvidia#key#2 | 139 |
| nvidia#key#3 | 139 |
| nvidia#key#1 | 137 |
| openrouter#key#0 | 24 |
| agnes#key#1 | 5 |
| agnes#key#0 | 3 |
| nvidia#key#0 | 1 |

## 3. Schritte je Job

Quelle: events.type='routing.pick' -> data.jobId

Jobs mit Picks: **582** · Picks gesamt: **5389** · Mittel: **9.3**

| Picks | Jobs |
|---|---:|
| 1 | 17 |
| 2-3 | 114 |
| 4-6 | 118 |
| 7-10 | 180 |
| 11+ | 153 |

## 4. Vagheit

Quelle: jobs.result, jobs.result_preview gegen /konkret|vage|unklar|praezis|mehrdeutig|unkonkret|nachfrag|clarif|spezifizier/i; Gegenprobe jobs.contract_error, jobs.error

Jobs: **487** · mit Vagheits-Marker: **101** (20.7%) · davon in contract_error/error: **0** (0%)

## 5. Abnahme

Quelle: jobs.acceptance, jobs.role, jobs.parent_id; missions.acceptance

| Gruppe | Jobs | mit acceptance |
|---|---:|---:|
| alle | 487 | 0 |
| Manager-Rollen | 146 | 0 |
| Kind-Jobs | 448 | 0 |
| Missions | 19 | 0 |


## Dateien

- `artifacts/latency-audit.json`
- `artifacts/latency-audit.md`
