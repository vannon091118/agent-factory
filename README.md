# FACTORY

<p align="center"><img src="docs/banners/hero.webp" alt="Agent Factory: Roboter arbeiten in einer warm beleuchteten Werkstatt zwischen Servern, Pflanzen und Hologrammen" width="100%"></p>

<p align="center">
  <strong>Ein Auftrag rein. Belege raus. Dazwischen: sieben Auftritte.</strong><br>
  <sub>Eine lokale Agenten-Runtime mit hierarchischer Delegation, persistentem Gedächtnis, adaptivem Modell-Routing und einem Leitstand, der den laufenden Betrieb sichtbar macht.</sub>
</p>

<details>
<summary><strong>Kapitel 00 · Ein ganz normaler Morgen in der Stadt</strong></summary>

<p align="center"><img src="docs/story/agent-factory-city.webp" alt="Cozy Anime-Stadt bei Sonnenuntergang mit einer kleinen FACTORY-Werkstatt im lebendigen Stadtviertel" width="78%"></p>

> Über den Dächern läuft die nächste große Zukunftsvision. Ein freundlicher Roboter verspricht, dass bald alles von selbst funktioniert.
>
> Zwei Straßen weiter ist die FACTORY-Werkstatt schon geöffnet.
>
> „Die KI macht jetzt alles?“
>
> „Bestimmt. Was genau soll sie machen?“
>
> Der Orchestrator klappt den Auftrag auf. Die Katze bleibt liegen. Der Arbeitstag beginnt.

</details>

> [!IMPORTANT]
> **FACTORY ist eine lokale Laufzeit für koordinierte Agentenarbeit.** Ein Auftrag wird angenommen, zerlegt, delegiert, ausgeführt, geprüft und anhand seiner Ergebnisse bewertet. Werkzeugrechte, Job-Zustände, Contracts, Nachrichten, Routing-Entscheidungen und Evidenz gehören der Runtime, nicht dem Prompt.
>
> Standardadresse: `http://127.0.0.1:7717` · Persistenz: SQLite · Bedienung: Web-Leitstand, HTTP API und MCP über stdio.
>
> **Review-Agenten lesen zuerst die [Review Vector Matrix](0-REVIEW-VECTOR-MATRIX.md).** Sie ist der verbindliche Bewertungsmaßstab für jedes unabhängige Review. Einstieg für alle Agenten: [AGENTS.md](AGENTS.md).
>
> **Dieses README ist die Bühne, nicht das Handbuch.** Mechanik und Tests stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md), Struktur in der [Architektur](docs/ARCHITEKTUR.md), Absicht in der [Roadmap](docs/ROADMAP.md), Zahlen in der [Zahlen-CSV](docs/metrics/factory-metrics.csv). Welches Dokument was besitzt, sagt der [Doku-Kanon](docs/DOKU.md).

## Die Bühne

Bilder aus dem laufenden Leitstand. Keine Attrappen, keine nachträglich
eingefügten Zahlen — versioniert unter
[docs/screenshots](docs/screenshots/README.md).

![Leitstand 0.0.15: Bühne mit Cast, leere Warteschlange, Büro rechts](docs/screenshots/v0.0.15/01-leitstand.png)
![Leitstand 0.0.19: Bühne mit Cast, Gilde gefüllt, Büro mit Composer rechts](docs/screenshots/v0.0.19/01-leitstand.png)

![Telefon 0.0.19: mobile Navigation am Fuß](docs/screenshots/v0.0.19/02-telefon-navigation.png)

![Palette Moor 0.0.19: dunkles Grün als Farbvariante](docs/screenshots/v0.0.19/03-palette-moor.png)
*Der Stand `0.0.18`: Bühne, Cast und Büro in einer Aufnahme aus einem echten Lauf. Die Warteschlange ist leer, weil in diesem Lauf kein Job lief — die Datenbank ist die des Laufs, nicht geschmückt. Gegenüber `0.0.17` ist der Leitstand im Betrieb unverändert; der Schnitt liegt in Missionskette, Terminal ohne HOME und der Doku.*

Der Stand `0.0.17` bleibt als Historie stehen:

