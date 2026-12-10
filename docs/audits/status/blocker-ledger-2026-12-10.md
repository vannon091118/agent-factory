# Blocker-Ledger — Typen, Belege, Freigaben

Stand: **10.12.2026**, Basis `main` @ `ea8157b` (`0.0.13`). Mission: „Welche
Lücken hat die Factory“. Dieses Dokument beantwortet nur eine Frage: **welche
Blocker-Typen sind belegt, wie oft, und welche Schreibrechte wären eng genug?**

## 1. Zählung — was belegt ist und was nicht

Die Produktions-DB (`factory/data/factory.db`) liegt nicht im Container: der
Pfad ist gitignored und wurde nie mitgeliefert. Eine Zahl über die echten
Missionen ist hier deshalb **UNVERIFIED**, auch die frühere „19 blockierte
Missionen“ (Stand 2026-12-10 02:59, vor dem Rechte-Preflight). Sie wird nicht
fortgeschrieben, sondern ersetzt, sobald eine DB vorliegt:

```
node factory/tools/blocker-ledger.mjs --db <pfad>/factory.db --days 7
```

Belegt ist dagegen die **Typologie**: `node factory/tools/blocker-ledger.mjs
--repro` fährt den echten Daemon (echter Guard, Stub-Modell, keine API-Keys)
und erzeugt je Typ genau einen blockierten Job. Lauf vom 10.12.2026:
5/5 Jobs `state=blocked`, `exit=96`, 5 `hook.deny`-Ereignisse.

| Typ | Jobs | Beleg (Job-ID, Guard, Codezeile) |
|---|---|---|
| Rolle ohne Schreibrecht | 1 | `job-mxh8vo18-6ab415` · `rolle-werkzeug` · `factory/lib/hooks.mjs:68` |
| Schreibfreigabe edit fehlt | 1 | `job-mxh8vodp-fc820a` · `schreibfreigabe` · `factory/lib/hooks.mjs:113` |
| Runtime-Datei schreibgeschützt | 1 | `job-mxh8vojp-8b8ff9` · `pfad-grenze` · `factory/lib/hooks.mjs:97` |
| Pfad gesperrt (Daten/Secrets/W) | 1 | `job-mxh8voxx-2e1680` · `pfad-grenze` · `factory/lib/hooks.mjs:91` |
| Pfad außerhalb des Workspaces | 1 | `job-mxh8vpc9-4ba4da` · `pfad-grenze` · `factory/lib/hooks.mjs:87` |

Alle fünf Jobs haben `job_kind=work`. Die Trace-Denies nennen Ziel und Grund
wörtlich (`events.type='hook.deny'`, Feld `grund`). Ein Fall mit mehrfachem
Beleg existiert in dieser Umgebung **nicht** — jede Zahl > 1 braucht die
Produktions-DB.

Der bekannte Einzelfall `MXDO8PZH-9196CE` kommt in Repo, Doku und Trace-Vorlagen
nicht vor. Ob er vom Typ „Runtime-Datei“ war, ist **UNVERIFIED**.

## 2. Weg 1 — enges Schreibrecht je Typ

Regel: eine Freigabe gilt für **einen Pfad**, **eine Operation** und **einen
Nachher-Hash**. Kein Typ öffnet einen Bereich, keine neue Rolle.

| Typ | Pfad | vorher | nachher | Vertrag | bleibt gesperrt |
|---|---|---|---|---|---|
| Rolle ohne Schreibrecht | — | — | — | **keine Freigabe**: `thinker` hat kein Schreibwerkzeug; die Lösung ist ein `editor`-Kind, kein Recht | alles |
| Schreibfreigabe edit fehlt | `docs/audits/status/blocker-types.json` | — (neu) | `cb78d41628f13b77f84e7d4985d56426ad495b97` | `create`, 1 Pfad, 765 Bytes, Inhalt = die fünf Typen mit Guard, Codezeile und Beleg-Job | alle anderen Pfade, alle Runtime-Dateien |
| Runtime-Datei schreibgeschützt | — | `factory/lib/paths.mjs` = `dd8eaa1a998c1bca3af033a368be8357ed4ffcf6` | — | **keine Freigabe**: die Runtime-Dateien sind die Messgrenze des Laufs | `WRITE_PROTECTED_PATHS` vollständig |
| Pfad gesperrt | — | — | — | **keine Freigabe**: `factory/data`, `factory/secrets`, `.git`, `factory/workspaces/W` sind kein Modell-Eingang | diese Bäume |
| Pfad außerhalb des Workspaces | — | — | — | **keine Freigabe**: ein Ziel außerhalb des Roots ist kein Auftrag, sondern ein Ausbruch | der ganze Root außerhalb |

Für vier von fünf Typen ist die richtige Antwort **kein Patch**. Wer
`factory/lib/paths.mjs`, `factory/lib/tools.mjs` oder `factory/lib/orchestrator.mjs`
für einen autonomen Lauf öffnet, hebt genau die Grenze auf, die den Lauf prüft.

Der einzige belegte Schreibbedarf dieser Mission ist ein Bericht — und der liegt
in `docs/audits/status/`, nicht in einer Runtime-Datei.

## 3. Weg 2 — Kandidaten (nicht qualifiziert)

Regel: nur Typen mit mehrfachem Beleg. Diese Umgebung liefert je Typ genau
einen Reproduktionsfall; die Produktionszählung fehlt. Deshalb sind die
folgenden Punkte Kandidaten, keine Aufträge.

- **K1 — Preflight auch für Jobs ohne Mission.** `applyPreflight` läuft nur in
  `factory/lib/mission.mjs:94,236,592`. Ein Job über `POST /api/jobs` bekommt
  keinen Rechteblock und versucht deshalb gesperrte Pfade. Risiko: ein
  zusätzlicher DB-Schreibvorgang je Job; Prüfung: Repro-Job ohne Mission zeigt
  den Block im Prompt, Deny-Zahl sinkt.
- **K2 — Deny-Grund als Prompt-Nachtrag.** Nach `hook_denied` bekommt der Job
  den Grund heute nur als Werkzeugfehler. Risiko: doppelte Prompt-Größe;
  Prüfung: `session.digest`-Bytes vor/nach, Job endet `complete` statt `blocked`.
- **K3 — Blocker-Typ in der Bühne.** `factory/ui/swarm-health.js:144` zählt
  blockierte Missionen und Jobs, aber nicht nach Typ. Risiko: keine — reine
  Anzeige; Prüfung: `npm run test:l4`.

## 4. Offen

- Produktionszählung mit `--db` nachziehen und dieses Dokument ersetzen.
- `MXDO8PZH-9196CE` aus der echten DB belegen oder fallen lassen.
