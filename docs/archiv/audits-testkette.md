# Archiv — Testketten-Audits (2026-12-06 bis 2026-12-07)

Zweck: Was die Testkette vor dem Runner-Umbau war, warum sie umgebaut wurde und
welche Zahlen damals galten. Keine dieser Aussagen ist heute gültig; der
laufende Stand steht in `docs/SYSTEMBESCHREIBUNG.md`, `docs/ARCHITEKTUR.md` und
im Messblock `docs/audits/testkette/runner-messung.md` (Quelle
`docs/audits/testkette/metrics.json`). Was hier als „übernommen“ steht, lebt im
Code; was als „offen“ steht, gehört nach `todo.md` und nicht in dieses Archiv.

## docs/audits/testkette/parallelsicherheit.md

2026-12-06. Frage: Welche Suiten teilen eine Ressource, und was bringt
Parallelität? Gefunden wurden drei echte Hazards: das geteilte Temp-Root
`factory/test/.tmp` (`e2e` löscht es ganz), der doppelt vergebene Port 7814
(`delegation-loop`, `release-api`) und der Rotationszähler in SQLite. Gemessen:
reine Suiten 5,3 s → 3,6 s (1,46×), Daemon-Suiten 25,8 s → 11,4 s (2,27×),
schwere Suiten 59,7 s → 28,6 s (2,08×); nach dem Umbau 214 s → 83,4 s.
Übernommen: drei benannte Sperren (`tmp-root`, `port-7814`, `rotation`) und vier
Worker in `factory/test/suites.mjs`; feste Ports bleiben Teil des Suite-Vertrags.
Offen: Last über vier Worker, Windows/macOS und ein Aufräumschritt für
Restverzeichnisse sind ungeprüft.

## docs/audits/testkette/redundanz.md

2026-12-06. Frage: Wo prüft die Kette dasselbe doppelt, und wo fehlt Abdeckung?
Befund: ein 509-Zeilen-Treiber mit 32 kopierten `spawnSync`-Blöcken, 37 Kopien
des `ok()`-Helfers, 20 handgerollte Daemon-Spawns in 19 Dateien, fünf
verschiedene Summen derselben Erwartung (742/746/768/764/771). Konservativ
geschätzt rund 760 LOC Ersparnis ohne eine Assertion anzufassen. Übernommen:
die Tabellenform in `factory/test/suites.mjs`, der begrenzte Worker-Pool,
`EXPECTED` als einzige berechnete Summe. Offen geblieben ist die
Abdeckungslücke: neun Suiten mit 158 Prüfungen laufen nur über npm-Skripte.

## docs/audits/testkette/inventar.md

2026-12-06. Frage: Was läuft im Pflichtlauf, was nur per Skript, was ist Waise?
Gezählt: 58 Testdateien, 14.077 Zeilen, 35 Dateien im nativen Lauf, erwartete
Summe 771 (764 + 7 Selbsttests). `pipeline-run.mjs` (191 LOC) hatte keinen
Aufrufer; `rotation-429.mjs` sah nur wie eine Waise aus und wird dynamisch als
Fall importiert. Sieben Suiten banden feste Ports. Übernommen: `EXPECTED` und
die Sperren in `suites.mjs`, die Portliste als Vertrag. Offen: die neun
Skript-Suiten sind weiterhin nicht im Gate (Abdeckung, keine Redundanz).

## docs/audits/testkette/review-runner.md

2026-12-07. Frage: Ist der neue Runner semantisch gleich zum alten Treiber?
Urteil: Kern GO, Merge NO bis zwei Doku-Folgen behoben sind — vier Anker in
`docs-architektur.mjs` zeigten auf alte `verify.mjs`-Zeilen (B1), die
Architektur nannte dieselben alten Zeilen (M2); M1 war der Prozessgruppen-Kill
bei Timeout. Fünf volle Läufe, je 43 Einheiten, identische Totals
(`771/756/4/11`), 214 s → 84,6 s. Übernommen: Anker als Inhaltsmarker statt
Zeilennummern, `detached: true` plus Gruppen-Kill, `runner-gate.mjs` trennt
harte Fehler von Umgebungslücken. Nachtrag: „Merge JA, mit Grenzen“.

## docs/audits/testkette/gate-haertung.md

2026-12-06. Frage: Wie konnte ein roter Lauf als
`GATE pass_with_environment_gaps` durchgehen? Zwei Ursachen: `hooks` hatte
keinen `counts`-Key (PASS-Defizit wurde übersprungen), und ein Exit ≠ 0 ohne
FAIL-Zeile landete in keiner Fehlerliste. Fix: `decideGate(...)` als reine
Funktion in `factory/test/runner-gate.mjs`, `hardExit`-Set, eine `GAPS`-Tabelle
mit erlaubten FAIL-Namen je Lücke, `hooks` zählt mit. Probe 6/6, später 20/20
PASS. Übernommen: die Trennung harter Fehler von Umgebungslücken; die
Downgrade-Zeile selbst ist später ganz entfallen. Offen war nur der
Self-Pfad (`SELF_EXPECTED`), im Nachtrag nach Audit 2 geschlossen.

