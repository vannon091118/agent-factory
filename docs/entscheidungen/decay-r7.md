# Entscheidung: Kein persistenter Decay für Notizgewichte (Decay/R7)

**Datum:** 2026-12-07
**Status:** entschieden, gilt ab sofort
**Betrifft:** `session_notes.weight`, `noteScore()`, `weightCoverage` (`context.note`)
**Auslöser:** Audit-Befund „Decay/R7“ — die Notiztabelle hat kein Decay, nur der
Digest-Rang rechnet mit Alter.

## Kontext

Das Notizgewicht ist eine Skala von 0 bis 1. Es beantwortet die Frage „wie
wichtig ist diese Aussage für die Sitzung“, nicht „wie alt ist sie“. Der
Digest-Rang beantwortet die zweite Frage bereits, und zwar an einer Stelle:
`noteScore()` in `factory/lib/weighting.mjs`.

Die Formel ist heute:

```
score = 0.75 · weight + 0.15 · 2^(−Alter / 7 Tage) + 0.10 · Evidenz
```

`noteScore()` wird von `session-repo.mjs` beim Bauen des Digests
(`buildDigest`) und beim Archivieren über dem Byte-Budget aufgerufen. Eine
Notiz mit Evidenz (`datei:zeile`) schlägt eine unbelegte Behauptung, und eine
alte, tragende Entscheidung verliert nicht automatisch gegen eine frische
Notiz mit gleichem Gewicht — genau dafür sind die 0.75 auf dem gespeicherten
Wert da.

Der Audit-Befund ist damit präzise: **in der Tabelle** altert das Gewicht
nicht. Die Frage ist, ob das ein Defekt ist oder die richtige Trennung.

## Entscheidung

Es gibt **keinen persistenten Decay**. `session_notes.weight` bleibt der Wert,
der gespeichert wurde. Rezenz und Evidenz wirken ausschließlich im Lese-Rang
(`noteScore()`) und verändern nie die Spalte.

## Begründung

1. **Doppelzählung.** Rezenz ist bereits 15 % des Scores mit einer
   Halbwertszeit von sieben Tagen. Ein zusätzlicher Decay auf der Spalte würde
   dasselbe Signal ein zweites Mal anwenden — und zwar unsichtbar, weil die
   Formel dann an zwei Orten steht.
2. **Herkunft bleibt lesbar.** Das gespeicherte Gewicht ist eine Entscheidung
   von Rolle oder Nutzer, kein Messwert. Überschreibt ein Job es nach Alter,
   kann niemand mehr sagen, ob 0.6 „vom Menschen so gesetzt“ oder „nach 14
   Tagen heruntergerechnet“ bedeutet. Für Routing-Gewichte gibt es
   `weight_history`; für Notizen gibt es sie nicht. Ein Decay ohne Historie
   wäre nicht nachvollziehbar.
3. **Kein Messwert für den Nutzen.** Es gibt keinen Beleg, dass alte Notizen
   den Digest verdrängen. `contextLossRate` misst Verdängung bereits, und
   `noteScore()` sortiert vor dem Kürzen. Ein Decay auf Verdacht würde den
   Digest verändern, ohne dass jemand sagen kann, ob es hilft.
4. **Die drei Skalen bleiben getrennt.** Pool 0–10 ist Präferenz,
   Modellvektor 0–1 ist Qualität, Notiz 0–1 ist Aussage. Ein zeitabhängiger
   Faktor in der Tabelle würde aus der Notizskala eine vierte, versteckte
   Skala machen — genau die Vermischung, die `WEIGHT_SCALES` verhindern soll.

## Konsequenzen

- `session_notes.weight` bleibt stabil; der Rang im Digest ändert sich mit dem
  Alter der Notiz (gewollt, eine Funktion, ein Ort).
- Eine alte, evidenzbelegte Notiz kann eine frische, unbelegte schlagen —
  gewollt, weil 0.75 auf dem gespeicherten Wert liegen.
- Keine Schema-Migration, kein Backfill, keine Änderung an bestehenden
  Notizen.
- `weightCoverage()` führt den Punkt als `decided` mit Verweis auf diese
  Datei; der Report zeigt ihn als getroffene Entscheidung, nicht als Mangel.
- `factory/test/weights-decay.mjs` hält Eintrag, Datei und Report-Darstellung
  fest. Wer den Decay später doch einbaut, muss diesen Test und diese Datei
  ändern — die Entscheidung kann nicht still kippen.

## Bedingung für Neubewertung

Die Entscheidung wird nur neu aufgerollt, wenn **eine Messung** sie widerlegt,
nicht ein Gefühl. Konkret, wenn mindestens eines davon im Report steht:

- `contextLossRate` steigt, während Notizen älter als 21 Tage (drei
  Halbwertszeiten) die Mehrheit der Digest-Bytes stellen, oder
- das `noteScore()`-Ranking verdrängt eine tragende Entscheidung **mit
  Evidenz** aus dem Digest, obwohl Byte-Budget und Rezenz zusammen das nicht
  erklären.

Dann gehört zur Neubewertung eine Stichprobe von mindestens 20 Sitzungen mit
Vorher/Nachher, kein „fühlt sich besser an“. Bis dahin gilt: kein Decay.
