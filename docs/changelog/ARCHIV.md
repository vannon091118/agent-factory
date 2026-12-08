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
