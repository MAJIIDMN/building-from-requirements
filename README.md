# building-from-requirements

Agent skill that turns requirements, or a grilling session that writes them, into a tested
implementation, step by step up to end-to-end tests, with an MCP server when an agent needs to
call the project.

## Skills

| Skill | Purpose |
| --- | --- |
| `building-from-requirements` | Reads every requirement document (or grills the user and writes them), produces a PRD with EARS requirements and stable IDs, a design and a feature plan, then builds one vertical slice at a time test-first until every requirement traces to a passing test and the E2E suite is green |

Dependencies (in [`vendor/skills/`](vendor/README.md), installed with `--with-deps`): `grilling`,
`research`, `tdd`, `codebase-design`, `diagnosing-bugs`, `code-review`,
`playwright-best-practices`, `mcp-builder`, and the git skills `making-atomic-commits`,
`writing-commit-messages`, `pushing-changes`, `syncing-with-remote`.

## Installation

Any agent that supports Agent Skills (Claude Code, Codex, Cursor, and others):

```bash
npx skills add MAJIIDMN/building-from-requirements
```

Claude Code as a plugin (type inside a session, Claude Code 2.1.275+):

```
/plugin install building-from-requirements --marketplace MAJIIDMN/building-from-requirements
```

Through npm, with the dependency skills:

```bash
npx building-from-requirements -g --with-deps   # into ~/.claude/skills; existing skills are kept
npx building-from-requirements --list           # what would be installed
```

## What the skill does

Ask "build this from the PRD in docs/", "bikin project dari PRD", or "belum ada dokumen, buatkan
requirement-nya lalu kerjakan sampai e2e". The skill stops for approval after the grilling
rounds, after the PRD, after the design and plan, and before any push.

| Phase | Result |
| --- | --- |
| 0 Setup | Project, git state, stack and tools checked |
| 1 Discover | Every requirement document read; gap list and contradictions |
| 2 Grill | Numbered questions with recommended answers until nothing is assumed (always at least one round) |
| 3 PRD | EARS requirements with `REQ-x.y`/`NFR-n` IDs, Given/When/Then scenarios for P1 stories, decision log |
| 4 Design + plan | Researched stack, architecture, test seams, E2E approach, MCP decision; `features.json` of vertical slices |
| 5 Walking skeleton | Tooling, CI and one E2E through the real stack |
| 6 Feature loop | One feature at a time: smoke, TDD, checks, evidence, commit |
| 7 MCP server | Only when an agent consumes the project: tools built through the same loop, checked with the Inspector |
| 8 Converge | PRD re-read, independent review, clean-checkout run, `verify_done.mjs`, push |

The approach combines spec-driven development ([Spec Kit](https://github.com/github/spec-kit),
[Kiro specs](https://kiro.dev/docs/specs/)), Anthropic's guidance for
[long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents),
and the [MCP specification](https://modelcontextprotocol.io/specification/2026-07-28).

## Bundled scripts and assets

Run from the skill folder (`skills/building-from-requirements/`):

| File | Purpose |
| --- | --- |
| `scripts/find_requirements.mjs` | Lists requirement documents and which PRD topics they seem to cover |
| `scripts/features.mjs` | `validate`, `next`, `pass <id> --evidence`, `status` for the feature list |
| `scripts/trace_check.mjs` | Requirement ↔ feature ↔ test traceability gate |
| `scripts/mcp_check.mjs` | Lints an MCP server's tools through the official Inspector CLI |
| `scripts/verify_done.mjs` | Final gate: features pass with evidence, full traceability, an E2E level, commands green |
| `assets/PRD-template.md`, `assets/design-template.md` | Document skeletons |
| `assets/verify-gate.mjs` | Optional Claude Code `Stop` hook that keeps the agent working while the gate fails |

## Development

```bash
npm install
npm run check                 # validation + tests
```

Each skill is a folder in `skills/` with a `SKILL.md`. Scaffold new skills in the
[skill-creation](https://github.com/MAJIIDMN/skill-creation) template (`npm run new`), then
copy only the finished skill folder here.

## License

MIT for this repo. Vendored skills keep their own licenses; see [vendor/README.md](vendor/README.md).
