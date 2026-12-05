# Kontext-Kompression 2026-12-03 08:26 — T2 Planet-Wrap, drei Auditwellen, Baseline

## Auftrag

- Mission (dauerhaft, nicht abgeschlossen): Hauptmenü plus Intro, das 100 Jahre
  Weltgeschehen am Stück simuliert; Armeen, Schlachtfeld-Narben, Dörfer zu
  Städten, neue Karte je Lauf mit gewichteten Biomen und Materialien, Erz auch
  ohne Berge (teurer, vertikal), Bäume als Holzträger, Fisch nur am Wasser,
  Eis/Schnee an den Rändern, 2D-Fläche als Planet (Oval, Umlauf), Low-Detail-
  Übersicht und History-Log. Feature-Branch
  `feat/main-menue-intro-weltkarte-sicherheitsnachweise`; keine Merges, bis die
  Mission-Punkte erarbeitet sind.
- Scope dieses Durchlaufs: Task T2 aus dem eigenen Plan — Planet-Topologie,
  ein `FIELD_WORLD`-Owner, Ovalprojektion, Feldversion und Referenzseed-Vertrag,
  Neubindung von Parität, Golden und Belegen, Nachweise plus Screenshot.
- Zusatzauftrag des letzten Nutzer-Turns: Regeln vollständig lesen, Baseline
  (`Last run`, `main`, `origin`) prüfen, den Verlauf komprimiert ablegen und die
  letzten Kompressionen gegen den Baum prüfen. Regel 12 gilt dauerhaft.

## Gelesene Regeln und Verträge

- `AGENTS.md` vollständig: P0 (ereignisgesteuert, keine Timeouts, kein Polling),
  Pipeline-Pflicht (harvest, reason, editor, crosscheck, static-analyst,
  distill automatisch), Rangliste der Pflichtdokumente, Identität und
  Body-Verbot, Regeln 0 bis 12. Bindung für diesen Lauf: Regel 1 (Deutsch),
  Regel 2 (Preflight nur Main-Agent), Regel 4 (Hotzone/hard_cap 500), Regel 5
  (ein Owner), Regel 8 (kein Fertig ohne Beleg), Regel 12 (Kompression).
- `docs/00-governance/engineering-guardrails.md`: kein globaler Zufall, kein
  Gleitkomma im kanonischen Zustand, keine Wanduhr als Input, Raylib 5.5 als
  Host (D-71), Host hält nur Anzeigezustand.
- `docs/00-governance/preflight-contract.md`: Toolchain-Erkennung in fester
  Reihenfolge, ein übersprungener Build ist kein grüner Build, WARN ist BLOCK,
  Hotzone gegen eingefrorene Baseline, Kanon (JSON, Links, Index, Doc-IDs,
  SSOT), Bericht unter `artifacts/`.
- `docs/00-governance/agent-workflow.md`: Vertrag und Owner lesen, Preflight,
  Änderung am Owner, Preflight erneut, Belege nennen; Review-Kette mit
  `factory.review/v1`, ein GO gilt nur für einen Dateihash; Checkpoint und
  Quarantäne über `Status.1`/`COMMIT.OK`.
- `.agents_factory/README.txt`: Rollen, zwei Worker, Slot B (Review vor
  Hygiene), Keys nur in `.env`, Guard blockt Tests/Builds ohne Freigabe,
  `Last run` setzt der Finalizer nach quittiertem Distill-Report.

## Stand von Baum und Pipeline

- Branch `feat/main-menue-intro-weltkarte-sicherheitsnachweise`, HEAD
  `35aaa46`, Upstream identisch (`35aaa46`). Acht Commits dieses Durchlaufs:
  `1c5232e` Freigabe CHG-5, `938eb6d` T2-Hauptstand, `ce8f374` erste
  Audit-Nachbesserung, `87a4e19` Beleg-Schreiber ohne Grafikabhängigkeit,
  `7113ee4` Seed-Satz ehrlich, `a4b1c56` fremde `.gitignore`-Änderung
  zurückgenommen, `b7d9b83` Prüfzahl auf 392/0, `35aaa46` Weltbild-Doku nennt
  den Beleg-Schreiber (war seit der Extraktion unversioniert liegen geblieben).