![Leitstand 0.0.17: Bühne mit Cast, leere Warteschlange, Büro rechts](docs/screenshots/v0.0.17/01-leitstand.png)
*Der Stand `0.0.17`: Bühne, Cast und Büro in einer Aufnahme. Die Warteschlange ist leer, weil in diesem Lauf kein Job lief — die Datenbank ist die des Laufs, nicht geschmückt. Der Schnitt dieser Version liegt im Gate: Wartepfad, Windows-Checkout und Docker-Status; die Oberfläche ist unverändert.*

Der Stand `0.0.15` bleibt als Historie stehen:

![Leitstand 0.0.15: Bühne mit Cast, leere Warteschlange, Büro rechts](docs/screenshots/v0.0.15/01-leitstand.png)

Der Stand `0.0.14` bleibt als Historie stehen:

![Leitstand 0.0.14: Bühne mit Cast, leere Warteschlange, Büro rechts](docs/screenshots/v0.0.14/01-leitstand.png)

Der Stand `0.0.13` bleibt als Historie stehen:

![Leitstand im Integrationsstand 0.0.13: Bühne mit Cast, leere Warteschlange, Büro rechts](docs/screenshots/v0.0.13/01-leitstand.png)

Der Stand `0.0.12` bleibt als Historie stehen:

![Leitstand mit Bühne, Gilde, laufenden Vorgängen und Aktivität](docs/screenshots/v0.0.12/01-leitstand.png)
*Der Leitstand am Morgen: Bühne, Gilde und was gerade läuft.*

![Vorgangsliste mit Urteilen je Job](docs/screenshots/v0.0.12/02-vorgaenge.png)
*Vorgänge mit Urteil — COMPLETE, BLOCKED, INVALID_CONTRACT, PARTIAL.*

![Akte eines Jobs mit Contract, Capabilities und Auftrag](docs/screenshots/v0.0.12/03-akte.png)
*Die Akte eines Jobs: Contract, Capabilities, Auftrag, Kontext.*

![Routing-Ansicht mit Pfad, Reward und Key-Pools](docs/screenshots/v0.0.12/04-routing.png)
*Routing: Pfad, Reward, Endpoint und die Pools der Keys.*

![Ereignisstrom mit Zeitstempeln und Typen](docs/screenshots/v0.0.12/05-strom.png)
*Der Strom: jedes Ereignis mit Zeitstempel und Typ.*

## Sieben Auftritte

*Die Bühne hat sieben Auftritte. Kein Stuhl bleibt leer, und keiner wird übersprungen.*

**Auftritt eins — die Planung.** *(Der Orchestrator klappt den Auftrag auf. Die Katze bleibt liegen.)* Der Auftrag wird zu Zielzustand, Teilaufgaben und Abnahmekriterien. Erst danach bewegt sich etwas.

**Auftritt zwei — der Einwand.** *(Eine zweite Figur liest mit. Sie hat den Auftrag nicht geschrieben.)* Ein unabhängiger Prüfschritt sucht Annahmen, Abhängigkeiten und Lücken, bevor jemand Code anfasst.

**Auftritt drei — die Werkbank.** *(Licht über dem Editor. Wer nur lesen darf, tritt einen Schritt zurück.)* Schreibberechtigte Agenten setzen die freigegebenen Änderungen um. Die anderen prüfen, was daraus geworden ist.

**Auftritt vier — die Gegenprobe.** *(Zwei Stühle, ein Tisch, ein Diff.)* Änderungen und Ergebnisse werden gegen den Auftrag geprüft, nicht gegen die gute Absicht.

**Auftritt fünf — die Härtung.** *(Der Vorhang geht nicht zu, er geht enger.)* Findings werden bearbeitet und erneut geprüft. Ein Befund, der nur besprochen wurde, ist noch kein Befund.

**Auftritt sechs — die Endabnahme.** *(Alle Belege liegen auf dem Tisch. Der Stempel fehlt noch.)* Contracts, Tests und Evidenz entscheiden über den Missionszustand. Solange Kindjobs laufen oder offene Fehler im Weg stehen, bleibt die Mission offen.

