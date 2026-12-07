# Agent Factory — aktueller Stand

Stand: 2026-12-07. Dieses Dokument ist die aktuelle Wahrheit, kein Archiv. `[x]` gilt
nur für Punkte, die im unten beschriebenen **einen** Standardlauf oder in einem
explizit genannten gezielten Lauf belegt wurden. Alles andere ist ausdrücklich
`[historisch]` und kein frischer Beweis. Die folgenden Abschnitte sind
chronologische Auftragsprotokolle; ein `[x]` dort belegt den Lauf seines
damaligen Auftrags, nicht den heutigen Stand. Maßgeblich ist ausschließlich
„Ein Standardlauf, ein Ergebnis“ am Ende.

## Dieser Auftrag: 60-Sekunden-Gate, Tiefenabnahme getrennt

`npm test` brauchte auf diesem Rechner **16:16 min** (gemessen, 773 PASS, 8 FAIL,
41 not_run). Ein Gate, das so lange läuft, wird umgangen oder ignoriert. Also ist die
Testzeit jetzt getrennt: das Gate bleibt unter 60 s, alles Langsame ist ein ausdrücklich
manueller Lauf. Gewichts-Benchmark und Containerabnahme waren schon manuell; sie sind
jetzt die einzigen Läufe, die länger als 60 s dauern dürfen.

- [x] **Ein Deckel, erzwungen:** `SUITE_LIMIT_MS` und `GATE_BUDGET_MS` stehen auf 60 s in
  `verify.mjs`. Jeder Gate-Teil hat 60 s, das ganze Gate ebenfalls; ein gerissenes
  Budget ist ein namentlicher FAIL (`GATE testzeit: …`), kein stilles Kürzen. Die
  früheren 120–600-s-Timeouts pro Aufruf sind weg — `run()` kann keinen größeren
  Timeout mehr bekommen, die Containerabnahme läuft über `runManual`.
- [x] **Trennung statt Rollenspiel:** `verify.mjs` führt eine Tabelle mit `gate: true`
  (Domain, Gewichte, Patch-Engine, Graph, Contract-Gate, verwaiste Mission-Stufe,
  Kontext-Routing, `run-all`-Selbsttest = **181 Prüfungen**) und die Tiefenabnahme
  `npm run test:deep` (`verify.mjs --deep`): `e2e`, neun Rotationsfälle, Modell-Pool
  inkl. Drawer, Release/Auth/Session/Delegation, `hooks`, Missions-/Idle-Suiten und
  `rotation-state`.
- [x] **Gemessen, nicht behauptet:** `npm test` **181/181, Exit 0, 16,0 s** vorher
  **16:16 min** mit 773 PASS/8 FAIL/41 not_run. `release` (43,8 s) und
  `rotation-state` (>60 s) wurden beim ersten Gate-Versuch gekappt und sind deshalb
  Tiefenabnahme; `hooks` (16–19 s) und die Missions-/Idle-Suiten (9–20 s) ebenfalls.
- [x] **Parallel verworfen:** vier gleichzeitige Gate-Teile waren schneller, aber die
  SQLite-Cleanups kippten mit `EBUSY` (OneDrive/Windows sperrt frisch angelegte
  Dateien): `ledger`, `missionOrphan` und `context` fielen mit 0 PASS aus. Ein flakiges
  Gate ist schlimmer als ein langsames — also seriell und kleiner geschnitten.
- [x] **Doku:** `factory/README.md` (Gate, Tiefenabnahme, 60-s-Regel, `SUMMARY time=…`)
  und `package.json` (`test:deep`).
- **Grenzen (ehrlich):** `npm test` deckt jetzt 181 der rund 820 nativen Prüfungen ab;
  der Rest läuft nur über `npm run test:deep`. Die Tiefenabnahme wurde nach diesem
  Schnitt gestartet, ihr Ergebnis steht im PR. Die vorbestehenden roten WIP-Suiten
  (`auth` 0/17, `quota` 0/15, `budgets` 0/11, `sessionApi` 0/32 im letzten Volllauf)
  sind nicht angefasst und nicht als grün behauptet.

## Dieser Auftrag: Free-LLM-Templates, anpassbare Budgets, Kontext-Routing

Quelle ist der Free-LLM-Feed (`github.com/nejib1/Free-LLM`, Stand 2026-12-06).
Ziel war nicht, 41 neue Namen in eine JSON zu kippen, sondern belastbare Templates,
ein ehrliches `null` statt erfundener Limits und Budgets, die der Nutzer ohne
Template-Edit und ohne Neustart aendern kann.

- [x] **41 fehlende Free-Provider** aus `data/providers.json` abgeleitet; Registry
  jetzt **55** Templates (14 kuratiert + 41 Import). Filter: `permanent|renewable`,
  `truly_free`, OpenAI-kompatibel, `http(s)` ohne Platzhalter, mindestens ein
  Chat-Modell. Vorhandene Slugs werden nicht ueberschrieben; Cloudflare
  (`{account_id}`), Bytez (0 Chat-Modelle), Trial-Credits und nicht-kompatible
  lokale Server bleiben draussen. Liste und Parserregeln stehen in
  `factory/providers/README.md`.
- [x] **Limits nur mit Beleg:** RPM aus RPM/Per-Minute (Bereiche: Untergrenze),
  per Second mal 60 oder 60s-Fenster; Tagesanfragen nur aus Requests/Calls pro Tag;
  Tokens/Tag, TPM und Parallelitaet nur aus expliziten Angaben. `Not published`,
  Monatskontingente (`cohere`: 1.000/Monat), gewichtete Units (`bazaarlink`: 60/Tag)
  und variable Bereiche bleiben `null`. Jedes Profil traegt Quelle, `trust: unknown`
  und Ablauf; `allowAnyModel: true` laesst den `/models`-Fetch ergaenzen.
- [x] **NIM-Deckel entfernt:** `requestsPerDay`/`tokensPerDay` sind `null`, 40 RPM
  bleiben. Die 10.000/Tag waren eine zu strenge Annahme und blockierten grosse
  Auftraege; ein eigener Deckel ist jetzt ein Override, kein Template-Zwang.
- [x] **Budgets zur Laufzeit:** `factory/lib/provider-budgets.mjs` speichert Overrides
  in `meta` (`provider_budgets`), Scope `provider` plus `*` oder Modell. Felder:
  `rpmLimit`, `requestsPerHour`, `requestsPerDay`, `tokensPerDay`, `inflightLimit`.
  `null` = ausdruecklich unbegrenzt, fehlend = Template, `0` = 400. Anwendung in
  `providers.capabilityFor()` nach der Capability-Aufloesung, damit der Cache sauber
  bleibt. API `GET/POST /api/config/budgets`, Same-Origin und Tokenpflicht beim Lesen;
  `reset:true` loescht den Scope. UI-Abschnitt **Free-Tier-Budgets** mit Placeholdern,
  Speichern, Loeschen und „unbegrenzt“.
- [x] **Kontext-Routing:** `model-router` rechnet `contextNeedTokens` aus Input-Bytes
  und `bytesPerToken`, filtert **alle nicht gepinnten** Modelle mit zu kleinem
  Eingabefenster — auch die des aktiven Providers; nur ein expliziter Job-Pin darf
  passieren. Ein blockierter aktiver Kandidat bleibt nur als letzter Ausweg sichtbar,
  damit `pickKey()` den echten Exit-3-Grund liefert. `routing-policy` gibt
  `contextFitBonus` fuers kleinste ausreichende Fenster und `budgetPenalty`
  proportional zum Anteil am Tages-Tokenbudget. Ein 8K-Task gewinnt gegen den
  131K-Brocken, ein 10K-Tagesbudget verliert gegen ein Modell ohne Deckel.
  `modelQuota.tokenRemaining` macht den Rest sichtbar.
- [x] **Audit-Nachlauf (echte Fehler, nicht Doku-Kosmetik):** `pickKey()` und
  `rpmLimitFor()` lesen jetzt die Capability der **gewaehlten Route** statt des
  Provider-Defaults; ein `requestsPerHour`-Override auf einem Nicht-Default-Modell
  blockt genau dieses Modell, der Default bleibt frei (`budget.per_model_block`).
  Der Kontextfilter galt vorher fuer alle Modelle des aktiven Providers nicht —
  jetzt nur noch fuer einen expliziten Pin. Die Budget-UI kopiert keinen
  `*`-Override mehr in den Modell-Scope, zeigt die Capability des gewaehlten Modells
  und hat getrennte Loeschknoepfe fuer Modell und Provider. `plugsky` auf 100/Tag,
  `kado` auf 200/Tag (Untergrenze statt Obergrenze des Feeds) korrigiert.
  Kontext-Integrationstest `context-route.mjs` (3/3) und Nicht-Default-Budgettest
  ergaenzt; `test:budgets` **14/14, Exit 0**; `test:context` **3/3, Exit 0**.
- [x] **Tests (gezielt):** `test:budgets` **11/11, Exit 0** (Default leer, Speichern,
  effektive Capability, Blockade vor dem Call, Reset, `null` unbegrenzt, 400 fuer
  unbekannten Provider/0, 403 fremder Origin, kein Schreiben bei Fehler);
  `routing-policy` **10/10, Exit 0** inkl. `context_fit` und `budget_weight`;
  `test:quota` **15/15, Exit 0**; `test:models` und `test:key-audit` Exit 0;
  `node --check factory/ui/config.js` und Registry-JSON geparst.
- [ ] **Offen (WIP):** voller `npm test` nach den Audit-Fixes (erwartet 828 native
  Checks inkl. e2e mit 55 Templates), Docs-Test, danach Audit 2/3. Erst der
  Standardlauf entscheidet, ob der Schnitt fertig ist.

## Dieser Auftrag: Z.ai als Provider, optionaler Key-Audit

Z.ai hängt als eigenes Template an `https://api.z.ai/api/paas/v4` (OpenAI-kompatibel,
Bearer). Der Einzel-Test bleibt, wie er war; neu ist ein **freiwilliger** Audit, der
jeden gespeicherten Key einzeln prüft und mit Zeitstempel plus Fingerprint in SQLite
ablegt, damit derselbe Key auch nach Monaten eindeutig validierbar bleibt.

- [x] **Provider `zai`:** `glm-4.6` (200K) als Default, `glm-4.7-flash` (200K) und
  `glm-4.5-flash` (128K) als Free-Modelle, Key-Slots `ZAI_API_KEY`, `Z_AI_API_KEY`,
  `ZHIPU_API_KEY` in einem Pool, Capability-Profil mit Ablauf 2027-01-06. Die 30 RPM
  stehen ausdrücklich als Routing-Politik im Profil, nicht als Provider-Kontingent;
  ein `/models`-Endpunkt ist nicht dokumentiert, deshalb entscheidet der Chat-Call.
  Damit ist `zai` ein normaler Kandidat im Router, kein Sonderpfad.
- [x] **Ein Key, eine Zeile:** `factory/lib/key-audit.mjs` geht den echten Router-Pool
  (`providerKeys()`) durch und ruft `testKey()` je Key auf. Der Variablenname wird aus
  den Env-Slots zugeordnet; ein Key aus `AGENT_KEYS_FILE` fällt auf den ersten Slot
  zurück, weil der Fingerprint die Identität trägt, nicht der Name.
- [x] **Langzeit-Identität statt Vermutung:** jede Zeile in `key_checks` hat
  `checked_at`, `audit_id`, Provider, Variablenname, Index, `fingerprint`
  (SHA-256, 16 Hex), `key_length`, Urteil, Modell, Host, Chat-/Models-Status, Latenz
  und maskierten Detailtext. `keyValidity()` gruppiert nach Fingerprint: derselbe Key
  unter anderem Variablennamen bleibt derselbe Eintrag, ein neuer Key in derselben
  Variable erbt keine alte Historie. `current`, `validCount`, `invalidCount`,
  `lastValidAt`, `lastInvalidAt`, `firstCheckedAt`, `lastCheckedAt` stehen daneben —
  ein alter Erfolg überdeckt keinen frischen 401.
- [x] **200 auf `/models` ist kein Beweis:** das Urteil hängt am authentifizierten
  Chat-Call (401/403 = `invalid`, 429 = `valid`, alle Checks ohne Antwort =
  `unreachable`). Der Testfall `audit.models_do_not_prove` hält genau das fest:
  models 200, chat 401, Urteil `invalid`.
- [x] **Optional heißt optional:** Start, Jobs, Status und `/api/config` lösen keinen
  Lauf aus. Auslöser sind nur `POST /api/config/keys/test`, der Knopf „alle Keys
  prüfen“ oder `npm run keys:audit`. Beweis: `audit.optional` liest `/api/config` und
  zählt danach dieselben sechs Zeilen. Ein Lauf über alle Provider kostet einen
  Chat-Call je Key; `--provider zai` begrenzt ihn.
- [x] **API:** `POST /api/config/keys/test` (`{provider?, model?}`, Same-Origin-Pflicht)
  und `GET /api/config/keys/checks` (`?provider=&name=&limit=`) mit Historie plus
  Aggregat. Die Lese-Route steht wie `/api/config` unter der Token-Pflicht einer
  exponierten Bindung. Unbekannter Provider → 400, fremder Origin → 403.
- [x] **UI:** eigener Abschnitt „Key-Prüfung“ im Konfigurations-Drawer: Knopf für den
  Audit, Knopf für die gespeicherte Historie, Zeile je Fingerprint mit Urteil und
  letztem Zeitstempel. Keine Anfrage beim Öffnen des Drawers — der Lauf bleibt eine
  bewusste Handlung.
- [x] **CLI:** `npm run keys:audit -- --provider zai [--model glm-4.6] [--json] [--history]`.
  Exit 1, wenn mindestens ein Key `invalid` ist; `--history` zeigt nur die gespeicherte
  Gültigkeit.
- [x] **Kein Secret nach außen:** der Wert wird nicht gespeichert, nicht geloggt, nicht
  zurückgegeben. Der Test prüft die Antwort-JSON und die SQLite-Datei samt WAL auf die
  drei Klartext-Keys; `audit.no_secret_response` und `db.no_secret` decken beides.
- [x] **Testannahme erweitert, keine Prüfung gelockert:** `e2e` `provider.templates`
  erwartet `zai` jetzt in der Registry (13 Templates statt 12, weiterhin 80 Prüfungen).
  Neue Suite `key-audit.mjs` (17 Prüfungen) fährt einen echten Daemon gegen einen
  Stub mit zwei gültigen und einem ungültigen Key; `verify.mjs` hat dafür eine eigene
  Erwartung (`keyAudit: 17`), keine globale Summe.
- [x] **Belege (dieser Rechner, 2026-12-07):** `npm run test:key-audit` **17/17, Exit 0**;
  `npm run test:models` **Exit 0**; `npm run test:models:ui` **Exit 0** (Drawer-Code
  inklusive neuem Abschnitt ohne Seitenfehler); `node factory/test/e2e.mjs`
  **80/80, Exit 0**; `node --check` für `key-audit.mjs`, `audit-keys.mjs`,
  `test/key-audit.mjs`, `ui/config.js`; Registry-JSON geparst.
- **Vorbestehend rot, mit Beweis:** `test:auth` **15 PASS / 2 FAIL**
  (`auth.bind_without_token_refused`, `auth.refusal_names_token`) und
  `test:capabilities` **3 FAIL** (`capability.expired_*`; der Test pinnt `now` auf
  2026-12-05, rechnet `past` aber aus der echten Uhr). Beide Zustände wurden nach
  `git checkout` der geänderten Dateien mit SHA-256-Restore identisch reproduziert —
  kein Regress dieses Schnitts, und nichts davon als „gefixt“ behauptet.
- [x] **Review-Nachlauf (gefunden, nicht weggeredet):** Der Test-Cleanup konnte auf
  den `verify`-Timeout warten, wenn der Daemon vor dem `finally` schon tot war — jetzt
  `error`-Handler, Exit-Guard und hartes Ende nach 5 s. `mask()` kannte nur `nvapi`/`sk`,
  obwohl der Audit den Detailtext jetzt speichert und ausliefert; ergänzt um `gsk_`,
  `csk-`, `xai-`, `tgp_v1_`, `zai-` und `AIza…`. `keyValidity()` zählte über ein
  1000-Zeilen-Fenster und nannte das Ergebnis `firstCheckedAt` — jetzt echtes SQL-Aggregat
  über die ganze Tabelle, letztes Urteil aus der letzten Zeile, Gruppierung nach
  Provider **und** Fingerprint (derselbe Key bei zwei Anbietern bleibt zwei Urteile).
  `limit` begrenzt nur noch die Einzelprüfungsliste; die Doku sagt das. Die CLI meldet
  eine gehaltene Schreibsperre als „später erneut“ mit Exit 2 statt als Stacktrace.
- **Grenzen:** Der volle `npm test` wurde nach diesem Schnitt nicht am Stück gefahren.
  Der Audit ist nur gegen den lokalen Stub getestet; ein echter Z.ai-Key war in diesem
  Lauf nicht vorhanden, also gibt es keinen Live-Beleg für `glm-4.6`. Die RPM-Zahl 30
  ist Politik, kein belegtes Kontingent. Geändert: `factory/providers/index.json`,
  `factory/lib/db/schema.mjs`, `factory/lib/provider-settings.mjs`, `factory/server.mjs`,
  `factory/ui/config.js`, `factory/test/verify.mjs`, `factory/test/e2e.mjs`,
  `factory/.env.example`, `factory/README.md`, `factory/providers/README.md`,
  `package.json`; neu: `factory/lib/key-audit.mjs`, `factory/audit-keys.mjs`,
  `factory/test/key-audit.mjs`.

## Dieser Auftrag: rote Tests, ENV-Provider, Inpherio, harte Free-Tier-Quoten

Status: **implementiert und einzeln geprüft**, voller `npm test` und Audits laufen noch
(siehe „Grenzen“). Keine Assertion wurde gelockert; vorbestehende Fehler sind als
solche belegt, nicht als grün umetikettiert.

- [x] **Rote Tests per Ursache, nicht per Deckel:**
  - `routing-exhausted` (8/8) und `rpm-window` (12/12) waren keine Assertion-Fehler:
    die Entwickler-`.env` lieferte mit `AGNES_API_KEY_2` einen zweiten Key in den Pool,
    wodurch kein Busy-/Wartepfad entstand. Beide Suiten pinnen den Slot jetzt auf `''`
    (plus `OPENROUTER_API_KEY=''`); ein echter Agnes-Call aus dem Test ist damit weg.
  - `release-lock` (10/10) und `release-approve` (13/13) scheiterten an `which` unter
    Windows/Git-Bash. Neuer portabler Resolver `factory/test/lib/git-bin.mjs`
    (`where` auf `win32`, sonst `which`), in beiden Suiten importiert.
  - `contract-gate` meldete 26/26 Checks grün, aber Exit 1 durch `EPERM` beim
    Temp-`rmSync`: die SQLite-Verbindung war beim Aufräumen noch offen. `closeDb()`
    läuft jetzt im `finally` vor dem Löschen; `rm`-Fehler werden geloggt, nicht geworfen.
    Beleg: `node factory/test/contract-gate.mjs` → **26/26, Exit 0**.
- [x] **Provider erweiterbar über die Umgebung:** `FACTORY_PROVIDERS_JSON` (Inline)
  und `FACTORY_PROVIDERS_FILE` (nur innerhalb der Projektwurzel) mergen über die `id`
  über die Templates; gleiche `id` überschreibt feldweise, neue IDs brauchen
  `http(s)`-`baseUrl` und `keyEnv` (oder `auth: none`). Ungültiges JSON, fehlende
  Datei und Einträge ohne gültige `id` werden gewarnt und ignoriert, nicht zum
  Startabbruch. `origin` steht in `/api/providers`.
- [x] **Inpherio als 14. Template:** `https://inpherio.co.uk/v1`, `INPHERIO_API_KEY`,
  7 Modelle mit Typ. Veröffentlicht: 100 Calls/Tag und **1 parallele Anfrage pro Konto**,
  Stundenlimits je Modell (qwen3.5 30, qwen3.6-colibri 4, granite3.3 15, Embeddings 50,
  Whisper 15). Prompt-Cap (~4.000 Tokens) und 100.000 Tokens/Tag sind **nicht
  veröffentlicht** und ausdrücklich als Besitzerangabe markiert; 4.000 Input-Tokens
  sind eine conservative Annahme, keine Provider-Zusage.
- [x] **Typ-Filter:** `embedding`/`stt` dokumentieren Limit und Fähigkeit, sind aber
  keine Chat-Ziele — `isRoutableModel()` verwirft sie auch mit `pool: 1`. Verhindert
  einen 400er, der wie ein Routerfehler aussieht.