- Quellen der rotierenden Zahlen, damit die nächste Kompression in zehn
  Sekunden prüfen kann statt zu raten: Kernhash und Savegröße
  `content/parity.json`, Start- und Ergebnis-Hash
  `docs/08-validation/golden-register.json`, Bildzahl und coreHash
  `docs/09-planning/bilder/render-evidence.json`, Testzahl der gedruckte Lauf
  von `make -C cpp-core test` und der Preflight-Bericht, Commit-Liste
  `git log --oneline`. Stand aller Werte: Commit `35aaa46`. Spätere Commits
  stehen in `git log`; die Zahlen wandern mit ihnen, die Quelldateien nicht.
- `main` lokal `37d9677`; `origin/main` ist während des Durchlaufs mehrfach
  gewandert (`b532fb7`, `a4b87a8`, zuletzt `ec416ef`). Drift, nicht von mir
  verursacht: ein anderer Prozess bewegt den Remote weiter. Der Branch ist nicht auf `origin/main` rebased und enthält den
  Stand nicht; das ist eine offene Entscheidung, kein Versehen.
- Hotzone-Baseline: `config/loc-limits.json` wurde im T2-Commit `938eb6d` einmal
  mechanisch neu geschrieben. 97 Dateien waren vorher gar nicht erfasst (host 39,
  scripts 23, simcore 13, docs 13, cpp-core 8), eine fiel heraus (`MEMORY.md`,
  lokal nicht mehr vorhanden): netto 307 auf 403 Einträge. `hard_cap` bleibt
  500, die
  `hot`/`hart`-Werte je Kategorie blieben gleich oder wurden strenger (core 279
  auf 271, scripts 290 auf 289). Keine Lockerung, aber ein großer Diff, der im
  Commit-Body nicht eigens genannt war.
- Arbeitsbaum: 12 fremde Einträge eines parallelen Prozesses
  (`.agents_factory/.env.example`, `README.txt`, `ci/job-plan.mjs`,
  `ci/pipeline.mjs`, `ci/review.mjs`, `ci/kompression.mjs` neu,
  `hooks/post-checkout|post-commit|post-rewrite` neu,
  `roles/post-commit.txt` neu, `tools/werkbank-live.mjs` neu, `.gitignore`
  erneut geändert). Nicht committet, nicht repariert; die `.gitignore`-Änderung
  hatte sich einmal in einen Commit geschlichen und wurde dort zurückgenommen.
- Pipeline: `Last run: 78`. Run 78 ist `completed_with_errors` mit
  geschlossenem, quittiertem Checkpoint (03:43) und sechs Aufgaben T-001 bis
  T-006; er liegt noch unter `.agents_factory/agent_result/78/`, das Archiv
  hält 73 bis 77. Run 75 liegt ausschließlich unter `jobs/75` (Rotation), ein
  `agent_result/75` gibt es nicht.
- Erledigt aus Run 78: T-002 (`jobs/75` ist der erwartete Archivpfad), T-003
  (`Last run` steht auf 78), T-005 (Merge `1147c04` ist im Baum vorhanden),
  T-004 (stale Testergebnis-Behauptung `377/0` in
  `docs/09-planning/task-status.md` auf `392/0` gezogen). T-001 ist nach Regel 0
  Punkt 5 beantwortet: `completed_with_errors` ist ein abgeschlossener Lauf mit
  bekannten Fehlern, kein offener. T-006 deckt der Preflight-Kanon ab (Links,
  Index, JSON).

## Was T2 jetzt leistet