**Auftritt sieben — die Übergabe.** *(Der Schlüssel wechselt den Besitzer, nicht die Verantwortung.)* Git-Operationen laufen über den separaten Release-Service und brauchen die ausdrückliche Freigabe des Betreibers.

Die Delegation darf tiefer oder breiter ausfallen. Die sieben Auftritte beschreiben den Ablauf, keine künstliche Obergrenze für den Jobbaum.

## Hausordnung in drei Sätzen

*Drei Regeln, die nicht auf einem Plakat stehen, sondern in der Runtime.*

- **Lesen und Schreiben sind getrennte Rechte.** *(Das Modell fragt. Die Runtime antwortet mit dem Werkzeugkasten.)* Ein Prompt kann um eine Schreibberechtigung bitten; bekommen hat es sie damit noch nicht.
- **Ein Contract ist eine prüfbare Abschlussbedingung.** *(„Done“ ist ein Wort. Der Contract ist eine Prüfung.)* Rolle, Status, Summary, Evidence und Board-Felder werden geprüft, bevor ein Job als erledigt gilt.
- **Fehler bleiben Teil der Historie.** *(Ein neuer Versuch ergänzt die Akte; er löscht sie nicht.)* Ein Reparaturjob referenziert den alten Job über `replaces_job_id`.

Die sechs Regeln im Detail, inklusive Patchen, Kontextbudget und Skill-Lernen, stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#hausordnung).

## Die Besetzung

Fünf Figuren tragen die Fläche, neun Seed-Identitäten tragen die Arbeit. Die Figuren sind redaktionelle Perspektiven, keine Runtime-IDs: keine Capabilities, keine Jobs, keine Rechte. Was eine Instanz darf, entscheiden Rollenprofil, Capabilities und Job-Hierarchie — wo Figur und Seed dieselbe Rolle teilen, stiftet die Figur das Gesicht und der Seed den Namen im Chat.

<p align="center"><img src="docs/banners/characters/vannon.webp" alt="Vannon, Solo Developer. Menschlicher Betreiber, Richtung und Scope." width="100%"></p>

**Vannon** — der Betreiber. Steht an der **Werkbank** und prüft jede Ausnahme, statt sie zu übersehen. Sagt: „Ein Vertrag ist erst fertig, wenn er ohne Ausrede gilt.“

<p align="center"><img src="docs/banners/characters/shinon.webp" alt="Shinon, Orchestratorin. Planung, Delegation und Überblick." width="100%"></p>

**Shinon** — die Orchestratorin. Hält die **Lage** und den nächsten Zug, verteilt Arbeit, bevor sie sich staut. Sagt: „Ranglisten sind keine Meinungen. Zeig mir die Messwerte.“

<p align="center"><img src="docs/banners/characters/lhytaria.webp" alt="Lhytaria, Edit-Expertin. Präzise Änderungen und Patch-Management." width="100%"></p>

**Lhytaria** — die Edit-Expertin. Arbeitet im **Uhrwerk**, schneidet präzise und liest nach, was der Patch wirklich verändert hat. Sagt: „Offjobs warten nicht. Sie bekommen ein Budget und einen Besitzer.“

<p align="center"><img src="docs/banners/characters/lillith.webp" alt="Lillith, The Evil Rein. Adversariales Review, Risikoprüfung und Fehlersuche." width="100%"></p>

**Lillith** — der Einwand. Legt den Widerspruch auf den **Tisch** und misst, was von einer Behauptung übrig bleibt. Sagt: „Sag den Satz. Ich drehe ihn gegen seine eigene Metrik.“

<p align="center"><img src="docs/banners/characters/jenova.webp" alt="Jenova, Crosscheckerin. Unabhängiger Abgleich von Behauptung, Testlauf und Artefakt." width="100%"></p>

**Jenova** — die Gegenprobe. Prüft **Belege**, statt der plausibleren der zwei Spuren zu glauben. Sagt: „Zwei Aussagen sind noch kein Beweis. Zeig mir den Lauf.“