- [x] **Quoten als Durchsetzung, nicht als Doku:** `freeTier.requestsPerHour` neu im
  Capability-Profil, feldweiser Merge (Stundenlimit am Modell, Tageslimit am Konto)
  statt Wholesale-Override. Tabelle `routing_usage` (Scope `provider:model` plus
  `provider:*`) wird bei jedem Versuch sofort geschrieben; `pickKey()` prüft vor dem
  Call Stundenfenster, Tages-Calls, Tages-Tokens und providerweite Parallelität
  (`inflightLimit` über alle Keys, nicht pro Key). Verstoß = Exit 3 mit Grund
  (`Stundenlimit`, `Tageslimit`, `Tages-Tokenlimit`, `Parallelitaetslimit`).
  `modelQuota()` fließt ins Ranking (`quotaPenalty`) und blockierte Nicht-Primär-
  Kandidaten fliegen raus; der Primärprovider bleibt als sichtbare Fehlerroute.
- [x] **Zahlen für alle Templates aktualisiert (Stand 2026-12-08):** NVIDIA 40 RPM /
  10.000 Requests/Tag (kein Tages-Tokenlimit veröffentlicht; die Nutzerangabe „kein
  Maximal-Limit“ widerspricht der veröffentlichten 10.000/Tag-Zahl — die konservative
  Zahl steht im Profil). OpenRouter 20 RPM / 50 Requests/Tag (<10 Credits). Groq
  30 RPM, 1.000 RPD, 8.000 TPM, 200.000 TPD. Mistral: kein Free-API-Zugang, 0 RPM im
  Free-Modus. Gemini: projektabhängig, keine feste Zahl → 20 RPM Politik. Cerebras:
  kein dauerhaftes Free-Tier (5 USD/30 Tage), qwen 300 RPM/150K TPM, gpt-oss-120b
  5 RPM/30K TPM. Together: kein Free-Tier, 15 USD Prepaid. Z.ai: Free-Flash-Modelle
  ohne veröffentlichte RPM/TPM, 30 RPM Politik. Quellen stehen je Provider in
  `capabilities.source`; unpublizierte Werte sind `null`, nicht „unbegrenzt“.
- [x] **Tests:** neue Suite `factory/test/routing-quota.mjs` (15 Prüfungen, echter
  Daemon + Stub) für ENV-Provider, Template-Override, Typfilter, Deep-Merge,
  Stunden-/Tages-/Token-/Parallelitätsblock **vor** dem Netzaufruf. Registriert in
  `package.json` (`test:quota`) und `verify.mjs` (`quota: 15`); `e2e` erwartet 14
  Templates inkl. `inpherio`.
- [x] **Doku:** `factory/README.md` (Provider-Tabelle, ENV-Provider, Quoten),
  `factory/providers/README.md` (Schema, `type`, `freeTier`-Merge, ENV-Quellen,
  Quoten), `factory/.env.example` (`INPHERIO_API_KEY`, ENV-Provider).
- **Belege dieses Laufs:** `routing-quota` **15/15, Exit 0**; `contract-gate`
  **26/26, Exit 0**; `model-pool`, `model-pool-ui`, `routing-policy`,
  `routing-matrix` (9 Szenarien, 0 Fehler), `weights`, `key-audit` je **Exit 0**;
  zuvor `exhausted` 8/8, `rpm-window` 12/12, `release-lock` 10/10,
  `release-approve` 13/13.
- **Grenzen (ehrlich):** Der volle `npm test` und die drei Audits laufen nach diesem
  Text; die Zahlen stehen im Abschnitt „Ein Standardlauf, ein Ergebnis“. Inpherio ist
  nur gegen den Stub getestet — kein echter Key in diesem Lauf, kein Live-Beleg für
  `qwen3.5:0.8b`. Prompt-Cap 4.000 Tokens und 100.000 Tokens/Tag bleiben Annahmen
  (Besitzerangabe), keine veröffentlichten Werte. Die Stundengrenzen gelten pro Modell,
  das Tageslimit pro Konto; ein Key-Wechsel umgeht das Konto-Limit nicht, weil der
  Zähler am Provider hängt. `requestsPerHour` fehlt bei Providern ohne veröffentlichte
  Stundenzahl bewusst (`null`).

## Dieser Auftrag: Typografie und Polish

Die Typografie war der letzte offene Punkt aus dem UI-Audit: Die Skala war verlangt,
aber es existierten nur `--fw-1..3`, daneben rund 60 hartkodierte Pixelgrößen. Jetzt
steht eine siebenstufige Skala mit Zeilenhöhen, Laufweiten und Tabellenziffern; jede
Schriftgröße im Blatt liest daraus. Die einzige Ausnahme ist die 16-px-Regel für
Eingabefelder unter 900 px, die den iOS-Zoom verhindert.

- [x] **Skala statt Zahlenzoo:** `--fs-micro/label/data/body/lead/title/display`,
  `--lh-tight/snug/body/loose`, `--track-data/label/brand`, `--num-tabular`; alle
  `font-size`- und `font`-Kurzformen darauf umgestellt. Keine HTML-Information unter
  10 px; `--fs-micro` bleibt SVG (dort skaliert der viewBox).
- [x] **Spielerische Signatur, drei Stellen:** die Serif-Kursive trägt „Leitstand“ und
  die Leerzustände; jeder Panel-Titel bekommt eine feine Limonenspur als Unterstrich;
  die Marke bleibt gesperrt. Kein Fremdfont, kein Gewicht über 600, keine neue Farbe.
- [x] **Signatur auf dem Telefon:** unter 900 px blendete `theme.css` `.sub` aus,
  auf 390 px fehlte damit die kursive Serif. Jetzt rückt „Leitstand“ als eigene
  Zeile unter die Marke (`flex-basis: 100%`, `--fs-data`, `--muted`), die Kopfleiste
  bleibt Grid-Zeile plus KPI-Streifen. Messung 390×844 im echten Chromium gegen den
  Daemon: `display:block`, `font-style:italic`, 11 px, Serif-Stack, Box 14,0–213,5 px
  bei 227,5 px Markenbreite, `scrollWidth` 390 = `innerWidth`, `overflow 0`,
  `clipped false`, Kontrast 8,05:1 auf `#20170f`. Bei 900/1440 steht sie
  unverändert in derselben Zeile wie `FACTORY` (12,5 px, Kopfhöhe 61 px); 899 px
  ist der letzte Telefon-Pixel (`max-width: 899px`), ab 900 px gilt der
  Desktop-Stand. Neue Suite `responsive-ui.mjs` (`npm run test:ui:responsive`,
  acht Prüfungen) hält beide Seiten fest: 390 und 899 px sichtbar ohne Überlauf,
  900 und 1440 px in einer Zeile und Kopfhöhe 61. Mutation mit injiziertem
  `display:none` macht vier Prüfungen rot (Exit 1).
- [x] **Cascade-Bug behoben:** `.sub` stand sowohl als Serif-Untertitel als auch in der
  Mikro-Label-Gruppe; die spätere Regel überschrieb „Leitstand“ auf 9,5 px Versalien.
  Die Label-Gruppe enthält `.sub` nicht mehr.
- [x] **Kontrast:** `--faint` von `#877d70` (3,92:1 auf `#2c2018`) auf `#928879`
  (4,54:1); `--dim` bleibt unverändert. `DESIGN.md` nennt den neuen Wert.
- [x] **Polish:** doppelte `.badge`-Regel zusammengeführt und auf `--fw-2` gehoben,
  tote Selektoren `.metric .v.num` und `.agent.focus .node-label` entfernt,
  `.chat-meta` trunkiert statt überzulaufen, `.pool-group-label` bekommt seinen Stil,
  zwei fast gleiche Blautöne auf `#9fd4ff` vereinheitlicht, Ruhestands-Zeilen sind per
  Tastatur erreichbar (`role`, `tabindex`, Enter/Space), Escape schließt auch die
  Freigabe, reduced-motion schaltet den fixierten Hintergrund und die
  Versteck-Verzögerung ab.
- [x] **Fokus-Haushalt der Freigabe:** Der Fokus wird nur bei bewusst geöffnetem
  Fenster gesetzt (Klick auf „Freigaben“ oder die Queue), nicht wenn
  `syncRelease` automatisch öffnet — sonst reißt das Overlay die laufende Eingabe
  im Composer ab. Escape schließt auch aus dem Commit-Feld, und beim Schließen
  kehrt der Fokus an den Auslöser zurück (`release.js`, `boot.js`). Neue
  Browserprüfungen `release.api.auto_open_keeps_focus`,
  `release.api.escape_closes_and_returns_focus` und
  `release.api.queue_open_returns_focus`; `releaseApi` steht damit auf 18.
- [x] **Belege:** Die UI-Suiten sind grün: `modelsUi=35/35`, `releaseApi=18/18`
  (inklusive der beiden neuen Fokusprüfungen), `graph=22/22`, `e2e=80/80`, `domain=14/14`,
    `auth=17/17`, `responsive=8/8`. Der volle `npm test` auf dem Branch-Commit
  `858f2eb` meldet **726 PASS / 10 FAIL-Zeilen / 39 not_run**
  (`native_expected=779`): `routing-exhausted` 4, `rpm-window` 6. Dazu enden vier
  Suiten ohne FAIL-Zeile mit Exit ≠ 0: `contract-gate` (EPERM beim Temp-Cleanup),
  `release-lock` und `release-approve` (`git init --bare` EPERM) sowie `mission`
  (Workspace nicht erreichbar); `verify.mjs` zählt jede als +1: 9 + 4 = 13.
  Die Läufe davor meldeten 725/9/39 (`88b623d`), 723/9/39 (`3456b69`) und
  722/10/39 (`ff57930`) —
  `rpm.waited_for_window` kippt zeitabhängig, deshalb 9 oder 10 Zeilen. Auch
  `rotation.429-fallback-persisted` war im Vorlauf rot und lief in beiden Läufen
  9/9 grün (`nvidia=unbewertet`, `agnes=agnes-2.5-flash`). An beiden Suiten wurde
  nichts geändert; beides ist Suite-Timing, weder als „gefixt“ noch als Regress
  dieses PRs behauptet. `exhausted` und `rpm` reproduzieren am unveränderten
  `ac305c7` identisch (4 + 6). Keine Prüfung gelockert, keine Assertion entfernt. `node --check` für `app.js`, `boot.js`,
  `history.js` und `release.js`; Screenshots 1440×900 und 390×844 ohne
  Konsolenfehler und ohne horizontalen Überlauf (Titel 17 px, Kennzahl 26 px,
  Statuswort 10 px, Unterstrich aktiv). Der kursive Leerzustand war im ersten
  Screenshot abgeschnitten und wurde auf 11 px/1,5 korrigiert.

## Dieser Auftrag: S4 — Job-Ledger als Score-Wahrheit

- [x] **Ableitung statt Fortschreibung:** `factory/lib/job-ledger.mjs` liest
  terminale `jobs` und aggregiert je (Scope, Provider, Modell).
  `recordJobOutcome(job.id)` schreibt den absoluten Stand, `rebuildModelScores()`
  baut alle Zeilen neu und entfernt Zeilen ohne Ledger-Basis. Ein Job = ein
  Ergebnis; ein 429 auf Route A ist kein Ergebnis für Modell A.
- [x] **`quality` nur aus Job-Ergebnissen:** geliefert = Job ohne Fehler und ohne
  Contract-Reject; `complete` 1.0, `complete_with_warnings` 0.8, nicht geliefert 0.
  Route-Versuche schreiben keinen Score mehr.
- [x] **`contractRejectRate` als Score-Dimension:** sechste Dimension
  `contractValidity` = 1 − Rate (Vektor-Dimensionen sind „höher ist besser“), alle
  Scope-Gewichte dafür gleichmäßig skaliert (Summe bleibt 1); die Rate steht
  abgeleitet in `modelScores()` und im API-Payload.
- [x] **Keine Pool-UI:** S4 fasst `factory/ui` nicht an; `model-pool-ui` bleibt
  35/35. S3/Pool-UI bleibt gesperrt, bis die offenen S2-Aufträge (Keyless-Health,
  rote Suiten) geklärt sind.
- [x] **Contract-Advance:** Nach dem ersten `invalid_contract` verlässt die
gescheiterte Route die Kette (`routing.contract_advance` im Trace), der zweite
Versuch läuft auf dem nächsten Kandidaten. Bleibt nur eine Route, bleibt der
Format-Retry auf ihr. Beweis: `npm run test:contract-advance` 8/8 über die echte
API (kaputter Contract → Prosa, zweiter Kandidat → gültig, Status `complete/0`,
Stub-Zähler 1:1).
- [x] **Belege:** `npm run test:ledger` 9/9, `test:contract-advance` 8/8, `e2e` 80/80, `routing-live` 13/13,
  `test:fallback` 6/6, `test:keyless` 7/7, `test:cooldown` 4/4, `test:models`
  62/62, `test:models:ui` 35/35, `test:weights` 35/35, `test:routing` 8/8,
  `routing-matrix` 7/7, `routing-db` 7/7. Rohlogs: `docs/evidence/S4/`,
  Audit: `docs/audits/routing/S4.md` (8.58, mergebar).
- [x] **Geänderte Testannahmen (keine Prüfung gelöscht):** `live.fallback_scores`
  → `live.scores_jobs_only` (ein 429 ist kein Job-Fehlschlag); Policy-Fixtures
  enthalten `contractValidity`, weil die Skaleninvarianz über sechs Dimensionen läuft.
- **Grenzen:** Rebuild läuft nicht automatisch beim Start. `session-api` ist nach
  dem Pool-Seed grün (32/32), `delegation-loop` 36/38 — die zwei Reste stehen im
  S2-Abschnitt mit Ursache.

Die sechs Varianten in `factory/ui/Target_version` waren die Vorlage; keine
wurde verändert. Jede wurde einzeln in der Preview bei 1440×900 angesehen
(cozy-feed zusätzlich 390×844), die Beobachtungen liegen als `ui/analysis/*.md`
inklusive `contracts.md` im Repo.

- [x] **Bühne statt Diagramm:** Der Schwarm läuft über drei Rasterzeilen,
  Gesichter 60 Einheiten (rund 50 px) mit Namensschild aus Name, Rolle und
  Statuswort; der neueste Forenbeitrag hängt als Sprechblase an seiner Figur.
  Die Kanten tragen Farbe nur noch auf dem gerade laufenden Pfad. Wer auf die
  Bühne darf, entscheidet die Arbeit (laufender Agent, laufende Rolle, offener
  Ping, Jobs, Token), nicht die Registry-Reihenfolge.
- [x] **Forum:** abgeleitete Etiketten FRAGE / ANTWORT / ERGEBNIS plus Fußzeile
  mit Antwortzahl, Adressaten und Offen-Status — kein neuer Zustand.
- [x] **Leiste:** Schlüsselzeilen untereinander, `rpm / limit` im Kopf; der
  Zähler läuft nicht mehr rechts aus dem Panel.
- [x] **Baseline nachgezogen:** `main` auf `origin/main` `edcfecb` (PR #10,
  S1-Router), Feature-Branch `feat/s1-single-router` geprüft: 11 Commits und
  50 Dateien (S4-Belege) sind **nicht** in `main` — bewusst nicht angefasst,
  das ist fremder WIP. `feat/atomic-patch-interface` bleibt lokal liegen.
- [x] **Tests auf dem Stand vor S1 (historisch, überholt):** `npm test` → **454 PASS, 0 FAIL**,
  `graph=22/22`, `e2e=80/80`, `patches=67/67`, `cooldown=4/4`,
  `fallback=6/6`, `keyless=7/7`. `verify.mjs` erwartet 22 Graph-Prüfungen:
  Auswahl nach Arbeit, Sprechblase kollisionsfrei in allen sechs Slots
  (Schwanz außerhalb der Blase), keine Blase für den Eigentümer, `live` und
  Statuswort aus `state` statt aus dem Contract-Ausgang („arbeitet“ nur für
  den laufenden Job, „gescheitert“ bei exit ≠ 0), synthetischer Knoten für
  eine laufende Rolle ohne Instanz. Keine bestehende Prüfung wurde gelockert.
- [x] **Zweiter Audit-Nachlauf:** `live` las `j.status` (Contract-Ausgang) und
  meldete deshalb „kein Verkehr“, während oben „LÄUFT“ stand; jetzt entscheidet
  `state`/`status.running`. Die Sprechblase wird gegen belegte Rechtecke
  (Platten, Daemon, Provider, Schlüsselspur) platziert statt gegen zwei
  x-Grenzen — damit sind Slot 1 (Nachbarplatte) und Slot 5 (Daemon-Raute)
  sauber. Eine laufende Rolle ohne aktive Instanz bekommt einen
  synthetischen Knoten statt spurlos zu verschwinden.
- [x] **Dritter Audit-Nachlauf:** „Wer läuft“ hatte vier Eigentümer
  (`runningJob`, `liveJob`, `runningIds`, `runningHere`) und drei Textstellen
  lasen weiter `status.running`; damit zeigte die Bühne „bereit“, während der
  Kopf „arbeitet“ sagte. Jetzt gibt es einen Eigentümer (`currentJob`); Platte,
  Daemon, Handoff, Kante und Hinweis lesen ihn. Das Statuswort kommt aus
  demselben Job: `arbeitet` nur für den Laufenden, `fertig` bei exit 0,
  `gescheitert` sonst, `wartet` bei offenem Ping, `bereit` ohne Beleg. Zwei
  neue Prüfungen sichern beides ab.
- [x] **Die vier roten Baseline-Fälle sind grün — Ursache war Test-Isolation:**
  `role.swap_job` und `cooldown.*` lasen die echte `.env` des Entwicklers.
  `AGNES_API_KEY_2`/`OPENROUTER_API_KEY_2` machten Agnes mit zwei Schlüsseln
  routbar; der Cooldown kühlte Schlüssel 0, der Router nahm den freien
  Zwilling und rief Agnes erneut statt Route zwei. Im e2e erbte der Daemon
  einen echten Agnes-Key aus der Prozessumgebung, wodurch der fremde Provider
  routbar wurde: der Swap-Job lief statt auf dem lokalen Stub gegen das echte
  Agnes-Endpoint (`agnes-2.5-flash`, beim Timeout noch `running`), was außer
  dem roten Test auch ungewollten Netzverkehr und Key-Nutzung bedeutete.
  Beide Tests pinnen ihre Key-Slots jetzt explizit leer — ein leerer
  Prozesswert gewinnt gegen die Projektdatei. Keine Prüfung gelockert, keine
  Assertion entfernt, keine Fehlerbehandlung aufgeweicht; die Suite ist
  damit unabhängig von der lokalen `.env` und von Entwickler-Secrets in der
  Umgebung.

## Dieser Auftrag: S2 — keylose Kandidaten und A2

- [x] **Eine Regel für Discovery und Ausführung:** `routableProvider()` in
  `factory/lib/providers.mjs` (nicht retired und `auth: 'none'` oder mindestens ein
  Key). Scan (`model-router.mjs`) und `pinnedRoute()` (`llm.mjs`) nutzen sie; der
  Sonderfilter `auth !== 'none'` im Scan ist weg. Keylos ist eine Auth-Art, keine
  Unbrauchbarkeit.
- [x] **Kapazität keyloser Provider:** `providerKeys()` liefert für `auth: 'none'`
  einen synthetischen Slot (`['']`), also `keyCount = 1`; `providerCapacity()` und
  `rankCandidates()` behandeln ihn wie einen Key-Slot ohne `Authorization`-Header.
- [x] **A2 — ein gesperrter Key beendet den Versuch nicht:** `pickKey` mit
  `keys_busy` → `advance()` auf die nächste Route; ist die Kette erschöpft, genau
  ein begrenzter Warteversuch (`config.keyWaitMs`, Default 5000 ms) und die Kette
  erneut; danach der Fehler. `no_key` ist dauerhaft und wartet nicht.
- [x] **Belege:** `npm run test:keyless` 7/7, `npm run test:cooldown` 4/4,
  `test:fallback` 6/6, `e2e` 80/80, `routing-live` 13/13, `test:models` 62/62,
  `test:models:ui` 35/35, `test:weights` 35/35, `test:routing` 8/8,
  `routing-matrix` 7/7, `routing-db` 7/7. Rohlogs: `docs/evidence/S2/`.
