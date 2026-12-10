# Modustrennung Entwicklung/Produktion — Audit 10.12.2026

Basis: `main` = `cb495df2295cdc7a5f8c659fd421ab16a2e4dc28` (0.0.13), per
`git fetch https://github.com/vannon091118/agent-factory.git cb495df…`
geholt und mit `git log -1 --format=%H` belegt. Revier dieser Änderung:
Konfiguration, Serverstart, Datenbankpfad, Container, Werkzeuge, Secrets.
Nicht angefasst: `package.json`, `.gitignore`, `factory/web/**`,
`factory/ui/**`, `docs/**` außer diesem Audit.

## 0. User Aufgabe

Der Unterschied zwischen Entwicklung und Produktion muss **im Code** sichtbar
sein, nicht in der Doku behauptet. Bestandsaufnahme mit `Datei:Zeile`, dann
trennen: Datenbankpfad und Datenbestand, Logausgabe, Fehlerdetails nach außen,
CORS und Bindung, Ports, Seed-/Bootstrap-Verhalten, Testzugänge,
Entwicklerwerkzeuge. Produktion darf nichts anlegen, was nur Entwicklung
braucht, und keine internen Fehler nach außen geben. Kein Entwicklungs-Default
darf in Produktion greifen; fehlt ein Wert, scheitert der Start mit klarer
Meldung. Kein neuer Konfigurationsweg ohne Test, der **beide Modi startet**.

## 1. Ergebnis des letzten Audits (und was davon offen blieb)

| Audit | Gesamt | Offene Aufträge, die diesen Scope betreffen |
|---|---|---|
| `docs/audits/status/offene-arbeit-2026-12-08.md` | 7.65 | B5 `safeEnv`-Whitelist: **erledigt** (`factory/test/safe-env.mjs` existiert, 12 Prüfungen). Kein Auftrag zu Entwicklungs-/Produktionstrennung — das Thema war dort nicht gestellt. |
| `docs/audits/pr/60-review.md` | 3.00 | Kein Bezug zu Modustrennung; die dortige Lehre („eine Zahl, eine Quelle“) ist hier auf Konfiguration und Testzahlen angewandt. |
| `docs/audits/routing/up-down.md` | 8.54 | `FACTORY_RPM_WINDOW_MS` galt überall als Testhaken; jetzt modusgebunden (Kategorie 7). |

Vorher gab es **keinen** Modus im Code. Genau das ist die Ausgangslage, nicht
ein Regressionsbefund.

## 2. Bestandsaufnahme (vor der Änderung, Belege)

| Frage | Befund | Beleg |
|---|---|---|
| Wo entscheidet der Code den Modus? | Nirgends. Es gab nur „Loopback oder nicht“ und „Test oder nicht“. | `factory/server/shared.mjs:26` (`EXPOSED_BIND`), `factory/lib/router.mjs:28` (`FACTORY_TEST_MODE`/`NODE_ENV==='test'`) |
| Gibt es überhaupt einen Modus? | Nein. Derselbe Start, dieselben Defaults. | — |
| Was liest `NODE_ENV=production` aus dem Image? | Genau eine Zeile: den Testhaken im Router. Sonst nichts. | `factory/Dockerfile:4` gegen `factory/lib/router.mjs:28` |
| Wo liegt die DB? | Immer `factory/data/factory.db`, in beiden Rollen. | `factory/lib/db/connection.mjs:21-26` (alt) |
| Was geht bei 500 nach außen? | `error.message` unverändert, inklusive SQLite- und Pfadtexten. | `factory/server.mjs:134` (alt) |
| CORS? | Kein einziger `Access-Control-*`-Header im Baum. Nur der Same-Origin-Guard, der ohne `Origin`-Header aussteigt. | `grep -rn "Access-Control" factory/` → 0 Treffer |
| Testausnahme für offene Bindung? | Galt in jedem Modus, mit einer Warnung. | `factory/server/shared.mjs:32` (alt) |
| Legt der Start etwas an? | Ja, in jedem Modus: `mkdirSync` des Datenordners, DDL, Migration, Capability-Snapshot, Archiv-Sweep. | `factory/lib/db/connection.mjs:28`, `factory/lib/db.mjs:9-10`, `factory/server.mjs:118-128` |
| Bootstrap? | Keine Modusprüfung; ein Lauf legt Katalog, Cast, Gilde und Team an. | `factory/tools/bootstrap.mjs:96-…` (alt) |
| Datenbestand außerhalb der DB? | `identities.mjs` löste `FACTORY_DATA_DIR` gegen das **Arbeitsverzeichnis** auf, `guild.mjs` gegen `ROOT`. Zwei Regeln für denselben Ordner. | `factory/lib/identities.mjs:43` (alt) gegen `factory/lib/guild.mjs:38-40` |

