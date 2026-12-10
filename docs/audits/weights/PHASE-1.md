# Audit Phase 1 — Gewichtssystem, Editor-Schnitt

> **Historisch, Stand 2026-12-07, nicht nachgemessen.** Dieses Dokument beschreibt den
> Baum zu diesem Datum. Es ist Beleg der damaligen Arbeit und keine Aussage über
> heute; was heute gilt, steht in `docs/ARCHITEKTUR.md`,
> `docs/SYSTEMBESCHREIBUNG.md` und im Messblock von
> `docs/audits/testkette/runner-messung.md`.

Stand: 2026-12-06. Sechs parallele Research-Agenten (Routing, Kontext,
Skills/Prompts, Typografie/UI, Vektor-Retrieval, Eskalation) haben den
Bestand gelesen; dieser Audit bewertet den daraus gebauten Schnitt, nicht die
Forschung allein.

> **Nachprüfung 2026-12-07 gegen `main` (HEAD `cb4deaa`).** Status der Aufträge A1–A8:
>
> | Auftrag | Status | Beleg |
> | --- | --- | --- |
> | A1 Kontextverlust persistieren | erledigt, andere Form | je Digest ein `session.digest`-Trace (`session-repo.mjs:199`), `contextLossRate` aus den Events (`metrics.mjs:30`, `report-weights.mjs:12`); keine eigene Tabelle |
> | A2 `promptPlan` verdrahten | erledigt | `planSystemPrompt()` (`weighting.mjs:245`), Aufruf `orchestrator.mjs:523` |
> | A3 verworfene Notizen lesbar | **offen** | `server.mjs:456,460` kennt nur `GET`/`POST /api/sessions`; 0 Treffer für `/notes` |
> | A4 Circuit-Breaker je Modell | **offen** | `weighting.mjs:273` nennt die Lücke selbst; 0 Treffer für `circuit` in `factory/lib` |
> | A5 echter Report-Beleg | teilweise | echter Provider-Lauf liegt als `docs/benchmarks/weights-benchmark.md` (nvidia, 06:43Z); ein `weights:report`-Lauf auf der Live-DB ist in `docs/` nicht abgelegt **[VERMUTUNG]** |
> | A6 Typografie ansehen | **offen** | kein Chromium/Playwright in dieser Umgebung (`node_modules` fehlt, `@playwright/test` nur als devDependency) |
> | A7 Strafen altern lassen | **offen** | `errorPressure = failures/attempts` bleibt Lebenszeitwert (`routing-policy.mjs:176-178`) |
> | A8 voller Lauf | teilweise | Messblock `docs/audits/testkette/metrics.json` (`measuredAt 2026-12-06`): `PASS=756 FAIL=5 not_run=18`, `rotation 9/9`; `gh`/Chromium bleiben Umgebungslücken. Der Lauf trägt `gate: "fail: mission, …"`, `mission.mjs` läuft am 2026-12-07 aber **30/30** — der Block ist überholt |
>
> Der Score 8.30 bleibt der Stand jener Runde.

## User-Aufgabe

Gewichte untersuchen und als System nutzbar machen: was wie gewichtet wird,
wie viel Sinn das ergibt, wie Verbesserungen sichtbar werden, was übersehen
wird, wie eskaliert wird und wonach bewertet wird — inklusive tokenbasierter
Skills/Prompts, Typografie-Gewichtung und Prüfung der Stellen, an denen das
System besser werden kann. Research über Subagents, Main-Agent ist Editor.

## Ergebnis des letzten Audits

Es gab kein vorheriges Phasen-Audit. Die sechs Research-Audits
(`01-routing.md` bis `06-evaluation.md`) bewerteten den Bestand mit 5.35 bis
8.55 von 10. Der gemeinsame Ausschlag nach unten war **Messbarkeit (2.5–3.5)**
und **Gewichtungs-Konsistenz (2.5–4.0)**: fünf unverbundene Skalen, keine
Zeitreihe, keine Wirkungsanzeige, eine UI, die `10×` behauptete, während die
Formel maximal `+0.27` vergab.

## 10 Kategorien

1. **Scope-Treue — 8.50.** Die fünf verlangten Achsen sind adressiert:
   Definition, Sinn, Sichtbarkeit, Lücken, Eskalation, Bewertung, dazu
   Skills/Prompts-Tokens und Typografie. Embeddings wurden bewusst nur
   bewertet, nicht gebaut; das ist im Dokument als fehlend markiert.
2. **Code-/Faktenlage — 9.00.** Jede Kernaussage der Research-Berichte ist mit
   Datei und Zeile belegt; die geprüften Formeln stimmen mit dem Code überein
   (`preferenceBonus`, `noteScore`, `vectorScore`).
3. **Gewichtungs-Konsistenz — 8.00.** Eine Registry, eine Präferenzformel,
   eine Token-Schätzung. Abzug: `promptPlan` ist noch nicht im Rollenaufbau
   verdrahtet, und die Routing-Strafen (`errorPressure`, `peakTokens`) sind
   weiterhin Lebenszeitwerte statt Rezenz.
4. **Messbarkeit — 8.00.** Regret, Reject-Rate, Kontextverlust, Tokens je Job
   und Vorher/Nachher existieren; `weight_history` liefert die Zeitreihe.
   Abzug: Kontextverlust wird noch nicht je Digest persistiert, und der
   Report lief hier nur auf einer leeren DB (keine echten Job-Samples).
