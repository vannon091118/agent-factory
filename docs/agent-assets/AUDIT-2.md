# Audit — Agenten-Assets (Phase 2: Porträt-Pool verdrahtet)

> **Historisch, Stand 2026-12-08, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: **08.12.2026**. Scope: die fünf Perspektiven ersetzen die neun
Platzhalter, jede aktive Rolle bekommt ein eigenes Gesicht, der Pool muss
12 Agenten pro Room und eine Gilde um 30 ohne Doppelung tragen. Keine
Umbenennung der Laufzeit-Identitäten.

**Vorheriges Audit:** [`AUDIT.md`](AUDIT.md) — **8.20 / 10.00**. Offene Punkte
von dort: Cast-Entscheidung (1), `test:assets` (2), Produktions-UI im Browser
(3), Integrationsplan bei B (4), Auflösung (5), Drift-Regel (6), optional SVG
(7).

## Bewertung (10 Kategorien, 0.00–10.0)

| # | Kategorie | Score | Δ | Begründung |
|---|---|---|---|---|
| 1 | Scope-Treue | 9.00 | ±0.00 | Fünf Gesichter ersetzen die Platzhalter, 25 eigene Rollengesichter, Pool 30. Keine Capability, kein Job, kein Runtime-Name angefasst. Einzige Zugabe: `test:portraits`, weil die Kernzusage sonst unbelegt wäre. |
| 2 | Identitätstreue der Figuren | 8.00 | +0.50 | Die fünf sind als Kern-Cast erkennbar und stilistisch dicht; die 25 Rollen teilen Welt und Licht, ohne die fünf Themen zu wiederholen. Drei silberhaarige Ältere und mehrere dunkle Bobs liegen nah beieinander; bei 60 px unterscheidbar, im Kontaktbogen nicht immer. |
| 3 | Zustandsabdeckung | 9.50 | ±0.00 | Sechs Zustände, deckungsgleich mit den Health-States. Unverändert; die Bühne liest weiter nur das Idle-Porträt. |
| 4 | Animationsplan | 7.00 | ±0.00 | Zwei Sheet-Loops, fünf CSS-Pläne. In dieser Phase nicht angefasst und weiterhin nicht verdrahtet. |
| 5 | Vorschau- und Abnahmefähigkeit | 9.50 | +0.50 | Neue Casting-Sektion im Labor: 30er-Pool, 12er-Board mit doppelter Rolle, 30er-Gilde. Live geprüft: 72/72 Bilder geladen, Badges 12/12 und 30/30, keine Konsolenfehler außer Favicon. Board zeigt Rolle und Gesicht nebeneinander. |
| 6 | UI-Sauberkeit | 9.00 | +0.50 | Porträts in Bühne, Eigentümerplatte (Vannon statt „OWN"), Forum, Akte, Teamleisten und Gilde. Kein SVG zurückgeholt; das Monogramm bleibt Fallback unter dem Bild. |
| 7 | Wartbarkeit | 9.00 | +0.50 | Eine Zuordnung (`cast.js`), deterministisch, ohne Zufall; Rolle zuerst, Kollision über lineares Probing, Reserve vor fremdem Rollengesicht. 30 Binärdateien, 2,4 MB, flache Allowlist. |
| 8 | Dokumentation | 9.00 | ±0.00 | README, DESIGN, Paket-README und todo beschreiben Pool, Zuweisung, Namenssplit und offene Zustandsfrage. Die Doku behauptet keine verdrahteten Zustandsbilder. |
| 9 | Belege | 8.50 | +1.00 | `test:portraits` 17/17, `graph` grün inklusive drei neuer Portrait-Prüfungen, `test:l4` grün, `test:docs` grün, `build:ui` grün. Kein voller `npm test`; Produktions-UI nicht im Browser geöffnet. |
| 10 | Produktionsreife / Risiko | 7.50 | +1.00 | Porträts sind verdrahtet und getestet; Zustandsbilder bleiben Vorschau. Über 30 gleichzeitig sichtbare Agenten wiederholt sich ein Gesicht — dokumentiert, nicht verhindert. Namen und Gesichter sind bewusst getrennt. |

**Gesamt: 8.60 / 10.00** (ungewichtetes Mittel, vorher 8.20).

## Abgleich mit dem letzten Audit

| Offener Punkt | Status |
|---|---|
| 1 · Cast-Entscheidung | **erledigt** — B+: fünf Perspektiven ersetzen die Platzhalter, Rollen bekommen eigene Gesichter, Laufzeitnamen bleiben. |
| 2 · `test:assets` | **teilweise** — der Pool ist über `test:portraits` abgedeckt (Existenz, Größe, Eindeutigkeit); States, Tafeln und Sheets haben weiter keinen Test. |
| 3 · Produktions-UI im Browser | **offen** — nur das Labor wurde live geprüft, nicht die laufende Runtime. |
| 4 · Integrationsplan bei B | **erledigt** — `cast.js` (Pool, Zuweisung), `graph-scene.js` (Instanz), `GuildPanel`/`TeamGrowth` (Gilde), Fallback ist das Monogramm unter dem Bild. |
| 5 · Auflösung | **erledigt** — 384 px für Bühne (60), Dossier (46) und Gilde (17); kein Hero-Anspruch. |
| 6 · Drift-Regel | **erledigt** — im Paket-README: eigenes Idle-Bild als Identitätsanker, Banner nur als Stilanker. |
| 7 · optionale SVGs | **nicht angefasst** — bleibt optional, nicht Teil des Auftrags. |

## Schwelle

**PR und Merge für den Porträt-Scope freigegeben:** 8.60 ≥ 8.50 und kein
Blocker in den Aufträgen 1–3. Die Zustandsbilder sind **nicht** Teil dieser
Freigabe; sie bleiben Vorschau, bis Auftrag 2 entschieden und umgesetzt ist.

## Umsetzungsaufträge zur Abnahme

1. **Produktions-UI einmal im Browser prüfen.** Bühne mit zwei Instanzen
   derselben Rolle (zwei Gesichter, ein Rollenring), Forum, Akte,
   Gilden-Sidebar. Die Tests prüfen Markup und SVG-Text, nicht Optik. Beleg:
   Screenshot oder Notiz mit Datum.
2. **Zustandsbilder entscheiden.** Entweder bleibt es beim Idle-Porträt plus
   Ring/Punkt/Statuswort (dann `states/` als redaktionelles Archiv markieren),
   oder die Bühne liest `states/<id>-<state>.png` für die fünf Kernfiguren.
   Bei Ja: Fallback für alle anderen Rollen, Vorladen und Dateigröße belegen.
3. **`test:assets` für States und Sheets schreiben.** Jede Manifest-Datei
   existiert, hat 384 × 384 (States), 784 × 524 (Tafeln) bzw. 660 × 332
   (Sheets), und `frameRect` liegt im Sheet. Der Pool ist abgedeckt, der Rest
   nicht.
4. **Duplikat-Grenze sichtbar machen.** Ab 31 gleichzeitig sichtbaren Agenten
   wiederholt sich ein Gesicht. Entweder Board-Cap dokumentieren (die Bühne
   zeigt ohnehin sechs) oder eine zweite Reserve einführen. Nicht stillschweigend
   lassen.
5. **Namen nicht wieder auseinanderlaufen lassen.** `test:portraits` prüft
   `Kuro`/`Yui`. Wer die Seed-Namen umbenennt, zieht Intake-Prompt,
   Direktkanal, Ambient, Store und CSV mit — ein eigener Auftrag.
6. **Optional:** eigene `alt`-Texte für Forum und Teamleisten, wenn die Gesichter
   dort inhaltstragend werden. Heute stehen sie neben dem Namen und sind
   dekorativ.
