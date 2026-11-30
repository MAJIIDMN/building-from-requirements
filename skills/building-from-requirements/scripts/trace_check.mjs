#!/usr/bin/env node
// Traceability gate: every requirement maps to a feature and a test, every feature to a requirement.
//   node trace_check.mjs --prd artifacts/PRD.md --features artifacts/features.json            (plan mode)
//   node trace_check.mjs --prd ... --features ... --tests tests --tests e2e --require-tests    (build mode)
// Requirement IDs look like REQ-1, REQ-2.3 or NFR-1. Tests reference them literally in a name,
// docstring, marker or title (e.g. `@pytest.mark.req("REQ-2.3")`, test('REQ-2.3 user can ...')).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

export const REQ_ID = /\b(?:REQ|NFR)-\d+(?:\.\d+)*\b/g;
const SKIP_DIRS = new Set(['node_modules', '.git', '.venv', '__pycache__', 'dist', 'build']);

/**
 * IDs the PRD defines and keeps in scope: the first ID on a list item, table row or heading
 * line, outside code fences. IDs listed under an "Out of scope" heading are excluded.
 */
export function definedIds(prd) {
  const ids = new Set();
  const dropped = new Set();
  let outOfScope = false;
  let fenced = false;
  for (const line of prd.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    if (heading) outOfScope = /out of scope/i.test(heading[1]);
    if (!/^\s*([-*]|\d+[.)]|\||#{1,6})\s*/.test(line)) continue;
    const match = /\b(?:REQ|NFR)-\d+(?:\.\d+)*\b/.exec(line);
    if (match) (outOfScope ? dropped : ids).add(match[0]);
  }
  for (const id of dropped) ids.delete(id);
  return ids;
}

export function testedIds(paths, root = process.cwd()) {
  const found = new Map();
  const visit = (path) => {
    if (!existsSync(path)) return;
    if (statSync(path).isDirectory()) {
      for (const name of readdirSync(path)) if (!SKIP_DIRS.has(name)) visit(join(path, name));
      return;
    }
    if (statSync(path).size > 2_000_000) return;
    const text = readFileSync(path, 'utf8');
    for (const [id] of text.matchAll(REQ_ID)) {
      if (!found.has(id)) found.set(id, new Set());
      found.get(id).add(relative(root, path));
    }
  };
  for (const p of paths) visit(resolve(root, p));
  return found;
}

export function trace({ prd, features, tests = null }) {
  const errors = [];
  const defined = definedIds(prd);
  if (defined.size === 0) errors.push('The PRD defines no REQ-/NFR- IDs. Give every requirement a stable ID.');
  const covered = new Map();
  for (const f of features.features ?? []) {
    const reqs = f.requirements ?? [];
    if (reqs.length === 0) errors.push(`${f.id} lists no requirements; every feature must serve one.`);
    for (const id of reqs) {
      if (!defined.has(id)) errors.push(`${f.id} cites ${id}, which the PRD does not define.`);
      if (!covered.has(id)) covered.set(id, []);
      covered.get(id).push(f.id);
    }
  }
  for (const id of defined) {
    if (!covered.has(id)) errors.push(`${id} has no feature. Add one or mark the requirement out of scope in the PRD.`);
    if (tests && !tests.has(id)) errors.push(`${id} has no test that names it.`);
  }
  return { errors, defined: [...defined], covered };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const { values } = parseArgs({
    options: {
      prd: { type: 'string', default: 'artifacts/PRD.md' },
      features: { type: 'string', default: 'artifacts/features.json' },
      tests: { type: 'string', multiple: true },
      'require-tests': { type: 'boolean' },
    },
  });
  try {
    const prd = readFileSync(values.prd, 'utf8');
    const features = JSON.parse(readFileSync(values.features, 'utf8'));
    const tests = values['require-tests'] ? testedIds(values.tests ?? ['tests', 'test', 'e2e']) : null;
    const { errors, defined } = trace({ prd, features, tests });
    for (const e of errors) console.log(`ERROR ${e}`);
    console.log(
      errors.length === 0
        ? `OK ${defined.length} requirement(s) trace to features${tests ? ' and tests' : ''}.`
        : `\n${errors.length} traceability problem(s).`,
    );
    process.exitCode = errors.length === 0 ? 0 : 1;
  } catch (error) {
    console.error(`ERROR ${error.message}`);
    process.exitCode = 1;
  }
}
