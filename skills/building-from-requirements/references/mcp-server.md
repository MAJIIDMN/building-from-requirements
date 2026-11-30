# MCP servers

Read this in Phase 4 (the MCP decision) and Phase 7. Load `mcp-builder` for the full build
guide; this file adds the decision rules and the facts that may be newer than it. Check the
spec and SDK versions again before pinning: they move fast.

## Contents

- When to build one
- Spec revision
- Transport
- SDKs
- Tool design
- Security
- Testing

## When to build one

Build an MCP server when an AI agent should **call** the project: search a corpus, query a
dataset, run a domain workflow, or wrap an API for an assistant. Skip it for libraries, batch
jobs, or UIs with no agent consumer
([Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)).
The decision is a PRD question; a "yes" becomes requirements with IDs.

## Spec revision

The current revision is **2026-07-28**
([specification](https://modelcontextprotocol.io/specification/2026-07-28),
[changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)). Changes that
affect a new server:

- Stateless protocol: no `initialize` handshake and no `Mcp-Session-Id`. Each request carries
  the protocol version and capabilities; state across calls uses server-minted handles passed as
  tool arguments.
- `server/discover` is required. `ping` and `logging/setLevel` are removed; Roots, Sampling and
  Logging are deprecated.
- Server-to-client requests (elicitation, sampling) became multi-round-trip results
  (`resultType: "input_required"`).
- `inputSchema`/`outputSchema` use JSON Schema 2020-12; `tools/list` order should be stable.

Which revision an SDK release negotiates by default is not documented in one place. Check the
SDK changelog before relying on 2026-07-28 behavior.

## Transport

| Use | Transport | Auth |
|---|---|---|
| Local, one user, launched by the client | stdio | Credentials from environment variables; the HTTP auth spec does not apply |
| Remote or shared | Streamable HTTP, stateless JSON responses | OAuth 2.1 per the [authorization spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) |

HTTP+SSE is deprecated; do not build new servers on it
([transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports)).

## SDKs

| Stack | Package | Notes |
|---|---|---|
| Python | `mcp` 2.x ([PyPI](https://pypi.org/project/mcp/)) | v2 renamed `FastMCP` to `MCPServer`: `from mcp.server import MCPServer`. `uv add "mcp[cli]"`; `uv run mcp dev server.py` opens the Inspector |
| TypeScript | `@modelcontextprotocol/server` 2.x ([npm](https://www.npmjs.com/package/@modelcontextprotocol/server)) | The stable SDK for new servers. `@modelcontextprotocol/sdk` 1.x gets fixes only |

Do not mix the third-party `fastmcp` package with the official SDK in one server. Follow the
project's language; `mcp-builder` recommends TypeScript when there is no constraint.

## Tool design

From the [tools spec](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
and [Writing effective tools](https://www.anthropic.com/engineering/writing-tools-for-agents):

- **Few, workflow-level tools** (`orders_search`, `orders_export`), not one per endpoint.
  Prefix by service.
- **Names**: 1–128 characters of letters, digits, `_`, `-`, `.`; unique.
- **Descriptions** written for a new colleague: what it does, when to use it, what it returns,
  units and formats.
- **Input schema** with constraints and examples (Pydantic or Zod). Validate everything.
- **Output**: `outputSchema` plus `structuredContent`, and a short text rendering.
- **Annotations**: `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`.
- **Errors**: protocol problems are JSON-RPC errors; business failures are results with
  `isError: true` and a message that says how to fix the call.
- **Size**: paginate (`cursor`/`nextCursor`), filter, truncate; offer a concise and a detailed
  format. Claude Code truncates very large tool outputs.

## Security

From the spec and its [security best practices](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices):

- Validate inputs, enforce access control, rate limit, and sanitize outputs.
- HTTP servers publish Protected Resource Metadata and accept only tokens issued for them.
  **No token passthrough** to upstream APIs.
- Guard against the confused deputy (proxies without per-client consent), SSRF from URL inputs,
  and hijacked state handles (bind handles to the caller).
- Secrets come from the environment, never from tool arguments or logs.

## Testing

1. Unit tests for each tool's logic, without the transport.
2. In-process tests with the SDK client calling `call_tool` and checking `structuredContent`.
3. The bundled lint through the official Inspector CLI:
   ```bash
   node <skill-dir>/scripts/mcp_check.mjs -- uv run python -m myapp.mcp_server
   node <skill-dir>/scripts/mcp_check.mjs --url http://localhost:8000/mcp
   ```
4. One real call per requirement:
   ```bash
   npx -y @modelcontextprotocol/inspector@2.17.0 --cli uv run python -m myapp.mcp_server \
     --method tools/call --tool-name orders_search --tool-arg status=refunded
   ```
5. Optional for agent-facing quality: `mcp-builder`'s evaluation of about 10 realistic,
   verifiable questions.