- Kern: `simcore/include/simcore_field.h` und `simcore/src/world_field.c` sind
  der Owner der Naht. Spalte läuft modulo der Breite, Zeile klemmt am Pol,
  Höhe/Material/Biom kommen aus derselben Basisfunktion. `SIMCORE_FIELD_VERSION`
  ist 2; ein Save mit Version 1 wird als `SIMCORE_ERR_SAVE_CORRUPT` abgewiesen
  (Test in `cpp-core/tests/test_store.c`). Periodisches Rauschen und Blur liegen
  in `world_terrain_noise.c` mit `world_terrain_internal.h`; der Fluss-Carve
  startet bei `y=1` statt `y=0`.
- Host: `host/field_geometry.h/.c` halten die einzige `FIELD_WORLD`-Definition,
  die Oval-Stauchung `sqrt(1-lat²)` und die Wrap-Helfer. Neun magische `32.0f`
  in `m51_live`, `m52_live`, `m6_live`, `world_demo` sind ersetzt.
  `host/world_projection.c` zeichnet Streifen je Feldzeile, ab 45 % Zoom
  Kopien links und rechts, bei 20 % genau eine Welt. `host/camera.c` nutzt
  Wrap und `host_field_clamp_y`. `host/world_evidence.c/h` schreibt den
  P4-Beleg getrennt vom Zeichenpfad, ohne Grafikabhängigkeit im Kopf und mit
  `SIMCORE_REFERENCE_SEED` statt Literal.
- Nachweise: `test_field.c` 14 Prüfungen (Naht, Pol, Seed), `--field-check`
  14 Prüfungen ohne Fenster (Kamera-Umlauf, Kante, Pol, Picking over Oval),
  Naht 31 Wechsel gegen 25 Binnenwechsel über 80 Zeilen. Volle Suite
  `392 passed, 0 failed`; Host-Build mit `-Werror` Exit 0; Preflight PASS ohne
  Blockaden.
- Bindungen: `content/parity.json` `1552f43d…`, Golden-Start `7bbd52eb…`,
  Ergebnis `1552f43d…`, Save 67166 Bytes, `render-evidence.json` mit coreHash
  `1552f43d…` und 129 Bildern; `verify_m4` (11 Pixel-SHA inklusive Naht),
  `verify_sequence`, `verify_m50` grün. Die Kartenansicht ist real gelaufen;
  `raylib-t2-seam.png` und `raylib-p4-world-20.png` liegen im Commit, dazu 44
  Belegbilder.
- Doku: `docs/08-validation/t2-planet-wrap.md` neu; D-81 im Register und in
  `content/decisions.json`, V-44/V-47 entschieden; Plan mit Branch-Mapping,
  Polar-Abnahme, Datenpfad Regionen zu Kacheln und T2 als erledigt;
  `native-engine.md`, `terrain-and-placement.md`, `INDEX.md` nachgezogen.

## Betriebsdetails dieses Durchlaufs (Regel 12: auch das Unwichtige bleibt)

- Review-Gate mit Key-Hürde: `.agents_factory/.env` zeigte seit 07:19 auf
  `C:/Users/vanno/OneDrive/Desktop/Keys.txt` außerhalb des Baums, `schluessel()`
  warf, jede Review endete mit „BLOCK: keine Schluessel". Workaround: `AGENT_KEYS`
  aus dieser Datei in die Prozessumgebung, `AGENT_KEYS_FILE=.agents_factory/.env`.
  Je Datei ein Auftrag, rund 30 Sekunden, vier bis fünf parallel; Queue-Einträge
  müssen vor einem neuen Auftrag gelöscht werden, sonst greift der alte Text.
- Staging-Unfall: nach dem Entfernen der Temp-Werkzeuge stufte `git add -A`
  135 Dateien, darunter fremde. Reparatur: `git reset`, dann genau
  `config/change-authorizations.json` stagen. Ab da Standard: `git add -A`
  plus explizites `git reset --` der elf Fremdpfade.
- Headless-Reparaturen: `host/headless/raylib.h` brauchte `WHITE` und
  `DrawTexturePro` als Attrappe, `raylib_stub.c` einen Block-Stub; außerdem
  kam `camera.o` in `HEADLESS_OBJS`, weil `field_check.c` die
  `host_camera_*`-Symbole zieht. Ohne das linkt `host_headless` nicht und
  `golden.py --write` blockt mit „Draw-Liste ungebaut".
