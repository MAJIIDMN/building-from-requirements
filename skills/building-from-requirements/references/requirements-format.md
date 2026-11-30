# Writing requirements

Read this in Phase 3 while writing the PRD.

## IDs

- Functional: `REQ-<story>.<n>` (`REQ-2.3` is the third requirement of story 2). Non-functional:
  `NFR-<n>`.
- Put the ID first on its list item or table row; `trace_check.mjs` reads the first ID on such
  lines as a definition.
- IDs are never renumbered. A dropped requirement stays in the PRD, marked out of scope.
- Tests cite the ID literally: `@pytest.mark.req("REQ-2.3")`, a docstring, or a Playwright title
  `test('REQ-2.3 analyst exports a filtered table', ...)`.

## EARS patterns

From the Easy Approach to Requirements Syntax ([EARS](https://alistairmavin.com/ears/)), used by
Kiro specs ([Kiro](https://kiro.dev/docs/specs/)):

| Pattern | Template | Example |
|---|---|---|
| Ubiquitous | The `<system>` shall `<response>` | The API shall return times in UTC ISO 8601 |
| Event-driven | When `<trigger>`, the `<system>` shall `<response>` | When an analyst clicks Export, the app shall download a CSV of the filtered rows |
| State-driven | While `<state>`, the `<system>` shall `<response>` | While an import runs, the app shall disable the Export button |
| Optional feature | Where `<feature is included>`, the `<system>` shall `<response>` | Where SSO is enabled, the app shall hide the password form |
| Unwanted behavior | If `<trigger>`, then the `<system>` shall `<response>` | If the file exceeds 50 MB, then the app shall reject it with a message naming the limit |

Rules: one "shall" per requirement, measurable words (numbers, named states), no "fast",
"user-friendly", "etc." or "and/or".

## Given/When/Then for E2E scenarios

From the Gherkin reference ([Cucumber](https://cucumber.io/docs/gherkin/reference/)): Given sets
the context (usually something that already happened), When is the action, Then is the
observable outcome and should be an assertion. Keep 3–5 steps per scenario.

```gherkin
Scenario: REQ-2.1 analyst exports a filtered table
  Given an analyst is signed in and the table shows 120 orders
  And the "Status" filter is set to "Refunded"
  When the analyst clicks "Export CSV"
  Then a file named "orders.csv" downloads
  And it contains exactly the 7 refunded orders
```

Each P1 story gets at least one scenario; each scenario becomes one E2E test with the same
title.

## Non-functional requirements

Write them as measurable checks with the conditions under which they are measured
([Anthropic: define success criteria](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)):

- `NFR-1` The search endpoint shall respond within 300 ms at p95 for 50 concurrent users on the staging stack.
- `NFR-2` The answer generator shall reach at least 0.85 exact match on `evals/qa.jsonl`.

Each NFR becomes a feature with `test_level: e2e` or `eval`, and its threshold lives in config
or the test, not only in prose.
