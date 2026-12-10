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
> **FACTORY ist eine lokale Laufzeit für koordinierte Agentenarbeit.** Ein Auftrag wird angenommen, zerlegt, delegiert, ausgeführt, geprüft und anhand seiner Ergebnisse bewertet.
>
> **Review-Agenten lesen zuerst die [Review Vector Matrix](0-REVIEW-VECTOR-MATRIX.md).** Sie ist der verbindliche Bewertungsmaßstab für jedes unabhängige Review. Einstieg für alle Agenten: [AGENTS.md](AGENTS.md).
>
> **Dieses README ist die Bühne, nicht das Handbuch.** Mechanik und Tests stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md), Struktur in der [Architektur](docs/ARCHITEKTUR.md), Absicht in der [Roadmap](docs/ROADMAP.md), Zahlen in der [Zahlen-CSV](docs/metrics/factory-metrics.csv). Welches Dokument was besitzt, sagt der [Doku-Kanon](docs/DOKU.md).

## Die Bühne

Aufnahmen des Leitstands, versioniert je Version unter [docs/screenshots](docs/screenshots/README.md). Aufnahmeregeln, Herkunft und Reihenfolge der Bilder stehen dort.

![Der Leitstand mit Bühne, Cast und Büro](docs/screenshots/v0.0.13/01-leitstand.png)
*Der Leitstand: Bühne, Cast und Büro in einer Aufnahme.*

## Sieben Auftritte

*Die Bühne hat sieben Auftritte. Kein Stuhl bleibt leer, und keiner wird übersprungen.*

**Auftritt eins — die Planung.** *(Der Orchestrator klappt den Auftrag auf. Die Katze bleibt liegen.)* Der Auftrag wird zu Zielzustand, Teilaufgaben und Abnahmekriterien. Erst danach bewegt sich etwas.

**Auftritt zwei — der Einwand.** *(Eine zweite Figur liest mit. Sie hat den Auftrag nicht geschrieben.)* Ein unabhängiger Prüfschritt sucht Annahmen, Abhängigkeiten und Lücken, bevor jemand Code anfasst.

**Auftritt drei — die Werkbank.** *(Licht über dem Editor. Wer nur lesen darf, tritt einen Schritt zurück.)* Schreibberechtigte Agenten setzen die freigegebenen Änderungen um. Die anderen prüfen, was daraus geworden ist.

**Auftritt vier — die Gegenprobe.** *(Zwei Stühle, ein Tisch, ein Diff.)* Änderungen und Ergebnisse werden gegen den Auftrag geprüft, nicht gegen die gute Absicht.

**Auftritt fünf — die Härtung.** *(Der Vorhang geht nicht zu, er geht enger.)* Findings werden bearbeitet und erneut geprüft. Ein Befund, der nur besprochen wurde, ist noch kein Befund.

**Auftritt sechs — die Endabnahme.** *(Alle Belege liegen auf dem Tisch. Der Stempel fehlt noch.)* Der Missionszustand fällt nicht durch Auftrittsluft, sondern durch den Contract.

**Auftritt sieben — die Übergabe.** *(Der Schlüssel wechselt den Besitzer, nicht die Verantwortung.)* Der letzte Schritt bleibt beim Menschen.

Die Delegation darf tiefer oder breiter ausfallen. Die sieben Auftritte beschreiben den Ablauf, keine künstliche Obergrenze für den Jobbaum.

Wie diese Auftritte technisch aussehen — Rechte, Contract-Prüfung, Missionszustand, Release-Pfad — steht in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md).

## Hausordnung in drei Sätzen

*Drei Regeln, die nicht auf einem Plakat stehen, sondern in der Runtime.*

Lesen und Schreiben sind getrennte Rechte. Ein Contract ist eine prüfbare Abschlussbedingung. Fehler bleiben Teil der Historie.

Die sechs Regeln im Detail, inklusive Patchen, Kontextbudget und Skill-Lernen, stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#hausordnung).

## Die Besetzung

Die Figuren sind redaktionelle Perspektiven, keine Runtime-IDs: keine Capabilities, keine Jobs, keine Rechte. Welche Rolle, welcher Name und welche Identität zusammengehören, steht in [`docs/agent-assets/CAST.md`](docs/agent-assets/CAST.md) und in [`factory/identities.csv`](factory/identities.csv).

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

## Zwischenberichte

Die Sitzung wird voll. Bevor der Kontext reißt, verdichtet die Runtime ihn — und legt statt einer stillen Kürzung einen Bericht auf den Tisch.

Was der Bericht enthält, wann er öffnet und was er nach einem Neustart noch weiß, steht in der [Architektur](docs/ARCHITEKTUR.md).

## GitHub und die optionale Git-QA

Der GitHub-Drawer zeigt zuerst nur: ahead, behind, Diffs, Löschungen, letzter Commit, offene PRs. Lesen ist der Anfang, nicht die Erlaubnis.

