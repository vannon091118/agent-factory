# RTK — Arbeitsregeln

## Parallelisierung / Fan-out

Für parallele oder aufgeteilte Arbeit **nur** das `Agent`-Tool (Subagents) verwenden.

- `mcp__ccd_session__start_session` ist **kein** Fan-out-Werkzeug: es legt eine neue
  App-Session an, die als Fork der aktuellen Session startet. Der komplette
  Transkript-Verlauf wird mitkopiert (400–500k Kontext pro Fork), und der Fork kann
  erneut fan-outen → exponentielles Wachstum auf demselben Kontingent.
- Subagents bekommen nur ihren Auftrag, nicht den Verlauf. Nimm sie für Recherche,
  Teilaufgaben und parallele Slices.
- Höchstens 4 Subagents gleichzeitig; jeder bekommt einen eng umrissenen Auftrag und
  liefert ein knappes Ergebnis zurück.
- Eine separate App-Session (`start_session`) nur, wenn der Nutzer sie ausdrücklich
  will (eigene Sidebar-Session, eigenes Modell, eigenes Fenster). Dann mit kurzem
  Prompt starten und **nicht** aus einer langen Session heraus forken.
- Langes Ergebnis eines Subagents nicht in den Hauptkontext zurückkopieren:
  Dateipfad + Zusammenfassung reichen.

## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo
root), reach for it BEFORE grep/find or reading files when you need to understand or
locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in
  one call — the relevant symbols' verbatim source plus the call paths between them,
  including dynamic-dispatch hops grep can't follow. Name a file or symbol in the
  query to read its current line-numbered source. If it's listed but deferred, load it
  by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints
  the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the
user's decision.

## graphify

- **graphify** (`~/.claude/skills/graphify/SKILL.md`) — any input to knowledge graph.
  Trigger: `/graphify`
- When the user types `/graphify`, use the installed graphify skill or instructions
  before doing anything else.
