# Review Vector Matrix
## Einheitliches, priorisiertes Bewertungsmodell für unabhängige Senior-Reviews

> **EINSTIEG — FÜR JEDEN REVIEW-AGENTEN ZUERST.**
> Diese Datei gilt für Buffy, Claude, Codex und jeden weiteren Agenten, der in diesem Baum bewertet.
> Sie heißt `0-REVIEW-VECTOR-MATRIX.md`, damit sie alphabetisch vor jeder anderen Datei im
> Wurzelverzeichnis steht. Sie ist sichtbar (kein führender Punkt), ihr Name hat keine Leerzeichen,
> Kommas oder Umlaute. Deshalb steht sie in `ls`, `ls -1` und in jeder alphabetisch sortierten
> Ausgabe vorne — auch in `grep -rl` und `rg --files --sort path`.
> `rg --files` ohne `--sort` listet nach Baumlauf und nicht alphabetisch; die Suche nach ihrem
> Inhalt findet sie trotzdem ohne `--hidden`. Wer einen Review startet, liest sie vor der ersten
> Bewertung. Wer sie nicht liest, bewertet nicht. Der gemeinsame Einstieg aller Agenten steht in
> [AGENTS.md](AGENTS.md), die Kurzfassung für Claude Code in [CLAUDE.md](CLAUDE.md).
>
> **Prüfstand:** Diese Datei ist das Regelwerk, kein Messartefakt. Ein Review ohne genannte
> Revision und ohne ausgeführte Prüfungen bleibt nach Abschnitt 5 `UNVERIFIED`.

**Zweck:** Verschiedene Reviewer sollen dasselbe Produkt mit möglichst ähnlichen Maßstäben untersuchen, Risiken konsistent priorisieren und Scores liefern, die Entscheidungen unterstützen statt persönliche Geschmacksurteile zu dokumentieren.

**Grundsatz:** Analyse vor Bewertung. Beleg vor Behauptung. Ursache vor Lösung. Ein hoher Durchschnitt darf keinen kritischen Defekt verdecken.

---

## 1. Verbindliche Review-Regeln

1. **Keine Bewertung vor der Analyse.** Ohne rekonstruiertes Produktziel, Kernabläufe, Datenmodell, Zustandsübergänge und kritische Grenzen ist kein belastbarer Score zulässig.
2. **Implementierung vor Selbstauskunft.** Bewertet wird beobachtbares Verhalten und nachvollziehbare Implementierungslogik. Produktbeschreibungen, Readmes, Roadmaps und Selbstaudits sind keine Qualitätsbelege und werden nicht benotet. Veraltete oder fehlende Dokumentation ist kein Review-Befund.
3. **Keine erfundenen Befunde.** Jede Kritik braucht einen überprüfbaren Bezug: beobachtetes Verhalten, Datenfluss, Zustandsübergang, Vertragsverletzung, Testassertion oder reproduzierbare Laufzeitbeobachtung.
4. **Analyse und Lösung trennen.** Erst Problem, Ursache, Auswirkung und Reichweite bestimmen. Danach darf eine Optimierungsrichtung genannt werden. Keine vorschnellen Fixlisten, keine erfundenen Pfade, keine implementationsspezifischen Umbaupläne ohne Ursachenbeleg.
5. **Nicht geprüft ist nicht bestanden.** Eine nicht ausführbare Prüfung bekommt den Evidenz-Vermerk `UNVERIFIED` (Definition: [docs/DEFINITIONEN.md](docs/DEFINITIONEN.md)). Sie darf weder als PASS noch als bestätigter Defekt ausgegeben werden.
6. **Komplexität ist kein Qualitätsbonus.** Mehr Module, mehr Tests, mehr Animationen, mehr Metriken oder mehr Code erhöhen den Score nicht automatisch.
7. **Risiko schlägt Durchschnitt.** P0- und kritische P1-Befunde bleiben Release-Blocker, auch wenn andere Kategorien hohe Werte erreichen.
8. **Reviewer bewerten unabhängig.** Vor dem Abgleich werden Einzel-Scores und Befunde nicht gegenseitig beeinflusst.

---

## 2. Analyse-Gate – Voraussetzung für jeden Score

Der Reviewer erstellt zuerst ein kompaktes, belegtes Lagebild. Die Reihenfolge ist verbindlich.

