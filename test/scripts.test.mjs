import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { coverage, scan } from '../skills/building-from-requirements/scripts/find_requirements.mjs';
import { lintTools } from '../skills/building-from-requirements/scripts/mcp_check.mjs';
import { definedIds, testedIds, trace } from '../skills/building-from-requirements/scripts/trace_check.mjs';
import { checkDone } from '../skills/building-from-requirements/scripts/verify_done.mjs';

const dirs = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop(), { recursive: true, force: true });
});

function folder(files) {
  const dir = mkdtempSync(join(tmpdir(), 'bfr-'));
  dirs.push(dir);
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

const PRD = `# PRD
## 5. Functional requirements
- **REQ-1.1** When an analyst filters, the app shall show matching orders.
- **REQ-1.2** If no order matches, then the app shall show an empty state.
\`\`\`gherkin
Scenario: REQ-9.9 inside a code fence is not a definition
\`\`\`
## 6. Non-functional requirements
- **NFR-1** The API shall answer within 300 ms at p95.
## 12. Out of scope
- **REQ-2.1** Client API, dropped on 2026-12-01.
`;

const feature = (id, requirements, extra = {}) => ({
  id,
  title: id,
  requirements,
  acceptance: ['make check'],
  test_level: 'unit',
  blocked_by: [],
  passes: true,
  evidence: '2026-12-01: make check: ok',
  ...extra,
});

test('definedIds skips code fences and out-of-scope requirements', () => {
  assert.deepEqual([...definedIds(PRD)].sort(), ['NFR-1', 'REQ-1.1', 'REQ-1.2']);
});

test('trace finds requirements without features, unknown IDs and untested requirements', () => {
  const features = { features: [feature('F01', ['REQ-1.1', 'REQ-7.7']), feature('F02', [])] };
  const tests = new Map([['REQ-1.1', new Set(['t.py'])]]);
  const errors = trace({ prd: PRD, features, tests }).errors.join('\n');
  assert.match(errors, /F01 cites REQ-7\.7/);
  assert.match(errors, /F02 lists no requirements/);
  assert.match(errors, /REQ-1\.2 has no feature/);
  assert.match(errors, /NFR-1 has no test/);
  assert.doesNotMatch(errors, /REQ-2\.1/);
});

test('testedIds reads IDs from test files', () => {
  const dir = folder({
    'tests/test_orders.py': '@pytest.mark.req("REQ-1.1")\ndef test_filter(): ...\n',
    'e2e/orders.spec.ts': "test('REQ-1.2 empty state', async () => {});\n",
  });
  const found = testedIds(['tests', 'e2e'], dir);
  assert.deepEqual([...found.keys()].sort(), ['REQ-1.1', 'REQ-1.2']);
});

test('checkDone needs passing features, full traceability and an e2e level', () => {
  const tests = new Map(['REQ-1.1', 'REQ-1.2', 'NFR-1'].map((id) => [id, new Set(['x'])]));
  const unit = { features: [feature('F01', ['REQ-1.1', 'REQ-1.2', 'NFR-1'])] };
  assert.match(checkDone({ prd: PRD, features: unit, tests }).join(), /e2e or eval level/);
  const failing = { features: [feature('F01', ['REQ-1.1', 'REQ-1.2', 'NFR-1'], { test_level: 'e2e', passes: false, evidence: null })] };
  assert.match(checkDone({ prd: PRD, features: failing, tests }).join(), /does not pass yet/);
  const done = { features: [feature('F01', ['REQ-1.1', 'REQ-1.2', 'NFR-1'], { test_level: 'e2e' })] };
  assert.deepEqual(checkDone({ prd: PRD, features: done, tests }), []);
});

test('find_requirements lists documents and marks missing PRD topics', () => {
  const dir = folder({
    'docs/prd.md': '# Orders\n## Problem\nAnalysts lose time.\n## Users\nAnalysts.\n',
    'src/app.py': 'print(1)\n',
    'node_modules/x/README.md': '# ignored\n',
  });
  const files = scan(dir);
  assert.deepEqual(files.map((f) => f.path), ['docs/prd.md']);
  const topics = Object.fromEntries(coverage(files).map((t) => [t.topic, t.covered]));
  assert.equal(topics.problem, true);
  assert.equal(topics['acceptance criteria'], false);
});

test('mcp lint rejects bad names and missing schemas, warns on missing annotations', () => {
  const { errors, warnings } = lintTools({
    tools: [
      { name: 'orders search', description: 'x', inputSchema: { type: 'object' } },
      { name: 'orders_export', description: 'Exports the filtered orders as CSV and returns a download URL.' },
    ],
  });
  assert.match(errors.join('\n'), /orders search: name must be/);
  assert.match(errors.join('\n'), /orders_export: inputSchema/);
  assert.match(warnings.join('\n'), /no annotations/);
  assert.deepEqual(lintTools({ tools: [] }).errors, ['The server lists no tools.']);
});

test('the Stop hook lets the agent stop when stop_hook_active is set', () => {
  const hook = join(import.meta.dirname, '..', 'skills/building-from-requirements/assets/verify-gate.mjs');
  const run = (input, env) =>
    execFileSync('node', [hook], { input: JSON.stringify(input), env: { ...process.env, ...env }, encoding: 'utf8' });
  assert.equal(run({ stop_hook_active: true }, { VERIFY_DONE: 'false' }), '');
  assert.match(run({ stop_hook_active: false }, { VERIFY_DONE: 'echo "ERROR F02 fails" && false' }), /"decision":"block"/);
  assert.equal(run({ stop_hook_active: false }, { VERIFY_DONE: 'true' }), '');
});
