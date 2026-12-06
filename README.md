# FACTORY

<p align="center">
  <strong>Work gets a trace. The universe gets no opinion.</strong><br>
  <sub>A local agent runtime for people who prefer receipts over confidence.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D24-339933?logo=node.js&logoColor=white" alt="Node.js 24 or newer">
  <img src="https://img.shields.io/badge/state-SQLite%20%2B%20WAL-003B57?logo=sqlite&logoColor=white" alt="SQLite with WAL">
  <img src="https://img.shields.io/badge/interfaces-HTTP%20%2B%20MCP-6f42c1" alt="HTTP and MCP">
  <img src="https://img.shields.io/badge/runtime-local--first-24292f" alt="Local first runtime">
  <img src="https://img.shields.io/badge/version-0.2.0-blue" alt="Version 0.2.0">
</p>

> [!IMPORTANT]
> **FACTORY is a local-first agent control plane.** It runs a persistent daemon, job queue, role system, provider router, session store, trace and web control room. Default: `127.0.0.1:7717`.
>
> It has no consciousness, no career ambitions and no inspirational quote generator. It does keep the job IDs.

## The personality

FACTORY is the shift manager who has seen every possible variation of “done” and trusts none of them until the contract checks out.

An agent can be brilliant, confused, rate-limited or confidently wrong. The runtime records what happened, enforces which tools that role may use, keeps failed attempts visible and gives the next run the context it can actually afford.

**The user owns the goal, workspace, provider keys and approvals. FACTORY owns the queue and the receipts.**

The operating principle is simple:

> **A result without scope, acceptance and evidence is a story. Stories are cheap.**

## Why another agent system?

A common multi-agent demo looks like this:

`Prompt → Coordinator → Named Roles → Tool Calls → “Done.”`

That can be useful. Role names and parallel prompts are a perfectly reasonable start. They also leave some rather boring questions unanswered once the task becomes real: Who owns the job state? Which role may write? What happens when a child fails? Does a retry erase the first attempt? Who decides whether the work is complete?

FACTORY gives those questions runtime rules.

### The architectural difference

- **Jobs survive the conversation.** The daemon persists jobs, parent links, status, results, contracts, usage and events in SQLite. A restart can recover the queue state instead of relying on a chat transcript to remember what happened.
- **Delegation has an actual hierarchy.** `orchestrator → department-manager → team-lead → specialist`. A manager can create 1–12 direct child jobs in one atomic batch. Invalid batches are rejected before any child is inserted.
- **Tool access follows the role.** Read tools are available to worker roles. Only `editor` receives file-writing tools. `test-agent` alone receives the narrow test tool; every execution still requires an explicit `test-exec` approval.
- **Completion has a shape.** Contracts use schema version 1. The daemon checks role, status, summary, evidence and board fields. Mission stages also require scope and acceptance. A manager cannot declare victory while its child tree is still running or has an unresolved failed child.
- **Retries leave footprints.** A repair job must reference the failed child through `replaces_job_id`. The original failure remains in the trace. A random later success cannot quietly rewrite history.
- **Context has a budget.** Session notes are weighted and compressed into a digest. The prompt is capped by a byte budget. The model receives the useful context that fits, not an ever-growing archive with delusions of infinity.
- **Models compete on the work.** The router considers provider capacity, keys, context capability and stored task-class scores. It can move to another provider after a limit or routing failure.

This is an **architecture comparison**, not a benchmark or a claim that every other framework behaves the same way. No vendor leaderboard has been manufactured for decorative purposes.

## One task, end to end

A project mission moves through explicit stages:

1. **Plan** — define scope and acceptance.
2. **Adversarial plan review** — challenge assumptions and missing work.
3. **Implementation** — delegate the actual slices.
4. **Adversarial review** — inspect the result and its tests.
5. **Hardening** — repair the findings and re-check them.
6. **Final gate** — accept only with contracts and evidence.
7. **Release / push** — requires explicit approval and a configured remote.