| Analyseschritt | Zu klärende Fragen | Mindestbeleg | Ergebnis |
|---|---|---|---|
| A. Produktziel | Welches reale Problem löst das Produkt? Wer nutzt es? Was ist der entscheidende erfolgreiche Ablauf? Was darf keinesfalls falsch sein? | Aus tatsächlichem Produktverhalten, Bedienoberfläche und implementierten Verträgen abgeleitet | Zielbild und kritische Nutzerergebnisse |
| B. Systemgrenze | Welche Teile gehören zum Produkt, welche sind externe Dienste, Modelle, Provider, Geräte oder Nutzeraktionen? Wo liegen Vertrauens- und Ausfallgrenzen? | Tatsächliche Laufzeit- und Integrationsgrenzen | Systemkontext |
| C. Domänenmodell | Welche Entitäten existieren? Was ist Identität, Instanz, Ressource, Rolle, Eigentümer oder Ausführungsmodell? Welche IDs bleiben stabil? | Verfolgte Datenobjekte und ihre tatsächliche Verwendung | Entitäten- und Ownership-Modell |
| D. Zustandsmodell | Welche Zustände und Übergänge gibt es? Wer darf sie ändern? Was ist Quelle der Wahrheit? Was geschieht bei Parallelität, Wiederholung, Abbruch und Neustart? | Zustandsübergänge, Persistenzverhalten und relevante Kontrollpfade | State Map und Invarianten |
| E. Kernabläufe | Wie läuft mindestens ein zentraler Erfolgspfad vollständig durch? Wo entstehen Nebenwirkungen, Übergaben, externe Aufrufe und sichtbare Rückmeldungen? | Durchgehende Verfolgung über relevante Schichten; wenn möglich Runtime-Trace | End-to-End-Datenfluss |
| F. Fehlerabläufe | Was geschieht bei ungültigen Eingaben, Timeout, Teilfehler, Ausfall, doppelter Zustellung, konkurrierender Änderung und Recovery? | Fehlerpfade und, soweit ausführbar, reproduzierte Negativfälle | Failure Map |
| G. Nutzerverständnis | Kann ein Nutzer Zustand, Ursache, Fortschritt, nächste Aktion und Ergebnis erkennen? Stimmen sichtbare Aussagen mit dem Systemzustand überein? | Tatsächliche Interaktion oder belastbare UI-/Accessibility-Analyse | UX- und Traceability-Bild |
| H. Verifikation | Was wurde tatsächlich gebaut, getestet und zur Laufzeit beobachtet? Welche Prüfungen fehlen oder sind nur oberflächlich? | Commit-bezogene Testausgaben, relevante Assertions und Laufzeitbelege | Evidenz- und Unsicherheitsregister |

### Analyse-Gate: Freigabe zur Bewertung

Ein numerischer Gesamt-Score ist erst zulässig, wenn A–F abgeschlossen sind und H für alle kritischen Kernabläufe mindestens einen nachvollziehbaren Evidenzstatus besitzt. G ist für Produkte mit Nutzeroberfläche verpflichtend.

Fehlt eine wesentliche Analysegrundlage:

- betroffene Kategorie als `UNVERIFIED` markieren;
- keine Lücke durch Vermutungen auffüllen;
- Bewertungsabdeckung ausweisen;
- Gesamt-Score nur als vorläufigen Teilscore ausgeben oder vollständig zurückhalten;
- keine Release-Ready-Aussage treffen.

---

## 3. Bewertungsvektoren und Gewichte

Jeder Vektor wird auf einer Skala von **0.00 bis 10.00** bewertet. Die Unterkriterien eines Vektors werden zunächst einzeln bewertet; daraus entsteht der Vektor-Score. Die Gewichte ergeben zusammen exakt 100 Punkte.

| Nr. | Bewertungsvektor | Gewicht | Was bewertet wird |
|---:|---|---:|---|
| V1 | Produktziel und Kohärenz | 8 % | Reales Nutzerproblem, Zielklarheit, Kernabläufe, funktionale Kohärenz, unnötige Komplexität |
| V2 | Domänenmodell, Identität und Ownership | 12 % | Eindeutige Entitäten, stabile Identitäten, Verantwortlichkeit, Lebenszyklus, kanonische Datenwahrheit |
| V3 | Architektur und Modularität | 9 % | Verantwortungsgrenzen, Abhängigkeitsrichtung, Kopplung, Erweiterbarkeit, kontrollierte Komplexität |
| V4 | Korrektheit, Zustände und Determinismus | 15 % | Invarianten, Zustandsübergänge, Transaktionen, Parallelität, Idempotenz, Reproduzierbarkeit |
| V5 | Datenfluss, Verträge und Integration | 10 % | Schnittstellenverträge, Datenmapping, Validierung, Provenienz, konsistente Identifikatoren, Integrationsverhalten |
| V6 | Fehlertoleranz und Recovery | 10 % | Fehlererkennung, Fehlerisolation, Retry, Timeout, Abbruch, Recovery, ehrliche Fallbacks und Degradationsverhalten |
| V7 | Sicherheit, Berechtigungen und Datenschutz | 8 % | Authentisierung, Autorisierung, Isolation, Geheimnisse, Datenminimierung, Schutz vor unzulässigen Nebenwirkungen |
| V8 | UX, Traceability und Accessibility | 10 % | Verständlichkeit, Statuswahrheit, Herkunftsnachweis, Feedback, Navigation, Tastaturbedienung und Barrierearmut |
| V9 | Visuelles System, Motion und Responsiveness | 7 % | Visuelle Hierarchie, Farbsemantik, typografische Lesbarkeit, Asset-Konsistenz, Bewegungslogik, Breakpoints und Reduced Motion |
| V10 | Performance, Verifikation und Release-Betrieb | 11 % | Ressourcenverhalten, Observability, Aussagekraft der Tests, reproduzierbare Builds, Release-Gates und Rollback-Fähigkeit |
| | **Summe** | **100 %** | |

