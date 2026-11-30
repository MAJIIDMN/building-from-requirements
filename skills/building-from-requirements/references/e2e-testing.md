# End-to-end tests by project type

Read this in Phase 4 (design) and whenever a feature's `test_level` is `e2e` or `eval`.

## Contents

- The pyramid
- Web apps
- HTTP APIs
- CLIs
- LLM and ML apps
- MCP servers
- CI

## The pyramid

Many unit tests at the agreed seams → integration tests at module, database and HTTP
boundaries → a **few** E2E journeys, one per P1 Given/When/Then scenario → for LLM apps, an eval
gate with thresholds in config. E2E proves the wiring; it does not replace unit tests.

Every E2E test names its requirement ID in its title so `trace_check.mjs` finds it.

## Web apps

Playwright, following [its best practices](https://playwright.dev/docs/best-practices) (load
`playwright-best-practices` for details):

- Locators by role first: `getByRole`, then `getByLabel`/`getByText`/`getByPlaceholder`, and
  `getByTestId` last. No CSS or XPath chains ([locators](https://playwright.dev/docs/locators)).
- Web-first assertions that wait: `await expect(page.getByRole('alert')).toBeVisible()`, never
  `expect(await locator.isVisible()).toBe(true)`.
- Isolated tests: each sets up its own state (API seeding or storage state), none depends on
  another's leftovers.
- Do not test third-party sites; mock them with `page.route`.
- `trace: 'on-first-retry'` in the config; read failures in the trace viewer.
- Start the app through `webServer` in `playwright.config` so `npx playwright test` is the whole
  E2E command. Python projects can use `pytest-playwright` with the same rules.

## HTTP APIs

- Integration: in-process client (FastAPI `TestClient`, supertest, `httptest`), real database in
  a container when the queries matter ([FastAPI testing](https://fastapi.tiangolo.com/tutorial/testing/)).
- E2E: the real stack started with `docker compose up --build --wait`, which waits for healthy
  services ([compose up](https://docs.docker.com/reference/cli/docker/compose/up/)), then a
  client over the network (`httpx`, `fetch`). Tear down with `docker compose down -v`.
- Assert status, body shape against the contract (OpenAPI schema), and the side effect (row
  written, message queued) through the public API, not by peeking into the database.

## CLIs

Run the installed entry point as a subprocess on fixture inputs in a temp directory. Assert the
exit code, stdout/stderr, and the files written. Cover `--help`, one happy path per command,
and the main error path (bad input → non-zero exit with an actionable message).

## LLM and ML apps

Following [Anthropic's guidance on success criteria and evals](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests):

- An eval set in the repo (`evals/*.jsonl`) with task-specific cases, including edge cases.
- Code-graded checks first (exact match, JSON schema, regex, numeric tolerance); a rubric-based
  LLM judge only where code cannot grade, and validated on a sample.
- Thresholds in config, checked by a test or `make eval`; the requirement is the threshold.
- CI runs a deterministic smoke E2E with a fake or small local model, so it needs no GPU or paid
  key. The full eval runs on demand and its numbers go into the README with the command that
  produced them.

## MCP servers

Inspector CLI against the built server (`mcp_check.mjs`, then `tools/call` per tool) and
in-process tests with the SDK client. Details in `mcp-server.md`.

## CI

One workflow runs `check` then `e2e` on every push. Browser tests install their browsers in CI
(`npx playwright install --with-deps`). Upload the Playwright report or traces as artifacts on
failure. A flaky test is a bug to fix, not a retry count to raise.