The orchestrator coordinates. It does not quietly take the editor's tools and start changing files itself. Department managers delegate to team leads; team leads assign specialist work. A manager waiting for its children releases its worker slot. Child completion wakes the manager again, while the heartbeat keeps the chain recoverable.

```mermaid
flowchart TD
    U["User: goal, scope, acceptance"] --> I["Web control room / HTTP API / MCP"]
    I --> D["Local daemon"]
    D <--> DB[("SQLite · WAL")]
    D --> O["Persistent orchestrator"]
    O --> M["Department manager"]
    M --> T["Team lead"]
    T --> A["Researcher · Editor · Crosscheck · Test agent"]
    A --> R["Smart model router"]
    R --> P["Provider-specific key pools"]
    A --> C["Validated Contract v1 + evidence"]
    C --> DB
    D --> G["Role, path and approval guards"]
    G -. "only permitted tools" .-> A
```

## The rules are in the runtime

### Roles and tools

The daemon exposes tool definitions according to the active role, then checks each call again in the internal hook layer. A model cannot gain permission by asking nicely or by inventing a tool schema.

- **Research and review roles:** `read_file`, `list_dir`, `search_code`.
- **Editor:** the read tools plus `write_file` and `replace_in_file`.
- **Test agent:** `run_test`, limited to `node-check` or `node-test`, after an explicit approval.
- **Manager roles:** `dispatch_job`, `dispatch_jobs`, child release and explicit child repair.

There is no general-purpose shell tool for model jobs. Git operations belong to the separate release service and its approval path. The path guard also protects secrets, database/state folders, Git metadata and the runtime itself; it resolves paths and symlinks before allowing a write.

### State and recovery

The daemon uses one SQLite database with WAL, foreign keys and durable commits. It stores jobs, agents, sessions, events, threads, approvals, routing state and model scores. A single daemon is the writer.

When the process restarts, a job that was actively running is marked failed with an explicit exit code. Jobs waiting for their child tree remain recoverable. The old attempt stays in the ledger. Reality is allowed to be inconvenient.

### Provider routing

Provider definitions live in `factory/providers/index.json`. The catalog currently includes NVIDIA NIM, Agnes AI, OpenRouter, Groq, Gemini, Mistral, Cerebras, Together AI, Ollama, LM Studio and a configurable OpenAI-compatible endpoint. GitHub Models is marked retired. Actual use depends on the provider being available and having a configured key or local endpoint.

Each provider has its own key pool. A Groq job does not borrow a NVIDIA key. Key values remain server-side; API and trace output expose metadata such as provider, source and key count.

The router classifies work and maintains a score vector per task class, provider and model: **quality, reliability, speed, efficiency and availability**. It updates those observations with an exponentially weighted average. It also checks capacity, rate limits and model context capability before choosing a route.

That is adaptive routing policy. It is not model training, fine-tuning or a promise that the highest-scoring model will suddenly become wise.

## Local setup

**Requirements:** Node.js 24 or newer. The runtime uses Node's built-in SQLite support and has no runtime package dependencies. Playwright and Chromium are development tools for browser tests.

```bash
node --version
npm install
npm start
```

Open <http://127.0.0.1:7717>.

For browser E2E tests, install Chromium once:

```bash
npm run test:ui:install
```

On Windows, enable long paths before checkout if Git complains about the long filenames in `factory/ui/Target_version/`:

```bash
git config core.longpaths true
```

Provider keys can be supplied through the supported local configuration paths. They are not committed to this repository. For Docker, copy the optional template and fill it locally:

```bash
cp factory/.env.docker.example factory/.env.docker
npm run pipeline:docker
```

The control room remains on <http://127.0.0.1:7717>. The container publishes the service on loopback only.

## Docker boundaries

The default Compose setup gives the daemon a read-only project mount at `/project`, a read-only workspace `W`, and a separate explicitly writable workspace `E`. The database lives in the `factory-data` volume. The container root filesystem is read-only, capabilities are dropped, `no-new-privileges` is enabled and temporary files use tmpfs.