### Unterkriterien je Vektor

Die folgenden Unterkriterien sind gleichgewichtet, sofern beim jeweiligen Vektor keine eigene Untergewichtung angegeben ist.

**V1 – Produktziel und Kohärenz**
- Zielnutzen: löst das System ein reales, relevantes Problem?
- Kernablauf: führt der Hauptweg mit möglichst wenig unnötigen Schritten zum Ergebnis?
- Kohärenz: passen Funktionen, Interaktionen und Rückmeldungen zum selben Produktziel?
- Scope-Disziplin: unterstützt die Komplexität den Nutzen oder erzeugt sie Nebenprodukte ohne klare Funktion?

**V2 – Domänenmodell, Identität und Ownership**
- Entitätsschärfe: sind fachliche Identität, technische Instanz und Ausführungsressource unterscheidbar?
- Identitätsstabilität: bleiben Identitäten über Neustart, Wechsel, Migration und Umbenennung konsistent?
- Ownership: ist eindeutig, wer einen Zustand oder eine Ressource ändern darf?
- Lebenszyklus: sind Erzeugung, Aktivierung, Wechsel, Stilllegung und Wiederherstellung definiert?
- Datenwahrheit: existiert pro fachlicher Information eine klare kanonische Quelle?

**V3 – Architektur und Modularität**
- Verantwortlichkeit: erfüllt jede Schicht eine klar begrenzte Aufgabe?
- Kopplung: können Teile ohne Kaskadenänderungen angepasst oder geprüft werden?
- Abhängigkeiten: zeigen Abhängigkeiten in kontrollierte Richtungen?
- Erweiterbarkeit: lassen sich neue Rollen, Funktionen oder Integrationen ohne Sonderfalllawine ergänzen?
- Komplexitätskontrolle: ist die Architektur einfacher als das Problem oder baut sie unnötige zweite Wahrheiten?

**V4 – Korrektheit, Zustände und Determinismus**
- Invarianten: bleiben fachliche Regeln unter allen relevanten Übergängen wahr?
- Zustandsautomat: sind erlaubte und verbotene Übergänge eindeutig?
- Atomarität: können Teiloperationen inkonsistente Zwischenzustände hinterlassen?
- Parallelität: werden konkurrierende Änderungen korrekt serialisiert oder konfliktbehandelt?
- Wiederholbarkeit: sind Retries, Replay und Neustart sicher und nachvollziehbar?
- Determinismus: entsteht bei gleichen Eingaben und gleichem Zustand dasselbe relevante Ergebnis, soweit fachlich erforderlich?

**V5 – Datenfluss, Verträge und Integration**
- Vertragsklarheit: sind Ein- und Ausgaben eindeutig und validiert?
- Mapping: bleiben Identität, Rolle, Zustand und Herkunft über Schichtgrenzen erhalten?
- Provenienz: ist nachvollziehbar, aus welcher Quelle eine Aussage oder Kennzahl stammt?
- Versionsverträglichkeit: werden Schema- und API-Änderungen kontrolliert behandelt?
- Integrationsfehler: werden externe Fehler korrekt klassifiziert und nicht als Erfolg kaschiert?

**V6 – Fehlertoleranz und Recovery**
- Fehlererkennung: werden Fehler früh und präzise erkannt?
- Fehlerisolation: bleibt ein Teilfehler auf seinen tatsächlichen Wirkungsbereich begrenzt?
- Wiederaufnahme: sind Retry, Resume und Recovery sicher und idempotent?
- Abbruch und Timeout: enden Ressourcen und Zustände kontrolliert?
- Fallbacks: bleibt die Anzeige ehrlich, wenn Daten fehlen oder ein Dienst ausfällt?

