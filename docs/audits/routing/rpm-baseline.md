# RPM-Baseline — was der Key-Bestand wirklich hergibt

**Datum:** 2026-12-10
**Branch:** `experiment/rpm-baseline`, Basis `4776aa5` (`rework/logik-battle-exit97`)
**Daemon:** lief nicht. Port 7717 war frei; alle Anfragen gingen aus einem
eigenen Messprozess. Keine Worker, kein Betrieb, keine parallelen Jobs.
**Zweck:** gemessene Zahlen statt Fallback 40. Keine Router-Aenderung, kein
Config-Eingriff.

## Antwort auf die Konto-Frage: **pro Key**, nicht geteilt

Fuer beide Anbieter mit mehreren Keys ist das Limit **je Key** gemessen. Ein
Konto-Limit, das alle Keys desselben Anbieters teilen, ist widerlegt.

**Agnes (7 Keys, ein Overlay-Slot):**
- Paar-Test: zwei Keys abwechselnd, 12 Calls je Key, **24 Calls in 52,9 s**
  (27/min zusammen) — **kein 429**. Ein geteiltes Limit von 20/min haette
  spaetestens beim 21. Call zuschlagen muessen.
- Rampe: jeder der beiden Keys lief allein bis **20 OK** und bekam beim
  **21. Call** ein 429 („You've reached the API rate limit for free users“).
- Beide Keys haben also ihr eigenes 20/min-Fenster. 7 Keys sind 7 Fenster.

**NVIDIA (5 Slots, 2 lebend):**
- Paar-Test: zwei Keys abwechselnd, 24 Calls je Key, **48 Calls in ~53 s**
  (~54/min zusammen) — **kein 429**. Das dokumentierte 40/min-Konto-Limit
  waere bei einem geteilten Fenster beim 41. Call gerissen.
- Rampe: Key 0 und Key 4 je **40 Calls in ~59 s**, kein 429.
- Ergebnis: getrennte Fenster je Key. Die Obergrenze je Key liegt
  **ueber 40/min** und ist mit dem 40er-Deckel nicht exakt bestimmbar.

**Kontrolle:** NVIDIA + Agnes parallel je 10 Calls, **kein** Cross-429. Eine
provideruebergreifende IP-Sperre ist damit nicht sichtbar. Ein reines
IP-Limit innerhalb eines Providers wuerde wie „geteilt“ aussehen; dagegen
spricht der Agnes-Paar-Test, weil dort 24 Calls in unter einer Minute durch
zwei Keys gingen.

## Messaufbau

| Phase | Umfang | Takt |
|---|---|---|
| Sonde | 3 Calls je Key, OpenRouter 2 | 1,5 s |
| Paar-Test | NVIDIA 24/Key, Agnes 12/Key, abwechselnd | NVIDIA 1,1 s, Agnes 1,4 s |
| Kontrolle | NVIDIA + Agnes je 10, abwechselnd | 1,2 s |
| Rampe | bis 40 Calls je Key (OpenRouter 21) | 1,5 s (OpenRouter 2,4 s) |

Modell: `nvidia/nemotron-3.5-lightning-30b-a3b`, `agnes-2.5-flash`,
`nvidia/nemotron-3.5-lightning:free`. Jeder Call: `max_tokens: 1`,
`temperature: 0`, kein Streaming, keine Tools, Prompt `ping`.

**Kein Anbieter lieferte Rate-Limit-Header.** Alle Werte sind Beobachtung,
keine Header-Ablesung. `retry-after` fehlte ebenfalls; die 429-Pause von 60 s
ist deshalb eine Annahme, kein Providerwert.

## Ergebnis je Key

| Anbieter | Kennung | dokumentiertes Limit (Quelle) | gemessen | Arbeitsobergrenze (60 %) | Quelle des Werts | Datum |
|---|---|---|---|---|---|---|
| NVIDIA | `nvidia#key#0` | 40/min (Index-Notiz, `build.nvidia.com`) | 40 Calls/59 s ohne 429, Paar 24/min ohne 429 | 24/min | Beobachtung | 2026-12-10 |
| NVIDIA | `nvidia#key#4` | 40/min (Index-Notiz) | 40 Calls/59 s ohne 429 | 24/min | Beobachtung | 2026-12-10 |
| NVIDIA | `nvidia#key#1` | — | 401, `Invalid JWT serialization` | 0 (tot) | Beobachtung | 2026-12-10 |
| NVIDIA | `nvidia#key#2` | — | 401, `Invalid JWT serialization` | 0 (tot) | Beobachtung | 2026-12-10 |
| NVIDIA | `nvidia#key#3` | — | 401, `Invalid JWT serialization` | 0 (tot) | Beobachtung | 2026-12-10 |
| Agnes | `agnes#key#0` | ~20/min (Index-Notiz; Wiki: public 30, real ~20) | 20 OK, 429 beim 21. Call | 12/min | Beobachtung | 2026-12-10 |
| Agnes | `agnes#key#1` | ~20/min | 20 OK, 429 beim 21. Call | 12/min | Beobachtung | 2026-12-10 |
| Agnes | `agnes#key#2`–`#6` | ~20/min | Sonde 3/3 OK, kein 429 | 12/min | Beobachtung (Sonde) | 2026-12-10 |
| OpenRouter | `openrouter#key#0` | 20/min, 50/Tag (`openrouter.ai/docs/api-reference/limits`) | 21 Calls/48 s ohne 429 | 12/min, Tagesdeckel beachten | Beobachtung | 2026-12-10 |

NVIDIA: 5 Slots, 2 lebend. Agnes: 7 Slots, alle lebend. OpenRouter: 1 Slot.

## Verbund: sicher nutzbare Anfragen pro Minute

**144 Anfragen/Minute** — gerechnet ueber lebende Keys, nicht ueber Slots:

| Anbieter | lebende Keys | Arbeitsobergrenze je Key | Summe |
|---|---|---|---|
| NVIDIA | 2 | 24/min | 48/min |
| Agnes | 7 | 12/min | 84/min |
| OpenRouter | 1 | 12/min | 12/min |
| **Summe** | **10** | — | **144/min** |

Das heutige Modell rechnet mit Slots: NVIDIA 5 x 40 = 200/min erwartet, Agnes
7 x 20 = 140/min. Fuer NVIDIA ist das **4x zu hoch** — 3 der 5 Keys sind tot,
und selbst die lebenden sind mit 40/min nur nach Dokumentation, nicht nach
Messung belegt.

## Gemessen, Heuristik, offen

**Gemessen (Beleg):**
- Agnes: 20/min je Key, 429 beim 21. Call, fuer zwei Keys einzeln belegt.
- Agnes: 24 Calls in 52,9 s ueber zwei Keys ohne 429 — kein geteiltes 20/min.
- NVIDIA: 40 Calls in ~59 s je lebendem Key ohne 429 (Key 0, Key 4).
- NVIDIA: 48 Calls in ~53 s ueber zwei Keys ohne 429 — kein geteiltes 40/min.
- NVIDIA: 3 von 5 Slots antworten 401 (`Invalid JWT serialization: Missing dot
  delimiter(s)`). Die Keys sind kaputt, nicht ueberlastet.
- OpenRouter: 21 Calls in 48 s ohne 429.
- Kein Cross-429 zwischen NVIDIA und Agnes (je 10 Calls).
- Kein Anbieter liefert Rate-Limit-Header.

**Heuristik (kein Beleg):**
- NVIDIA-Keys aus demselben Projekt-Slot (`NVIDIA_API_KEYS`) stammen
  vermutlich aus einem Konto. Der Paar-Test widerlegt ein gemeinsames
  Minutenfenster, nicht eine gemeinsame Rechnungsstellung.
- Agnes-Overlay-Slot mit 7 Werten sieht nach einem Konto aus; die 7 getrennten
  Minutenfenster sprechen fuer getrennte Key-Konten oder keygebundene Limits.
- Die 60-%-Arbeitsobergrenzen sind Politik, keine Providerzusage.

**Offen:**
- Die NVIDIA-Obergrenze je Key liegt ueber 40/min; exakt unbestimmt, weil der
  Lauf bei 40 Calls endet.
- Ob NVIDIA-Limits pro Minute, pro Tag oder pro Modell gelten, ist nicht
  getrennt. Der Test traf ein Modell.
- Agnes `public 30` vs. gemessene 20: die 30 aus der Wiki ist nicht erreicht.
- OpenRouter-Tageslimit (50 ohne Guthaben) wurde nicht ausgeschoepft; 21 Calls
  verbraucht, der Rest bleibt fuer den Betrieb.
- Ein Lauf mit anderen Tageszeiten oder nach Kontingent-Reset kann abweichen.

## Summe der Anfragen

**275 protokollierte Anfragen** in acht Laeufen (Sonde 32, NVIDIA-Paar 53,
Agnes-Paar 26, Kontrolle 20, NVIDIA-Rampe 41, Agnes-Rampe 42, OpenRouter 21,
NVIDIA-Key-4-Rampe 40).

Dazu **bis zu ~22 nicht protokollierte** Anfragen aus einem abgebrochenen
Agnes-Rampenlauf (Terminal-Timeout, Log leer). Auch dieser Lauf blieb unter dem
Deckel von 40 je Key. Kein Key ueberschritt 40 Anfragen in einem Lauf.

## Vorschlag fuer die Verdrahtung (kein Code)

1. `rpmLimitFor` je Anbieter auf die 60-%-Werte setzen: NVIDIA 24, Agnes 12,
   OpenRouter 12 — als gemessene Politik, nicht als Fallback 40.
2. Tote Keys nicht in `keyCount`/`expectedLimit` zaehlen. `authRejected` tut das
   im Router schon; die Anzeige (`expectedLimit = keyCount x rpmLimit`) und
   `providerCapacity` zaehlen den Slot aber weiter mit. NVIDIA 5 x 40 = 200/min
   ist heute eine Anzeige-Luege, sicher sind 48/min.
3. Die 3 kaputten NVIDIA-Slots aus dem Overlay entfernen oder ersetzen. Sie
   kosten keinen Durchsatz, aber sie verfaelschen jede Kapazitaetszahl.
4. OpenRouter braucht neben RPM einen Tageszaehler; 12/min ist nur sicher,
   solange die 50/Tag nicht aufgebraucht sind.
5. `learnedLimit` kann bei 429 nur sinken. Mit 24/12 startet der Router
   konservativ und hat Luft nach oben, statt bei 40 in ein 429 zu laufen.

## Grenzen des Versuchs

- Ein Messwert an einem Tag, ein Modell je Anbieter, eine IP.
- Keine Header, also keine unabhaengige Bestaetigung der Providerzahlen.
- 429-Pause von 60 s ist eine Annahme; die Anbieter lieferten kein
  `retry-after`.
- Der Test ist kein Lasttest. Er beantwortet die Konto-Frage und liefert eine
  Untergrenze, keine Dauerbelastungsgarantie.