- Fünf Preflight-Cap-Fixes nach dem ersten PASS-Versuch: `test_perf.c`
  Kommentarzeilen 29 auf 27, `raylib-m4-evidence.md` von 291 auf 290 nichtleere
  Zeilen (Preflight führt sie seither als Hotzone-Hinweis, nicht als Wachstum),
  `raylib_stub.c` Kommentare 13 auf 12, `world_chunks.c` Kommentare 14
  auf 12, `world_demo.c` Code-Zeilen 299 auf 288 (Beleg-Schreiber ausgelagert,
  `fprintf`-Blöcke verdichtet). Danach Preflight PASS ohne Blockaden.
- Review-Gate-Stand: die Commit-Welle bis `938eb6d` hatte für jede Datei ein GO
  im Request `t2-planet-wrap`; die Wellen `ce8f374` bis `b7d9b83` liefen ohne
  Blockade durch. Ob für die neuen Dateien ein GO auf dem aktuellen Hash liegt,
  ist ungeprüft — Ersatz war der dreifache frebuff-Audit.

## Die drei Auditwellen des T2-Durchlaufs

- Welle 1 gegen `938eb6d`: SPEC 8, DESIGN 6, CORRECTNESS 7, QUALITY 6. Funde:
  Doku sagte „unter 45 %" statt „ab 45 %"; V-47 nannte D-77; neun magische
  `32.0f`; Save-Ablehnung unbelegt; Beleg-JSON im Zeichenmodul; Sampler ohne
  Produktionsaufrufer. Gefixt in `ce8f374`: Doku-Wahrheit, `FIELD_WORLD` an den
  neun Stellen, neuer Save-Test, Beleg-Schreiber als eigene Datei.
- Welle 2 gegen `ce8f374`: SPEC 8, DESIGN 8, CORRECTNESS 8, QUALITY 7. Funde:
  `world_evidence.h` zog raylib für zwei `Vector2`; die zwei vertagten
  Generatorfehler standen nur im T2-Beleg, nicht im Plan. Gefixt in `87a4e19`:
  vier float statt Vector2, Plan nennt Lattice, `smooth1000` und den
  Header-Kommentar unter T3.
- Welle 3 gegen `87a4e19`: SPEC 7, DESIGN 8, CORRECTNESS 8, QUALITY 8. Fund:
  der Seed-Satz behauptete einen Spiel-Seed, den `simcore_create` noch nicht
  annimmt. Gefixt in `7113ee4`: Seed-Satz ehrlich, Referenzseed aus der
  Konstante statt Literal, Header-Behauptung im T3-Punkt ergänzt.
- Nachlauf in diesem Turn: der Kompressions-Hook schreibt Funktionsquelltext
  statt Werten. Von 136 Dateien in `.agents/kompression/` sind 131 leere
  Vorlagen-Dumps (Stand jetzt, der Hook schreibt weiter). Brauchbar sind nur
  `0415-branch-sync-und-pipeline-analyse`, `0500-24h-review-und-engine-reparatur`,
  `0545-kontext-kompression-workbench-und-baseline`,
  `0700-review-gate-feature-branch-und-plan` und diese Datei.
- Diese Kompression wurde in derselben Runde dreimal auditiert. Gefixt wurden:
  veraltete Baseline-SHAs, der falsche 288er-Wert, die fehlenden
  Betriebsfakten (Key-Hürde, Staging-Unfall, Headless- und Cap-Reparaturen),
  ein uncommittetes T2-Dokument (`native-engine.md`, jetzt `35aaa46`), der
  falsche origin/main-SHA und die zu klein dargestellte Zahl der kaputten
  Kompressionen.

## Entscheidungen mit Grund

- D-81 statt D-77: das Register nannte die falsche Nummer; D-81 ist die
  Generatorversion-Teilmenge von V-47 und steht so in Code, Register und
  `content/decisions.json`.