**V7 – Sicherheit, Berechtigungen und Datenschutz**
- Identitätsprüfung: ist klar, wer eine Aktion anfordert?
- Rechteprüfung: werden Rechte serverseitig und an der tatsächlichen Ressource geprüft?
- Isolation: sind Mandanten, Projekte, Workspaces und Vertrauenszonen ausreichend getrennt?
- Geheimnisschutz: werden Schlüssel, Tokens und sensible Daten angemessen behandelt?
- Nebenwirkungsgrenzen: können Nutzer oder Integrationen keine nicht autorisierten Aktionen auslösen?

**V8 – UX, Traceability und Accessibility**
- Zustandsverständnis: erkennt der Nutzer, was gerade geschieht und was blockiert?
- Ursache und nächste Aktion: sind relevante Ursachen und sinnvolle nächste Schritte sichtbar?
- Traceability: lassen sich Status, Fortschritt und Ergebnis auf reale Ereignisse zurückführen?
- Interaktionsfeedback: reagieren Aktionen eindeutig auf Erfolg, Fehler und Wartezustände?
- Accessibility: sind Fokus, Tastatur, Semantik, Kontrast und Screenreader-Verhalten brauchbar?

**V9 – Visuelles System, Motion und Responsiveness**
- Semantik: haben Farben, Formen und Icons stabile, nicht widersprüchliche Bedeutungen?
- Hierarchie: werden Wichtigkeit und Informationsdichte ohne Sucharbeit verständlich?
- Assets: passen Figuren, Bilder, Zustände und Bildzuschnitte zusammen?
- Motion: ist Bewegung kontinuierlich, ursächlich, synchron und nicht bloße Dekoration?
- Responsive Verhalten: bleiben Inhalt und Bedienung über relevante Größen und Reduced-Motion-Einstellungen korrekt?

**V10 – Performance, Verifikation und Release-Betrieb**
- Performance (30 %): Laufzeit, Speicher, Netzwerk, Rendering und Skalierung unter realistischer Last.
- Observability (15 %): aussagekräftige Events, Metriken, Fehlerdiagnose und Korrelation.
- Testqualität (30 %): relevante Assertions, Negativfälle, Integrations- und End-to-End-Abdeckung; nicht bloß Testanzahl.
- Release-Betrieb (25 %): reproduzierbarer Build, verpflichtende Gates, Migrationssicherheit, Rollback und klare Artefaktzuordnung.

---

## 4. Einheitliche Score-Anker

Reviewer dürfen keine freie, rein intuitive Zahl vergeben. Jeder Unterkriterien-Score muss an diesen Ankern ausgerichtet werden. Es werden nur **0.5er-Schritte** vergeben.

| Score-Band | Einheitliche Bedeutung | Bewertungsregel |
|---|---|---|
| 0.0–1.5 | Nicht vorhanden oder fundamental gebrochen | Kernfähigkeit fehlt, widerspricht dem Produktvertrag oder produziert systematisch falsche Ergebnisse. |
| 2.0–3.5 | Schwer mangelhaft | Grundfunktion existiert, aber zentrale Abläufe, Zustände oder Grenzen sind unzuverlässig. Mehrere erhebliche Defekte sind belegt. |
| 4.0–4.5 | Deutlich unter Mindestniveau | Teilweise funktionsfähig, aber wichtige Pfade oder Invarianten brechen; Nutzer müssen mit Unsicherheit oder manuellen Umwegen leben. |
| 5.0–5.5 | Gerade ausreichend / gemischt | Kernfunktion ist erkennbar, aber mehrere relevante Lücken bleiben; Qualität hängt von Bedingungen oder Workarounds ab. |
| 6.0–6.5 | Solide mit klaren Schwächen | Hauptpfade tragen, bekannte Schwächen sind begrenzt; Edge Cases, Integration oder Bedienbarkeit benötigen noch Arbeit. |
| 7.0–7.5 | Gut und belastbar | Weitgehend konsistent, verständlich und überprüft; verbleibende Defekte sind lokal und ohne kritische Nebenwirkung. |
| 8.0–8.5 | Sehr gut | Klare Grenzen, robuste Zustände und gute Nutzerführung; wichtige Fehler- und Grenzfälle sind praktisch verifiziert. |
| 9.0–9.5 | Außergewöhnlich belastbar | Breite, unabhängige Evidenz; auch konkurrierende, negative und Wiederherstellungsszenarien sind sauber beherrscht. Nur geringfügige Restrisiken. |
| 10.0 | Nachweislich exzellent | Nicht bloß fehlerfrei im Test: wiederholt unter repräsentativen Bedingungen verifiziert, verständlich, effizient und ohne bekannte wesentliche Schwäche im Bewertungsbereich. |

