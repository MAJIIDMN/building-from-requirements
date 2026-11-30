#!/usr/bin/env node
// Final gate: the build is done only when this exits 0. Do not report completion otherwise.
//   node verify_done.mjs [--prd artifacts/PRD.md] [--features artifacts/features.json]
//        [--tests tests --tests e2e] [--run "make check"] [--run "make e2e"]
// Checks: the feature list is valid and every feature passes with evidence, every requirement
// traces to a feature and a test, there is at least one e2e or eval feature, and each --run
// command exits 0.

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { validate } from './features.mjs';
import { testedIds, trace } from './trace_check.mjs';

export function checkDone({ prd, features, tests }) {
  const errors = validate(features, { requireRequirements: true });
  for (const f of features.features ?? []) if (!f.passes) errors.push(`${f.id} does not pass yet: ${f.title}`);
  if (!(features.features ?? []).some((f) => ['e2e', 'eval'].includes(f.test_level))) {
    errors.push('No feature is verified at the e2e or eval level. Add the end-to-end journey for each P1 story.');
  }
  errors.push(...trace({ prd, features, tests }).errors);
  return errors;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const { values } = parseArgs({
    options: {
      prd: { type: 'string', default: 'artifacts/PRD.md' },
      features: { type: 'string', default: 'artifacts/features.json' },
      tests: { type: 'string', multiple: true },
      run: { type: 'string', multiple: true },
    },
  });
  let errors;
  try {
    errors = checkDone({
      prd: readFileSync(values.prd, 'utf8'),
      features: JSON.parse(readFileSync(values.features, 'utf8')),
      tests: testedIds(values.tests ?? ['tests', 'test', 'e2e']),
    });
  } catch (error) {
    errors = [error.message];
  }
  for (const command of values.run ?? []) {
    try {
      execSync(command, { stdio: 'inherit' });
    } catch (error) {
      errors.push(`\`${command}\` failed with exit code ${error.status}.`);
    }
  }
  for (const message of errors) console.log(`ERROR ${message}`);
  console.log(errors.length === 0 ? 'DONE every gate passes.' : `\nNOT DONE: ${errors.length} problem(s). Keep working.`);
  process.exit(errors.length === 0 ? 0 : 1);
}
