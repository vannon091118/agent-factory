# factory — lokaler Daemon

Ein Prozess, ein Worker-Pool (Default 3, bis 8), eine SQLite-Datei. Rollen aus
`factory/roles`, Skills aus `skill/`, Contracts aus `factory/contracts`.
Standardadresse: `http://127.0.0.1:7717`, Datenbank `factory/data/factory.db`
(überschreibbar über `FACTORY_DB` oder `FACTORY_DATA_DIR`).
Keine Laufzeit-Abhängigkeiten außer Node ≥ 24.15 (`node:sqlite`).

Diese Datei ist nur der Start. Sie führt **keine** zweite Mechanik, keine
Testmatrix und keinen zweiten Messstand — die alte 1.041-Zeilen-Fassung ist
in der Git-Historie erhalten und durch die kanonischen Dokumente ersetzt:

| Frage | Wahrheit steht in |
|---|---|
| Einstieg ins Repo, FAQ | [`README.md`](../README.md) |
| Mechanik, Rechte, Routing, Tests, Betrieb | [`docs/SYSTEMBESCHREIBUNG.md`](../docs/SYSTEMBESCHREIBUNG.md) |
| Struktur, Besitz, Nahtstellen, Verträge | [`docs/ARCHITEKTUR.md`](../docs/ARCHITEKTUR.md) |
| Welches Dokument was besitzt | [`docs/DOKU.md`](../docs/DOKU.md) |
| Zielbild und Etappen | [`docs/ROADMAP.md`](../docs/ROADMAP.md) |
| Zahlen und Messstand | [`docs/metrics/factory-metrics.csv`](../docs/metrics/factory-metrics.csv) und der Messblock in `docs/audits/testkette/runner-messung.md` |
| Besetzung, Rollen, Identitäten | [`docs/agent-assets/CAST.md`](../docs/agent-assets/CAST.md), `factory/identities.csv` |

## Start

```bash
node factory/server.mjs --ensure   # detached starten, auf /api/health warten
node factory/server.mjs            # im Vordergrund
node factory/mcp.mjs               # MCP-Server über stdio
npm run build:ui                   # Leitstand nach factory/ui-dist bauen
npm run dev:ui                     # Vite-Dev-Server (proxyt API auf den Daemon)
```

Für den Browser-E2E einmalig die Browser-Bibliotheken bereitstellen; welche
Kommandos wann Pflicht, Tiefenlauf oder manuell sind, steht als Tabelle in
der Systembeschreibung unter „Tests und Nachweise“.

## Persistenz in fünf Sätzen

- SQLite über `node:sqlite`, WAL, `synchronous=FULL`; Mehrzeilen-Schreiben
  in Transaktionen, kein halber Zustand nach Abbruch.
- Ein Schreiber: der Daemon. Die UI redet nur HTTP, der MCP-Server startet
  im Hostbetrieb bei Bedarf den Daemon (`--ensure`).
- Belege sind eine Wahrheit (`receipts`); Schema und Output-Contract sind
  global v1 und werden additiv erweitert, ohne Migrationskette.
- Offene Läufe werden beim Start als derselbe Job fortgesetzt (gleiche
  Rolle, Rechte, Workspace, Contract), begrenzt und protokolliert — Details
  in der Systembeschreibung, Abschnitt „Hausordnung“.
- Trace-Events sind auf 50.000 Einträge begrenzt.

## Schlüssel

Quellen in dieser Reihenfolge: `process` → `data` (Overlay im Datenverzeichnis)
→ `project` (`factory/.env`) → `secret` (`/run/secrets/<ENV_NAME>`). Ein
gesetzter Prozesswert gewinnt, auch als leerer Wert. `FACTORY_SECRETS_DIR`
ändert den Secret-Pfad, der Dateiname ist exakt der Variablenname. Werte
werden nie zurückgegeben oder getrackt; nach außen sichtbar sind nur Name,
Quelle, Anzahl und `provider#key#n`. Mehrere Schlüssel stehen kommagetrennt
in einer Variablen.

## Exit-Codes der Jobs

| Code | Bedeutung |
|---|---|
| 0 | Contract gültig, Status `complete` oder `complete_with_warnings` |
| 95 | Contract fehlt oder ungültig (nach zwei Korrekturversuchen) |
| 96 | Contract gültig, aber Status `blocked` / `partial` / `invalid_*` |
| 97 | Rolle unbekannt |
| 99 | Laufzeitfehler im Job oder Daemon beim Start abgebrochen |
| 3 | keine Schlüssel im Primär- und keinem Fallback-Pool (der Fehler nennt den Grund) |

## Docker

Kurzform: Image `node:24-alpine`, Projekt als read-only Bind-Mount, Daten in
einem benannten Volume unter `/data`, Daemon nur auf Loopback. Die vollständige
Tabelle und die Pipeline-Kommandos stehen in der Systembeschreibung
(Abschnitte „Starten und Docker“ und „Docker ist optional“).

## Grenzen

- Einzelplatzbetrieb auf Loopback. Exponierte Bindungen brauchen einen Token;
  Wildcard-Bindings werden abgewiesen.
- Werkzeuge sind standardmäßig read-only; Rechte vergibt die Runtime über
  Rollen und Capabilities, nicht der Prompt.
- Die Patch-Schnittstelle ist ein Betreiberpfad (JSON statt Skripte, Ziel nur
  über `FACTORY_PATCH_ROOT`), kein Shell-Ersatz und nicht crash-atomar gegen
  Stromausfall mitten im Rename.
- Ein Contract prüft Struktur und Pflichtfelder — er beweist keine inhaltliche
  Wahrheit. Dafür stehen Diff, Trace, Test und Gegenprüfung.
