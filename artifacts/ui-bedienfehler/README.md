# Browserbelege: fünf Bedienfehler

Aufgenommen am 12.12.2026 gegen den laufenden Daemon auf `127.0.0.1:7717`
(Chromium aus `@playwright/test`, eigener Playwright-Kontext). Die Bilder sind
1600 px breit und auf 1000 px Höhe zugeschnitten; kein Bild ist nachträglich
bearbeitet.

Die Quelle ist wichtig: der Daemon lieferte sein eigenes Bundle. Für „vorher“
lud der Browser den ausgelieferten Stand, für „nachher“ dasselbe Spiel mit dem
Bundle und den Stylesheets aus diesem Zweig (`factory/ui-dist/l4-app.js`,
`factory/ui/*.css`). Gleicher Daemon, gleiche Datenbank, gleiche Session.

| Datei | Was zu sehen ist |
|---|---|
| `01-klick-vorher.png` | Klick auf die Figur `code-searcher`. Die Figur springt beim Druck 68x40 px weg, keine Akte öffnet. |
| `02-klick-nachher.png` | Derselbe Klick mit dem Fix: die Figur bleibt stehen, die Akte `code-searcher · df35fa` ist offen. |
| `03-auswahl-vorher.png` | Workspace-Auswahl, Text von innen über den Rand gezogen: die Auswahl ist zu. |
| `04-auswahl-nachher.png` | Derselbe Zug: die Auswahl bleibt offen. Klick auf den Hintergrund schließt weiter, Escape schließt, Tab nicht. |
| `05-pfad-weg-nachher.png` | Gemerkter Elternpfad existiert nicht mehr: Startwert `C:\Users\<benutzer>` plus Hinweis, kein Fehler. |
| `06-session-nachher.png` | Nach dem Sessionwechsel: Aufgabe und Kontext leer, kein Filter, Voreinstellung (gemerkter Elternpfad) bleibt. |
