---
name: building-from-requirements
description: "Builds a software project from its requirements, step by step, up to passing end-to-end tests. Reads every requirement document (PRD, specs, user stories, design docs, ADRs, issues); when they are missing or incomplete, grills the user first and then writes them (PRD with EARS requirements and stable IDs, design, feature plan). Implements one vertical slice at a time test-first, traces every requirement to a feature and a test, adds Playwright, API, CLI or eval end-to-end tests, and builds an MCP server when an agent needs to call the project. Use when the user asks to build or implement a project from a PRD, spec or requirements, to generate the requirements and then build it, says \"baca semua requirement lalu implementasi\", \"bikin project dari PRD\", \"buatkan PRD lalu kerjakan sampai e2e\", or runs /building-from-requirements [project-path]."
license: MIT
compatibility: Needs git. The bundled scripts need Node.js 20 or later; the MCP check uses npx. Works with any language or stack.
argument-hint: "[project path or requirements folder]"
metadata:
  version: "0.1.0"
---

# Building from requirements

A good result is a working project where:

- every requirement has a stable ID, at least one feature that implements it, and a test that names it;
- every feature was built test-first and passed with recorded evidence;
- each priority-1 user story has an end-to-end test that runs from a clean checkout;
- an MCP server exists if, and only if, the design says an agent consumes the project.

Requirements decide what gets built. When they are missing, the user decides them through grilling, never the agent's guesses.

`<skill-dir>` below means the folder that holds this `SKILL.md`. `SPEC_DIR` is where process documents live, decided in Phase 2 (default `artifacts/`, ignored by git).

## Rules for every phase

- **Grill before writing requirements.** Run at least one grilling round, even when documents look complete: confirm the reading, resolve conflicts, settle gaps. Never invent a requirement the user did not confirm.
- **What before how.** The PRD holds problem, users, stories and requirements, with no stack choices. Stack, architecture and test strategy go in the design.
- **Every requirement is testable and traceable**: an ID (`REQ-2.3`, `NFR-1`), EARS wording, at least one feature, and at least one test that names the ID. `trace_check.mjs` enforces it.
- **One vertical slice at a time.** Each feature goes from the outside edge (UI, API, CLI or tool call) to storage and back, small enough for one focused session.
- **Never edit or delete a test to make it pass.** It is unacceptable to weaken, skip or remove an existing test to turn a check green. Fix the code, or stop and ask.
- **A feature passes only with evidence**: `features.mjs pass <id> --evidence "<command>: <result>"`. Never edit `passes` by hand.
- **No invented numbers or results.** Report only what a command printed.
- **Load the git skills before git work**: `making-atomic-commits`, `writing-commit-messages`, `pushing-changes`. No `Co-Authored-By` or other AI attribution in commits or PR text. Never `--force`. Push only with approval.
- **Gates.** Stop and wait for the user after Phase 2 (shared understanding), after the PRD, after the design and feature plan, and before any push or repo creation.

Copy this checklist into the conversation and tick it as you go:

```
- [ ] 0 Setup: project, git, tools, stack
- [ ] 1 Discover requirement documents + gap list
- [ ] 2 Grill until the frontier is empty          (gate)
- [ ] 3 PRD                                        (gate)
- [ ] 4 Research + design + feature plan           (gate)
- [ ] 5 Walking skeleton: tooling, CI, first e2e
- [ ] 6 Feature loop until every feature passes
- [ ] 7 MCP server (only if the design needs one)
- [ ] 8 Converge: trace, review, verify_done, push (gate)
```

## Phase 0: Setup