5. **Risiko/Regression — 7.50.** Gezielte Suiten grün: 35 Gewichte, 62
   Modell-Pool, 35 UI, 80 E2E, 14 Domäne, 49 Hooks, 15 Sessions, Routing
   Policy/Matrix/DB. Der volle `npm test` meldet `PASS=300 FAIL=8`:
   `release.branch_binding` (kein `gh`), `release-api` (kein Chromium) und
   vier Rotation-Fälle. Die vier Rotation-Fälle wurden auf einem separaten
   Worktree am unveränderten HEAD reproduziert — sie sind Altlast in dieser
   Umgebung (leerer Pool beim Fixture-Start), kein Regress dieses Schnitts.
   Abzug: der 5xx-Eskalationspfad hat keinen eigenen Live-Test.
6. **Doku-Aktualität — 8.50.** `docs/weights.md` mit P0/P1/P2, README-Links
   und Testbefehle, `todo.md` mit [x]/[ ] und offenen Grenzen. Abzug:
   `factory/README.md` wurde nicht angefasst.
7. **Testbarkeit — 9.00.** `factory/test/weights.mjs` ist rein,
   deterministisch, ohne DB/Netz und in `verify.mjs` mit fester Erwartung (35)
   eingetragen. Die UI-Abnahme prüft das ehrliche Label statt einer Kopie.
8. **Betriebsnutzen — 7.50.** Der Report beantwortet „hat das Gewicht
   geholfen?“ mit Stichprobe und Urteil; die UI lügt nicht mehr. Abzug: ohne
   verdrahtetes Prompt-Budget bleibt der Token-Teil diagnostisch.
9. **Wartbarkeit — 8.50.** Zwei neue reine Module, kleine gezielte
   Verdrahtung, keine neue Dependency, keine Schema-Umbauten (nur additive
   Tabelle). Die Präferenzformel existiert genau einmal.
10. **Produktvision — 8.00.** P0 sagt, was ein Gewicht leisten muss; P1
    benennt Skalen und Schwellen; P2 trennt umgesetzt von offen. Die
    Abnahmeschwellen sind formuliert, nicht impliziert.

**Gesamt: 8.30 / 10.00.**

## Schwellenwert für PR/Merge

- **PR:** ≥ 8.00 Durchschnitt, keine Kategorie < 6.00, alle genannten
  Testläufe grün. → erfüllt.
- **Merge:** zusätzlich `npm test` grün auf einer Maschine mit `gh` und
  Chromium-Systemlibs, die vier Rotation-Fälle auf einem gefüllten Pool
  grün, plus ein Report-Lauf auf einer echten DB mit mindestens einem
  Job-Sample. → **nicht erfüllt**, weil beides hier umgebungsbedingt fehlt
  und die Rotation-Fixtures auf Baseline ebenfalls rot sind. Kein Merge auf
  Basis dieses Audits.

## Umsetzungsaufträge zur Abnahme

1. **A1 — Kontextverlust persistieren.** Beim Digest-Lauf `notes`, `dropped`,
   `droppedHigh` und Session-ID in eine additive Tabelle schreiben; Report
   liest daraus `contextLossRate`. Abnahme: `test:sessions` prüft eine Zeile,
   Report zeigt keine `n/a` mehr.
2. **A2 — `promptPlan` verdrahten.** `roles.mjs`/`orchestrator.mjs` schneiden
   Rollen-, Skill- und Board-Blöcke über `promptPlan` und schreiben die
   Auslassungen in den Trace. Abnahme: ein Test mit knappem Budget zeigt
   P0/P1 vollständig, P2/P3 gekürzt und den Marker im Prompt.
3. **A3 — Verworfene Notizen lesbar machen.** `GET /api/sessions/:id/notes`
   mit Gewicht und Rang, plus `read_session_note` für Manager. Abnahme:
   `session.api.note_readback` grün.
4. **A4 — Circuit-Breaker je Modell.** Nach drei 5xx in Folge das Modell für
   N Minuten aus der Rangfolge nehmen, Grund im Trace. Abnahme: Routing-Test
   mit Stub, der 500/500/500/200 liefert, und ein Fall, der nach Ablauf wieder
   routet.
5. **A5 — Echter Report-Beleg.** `npm run weights:report` auf der lokalen
   Instanz einmal ausführen und die Ausgabe als Datei beilegen. Abnahme:
   mindestens ein Job-Sample, ein Regret-Wert oder eine dokumentierte leere
   DB mit Begründung.
6. **A6 — Typografie ansehen.** Auf einer Maschine mit Chromium Drawer und
   Leitstand bei 100 % und 150 % Zoom prüfen; Kontrastwerte im Screenshot
   belegen. Abnahme: Screenshot + bestätigte 4.5:1 für `--dim`-Texte.
7. **A7 — Strafen altern lassen.** `errorPressure`/`peakTokens` auf ein
   Fenster (z. B. 50 Versuche) umstellen oder ausdrücklich als Lebenszeitwert
   begründen. Abnahme: `routing.recency_penalty` plus aktualisierte
   Erwartungen.
8. **A8 — Voller Lauf.** `npm test` mit installierten Chromium-Libs und `gh`
   ausführen; die zwei bekannten Umgebungsausfälle dürfen nur dann als
   „Umgebung“ gelten, wenn sie auf dieser Maschine reproduziert und benannt
   sind.

## Nicht behauptet

Kein Live-Provider-Lauf, kein visueller Typografie-Nachweis, keine
Embedding-/Vektorsuche, kein automatischer Circuit-Breaker, keine
Prompt-Budget-Durchsetzung. Diese Punkte stehen in `docs/weights.md` und
`todo.md` als offen.