Wie aus Lesen eine Welle wird, wer sie freigibt und wo sie stoppt, steht in der [Architektur](docs/ARCHITEKTUR.md#git-qa-und-eskalationsstufen).

## FAQ

<p align="center"><img src="docs/banners/faq.jpg" alt="Ein Roboter erklärt an einer Tafel voller Fragezeichen die FACTORY-Grundlagen; eine Katze schläft daneben" width="100%"></p>

### Warum nicht einfach ein Chat oder ein Tool?

Weil ein Chat mit einer Rollenbeschreibung noch keine Runtime ist. Er vergisst, welche Werkzeuge erlaubt waren, sobald die Unterhaltung lang wird, und er kann „fertig“ sagen, ohne dass irgendwo ein Beleg liegt. FACTORY führt genau diese Zustände: Rechte, Contracts, offene Kindjobs, Nachrichten und Evidenz. Wenn du eine Unterhaltung willst, ist ein Chat die bessere Wahl. Wenn du Arbeit mit Zustand, Abnahmebedingung und einer Historie willst, die einen Neustart überlebt, brauchst du etwas, das diese Zustände führt.

### Und woher weiß ich, dass das stimmt?

Aus diesem Text gar nicht, denn Prosa ist kein Beleg. Der Beleg ist der lokale Lauf, die geprüften Architektur-Anker und die Evidenz unter `docs/audits/`. Was offen ist, steht mit Beleg in [todo.md](todo.md). Wenn ein Dokument etwas behauptet und der Baum widerspricht, ist das Dokument rot. „Fertig“ bleibt ein Status, der Beweis ist eine andere Datei.

<p align="center"><img src="docs/banners/beweis.jpg" alt="Ein Roboter-Inspektor prüft gestempelte Papiere mit der Lupe; Beleg statt Behauptung" width="100%"></p>

### Beim Starten kommt ein Fehler — was mache ich falsch?

Meistens eine der langweiligen Sachen: Node zu alt, Abhängigkeiten nicht installiert, Adresse schon belegt. Prüfe die Voraussetzungen und starte im Vordergrund, dann steht der Fehler im Log statt in einer leeren Seite. Fehlt ein Provider-Key, startet die Runtime trotzdem — sie kann nur nichts routen. Die Reihenfolge und alle Flags stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#starten-und-docker). Wenn es danach noch klemmt, lies [todo.md](todo.md) statt diesen Text zum fünfzehnten Mal.

### Warum gibt es keinen CI-Lauf?

Weil auf dem Konto keine Actions laufen. Ein Workflow, der beim Start scheitert, ist kein Qualitätsmerkmal, sondern eine rote Fläche ohne Aussage. Deshalb gibt es keine Workflow-Datei und keine Behauptung, die eine CI als Beleg ausgibt. Der lokale Lauf ist der Nachweis. Die Begründung steht in der [Roadmap](docs/ROADMAP.md).

### Kann ich das im Team betreiben?

Nicht als geteilten Dienst. Wer das ändern will, braucht einen eigenen Auftrag mit eigenem Datenmodell und eigener Härtung, nicht einen zweiten Key auf derselben Instanz. Der Scope steht in der [Roadmap](docs/ROADMAP.md); die Grenzen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#grenzen-und-betrieb).

## Starten

Voraussetzung ist **Node.js 24.15 oder neuer**; die Runtime verwendet die eingebaute `node:sqlite`-API.

```bash
node --version
npm install
npm start
```

Docker, Provider-Keys, Daemon-Flags und alle Testkommandos stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#starten-und-docker); Keys gehören in lokale Konfiguration, nie in Git.

<p align="center"><img src="docs/banners/05-start.webp" alt="Kapitel 05: Start und Käfig — Vannon sitzt mit Kopfhörern neben der geöffneten Serverluke, warmes Amberlicht, Kabel, Pflanzen und ein schlafender Kater" width="100%"></p>

## Was FACTORY nicht kann

FACTORY macht Abläufe nachvollziehbar und erzwingt definierte Übergänge. Sie kann nicht jede inhaltliche Behauptung eines Modells automatisch verifizieren.

Die vollständige Liste und die Begründung stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#grenzen-und-betrieb).

<p align="center"><img src="docs/banners/07-grenzen.webp" alt="Kapitel 07: Grenzen — Lillith steht im Regen hinter einer rot glühenden Grenzlinie vor dem verschlossenen Tor, magentafarbenes Gegenlicht" width="100%"></p>

## Wo liegt was

- [Doku-Kanon](docs/DOKU.md) — welches Dokument welche Wahrheit besitzt; vollständige Landkarte.
- [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md) — Mechanik, Router, Betrieb, Tests.
- [Architektur](docs/ARCHITEKTUR.md) — Ist-Struktur mit geprüften Code-Ankern.
- [Roadmap](docs/ROADMAP.md) — Zielbild, Etappen, Scope und Versionslinie.
- [Offene Arbeit](todo.md) — ausschließlich offene Punkte, mit Beleg.
- [Changelog](CHANGELOG.md) — abgeschlossene Arbeit je Version.
- [Review Vector Matrix](0-REVIEW-VECTOR-MATRIX.md) — Bewertungsmaßstab für unabhängige Reviews.

<p align="center"><img src="docs/banners/08-orientierung.webp" alt="Kapitel 08: Orientierung — Shinon zeigt auf einen Stadtplan an der Werkstattwand, teal-farbene Routenlinien, Ordner, Kaffeetasse und ein Kater" width="100%"></p>

---

<p align="center">
  <strong>FACTORY</strong><br>
  <sub>Der Agent sagt „fertig“. FACTORY fragt nach dem Zustand, dem Ergebnis und dem Beleg — und legt die Antwort dorthin, wo sie den nächsten Lauf übersteht.</sub>
</p>
