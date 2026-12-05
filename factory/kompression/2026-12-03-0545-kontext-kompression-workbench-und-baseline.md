# Kompression 2026-12-03 05:45 — Kontext-Kompression, Workbench und Baseline

## Auftrag

- Ursprünglich: auf Branch `freebuff/raylib-mvp-ressourcenketten-planung` ein
  spielbares Raylib-MVP bauen; pro Commit genau eine Mechanik; erster Scope
  sind Ressourcenketten (Holz-Kohle, Stein-Baustein, Beeren-Brennerei-Alkohol,
  Erz-Schmelzen). Dabei je Mechanik fragen: Wie viel Holz gibt ein Baum, wie
  viel Kohle ein Ofen, welche weiteren Quellen (Tagebau) gibt es, wer braucht
  Kohle, wozu, wie zirkulieren die Ketten? Atomar aus allen Perspektiven,
  autonom mitdenken, z. B. Schreiner braucht Holz → Möbel und Waffenteile im
  Folge-Commit mit Ziel und Weltwirkung.
- Ton: Deutsch für Doku/Kommentare; Identität VANNON091118; kein fremder
  Co-Author, kein „Generated with“.
- Aktuell (dieser Turn): die persistente Workflow-Regel nicht vergessen —
  `AGENTS.md` und `main`/`origin` erneut prüfen, Baseline `1147c04` belegen;
  den vollständigen Verlauf in komprimierter Form ähnlich den Factory-Logs
  unter `.agents/kompression/` dokumentieren; immer die letzten prüfen.
- Kein Code in diesem Turn; kein Mechanik-Commit, keine PR, kein Push. Der
  Workbench wird nach dem Merge lokal gelöscht → die Ablage muss im
  Haupt-Checkout liegen.

## Gelesene Regeln und Verträge

- `AGENTS.md` (Worktree, Baseline `1147c04`): `Last run: 77`, Regeln P0, 0,
  0a–0f, 1–11; **keine Regel 12**.
- `AGENTS.md` im Haupt-Checkout, gestaged: `Last run: 78` und **Regel 12** —
  jede Kontext-Kompression als Datei
  `JJJJ-MM-TT-HHMM-<kurzthema>.md` unter `.agents/kompression/`; immer die
  letzte Datei, bei langen Läufen die letzten beiden, gegen den Baum prüfen;
  Ablage ist Protokoll, keine zweite Wahrheit. Noch nicht committet.
- `docs/00-governance/engineering-guardrails.md`: kein Gleitkomma im
  kanonischen Zustand, kein globaler Zufall, Simulation ist die Wahrheit,
  Raylib 5.5 als Desktop-Host.
- `docs/00-governance/preflight-contract.md`: Toolchain-Erkennung
  `AGENT_BUILD_TOOLCHAIN` → `tools/w64devkit/bin` → `PATH`; PASS nur mit
  echtem Build, gelaufenem Testbinary und `0 failed`; WARN ist BLOCK;
  Ausnahmen brauchen Owner, Grund und Ablaufdatum.
- `docs/00-governance/agent-workflow.md`: Ablauf 0–6, kein Polling/Timeout,
  Hook-Modell mit 2 Prozessen je Edit, Review-Kette `factory.review/v1`,
  Checkpoint und Quarantäne.
- `CLAUDE.md`, `.agents/memory/user-profile.md`; zuletzt gelesen:
  `.agents/kompression/2026-12-03-0415-...md` und `...-0500-...md`.

## Zustand von Baum und Pipeline

