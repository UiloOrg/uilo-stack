#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['node_modules', 'dist', 'tests', '.git', '.turbo', 'coverage']);

async function walk(dir, found = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      await walk(join(dir, entry.name), found);
    } else if (entry.name === 'package.json') {
      found.push(join(dir, entry.name));
    }
  }
  return found;
}

export async function discoverPackages(root = rootDir) {
  const files = await walk(join(root, 'packages'));
  const packages = [];
  for (const file of files) {
    const pkg = JSON.parse(await readFile(file, 'utf8'));
    if (pkg.private || !pkg.name?.startsWith('@uilo/')) continue;
    packages.push({ name: pkg.name, version: pkg.version, dir: dirname(file), pkg });
  }
  return packages.sort((left, right) => left.name.localeCompare(right.name));
}

export function dependencyOrder(packages) {
  const byName = new Map(packages.map((entry) => [entry.name, entry]));
  const ordered = [];
  const state = new Map();

  const visit = (entry, stack) => {
    if (state.get(entry.name) === 'done') return;
    if (state.get(entry.name) === 'visiting') {
      throw new Error(`内部包存在循环依赖：${[...stack, entry.name].join(' -> ')}`);
    }
    state.set(entry.name, 'visiting');
    const deps = {
      ...entry.pkg.dependencies,
      ...entry.pkg.optionalDependencies,
      ...entry.pkg.peerDependencies,
    };
    for (const dep of Object.keys(deps).sort()) {
      const target = byName.get(dep);
      if (target) visit(target, [...stack, entry.name]);
    }
    state.set(entry.name, 'done');
    ordered.push(entry);
  };

  for (const entry of [...packages].sort((a, b) => a.name.localeCompare(b.name))) visit(entry, []);
  return ordered;
}

export function selectPackages(packages, filters) {
  if (!filters.length) return packages;
  const selected = packages.filter((entry) =>
    filters.some((filter) => entry.name.includes(filter) || entry.dir.includes(filter)),
  );
  const selectedNames = new Set(selected.map((entry) => entry.name));
  const byName = new Map(packages.map((entry) => [entry.name, entry]));
  const withDeps = new Set(selectedNames);
  const visit = (name) => {
    const entry = byName.get(name);
    if (!entry) return;
    const deps = {
      ...entry.pkg.dependencies,
      ...entry.pkg.optionalDependencies,
      ...entry.pkg.peerDependencies,
    };
    for (const dep of Object.keys(deps)) {
      if (withDeps.has(dep)) continue;
      withDeps.add(dep);
      visit(dep);
    }
  };
  for (const name of selectedNames) visit(name);
  return packages.filter((entry) => withDeps.has(entry.name));
}

export function parseArgs(argv) {
  const options = { apply: false, registry: undefined, filters: [], tag: 'latest' };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--apply') options.apply = true;
    else if (arg === '--dry-run') options.apply = false;
    else if (arg === '--registry') options.registry = argv[++index];
    else if (arg === '--tag') options.tag = argv[++index];
    else if (arg === '--filter') options.filters.push(argv[++index]);
    else throw new Error(`未知参数：${arg}`);
  }
  return options;
}

export function integrityOf(buffer) {
  return `sha512-${createHash('sha512').update(buffer).digest('base64')}`;
}