Die Laufzeit führt neun eigene Seed-Identitäten: Kuro, Aoi, Ren, Sora, Mio, Yui, Nao, Hana und Rin — jeweils mit Rolle, Ton, Idle-Satz und Stage-Text in [`factory/identities.csv`](factory/identities.csv). Kuro, Yui und Nao teilen ihre Rolle mit Shinon, Lhytaria und Jenova: gleiche Rolle, anderer Name im Chat. Tiefer geht es in [`docs/agent-assets/CAST.md`](docs/agent-assets/CAST.md).

## Zwischenberichte

Die Sitzung wird voll. Bevor der Kontext reißt, verdichtet die Runtime ihn — die Verdichtung selbst ist Buchhaltung und öffnet kein Fenster. Ein Zwischenbericht kommt erst, wenn im Verdichteten Substanz liegt: eine Entscheidung, ein neuer Befund, ein Hindernis, eine gekippte Prüfung oder eine Abnahme. Geprüft wird das im Code (`factory/lib/report-substance.mjs`), nicht als Bitte im Prompt. Kein zweiter Modellaufruf schreibt ihn: belegte Zeilen, Evidenz und Contract sind die Akte, aus der die Stimme des verantwortlichen Agenten — Shinon, Vannon, Lhytaria, Lillith oder Jenova — in Fließtext und Bildsprache berichtet, mit Haltung statt Nacherzählung. Keine Zähler, keine Pfade, keine Auswahl: eine Fassung vom Berichterstatter.

Ein Job-Ende öffnet nichts von allein; der Abschlussbericht wartet im Job-Drawer und im Archiv. Treffen mehrere substanzhaltige Berichte gleichzeitig ein, wartet der nächste in der Queue. Ein Replay alter Ereignisse öffnet kein Fenster, und die Aushänge bleiben im Büro hängen, auch nach einem Neustart.

## GitHub und die optionale Git-QA

Der GitHub-Drawer zeigt zuerst nur: ahead, behind, Diffs, Löschungen, letzter Commit, offene PRs. Lesen ist der Anfang, nicht die Erlaubnis. Erst wenn der Betreiber einem Repository vertraut, darf die Pipeline arbeiten — höchstens drei Branches pro Welle in Wegwerf-Worktrees, der Quellbranch bleibt unangetastet.

Gepusht wird ein neuer Ref `factory/integration/<branch>`, danach ein PR. Vor dem Push liest ein Modell den Plan und antwortet mit einem Urteil; fehlende Route, Zeitüberschreitung oder unlesbares Urteil gelten als Nein. Konflikte werden zur Team-Eskalation, nicht zur geratenen Auflösung. `main` wird nie automatisch gemerged, kein Remote-Branch gelöscht, kein fremder Branch force-gepusht. Der letzte Schritt bleibt beim Menschen. Die Stufen stehen in der [Architektur](docs/ARCHITEKTUR.md#git-qa-und-eskalationsstufen).

## FAQ

<p align="center"><img src="docs/banners/faq.jpg" alt="Ein Roboter erklärt an einer Tafel voller Fragezeichen die FACTORY-Grundlagen; eine Katze schläft daneben" width="100%"></p>

### Warum nicht einfach ein Chat oder ein Tool?

Weil ein Chat mit einer Rollenbeschreibung noch keine Runtime ist. Er vergisst, welche Werkzeuge erlaubt waren, sobald die Unterhaltung lang wird, und er kann „fertig“ sagen, ohne dass irgendwo ein Beleg liegt. FACTORY führt genau diese Zustände: Rechte, Contracts, offene Kindjobs, Nachrichten und Evidenz. Wenn du eine Unterhaltung willst, ist ein Chat die bessere Wahl. Wenn du Arbeit mit Zustand, Abnahmebedingung und einer Historie willst, die einen Neustart überlebt, brauchst du etwas, das diese Zustände führt.

### Und woher weiß ich, dass das stimmt?

Aus diesem Text gar nicht, denn Prosa ist kein Beleg. Der Beleg ist der lokale Lauf, die geprüften Architektur-Anker und die verdichtete Evidenz unter `docs/archiv/`. Die Messzahlen stehen im Messblock der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md) und in der [Kennzahlen-CSV](docs/metrics/factory-metrics.csv) — nicht hier, weil eine Zahl in Prosa keine Messung ist. Ein Skip ist kein grüner Haken, und `run=incomplete` ist kein bestandener Lauf; was offen ist, steht mit Beleg in [todo.md](todo.md). Wenn ein Dokument etwas behauptet und der Baum widerspricht, ist das Dokument rot. „Fertig“ bleibt ein Status, der Beweis ist eine andere Datei.