### Regeln gegen Score-Inflation

- **5.0 ist kein Lob**, sondern die Schwelle für eine gerade noch tragfähige Teilfunktion.
- 7.0 verlangt konkrete Evidenz für die relevanten Hauptpfade.
- 8.0 verlangt zusätzlich nachgewiesene Edge-Case-Behandlung.
- 9.0 verlangt unabhängige Wiederholung und belastbare Negativ-/Recovery-Prüfung.
- 10.0 ist selten und darf nicht aus „keinen Fehler gefunden“ abgeleitet werden.
- Ein Feature zählt nicht als vorhanden, nur weil ein UI-Element, Datenfeld, Testname oder Interface existiert.
- Fehlende Evidenz wird als Unsicherheit ausgewiesen; sie darf nicht in einen positiven Score umgedeutet werden.

---

## 5. Evidenzstufen und Bewertungssicherheit

Jeder Vektor erhält neben dem Score eine Evidenzstufe und eine Vertrauensangabe.

| Stufe | Evidenz | Was sie belegt | Was sie nicht belegt |
|---|---|---|---|
| E0 | Keine direkte Prüfung | Nichts Belastbares | Keine Aussage über Qualität oder Fehlerfreiheit |
| E1 | Statische Analyse | Tatsächliche Kontrollflüsse, Abhängigkeiten, Datenverträge und erkennbare Logikfehler | Korrektes Verhalten zur Laufzeit |
| E2 | Relevante Tests mit geprüften Assertions | Bestimmte Invarianten und erwartete Fälle | Vollständige Nutzerabläufe oder nicht abgedeckte Fälle |
| E3 | Beobachteter Build-/Runtime-/UI-/Integrationsablauf | Tatsächliches Verhalten in einer definierten Umgebung | Allgemeine Fehlerfreiheit unter anderen Bedingungen |
| E4 | Unabhängig wiederholte Verifikation inklusive negativer und Recovery-Fälle | Reproduzierbarkeit und Belastbarkeit der geprüften Aussagen | Absolute Fehlerfreiheit außerhalb des geprüften Umfangs |

**Vertrauen je Vektor:**
- `NIEDRIG`: überwiegend E1 oder wichtige Teile nicht ausführbar.
- `MITTEL`: passende E2-Prüfungen oder partielle Runtime-Evidenz, aber relevante Lücken.
- `HOCH`: E3 für den kritischen Verhaltensteil und passende E2-Assertions; bei hohen Risiken zusätzlich E4.

Scores von 9.0 oder höher benötigen E4 für den bewerteten Sachverhalt. Ein Reviewer darf einen hohen Code-Qualitäts-Score nicht mit einem hohen Runtime-Vertrauen verwechseln.

### Nicht ausgeführte Prüfungen

Bei nicht verfügbaren Umgebungen, fehlenden Zugangsdaten oder nicht reproduzierbarem Setup:
- Vermerk `UNVERIFIED` statt PASS/FAIL.
- betroffene Vektoren und Unterkriterien nennen;
- erklären, welche Aussage deshalb nicht getroffen werden kann;
- Bewertungsabdeckung und Vertrauensstufe reduzieren;
- Release-Freigabe für kritische, ungeprüfte Abläufe sperren.

---

## 6. Befund-Priorisierung

Priorität wird unabhängig vom Kategorie-Score bewertet. Jeder Befund bekommt einen Impact-, Likelihood- und Exposure-Wert.

### Risikomodell

`Risikoindex = Impact × Likelihood × Exposure`

| Faktor | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Impact | Kosmetisch | Kleine lokale Einschränkung | Relevanter Workflow beeinträchtigt | Kernworkflow oder fachliches Ergebnis falsch | Datenverlust, unautorisierte Aktion, Sicherheits-/Vertrauensbruch oder irreversible Wirkung |
| Likelihood | Rein theoretisch | Seltene Sonderbedingung | Reproduzierbar unter bestimmten Bedingungen | Häufig | Normaler oder erwartbarer Ablauf |

**Exposure:** `1` einzelner interner Fall · `2` begrenzte Nutzergruppe/Funktion · `3` breiter Produktbereich · `4` systemweit oder externe Nutzer.