The test runner creates a workspace copy without `.env`, secrets, Git history, database files or `node_modules`. Approved Node checks run against that copy with a restricted environment; they do not inherit provider keys.

> [!WARNING]
> These controls constrain the daemon's model-tool path. They are not a magical force field around the host. A user with filesystem access can still change the project directly. Keep the daemon on loopback and treat host access as host access.

## Interfaces

- **Web control room:** jobs, agents, sessions, board, routing, traces, provider settings and release controls.
- **HTTP API:** the daemon's local API, including health, jobs, sessions, status, traces and events.
- **MCP over stdio:** `factory/mcp.mjs`, for MCP-compatible clients. In Docker, use the Compose `mcp` profile.
- **Optional IDE hooks:** `factory/hooks/freebuff-hooks.mjs` adapts Freebuff/Claude-style tool calls to the same guard rules. The daemon's own hook layer remains the authority.

The UI polls for status and trace updates. Model responses are not streamed token by token.

## Run the checks

```bash
npm test                       # native verification and local E2E
npm run test:hooks              # role, path, tool and hook guards
npm run test:routing            # routing policy, matrix, persistence and live path
npm run test:sessions           # capabilities, session budget and session API
npm run test:hierarchy          # delegation hierarchy and atomic batches
npm run test:domain             # pure domain rules
npm run test:release             # release gate against a temporary Git repository
npm run test:release:api         # daemon + Chromium release UI path
npm run test:docker              # one rotating Docker user-path case
npm run test:docker:all          # all Docker cases and empty-workspace case
npm run pipeline:docker          # build, start and run the Docker pipeline
```

> [!NOTE]
> **Evidence status in the repository report dated 2026-12-06:** the native components were run separately and the reported green parts include hooks, domain, release, E2E, rotation and self-tests. The full `npm test` verify command was **not** run end to end in that environment. The release API test could not start because Chromium system libraries were missing and the environment had no root/sudo access. The Docker user-path cases were also not run there.
>
> GitHub Actions are currently not configured for this repository. The local pre-push hook runs `npm test`; install it once per clone with `npm run hooks:install`. A local hook is useful. It is not hosted CI, and it cannot run on a machine that never installed it.

## Honest limits

- **Local, single-writer architecture.** SQLite and the daemon are designed for one local operator, not concurrent multi-user service.
- **No authentication.** The API binds to loopback by default. Do not expose it to a LAN or the public internet as-is.
- **Contracts validate structure and required evidence fields.** They cannot prove that a model's explanation is true. Read the trace and inspect the actual diff.
- **Routing scores are heuristics.** They reflect observed task outcomes, latency, token usage and availability. They do not measure intelligence in any universal sense.
- **Providers can fail.** Keys expire, quotas change, APIs return 429 and local models run at the speed of the hardware you own.
- **Docker is an isolation layer, not a replacement for host security.** The writable workspace is deliberately explicit.

FACTORY will tell you when a job is blocked, when a contract is invalid and when a test could not run. It cannot stop a model from being confidently incorrect. That part of the industry remains fully employed.

## Documentation

- [Factory runtime manual](factory/README.md) — HTTP API, MCP, persistence, provider setup, Docker, exit codes and limits.
- [Internal hooks and guard rules](factory/hooks/README.md) — role permissions, path protection, approvals and optional IDE adapter.
- [Control-room design](factory/ui/DESIGN.md) — UI structure and design decisions.
- [Daemon skill](skill/factory-daemon/SKILL.md) — how an agent should use the runtime.
- [Acceptance contract](skill/acceptance-contract.md) — the output contract expected from jobs.
- [Current engineering status](todo.md) — implementation notes, tested behavior and open boundaries.

---

<p align="center">
  <strong>FACTORY</strong><br>
  <sub>It does not believe in your deadline. It does remember it.</sub>
</p>