- [x] **Geänderte Testannahmen (keine Prüfung gelöscht):** `job.no_key_exit` →
  `job.no_key_not_executed` (der keylose konfigurierte Provider wird nie
  ausgeführt; Exit 3 gilt für gebundene Jobs und steht in `routing-keyless`);
  `provider.pin_job` prüft Route-Konstanz statt des Namens `nvidia`;
  `db.queue_resume` prüft den Resume statt des Provider-Namens;
  `live.fallback_trace` prüft den belegten Grund statt „nach ≠ nvidia".
- **Grenzen:** `session-api` (18 PASS/9 FAIL) und `delegation-loop` (18 PASS/20 FAIL)
  scheitern vorbestehend an `kein routbares Pool-Modell`; am unveränderten HEAD
  identisch reproduziert, kein S2-Regress. Voller `npm test` bleibt ohne `gh`,
  Chromium und Docker nicht lauffähig.
- [x] **Ursache belegt und Fixture repariert:** Beide Suiten setzten nur
  `FACTORY_MODEL`; seit S1 ist das Präferenz, kein Pool-Eintrag. Die Tests seeden
  das Stub-Modell jetzt explizit per `POST /api/config/models` (Muster aus
  `e2e.mjs`). Ergebnis: `session-api` **32/32**, `delegation-loop` **36/38**.
- **Offen (`delegation-loop`):** `loop.delegation_limit_blocked` scheitert an
  `attemptOutcomes is not defined` (Job endet `failed/99` statt `blocked/96`) —
  Produktionsdefekt in `orchestrator.mjs`, nicht Fixture; der Nachbartest
  `loop.delegation_limit_agent_blocked` ist deshalb grün aus dem falschen Grund.
  `loop.restart_state_before_kill` erwartet `RESTART-B` als `queued`, der Job ist
  mit dem echten Router aber schon `complete` (Timing-Annahme, keine Assertion
  gelockert).

## Dieser Auftrag: S1 — ein Router

- [x] **Eine Rangfolge:** `chooseRoute()` liefert `routes[]`; `llm.chat()` arbeitet sie
  der Reihe nach ab und sortiert nicht nach. Der Fallback ist der zweitgerankte
  Kandidat, nicht das Modell mit dem höchsten Rohgewicht. Nachweis:
  `npm run test:fallback` (6 Prüfungen, Exit 0), zentral `fallback.raw_weight_loses`
  (Gewicht 10 verliert gegen gelernte Qualität) und `fallback.executes_second_ranked`
  (Route 1 antwortet 500, ausgeführt wird Route 2).
- [x] **Hardcoding entfernt:** `fallbackProviders` (`config.json`), die doppelte
  Default-Liste in `model-router.mjs`/`llm.mjs`, `FACTORY_FALLBACK_PROVIDERS`,
  `routeAllProviders`/`FACTORY_ROUTE_ALL_PROVIDERS`, `routeOptions()` und
  `matrix.config.fallbacks`. Ein gebundener Job bekommt die ungebundene
  Router-Rangfolge als Fallback-Kette (`orchestrator.mjs`).
- [x] **Gewichtungssemantik unverändert:** `preferenceBonus()` und `rankCandidates()`
  sind nicht angefasst; S1 ändert nur, wer die Rangfolge konsumiert.
- [x] **Belege über die echte API:** `npm run evidence:s1` startet Daemon + lokalen
  Stub, pinnt NVIDIA, bekommt 500, führt auf Agnes aus; `docs/evidence/S1/` enthält die
  unveränderten Antworten (`api/06-job-final.json` `complete/0 agnes`, `routing.fallback`
  mit Grund `server_error`, Stub-Reihenfolge), dazu `e2e` 80/80, `test:fallback` 6/6,
  `routing-live` 13/13 und `checksums.sha256`.
- [x] **Commit-Identität:** Commits dieses Schnitts laufen unter
  `vannon.fs1993@gmail.com`; GitHub ordnet das dem Account `vannon-Art` zu. Laut
  Inhaber ist das der Veröffentlichungs-Stream, kein Fehler — bewusst so belassen und
  nicht umschreiben.
- [x] **S2 erledigt:** `auth: 'none'` ist Kandidat (siehe Abschnitt S2 oben).
- [ ] **Offen (S3):** benannte Pools mit eigenem Gewicht je (Pool, Modell).
- [ ] **Offen (S4):** `model_scores` zählt Provider-Versuche statt Job-Erfolge;
  erst danach Pool-UI und Kalibrierung.

## Dieser Auftrag: Preview-Zugriff und Live-E2E

- [x] **Explizite Preview-Origins:** `FACTORY_EXTRA_ORIGINS` (Host:Port,
  kommagetrennt) erweitert den Origin-Guard; der Host-Header bleibt unbenutzt.
  Default leer, nur Loopback. Dokumentiert in `factory/.env.example`.
- [x] **Guard bewiesen:** POST mit Preview-Origin → 400 (Guard passiert, Body
  leer), POST mit fremdem Origin → 403. Die API bleibt ohne Authentifizierung;
  das ist eine bewusste Grenze, kein Versehen.
- [x] **Live-Provider, kein Stub:** `/api/config/test` mit dem echten Key →
  `models` 200 (32 Modelle), `chat` 200 (18 Tokens), Quelle `data`.
- [x] **Live-Job:** Session `session-mxbgk4tb-e33b71`, Job
  `job-mxbgk4u3-9ce1e7` → `complete`, Exit 0, Provider `nvidia`, Modell
  `nvidia/nemotron-3.5-super-vl-120b-a12b`, 3408 Tokens, gültiger Contract mit
  Board, eine Session-Notiz; die UI zeigt den Job als `complete 0`.
- [x] **Key-Ablage:** `factory/data/env`, Modus `600`, gitignored; Key nie im
  Chat, nie in der History, nie in einer Kommandozeile. Der Daemon wurde nach
  dem Test gestoppt; die Preview-URL war öffentlich.

## Dieser Auftrag: Gewichts-Benchmark und Kalibrierung

Ziel war kein weiterer Theorie-Report, sondern ein echter Lauf: Gewichte
ändern, Router beobachten, Vorher/Nachher belegen. Zwei Modelle im Pool
(`nemotron-3.5-super-vl-120b-a12b` und `nemotron-3.5-lightning-30b-a3b`),
echter NVIDIA-Key, serielle Jobs.

- [x] **Reproduzierbares CLI:** `npm run benchmark:weights -- --yes`
  (`factory/benchmark-weights.mjs`). Drei Proben à zwei Jobs, seriell,
  60-s-Cap mit Abbruch, damit weder Last noch ein hängender Provider das
  Ergebnis verfälschen. Ohne `--yes` startet nichts.
- [x] **Erster Lauf verworfen, nicht geschönt:** parallele Jobs mit drei
  Workern haben den Router über die Kapazitätsstrafe auf das zweite Modell
  geschoben. Dieser Lauf zählt nicht als Beweis; der Benchmark enqueued
  seitdem seriell.
- [x] **Job-Evidenz statt Retry-Ledger:** Die Entscheidung nutzt die
  `jobs`-Tabelle (Status + Contract), nicht `model_scores` — dort zählt jeder
  Provider-Versuch, inklusive Contract-Retries.
- [x] **Zahlen:** kumulativ 17 Jobs `super` (15/17, 88.2 %, 3788.8 Tokens,
  18768 ms) gegen 7 Jobs `lightning` (4/7, 57.1 %, 5707.1 Tokens, 49385 ms).
  Neutral (1/1) wählte `lightning` 2/2: 1/2 Erfolg, 6063 Tokens, 42 s/Job.
  Kalibriert (`super` 10, `lightning` 1) wählte `super` 2/2: 2/2 Erfolg,
  3175 Tokens, 20 s/Job. Fehlkalibriert (`lightning` 10) wählte wieder
  `lightning` 2/2: 1/2 Erfolg, 6108 Tokens, 44 s/Job.
- [x] **Delta:** neutral → kalibriert +50 Prozentpunkte Erfolg, −2888 Tokens
  (−47.6 %), −22138 ms (−52.6 %). Gewicht 10 kippt die Wahl also wirklich;
  `+0.27` ist kein Placebo.
- [x] **Kalibrierung angewandt:** `super` steht auf 10, `lightning` auf 1; die
  Änderungen stehen in `weight_history`. Der Benchmark hinterlässt diesen
  Stand, nicht die Fehlkalibrierung.
- [x] **Nachweis:** `docs/benchmarks/weights-benchmark.md` und `.json`;
  `docs/weights.md` verlinkt Lauf, Zahlen und Befund.
- [x] **Befund, nicht als erledigt verkauft:** neutral routet falsch, obwohl
  die Job-Evidenz klar für `super` spricht. Der gelernte Vektor bewertet
  Provider-Versuche und Geschwindigkeit, nicht Job-Erfolg. Ein Job-Ledger wäre
  die Korrektur; er ist bewusst offen, weil er die Rangfolge und bestehende
  Routing-Tests ändert.
- [ ] **Grenze:** zwei Jobs pro Phase, ein Provider, ein Aufgabentyp. Das ist
  eine Routing-Probe, keine Modellstudie; Aussagen über andere Rollen oder
  Lastprofile sind damit nicht belegt.

## Dieser Auftrag: ein Gewichtssystem statt fünf Zahlenzoos

Ziel war nicht „mehr Gewichte“, sondern **eine** Definition, sichtbare Wirkung
und benannte Lücken. Sechs parallele Research-Agenten haben Routing, Kontext,
Skills/Prompts, Typografie/UI, Vektor-Retrieval und Eskalation geprüft; die
Berichte liegen unter `docs/audits/weights/`.

- [x] **Eine Registry:** `factory/lib/weighting.mjs` definiert die fünf Skalen
  (Vektor, Pool, Notiz, Prompt-Tier, Typografie) mit Einheit, Bereich,
  Neutralwert, Besitzer und Verbraucher. `routing-policy.mjs` importiert die
  Pool-Präferenz von dort statt sie ein zweites Mal zu rechnen.
- [x] **Ehrliche UI:** `preferenceLabel()` liefert `5 · +0.12`, `1 · neutral`,
  `0.5 · −0.01`, `0 · aus`. Das vorherige `10×` behauptete einen Faktor, den
  die Formel nie hatte. `/ui/weights.js` liefert dieselbe Definition in den
  Browser; keine Kopie im UI-Code.
- [x] **Kontext gewichtet statt etikettiert:** `sessionDigest()` rankt nach
  `noteScore` (Gewicht 0.75, Rezenz 0.15, Evidenz 0.10) und meldet
  `droppedHigh` für verworfene Notizen ab Gewicht 0.8.
- [x] **Wirkung messbar:** `factory/lib/metrics.mjs` (Regret, Reject-Rate,
  Kontextverlust, Tokens je Job, Vorher/Nachher) und
  `factory/report-weights.mjs` (`npm run weights:report`, `--json`). Neue
  Tabelle `weight_history` protokolliert jede echte Präferenzänderung.
- [x] **Eskalation:** 5xx wechselt sofort die Route (`server_error`) statt
  Schritte auf einem kaputten Provider zu verbrennen. Schwellen stehen in
  `ESCALATION` und werden vom Report gelesen.
- [x] **Token-Spotcheck:** Rollen und Skills werden in Bytes und Tokens
  (Bytes/4) gemessen; `promptPlan()` zeigt, was ein 8000-Token-Budget kürzen
  würde. Kein Prompt-Budget ist behauptet, das nicht existiert.
- [x] **Prompt-Verträge korrigiert:** Atomizer injizierte den Platzhalter
  literal (escaped), `output-contract.md` forderte kein `board` und führte
  damit in Exit 95, `unified-diff.md` verbot dem Editor das Schreiben,
  die Retry-Zahl war falsch.
- [x] **Typografie-Tokens:** `--fw-1..3`, einheitliche `<b>`-Regeln und
  Kontrast von `#5f615c`/`#6d6f68` auf `--dim`.
- [x] **Doku:** `docs/weights.md` mit P0/P1/P2, `README.md` verlinkt Report
  und Test.
- [x] **Belegt:** `npm run test:weights` und die gezielten Läufe siehe
  „Ein Standardlauf, ein Ergebnis“. Der volle `npm test` wurde nach diesem
  Schnitt nicht am Stück gefahren.
- [ ] **Offen und absichtlich nicht behauptet:** kein Circuit-Breaker je
  Modell, keine Lese-API für verworfene Notizen, `promptPlan` noch nicht im
  Rollenaufbau verdrahtet, keine Embeddings/Vektorsuche, keine gealterten
  Routing-Strafen, kein visueller Typografie-Nachweis (kein Chromium hier).
- [ ] **Voller Lauf, ehrlich eingeordnet:** `npm test` meldet am 06.12.2026 nach dem
  UI-/Gate-/Ledger-Batch **Exit 0, 736 PASS / 2 FAIL** (native Erwartung 746,
  `not_run=8`; Details im Abschnitt „Standardlauf nach UI-/Gate-Batch“). Die zwei FAILs
  sind **geprobte** Umgebungslücken (`gh` fehlt, Chromium/Playwright fehlt) und werden als
  `GATE pass_with_environment_gaps` ausgewiesen; ein Fehlschlag ohne gedeckte Ursache
  liefert weiterhin Exit 1 (`GATE fail: <Teile>`). Der frühere „Regressionsverdacht“ im
  429-Fall war falsch (kein `replaces_job_id`-Nachfolger, der 429 passiert im selben Job;
  die alte Score-Forderung widersprach S4). Die frühere Zahl `PASS=300 FAIL=8` ist überholt.
## Dieser Auftrag: Patch-Bundles, atomare Patch-Schnittstelle

- [x] **Die drei Patch-Skripte sind geprueft und als Daten neu geschnitten:**
  `factory/patches/001-cozy-runtime.json`, `002-routing-gewichte.json` und
  `003-routing-hotpath.json`. Anker gegen den Arbeitsbaum geprueft, Vor-Hashes im
  Bundle. Abweichungen stehen in `deviations`: leeres `meta.routing_weights`
  statt eingefrorener Code-Defaults, gebuendelte Persistenz mit `flushRouting`
  und `unref`, Resume-Bindung per `providerId` plus genau einem ungebundenen
  Fallback statt des toten `agent.model`-Zweigs.
- [x] **Angewendet und am Dateistand gegengeprueft:** `node factory/patch.mjs
  verify --all` Exit 0 mit 14/14 Zielpfaden `ok`, `plan --all` meldet alle drei
  `already`. Journale liegen keine im Baum (`journals` meldet "keine Journale"),
  der Nachweis ist deshalb der Dateistand, nicht ein Journal. Die
  Verhaltensbeweise stehen im Standardlauf unten.
- [x] **Atomare Engine:** Vorpruefung aller Dateien vor dem ersten
  Schreibzugriff, Temp-Datei plus Rename, Backup und Rollback je Datei, Lock,
  Pfad- und Secret-Guards, CRLF-neutral. CLI: `list`, `plan`, `apply`,
  `verify`, `journals`, `rollback`.
- [x] **Engine-, Graph- und API-Tests im Pflichtlauf:** `patches` 67 PASS,
  `graph` 15 PASS, `patch-api` 22 PASS; alle im Standardlauf unten enthalten.
  Die API lief gegen einen echten Daemon mit Temp-DB und einem zweiten
  Temp-Checkout (Plan, stale-Plan, Apply, Idempotenz, fremder Origin).
- [x] **Reproduzierbarkeit der Bundles:** Vor-Hashes werden LF-normalisiert
  verglichen; `apply --all` auf `116d437` trifft denselben Stand auf einem LF-
  und einem CRLF-Checkout. `plan --all` simuliert die Reihe sequenziell, statt
  Bundle 2 gegen die unveraenderte Platte zu pruefen. Tests: `sha.eol_lf`,
  `sha.eol_crlf`, `series.plan_naive_conflict`, `series.plan_sequential`.
- [x] **Schnittstelle enger gezogen:** `GET /api/patches` verkauft ein kaputtes
  Bundle nicht mehr als leeren Katalog; MCP-`apply` verlangt zusaetzlich
  `FACTORY_PATCH_MCP_APPLY=1`; das Journal setzt `wrote` vor dem Rename, damit
  der Rollback ein abgebrochenes Schreiben erfasst.
- [ ] **Nicht geprueft:** ein Rollback nach echtem Prozess-Kill mitten im
  Rename (die Journal-Reihenfolge deckt den Fall ab, ein SIGKILL-Test fehlt),
  ein Parallel-Apply aus zwei Prozessen auf demselben Root (getestet ist nur,
  dass das Lock den zweiten Lauf ablehnt) und ein Apply im read-only Container
  gegen `E`.

## Dieser Auftrag: Idle-Kanal, Scope-Umsteuerung, Delegationsgraph

- [x] **Orchestrator redet im Idle:** `job_inbox` plus `POST /api/jobs/:id/message`
  stellen Nutzernachrichten zu, auch wenn der Manager auf Kinder wartet (beim Resume,
  vor dem Delegationsbericht) oder bereits laeuft (Schritt-Hook). Der Wake-Filter
  trennt Mensch (weckt aus jedem Board-Thread) von Agent (nur bei Adressierung an
  `orchestrator`); ohne die Trennung weckt sich der Schwarm selbst.
- [x] **Zwischenberichte:** `report_progress`, `mission_reports`, ein Board-Thread pro
  Rolle statt pro Bericht, Stall-Watchdog nach `config.missionStageStallMs`;
  `job.error` steht in der Akte statt nur im Log.
- [x] **Scope versioniert und umgesteuert:** `PATCH /api/missions/:id` zaehlt die
  Revision in der DB hoch und verwirft die Arbeit unter der alten Revision
  (kaskadierender Abbruch); `missions.replan_pending` laesst den Heartbeat die Stufe
  unter der neuen Revision seriell neu einordnen, aus `blocked` heraus sofort.
  `dispatch` verweigert abgebrochenen Parents neue Kinder. `POST /api/missions/:id/resume`
  bleibt fuer reines Fortsetzen.
- [x] **Delegationsgraph benutzt die vorhandenen Rollen:** `red-team`,
  `static-analyst`, `code-searcher`, `compress`, `thinker`, `atomizer` sind erreichbar;
  `gate`/`preflight`/`publish`/`harden` bleiben draussen (kein Ausfuehrungswerkzeug).
- [x] **Kompression ohne stille Verluste:** Marker statt `break`, Kopf und Ende beim
  Trim, Originalkontext bleibt in der DB, `read_job_result` reicht tiefer als direkte
  Kinder.
- [x] **Belegt ohne Provider:** `npm run test:idle-channel` (Inbox, Wake,
  Einmalzustellung, Abbruch-Kaskade, Scope-Replan, Resume-Guard), `test:missions`
  20/20 auf sauberem Arbeitsbaum, `domain` 14/14, `e2e` 80/80, `verify` 184 PASS /
  2 FAIL (nur `gh` und Chromium fehlen in dieser Umgebung).
- [ ] **Nicht geprueft:** echter Provider-Lauf mit Scope-Korrektur mitten in einer
  Mission; UI-Panel *Mission* visuell (Chromium startet hier ohne `libglib` nicht).

## Dieser Auftrag: interne Hooks, Rollenrechte, Zahlen

- [x] **Read-only-Prüfungen** über Kern, Routing, Delegation, Hooks,
  Rollen/Templates und UI/Release: Der Kern ist verdrahtet, die alte
  Hook-Schicht war tot, die Rollen-/Template-Schicht war überwiegend Dekoration.
- [x] **Eigenes internes Hook-System:** `factory/lib/hooks.mjs` läuft vor jedem
  Modellwerkzeug (`execTool`) fail-closed. Rollen-Allowlist, Pfadgrenzen,
  Runtime-Schutz, Freigabe-Scopes; `hook.deny`/`hook.violation` im Trace.
  Der Schreibpfad löst Symlinks auf und verweigert Blatt-Symlinks (auch
  dangling); `search_code` bleibt als pfadloses Werkzeug erlaubt. Der
  IDE-Adapter `factory/hooks/freebuff-hooks.mjs` ist optional und importiert
  keine `.agents_factory`-Runtime mehr.
- [x] **Rechte im Code durchgesetzt:** `.git`, `factory/state`, Secrets und
  Daten sind auch lesend gesperrt; Agenten dürfen den Werkzeug-/Freigabekern
  lesen, aber nicht schreiben. Unbekannte Rollen werden beim Enqueue
  abgewiesen; `test-exec` gilt nur für `test-agent`.
- [x] **Rollen und Job-Templates auf den Code gezogen:** für jede Rolle ein
  direkt einreichbares Template mit `{role, task, context}`; falsche Exec-/Hook-/
  Test-Versprechen und WWA-Altlasten sind entfernt.
