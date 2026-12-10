# UI-Review-Belege

Hier liegen **Belege**, keine Galerie. Ein Bild bleibt nur, solange ein Dokument
es nennt oder es die Herleitung eines benannten Befunds trägt. Versionen
(`v2`–`v7`), Farbvarianten (`solid-*`, `fixed-*`) und Sammelserien ohne Nennung
wurden am 2026-12-10 entfernt: 50 von 64 Bildern.

Die Bindung steht in [`belege.json`](belege.json). Der Check in
`docs/banners/build.mjs` (läuft im Gate `npm run test:docs`) prüft drei Dinge:

1. Jedes gelistete Bild existiert, ist ein echtes PNG und mindestens 10 KB groß.
2. Jedes gelistete Bild steht hier in dieser Tabelle mit Namen.
3. Die Dokumente in `belegt` existieren und nennen den Dateinamen noch.
   Zusätzlich: kein PNG im Ordner, das hier nicht steht.

| Datei | Was sie zeigt | Genannt in |
|---|---|---|
| `31-prod-room.png` | Raum-PNG in der laufenden Runtime, 1280×720, `data-room=deepnight` | `docs/agent-assets/README.md`, `docs/agent-assets/AUDIT-5.md` |
| `31-room-morning-final.png` | Morgen-Situation der Bühne nach der Umstellung auf Raum-PNG | `docs/changelog/ARCHIV.md` |
| `32-prod-room-stage.png` | Bühnenschnitt 1060×560, Ausschnitt wie im Browser | `docs/agent-assets/README.md`, `docs/agent-assets/AUDIT-5.md` |
| `33-prod-room-fallback.png` | Rückfall, wenn das Raum-PNG nicht lädt (`data-room=fallback`) | `docs/agent-assets/README.md`, `docs/agent-assets/AUDIT-5.md` |
| `34-prod-room-fallback-full.png` | Rückfall über die volle Fläche. `AUDIT-5.md` nennt es nur als Kurzform `34-…-full.png`; der volle Name steht deshalb hier | diese Datei |
| `40-rework-stage.png` | Bühne nach dem UI-Rework, Telefonbreite | `docs/audits/ui/01-bestandsaufnahme-2026-12-08.md` |
| `42-rework-desktop.png` | Bühne nach dem UI-Rework, 1440×900 | `docs/audits/ui/01-bestandsaufnahme-2026-12-08.md`, `docs/ARCHITEKTUR.md` |
| `54-plates-fixed.png` | Schriftplatten im Normalzustand nach dem Fix | `docs/changelog/ARCHIV.md` |
| `56-focus-text.png` | Focus-Modus mit sichtbarem Bühnentext | `docs/changelog/ARCHIV.md` |
| `71-desktop-before-halle.png` | Desktop vor der Halle, Vergleichsstand | `docs/changelog/ARCHIV.md` |
| `76-halle-v5.png` | Halle, Fassung 5 der Bildserie | `docs/changelog/ARCHIV.md` |
| `80-skill-fx.png` | Skill-Effekt auf der Bühne | `docs/changelog/ARCHIV.md` |
| `83-halle-1440.png` | Halle bei 1440 Pixel Breite | `docs/changelog/ARCHIV.md` |
| `85-stage-final.png` | Bühne, finaler Stand der Serie | `docs/changelog/ARCHIV.md` |

Ein neues Bild kommt nur mit Zeile hier **und** Eintrag in `belege.json`. Wer
eines löscht, löscht beides und repariert den Verweis im selben Commit.
