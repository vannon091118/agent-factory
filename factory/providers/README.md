# Provider-Templates

`index.json` ist die Default-Quelle für Provider-Auswahl, Base-URL, Default-Modell,
Kontextfenster, Key-Namen und Auth. Der Router liest sie über
`factory/lib/providers.mjs`; der Modell-Pool (`provider_models`) ergaenzt Live- und
manuelle Modelle als Overlay, die UI zeigt beide Quellen.

## Pflichtfelder pro Eintrag

| Feld | Bedeutung |
|---|---|
| `id` | stabiler Schlüssel für `FACTORY_PROVIDER` und API |
| `name` | Anzeigename in der UI |
| `baseUrl` | OpenAI-kompatible Base-URL inklusive Versionspfad; Trailing-Slashes werden zur Laufzeit entfernt |
| `defaultModel` | Modell, wenn keins gewählt ist; bei `lmstudio` leer, Aktivieren fragt `/models` |
| `models` | `[{ id, contextWindow, type?, capabilities? }]` — Default-Modelle; der Pool ergaenzt sie, `modelIsValid()` akzeptiert Template plus Pool. `type` ist `chat` (Default), `embedding` oder `stt`; nur `chat` wird geroutet, auch mit `pool: 1` |
| `contextWindow` | Fallback-Kontext, wenn das Modell nicht in `models` steht |
| `keyEnv` | erlaubte Umgebungsnamen; Werte werden nie ausgegeben |
| `auth` | `bearer`, `x-api-key` oder `none` |
| `supportsTools` | `false` lässt `tools` aus dem Request weg |
| `maxTokens` | providerabhängiges `max_tokens` |
| `free` | Free-Tier-Hinweis; keine Garantie über Kontingente |
| `docs` | Doku-URL des Providers |
| `notes` | ehrlicher Hinweis zu Limits, Trial oder Retirement |

## Capability-Profil (`capabilities`)

Jeder Provider trägt ein versioniertes Capability-Profil. Die Laufzeit löst es
über `factory/lib/model-capabilities.mjs` je Modell auf; `model_capabilities`
ist der persistente Snapshot, nicht eine zweite Limitquelle.

| Feld | Bedeutung |
|---|---|
| `profileVersion`, `updatedAt`, `expiresAt` | Version und Ablauf des Profils; nach Ablauf greift der konservative Fallback |
| `source`, `trust` | Herkunft (`factory/providers/index.json`, `provider-metadata`, `local-policy`, …) und Vertrauensstatus (`declared`, `unknown`, `expired`) |
| `maxOutputTokens`, `outputReservation` | deklariertes Output-Limit und tatsächlich reservierte Completion-Tokens; die Reservierung wird bei kleinen Fenstern auf höchstens die Hälfte des Context Window begrenzt |
| `tokenizer`, `tokenCountMethod`, `bytesPerToken` | Tokenizer-Wahrheit; solange unbekannt, rechnet die Factory konservativ mit UTF-8-Bytes statt erfundenen Token-IDs |
| `supportsThinking`, `embeddingDimensions`, `supportsRerank`, `maxBatchSize` | optionale Fähigkeiten; `null` heißt unbekannt und wird nie als „kann alles“ interpretiert |
| `rpmLimit`, `tpmLimit`, `inflightLimit` | dokumentierte Kapazität; `null` heißt unbekannt, nicht unbegrenzt |
| `freeTier` | `{requestsPerHour, requestsPerDay, tokensPerDay, note}`; nur belegte Zahlen, sonst `null` (kein Deckel, kein Unlimited-Versprechen). Stundenlimit gehoert ans Modell, Tageslimit/Tages-Token ans Konto. Der Merge ist **feldweise**: ein Modell mit nur `requestsPerHour` erbt `requestsPerDay`/`tokensPerDay` des Providers, statt sie zu loeschen. Laufzeit-Overrides stehen in `## Budgets zur Laufzeit` |

Modell-Einträge dürfen ein eigenes `capabilities`-Objekt tragen; es überschreibt
nur die genannten Provider-Felder. So gilt `agnes-2.5-flash` mit belegten 65.536
Output-Tokens, während `agnes-2.0-flash`/`agnes-1.5-flash` den konservativen
8.192-Fallback mit `trust: unknown` behalten.

