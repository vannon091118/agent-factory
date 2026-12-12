# Beleg: Klick auf eine Figur der Bühne

Vier Screenshots zum Fehler „Klick auf ein Symbol öffnet nicht das Ziel". Aufgenommen
mit Chromium (Playwright, headless), Fenster 1600×950, echter Mausklick über
`page.mouse` (Druck und Loslassen auf derselben Stelle).

| Datei | Stand | Was zu sehen ist |
|---|---|---|
| `01-vorher-vor-klick.png` | `127.0.0.1:7717`, Baum `0ddcf95` | Bühne mit Figuren, keine Akte offen. Geklickt wird auf die Figur **Shinon** (Plakette „Shinon RUNT", Knoten `[446,390]`, 90×75 px). |
| `02-vorher-nach-erstem-klick.png` | derselbe Lauf, nach dem ersten Klick | **Keine Akte.** Während des Drucks stand die Figur auf `[491,429]` — `button:active` ersetzte ihr `transform: translate(-50%,-50%)` durch `translateY(1px)`. Unter dem Zeiger lag danach der Raum, `mouseup` traf ein anderes Element, `click` fiel aus. |
| `03-nachher-vor-klick.png` | eigener Daemon aus diesem Zweig (Port 7731, Kopie derselben Datenbank) | Gleiche Bühne, gleiche Figur, keine Akte offen. |
| `04-nachher-nach-erstem-klick.png` | derselbe Lauf, nach dem ersten Klick | **Akte `SHINON` ist offen** (Rolle, Status, Skill-Pool). Der Knoten blieb beim Drücken auf `[446,383]` — die Zentrierung bleibt, `translate: 0 1px` senkt nur. |

Zusatzfälle mit demselben Lauf, ohne Screenshot, Ergebnis aus dem DOM:

- Druck auf eine Figur, danach Positionswechsel vor dem Loslassen → Akte der
  angeklickten Figur (`Shinon`).
- Doppelklick auf dieselbe Figur → Akte `Shinon`, keine Konsolenfehler.
- Zwei Figuren tauschen die Plätze → Akte der angeklickten Figur (`Shinon`), nicht
  der Figur, die danach an dieser Stelle steht (`Aoi`).
- Figur verschwindet während des Drucks → nichts öffnet, kein Fehler.