## docs/audits/testkette/handover-push.md

2026-12-06. Frage: Wie kommt der Branch sauber nach `main`, und was kostet der
Merge? Branch `testkette/parallel-runner` gegen `main` `bb93235`, Merge
`760b87c` (PR #46). Belegter Lauf nach dem Merge: `--jobs 4` 75.534 ms,
`native_expected=779 PASS=756 FAIL=5 not_run=18`, `GATE fail` nur wegen
`mission` und belegter `gh`-/Chromium-Lücken. Übernommen: Prozess und
Konfliktregeln (Runner-Architektur gewinnt, Doku-Anker ziehen nach). Offen und
nur historisch: der GitHub-Merge trug eine fremde Identität und alte Commits
einen Co-Autoren-Trailer; ohne Force-Push blieb das stehen.

## docs/audits/testkette/timing.md

2026-12-06. Frage: Welche Einheit kostet wie viel Wanduhr? Einzeln und
sequenziell gemessen: Pflichtkette 43 Einheiten 208,6 s, außerhalb neun
Einheiten 12,1 s, zusammen 220,7 s. Die drei längsten Einheiten
(`delegation` 37,0 s, `e2e` 23,0 s, `sessionApi` 15,1 s) sind 36 % der Summe.
Übernommen: die Zahlen sind die Herleitung des Zeitbudgets
`GATE_BUDGET_MS = 240 s` (doppelter schlechtester Wert, auf 30 s gerundet).
Heute gilt der Messblock in `runner-messung.md`, nicht diese Tabelle.

## docs/audits/testkette/review-gate.md

2026-12-06. Frage: Hält der finale Branch-Stand einer unabhängigen
A/B-Prüfung stand? Runde 1: Code GO, Messung GO, Doku NO-GO (Sperrenabsatz und
Audit-Satz in `handover-push.md` falsch, Quellref in `milestones-split.md`
falsch). Nach den Korrekturen: 80.647 ms, `771/756/4/11`, Rotation neun von neun,
kein falsches Grün, 34 Milestone-Abschnitte byte-genau. Übernommen: die
Regel, dass ein Freigabesatz einen benannten Lauf braucht, und die
Hash-Normalisierung für den TODO-Split. Kein Testlauf in diesem Loop.

## docs/audits/testkette/milestones-split.md

2026-12-06. Frage: Ist der Split von `todo.md` nach `MILESTONES.md` verlustfrei?
Quelle war `a33a7c7:todo.md` mit 1673 Zeilen, 38 Abschnitten, 240
Checkbox-`[x]` und 55 `[ ]`; 34 Abschnitte zogen um, vier blieben. Ergebnis
PASS: 237 `[x]` und 19 `[ ]` im Archiv, 34 Abschnitts-Hashes identisch, alle
vier Keep-Hashes reproduziert. Übernommen: `MILESTONES.md` ist die
eingefrorene Quelle, die Prüfsummen waren hier dokumentiert. Wer heute einen
Nachweis über den Split braucht, liest den Kopf von `MILESTONES.md`; die
Hash-Tabelle lebte nur in dieser Datei.

## docs/audits/testkette/ci-blocker.md

2026-12-07. Frage: Warum startet GitHub Actions in diesem Repo keinen Job?
Belegt über die REST-API: 91 Läufe, 0 mit `success`, jeder endet als
`startup_failure` mit null Jobs und null Check-Runs — unabhängig von
Workflow-Inhalt, Dispatch-Art und Merge-Stand. Ausgeschlossen wurden YAML,
Lockfile, deaktivierter Workflow und `uses:`-Fehler; die Ursache liegt in der
Actions-Konfiguration von Repo/Konto. Folge: keine Workflow-Datei, kein
CI-Beleg, der lokale Gate-Lauf ist der Nachweis (`docs/DOKU.md`, Regel 5).

## docs/audits/testkette/beleg/README.md

Undatiert, Stand 2026-12-07. Frage: Wie ist der Messblock an seine Quelle
gebunden? Zwei Stufen: der Inhalt von `beleg/metrik-quelle.txt` muss
zeichengleich zu `metrics.json` passen (aktiv, geprüft in
`docs/banners/build.mjs` beim `npm run test:docs`), und ein Feld
`sourceSha256` soll die Datei hart binden. Übernommen: Stufe 1 und der
Parser. Offen: `sourceSha256` fehlt in `metrics.json`; der Lauf meldet den
Sollwert nur als Hinweis. Die Rohlogs sind Laufzeit und nicht getrackt.