- [x] **Zahlen aus diesem Todo entfernt:** keine PASS-/Testsummen mehr; die
  Abschnitte nennen die ausgeführten Teile und ihr Ergebnis, nicht eine
  Gesamtzahl, die niemand mehr nachrechnet.

## Testpolitik, eine Pfadliste, Host-UI (dieser Auftrag)

`npm test` ist der **native** Lauf ohne Docker: er soll Exit 0 liefern, jeden Teil grün und eine ehrliche Zeile
`SKIP docker_e2e` statt eines roten „fehlenden Beweises“. In dieser Umgebung wurde er nicht am Stück gefahren; die Teile wurden einzeln geprüft (siehe „Ein Standardlauf, ein Ergebnis“). Die Containerfälle laufen nur
über `npm run test:docker:all` (bzw. `--docker`, `FACTORY_DOCKER_E2E=1`, `--docker-only`), lokal und freiwillig. **GitHub
Actions laufen auf diesem Account nicht** — es gibt keinen Workflow. Das Pflichtgate ist
`npm test` plus der Pre-Push-Hook (`.githooks/pre-push`, aktiviert mit
`npm run hooks:install`). Jeder Teil hat seine eigene Erwartung
(`EXPECTED` in `verify.mjs`), eine globale Summe gibt es nicht mehr — ein Teil kann nicht
mehr stillschweigend für einen anderen einspringen.

- [x] **Eine gemeinsame Pfadliste:** `factory/lib/paths.mjs` mit `PROTECTED_PATHS`
  (`factory/secrets`, `factory/state`, `.git`, `factory/workspaces/W`, `factory/data`, …),
  `WRITE_PROTECTED_PATHS` für den Werkzeug-/UI-Kern, `isProtectedPath()`,
  `isWriteProtectedPath()`, `isWalkSkipped()` und `isCopySkipped()`. `tools.mjs`
  (Alltagspfad), `hooks.mjs` und `self-repair.mjs` (Test-Kopie) konsumieren dieselbe
  Quelle; `factory/secrets` fehlt jetzt in keinem der beiden Pfade.
  `factory/workspaces/edit` bleibt bewusst schreibbar, gesperrt ist nur der read-only
  Zweig `factory/workspaces/W`.
- [x] **E im Test auf Temp:** `docker-user-e2e.mjs`, `docker-empty-workspace-e2e.mjs` und
  `pipeline-docker.mjs` setzen `FACTORY_EDIT_WORKSPACE_DIR` auf ein Temp-Verzeichnis.
  Ein Testlauf schreibt nicht in `factory/workspaces` (nicht ignoriert).
- [x] **Host-UI-Test erweitert:** `release-api.mjs` prüft den Composer (`#role` aus
  `/api/roles`, Job per `#jobform` abgeschickt statt per API), die Session-Anlage über
  die echte UI (`#chat-new`/`#chat-name` → `#chats`) und den Job-Drawer
  (`#jobs [data-job]` → `#drawer.open`).
- [x] **Audit-Nacharbeiten:** der Empty-Fall schrieb ungültiges YAML in den Override
  (`//`-Kommentar, `path.join` als Literaltext) und hätte nie gestartet — jetzt echtes
  `${EDIT_DIR}` plus `mkdirSync` vor dem `up`; wer die UI-Fälle fährt, installiert
  Chromium (`npm run test:ui:install`), sonst ist er vor der ersten Prüfung rot;
  die Selbsttests haben eigene Erwartungen; `.env.example`/`.env.sample`
  bleiben lesbar; der Workspace-Copy-Skip ist zurückgebaut.
- [x] **Ehrliche Korrektur, keine CI-Lüge:** GitHub Actions laufen auf diesem Account
  nicht (jeder Workflow endet als `startup_failure`). Die Behauptung „im CI Pflicht" ist
  raus; der Workflow ist gelöscht. Das Pflichtgate ist jetzt `npm test` plus
  `.githooks/pre-push` (`npm run hooks:install`), der vor jedem Push den nativen Lauf
  fährt. Docker bleibt lokal und freiwillig, weil es hier keinen Runner gibt.
- [x] **Zwei echte Fehler dabei gefunden:** `git()` trimmt stdout, der Status-Parser
  schnitt deshalb das erste Zeichen ab (` M app.txt` → `pp.txt`) und verweigerte den
  Commit; das geschlossene Release-Gate riss sich jede Sekunde wieder auf, weil eine
  Apply-Antwort ohne `updatedAt` den Vergleich verführte. Beide sind behoben.
- [x] **Versionsprüfung vor dem Datenbank-Import:** `db.mjs` prüft `process.version`
  (>= 24) vor dem dynamischen `node:sqlite`-Import und meldet die fehlende Version klar.
- [x] **Doku nachgezogen:** `README.md` und `factory/README.md` beschreiben die neue
  Politik; dieser Abschnitt ist der Beleg.

## Release-Gate: Push-Freigabe, Hintergrundarbeit, UI (dieser Auftrag)

Die Push-Stufe einer Mission ist jetzt eine Runtime-Mechanik, kein Modelljob. Ein fertiger
Schwarm/Missionsbaum friert Diff, Diffstat, Branch/Remote, Jobzahl und eine einzeilige
Destill-Evidenz als persistentes `release` ein. Das UI oeffnet dafuer ein Fenster mit Diff;
ein Klick approved `commit`/`push` und optional `PR`/`Merge`. Git laeuft serverseitig mit
`spawnSync('git', args, {shell:false})`, geschuetzte Pfade werden vor dem Commit abgelehnt.

- [x] **Persistenz:** `releases`-Tabelle mit eindeutigem `(scope_type, scope_id)`, Betriebs-
  spalten, `sessions.release_armed`; Missionen bleiben bis zur Freigabe `awaiting_release`.
- [x] **Reine Regeln:** `lib/domain/release.mjs` fuer Toene (`sachlich`, `knapp`,
  `sarkastisch`), Evidenzzeile, Aktionsnormalisierung, Pfad-/Commit-Guard und Labels;
  dieselbe Datei wird als `/ui/release-domain.js` an den Browser ausgeliefert.
- [x] **Runtime:** `lib/release-service.mjs` friert Snapshot/Diff ein, prueft Remote/Branch,
  fuehrt Commit/Push/gh-PR/Merge nur nach Approve aus, markiert die Mission erst nach dem
  Push/PR als `complete` und startet danach Destill-/Self-Improvement-Notiz sowie
  `git worktree prune` plus Tree-Status **ohne Tests**. Der Status ist idempotent und nach
  einem Neustart ueber `background.state='running'` wieder aufnehmbar.
- [x] **Autonomie:** `manual` ist Default; `autonomous` pusht nur auf einem Arbeitsbranch
  ungleich `main` automatisch und geht dann in `awaiting_pr`. Auf `main` bleibt es beim
  menschlichen Button; PR/Merge werden nie vom Modell ausgeloest.
- [x] **UI/API:** `GET/POST /api/releases/config`, `GET /api/releases`, `POST
  /api/releases/prepare`, `POST /api/releases/:id/approve`, `POST /api/releases/:id/tone`,
  `GET /api/releases/:id`; Modal in `ui/index.html`, Logik in `ui/release.js`, Einbindung
  ueber `syncRelease(status.release)`. Blocked/failed Releases zeigen den Grund und einen
  Retry-Button; `awaiting_pr` zeigt nur noch die letzte PR-/Merge-Freigabe.
- [x] **Tests:** `npm run test:release` grün (temporaeres Repo, Bare-Remote, Diff/Evidenz/
  Ton, Commit/Push, Hintergrund, Loop-Advance, Snapshot-Stale-Block, Snapshot-Refresh,
  Running-Recovery, zweiter Session-Zyklus, geschuetzte `.env` ohne Diff-Inhalt,
  Identitaet `VANNON091118`, Branch-Bindung, PR-Retry ohne nachtraeglichen Commit,
  `main`-Schutz, `autonomous -> awaiting_pr`, fehlendes Remote).
  `npm run test:release:api` grün (echter Daemon, Konfiguration, Status, Modal-/Queue-Markup,
  `/ui/release.js`, `/ui/release-domain.js`, echtes Modal oeffnen/schliessen und Push-Klick
  mit Request-Body; damaliger Lauf, in dieser Umgebung nicht startbar).
  `test:missions`, `test:sessions` und `e2e` waren damals grün.
- [x] **Voller Standardlauf nach den Audit-Fixes (damaliger Lauf):** `npm test` Exit 0,
  alle nativen Teile grün; die Docker-Fälle laufen im eigenen Containerlauf und wurden in
  dieser Umgebung nicht ausgeführt. Kein Commit/Push dieses WIP ohne ausdrueckliche Freigabe.

## Sessions-Chat, Delegationsloop und Manager-Heartbeat (dieser Auftrag)

Der Nutzer wollte Sessions und Schwarm-Turns wie eine Chat-Übersicht anwählbar machen,
danach den letzten `invalid_contract`-Job untersuchen und den Orchestrator-Auftrag bis zur
Erfüllung laufen lassen. Die letzte Korrektur war ausdrücklich: Der Manager wird mit einem
Heartbeat am Leben gehalten und bei Aktivität aus `idle` geweckt, nicht als wartender
Prozess blockiert.

- [x] **Chat-Übersicht im UI:** persistentes Sessions-Panel mit Karten, Turn-Liste,
  Inline-Anlage und Auswahl; ein Klick auf die Karte schaltet die Session wirklich um,
  ein Klick auf den Turn öffnet die Akte. Ohne Auswahl legt `einreihen`/`schwarm` eine
  Session aus dem Auftrag an, statt einen Pflichtdialog zu öffnen. Die Statusprojektion
  liefert `sessionId`; ohne das Feld konnten Turns keiner Karte zugeordnet werden.
- [x] **UI-Beweis:** echter Browser auf `127.0.0.1:7722` mit temporärer DB und lokalem
  Stub. Inline-Session „Chat UI Test“ angelegt, Karte ausgewählt (`#chat-count` = 1 · 1
  aktiv), Turn erzeugt und im Drawer geöffnet; ohne Session gestartet und automatisch
  „UI-Test: Schwarm ohne Session legt automatisch an“ erhalten. Kartenklick wechselte
  die Auswahl nachweislich auf `session-mxau7gfv-f6083c`. Das Layout wurde im Screenshot
  geprüft; die Test-DB ist keine Repo-Datei und wird vor dem Commit entfernt.
- [x] **Letzter Job diagnostiziert:** Der Testjob endete mit `invalid_contract` (exit 95),
  weil der Stub keinen Kind-Job delegierte. Auf der Live-Instanz war der letzte Job
  `crosscheck complete`; der Fehler ist also kein genereller Serverausfall, sondern die
  fehlende Delegationsschleife. Genau die ist jetzt behoben.
- [x] **Manager ohne Kind wird korrigiert:** `complete`/`complete_with_warnings` ohne
  Kind-Job setzt den Contract-Fehler schon im Versuchslauf; der Retry fordert explizit
  `dispatch_job`/`dispatch_jobs` und akzeptiert erst danach einen Contract. Kein stiller
  `invalid_contract` mehr nach dem letzten Versuch.
- [x] **Wartender Manager blockiert keinen Worker:** Manager-Jobs gehen nach dem
  Delegieren auf `state='waiting'`, der Agent auf `idle`; der Worker-Slot wird frei.
  `job_waits` speichert Runde und Wartezeit. Nach dem letzten direkten Kind-Ende wird
  derselbe Agent (nicht irgendein Idle-Agent der Rolle) mit den Kind-Ergebnissen
  resumed. Ein `job.end`-Event oder der Heartbeat weckt ihn; der direkte Pfad spart nur
  die Beat-Latenz.
- [x] **Heartbeat als Keepalive und Wake:** Der Beat hält den persistenten Orchestrator
  aktiv, pflegt `manager_heartbeat` (Orchestrator, letzte Aktivität, wartende und
  geweckte Manager), setzt wartende Manager auf `idle` und weckt sie bei Aktivität bzw.
  terminalem Kind-Baum. Der Cursor verhindert, dass ein bereits konsumiertes Event den
  Manager für immer schlafen lässt. Restart-Recovery queue't wartende Manager, deren
  Kinder nicht mehr laufen.
- [x] **Idle-Wake über Board-Aktivität:** Ein an den Orchestrator adressierter
  Board-Ping weckt bei fehlender Manager-Kette einen expliziten Orchestrator-Job,
  sofern eine aktive Session existiert; ohne Session wird der Skip getract. Der
  Queue-Job selbst weckt keinen zweiten Manager.
- [x] **Kein unendliches Warten, kein falsches Aufgeben:** `delegationWaitTimeoutMs`
  ist standardmäßig `0` (kein Abbruch) und beendet bei einem expliziten Wert > 0 einen
  wartenden Manager sichtbar `blocked / exit 96`. `complete` über einem direkten
  `failed`/`blocked`-Kind wird als `invalid_contract` abgelehnt; das Delegationslimit
  endet als `blocked / exit 96`.
- [x] **Reparatur statt Sackgasse:** Ein späterer erfolgreicher Job derselben Rolle
  unter demselben Parent ersetzt den Fehlversuch nur mit explizitem
  `replaces_job_id`; der alte Fehler bleibt im Trace sichtbar. Missions-Gate und
  finaler Contract nutzen dieselbe Regel.
- [x] **Deckel und Missionsgate:** `config.maxDelegationRounds` (Default 10) beendet die
  Schleife sichtbar als `blocked`, nicht als Erfolg. `waiting` zählt im Missionsbaum als
  aktiv; die nächste Stufe startet erst nach dem finalen Manager-Contract.
- [x] **Neustart-Recovery bewiesen:** Der Delegationstest startet zwei Blocker, einen
  Root mit laufendem A und queued B, killt den Daemon mit `SIGKILL` und startet ihn auf
  derselben SQLite-DB neu. `job_waits` liegt nach dem Prozessende in der DB, derselbe
  Manager-Agent kommt zurück, B läuft nach dem Neustart weiter und weckt den Root per
  Kind-Ende; der Root beendet mit gültigem Contract, die abgebrochenen Slice-Jobs werden
  explizit per `replaces_job_id` repariert.
- [x] **Delegationslimit bewiesen:** Ein echter Lauf fordert bei `maxDelegationRounds=2`
  drei Runden an. Der Job endet `blocked`, Status `blocked`, Exit `96`, der Contract-Fehler
  nennt das Delegationslimit; der Agentenstatus steht ebenfalls auf `blocked`, nicht auf
  `done`/`invalid_contract`.
- [x] **Gezielte Tests (damaliger Lauf; im letzten Einzellauf rot: `loop.restart_state_before_kill`, offener Punkt):** `npm run test:delegation` grün (Heartbeat-Wake ohne Worker,
  vierstufige Kette, Resume, `manager.wake`, fehlendes Kind wird korrigiert);
  zusätzlich Timeout, Board-Wake inklusive Pending, Resume-Inhalt, der Negativfall
  „blockiertes Kind darf nicht complete werden“, der Reparatur-Erfolg, der echte
  Neustart-Recovery-Pfad und der ausgeschöpfte Delegationsdeckel;
  `npm run test:sessions` grün inklusive `session-api`; `test:missions` grün;
  `test:hierarchy` grün; `node --check` für alle geänderten Dateien.
- [x] **Voller Standardlauf (damaliger Lauf):** `npm test` Exit 0; die Docker-Fälle
  inklusive UI und Batch-Tool sind im separaten Containerlauf vorgesehen, in dieser
  Umgebung aber nicht gelaufen. Die Reparatur-Negativ-/Positivpfade laufen im
  Delegationstest mit.
- [x] **Live-Instanz:** `agentfactory-daemon-1` auf `127.0.0.1:7717` mit dem neuen
  Image neu gebaut; Health `source=docker`, Heartbeat frisch, `managerHeartbeat` mit
  `boardPending`/`timedOut` sichtbar, Queue leer.

## A. Modell-Capability-Registry (vorheriger Auftrag)

Die Registry ist keine zweite Routing- oder Compression-Insel. Sie ist die eine
Capability-Schicht, aus der Provider-Auflösung, Modellwahl, Output-Reservierung
und Session-/Compression-Budget ihre harten Grenzen lesen. Gelernte Qualität und
Effizienz bleiben ausschließlich in `model_scores`; Capabilities sind Fakten mit
Quelle, Profilversion, Ablaufdatum und Trust-Status.

- [x] **A.1 Vertrag und sichere Defaults:** je Provider/Modell Context Window,
  maximaler Input-/Output, Tokenizer/Tokenzählmethode, Thinking, Output-
  Reservierung, Embedding-Dimensionen, Rerank, maximale Batchgröße, RPM/TPM/
  Inflight sowie Free-Tier-/Tageskontingent. Fehlende Werte werden als `null`
  plus `unknownFields` gespeichert und mit einem konservativen Default benutzt;
  niemals `Infinity`, niemals „unbegrenzt“.
- [x] **A.2 Versionierte Profile mit Ablauf:** `providers/index.json` trägt
  Profilversion, `updatedAt`, `expiresAt`, Quelle und Trust. Ein abgelaufenes
  Profil fällt sichtbar (`trust=expired`, `profileExpired`) auf sichere Werte
  zurück, statt alte 1M-Limits weiterzubehaupten.
- [x] **A.3 Provider-Metadaten-Update:** offizielle `/models`-Payloads können
  Context-/Output-/RPM-Felder aktualisieren (`provider-metadata`, neue
  Ablaufzeit); nicht genannte Felder bleiben unangetastet. Kein erfundener
  Live-Abruf ohne Key oder Netz.
- [x] **A.4 Persistenz:** neue additive Tabelle `model_capabilities` mit
  Provider/Modell, allen Capability-Feldern, `unknownFields`, Quelle, Profil-
  version, Trust, Ablauf und `checked_at`; beim Daemon-Start aus den Profilen
  synchronisiert, idempotent per `CREATE TABLE IF NOT EXISTS`/Upsert.
- [x] **A.5 Router-/Provider-Integration:** `providers.mjs` löst je Modell eine
  Capability auf; `providerModel()` liefert `capability`, `maxInputTokens` und
  `outputReservation`; `model-router.mjs` und `router.contextFits()` filtern
  gegen das Input-Budget statt gegen eine zweite `contextWindow * 4`-Formel.
  RPM/TPM/Inflight werden providerweit im Key-Pool berücksichtigt; ein
  bekanntes TPM-Limit blockiert das Fenster tatsächlich, statt nur im
  Dashboard zu stehen.
- [x] **A.6 Output und Compression:** `llm.mjs` sendet die reservierte Output-
  menge; der Orchestrator deckelt Prompt und Session-Digest pro Turn mit dem
  Input-Budget aus der Registry. `rebudgetSession()` akzeptiert zusätzlich
  `modelCapability` für einen expliziten, persistenten Rebudget; der normale
  Jobpfad zerkleinert das Session-Budget bewusst nicht, damit ein kurzer
  Fallback auf ein kleines Modell keine Notizen dauerhaft löscht.
- [x] **A.7 API/Sichtbarkeit:** `GET /api/capabilities` liefert den persistenten
  Snapshot inklusive Trust/Expiry/Unknown-Feldern; `/api/config` und
  `/api/providers` zeigen die aufgelöste Capability. Keine Qualitätsbehauptung
  aus Capability-Fakten.
- [x] **A.8 Nachweise:** `npm run test:capabilities` grün (
  inklusive Metadata-Runtime/Vorrang/Sync und `/models`-Refresh, unabhängiger
  `maxInput`-Rechnung und Mutationsbeweis: eine absichtlich falsche Row wird
  rot und danach wiederhergestellt);
  `npm run test:sessions` Exit 0 inklusive `session.api.capabilities` und
  `session.api.capabilities_refresh`; Standardlauf
  `npm test` Exit 0; `npm run test:routing` Exit 0 im
  deterministischen `routing-e2e/local-stub`-Modus mit echtem Multi-Provider-
  Spread (Agnes + NVIDIA), ohne Modell-Pin und ohne echte Provider-Credentials.
  Die Implementierungs-Audits vor diesem Commit fanden und schlossen:
  Metadata-Update war beim Start flüchtig,
  Runtime las die Tabelle nicht, Agnes-Output war zu breit, Session-Rebudget
  hatte keinen Produktionsaufrufer, Metadata-Vorrang war Zeit statt Version,
  dynamische Modelle fehlten, veraltete Rows wurden nicht aufgeräumt, und der
  API-Snapshot zeigte nach Ablauf weiterhin `declared` statt `expired`.
  Bewusste Grenzen: der Capability-Refresh allein erweitert keine Allowlist;
  neue Modelle kommen seit A.9 über den expliziten Modell-Pool-Fetch. Echte Provider-Metadaten sind
  nicht für jedes Modell verfügbar, deshalb bleiben viele Felder absichtlich
  `unknown`; semantische Compression/Embedding/Rerank ist weiterhin nicht
  implementiert und `model_scores` bleibt davon getrennt. Der Routing-E2E ist
  kein echter Live-Provider-Test; er läuft vollständig gegen den lokalen Stub
  und weist diesen Modus sichtbar aus. Die expliziten Capability-Blöcke in
  `providers/index.json` bleiben bewusst ausgeschrieben: die Agnes-Ausnahme ist
  so direkt lesbar, und eine zusätzliche Vererbungsschicht würde die
  aufgelösten Werte schwerer nachvollziehbar machen.

