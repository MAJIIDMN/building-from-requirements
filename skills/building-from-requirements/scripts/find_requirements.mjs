#!/usr/bin/env node
// Finds requirement documents in a project and reports which PRD topics they cover.
//   node find_requirements.mjs [project-dir] [--json]
// Output: candidate files with their headings, then a coverage table of the topics a PRD needs.
// A topic marked "missing" becomes a grilling question; nothing here decides on its own.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const SKIP_DIRS = new Set(['.git', 'node_modules', '.venv', 'venv', 'dist', 'build', 'vendor', '__pycache__', '.next', 'target', 'coverage']);
const TEXT_EXT = new Set(['.md', '.mdx', '.txt', '.rst', '.adoc', '.feature', '.yaml', '.yml', '.json']);
const BINARY_DOC_EXT = new Set(['.pdf', '.docx', '.pptx', '.xlsx']);
export const NAME_HINT =
  /(prd|product[-_ ]?req|requirement|spec|user[-_ ]?stor|stories|epic|brief|design|architecture|adr|rfc|use[-_ ]?case|acceptance|backlog|roadmap|readme|guideline|glossary|features?)/i;

// Topics a PRD needs, with words that suggest a document already covers them.
export const TOPICS = [
  ['problem', /\b(problem|pain|why|motivation|background|context)\b/i],
  ['users', /\b(users?|personas?|audience|customers?|actors?|stakeholders?)\b/i],
  ['goals and non-goals', /\b(goals?|objectives?|non-goals?|out of scope)\b/i],
  ['user stories', /\b(user stor(y|ies)|as an? .{1,40}i want|use cases?|journeys?)\b/i],
  ['acceptance criteria', /\b(acceptance criteria|given .{1,60}when|the system shall|shall\b|definition of done)/i],
  ['non-functional requirements', /\b(latency|performance|throughput|availability|security|privacy|accessibility|scalab|non-functional|nfr)\b/i],
  ['data', /\b(data model|schema|dataset|database|entities|storage)\b/i],
  ['interfaces', /\b(api|endpoint|cli|ui|screen|page|mcp|webhook|integration)\b/i],
  ['constraints', /\b(constraints?|stack|budget|deadline|hosting|deploy|license|compliance)\b/i],
  ['success metrics', /\b(metrics?|kpis?|success criteria|targets?|measure)\b/i],
];

export function scan(root) {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) walk(join(dir, entry.name));
        continue;
      }
      const full = join(dir, entry.name);
      const rel = relative(root, full).split('\\').join('/');
      const ext = extname(entry.name).toLowerCase();
      const inDocsFolder = /(^|\/)(docs?|specs?|requirements|artifacts|\.kiro|design)\//i.test(rel);
      if (!(NAME_HINT.test(entry.name) || (inDocsFolder && TEXT_EXT.has(ext)) || ext === '.feature')) continue;
      if (BINARY_DOC_EXT.has(ext)) {
        files.push({ path: rel, binary: true, headings: [], text: '' });
      } else if (TEXT_EXT.has(ext) && statSync(full).size < 2_000_000) {
        const text = readFileSync(full, 'utf8');
        const headings = [...text.matchAll(/^#{1,3}\s+(.+)$/gm)].map((m) => m[1].trim()).slice(0, 12);
        files.push({ path: rel, binary: false, headings, text });
      }
    }
  };
  walk(root);
  return files;
}

export function coverage(files) {
  return TOPICS.map(([topic, pattern]) => {
    const sources = files.filter((f) => pattern.test(f.text)).map((f) => f.path);
    return { topic, covered: sources.length > 0, sources: sources.slice(0, 3) };
  });
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const { values, positionals } = parseArgs({ options: { json: { type: 'boolean' } }, allowPositionals: true });
  const root = resolve(positionals[0] ?? '.');
  const files = scan(root);
  const topics = coverage(files);
  if (values.json) {
    console.log(JSON.stringify({ files: files.map(({ text, ...f }) => f), topics }, null, 2));
  } else {
    console.log(files.length === 0 ? 'No requirement documents found.' : 'Candidate requirement documents:');
    for (const f of files) {
      console.log(`- ${f.path}${f.binary ? ' (binary: convert or read it with a document skill)' : ''}`);
      if (f.headings.length > 0) console.log(`    ${f.headings.join(' | ')}`);
    }
    console.log('\nPRD topic coverage (keyword hints, confirm by reading):');
    for (const t of topics) console.log(`  ${t.covered ? 'found  ' : 'missing'} ${t.topic}${t.covered ? `  <- ${t.sources.join(', ')}` : ''}`);
  }
}