Das aufgelöste Objekt enthält zusätzlich `contextWindow`, `maxInputTokens`
(Context minus Output-Reservierung), `expired`, `stale` und `unknownFields`.
Fehlende Felder bleiben sichtbar; der sichere Default ist keine Provider-Wahrheit.
`model_scores` bleibt ausschließlich gelernte Qualität/Effizienz und wird nie in
ein Capability-Profil gemischt.

## Modell-Pool (Overlay)

`models` im Template ist der Default, nicht die einzige Wahrheit. Der Daemon haelt in
SQLite (`provider_models`) einen Pool je Provider:

| Feld | Bedeutung |
|---|---|
| `source` | `fetch` (aus `/models`) oder `manual` (UI/API); ein Template-Modell ohne Overlay-Zeile hat keine Zeile |
| `context_window`, `max_output_tokens` | nur gemeldete Werte; fehlende bleiben `null` und fallen auf das Capability-Profil zurueck |
| `price_in`, `price_out` | USD je 1M Tokens, umgerechnet aus der Provider-Angabe (OpenRouter: `pricing.prompt/completion` pro Token); `null` heisst unbekannt, nicht gratis |
| `free` | eigene Kategorie: `:free`-Suffix oder gemeldeter Nullpreis; bei neu gemeldeten Preisen wird zurueckgestuft |
| `pool` | Nutzerauswahl 0/1: nur `1` wird geroutet. Fetch setzt `0` (Kandidat), `+ Pool`/manuelles Modell setzt `1`; auch Template-Modelle ohne Katalogzeile starten als Kandidat (`0`); Bestands-DBs bekommen die frueher impliziten Templates einmalig als Startauswahl (`1`), abwaehlbar |
| `weight` | 0–10, Default 1; 0 pausiert ein Pool-Modell, nimmt es aber nicht aus dem Pool |
| `enabled` | abgeleitet: `pool && !stale && weight > 0`; keine zweite Wahrheit |
| `stale` | Provider meldet ein Pool-Modell nicht mehr; der Fetch setzt `stale: 1`/`enabled: 0`, Template-Modelle sind ausgenommen. Gewicht > 0 oder `pool: true` reaktiviert und adoptiert als `manual` |

`POST /api/config/models/fetch` ruft die echte `${baseUrl}/models`-API ab; der erste
Key wird gesendet, falls vorhanden, ein oeffentlicher Endpunkt braucht keinen (kein
leerer Bearer-Header). Normalisiert werden `data`/`models`/Listen; paginierte Antworten
werden nicht stale-markiert. Der Fetch fuellt ausschliesslich den Katalog: neue Modelle
starten als Kandidat mit `pool: 0`, Gewicht 1 und `enabled: 0`, er ueberschreibt weder
Pool-Auswahl noch Gewicht. `POST /api/config/models` legt manuelle Modelle an, waehlt
per `pool: true` aus oder aendert das Gewicht (Gewicht > 0 auf einem Kandidaten waehlt
ihn aus); `POST /api/config/models/remove` nimmt aus dem Pool, der Katalog-Eintrag mit
Preis/Kontext bleibt fuer ein Re-Add. Das gilt auch fuer Template-Modelle: sie werden
nicht mehr auf `pool = 1` gezwungen und lassen sich normal entfernen und wieder
auswaehlen. `modelIsValid()` akzeptiert Template plus Katalog (auch
Kandidaten), damit eine ID aktivierbar bleibt; geroutet wird nur `pool: 1` mit
Gewicht > 0 und ohne `stale`; auch ein explizites `job.model` pinnt nur ein
ausgewaehltes Pool-Modell. Ein
`/models`-Abruf braucht keinen Key, wenn der Endpunkt oeffentlich antwortet; erst ein
401/403 wird als Key-Problem gemeldet. Ein Kandidat, den der Provider nicht mehr
meldet, verschwindet; ein Pool-Modell wird `stale` und bleibt sichtbar. Der aktive
`FACTORY_MODEL` ist Praeferenz, kein Pin; `routeStrategy=pinned` pinnt es nur, wenn
es im Pool liegt.

Optionale Felder: `retired` (Provider ist abgeschaltet und nicht aktivierbar),
`allowAnyModel` (lokale/custom Provider dürfen Modelle außerhalb der Liste nutzen),
`headers` (zusätzliche Request-Header, z. B. OpenRouter `X-Title`).

