# CLIXAD.md — how to work in this repo

## What this is
FACTORY (`agent-factory`): a local multi-agent runtime. One daemon (`factory/server.mjs`,
HTTP on 127.0.0.1:7717, web dashboard "Leitstand") runs jobs through role-based agents
(orchestrator → department managers → team leads → researcher/editor/test-agent),
persists everything in SQLite via `node:sqlite`, and exposes MCP (`factory/mcp.mjs`).
Docs, comments and logs are written in **German** — keep new prose German too.

## Layout
- `factory/` — the runtime. Entrypoints: `server.mjs` (HTTP + UI), `mcp.mjs` (stdio), `patch.mjs`.
  Domain logic lives in `lib/` (~83 modules; imports flow strictly downward, zero cycles).
  UI modules sit **flat** in `ui/` — the asset route serves only flat filenames, a subfolder is a browser 404.
- `factory/test/` — plain node scripts; `verify.mjs` is the aggregate runner.
- `skill/` — manuals for the factory's own agents (`factory-daemon/SKILL.md`, `acceptance-contract.md`).
- `docs/` — `ARCHITEKTUR.md` (machine-checked), `weights.md`, generated banners. Root `todo.md` is the current-truth dev log.
- `factory/data/` — SQLite DB (gitignored); provider keys live in `factory/.env`, never in git.

## Run / test
- Node **≥ 24** required (built-in SQLite). Zero runtime dependencies — don't add any; Playwright is dev-only.
- `npm start` (detached + health wait) or `npm run daemon` (foreground), then http://127.0.0.1:7717.
- `npm test` = full gate (`factory/test/verify.mjs`, minutes). Expect a few known-red or
  time-flaky suites (see the README note and todo.md "Ein Standardlauf, ein Ergebnis" for the
  current baseline) — judge your change by focused suites, not by those.
- Focused suites: `npm run test:hooks|domain|routing|models|sessions|hierarchy|missions|patches|release|ui:responsive`. Docker: `npm run pipeline:docker`.
- No CI: the pre-push hook runs `npm test`; enable once per clone with `npm run hooks:install`.
- Windows: `git config core.longpaths true` (long paths under `factory/ui/Target_version/`).

## Conventions a newcomer gets wrong
- **Adding/moving modules or tests breaks counters**: `npm run test:docs` measures module/UI
  counts and line anchors in `docs/ARCHITEKTUR.md`; `factory/test/verify.mjs` holds an
  `EXPECTED` map of per-suite PASS counts. Update both in the same change.
- **`docs/banners/*.svg` are generated** by `docs/banners/build.mjs` — edit the table and rerun
  the builder (`--check` verifies README sync); never hand-edit the SVGs.
- **DB schema is additive only** (`CREATE TABLE IF NOT EXISTS` + `ensureColumn`); there is
  deliberately no migration chain. Contract/output schema is global **v1**; `receipts` is the
  single evidence truth.
- **Guarded paths** (daemon model jobs may not write them; host edits are deliberate):
  `factory/lib/{hooks,paths,tools,orchestrator,llm,db,self-repair}.mjs`, `server.mjs`,
  `factory/{ui,roles,contracts,jobs,providers,hooks}`, `skill/`, `factory/config.json`,
  `package.json`, `.githooks/`. Secrets, `factory/data`, `factory/state`, `.git` and any `.env`
  are locked outright.
- **Evidence culture**: "fertig" is not proof. Never report PASS without a run that printed it,
  never upgrade WARN/BLOCK/not_run to PASS; in `todo.md`, `[x]` only for runs documented there.
- The HTTP API has **no auth** — loopback only, never expose it. The UI polls (1 s); `/api/events` SSE is for external clients.
- Fan-out/parallel work goes through subagents (max 4, tight briefs) per `RTK.md`; there is no
  `.codegraph/` in this repo, so skip CodeGraph.