- [x] **A.9 Modell-Pool statt starrer Allowlist:** `provider_models` (SQLite)
  ist das Overlay über `providers/index.json`. `POST /api/config/models/fetch`
  ruft die echte `${base}/models`-API ab (Key optional bei öffentlichen Endpunkten),
  normalisiert paginierungsbewusst
  `data`/`models`/Listen und persistiert alle gemeldeten Modelle als
  Katalog-Kandidaten inklusive Kontext, Preis (USD je 1M, nur wenn gemeldet)
  und Free-Status (`:free` oder Nullpreis). `POST /api/config/models` legt
  manuelle IDs an, wählt per `pool:true` aus oder ändert Gewicht 0–10;
  `POST /api/config/models/remove` nimmt aus dem Pool; Template-Modelle
  blieben damals im Pool und wurden nur pausiert (A.11 korrigiert das). Ein erneuter Fetch überschreibt weder
  Auswahl noch Gewicht. `modelIsValid()` akzeptiert Template plus Katalog,
  der Router filtert `pool`, `stale` und Gewicht 0 und
  gewichtet mit `(Gewicht − 1) × 0.03`; free bleibt Bonus. `FACTORY_MODEL` ist
  seit A.9 eine Präferenz (Bonus), kein stiller Pin mehr: eine
  Provider-Aktivierung hebelt den Pool nicht mehr aus; `routeStrategy=pinned`
  stellt den harten Pin wieder her, ein Job-Modell pinnte damals immer (A.11:
  nur noch im Pool). Ein Fetch ohne
  Key ist erlaubt, solange `/models` öffentlich antwortet (kein leerer
  Bearer-Header); nur 401/403 wird als Key-Problem gemeldet. Nicht mehr
  gemeldete Katalog-Kandidaten verschwinden; Pool-Modelle werden `stale`
  statt weiter geroutet. Entdeckte Modelle erben kein
  Provider-Kontextfenster als Fakt: Kontext/Output kommen nur aus dem Modell
  selbst, sonst gilt der konservative Default mit `unknownFields` und
  Quelle `models:<provider>`/`catalog:manual`. UI: Fetch-Knopf, Preis/free als
  getrennte Kategorie, Gewichtsfeld, `+ Pool`/Entfernen, sichtbare
  Route-Strategie. Doku in `factory/README.md`, `factory/providers/README.md`
  und Root-`README.md` aktualisiert. Nachweis: `npm run test:models` (Payload,
  Overlay, Allowlist, gewichteter Sieger, Präferenz statt Pin, Gewicht 0
  ausgeschlossen, Entfernen aus dem Pool, echter Daemon mit öffentlichem Fetch, Preis/free,
  Aktivierung eines Pool-Modells, Neustart-Persistenz, `stale`-Deaktivierung).
  UI-Nachweis: `npm run test:models:ui` importiert die ausgelieferte
  `factory/ui/index.html` und `factory/ui/app.js` (inkl. `#config`-Binding)
  sowie `config.js` in einen DOM-Shim und fährt den echten Drawer gegen
  einen Daemon mit `/models`-Stub: Fetch füllt free- und bezahlt-Gruppe mit
  Preisen, manuelles Hinzufügen erzeugt `1×`, Gewicht 10 gewinnt in
  `chooseRoute`, Entfernen nimmt aus dem Pool, Gewicht 0 zeigt `aus`, ein
  nicht mehr gemeldetes Modell `stale`, Gewicht 5 reaktiviert es
  (`enabled:true`, `stale:false`). Chromium ist in dieser Umgebung wegen
  fehlender Systemlibs/`no_new_privs` nicht startfähig; der Test braucht
  deshalb keinen Browser und ist überall mit Node lauffähig.

- [x] **A.10 Pool ist Nutzerauswahl, nicht Fetch-Ergebnis (Korrektur zu A.9):**
  A.9 hat jedes per `/models` gefundene Modell mit `enabled=1` in den Router
  gelegt; damit war „gefunden" gleich „ausgewählt". Jetzt trennt
  `provider_models.pool` Katalog und Auswahl: der Fetch legt Kandidaten mit
  `pool=0`, `enabled=0` an, erst `+ Pool`/`pool:true` (oder ein manuelles
  Modell) macht sie routbar. Gewicht 0 pausiert ein Pool-Modell, entfernt es
  aber nicht; Entfernen setzt `pool=0` und behält Preis/Kontext für ein
  Re-Add; ein Re-Add startet mit Gewicht 1. Template-Modelle waren zu A.10
  noch implizit im Pool; A.11 entfernt diese Sonderbehandlung. `enabled` ist abgeleitet
  (`pool && !stale && weight > 0`), der Router filtert `pool`, `stale` und
  Gewicht statt eines zweiten Schalters. Die Migration übernimmt alle
  manuellen Einträge (auch pausierte) und per Fetch gefundene Modelle mit
  einem vom Default abweichenden Gewicht in den Pool — das war die einzige
  Auswahl des alten UI; unveränderte Fetch-Massenware beginnt als Kandidat.
  Ein geleertes Gewichtsfeld sendet keine 0, sondern stellt den Wert wieder
  her und meldet das.
  UI: getrennte Zonen „im Pool" und „verfügbar", Free jeweils eigene Gruppe,
  `+ Pool`/`×` je Zeile, Gewichtsfeld nur im Pool, manuelles Hinzufügen sichtbar
  über der Liste, Filter rendert statt Zeilen zu verstecken; keine Inline-Styles
  mehr für die Pool-Zeilen. Kein stiller Default-Fallback: der Orchestrator
  bricht ohne Pool-Treffer mit `kein routbares Pool-Modell` ab; ein explizites
  `job.model` pinnte damals (A.11: nur noch im Pool); der Provider-Fallback nimmt nur routbare
  Pool-Modelle. Eine Provider-Aktivierung mit Katalog-ID legt das Modell in den
  Pool; ein pausiertes Pool-Modell meldet `routable:false`. Die Pool-Zahl im
  Fetch-Toast zählt wie die UI nur echte Pool-Modelle.
  Nachweis: `npm run test:models` (54 Checks, u. a. Migration aus dem alten
  Schema, Kandidat nicht geroutet, leerer Pool ohne Route, Fallback überspringt
  pausierte Provider, Auswahl per Gewicht, Re-Add, Entfernen behält
  Katalogpreis, stale, blockierter Job bei leerem Pool) und
  `npm run test:models:ui` (33 Checks, u. a. Fetch füllt nur „verfügbar",
  `+ Pool` wählt aus, Router ignoriert Kandidaten, Entfernen/Pausieren/Re-Add,
  Stale, Filter, sichtbares manuelles Formular, leeres Gewichtsfeld und
  übereinstimmender Zähler).

- [x] **A.11 Template-Modelle sind normale Kandidaten (Korrektur zu A.10):**
  `applyCatalog` zwingt kein Template-Modell mehr auf `pool = true`; ohne
  Katalogzeile startet es als Kandidat mit `pool = false`/`enabled = false`.
  `POST /api/config/models` akzeptiert `pool: false` auch für Templates,
  `POST /api/config/models/remove` nimmt sie über den normalen Pool-Pfad
  heraus (kein Gewicht-0-Ersatz), und `pool: true` sowie die
  Provider-Aktivierung legen sie wieder in den Pool. `isRoutableModel()`
  verlangt explizit `pool === true`; der Router routet nur noch tatsächlich
  ausgewählte Pool-Modelle. Bestehende Katalogzeilen und Gewichte bleiben
  erhalten; unbewählte Templates bleiben als Kandidaten sichtbar. Eine frische
  DB startet leer; eine Bestands-DB bekommt die früher impliziten Templates
  einmalig über `template_pool_seed` als normale, danach abwählbare
  Katalogzeilen materialisiert.
  Nachweis: `test:models` 62/62 (Template add/remove/readd über die echte
  Settings-API inklusive direktem `pool:false`, idempotentem Remove, Fetch
  liefert 0 Pool-Modelle, Bestands-Migration setzt die Template-Startauswahl
  und ein Old-Main-Remove überlebt den Neustart, ein Pin außerhalb des Pools
  und ein unbekanntes Pin-Modell liefern keine Route), `test:models:ui` 35/35
  (Template +Pool/Remove im Drawer), `test:routing` 32/32,
  `test:capabilities` 37/37, `test:hooks` 49/49, `e2e` 80/80,
  `test:idle-channel` 44/44, `test:missions` 20/20; E2E-/Routing-Fixtures
  wählen ihre Stub-Modelle jetzt explizit in den Pool.

## Schwarm-Auswahl und persistenter Orchestrator

- [x] **`/swarm` kann den Orchestrator explizit als Wurzel starten.**
  `role:"orchestrator"`, `orchestrator:true` und der bestehende Alias
  `hierarchical:true` legen einen echten Orchestrator-Job in der Session an;
  die flache Batch-Variante bleibt ohne diesen Marker unverändert. Der Job
  durchläuft `ensureAgent()`/`runJob()` und hinterlässt eine persistente
  `agentId`, keinen bloßen Prompt-Kontext.
- [x] **UI-Auswahl enthält den Orchestrator und schickt ihn mit.** Der
  Schwarm-Knopf ist im Default-Einstieg sichtbar; die Rollenauswahl zeigt
  `orchestrator`, und der Handler sendet `{goal, role}` an `/swarm`. Im
  externen Modus bleiben die flachen Rollen als API-Pfad erreichbar.
- [x] **HTTP-/Persistenznachweis:** `npm run test:sessions`,
  `session.api.swarm_orchestrator_job` und
  `session.api.swarm_orchestrator_agent` grün; der Root-Job ist `complete/0`,
  seine `agentId` gehört zu einer aktiven Orchestrator-Instanz. Log:
  `/tmp/agent-factory-swarm-sessions-4.log`; zusätzlich prüfen
  `swarm_orchestrator_run` den `agent.run`-Trace,
  `swarm_orchestrator_child` den delegierten `department-manager` und
  `swarm_orchestrator_bool` den booleschen Alias sowie
  `closed_rejects_orchestrator` den geschlossenen Session-Fall.
- [x] **UI-Klickpfad im Docker-Fall:** `docker-user-ui-router` prüft Sichtbarkeit,
  Rollenoption, einen geleerten Rollen-Select und einen echten Klick mit Dialog:
  die API-Antwort enthält genau einen Orchestrator-Job,
  `policy.orchestrator=true` und eine persistente `agentId`. Standardlauf
  `/tmp/agent-factory-swarm-standard-3.log`, Exit 0.
- [ ] **Grenze:** Der Nachweis läuft mit dem lokalen Stub, nicht mit einem
  echten Modell; die autonome Delegationsentscheidung des Orchestrators ist
  damit nicht neu bewiesen. Kein Live-Key im Testlauf.

## Auftrag dieser Runde

- [x] **Orchestrator-Batch per Tool statt nur über `/swarm`.** Managerrollen
  haben `dispatch_jobs` als echtes Agenten-Tool; 1–12 Kindjobs werden in einem
  Aufruf atomar eingereiht. `dispatch_job` bleibt als Einzelaufruf erhalten.
  Nachweis: Feature-Commit `e1541ea`, `factory/lib/dispatch.mjs`,
  `factory/test/hierarchy.mjs`, Docker-Fall
  `docker-user-orchestrator-batch-tool`.
- [x] **Modul-Redesign/Synergie, bewusst klein geschnitten.** Kein zweiter
  Queue- oder Schwarm-Pfad: Hierarchie, Parent-/Session-/Rollenprüfung, Dedupe
  und Max-12 liegen zentral in `factory/lib/dispatch.mjs`; Einzel- und Batch-Tool
  nutzen denselben `enqueueBatch`-Guard und dieselbe `BEGIN IMMEDIATE`-
  Transaktion wie der Nutzer-Schwarm. Das doppelte Tool-Schema wurde auf eine
  gemeinsame Eingabe zusammengeführt; Rollen-Prompts, Missionstext und Skill
  nennen beide Werkzeuge. Nachweis: `factory/lib/tools.mjs`,
  `factory/lib/orchestrator.mjs`, `factory/roles/*.txt`,
  `factory/server.mjs`, `factory/lib/mission.mjs`,
  `skill/factory-daemon/SKILL.md`.
- [x] **Drei Audit-Runden, jeweils allein und sequenziell.** Fixe daraus:
  Planung/Dedupe/Cap in die Insert-Transaktion gezogen, Same-Batch-Metadaten
  korrigiert, Parent-Rolle und Session-Status geprüft, interner
  Transaktionshelfer gekapselt, Tool-Schema zusammengeführt, operative Prompts
  und Skill nachgezogen. Nachweis: `batch_parallel_cap`, `batch_cap_exact`,
  `batch_rollback`, `batch_duplicate_metadata`, `batch_parent_role`,
  `batch_closed_dedupe`, `batch_prompt` in `factory/test/hierarchy.mjs`.
- [x] **Verifikationsläufe.** `npm test` nach allen Fixes:
  `/tmp/agent-factory-dispatch-standard-4.log`, Exit 0,
  die nativen Teile und die Docker-Fälle grün; der Docker-Batch-Fall
  lief mit `session=45510c root=866f48 kinder=2`. Zusätzlich
  `npm run test:hierarchy` aus dem cleanen Arbeitsbaum, Exit 0.
- [ ] **Verbleibende Grenze, kein versteckter Erfolg.** Der Docker-Batch-Fall
  setzt `STUB_BATCH_ROLE` und erzwingt damit den `dispatch_jobs`-Aufruf; belegt
  sind Tool-Ausführung, Parent-/Session-Persistenz und Job-Erfolg, nicht die
  autonome Modellentscheidung. Ein Live-Modelllauf, der den Batch aus Prompt und
  Schema selbst wählt, fehlt weiterhin.

## Self-Improvement bei Blockern (A-D umgesetzt, Grenzen dokumentiert)

- [x] **Root Causes untersucht und gegen den Code geprüft.** Die Blocker waren
  keine Prompt-Lücken, sondern fehlende Rechte bzw. bewusste Grenzen:
  `test-agent` hatte nur `read_file`/`list_dir`/`search_code`; `basher` verwies
  auf ein nicht existierendes `run_command` (gleichartiger Widerspruch, im
  selben Lauf korrigiert; nicht Teil der vier, aber dieselbe Fehlerklasse); der Editor darf schreiben, aber
  `/project` und `/workspaces/W` sind im Container `read_only`; `releaseJob`
  hängt nur `approvals` an und `freshApprovalNote` schiebt sie als Prompt-Notiz
  in den Loop; der Contract-Loop macht die konfigurierten zwei
  Korrekturversuche und beendet danach mit `invalid_contract`/Exit 95. Es gibt keinen
  automatischen Requeue; die Reparatur ist seit diesem Schnitt ein explizites
  Manager-Werkzeug. Nachweis: `factory/lib/tools.mjs`,
  `factory/docker-compose.yml`, `factory/lib/orchestrator.mjs`,
  `factory/lib/board-context.mjs`, `factory/lib/mission.mjs`.
- [x] **Test-Agent (A):** `run_test` ist ausschließlich für `test-agent` und
  ausschließlich nach Job-Freigabe `test-exec` verfügbar. Erlaubt sind nur
  `node-check` und `node-test` mit relativer Datei unter `test/` bzw.
  `*.test.*`; kein Shell und keine freien Kommandos. `node-test` läuft in einer
  Workspace-Kopie ohne `.env`, Secrets, Git-Historie, DB und `node_modules`,
  mit Node-Permission-Sandbox und leerem Provider-Env. `hierarchy` belegt
  Freigabe-Ablehnung, `node-check`, Sandbox-Lauf und Rollen-Ablehnung.
- [x] **Editor im Container (B):** `E` ist ein separater, explizit mit `|rw`
  registrierter Mount (`factory/workspaces/edit` → `/workspaces/edit`); `W` und
  `/project` bleiben read-only. `workspaces.mjs` akzeptiert `|rw` nur bei
  nachweislich nicht read-only Mount und bietet keinen stillen Fallback.
  `hierarchy.editor_writable_workspace` schreibt real in den Workspace.
- [x] **Freigabe im Schwarm (C):** Manager haben `release_job`; es akzeptiert
  nur direkte Kinder derselben Session, nur aktive Jobs und `test-exec` nur für
  `test-agent`. `POST /api/jobs/:id/release` bleibt der Main-Agent-Kanal.
  `hierarchy.release_*` belegt Ablehnung fremder Kinder und erfolgreiche
  Freigabe inklusive anschließendem `run_test`.
- [x] **Contract-Reparatur (D):** `repair_job` legt für ein fehlgeschlagenes
  direktes Kind einen neuen Job mit `replaces_job_id` an; der Fehlversuch
  bleibt sichtbar. Es gibt weiterhin **keinen automatischen** Requeue und
  keinen Contract-Repair ohne Manager-Entscheidung. `hierarchy.repair_*` belegt
  Reparatur und Ablehnung eines nicht fehlgeschlagenen Jobs.
- [x] **Kein automatischer Reparatur-Loop.** Die Reparatur bleibt explizit:
  Manager entscheiden per `release_job`/`repair_job`; die Runtime retryt weder
  Testläufe noch Contracts von selbst. Der Pipeline-Runner kompensiert den
  Test-Agenten weiterhin extern, wo kein Manager-Tool beteiligt ist.
- [x] **Doku und Prompts auf den neuen Rechte-Stand gezogen.** `test-agent.txt`
  nennt `run_test` und `test-exec`; `editor.txt` nennt `E` statt eines falschen
  Schreibversprechens gegen `W`; Manager-Prompts nennen `release_job` und
  `repair_job`. README und `factory/README.md` beschreiben Scope, Sandbox und
  die verbleibenden Grenzen. Der Docker-Stub selbst erteilt weiterhin keine
  Freigabe und belegt damit keinen autonomen Reparaturlauf.
- [x] **Entscheidung und Umsetzung.** Die Freigabe für (A) sandboxed Test-Exec,
  (B) den beschreibbaren Editor-Workspace, (C) das Manager-Freigabetool und
  (D) den Contract-Repair-Job wurde erteilt und in diesem Schnitt umgesetzt.
  Die bewusste Grenze bleibt: keine allgemeine Shell, kein automatischer
  Reparatur-Loop, keine Freigabe für tiefer liegende Rollen.
- [x] **Verifikation des Schnitts.** `npm run test:hierarchy` grün,
  darunter `run_test_requires_approval`, `run_test_sandbox`,
  `run_test_secret_isolated`, `editor_writable_workspace`, `release_child`,
  `release_enables_test`, `repair_child` und `repair_not_failed`.
  `npm test` war im damaligen Lauf grün; `docker compose config --quiet` Exit 0. Der
  Delegationstest war damals separat grün (Restart/Idle-Wake/Limit), ist im letzten
  Einzellauf aber rot (Provider-Kontingent, siehe offener Punkt).

## Standardlauf nach UI-/Gate-Batch (2026-12-06)

Kommando: `npm test` (06.12.2026, am Stück). Das Gate ist um `session-api`,
`idle-channel`, `mission` und `delegation-loop` erweitert; die native Summe rechnet
`factory/test/verify.mjs` selbst und nennt die Lücke beim Namen
(`SUMMARY native_expected=… PASS=… FAIL=… not_run=…`).

- **Exit 0, 758 PASS / 2 FAIL, native Erwartung 768, `not_run=8`.** Die zwei FAIL-Zeilen
  und die acht nicht gelaufenen Prüfungen haben **eine** Ursache, und sie wird vor dem
  Lauf geprobt statt aus dem Fehlschlag geraten:
  - `release.branch_binding` — `gh` fehlt (`spawnSync('gh',['--version'])` liefert ≠ 0).
  - `release-api` 6/15 — Chromium/Playwright fehlt (`chromium.executablePath()` existiert
    nicht); die Suite bricht ohne FAIL-Text ab, daher die acht fehlenden PASS-Zeilen.
  `verify.mjs` schreibt dafür `GATE pass_with_environment_gaps: release (gh fehlt),
  releaseApi (Chromium/Playwright fehlt)` und liefert Exit 1, sobald ein Fehlschlag
  **nicht** durch eine geprobte Voraussetzung gedeckt ist (`GATE fail: <Teile>`).
