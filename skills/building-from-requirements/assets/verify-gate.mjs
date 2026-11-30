#!/usr/bin/env node
// Claude Code Stop hook: keeps the agent working while verify_done.mjs fails.
// Copy to <project>/.claude/hooks/verify-gate.mjs and set VERIFY_DONE to the command to run,
// for example in .claude/settings.json:
//   {"hooks": {"Stop": [{"hooks": [{"type": "command",
//     "command": "VERIFY_DONE='node /path/to/verify_done.mjs --run \"make check\"' node .claude/hooks/verify-gate.mjs"}]}]}}
// Always lets the agent stop when stop_hook_active is true, so it cannot loop forever.

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  process.exit(0);
}
if (input.stop_hook_active || !process.env.VERIFY_DONE) process.exit(0);

try {
  execSync(process.env.VERIFY_DONE, { stdio: 'pipe', encoding: 'utf8' });
} catch (error) {
  const failing = `${error.stdout ?? ''}`.split('\n').filter((line) => line.startsWith('ERROR')).slice(0, 10);
  console.log(
    JSON.stringify({
      decision: 'block',
      reason: `verify_done.mjs still fails. Keep working on:\n${failing.join('\n') || 'see its output'}`,
    }),
  );
}
