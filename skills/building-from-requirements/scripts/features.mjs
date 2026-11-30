#!/usr/bin/env node
// Feature list for long, multi-step builds. The list is JSON because agents are less likely to
// rewrite JSON than Markdown; only `pass` flips a feature, and only with evidence.
//   node features.mjs init --from-milestones GUIDELINE.md [--project name]  -> skeleton on stdout
//   node features.mjs validate [file] [--require-requirements]
//   node features.mjs next [file]
//   node features.mjs pass <id> --evidence "make test: 42 passed" [file]
//   node features.mjs status [file]
// [file] defaults to artifacts/features.json.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

export const DEFAULT_FILE = 'artifacts/features.json';
export const TEST_LEVELS = ['unit', 'integration', 'e2e', 'eval', 'manual'];

/** Numbered or bulleted items under a "## Milestones" heading. */
export function parseMilestones(markdown) {
  const section = /^##\s+milestones?\b[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/im.exec(markdown);
  if (!section) return [];
  const items = [];
  for (const line of section[1].split('\n')) {
    const match = /^\s*(?:\d+[.)]|[-*])\s+(.+)$/.exec(line);
    if (match) items.push(match[1].replace(/\*\*/g, '').trim());
  }
  return items;
}

export function skeleton(milestones, project = 'project') {
  return {
    project,
    features: milestones.map((text, index) => ({
      id: `F${String(index + 1).padStart(2, '0')}`,
      title: text,
      source: `GUIDELINE.md#milestones-${index + 1}`,
      requirements: [],
      acceptance: ['TODO: a check that passes or fails, e.g. a test name or a make target'],
      test_level: 'integration',
      blocked_by: index === 0 ? [] : [`F${String(index).padStart(2, '0')}`],
      passes: false,
      evidence: null,
    })),
  };
}

export function validate(data, { requireRequirements = false } = {}) {
  const errors = [];
  if (!data || !Array.isArray(data.features)) return ['The file needs a `features` array.'];
  const ids = new Set();
  for (const [index, f] of data.features.entries()) {
    const label = f.id ?? `#${index + 1}`;
    if (!f.id || typeof f.id !== 'string') errors.push(`Feature #${index + 1} has no string \`id\`.`);
    else if (ids.has(f.id)) errors.push(`Duplicate feature id ${f.id}.`);
    ids.add(f.id);
    if (!f.title) errors.push(`${label}: \`title\` is required.`);
    if (!Array.isArray(f.acceptance) || f.acceptance.length === 0) {
      errors.push(`${label}: \`acceptance\` needs at least one checkable criterion.`);
    } else if (f.acceptance.some((a) => /\bTODO\b/.test(a))) {
      errors.push(`${label}: \`acceptance\` still contains TODO.`);
    }
    if (!TEST_LEVELS.includes(f.test_level)) {
      errors.push(`${label}: \`test_level\` must be one of ${TEST_LEVELS.join(', ')}.`);
    }
    if (typeof f.passes !== 'boolean') errors.push(`${label}: \`passes\` must be true or false.`);
    if (f.passes && !(typeof f.evidence === 'string' && f.evidence.trim())) {
      errors.push(`${label}: passes without evidence. Record the command and its result with \`pass\`.`);
    }
    if (requireRequirements && !(Array.isArray(f.requirements) && f.requirements.length > 0)) {
      errors.push(`${label}: lists no requirement IDs.`);
    }
  }
  for (const f of data.features) {
    for (const dep of f.blocked_by ?? []) {
      if (!ids.has(dep)) errors.push(`${f.id}: blocked_by ${dep}, which does not exist.`);
    }
  }
  const byId = new Map(data.features.map((f) => [f.id, f]));
  const state = new Map();
  const visit = (id, path) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'active') {
      errors.push(`Dependency cycle: ${[...path, id].join(' -> ')}.`);
      return;
    }
    state.set(id, 'active');
    for (const dep of byId.get(id)?.blocked_by ?? []) if (byId.has(dep)) visit(dep, [...path, id]);
    state.set(id, 'done');
  };
  for (const id of byId.keys()) visit(id, []);
  return errors;
}

export function nextFeature(data) {
  const passed = new Set(data.features.filter((f) => f.passes).map((f) => f.id));
  return data.features.find((f) => !f.passes && (f.blocked_by ?? []).every((d) => passed.has(d))) ?? null;
}

export function markPassed(data, id, evidence, now = new Date()) {
  const feature = data.features.find((f) => f.id === id);
  if (!feature) throw new Error(`No feature ${id}.`);
  if (!evidence || !evidence.trim()) throw new Error('Evidence is required: the command you ran and its result.');
  const open = (feature.blocked_by ?? []).filter((d) => !data.features.find((f) => f.id === d)?.passes);
  if (open.length > 0) throw new Error(`${id} is still blocked by ${open.join(', ')}.`);
  feature.passes = true;
  feature.evidence = `${now.toISOString().slice(0, 10)}: ${evidence.trim()}`;
  return feature;
}

export function summary(data) {
  const done = data.features.filter((f) => f.passes).length;
  const lines = data.features.map((f) => `${f.passes ? '[x]' : '[ ]'} ${f.id} ${f.title}`);
  return `${lines.join('\n')}\n\n${done}/${data.features.length} features pass.`;
}

function load(file) {
  if (!existsSync(file)) throw new Error(`${file} not found. Create it in the planning phase first.`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const { values, positionals } = parseArgs({
    options: {
      'from-milestones': { type: 'string' },
      project: { type: 'string' },
      evidence: { type: 'string' },
      'require-requirements': { type: 'boolean' },
    },
    allowPositionals: true,
  });
  const [command, ...rest] = positionals;
  try {
    if (command === 'init') {
      const source = values['from-milestones'];
      if (!source) throw new Error('Pass --from-milestones <GUIDELINE.md>.');
      const milestones = parseMilestones(readFileSync(source, 'utf8'));
      if (milestones.length === 0) throw new Error(`No "## Milestones" list found in ${source}.`);
      console.log(JSON.stringify(skeleton(milestones, values.project), null, 2));
    } else if (command === 'validate') {
      const errors = validate(load(rest[0] ?? DEFAULT_FILE), {
        requireRequirements: values['require-requirements'],
      });
      for (const e of errors) console.log(`ERROR ${e}`);
      console.log(errors.length === 0 ? 'OK feature list is valid.' : `\n${errors.length} problem(s).`);
      process.exitCode = errors.length === 0 ? 0 : 1;
    } else if (command === 'next') {
      const data = load(rest[0] ?? DEFAULT_FILE);
      const feature = nextFeature(data);
      if (feature) console.log(JSON.stringify(feature, null, 2));
      else if (data.features.every((f) => f.passes)) console.log('All features pass. Run verify_done.mjs.');
      else {
        console.log('No feature is ready: every failing feature is blocked. Check blocked_by.');
        process.exitCode = 1;
      }
    } else if (command === 'pass') {
      const [id, file] = rest;
      const target = file ?? DEFAULT_FILE;
      const data = load(target);
      const feature = markPassed(data, id, values.evidence);
      writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`);
      console.log(`OK ${feature.id} passes: ${feature.evidence}`);
    } else if (command === 'status') {
      console.log(summary(load(rest[0] ?? DEFAULT_FILE)));
    } else {
      throw new Error('Usage: features.mjs init|validate|next|pass|status (see the header of this file).');
    }
  } catch (error) {
    console.error(`ERROR ${error.message}`);
    process.exitCode = 1;
  }
}
