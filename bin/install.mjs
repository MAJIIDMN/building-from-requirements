#!/usr/bin/env node
// Dependency-free installer: copies the skills in this npm package into an agent's skill folder.
//   npx <package>                 -> ./.claude/skills (current project)
//   npx <package> -g              -> ~/.claude/skills (all projects)
//   npx <package> --agents        -> .agents/skills (Codex, Cursor, and other agents)
//   npx <package> --with-deps     -> also the skills it depends on (vendor/skills), if missing
//   npx <package> skill-name ...  -> only the named skills

import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const list = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'SKILL.md')))
        .map((entry) => entry.name)
    : [];
const sources = { skills: join(root, 'skills'), vendor: join(root, 'vendor', 'skills') };
const available = list(sources.skills);
const dependencies = list(sources.vendor);

const { values, positionals } = parseArgs({
  options: {
    global: { type: 'boolean', short: 'g' },
    agents: { type: 'boolean' },
    dir: { type: 'string' },
    list: { type: 'boolean', short: 'l' },
    force: { type: 'boolean', short: 'f' },
    'with-deps': { type: 'boolean' },
    'deps-only': { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  },
  allowPositionals: true,
});

if (values.help) {
  console.log(`Usage: npx <package> [skill-name ...] [options]

  -g, --global     Install into the home folder (~/.claude/skills) instead of the current project
      --agents     Use the .agents/skills folder instead of .claude/skills
      --dir <p>    Install into another folder
      --with-deps  Also install the skills this package depends on (never overwrites them)
      --deps-only  Install only the dependencies
  -l, --list       List the available skills and dependencies
  -f, --force      Overwrite this package's skills that are already installed`);
  process.exit(0);
}
if (values.list) {
  console.log(`skills:\n  ${available.join('\n  ')}\ndependencies (vendor/skills):\n  ${dependencies.join('\n  ')}`);
  process.exit(0);
}

const selected = values['deps-only'] ? [] : positionals.length > 0 ? positionals : available;
const unknown = selected.filter((name) => !available.includes(name));
if (unknown.length > 0) {
  console.error(`Skill not found: ${unknown.join(', ')}\nAvailable: ${available.join(', ')}`);
  process.exit(1);
}

const base = values.global ? homedir() : process.cwd();
const targetDir = resolve(values.dir ?? join(base, values.agents ? '.agents' : '.claude', 'skills'));
mkdirSync(targetDir, { recursive: true });

let installed = 0;
function install(name, from, overwrite) {
  const destination = join(targetDir, name);
  if (existsSync(destination) && !overwrite) {
    console.log(`skipped   ${destination} (already exists${overwrite === false ? '' : '; use --force'})`);
    return;
  }
  cpSync(join(from, name), destination, { recursive: true, force: true, dereference: true });
  console.log(`installed ${destination}`);
  installed += 1;
}

for (const name of selected) install(name, sources.skills, values.force);
// Dependencies are the user's own copies once installed; never overwrite them, even with --force.
if (values['with-deps'] || values['deps-only']) {
  for (const name of dependencies) install(name, sources.vendor, false);
}

console.log(`\n${installed} skill(s) installed in ${targetDir}. Open a new agent session to use them.`);