## Provider per Umgebung (Templates sind Defaults)

Die Registry ist erweiterbar, ohne `index.json` anzufassen:

| Variable | Bedeutung |
|---|---|
| `FACTORY_PROVIDERS_JSON` | Inline-JSON-Array mit Provider-Eintraegen, gleiches Schema wie `index.json` |
| `FACTORY_PROVIDERS_FILE` | Pfad zu einer JSON-Datei **innerhalb der Projektwurzel**; Pfade ausserhalb werden ignoriert |

Beide Quellen werden in dieser Reihenfolge gelesen und ueber die `id` gemerged:
Template zuerst, danach `FACTORY_PROVIDERS_JSON`, danach `FACTORY_PROVIDERS_FILE`.
Ein Eintrag mit derselben `id` ueberschreibt den Template-Eintrag **feldweise**
(`{...template, ...env}`); `models` und `keyEnv` werden dabei komplett ersetzt,
nicht elementweise vereinigt. Neue IDs brauchen eine `http(s)`-`baseUrl` und
`keyEnv` (oder `auth: none`). Ungueltiges JSON, fehlende Dateien und Eintraege ohne
gueltige `id` werden mit Warnung ignoriert — eine optionale Quelle darf den Start
nicht toeten. `GET /api/providers` nennt die Herkunft als `origin`
(`template`, `FACTORY_PROVIDERS_JSON`, `file:...`).

```bash
FACTORY_PROVIDERS_FILE=factory/providers/local.json
FACTORY_PROVIDERS_JSON='[{"id":"mein-provider","baseUrl":"https://api.example.com/v1","defaultModel":"chat-1","models":[{"id":"chat-1","contextWindow":32000}],"keyEnv":["MEIN_API_KEY"]}]'
```

## Free-Tier-Quoten (harte Grenzen)

Der Router liest `freeTier` vor jedem Call und zaehlt in `routing_usage`
(Scope `provider:model` plus `provider:*` fuer das Konto):

- `requestsPerHour` pro Modell, gleitendes 60-Minuten-Fenster
- `requestsPerDay` und `tokensPerDay` pro Konto (providerweit, nicht pro Key)
- `inflightLimit` providerweit ueber alle Keys, nicht pro Key

Ein gebrochenes Limit endet als Exit 3 mit Grund (`Stundenlimit`, `Tageslimit`,
`Tages-Tokenlimit`, `Parallelitaetslimit`) **vor** dem Netzaufruf. Der Zaehler wird
sofort in SQLite geschrieben; ein Neustart vergisst die Tagesquote nicht. Im Ranking
kostet ein fast erschoepftes Modell Punkte (`quotaPenalty`), aber ein blockiertes
Modell wird als Nicht-Primaer-Kandidat ganz verworfen.

**`null` ist nicht eine Zahl.** Im Template heisst `null`: kein belegter Deckel;
der Router erfindet keinen willkuerlichen Wert, behauptet aber auch kein Unlimited.
Ein Override per API/UI mit `null` heisst dagegen ausdruecklich **unbegrenzt** und
schaltet die Pruefung fuer dieses Feld ab. Fehlt das Feld im Override, gilt weiter
das Template. `0` wird als Override abgewiesen, damit niemand versehentlich
"unbegrenzt" und "gesperrt" verwechselt; ein harter Deckel ist mindestens `1`.

## Budgets zur Laufzeit (Overrides)

Templates sind Defaults; der Nutzer soll sein tatsaechliches Kontingent jederzeit
anpassen koennen, ohne `index.json` zu editieren und ohne Neustart. Overrides liegen
in `meta` (`provider_budgets`) und werden in `providers.capabilityFor()` **nach** der
Capability-Aufloesung angewendet. Der Cache bleibt unangetastet, `reloadProviders()`
ist fuer die UI-Sicht trotzdem noetig.

| Feld | Wirkung |
|---|---|
| `rpmLimit` | RPM der Route; `null`/fehlend faellt auf Template bzw. den 40-RPM-Default zurueck, ist also **kein** Unlimited. `pickKey()` und `rpmLimitFor()` lesen dafuer die Capability des **gewaehlten Modells**, nicht des Provider-Defaults |
| `requestsPerHour` | Modellfenster (60 Minuten), `null` = unbegrenzt |
| `requestsPerDay` | Konto/Tag (UTC), `null` = unbegrenzt |
| `tokensPerDay` | Konto/Tag, `null` = unbegrenzt |
| `inflightLimit` | providerweit ueber alle Keys, `null` = unbegrenzt |