- Branch `freebuff/raylib-mvp-ressourcenketten-planung`; HEAD = `main` =
  `origin/main` = `1147c04` (Merge PR #102). Worktree `git status --short`
  leer, keine Fremdänderung.
- `git fetch --prune origin` OK; zehn veraltete Remote-Branches gelöscht.
  Haupt-Checkout HEAD `1147c04`, loser Ref `main`/`origin/main` ebenfalls
  `1147c04`; stale `packed-refs` (`7a63c2a`/`6e6f550`) werden von den losen
  Refs überschrieben, unkritisch.
- Haupt-Checkout: Arbeitsbaum **schmutzig**, 80 gestagte/untrackte Einträge aus
  einem früheren Lauf (u. a. `AGENTS.md` `Last run: 78` + Regel 12,
  `.gitignore`, `content/parity.json`, Engine-Docs, Beleg-PNGs, neue
  `host/world_entities.c/h`, `host/world_actors.c/h`, `host/Makefile`,
  Hook-Dateien, `inputs/`, `tools/werkbank-live.mjs`). Nicht von uns, nicht
  Baseline.
- Preflight im Worktree (05:35, Baseline): **BLOCK** — `host/world_view.c`
  367 Code (hart 337) und 15 Kommentare (hart 12), Paritäts-Digest
  `4a1b23b2…` gegen `9de9071b…`, Golden-Register veraltet; Tests 377/0,
  Build OK, Toolchain `repo (tools/w64devkit/bin)`. Die Baseline bleibt rot;
  der PASS im 05:00-Log belegt den gestagten Haupt-Arbeitsbaum, nicht den
  Commit `1147c04`.
- Pipeline: in diesem Turn kein Lauf gestartet (reiner Lese-/Doku-Auftrag,
  Regel 0d). Letzter bekannter Stand: Run 78, `Last run: 78` gestaged;
  Commit durch Review-Gate blockiert. GIT/INBOX in diesem Turn nicht geprüft.
- Graphify: Binär vorhanden (`~/.local/bin/graphify`), in diesem Turn nicht
  aktualisiert; letzter belegter Lauf: 4286 Knoten, 11274 Kanten, 201
  Communities (B-011). Baum unverändert, daher nicht erneut gebaut.
- `docs/INDEX.md`: Zeilenformat in diesem Turn nicht verifiziert
  (`grep '^|'` = 0, Tabellenformat passt nicht) — offen.

## Prüfung der letzten Kompressionen

- 0415: „main 11 Commits hinter origin/main, per fetch + merge --ff-only auf
  `1147c04` nachgezogen“ → bestätigt (main = origin = `1147c04`).
  „Worktree sauber außer untracked“ → jetzt vollständig sauber; die
  untrackten Reste (Hooks, `inputs/`) liegen im Haupt-Checkout.
  „Last run 77“ → Haupt-Checkout gestaged ist 78.
- 0500: „main = origin `1147c04`“ → bestätigt. „Preflight PASS“ → belegt den
  schmutzigen Haupt-Arbeitsbaum (gestagte Engine-Reparaturen: `world_view.c`
  geteilt, Parität/Golden neu, Atlas neu, Belege deterministisch); auf
  Baseline `1147c04` ist Preflight am 05:35 BLOCK. „Alle lokalen Branches in
  main“ → in diesem Turn nicht erneut geprüft.
- Regel 12 existiert nur gestaged im Haupt-Checkout; die Worktree-`AGENTS.md`
  kennt sie nicht → strukturelle Lücke: frische Worktrees erben die Regel
  nicht, bis sie committet ist; der Commit ist durch Preflight/Review-Gate
  blockiert.

## Was seit der letzten Kompression passiert ist

- Workbench-Sitzungen: `.agents/kompress`-Kette (001/002, Prüfskript) mit
  Audits 1–3 und Fakten zu Rezepten, Handsammeln und Kohle; keine
  Codeänderung.
- Diese Sitzung: die persistente Ablage als `.agents/kompression` erkannt;
  Worktree sauber, Fetch/Prune OK, Baseline doppelt belegt; Kompression 003
  (dieser Eintrag) ersetzt den geplanten `kompress`-Eintrag 003.
- Kein Merge, kein Worktree-Löschen ausgeführt.

## Fakten für die Mechanik (unverändert, aus früheren Belegen)

- Rezepte Kern: 11 (IDs 8, 10–15, 20–23) bei `SIMCORE_MAX_RECIPES` 16;
  Preview 16 (11 Arbeit + 5 Herstellung); Host meldet die 5
  Herstellungsrezepte nicht an (`HOST_M34_RECIPES` bleibt toter Code).
- Handsammeln: `hand_gather_branch|stone|flint|berry|fiber` in
  `knownRecipeIds` (Preview 1–5), Host-Filter `preview/recipes.py` wirft sie
  weg, Kern-IDs fehlen; `SIMCORE_MAX_RECIPES` muss auf 21, sonst fällt das
  Herstellungslimit auf 0.
- Holz: `chop_log` 24 Ticks, `stone_axe` am Baum; `charcoal` am Feuerplatz
  aus 2 `wood_log`; `mine_coal` 36 Ticks an 200er-Kohleadern; Eisen
  `iron_bar` = 2 `iron_ore` + 1 `charcoal`, 36 Ticks, Schmiedekunst ≥ 20.
- Kohle: nur `mine_coal` und `coal_sorting` (Kohle→Holzkohle); kein anderer
  Verbraucher, keine Tagebauquelle, keine Verwendung außerhalb der Kette.
- Stein: Werkzeuge (Steinaxt, Spitzhacke, Hacke, Amboss, Mechanismus) plus
  Baumaterial `irrigation_ditch` (6 Stein, kein Output); Steinbaustein fehlt.
  Beeren: kein Weiterverarbeiter, Brennerei/Alkohol fehlen. Erz: Schmelzen
  mit Kohle fehlt.
- Kern/Host: C11-Kern `libsimcore`, Host Raylib 5.5, Preview getrennt;
  377/0 Tests. M7, Android/Browser und Release offen.

## Entscheidungen

- E-001 Persistente Ablage =
  `.agents/kompression/<JJJJ-MM-TT-HHMM>-<kurzthema>.md` im **Haupt-Checkout**
  (überlebt das Löschen des Worktrees). Der Worktree bekommt eine Kopie unter
  dem neuen Ordner `.agents/kompression/` plus README, damit dieser Zweig die
  Regel sieht; `kompress` bleibt früherer Vorlauf und wird nicht
  fortgeschrieben.
- E-002 Regel 12 nicht in die Worktree-`AGENTS.md` schreiben: sie würde die
  Baseline gegenüber `origin/main` verschieben; sie ist im Haupt-Checkout
  gestaged.
- E-003 Kein Code-/Mechanik-Commit: Baseline-Preflight BLOCK, Review-Gate
  offen; Mechanik erst nach PASS oder belegter Freigabe.
- E-004 Das Protokoll ist Erinnerung, keine zweite Wahrheit: der Baum gewinnt.

## Offene Punkte

- O-001 Mechanik-Arbeit erst nach Baseline-Preflight PASS oder belegter
  WARN-Freigabe.
- O-002 Regel 12 committen/freigeben, sonst erben neue Worktrees sie nicht;
  Hook/Review-Gate klären.
- O-003 Ablage unter `.agents` ist nicht versioniert; Worktree-Löschung nach
  Merge löscht die Worktree-Kopie — die Haupt-Checkout-Kopie ist Pflicht.
- O-004 Handsammeln anmelden: Filter `preview/recipes.py`, Budget 21,
  `HOST_M34` anmelden oder entfernen, Test Vorrat/Verbrauch, Commit mit genau
  einer Mechanik.
- O-005 Ressourcenkreislauf: Quelle, Verbraucher und Ziel je Ressource belegen
  (Holz, Kohle, Stein, Beeren, Erz), inklusive Schreiner, Tagebau,
  Steinbaustein, Brennerei und Schmelzen.
- O-006 Preflight-Baseline reparieren: `world_view`-Split, Parität/Golden,
  Belege, Determinismus; dann erst Commit.
- O-007 `docs/INDEX`-Format/Stand in diesem Turn nicht verifiziert.
- O-008 Graphify in diesem Turn nicht aktualisiert; bei der nächsten
  Codeänderung `graphify update .` nachziehen.

## Belege

- `git status --short` leer; `git rev-parse HEAD main origin/main` =
  `1147c04` ×3; `git fetch --prune origin` Exit 0 (10 Remote-Branches
  gelöscht).
- `artifacts/preflight-report.md` (05:35): BLOCK, 722 Dateien, Build OK,
  377/0 Tests, Host 367/15 gegen 337/12, Digest-Mismatch.
- `AGENTS.md` (Worktree) `Last run: 77`, Ende bei Regel 11; Haupt-Checkout
  `Last run: 78` + Regel 12; `git -C main log --oneline -3` = `1147c04`.
- `git -C main status --short | wc -l` = 80; `ls content/recipes/` = 6 Dateien;
  `command -v graphify` = `~/.local/bin/graphify`.
- `.agents/kompression/2026-12-03-0415-...md`,
  `.agents/kompression/2026-12-03-0500-...md` (beide gelesen).

## Nächster Schritt

- Diesen Eintrag gegen den Haupt-Checkout prüfen (gleicher Hash) und beim
  nächsten Kontext-Kompress die letzten zwei Einträge erneut gegen den Baum
  prüfen.
- Danach Mechanik nur nach Freigabe: Baseline-Preflight reparieren oder WARN
  belegen, dann Handsammeln als erste Mechanik (ein Commit, ein Scope).
