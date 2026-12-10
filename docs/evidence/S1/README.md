# Belege S1 — eine Routing-Rangfolge

**Stand:** 2026-12-06 · **Basis:** `0e84c94` (Tree identisch mit `main` `cd8196e`) plus der
S1-Arbeitsbaum, aus dem dieser Ordner stammt. **Umgebung:** Node `v24.22.1`, kein Netz,
keine echten Provider-Keys — alle Modellantworten kommen von einem lokalen HTTP-Stub.

**Nachgemessen:** 2026-12-10 · **Status:** belegt. `sha256sum -c checksums.sha256`
laeuft im Ordner ohne Fehler durch (15/15 Dateien, Exit 0). Eine Ausnahme von
"unveraendert": diese README steht selbst in der Liste, ihre Pruefsumme wurde
nach dem Setzen dieser Zeile neu berechnet. Alle Rohlogs und API-Dumps sind
byte-gleich geblieben.

## Was hier belegt wird

S1 verlangt: **eine** Kandidatenquelle, **eine** Rangfolge, Fallback über die Router-Kette,
alle drei Hardcoding-Kopien entfernt. Dieser Ordner belegt das auf drei Ebenen:

| Ebene | Datei | Was sie zeigt |
| --- | --- | --- |
| Echte HTTP-API | `api/00-ready.json` | 10 Prüfungen, Zeitstempel, Node-Version, Basis-Commit |
| Echte HTTP-API | `api/01-health.json` | Daemon erreichbar (`GET /api/health`) |
| Echte HTTP-API | `api/02-config.json` | `GET /api/config` enthält **kein** `fallbackProviders` und **kein** `routeAllProviders`; frischer Pool ist leer |
| Echte HTTP-API | `api/03-pool-nvidia.json`, `api/04-pool-agnes.json` | `POST /api/config/models` legt beide Modelle mit `pool:true` in den Pool |
| Echte HTTP-API | `api/05-job-created.json` | `POST /api/jobs` mit gepinntem NVIDIA-Modell → `202` |
| Echte HTTP-API | `api/06-job-final.json` | Job endet `complete`, Exit `0`, Provider `agnes`, Modell `agnes-2.5-flash` |
| Echte HTTP-API | `api/08-job-events.json` | `routing.model` (Sieger NVIDIA, Score `0.798218`), `routing.fallback` `nvidia → agnes`, Grund `server_error`, zwei `routing.pick` |
| Echte HTTP-API | `api/09-stub-requests.json` | Aufrufreihenfolge am Stub: `500 /nvidia/v1/chat/completions` → `200 /agnes/v1/chat/completions` |
| Unit-Beweis | `fallback-6-passes.log` | Gewicht 10 verliert gegen gelernte Qualität; Fallback = **zweitgerankter** Kandidat, nicht höchstes Rohgewicht (`fallback.raw_weight_loses`) |
| Integration | `e2e-80-passes.log` | `80 PASS / 0 FAIL`, Exit 0 — inklusive Pin-, Spread- und Key-Pfaden über die API |
| Multi-Provider | `routing-live-13-passes.log` | `13 PASS / 0 FAIL`: Spread über drei Provider ohne Fallback-Liste |
| Reproduktion | `api-run.log` | vollständige Ausgabe des API-Belegs |

## Reproduktion

```bash
npm run evidence:s1        # schreibt docs/evidence/S1/api/*.json neu (lokaler Stub + Daemon)
npm run test:fallback      # 6 Prüfungen, Exit 0
node factory/test/e2e.mjs  # 80 Prüfungen, Exit 0
node factory/test/routing-live.mjs
```

`docs/evidence/S1/checksums.sha256` bindet jede Datei an ihren Inhalt. Ändert jemand einen
Beleg, passt die Prüfsumme nicht mehr.

## Was der API-Beleg konkret macht

1. Daemon mit `FACTORY_PROVIDER=nvidia`, `FACTORY_BASE_URL=<stub>/nvidia/v1`,
   `AGNES_BASE_URL=<stub>/agnes/v1`, zwei Fixture-Keys; alle fremden Provider-Keys
   explizit leer (ein Provider ohne Key ist kein Kandidat).
2. Zwei Pool-Modelle über die API auswählen: NVIDIA `…lightning-30b-a3b` und
   Agnes `agnes-2.5-flash`, beide Gewicht 1.
3. Job mit `model: nvidia/…` pinnt NVIDIA. Der Stub antwortet auf `/nvidia/` mit `500`.
4. Ausgeführt wird der nächste Kandidat der Router-Kette: Agnes. Der Job endet `complete`
   auf `agnes-2.5-flash`, der Trace nennt den Wechsel mit Grund `server_error`.

Damit ist die Kernbehauptung von S1 am laufenden Produkt belegt: der Ausführungspfad
sortiert nicht selbst, er arbeitet die Router-Reihenfolge ab. Es gibt keine zweite
Providerliste, die den nächsten Kandidaten bestimmt.

## Grenzen — ehrlich

- **Lokaler Stub, keine echten Provider.** Die Belege zeigen Routing- und API-Verhalten,
  nicht Modellqualität oder echte Latenz.
- **Fixture-Keys.** Die verwendeten Keys sind Testwerte; es sind keine echten Secrets in
  diesem Ordner (geprüft per `grep` auf Key-Muster, Authorization-Header werden nicht
  protokolliert).
- **Kein voller `npm test`.** Release-Teile brauchen `gh` und Chromium; die Docker-Fälle
  brauchen Docker. `session-api` und `delegation-loop` scheitern am **unveränderten**
  `HEAD` identisch (`kein routbares Pool-Modell`, leerer Fixture-Pool) — vor S1 geprüft
  durch Zurückspielen der Datei aus `HEAD`; sie sind kein Regress dieses Schnitts.
- **Gewichtssemantik unverändert.** S1 ändert nur, wer die Rangfolge konsumiert;
  `preferenceBonus()`, `rankCandidates()` und `SCOPE_WEIGHTS` sind nicht angefasst.
