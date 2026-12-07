# Project memory

## Product intent & audience

- **FACTORY Living Studio**: cozy Anime-Büro-Oberfläche, die die vorhandene Factory-Runtime visualisiert. Runtime = alleinige Wahrheit; UI beobachtet, interpretiert und projiziert nur (`Runtime → Ereignisse → Darstellung`).
- Einzelner Dienst: Runtime und Oberfläche laufen zusammen; keine zweite Anwendung, kein React/Vite-Umbau ohne nachgewiesenen Nutzen.
- Zielgruppen-Relevanz: vollständige Bedienbarkeit auch auf schwacher Hardware; Betrieb der Factory muss auch bei komplett abgeschalteter visueller Ebene funktionieren.

## Brand personality & voice

- Cozy, warm, lebendig — aber technisch zurückhaltend; Atmosphäre entsteht durch Raum, Charaktere, Licht und seltene Animationen, nicht durch Dauerbewegung.
- Atmosphärische Texte müssen klar als solche gekennzeichnet sein, niemals wie echte Runtime-Meldungen wirken.
- Kein erfundenes Agentenverhalten, kein künstlicher Fortschritt.

## Visual design & UX direction

- **Palette**: warmes Studio-Set — Studio Void, Studio Wall, Studio Wood, Papiertöne, Signalgrün `#d7ff3f`.
- **Typografie**: Gewichte 400/500/600; Serif-Ziffern für ausgewählte HUD-Werte; Monospace für technische Labels; nur Offline-Systemschriften, keine externen Fonts.
- **Panels**: Haarlinien-Rahmen, halbtransparente Füllungen, dezente Schatten, klare Tiefenstaffelung; kein flächendeckendes `backdrop-filter: blur()`.
- **Drei Referenzbilder** als getrennte Leitlinien: warme Studio-Atmosphäre (Bühne), technische Klarheit (Kennzahlen/Runtime), Top-down-Pixelwelt nur als Raum-/Tiefenreferenz (Einsatz offen).
- **Bühne als Mittelpunkt**: Agenten, laufende Arbeit, echte Verbindungen vor Dekor. Einheitliche Charakterdarstellung (Chibis, Rollen-Badges, Namensschilder) mit stabiler Agent-zu-Charakter-Zuordnung über Reloads hinweg.
- **Graph**: nur belegte Kanten (echte Delegationen, Forum-/Kommunikation, aktive Provider); keine dekorativen Verbindungen; synthetische Knoten nur klar gekennzeichnet.
- **Kommunikation**: Manga-Sprechblasen, fliegende Briefe, Ereigniskarten, Trace — alle aus derselben Ereignisquelle wie Belege; Kollisions-/Lesbarkeitsprüfung gegen Agenten, Badges, Provider.
- Layout: Bühne + Maschinenraum + Akten (einheitliche Detailansicht für Agenten/Jobs/Threads/Releases), zuschaltbare Kommunikation, Fokus-Modus, Verbindungsstatus.
- `prefers-reduced-motion` unabhängig von Leistungsstufe respektieren.

## Decisions, constraints & rationale

- **Drei Leistungsstufen, automatisch gesteuert** (Browser-Support, Tab-Sichtbarkeit, Batterie, gemessene Last): Voll (WebGL-Hintergrund, Canvas-Kanten, begrenzte Partikel), Spar (statischer Hintergrund, keine Partikel, weniger Animationen), Not (CSS-Hintergrund, SVG-Kanten, volle Bedienbarkeit). Abstufung nie auf Kosten von Funktionen; WebGL nur nach messbar belegtem Vorteil, immer mit gleichwertigem Fallback.
- **Kein permanenter rAF-Loop, keine permanenten Partikel**. Dekor (Kaffee-Dampf, Pflanze, Sonnenstrahl-Drift) nur als zeitlich begrenzte Zyklen mit Ruhezustand; aus bei `document.hidden`, Battery-Saver, globalem Dekor-Schalter.
- **Animationsregeln** je Effekt: auslösendes Runtime-Ereignis, Sichtbarkeitsdauer, Abbruchbedingung, Verhalten bei hoher Last. Ereignispriorisierung: wichtige bevorzugt, unwichtige bei Last zusammenfassen/auslassen.
- **Ressourcenbudget** (Zielwerte, auf definierter Testhardware zu messen): Idle < 150 MB Heap nach 1 h Chat; UI-Bursts < 16 ms Hauptthread. FPS-Zähler allein genügt nicht als Nachweis.
- **Dev-Ressourcen-Wächter** überwacht FPS, aktive Animations-Loops, Bursts, Heap, Long Tasks, Rendering-Aktivität, Verbindungsstatus; automatische Abstufung bei Überschreitung.
- **Bestehendes Polling** bleibt verlässlicher Rückfall; Live-Kanal nur bei nachgewiesenem Nutzen. Keine produktiven Ereignisse aus Dekoration/Zufall.
- **Umsetzungsplan** nach überprüfbaren Ergebnissen (P0 Fundament/Bestandsaufnahme → P1 Grundlayout → P2 Character/Graph → P3 Kommunikation/Tracification → P4 Cozy-Finish → P5 Performance-Härtung inkl. Burst-Sturm 20 Ereignisse/s, versteckter Tab, Speicherstabilität, CI-Perf-Tests).
- **Ausdrücklich ausgeschlossen**: zweite Runtime, parallele Datenmodelle, zwei Portrait-Engines, mehrere Belegsysteme, ungeprüfte API-Endpunkte, mehrere UI-Codebasen, Permanent-WebGL, decoratorsche Graphkanten.
- Zentrale Runtime-Projektion: Änderungen zuerst im gemeinsamen Store/Adapter, dann an Bühne/Panels/Akten; Diff-basierte Graph-Updates; eine Beleg-Pipeline als einzige Wahrheit.

## Open questions & assumptions

- Wird die warme Studio-Ansicht dauerhaft Hauptansicht (technische Neon-Optik nur als Kennzahl-Referenz)?
- Wird die Top-down-Pixelwelt tatsächlich als Raumdarstellung genutzt oder nur für Licht/Tiefe/Perspektive?
- Soll P0/P1 zuerst die bestehende Leitstand-Oberfläche runtime-echt machen, bevor das Studio-Layout sichtbar umgebaut wird?
- Konkrete Laufzeiten der Dekor-Zyklen sowie genaue Stufen-Schwellen stehen noch nicht fest — erst nach Messung auf definierter Testhardware zu bestimmen.