# FACTORY

<p align="center">
  <img src="docs/banners/hero.webp" alt="Agent Factory: Roboter arbeiten in einer warm beleuchteten Werkstatt zwischen Servern, Pflanzen und Hologrammen" width="100%">
</p>

<p align="center">
  <strong>Agenten rein. Arbeit raus. Dazwischen: ein System, das jeden Schritt nachvollziehbar macht.</strong><br>
  <sub>Eine lokale Agenten-Runtime mit hierarchischer Delegation, persistentem Gedächtnis, adaptivem Modell-Routing und einem Leitstand, der den laufenden Betrieb sichtbar macht.</sub>
</p>

<details>
<summary><strong>Kapitel 00 · Ein ganz normaler Morgen in der Stadt</strong></summary>

<p align="center">
  <img src="docs/story/agent-factory-city.webp" alt="Cozy Anime-Stadt bei Sonnenuntergang mit einer kleinen FACTORY-Werkstatt im lebendigen Stadtviertel" width="78%">
</p>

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
> **FACTORY ist eine lokale Laufzeit für koordinierte Agentenarbeit.** Ein Auftrag wird angenommen, zerlegt, delegiert, ausgeführt, geprüft und anhand seiner Ergebnisse bewertet. Orchestrator, Manager und Spezialisten arbeiten nicht nur mit Rollenbeschreibungen: Werkzeugrechte, Job-Zustände, Contracts, Nachrichten, Routing-Entscheidungen und Evidenz werden durch die Runtime verwaltet.
>
> Standardadresse: `http://127.0.0.1:7717` · Persistenz: SQLite · Bedienung: Web-Leitstand, HTTP API und MCP über stdio.
>
> **Review-Agenten lesen zuerst die [Review Vector Matrix](0-REVIEW-VECTOR-MATRIX.md).** Sie ist der verbindliche Bewertungsmaßstab für jedes unabhängige Review. Einstieg für alle Agenten: [AGENTS.md](AGENTS.md).
>
> **Dieses README ist der Einstieg, nicht das Handbuch.** Mechanik und Tests stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md), Struktur in der [Architektur](docs/ARCHITEKTUR.md), Absicht in der [Roadmap](docs/ROADMAP.md), Zahlen in der [Zahlen-CSV](docs/metrics/factory-metrics.csv). Welches Dokument was besitzt, sagt der [Doku-Kanon](docs/DOKU.md).

<p align="center">
  <img src="docs/banners/characters/vannon.webp" alt="Vannon, Solo Developer. Menschlicher Betreiber, Richtung und Scope." width="100%">
</p>

## Was FACTORY ist

FACTORY ist ein lokaler Agenten-Daemon mit hierarchischer Delegation und einem persistenten Betriebsmodell. Er verwaltet nicht bloß mehrere Chats. Er verwaltet Arbeit: Wer hat welchen Auftrag? Wer hat ihn delegiert? Welche Werkzeuge durfte der Agent benutzen? Welche Nachrichten sind angekommen? Was wurde verändert? Welche Prüfung ist tatsächlich gelaufen? Und worauf stützt sich der Abschluss?

Der zentrale Unterschied liegt zwischen einer behaupteten Rolle und einer durchgesetzten Runtime-Regel. Ein Prompt kann einen Agenten bitten, nur zu lesen. Die Runtime kann ihm das Schreibwerkzeug entziehen. Ein Modell kann einen Job als erledigt bezeichnen. Die Runtime kann den Contract ablehnen, solange Kinder laufen oder Evidenz fehlt. Ein Retry kann einen neuen Versuch starten; er löscht nicht den alten Fehler aus der Historie.

**Der Betreiber gibt Ziel und Abnahme vor. FACTORY organisiert den Arbeitsfluss und hält seine Zustände, Entscheidungen und Ergebnisse fest.**

> „Fertig“ ist ein Status, kein Beweis.
>
> „Getestet“ braucht einen tatsächlichen Testlauf und dessen Ergebnis.
>
> „Geändert“ braucht eine nachvollziehbare Änderung.
>
> „Nicht möglich“ braucht einen Zustand und einen Grund, nicht bloß Funkstille.

<p align="center">
  <img src="docs/banners/characters/shinon.webp" alt="Shinon, Orchestratorin. Planung, Delegation und Überblick." width="100%">
</p>

## Ein Auftrag, sieben Stationen

