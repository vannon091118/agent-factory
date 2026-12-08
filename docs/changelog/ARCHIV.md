# CHANGELOG-ARCHIV

Persistentes Archiv. Hier landet unverändert, was aus
[`CHANGELOG.md`](../../CHANGELOG.md) beim Cut bei 300 Zeilen herausfällt. Die
ältesten Versionen wandern zuerst; Einträge werden nicht umgeschrieben,
gekürzt oder neu datiert.

Das Archiv ist keine Aufgabenliste und keine Roadmap. Es ist die Chronik
dessen, was bereits abgeschlossen war.

## Inhalt

Stand 2026-12-08: `0.0.1` bis `0.0.9` sind hier archiviert, weil der
Changelog nach dem Merge die 300-Zeilen-Grenze überschritt. Die Einträge sind
unverändert übernommen.

Ältere Historie vor `0.0.1` und die ausführlichen Auftragsberichte stehen
weiterhin in [`MILESTONES.md`](../../MILESTONES.md). Dieses Archiv nimmt nur
den Changelog-Überlauf auf.

## 0.0.10 — 2026-12-08 — Doku-Kanon und Zahlen-CSV

- **Doku-Landkarte:** `docs/DOKU.md` besitzt jetzt die Pflichtreihenfolge,
  den Lebenszyklus je Dokument und die Regel, dass die Architektur zuletzt
  kommt und bei Kollisionen der verbindende Zustand gewinnt.
- **README entlastet:** Einstieg, Geschichte, FAQ und erster Start bleiben;
  Mechanik, Testmatrix, Betrieb und Grenzen stehen in
  `docs/SYSTEMBESCHREIBUNG.md`. Das README trägt keine Kennzahlen mehr.
- **Roadmap:** `docs/ROADMAP.md` definiert Zielbild, Etappen E0–E5, Scope
  (drin/draußen) und die Versionslinie samt Suffix-Regel.
- **Todo/Changelog getrennt:** alle abgehakten Punkte sind aus `todo.md`
  hierher gewandert; `todo.md` führt nur noch offene Arbeit.
- **Doku-Gate:** `factory/test/docs-kanon.mjs` prüft Pflichtdokumente,
  README-Budget, FAQ, Changelog-Cut und -Reihenfolge, Versionsmuster,
  Roadmap-Abschnitte und die Abwesenheit von CI-Behauptungen. Eingebunden in
  `npm run test:docs` und den direkten `verify.mjs`-Pfad.
- **Stale Gate-Text:** der PASS-Text der Release-Größen nennt jetzt die
  geprüften Zahlen statt einer älteren Momentaufnahme.
- **Keine Workflows:** `.github/workflows/gate.yml` und
  `skill-progression.yml` sind entfernt. Das Konto führt keine Actions aus;
  der lokale Gate-Lauf ist der Nachweis.
- **Bilder statt Textwand:** FAQ und Beleg-Kapitel haben je ein generiertes
  Banner (`docs/banners/faq.jpg`, `docs/banners/beweis.jpg`); das README
  erklärt damit visuell, statt die Erklärung als zweite Prosa zu wiederholen.
- **Zahlen-CSV:** `docs/metrics/factory-metrics.csv` hält 132 Kennzahlen in
  datierten Spalten; der Pre-Commit-Hook synchronisiert, `metrics:resolve`
  vereinigt Merge-Konflikte über Zeitstempel zu einer neuen Spalte.
- **Version angeglichen:** `package.json` und Lockfile tragen die
  Doku-Version statt der alten `0.2.0`.

## 0.0.9 — 2026-12-07 — Doku- und Testgate

- Doku-Anker, Modulzählung, Gate-Suiten und Messblock eingeführt; `test:docs`
  prüft Architekturangaben gegen den Baum.

## 0.0.8 — 2026-12-07 — Modularer Server

- Routen nach `factory/server/routes/*` portiert: Session, Freigaben, Contract,
  Reasoning, System, Agenten, Flow. `server.mjs` ist Einstieg und Auth-Gate,
  kein Monolith.
- Exportlisten vor/nach dem Schnitt verglichen; Aufrufer unverändert.

## 0.0.7 — 2026-12-07 — Gilde und Progression

- Modell-/Provider-Identitäten, sechs Team-Slots, XP aus dem Ledger,
  Gilden-Pool und `GET /api/guild`.
- Probe: `npm run test:guild` 35/35, `test:progression` 27/27 auf dem Branch.

## 0.0.6 — 2026-12-07 — Skill-Spezialisierungen

- Design-, Engine-, QA-, Orchestrator-, Atomizer- und Compressor-Kataloge,
  Telemetrie und Sanitizer.
- Probe: `npm run test:skills-specialization` 3/3 auf dem Branch.

## 0.0.5 — 2026-12-07 — Key-Pool

- Mehrere Keys je Provider (Cap 10), einzelne Keys löschbar, leere
  Overlay-Zeile als Sperre; gelernte Key-Zustände werden nach Änderungen
  verworfen.
- Probe: `npm run test:key-pool` grün, `test:models` 62/62.

## 0.0.4 — 2026-12-07 — Adaptive Reasoning-Stufe

- Ledger, Stufe je Job, Heuristik nur als Startwert, Overthinking-Strafe.
- Probe: `npm run test:reasoning` 6/6 auf dem Branch.

## 0.0.3 — 2026-12-07 — Factory-Tool und Freigaben

- Terminal nur nach Freigabe; Grants pro Session, Workspace und `commandKey`;
  Contract-Anträge und Publish-Block.
- Probe: `session-lifecycle` deckt Freigabe einmal/dauerhaft und Publish-Block.

## 0.0.2 — 2026-12-07 — Session-Lifecycle und Chat

- Archiv, Restore, Delete, 30-Tage-Purge, `session_messages`, Verlauf je
  Session. Aktive Sessions werden zentral geprüft (`assertSessionActive`).
- Probe: `npm run test:session-lifecycle` 29/29; `session-api` 38/38,
  `hierarchy` 48/48, `intake` 54/54, `release-local` 22/22.

## 0.0.1 — ohne Datum — Prerelease

- Startpunkt vor der Serie. Kein Gate, nur der Tag.