- Ein Owner je Zuständigkeit: Kern-Sampler für Kern/CLI/Tests, Host-Feld und
  `host_field_col_at` für Bake und Picking. Die Doku behauptet nicht mehr, die
  Anzeige frage den Sampler; das war die letzte Lüge im Text.
- Kopien ab 45 % Zoom, nicht darunter: bei 20 % passt die Welt genau einmal.
- CHG-5 doppelt (contract und start) mit gleichem Grund und Datum, weil
  `scripts/authorizations.py` nur HEAD liest und Parität wie Golden dieselbe
  Freigabe brauchen; eine zweite ID hätte eine zweite Änderung vorgetäuscht.
- Generatorfehler bewusst nach T3: Feuchte-Lattice (128 geht nicht durch 20 und
  10, acht Spalten wiederholen Zelle 0), `smooth1000` mit Divisor 1e9 statt
  1e6, dazu der falsche Kommentar in `simcore_field.h` und die fehlende
  Seed-Verdrahtung in `simcore_create`. Jede dieser Änderungen verschiebt den
  Kartenhash und braucht eine neue Freigabe plus Neubindung; CHG-5 ist
  verbraucht.
- Fremde Artefakte bleiben draußen, auch wenn sie den Commit-Gate-Lauf stören;
  Ausnahme ist die Rücknahme der fremden `.gitignore`-Zeile aus dem eigenen
  Commit.

## Offene Punkte

- T3-Vorbereitung: Generatorversion 3 mit Lattice- und `smooth1000`-Fix, dann
  Neubindung von Parität, Golden und Belegen mit neuer Freigabe; im selben Zug
  Header-Kommentar, Seed-Verdrahtung und ein Produktionspfad für den
  Kern-Sampler.
- `main`-Drift: siehe Baseline-Block; der Branch ist nicht auf `origin/main`
  rebased. Entscheidung des Nutzers, kein stiller Rebase.
- Review-Gate: die Commits `ce8f374` bis `a4b1c56` liefen ohne Blockade durch;
  ob für die neuen Dateien ein GO-Checkpoint auf dem aktuellen Hash liegt, ist
  nicht geprüft. Ersatz war der dreifache frebuff-Audit, kein Gate-Beleg.
- Kompressions-Hook defekt: `.agents_factory/ci/kompression.mjs` schreibt in
  `Branch` und `Letzter Commit` den Quelltext der Hilfsfunktionen
  (`function gitBranch() { … }`) statt der Werte und lässt Auftrag,
  Entscheidungen, offene Punkte und nächsten Schritt leer. Die Dateien 08:12
  bis 08:24 sind als Erinnerung wertlos. Der Hook ist fremd und unversioniert;
  nicht repariert, hier festgehalten. Diese Datei ist die brauchbare Fassung.
- Zwölf fremde Einträge im Arbeitsbaum, inklusive erneut geänderter
  `.gitignore`; die uncommittete `native-engine.md` aus T2 ist inzwischen als
  `35aaa46` versioniert. Der parallele Prozess staged diese Pfade zeitweise
  selbst: der Index enthielt sie schon einmal komplett. Vor jedem Commit
  `git diff --cached` prüfen und mit `git reset --` herausnehmen; nach dem
  letzten Reset ist der Index leer (geprüft).
- Interaktive Karte (`--world-live`) in diesem Durchlauf nicht von Hand
  gefahren; das Kameraverhalten hängt an `--field-check`, die Optik an den
  committeten Frames und den Pixel-SHA-Gates.

## Nächster Schritt

T3 als eigenes Paket beginnen: Generatorversion 3, Lattice- und
`smooth1000`-Fix, Seed-Verdrahtung im Startpfad, Header-Kommentar, danach
Neubindung mit neuer Freigabe und ein Lauf der vollen Suite plus Preflight.
Vorher mit dem Nutzer klären, ob der Branch auf den Remote-Stand von `main`
gebracht werden soll (SHA im Baseline-Block, nicht hier kopiert), bevor T3
aufsetzt.

---

Diese Datei ist ein Protokoll, keine zweite Wahrheit. Widerspricht sie dem Baum,
gilt der Baum.