Scope: `model: '*'` gilt fuer alle Modelle eines Providers, ein konkreter
Modellname ueberschreibt die `*`-Werte feldweise. `model` muss im Template oder
als `allowAnyModel` gueltig sein.

- `GET /api/config/budgets` liefert `{ budgets, fields }`; die Route ist auf einer
exponierten Bindung tokenpflichtig wie `/api/config`.
- Der Modell-Scope wird im echten Call-Pfad erzwungen: `pickKey(limit, provider,
  model)` prueft Stunden-, Tages-, Token-, TPM- und Parallelitaetslimit gegen genau
  diese Route. Ein `requestsPerHour`-Override fuer ein Nicht-Default-Modell blockt
  nur dieses Modell; der Provider-Default bleibt unberuehrt (Test
  `budget.per_model_block`).
- Die UI vermischt die Scopes nicht: Im Feld steht nur der Modell-Override, ein
  aktiver `*`-Override erscheint als Placeholder und als eigener Hinweis. Reset
  trifft den gewaehlten Scope, `Provider-Override (*) loeschen` ist ein eigener
  Knopf; Placeholder und „Belegt“-Notiz stammen aus der Capability des gewaehlten
  Modells.
- `POST /api/config/budgets` (`{provider, model?, rpmLimit?, requestsPerHour?,
  requestsPerDay?, tokensPerDay?, inflightLimit?}`) setzt Felder; `null` ist
  unbegrenzt, fehlende Felder bleiben unveraendert. `{provider, model, reset:true}`
  loescht den Override fuer genau diesen Scope.
- Gleicher Origin ist Pflicht, unbekannter Provider/Modell oder ein Wert ausserhalb
  `1..10000000` ist 400. Die Antwort enthaelt die neue `configView()` und den
  angewendeten `budget`-Block.
- UI: Abschnitt **Free-Tier-Budgets** im Konfigurations-Drawer. Leere Felder zeigen
den effektiven Template-Wert als Placeholder; **Override loeschen** stellt ihn wieder
her; **unbegrenzt** sendet `null` fuer die vier Quoten-/Parallelitaetsfelder.

Der Router gewichtet den Auftrag mit: `model-router` rechnet `contextNeedTokens` aus
den Input-Bytes und dem `bytesPerToken`-Profil, filtert **alle nicht gepinnten**
Modelle, deren maximales Eingabefenster nicht reicht — auch die des aktiven
Providers; nur ein explizit gepinnter Job darf den Filter umgehen. Ist die aktive
Route am Limit und gibt es keine Alternative, bleibt sie als letzter Kandidat
sichtbar, damit `pickKey()` den praezisen Exit-3-Grund liefert. `routing-policy`
vergibt `contextFitBonus`
(kleinstes ausreichendes Fenster gewinnt) sowie `budgetPenalty` proportional zum
Anteil am Tages-Tokenbudget. Ein 8K-Auftrag belegt damit nicht den 131K-Brocken, und
ein Modell mit 10K Tagesbudget verliert gegen eines ohne Deckel.

## Free-LLM-Import (Feed 2026-12-06)

Quelle: `https://github.com/nejib1/Free-LLM`, Datei `data/providers.json`
(MIT, `generated_at` 2026-12-06T03:57:18+01:00, 87 Eintraege). Uebernommen wurden
41 neue Provider; die Registry hat damit **55** Templates (14 kuratierte + 41 Importe).

Filter, bewusst streng:

- `category` nur `permanent` oder `renewable` (keine Trial-Credits)
- `free_tier: truly_free`
- `openai_compatible` mit `http(s)`-Base-URL ohne Platzhalter
- mindestens ein Chat-Modell
- bereits vorhandene Provider werden nicht ueberschrieben: `agnes-ai`, `google-ai-studio`,
  `groq-cloud`, `nvidia-nim`, `openrouter`, `inpherio`, `z-ai`
- ausgeschlossen u. a. Cloudflare Workers AI (Base-URL braucht `{account_id}`),
  Bytez (keine Chat-Modelle), alle `trial_credit`-Anbieter und nicht OpenAI-kompatible
  lokale Server