## 3. Was getrennt wurde

| Bereich | Entwicklung | Produktion | Beleg |
|---|---|---|---|
| Modusquelle | `development` (Default) | `FACTORY_MODE=production` oder `NODE_ENV=production`; unbekannter Wert = Startfehler | `factory/shared/runtime-mode.mjs:14-31` |
| Datenbank | `factory/data/factory.db` | **Pflicht** `FACTORY_DATA_DIR` (oder `FACTORY_DB`); fehlt beides, Start verweigert | `factory/shared/runtime-mode.mjs:40-58`, `factory/lib/db/connection.mjs:26-29` |
| Datenbestand (Overlay, PID, CSV) | neben der DB | neben der DB, nie im Programmbaum | `factory/lib/identities.mjs:45-48`, `factory/lib/db.mjs:9` |
| Fehlerdetails | 5xx mit echtem Text | 5xx = `Interner Fehler` + `internal_error`; echter Grund nur im Log | `factory/shared/runtime-mode.mjs:64-74`, `factory/server.mjs:130-138` |
| 4xx | unverändert lesbar | unverändert lesbar (Vertrag bleibt Vertrag) | `factory/server.mjs:129` |
| CORS | Preflight + `Access-Control-Allow-*` für Loopback-Origins (Vite) | **keine** CORS-Header, Preflight läuft in die 404 | `factory/shared/runtime-mode.mjs:84-105`, `factory/server.mjs:126-128` |
| Bindung/Token | offener Bind per `FACTORY_ALLOW_INSECURE_BIND=1` erlaubt, laut | Flag wirkungslos; ohne Token verweigert der Start | `factory/server/shared.mjs:32-36`, `factory/server.mjs:143-153` |
| Testhaken (`FACTORY_TEST_MODE`, RPM-Fenster) | aktiv | stumm | `factory/shared/runtime-mode.mjs:109-113`, `factory/lib/router.mjs:28-30` |
| Bootstrap-Seed | erlaubt | verweigert ohne `FACTORY_BOOTSTRAP_ALLOW_PRODUCTION=1` | `factory/tools/bootstrap.mjs:96-103` |
| Log | Startzeile `[development]` | Startzeile `[production]`, 5xx-Grund auf stderr | `factory/server.mjs:159-161`, `:136` |
| Container | — | `FACTORY_MODE=production` im Image und in Compose | `factory/Dockerfile:4-9`, `factory/docker-compose.yml:16-19` |

## 4. Risiken, die dabei aufgefallen sind

1. **Ein Start ohne Docker-Beleg ist keine Zusage.** In dieser Umgebung gibt es
   keinen Container-Runtime (`command -v docker dockerd podman` → nichts).
   Kategorie 9 bleibt deshalb UNVERIFIED, nicht grün.
2. **`FACTORY_PORT` fällt auf das generische `PORT` zurück** (`factory/server/shared.mjs:9`).
   Eine fremde Plattform-Variable kann damit den Port verschieben — in beiden
   Modi. Nicht geändert, weil das ein eigener Vertrag ist (siehe Auftrag A4).
3. **`/api/config` auf Loopback ohne Token** nennt Key-Namen und Quellen. Auf
   Loopback ist das gewollt (die UI liest dort), in Produktion hinter dem Token.
   Ein Produktionsstart auf `127.0.0.1` ohne Token ist erlaubt — das ist eine
   bewusste Entscheidung, kein Versehen. Bewertung: akzeptiert, dokumentiert.
4. **Selbstreparatur startet Sandbox-Kinder mit `NODE_ENV=test`**
   (`factory/lib/self-repair/test-exec.mjs:46`), auch im Produktionsmodus. Der
   Haken ist dort folgenlos für das RPM-Fenster, aber die Zeile ist ein
   Restweg (Auftrag A5).
