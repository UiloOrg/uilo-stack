#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { mkdir, readdir, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const here = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(here, '..');
const composeFile = join(rootDir, 'infra/registry/docker-compose.yml');

export function resolveRegistryPaths(env = process.env) {
  const port = Number(env.UILO_REGISTRY_PORT ?? 4873);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`UILO_REGISTRY_PORT 非法：${env.UILO_REGISTRY_PORT}`);
  }
  const dataDir = resolve(rootDir, env.UILO_REGISTRY_DATA ?? 'infra/registry/data');
  return {
    port,
    url: `http://127.0.0.1:${port}`,
    dataDir,
    backupDir: resolve(dataDir, '..', 'backups'),
  };
}

export function backupFileName(now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\..+$/, '');
  return `uilo-registry-${stamp}.tar.gz`;
}

export function pruneBackups(names, keep) {
  if (!Number.isInteger(keep) || keep < 1) throw new Error(`keep 非法：${keep}`);
  const sorted = [...names].sort();
  return sorted.slice(0, Math.max(0, sorted.length - keep));
}

async function run(command, args, { timeout = 60_000 } = {}) {
  try {
    const { stdout, stderr } = await execFileAsync(command, args, { timeout, cwd: rootDir });
    return { ok: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (error) {
    return {
      ok: false,
      stdout: String(error.stdout ?? '').trim(),
      stderr: String(error.stderr ?? error.message).trim(),
      timedOut: error.killed === true,
    };
  }
}

function compose(args, timeout) {
  return run('docker', ['compose', '-f', composeFile, ...args], { timeout });
}

export async function ping(url, { timeout = 2_000 } = {}) {
  try {
    const response = await fetch(`${url}/-/ping`, { signal: AbortSignal.timeout(timeout) });
    return response.ok;
  } catch {
    return false;
  }
}

export async function waitForHealthy(url, { attempts = 45, interval = 2_000 } = {}) {
  for (let index = 0; index < attempts; index += 1) {
    if (await ping(url)) return true;
    await new Promise((done) => setTimeout(done, interval));
  }
  return false;
}

async function ensureDirs(paths) {
  await mkdir(paths.dataDir, { recursive: true });
  await mkdir(paths.backupDir, { recursive: true });
}

async function up(paths) {
  await ensureDirs(paths);
  const started = await compose(['up', '-d', '--wait', '--wait-timeout', '90'], 120_000);
  if (!started.ok) {
    console.error(`启动失败：${started.stderr || started.stdout}`);
    return 1;
  }
  const healthy = await waitForHealthy(paths.url);
  if (!healthy) {
    console.error(`registry 未在超时内就绪：${paths.url}`);
    return 1;
  }
  console.log(`registry 就绪：${paths.url}`);
  console.log(`数据目录：${paths.dataDir}`);
  console.log('发布前先注册账号：pnpm registry:token');
  return 0;
}

async function down() {
  const stopped = await compose(['down'], 60_000);
  if (!stopped.ok) {
    console.error(`停止失败：${stopped.stderr || stopped.stdout}`);
    return 1;
  }
  console.log('registry 已停止（数据保留）');
  return 0;
}

async function status(paths) {
  const healthy = await ping(paths.url);
  console.log(`registry：${healthy ? '可用' : '不可用'}（${paths.url}）`);
  const listed = await compose(['ps'], 30_000);
  if (listed.stdout) console.log(listed.stdout);
  return healthy ? 0 : 1;
}

async function backup(paths, keep = 7) {
  if (!(await ping(paths.url))) {
    console.error(`registry 不可用，无法确认数据完整性：${paths.url}`);
    return 1;
  }
  await ensureDirs(paths);
  const name = backupFileName();
  const target = join(paths.backupDir, name);
  const archived = await run('tar', ['-czf', target, '-C', paths.dataDir, '.'], {
    timeout: 300_000,
  });
  if (!archived.ok) {
    console.error(`备份失败：${archived.stderr || archived.stdout}`);
    return 1;
  }
  const size = (await stat(target)).size;
  const removed = pruneBackups(await readdir(paths.backupDir), keep);
  for (const stale of removed) {
    await run('rm', ['-f', join(paths.backupDir, stale)], { timeout: 10_000 });
  }
  console.log(`备份完成：${target}（${size} 字节，保留 ${keep} 份）`);
  return 0;
}

async function restore(paths, archive) {
  if (!archive) {
    console.error('用法：node scripts/registry.mjs restore <备份文件>');
    return 1;
  }
  const source = resolve(rootDir, archive);
  if (!(await stat(source).catch(() => null))) {
    console.error(`备份不存在：${source}`);
    return 1;
  }
  const healthy = await ping(paths.url);
  if (healthy) {
    console.error('registry 运行中，先执行 pnpm registry:down 再恢复');
    return 1;
  }
  await mkdir(paths.dataDir, { recursive: true });
  const restored = await run('tar', ['-xzf', source, '-C', paths.dataDir], { timeout: 300_000 });
  if (!restored.ok) {
    console.error(`恢复失败：${restored.stderr || restored.stdout}`);
    return 1;
  }
  console.log(`已恢复到：${paths.dataDir}`);
  return 0;
}

async function main(argv) {
  const [command, ...rest] = argv;
  const paths = resolveRegistryPaths();
  switch (command) {
    case 'up':
      return up(paths);
    case 'down':
      return down();
    case 'status':
      return status(paths);
    case 'backup': {
      const keepIndex = rest.indexOf('--keep');
      const keep = keepIndex >= 0 ? Number(rest[keepIndex + 1]) : 7;
      return backup(paths, keep);
    }
    case 'restore':
      return restore(paths, rest[0]);
    case 'token':
      console.log('注册或续期发布账号：');
      console.log('  npm adduser --registry http://localhost:4873');
      console.log('  然后将 token 写入 ~/.npmrc（不要写入仓库或项目 .npmrc）');
      return 0;
    default:
      console.error('用法：node scripts/registry.mjs <up|down|status|backup|restore|token>');
      return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
