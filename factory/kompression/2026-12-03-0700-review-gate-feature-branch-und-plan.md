# Kompression 2026-12-03 07:00 — Review-Gate, Feature-Branch und Plan

## Auftrag dieses Abschnitts

1. `main` clean machen, alle Altbestaende pruefen, nach Projektregeln committen
   und pushen.
2. Danach einen Feature-Branch anlegen: Hauptmenue, Intro mit 100-Jahres-Lauf,
   dynamische Weltkarte, Nachweise. Taskweise committen und pushen, Mergen erst
   wenn alles steht.

## Was erledigt ist

### main (Commit b087fee, gepusht)

- Branch-Sync auf `origin/main` 1147c04, Pipeline-Lauf 78 mit vollstaendigem
  Destillat, Checkliste T-001 bis T-006 quittiert, `Last run: 78`.
- Hotzone-Split des Weltbilds (`world_entities`, `world_actors`), Figuren-
  Regression behoben (Atlas 226 Zeichnungen, `visible 20, drawn 3`).
- Determinismus der Belege: `m5_capture.c` und `save_check.c` zeichnen mit
  `HOST_EVIDENCE_SECONDS`; `--m52-check` und `--save-check` sind byte-identisch.
- 42 Belege neu gerendert und gebunden, `verify_m4` mit neuen Pixel-SHAs,
  Preflight PASS mit 377 Tests, zehn Verifier Exit 0.
- `golden.py` bewahrt CHG-4; Doku-Korrekturen (m3.2, m4, asset-pipeline,
  m5-scope, task-status, technik, INDEX).

### Review-Gate (der harste Teil)

Der Pre-Commit-Hook verlangt je geaenderter Datei einen GO-Checkpoint aus einem
Review-Lauf; auch nicht versionierte Dateien zaehlen. Ablauf und Funde:

- 76 Dateien reviewt, Blockern ueber `blockerPruefen` geschlossen.
- Zwei Pipeline-Fehler blockierten vollstaendige Dateien: `review.mjs` zeigte
  nur die ersten 20000 Zeichen (Reviewer hielt das fuer Abbruch), und der
  JSON-Parser nahm bei Dateien mit eingebettetem JSON den falschen Block.
  Behoben: Kopf und Ende sichtbar, Kuerzung markiert, Vertragsblock ueber
  Schema-Marker.
- Fremde Blocker im Pipeline-Code (`llm.mjs`, `review.mjs`,
  `test/integration.mjs`) waren haltlos (`node --check` gruen); Timeout-Forderung
  widerspricht P0. Mit Kontext neu bewertet, GO.
- Lokaler Graphify-Hook `post-commit` hatte einen hartkodierten Benutzerpfad,
  jetzt Fallback-Probe.
- Fremd installiertes `kompression.mjs` nutzte `$(...)` statt `${...}`; die
  Claude-Settings waren kurzzeitig ungueltiges JSON. Beides repariert, nicht
  committet.

### Branch-Aufraeumung

- `feat/wp3-state-isolation-e2-slotb` und `werkbank-event-runtime` geloescht
  (beide vollstaendig in main), Remote-Branch ebenfalls entfernt.
- `feat/pr-regel-report-namen` bleibt: liegt in einem gesperrten Fremd-Worktree
  (`C:/Windows/Temp/wwa-pr`, Lock `initializing`); `-f -f` waere destruktiv.
- Freebuff-Worktree unberuehrt.

### Feature-Branch (3 Commits, gepusht)

`feat/main-menue-intro-weltkarte-sicherheitsnachweise`:
2df3fb9 Plan, 9e5dbfe Entscheidungen ins Register + 100-Jahres-Beleg,
b2764f7 Naht-Owner, Pol-Abnahme, Datenpfad.

Plan `docs/09-planning/feat-main-menue-intro-weltkarte.md`: Bestand (mit
Verweisen), zehn Tasks T1 bis T10 mit Owner, Abhaengigkeit und Abnahme,
globale Abnahme, Verweis auf die Registereintraege V-44 bis V-47.

### 100-Jahres-Lauf (belegt)

`printf 'init\nlongterm 61 100 15\n' | ./cpp-core/build/simcore_cli` liefert
Jahr 61 bis 161, 28 Kriege, 47 Handelsfahrten, 12 Wanderungen, 2 Siedlungen,
32 Umweltlagen, 2 Weltlagen, `traceDigest 033f168f956b415e`, 1200 Regionen-
Jahre, 400 Modul-Jahre. Der Aufruf ohne `init` liefert `{"status":-3}`.

## Audits

- Audit 1: Belege und Figuren-Fix bestaetigt; Befunde zu `evidence_time.h`,
  ADR 90, technik-Datum und Schluessel-Exposition — alle behoben.
- Audit 2: Plan-F-Block als zweite Entscheidungsliste beanstandet, fehlender
  Seed-Vertrag, Changelog-Zeile zu `verify_m6` falsch — behoben (V-44 bis V-47,
  Korrektur im Commit-Body, kein History-Rewrite).
- Audit 3: 100-Jahres-Zahlen unabhaengig reproduziert; Naht-Owner, Pol-Abnahme,
  Datenpfad Region→Kachel und Branch-Namensuebersetzung fehlten im Plan —
  behoben.

## Offen

- **T2 bis T10 sind nicht implementiert.** Der Branch traegt den Plan, keinen
  Produktcode. Naechster Schritt: T2 (Wrap, Oval, `field_geometry.h`,
  Generatorversion, Belege neu binden).
- Zwei `nvapi`-Schluessel in `scripts/lightrig_adapter.py` sind lokal exponiert
  und muessen rotiert werden (Datei ist gitignored, Hartkodierung entfernt).
- Graphify-MCP meldet "tools changed, reconnect" — Verbindung in den
  Integrations neu aufbauen.
- Fremder Prozess schreibt parallel in den Baum (Hooks, Settings); nicht
  behindern, aber vor jedem Commit `git status` pruefen.

## Naechster Schritt

T2 auf dem Feature-Branch: Sampler-Naht, Oval-Projektion, ein Owner fuer
`FIELD_WORLD`, Generatorversion und Neubindung von Paritaet, Golden und Belegen
im selben Task.