5. **Migrationen laufen in beiden Modi** (`factory/lib/db.mjs:9-10`). Das ist
   Absicht: eine Produktions-DB ohne Schema ist keine DB. Was Produktion nicht
   mehr tut: einen Ordner erfinden, in dem sie schreiben darf.

## 5. Nachweis (eigene Läufe, Exit-Codes)

| Gate | Ergebnis |
|---|---|
| `node factory/test/runtime-mode.mjs` | **Exit 0**, 28/28 PASS (vier echte Daemons: zwei Verweigerungen, Entwicklung, Produktion; dazu zwei Ableitungs-Prozesse) |
| `npm run test:docs` | **Exit 0** (Doku-Anker, Größen, Kanon, Banner, Screenshots) |
| `npm test` | **Exit 0**, `native_expected=576 PASS=576 FAIL=0 not_run=0`, Gate+separiert in 32,3 s |
| Registry | `REGISTRY_MIN = { gate: 21, deep: 84, nativeSum: 2154 }` — 2126 + 28, gemessen |
| Zeilenanker | `factory/server.mjs` exakt 176 Zeilen, `requireToken` auf `:62`; `factory/lib/db/connection.mjs` exakt 44 Zeilen |
| Container | **UNVERIFIED** — kein Docker in dieser Umgebung |

## 6. Audit in 10 Kategorien

Kriterien sind für diesen Scope festgelegt; jede Zahl ist gegen den Baum
geprüft, nicht geschätzt.

| # | Kategorie | Kriterium | Note |
|---|---|---|---|
| 1 | **Modus als Code** | Eine Quelle entscheidet, alle Verbraucher lesen sie; kein zweiter Pfad. | 9.00 |
| 2 | **Datenort/Datenbestand** | Pfad folgt dem Modus, gegen `ROOT` aufgelöst, kein Default im Programmbaum. | 8.50 |
| 3 | **Fehlerausgabe** | 4xx bleibt Vertrag; 5xx verliert in Produktion den internen Text. | 9.00 |
| 4 | **Bindung und Auth** | Fail-closed; Testausnahme modusgebunden; Meldung nennt die Variable. | 8.50 |
| 5 | **CORS/Origin** | Entwicklung braucht es, Produktion nicht; keine Wildcard-Spiegelung. | 8.00 |
| 6 | **Secrets/Env** | Kein Entwicklungs-Default greift in Produktion; fehlender Wert = Startfehler. | 7.50 |
| 7 | **Testzugänge/Dev-Werkzeuge** | In Produktion stumm, nicht „nur mit Warnung aktiv“. | 9.00 |
| 8 | **Seed/Bootstrap/Start** | Produktion legt nichts an, was nur Entwicklung braucht. | 8.50 |
| 9 | **Container/Compose** | Image startet im Produktionsmodus, belegt mit echtem Lauf. | 4.00 |
| 10 | **Nachweis/Regression** | Test startet beide Modi und hält DB-Pfad, Fehlerausgabe, Bindung fest; Registry und Anker nachgezogen. | 9.00 |

**Gesamt: 8.10 / 10.00** (arithmetisches Mittel, keine Gewichtung — die
Kategorien sind für diesen Scope gleichrangig).

Abzüge im Einzelnen: Kategorie 2, weil ein reines `FACTORY_DB` in Produktion
erst nach dieser Änderung ein sinnvolles Datenverzeichnis ableitet und der Fall
nicht als eigener Test existiert (Auftrag A3). Kategorie 4, weil ein
Produktionsstart auf Loopback ohne Token weiterhin offen ist — bewusst, aber
nicht durch einen Test gegen die Zukunft gesichert. Kategorie 5, weil die
Entwicklungs-Allowlist „jeder Loopback-Port“ ist und ein zweiter Dienst auf
demselben Rechner mitlesen könnte (Auftrag A6). Kategorie 6, weil
`FACTORY_PORT` das generische `PORT` erbt. Kategorie 9, weil ohne
Container-Runtime kein Beleg existiert.

## 7. Umsetzungsaufträge zur Abnahme

Jeder Auftrag ist abgeschlossen, wenn der genannte Beweis im Log steht. Kein
Auftrag gilt als erledigt, weil eine Doku es behauptet.

