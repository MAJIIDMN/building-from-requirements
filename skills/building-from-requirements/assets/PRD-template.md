# PRD: [Project name]

- Status: draft / approved ([date])
- Sources: [documents merged into this PRD, with paths or links]

## 1. Problem

[Who has the problem, how often, and what it costs them today. 2–4 sentences.]

## 2. Users

| Persona | Goal | Context |
|---|---|---|
| [Analyst] | [Find refunded orders fast] | [Desktop, daily] |

## 3. Goals and non-goals

Goals (measurable):

- G1 [Analysts export a filtered order list in under 30 seconds]

Non-goals (will not be built in this version):

- [Client-facing API]

## 4. User stories

| # | Priority | Story |
|---|---|---|
| 1 | P1 | As an [analyst], I want [to filter orders by status] so that [I can review refunds] |

## 5. Functional requirements

### Story 1: [title]

- **REQ-1.1** When [trigger], the [system] shall [response].
- **REQ-1.2** If [unwanted condition], then the [system] shall [response].

Scenario (E2E):

```gherkin
Scenario: REQ-1.1 [short title]
  Given [context]
  When [action]
  Then [observable outcome]
```

## 6. Non-functional requirements

- **NFR-1** The [system] shall [measurable property] under [conditions].

## 7. Interfaces

| Interface | Consumer | Notes |
|---|---|---|
| Web UI | Analysts | |
| MCP server | [AI agent], or "none" | Transport decided in the design |

## 8. Data

[Entities, sources, retention, personal data and how it is protected.]

## 9. Constraints

[Stack or hosting limits, budget, deadline, licenses, compliance.]

## 10. Success metrics

[How the user judges success after release.]

## 11. Definition of done

- Every requirement traces to a feature and a test (`trace_check.mjs --require-tests`).
- `[check command]` and `[e2e command]` pass from a clean checkout and in CI.

## 12. Out of scope

[Dropped requirements keep their ID here, e.g. "REQ-3.2: moved out of scope on [date], D7".]

## 13. Open questions

[Must be empty before approval.]

## 14. Decision log

| # | Date | Question | Decision | Decided by |
|---|---|---|---|---|
| D1 | | | | user |