- **`rotation.429-fallback-persisted` war kein Ledger-Regress, sondern eine veraltete
  Testannahme.** Der 429 ist ein Fallback **innerhalb desselben Jobs** (der Job endet als
  `agnes`), es gibt keinen `replaces_job_id`-Nachfolger und keinen NVIDIA-Job. Die alte
  Forderung `nvidia.failures >= 1` war die Versuch-Zählung aus der Zeit vor S4 und
  widersprach `live.scores_jobs_only` (`factory/test/routing-live.mjs:230`). Jetzt gilt die
  Doktrin: NVIDIA darf weder als Fehlschlag noch als Lieferung gescort werden
  (`failures === 0`), der 429 selbst bleibt über den Trace `routing.fallback`
  (von `nvidia`, nach `agnes`, Grund `rpm_limit`) bewiesen. Keine Prüfung gelöscht; die
  429-Abdeckung ist präziser lokalisiert als vorher. Einzeln: `FACTORY_TEST_CASE=7 node
  factory/test/rotation.mjs` → PASS.
- Gate-Umfang: `session-api` 32/32, `idle-channel` 44/44, `mission` 20/20,
  `delegation-loop` 39/39, `ledger` 11/11, `auth` 17/17, `mission-markers` 16/16,
  `rotation` 9/9, `gate` 26/26, `job-input` 18/18, `release-approve` 13/13.
- **P1-Batch (Auftrag C, Gate-Härte, 2026-12-06):** `evidenceProblem`
  (`factory/lib/domain/contract.mjs:101`) winkt ohne Arbeitsbaum nicht mehr durch
  (`Evidenz nicht pruefbar: kein Arbeitsbaum`), verlangt eine Zeilennummer (String wie
  Objekt), prueft mit `realpathSync` auf Basis und Datei gegen Symlink-Ausbruch und lehnt
  Verzeichnisse ab (`statSync().isFile()`). `stageGate` (`mission.mjs`) benutzt dieselbe
  `WARNING_STRICT_STAGES`-Menge wie `treeState`, `harden` verkauft keine Warnung mehr als
  Abnahme. Rot-Beweis: alter `contract.mjs`-Stand → 6 FAILs genau der neuen Faelle, alter
  `stageGate`-Hunk → `stage.harden_warning_rejected` rot; danach 26/26. Folge, bewusst:
  eine Mission **ohne** gebundenen Workspace kann `implement`/`harden`/`final-gate` nicht
  mehr abnehmen — die Missionstests binden jetzt einen echten Workspace, statt die Regel
  zu umgehen.
- **P1-Batch (Auftrag D, Release-Pfad, 2026-12-06):** `POST /api/releases/:id/approve`
  ist ueber echtes HTTP abgedeckt (`factory/test/release-approve.mjs`, 13/13): unbekannte
  ID 404, ohne Token 403, fremder Origin 403, Erfolg 200 mit echtem Push (Remote 1 → 2),
  Doppel-Approve 200 ohne zweiten Push und mit stabilem `completedAt`. Die Form-Caps
  liegen jetzt in `factory/lib/domain/job-input.mjs` und gelten fuer die HTTP-Tuer
  **und** `enqueueBatch` (`orchestrator.mjs:1473`) — intern ueberlanger Task oder
  Array-Context endet als `bad_request` ohne Job-Zeile (`job-input` 18/18). Die
  Session-Existenzpruefung bleibt bewusst Tuer-Policy.
- **In diesem Lauf erledigt (mit Testbeleg):** UI-Wahrheit — „Ruhestand“ nur noch
  `retired` (`graph` 22/22, `models:ui` 35/35, `e2e` 80/80), Graph zeichnet einen
  deklarierten Knoten nicht mehr als `active` (`graph` 22/22), Release-Panel zeigt einen
  Fehlerzustand statt einer leeren Liste, Pool-Save setzt das Feld nach 400/403 zurück
  und akzeptiert nur noch Dezimalzahlen (`models:ui` 35/35), Panel-Hint nennt
  `rejected/attempts`. Ledger: `replaces_job_id` zählt nur eine echte Reparatur desselben
  Modells, ein Fallback auf eine andere Route bleibt als Provider-Signal stehen
  (`ledger` 11/11). API: `too_large` → 413, `GET /api/trace` und `/api/config`
  tokenpflichtig bei exponierter Bindung, `trace()` ohne unhandled rejection, MCP sendet
  den Token (`auth` 17/17). Release: `markMissionBlocked`/`markMissionWaiting` mit CAS und
  `stage_index` aus `MISSION_STAGES`, `runPendingRelease` liest den Stand nach dem
  Snapshot neu und hat ein Retry-Budget (`mission-markers` 16/16, `release-lock` 10/10).
- **Ehrliche Grenze:** ohne `gh`, Chromium und Docker sind drei Beweisarten nicht
  gefahren: das echte `gh`-Push-Verhalten, die Release-API im Browser und alle acht
  Containerfälle (`SKIP docker_e2e`, 0 Artefakte in `docs/evidence`). Exit 0 heißt hier
  „nichts Rotes außerhalb der geprobten Umgebungslücken“, nicht „alles gelaufen“.

## Ein Standardlauf, ein Ergebnis (historisch, Stand vor S1)

Kommando: `npm test` (06.12.2026, am Stück, Exit 0)

- [x] **395 PASS / 0 FAIL (überholt; aktuelle Zahl im Abschnitt darüber).** Teile: Hooks 49, Domäne 14, Release 20, Release-API 15, E2E 80, Modell-Pool 62, Modell-Pool-UI 35, Patch-Engine 67, Graph 15, Patch-API 22, Rotation 9/9, Selbsttests 7. Der Pre-Push-Hook fährt genau diesen Lauf.
- [x] **Vor dem Lauf reparierte Fixtures, nicht Runtime:** `origin/main` war an dieser Stelle rot (6 FAIL). Die Rotation legte Mistral-Modelle nicht in den neuen expliziten Modell-Pool und lud den Provider-Cache nach dem Seed nicht neu; der 429-Fall baute seinen Pool nicht über die API auf. Beides ist jetzt Fixture-Arbeit und im Lauf unten belegt, nicht durch einen Runtime-Sonderweg übertüncht.
- [x] Domänenschicht grün: Contract-Validierung, Schwarm-Policy/-Tasks und Event-/Session-Zustand.
- [x] E2E grün, inklusive `tools.symlink_escape`, `workspace.reason_code` und `contract.v1_accept_v2_reject`.
- [x] Rotation: alle Fälle tatsächlich ausgeführt (`routing-hot-peak-pinned`, `routing-provider-model-candidates`, `hierarchy-dedupe-second-level`, `mission-stage-handoff-and-gate`, `daemon-http-session-mission`, `session-budget-rebudget`, `compression-rebudget`, `429-fallback-persisted`, `mission-blocked-child`).
- [x] Docker-Nutzerfälle und der Leer-Katalog-Fall sind im separaten Containerlauf vorgesehen (`npm run test:docker:all`, lokal und freiwillig); in diesem Lauf standen sie ehrlich als `SKIP docker_e2e`, nicht als grün.
- [x] Gezielte Grenzprüfung: `/tmp/agent-factory-blocker-hierarchy-4.log`, `Hierarchie-Pruefungen grün`; `test_agent_readonly`, `test_agent_prompt`, `test_agent_write_rejected` und `basher_prompt` bestehen.
- [x] Retry-Semantik im bestehenden E2E-Fall `contract.v1_accept_v2_reject` zusätzlich geprüft: `contract-v2` erzeugt mehrere `job.contract`-Events (Initiallauf plus konfigurierte Korrekturen) und endet danach mit Exit 95. Damit ist die korrigierte README-Aussage verhaltensbasiert belegt, ohne einen neuen Testfall zu zählen.
- [x] Der Standardlauf pinnt die Fälle nur über die vorhandenen `FACTORY_TEST_CASE`- und `FACTORY_DOCKER_E2E_CASE`-Pfade. Die bestehende Docker-Rotation bleibt unverändert; die manuellen Fälle sind aus der ungepinnten Rotation ausgeschlossen. Fall-IDs, Compose-Projekte und Ports der bestehenden Fälle wurden nicht umdefiniert.
- [ ] Offene Testgrenzen (nicht Teil von `npm test`/Pre-Push): `test:missions` liest den Diff des echten Repos und ist nach einem cleanen Commit ohne eigenes Fixture rot; `test:delegation` ist am Basisstand ebenfalls rot (Pool-Fixierung, `FACTORY_MODEL` ist Präferenz statt Pin) und `factory/test/mission.mjs` bricht auf Windows an `new URL(...).pathname` (`/C:/` plus `%20`). Beides ist patchunabhängig und vor einem Gate-Einbau zu isolieren.

### Der neue Fall: Orchestrator-Tool-Batch

- [x] Die frühere Grenze „Batch nur über `POST /api/sessions/:id/swarm`“ ist
  aufgehoben: Managerrollen haben jetzt zusätzlich `dispatch_jobs` als echtes
  Agenten-Tool. Ein einzelner Tool-Call legt 1–12 Kindjobs an; der Nutzer-Schwarm
  bleibt der getrennte API-Pfad.
- [x] Gemeinsamer Dienst `factory/lib/dispatch.mjs` statt Logik im Tool-Handler:
  Hierarchie, Manager-Gate, Parent-/Session-Bindung, Rollenprüfung, Dedupe und
  Max-12 liegen an einer Stelle. `dispatch_job` und `dispatch_jobs` rufen denselben
  Dienst auf; der Batch nutzt `enqueueBatch()` und damit dieselbe Queue wie `/swarm`.
  Parent-Prüfung, Dedupe, Max-12 und Inserts laufen im selben
  `BEGIN IMMEDIATE`-Guard; zwei parallele Batches können den Deckel nicht
  gemeinsam überschreiten.
- [x] Atomarität ist getestet, nicht nur behauptet: Ein Batch mit einem gültigen
  und einem ungültigen Eintrag wird vor dem ersten Insert abgewiesen; die Zahl der
  Kindjobs bleibt vor/nach dem Fehler gleich. Die Direktprüfungen stehen in
  `factory/test/hierarchy.mjs` (`batch_dispatch`, `batch_persisted`,
  `batch_dedupe`, `batch_reject_atomic`, `batch_reject_role`,
  `batch_parent_session`, `batch_parent_unknown`, `batch_parent_role`,
  `batch_duplicate_metadata`, `batch_parallel_cap`, `batch_cap_exact`,
  `batch_cap_reject`, `batch_rollback`, `batch_closed_session`,
  `batch_closed_dedupe`, `batch_terminal_parent`, `test_agent_readonly`,
  `test_agent_prompt`, `test_agent_write_rejected`, `basher_prompt`). Der Parallel-Test startet zwei
  7er-Batches auf denselben Parent: genau einer gewinnt, der andere wird abgewiesen,
  es bleiben 7 Kinder. Der Rollback-Test lässt den zweiten Insert per DB-Trigger
  scheitern und beweist, dass der erste Insert zurückgerollt wird; 12 Kinder sind
  erlaubt, das 13. wird abgewiesen.
- [x] Die Parent-Bindung prüft jetzt auch die **gespeicherte** Rolle des Parents
  gegen die aufrufende Rolle; ein Orchestrator kann keinen team-lead-Parent
  derselben Session als eigenen Parent ausgeben. Der Session-Status wird auch
  für reine Dedupe-Batches geprüft, damit ein already-existing-Job nicht auf
  einer geschlossenen Session durchrutscht.
- [x] Doppel-Einträge im selben Batch sind eindeutig: der neu angelegte Job
  meldet `deduped:false`, der zweite identische Eintrag `deduped:true`; beide
  tragen dieselbe ID.
- [x] Echter Modell-/Docker-Fall **`docker-user-orchestrator-batch-tool`**: Der
  Orchestrator ruft im Modellloop `dispatch_jobs` mit zwei Kindern auf; beide
  department-manager-Jobs werden mit `parentId` und derselben Session persistiert
  und enden `complete`/Exit 0. PASS aus dem Standardlauf:
  `session=45510c root=866f48 kinder=2`.
- [x] `dispatch_job` bleibt rückwärtskompatibel (Rückgabe weiterhin ein Objekt);
  `dispatch_jobs` liefert `{jobs, count, created}`. Beide sind nur für
  `orchestrator`, `department-manager` und `team-lead` sichtbar.
- [x] Doku aktualisiert: Root-README und `factory/README.md` beschreiben Einzel-
  und Batch-Tool, atomare Validierung, Parent/Session, Dedupe, Max-12 sowie den
  achten Docker-Fall; die Rollen-Prompts und `skill/factory-daemon/SKILL.md`
  nennen jetzt beide Delegationswerkzeuge; der Standardlauf führt beide aus.

### Der neue Fall: Mehrturn-Routing-Fallback

- [x] Fall-ID: **`docker-user-multiturn-routing-fallback`** (neu, keine der neun
  Rotations-IDs und keiner der fünf bisherigen Docker-Fälle).
- [x] Eigener Port und eigenes, pro Lauf erzeugtes Compose-Projekt
  `agentfactory-e2e-*`; Aufräumen über denselben `finally`-/Watchdog-Pfad wie die
  bestehenden Fälle.
- [x] Kommando im Standardlauf:
  `FACTORY_DOCKER_E2E_CASE=docker-user-multiturn-routing-fallback` innerhalb von
  `npm test`; kein isolierter Unit-Test, kein Router-Mock.
- [x] Echter Ablauf: eine Session, zwei Jobs in derselben Session. Bevorzugter
  Provider ist NVIDIA; der Host-Stub liefert für dessen Authorization-Key einen
  echten HTTP-429. Der echte Router wechselt im selben Turn auf Agnes.
  Turn 2 derselben Session läuft ebenfalls auf Agnes; dort ist der Grund
  `keys_busy` (Key-Cooldown nach dem 429), ebenfalls eine echte Router-Entscheidung.
  Beide Jobs enden `complete` mit Exit 0.
- [x] PASS-Zeile aus dem erneuten Standardlauf nach der DB-Bereinigung:
  `PASS  docker_e2e.docker-user-multiturn-routing-fallback — session=db13a0 turns=2 providers=nvidia->agnes reasons=rpm_limit+keys_busy jobs=c35e17+9016fd`
  (Screenshot im Lauf erzeugt; `factory/test/.tmp` danach entfernt).
- [x] API-Beleg pro Turn aus `/api/trace`: `routing.model` mit Provider NVIDIA,
  `routing.fallback` von `nvidia` nach `agnes` mit `grund:"rpm_limit"` (Turn 1)
  bzw. `grund:"keys_busy"` (Turn 2), `routing.pick` für Agnes und
  `routing.done` mit Provider Agnes/Status 200. Beide Job-IDs sind im Trace.
  Turn 1 verlangt zusätzlich einen echten `routing.rotation`-Event mit
  `provider:"nvidia"` und `status:429`; der 429 ist damit direkt belegt, nicht
  nur aus `rpm_limit` abgeleitet.
- [x] UI-Beleg: Routing-Filter im echten Browser geöffnet; der sichtbare Strom
  enthält pro Turn eine eigene `routing.fallback`-Zeile mit derselben Job-ID,
  `nvidia->agnes` und dem jeweiligen Grund (`rpm_limit` bzw. `keys_busy`). Die
  Anzeige wurde dafür um `grund` sowie Provider-/Nach-Provider ergänzt, statt
  Routing nur als nackten Event-Namen zu zeigen.
- [x] Der Fall lief tatsächlich im selben Standardlauf wie die bestehenden
  Produktprüfungen; er ist nicht nur registriert. Der aktuelle Standardlauf
  führt ihn zusammen mit dem neuen Contract-Fall in `docker=8/8` aus.

### Der neue Fall: Contract v1 akzeptiert, v2 abgewiesen

- [x] Fall-ID: **`docker-user-contract-v1-v2-routing`**; eigener manueller
  Docker-/UI-Fall, im Standardlauf gepinnt, eigene Session und zwei echte Jobs.
- [x] Echter Nutzerpfad: `/api/sessions` anlegen, Job v1 mit `CONTRACT-V1`
  anlegen, warten; danach Job v2 mit `CONTRACT-V2` in derselben Session. Der
  Host-Stub injiziert für NVIDIA einen echten HTTP-429; der echte Router wechselt
  auf Agnes. Kein Router- oder Contract-Mock.
- [x] v1: `state=complete`, `exit=0`, `contract.version=1`, Provider Agnes,
  Modell `agnes-2.5-flash`. v2: `state=complete_with_errors`,
  `status=invalid_contract`, `exit=95`, `contract.version=2`,
  `contractError="Contract-Version 2, erwartet 1"`.
- [x] Routing/Model-Router sichtbar: pro Job `routing.model` mit NVIDIA,
  `routing.pick` für NVIDIA und Agnes, `routing.fallback` `nvidia->agnes` mit
  Grund `rpm_limit` (v1) bzw. `keys_busy` (v2), `routing.done` Agnes/HTTP 200.
  Beide Jobs hängen an derselben Session; `/api/sessions/:id` meldet zwei Jobs.
- [x] UI: v1-Akte zeigt `Contract ok` und `complete`; v2-Akte zeigt
  `invalid_contract · exit 95` und wörtlich
  `Contract ungültig: Contract-Version 2, erwartet 1`. Der sichtbare
  Routing-Strom enthält für beide Job-IDs `routing.fallback` `nvidia->agnes`.
- [x] Der Fall war vor dem Gate **rot**: mit temporär entferntem
  `contract.version`-Check lief `FACTORY_DOCKER_E2E_CASE=docker-user-contract-v1-v2-routing`
  auf `FAIL … v2 state complete` (Exit 1, erwartet war
  `complete_with_errors`). Der Check wurde wiederhergestellt; der Rot-Lauf ist
  in `/tmp/contract-v2-red.log`; der finale Grün-Lauf nach dem Drawer-Race-Fix
  steht in `/tmp/contract-v2-green3.log` und im Standardlauf
  `/tmp/agent-factory-contract-v2-standard3.log`.
- [x] PASS im erneuten vollen Standardlauf:
  `PASS  docker_e2e.docker-user-contract-v1-v2-routing — session=d652bc v1=eb8700 v2=717ede providers=nvidia->agnes reasons=rpm_limit+keys_busy exit=95`
  Der Fall steht als `Fall 6/7` im selben `npm test` wie alle bestehenden Fälle.
- [x] Zusätzlicher lokaler E2E-Check derselben Grenze gegen einen echten lokalen
  Daemon (kein Unit-Test): v1 explizit, ein Legacy-Job **ohne** Versionsfeld
  und v2 explizit. Letzterer endet `exit=95`; der Legacy-Job bleibt als v1
  akzeptiert. `PASS  contract.v1_accept_v2_reject — v1=8de2e8 legacy=0a6905
  v2=6295ad exit=95`.
- [x] Live nach Rebuild und temporärem Stub-Provider real durchlaufen:
  `v1=job-mxaa9p98-109454 complete/0/version1`, v2
  `job-mxaa9pfs-592924 complete_with_errors/invalid_contract/95/version2`,
  Gründe `rpm_limit` + `keys_busy`, Session mit zwei Jobs. Die v2-UI-Akte zeigt
  den Fehler wörtlich; der Routing-Strom zeigt beide Fallbacks. Der Stub wurde
  danach entfernt und die kanonische Live-Konfiguration ohne Override neu
  gestartet.
- [x] Die Zusage „Contract-Version 2 wird abgewiesen“ ist damit **durch
  Verhalten** belegt, nicht nur durch Code: positiver v1-Job und negativer
  v2-Job laufen im selben echten Daemon-/Docker-/UI-Pfad.

## Schema und Contract — global v1

Vor der Umstellung standen vier widersprüchliche Versionsaussagen im Baum. Das
ist der wortgetreue Ist-Stand:

```text
factory/contracts/output.json:2   "version": 2,
factory/lib/db.mjs:219            VALUES ('schema', '5')
factory/test/e2e.mjs:273          VALUES ('schema', '1')
factory/test/e2e.mjs:360          version === '5'
```

- [x] `factory/contracts/output.json`: `"version": 1`.
- [x] `factory/lib/db.mjs`: `meta.schema` ist global `'1'`.
- [x] `factory/lib/orchestrator.mjs`: `validateContract()` weist eine andere
  Contract-Version als 1 ab; die Laufzeit akzeptiert nicht mehr still v2.
