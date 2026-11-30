# Design: [Project name]

- PRD: [path], approved [date]
- Status: draft / approved ([date])

## 1. Stack

| Concern | Choice | Version | Why (ADR) |
|---|---|---|---|
| Language / runtime | | | |
| Framework | | | |
| Storage | | | |
| Test runner | | | |
| E2E | | | |
| MCP SDK | none / [package] | | |

## 2. Architecture

```mermaid
flowchart LR
  user[User] --> ui[Web UI] --> api[API] --> db[(Database)]
  agent[AI agent] -.-> mcp[MCP server] --> api
```

[One sentence per component: what it owns.]

## 3. Data model

[Entities, fields, relations, indexes, migrations.]

## 4. Interfaces and contracts

[Endpoints, CLI commands, UI routes, MCP tools: inputs, outputs, errors. Link an OpenAPI file if
there is one.]

## 5. Test seams

| Seam | Level | What it catches | What it misses |
|---|---|---|---|
| `OrdersService.filter()` | unit | filter logic, edge cases | HTTP and SQL |
| `GET /orders` | integration | routing, validation, queries | browser behavior |
| Export journey | e2e | the P1 story end to end | load, rare errors |

## 6. E2E approach

[Tool, how the app starts for E2E, test data seeding, how CI runs it.]

## 7. MCP decision

[None, or: consumer, transport (stdio or Streamable HTTP), auth, tool list with the requirement
IDs each serves.]

## 8. Commands

| Purpose | Command |
|---|---|
| Set up | |
| Check (lint, types, unit, integration) | |
| E2E | |
| Run locally | |

## 9. Risks

[What could make the design wrong, and how the plan reduces it.]