| Priorität | Risikoindex | Bedeutung | Release-Wirkung |
|---|---:|---|---|
| P0 | 50–100 | Kritisch: Sicherheitsgrenze, Datenintegrität, irreversible Wirkung oder zentraler Produktablauf schwer beschädigt | Sofortiger NO-GO |
| P1 | 25–49 | Hoch: Kernfunktion falsch, wichtige Daten-/Identitätsverwechslung, wesentlicher Ablauf blockiert oder unzuverlässig | Release-Blocker; Ausnahme nur mit expliziter Begrenzung und akzeptiertem Restrisiko |
| P2 | 10–24 | Mittel: begrenzter Funktionsverlust, relevanter Edge Case oder spürbare UX-/Performance-Degradation | Kann mit dokumentierter Risikozustimmung in einen begrenzten Release |
| P3 | 1–9 | Niedrig: lokale Politur, geringe Unklarheit oder kosmetische Inkonsistenz | Kein alleiniger Release-Blocker |

### Prioritäts-Overrides

Unabhängig vom rechnerischen Index gilt:
- bestätigte unautorisierte Aktionen oder Umgehung einer Sicherheitsgrenze: mindestens P0;
- bestätigter irreversibler Verlust oder Korruption kritischer Daten: mindestens P0;
- falsche Identität, falscher Eigentümer oder falscher Zustand in einem kritischen Kernablauf: mindestens P1;
- ein Fehler, der nachweislich falsche Erfolge meldet oder wichtige Fehler systematisch verschweigt: mindestens P1, bei Sicherheits-/Datenintegritätswirkung P0.

Reviewer dürfen Prioritäten nicht aufgrund von Aufwand, persönlicher Sympathie für eine Implementierung oder vermuteter späterer Behebbarkeit herabsetzen.

---

## 7. Score-Berechnung

### Vektor-Score

Jedes Unterkriterium wird in 0.5er-Schritten bewertet. Der Vektor-Score ist der arithmetische Mittelwert seiner Unterkriterien, auf zwei Dezimalstellen gerundet.

Für V10 gelten die oben festgelegten internen Gewichte von 30/15/30/25 Prozent.

### Gesamt-Qualitätsscore

`Gesamt-Score = Σ (Vektor-Score × Vektor-Gewicht) / 100`

Der Gesamt-Score wird auf zwei Dezimalstellen gerundet.

### Bewertungsabdeckung

`Abdeckung = Summe der Gewichte bewerteter Vektoren / 100`

- `100 %`: alle Vektoren bewertet.
- `90–99 %`: vorläufiger Score; offene Lücken ausdrücklich ausweisen.
- `80–89 %`: nur eingeschränkt aussagekräftiger Teilscore.
- `< 80 %`: kein Gesamt-Score; nur Einzelbewertungen zulässig.

`UNVERIFIED` darf nicht wie ein Null-Score behandelt werden. Es darf aber auch nicht still aus dem Nenner verschwinden. Immer Score und Abdeckung gemeinsam ausweisen.

### Release-Score und harte Obergrenzen

Der Release-Score startet beim Gesamt-Qualitätsscore. Danach gelten harte Obergrenzen:

| Zustand | Maximal zulässiger Release-Score |
|---|---:|
| Mindestens ein offener P0 | 1.99 |
| P1 in Kernworkflow, Sicherheit oder Datenintegrität | 3.99 |
| Andere offene P1-Befunde | 5.99 |
| Kritische Kernabläufe zur Laufzeit nicht verifiziert | 6.99 |
| Bewertungsabdeckung unter 90 % | 6.99 und nur vorläufig |
| Keine offenen P0/P1, kritische Abläufe verifiziert und Release-Gates bestanden | Gesamt-Qualitätsscore, maximal 10.00 |

Formel: `Release-Score = min(Gesamt-Score, zutreffende Obergrenze)`.

Diese Obergrenzen verhindern, dass beispielsweise eine schöne Oberfläche einen kritischen Datenfehler rechnerisch überstimmt.

---

## 8. Verbindliche Release-Urteile

| Urteil | Mindestbedingungen |
|---|---|
| **NO-GO** | Mindestens ein P0; P1 in Kernworkflow/Sicherheit/Datenintegrität; verpflichtendes Gate fehlgeschlagen; oder ein kritischer Ablauf ist in seinem Ergebnis nicht vertrauenswürdig. |
| **NUR MIT AUFLAGEN / QUARANTÄNE** | Kein P0, aber offene P1 außerhalb des unbeschränkten Kernpfads oder erhebliche Evidenzlücken. Veröffentlichung höchstens isoliert, begrenzt, mit kontrollierter Exposition und Rücknahmeoption. |
| **BEDINGT RELEASEFÄHIG** | Kein P0; P1 behoben oder mit konkreter technischer Begrenzung und ausdrücklich akzeptiertem Restrisiko; mindestens 90 % Bewertungsabdeckung; alle kritischen Kernabläufe zur Laufzeit geprüft; Rücknahme-/Recovery-Pfad vorhanden. |
| **RELEASE-READY** | Keine offenen P0/P1; Gesamt- und Release-Score mindestens 8.50; mindestens 95 % Bewertungsabdeckung und alle kritischen Vektoren bewertet; kritische Abläufe unabhängig verifiziert; relevante Tests/Gates bestanden; Rollback und Datenwiederherstellung geprüft. |

