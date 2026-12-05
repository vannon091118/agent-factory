# Kompression 2026-12-03 05:00 — 24h-Review und Engine-Reparatur

## Auftrag (unverändert)

Branches prüfen, auf `main` nachziehen und pushen; über die Pipeline eine
statische Diff-Analyse der letzten 24 Stunden mit Destillat laufen lassen; die
nicht korrekt umgesetzten Punkte aufarbeiten, außer Pipeline- und Hook-System.
Regeln vollständig lesen, nach jeder Kontext-Kompression den Inhalt unter
`.agents/kompression/` dokumentieren und immer die letzte Datei prüfen.

## Was seit der letzten Kompression passiert ist

### Branch-Sync

- `main` war 11 Commits hinter `origin/main`; per `git fetch` und
  `git merge --ff-only origin/main` auf `1147c04` nachgezogen (Merge PR #102).
- Alle lokalen Branches sind damit in `main` enthalten; nichts zu mergen.
- `feat/pr-regel-report-namen` liegt weiter in einem Worktree unter
  `C:/Windows/Temp/wwa-pr`; nicht angefasst.

### Pipeline-Lauf 78

- Auftrag: statische Diff-Analyse `bf97b73^..a814a3d` plus Merge `1147c04`
  gegen den Baum, inklusive Toolchain-Erkennung, Governance-Aussagen, Pfade,
  Links, `Last run` und Run-Ordner 75.
- Jobs: 001 harvest ok, 002 reason ok, 003 editor ok, 004 static-analyst
  `fehler` (Exit 96, Status `partial`), 005 crosscheck ok, 006 distill
  `fehler` (Exit 95: CONTRACT gültig, aber die Pflicht-Checkliste fehlte).
- Destillat-Inhalt: Toolchain-Erkennung bestätigt; Governance-Aussagen
  konsistent; `docs/INDEX.md` hat 95 Einträge (die Jobs nannten 76 bzw. 72);
  `Last run: 77` war korrekt; Run 75 liegt korrekt unter `jobs/75/` mit
  `completed_with_errors` (Jobs 007 Exit 95, 008 Exit 98).
- Wegen fehlender Checkliste: genau ein `pipeline.mjs --resume` gestartet
  (dokumentierter Weg). Der Retry lief zum Zeitpunkt dieser Kompression noch.

### Eigene 24h-Prüfung (der eigentliche Fund)

Preflight war auf `origin/main` rot:

1. `host/world_view.c` 367 Code-Zeilen gegen Host-Hartgrenze 337 und
   Kommentargrenze 12. Reparatur: Figuren- und Stättensammlung in
   `host/world_entities.c` und `host/world_actors.c` ausgelagert, Makefile
   erweitert. `world_view.c` bleibt der Zeichen- und Eingabepfad.
2. `content/parity.json` und `docs/08-validation/golden-register.json` waren
   veraltet (contentDigest nach den Animationsdateien). `make parity` und
   `make golden` neu ausgeführt; `parity-check` und `golden-check` PASS.
3. Render-Belege waren veraltet. Ursache war jedoch tiefer: der Atlas in
   `build/` stammte aus der Zeit vor dem Figurenpaket. `build_human_variants.py`
   übergab Node das entfernte Flag `--experimental-default-type=module`, der
   Atlas-Build schlug fehl, und der Host fand keine Clips
   (`human-worker-idle-up` fehlte; der neue Atlas liefert
   `human-worker-idle-down|up|left|right` plus Varianten). Folge: **keine
   einzige Figur wurde gezeichnet** (`visible: 0`, `suppressed: 0`).
   Reparatur: Flag entfernt, `python scripts/build_asset_atlas.py` neu gebaut
   (226 Zeichnungen: 124 Katalog + 6 Clip + 96 Figuren-Assets), alle
   Belegmodi neu gerendert. Danach wieder `visible: 20, drawn: 3` und
   `suppressed: 1`.

### Weitere Skriptfehler, die dabei auffielen

- `scripts/verify_m6.py` und `scripts/verify_save_store.py` riefen `make` ohne
  Toolchain-Erkennung; auf Windows mit w64devkit nicht auffindbar
  (`WinError 2`). Beide nutzen jetzt `scripts/toolchain.py`.
- `scripts/verify_visual_assets.py` las nur `host/world_view.c`; nach dem Split
  liegen Clips, Stätten und Figuren in drei Dateien. Prüfung liest jetzt alle
  drei. Die Suche nach `assets/drawings` erkennt auch die Pfadform
  `"assets" / "drawings"`.
- `scripts/m32_ui_checks.py` erwartete für Stätten `Lage: Feld x,y`, der
  Inspektor schreibt seit dem Raumbau `Lage: Feld x,y · 1×1`.
- `scripts/verify_sequence.py` brach beim Erfolgs-Print an einem `→` in der
  cp1252-Konsole ab; jetzt `->`.
- `docs/08-validation/raylib-m3.2-evidence.md`: sechs Site-Pixel-Hashes
  nachgezogen; `docs/08-validation/raylib-m4-evidence.md`: Hash-Tabelle,
  Atlasgröße 512×687, 226 Zeichnungen, ehrlicher Erneuerungstext statt
  „pixelgleich“; Atlaszahl 130 → 226 in `asset-pipeline.md`, `native-engine.md`,
  `platform-architecture.md`, `testing-strategy.md`, `m5-scope.md`,
  `implementation-roadmap.md`.

## Belegstand

- Preflight: **PASS** (Toolchain `repo (tools/w64devkit/bin)`, GNU Make 4.4.1,
  `Result: 377 passed, 0 failed`).
- `make parity-check`: PASS. `make golden-check`: PASS.
- `verify_m4`, `verify_m33`, `verify_m34_visible`, `verify_m50`,
  `verify_sequence`, `verify_m5`, `verify_roof_lod`, `verify_m6`,
  `verify_save_store`, `verify_visual_assets`: alle Exit 0.
- `verify_m4` meldet 226 Zeichnungen und zehn gebundene Pixel-SHAs.

## Offene Punkte

- Destillat-Retry von Run 78 muss eine Checkliste liefern; erst dann
  `--quittieren`, dann committen und pushen.
- Run 78 lief parallel zu den Reparaturen; sein statischer Blick sah den
  Zwischenstand. Die inhaltlichen Funde oben stammen aus der eigenen
  Baumprüfung und sind mit Preflight und Verifizierern belegt.
- Die alten Belege in `docs/changelog/` bleiben historisch und werden nicht
  umgeschrieben.

## Nächster Schritt

Destillat lesen, Checkliste quittieren, Preflight final laufen lassen, alles
als einen Arbeitszustand committen und auf `main` pushen.

## Fortsetzung (Stand 05:40) — Destillat, Determinismus, Review-Gate

### Destillat Retry

Der erste `--resume` wurde durch einen 60-Sekunden-Werkzeugabbruch mitsamt
Worker beendet; der Lauf stand danach auf `running` ohne PID, `GIT=gesperrt`.
Zweiter `--resume` als echter Hintergrundprozess: Job 006 endete mit Exit 0,
Vertrag `complete` und vollstaendiger Checkliste T-001 bis T-006.

### Antworten der Checkliste

- **T-001:** Run 75 ist mit `completed_with_errors` ein abgeschlossener Lauf mit
  bekannten Fehlern (Jobs 007 Exit 95, 008 Exit 98). Keine Nachbesserung; die
  Ergebnisse bleiben als Fehler dokumentiert.
- **T-002:** `jobs/75/` ist die Rotationsablage nach Regel 0. Der Pfad
  `.agents_factory/agent_result/75/` gilt nur fuer laufende Runs; nichts fehlt.
- **T-003:** Der Finalizer hat `Last run: 78` gesetzt.
- **T-004:** 377 Tests, 0 fehlgeschlagen und Preflight PASS sind durch eigene
  Laeufe belegt; `docs/09-planning/task-status.md` nennt jetzt den 03.12.2026.
- **T-005:** `1147c04` ist vorhanden und Vorfahr von HEAD.
- **T-006:** 98 Markdown-Dateien unter `docs/`, davon zwei erzeugte Berichte in
  `docs/artifacts/`. `docs/INDEX.md` behauptete "jede Datei steht hier"; die
  Aussage nennt jetzt die Ausnahme.

### Determinismus der Belege (echter Fund)

`host/m5_capture.c` und `host/save_check.c` zeichneten mit `(float)GetTime()`.
Zwei direkt aufeinanderfolgende `--m52-check`-Laeufe erzeugten verschiedene
PNGs; jede Evidenzbindung war damit sofort wieder veraltet und Preflight
blockierte nach jedem Verifiziererlauf. Beide Belegpfade nutzen jetzt
`HOST_EVIDENCE_SECONDS`. Nach dem Neubau sind `--m52-check` und `--save-check`
byte-identisch; `host/evidence_time.h` beschreibt den erweiterten Vertrag,
ADR 90 Finding 6 traegt eine datierte Erledigungsnotiz.

### Review-Gate

Der Pre-Commit-Hook verlangt je geaenderter Datei einen GO-Checkpoint aus
einem Review-Lauf (`pipeline --review`). Die Dateien wurden ueber
`reviewAnfordern` eingereiht; der Review-Agent urteilte je Datei mit Vertrag.
Ohne GO gibt es keinen Commit; Umgehen des Hooks ist keine Option.

### Audit (freebuff-auditor, Durchgang 1)

Befunde und Behandlung:

1. `host/evidence_time.h` beschrieb den alten Vertrag — Kommentar erweitert.
2. ADR 90 Finding 6 nannte `m5_capture.c` noch offen — datierte Notiz ergaenzt;
   der erste Nachtrag sprengte die Doku-Hotzone (289 > 288), deshalb auf drei
   Zeilen gekuerzt (286).
3. `docs/12-projekt/technik.md` datierte den Testlauf auf 01.12.2026 — jetzt
   03.12.2026.
4. `scripts/lightrig_adapter.py` enthielt zwei hartkodierte NVIDIA-Keys. Die
   Datei ist per `.gitignore` ausgeschlossen und liest den Schluessel jetzt nur
   aus `NVIDIA_API_KEY`; die alten Keys muessen rotiert werden.

Der Auditor hat die Kernaussagen unabhaengig nachgeprueft: 377/0, zehn
Verifier, 117 PNG-Bindungen ohne Abweichung, zwei identische `--m52-check`-
Laeufe, alle vier lokalen Branches in `main`.
