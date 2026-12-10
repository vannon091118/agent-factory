# Review-Gate — finaler Branch-Zustand

> **Historisch, Stand 2026-12-06, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`. Die Rohlogs der zitierten Läufe sind
> Laufzeit und nicht mehr getrackt; die geprüften Kernzeilen stehen in
> `docs/audits/testkette/beleg/metrik-quelle.txt` und in der Historie (`cb495df`).


Stand: 2026-12-06. Branch `testkette/parallel-runner`, finaler Stand `d63ad75`
(A-Nachprüfung bestätigt die Korrekturen; B-Bestätigung offen, noch keine
Freigabe). Ablauf: LEAD plant → A prüft adversarial → LEAD korrigiert → B prüft
unabhängig → LEAD reicht B unverändert an A → A prüft erneut. Kein Testlauf in
diesem Loop; Belege sind der vorhandene 80.647-ms-Lauf
(`runner-final.log`, `runner-final.time`), die 16/16-Gate-Probe und statische
Prüfungen.

## LEAD-Plan

Vier Prüfpunkte gegen den tatsächlichen Endstand:

1. **Code:** `d63ad75` ändert in `factory/test/suites.mjs` nur die
   `lock: 'rotation'`-Zeile und Kommentare; keine Assertion, kein `EXPECTED`,
   keine andere Suite. Die Isolation im Gate trägt (pro Fall
   `FACTORY_TEST_CASE`, eigener State/DB/Port; `rotation-state` separat).
2. **Messung/Gate:** `runner-final.time` = 80.647 ms; `runner-final.log`
   `SUMMARY native_expected=771 PASS=756 FAIL=4 not_run=11`, `rotation=9/9`,
   `GATE fail: mission, mission.release_ready, mission.release_evidence`,
   Exit 1. Kein falsches Grün.
3. **Doku:** `runner-messung.md` und `handover-push.md` nennen dieselben Zahlen,
   keine toten Verweise, keine falsche Freigabe.
4. **MILESTONES:** 34 Abschnitte byte-genau, 237+3 `[x]`, 55 `[ ]` = 19+36,
   keine erfundenen Häkchen; Quelle und Hashes reproduzierbar.

## Runde 1 — A-Review (`d63ad75`)

A-Urteil: **Code GO, Messung GO, Doku NO-GO, MILESTONES-Inhalt GO,
Provenienz NO-GO.** Kein Test gestartet.

Bestätigte Widersprüche:

- `handover-push.md` (A-Finding gegen den damaligen Sperrenabsatz; jetzt
  Z. 61-64): „Drei Sperren … `rotation` (neun Fälle)“ war nach `d63ad75` falsch;
  die Rotationssperre ist entfernt.
- `handover-push.md` (A-Finding gegen den damaligen Freigabe-Satz; jetzt Z. 82-85):
  „Der Stand vor dem letzten Commit wurde durch einen unabhängigen A-Audit
  geprüft“ war falsch; Audit 3 deckte `dfc87ce`, nicht `13f24fd`/`d63ad75`.
- `milestones-split.md` (A-Finding gegen die Quellzeile; jetzt Z. 3-8): Quellref
  fehlte; `1fd591f:todo.md` ist mit 1620/37/234 Checkbox-`[x]`/53 **nicht** die
  Quelle, `a33a7c7:todo.md` mit 1673/38/240/55 ist es. A nannte für `1fd591f`
  236 `[x]`; das ist die Zeilenzahl inkl. Prosa, die Checkbox-Zählung ist 234.
- `milestones-split.md`-Keep-Hashes: A reproduzierte 2 von 4 mit seiner
  Normalisierung; die Tabelle selbst ist mit „Abschnitt + genau ein `\n`“
  vollständig reproduzierbar (alle vier Keep-Hashes nachgerechnet).

Nicht bestätigt: kein Codefehler in der Lock-Änderung; die 9 Rotationsfälle
laufen im Log alle mit `exit=0`, `rotation=9/9`.

## LEAD-Korrekturen (Runde 1)

- `handover-push.md`: Sperrenabsatz auf zwei Sperren korrigiert; Rotation
  ausdrücklich als lock-frei im Gate beschrieben.
- `handover-push.md`: Audit-Satz ersetzt; finale Freigabe verweist auf diesen
  Bericht, frühere Audits nur auf `dfc87ce`.
- `milestones-split.md`: Quelle `a33a7c7:todo.md` ergänzt und den Unterschied
  zum Branch-Elternstand `1fd591f` begründet.
- `milestones-split.md`: Hash-Normalisierung dokumentiert; keine
  Hash-Werte erfunden oder geändert.
- Dieser Bericht angelegt.

## Runde 2 — B-Review (`d63ad75` + Korrekturen)

B-Urteil: **Code GO, Messung GO, Doku NO-GO, MILESTONES-Inhalt GO,
Provenienz NO-GO.** Kein Test gestartet. B-Freigabe: **NEIN, bedingt.**

Bestätigte Widersprüche:

- `milestones-split.md` (Tabelle): Vier bewegte Hashes passten nicht zur
  dokumentierten Normalisierung; mit „Abschnitt + genau ein `\n`“ waren nur
  30/34 bewegt und 4/4 Keep reproduzierbar. Die Inhalte in `MILESTONES.md`
  waren byte-identisch, also ein Proof-/Hashfehler, kein Textverlust.
- `handover-push.md:9-10`: „Es gibt keine Git-Credentials“ war falsch; das
  Secret `Vannon091118` ist vorhanden, GitHub `/user` antwortet aber mit 401.
- `runner-messung.md:44,48`, `README.md:290`, `handover-push.md:78`: Die
  Laufanzahl war nach der neuen Tabellenzeile falsch (zehn Läufe, acht parallel).
- `review-gate.md` wiederholte den falschen 34/34-Hashstand.

## LEAD-Korrekturen (Runde 2)

- Vier Hashwerte in `milestones-split.md` auf die mit der dokumentierten
  Normalisierung reproduzierten Werte korrigiert (`ccfba85ea677`,
  `3fc37340406e`, `fd408135ff8d`, `a575708cb050`); alle 34 bewegten und alle
  vier behaltenen Abschnitte sind damit 34/34 bzw. 4/4 reproduzierbar; die
  Inhalte sind textgleich zum Original.
- `handover-push.md`: Credential-Satz auf „PAT vorhanden, aber 401; gültiges
  Credential + Repo-URL fehlen“ umgestellt.
- Laufanzahl in `runner-messung.md`, `README.md` und `handover-push.md` auf
  zehn Läufe / acht parallel korrigiert.
- Dieser Bericht um Runde 2 ergänzt.

## Runde 3 — A-Nachprüfung (mit B-Bericht)

A hat den B-Bericht unverändert erhalten und die Korrekturen statisch
nachgeprüft: 38/38 Hashes reproduzieren, 0 Textabweichungen in
`MILESTONES.md`, Doku und Credential-Satz korrekt, kein falsches Grün.
A bestätigt die Korrekturen; die formale Schlussfreigabe hängt an diesem
committeten Bericht, nicht an einem weiteren Testlauf. Kein Test gestartet.

## Status

- **A:** Runde 1 bedingt NEIN; Runde 3 bestätigt die Korrekturen (38/38,
  0 Textabweichungen, Doku/Gate korrekt). Formale Schlussfreigabe an den
  committeten Bericht gebunden.
- **B:** Runde 2 bedingt NEIN; die Bestätigung der drei Korrekturen wurde
  abgebrochen und ist nicht gelaufen.
- **LEAD:** Korrekturen ausgeführt; keine Freigabe, solange A und B nicht
  bestätigen.
- **Push:** blockiert. Secret `Vannon091118` vorhanden, GitHub-API `/user` = 401
  (Bearer und token, roh und gestrippt); Repo-URL fehlt. Kein Push, kein PR,
  kein Merge versucht.

Belege: `docs/audits/testkette/runner-final.log`,
`docs/audits/testkette/runner-final.time`,
`docs/audits/testkette/experimente/gate-probe.mjs` (16/16, Lauf vom 06.12.2026),
`git show d63ad75 -- factory/test/suites.mjs`,
`git show a33a7c7:todo.md`.
