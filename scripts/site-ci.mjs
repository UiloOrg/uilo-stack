#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pagesDir = path.join(root, '.github', 'pages-deps');
const pnpm = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const argv = process.argv.slice(2);
const skipInstall = argv.includes('--skip-install');
const baseIndex = argv.indexOf('--base');
const base = baseIndex >= 0 ? argv[baseIndex + 1] : undefined;

if (!skipInstall) {
  const install = spawnSync(
    pnpm,
    ['--dir', pagesDir, 'install', '--ignore-workspace', '--frozen-lockfile', '--ignore-scripts'],
    {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, CI: process.env.CI ?? '1' },
    },
  );
  if (install.status !== 0) process.exit(install.status ?? 1);
}

const siteNodeModules = path.join(root, 'site', 'node_modules');
let linked = false;
if (!fs.existsSync(siteNodeModules)) {
  fs.symlinkSync(
    path.join(pagesDir, 'node_modules'),
    siteNodeModules,
    process.platform === 'win32' ? 'junction' : 'dir',
  );
  linked = true;
}

try {
  const vitepressBin = path.join(pagesDir, 'node_modules', 'vitepress', 'bin', 'vitepress.js');
  if (!fs.existsSync(vitepressBin)) {
    console.error('缺少 .github/pages-deps 中的 vitepress，请先执行安装');
    process.exitCode = 1;
  } else {
    const build = spawnSync(process.execPath, [vitepressBin, 'build', 'site'], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, ...(base ? { UILO_SITE_BASE: base } : {}) },
    });
    process.exitCode = build.status ?? 1;
  }
} finally {
  if (linked) fs.rmSync(siteNodeModules, { recursive: true, force: true });
}