<p align="center"><img src="docs/banners/beweis.jpg" alt="Ein Roboter-Inspektor prüft gestempelte Papiere mit der Lupe; Beleg statt Behauptung" width="100%"></p>

### Beim Starten kommt ein Fehler — was mache ich falsch?

Meistens eine der drei langweiligen Sachen: Node ist älter als 24.15, `npm install` fehlt, oder Port 7717 ist schon belegt. Prüfe `node --version`, installiere die Abhängigkeiten und starte den Daemon im Vordergrund, dann steht der Fehler im Log statt in einer leeren Seite. Fehlt ein Provider-Key, startet die Runtime trotzdem — sie kann nur nichts routen. Wenn es danach noch klemmt, lies [todo.md](todo.md) statt diesen Text zum fünfzehnten Mal.

### Warum gibt es keinen CI-Lauf?

Weil auf dem Konto keine Actions laufen. Ein Workflow, der beim Start scheitert, ist kein Qualitätsmerkmal, sondern eine rote Fläche ohne Aussage. Deshalb gibt es keine Workflow-Datei und keine Behauptung, die eine CI als Beleg ausgibt. Der lokale Lauf ist der Nachweis, und ein grüner Haken auf fremden Servern wäre auch nur ein weiterer Status. Das ist Werkbank-Zustand und kein Release-Blocker; die zwei Betriebsarten stehen in [AGENTS.md](AGENTS.md).

### Kann ich das im Team betreiben?

Nicht als geteilten Dienst. SQLite und Daemon sind für einen lokalen Betreiber ausgelegt, nicht als Mehrbenutzer-Datenbank. Anmeldung, Mehrbenutzerbetrieb und Hosting liegen ausdrücklich außerhalb des Scopes. Wer das ändern will, braucht einen eigenen Auftrag mit eigenem Datenmodell, nicht einen zweiten Key auf derselben Instanz. Bis dahin gilt: ein Rechner, ein Betreiber, ein Leitstand.

## Starten

Voraussetzung ist **Node.js 24.15 oder neuer**; die Runtime verwendet die eingebaute `node:sqlite`-API.

```bash
node --version
npm install
npm start
```

Der Leitstand ist anschließend unter **http://127.0.0.1:7717** erreichbar. Der Daemon lässt sich auch im Vordergrund starten (`node factory/server.mjs`), der MCP-Server über stdio (`node factory/mcp.mjs`). Docker, Provider-Keys und alle Testkommandos stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#starten-und-docker); Keys gehören in lokale Konfiguration, nie in Git.

<p align="center"><img src="docs/banners/05-start.webp" alt="Kapitel 05: Start und Käfig — Vannon sitzt mit Kopfhörern neben der geöffneten Serverluke, warmes Amberlicht, Kabel, Pflanzen und ein schlafender Kater" width="100%"></p>

## Was FACTORY nicht kann

FACTORY macht Abläufe nachvollziehbar und erzwingt definierte Übergänge. Sie kann nicht jede inhaltliche Behauptung eines Modells automatisch verifizieren.

- **Einzelplatz, Loopback:** kein Mehrbenutzerbetrieb, keine öffentliche Freigabe ohne eigene Härtung.
- **Keine inhaltliche Wahrheit:** ein valider Contract bestätigt Struktur, nicht die Wahrheit jeder Aussage.
- **Keine Provider-Garantie:** Keys, Quoten und Modellverfügbarkeit ändern sich außerhalb der Runtime.
- **Keine Crash-Atomizität:** die Patch-Engine rollt gewöhnliche Fehler zurück, nicht jeden beliebigen Dateisystemzustand.

Die vollständige Liste und die Begründung stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#grenzen-und-betrieb).

<p align="center"><img src="docs/banners/07-grenzen.webp" alt="Kapitel 07: Grenzen — Lillith steht im Regen hinter einer rot glühenden Grenzlinie vor dem verschlossenen Tor, magentafarbenes Gegenlicht" width="100%"></p>

