# TODO-Split — Beleg

Stand: 2026-12-06. Werkzeug: Einmal-Skript, nicht im Baum. Quelle: `todo.md`
vor dem Split (1673 Zeilen, 38 Abschnitte).

## Invarianten

| Prüfung | Soll | Ist |
|---|---|---|
| `##`-Abschnitte gesamt | 38 | 38 |
| davon nach MILESTONES | 34 | 34 |
| davon unverändert in todo.md | 4 | 4 |
| `[x]` in MILESTONES | 237 | 237 |
| `[x]` in todo.md | 3 | 3 |
| `[ ]` in MILESTONES (Archiv) | 19 | 19 |
| `[ ]` in todo.md (handelbar) | 55 | 55 |
| offene Punkte vorhanden | 55 | 55 |
| davon byte-gleich | 55 | 54 (einer nach dem Split als historisch markiert) |
| Abschnitts-Hashes | 34 | 34 |

Ergebnis: **PASS** — kein Textverlust, alle Hashes identisch.

Nachtrag: Der kopierte Punkt „Voller Lauf, ehrlich eingeordnet“ wurde nach dem
Split mit einem Historisch-Hinweis versehen, weil seine 736/2-Zahlen sonst als
aktueller Stand lesbar wären. Kein Punkt entfällt; die 34 Abschnitts-Hashes und
die vier behaltenen Abschnitte sind unverändert.

## Abschnitte

| Abschnitt | `[x]` | `[ ]` | SHA-256 (12) | Ziel |
|---|---|---|---|---|
| Dieser Auftrag: Testkette zerlegt und parallelisiert (2026-12-06) | 6 | 2 | `876db72e4ae6` | MILESTONES.md |
| Dieser Auftrag: Typografie und Polish | 7 | 0 | `e2956eb8f876` | MILESTONES.md |
| Dieser Auftrag: S4 — Job-Ledger als Score-Wahrheit | 15 | 0 | `9b8c944bcc40` | MILESTONES.md |
| Dieser Auftrag: S2 — keylose Kandidaten und A2 | 6 | 0 | `cabdac12c9bb` | MILESTONES.md |
| Dieser Auftrag: S1 — ein Router | 6 | 2 | `1cc025802344` | MILESTONES.md |
| Dieser Auftrag: Preview-Zugriff und Live-E2E | 5 | 0 | `cb9c3889f8ab` | MILESTONES.md |
| Dieser Auftrag: Gewichts-Benchmark und Kalibrierung | 8 | 1 | `125e04fbc387` | MILESTONES.md |
| Dieser Auftrag: ein Gewichtssystem statt fünf Zahlenzoos | 10 | 2 | `5e464f652525` | MILESTONES.md |
| Dieser Auftrag: Patch-Bundles, atomare Patch-Schnittstelle | 6 | 1 | `7161d49f5c19` | MILESTONES.md |
| Dieser Auftrag: Idle-Kanal, Scope-Umsteuerung, Delegationsgraph | 6 | 1 | `93a28041edb1` | MILESTONES.md |
| Dieser Auftrag: interne Hooks, Rollenrechte, Zahlen | 5 | 0 | `0b1fb54d1a7e` | MILESTONES.md |
| Testpolitik, eine Pfadliste, Host-UI (dieser Auftrag) | 8 | 0 | `eb08ffa3033c` | MILESTONES.md |
| Release-Gate: Push-Freigabe, Hintergrundarbeit, UI (dieser Auftrag) | 7 | 0 | `5ecfcb965952` | MILESTONES.md |
| Sessions-Chat, Delegationsloop und Manager-Heartbeat (dieser Auftrag) | 15 | 0 | `50fec20614e7` | MILESTONES.md |
| A. Modell-Capability-Registry (vorheriger Auftrag) | 11 | 0 | `fc0e8c808735` | MILESTONES.md |
| Schwarm-Auswahl und persistenter Orchestrator | 4 | 1 | `8ecc766f1152` | MILESTONES.md |
| Auftrag dieser Runde | 4 | 1 | `d939959b5f3e` | MILESTONES.md |
| Self-Improvement bei Blockern (A-D umgesetzt, Grenzen dokumentiert) | 9 | 0 | `c6adda8541a3` | MILESTONES.md |
| Standardlauf nach UI-/Gate-Batch (2026-12-06) | 0 | 0 | `f4b09a40f7ea` | MILESTONES.md |
| Ein Standardlauf, ein Ergebnis (historisch, Stand vor S1) | 35 | 1 | `33e402587577` | MILESTONES.md |
| Schema und Contract — global v1 | 6 | 0 | `059c893a872c` | MILESTONES.md |
| Kompressionsarchiv — bewertet und begonnen | 11 | 0 | `2271b44b2285` | MILESTONES.md |
| Reste und Arbeitsbaum nach dem Lauf | 5 | 0 | `06a132f7ae4a` | MILESTONES.md |
| Live-Instanz | 14 | 1 | `d53bcbddf1b9` | MILESTONES.md |
| In diesem Lauf geändert | 0 | 0 | `7811c2cdc083` | MILESTONES.md |
| Historisch, in diesem Lauf nicht geprüft | 0 | 0 | `8b4e255f9e06` | MILESTONES.md |
| Offene SPEC-Punkte | 0 | 7 | `0153c9836727` | todo.md |
| Offene DESIGN-Punkte | 2 | 7 | `6e3b8fc2d710` | todo.md |
| Offene CORRECTNESS-Punkte | 0 | 11 | `39bd6415bfc0` | todo.md |
| Offene QUALITY-Punkte | 1 | 11 | `e5d893935025` | todo.md |
| Nicht Teil dieses Auftrags | 0 | 0 | `94dc1b090dcd` | MILESTONES.md |
| Richtungsaudit UP→DOWN (2026-12-06) | 9 | 3 | `bbf9fc1b7b54` | MILESTONES.md |
| Leitstand-Bühne (aus main, PR #11 — unverändert übernommen) | 0 | 0 | `79a4ff74c503` | MILESTONES.md |
| Dieser Auftrag: Leitstand-Bühne nach den Zielbildern | 5 | 1 | `11ff821024ba` | MILESTONES.md |
| Batch P2 (2026-12-06) | 5 | 1 | `783bd5053176` | MILESTONES.md |
| Batch P3 (2026-12-06) | 2 | 0 | `6d039c5b3aaf` | MILESTONES.md |
| Batch P4 (2026-12-06) | 4 | 1 | `dde0f7320812` | MILESTONES.md |
| main nachziehen, zweite Runde (2026-12-06) | 3 | 0 | `5f4aad512c65` | MILESTONES.md |