**A1 (P1, blockiert Kategorie 9) — Containerlauf im Produktionsmodus.**
`docker compose -f factory/docker-compose.yml build daemon` und
`FACTORY_TOKEN=… docker compose -f factory/docker-compose.yml up -d daemon`.
Abnahme: `docker inspect` zeigt `FACTORY_MODE=production`; im Container
existiert **kein** `/app/factory/data`; `curl -s localhost:7717/api/health`
nennt `db=/data/factory.db`; ein absichtlich gebrochener Pfad liefert
`{"error":"Interner Fehler","code":"internal_error"}` und den echten Grund nur
in `docker logs`. Ergebnis in diesem Audit als UNVERIFIED vermerkt — es fehlt
der Runtime, nicht die Arbeit.

**A2 (P1) — Containerfall in die Testkette.**
`factory/test/pipeline-docker.mjs` bekommt einen Fall, der den Daemon im
Produktionsmodus startet und die drei Modusunterschiede prüft (DB-Pfad,
Fehlerform, kein CORS). Ein Modus, der nur nativ geprüft wird, ist im
Auslieferungszustand ungeprüft.

**A3 (P2) — `FACTORY_DB` allein in Produktion testen.**
Ein Fall in `factory/test/runtime-mode.mjs`: nur `FACTORY_DB` gesetzt, Modus
Produktion → `DATA_DIR` ist `dirname(DB_FILE)`, nicht `factory/data`. Heute
abgeleitet und belegt, aber nicht durch eine eigene Prüfung festgehalten.

**A4 (P2) — Portherkunft trennen.**
`factory/server/shared.mjs:9` erbt `PORT` von der Plattform. Entscheidung
treffen und begründen: entweder `PORT` nur in Entwicklung lesen, oder die
Übernahme in Produktion laut protokollieren. Danach ein Test, der beide Modi
gegen eine gesetzte `PORT`-Variable stellt.

**A5 (P2) — Sandbox-Modus erben.**
`factory/lib/self-repair/test-exec.mjs:46` setzt `NODE_ENV: 'test'` fest. In
Produktion muss der Selbstreparatur-Lauf den Modus des Elternprozesses
übernehmen; `FACTORY_MODE` gehört in die Env-Whitelist des Kindes. Abnahme: ein
Lauf, dessen Kind `FACTORY_MODE=production` meldet.

**A6 (P3) — Entwicklungs-Allowlist einengen.**
`allowedOrigin` akzeptiert heute jeden Loopback-Port. Vorschlag: nur die in
`FACTORY_DEV_ORIGINS` genannten Origins, mit `http://localhost:5173` als
dokumentiertem Default. Abnahme: Preflight von `localhost:9999` wird in
Entwicklung abgelehnt, der Vite-Port nicht.

**A7 (P3) — Landkarte nachziehen (Doku-Agent).**
`factory/shared/runtime-mode.mjs` fehlt in `docs/ARCHITEKTUR.md`. Die
Modulzahl dort zählt nur `factory/lib/**` (142), deshalb ist der Anker grün —
aber der Modusbaustein ist die erste Datei, die man beim Lesen sucht. Aufnahme
in die Datei-Tabelle mit einer Zeile Zweck; keine Zeilenzahl pinnen
(`docs.size_prose` prüft sie sonst gegen jeden Edit).

**A8 (P3) — Loopback-Entscheidung festschreiben.**
Ein Satz in `docs/SYSTEMBESCHREIBUNG.md`: ein Produktionsstart auf `127.0.0.1`
darf ohne Token laufen, weil dort nur die eigene Maschine zugreift. Ohne diesen
Satz liest sich die Lücke wie ein Versehen.

## 8. Selbstkritik

- Die Modustrennung ist am Server belegt, nicht am Image. Wer sie für
  ausgeliefert hält, bevor A1 grün ist, glaubt einer Zahl ohne Messung.
- `testHooksEnabled` deckt `FACTORY_TEST_MODE` und das RPM-Fenster ab. Andere
  Testvariablen (`FACTORY_TEST_FAULT`, `FACTORY_TEST_CASE`) werden weiterhin
  dort gelesen, wo sie gebraucht werden; sie sind heute nicht produktionskritisch,
  aber sie sind auch nicht zentral abgeschaltet.
- Dieses Audit ändert keine Doku außer sich selbst. Die Aufträge A7 und A8
  liegen deshalb ausdrücklich bei anderen Agenten.
