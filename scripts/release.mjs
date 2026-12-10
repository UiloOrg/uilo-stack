#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const pkgIndex = args.indexOf('--pkg');
const pkg = pkgIndex >= 0 ? args[pkgIndex + 1] : '';

if (!pkg) {
  console.log(
    '发布改为包内独立管理：进入目标包执行 `pnpm release`（默认 dry-run），加 `--apply` 实际发布。',
  );
  console.log('根入口转发：`pnpm release --pkg <包目录或名> [--apply]`。');
  process.exit(0);
}

execFileSync('pnpm', ['-C', pkg, 'release', ...(apply ? ['--apply'] : [])], { stdio: 'inherit' });