- [x] `factory/test/e2e.mjs`: Der Test heißt jetzt `db.schema_v1_bootstrap` und
  prüft `schema 1`, `contract 1`, `jobs.provider` und `agent_status` im selben
  Lauf. Der Seed einer unvollständigen Legacy-DB bleibt als Bootstrap-Beweis.
- [x] Keine versionierte Migrationskette: `ensureColumn`/`CREATE TABLE IF NOT EXISTS`
  ergänzen fehlende Spalten und Tabellen idempotent. Das ist die bewusste
  Entscheidung für dieses nicht-produktive Repo, keine offene Migration.
- [x] E2E ist grün; der umbenannte Bootstrap-Test und der neue
  `contract.v1_accept_v2_reject` sind darin enthalten.

## Kompressionsarchiv — bewertet und begonnen

- [x] Inventar: die Kompressionsdateien sind erfasst (Zeitraum 2026-12-03 bis
  2026-12-04).
- [x] Die automatischen Logs sind überwiegend leer/halb (leerer Auftrag, keine
  Entscheidung, kein nächster Schritt); nur wenige narrative Dateien und ein
  inhaltlich gefüllter Auto-Sonderfall sind brauchbar.
- [x] Nutzbarkeit für Agent Factory: **nahezu null**. Keine belastbaren
  Aussagen zu `factory/lib`, `server.mjs`, UI, Schema, Contract-v1 oder Router;
  der Bestand stammt aus dem externen Where-We-Are-/Raylib-Projekt.
- [x] `factory/kompression/README.md` dokumentiert Inventar, die fünf
  kuratierten Dateien, die Nicht-Nutzung als Memory und den nächsten
  Archivierungsschritt.
- [x] `factory/MEMORY.md` und `factory/roles/post-commit.txt` verweisen nicht
  mehr auf das Archiv als aktuellen Agent-Factory-Verlauf; die fehlende
  `rollup.md` wird ausdrücklich als „sofern vorhanden“ behandelt.
- Der nächste physische Schritt ist ein externes WWA-Archiv oder eine
  Rückführung; erst nach Sicherung der Originale ist ein `rollup.md` sinnvoll.

### Belege aus genau diesem Lauf

- [x] `tools.symlink_escape`: Symlink im writable Root, im synthetischen
  W-Read-only-Kontext und der Resolver-Test mit falschem Read-only-Flag werden
  abgelehnt; zusätzlich wird gegen den echten `factory/workspaces/W`-Root ein
  Read-only-Schreibversuch abgelehnt. Außerhalb des Roots entsteht weder
  Verzeichnis noch Datei. Cleanup läuft per `finally` mit unabhängigen
  `rm`-Pfaden.
- [x] `workspace.reason_code`: fehlender Workspace liefert `nicht_erreichbar`
  ohne Host-Pfad.
- [x] `db.schema_v1_bootstrap`: `schema 1`, `contract 1`, fehlende Spalte
  `jobs.provider` und Tabelle `agent_status` werden im selben Lauf geprüft.
- [x] Leer-Katalog, echte Docker-Ausgabe:
  `PASS  docker_e2e.docker-user-workspace-empty — workspaces=[] configured=false reason=keine_konfiguration tag=SELECT optionen=1 disabled=true value=<leer> wOption=false freitext=false`
  Der Test prüft zusätzlich: `configured:false`, keine `/workspaces/`-/`/home/`-
  Pfade, kein `W`, genau ein `SELECT`-Element, keine zweite Option,
  deaktivierte ehrliche Beschriftung, kein vorgewähltes W und einen Tooltip,
  der keine feste Bindung vortäuscht.
- [x] E2E-Rotation und Docker-Fälle liefen jeweils in eigenen Prozessen und
  eigenen Compose-Projekten; der Leer-Fall hatte einen eigenen
  `agentfactory-e2e-empty-*`-Stack und einen eigenen Port.
- [x] `provider.pin_job` ist im E2E nicht zeitabhängig: Der Test wartet auf den
  tatsächlichen `routing.pick`, bevor er den Provider wechselt.

## Reste und Arbeitsbaum nach dem Lauf

- [x] Keine `agentfactory-e2e-*`-Container (`docker ps -a` leer für den Filter).
- [x] Keine `agentfactory-e2e-*`-Volumes (`docker volume ls` leer für den Filter).
- [x] Keine Override-Dateien, Symlink-/`.tmp`-Fixtures, Stub-Prozesse oder Locks.
  Die vier UI-Screenshots des Laufs wurden nach der Prüfung entfernt; es bleibt
  kein `factory/test/.tmp` zurück.
- [x] Die W-Fixture ist versioniert und der Arbeitsbaum ist clean:
  `factory/workspaces/W/README.md` und `factory/workspaces/W/WORKSPACE_MARKER.txt`
  sind getrackt; `git status --short` zeigt keine W-Zeile mehr.
- [x] Keine echten Provider-Schlüssel in Dateien hinzugefügt; die beiden
  Test-Token im Stub sind bewusst ungültige Fake-Werte. Der verifizierte Stand
  ist veröffentlicht; ein echter Provider-Key bleibt außen vor.

## Live-Instanz

`http://127.0.0.1:7717` wurde nach dem neuen Quellstand mit
`docker compose -f factory/docker-compose.yml up -d --build --force-recreate daemon`
neu gebaut (Exit 0) und danach geprüft:

- [x] Health: `{"ok":true,"pid":7,"port":7717,"db":"/data/factory.db","source":"docker"}`.
- [x] `/api/workspaces`:
  `{"workspaces":[{"id":"W","label":"W","readOnly":true,"available":true}],"configured":true,"defaultRoot":"/project"}`.
- [x] DOM: `#workspace` ist ein sichtbares `SELECT` mit den Optionen
  `— Standard /project —` (Wert leer) und `W · read-only` (Wert `W`,
  nicht deaktiviert, nicht vorausgewählt).
- [x] Session: `session-mxa5caqy-cd9495`, `workspace:"W"`, `state:"active"`,
  Projekt `W`.
- [x] DB-Metatabelle im Container: `schema=1` nach dem Rebuild ausgelesen.
- [x] Finaler Rebuild nach dem Contract-Gate: Exit 0; Health und Workspace-API
  kommen aus dem laufenden Docker-Container, nicht aus einem lokalen Node-Prozess.
- [x] Live-v1/v2-Flow: v1 `job-mxaa9p98-109454` (`complete/0`, Version 1),
  v2 `job-mxaa9pfs-592924` (`complete_with_errors`, `invalid_contract`, Exit 95,
  Version 2), beide auf Agnes, Fallback-Gründe `rpm_limit` und `keys_busy`.
- [x] Live-UI: v2-Akte zeigt `Contract ungültig: Contract-Version 2, erwartet 1`;
  der Routing-Strom enthält für beide Job-IDs `routing.fallback nvidia->agnes`.
- [x] Dafür wurde temporär ein lokaler Stub-Provider per Compose-Override
  verwendet, keine echten Provider-Schlüssel. Stub, Override und `.tmp` sind
  entfernt; die kanonische Live-Konfiguration wurde ohne Override neu gestartet
  (Health `source=docker`).
- [x] Die beiden Live-Testjobs und die Test-Session wurden aus der kanonischen
  DB entfernt; `nvidia#key#0` wurde auf den Vorher-Zustand
  (`learnedLimit:40`, `err:0`) zurückgesetzt. Der aggregierte
  `model_scores`-Zähler bleibt als nicht sauber rückrechenbarer Testrest offen;
  die Job-/Trace-Belege stehen in den Logs und in diesem Todo.

### Live-DB-Backup und bereinigter Testrest

- [x] Vor jedem Eingriff wurde ein konsistentes SQLite-Backup außerhalb des
  Repos angelegt: `/tmp/agent-factory-live-20261205-121643.db`,
  SHA-256 `f339e956d60881d12c6d3a213f9ab57cfaffd32cef6ddfe4a840b3fb1847f4d6`,
  `PRAGMA integrity_check=ok`.
- [x] Die Test-Statuszeile für `thinker` mit
  `job-mxaa9pfs-592924`/„Docker-E2E: thinker hat den Auftrag abgeschlossen“
  wurde entfernt. `/api/agents` liefert für `thinker` jetzt `status:null`;
  keine Tabelle enthält mehr die Testjob-IDs oder die Test-Session. Ein vor
  dem Test überschriebener Status ist im Backup nicht enthalten und nicht
  rekonstruierbar; die Zeile war vollständig testgeneriert. Die UI liest
  `agent.state`, nicht `status`, und bleibt mit `null` lauffähig.
- [x] `thinker` wurde von 33 Jobs/218679 Tokens auf 31/218639 zurückgeführt.
  Beleg: 31 vorhandene Jobs dieses Agenten ergeben exakt 218639 Tokens; die
  Differenz sind die zwei gelöschten Testjobs mit 40 Tokens. Die echte
  Agentenzeile und alle übrigen echten Agenten blieben unangetastet.
- [x] Der alte UI-Test-Screenshot `screenshot.png` (09:13, vor dem Live-Lauf)
  wurde entfernt; `factory/test/.tmp` existiert nicht.
- [ ] **`model_scores`-Planungszeilen bleiben bewusst stehen.**
  `planning/nvidia` (11/5/6, 64622 Tokens) und `planning/agnes`
  (6/2/4, 6670 Tokens) wurden exakt zur Testzeit aktualisiert, enthalten aber
  auch ältere echte Historie. Ihre Vektoren sind ohne Vorher-Snapshot nicht
  sauber um die Testdeltas rückrechenbar; ein pauschales Löschen würde echte
  Historie vernichten. Künftige Live-Flows laufen auf einem temporären
  DB-Volume.

## In diesem Lauf geändert

- `factory/test/docker-user-e2e.mjs`: neuer siebter Fall
  `docker-user-contract-v1-v2-routing`; v1-/v2-Job in einer Session, echter
  429-Fallback, API-/Trace-/UI-Prüfung, v2-Fehler im Drawer. Zusätzlich bleibt
  der sechste Mehrturn-Fall bestehen; beide sind `manual`, die Fünf-Fall-Rotation
  bleibt unverändert.
- `factory/test/docker-user-stub.mjs`: env-gesteuerter 429-Zweig für den
  bevorzugten Provider und ein taskgesteuerter `version:2`-Contract; kein
  Router-Mock.
- `factory/ui/app.js`: Routing-Events zeigen jetzt den Providerwechsel
  (`von->nach`) und den Grund (`rpm_limit`/`keys_busy`) im sichtbaren Strom.
- `factory/contracts/output.json` und `factory/lib/db.mjs`: Schema und
  Output-Contract global auf v1 gesetzt; keine versionierte Migrationskette.
- `factory/test/e2e.mjs`: Bootstrap-Test auf `db.schema_v1_bootstrap` umbenannt
  und um `schema 1`/`contract 1` erweitert; neuer echter Daemon-Check
  `contract.v1_accept_v2_reject` mit v1-/v2-Jobs und Routing-Events.
- `factory/lib/orchestrator.mjs`: Contract-Validator weist eine explizite
  Job-Contract-Version ungleich 1 ab; fehlende Version bleibt als bestehender
  v1-Vertrag akzeptiert (offener Punkt).
- `factory/kompression/README.md`: Archivinventar, Nutzbarkeitsbewertung und
  kuratierte Fünf-Datei-Auswahl dokumentiert; `factory/MEMORY.md` und
  `factory/roles/post-commit.txt` korrigiert. Der Post-Commit-Prompt liest im
  Fallback keinen rohen WWA-Archivstapel mehr, sondern den kuratierten Index
  und den Trace.
- `factory/test/verify.mjs`: neue Docker-ID in der Standardlauf-Liste; der
  Runner zählt und prüft sie wie die bestehenden Fälle und verlangt jetzt
  die nativen Teile und die Docker-Fälle exakt prüft.
- `factory/test/docker-user-e2e.mjs`: Ein fehlgeschlagenes `docker compose down`
  setzt jetzt `failed` und damit Exit 1, statt nur eine Zeile zu loggen; die
  Progress-Zeile eines ungepinnten Laufs zählt wieder gegen die fünf rotierenden
  Fälle, nicht gegen alle acht.
- `README.md`, `factory/README.md`: Standardlauf-Beschreibung, Docker-Fälle,
  unveränderte Fünf-Fall-Rotation und die beiden neuen manuellen Fälle
  dokumentiert.
- `todo.md`: diese aktuelle Wahrheit.

## Historisch, in diesem Lauf nicht geprüft

Diese Punkte sind echte frühere Belege, aber **nicht** Teil des oben belegten
Standardlaufs. Sie werden nicht als frisch verifiziert ausgegeben.

- [historisch] `npm run test:routing`, `npm run test:sessions`,
  `npm run test:hierarchy`, `npm run test:missions`: frühere Läufe, in diesem
  Durchgang nicht separat gestartet.
- [historisch] `npm run pipeline:docker`: früherer Exit 0, in diesem Durchgang
  nicht ausgeführt.
- [historisch] `FACTORY_DOCKER_E2E_LIVE=1` mit echtem NVIDIA-Modell: früherer
  Session-/Contract-Lauf, in diesem Durchgang nicht ausgeführt.
- [historisch] Direkte Einzelläufe der fünf alten Docker-Fälle außerhalb des
  Standardlaufs: nicht separat gestartet. Der neue Fall wurde vor dem
  Standardlauf mehrfach direkt gepinnt ausgeführt; die fünf alten Fälle liefen
  im Standardlauf.
- [historisch] Screenshot-/DOM-Prüfungen früherer UI-Läufe; der aktuelle Lauf hat
  die Live-Instanz separat per Browser-DOM geprüft. Die Screenshot-Dateien
  wurden danach entfernt.

## Offene SPEC-Punkte

- [ ] **Live-Mission mit echtem Modell und echten Kindern.** Der Standardlauf
  nutzt den deterministischen Docker-Stub; ein kompletter Sieben-Stufen-Lauf
  gegen ein echtes Modell mit echten Kindjobs ist nicht belegt. Nicht gefixt,
  weil er einen echten Provider, Budget und eine belastbare Fehler-/Kostenkontrolle
  braucht.
- [ ] **Mission-Push und PR.** Die Mission endet ohne Freigabe korrekt `blocked`;
  ein echter Push/PR mit Review-Body ist nicht ausgeführt. Nicht gefixt, weil
  dieser Commit keinen Mission-/PR-Push enthält und das Remote-/Freigabemodell
  noch fehlt.
- [ ] **Externer Agent kann den persistenten Orchestrator nicht
  claimen/ersetzen.** Sessions und Missionen sind startbar, aber ohne
  Auth-/Ownership-Schicht gibt es keinen sicheren Claim-Pfad. Nicht gefixt, weil
  das eine Sicherheitsarchitektur ist, nicht ein Testdetail.
- [ ] **Mission 3/4: adaptive Compression, Embedding/Rerank und persistente
  Office-/Projektionsschicht.** Nur Roadmap, keine Implementierung und keine
  Golden-/E2E-Nachweise. Nicht gefixt, weil das neue Domänenlogik wäre.
- [ ] **`test-agent` endet in der Docker-Pipeline weiterhin `blocked/96`.**
  Die Fähigkeit `run_test` existiert jetzt, aber der Pipeline-Stub erteilt
  keine `test-exec`-Freigabe und kein Manager ist an diesem Pfad beteiligt.
  Der Docker-Fall belegt damit weiterhin keinen echten Reparaturlauf.
- [ ] **Kein echter Provider/Key im Container-Standardlauf.** Routing,
  Persistenz und Fallback sind mit Stub deterministisch belegt, nicht die
  Qualität eines echten Modells. Nicht gefixt, weil echte Keys und Kosten nicht
  in den Testlauf gehören.
- [ ] **Post-Commit-Prompt wurde nicht mit einer echten Post-Commit-Rolle
  ausgeführt.** Der korrigierte Prompt liest den kuratierten Index statt des
  Roharchivs; dieser Commit wird manuell erstellt, ein echter Post-Commit-Agent-
  Lauf mit dem Hook wurde nicht beobachtet. Nicht gefixt, weil dafür ein
  separater Hook-/Rollenlauf nötig wäre.

## Offene DESIGN-Punkte

- [x] **Gemeinsame Domänenschicht:** `factory/shared/domain.mjs` bündelt
  Job-Zustand, Event-Klassen und Schwarm-Policy für Server und UI;
  `factory/lib/domain/contract.mjs` kapselt Contract-Parsing/-Validierung;
  `factory/lib/swarm-service.mjs` startet den Schwarm ohne HTTP und bekommt
  die Queue als Port injiziert. Der Server
  verliert die Schwarm- und Clamp-Logik, der Orchestrator das Contract-Parsing.
  `ui/app.js` besteht weiterhin aus Komposition und Interaktion; Netzansicht
  (`ui/graph.js`), Formatierung (`ui/format.js`) und die stabilen Panels
  (`ui/panels.js`) sind separat. Ein
  `test:domain`-Lauf sichert die reine Schicht.
- [x] **Domänen-Verifikation:** `npm run test:domain` Exit 0
  (Job-Zustand, Event-Klassen, Schwarm-Policy/-Tasks, Contract-Extraktion,
  Normalisierung, Validierung, Exit-Mapping). `node factory/test/e2e.mjs` grün;
  `npm test` grün, Docker im separaten Lauf. `test:sessions` prüft
  zusätzlich `session.api.closed_before_body` (kaputtes JSON auf geschlossener
  Session → HTTP 409, kein Body-Parse davor). Die UI lädt `/ui/domain.js` aus derselben
  Quelle wie der Server, ohne Kopie.
- [ ] **UI-App bleibt der größte Einzelbaustein.** Nach Graph-/Format-/Panel-Split
  ist es noch ein einzelner Kompositionsbaustein für Sessions, Drawer und Formulare.
  Eine weitere Slice-Extraktion braucht eigene UI-Regressionstests und ist
  nicht in diesem Schnitt erfolgt.
- [ ] **Doppelte Bindungsregel Server vs. UI:** `syncWorkspaceForSession()`
  bildet die serverseitige Session-/Workspace-Regel separat ab. Zwei Owner können
  auseinanderlaufen; nicht gefixt, weil zuerst ein gemeinsamer Vertrag/Test für
  beide Seiten nötig ist.
- [ ] **Duplizierter Browser-/Docker-Harness:** Browserstart, Console-/Response-
  Sammler und Teardown sind zwischen den UI-Fällen kopiert;
  `docker-empty-workspace-e2e.mjs` dupliziert zusätzlich Compose-/Watchdog-/
  Health-/Cleanup-Boilerplate. Nicht gefixt, weil ein gemeinsamer Helper die
  bestehende Fünf-Fall-Rotation und die getrennten Projekte in diesem Turn nicht
  gefährden sollte.
- [ ] **`verify.mjs` führt die Fall-IDs als eigene Liste.** Die Liste ist aktuell
  korrekt und wird pro Fall exakt geprüft, dupliziert aber die IDs aus
  `rotation.mjs` und `docker-user-e2e.mjs`. Nicht gefixt, weil eine exportierte
  gemeinsame Fallliste die bestehenden Runner-APIs ändern würde.
- [ ] **Vier Träger derselben Version.** `factory/contracts/output.json:2`,
  `factory/lib/db.mjs:221`, der Bootstrap-/Guard-Test in `factory/test/e2e.mjs`
  und die Laufzeitprüfung in `factory/lib/orchestrator.mjs` halten v1 bzw.
  „fehlend = Legacy-v1“ getrennt; ein gemeinsamer Code-Anker existiert nicht.
  Nicht gefixt, weil die JSON-Datei bewusst unabhängig lesbar bleiben soll und
  der Test eine externe Erwartung bleiben muss.
- [ ] **Docker-Runner und lokaler Runner duplizieren Client-/Szenariologik.**
  Eine gemeinsame Schicht fehlt; nicht gefixt, weil die Runner unterschiedliche
  Prozess-/Compose-Lebenszyklen haben und der Umbau eigener Regressionstests
  bedarf.
- [ ] **Der lokale `contract.v1_accept_v2_reject`-Guard dupliziert den
  Docker-Fall.** Er bleibt bewusst, weil der lokale Daemon einen schnellen,
  isolierten Fehlersignalpfad liefert; der Docker-Fall bleibt der echte
  UI-/Router-Beleg.

## Offene CORRECTNESS-Punkte

- [ ] **Contract-Gate prüft formale Felder, nicht semantische Evidenz.** Ein
  formal gültiger, inhaltlich schwacher Contract passiert. Nicht gefixt, weil
  semantische Bewertung ein eigenes Modell-/Bewertungsdesign braucht.