Die 41 Importe: `ai-horde`, `aihubmix`, `aion-labs`, `amd-radeon-cloud-china`, `axforge`,
`bazaarlink`, `cheapllm`, `cohere`, `freeinference`, `gonka-broker`, `hanzo`,
`hetzner-inference`, `iflytek-spark`, `inferbase`, `kado`, `kilo-gateway`, `kiosapi`,
`llm-kiwi`, `llmtr`, `meganova`, `mixlayer`, `moark`, `modelscope`, `nlp-cloud`,
`nous-portal`, `opentyphoon`, `orcarouter`, `ovh-ai`, `plugsky`, `pollinations-ai`,
`requesty`, `routeway`, `runcrate`, `sea-lion`, `sensenova`, `siliconflow`, `simplellm`,
`token-harbor`, `vercel-ai-gateway`, `zhipu-bigmodel`, `zro`.

Jeder Import traegt `allowAnyModel: true` (der `/models`-Fetch ergaenzt den Pool),
`<SLUG>_API_KEY`, `trust: unknown` und eine Quelle mit Datum. Limits werden aus dem
Feed-Text nur uebernommen, wenn sie belegt sind: RPM aus RPM/requests per minute
(bei Bereichen die **Untergrenze**), sonst per second mal 60 oder dem 60s-Fenster;
Tagesanfragen nur aus `requests|calls ... day`, Tages-Token aus `tokens/day`, TPM
aus `TPM` bzw. Input-Tokens pro 60 s, Parallelitaet aus `concurrent|parallel`.
`Not published`, monatliche Kontingente, gewichtete Einheiten und variable
Bereiche ohne belastbare Zahl bleiben `null`. Bei `cohere` (1.000 Calls/Monat) und
`bazaarlink` (gewichtete Units/Tag) steht deshalb kein erfundenes Tageslimit im Profil.
Wo der Feed zwei Werte nennt, gilt die **Untergrenze**: `plugsky` steht mit 100/Tag
(statt 500; neue Konten ab 02.11.2026), `kado` mit 200/Tag (nominal 1.000, aber
Overflow nach 200). Die vollstaendigen Originaltexte bleiben in der Notiz.

NVIDIA NIM: Die frueheren 10.000 Requests/Tag waren eine zu strenge Annahme. Der
Feed nennt keinen Tagesdeckel; `requestsPerDay`/`tokensPerDay` stehen jetzt auf
`null`, die belegten 40 RPM bleiben. Wer trotzdem einen Deckel will, setzt ihn per
Budget-Override — dafuer ist der Override da.
`<ID>_BASE_URL` (z. B. `OLLAMA_BASE_URL`, `LMSTUDIO_BASE_URL`) überschreibt die
Template-URL für genau diesen Provider; `FACTORY_BASE_URL` bleibt der globale Override.

## Key-Audit (`key_checks`)

`POST /api/config/keys/test` (bzw. `npm run keys:audit`) prüft jeden Key aus
`providerKeys()` einzeln über `testKey()` und legt das Ergebnis ab:
`checked_at`, `audit_id`, Provider, `key_name`, `key_index`, `fingerprint`
(SHA-256, 16 Hex), `key_length`, `verdict`, Modell, Host, Chat-/Models-Status,
Latenz und der maskierte Detailtext. Der Wert selbst steht nicht in der Tabelle.

`keyValidity()` gruppiert nach **Provider und Fingerprint** statt nach
Variablennamen: derselbe Key bleibt über Monate derselbe Eintrag, ein ersetzter
Key erbt die alte Historie nicht, und derselbe Key bei zwei Anbietern ergibt
zwei Urteile statt einer Mischung. Gezählt wird per SQL über die ganze Tabelle,
nicht über ein Lesefenster; `limit` begrenzt nur die Einzelprüfungsliste.
`GET /api/config/keys/checks` liefert Historie und Aggregat
(`firstCheckedAt`, `lastCheckedAt`, `current`, `validCount`, `invalidCount`,
`lastValidAt`, `lastInvalidAt`). Der Audit ist optional und explizit; kein
Start-, Job- oder Statuspfad löst ihn aus, und ein 200 auf `/models` ist kein
Gültigkeitsbeweis.