async function run(command, args, { cwd = rootDir, timeout = 300_000 } = {}) {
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

export async function localIntegrity(entry) {
  const destination = await mkdtemp(join(tmpdir(), 'uilo-pack-'));
  try {
    const packed = await run('npm', ['pack', '--pack-destination', destination], {
      cwd: entry.dir,
    });
    if (!packed.ok) throw new Error(`打包失败：${packed.stderr || packed.stdout}`);
    const output = packed.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .pop();
    const tarball = output ? resolve(destination, output) : '';
    const buffer = await readFile(tarball);
    return integrityOf(buffer);
  } finally {
    await rm(destination, { recursive: true, force: true });
  }
}

export async function remoteIntegrity(entry, registry) {
  const viewed = await run('npm', [
    'view',
    `${entry.name}@${entry.version}`,
    'dist.integrity',
    '--registry',
    registry,
    '--json',
  ]);
  if (!viewed.ok) {
    if (/E404|not found|404/i.test(`${viewed.stderr}${viewed.stdout}`)) return null;
    throw new Error(`查询失败：${viewed.stderr || viewed.stdout}`);
  }
  const parsed = JSON.parse(viewed.stdout || 'null');
  return typeof parsed === 'string' ? parsed : null;
}

async function assertPublishable(entry) {
  const { pkg, dir } = entry;
  if (!pkg.version) throw new Error(`${entry.name} 缺少 version`);
  if (!Array.isArray(pkg.files) || pkg.files.length === 0) {
    throw new Error(`${entry.name} 缺少 files 白名单`);
  }
  const missing = [];
  for (const candidate of [pkg.main, pkg.types].filter(Boolean)) {
    const exists = await stat(join(dir, candidate))
      .then(() => true)
      .catch(() => false);
    if (!exists) missing.push(candidate);
  }
  if (missing.length) {
    throw new Error(`${entry.name} 构建产物缺失（${missing.join(', ')}），先执行 pnpm build`);
  }
}

async function publishOne(entry, registry, tag) {
  return run('npm', ['publish', '--registry', registry, '--access', 'restricted', '--tag', tag], {
    cwd: entry.dir,
  });
}

async function unpublishOne(entry, registry) {
  return run(
    'npm',
    ['unpublish', `${entry.name}@${entry.version}`, '--force', '--registry', registry],
    { cwd: rootDir },
  );
}

export function npmrcFor(registry, token) {
  const url = new URL(registry);
  const port = url.port ? `:${url.port}` : '';
  const hosts = new Set([url.hostname, 'localhost', '127.0.0.1']);
  const lines = [`registry=${registry}`];
  for (const host of hosts) lines.push(`//${host}${port}/:_authToken=${token}`);
  return `${lines.join('\n')}\n`;
}

async function useRegistryToken(registry) {
  const token = process.env.UILO_REGISTRY_TOKEN ?? process.env.NODE_AUTH_TOKEN;
  if (!token) return async () => undefined;
  const dir = await mkdtemp(join(tmpdir(), 'uilo-npmrc-'));
  const file = join(dir, '.npmrc');
  await writeFile(file, npmrcFor(registry, token), { mode: 0o600 });
  process.env.npm_config_userconfig = file;
  return () => rm(dir, { recursive: true, force: true });
}

async function findSubmoduleRoots(packages) {
  const roots = new Set();
  for (const entry of packages) {
    let dir = entry.dir;
    while (dir.startsWith(rootDir) && dir !== rootDir) {
      const isRoot = await stat(join(dir, '.git'))
        .then(() => true)
        .catch(() => false);
      if (isRoot) {
        roots.add(dir);
        break;
      }
      dir = dirname(dir);
    }
  }
  return [...roots].sort();
}

export async function pointerReport(packages) {
  const report = [];
  for (const dir of await findSubmoduleRoots(packages)) {
    const status = await run('git', ['status', '--porcelain'], { cwd: dir, timeout: 20_000 });
    if (!status.ok) continue;
    report.push({ dir, dirty: status.stdout ? status.stdout.split('\n').length : 0 });
  }
  return report;
}

const ACTION_LABEL = { publish: '发布', skip: '已一致，跳过', replace: '内容已变，覆盖发布' };

async function inspectEntry(entry, registry) {
  await assertPublishable(entry);
  const local = await localIntegrity(entry);
  const remote = await remoteIntegrity(entry, registry);
  const action = remote === null ? 'publish' : remote === local ? 'skip' : 'replace';
  return { action, local, remote };
}

async function applyEntry(entry, action, options, registry) {
  if (action === 'skip') return null;
  if (action === 'replace') {
    const removed = await unpublishOne(entry, registry);
    if (!removed.ok) return `覆盖前下架失败：${removed.stderr || removed.stdout}`;
  }
  const published = await publishOne(entry, registry, options.tag);
  return published.ok ? null : `发布失败：${published.stderr || published.stdout}`;
}

async function publishAll(ordered, options, registry) {
  for (const [index, entry] of ordered.entries()) {
    const { action } = await inspectEntry(entry, registry);
    console.log(`${index + 1}. ${entry.name}@${entry.version} — ${ACTION_LABEL[action]}`);
    if (!options.apply) continue;
    const error = await applyEntry(entry, action, options, registry);
    if (error) {
      console.error(`  ${error}`);
      return 1;
    }
    if (action !== 'skip') console.log(`  已发布 ${entry.name}@${entry.version}`);
  }
  return 0;
}

async function main(argv) {
  const options = parseArgs(argv);
  const registry = options.registry ?? `http://localhost:${process.env.UILO_REGISTRY_PORT ?? 4873}`;
  let packages = await discoverPackages();
  packages = selectPackages(packages, options.filters);
  const ordered = dependencyOrder(packages);

  console.log(`registry：${registry}`);
  console.log(`模式：${options.apply ? '发布' : '预览（加 --apply 实际发布）'}`);
  console.log(`包数：${ordered.length}`);

  const cleanup = await useRegistryToken(registry);
  try {
    const code = await publishAll(ordered, options, registry);
    if (code !== 0) return code;
  } finally {
    await cleanup();
  }

  if (!options.apply) {
    console.log('\n预览结束，未写入 registry。');
    return 0;
  }
  const pointers = await pointerReport(packages);
  const dirty = pointers.filter((item) => item.dirty > 0);
  if (dirty.length) {
    console.log('\n以下子仓仍有未提交改动，提交后再更新父仓指针：');
    for (const item of dirty) console.log(`  ${item.dir}（${item.dirty} 项）`);
  }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    return 1;
  });
}
