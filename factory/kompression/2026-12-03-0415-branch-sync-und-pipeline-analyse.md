# Kompression 2026-12-03 04:15 — Branch-Sync und 24h-Analyse

## Auftrag

Alle lokalen Branches prüfen, reviewen, bei Bedarf nachziehen, nach Projektregeln
auf `main` mergen und pushen. Über die Agent Pipeline eine statische
Diff-Analyse und alle zu prüfenden Punkte der letzten 24 Stunden laufen lassen,
einen Report destillieren und die nicht korrekt umgesetzten Punkte aufarbeiten —
ausgenommen Pipeline- und Hook-System, dafür gibt es nur bei hartem Block eine
Freigabe. Spiel und Engine haben Vorrang; Tools und Governance dienen nur dem
Workflow. Zusätzlich: Regeln vollständig lesen, nach jeder Kontext-Kompression
den Kompress-Inhalt in einem neuen Ordner unter `.agents` dokumentieren, immer
die letzten prüfen, und diese Pflicht fest in `AGENTS.md` verankern.

## Gelesene Regeln und Verträge

- `AGENTS.md` vollständig: P0 ereignisgesteuert, Pipeline-Pflicht, Pflichtdokumente,
  Identität VANNON091118, Regel 0/0a–0f, Regel 1 Deutsch, Regel 2 Preflight,
  Regel 4 Hotzone (500 nichtleere Zeilen), Regel 5–11.
- `docs/00-governance/engineering-guardrails.md`: keine Gleitkomma im kanonischen
  Zustand, kein globaler Zufall, Simulation ist die Wahrheit, Raylib 5.5 als Host.
- `docs/00-governance/preflight-contract.md`: Toolchain-Erkennung
  `AGENT_BUILD_TOOLCHAIN` → `tools/w64devkit/bin` → `PATH`; PASS nur mit echtem
  Build, gelaufenem Testbinary und `0 failed`; WARN ist BLOCK.
- `docs/00-governance/agent-workflow.md`: Ablauf 0–6, Hook-Modell (2 Prozesse je
  Edit), Review-Kette `factory.review/v1`, Checkpoint und Quarantäne.
- `.agents_factory/README.txt`: Rollen, Skills, Contracts, Prozessgrenze,
  Checkpoint-Marker, Slot B.
- `docs/INDEX.md`, `README.md`, `docs/12-projekt/roadmap.md`,
  `docs/00-governance/agent-operating-model.md`, `docs/12-projekt/technik.md`,
  `docs/09-planning/task-status.md`.

## Zustand des Repos

- Branch vor dem Sync: `feat/wp3-state-isolation-e2-slotb` auf `a814a3d`.
- `origin/main` war bereits `1147c04` (Merge PR #102 aus genau dieser Branch).
- Lokales `main` hing 11 Commits zurück; per `git fetch` + `git merge --ff-only
  origin/main` nachgezogen. Jetzt: `main` == `origin/main`, Worktree sauber außer
  untracked.
- Alle anderen lokalen Branches (`feat/pr-regel-report-namen`,
  `werkbank-event-runtime`) sind bereits in `main` enthalten; nichts zu mergen.
- `feat/pr-regel-report-namen` liegt in einem Worktree unter
  `C:/Windows/Temp/wwa-pr`; nicht angefasst, nur gemeldet.
- Untracked: `.agents_factory/hooks/post-checkout|post-commit|post-rewrite`
  (Hook-System, nicht Arbeitsfläche) und `inputs/` (in
  `config/preflight.json` als Scan-Ausnahme eingetragen).

## Pipeline-Zustand vor dem Lauf

- `Last run: 77`, kein offener Checkpoint (`Status.1` fehlt, `COMMIT.OK` leer,
  `Status.0` vorhanden), `GIT=frei`, `INBOX=0`, `DAEMON=aus`.
- Archiv enthält Runs 73–77. Run 73 `completed_with_errors`, Run 74
  `completed_with_errors` (Checkpoint-Planung), Run 75
  `completed_with_errors` (9 Jobs, Ergebnisse unter `jobs/<nr>/`), Run 76/77
  sind `echo ok`-Stubs. Run 75 hat kein `result.md` auf oberster Ebene, weil
  Mehr-Job-Runs ihre Ergebnisse je Job ablegen — kein fehlender Beleg.
- Factory bereit: `.agents_factory/.env` vorhanden, 2 Schlüssel, Modell
  `nvidia/nemotron-3.5-super-vl-120b-a12b`, Hooks aktiv.

## Arbeitsfläche der letzten 24 Stunden

`git diff bf97b73^..HEAD`: 40 Dateien, +3216/−1552. Schwerpunkte:
`scripts/toolchain.py` (neu), `scripts/preflight_build.py`, `scripts/golden.py`,
`scripts/preflight.py`, `config/preflight.json`, `docs/00-governance/agent-workflow.md`,
`docs/00-governance/preflight-contract.md`, `AGENTS.md` (Slot B, `--klein`) sowie
die Pipeline selbst (nicht Arbeitsfläche).

## Entscheidungen

1. Erst `main` synchronisieren, dann den Pipeline-Lauf starten — ein Modelllauf
   legt `Status.1` an und sperrt Git-Schreibzugriff bis zum quittierten Destillat.
2. Regel 12 vor dem Lauf in `AGENTS.md` setzen, damit alle Jobs sie sehen.
3. Pipeline- und Hook-Code werden nur gelesen; Korrekturen betreffen Doku,
   Skripte der Prüfkette und den Spielbaum.

## Offene Punkte

- Pipeline-Zyklus starten und Destillat abwarten.
- Preflight vor und nach den Änderungen ausführen.
- 24h-Befunde abarbeiten, Kompression fortschreiben, committen und pushen.
