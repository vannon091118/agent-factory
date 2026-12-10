# Agnes ist Flash-only — Audit 10.12.2026

## Befund

Agnes war als Provider frei fuer jede Modell-ID. Der Katalog nahm auch
Non-Flash-IDs an; ein `/models`-Abruf haette sie als Kandidaten gespeichert,
`poolView()` haette sie gezeigt, und `planBattlePins()` haette daraus einen Pin
machen koennen. Der Provider-Name allein war keine Modellregel.

## Regel

`factory/lib/model-policy.mjs` ist die eine Quelle:

- akzeptiert: `agnes-<version>-flash`, zum Beispiel `agnes-2.5-flash`
- abgelehnt: jede andere Agnes-ID, auch eine Pro-/Non-Flash-ID

Die Regel greift an jeder Tuer:

| Stelle | Verhalten |
|---|---|
| `model-catalog.mjs` `upsertCatalogModel` | `bad_request`, keine Katalogzeile |
| `model-catalog.mjs` `parseModelPayload`/`mergeFetchedModels` | Non-Flash wird vor dem Merge verworfen; direkte Merge-Treffer stehen als `rejected`, Altzeilen werden geloescht |
| `providers.mjs` Load/`applyCatalog`/`modelIsValid`/`providerModel` | Template und Altbestand werden gefiltert; eine Non-Flash-ID ist ungueltig |
| `model-router.mjs` `poolView`/`chooseRoute` | keine Pool-Zeile, keine Route |
| `mission/battle.mjs` `planBattlePins`/`makePin`/`validatePins` | gemischte Route wird uebersprungen; ein direkter Non-Flash-Pin ist `battle_invalid` |
| `provider-settings.mjs` `/models`-Fetch | `parseModelPayload(..., { providerId })` filtert vor dem Merge |

## Beleg

`node factory/test/agnes-flash.mjs`: **14/14 PASS**, Exit 0. Geprueft werden
die Regel, Katalog-Ablehnung, `/models`-Verwerfen, Template/Load/Pool,
eine direkte Altzeile, gemischter `planBattlePins`-Input, `validatePins` und
`buildTeamMeetingJob`. Die volle Gate-Suite `npm test` endet mit Exit 0 und
`native_expected=535 PASS=535 FAIL=0`. Der Pool-Teil `model-pool.mjs` bleibt
bei 73/73, `battle-path.mjs` bei 17/17.

Die Gate-Suite `agnesFlash` ist in `factory/test/suites.mjs` eingetragen. Der
Registry-Sollwert steigt von 2072 auf 2086 native Checks, Gate von 18 auf 19
Suiten.

**Nachtrag 2026-12-10 (Paket 3, nachgemessen):** Die Zahlen dieses Absatzes
beschreiben den Stand des Audittags, nicht den heutigen Baum. `npm test` auf
`cb495df` meldet `native_expected=548 PASS=548 FAIL=0`, `time=28.7s`; die
Registry-Sollwerte sind inzwischen auf 548 native Checks nachgezogen. Der
Befund selbst (Flash-only an jeder Tuer) ist davon unberuehrt und weiterhin
Teil des Gates.

Grep-Beleg fuer Config und Doku: Die Musterpruefung findet ausserhalb der
Test-Fixture keine Non-Flash-Agnes-Modell-ID. Die Test-Fixture braucht genau
eine solche ID, um die Ablehnung zu beweisen.

## Offen: Key, nicht Code

Der Agnes-Key liefert live fuer `agnes-2.5-flash` und `agnes-3.0-flash`
HTTP 401. `/models` antwortet auch auf ein ungueltiges Token mit HTTP 200 und
ist damit kein Key-Beweis. Ein gueltiger Flash-Key als Projekt-Secret `Agnes`
fehlt. Das ist eine Nutzer-/Secret-Lücke; der Code kann sie nicht schliessen.

Kein Commit, kein Push; Stand lokal.
