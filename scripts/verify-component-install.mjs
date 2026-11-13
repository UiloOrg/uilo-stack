#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { cp, mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { writeFile } from 'node:fs/promises';

const execFileAsync = promisify(execFile);
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const kitPackagesDir = join(rootDir, 'packages/kit/packages');

export function parseArgs(argv) {
  const options = { filters: [], lockfileOnly: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--filter') options.filters.push(argv[++index]);
    else if (arg === '--lockfile-only') options.lockfileOnly = true;
    else throw new Error(`未知参数：${arg}`);
  }
  return options;
}

export async function discoverComponents(root = kitPackagesDir) {
  const found = [];
  for (const category of await readdir(root, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    for (const entry of await readdir(join(root, category.name), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const dir = join(root, category.name, entry.name);
      const hasPkg = await stat(join(dir, 'package.json'))
        .then(() => true)
        .catch(() => false);
      const hasGit = await stat(join(dir, '.git'))
        .then(() => true)
        .catch(() => false);
      if (hasPkg && hasGit) found.push({ name: entry.name, dir });
    }
  }
  return found.sort((left, right) => left.name.localeCompare(right.name));
}

export function npmrcFor(registry, token) {
  const url = new URL(registry);
  const port = url.port ? `:${url.port}` : '';
  const lines = [`registry=${registry}`];
  for (const host of new Set([url.hostname, 'localhost', '127.0.0.1'])) {
    lines.push(`//${host}${port}/:_authToken=${token}`);
  }
  return `${lines.join('\n')}\n`;
}

async function run(command, args, { cwd, timeout = 20 * 60_000 } = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, { cwd, timeout });
    return { ok: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (error) {
    return {
      ok: false,
      stdout: String(error.stdout ?? '').trim(),
      stderr: String(error.stderr ?? error.message).trim(),
    };
  }
}

async function installAndVerify(component, options) {
  const cloneDir = await mkdtemp(join(tmpdir(), `uilo-${component.name}-`));
  const steps = [];
  const clone = await run('git', ['clone', '--quiet', '--no-hardlinks', component.dir, cloneDir]);
  if (!clone.ok) return { ok: false, steps: [{ name: 'clone', ...clone }], cloneDir };

  const synced = await run(
    'rsync',
    [
      '-a',
      '--exclude',
      '.git',
      '--exclude',
      'node_modules',
      '--exclude',
      'dist',
      '--exclude',
      'coverage',
      '--exclude',
      'pnpm-lock.yaml',
      `${component.dir}/`,
      `${cloneDir}/`,
    ],
    { timeout: 5 * 60_000 },
  );
  steps.push({ name: 'sync-in', ...synced });
  if (!synced.ok) return { ok: false, steps, cloneDir };

  const install = await run('pnpm', ['install', '--no-frozen-lockfile'], { cwd: cloneDir });
  steps.push({ name: 'install', ...install });
  if (!install.ok) return { ok: false, steps, cloneDir };

  const format = await run('pnpm', ['exec', 'prettier', '--write', '.'], {
    cwd: cloneDir,
    timeout: 5 * 60_000,
  });
  steps.push({ name: 'format', ...format });
  if (!format.ok) return { ok: false, steps, cloneDir };

  const syncedBack = await run(
    'rsync',
    [
      '-a',
      '--exclude',
      '.git',
      '--exclude',
      'node_modules',
      '--exclude',
      'dist',
      '--exclude',
      'coverage',
      '--exclude',
      'pnpm-lock.yaml',
      `${cloneDir}/`,
      `${component.dir}/`,
    ],
    { timeout: 5 * 60_000 },
  );
  steps.push({ name: 'sync-back', ...syncedBack });
  if (!syncedBack.ok) return { ok: false, steps, cloneDir };

  await cp(join(cloneDir, 'pnpm-lock.yaml'), join(component.dir, 'pnpm-lock.yaml'));

  if (!options.lockfileOnly) {
    for (const round of [1, 2]) {
      const ci = await run('pnpm', ['run', 'ci'], { cwd: cloneDir });
      steps.push({ name: `ci-${round}`, ...ci });
      if (!ci.ok) return { ok: false, steps, cloneDir };
    }
  }
  return { ok: true, steps, cloneDir };
}

async function setupNpmrc() {
  const token = process.env.UILO_REGISTRY_TOKEN ?? process.env.NODE_AUTH_TOKEN;
  if (!token) return undefined;
  const dir = await mkdtemp(join(tmpdir(), 'uilo-npmrc-'));
  const registry = `http://localhost:${process.env.UILO_REGISTRY_PORT ?? 4873}`;
  await writeFile(join(dir, '.npmrc'), npmrcFor(registry, token), { mode: 0o600 });
  process.env.npm_config_userconfig = join(dir, '.npmrc');
  return dir;
}

async function verifyOne(component, options, index, total) {
  process.stdout.write(`[${index + 1}/${total}] ${component.name} ... `);
  const result = await installAndVerify(component, options);
  if (result.ok) {
    console.log('通过');
    await rm(result.cloneDir, { recursive: true, force: true });
    return null;
  }
  console.log('失败');
  return { component, steps: result.steps, cloneDir: result.cloneDir };
}

function printFailures(failures) {
  if (!failures.length) return;
  console.log('\n=== 失败明细 ===');
  for (const failure of failures) {
    console.log(`\n${failure.component.name}`);
    for (const step of failure.steps) {
      if (step.ok) continue;
      console.log(`  ${step.name}: ${(step.stderr || step.stdout).slice(0, 600)}`);
    }
    if (failure.cloneDir) console.log(`  现场：${failure.cloneDir}`);
  }
}

async function main(argv) {
  const options = parseArgs(argv);
  let components = await discoverComponents();
  if (options.filters.length) {
    components = components.filter((item) =>
      options.filters.some((filter) => item.name.includes(filter) || item.dir.includes(filter)),
    );
  }
  const npmrcDir = await setupNpmrc();
  const failures = [];
  for (const [index, component] of components.entries()) {
    const failure = await verifyOne(component, options, index, components.length);
    if (failure) failures.push(failure);
  }
  if (npmrcDir) await rm(npmrcDir, { recursive: true, force: true });
  printFailures(failures);
  console.log(
    `\n=== 结果：通过 ${components.length - failures.length}/${components.length}，失败 ${failures.length} ===`,
  );
  return failures.length ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    return 1;
  });
}