Ein Score allein kann niemals RELEASE-READY auslösen. Die Bedingungen müssen gleichzeitig erfüllt sein.

---

## 9. Reviewer-Kalibrierung und Übereinstimmung

Ziel ist nicht, Meinungsverschiedenheiten wegzumitteln, sondern sie an Evidenz zu binden.

1. Mindestens zwei Reviewer analysieren denselben Commit-/Build-Stand unabhängig.
2. Beide verwenden dieselben Produktgrenzen, Kernabläufe und Bewertungsgewichte.
3. Jeder vergibt zuerst eigene Unterkriterien-Scores, Evidenzstufen und Prioritäten.
4. Erst danach werden die Ergebnisse verglichen.
5. Abweichung von mehr als **1.00 Punkten** bei einem Vektor erfordert eine begründete Kalibrierung anhand konkreter Evidenz.
6. Abweichende Prioritäten werden über Impact, Likelihood, Exposure und Overrides geklärt. Bis zur Klärung gilt die höhere belegte Priorität.
7. Der finale Vektor-Score ist der Median der unabhängig vergebenen Scores nach Evidenzabgleich. Nicht belegbare Positionen werden nicht durch Mehrheitsmeinung legitimiert.
8. Bleibt die Abweichung über 1.00 Punkten, wird der Vektor als `DISPUTED` markiert; ein uneingeschränkter Release-Ready-Status ist ausgeschlossen.

Zusätzlich berichten:
- Score-Spanne je Vektor;
- größte Abweichung zwischen Reviewern;
- Anteil gemeinsam bestätigter Befunde;
- Anzahl `UNVERIFIED`- und `DISPUTED`-Vektoren;
- Bewertungsabdeckung;
- Evidenzvertrauen.

### Was Reviewer nicht tun dürfen

- Keine Zahlen aus Testanzahl, Commitmenge, Codeumfang oder Dokumentationsumfang ableiten.
- Keine Behauptung aus einer bloßen Existenz von Komponenten, Tests oder UI-Elementen ableiten.
- Keine hypothetischen Fehler als bestätigte Defekte einstufen.
- Keine Runtime-Eigenschaften aus statischer Analyse behaupten.
- Keine Doku-Aktualität oder Doku-Vollständigkeit bewerten.
- Keine konkreten Fixes, Pfade oder Umbaupläne vor abgeschlossener Ursachenanalyse vorgeben.
- Keine positiven Gesamturteile verwenden, um einen kritischen Befund rhetorisch abzuschwächen.

---

## 10. Einheitliches Finding-Format

Jeder relevante Befund wird in derselben Struktur festgehalten:

| Feld | Inhalt |
|---|---|
| Finding-ID | Stabile, review-interne Kennung |
| Kategorie | Einer der zehn Bewertungsvektoren |
| Priorität | P0 / P1 / P2 / P3 |
| Kurzbefund | Eine präzise Aussage über das beobachtete Problem |
| Evidenz | Beobachtung, Datenfluss, Zustandsübergang, Assertion oder Runtime-Trace; auf denselben geprüften Stand bezogen |
| Ursache | Nachvollziehbare technische oder fachliche Ursache, nicht bloß Symptom |
| Auswirkung | Konkreter Effekt auf Nutzer, Daten, Sicherheit, Betrieb oder Produktziel |
| Reichweite | Betroffene Nutzer, Entitäten, Abläufe und Systemgrenzen |
| Reproduzierbarkeit | Immer / häufig / bedingt / bisher nicht reproduziert |
| Evidenzstufe | E1–E4 |
| Vertrauen | Niedrig / Mittel / Hoch |
| Optimierungsrichtung | Prinzipielle Zielbedingung, keine ungeprüfte Fix-Anweisung |
| Abnahmekriterium | Beobachtbares Ergebnis, das den Befund nachweislich schließt |

Ein Finding ohne Evidenz, Ursache oder Auswirkung ist keine abgeschlossene Review-Aussage.

---

## 11. Standardformat des Review-Ergebnisses

Jeder unabhängige Reviewer liefert die Ergebnisse in dieser Reihenfolge:

