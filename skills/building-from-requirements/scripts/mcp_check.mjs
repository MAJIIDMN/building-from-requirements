#!/usr/bin/env node
// Lints an MCP server's tools through the official Inspector CLI.
//   node mcp_check.mjs -- uv run python -m myapp.mcp_server          (stdio server)
//   node mcp_check.mjs --url http://localhost:8000/mcp                 (Streamable HTTP)
//   node mcp_check.mjs --from-file tools.json                          (saved tools/list result)
// Errors: invalid or duplicate names, missing descriptions or input schemas, no tools at all.
// Warnings: no annotations, no outputSchema, very short descriptions.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

// Pinned so CI results do not change under us; bump deliberately after reading the changelog.
export const INSPECTOR = '@modelcontextprotocol/inspector@2.17.0';
// Tool name rule from the MCP tools specification: 1-128 chars of letters, digits, _ - .
export const TOOL_NAME = /^[A-Za-z0-9_.-]{1,128}$/;
// Below this many characters a description rarely says what the tool returns or when to use it.
const MIN_DESCRIPTION = 40;

export function lintTools(result) {
  const errors = [];
  const warnings = [];
  const tools = result?.tools;
  if (!Array.isArray(tools) || tools.length === 0) return { errors: ['The server lists no tools.'], warnings };
  const seen = new Set();
  for (const tool of tools) {
    const name = tool.name ?? '(unnamed)';
    if (!TOOL_NAME.test(tool.name ?? '')) errors.push(`${name}: name must be 1-128 letters, digits, "_", "-" or ".".`);
    if (seen.has(tool.name)) errors.push(`${name}: duplicate tool name.`);
    seen.add(tool.name);
    if (!tool.description?.trim()) errors.push(`${name}: no description.`);
    else if (tool.description.trim().length < MIN_DESCRIPTION) {
      warnings.push(`${name}: description is very short; say what it does, what it returns, and when to use it.`);
    }
    if (tool.inputSchema?.type !== 'object') errors.push(`${name}: inputSchema must be a JSON Schema object.`);
    if (!tool.annotations) warnings.push(`${name}: no annotations (readOnlyHint, destructiveHint, idempotentHint, openWorldHint).`);
    if (!tool.outputSchema) warnings.push(`${name}: no outputSchema; structured results are easier for clients to use.`);
  }
  return { errors, warnings };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const { values, positionals } = parseArgs({
    options: { url: { type: 'string' }, 'from-file': { type: 'string' }, strict: { type: 'boolean' } },
    allowPositionals: true,
  });
  let result;
  try {
    if (values['from-file']) {
      result = JSON.parse(readFileSync(values['from-file'], 'utf8'));
    } else {
      const target = values.url ? [values.url, '--transport', 'http'] : positionals;
      if (target.length === 0) throw new Error('Pass the server command after --, or --url <endpoint>.');
      const output = execFileSync('npx', ['-y', INSPECTOR, '--cli', ...target, '--method', 'tools/list'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'inherit'],
        timeout: 120_000,
      });
      result = JSON.parse(output.slice(output.indexOf('{')));
    }
  } catch (error) {
    console.error(`ERROR could not list tools: ${error.message}`);
    process.exit(1);
  }
  const { errors, warnings } = lintTools(result);
  for (const e of errors) console.log(`ERROR ${e}`);
  for (const w of warnings) console.log(`WARN  ${w}`);
  const failed = errors.length > 0 || (values.strict && warnings.length > 0);
  console.log(failed ? `\n${errors.length} error(s), ${warnings.length} warning(s).` : `OK ${result.tools.length} tool(s) pass.`);
  process.exit(failed ? 1 : 0);
}
