#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const out =
  execFileSync('git', ['tag', '--list', '--sort=-creatordate'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)[0] ?? '';
const range = out ? `${out}..HEAD` : 'HEAD';
const files = execFileSync('git', ['diff', '--name-only', range], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);
const packageFiles = files.filter(
  (file) => file.endsWith('package.json') || file === 'package.json',
);
const packages = [];
for (const file of new Set(packageFiles)) {
  const pkgPath = path.resolve(file);
  if (!fs.existsSync(pkgPath)) continue;
  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (pkg.private || !pkg.name) continue;
    packages.push({
      name: pkg.name,
      version: pkg.version,
      manifest: file,
      directory: path.dirname(file),
      hasReleaseScript: Boolean(pkg.scripts?.release),
      publishAccess: pkg.publishConfig?.access ?? 'restricted',
    });
  } catch {
    continue;
  }
}
const docsChanged = files.some(
  (file) =>
    file.startsWith('docs/') ||
    file.startsWith('packages/cli/docs/') ||
    file === 'AGENTS.md' ||
    file === 'BOOTSTRAP.md',
);
const plan = {
  generatedAt: new Date().toISOString(),
  range,
  previousTag: out || null,
  packages,
  docsChanged,
  changedFiles: files,
};
fs.writeFileSync('release-plan.json', `${JSON.stringify(plan, null, 2)}\n`);
console.log(JSON.stringify({ ok: true, packages: packages.length, docsChanged, range }));