- [ ] **Missionstests nutzen SQL-Scaffolding statt echter Worker.** Sie belegen
  die Stufenmaschine, nicht das Verhalten eines realen Modells unter Last. Nicht
  gefixt, weil der echte Modelllauf oben als SPEC-Punkt offen ist.
- [ ] **Provider-Fallback passiert erst in `chat()`, nachdem der Prompt gebaut
  wurde.** Eine Neubudgetierung auf das Ersatzmodell ist nicht möglich. Nicht
  gefixt, weil das eine Änderung der Budget-/Prompt-Pipeline wäre.
- [ ] **Absturz zwischen `state='starting'` und Enqueue** kann eine Stufe
  dauerhaft in `starting` lassen; Orphan-Recovery deckt nur `running`-Jobs ab.
  Nicht gefixt, weil ein transaktionaler Zustandsübergang mit Recovery-Test nötig
  ist.
- [ ] **Docker-Pipeline bleibt modellabhängig/stochastisch.** Ein Modell kann
  Pflichtfelder auslassen und Exit 95 liefern; ein grüner Lauf garantiert den
  nächsten nicht. Nicht gefixt, weil das echte Modellverhalten nicht
  deterministisch garantiert werden kann.
- [ ] **`test:routing` kann unter Parallelast mit `live.lauf — fetch failed`
  flaken.** Es gibt keinen Retry-/Isolationsbeweis. Nicht gefixt, weil ein Retry
  die Fehlerursache verdecken könnte.
- [ ] **Der Pre-Push-Hook hat einen legitimen Push einmal blockiert
  (`rotation=8/9`, `PASS=142 FAIL=1`), danach lief er sechs Laeufe lang gruen
  (vier `test:rotation`, zwei volle `npm test`, ein Push).** Der Fehlschlag ist
  beobachtet, aber nicht reproduziert; ohne Reproduktion gibt es keine Ursache
  und keinen Fix. Der Hook bleibt scharf statt auf Retry gestellt — ein Retry
  wuerde genau den Flake verstecken, den man sehen will.
- [ ] **Lokaler `e2e.mjs` hat keinen Hard-Kill-Watchdog.** `finally` räumt normale
  Fehler, aber bei `SIGKILL` können Temp-Symlink-Root und lokaler Daemon liegen
  bleiben; der Docker-Pfad hat `cleanup-watch.mjs`, der lokale nicht. Nicht
  gefixt, weil der lokale Runner keinen detached Prozess besitzt.
- [ ] **Der Symlink-Test prüft den echten W-Hostpfad nur über das Editor-Flag,
  nicht über den Container-Mount.** Den Mount deckt der Docker-Workspace-Fall
  separat ab; ein echter Symlink im Container-Mount wird bewusst nicht angelegt.
  Nicht gefixt, weil das den read-only Mount während des Tests verändern würde.
- [ ] **Turn 2 des neuen Falls prüft den Cooldown-Grund `keys_busy`, nicht einen
  zweiten injizierten HTTP-429.** Der Router wird dadurch nicht gemockt, aber
  der Test belegt für Turn 2 keinen erneuten Provider-HTTP-Fehler. Nicht gefixt,
  weil ein künstliches Zurücksetzen des Key-Cooldowns den Router-Zustand
  manipulieren würde; Turn 1 belegt den echten 429.
- [ ] **Fehlende Contract-Version wird weiterhin als v1 akzeptiert.**
  `contract.version ?? schema.version` hält bestehende Jobs ohne Feld
  rückwärtskompatibel; der lokale E2E-Job ohne Feld belegt genau diese
  Akzeptanz. Eine strenge Pflichtfeld-Policy (fehlende Version = Fehler) gibt es
  nicht. Nicht gefixt, weil das eine Contract-Schema-/Migrationsentscheidung für
  alle bestehenden Jobs wäre.

## Offene QUALITY-Punkte

- [ ] **Keine Lint-/Typecheck-Stufe.** Geprüft wird mit `node --check` und den
  Testskripten; ein eigener Lint-/Typecheck-Job fehlt. **Es gibt keine CI:** `.github`
  existiert nicht (`ls -a .github`), die frühere Behauptung eines
  `.github/workflows/verify.yml` war erfunden. Pflichtgate ist der Pre-Push-Hook
  `.githooks/pre-push` (führt `npm test`), aktiviert mit `npm run hooks:install`.
  Nicht gefixt, weil dieser Turn keine neue CI-Infrastruktur einführen sollte.
- [ ] **Kein Per-Turn-Hook.** `npm test` startet den vollständigen Lauf, aber kein
  Turn-/Commit-Hook erzwingt ihn. Nicht gefixt, weil ein Hook eine eigene
  Infrastrukturentscheidung ist.
- [ ] **Screenshot-/Artefakt-Retention fehlt.** Der neue Fall schreibt einen
  Screenshot nach `factory/test/.tmp/`; nach diesem Lauf wurde der Ordner manuell
  entfernt, aber alte Läufe werden nicht automatisch rotiert oder aufbewahrt.
  Nicht gefixt, weil Retention eine Aufbewahrungsrichtlinie und Cleanup-Logik
  braucht.
- [x] **W-Fixture-Bootstrap für frische Checkouts.** Die Dateien sind mit dem
  veröffentlichten Stand versioniert; `git status` ist clean. Ein frischer
  Checkout hat den Default-Mount damit direkt.
- [ ] **Empty-Cleanup-Fehlerpfad nicht absichtlich rot ausgeführt.**
  `process.exitCode=1` ist bei fehlgeschlagenem `docker compose down -v`
  verdrahtet, aber kein Test simuliert einen Docker-Cleanup-Ausfall;
  `cleanup-watch.mjs` ignoriert den Exit-Status seines Notfall-`down`. Nicht
  gefixt, weil ein künstlicher Docker-Ausfall schwer isoliert und leicht
  falsch-positiv ist. Dasselbe gilt für den neuen `failed=true`-Pfad des
  generischen Docker-Runners: Er ist implementiert, aber nicht absichtlich rot
  ausgeführt.
- [ ] **Property-/Fuzz-Tests fehlen** für Router, Contracts und
  Missionstransitionen. Nicht gefixt, weil sie eigene Generatoren und stabile
  Fehlerorakel benötigen.
- [ ] **Rotation ist eine feste Liste von neun Fällen, kein Vollbeweis.** Sie
  deckt nicht alle Rollen-/Provider-/Fehlerkombinationen ab. Nicht gefixt, weil
  ein generativer Vollraum eigene Testfallgenerierung und Laufzeitbudget braucht.
- [ ] **429-, Contract-v1/v2- und Mehrturn-Fall nutzen Stub-Provider;
  Session-/Compression-Rebudget prüfen Funktion und Digest, nicht semantische
  LLM-Kompression oder echte Provider-Tokenzählung.** Der Live-v1/v2-Flow lief
  ebenfalls über einen temporären Stub, nicht über ein reales Modell. Nicht
  gefixt, weil dafür echte Provider, Kosten und deterministische
  Kostenkontrolle nötig sind.
- [ ] **Doku-Check ist nicht automatisiert.** READMEs und dieses Todo sind
  aktuell, können aber bei der nächsten Änderung wieder auseinanderlaufen. Nicht
  gefixt, weil ein Doku-/Zahlen-Gate zur CI-Stufe gehört.
- [ ] **Live-DB-Bereinigung ist nicht als Skript kodifiziert.** Der Eingriff
  wurde einmalig mit Assertions und Backup ausgeführt; ein getestetes
  Dry-Run-/Cleanup-Werkzeug für künftige Läufe fehlt. Nicht gefixt, weil ein
  solches Werkzeug selbst getestet werden müsste und der nächste Live-Flow
  zuerst auf ein temporäres DB-Volume gehört.
- [ ] **Kompressionsarchiv physisch nicht getrennt.** Die Archivdateien liegen
  weiter unter `factory/kompression`; ein Verschieben/Löschen ohne Sicherung der
  WWA-Originale wäre riskant. Nicht gefixt, weil zuerst das externe WWA-Archiv
  bzw. die Rückführung geklärt werden muss; danach ist ein kurzer `rollup.md`
  mit den fünf kuratierten Dateien sinnvoll.
- [ ] **Live-Test hinterlässt zwei aggregierte `model_scores`-Zeilen.**
  Die Testjob-/Session-/Status-Spuren und die Agentenzähler sind bereinigt
  (Backup und Belege oben), aber `planning/nvidia` und `planning/agnes`
  enthalten Testdeltas in derselben Zeile wie ältere echte Historie; die
  Vektoren sind ohne Vorher-Snapshot nicht exakt separierbar. Nicht gelöscht,
  weil das echte Historie überschreiben würde; künftig gehört der Live-Flow
  auf ein temporäres DB-Volume.

## Nicht Teil dieses Auftrags

Dieser Auftrag verlangt Commit und Push des verifizierten Stands; kein PR und
keine echten Provider-Schlüssel in Dateien. Der Commit wird manuell erstellt,
nicht vom Modell oder von einer Post-Commit-Rolle.
Der veröffentlichte Commit enthält neben der sichtbaren Routing-Detailanzeige
und dem Contract-v1-Anker auch Härtungen an Workspace-/Session-/Tool-Grenzen,
Model-Router- und Server-Anpassungen, Docker-/Test-Harness, Archivbewertung und
Dokumentation. Die vollständige Datei- und Diff-Liste steht im Commit `12acb69`;
die nachfolgenden Doku-Commits ändern ausschließlich Doku.

## Richtungsaudit UP→DOWN (2026-12-06)

Vollständiger Befund in `docs/audits/routing/up-down.md`, gültige Gesamtnote **8.54**
(Rechenweg `up-down.md:189–197`; die früheren **7.55** und **8.45** sind überholt und
stehen nur noch als Zwischenstand hier). Merge-Schwelle 8.0 rechnerisch erreicht,
aber **nicht abgenommen**: Docker-Lauf fehlt und `npm test` ist in dieser Umgebung rot
(siehe Standardlauf oben). Kern: es gibt keinen DOWN→UP-Plan
(keine Richtungsangabe in `*.md`/`*.txt`), nur die Feature-Folge S1→S4; die
vertikale Achse wurde für den Lauf explizit definiert.

Erledigt in diesem Lauf:
- `attemptOutcomes` (`orchestrator.mjs:1038`) und `recordScores` (`:1143`) waren
  **undefiniert** — S4-Refactor-Reste. Jede erschöpfte Kette meldete Exit 99 mit
  `attemptOutcomes is not defined` statt Exit 3; jeder Manager-Turn schrieb
  `routing.score_error`. Repariert, `npm run test:exhausted` 8/8, `e2e` 80/80.
- Fixture-Loch nach S1: `session-api` **32/32**, `delegation-loop` **37/1**
  (letzter Fehlschlag: Timing-Annahme `restart_state_before_kill`).

Offen, blockierend für Merge:
- [x] `restart_state_before_kill` deterministisch: drei Blocker statt zwei (Root gibt
  seinen Worker beim Warten frei), Erwartung unverändert. `delegation-loop` **39/39**
  (neuer Check `loop.restart_blockers_released`), `e2e` 80/80.
- [x] `delegation_limit_agent_blocked` prüft jetzt `blocked` **und** `/Delegationslimit/`.
  Ursache des früheren 99ers war der RPM-Deckel (`keys_busy` nach 5-s-Wartezeit bei
  60-s-Fenster); Test fährt `FACTORY_RPM_LIMIT=1000`, mit Begründung im Code.
- [x] Mission-Hängepfad geschlossen: `pending` ohne `job_id` blockt mit
  `stage_without_job` + Trace (`mission.mjs:625–636`); `mission-orphan-stage` **7/7**.
  Beweis, dass der Test trägt: mit zurückgerolltem Patch 4 Prüfungen rot.
- [ ] **Neu, offen:** `prepareMissionRelease` läuft unter `missionLock` und macht dort
  `spawnSync('git', …)` (`release-service.mjs:162–191`, Aufruf `mission.mjs:661–667`).
  Blockiert den Event-Loop bis zu mehrere 30-s-Timeouts, im `autonomous`-Modus plus
  `git push`. Gehört aus dem Lock (oder `spawn` statt `spawnSync` mit Gesamtbudget).
- [ ] **Neu, offen:** RPM-Fenster. Eine legitime Delegationswelle >100 Aufrufe/Minute
  endet nach einem 5-s-Warteversuch mit Exit 3, obwohl das Fenster 60 s lang ist.
  Kein Test prüft das als eigenen Fall.
- [ ] Gate: Evidenz ist ein Längencheck (`evidence:['x']` passiert), Warnungssperre
  nicht transitiv, `scope`/`acceptance` nur für `SCOPE_ROLES` (`mission.mjs:445–469`).
- [x] Gate-Härtung: Evidenz als `datei:zeile` mit Existenzprüfung, Warnungen transitiv,
  `scope`/`acceptance` für delegierende Rollen (`mission.mjs:481–493`, `domain/contract.mjs:101`);
  `contract-gate` **20/20**.
- [x] Stage-1-Contract angelegt, Zeilen in allen Contracts auf 481–493 gezogen.
- [x] `cancel` schreibt `ledger.cancel` + `recordJobOutcome`; `cancel-ledger` **8/8**.
- [x] Provenienz: Fallback trägt echten Grund, Ein-Route-Retry schreibt
  `routing.contract_retry`; `route-provenance` **8/8**.
- [x] `contractValidity` mit `contractsSeen` als Nenner, `contractRejectRate` aus Zählern;
  `job-ledger` 9/9.
- [x] `session.digest` je Job (`orchestrator.mjs:889`), Report rechnet `contextLossRate`
  daraus; `weights` 40/40.

Offen, nicht blockierend: Kennzahlen in der UI; Auth ohne Origin-Pflicht;
`/api/board/:id/close` ohne Test; Release-Pfad unter Lock; RPM-Fenster.


## Leitstand-Bühne (aus main, PR #11 — unverändert übernommen)

## Dieser Auftrag: Leitstand-Bühne nach den Zielbildern

Die sechs Varianten in `factory/ui/Target_version` waren die Vorlage; keine
wurde verändert. Jede wurde einzeln in der Preview bei 1440×900 angesehen
(cozy-feed zusätzlich 390×844), die Beobachtungen liegen als `ui/analysis/*.md`
inklusive `contracts.md` im Repo.

- [x] **Bühne statt Diagramm:** Der Schwarm läuft über drei Rasterzeilen,
  Gesichter 60 Einheiten (rund 50 px) mit Namensschild aus Name, Rolle und
  Statuswort; der neueste Forenbeitrag hängt als Sprechblase an seiner Figur.
  Die Kanten tragen Farbe nur noch auf dem gerade laufenden Pfad.
- [x] **Forum:** abgeleitete Etiketten FRAGE / ANTWORT / ERGEBNIS plus Fußzeile
  mit Antwortzahl, Adressaten und Offen-Status — kein neuer Zustand.
- [x] **Leiste:** Schlüsselzeilen untereinander, `rpm / limit` im Kopf; der
  Zähler läuft nicht mehr rechts aus dem Panel.
- [x] **Baseline nachgezogen:** `main` auf `origin/main` `edcfecb` (PR #10,
  S1-Router), Feature-Branch `feat/s1-single-router` geprüft: 11 Commits und
  50 Dateien (S4-Belege) sind **nicht** in `main` — bewusst nicht angefasst,
  das ist fremder WIP. `feat/atomic-patch-interface` bleibt lokal liegen.
- [x] **Tests auf dem neuen Stand:** `npm test` → 443 PASS, 4 FAIL,
  `graph=15/15`, `patches=67/67`, `e2e=79/80`, `fallback=6/6`,
  `keyless=7/7`. Die vier roten Fälle (`role.swap_job`, `cooldown.*`) sind
  **Baseline**, kein Regress: mit derselben `factory/.env` scheitern sie im
  unveränderten Worktree auf `edcfecb` identisch; ohne `.env` laufen die
  Cooldown-Prüfungen 4/4 grün. Ursache ist die lokale Provider-Konfiguration,
  nicht der Code dieses Schnitts.
- [ ] **Offen (Umgebung):** `role.swap_job` und `cooldown.*` brauchen eine
  Provider-Kette mit zwei routbaren Zielen in der lokalen `.env`; solange nur
  ein Ziel routbar ist, bleibt der Lauf bei 443/447.


## Batch P2 (2026-12-06)

- [x] Release-Pfad ohne `spawnSync`: `execFile` + Gesamtbudget, `prepareMissionRelease`
  nach der Lock-Freigabe; `release-lock` **10/10** (Health-Proben max 57 ms während
  eines 1,9-s-Snapshots).
- [x] Release-Idempotenz atomar: `UNIQUE(scope_type, scope_id)`, `claimRelease()` mit
  Konfliktpfad, `release.conflict` im Trace; Parallelfall belegt.
- [x] Auth fail-closed auf exponierter Bindung (`FACTORY_TOKEN`), Wildcard-Origins 403,
  abgewiesene Writes persistieren nicht; `auth-routes` **14/14**.
- [x] Kennzahlen in `/api/routing` und UI (`{value, level, samples}`, `n/a` ohne Daten),
  Nenner nur terminale Jobs; `routing-metrics` **12/12**.
- [x] Docker-E2E seedet den Pool je Fall — **Lauf steht aus** (kein Docker hier).
- [ ] Offen: acht Docker-Fälle einmal echt laufen; RPM-Fenster (5 s Wartezeit vs. 60 s);
  `markMissionBlocked/Waiting` lock-frei; `POST /api/jobs` validiert weiter wenig.

## Batch P3 (2026-12-06)

- [x] RPM-Wartezeit am echten Fenster: `keyFreeAt()`/`tpmFreeAt()` liefern die Restzeit,
  `keyWaitMs` ist Obergrenze (Default 60000), Trace `routing.key_wait` mit
  `waitMs`/`retryAfterMs`/`capMs`; `rpm-window` **10/10** (2108 ms Wartezeit aus
  2500-ms-Fenster, danach `complete/0`; Deckel 250 ms → Exit 3 mit „freiIn: 4627").
- [x] Audit auf **8.45** nachgezogen (überholt; gültig ist 8.54 aus `up-down.md:189–197`).
  Offene Merge-Bedingungen: Docker-Lauf und der rote `rotation.429`-Fall.

## Batch P4 (2026-12-06)

- [x] `blockMission`/`completeMission` mit CAS (`state` + `updated_at`), Skip-Trace statt
  Überschreiben; ohne Zeitstempel wird nicht geschrieben. `mission-markers` **13/13**.
- [x] `POST /api/jobs` validiert Task (≤100k), Rolle (mit `feld`), Session-Existenz,
  `context`-Form; Ablehnungen schreiben keine Job-Zeile. `job-input` **15/15**.
- [x] RPM-Fenster-Guard: Override nur im Testmodus, sonst Warnung + 60000.
  `rpm-window` **12/12**.
- [x] **Korrektur an der Korrektur:** `markMissionBlocked`/`markMissionWaiting`
  existieren doch — unexportiert in `factory/lib/release-service.mjs:375/384`, benutzt
  `:446–466`. Die Behauptung „existieren nicht" war selbst ein Phantom. **Echt offen:**
  derselbe Pfad schreibt `stage_index = 6` hart kodiert und ohne `state`/`updated_at`
  im WHERE (`release-service.mjs:380/389`), also am CAS vorbei.
- [ ] Offen: Docker-Lauf (einzige Merge-Bedingung); ms-genaue CAS-Kollision;
  `enqueue` aus Mission/Manager/Swarm umgeht die Caps; `self-repair` mit `NODE_ENV=test`.

## main nachziehen, zweite Runde (2026-12-06)

- [x] `origin/main` ist auf `b821e9b` weitergelaufen (Audit-Runden, Test-Key-Slot-Isolation, UI-Bühne). Merge durchgeführt; einziger Konflikt war `todo.md`, dort stehen jetzt beide Fassungen (S4-Protokoll und Leitstand-Beschreibung).
- [x] `graph.js` hat nach dem Merge **zwei** synthetische Pfade: laufender Job ohne Instanz (`state:'active'`, korrekt) und deklarierte Rolle ohne Agent (`state:'declared'`). Die Prüfung `metrics.ui_no_fake_active` zielte vorher auf die ganze Datei und war damit zu grob — sie prüft jetzt den `roles`-Zweig. Produktionscode unverändert, `routing-metrics` 12/12.
- [x] Regression nach dem Merge: `e2e` 80/80, `graph` 22/22, `model-pool-ui` 35/35, `routing-cooldown` 4/4, `mission-markers` 13/13, `job-input` 15/15, `release-lock` 10/10, `rpm-window` 12/12.