## Regeln

- Kein Secret, kein echter Key und kein Key-Wert in diese Datei.
- Neue Provider nur mit belegter Base-URL und dokumentiertem Modell aufnehmen.
- `retired` ist keine Verlegenheitslösung: GitHub Models ist seit 30.07.2026
  retired und bleibt entsprechend gesperrt.
- Änderungen an `models` sind Modellvalidierung: feste Provider weisen unbekannte
  IDs ab, solange sie weder im Template noch im Pool stehen; `allowAnyModel` umgeht das
  nur für lokale/custom Ziele. Live-Fetch und manuelle Eintraege gehoeren in den Pool,
  nicht in diese Datei.
- `zai` ist OpenAI-kompatibel unter `https://api.z.ai/api/paas/v4`: Default `glm-4.6`
  (200K), dazu `glm-4.7-flash`/`glm-4.5-flash` als Free-Modelle. Die 30 RPM sind
  Routing-Politik, kein veröffentlichtes Kontingent; ein `/models`-Endpunkt ist nicht
  dokumentiert, deshalb entscheidet der Chat-Call. Key-Namen: `ZAI_API_KEY`,
  `Z_AI_API_KEY`, `ZHIPU_API_KEY` — alle drei landen in einem Pool.
- `lmstudio` hat kein universelles Default-Modell: Der Server holt beim Aktivieren
  `${baseUrl}/models` und nimmt das erste geladene Modell. `ollama` macht das nur, wenn
  `defaultModel` bewusst leer bleibt.
- `agnes` ist der Kontext-Fallback: `agnes-2.5-flash` hat 512K Kontext, beide Slots
  (`AGNES_API_KEY`, `AGNES_API_KEY_2`) landen im selben Pool. Free/default-RPM ist
  dynamisch und liegt laut oeffentlicher Referenz bei 30 public / ~20 effektiv; das
  Template behauptet kein festes Unlimited-Limit.
- `availability` ist `keyless`, `key`, `missing` oder `retired`; bei `keyless` sagt das
  Template nur, dass kein Key nötig ist, nicht dass der lokale Endpunkt gerade läuft.
- `custom` ist der einzige Eintrag ohne sinnvolle Base-URL im Template: die URL kommt
  aus `CUSTOM_BASE_URL`/`FACTORY_BASE_URL` bzw. dem Formular und wird beim Aktivieren
  persistiert. Ein erfundener Default wäre schlimmer als das explizite Leerfeld.
- Key-Zählung und Pool teilen sich `providerKeys()`; NVIDIA-`AGENT_KEYS_FILE` zählt
  deshalb in `keyCount` genauso wie in `effective`.
- Eine statische `fallbackProviders`-Liste gibt es nicht mehr: der Router nimmt bei
  leerem Pool/RPM-Klemmung den naechsten **gerankten** Kandidaten aus dem Pool aller
  verfuegbaren Provider. Ein Provider-Template darf kein fremdes Modell erben, und der
  Executor waehlt nicht nach.
- `routableProvider(provider)` ist die eine Kandidatenregel für Scan und Ausführung:
  nicht retired und (`auth: 'none'` oder mindestens ein Key). `availability: keyless`
  heißt damit auch routbar; der synthetische Slot (`providerKeys()` → `['']`) trägt
  Kapazität und Ranking, nicht ein fehlender Key. `availability: missing` bleibt
  draußen.
- Capability-Profile werden beim Daemon-Start nach `model_capabilities`
  synchronisiert (`syncCapabilityRegistry()`); `GET /api/capabilities` zeigt
  Quelle, Trust, Ablauf und Unknown-Felder. Abgelaufene Profile werden nicht
  stillschweigend weiterverwendet.
- Ein offizieller `/models`-Payload wird serverseitig über
  `updateCapabilityFromMetadata(provider, model, metadata)` eingespielt. Nur
  gemeldete Felder werden ersetzt, Quelle/Trust wechseln auf
  `provider-metadata`, die Ablaufzeit wird erneuert; alles andere bleibt Profil.
  Ohne Key/Netz bleibt das versionierte Profil die Wahrheit. Der Server bietet
dafür `POST /api/capabilities/refresh` mit `{provider}` an; der Abruf ist auf
die Provider-Base beschränkt und gibt keine Keys aus.