1. **Prüfstand:** geprüfte Revision, Build-/Runtime-Umgebung, tatsächlich ausgeführte Prüfungen.
2. **Analyse-Lagebild:** Produktziel, Systemgrenzen, Entitäten/Ownership, Zustandsmodell, Kernabläufe und Failure Map.
3. **Analyse-Gate:** bestanden / nicht bestanden; offene Erkenntnislücken.
4. **Vektor-Matrix:** zehn Scores, Gewichte, Unterkriterien, Evidenzstufe und Vertrauensgrad.
5. **Findings:** nach P0 → P1 → P2 → P3 sortiert, nicht nach persönlicher Vorliebe.
6. **Gesamt-Score:** gewichteter Qualitätsscore plus Bewertungsabdeckung.
7. **Release-Score:** mit angewendeten Obergrenzen und konkreten Blockern.
8. **Release-Urteil:** genau eines der vier definierten Urteile.
9. **Versionsempfehlung:** PATCH / MINOR / MAJOR / KEIN BUMP, nur auf Grundlage des freigabefähigen Änderungsumfangs.
10. **Unsicherheiten und Dissens:** alles, was nicht geprüft, nicht reproduziert oder zwischen Reviewern strittig blieb.

### Version-Bump-Regel

- **KEIN BUMP / BLOCKIERT:** kein freigabefähiger Stand oder Release-Gate nicht bestanden.
- **PATCH:** rückwärtskompatible Fehlerkorrektur ohne neue fachliche Fähigkeit oder inkompatiblen Vertrag.
- **MINOR:** rückwärtskompatible neue Fähigkeit oder fachliche Erweiterung.
- **MAJOR:** inkompatible Änderung an öffentlichem Vertrag, Verhalten, Datenmodell oder Migrationsanforderung.

Der Version-Bump wird erst nach der Release-Entscheidung festgelegt, nicht als Belohnung für Arbeitsumfang.

---

## 12. Kompakte Review-Karte zum Wiederverwenden

```text
REVIEW VECTOR MATRIX

Prüfstand / Revision:
Build- und Runtime-Umgebung:
Reviewer:

ANALYSE-GATE
[ ] Produktziel und kritische Ergebnisse ermittelt
[ ] Systemgrenzen und externe Abhängigkeiten rekonstruiert
[ ] Entitäten, Identitäten und Ownership geklärt
[ ] Zustandsmodell, Invarianten und Persistenz verfolgt
[ ] Kritische Kernabläufe end-to-end analysiert
[ ] Fehler-, Parallelitäts- und Recovery-Verhalten analysiert
[ ] Nutzerverständnis und Traceability betrachtet
[ ] Evidenz- und Unsicherheitsregister erstellt
Gate: PASS / FAIL

VEKTOREN
V1 Produktziel und Kohärenz                 8 %   Score:      Evidence:   Confidence:
V2 Domänenmodell / Identität / Ownership   12 %   Score:      Evidence:   Confidence:
V3 Architektur und Modularität              9 %   Score:      Evidence:   Confidence:
V4 Korrektheit / State / Determinismus     15 %   Score:      Evidence:   Confidence:
V5 Datenfluss / Verträge / Integration     10 %   Score:      Evidence:   Confidence:
V6 Fehlertoleranz / Recovery               10 %   Score:      Evidence:   Confidence:
V7 Sicherheit / Rechte / Datenschutz       8 %   Score:      Evidence:   Confidence:
V8 UX / Traceability / Accessibility       10 %   Score:      Evidence:   Confidence:
V9 Visual / Motion / Responsiveness         7 %   Score:      Evidence:   Confidence:
V10 Performance / Tests / Release          11 %   Score:      Evidence:   Confidence:

Gesamt-Qualitätsscore:
Bewertungsabdeckung:
Release-Score nach Obergrenzen:
P0 / P1 / P2 / P3:
Release-Urteil: NO-GO / QUARANTÄNE / BEDINGT RELEASEFÄHIG / RELEASE-READY
Version-Bump: KEIN BUMP / PATCH / MINOR / MAJOR

Größte belegte Risiken:
Nicht verifizierte Aussagen:
Reviewer-Dissens:
```

---

## 13. Bewertungsphilosophie in einem Satz

**Bewerte nicht, wie überzeugend das System aussieht oder wie umfangreich es gebaut wurde, sondern wie zuverlässig es sein erklärtes Ziel unter realen, fehlerhaften und konkurrierenden Bedingungen erreicht – und wie eindeutig sich jede relevante Aussage auf tatsächliches Verhalten zurückführen lässt.**