## Lizenz

Der Code steht unter der **GNU Affero General Public License v3.0 oder später** (`AGPL-3.0-or-later`), Copyright 2026 Vannon091118; der volle Text liegt in [LICENSE](LICENSE). Zusätzliche Bedingungen nach Abschnitt 7: Urheberangaben bleiben erhalten. Nur **Namen und Logos** (Vannon, Shinon, Lillith, Lhytaria, Jenova, das FACTORY-Logo) sind nicht Teil der Lizenz — kein Markenversprechen, nur diese Ausnahme.

Bilder und Figuren — `factory/ui/`, `docs/banners/`, `docs/screenshots/`, `docs/story/`, `docs/agent-assets/`, `artifacts/` — stehen unter **CC BY 4.0**: auch kommerziell nutzbar, solange die Quelle genannt wird.

Dieses Repository wurde mit KI erzeugt. Das steht hier als Transparenz, nicht als Pflicht: laut Leitlinien der EU-Kommission nimmt Art. 50 Abs. 2 des AI Act Quellcode ausdrücklich aus. Fremde Bestandteile im Bundle — React und drei Schriften — haben eigene Lizenzen, Text und Zuordnung in [THIRD-PARTY.md](THIRD-PARTY.md).

## Wo liegt was

- [Doku-Kanon](docs/DOKU.md) — welches Dokument welche Wahrheit besitzt und wann es geändert wird.
- [Betriebsarten](AGENTS.md) — Werkbank und Release, was hier und dort gilt.
- [Definitionen](docs/DEFINITIONEN.md) — Gate, Probe, Beweis, `belegt`, `UNVERIFIED` und die übrigen Begriffe.
- [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md) — Mechanik, Router, Betrieb, Tests, technische Nachträge.
- [Roadmap](docs/ROADMAP.md) — Zielbild, Etappen, Scope und Versionslinie.
- [Offene Arbeit](todo.md) — ausschließlich offene Punkte, mit Beleg.
- [Changelog](CHANGELOG.md) — abgeschlossene Arbeit je Version; Überlauf im [Archiv](docs/changelog/ARCHIV.md).
- [Architektur](docs/ARCHITEKTUR.md) — Ist-Struktur mit geprüften Code-Ankern.
- [Zahlen-CSV](docs/metrics/factory-metrics.csv) — datierte Kennzahlen, Aufbau in [docs/metrics](docs/metrics/README.md).
- [Screenshots](docs/screenshots/README.md) — Versionierung und Aufnahmeregeln der Bühnenbilder.
- [Review Vector Matrix](0-REVIEW-VECTOR-MATRIX.md) — Bewertungsmaßstab für unabhängige Reviews.
- [Meilensteine](MILESTONES.md) — Tiefenarchiv der Aufträge vor dem Changelog.
- [Runtime-Handbuch](factory/README.md) — API, MCP, Datenbank, Provider und Docker.
- [Interne Hooks](factory/hooks/README.md) — wer was darf und wer besser die Finger davon lässt.
- [Leitstand-Design](factory/ui/DESIGN.md) — wie die Oberfläche gedacht ist.
- [Bühnen-Identitäten](factory/identities.csv) — neun Rollen mit Ton, Idle-Satz und Stage-Text.
- [Factory-Skill](skill/factory-daemon/SKILL.md) — Bedienungsanleitung für Agenten.
- [Gewichtssystem](docs/weights.md) — welche Zahl was bedeutet und was nicht gewichtet ist.

<p align="center"><img src="docs/banners/08-orientierung.webp" alt="Kapitel 08: Orientierung — Shinon zeigt auf einen Stadtplan an der Werkstattwand, teal-farbene Routenlinien, Ordner, Kaffeetasse und ein Kater" width="100%"></p>

---

<p align="center">
  <strong>FACTORY</strong><br>
  <sub>Der Agent sagt „fertig“. FACTORY fragt nach dem Zustand, dem Ergebnis und dem Beleg — und legt die Antwort dorthin, wo sie den nächsten Lauf übersteht.</sub>
</p>
