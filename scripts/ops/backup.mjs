#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import packageJson from '../../packages/hub/server/package.json' with { type: 'json' };

import { buildManifest, planBackup, selectExpired } from './backup-lib.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name, fallback) => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
};

const databaseUrl = process.env.DATABASE_URL ?? value('--database-url');
const outDir = resolve(process.cwd(), value('--out', 'infra/backups'));
const keep = Number(value('--keep', '14'));
const dryRun = flag('--dry-run');
const restore = value('--restore');

const run = (command, commandArgs) => {
  const result = spawnSync(command, commandArgs, { stdio: 'inherit', env: process.env });
  if (result.status !== 0) {
    throw new Error(`${command} 退出码 ${result.status}`);
  }
};

if (restore) {
  if (!databaseUrl) throw new Error('恢复需要 DATABASE_URL');
  const file = resolve(process.cwd(), restore);
  await mkdir(outDir, { recursive: true });
  console.log(`开始恢复：${file}`);
  run('pg_restore', ['--clean', '--if-exists', '--no-owner', '--dbname', databaseUrl, file]);
  console.log('恢复完成');
  process.exit(0);
}

const version = String(packageJson.version ?? '0.0.0');
const plan = planBackup({ outDir, version });

if (dryRun) {
  console.log(`[dry-run] 输出目录：${outDir}`);
  console.log(`[dry-run] 备份文件：${plan.file}`);
  console.log(`[dry-run] pg_dump ${plan.args.join(' ')}`);
  console.log(`[dry-run] 保留 ${keep} 份，超出自动清理`);
  process.exit(0);
}

if (!databaseUrl) throw new Error('缺少 DATABASE_URL');
await mkdir(outDir, { recursive: true });
console.log(`开始备份：${plan.file}`);
run('pg_dump', ['--dbname', databaseUrl, ...plan.args]);

const manifest = await buildManifest(plan.file, version);
await writeFile(plan.manifest, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`备份完成：${(manifest.size / 1024 / 1024).toFixed(1)} MB，sha256 ${manifest.sha256}`);

const files = await readdir(outDir);
const expired = selectExpired(files, keep);
for (const file of expired) {
  await rm(join(outDir, file), { force: true });
  await rm(join(outDir, `${file}.json`), { force: true });
}
if (expired.length > 0) console.log(`已清理 ${expired.length} 份过期备份，保留 ${keep} 份`);
