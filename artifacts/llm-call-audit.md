# LLM-Call-Audit

Generated: 2026-12-09T02:06:38.611Z

## Counts

- Jobs total: **419**
- Jobs with LLM evidence: **416**
- Jobs without LLM evidence: **3**
- Jobs with token usage: **403**
- Jobs with valid contract: **350**
- Jobs with an error text: **25**

## Top named problems

- `no_prompt_version`: **419**
- `compression_not_observed`: **304**
- `session_digest_dropped`: **98**
- `route_churn`: **31**
- `retry_loop`: **17**
- `missing_usage`: **13**

## Routing distribution

| Provider | Jobs | Share |
|---|---:|---:|
| agnes | 225 | 54.1% |
| nvidia | 179 | 43.0% |
| openrouter | 8 | 1.9% |
| ollama | 4 | 1.0% |

### Warm start

A model with attempts=0 should inherit the provider/scope prior from models with at least two measured turns. Exploration remains small, but the first call no longer starts at vector 0.5. The live code now applies this in routing-policy.rankCandidates.

## What must be named, not guessed

- `no_prompt_version`: the job schema has no prompt version or hash. This is a real gap, not a missing model answer.
- `compression_not_observed`: old jobs predate the compression table. Do not call them compressed.
- `blocked_without_reason`: a blocked row without error text is an observability defect; the model cannot fix it.
- `missing_usage`: a provider response without usage is a data gap, not proof of zero tokens.

## Files

- `artifacts/llm-call-audit.json`
- `artifacts/llm-call-audit.md`