1. Resolve the project folder from the argument (default: the current directory). Check `git rev-parse --show-toplevel` and `git remote -v`. Not a repo → propose `git init -b main`; no remote → ask, and do not create one without approval.
2. Detect the existing stack (`package.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, ...) and the commands for lint, test and run. An existing codebase means the plan must fit it; delegate a broad read of it to a subagent that returns a short summary.
3. Check tools (`git`, `node`, the stack's toolchain, `gh` optional, `docker` optional). Report what is missing; install nothing without permission.

## Phase 1: Discover

1. List candidate documents and the PRD topics they seem to cover:
   ```bash
   node <skill-dir>/scripts/find_requirements.mjs <project-dir>
   ```
   Also ask whether requirements live elsewhere (an issue tracker, a shared doc, a pasted brief).
2. Read every document in full. Use the `pdf`/`docx` skills for binary files. Keyword coverage from the script is a hint, not a finding.
3. Write an inventory in chat: each document, what it decides, and a **gap list** against the PRD topics in [references/elicitation.md](references/elicitation.md), plus contradictions between documents.

## Phase 2: Grill

Load `grilling` (fallback: the rules in [references/elicitation.md](references/elicitation.md)).

- Work in rounds over the decision frontier: numbered questions, each with a recommended answer, worded so "yes" accepts it. Look up facts yourself (code, docs, versions); ask the user only for decisions.
- Order: problem and users → goals and non-goals → core journeys → data and integrations → constraints → quality bars → interfaces (including "will an AI agent call this?" for MCP) → delivery.
- Always settle: where `SPEC_DIR` lives (recommend `artifacts/`, ignored by git), the definition of done, the E2E environment, and the push policy.
- Record every answer in the decision log that goes into the PRD.

**Gate:** the frontier is empty and the user confirms the shared understanding.

## Phase 3: PRD

If `SPEC_DIR` is ignored by git, add it to `.gitignore` before writing. Write `SPEC_DIR/PRD.md` from [assets/PRD-template.md](assets/PRD-template.md), merging the existing documents (keep their decisions, cite them) and the grilling answers:

- requirements in EARS with stable IDs, grouped by story ([references/requirements-format.md](references/requirements-format.md));
- each priority-1 story gets Given/When/Then scenarios, which become its E2E tests;
- non-goals and out-of-scope items written down explicitly;
- every open item either decided or listed under Open questions (which blocks the gate).

**Gate:** the user approves the PRD. IDs are frozen from here on: new requirements get new IDs, and removed ones are marked out of scope, never renumbered.

## Phase 4: Research, design, feature plan

1. **Research** the choices the PRD leaves open (framework, storage, hosting, E2E tooling, MCP SDK). Load `research`; prefer official docs and check current versions. Record choices with real alternatives as ADRs in `SPEC_DIR/adr/`.
2. **Design**: write `SPEC_DIR/design.md` from [assets/design-template.md](assets/design-template.md): architecture (Mermaid), data model, interfaces and contracts, the **test seams** for each layer, the E2E approach per [references/e2e-testing.md](references/e2e-testing.md), and the MCP decision (none, stdio, or Streamable HTTP) per [references/mcp-server.md](references/mcp-server.md). Load `codebase-design` for module and seam boundaries.
3. **Feature plan**: write `SPEC_DIR/features.json` per [references/build-loop.md](references/build-loop.md). `F01` is always the walking skeleton. Every feature lists its `requirements`, checkable `acceptance` criteria, `test_level` and `blocked_by`. Then run both checks until they print `OK`:
   ```bash
   node <skill-dir>/scripts/features.mjs validate SPEC_DIR/features.json --require-requirements
   node <skill-dir>/scripts/trace_check.mjs --prd SPEC_DIR/PRD.md --features SPEC_DIR/features.json
   ```
4. Agree the test seams with the user, as `tdd` requires, and show the commit plan (one commit per feature).

**Gate:** the user approves the design, the feature plan and the seams.

## Phase 5: Walking skeleton (F01)

The thinnest end-to-end path through the real stack, before any real feature:

- project tooling: formatter, linter, type checker, test runner, one `check` command (`make check` or `npm run check`) and one `e2e` command;
- `.gitignore`, `.env.example`, a README stub with the real run commands;
- CI that runs `check` and `e2e` on every push;
- one E2E test that drives the outermost interface (open the page, call the endpoint, run the CLI) and asserts a trivial response.

Mark F01 passing only when `check` and `e2e` are green locally, and in CI once a remote exists.

## Phase 6: Feature loop

Repeat until `features.mjs next` says every feature passes. Details: [references/build-loop.md](references/build-loop.md).

1. **Orient**: read `SPEC_DIR/PROGRESS.md`, `git log --oneline -10`, `node <skill-dir>/scripts/features.mjs next SPEC_DIR/features.json`.
2. **Smoke**: run `check` and the E2E smoke. If red, fix that first, as its own commit.
3. **Build test-first**: load `tdd`, one seam and one test at a time. Name the requirement ID in each test (name, docstring, marker or title). Load `diagnosing-bugs` when a failure is not obvious. E2E tests follow [references/e2e-testing.md](references/e2e-testing.md); load `playwright-best-practices` for browser tests.
4. **Check**: `check`, `e2e`, and the feature's acceptance commands. Save output to a file and read the real exit code; never trust a piped one.
5. **Record**: `features.mjs pass <id> --evidence "<command>: <result>"`, then add one line to `PROGRESS.md`.
6. **Commit**: stage the feature's files by name, one Conventional Commit; push if the user chose per-feature pushes.

A new requirement found mid-build goes back through the PRD (new ID, user approval), then into `features.json`. When context runs low, finish the step, update `PROGRESS.md`, and continue in a fresh session from step 1.

## Phase 7: MCP server (conditional)

Only when the design says an AI agent consumes the project. Load `mcp-builder` and follow it, together with [references/mcp-server.md](references/mcp-server.md), which covers the current spec revision and SDK names that may postdate parts of `mcp-builder`.

- The MCP requirements and their tools are PRD requirements with IDs and features in `features.json`, built through the same loop.
- Tools are workflow-level, not one per endpoint, with typed input schemas, `outputSchema`, annotations, and actionable `isError` results.
- stdio for local, single-user use. Streamable HTTP with OAuth for remote use. Never pass tokens through to upstream APIs.
- Gate per MCP feature:
  ```bash
  node <skill-dir>/scripts/mcp_check.mjs -- <command that starts the server>
  ```
  Then call at least one tool per requirement through the Inspector CLI, plus in-process tests with the SDK client.

## Phase 8: Converge and finish

1. Re-read the PRD from top to bottom against the running system. Anything missing becomes a new feature, and you loop back to Phase 6.
2. Load `code-review` for an independent review of the whole diff; fixes are separate commits.
3. Clean-checkout test: clone into a temp folder, set up from the README alone, run `check` and `e2e`.
4. Final gate. Do not report completion unless it prints `DONE`:
   ```bash
   node <skill-dir>/scripts/verify_done.mjs --prd SPEC_DIR/PRD.md --features SPEC_DIR/features.json \
     --tests <test dirs> --run "<check command>" --run "<e2e command>"
   ```
5. **Gate:** show the unpushed log and the remote, then push after approval. Without a remote, offer `gh repo create <name> --private --source . --remote origin --push` and run it only after approval. Check CI with `gh run list --limit 1`; never claim CI passed without seeing it.

## Final report

- What was built: requirements count, features, and the E2E journeys covered.
- Commands verified from a clean checkout, with the real summary lines (test counts, E2E results).
- MCP server: transport, tools, and check results (if built).
- Requirements deferred or out of scope, open risks, and the next features.
- Repo link and commits pushed, or why nothing was pushed.
