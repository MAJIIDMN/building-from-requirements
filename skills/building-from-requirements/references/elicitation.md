# Eliciting requirements

Read this in Phase 1 (gap list) and Phase 2 (grilling). If the `grilling` skill is installed,
load it and use this file only for the PRD-specific checklist and ordering.

## Contents

- Gap checklist
- Grilling rules (fallback)
- Question order
- Questions that are always asked
- Decision log

## Gap checklist

A topic counts as covered only when a document states it clearly enough to write a testable
requirement from it.

| Topic | Covered when |
|---|---|
| Problem | Who has the problem, how often, what it costs them today |
| Users | Named personas or roles, with their main goal |
| Goals and non-goals | Measurable goals; explicit list of what will not be built |
| User stories | Prioritized (P1 must ship, P2 should, P3 could) |
| Acceptance criteria | Per story, checkable (EARS or Given/When/Then) |
| Non-functional | Measurable: latency, availability, security, privacy, accessibility, cost |
| Data | Entities, sources, retention, personal data |
| Interfaces | UI, API, CLI, MCP, webhooks, third-party integrations |
| Constraints | Stack, hosting, budget, deadline, licenses, compliance |
| Success metrics | How the user will judge it worked |
| Definition of done | Which checks must pass, in which environment |

Also list **contradictions** between documents (two different limits, a story that a non-goal
excludes). Each one becomes a question.

## Grilling rules (fallback)

From the `grilling` skill and Claude Code's guidance to interview before writing a spec
([best practices](https://code.claude.com/docs/en/best-practices)):

- Treat decisions as a tree. The **frontier** is every question whose prerequisites are settled.
  Ask the whole frontier in one round; a question that depends on an open answer waits.
- Number each question, give your **recommended answer**, and word it so "yes" accepts it.
- Facts are your job: read the code, docs and versions yourself (a subagent for broad searches).
  Decisions are the user's.
- Keep rounds short: at most about seven questions, so answers stay considered. Spec Kit's
  clarify step uses at most five per pass ([Spec Kit](https://github.com/github/spec-kit)).
- Stop when the frontier is empty and the user confirms the shared understanding. Do not write
  the PRD before that.

Round format:

```
**Q1. Who uses the export?** Analysts only, or also external clients via the API?
Recommended: analysts only for v1; client API is a non-goal.

**Q2. ...**
```

## Question order

1. Problem and users
2. Goals and non-goals
3. Core journeys (the P1 stories)
4. Data and integrations
5. Constraints (stack, hosting, budget, GPU or paid APIs, privacy)
6. Quality bars (latency, accuracy or eval thresholds, accessibility)
7. Interfaces: UI, API, CLI, and whether an AI agent should call the project (MCP)
8. Delivery: repo, visibility, license, CI, push policy

## Questions that are always asked

Even when the documents look complete:

- "This is how I read the requirements: [3–6 bullet summary]. Correct?"
- Where process documents live (`SPEC_DIR`). Recommended: `artifacts/`, ignored by git, with
  decisions worth publishing summarized in `README.md` or `docs/`.
- What "done" means: which commands must pass, locally and in CI.
- Where E2E runs: local browser, docker compose, a staging URL.
- Push policy: after every feature, or at the end. Repo creation only with approval.

## Decision log

Every answer goes into the PRD's decision log, so a fresh session can rebuild the reasoning:

| # | Date | Question | Decision | Decided by |
|---|---|---|---|---|
| D1 | 2026-12-01 | Who uses the export? | Analysts only; client API is a non-goal | user |
