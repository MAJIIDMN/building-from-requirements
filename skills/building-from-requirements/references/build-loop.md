# Feature plan and build loop

Read this in Phase 4 (planning) and before the first feature in Phase 6.

## Contents

- Why a JSON feature list
- `features.json`
- Slicing
- The loop
- `PROGRESS.md`
- Optional: a Stop hook
- Stopping early is a failure

## Why a JSON feature list

Anthropic's harness for long-running coding agents keeps a feature list where every item starts
failing, works on one feature per session, commits each, and keeps a progress file, because
later sessions otherwise "see that progress had been made, and declare the job done". JSON is
used because models are less likely to overwrite it than Markdown
([Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)).
Spec Kit and Kiro reach the same shape: tasks traced to requirements, ordered by dependency,
with a consistency check before and after implementation
([Spec Kit](https://github.com/github/spec-kit), [Kiro](https://kiro.dev/docs/specs/)).

## `features.json`

```json
{
  "project": "orders-dashboard",
  "features": [
    {
      "id": "F01",
      "title": "Walking skeleton: app boots, CI runs check and e2e, one smoke journey",
      "requirements": ["NFR-3"],
      "acceptance": ["make check exits 0", "make e2e: smoke.spec.ts passes"],
      "test_level": "e2e",
      "blocked_by": [],
      "passes": false,
      "evidence": null
    },
    {
      "id": "F02",
      "title": "Analyst filters orders by status",
      "requirements": ["REQ-1.1", "REQ-1.2"],
      "acceptance": ["tests/api/test_orders.py::test_filter_by_status", "e2e: REQ-1.1 analyst filters by status"],
      "test_level": "e2e",
      "blocked_by": ["F01"],
      "passes": false,
      "evidence": null
    }
  ]
}
```

| Field | Rule |
|---|---|
| `requirements` | IDs defined in the PRD; at least one |
| `acceptance` | Checks that pass or fail: test ids, commands, thresholds |
| `test_level` | Highest level that proves the feature: `unit`, `integration`, `e2e`, `eval`, `manual` |
| `blocked_by` | Real dependencies only; no cycles |
| `passes`, `evidence` | Only through `features.mjs pass <id> --evidence "..."` |

## Slicing

- **F01 is the walking skeleton**: tooling, CI, and one trivial E2E through the real outer
  interface. Everything later plugs into a pipeline that already runs.
- Each later feature is a **vertical slice** (tracer bullet): one behavior from the interface
  down to storage, with its unit, integration and E2E tests. Not "all models first".
- Size: one focused session. If the acceptance list needs more than about five checks, split.
- Order: P1 stories first, then P2, then hardening (NFRs, error paths), then polish.
- An MCP server is its own set of features, blocked by the features whose behavior it exposes.

## The loop

1. Orient: `PROGRESS.md`, `git log --oneline -10`, `features.mjs next`.
2. Smoke: `check` + E2E smoke. Red means fix first, as its own commit.
3. Red → green at agreed seams (`tdd`): one failing test, the least code to pass, repeat.
   Refactor only with all tests green, in the same feature.
4. Check: `check`, `e2e`, the acceptance commands. Read real exit codes.
5. `features.mjs pass <id> --evidence "<command>: <result>"`, one line in `PROGRESS.md`.
6. Commit the feature; push if agreed.

Use subagents for broad exploration and for independent review. Keep their summaries short.

## `PROGRESS.md`

```markdown
# Progress: orders-dashboard

- SPEC_DIR: artifacts/ (ignored). Check: make check. E2E: make e2e. Push: per feature.

| Date | Feature | Result | Next |
|---|---|---|---|
| 2026-12-01 | F01 | pass: make check ok, e2e 1 passed, CI green | F02 filter by status |
```

A fresh session must be able to continue from this file, `features.json` and `git log` alone.

## Optional: a Stop hook

Claude Code can block the agent from stopping while the gate fails. A `Stop` hook that returns
`{"decision": "block", "reason": "..."}` keeps it working, and the hook must let it stop when
`stop_hook_active` is true to avoid loops ([hooks](https://code.claude.com/docs/en/hooks)).
Offer this to the user for long builds; add it to the project's `.claude/settings.json` only
with approval:

```json
{
  "hooks": {
    "Stop": [{ "hooks": [{ "type": "command", "command": "node .claude/hooks/verify-gate.mjs" }] }]
  }
}
```

Copy the ready-made hook from the skill's `assets/verify-gate.mjs` into `.claude/hooks/` and set
`VERIFY_DONE` as its header comment shows. It reads the hook input from stdin, lets the agent
stop when `stop_hook_active` is true, and otherwise runs `verify_done.mjs` and prints a block
decision with the failing items.

## Stopping early is a failure

Do not say the project is done until `verify_done.mjs` prints `DONE`. If you must stop, say
exactly which features fail and what comes next, and leave `PROGRESS.md` ready for the next
session.
