# Provider-Templates

`index.json` ist die einzige Quelle für Provider-Auswahl, Base-URL, Modelle,
Kontextfenster, Key-Namen und Auth. Der Router liest sie über
`factory/lib/providers.mjs`; die UI zeigt ausschließlich diese Metadaten.

## Pflichtfelder pro Eintrag

| Feld | Bedeutung |
|---|---|
| `id` | stabiler Schlüssel für `FACTORY_PROVIDER` und API |
| `name` | Anzeigename in der UI |
| `baseUrl` | OpenAI-kompatible Base-URL inklusive Versionspfad; Trailing-Slashes werden zur Laufzeit entfernt |
| `defaultModel` | Modell, wenn keins gewählt ist; bei `lmstudio` leer, Aktivieren fragt `/models` |
| `models` | `[{ id, contextWindow }]` — die Allowlist für feste Provider |
| `contextWindow` | Fallback-Kontext, wenn das Modell nicht in `models` steht |
| `keyEnv` | erlaubte Umgebungsnamen; Werte werden nie ausgegeben |
| `auth` | `bearer`, `x-api-key` oder `none` |
| `supportsTools` | `false` lässt `tools` aus dem Request weg |
| `maxTokens` | providerabhängiges `max_tokens` |
| `free` | Free-Tier-Hinweis; keine Garantie über Kontingente |
| `docs` | Doku-URL des Providers |
| `notes` | ehrlicher Hinweis zu Limits, Trial oder Retirement |

Optionale Felder: `retired` (Provider ist abgeschaltet und nicht aktivierbar),
`allowAnyModel` (lokale/custom Provider dürfen Modelle außerhalb der Liste nutzen),
`headers` (zusätzliche Request-Header, z. B. OpenRouter `X-Title`).
`<ID>_BASE_URL` (z. B. `OLLAMA_BASE_URL`, `LMSTUDIO_BASE_URL`) überschreibt die
Template-URL für genau diesen Provider; `FACTORY_BASE_URL` bleibt der globale Override.

## Regeln

- Kein Secret, kein echter Key und kein Key-Wert in diese Datei.
- Neue Provider nur mit belegter Base-URL und dokumentiertem Modell aufnehmen.
- `retired` ist keine Verlegenheitslösung: GitHub Models ist seit 30.07.2026
  retired und bleibt entsprechend gesperrt.
- Änderungen an `models` sind Modellvalidierung: feste Provider weisen unbekannte
  IDs ab, `allowAnyModel` umgeht das nur für lokale/custom Ziele.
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
- `fallbackProviders` steht in `factory/config.json`, nicht pro Template: der Router
  nimmt bei leerem Pool/RPM-Klemmung den naechsten Provider mit eigenem Key-Pool und
  dessen Default-Modell. Ein Provider-Template darf kein fremdes Modell erben.
