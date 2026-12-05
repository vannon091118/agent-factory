---
name: where-we-are user profile
description: Entwickler des Siedlungs-Simulationsspiels "Where We Are" (C11/raylib), hochautonom, governance-getrieben
type: user
---

## Role & Focus
- Baut ein deterministisches Siedlungs-Simulationsspiel ("Where We Are") mit C11-Kern und raylib 5.5 Desktop-Host
- Fokus: Simulationskorrektheit, deterministischer SHA-256-Hash, visuelle Darstellung (M3.4, M4, M5.0–M5.5, M6 und der Desktop-SaveStore sind belegt; M7, Android/Browser und Release offen)
- Arbeitet primär auf Windows (FX-6300, NVIDIA GTX 1050), Android-S10 als geplantes Testgerät
- Commit-Sprache: Deutsch; Commits erfolgen nach erfolgreichem Preflight (PASS oder WARN_ACCEPTED)

## Technical Strengths
- C11 mit C-ABI, deterministische Simulations-Engines, Fixed-Point-Arithmetik
- Raylib 5.5 (statisch, OpenGL 2.1, Point-Filter, Pixel-Art), GNU Make, CMake
- Python ≥ 3.12 (lokal 3.14; Skripte, Preflight, Content-Generierung, Standardbibliothek nur)
- Git-Workflows mit Worktrees, Merges auf main, Preflight-Gates vor jedem Commit

## Work Style
- Hochautonom: möchte nicht ständig gefragt werden, führt Aufgaben selbstständig aus
- "Ohne Rückfragen"-Präferenz: legt los mit sinnvollen Defaults, korrigiert bei Feedback
- Deliberate, nicht "ship fast": Governance-Dokumente, Belege, Hash-Verifikation sind zentral
- Tiefes Research: liest vollständige Doku vor Entscheidungen (AGENTS.md, alle docs/07-engine-Dateien)

## Communication Preferences
- Sprache: Deutsch für Dokumentation, Kommentare, Berichte; Englisch für Code-Bezeichner und APIs
- Präzise, technisch, keine Floskeln; bevorzugt Fakten und Belege über Meinungen
- Strukturiert: Pläne, Tabellen, Check-Status

## Current Interests (2026-12)
- M7 (Armee, Formation, Versorgung) als nächstes Gate; Android und Browser als eigene spätere Gates
- Android-APK auf Samsung S10 (Touch→virtuelle Koordinaten, Hash-Parität mit Desktop)
- Visuelle Darstellung vervollständigen (Screenshots aus echtem Host + run.json Beleg)
- Determinismus als Pflicht (kein Float im Zustand, kein globaler Zufall)

## Arbeitsstand 2026-12-03
- Baseline: `b087feed` (VERSION 0.0.17); Weltbild in `world_view.c`/`world_actors.c`/`world_entities.c` geteilt; Preflight PASS ohne Blockade, nur Hotzone-Hinweise.
- Graphify: `graphify update .` hat den Graphen auf b087feed neu gebaut: 4295 Knoten, 11298 Kanten, 199 Communities; vorher 1147c048/stale. `world_run_recipe` L63, `simcore_define_recipe` L187; Graph ist Navigation, keine Architekturentscheidung. Kein Graphify-MCP-Connector, nur CLI.
- Rezepte: Content 30; Preview 16 (11 Arbeit + 5 Handwerk); Host 11 (IDs 8,10-15,20-23); `SIMCORE_MAX_RECIPES` 16; `HOST_M34_RECIPES` (5) toter Code; Host verliert Zusatzmaterialien, weil `HOST_RECIPE_INPUTS` fehlt.
- Ketten: Baum gibt nur Aeste (6/Tag, Cap 24), `chop_log` 24 Ticks/1 Holz ohne Baumlimit; `charcoal` 2 Holz -> 1, 24 Ticks; `coal_node` 200, `mine_coal` 1/36; Kohle nur ueber `coal_sorting` zu Holzkohle; Holzkohle fuer `iron_bar`/`plow`; kein Schreiner, keine Brennerei/Alkohol, kein Steinbaustein, keine Beerenverarbeitung.
- Rezeptbuch: Preview `RECIPES` 11 (IDs 8, 10-15, 20-23) plus `CRAFT_RECIPES` 5 (16-19, 27); Hands 1-5 nur in Content/Start-State, nicht im Preview.
- Erste Mechanik: Handsammeln anmelden (Filter `preview/recipes.py`, Budget 21, Host 16 Rezepte, Test). Der alte `.agents_factory`-Hook ist nicht mehr Teil des Daemons; Veröffentlichung läuft über den Daemon/Board-Prozess. Kein Push, kein Merge.