1. **Planung:** Auftrag, Zielzustand, Teilaufgaben und Abnahmekriterien werden strukturiert.
2. **Plan-Review:** Ein unabhängiger Prüfschritt untersucht Annahmen, Abhängigkeiten und Lücken.
3. **Implementierung:** Schreibberechtigte Agenten setzen freigegebene Änderungen um.
4. **Review:** Änderungen und Ergebnisse werden gegen den Auftrag geprüft.
5. **Härtung:** Findings werden bearbeitet und erneut geprüft.
6. **Endabnahme:** Contracts, Tests und Evidenz entscheiden über den Missionszustand.
7. **Release:** Git-Operationen laufen über den separaten Release-Service und brauchen die ausdrückliche Freigabe des Betreibers.

Die konkrete Delegation kann tiefer oder breiter ausfallen. Die sieben Stationen beschreiben den Ablauf, keine künstliche Obergrenze für den Jobbaum.

> **Szene 02 · Arbeitsteilung statt Agenten-Stau**
>
> Der Orchestrator erkennt Abhängigkeiten, schneidet den Auftrag in sinnvolle Arbeit und delegiert an Manager. Die Manager verteilen weiter, bis Spezialisten konkrete, ausführbare Aufgaben haben.
>
> „Wie viele Agenten brauchen wir?“
>
> „Die, die der Auftrag sinnvoll beschäftigt. Nicht die, die auf einem Werbeplakat gut aussehen.“

## Die Hausordnung, kurz

- **Lesen und Schreiben sind getrennte Rechte.** Researcher lesen, der Editor schreibt, der Test-Agent testet, Manager delegieren. Es gibt keine allgemeine Shell für Modelljobs.
- **Ein Contract ist eine prüfbare Abschlussbedingung.** „Done“ beendet keine Diskussion; Contract, Evidenz und offene Kindjobs tun es.
- **Fehler bleiben Teil der Historie.** Ein Reparaturjob referenziert den alten Job über `replaces_job_id`; er löscht ihn nicht.

Die sechs Regeln im Detail, inklusive Patchen, Kontextbudget und Skill-Lernen, stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#hausordnung).

## GitHub und die optionale Git-QA

Der GitHub-Drawer verbindet per OAuth oder übernimmt eine lokale `gh`-Anmeldung.
Danach lädt er die Branch-Tabelle automatisch: ahead/behind, Diff-Dateien,
Löschungen, letzter Commit und offene PRs mit Titel. Worktrees und Vertrauen
liegen in einem eingeklappten Bereich; ein PR lässt sich aus der Übersicht
öffnen. Der Konnektor merged nicht und löscht keine Branches.

