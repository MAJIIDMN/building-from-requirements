import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(repoRoot, 'vendor', 'skills');

test('every vendored skill has a SKILL.md, a license file and a row in vendor/README.md', () => {
  const readme = readFileSync(join(repoRoot, 'vendor', 'README.md'), 'utf8');
  for (const name of readdirSync(vendor)) {
    assert.ok(existsSync(join(vendor, name, 'SKILL.md')), `${name} has no SKILL.md`);
    assert.ok(
      ['LICENSE', 'LICENSE.txt', 'LICENSE.md'].some((f) => existsSync(join(vendor, name, f))),
      `${name} has no license file`,
    );
    assert.ok(readme.includes(`\`${name}\``), `${name} is missing from vendor/README.md`);
  }
});

test('--with-deps installs dependencies without overwriting existing ones', () => {
  const target = mkdtempSync(join(tmpdir(), 'install-'));
  try {
    const [kept] = readdirSync(vendor);
    mkdirSync(join(target, kept));
    writeFileSync(join(target, kept, 'SKILL.md'), 'user copy');
    execFileSync('node', [join(repoRoot, 'bin', 'install.mjs'), '--dir', target, '--with-deps', '--force'], { stdio: 'ignore' });
    for (const name of readdirSync(join(repoRoot, 'skills'))) assert.ok(existsSync(join(target, name, 'SKILL.md')));
    for (const name of readdirSync(vendor)) assert.ok(existsSync(join(target, name, 'SKILL.md')), name);
    assert.equal(readFileSync(join(target, kept, 'SKILL.md'), 'utf8'), 'user copy');
  } finally {
    rmSync(target, { recursive: true, force: true });
  }
});
