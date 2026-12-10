# Berichte – Vorher / Nachher

Laufumgebung für die Nachher-Bilder: zweiter Daemon auf Port **7718** mit
eigener Wegwerf-DB (`/tmp/af-berichte-7718/berichte.db`). Der Daemon auf
7717 wurde nicht neu gestartet, seine DB und Keys wurden nicht angefasst.
Für die Bilder wurden zwei substanzhaltige Zwischenberichte im Browser-
Archiv (localStorage) der 7718-Ansicht gezeigt; serverseitig geprüft wird
die Substanz im Code (`factory/lib/report-substance.mjs`), nicht im Bild.

## 01-vorher-bericht.png — Vorher (alter Stand, 7717 lesend)

Der alte Zwischenbericht auf dem laufenden System (7717, nur gelesen):
Titel „Zwischenbericht · Turn (vor Runde)", Struktur-Menü (Kurzbericht),
Serie „Ausgabe: Gegenposition · Annahmen · …", „Nicht sagen: …"-Zitat,
Lead „hat den Zwischenstand zerlegt: Turn (vor Runde). Das ist ein
Zwischenstand, kein Abschluss", Ergebnis-Abschnitt mit Zähler-Satz
„Der Lauf wurde mit dem Status „running" beendet." — eine Quittung über
die Verdichtung, kein Bericht mit Haltung.

## 02-nachher-regal.png — Nachher, Regal (7718)

Das Büro-Regal zeigt nur noch Berichte mit Substanz. Der Hinweis lautet
„bei Entscheidung, Befund, Hindernis, Prüfung oder Abnahme" statt
„bei jeder Verdichtung". Karten nennen Berichterstatter und Substanz
(„Lillith · Prüfung gekippt", „Jenova · Abnahme erreicht"), keine
Verdichtungs-Ebene und keine Zähler.

## 03-nachher-lillith.png — Nachher, Lillith (7718)

Lillith, The Evil Rein: „Hier steht das Hindernis, und ich verwerfe die
bequeme Richtung. Wer jetzt einfach weitermacht, baut über den Riss
hinweg." Kein Struktur-Menü, keine Ausgabe-Palette, keine Byte-Bilanz,
keine Pfade — eine Fassung vom Berichterstatter, Substanz „Prüfung
gekippt" als Haltung statt als Zählerkopf.

## 04-nachher-jenova.png — Nachher, Jenova (7718)

Jenova, Die Zeugin mit zwei Blicken: „Die Abnahme steht im Protokoll,
weil ein Beleg darunter liegt. Was ohne Beleg wäre, würde ich anzweifeln,
und es sei noch so plausibel." Unabhängiger Belegabgleich als Gegenprobe
im Zeugenstand — Befund und Haltung in einer Stimme, ohne Menü und ohne
Gerippe.