Die Git-QA-Pipeline ist **opt-in pro Repository**. Ohne „GitHub der Factory
anvertrauen“ entsteht nur ein lesbarer Plan. Mit Opt-in prüft sie höchstens drei
Branches parallel in Wegwerf-Worktrees, rebased gegen `origin/<default>` und
pusht ausschließlich neue `factory/integration/<branch>`-Refs plus PRs.
Vor Stufe 3 prüft ein Modell den Plan; ohne gültige Freigabe wird nicht
gepusht. Konflikte und unklare Datenlöschung werden zur Team-Eskalation;
`main` wird nie automatisch gemerged. Die Stufen 0–5 stehen in
[`docs/ARCHITEKTUR.md`](docs/ARCHITEKTUR.md#git-qa-und-eskalationsstufen).

<p align="center">
  <img src="docs/banners/characters/lhytaria.webp" alt="Lhytaria, Edit-Expertin. Präzise Änderungen und Patch-Management." width="100%">
</p>

## Werk- und Zwischenberichte

Bei jeder Kontextkompression öffnet sich ein Zwischenbericht mit einem kurzen
Klang und einer blinkenden Meldung. Er zeigt die Verdichtung selbst: Ebene,
Methode, Byte-Bilanz, Digest, Belege und Grenzen. Kein zweiter Modellaufruf,
keine erfundene Zusammenfassung. Ein Job-Ende öffnet keinen Bericht
automatisch; der Abschluss bleibt über das Job-Drawer und das Archiv erreichbar.

Die fünf Hauptagenten haben je eine eigene Stimme, ein eigenes Rollenprofil und
einen eigenen Aufbau: Shinon ordnet die **Lage** und den nächsten Zug, Vannon
prüft und liefert auf der **Werkbank**, Lhytaria schneidet und liest im
**Uhrwerk** nach, Lillith legt den **Einwand** auf den Tisch, Jenova prüft
**Belege** und Gegenprobe. Rolle, Blick, Ausgabe und die Sätze, die ein Agent
nicht sagt, stehen im Profil; die Stimme ist fest gebunden. Struktur, Klang und
ein kurzer Zusatz bleiben wählbar. Fließtext nutzt Serif oder Sans, nie
Technik-Monospace. Berichte bleiben im Büro als Aushang abrufbar, auch nach
einem Neustart; bei mehreren gleichzeitigen Kompressionen wartet der nächste
Bericht in einer Queue. Ein Replay alter Ereignisse öffnet kein Fenster.

## FAQ

<p align="center">
  <img src="docs/banners/faq.jpg" alt="Ein Roboter erklärt an einer Tafel voller Fragezeichen die FACTORY-Grundlagen; eine Katze schläft daneben" width="100%">
</p>

### Warum nicht einfach Tool XY?

Weil ein Chat mit einer Rollenbeschreibung noch keine Runtime ist. Wenn du eine Unterhaltung willst, nimm einen Chat — der ist dafür besser. Wenn du Arbeit mit Zustand, Rechten, Abnahmebedingungen und einer Historie willst, die einen Neustart überlebt, brauchst du etwas, das diese Zustände führt. FACTORY ist genau dieses Etwas und ausdrücklich kein Modell, kein Hosting und kein Allheilmittel. Die Systembeschreibung nennt die Grenzen; die Roadmap nennt das Zielbild.

### Und woher weiß ich, dass das stimmt?

Aus diesem README: gar nicht. Prosa ist kein Beleg, auch keine gut formulierte. Der Beleg ist der lokale Lauf: `npm test`, die Architektur-Anker, die Evidenz unter `docs/audits/`, und die Zahlen-CSV mit ihrem datumsechten Stand. Das schnelle Gate ist der Einstieg; [die Tiefenabnahme](docs/SYSTEMBESCHREIBUNG.md#was-ist-das-tiefen-gate) ist derzeit rot und steht mit Beleg in [`todo.md`](todo.md). Wenn ein Dokument etwas behauptet und der Baum widerspricht, ist das Dokument rot — dafür gibt es das Gate. „Fertig“ bleibt ein Status; der Beweis ist eine andere Datei.

### Beim Starten kommt ein Fehler — was mache ich falsch?

Meistens eine der drei langweiligen Sachen: Node ist älter als 24.15, `npm install` fehlt, oder Port 7717 ist schon belegt. Prüfe `node --version`, installiere die Abhängigkeiten und schau in den Daemon-Log. Fehlt ein Provider-Key, startet die Runtime trotzdem — sie kann nur nichts routen. Wenn es danach noch rot ist: [`todo.md`](todo.md) lesen, nicht die README dreißigmal. Offene Fehler stehen dort mit Beleg, nicht als Betriebsgeheimnis.

<p align="center">
  <img src="docs/banners/beweis.jpg" alt="Ein Roboter-Inspektor prüft gestempelte Papiere mit der Lupe; Beleg statt Behauptung" width="100%">
</p>

### Warum gibt es keinen CI-Lauf?

Weil auf dem Konto keine Actions laufen — der Zugang ist gesperrt, und ein Workflow, der beim Start scheitert, ist kein Qualitätsmerkmal. Also gibt es keine Workflow-Datei und keine Aussage, die eine CI als Beleg behauptet. Der lokale Gate-Lauf ist der Nachweis. Ein grüner Haken auf fremden Servern wäre auch nur ein weiterer Status.

### Warum ist das README so kurz geworden?

Weil ein Handbuch, das alles erklärt, irgendwann nichts mehr erklärt. Die Testmatrix, die Provider-Details und die Betriebsregeln stehen jetzt in der Systembeschreibung, die Struktur in der Architektur. Das README macht den Einstieg und beantwortet Fragen; deshalb muss es seltener angefasst werden. Der [Doku-Kanon](docs/DOKU.md) hält diese Aufteilung fest, und ein Gate prüft sie.

### Kann ich das im Team betreiben?

Nicht als geteilten Dienst. SQLite und Daemon sind für einen lokalen Betreiber ausgelegt; Auth, Mehrbenutzerbetrieb und Hosting sind ausdrücklich außerhalb des Scopes. Wer das ändern will, braucht einen eigenen Auftrag mit eigenem Datenmodell — nicht einen zweiten Key auf derselben Instanz.

### Warum sehen die Agenten aus wie Anime-Figuren?

Weil ein Leitstand aus grauen Rechtecken niemanden motiviert, Arbeit zu prüfen. Die Figuren sind redaktionelle Perspektiven, keine Runtime-IDs: Vannon steht für den Betreiber, Shinon für Orchestrierung, Lhytaria für präzise Änderungen, Lillith für adversariales Review, Jenova für unabhängigen Belegabgleich. Die Laufzeit besitzt neun eigene Seed-Identitäten — Kuro, Aoi, Ren, Sora, Mio, Yui, Nao, Hana und Rin. Welche Aufgaben und Werkzeuge eine Instanz erhält, bestimmen weiterhin Rollenprofil, Capabilities und Job-Hierarchie.

<p align="center">
  <img src="docs/banners/characters/lillith.webp" alt="Lillith, The Evil Rein. Adversariales Review, Risikoprüfung und Fehlersuche." width="100%">
</p>

<p align="center">
  <img src="docs/banners/characters/jenova.webp" alt="Jenova, Crosscheckerin. Unabhängiger Abgleich von Behauptung, Testlauf und Artefakt." width="100%">
</p>

## Starten

Voraussetzung ist **Node.js 24.15 oder neuer**; die Runtime verwendet die eingebaute `node:sqlite`-API.

```bash
node --version
npm install
npm start
```

Der Leitstand ist anschließend unter **http://127.0.0.1:7717** erreichbar. Der Daemon lässt sich auch im Vordergrund starten (`node factory/server.mjs`), der MCP-Server über stdio (`node factory/mcp.mjs`). Docker, Provider-Keys und alle Testkommandos stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#starten-und-docker).

<p align="center">
  <img src="docs/banners/05-start.webp" alt="Kapitel 05: Start und Käfig — Vannon sitzt mit Kopfhörern neben der geöffneten Serverluke, warmes Amberlicht, Kabel, Pflanzen und ein schlafender Kater" width="100%">
</p>

## Was FACTORY nicht kann

FACTORY macht Abläufe nachvollziehbar und erzwingt definierte Übergänge. Sie kann nicht jede inhaltliche Behauptung eines Modells automatisch verifizieren.

- **Einzelplatz, Loopback:** kein Mehrbenutzerbetrieb, keine öffentliche Freigabe ohne eigene Härtung.
- **Keine inhaltliche Wahrheit:** ein valider Contract bestätigt Struktur, nicht die Wahrheit jeder Aussage.
- **Keine Provider-Garantie:** Keys, Quoten und Modellverfügbarkeit ändern sich außerhalb der Runtime.
- **Keine Crash-Atomizität:** die Patch-Engine rollt gewöhnliche Fehler zurück, nicht jeden beliebigen Dateisystemzustand.

Die vollständige Liste und die Begründung stehen in der [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md#grenzen-und-betrieb).

<p align="center">
  <img src="docs/banners/07-grenzen.webp" alt="Kapitel 07: Grenzen — Lillith steht im Regen hinter einer rot glühenden Grenzlinie vor dem verschlossenen Tor, magentafarbenes Gegenlicht" width="100%">
</p>

## Wo liegt was

- [Doku-Kanon](docs/DOKU.md) — welches Dokument welche Wahrheit besitzt und wann es geändert wird.
- [Systembeschreibung](docs/SYSTEMBESCHREIBUNG.md) — Mechanik, Router, Betrieb, Tests, technische Nachträge.
- [Roadmap](docs/ROADMAP.md) — Zielbild, Etappen, Scope und Versionslinie.
- [Offene Arbeit](todo.md) — ausschließlich offene Punkte, mit Beleg.
- [Changelog](CHANGELOG.md) — abgeschlossene Arbeit je Version; Überlauf im [Archiv](docs/changelog/ARCHIV.md).
- [Architektur](docs/ARCHITEKTUR.md) — Ist-Struktur mit geprüften Code-Ankern.
- [Zahlen-CSV](docs/metrics/factory-metrics.csv) — datierte Kennzahlen, Aufbau in [docs/metrics](docs/metrics/README.md).
- [Meilensteine](MILESTONES.md) — Tiefenarchiv der Aufträge vor dem Changelog.
- [Runtime-Handbuch](factory/README.md) — API, MCP, Datenbank, Provider und Docker.
- [Interne Hooks](factory/hooks/README.md) — wer was darf und wer besser die Finger davon lässt.
- [Leitstand-Design](factory/ui/DESIGN.md) — wie die Oberfläche gedacht ist.
- [Bühnen-Identitäten](factory/identities.csv) — neun Rollen mit Ton, Idle-Satz und Stage-Text.
- [Factory-Skill](skill/factory-daemon/SKILL.md) — Bedienungsanleitung für Agenten.
- [Gewichtssystem](docs/weights.md) — welche Zahl was bedeutet und was nicht gewichtet ist.

<p align="center">
  <img src="docs/banners/08-orientierung.webp" alt="Kapitel 08: Orientierung — Shinon zeigt auf einen Stadtplan an der Werkstattwand, teal-farbene Routenlinien, Ordner, Kaffeetasse und ein Kater" width="100%">
</p>

---

<p align="center">
  <strong>FACTORY</strong><br>
  <sub>Dein Agent sagt „fertig“. FACTORY fragt nach dem Zustand, dem Ergebnis und dem Beleg.</sub>
</p>
