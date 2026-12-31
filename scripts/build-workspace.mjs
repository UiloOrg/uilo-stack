#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefixes = process.argv
  .slice(2)
  .map((item) => item.replace(/\/+$/, ''))
  .filter(Boolean);

const packages = new Map();
const readPackage = (rel) => {
  const dir = path.join(root, rel);
  const file = path.join(dir, 'package.json');
  if (!fs.existsSync(file)) return;
  const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!pkg.name || packages.has(pkg.name)) return;
  packages.set(pkg.name, { name: pkg.name, rel, dir, pkg });
};
const readChildren = (rel) => {
  const dir = path.join(root, rel);
  if (!fs.existsSync(dir)) return [];
  const children = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${rel}/${entry.name}`);
  for (const child of children) readPackage(child);
  return children;
};

readPackage('packages/runtime');
readChildren('packages/runtime');
readPackage('packages/platform');
readChildren('packages/platform');
readChildren('packages/hub');
readPackage('packages/kit');
for (const category of readChildren('packages/kit/packages')) readChildren(category);
readPackage('packages/cli');
readChildren('packages/cli/packages');

const IMPORT_PATTERN =
  /(?:from\s+|import\s*\(\s*|import\s+|require\s*\(\s*)['"](@uilo\/[a-z0-9-]+)(?:\/[^'"]*)?['"]/g;
const sourceDeps = (item) => {
  const deps = new Set();
  const visit = (target) => {
    if (!fs.existsSync(target)) return;
    const stat = fs.statSync(target);
    if (stat.isFile()) {
      if (!/\.(ts|tsx|js|mjs|cts|mts|vue)$/.test(target)) return;
      const text = fs.readFileSync(target, 'utf8');
      for (const match of text.matchAll(IMPORT_PATTERN)) deps.add(match[1]);
      return;
    }
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      if (['dist', 'node_modules', 'tests'].includes(entry.name)) continue;
      visit(path.join(target, entry.name));
    }
  };
  visit(path.join(item.dir, 'src'));
  for (const file of ['vite.config.ts', 'tsup.config.ts']) visit(path.join(item.dir, file));
  return deps;
};

const directDeps = new Map();
for (const [name, item] of packages) {
  const deps = new Set();
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const dep of Object.keys(item.pkg[field] ?? {})) {
      if (dep !== name && packages.has(dep)) deps.add(dep);
    }
  }
  for (const dep of sourceDeps(item)) {
    if (dep !== name && packages.has(dep)) deps.add(dep);
  }
  directDeps.set(name, deps);
}

const selected = new Set();
if (prefixes.length === 0) {
  for (const name of packages.keys()) selected.add(name);
} else {
  for (const item of packages.values()) {
    if (prefixes.some((prefix) => item.rel === prefix || item.rel.startsWith(`${prefix}/`))) {
      selected.add(item.name);
    }
  }
}
if (packages.has('@uilo/config')) selected.add('@uilo/config');

const expand = [...selected];
while (expand.length > 0) {
  const name = expand.pop();
  for (const dep of directDeps.get(name) ?? []) {
    if (selected.has(dep)) continue;
    selected.add(dep);
    expand.push(dep);
  }
}

const buildNames = new Set(
  [...selected].filter((name) => Boolean(packages.get(name).pkg.scripts?.build)),
);
const buildDepsMemo = new Map();
const collectBuildDeps = (name) => {
  const cached = buildDepsMemo.get(name);
  if (cached) return cached;
  const result = new Set();
  for (const dep of directDeps.get(name) ?? []) {
    if (buildNames.has(dep)) result.add(dep);
    for (const nested of collectBuildDeps(dep)) result.add(nested);
  }
  result.delete(name);
  buildDepsMemo.set(name, result);
  return result;
};

const dependents = new Map([...buildNames].map((name) => [name, []]));
const remainingDeps = new Map();
for (const name of buildNames) {
  const deps = new Set([...collectBuildDeps(name)].filter((dep) => buildNames.has(dep)));
  if (name !== '@uilo/config' && buildNames.has('@uilo/config')) deps.add('@uilo/config');
  remainingDeps.set(name, deps);
  for (const dep of deps) dependents.get(dep).push(name);
}

const ready = [...remainingDeps]
  .filter(([, deps]) => deps.size === 0)
  .map(([name]) => name)
  .sort();
const concurrency = Math.max(1, Number(process.env.WORKSPACE_BUILD_CONCURRENCY || 4));
const running = new Map();
let completed = 0;
let failed = null;
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';

const finishIfDone = () => {
  if (completed === buildNames.size) {
    console.log(`[build] completed ${completed} packages`);
    process.exit(0);
  }
};

const launch = () => {
  if (failed) return;
  while (running.size < concurrency && ready.length > 0) {
    const name = ready.shift();
    const item = packages.get(name);
    console.log(`[build] ${item.rel}`);
    const child = spawn(pnpm, ['--dir', item.rel, 'run', 'build'], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, CI: process.env.CI ?? '1' },
    });
    running.set(name, child);
    child.on('error', (error) => {
      running.delete(name);
      failed = error;
      process.exitCode = 1;
      for (const active of running.values()) active.kill('SIGTERM');
    });
    child.on('exit', (code) => {
      if (!running.has(name)) return;
      running.delete(name);
      if (code !== 0) {
        failed = new Error(`build failed for ${name} (exit ${code})`);
        process.exitCode = 1;
        for (const active of running.values()) active.kill('SIGTERM');
        return;
      }
      completed += 1;
      for (const dependent of dependents.get(name)) {
        const deps = remainingDeps.get(dependent);
        deps.delete(name);
        if (deps.size === 0) ready.push(dependent);
      }
      ready.sort();
      launch();
      finishIfDone();
    });
  }
};

process.on('exit', () => {
  if (failed) console.error(`[build] ${failed.message}`);
});
launch();
if (buildNames.size === 0) finishIfDone();
